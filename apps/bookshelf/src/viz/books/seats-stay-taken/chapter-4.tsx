// The Seats Stay Taken, chapter 4: a trace gets the copy started, a hook makes the agent stay, and the real test is a restart.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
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
  Trail,
  arcD,
  bump,
  clamp,
  cutPolyline,
  lerp,
  leverAt,
  onCab,
  pathD,
  roundRectPath,
  seatX,
  seatY,
  smoothPath,
  span,
} from './cast';
import type { CabPose, LeverLook, Pt, SeatLook } from './cast';

const voice = voiceTrack(recording);
const ID = 'seats-stay-taken-4';

const T = {
  score: voice.on(0, 'hidden-test score'),
  across: voice.on(0, 'Across the sites'),
  model: voice.on(0, "model's"),
  twoPoint: voice.on(0, 'two point eight'),
  ninePoint: voice.on(0, 'nine point eight'),
  l1: voice.at(1),
  started: voice.on(1, 'started at all'),
  eighteen: voice.on(1, 'eighteen'),
  sevenOf: voice.on(1, 'seven of the ten'),
  improved: voice.on(1, 'improved'),
  l2: voice.at(2),
  start: voice.on(2, 'start'),
  behave: voice.on(2, 'behave'),
  react: voice.on(2, 'react to clicks'),
  remember: voice.on(2, 'remember the seats'),
  l3: voice.at(3),
  stopping: voice.on(3, 'stopping'),
  endRun: voice.on(3, 'quit'),
  sixteen: voice.on(3, 'sixteen hours'),
  l4: voice.at(4),
  keep: voice.on(4, 'keep working'),
  hook: voice.on(4, 'hook'),
  leave: voice.on(4, 'tries to leave'),
  sentBack: voice.on(4, 'sent the agent back'),
  l5: voice.at(5),
  saved: voice.on(5, 'saved data'),
  orders: voice.on(5, 'orders'),
  accounts: voice.on(5, 'accounts'),
  survived: voice.on(5, 'survived a restart'),
  allowed: voice.on(5, 'allowed to stop'),
  l6: voice.at(6),
  goalOn: voice.on(6, 'On one site'),
  goalRule: voice.on(6, 'goal rule'),
  eleven: voice.on(6, 'eleven hours'),
  aboutOne: voice.on(6, 'not one'),
  zero: voice.on(6, 'zero'),
  thirtyOne: voice.on(6, 'thirty-one'),
  l7: voice.at(7),
  underHour: voice.on(7, 'under an hour'),
  cantSay: voice.on(7, "can't say"),
  so7: voice.on(7, 'so this'),
  suggests: voice.on(7, 'suggests what can work'),
  howOften: voice.on(7, 'not how often'),
  l8: voice.at(8),
  limits: voice.on(8, 'limits'),
  wrote: voice.on(8, 'predefined'),
  notWhy: voice.on(8, 'not why'),
  links: voice.on(8, 'links'),
  l9: voice.at(9),
  pageShows: voice.on(9, 'page shows itself'),
  hiddenRules: voice.on(9, 'hidden rules'),
  expert: voice.on(9, "expert's trace"),
  follow: voice.on(9, 'to follow'),
  mostly: voice.on(9, 'mostly failed'),
  l10: voice.at(10),
  book: voice.on(10, 'book the seats'),
  restart: voice.on(10, 'restart the site'),
  andSee: voice.on(10, 'and see'),
  see: voice.on(10, 'see'),
  stay: voice.on(10, 'stay taken'),
};

// ───────────────────────── geometry ─────────────────────────
const PAIR_L: CabPose = { x: 370, y: 74, scale: 0.9 };
const PAIR_R: CabPose = { x: 850, y: 74, scale: 0.9 };
const DIAL_SIDE: CabPose = { x: 330, y: 74, scale: 0.9 };
const MID: CabPose = { x: 640, y: 84, scale: 0.9 };
const END_L: CabPose = { x: 340, y: 66, scale: 1 };
const END_R: CabPose = { x: 940, y: 66, scale: 1 };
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
  // drop what lies before a
  const n = start.pts.length - 1;
  return [start.tip, ...full.slice(n)];
};
const DOOR = { x: FR.x1 + 46, y: 262, w: 62, h: 116 };
// the gate's pivot, on the door's left jamb at waist height
const GATE_P: Pt = [DOOR.x - 8, DOOR.y + DOOR.h * 0.55];
// hours on the frame: where the hook's share starts
const HOOK_FROM = 10.2;
const GOAL_END = 11;

// score dial
const DIAL = { x: 900, y: 300, r: 175 };
// the one-site dial in line 6
const DIAL2 = { x: 1046, y: 300, r: 116 };
// line 9: a few of the copy's levers become real
const FEW = [6, 19, 33, 52, 71, 88, 104, 117];
const dialAngle = (p: number) => -0.25 + 0.5 * (p / 100);

// eighteen sites: ten improved, seven of those from zero
const SITES = Array.from({ length: 18 }, (_, i) => ({
  improved: [1, 3, 4, 6, 8, 9, 11, 13, 14, 16].includes(i),
  fromZero: [1, 4, 6, 9, 11, 14, 16].includes(i),
}));
const siteX = (i: number) => 611 + i * 34;
const SITE_Y = 424;

// the levers that start working: 31% of them
const SOLID_N = Math.round(LEVERS * 0.312);
const solidOrder = Array.from({ length: LEVERS }, (_, i) => i).filter((i) => i % 3 !== 1).concat(Array.from({ length: LEVERS }, (_, i) => i).filter((i) => i % 3 === 1));
const SOLID_RANK = new Map(solidOrder.map((i, k) => [i, k]));
// the levers the experts wrote down: the first two rows and part of the third
const COVERED = (i: number) => i < 96;

// footprints on the glass, in cabinet units
const STEPS: Pt[] = smoothPath(
  [
    [GLASS.x + 40, GLASS.y + 200],
    [GLASS.x + 90, GLASS.y + 150],
    [GLASS.x + 150, GLASS.y + 170],
    [GLASS.x + 200, GLASS.y + 110],
    [GLASS.x + 250, GLASS.y + 80],
  ],
  4,
);

// sixty-nine other sites, as thin outlines
const OTHERS: Pt[] = (() => {
  const pts: Pt[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 11; c++) pts.push([70 + c * 36, 350 + r * 56]);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) pts.push([826 + c * 36, 350 + r * 56]);
  return pts;
})();

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  // the cabinets
  const real = tl.channel('real', { ...PAIR_L });
  tl.tween(real, { x: -260, y: PAIR_L.y, scale: PAIR_L.scale }, { at: 0.2, dur: 1.4, ease: ease.move });
  tl.set(real, { x: -260, y: END_L.y, scale: END_L.scale }, T.l8);
  tl.tween(real, { ...END_L }, { at: T.l9 - 0.2, dur: 1.0, ease: ease.move });
  const copy = tl.channel('copy', { ...PAIR_R });
  tl.tween(copy, { ...DIAL_SIDE }, { at: 0.2, dur: 1.4, ease: ease.move });
  tl.tween(copy, { ...MID }, { at: T.l2, dur: 1.2, ease: ease.move });
  tl.tween(copy, { ...END_R }, { at: T.l9 - 0.2, dur: 1.0, ease: ease.move });

  // line 0: the score dial. A hollow tick at 2.8, then one fill to 9.8; no number counts up.
  const dial = tl.channel('dial', 0);
  tl.tween(dial, 1, { at: T.score - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(dial, 0, { at: T.l2, dur: 0.6, ease: ease.enter });
  const dialTitle = tl.channel('dialTitle', 0);
  tl.tween(dialTitle, 1, { at: T.across - 0.05, dur: 0.5, ease: ease.enter });
  const grok = tl.channel('grok', 0);
  tl.tween(grok, 1, { at: T.model - 0.05, dur: 0.5, ease: ease.enter });
  const tick28 = tl.channel('tick28', 0);
  tl.tween(tick28, 1, { at: T.twoPoint - 0.05, dur: 0.45, ease: ease.pop });
  const score = tl.channel('score', 0);
  tl.tween(score, 9.8, { at: T.ninePoint - 0.05, dur: 0.8, ease: ease.move });
  const scoreOn = tl.channel('scoreOn', 0);
  tl.tween(scoreOn, 1, { at: T.ninePoint - 0.05, dur: 0.35, ease: ease.enter });

  // line 1: eighteen sites
  const sites = tl.channel('sites', 0);
  tl.tween(sites, 1, { at: T.eighteen, dur: 0.8, ease: ease.enter });
  const marks = tl.channel('marks', 0);
  tl.tween(marks, 1, { at: T.eighteen + 0.9, dur: 0.5, ease: ease.enter });
  const wake = tl.channel('wake', 0);
  tl.tween(wake, 1, { at: T.sevenOf, dur: 1.8, ease: ease.linear });

  // line 2: it starts, it doesn't behave
  const power = tl.channel('power', 0.3);
  tl.tween(power, 1, { at: T.start, dur: 0.5, ease: ease.enter });
  const flowIn = tl.channel('flowIn', 0);
  tl.tween(flowIn, 1, { at: T.start - 0.8, dur: 1.4, ease: ease.linear });
  const starts = tl.channel('starts', 0);
  tl.tween(starts, 1, { at: T.start, dur: 0.5, ease: ease.enter });
  tl.tween(starts, 0, { at: T.l3, dur: 0.5, ease: ease.enter });
  const behaves = tl.channel('behaves', 0);
  tl.tween(behaves, 1, { at: T.behave, dur: 0.5, ease: ease.enter });
  tl.tween(behaves, 0, { at: T.l3, dur: 0.5, ease: ease.enter });
  const cur = tl.channel('cur', { x: 260, y: 200 }); // cabinet units of whichever cabinet is worked
  const curOn = tl.channel('curOn', 0);
  const lv = leverAt(20);
  tl.tween(curOn, 1, { at: T.behave - 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(cur, { x: lv.x, y: lv.y0 + 2 }, { at: T.behave - 0.5, dur: 0.45, ease: ease.move });
  tl.tween(cur, { x: seatX(CAB_MAP, 5), y: seatY(CAB_MAP, 3) }, { at: T.react - 0.45, dur: 0.42, ease: ease.move });
  tl.tween(cur, { x: seatX(CAB_MAP, 2), y: seatY(CAB_MAP, ROW_E) }, { at: T.remember - 0.4, dur: 0.38, ease: ease.move });
  tl.tween(cur, { x: 240, y: 200 }, { at: T.l3, dur: 1.0, ease: ease.move });
  tl.tween(cur, { x: 250, y: 236 }, { at: T.endRun, dur: 0.7, ease: ease.move });
  tl.tween(curOn, 0, { at: T.endRun + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(curOn, 1, { at: T.keep, dur: 0.5, ease: ease.enter });
  tl.tween(cur, { x: 150, y: 160 }, { at: T.keep, dur: 1.2, ease: ease.move });
  tl.tween(cur, { x: 230, y: 120 }, { at: T.keep + 1.6, dur: 1.4, ease: ease.move });
  // tries to leave: out to the door; the gate stops it and an arrow carries it back
  const out = tl.channel('out', 0);
  tl.tween(out, 1, { at: T.leave - 0.2, dur: 0.6, ease: ease.move });
  tl.set(cur, { x: 210, y: 190 }, T.leave + 0.5);
  const arrow = tl.channel('arrow', 0);
  tl.tween(arrow, 1, { at: T.leave + 0.5, dur: 0.5, ease: ease.draw });
  tl.tween(arrow, 2, { at: T.sentBack + 1.0, dur: 0.6, ease: ease.enter });
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: T.sentBack, dur: 0.9, ease: ease.move });
  tl.set(out, 0, T.sentBack + 0.9);
  tl.set(back, 0, T.sentBack + 0.9);
  tl.tween(cur, { x: lv.x, y: lv.y0 + 2 }, { at: T.saved - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(cur, { x: 230, y: 150 }, { at: T.saved + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(out, 1.6, { at: T.allowed, dur: 0.9, ease: ease.move });
  tl.tween(curOn, 0, { at: T.allowed + 0.6, dur: 0.4, ease: ease.enter });

  // line 3: the frame of sixteen hours; the sweep stops short at one
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: T.l3, dur: 0.9, ease: ease.draw });
  tl.tween(frame, 2, { at: T.so7, dur: 0.6, ease: ease.enter });
  const hours = tl.channel('hours', 0);
  tl.tween(hours, 1, { at: T.stopping - 0.6, dur: 0.6, ease: ease.move });
  // line 6: the goal rule keeps it going to about eleven
  tl.tween(hours, GOAL_END, { at: T.goalRule, dur: T.eleven + 0.35 - T.goalRule, ease: ease.move });
  const unused = tl.channel('unused', 0);
  tl.tween(unused, 1, { at: T.sixteen, dur: 0.5, ease: ease.enter });
  const unusedTag = tl.channel('unusedTag', 0);
  tl.tween(unusedTag, 1, { at: T.sixteen + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(unusedTag, 0, { at: T.leave, dur: 0.5, ease: ease.enter });
  const quits = tl.channel('quits', 0);
  tl.tween(quits, 1, { at: T.stopping - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(quits, 0, { at: T.keep, dur: 0.5, ease: ease.enter });
  const sixteenTag = tl.channel('sixteenTag', 0);
  tl.tween(sixteenTag, 1, { at: T.sixteen - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sixteenTag, 0, { at: T.l5, dur: 0.5, ease: ease.enter });

  // line 4: the hook, a gate across the exit
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: T.hook, dur: 0.6, ease: ease.pop });
  tl.tween(gate, 0, { at: T.allowed - 0.2, dur: 0.5, ease: ease.move });
  const door = tl.channel('door', 0);
  tl.tween(door, 1, { at: T.hook - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(door, 0, { at: T.l6, dur: 0.5, ease: ease.enter });
  const bounce = tl.channel('bounce', 0);
  tl.tween(bounce, 1, { at: T.leave + 0.4, dur: 0.6, ease: ease.linear });

  // line 5: saved data survives a restart
  const drawers = tl.channel('drawers', 0);
  tl.tween(drawers, 1, { at: T.orders - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(drawers, 2, { at: T.accounts - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(drawers, 3, { at: T.l6, dur: 0.5, ease: ease.enter });
  const savedTag = tl.channel('savedTag', 0);
  tl.tween(savedTag, 1, { at: T.saved - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(savedTag, 0, { at: T.l6, dur: 0.5, ease: ease.enter });
  const off = tl.channel('off', 0);
  tl.tween(off, 1, { at: T.survived + 0.2, dur: 0.3, ease: ease.move });
  tl.tween(off, 0, { at: T.survived + 0.8, dur: 0.4, ease: ease.enter });
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 2, { at: T.survived + 1.1, dur: 0.7, ease: ease.linear });

  // line 6: the goal rule on one site; eleven hours; 0% to 31%
  const goalTag = tl.channel('goalTag', 0);
  tl.tween(goalTag, 1, { at: T.goalOn - 0.05, dur: 0.5, ease: ease.enter });
  const elevenTag = tl.channel('elevenTag', 0);
  tl.tween(elevenTag, 1, { at: T.eleven - 0.05, dur: 0.5, ease: ease.enter });
  const oneMark = tl.channel('oneMark', 0);
  tl.tween(oneMark, 1, { at: T.aboutOne - 0.05, dur: 0.4, ease: ease.enter });
  const dial2 = tl.channel('dial2', 0);
  tl.tween(dial2, 1, { at: T.zero - 0.1, dur: 0.4, ease: ease.enter });
  const score2 = tl.channel('score2', 0);
  tl.tween(score2, 31.2, { at: T.thirtyOne - 0.05, dur: 0.9, ease: ease.move });
  const solid = tl.channel('solid', 0);
  tl.tween(solid, 1, { at: T.thirtyOne, dur: 1.4, ease: ease.linear });
  const l6Out = tl.channel('l6Out', 0);
  tl.tween(l6Out, 1, { at: T.l7, dur: 0.6, ease: ease.enter });

  // line 7: the hook's short share; the goal rule's long one, a question
  const hookSeg = tl.channel('hookSeg', 0);
  tl.tween(hookSeg, 1, { at: T.underHour - 0.05, dur: 0.5, ease: ease.enter });
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: T.cantSay - 0.05, dur: 0.5, ease: ease.pop });
  const oneTag = tl.channel('oneTag', 0);
  tl.tween(oneTag, 1, { at: T.suggests - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(oneTag, 0, { at: T.l8, dur: 0.5, ease: ease.enter });
  const others = tl.channel('others', 0);
  tl.tween(others, 1, { at: T.howOften - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(others, 0, { at: T.l8, dur: 0.6, ease: ease.enter });

  // line 8: the authors' limits
  const limits = tl.channel('limits', 0);
  tl.tween(limits, 1, { at: T.limits, dur: 0.5, ease: ease.enter });
  tl.tween(limits, 0, { at: T.l9, dur: 0.5, ease: ease.enter });
  const bound = tl.channel('bound', 0);
  tl.tween(bound, 1, { at: T.wrote - 0.05, dur: 1.0, ease: ease.draw });
  tl.tween(bound, 0, { at: T.l9, dur: 0.5, ease: ease.enter });
  const steps = tl.channel('steps', 0);
  tl.tween(steps, 1, { at: T.notWhy - 1.0, dur: 1.0, ease: ease.linear });
  const why = tl.channel('why', 0);
  tl.tween(why, 1, { at: T.notWhy, dur: 0.4, ease: ease.pop });
  const linksTag = tl.channel('linksTag', 0);
  tl.tween(linksTag, 1, { at: T.links, dur: 0.5, ease: ease.enter });
  const l8Out = tl.channel('l8Out', 0);
  tl.tween(l8Out, 1, { at: T.l9, dur: 0.5, ease: ease.enter });

  // line 9: the page shows itself, the rules stay hidden, the expert's route, a few rebuilt levers
  const shine = tl.channel('shine', 0);
  tl.tween(shine, 1, { at: T.pageShows, dur: 0.5, ease: ease.enter });
  tl.tween(shine, 0, { at: T.l10, dur: 0.6, ease: ease.enter });
  const pageTag = tl.channel('pageTag', 0);
  tl.tween(pageTag, 1, { at: T.pageShows + 0.1, dur: 0.5, ease: ease.enter });
  const rulesTag = tl.channel('rulesTag', 0);
  tl.tween(rulesTag, 1, { at: T.hiddenRules - 0.05, dur: 0.5, ease: ease.enter });
  const hush = tl.channel('hush', 0);
  tl.tween(hush, 1, { at: T.hiddenRules - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(hush, 0, { at: T.l10, dur: 0.6, ease: ease.enter });
  const route = tl.channel('route', 0);
  tl.tween(route, 1, { at: T.expert - 0.05, dur: 1.2, ease: ease.move });
  const flow9 = tl.channel('flow9', 0);
  tl.tween(flow9, 1, { at: T.follow - 0.1, dur: 1.4, ease: ease.linear });
  const few = tl.channel('few', 0);
  tl.tween(few, 1, { at: T.mostly - 0.05, dur: 0.9, ease: ease.linear });
  const l9Out = tl.channel('l9Out', 0);
  tl.tween(l9Out, 1, { at: T.l10, dur: 0.5, ease: ease.enter });

  // line 10: book, restart, and see whether they stay taken
  const ask10 = tl.channel('ask10', 0);
  tl.tween(ask10, 1, { at: T.l10 + 0.5, dur: 0.6, ease: ease.enter });
  const book = tl.channel('book', 0);
  tl.tween(book, 1, { at: T.book - 0.05, dur: 0.5, ease: ease.linear });
  const off10 = tl.channel('off10', 0);
  tl.tween(off10, 1, { at: T.restart, dur: 0.25, ease: ease.move });
  tl.tween(off10, 0, { at: T.restart + 0.5, dur: 0.3, ease: ease.enter });
  const flick = tl.channel('flick', 0);
  tl.tween(flick, 1, { at: T.restart - 0.05, dur: 0.7, ease: ease.linear });
  // the copy's row: amber, then slate (free), then red; the real one keeps its seats
  const forgot = tl.channel('forgot', 0);
  tl.tween(forgot, 1, { at: T.andSee, dur: 0.16, ease: ease.move });
  tl.tween(forgot, 2, { at: T.see, dur: 0.16, ease: ease.move });
  const kept = tl.channel('kept', 0);
  tl.tween(kept, 1, { at: T.andSee, dur: 0.3, ease: ease.enter });
  const gone = tl.channel('gone', 0);
  tl.tween(gone, 1, { at: T.see, dur: 0.16, ease: ease.enter });

  return {
    tl, clock, cam, real, copy, out, arrow, back, dial, dialTitle, grok, tick28, score, scoreOn, sites, marks, wake, power,
    flowIn, starts, behaves, cur, curOn, frame, hours, unused, unusedTag, quits, sixteenTag, gate, door, bounce, drawers,
    savedTag, off, ticks, goalTag, elevenTag, oneMark, dial2, score2, solid, l6Out, hookSeg, ask, oneTag, others, limits,
    bound, steps, why, linksTag, l8Out, shine, pageTag, rulesTag, hush, route, flow9, few, l9Out, ask10, book, off10, flick,
    forgot, kept, gone,
  };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────

function MiniCab({ x, y, lit, dash, opacity = 1, zero = 0 }: { x: number; y: number; lit: number; dash?: boolean; opacity?: number; zero?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 12} y={y - 17} width={24} height={34} rx={4} fill={dash ? 'none' : '#1c2230'} stroke={dash ? COPY : '#4a5570'} strokeWidth={1.2} strokeDasharray={dash ? '3 3' : undefined} />
      {!dash && <rect x={x - 8} y={y - 12} width={16} height={14} rx={2} fill={lit > 0.01 ? COPY : '#0b0e15'} opacity={lit > 0.01 ? 0.25 + 0.7 * lit : 1} />}
      {zero > 0.01 && <rect x={x - 8} y={y - 12} width={16} height={14} rx={2} fill="none" stroke={DIM} strokeWidth={1} strokeDasharray="2 2" opacity={zero} />}
    </g>
  );
}

function Dial({ cx, cy, r, value, opacity, width = 16 }: { cx: number; cy: number; r: number; value: number; opacity: number; width?: number }) {
  if (opacity <= 0.001) return null;
  const ticks: ReactNode[] = [];
  for (let k = 0; k <= 10; k++) {
    const a = dialAngle(k * 10) * 2 * Math.PI;
    const r0 = r + width * 0.8;
    const r1 = r0 + (k % 5 === 0 ? 14 : 8);
    ticks.push(<line key={k} x1={cx + r0 * Math.sin(a)} y1={cy - r0 * Math.cos(a)} x2={cx + r1 * Math.sin(a)} y2={cy - r1 * Math.cos(a)} stroke={DIM} strokeWidth={k % 5 === 0 ? 2.5 : 1.5} strokeLinecap="round" />);
  }
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round">
      <path d={arcD(cx, cy, r, -0.25, 0.25)} stroke="#2a3244" strokeWidth={width} />
      {value > 0.05 && (
        <>
          <path d={arcD(cx, cy, r, -0.25, dialAngle(value))} stroke={COPY} strokeWidth={width * 2} opacity={0.15} />
          <path d={arcD(cx, cy, r, -0.25, dialAngle(value))} stroke={COPY} strokeWidth={width} />
        </>
      )}
      {ticks}
    </g>
  );
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const real = s.get(scene.real);
  const copy = s.get(scene.copy);
  const dial = s.get(scene.dial);
  const score = s.get(scene.score);
  const scoreOn = s.get(scene.scoreOn);
  const tick28 = s.get(scene.tick28);
  const sites = s.get(scene.sites);
  const marks = s.get(scene.marks);
  const wake = s.get(scene.wake);
  const power = s.get(scene.power);
  const flowIn = s.get(scene.flowIn);
  const cur = s.get(scene.cur);
  const curOn = s.get(scene.curOn);
  const frame = s.get(scene.frame);
  const hours = s.get(scene.hours);
  const unused = s.get(scene.unused);
  const gate = s.get(scene.gate);
  const door = s.get(scene.door);
  const bounce = s.get(scene.bounce);
  const arrow = s.get(scene.arrow);
  const back = s.get(scene.back);
  const drawers = s.get(scene.drawers);
  const savedTag = s.get(scene.savedTag);
  const off = s.get(scene.off);
  const ticks = s.get(scene.ticks);
  const goalTag = s.get(scene.goalTag);
  const oneMark = s.get(scene.oneMark);
  const dial2 = s.get(scene.dial2);
  const score2 = s.get(scene.score2);
  const solid = s.get(scene.solid);
  const hookSeg = s.get(scene.hookSeg);
  const ask = s.get(scene.ask);
  const l6Out = s.get(scene.l6Out);
  const others = s.get(scene.others);
  const bound = s.get(scene.bound);
  const steps = s.get(scene.steps);
  const why = s.get(scene.why);
  const l8Out = s.get(scene.l8Out);
  const shine = s.get(scene.shine);
  const hush = s.get(scene.hush);
  const route = s.get(scene.route);
  const flow9 = s.get(scene.flow9);
  const few = s.get(scene.few);
  const l9Out = s.get(scene.l9Out);
  const book = s.get(scene.book);
  const off10 = s.get(scene.off10);
  const flick = s.get(scene.flick);
  const forgot = s.get(scene.forgot);
  const kept = s.get(scene.kept);
  const gone = s.get(scene.gone);

  const frameO = frame <= 1 ? 1 : 1 - (frame - 1);
  const inCase = t >= T.l3 && t < T.so7 + 0.6;
  // seats in row E booked one after another
  const booked = (c: number) => clamp(book * 3 - E_SEATS.indexOf(c) * 0.9);

  // copy
  const copyPower = Math.min(power, 1 - 0.85 * off, 1 - 0.85 * off10);
  const copySeat = (r: number, c: number): SeatLook => {
    if (r === ROW_E && E_SEATS.includes(c)) {
      if (t >= T.l10) {
        // amber, then slate (free again), then red
        if (forgot > 0) return { amber: 1 - clamp(forgot), red: clamp(forgot - 1) };
        return { amber: booked(c) };
      }
      if (t > T.remember - 0.1 && t < T.l3) return { outline: bump(t, T.remember, T.remember + 1.0) * 0.8 };
    }
    return {};
  };
  const copyLever = (i: number): LeverLook | null => {
    const look: LeverLook = {};
    if (i === 20 && t > T.behave - 0.1 && t < T.l3) look.hi = bump(t, T.behave, T.behave + 1.2);
    const rank = SOLID_RANK.get(i) ?? 999;
    if (t >= T.thirtyOne - 0.1 && t < T.l9 && rank < SOLID_N) look.solid = clamp(solid * SOLID_N * 1.05 - rank);
    if (bound > 0 && !COVERED(i)) look.socket = bound;
    const k = FEW.indexOf(i);
    if (k >= 0 && few > 0) look.solid = clamp(few * FEW.length * 1.2 - k);
    return look.hi || look.solid || look.socket ? look : null;
  };
  const stepsCut = cutPolyline(STEPS, steps);
  const copyGlass = (
    <g>
      <SeatMap id={`${ID}-copymap`} {...CAB_MAP} seat={copySeat} letters={copy.scale >= 0.9 && t < T.l9} onlyRow={ROW_E} />
      {shine > 0.01 && (
        <rect x={GLASS.x + 2} y={GLASS.y + 2} width={GLASS.w - 4} height={GLASS.h - 4} rx={8} fill={COPY} opacity={0.1 * span(shine, 0.4, 1)} />
      )}
      {steps > 0 && l8Out < 1 && (
        <g opacity={1 - l8Out}>
          {stepsCut.pts.map((p, k) =>
            k % 3 === 0 ? <ellipse key={k} cx={p[0] + (k % 6 === 0 ? -5 : 5)} cy={p[1]} rx={4} ry={6} fill={AGENT} opacity={0.8} /> : null,
          )}
          {why > 0.01 && (
            <text x={STEPS[STEPS.length - 1][0] + 18} y={STEPS[STEPS.length - 1][1] - 12} fontSize={40 * why} fontWeight={800} fill={INK} textAnchor="middle" dominantBaseline="middle">
              ?
            </text>
          )}
        </g>
      )}
    </g>
  );

  // real (only in the last two lines)
  const realPower = 1 - 0.85 * off10;
  const realSeat = (r: number, c: number): SeatLook => {
    if (r === ROW_E && E_SEATS.includes(c) && t >= T.l10) return { amber: booked(c), glow: kept * (0.35 + 0.25 * Math.sin(t * 4)) * (1 - span(t, T.stay + 0.6, T.stay + 1.2) * 0.5) };
    return {};
  };
  const routeCut = cutPolyline(STEPS, route);
  const realGlass = (
    <g>
      <SeatMap id={`${ID}-realmap`} {...CAB_MAP} seat={realSeat} letters={false} />
      {shine > 0.01 && (
        <g opacity={shine}>
          <rect x={GLASS.x + 2} y={GLASS.y + 2} width={GLASS.w - 4} height={GLASS.h - 4} rx={8} fill="#dfe9ff" opacity={0.14} />
          <rect x={GLASS.x + 1} y={GLASS.y + 1} width={GLASS.w - 2} height={GLASS.h - 2} rx={9} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={0.7} />
        </g>
      )}
      {route > 0 && l9Out < 1 && <Trail pts={routeCut.pts} color={AMBER} width={3} opacity={1 - l9Out} />}
      {route > 0 && route < 1 && <circle cx={routeCut.tip[0]} cy={routeCut.tip[1]} r={6} fill={AMBER_HI} />}
    </g>
  );

  // cursor: in the copy's units, except when it walks to the door
  const out = s.get(scene.out);
  const inside = onCab(copy, cur.x, cur.y);
  const doorPt: Pt = [GATE_P[0] - 14 - bump(bounce, 0, 1) * 30, GATE_P[1] + 4];
  const beyond: Pt = [DOOR.x + DOOR.w + 70, GATE_P[1] + 4];
  // the arrow back into the copy: a curve over the frame's edge
  const backEnd = onCab(copy, 210, 190);
  const backCtl: Pt = [(doorPt[0] + backEnd[0]) / 2 + 30, Math.min(doorPt[1], backEnd[1]) - 150];
  const quad = (u: number): Pt => [
    (1 - u) * (1 - u) * doorPt[0] + 2 * u * (1 - u) * backCtl[0] + u * u * backEnd[0],
    (1 - u) * (1 - u) * doorPt[1] + 2 * u * (1 - u) * backCtl[1] + u * u * backEnd[1],
  ];
  let curPt: Pt;
  if (back > 0) curPt = quad(back);
  else if (out <= 1) curPt = [lerp(inside[0], doorPt[0], out), lerp(inside[1], doorPt[1], out)];
  else curPt = [lerp(doorPt[0], beyond[0], out - 1), lerp(doorPt[1], beyond[1], out - 1)];
  const curPress = Math.max(bump(t, T.behave, T.behave + 0.45), bump(t, T.react, T.react + 0.45), bump(t, T.remember, T.remember + 0.45), bump(t, T.saved, T.saved + 0.45));

  // trace flowing into the copy: at "start", and again on "to follow" from the real site
  const flowDots = (u: number, a: Pt, b: Pt, lift: number): Pt[] => {
    const pts: Pt[] = [];
    if (u <= 0 || u >= 1) return pts;
    for (let k = 0; k < 7; k++) {
      const v = u * 1.4 - k * 0.07;
      if (v < 0 || v > 1) continue;
      pts.push([lerp(a[0], b[0], v), lerp(a[1], b[1], v) - Math.sin(v * Math.PI) * lift]);
    }
    return pts;
  };
  const flowPts = [
    ...flowDots(flowIn, [40, 120], onCab(copy, CABW / 2, 30), 60),
    ...flowDots(flow9, onCab(real, 270, 90), onCab(copy, 70, 90), 90),
  ];

  // the frame
  const sweepPts = frameSeg(0, Math.max(0.0001, hours));
  const remainPts = frameSeg(Math.max(hours, 1), 16);
  const hookPts = frameSeg(HOOK_FROM, GOAL_END);
  const longPts = frameSeg(1, HOOK_FROM);
  const onePt = cutPolyline(FR_PTS, 1 / 16).tip;
  const endPt = cutPolyline(FR_PTS, Math.max(hours, 0.01) / 16).tip;
  const hookMid = cutPolyline(FR_PTS, (HOOK_FROM + GOAL_END) / 32).tip;

  const realShow = real.x > -200 ? 1 : 0;
  const gateA = lerp(-90, 0, Math.min(1, gate)); // bar swings down from upright to across the doorway
  const gateFlash = bump(bounce, 0, 0.6);

  return (
    <g>
      <Camera {...s.get(scene.cam)}>
        {/* other sites, outlined */}
        {others > 0.01 && OTHERS.map((p, i) => <MiniCab key={i} x={p[0]} y={p[1]} lit={0} dash opacity={others * clamp(others * 3 - (i % 12) * 0.12) * 0.8} />)}

        {/* the frame of sixteen hours */}
        {frame > 0 && frameO > 0.01 && (
          <g opacity={frameO}>
            <TimerFrame x0={FR.x0} y0={FR.y0} x1={FR.x1} y1={FR.y1} r={26} draw={Math.min(1, frame)} sweep={0} />
            {unused > 0.01 && hours < 15.9 && <path d={pathD(remainPts)} stroke={AGENT} strokeWidth={8} fill="none" opacity={0.14 * unused} strokeLinecap="round" />}
            {hours > 0.01 && (
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={pathD(sweepPts)} stroke={AGENT} strokeWidth={14} opacity={0.12} />
                <path d={pathD(sweepPts)} stroke={AGENT} strokeWidth={4} />
                {ask > 0.01 && <path d={pathD(longPts)} stroke={AGENT} strokeWidth={12} opacity={0.22 * ask * (0.7 + 0.3 * Math.sin(t * 3))} />}
                <circle cx={endPt[0]} cy={endPt[1]} r={6} fill={AGENT} stroke="#0b0e15" strokeWidth={2} />
              </g>
            )}
            {hookSeg > 0.01 && (
              <g opacity={hookSeg} fill="none" strokeLinecap="round">
                <path d={pathD(hookPts)} stroke="#ffffff" strokeWidth={18} opacity={0.2 + 0.08 * Math.sin(t * 4)} />
                <path d={pathD(hookPts)} stroke="#ffffff" strokeWidth={7} />
              </g>
            )}
            {oneMark > 0.01 && (
              <g opacity={oneMark}>
                <circle cx={onePt[0]} cy={onePt[1]} r={7} fill="#0b0e15" stroke={INK} strokeWidth={2.5} />
                <Label x={onePt[0]} y={onePt[1] - 28} size={24} color={INK}>
                  1 h
                </Label>
              </g>
            )}
            <Tag x={640} y={FR.y1} size={24} anchor="middle" chars={22} opacity={goalTag}>
              Goal rule on, one site
            </Tag>
          </g>
        )}

        {/* the exit door and the hook: a gate across the doorway */}
        {door > 0.01 && (
          <g opacity={door}>
            <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} rx={5} fill="#0b0e15" stroke={DIM} strokeWidth={2.5} />
            <path d={`M${DOOR.x + 9},${DOOR.y + DOOR.h} V${DOOR.y + 9} H${DOOR.x + DOOR.w - 9} V${DOOR.y + DOOR.h}`} stroke={DIM} strokeWidth={1.5} fill="none" opacity={0.6} />
            <Label x={DOOR.x + DOOR.w / 2} y={DOOR.y + DOOR.h + 24} size={20} color={DIM}>
              Exit
            </Label>
            {gate > 0.01 && (
              <g>
                <line x1={GATE_P[0]} y1={GATE_P[1]} x2={GATE_P[0]} y2={DOOR.y + DOOR.h} stroke={INK} strokeWidth={5} strokeLinecap="round" />
                <g transform={`rotate(${gateA},${GATE_P[0]},${GATE_P[1]})`}>
                  {gateFlash > 0.05 && <rect x={GATE_P[0] - 6} y={GATE_P[1] - 12} width={DOOR.w + 36} height={24} rx={12} fill="#ffffff" opacity={0.25 * gateFlash} />}
                  <rect x={GATE_P[0]} y={GATE_P[1] - 6} width={DOOR.w + 26} height={12} rx={6} fill={INK} />
                  {[0, 1, 2].map((k) => (
                    <rect key={k} x={GATE_P[0] + 14 + k * 24} y={GATE_P[1] - 6} width={10} height={12} fill="#0b0e15" opacity={0.55} />
                  ))}
                </g>
                <circle cx={GATE_P[0]} cy={GATE_P[1]} r={8} fill={INK} stroke="#0b0e15" strokeWidth={2} />
              </g>
            )}
            <Label x={DOOR.x + DOOR.w / 2} y={DOOR.y - 30} size={32} weight={800} color={gateFlash > 0.1 ? '#ffffff' : INK} opacity={span(gate, 0.3, 1)}>
              Hook
            </Label>
          </g>
        )}
        {arrow > 0.01 && arrow < 2 && (() => {
          const n = 28;
          const upto = Math.min(1, arrow);
          const pts: Pt[] = [];
          for (let k = 0; k <= n; k++) pts.push(quad((k / n) * upto * 0.94));
          const tip = pts[pts.length - 1];
          const prev = pts[pts.length - 3] ?? pts[0];
          const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
          const ah = 14;
          return (
            <g opacity={arrow <= 1 ? 1 : 1 - (arrow - 1)} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={pathD(pts)} stroke={INK} strokeWidth={3} strokeDasharray="8 7" />
              <path
                d={`M${tip[0] - ah * Math.cos(ang - 0.45)},${tip[1] - ah * Math.sin(ang - 0.45)} L${tip[0]},${tip[1]} L${tip[0] - ah * Math.cos(ang + 0.45)},${tip[1] - ah * Math.sin(ang + 0.45)}`}
                stroke={INK}
                strokeWidth={3.5}
              />
            </g>
          );
        })()}

        {/* the real site (lines 9, 10) */}
        {realShow > 0 && (
          <Cabinet id={`${ID}-real`} {...real} glass={realGlass} bayOpen={0} power={realPower} bulbs={t / 9} sign="Real site" />
        )}
        {realShow > 0 && hush > 0.01 && (() => {
          // the hidden rules: the smoked bay stays shut and flat
          const a = onCab(real, BAY.x, BAY.y);
          const b = onCab(real, BAY.x + BAY.w, BAY.y + BAY.h);
          return <rect x={a[0]} y={a[1]} width={b[0] - a[0]} height={b[1] - a[1]} rx={8} fill="#05070b" opacity={0.45 * hush} />;
        })()}

        {/* the copy */}
        <Cabinet id={`${ID}-copy`} {...copy} variant="copy" glass={copyGlass} lever={copyLever} power={copyPower} sign="Copy" />
        {bound > 0.01 && l8Out < 1 && (
          <g opacity={1 - l8Out}>
            {(() => {
              const a = onCab(copy, BAY.x + 4, BAY.y + 4);
              const lastCovered = leverAt(95);
              const bx = onCab(copy, lastCovered.x + 5, 0)[0];
              const b = onCab(copy, BAY.x + BAY.w - 4, leverAt(82).y0 - 6);
              const c = onCab(copy, 0, BAY.y + BAY.h - 4)[1];
              const pts: Pt[] = [a, [b[0], a[1]], [b[0], b[1]], [bx, b[1]], [bx, c], [a[0], c], a];
              return <path d={pathD(cutPolyline(pts, bound).pts)} stroke={AMBER_HI} strokeWidth={2.5} fill="none" strokeDasharray="7 4" />;
            })()}
          </g>
        )}

        {/* the agent */}
        <Cursor x={curPt[0]} y={curPt[1]} size={1.05} opacity={curOn} press={curPress} />
        {flowPts.map((p, k) => (
          <circle key={k} cx={p[0]} cy={p[1]} r={6 - (k % 7) * 0.6} fill={AMBER} opacity={0.9 - (k % 7) * 0.1} />
        ))}
      </Camera>

      {/* line 0 and 1: the dial and eighteen sites */}
      {dial > 0.01 && (
        <g opacity={dial}>
          <Dial cx={DIAL.x} cy={DIAL.y} r={DIAL.r} value={score} opacity={1} />
          <Label x={DIAL.x - DIAL.r} y={DIAL.y + 30} size={22} color={DIM}>
            0
          </Label>
          <Label x={DIAL.x + DIAL.r} y={DIAL.y + 30} size={22} color={DIM}>
            100%
          </Label>
          <Label x={DIAL.x} y={66} size={26} color={INK} opacity={s.get(scene.dialTitle)}>
            Tests passed, average of 18 sites
          </Label>
          {tick28 > 0.01 && (() => {
            // a hollow tick where the score was without the trace
            const a = dialAngle(2.8) * 2 * Math.PI;
            const r0 = DIAL.r - 22;
            const r1 = DIAL.r + 22;
            const ox = Math.sin(a);
            const oy = -Math.cos(a);
            return (
              <g opacity={clamp(tick28)}>
                <line x1={DIAL.x + r0 * ox} y1={DIAL.y + r0 * oy} x2={DIAL.x + r1 * ox} y2={DIAL.y + r1 * oy} stroke="#0b0e15" strokeWidth={9} strokeLinecap="round" />
                <line x1={DIAL.x + r0 * ox} y1={DIAL.y + r0 * oy} x2={DIAL.x + r1 * ox} y2={DIAL.y + r1 * oy} stroke={INK} strokeWidth={9} strokeLinecap="round" opacity={0.9} />
                <line x1={DIAL.x + (r0 + 2) * ox} y1={DIAL.y + (r0 + 2) * oy} x2={DIAL.x + (r1 - 2) * ox} y2={DIAL.y + (r1 - 2) * oy} stroke="#0b0e15" strokeWidth={4} strokeLinecap="round" />
                <Label x={DIAL.x + (r1 + 10) * ox - 6} y={DIAL.y + (r1 + 10) * oy - 4} size={24} anchor="end" color={INK}>
                  2.8%
                </Label>
              </g>
            );
          })()}
          {score > 0.05 && (() => {
            const a = dialAngle(score) * 2 * Math.PI;
            const pulse = 0.5 + 0.5 * Math.sin(t * 3);
            return <circle cx={DIAL.x + DIAL.r * Math.sin(a)} cy={DIAL.y - DIAL.r * Math.cos(a)} r={12 + 6 * pulse} fill={COPY} opacity={0.18 + 0.12 * pulse} />;
          })()}
          <Label x={DIAL.x} y={DIAL.y - 34} size={92} weight={800} color={COPY} opacity={scoreOn}>
            9.8%
          </Label>
          <Label x={DIAL.x} y={DIAL.y + 30} size={28} weight={700} color={AGENT} opacity={s.get(scene.grok)}>
            Grok 4.6
          </Label>
        </g>
      )}
      {sites > 0.01 && (
        <g opacity={sites * dial}>
          {SITES.map((st, i) => {
            const lit = st.fromZero ? clamp(wake * 8 - [1, 4, 6, 9, 11, 14, 16].indexOf(i)) : st.improved ? 1 : 0.35;
            return (
              <g key={i}>
                <MiniCab x={siteX(i)} y={SITE_Y} lit={lit} zero={st.fromZero ? 1 - lit : 0} opacity={clamp(sites * 3 - i * 0.1)} />
                {st.fromZero && wake > 0 && wake < 1 && (() => {
                  const u = clamp(wake * 8 - [1, 4, 6, 9, 11, 14, 16].indexOf(i));
                  return u > 0 && u < 1 ? <circle cx={siteX(i)} cy={SITE_Y} r={10 + 16 * u} fill="none" stroke={COPY} strokeWidth={2} opacity={1 - u} /> : null;
                })()}
                {st.improved && (
                  <path d={`M${siteX(i) - 7},${SITE_Y - 26} l7,-9 l7,9 Z`} fill={RIGHT} opacity={marks} />
                )}
              </g>
            );
          })}
          <Label x={siteX(0) - 12} y={SITE_Y - 52} size={26} anchor="start" color={INK}>
            18 sites
          </Label>
          <Label x={siteX(17) + 12} y={SITE_Y - 52} size={24} anchor="end" color={RIGHT} opacity={marks}>
            ▲ 10 improved
          </Label>
          <Label x={(siteX(0) + siteX(17)) / 2} y={SITE_Y + 52} size={26} color={INK} opacity={span(t, T.sevenOf, T.sevenOf + 0.5)}>
            7 of the 10 had scored zero
          </Label>
        </g>
      )}

      {/* line 2 */}
      <Label x={MID.x - CABW * 0.45 - 40} y={200} size={34} weight={800} anchor="end" color={COPY} opacity={s.get(scene.starts)}>
        Starts.
      </Label>
      <Label x={MID.x - CABW * 0.45 - 40} y={250} size={28} anchor="end" color={INK} opacity={s.get(scene.behaves)}>
        Doesn't behave.
      </Label>

      {/* line 3 */}
      <Label x={FR.x0 - 30} y={200} size={34} weight={800} anchor="end" color={AGENT} opacity={s.get(scene.quits)}>
        Stops early
      </Label>
      <Label x={FR.x0 - 30} y={400} size={28} anchor="end" color={DIM} opacity={s.get(scene.unusedTag) * (inCase ? 1 : 0)}>
        Unused
      </Label>
      <Label x={FR.x1 + 30} y={150} size={34} weight={700} anchor="start" color={INK} opacity={s.get(scene.sixteenTag) * (inCase ? 1 : 0)}>
        16 hours
      </Label>

      {/* line 5: saved data */}
      {(savedTag > 0.01 || drawers > 0.01) && drawers < 3 && (
        <g opacity={drawers <= 2 ? 1 : 1 - (drawers - 2)}>
          <Label x={300} y={150} size={30} weight={700} anchor="middle" color={INK} opacity={savedTag}>
            Saved data
          </Label>
          {['Orders', 'Accounts'].map((w, k) => {
            const u = clamp(drawers - k);
            if (u <= 0) return null;
            const x = lerp(FR.x0 - 20, 190, u);
            const y = 200 + k * 86;
            const lampOn = 1 - 0.85 * off;
            const tk = clamp(ticks - k);
            return (
              <g key={w} opacity={clamp(u * 2)}>
                <rect x={x} y={y} width={220} height={64} rx={10} fill="#141a26" stroke={AMBER} strokeOpacity={0.7} strokeWidth={1.5} />
                <circle cx={x + 30} cy={y + 32} r={12} fill={AMBER} opacity={0.25 * lampOn} />
                <circle cx={x + 30} cy={y + 32} r={6} fill={AMBER_HI} opacity={lampOn} />
                <Label x={x + 52} y={y + 33} size={28} anchor="start" color={INK} opacity={0.4 + 0.6 * lampOn}>
                  {w}
                </Label>
                {tk > 0.01 && (
                  <path
                    d={pathD(cutPolyline([[x + 236, y + 32], [x + 248, y + 45], [x + 272, y + 17]], tk).pts)}
                    stroke={RIGHT}
                    strokeWidth={6}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            );
          })}
          {(() => {
            const o = span(t, T.survived - 0.3, T.survived);
            const ring = clamp((t - T.survived - 0.2) / 0.9);
            return (
              <g opacity={o}>
                {ring > 0 && ring < 1 && <circle cx={300} cy={410} r={34 + 30 * ring} fill="none" stroke={AGENT} strokeWidth={2} opacity={1 - ring} />}
                <PowerGlyph x={300} y={410} size={44} on={1} />
                <Label x={300} y={462} size={26} color={INK}>
                  Restart
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 6 */}
      {l6Out < 1 && (
        <g opacity={1 - l6Out}>
          <Label x={FR.x0 - 30} y={endPt[1]} size={32} weight={700} anchor="end" color={AGENT} opacity={s.get(scene.elevenTag)}>
            about 11 h
          </Label>
          {dial2 > 0.01 && (
            <g opacity={dial2}>
              <Dial cx={DIAL2.x} cy={DIAL2.y} r={DIAL2.r} value={score2} opacity={1} width={12} />
              <Label x={DIAL2.x} y={DIAL2.y - 44} size={70} weight={800} color={COPY} opacity={span(score2, 25, 31)}>
                31%
              </Label>
              <Label x={DIAL2.x} y={DIAL2.y - 44} size={70} weight={800} color={DIM} opacity={1 - span(score2, 0, 8)}>
                0%
              </Label>
              <Label x={DIAL2.x} y={DIAL2.y - DIAL2.r - 52} size={26} color={INK}>
                Tests passed
              </Label>
              <Label x={DIAL2.x} y={DIAL2.y + 4} size={22} color={DIM} opacity={span(score2, 25, 31)}>
                from 0%
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 7: the hook's share, and the question over the rest */}
      {frame < 2 && (
        <g opacity={frameO}>
          <Label x={FR.x0 - 30} y={hookMid[1]} size={30} weight={700} anchor="end" color="#ffffff" opacity={hookSeg}>
            Hook: under 1 h
          </Label>
          {ask > 0.01 && (
            <g opacity={clamp(ask)}>
              <Label x={FR.x1 + 74} y={258} size={84 * Math.min(1.15, ask)} weight={800} color={INK}>
                ?
              </Label>
              <Label x={FR.x1 + 32} y={336} size={30} weight={700} anchor="start" color={AGENT}>
                Goal rule
              </Label>
            </g>
          )}
        </g>
      )}
      {s.get(scene.oneTag) > 0.01 && (
        <g opacity={s.get(scene.oneTag)}>
          <Label x={MID.x - CABW * 0.45 - 40} y={190} size={34} weight={800} anchor="end" color={INK}>
            One site.
          </Label>
          <Label x={MID.x - CABW * 0.45 - 40} y={236} size={34} weight={800} anchor="end" color={INK}>
            One model.
          </Label>
        </g>
      )}
      <Label x={MID.x + CABW * 0.45 + 40} y={300} size={26} anchor="start" color={COPY} opacity={others}>
        other sites
      </Label>

      {/* line 8 */}
      <Label x={MID.x - CABW * 0.45 - 40} y={200} size={34} weight={800} anchor="end" opacity={s.get(scene.limits)}>
        Limits
      </Label>
      {bound > 0.01 && l8Out < 1 && (
        <Label x={MID.x + CABW * 0.45 + 30} y={onCab(MID, 0, BAY.y + 30)[1]} size={26} anchor="start" color={AMBER_HI} opacity={span(bound, 0.5, 1) * (1 - l8Out)}>
          Predefined
        </Label>
      )}
      {bound > 0.01 && l8Out < 1 && (
        <Label x={MID.x + CABW * 0.45 + 30} y={onCab(MID, 0, BAY.y + 90)[1]} size={24} anchor="start" color={DIM} opacity={span(bound, 0.7, 1) * (1 - l8Out)}>
          not covered
        </Label>
      )}
      {s.get(scene.linksTag) > 0.01 && l8Out < 1 && (
        <g opacity={s.get(scene.linksTag) * (1 - l8Out)}>
          <Label x={MID.x - CABW * 0.45 - 40} y={290} size={28} anchor="end" color={INK}>
            Links, not
          </Label>
          <Label x={MID.x - CABW * 0.45 - 40} y={326} size={28} anchor="end" color={INK}>
            proof of cause
          </Label>
        </g>
      )}

      {/* line 9: between the two cabinets */}
      {l9Out < 1 && (
        <g opacity={1 - l9Out}>
          <g opacity={s.get(scene.pageTag)}>
            <Label x={640} y={END_L.y + GLASS.y + 92} size={24} color={DIM}>
              Page:
            </Label>
            <Label x={640} y={END_L.y + GLASS.y + 126} size={30} weight={800} color="#ffffff">
              easy to see
            </Label>
          </g>
          <g opacity={s.get(scene.rulesTag)}>
            <Label x={640} y={END_L.y + BAY.y + 34} size={24} color={DIM}>
              Rules:
            </Label>
            <Label x={640} y={END_L.y + BAY.y + 68} size={30} weight={800} color={INK}>
              hidden
            </Label>
          </g>
        </g>
      )}

      {/* line 10: the question, a restart flicker, and what each map kept */}
      {flick > 0 && flick < 1 && (
        <g>
          <defs>
            <linearGradient id={`${ID}-flick`} x1="0" x2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity={0} />
              <stop offset="0.5" stopColor="#dfe9ff" stopOpacity={0.22} />
              <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <rect x={lerp(-260, 1280, flick)} y={40} width={260} height={500} fill={`url(#${ID}-flick)`} />
        </g>
      )}
      {s.get(scene.ask10) > 0.01 && (
        <g opacity={s.get(scene.ask10)}>
          <Label x={640} y={END_ROW_E - 24} size={34} weight={800} color={INK}>
            Do the seats
          </Label>
          <Label x={640} y={END_ROW_E + 20} size={34} weight={800} color={INK}>
            stay taken?
          </Label>
          <PowerGlyph x={640} y={END_ROW_E + 110} size={44} on={1 - off10} opacity={span(t, T.restart - 0.4, T.restart - 0.05)} />
          <Label x={640} y={END_ROW_E + 162} size={24} color={INK} opacity={span(t, T.restart - 0.4, T.restart - 0.05)}>
            Restart
          </Label>
        </g>
      )}
      {kept > 0.01 && (
        <Label x={END_L.x - CABW / 2 - 18} y={END_ROW_E} size={30} weight={800} anchor="end" color={AMBER_HI} opacity={kept}>
          Kept
        </Label>
      )}
      {gone > 0.01 && (
        <g opacity={gone}>
          <Label x={END_R.x + CABW / 2 + 18} y={END_ROW_E} size={36} weight={800} anchor="start" color={FAIL}>
            Gone
          </Label>
          <Tag x={END_R.x} y={END_R.y + CABH + 10} size={24} anchor="middle" chars={15}>
            An example copy
          </Tag>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

// The Seats Stay Taken, chapter 2: the seat map is the glass front of a sealed cabinet the agent can only press.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AGENT,
  AMBER,
  AMBER_HI,
  BAY,
  CABW,
  CAB_MAP,
  COPY,
  Cabinet,
  Cursor,
  DIM,
  FAIL,
  FONT,
  GLASS,
  INK,
  Label,
  Leader,
  Padlock,
  PowerGlyph,
  RIGHT,
  ROW_E,
  SeatMap,
  TEST,
  Tag,
  Trail,
  bump,
  clamp,
  cutPolyline,
  lerp,
  leverAt,
  onCab,
  pathD,
  seatX,
  seatY,
  span,
} from './cast';
import type { CabPose, LeverLook, Pt, SeatLook } from './cast';

const voice = voiceTrack(recording);
const ID = 'seats-stay-taken-2';

const T = {
  browser: voice.on(0, 'browser'),
  click: voice.on(0, 'click'),
  type: voice.on(0, 'type'),
  move: voice.on(0, 'move'),
  shots: voice.on(0, 'screenshots'),
  l1: voice.at(1),
  machinery: voice.on(1, 'machinery'),
  scripts: voice.on(1, 'scripts'),
  raw: voice.on(1, 'raw'),
  replies: voice.on(1, 'replies'),
  blocked: voice.on(1, 'blocked'),
  l2: voice.at(2),
  vending: voice.on(2, 'vending'),
  front: voice.on(2, 'glass front'),
  pick: voice.on(2, 'what you can pick'),
  press: voice.on(2, 'press a button'),
  happens: voice.on(2, 'happens inside'),
  l3: voice.at(3),
  signup: voice.on(3, 'sign-up'),
  boxes: voice.on(3, 'boxes'),
  button: voice.on(3, 'button'),
  entries: voice.on(3, 'which entries'),
  later: voice.on(3, 'still there later'),
  l4: voice.at(4),
  pressing: voice.on(4, 'pressing'),
  book: voice.on(4, 'Book a seat'),
  thisPage: voice.on(4, 'this page'),
  otherPages: voice.on(4, 'other pages'),
  person: voice.on(4, 'another person'),
  l5: voice.at(5),
  paths: voice.on(5, 'pick which paths'),
  missed: voice.on(5, 'missed'),
  l6: voice.at(6),
  goBack: voice.on(6, 'go back'),
  realSite: voice.on(6, 'real site'),
  builds: voice.on(6, 'builds'),
  noScore: voice.on(6, 'no score'),
  hidden: voice.on(6, 'hidden tests run'),
  frozen: voice.on(6, 'frozen'),
  l7: voice.at(7),
  three: voice.on(7, 'three kinds'),
  single: voice.on(7, 'single pages'),
  whole: voice.on(7, 'whole workflows'),
  restart: voice.on(7, 'survives a restart'),
  l8: voice.at(8),
  quarter: voice.on(8, 'quarter'),
  marked: voice.on(8, 'marked screenshot regions'),
  fallShort: voice.on(8, 'Fall short'),
  zero: voice.on(8, 'scores zero'),
  works: voice.on(8, 'everything else works'),
  out8: voice.end(8) + 0.6,
  l9: voice.at(9),
  eightyFive: voice.on(9, 'eighty-five percent'),
  run: voice.on(9, 'workflows in a real browser'),
  ourCount: voice.on(9, 'by our count'),
  does: voice.on(9, 'what a site does'),
  lastWord: voice.on(9, 'does'),
};

// ───────────────────────── geometry ─────────────────────────
// The cabinet at full scale is 440 tall: 61% of the stage, its foot and shadow ending near y = 512.
const SOLO: CabPose = { x: 640, y: 50, scale: 1 };
// from line 6: the real site on the left, the copy beside it, a column on the right for what is said about them
const PAIR_REAL: CabPose = { x: 240, y: 50, scale: 1 };
const PAIR_COPY: CabPose = { x: 600, y: 50, scale: 1 };
const COL_X = 812;
const COL_C = 1030;
const GLASS_C = { x: GLASS.x + GLASS.w / 2, y: GLASS.y + GLASS.h / 2 };
const BAY_C = { x: BAY.x + BAY.w / 2, y: BAY.y + BAY.h / 2 };

const seatAt = (r: number, c: number): Pt => [seatX(CAB_MAP, c), seatY(CAB_MAP, r)];
/** E3, pressed; E2 and E4 beside it, as in chapter 1. */
const BOOK_SEAT: [number, number] = [ROW_E, 2];
const isBooked = (r: number, c: number) => r === ROW_E && c >= 1 && c <= 3;
const PRESS_SEAT: [number, number] = [5, 2];
// the marked screenshot region: row E's three booked seats, in glass units
const REGION = (() => {
  const x0 = seatX(CAB_MAP, 1) - CAB_MAP.pitch * 0.37 - 7;
  const x1 = seatX(CAB_MAP, 3) + CAB_MAP.pitch * 0.37 + 7;
  const yc = seatY(CAB_MAP, ROW_E) + CAB_MAP.pitch * 0.04;
  return { x: x0, y: yc - CAB_MAP.pitch * 0.3 - 7, w: x1 - x0, h: CAB_MAP.pitch * 0.6 + 14 };
})();
// row E's band on the glass, for drawing the copy's row a few pixels off
const BAND = { y0: seatY(CAB_MAP, ROW_E) - CAB_MAP.pitch * 0.5, y1: seatY(CAB_MAP, ROW_E) + CAB_MAP.pitch * 0.5 };
const OFF_PX = 5;

// line 9: a hundred test cards, 85 of them browser workflows, 21 of those also comparing screenshots
const G9 = { x0: 112, y0: 44, pitch: 46, card: 38 };
const card9 = (i: number): Pt => [G9.x0 + (i % 10) * G9.pitch + G9.card / 2, G9.y0 + Math.floor(i / 10) * G9.pitch + G9.card / 2];
const LIT9 = 85;
const CAM9 = 21; // cards 0..20: rows 0 and 1, and the first card of row 2
const THREAD9: Pt[] = [[-14, 13], [-6, 1], [3, 9], [14, -5]];
const CAM_OUTLINE: Pt[] = (() => {
  const p = G9.pitch;
  const x0 = G9.x0 - 6;
  const y0 = G9.y0 - 6;
  const x1 = G9.x0 + 9 * p + G9.card + 6;
  const yRow2 = G9.y0 + p + G9.card + 4;
  const yEnd = G9.y0 + 2 * p + G9.card + 6;
  const xCol1 = G9.x0 + G9.card + 4;
  return [[x0, y0], [x1, y0], [x1, yRow2], [xCol1, yRow2], [xCol1, yEnd], [x0, yEnd]];
})();

// line 5: the front as a grid of small unlabeled buttons, in glass units
const GRID = { x0: GLASS.x + 30, y0: GLASS.y + 34, cols: 11, rows: 8, pitch: 24 };
const cellAt = (c: number, r: number): Pt => [GRID.x0 + c * GRID.pitch, GRID.y0 + r * GRID.pitch];
// the few the agent tries, one connected path
const TRY_CELLS: [number, number][] = [
  [1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [4, 3], [5, 3], [6, 3], [6, 4], [6, 5], [7, 5], [8, 5], [8, 6],
];
const TRY_PTS: Pt[] = TRY_CELLS.map(([c, r]) => cellAt(c, r));
const tryIndex = new Map(TRY_CELLS.map(([c, r], i) => [`${c}-${r}`, i]));
// a few it never pressed, which blink once
const MISSED = new Set(['9-1', '0-5', '10-3', '2-7', '9-7', '6-0']);

// the workflow probe's walk through the copy's levers, in cabinet units
const WALK: Pt[] = (
  [
    [BAY.x + 8, leverAt(0).y0 + 11],
    [BAY.x + BAY.w - 10, leverAt(0).y0 + 11],
    [BAY.x + BAY.w - 10, leverAt(41).y0 + 11],
    [BAY.x + 10, leverAt(41).y0 + 11],
    [BAY.x + 10, leverAt(82).y0 + 11],
    [BAY.x + BAY.w - 10, leverAt(82).y0 + 11],
  ] as Pt[]
);

// line 8: the result column, right of the copy
const CARD_X0 = COL_X + 6;
const CARD_Y = 60;
const SIM_Y = 248;
const ZERO_Y = 368;
const CHECK_Y = 462;

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // the camera stays home: the cabinet is at its final size, foot and shadow in view, from the first frame
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const bodyIn = tl.channel('bodyIn', 1);

  const real = tl.channel('real', { ...SOLO });
  tl.tween(real, { ...PAIR_REAL }, { at: T.goBack, dur: 1.2, ease: ease.move });
  const realSign = tl.channel('realSign', 0);
  tl.tween(realSign, 1, { at: T.realSite, dur: 0.5, ease: ease.enter });
  const realOut = tl.channel('realOut', 0);
  tl.tween(realOut, 1, { at: T.out8, dur: 0.4, ease: ease.enter });
  const twin = tl.channel('twin', { ...PAIR_COPY, y: PAIR_COPY.y + 60 });
  tl.tween(twin, { ...PAIR_COPY }, { at: T.builds, dur: 1.2, ease: ease.move });
  const twinIn = tl.channel('twinIn', 0);
  tl.tween(twinIn, 1, { at: T.builds, dur: 1.0, ease: ease.enter });
  tl.tween(twinIn, 0, { at: T.out8, dur: 0.4, ease: ease.enter });

  // cursor, in glass units of the real cabinet (except where noted)
  const cur = tl.channel('cur', { x: 250, y: 260 });
  const curOn = tl.channel('curOn', 0);
  tl.tween(curOn, 1, { at: 0.3, dur: 0.5, ease: ease.enter });
  const [bx, by] = seatAt(4, 5);
  tl.tween(cur, { x: bx, y: by }, { at: T.click - 0.4, dur: 0.38, ease: ease.move });
  tl.tween(cur, { x: seatAt(1, 2)[0], y: seatAt(1, 2)[1] }, { at: T.type, dur: 0.5, ease: ease.move });
  tl.tween(cur, { x: 300, y: 200 }, { at: T.move, dur: 0.6, ease: ease.move });
  tl.tween(curOn, 0, { at: T.l1 + 0.2, dur: 0.5, ease: ease.enter });
  const [px, py] = seatAt(...PRESS_SEAT);
  tl.set(cur, { x: px + 50, y: py + 40 }, T.l2);
  tl.tween(curOn, 1, { at: T.front, dur: 0.5, ease: ease.enter });
  tl.tween(cur, { x: px, y: py }, { at: T.press - 0.45, dur: 0.42, ease: ease.move });
  tl.tween(cur, { x: 250, y: 260 }, { at: T.press + 0.6, dur: 0.8, ease: ease.move });
  tl.tween(curOn, 0, { at: T.l3, dur: 0.4, ease: ease.enter });
  const [kx, ky] = seatAt(...BOOK_SEAT);
  tl.set(cur, { x: kx + 40, y: ky + 60 }, T.l4);
  tl.tween(curOn, 1, { at: T.l4 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(cur, { x: kx, y: ky }, { at: T.book - 0.45, dur: 0.42, ease: ease.move });
  tl.tween(curOn, 0, { at: T.l5, dur: 0.3, ease: ease.enter });
  const curGrid = tl.channel('curGrid', 0); // the cursor walking the buttons in line 5
  tl.tween(curGrid, 1, { at: T.l5 + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(curGrid, 0, { at: T.l6 - 0.3, dur: 0.4, ease: ease.enter });

  // line 0: page swipe and screenshot
  const swipe = tl.channel('swipe', 0);
  tl.tween(swipe, 1, { at: T.move, dur: 0.9, ease: ease.move });
  const shot = tl.channel('shot', 0);
  tl.tween(shot, 1, { at: T.shots, dur: 0.8, ease: ease.linear });
  const browserTag = tl.channel('browserTag', 0);
  tl.tween(browserTag, 1, { at: T.browser, dur: 0.5, ease: ease.enter });
  tl.tween(browserTag, 0, { at: T.l1, dur: 0.5, ease: ease.enter });

  // line 1: the machinery, then three locked plates
  const peek = tl.channel('peek', 0);
  tl.tween(peek, 0.55, { at: T.machinery, dur: 0.6, ease: ease.enter });
  tl.tween(peek, 0, { at: T.scripts + 0.2, dur: 0.6, ease: ease.enter });
  const plates = tl.channel('plates', 0);
  tl.tween(plates, 1, { at: T.scripts, dur: 0.6, ease: ease.move });
  tl.tween(plates, 2, { at: T.raw, dur: 0.6, ease: ease.move });
  tl.tween(plates, 3, { at: T.replies, dur: 0.6, ease: ease.move });
  const platesOut = tl.channel('platesOut', 0);
  tl.tween(platesOut, 1, { at: T.l2, dur: 0.6, ease: ease.enter });
  const blocked = tl.channel('blocked', 0);
  tl.tween(blocked, 1, { at: T.blocked, dur: 0.5, ease: ease.enter });
  tl.tween(blocked, 0, { at: T.l2, dur: 0.5, ease: ease.enter });

  // line 2: the vending machine
  const bulbs = tl.channel('bulbs', 0);
  tl.tween(bulbs, 40, { at: 0, dur: voice.duration, ease: ease.linear });
  const vend = tl.channel('vend', 0);
  tl.tween(vend, 1, { at: T.vending, dur: 1.2, ease: ease.linear });
  const seen = tl.channel('seen', 0);
  tl.tween(seen, 1, { at: T.pick, dur: 1.2, ease: ease.linear });
  const seenTag = tl.channel('seenTag', 0);
  tl.tween(seenTag, 1, { at: T.front, dur: 0.5, ease: ease.enter });
  tl.tween(seenTag, 0, { at: T.l3, dur: 0.5, ease: ease.enter });
  const dot = tl.channel('dot', 0);
  tl.tween(dot, 1, { at: T.press + 0.1, dur: 1.1, ease: ease.move });
  const hiddenTag = tl.channel('hiddenTag', 0);
  tl.tween(hiddenTag, 1, { at: T.happens, dur: 0.5, ease: ease.enter });
  tl.tween(hiddenTag, 0, { at: T.l3, dur: 0.5, ease: ease.enter });

  // line 3: the sign-up form
  const form = tl.channel('form', 0);
  tl.tween(form, 1, { at: T.signup, dur: 0.6, ease: ease.enter });
  tl.tween(form, 0, { at: T.l4, dur: 0.5, ease: ease.enter });
  const q1 = tl.channel('q1', 0);
  tl.tween(q1, 1, { at: T.entries, dur: 0.5, ease: ease.pop });
  const q2 = tl.channel('q2', 0);
  tl.tween(q2, 1, { at: T.later, dur: 0.5, ease: ease.pop });

  // line 4: press, then look in three places. E3 fills first, then E2 and E4; the three stay booked from here on
  const booked = tl.channel('booked', 0);
  tl.tween(booked, 1, { at: T.book, dur: 0.7, ease: ease.linear });
  const pressTag = tl.channel('pressTag', 0);
  tl.tween(pressTag, 1, { at: T.pressing, dur: 0.5, ease: ease.enter });
  tl.tween(pressTag, 0, { at: T.l5, dur: 0.5, ease: ease.enter });
  const look1 = tl.channel('look1', 0);
  tl.tween(look1, 1, { at: T.thisPage, dur: 0.6, ease: ease.enter });
  const look2 = tl.channel('look2', 0);
  tl.tween(look2, 1, { at: T.otherPages, dur: 0.7, ease: ease.move });
  const look3 = tl.channel('look3', 0);
  tl.tween(look3, 1, { at: T.person, dur: 0.7, ease: ease.move });
  const looksOut = tl.channel('looksOut', 0);
  tl.tween(looksOut, 1, { at: T.l5, dur: 0.5, ease: ease.enter });

  // line 5: a few paths tried, the rest unknown
  const dark = tl.channel('dark', 0);
  tl.tween(dark, 1, { at: T.l5, dur: 0.8, ease: ease.enter });
  tl.tween(dark, 0, { at: T.l6, dur: 0.8, ease: ease.enter });
  const tries = tl.channel('tries', 0);
  tl.tween(tries, 1, { at: T.paths - 0.1, dur: 2.1, ease: ease.linear });
  const blink = tl.channel('blink', 0);
  tl.tween(blink, 1, { at: T.missed - 0.05, dur: 0.7, ease: ease.linear });
  const noList = tl.channel('noList', 0);
  tl.tween(noList, 1, { at: T.l5 + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(noList, 0, { at: T.l6, dur: 0.5, ease: ease.enter });

  // line 6: the cursor goes back to the real site; the copy rises; no score while it builds; tests once frozen
  const hopOn = tl.channel('hopOn', 0);
  tl.tween(hopOn, 1, { at: T.goBack - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hopOn, 0, { at: T.noScore + 0.9, dur: 0.4, ease: ease.enter });
  const hop = tl.channel('hop', 0); // 0 on the real site, 1 on the copy, 2 back on the real site
  tl.tween(hop, 1, { at: T.builds + 0.25, dur: 0.9, ease: ease.linear });
  tl.tween(hop, 2, { at: T.builds + 1.2, dur: 0.9, ease: ease.linear });
  const dial = tl.channel('dial', 0); // 1 blank and crossed, 2 lit
  tl.tween(dial, 1, { at: T.noScore, dur: 0.5, ease: ease.enter });
  tl.tween(dial, 2, { at: T.hidden, dur: 0.6, ease: ease.enter });
  tl.tween(dial, 3, { at: T.l7, dur: 0.5, ease: ease.enter });
  const freeze = tl.channel('freeze', 0);
  tl.tween(freeze, 1, { at: T.frozen, dur: 0.7, ease: ease.move });
  tl.tween(freeze, 2, { at: T.l7 + 0.2, dur: 0.6, ease: ease.enter });

  // line 7: three kinds of test
  const blade = tl.channel('blade', 0);
  tl.tween(blade, 1, { at: T.single, dur: 0.7, ease: ease.move });
  const walk = tl.channel('walk', 0);
  tl.tween(walk, 1, { at: T.whole, dur: 3.0, ease: ease.linear });
  const restart = tl.channel('restart', 0);
  tl.tween(restart, 1, { at: T.restart - 0.3, dur: 0.4, ease: ease.enter });
  const off = tl.channel('off', 0);
  tl.tween(off, 1, { at: T.restart, dur: 0.3, ease: ease.move });
  tl.tween(off, 0, { at: T.restart + 0.6, dur: 0.35, ease: ease.enter });
  const kindsOut = tl.channel('kindsOut', 0);
  tl.tween(kindsOut, 1, { at: T.l8, dur: 0.5, ease: ease.enter });
  const kindsShow = tl.channel('kindsShow', 0);
  tl.tween(kindsShow, 1, { at: T.three, dur: 0.5, ease: ease.enter });

  // line 8: four browser tests, one with a screenshot check; row E marked on both; the copy's row a few pixels off
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: T.l8 + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cards, 2, { at: T.out8, dur: 0.4, ease: ease.enter });
  const camGlyph = tl.channel('camGlyph', 0);
  tl.tween(camGlyph, 1, { at: T.quarter, dur: 0.45, ease: ease.pop });
  const regions = tl.channel('regions', 0); // the dashed rectangles round row E, and the similarity scale
  tl.tween(regions, 1, { at: T.marked, dur: 0.9, ease: ease.draw });
  const sim = tl.channel('sim', 0);
  tl.tween(sim, 1, { at: T.marked + 0.5, dur: 1.0, ease: ease.move });
  const shift = tl.channel('shift', 0); // the copy's row E slides a few pixels off
  tl.tween(shift, 1, { at: T.fallShort, dur: 0.5, ease: ease.move });
  const edge = tl.channel('edge', 0);
  tl.tween(edge, 1, { at: T.fallShort + 0.15, dur: 0.4, ease: ease.enter });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: T.zero, dur: 0.35, ease: ease.enter });
  const check = tl.channel('check', 0);
  tl.tween(check, 1, { at: T.works, dur: 0.45, ease: ease.pop });
  const l8Out = tl.channel('l8Out', 0);
  tl.tween(l8Out, 1, { at: T.out8, dur: 0.4, ease: ease.enter });

  // line 9: a hundred cards; 85 light row by row so the counter lands on "eighty-five percent"; each walks its thread;
  // 21 of them turn to cameras; they pulse on "what a site does", and on the last word the question comes up
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: T.l9 - 0.05, dur: 0.45, ease: ease.enter });
  const light = tl.channel('light', 0);
  const lightAt = T.l9 + 0.1;
  // the counter reads 85 at light = 0.92, half a second into "eighty-five percent"
  tl.tween(light, 1, { at: lightAt, dur: (T.eightyFive + 0.5 - lightAt) / 0.92, ease: ease.linear });
  const walk9 = tl.channel('walk9', 0);
  tl.tween(walk9, 1, { at: T.run, dur: 1.4, ease: ease.linear });
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: T.does, dur: T.lastWord + 0.15 - T.does, ease: ease.linear });
  const cams = tl.channel('cams', 0);
  tl.tween(cams, 1, { at: T.run, dur: 0.9, ease: ease.linear });
  const reading = tl.channel('reading', 0);
  tl.tween(reading, 1, { at: T.ourCount, dur: 0.5, ease: ease.enter });
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: T.lastWord, dur: 0.5, ease: ease.enter });

  return {
    tl, clock, cam, bodyIn, real, realSign, realOut, twin, twinIn, cur, curOn, curGrid, swipe, shot, browserTag, peek,
    plates, platesOut, blocked, bulbs, vend, seen, seenTag, dot, hiddenTag, form, q1, q2, booked, pressTag, look1, look2,
    look3, looksOut, dark, tries, blink, noList, hopOn, hop, dial, freeze, blade, walk, restart, off, kindsOut, kindsShow,
    cards, camGlyph, regions, sim, shift, edge, check, stamp, l8Out, grid, light, walk9, pulse, cams, reading, ask,
  };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────

function Snowflake({ x, y, size, opacity }: { x: number; y: number; size: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const arms: ReactNode[] = [];
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const ex = Math.cos(a);
    const ey = Math.sin(a);
    const mx = x + ex * size * 0.6;
    const my = y + ey * size * 0.6;
    const b1 = a + 0.7;
    const b2 = a - 0.7;
    arms.push(
      <g key={k}>
        <line x1={x} y1={y} x2={x + ex * size} y2={y + ey * size} />
        <line x1={mx} y1={my} x2={mx + Math.cos(b1) * size * 0.28} y2={my + Math.sin(b1) * size * 0.28} />
        <line x1={mx} y1={my} x2={mx + Math.cos(b2) * size * 0.28} y2={my + Math.sin(b2) * size * 0.28} />
      </g>,
    );
  }
  return (
    <g opacity={opacity} stroke="#dff3ff" strokeWidth={size * 0.08} strokeLinecap="round">
      <circle cx={x} cy={y} r={size * 1.3} fill="#9fd8ff" stroke="none" opacity={0.12} />
      {arms}
    </g>
  );
}

function CheckMark({ x, y, size, color, opacity }: { x: number; y: number; size: number; color: string; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={size} fill={color} opacity={0.14} />
      <path d={`M${x - size * 0.45},${y + size * 0.02} L${x - size * 0.12},${y + size * 0.34} L${x + size * 0.5},${y - size * 0.36}`} stroke={color} strokeWidth={size * 0.16} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function MiniCard({ x, y, w, h, children, opacity }: { x: number; y: number; w: number; h: number; children: ReactNode; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#121722" stroke="#4a5570" strokeWidth={1.5} />
      {children}
    </g>
  );
}

const MINI_ARROW = 'M0,0 L0,23 L6.2,17.2 L10.4,26.4 L14.2,24.8 L10.1,15.8 L18,15.6 Z';

function CameraGlyph({ x, y, k, opacity = 1 }: { x: number; y: number; k: number; opacity?: number }) {
  if (k <= 0.01 || opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity} fill="none" stroke={AMBER_HI} strokeWidth={2.2}>
      <rect x={-12} y={-7} width={24} height={16} rx={3} />
      <rect x={-5} y={-11} width={10} height={4} rx={1} fill={AMBER_HI} stroke="none" />
      <circle cx={0} cy={1} r={4.5} />
    </g>
  );
}

/**
 * Line 9: a hundred test cards, one per percent. 85 light violet row by row (browser workflows), each walks a tiny
 * thread once, all pulse together, and 21 of them (a quarter of the 85) turn to a camera: they also check how it looks.
 */
function Grid9({ t, grid, light, walk, pulse, cams, reading, ask }: { t: number; grid: number; light: number; walk: number; pulse: number; cams: number; reading: number; ask: number }) {
  const cards: ReactNode[] = [];
  const glyphs: ReactNode[] = [];
  const pul = bump(pulse, 0, 1);
  for (let i = 0; i < 100; i++) {
    const [cx, cy] = card9(i);
    const row = Math.floor(i / 10);
    const col = i % 10;
    const appear = clamp(grid * 2.4 - (row + col) / 18);
    const li = i < LIT9 ? clamp((light * 9.6 - (row + col * 0.06)) * 1.8) : 0;
    const life = li > 0 && light >= 1 ? 0.12 * Math.max(0, Math.sin(t * 1.6 - (row + col) * 0.45)) : 0;
    const h = G9.card / 2;
    cards.push(
      <g key={i} opacity={appear}>
        {pul > 0.01 && li > 0.5 && <rect x={cx - h - 5} y={cy - h - 5} width={G9.card + 10} height={G9.card + 10} rx={9} fill={TEST} opacity={0.22 * pul} />}
        <rect
          x={cx - h}
          y={cy - h}
          width={G9.card}
          height={G9.card}
          rx={6}
          fill={li > 0 ? TEST : '#1a2030'}
          fillOpacity={li > 0 ? 0.18 + 0.3 * li + life + 0.25 * pul : 1}
          stroke={li > 0 ? TEST : '#323c50'}
          strokeOpacity={li > 0 ? 0.5 + 0.5 * li : 1}
          strokeWidth={1.5 + 1.5 * pul * li}
        />
      </g>,
    );
    if (i >= LIT9 || walk <= 0.001) continue;
    const ci = i < CAM9 ? clamp(cams * 1.7 - (i / CAM9) * 0.7) : 0;
    const w = clamp(walk * 1.4 - (row + col) / 18 * 0.4);
    {
      // every lit card keeps its thread; on "what a site does" all 85 pulse together
      const pts = THREAD9.map(([x, y]) => [cx + x, cy + y] as Pt);
      const cut = cutPolyline(pts, w);
      glyphs.push(
        <g key={`t${i}`} opacity={clamp(walk * 8)}>
          {pul > 0.01 && <path d={pathD(cut.pts)} stroke={TEST} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.55 * pul} />}
          <path d={pathD(cut.pts)} stroke="#efeaff" strokeWidth={1.8 + 1.2 * pul} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.85 + 0.15 * pul} />
          <path d={MINI_ARROW} transform={`translate(${cut.tip[0] - 2},${cut.tip[1] - 3}) scale(0.5)`} fill="#ffffff" stroke="#1a1533" strokeWidth={2.4} />
        </g>,
      );
    }
    // a small camera in the card's top-left corner: this one also compares looks
    if (ci > 0.01) glyphs.push(<CameraGlyph key={`c${i}`} x={cx - 10} y={cy - 11} k={(0.4 + 0.15 * ci)} opacity={ci} />);
  }
  const n = Math.round(LIT9 * clamp(light / 0.92));
  const litO = clamp(light * 6);
  const camO = clamp(cams * 2.5);
  const camPerim = 2 * (G9.pitch * 10 + G9.pitch * 3);
  const right = G9.x0 + 9 * G9.pitch + G9.card;
  const bottom = card9(90)[1] + G9.card / 2;
  return (
    <g>
      {cards}
      {glyphs}
      {camO > 0.01 && (
        <g opacity={camO}>
          <path d={pathD(CAM_OUTLINE, true)} fill="none" stroke={AMBER_HI} strokeWidth={2.5} strokeLinejoin="round" strokeDasharray={`${camPerim * clamp(cams * 1.6)} ${camPerim}`} />
          <Label x={right + 40} y={card9(0)[1]} size={28} anchor="start" color={AMBER_HI}>
            1 in 4 of these
          </Label>
          <Label x={right + 40} y={card9(10)[1]} size={28} anchor="start" color={AMBER_HI}>
            also compares looks
          </Label>
        </g>
      )}
      {litO > 0.01 && (
        <g opacity={litO}>
          <Label x={right + 300} y={262} size={120} weight={800} color={TEST}>
            {`${n}%`}
          </Label>
          <Label x={right + 300} y={346} size={30} color={INK}>
            of tests: browser workflows
          </Label>
          <Label x={right + 300} y={390} size={22} color={DIM} weight={500} opacity={1 - reading}>
            1 card = 1% of tests
          </Label>
        </g>
      )}
      <Tag x={right + 300} y={398} size={24} chars={27} anchor="middle" color={DIM} opacity={reading}>
        our reading of these numbers
      </Tag>
      <Label x={(G9.x0 + right) / 2} y={bottom + 44} size={30} weight={700} color={INK} opacity={ask}>
        Can an agent reach what a site does?
      </Label>
    </g>
  );
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const real = s.get(scene.real);
  const realOut = s.get(scene.realOut);
  const twin = s.get(scene.twin);
  const twinIn = s.get(scene.twinIn);
  const cur = s.get(scene.cur);
  const curOn = s.get(scene.curOn);
  const swipe = s.get(scene.swipe);
  const shot = s.get(scene.shot);
  const peek = s.get(scene.peek);
  const plates = s.get(scene.plates);
  const platesOut = s.get(scene.platesOut);
  const vend = s.get(scene.vend);
  const seen = s.get(scene.seen);
  const dot = s.get(scene.dot);
  const form = s.get(scene.form);
  const q1 = s.get(scene.q1);
  const q2 = s.get(scene.q2);
  const booked = s.get(scene.booked);
  const look1 = s.get(scene.look1);
  const look2 = s.get(scene.look2);
  const look3 = s.get(scene.look3);
  const looksOut = s.get(scene.looksOut);
  const dark = s.get(scene.dark);
  const tries = s.get(scene.tries);
  const blink = s.get(scene.blink);
  const hop = s.get(scene.hop);
  const dial = s.get(scene.dial);
  const freeze = s.get(scene.freeze);
  const blade = s.get(scene.blade);
  const walk = s.get(scene.walk);
  const restart = s.get(scene.restart);
  const off7 = s.get(scene.off);
  const kindsOut = s.get(scene.kindsOut);
  const kindsShow = s.get(scene.kindsShow);
  const regions = s.get(scene.regions);
  const edge = s.get(scene.edge);
  const cards = s.get(scene.cards);
  const camGlyph = s.get(scene.camGlyph);
  const bodyIn = s.get(scene.bodyIn);
  const curGrid = s.get(scene.curGrid);
  const check = s.get(scene.check);
  const stamp = s.get(scene.stamp);
  const sim = s.get(scene.sim);
  const shift = s.get(scene.shift);
  const l8O = 1 - s.get(scene.l8Out);
  const hopOn = s.get(scene.hopOn);
  const pressTag = s.get(scene.pressTag);
  const grid = s.get(scene.grid);
  const light = s.get(scene.light);
  const walk9 = s.get(scene.walk9);
  const pulse = s.get(scene.pulse);
  const cams = s.get(scene.cams);

  const presses = [T.click, T.press, T.book, T.realSite];
  let press = 0;
  for (const a of presses) press = Math.max(press, bump(t, a, a + 0.45));

  // the marked region round row E: dashed amber, drawn round as it arrives; red on the copy when its row is off
  const regionRect = (red: number) => {
    if (regions <= 0.001 || l8O <= 0.001) return null;
    const perim = 2 * (REGION.w + REGION.h);
    return (
      <g opacity={l8O}>
        <rect x={REGION.x} y={REGION.y} width={REGION.w} height={REGION.h} rx={5} fill="none" stroke={AMBER_HI} strokeWidth={2} strokeDasharray={regions < 1 ? `${perim * regions} ${perim}` : '6 4'} />
        {red > 0.01 && <rect x={REGION.x} y={REGION.y} width={REGION.w} height={REGION.h} rx={5} fill="none" stroke={FAIL} strokeWidth={2.2} opacity={red} />}
      </g>
    );
  };

  const triesCut = cutPolyline(TRY_PTS, tries);
  const tipIdx = tries * (TRY_PTS.length - 1);

  // the real cabinet's seats
  const realSeat = (r: number, c: number): SeatLook => {
    const look: SeatLook = {};
    if (t < T.l1 && bump(t, T.click, T.click + 0.8) > 0 && r === 4 && c === 5) look.glow = bump(t, T.click, T.click + 0.8);
    if (seen > 0 && seen < 1) {
      const d = (r + c) / 14;
      look.glow = Math.max(look.glow ?? 0, bump(seen, d * 0.6, d * 0.6 + 0.4) * 0.8);
    }
    if (r === PRESS_SEAT[0] && c === PRESS_SEAT[1]) look.glow = Math.max(look.glow ?? 0, bump(t, T.press, T.press + 0.6));
    // E3 first, then E2 and E4
    if (isBooked(r, c)) look.amber = c === 2 ? clamp(booked * 2.2) : clamp(booked * 2.2 - 1.2);
    return look;
  };
  // the copy looks the same: the same three seats, amber
  const twinSeat = (r: number, c: number): SeatLook => (isBooked(r, c) ? { amber: 1 } : {});

  // line 5: the buttons
  const buttons: ReactNode[] = [];
  if (dark > 0.01) {
    for (let r = 0; r < GRID.rows; r++)
      for (let c = 0; c < GRID.cols; c++) {
        const key = `${c}-${r}`;
        const [bx, by] = cellAt(c, r);
        const ti = tryIndex.get(key);
        const lit = ti !== undefined ? clamp((tipIdx - ti) * 3 + 1) * (tries > 0 ? 1 : 0) : 0;
        const bl = MISSED.has(key) ? bump(blink, 0, 1) : 0;
        const appear = clamp(dark * 2.2 - (r + c) / 18);
        buttons.push(
          <g key={key} opacity={appear}>
            {lit > 0.05 && <circle cx={bx} cy={by} r={13} fill={AGENT} opacity={0.18 * lit} />}
            <rect x={bx - 7.5} y={by - 7.5} width={15} height={15} rx={3.5} fill={lit > 0.05 ? '#c4d4ee' : bl > 0.05 ? '#55627c' : '#1b2231'} fillOpacity={lit > 0.05 ? 0.35 + 0.6 * lit : 1} stroke={lit > 0.05 ? '#e6eeff' : bl > 0.05 ? '#9aa8c4' : '#323d53'} strokeWidth={1.2} />
            {bl > 0.05 && <rect x={bx - 11} y={by - 11} width={22} height={22} rx={5} fill="none" stroke="#c4d4ee" strokeWidth={1.4} opacity={bl} />}
          </g>,
        );
      }
  }

  // three plates over the bay
  const plateH = BAY.h / 3;
  const realGlass = (
    <g>
      <defs>
        <clipPath id={`${ID}-clip`}>
          <rect x={GLASS.x} y={GLASS.y} width={GLASS.w} height={GLASS.h} rx={10} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${ID}-clip)`}>
        <g transform={`translate(${-bump(swipe, 0, 1) * 320 * (swipe < 0.5 ? 1 : -1)},0)`} opacity={(1 - form) * (1 - dark) * (1 - 0.7 * bump(swipe, 0.35, 0.65))}>
          <SeatMap id={`${ID}-realmap`} {...CAB_MAP} seat={realSeat} letters onlyRow={ROW_E} letterSize={24} />
        </g>
        {/* the sign-up form */}
        {form > 0.01 && (
          <g opacity={form}>
            <text x={GLASS_C.x} y={GLASS.y + 36} fontSize={22} fontWeight={700} fill={INK} textAnchor="middle" fontFamily={FONT} dominantBaseline="middle">
              Sign up
            </text>
            {[0, 1].map((k) => (
              <g key={k}>
                <rect x={GLASS.x + 50} y={GLASS.y + 66 + k * 48} width={200} height={34} rx={7} fill="#0b0e15" stroke={bump(t, T.boxes, T.boxes + 0.8) > 0 ? AGENT : '#5a6782'} strokeWidth={1.5 + 1.5 * bump(t, T.boxes + k * 0.15, T.boxes + 0.8)} />
                <rect x={GLASS.x + 62} y={GLASS.y + 80 + k * 48} width={60 + k * 30} height={6} rx={3} fill="#3a4459" />
              </g>
            ))}
            <rect x={GLASS.x + 95} y={GLASS.y + 172} width={110} height={36} rx={18} fill={AGENT} opacity={0.85 + 0.15 * bump(t, T.button, T.button + 0.7)} />
            <rect x={GLASS.x + 125} y={GLASS.y + 187} width={50} height={6} rx={3} fill="#0b0e15" opacity={0.6} />
            {q1 > 0.01 &&
              [0, 1].map((k) => (
                <text key={k} x={GLASS.x + 274} y={GLASS.y + 84 + k * 48} fontSize={30 * q1} fontWeight={800} fill={AMBER_HI} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT}>
                  ?
                </text>
              ))}
            {q2 > 0.01 && (
              <text x={GLASS.x + 232} y={GLASS.y + 192} fontSize={30 * q2} fontWeight={800} fill={AMBER_HI} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT}>
                ?
              </text>
            )}
          </g>
        )}
        {/* the buttons, and the agent's few tries */}
        {dark > 0.01 && <g opacity={dark}>{buttons}</g>}
        {tries > 0 && dark > 0.01 && <Trail pts={triesCut.pts} width={2.4} opacity={dark} />}
      </g>
      {regionRect(0)}
      {/* a screenshot frame */}
      {shot > 0 && shot < 1 && (
        <g opacity={bump(shot, 0, 1)} stroke="#ffffff" strokeWidth={3} fill="none">
          {[
            [GLASS.x - 6, GLASS.y - 6, 1, 1],
            [GLASS.x + GLASS.w + 6, GLASS.y - 6, -1, 1],
            [GLASS.x - 6, GLASS.y + GLASS.h + 6, 1, -1],
            [GLASS.x + GLASS.w + 6, GLASS.y + GLASS.h + 6, -1, -1],
          ].map(([x, y, dx, dy], i) => (
            <path key={i} d={`M${x},${y + dy * 30} V${y} H${x + dx * 30}`} />
          ))}
          <rect x={GLASS.x} y={GLASS.y} width={GLASS.w} height={GLASS.h} rx={10} fill="#ffffff" stroke="none" opacity={0.25 * clamp(1 - shot * 3)} />
        </g>
      )}
    </g>
  );

  // the copy's glass: the same seat map; in line 8 its row E slides a few pixels off the marked region
  const offE = OFF_PX * shift;
  const twinGlass = (
    <g>
      <defs>
        <clipPath id={`${ID}-notE`}>
          <rect x={GLASS.x} y={GLASS.y} width={GLASS.w} height={BAND.y0 - GLASS.y} />
          <rect x={GLASS.x} y={BAND.y1} width={GLASS.w} height={GLASS.y + GLASS.h - BAND.y1} />
        </clipPath>
        <clipPath id={`${ID}-onlyE`}>
          <rect x={GLASS.x} y={BAND.y0} width={GLASS.w} height={BAND.y1 - BAND.y0} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${ID}-notE)`}>
        <SeatMap id={`${ID}-twinmap`} {...CAB_MAP} seat={twinSeat} letters={false} />
      </g>
      <g clipPath={`url(#${ID}-onlyE)`}>
        <g transform={`translate(${offE},${offE * 0.4})`}>
          <SeatMap id={`${ID}-twinmapE`} {...CAB_MAP} seat={twinSeat} letters onlyRow={ROW_E} letterSize={24} />
        </g>
      </g>
      {regionRect(s.get(scene.edge))}
    </g>
  );
  const walkCut = cutPolyline(WALK, walk);
  const twinLever = (i: number): LeverLook | null => {
    if (walk > 0 && walk < 1.01 && t < T.l8 + 0.5) {
      const L = leverAt(i);
      const d = Math.hypot(L.x - walkCut.tip[0], (L.y0 + L.y1) / 2 - walkCut.tip[1]);
      if (d < 14) return { solid: 0.8 };
    }
    return null;
  };

  // cursor position in stage units (it hops between the two in line 6)
  const realGlassPt = (p: Pt): Pt => onCab(real, p[0], p[1]);
  let curPt = realGlassPt([cur.x, cur.y]);
  let curShow = curOn;
  if (curGrid > 0.01) {
    const wob = tries <= 0 ? 6 * Math.sin(t * 2.6) : 0;
    curPt = realGlassPt([triesCut.tip[0] + 2 + wob, triesCut.tip[1] + 2]);
    curShow = curGrid;
  }
  if (hopOn > 0.001) {
    // 0 on the real site, 1 on the copy, 2 back on the real site
    const leg = Math.min(1, Math.floor(hop));
    const u = clamp(hop - leg);
    const a = leg === 0 ? onCab(real, 200, 160) : onCab(twin, 200, 160);
    const b = leg === 0 ? onCab(twin, 200, 160) : onCab(real, 200, 160);
    const e = u * u * (3 - 2 * u);
    curPt = [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - Math.sin(e * Math.PI) * 70];
    curShow = hopOn;
  }

  // the three looks of line 4, in stage units
  const seatStage = realGlassPt(seatAt(...BOOK_SEAT));
  const looksO = 1 - looksOut;
  const card2 = { x: 880, y: 120, w: 220, h: 130 };
  const card3 = { x: 170, y: 330, w: 220, h: 130 };
  const thread = (b: Pt, u: number, bow: number) => {
    const a = seatStage;
    const c: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - bow];
    const pts: Pt[] = [];
    for (let k = 0; k <= 24; k++) {
      const q = k / 24;
      pts.push([(1 - q) * (1 - q) * a[0] + 2 * (1 - q) * q * c[0] + q * q * b[0], (1 - q) * (1 - q) * a[1] + 2 * (1 - q) * q * c[1] + q * q * b[1]]);
    }
    return cutPolyline(pts, u).pts;
  };

  // the dial, in the right-hand column
  const dialC: Pt = [COL_C, 118];
  const dialO = dial <= 2 ? clamp(dial) : 1 - clamp(dial - 2);
  const lit = clamp(dial - 1);

  const twinPower = 1 - 0.85 * off7;
  const realShow = 1 - realOut;
  const twinShow = twinIn;

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
      </defs>

      {/* the real cabinet */}
      {realShow > 0.01 && (
        <Cabinet
          id={`${ID}-real`}
          {...real}
          bayOpen={peek}
          glass={realGlass}
          bulbs={s.get(scene.bulbs) / 10 + vend * 0.5}
          sign="Real site"
          signOpacity={s.get(scene.realSign)}
          opacity={realShow * bodyIn}
        />
      )}
      {realShow > 0.01 && (
        <g opacity={realShow} transform={`translate(${real.x - (CABW / 2) * real.scale},${real.y}) scale(${real.scale})`}>
      {/* the light that goes in and never comes back */}
      {dot > 0 && dot < 1 && (
        <g opacity={1 - span(dot, 0.7, 1)}>
          {(() => {
            const [sx, sy] = seatAt(...PRESS_SEAT);
            const x = lerp(sx, BAY_C.x - 30, dot);
            const y = lerp(sy, BAY_C.y, dot);
            return (
              <>
                <circle cx={x} cy={y} r={10} fill={AGENT} opacity={0.25} />
                <circle cx={x} cy={y} r={4} fill={AGENT} />
              </>
            );
          })()}
        </g>
      )}
      {/* the plates that lock the machinery away */}
      {plates > 0 && platesOut < 1 && (
        <g opacity={1 - platesOut}>
          {[0, 1, 2].map((k) => {
            const u = clamp(plates - k);
            if (u <= 0) return null;
            const y = BAY.y + k * plateH;
            const x = lerp(BAY.x + BAY.w + 40, BAY.x, u);
            return (
              <g key={k} opacity={clamp(u * 3)}>
                <rect x={x} y={y + 1} width={BAY.w} height={plateH - 2} rx={5} fill="#323a4d" stroke="#8090ad" strokeWidth={1.4} />
                <line x1={x + 44} x2={x + BAY.w - 14} y1={y + plateH / 2} y2={y + plateH / 2} stroke="#5d6982" strokeWidth={2} strokeDasharray="2 5" />
                <Padlock x={x + 22} y={y + plateH / 2 - 2} size={20} shut={span(u, 0.7, 1)} color="#dfe6f2" />
              </g>
            );
          })}
        </g>
      )}
        </g>
      )}
      {/* the copy */}
      {twinShow > 0.01 && (
        <g>
          <Cabinet id={`${ID}-twin`} {...twin} variant="copy" glass={twinGlass} lever={twinLever} power={twinPower} bulbs={0} sign="Copy" signOpacity={1} opacity={twinShow} />
          {/* frozen: an icy rim */}
          {freeze > 0 && (
            <rect
              x={twin.x - (CABW / 2) * twin.scale - 4}
              y={twin.y - 4}
              width={CABW * twin.scale + 8}
              height={440 * twin.scale + 8}
              rx={22}
              fill="#bfe6ff"
              fillOpacity={0.05 * Math.min(freeze, 1)}
              stroke="#cfeaff"
              strokeWidth={2}
              opacity={0.7 * Math.min(freeze, 1)}
            />
          )}
          {/* the snowflake closes in over the copy as it freezes */}
          <Snowflake x={onCab(twin, GLASS_C.x, GLASS_C.y)[0]} y={onCab(twin, GLASS_C.x, GLASS_C.y)[1]} size={lerp(170, 84, Math.min(1, freeze))} opacity={freeze <= 1 ? freeze : 1 - (freeze - 1)} />
          {freeze > 0.01 && (
            <Label x={COL_X} y={onCab(twin, 0, 250)[1]} size={28} anchor="start" color="#dff3ff" opacity={freeze <= 1 ? clamp(freeze * 2) : 1 - (freeze - 1)}>
              Frozen: no more changes
            </Label>
          )}
        </g>
      )}

      {/* the bay of the real cabinet, peeked at */}
      {peek > 0.01 && <Label x={real.x + (CABW / 2) * real.scale + 26} y={onCab(real, 0, BAY.y + BAY.h / 2)[1]} size={28} anchor="start" color={DIM} opacity={peek / 0.55}>The machinery</Label>}

      {/* line 0: the browser */}
      <Label x={real.x - (CABW / 2) * real.scale - 28} y={onCab(real, 0, GLASS_C.y)[1]} size={28} anchor="end" color={AGENT} opacity={s.get(scene.browserTag)}>
        The browser
      </Label>

      {/* line 1: what is blocked */}
      {plates > 0 && platesOut < 1 && (
        <g opacity={1 - platesOut}>
          {['Scripts & styles', 'Page source', 'Server replies'].map((w, k) => (
            <Label key={w} x={real.x + (CABW / 2) * real.scale + 26} y={onCab(real, 0, BAY.y + (k + 0.5) * plateH)[1]} size={24} anchor="start" color={INK} opacity={clamp((plates - k) * 2 - 0.6)}>
              {w}
            </Label>
          ))}
          <Label x={real.x + (CABW / 2) * real.scale + 26} y={onCab(real, 0, BAY.y - 30)[1]} size={34} anchor="start" weight={800} color={INK} opacity={s.get(scene.blocked)}>
            Blocked
          </Label>
        </g>
      )}

      {/* line 2: seen and hidden */}
      {s.get(scene.seenTag) > 0.01 && (
        <g opacity={s.get(scene.seenTag)}>
          <Label x={real.x - (CABW / 2) * real.scale - 28} y={onCab(real, 0, GLASS_C.y)[1]} size={28} anchor="end">
            Seen: the front
          </Label>
        </g>
      )}
      {s.get(scene.hiddenTag) > 0.01 && (
        <g opacity={s.get(scene.hiddenTag)}>
          <Label x={real.x - (CABW / 2) * real.scale - 28} y={onCab(real, 0, BAY_C.y)[1]} size={28} anchor="end" color={DIM}>
            Hidden: what it does
          </Label>
        </g>
      )}

      {/* line 4: three places to look */}
      {look1 > 0.01 && looksO > 0.01 && (
        <g opacity={looksO}>
          <rect x={onCab(real, GLASS.x, 0)[0] - 6} y={onCab(real, 0, GLASS.y)[1] - 6} width={GLASS.w * real.scale + 12} height={GLASS.h * real.scale + 12} rx={14} fill="none" stroke={AMBER_HI} strokeWidth={2.5} opacity={look1 * (0.6 + 0.4 * bump(t, T.thisPage, T.thisPage + 1))} />
          <Label x={real.x - (CABW / 2) * real.scale - 28} y={onCab(real, 0, GLASS.y + 36)[1]} size={28} anchor="end" color={AMBER_HI} opacity={look1}>
            This page
          </Label>
        </g>
      )}
      {look2 > 0.01 && looksO > 0.01 && (
        <g opacity={looksO}>
          <Trail pts={thread([card2.x, card2.y + card2.h / 2], look2, 60)} color={AMBER} width={2} />
          <MiniCard {...card2} opacity={span(look2, 0.6, 1)}>
            <rect x={card2.x + 40} y={card2.y + 40} width={140} height={56} rx={8} fill={AMBER} opacity={0.9} />
            <circle cx={card2.x + 40} cy={card2.y + 68} r={9} fill="#121722" />
            <circle cx={card2.x + 180} cy={card2.y + 68} r={9} fill="#121722" />
            <line x1={card2.x + 130} x2={card2.x + 130} y1={card2.y + 44} y2={card2.y + 92} stroke="#121722" strokeWidth={2} strokeDasharray="4 4" />
          </MiniCard>
          <Label x={card2.x + card2.w / 2} y={card2.y - 26} size={28} color={AMBER_HI} opacity={span(look2, 0.6, 1)}>
            Other pages
          </Label>
        </g>
      )}
      {look3 > 0.01 && looksO > 0.01 && (
        <g opacity={looksO}>
          <Trail pts={thread([card3.x + card3.w, card3.y + card3.h / 2], look3, -40)} color={AMBER} width={2} />
          <MiniCard {...card3} opacity={span(look3, 0.6, 1)}>
            {Array.from({ length: 12 }, (_, k) => {
              const r = Math.floor(k / 4);
              const c = k % 4;
              const on = r === 1 && c === 2;
              return <rect key={k} x={card3.x + 40 + c * 38} y={card3.y + 26 + r * 30} width={28} height={22} rx={5} fill={on ? AMBER : '#3a4459'} />;
            })}
            <Cursor x={card3.x + 150} y={card3.y + 66} size={0.8} color="#b8c2d4" />
          </MiniCard>
          <Label x={card3.x + card3.w / 2} y={card3.y - 26} size={28} color={AMBER_HI} opacity={span(look3, 0.6, 1)}>
            Another person
          </Label>
        </g>
      )}

      {pressTag > 0.01 && (
        <Label x={real.x - (CABW / 2) * real.scale - 28} y={onCab(real, 0, 170)[1]} size={30} anchor="end" weight={700} opacity={pressTag}>
          Press. Then look.
        </Label>
      )}

      {/* line 5 */}
      {s.get(scene.noList) > 0.01 && (
        <g opacity={s.get(scene.noList)}>
          <Label x={real.x - (CABW / 2) * real.scale - 28} y={onCab(real, 0, GLASS_C.y)[1] - 20} size={28} anchor="end">
            No list of
          </Label>
          <Label x={real.x - (CABW / 2) * real.scale - 28} y={onCab(real, 0, GLASS_C.y)[1] + 18} size={28} anchor="end">
            what to press
          </Label>
        </g>
      )}

      {/* line 6: the score dial, blank and crossed through while it builds; lit once the hidden tests run */}
      {dialO > 0.01 && (
        <g opacity={dialO}>
          <circle cx={dialC[0]} cy={dialC[1]} r={50} fill="#0e121b" stroke={lit > 0 ? TEST : '#5a6782'} strokeWidth={4} />
          {lit > 0.01 && (
            <>
              <circle cx={dialC[0]} cy={dialC[1]} r={50} fill="none" stroke={TEST} strokeWidth={16} opacity={0.16 * lit} />
              {Array.from({ length: 12 }, (_, k) => {
                const a = (k / 12) * 2 * Math.PI + t * 0.6;
                return <line key={k} x1={dialC[0] + Math.sin(a) * 30} y1={dialC[1] - Math.cos(a) * 30} x2={dialC[0] + Math.sin(a) * 40} y2={dialC[1] - Math.cos(a) * 40} stroke={TEST} strokeWidth={3} strokeLinecap="round" opacity={lit * (0.35 + 0.65 * ((k + 1) / 12))} />;
              })}
            </>
          )}
          <line x1={dialC[0] - 34} y1={dialC[1] + 34} x2={dialC[0] + 34} y2={dialC[1] - 34} stroke={DIM} strokeWidth={4} strokeLinecap="round" opacity={1 - lit} />
          <Label x={dialC[0]} y={dialC[1] + 82} size={28} color={lit > 0.5 ? DIM : INK}>
            No score while it builds
          </Label>
          <Label x={dialC[0]} y={dialC[1] + 120} size={28} color={TEST} opacity={lit}>
            Hidden tests run
          </Label>
        </g>
      )}

      {/* line 7: three kinds of test, named as in chapter 1 */}
      {kindsShow > 0.01 && kindsOut < 1 && (
        <g opacity={1 - kindsOut}>
          {blade > 0.01 && (
            <g opacity={clamp(blade * 3)}>
              {(() => {
                const tip = onCab(twin, GLASS.x + GLASS.w - 30, GLASS_C.y);
                const x = lerp(1290, tip[0], blade);
                return (
                  <>
                    <line x1={x + 170} y1={tip[1]} x2={x} y2={tip[1]} stroke={TEST} strokeWidth={3} strokeLinecap="round" />
                    <path d={`M${x},${tip[1]} l14,-7 l0,14 Z`} fill={TEST} />
                  </>
                );
              })()}
              <Label x={COL_X} y={onCab(twin, 0, GLASS_C.y)[1] - 32} size={28} anchor="start" color={TEST}>
                Single-page tests
              </Label>
            </g>
          )}
          {walk > 0.01 && (
            <g>
              <Trail pts={walkCut.pts.map((p) => onCab(twin, p[0], p[1]))} color={TEST} width={2.2} />
              <Cursor x={onCab(twin, walkCut.tip[0], walkCut.tip[1])[0]} y={onCab(twin, walkCut.tip[0], walkCut.tip[1])[1]} size={0.85} color={TEST} />
              <Label x={COL_X} y={onCab(twin, 0, BAY_C.y)[1]} size={28} anchor="start" color={TEST} opacity={clamp(walk * 6)}>
                Workflow tests
              </Label>
            </g>
          )}
          {restart > 0.01 && (
            <g opacity={restart}>
              <PowerGlyph x={COL_X + 22} y={onCab(twin, 0, 40)[1]} size={40} on={1 - off7} color={TEST} />
              <Label x={COL_X + 56} y={onCab(twin, 0, 40)[1]} size={28} anchor="start" color={TEST}>
                System checks
              </Label>
              <Label x={COL_X + 4} y={onCab(twin, 0, 40)[1] + 40} size={22} anchor="start" color={DIM} weight={500}>
                starts · restarts
              </Label>
              <Label x={COL_X + 4} y={onCab(twin, 0, 40)[1] + 67} size={22} anchor="start" color={DIM} weight={500}>
                and more: offline build, health, security
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 8: four browser tests; one in four also compares a screenshot */}
      {cards > 0.01 && cards < 2 && (
        <g opacity={cards <= 1 ? cards : 2 - cards}>
          {[0, 1, 2, 3].map((k) => {
            const x = CARD_X0 + k * 74;
            const y = CARD_Y;
            const u = clamp(cards * 2.4 - k * 0.35);
            const isShot = k === 1;
            const darkK = isShot ? 0.6 * clamp(stamp) : 0;
            return (
              <g key={k} opacity={u * (1 - darkK)} transform={`translate(0,${(1 - u) * 14})`}>
                <rect x={x} y={y} width={56} height={72} rx={8} fill="#141a28" stroke={isShot && darkK > 0.05 ? FAIL : TEST} strokeWidth={isShot ? 2.4 + camGlyph * 0.6 : 1.6} strokeOpacity={isShot ? 0.6 + 0.4 * camGlyph : 0.6} />
                <Cursor x={x + 16} y={y + 12} size={0.62} color={TEST} />
                <rect x={x + 10} y={y + 50} width={36} height={4} rx={2} fill={TEST} opacity={0.45} />
                <rect x={x + 10} y={y + 59} width={24} height={4} rx={2} fill={TEST} opacity={0.3} />
                {isShot && camGlyph > 0.01 && (
                  <g transform={`translate(${x + 40},${y + 22}) scale(${camGlyph})`}>
                    <circle cx={0} cy={0} r={17} fill="#0b0e15" stroke={AMBER_HI} strokeWidth={1.6} />
                    <rect x={-10} y={-6} width={20} height={14} rx={3} fill="none" stroke={AMBER_HI} strokeWidth={2} />
                    <rect x={-4} y={-10} width={8} height={4} rx={1} fill={AMBER_HI} />
                    <circle cx={0} cy={1} r={4} fill="none" stroke={AMBER_HI} strokeWidth={2} />
                  </g>
                )}
              </g>
            );
          })}
          <Label x={COL_X} y={CARD_Y + 106} size={26} anchor="start" color={INK} opacity={camGlyph}>
            1 in 4 browser tests (24.6%)
          </Label>
        </g>
      )}
      {/* the similarity scale beside the marked row */}
      {sim > 0.01 && l8O > 0.01 && (
        <g opacity={clamp(sim * 2) * l8O}>
          <Label x={COL_X} y={SIM_Y - 32} size={26} anchor="start" color={AMBER_HI}>
            Screenshot match (SSIM)
          </Label>
          <Label x={COL_X} y={SIM_Y} size={26} anchor="start" color={AMBER_HI}>
            must reach 0.99
          </Label>
          <rect x={COL_X} y={SIM_Y + 30} width={330} height={10} rx={5} fill="#1b2231" stroke="#3a4459" />
          <rect x={COL_X} y={SIM_Y + 30} width={330 * 0.99 * sim} height={10} rx={5} fill={AMBER_HI} opacity={0.85} />
          <line x1={COL_X + 330 * 0.99} x2={COL_X + 330 * 0.99} y1={SIM_Y + 22} y2={SIM_Y + 48} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        </g>
      )}
      {/* the result: the test scores zero, even though everything else passes */}
      {stamp > 0.01 && l8O > 0.01 && (
        <g opacity={Math.min(1, stamp) * l8O}>
          <g transform={`translate(${COL_X + 30},${ZERO_Y}) scale(${lerp(1.8, 1, Math.min(1, stamp))})`}>
            <text x={0} y={0} fontSize={100} fontWeight={800} fill={FAIL} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT}>
              0
            </text>
          </g>
          <Label x={COL_X + 82} y={ZERO_Y - 17} size={26} anchor="start" color={INK}>
            Region differs:
          </Label>
          <Label x={COL_X + 82} y={ZERO_Y + 17} size={26} anchor="start" color={INK}>
            test = 0 (example)
          </Label>
        </g>
      )}
      {check > 0.01 && l8O > 0.01 && (
        <g opacity={Math.min(1, check) * l8O}>
          <CheckMark x={COL_X + 30} y={CHECK_Y} size={30} color={RIGHT} opacity={1} />
          <Label x={COL_X + 82} y={CHECK_Y} size={26} anchor="start" color={INK}>
            Other checks: pass
          </Label>
        </g>
      )}

      {/* line 9: a sketch of proportions, one card for each percent of the tests */}
      {grid > 0.01 && <Grid9 t={t} grid={grid} light={light} walk={walk9} pulse={pulse} cams={cams} reading={s.get(scene.reading)} ask={s.get(scene.ask)} />}

      {/* the agent */}
      <Cursor x={curPt[0]} y={curPt[1]} size={1.1} opacity={curShow} press={press} />
    </Camera>
  );
}

const smoothStep = (u: number) => u * u * (3 - 2 * u);
export const vizScene = () => scene;

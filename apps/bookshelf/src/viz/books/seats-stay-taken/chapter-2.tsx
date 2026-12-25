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
  l3: voice.at(3),
  signup: voice.on(3, 'sign-up'),
  boxes: voice.on(3, 'boxes'),
  button: voice.on(3, 'button'),
  entries: voice.on(3, 'which entries'),
  later: voice.on(3, 'still there later'),
  l4: voice.at(4),
  pressThings: voice.on(4, 'press things'),
  book: voice.on(4, 'Book a seat'),
  thisPage: voice.on(4, 'this page'),
  otherPages: voice.on(4, 'other pages'),
  person: voice.on(4, 'another person'),
  l5: voice.at(5),
  paths: voice.on(5, 'pick which paths'),
  missed: voice.on(5, 'missed'),
  l6: voice.at(6),
  realSite: voice.on(6, 'real site'),
  builds: voice.on(6, 'builds'),
  never: voice.on(6, 'never gets'),
  frozen: voice.on(6, 'frozen'),
  l7: voice.at(7),
  three: voice.on(7, 'three kinds'),
  single: voice.on(7, 'single pages'),
  whole: voice.on(7, 'whole workflows'),
  restart: voice.on(7, 'survives a restart'),
  l8: voice.at(8),
  quarter: voice.on(8, 'quarter'),
  marked: voice.on(8, 'marked'),
  original: voice.on(8, 'with the original'),
  fallShort: voice.on(8, 'Fall short'),
  test: voice.on(8, 'test'),
  zero: voice.on(8, 'zero'),
  works: voice.after(8, 'everything else works'),
  l9: voice.at(9),
  eightyFive: voice.on(9, 'eighty-five'),
  browserTests: voice.on(9, 'browser tests'),
  run: voice.on(9, 'run workflows'),
  does: voice.on(9, 'does'),
};

// ───────────────────────── geometry ─────────────────────────
const K = 0.85;
const SOLO: CabPose = { x: 640, y: 54, scale: K };
const LEFT: CabPose = { x: 420, y: 54, scale: K };
const RIGHTP: CabPose = { x: 860, y: 54, scale: K };
// line 8: both slide left to leave a column for the result
const L8_REAL: CabPose = { x: 290, y: 54, scale: K };
const L8_COPY: CabPose = { x: 612, y: 54, scale: K };
const RING: CabPose = { x: 470, y: 74, scale: K };
const GLASS_C = { x: GLASS.x + GLASS.w / 2, y: GLASS.y + GLASS.h / 2 };
const BAY_C = { x: BAY.x + BAY.w / 2, y: BAY.y + BAY.h / 2 };

const seatAt = (r: number, c: number): Pt => [seatX(CAB_MAP, c), seatY(CAB_MAP, r)];
const BOOK_SEAT: [number, number] = [2, 5];
const PRESS_SEAT: [number, number] = [5, 2];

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

// a hundred probes around the copy: 85 aimed at the levers, 15 at the front
const PROBES = 100;
const SLIVER = 15;
const ringCenter: Pt = onCab(RING, CABW / 2, 220);
const RING_RX = 250;
const RING_RY = 220;
// line 8: the result column, right of the copy
const RESULT_X = 800;
const CARD_X0 = 826;
const CARD_Y = 86;
const CHECK_Y = 348;
const ZERO_Y = 446;
const probeAngle = (i: number) => {
  // the sliver sits at the top, centred on twelve o'clock
  const a = i < SLIVER ? (i - (SLIVER - 1) / 2) / PROBES : (i - (SLIVER - 1) / 2) / PROBES;
  return a * 2 * Math.PI;
};

// regions of the screenshot that must match, in glass units
const REGIONS = [
  { x: GLASS.x + 18, y: GLASS.y + 26, w: 140, h: 82 },
  { x: GLASS.x + 166, y: GLASS.y + 120, w: 118, h: 96 },
];

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const glassC = onCab(SOLO, GLASS_C.x, GLASS_C.y);
  const cam = tl.channel<CameraState>('cam', { x: glassC[0], y: glassC[1], k: 1.6 }, cameraInterp);
  tl.tween(cam, CAMERA_HOME, { at: T.browser, dur: 2.0, ease: ease.move });
  tl.tween(cam, { x: glassC[0], y: glassC[1] + 40, k: 1.25 }, { at: T.signup - 0.3, dur: 1.2, ease: ease.move });
  // at first only the glass is there; the machine around it shows as the camera pulls back
  const bodyIn = tl.channel('bodyIn', 0);
  tl.tween(bodyIn, 1, { at: T.browser + 0.2, dur: 1.6, ease: ease.enter });
  tl.tween(cam, CAMERA_HOME, { at: T.l4, dur: 1.1, ease: ease.move });

  const real = tl.channel('real', { ...SOLO });
  tl.tween(real, { ...LEFT }, { at: T.realSite, dur: 1.3, ease: ease.move });
  tl.tween(real, { ...L8_REAL }, { at: T.l8, dur: 1.0, ease: ease.move });
  const realSign = tl.channel('realSign', 0);
  tl.tween(realSign, 1, { at: T.realSite, dur: 0.5, ease: ease.enter });
  const realOut = tl.channel('realOut', 0);
  tl.tween(realOut, 1, { at: T.l9, dur: 0.7, ease: ease.enter });
  const twin = tl.channel('twin', { ...RIGHTP, y: RIGHTP.y + 50 });
  tl.tween(twin, { ...RIGHTP }, { at: T.builds, dur: 1.2, ease: ease.move });
  tl.tween(twin, { ...L8_COPY }, { at: T.l8, dur: 1.0, ease: ease.move });
  tl.tween(twin, { ...RING }, { at: T.l9 + 0.2, dur: 1.3, ease: ease.move });
  const twinIn = tl.channel('twinIn', 0);
  tl.tween(twinIn, 1, { at: T.builds, dur: 1.0, ease: ease.enter });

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
  tl.tween(browserTag, 1, { at: T.browser + 1.4, dur: 0.6, ease: ease.enter });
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
  tl.tween(hiddenTag, 1, { at: T.press + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(hiddenTag, 0, { at: T.l3, dur: 0.5, ease: ease.enter });

  // line 3: the sign-up form
  const form = tl.channel('form', 0);
  tl.tween(form, 1, { at: T.signup, dur: 0.6, ease: ease.enter });
  tl.tween(form, 0, { at: T.l4, dur: 0.5, ease: ease.enter });
  const q1 = tl.channel('q1', 0);
  tl.tween(q1, 1, { at: T.entries, dur: 0.5, ease: ease.pop });
  const q2 = tl.channel('q2', 0);
  tl.tween(q2, 1, { at: T.later, dur: 0.5, ease: ease.pop });

  // line 4: press, then look in three places
  const booked = tl.channel('booked', 0);
  tl.tween(booked, 1, { at: T.book, dur: 0.4, ease: ease.enter });
  tl.tween(booked, 0, { at: T.l5, dur: 0.5, ease: ease.enter });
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

  // line 6: the copy, the cursor going back and forth, no score until it is frozen
  const hop = tl.channel('hop', 0);
  tl.tween(hop, 3, { at: T.builds + 0.8, dur: 3.2, ease: ease.linear });
  const dial = tl.channel('dial', 0);
  tl.tween(dial, 1, { at: T.never, dur: 0.5, ease: ease.enter });
  tl.tween(dial, 2, { at: T.frozen, dur: 0.6, ease: ease.enter });
  tl.tween(dial, 3, { at: T.l7, dur: 0.5, ease: ease.enter });
  const freeze = tl.channel('freeze', 0);
  tl.tween(freeze, 1, { at: T.frozen, dur: 0.6, ease: ease.pop });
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

  // line 8: four browser tests, one with a screenshot check; marked regions; a thin edge that differs; a zero
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: T.l8 + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cards, 2, { at: T.l9, dur: 0.5, ease: ease.enter });
  const camGlyph = tl.channel('camGlyph', 0);
  tl.tween(camGlyph, 1, { at: T.quarter, dur: 0.45, ease: ease.pop });
  const regions = tl.channel('regions', 0);
  tl.tween(regions, 1, { at: T.marked, dur: 0.5, ease: ease.enter });
  tl.tween(regions, 2, { at: T.original - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(regions, 3, { at: T.l9, dur: 0.5, ease: ease.enter });
  const edge = tl.channel('edge', 0);
  tl.tween(edge, 1, { at: T.fallShort, dur: 0.4, ease: ease.enter });
  tl.tween(edge, 0, { at: T.l9, dur: 0.5, ease: ease.enter });
  const check = tl.channel('check', 0);
  tl.tween(check, 1, { at: T.test - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(check, 0, { at: T.l9, dur: 0.5, ease: ease.enter });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: T.zero, dur: 0.35, ease: ease.enter });
  tl.tween(stamp, 2, { at: T.l9, dur: 0.5, ease: ease.enter });

  // line 9: probes press in from every side
  const probes = tl.channel('probes', 0);
  tl.tween(probes, 1, { at: T.eightyFive - 0.1, dur: 1.4, ease: ease.move });
  const share = tl.channel('share', 0);
  tl.tween(share, 1, { at: T.eightyFive - 0.05, dur: 0.6, ease: ease.enter });
  // then the ring closes in on the levers behind the glass; a thin sliver stays on the front
  const press = tl.channel('press', 0);
  tl.tween(press, 1, { at: T.run - 0.1, dur: 1.8, ease: ease.move });
  const does = tl.channel('does', 0);
  tl.tween(does, 1, { at: T.does, dur: 0.9, ease: ease.enter });

  return {
    tl, clock, cam, bodyIn, real, realSign, realOut, twin, twinIn, cur, curOn, curGrid, swipe, shot, browserTag, peek,
    plates, platesOut, blocked, bulbs, vend, seen, seenTag, dot, hiddenTag, form, q1, q2, booked, look1, look2, look3,
    looksOut, dark, tries, blink, noList, hop, dial, freeze, blade, walk, restart, off, kindsOut, kindsShow, cards,
    camGlyph, regions, edge, check, stamp, probes, share, press, does,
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
  const off = s.get(scene.off);
  const kindsOut = s.get(scene.kindsOut);
  const kindsShow = s.get(scene.kindsShow);
  const regions = s.get(scene.regions);
  const edge = s.get(scene.edge);
  const cards = s.get(scene.cards);
  const camGlyph = s.get(scene.camGlyph);
  const pressIn = s.get(scene.press);
  const bodyIn = s.get(scene.bodyIn);
  const curGrid = s.get(scene.curGrid);
  const check = s.get(scene.check);
  const stamp = s.get(scene.stamp);
  const probes = s.get(scene.probes);
  const share = s.get(scene.share);
  const does = s.get(scene.does);

  const presses = [T.click, T.press, T.book];
  let press = 0;
  for (const a of presses) press = Math.max(press, bump(t, a, a + 0.45));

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
    if (r === BOOK_SEAT[0] && c === BOOK_SEAT[1]) look.amber = booked;
    return look;
  };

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

  const realLever = (i: number): LeverLook | null => {
    if (does > 0) return { touched: does * 0.6 * (0.6 + 0.4 * Math.sin(i * 1.7 + t * 2)) };
    return null;
  };

  // the copy's glass: the same seat map, and marked regions
  const twinGlass = (
    <g>
      <SeatMap id={`${ID}-twinmap`} {...CAB_MAP} letters={twin.scale > 0.8} onlyRow={ROW_E} letterSize={24} />
      {regions > 0 && regions < 3 && (
        <g opacity={regions <= 1 ? regions : 1 - clamp(regions - 2)} fill="none" stroke={AMBER_HI} strokeWidth={2} strokeDasharray="6 4">
          {REGIONS.map((g, i) => (
            <rect key={i} x={g.x} y={g.y} width={g.w} height={g.h} rx={6} />
          ))}
        </g>
      )}
    </g>
  );
  const walkCut = cutPolyline(WALK, walk);
  const twinLever = (i: number): LeverLook | null => {
    if (walk > 0 && walk < 1.01 && t < T.l8 + 0.5) {
      const L = leverAt(i);
      const d = Math.hypot(L.x - walkCut.tip[0], (L.y0 + L.y1) / 2 - walkCut.tip[1]);
      if (d < 14) return { solid: 0.8 };
    }
    if (probes > 0.5) return { solid: share * (0.2 + (0.35 + 0.4 * pressIn + 0.2 * does) * Math.max(0, Math.sin(t * 2.6 - i * 0.21)) ** 4) };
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
  if (hop > 0 && hop < 3) {
    const leg = Math.floor(hop);
    const u = hop - leg;
    const a = leg % 2 === 0 ? onCab(real, 200, 160) : onCab(twin, 200, 160);
    const b = leg % 2 === 0 ? onCab(twin, 200, 160) : onCab(real, 200, 160);
    const e = u * u * (3 - 2 * u);
    curPt = [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - Math.sin(e * Math.PI) * 70];
    curShow = Math.min(1, hop * 4, (3 - hop) * 4);
  }

  // the three looks of line 4, in stage units
  const seatStage = realGlassPt(seatAt(...BOOK_SEAT));
  const looksO = 1 - looksOut;
  const card2 = { x: 880, y: 120, w: 220, h: 130 };
  const card3 = { x: 170, y: 300, w: 220, h: 130 };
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

  // the dial
  const dialC: Pt = [640, 150];
  const dialO = dial <= 2 ? clamp(dial) : 1 - clamp(dial - 2);
  const frozen = clamp(dial - 1);

  // probes
  const probeEls: ReactNode[] = [];
  if (probes > 0.01) {
    const bayT = onCab(twin, BAY_C.x, BAY_C.y);
    const glassT = onCab(twin, GLASS_C.x, GLASS_C.y);
    for (let i = 0; i < PROBES; i++) {
      const a = probeAngle(i);
      const u = clamp(probes * 1.6 - (i / PROBES) * 0.6);
      const flow = i >= SLIVER;
      const wave = probes >= 1 && pressIn < 0.05 ? Math.max(0, Math.sin(t * 2.2 - i * 0.37)) ** 3 * 12 : 0;
      const rx = RING_RX + (1 - u) * 90 - wave;
      const ry = RING_RY + (1 - u) * 90 - wave;
      let ox = ringCenter[0] + Math.sin(a) * rx;
      let oy = ringCenter[1] - Math.cos(a) * ry;
      let dir: Pt | null = null;
      let dirK = 0;
      if (flow && pressIn > 0) {
        // close in on the lever bay: a comb down the right side, along the bottom, up the left side
        const f = (i - SLIVER) / (PROBES - SLIVER - 1);
        const k = smoothStep(clamp(pressIn * 1.5 - f * 0.5));
        const push = Math.max(0, Math.sin(t * 3.1 - i * 0.55)) ** 4 * 10 * clamp(pressIn * 2 - 1);
        const [bx0, by0] = onCab(twin, BAY.x + 6, BAY.y + 6);
        const [bx1, by1] = onCab(twin, BAY.x + BAY.w - 6, BAY.y + BAY.h - 4);
        const right = (CABW / 2) * twin.scale + 30;
        const below = twin.y + 440 * twin.scale + 30;
        let px: number;
        let py: number;
        let d: Pt;
        if (f < 0.2) {
          px = twin.x + right - push;
          py = lerp(by0, by1, f / 0.2);
          d = [-1, 0];
        } else if (f < 0.8) {
          px = lerp(bx1, bx0, (f - 0.2) / 0.6);
          py = below - push;
          d = [0, -1];
        } else {
          px = twin.x - right + push;
          py = lerp(by1, by0, (f - 0.8) / 0.2);
          d = [1, 0];
        }
        ox = lerp(ox, px, k);
        oy = lerp(oy, py, k);
        dir = d;
        dirK = k;
      }
      const target = i < SLIVER ? glassT : bayT;
      const L0 = Math.hypot(target[0] - ox, target[1] - oy);
      const ax = (target[0] - ox) / L0;
      const ay = (target[1] - oy) / L0;
      const mx = dir ? lerp(ax, dir[0], dirK) : ax;
      const my = dir ? lerp(ay, dir[1], dirK) : ay;
      const L = Math.hypot(mx, my) || 1;
      const dx = mx;
      const dy = my;
      const len = 26;
      probeEls.push(
        <line
          key={i}
          x1={ox}
          y1={oy}
          x2={ox + (dx / L) * len}
          y2={oy + (dy / L) * len}
          stroke={flow ? TEST : '#7d889e'}
          strokeWidth={flow ? 3 : 2.4}
          strokeLinecap="round"
          opacity={u * (flow ? 0.55 + 0.45 * share : 0.8)}
        />,
      );
    }
  }

  const twinPower = 1 - 0.85 * off;
  const realShow = 1 - realOut;
  const twinShow = twinIn;
  const regionsFly = clamp(regions - 1);

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
      </defs>

      {probeEls}

      {/* the real cabinet */}
      {realShow > 0.01 && (
        <Cabinet
          id={`${ID}-real`}
          {...real}
          bayOpen={Math.max(peek, does * 0.0)}
          glass={bodyIn < 0.999 ? undefined : realGlass}
          lever={realLever}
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
          <Snowflake x={onCab(twin, GLASS_C.x, GLASS_C.y)[0]} y={onCab(twin, GLASS_C.x, GLASS_C.y)[1]} size={56 * Math.min(1, freeze)} opacity={freeze <= 1 ? freeze : 1 - (freeze - 1)} />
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

      {/* line 6: the score dial */}
      {dialO > 0.01 && (
        <g opacity={dialO}>
          <circle cx={dialC[0]} cy={dialC[1]} r={44} fill="#0e121b" stroke={frozen > 0 ? TEST : '#5a6782'} strokeWidth={4} />
          {frozen > 0 && <circle cx={dialC[0]} cy={dialC[1]} r={44} fill="none" stroke={TEST} strokeWidth={14} opacity={0.18 * frozen} />}
          <line x1={dialC[0] - 30} y1={dialC[1] + 30} x2={dialC[0] + 30} y2={dialC[1] - 30} stroke={DIM} strokeWidth={4} strokeLinecap="round" opacity={1 - frozen} />
          <Label x={dialC[0]} y={dialC[1] + 72} size={24} color={frozen > 0.5 ? TEST : DIM}>
            {frozen > 0.5 ? 'Tests run' : 'No score'}
          </Label>
        </g>
      )}

      {/* line 7: three kinds of test */}
      {kindsShow > 0.01 && kindsOut < 1 && (
        <g opacity={1 - kindsOut}>
          {blade > 0.01 && (
            <g opacity={clamp(blade * 3)}>
              {(() => {
                const tip = onCab(twin, GLASS.x + GLASS.w - 30, GLASS_C.y);
                const x0 = lerp(1290, tip[0] + 150, 0);
                const x = lerp(x0, tip[0], blade);
                return (
                  <>
                    <line x1={x + 170} y1={tip[1]} x2={x} y2={tip[1]} stroke={TEST} strokeWidth={3} strokeLinecap="round" />
                    <path d={`M${x},${tip[1]} l14,-7 l0,14 Z`} fill={TEST} />
                  </>
                );
              })()}
              <Label x={twin.x + (CABW / 2) * twin.scale + 22} y={onCab(twin, 0, GLASS_C.y)[1] - 30} size={28} anchor="start" color={TEST}>
                Pages
              </Label>
            </g>
          )}
          {walk > 0.01 && (
            <g>
              <Trail pts={walkCut.pts.map((p) => onCab(twin, p[0], p[1]))} color={TEST} width={2.2} />
              <Cursor x={onCab(twin, walkCut.tip[0], walkCut.tip[1])[0]} y={onCab(twin, walkCut.tip[0], walkCut.tip[1])[1]} size={0.85} color={TEST} />
              <Label x={twin.x + (CABW / 2) * twin.scale + 22} y={onCab(twin, 0, BAY_C.y)[1]} size={28} anchor="start" color={TEST} opacity={clamp(walk * 6)}>
                Workflows
              </Label>
            </g>
          )}
          {restart > 0.01 && (
            <g opacity={restart}>
              <PowerGlyph x={twin.x + (CABW / 2) * twin.scale + 48} y={onCab(twin, 0, 30)[1] + 6} size={40} on={1 - off} color={TEST} />
              <Label x={twin.x + (CABW / 2) * twin.scale + 82} y={onCab(twin, 0, 30)[1] + 6} size={28} anchor="start" color={TEST}>
                Restart
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 8: four browser tests; one in four also checks a screenshot */}
      {cards > 0.01 && cards < 2 && (
        <g opacity={cards <= 1 ? cards : 2 - cards}>
          {[0, 1, 2, 3].map((k) => {
            const x = CARD_X0 + k * 74;
            const y = CARD_Y;
            const u = clamp(cards * 2.4 - k * 0.35);
            const isShot = k === 1;
            return (
              <g key={k} opacity={u} transform={`translate(0,${(1 - u) * 14})`}>
                <rect x={x} y={y} width={56} height={72} rx={8} fill="#141a28" stroke={TEST} strokeWidth={isShot ? 2.4 * Math.max(1, 1 + camGlyph * 0.2) : 1.6} strokeOpacity={isShot ? 0.6 + 0.4 * camGlyph : 0.6} />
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
        </g>
      )}

      {/* the marked regions fly from the copy to the real front */}
      {regionsFly > 0 && regions < 3 && (
        <g opacity={regions < 2.01 ? 1 : 1 - clamp(regions - 2)} fill="none" stroke={AMBER_HI} strokeWidth={2} strokeDasharray="6 4">
          {REGIONS.map((g, i) => {
            const a = onCab(twin, g.x, g.y);
            const b = onCab(real, g.x, g.y);
            const u = smoothStep(clamp(regionsFly * 1.2 - i * 0.2));
            return <rect key={i} x={lerp(a[0], b[0], u)} y={lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * 40} width={g.w * real.scale} height={g.h * real.scale} rx={6} />;
          })}
        </g>
      )}
      {regions > 0.01 && regions < 3 && (
        <g opacity={regions <= 1 ? regions : 1 - clamp(regions - 2)}>
          {(() => {
            const g = REGIONS[1];
            const tip = onCab(twin, g.x + g.w, g.y + g.h / 2);
            return (
              <>
                <Label x={RESULT_X} y={tip[1]} size={28} anchor="start" color={AMBER_HI}>
                  Marked regions
                </Label>
                <Leader a={[RESULT_X - 10, tip[1]]} b={[tip[0] + 4, tip[1]]} color={AMBER_HI} />
              </>
            );
          })()}
        </g>
      )}
      {/* one region off by a thin edge */}
      {edge > 0.01 && (
        <g opacity={edge}>
          {(() => {
            const g = REGIONS[1];
            const [x0, y0] = onCab(real, g.x, g.y);
            const w = g.w * real.scale;
            const h = g.h * real.scale;
            const off = 7 * edge;
            return (
              <>
                <line x1={x0 + w - off} y1={y0 + 6} x2={x0 + w - off} y2={y0 + h - 6} stroke={FAIL} strokeWidth={2.5} strokeLinecap="round" />
                <line x1={x0 + 6} y1={y0 + h - off} x2={x0 + w - off} y2={y0 + h - off} stroke={FAIL} strokeWidth={2.5} strokeLinecap="round" />
              </>
            );
          })()}
        </g>
      )}
      {/* the result: everything else passes, the test still scores zero */}
      {check > 0.01 && (
        <g opacity={check}>
          <CheckMark x={RESULT_X + 32} y={CHECK_Y} size={30} color={RIGHT} opacity={1} />
          <Label x={RESULT_X + 76} y={CHECK_Y} size={26} anchor="start" color={INK}>
            Other checks: pass
          </Label>
        </g>
      )}
      {stamp > 0.01 && (
        <g opacity={stamp <= 1 ? stamp : 1 - (stamp - 1)}>
          <g transform={`translate(${RESULT_X + 32},${ZERO_Y}) scale(${lerp(1.8, 1, Math.min(1, stamp))})`}>
            <text x={0} y={0} fontSize={100} fontWeight={800} fill={FAIL} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT}>
              0
            </text>
          </g>
          <Label x={RESULT_X + 76} y={ZERO_Y} size={26} anchor="start" color={INK}>
            Region off: test = 0
          </Label>
        </g>
      )}

      {/* line 9 */}
      {share > 0.01 && (
        <g opacity={share}>
          <Label x={1000} y={250} size={120} weight={800} color={TEST}>
            85%
          </Label>
          <Label x={1000} y={336} size={32} color={INK}>
            Browser tests
          </Label>
        </g>
      )}

      {/* at first only the glass: the machine around it shows as the camera pulls back */}
      {bodyIn < 0.999 && (
        <g transform={`translate(${real.x - (CABW / 2) * real.scale},${real.y}) scale(${real.scale})`}>
          <rect x={GLASS.x} y={GLASS.y} width={GLASS.w} height={GLASS.h} rx={10} fill="#0d121c" stroke="#4a5570" strokeWidth={1.5} />
          {realGlass}
        </g>
      )}

      {/* the agent */}
      <Cursor x={curPt[0]} y={curPt[1]} size={1.1} opacity={curShow} press={press} />
    </Camera>
  );
}

const smoothStep = (u: number) => u * u * (3 - 2 * u);
export const vizScene = () => scene;

// Five Doors, chapter 1: a map of an example shop, explored by the QA browser, a journey pulled out of it, a failing
// step turned into a bug with its recording, two dials and a design document, one weekly run, and the four-stop loop.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BugCard,
  BugIcon,
  Dust,
  EnvTag,
  Glow,
  JOURNEY_PAGES,
  Journey,
  K,
  MAP_H,
  MAP_W,
  MONO,
  PAGES,
  PAGE_IX,
  PROD_DAY,
  PROD_HOUR,
  PageTile,
  Pill,
  QADot,
  ROADS,
  RecStrip,
  T,
  Tick,
  UI,
  along,
  arcPath,
  clamp01,
  lerp,
  polar,
  popS,
  seg,
  smooth,
  stag,
  typed,
  vertexU,
} from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;

// ------------------------------------------------------------------ geometry, once

interface MapT {
  x: number;
  y: number;
  s: number;
}
const L_A0: MapT = { x: 160, y: 78, s: 0.96 };
const L_A: MapT = { x: 46, y: 110, s: 0.78 };
const L_C: MapT = { x: 60, y: 70, s: 0.46 };
const L_D: MapT = { x: 270, y: 92, s: 0.74 };
const L_E: MapT = { x: 66, y: 146, s: 0.66 };

const JOURNEY_IDS = ['home', 'catalog', 'product', 'cart', 'checkout'];
const JLOCAL: [number, number][] = JOURNEY_IDS.map((id) => [PAGES[PAGE_IX[id]].x, PAGES[PAGE_IX[id]].y]);
const VU = JLOCAL.map((_, i) => vertexU(JLOCAL, i));
/** the exploration: the purchase path first, then the pages it skipped */
const ROUTE = ['home', 'catalog', 'product', 'cart', 'checkout', 'orders', 'account', 'help', 'home'].map((id) => PAGE_IX[id]);
const VISIT_AT: number[] = PAGES.map((_, i) => {
  const k = ROUTE.indexOf(i);
  return k < 0 ? 99 : k;
});

// the bug stack: card (w 360, h 150) with the strip 40 under it
const CARD_W = 360;
const CARD_H = 150;
const STRIP_DY = CARD_H + 42;
interface BugT {
  x: number;
  y: number;
  k: number;
}
const B_B: BugT = { x: 872, y: 178, k: 1 };
const B_C: BugT = { x: 60, y: 300, k: 1 };
const B_E: BugT = { x: 812, y: 186, k: 1 };
const checkoutAt = (m: MapT): [number, number] => [m.x + m.s * PAGES[PAGE_IX.checkout].x, m.y + m.s * PAGES[PAGE_IX.checkout].y];
const PIN_K = 0.1;
const B_PIN: BugT = (() => {
  const [px, py] = checkoutAt(L_D);
  return { x: px - (CARD_W / 2) * PIN_K, y: py - (CARD_H / 2) * PIN_K, k: PIN_K };
})();

// the dials, big (line 5) and small (line 6)
interface DialT {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  r: number;
}
const DIAL_BIG: DialT = { x1: 790, y1: 262, x2: 1080, y2: 262, r: 112 };
const DIAL_SMALL: DialT = { x1: 700, y1: 132, x2: 970, y2: 132, r: 48 };
const DIAL_GONE: DialT = { x1: 1180, y1: 70, x2: 1210, y2: 70, r: 8 };
const BUDGET_FILL = 0.62; // a made-up level, said so on the stage
const PIP_SLOTS = 9;
const PIP_LIMIT = 6;

// the design document
const DOC = { x: 640, y: 236, w: 580, h: 236 };

// the week strip under the map in line 7
const WEEK = { x: 270, y: 470, w: 740, h: 46 };
const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEK_RUN_DAY = PROD_DAY;
const WEEK_RUN_AT = PROD_DAY + PROD_HOUR / 24;

// the loop track around everything in line 8: a rounded rectangle, clockwise from the top-left corner
const TRACK = { x0: 48, y0: 90, x1: 1232, y1: 488, r: 46 };
const TRACK_PTS: [number, number][] = (() => {
  const { x0, y0, x1, y1, r } = TRACK;
  const pts: [number, number][] = [];
  const corner = (cx: number, cy: number, a0: number) => {
    for (let k = 0; k <= 8; k++) pts.push(polar(cx, cy, r, a0 + (k * 90) / 8));
  };
  corner(x0 + r, y0 + r, 180);
  corner(x1 - r, y0 + r, 270);
  corner(x1 - r, y1 - r, 0);
  corner(x0 + r, y1 - r, 90);
  pts.push([x0, y0 + r]);
  return pts;
})();
const trackLen = (() => {
  let t = 0;
  for (let i = 1; i < TRACK_PTS.length; i++) t += Math.hypot(TRACK_PTS[i][0] - TRACK_PTS[i - 1][0], TRACK_PTS[i][1] - TRACK_PTS[i - 1][1]);
  return t;
})();
/** u along the track of a point on its top or bottom edge */
const uTop = (x: number) => (TRACK.r * Math.PI * 0.5 + (x - TRACK.x0 - TRACK.r)) / trackLen;
const uBottom = (x: number) => {
  const { x0, y0, x1, y1, r } = TRACK;
  const before = (r * Math.PI) / 2 + (x1 - x0 - 2 * r) + (r * Math.PI) / 2 + (y1 - y0 - 2 * r) + (r * Math.PI) / 2;
  return (before + (x1 - r - x)) / trackLen;
};
const STATIONS = [
  { label: 'explore', x: 236, y: TRACK.y0, u: uTop(236) },
  { label: 'record journeys', x: 560, y: TRACK.y0, u: uTop(560) },
  { label: 'run again', x: 990, y: TRACK.y0, u: uTop(990) },
  { label: 'file bugs with evidence', x: 990, y: TRACK.y1, u: uBottom(990) },
];

// ------------------------------------------------------------------ timeline

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);

  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const map = tl.channel<MapT>('map', L_A0);
  const win = ch('window');
  const tiles = ch('tiles');
  const roads = ch('roads');
  const url = ch('url typed');
  const madeUp = ch('made-up label');
  const tag = ch('production tag');
  const tagGlow = ch('production glow');
  const lbl = ch('page labels', 1);
  const lblC = ch('checkout label', 1);
  const dimNJ = ch('dim other pages');

  const dotO = ch('dot');
  const drop = ch('dot drop');
  const mode = ch('dot mode');
  const route = ch('route');
  const walk = ch('walk');
  const zip = ch('zip trail');
  const descGlow = ch('note glow');
  const jr = ch('test run');
  const exploreL = ch('exploration label');
  const newUserL = ch('new user label');

  const jDraw = ch('journey draw');
  const nameO = ch('journey name');
  const descO = ch('description');
  const rec = ch('steps recorded');
  const recordedL = ch('recorded label');
  const fasterL = ch('faster label');
  const testRunL = ch('test run label');
  const passL = ch('pass label');
  const scanO = ch('scan');
  const scanP = ch('scan pos');
  const cross = ch('step 5 cross');
  const failL = ch('failed label');

  const bug = tl.channel<BugT>('bug stack', B_B);
  const stripU = ch('strip unroll');
  const stripO = ch('strip', 1);
  const magO = ch('magnifier');
  const magU = ch('magnifier pos');
  const recL = ch('recording label');
  const cardRise = ch('card rise');
  const chip = ch('confirmed chip');
  const dup = ch('duplicate');
  const pulse = ch('play pulse');
  const playU = ch('playhead');
  const lookL = ch('one look label');
  const bugGlow = ch('bug glow');
  const bugO = ch('bug stack o', 1);
  const pin = ch('bug pin');

  const dials = tl.channel<DialT>('dials', DIAL_BIG);
  const dial1 = ch('budget dial');
  const dial2 = ch('limit dial');
  const budF = ch('budget fill');
  const budL = ch('budget label');
  const budSub = ch('budget sub');
  const pips = ch('bug pips');
  const bounce = ch('pips bounce');
  const limL = ch('limit label');
  const limSub = ch('limit sub');
  const madeUpLevels = ch('made-up levels');

  const doc = ch('doc');
  const docGone = ch('doc gone');
  const docSub = ch('doc sub');
  const sent1 = ch('sentence 1');
  const sent2 = ch('sentence 2');
  const link = ch('link');
  const linkTick = ch('link tick');

  const week = ch('week strip');
  const weekTick = ch('week tick');
  const weekL = ch('week label');
  const fineL = ch('fine label');

  const loopP = ch('loop');
  const loopO = ch('loop o', 1);
  const loopHi = ch('loop highlight', -1);

  // ---- line 0: the map, the address, the tag, the browser
  tl.tween(win, 1, { at: 0, dur: 0.7, ease: ease.enter });
  tl.tween(tiles, 1, { at: 0.15, dur: 2.8, ease: ease.linear });
  tl.tween(roads, 1, { at: 0.9, dur: 3.0, ease: ease.draw });
  tl.tween(url, 1, { at: voice.on(0, 'the app your') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(madeUp, 1, { at: voice.on(0, 'already'), dur: 0.5, ease: ease.enter });
  tl.tween(tag, 1, { at: voice.on(0, 'production') - 0.05, dur: 0.55, ease: ease.linear });
  tl.tween(tagGlow, 1, { at: voice.on(0, 'production'), dur: 0.3, ease: ease.enter });
  tl.tween(tagGlow, 0, { at: voice.on(0, 'production') + 1.0, dur: 0.8, ease: ease.move });
  tl.set(dotO, 1, voice.on(0, 'let a browser') - 0.05);
  tl.tween(drop, 1, { at: voice.on(0, 'let a browser') - 0.05, dur: 0.6, ease: ease.enter });

  // ---- line 1: exploration
  tl.tween(exploreL, 1, { at: voice.on(1, 'exploration'), dur: 0.5, ease: ease.enter });
  tl.tween(route, 4, { at: voice.on(1, 'driving'), dur: 3.1, ease: ease.linear });
  tl.tween(route, 8, { at: voice.on(1, 'discovering'), dur: 2.3, ease: ease.linear });
  tl.tween(newUserL, 1, { at: voice.on(1, 'the way a new') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(exploreL, 0, { at: voice.end(1) + 0.35, dur: 0.4, ease: ease.move });
  tl.tween(newUserL, 0, { at: voice.end(1) + 0.35, dur: 0.4, ease: ease.move });

  // ---- line 2: the journey
  tl.tween(map, L_A, { at: voice.at(2), dur: 1.2, ease: ease.move });
  tl.tween(dimNJ, 1, { at: voice.at(2), dur: 1.0, ease: ease.move });
  tl.tween(jDraw, 1, { at: voice.on(2, 'path'), dur: 1.5, ease: ease.draw });
  tl.tween(nameO, 1, { at: voice.on(2, 'journey') - 0.1, dur: 0.5, ease: ease.enter });
  tl.set(mode, 2, voice.on(2, 'An agent') - 0.1);
  tl.tween(descO, 1, { at: voice.on(2, 'An agent'), dur: 0.5, ease: ease.enter });
  tl.tween(lbl, 0, { at: voice.on(2, 'An agent'), dur: 0.4, ease: ease.move });
  tl.tween(walk, 1, { at: voice.on(2, 'follows'), dur: 1.5, ease: ease.move });
  tl.tween(descGlow, 1, { at: voice.on(2, 'follows'), dur: 0.3, ease: ease.enter });
  tl.tween(descGlow, 0, { at: voice.on(2, 'until'), dur: 0.5, ease: ease.move });
  tl.tween(walk, 0, { at: voice.on(2, 'until') + 0.05, dur: 0.6, ease: ease.move });
  tl.tween(walk, 1, { at: voice.on(2, 'has run'), dur: 1.9, ease: ease.linear });
  tl.tween(rec, 1, { at: voice.on(2, 'has run'), dur: 1.9, ease: ease.linear });
  tl.tween(recordedL, 1, { at: voice.on(2, 'recorded'), dur: 0.5, ease: ease.enter });
  tl.tween(walk, 0, { at: voice.on(2, 'recorded') + 1.0, dur: 0.5, ease: ease.move });
  tl.tween(fasterL, 1, { at: voice.on(2, 'later runs'), dur: 0.5, ease: ease.enter });
  tl.tween(zip, 1, { at: voice.on(2, 'later runs') - 0.05, dur: 0.1, ease: ease.linear });
  tl.tween(walk, 1, { at: voice.on(2, 'later runs'), dur: 0.7, ease: ease.enter });
  tl.tween(zip, 0, { at: voice.on(2, 'later runs') + 0.75, dur: 0.4, ease: ease.linear });
  tl.tween(walk, 0, { at: voice.end(2) + 0.15, dur: 0.6, ease: ease.move });
  for (const c of [descO, recordedL, fasterL]) tl.tween(c, 0, { at: voice.end(2) + 0.3, dur: 0.4, ease: ease.move });

  // ---- line 3: the test run
  tl.tween(testRunL, 1, { at: voice.on(3, 'test run'), dur: 0.5, ease: ease.enter });
  tl.set(mode, 3, voice.on(3, 'test run'));
  const t4 = voice.on(3, 'replays') + 3.6;
  tl.tween(jr, VU[3], { at: voice.on(3, 'replays'), dur: 3.6, ease: ease.linear });
  tl.tween(jr, 0.975, { at: t4, dur: voice.on(4, 'fails') - 0.2 - t4, ease: ease.linear });
  tl.tween(jr, 1, { at: voice.on(4, 'fails') - 0.2, dur: 0.2, ease: ease.linear });
  tl.tween(jr, 0.9, { at: voice.on(4, 'fails') + 0.25, dur: 0.6, ease: ease.enter });
  tl.tween(tagGlow, 1, { at: voice.on(3, 'against production'), dur: 0.35, ease: ease.enter });
  tl.tween(tagGlow, 0, { at: voice.on(3, 'against production') + 1.6, dur: 0.7, ease: ease.move });
  tl.tween(passL, 1, { at: t4, dur: 0.5, ease: ease.enter });
  tl.set(scanO, 1, voice.on(3, 'watches') - 0.05);
  tl.tween(scanP, 2, { at: voice.on(3, 'watches') - 0.05, dur: 3.3, ease: ease.linear });
  tl.tween(scanO, 0, { at: voice.on(3, 'watches') + 3.0, dur: 0.3, ease: ease.linear });

  // ---- line 4: the failure, the recording, the bug
  tl.tween(cross, 1, { at: voice.on(4, 'fails'), dur: 0.45, ease: ease.linear });
  tl.tween(failL, 1, { at: voice.on(4, 'fails'), dur: 0.4, ease: ease.enter });
  for (const c of [testRunL, passL, nameO]) tl.tween(c, 0, { at: voice.on(4, 'fails'), dur: 0.35, ease: ease.move });
  tl.tween(stripU, 1, { at: voice.on(4, 'checks') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(recL, 1, { at: voice.on(4, 'recording'), dur: 0.5, ease: ease.enter });
  tl.tween(magO, 1, { at: voice.on(4, 'checks') + 0.4, dur: 0.3, ease: ease.enter });
  tl.tween(magU, 0.7, { at: voice.on(4, 'checks') + 0.5, dur: 1.4, ease: ease.move });
  tl.tween(magO, 0, { at: voice.on(4, 'confirmed') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(cardRise, 1, { at: voice.on(4, 'confirmed') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(chip, 1, { at: voice.on(4, 'bug with') , dur: 0.4, ease: ease.linear });
  tl.tween(dup, 1, { at: voice.on(4, 'unless'), dur: 1.4, ease: ease.move });
  tl.tween(pulse, 1, { at: voice.on(4, 'costs'), dur: 0.8, ease: ease.linear });
  tl.tween(playU, 1, { at: voice.on(4, 'costs'), dur: 1.4, ease: ease.linear });
  tl.tween(lookL, 1, { at: voice.on(4, 'costs'), dur: 0.5, ease: ease.enter });
  for (const c of [failL, recL, lookL]) tl.tween(c, 0, { at: voice.end(4) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(lblC, 0, { at: voice.end(4) + 0.3, dur: 0.4, ease: ease.move });

  // ---- line 5: two dials
  tl.tween(map, L_C, { at: voice.at(5), dur: 1.4, ease: ease.move });
  tl.tween(bug, B_C, { at: voice.at(5), dur: 1.4, ease: ease.move });
  tl.tween(dial1, 1, { at: voice.on(5, 'a budget') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(budF, BUDGET_FILL, { at: voice.on(5, 'budget'), dur: 1.9, ease: ease.move });
  tl.tween(budL, 1, { at: voice.on(5, 'budget'), dur: 0.4, ease: ease.enter });
  tl.tween(budSub, 1, { at: voice.on(5, 'credits'), dur: 0.4, ease: ease.enter });
  tl.tween(madeUpLevels, 1, { at: voice.on(5, 'credits'), dur: 0.4, ease: ease.enter });
  tl.tween(dial2, 1, { at: voice.on(5, 'and a bug') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(limL, 1, { at: voice.on(5, 'bug limit'), dur: 0.4, ease: ease.enter });
  tl.tween(pips, PIP_LIMIT, { at: voice.on(5, 'bug limit'), dur: voice.on(5, 'stops') - voice.on(5, 'bug limit'), ease: ease.linear });
  tl.tween(limSub, 1, { at: voice.on(5, 'stops'), dur: 0.4, ease: ease.enter });
  tl.tween(bounce, 1, { at: voice.on(5, 'stops'), dur: 1.6, ease: ease.linear });

  // ---- line 6: the design document
  tl.tween(dials, DIAL_SMALL, { at: voice.at(6), dur: 1.0, ease: ease.move });
  tl.tween(madeUpLevels, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(budSub, 0, { at: voice.at(6), dur: 0.3, ease: ease.move });
  tl.tween(limSub, 0, { at: voice.at(6), dur: 0.3, ease: ease.move });
  tl.tween(doc, 1, { at: voice.on(6, 'design document') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(docSub, 1, { at: voice.on(6, 'what the app'), dur: 0.5, ease: ease.enter });
  tl.tween(sent1, 1, { at: voice.on(6, 'supposed'), dur: 1.0, ease: ease.linear });
  tl.tween(sent2, 1, { at: voice.on(6, 'do') + 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(bugGlow, 1, { at: voice.on(6, 'behavior'), dur: 0.5, ease: ease.enter });
  tl.tween(link, 1, { at: voice.on(6, 'has something') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(linkTick, 1, { at: voice.on(6, 'check against'), dur: 0.45, ease: ease.linear });

  // ---- line 7: once a week
  const a7 = voice.at(7);
  tl.tween(dials, DIAL_GONE, { at: a7, dur: 0.8, ease: ease.move });
  tl.tween(dial1, 0, { at: a7 + 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(dial2, 0, { at: a7 + 0.3, dur: 0.5, ease: ease.linear });
  for (const c of [budL, limL]) tl.tween(c, 0, { at: a7, dur: 0.3, ease: ease.linear });
  tl.tween(docGone, 1, { at: a7, dur: 0.8, ease: ease.move });
  tl.tween(link, 0, { at: a7, dur: 0.3, ease: ease.linear });
  tl.tween(linkTick, 0, { at: a7, dur: 0.3, ease: ease.linear });
  tl.tween(bugGlow, 0, { at: a7, dur: 0.3, ease: ease.linear });
  tl.tween(map, L_D, { at: a7, dur: 1.3, ease: ease.move });
  tl.tween(bug, B_PIN, { at: a7, dur: 1.2, ease: ease.move });
  tl.tween(bugO, 0, { at: a7, dur: 0.3, ease: ease.linear });
  tl.tween(pin, 1, { at: a7 + 0.7, dur: 0.4, ease: ease.enter });
  tl.tween(week, 1, { at: voice.on(7, 'run once') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(weekTick, 1, { at: voice.on(7, 'once a week'), dur: 0.5, ease: ease.linear });
  tl.tween(weekL, 1, { at: voice.on(7, 'once a week'), dur: 0.45, ease: ease.enter });
  tl.tween(tagGlow, 1, { at: voice.on(7, 'a fine place'), dur: 0.5, ease: ease.enter });
  tl.tween(fineL, 1, { at: voice.on(7, 'a fine place'), dur: 0.5, ease: ease.enter });

  // ---- line 8: the loop
  const a8 = voice.at(8);
  for (const c of [week, weekTick, weekL, fineL]) tl.tween(c, 0, { at: a8 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(tagGlow, 0.35, { at: a8 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(map, L_E, { at: a8, dur: 1.3, ease: ease.move });
  tl.tween(pin, 0, { at: a8, dur: 0.3, ease: ease.linear });
  tl.set(bug, { ...B_E, k: 0.92, y: B_E.y + 20 }, a8 + 0.3);
  tl.tween(bugO, 1, { at: a8 + 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(bug, B_E, { at: a8 + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(dotO, 0, { at: a8 + 1.6, dur: 0.3, ease: ease.linear });
  tl.set(mode, 5, voice.on(8, 'explore') - 0.3);
  tl.tween(dotO, 1, { at: voice.on(8, 'explore') - 0.3, dur: 0.3, ease: ease.linear });
  const stopsAt = [voice.on(8, 'explore'), voice.on(8, 'record'), voice.on(8, 'run them'), voice.on(8, 'file bugs')];
  STATIONS.forEach((st, i) => {
    tl.tween(loopP, st.u, { at: stopsAt[i] - 0.45, dur: 0.5, ease: ease.move });
    tl.set(loopHi, i, stopsAt[i]);
  });
  tl.tween(loopP, 1, { at: stopsAt[3] + 0.3, dur: 0.9, ease: ease.move });
  tl.set(loopHi, -1, stopsAt[3] + 1.1);
  tl.tween(loopO, 1, { at: 0, dur: 0.01 });

  return {
    tl, life, map, win, tiles, roads, url, madeUp, tag, tagGlow, lbl, lblC, dimNJ,
    dotO, drop, mode, route, walk, zip, descGlow, jr, exploreL, newUserL,
    jDraw, nameO, descO, rec, recordedL, fasterL, testRunL, passL, scanO, scanP, cross, failL,
    bug, stripU, stripO, magO, magU, recL, cardRise, chip, dup, pulse, playU, lookL, bugGlow, bugO, pin,
    dials, dial1, dial2, budF, budL, budSub, pips, bounce, limL, limSub, madeUpLevels,
    doc, docGone, docSub, sent1, sent2, link, linkTick,
    week, weekTick, weekL, fineL, loopP, loopO, loopHi,
  };
}
const scene = buildScene();
type Sc = typeof scene;

// ------------------------------------------------------------------ pieces

const ROAD_D = (m: MapT, a: number, b: number): string => {
  const pa = PAGES[a];
  const pb = PAGES[b];
  const x0 = m.x + m.s * pa.x;
  const y0 = m.y + m.s * pa.y;
  const x1 = m.x + m.s * pb.x;
  const y1 = m.y + m.s * pb.y;
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2 + 18 * m.s;
  return `M${x0},${y0} Q${mx},${my} ${x1},${y1}`;
};

function ShopMap({ s, v }: { s: SceneState; v: Sc }) {
  const m = s.get(v.map);
  const winO = s.get(v.win);
  if (winO <= 0.004) return null;
  const life = s.get(v.life);
  const tilesP = s.get(v.tiles);
  const roadsP = s.get(v.roads);
  const route = s.get(v.route);
  const drop = s.get(v.drop);
  const dim = s.get(v.dimNJ);
  const lbl = s.get(v.lbl);
  const lblC = s.get(v.lblC);
  const W = MAP_W * m.s;
  const H = MAP_H * m.s;
  const tb = 56 * m.s;
  const urlU = s.get(v.url);
  const urlText = typed('shop.example.com', urlU);
  const urlSize = Math.max(20, 26 * m.s);
  const tagU = s.get(v.tag);
  const tagGlow = s.get(v.tagGlow);
  const madeUp = s.get(v.madeUp);

  const lit = PAGES.map((p, i) => {
    const visit = p.id === 'home' ? drop : clamp01((route - (VISIT_AT[i] - 0.15)) * 4);
    const inJ = JOURNEY_IDS.includes(p.id);
    return visit * (inJ ? 1 : 1 - 0.55 * dim);
  });
  const caret = urlU > 0 && urlU < 1;

  return (
    <g opacity={winO}>
      <defs>
        <linearGradient id="five-doors-1-win" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16203a" />
          <stop offset="1" stopColor="#0c1222" />
        </linearGradient>
      </defs>
      <rect x={m.x - 14} y={m.y - 14} width={W + 28} height={H + 28} rx={30 * m.s + 10} fill={K.prod} opacity={0.05 + 0.06 * tagU} />
      <rect x={m.x} y={m.y} width={W} height={H} rx={22 * m.s} fill="url(#five-doors-1-win)" stroke={tagU > 0.5 ? K.prod : '#34405c'} strokeOpacity={0.6 + 0.4 * tagGlow} strokeWidth={2.5} />
      <line x1={m.x} y1={m.y + tb} x2={m.x + W} y2={m.y + tb} stroke="#ffffff" strokeOpacity={0.07} />
      {['#f87171', '#fbbf24', '#34d399'].map((c, i) => (
        <circle key={c} cx={m.x + (24 + i * 20) * m.s} cy={m.y + tb / 2} r={6 * m.s} fill={c} opacity={0.65} />
      ))}
      <rect x={m.x + 96 * m.s} y={m.y + tb / 2 - 18 * m.s} width={540 * m.s} height={36 * m.s} rx={18 * m.s} fill="#0a0f1c" stroke="#ffffff" strokeOpacity={0.1} />
      <text x={m.x + 116 * m.s} y={m.y + tb / 2 + urlSize * 0.36} fontSize={urlSize} fontFamily={MONO} fill={K.white} fontWeight={600}>
        {urlText}
        {caret ? '▏' : ''}
      </text>
      {madeUp > 0.01 && (
        <text x={m.x + 8} y={m.y - 14} fontSize={20} fontFamily={UI} fill={K.muted} opacity={madeUp}>
          made-up shop
        </text>
      )}
      {tagU > 0.004 && <EnvTag x={m.x + W - 22 * m.s} y={m.y + tb / 2} env="prod" size={22} anchor="end" o={clamp01(tagU * 3)} scale={popS(tagU) * 1} glow={tagGlow} />}

      {/* roads */}
      {ROADS.map(([a, b], i) => {
        const ia = PAGE_IX[a];
        const ib = PAGE_IX[b];
        const shown = clamp01(roadsP * 1.6 - i * 0.06);
        const l = Math.min(lit[ia], lit[ib]);
        return (
          <path
            key={i}
            d={ROAD_D(m, ia, ib)}
            fill="none"
            stroke={l > 0.05 ? K.qaHi : '#ffffff'}
            strokeOpacity={(0.14 + 0.36 * l) * shown}
            strokeWidth={2.5}
            strokeDasharray={l > 0.05 ? undefined : '5 7'}
          />
        );
      })}
      {/* pages */}
      {PAGES.map((p, i) => {
        const o = stag(tilesP, i, PAGES.length, 2);
        if (o <= 0) return null;
        const x = m.x + m.s * p.x;
        const y = m.y + m.s * p.y;
        const inJ = JOURNEY_IDS.includes(p.id);
        const lo = (p.id === 'checkout' ? lblC : lbl) * o * (inJ ? 1 : 1 - dim);
        return (
          <g key={p.id}>
            <PageTile x={x} y={y + (1 - smooth(o)) * 14} s={m.s} lit={lit[i]} o={0.35 + 0.65 * Math.max(lit[i], 0.35) * o} kind={i} tint={lit[i] > 0.05 ? '#d9fbfb' : '#ffffff'} />
            {lo > 0.01 && (
              <text x={x} y={y + 44 * m.s + 26} textAnchor="middle" fontSize={22} fontFamily={MONO} fontWeight={600} fill={lit[i] > 0.5 ? K.white : '#9aa8c0'} opacity={lo}>
                {p.path}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

function dotPosition(s: SceneState, v: Sc, m: MapT): [number, number] {
  const mode = s.get(v.mode);
  const toStage = (p: [number, number]): [number, number] => [m.x + m.s * p[0], m.y + m.s * p[1]];
  if (mode >= 5) {
    return along(TRACK_PTS, s.get(v.loopP));
  }
  if (mode >= 3) return toStage(along(JLOCAL, s.get(v.jr)));
  if (mode >= 2) return toStage(along(JLOCAL, s.get(v.walk)));
  const r = s.get(v.route);
  const i = Math.min(ROUTE.length - 2, Math.floor(r));
  const f = r - i;
  const g = smooth(seg(f, 0.12, 0.88));
  const a = PAGES[ROUTE[i]];
  const b = PAGES[ROUTE[i + 1]];
  const home = toStage([PAGES[0].x, PAGES[0].y]);
  const p = toStage([lerp(a.x, b.x, g), lerp(a.y, b.y, g)]);
  const drop = s.get(v.drop);
  return r <= 0 ? [home[0], home[1] - (1 - drop) * 90] : p;
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const v = scene;
  const life = s.get(v.life);
  const m = s.get(v.map);
  const M = (p: [number, number]): [number, number] => [m.x + m.s * p[0], m.y + m.s * p[1]];
  const jPts = JLOCAL.map(M);
  const jr = s.get(v.jr);
  const mode = s.get(v.mode);
  const rec = s.get(v.rec);
  const crossU = s.get(v.cross);
  const scanO = s.get(v.scanO);
  const scanP = s.get(v.scanP);
  const loopHi = s.get(v.loopHi);
  const jScale = m.s / 0.78;
  const steps = JLOCAL.map((_, i) => ({
    fill: clamp01((rec - VU[i]) * 12 + 1) * (rec > 0 ? 1 : 0),
    tick: i < 4 && mode >= 3 ? clamp01((jr - VU[i]) * 25 + 1) * (jr > 0 || i > 0 ? 1 : 0) * popS(1) : 0,
    cross: i === 4 ? crossU : 0,
  }));
  if (mode >= 3 && jr <= 0) steps[0].tick = 0;
  const jDraw = s.get(v.jDraw);
  const routeHi = loopHi === 1 ? 0.5 + 0.5 * Math.sin(life * 8) : 0;

  // the dot
  const [dx, dy] = dotPosition(s, v, m);
  const route = s.get(v.route);
  const fr = route - Math.floor(route);
  const click = mode < 2 && route > 0 && route < 8 ? seg(fr, 0.86, 1) : 0;
  const zip = s.get(v.zip);
  const walk = s.get(v.walk);

  // the bug stack
  const b = s.get(v.bug);
  const bugO = s.get(v.bugO);
  const stripU = s.get(v.stripU);
  const rise = s.get(v.cardRise);
  const dup = s.get(v.dup);
  const bugGlow = s.get(v.bugGlow) + (loopHi === 3 ? 0.6 + 0.4 * Math.sin(life * 8) : 0);
  const [cx0, cy0] = checkoutAt(m);

  // dials
  const dl = s.get(v.dials);
  const d1 = s.get(v.dial1);
  const d2 = s.get(v.dial2);
  const small = clamp01((DIAL_BIG.r - dl.r) / (DIAL_BIG.r - DIAL_SMALL.r));
  const budF = s.get(v.budF);
  const pipsN = s.get(v.pips);
  const bounce = s.get(v.bounce);

  // doc
  const docU = s.get(v.doc);
  const docGone = s.get(v.docGone);
  const docK = 1 - 0.9 * smooth(docGone);
  const docX = lerp(DOC.x + (1 - smooth(docU)) * 120, 1190, smooth(docGone));
  const docY = lerp(DOC.y, 60, smooth(docGone));
  const docO = clamp01(docU * 1.5) * (1 - seg(docGone, 0.5, 1));
  const link = s.get(v.link);

  // week strip
  const weekU = s.get(v.week);
  const weekTick = s.get(v.weekTick);

  // loop
  const loopP = s.get(v.loopP);
  const trackD = 'M' + TRACK_PTS.map((p) => `${p[0]},${p[1]}`).join(' L');

  const failO = s.get(v.failL);
  const nameO = s.get(v.nameO);
  const descO = s.get(v.descO);
  const descGlow = s.get(v.descGlow);

  return (
    <g>
      <Dust life={life} />
      <ShopMap s={s} v={v} />

      {/* the journey on the map */}
      <g opacity={1}>
        <Journey
          pts={jPts}
          draw={jDraw}
          steps={steps}
          width={8 * jScale}
          r={Math.max(9, 18 * jScale)}
          numbers={m.s > 0.55}
          scan={scanO > 0 ? lerp(jr, 1, scanP % 1) : -1}
          o={1}
        />
        {routeHi > 0 && jDraw > 0 && <Journey pts={jPts} draw={1} width={8 * jScale} r={Math.max(9, 18 * jScale)} numbers={false} o={routeHi * 0.5} />}
      </g>
      {loopHi === 0 &&
        PAGES.map((p, i) => <Glow key={i} x={m.x + m.s * p.x} y={m.y + m.s * p.y} r={70 * m.s} color={K.qa} o={0.5 + 0.5 * Math.sin(life * 8 + i)} />)}
      {loopHi === 2 &&
        jPts.slice(0, 4).map((p, i) => <Glow key={i} x={p[0]} y={p[1]} r={46 * m.s} color={K.ok} o={0.6 + 0.4 * Math.sin(life * 8 + i)} />)}

      {/* a trail behind the fast run */}
      {zip > 0.01 &&
        [0.05, 0.1, 0.15, 0.2, 0.25].map((d, i) => {
          const [tx, ty] = M(along(JLOCAL, Math.max(0, walk - d)));
          return <circle key={i} cx={tx} cy={ty} r={11 - i * 1.6} fill={K.qaHi} opacity={zip * (0.5 - i * 0.09)} />;
        })}

      {/* the right column: journey, test run */}
      <g>
        <T x={1050} y={150} size={22} color={K.muted} anchor="middle" o={nameO} weight={600}>
          journey
        </T>
        <T x={1050} y={190} size={34} color={K.white} anchor="middle" o={nameO} weight={700}>
          Buy a product
        </T>
        {descO > 0.004 && (
          <g opacity={descO} transform={`translate(0,${(1 - smooth(descO)) * 16})`}>
            <rect x={876} y={222} width={348} height={104} rx={14} fill="#1b2336" stroke="#ffffff" strokeOpacity={0.25 + 0.6 * descGlow} strokeWidth={2} />
            <rect x={876} y={222} width={348} height={104} rx={14} fill="#ffffff" opacity={0.05 * descGlow} />
            <T x={898} y={258} size={20} color={K.muted} weight={600}>
              Description
            </T>
            <T x={898} y={296} size={25} color={K.white} weight={500}>
              buy a product as a guest
            </T>
          </g>
        )}
        <g opacity={s.get(v.recordedL)}>
          {s.get(v.recordedL) > 0.004 && (
            <>
              <Tick x={900} y={370} s={1.1} color={K.white} />
              <T x={922} y={378} size={25} color={K.white} weight={600}>
                steps recorded
              </T>
            </>
          )}
        </g>
        <Pill x={1050} y={430} text="later runs: faster" size={24} anchor="middle" color={K.qaHi} stroke={K.qa} o={s.get(v.fasterL)} />

        <T x={1050} y={290} size={36} color={K.white} anchor="middle" o={s.get(v.testRunL)} weight={700}>
          test run
        </T>
        <T x={1050} y={326} size={23} color={K.muted} anchor="middle" o={s.get(v.testRunL)}>
          replays the journeys
        </T>
        {s.get(v.passL) > 0.004 && (
          <g opacity={s.get(v.passL)}>
            <Tick x={952} y={386} s={1.2} />
            <T x={976} y={395} size={26} color={K.ok} weight={700}>
              steps 1 to 4 pass
            </T>
          </g>
        )}
        <T x={1050} y={146} size={32} color={K.bugHi} anchor="middle" o={failO} weight={700}>
          step 5 failed
        </T>
      </g>

      {/* the bug stack: card, strip, and the line back to the failed step */}
      {bugO > 0.004 && (stripU > 0 || rise > 0) && (
        <g opacity={bugO}>
          {b.k > 0.5 && stripU > 0 && (
            <path
              d={`M${cx0 + 30 * m.s},${cy0} C${cx0 + 90},${cy0} ${b.x - 70},${b.y + STRIP_DY * b.k} ${b.x},${b.y + STRIP_DY * b.k}`}
              fill="none"
              stroke={K.rec}
              strokeWidth={2.5}
              strokeDasharray="6 6"
              opacity={0.8 * clamp01(stripU * 2) * clamp01((b.k - 0.5) * 2)}
            />
          )}
          <g transform={`translate(${b.x},${b.y}) scale(${b.k})`}>
            {dup > 0 && dup < 1 && (
              <g opacity={Math.sin(dup * Math.PI) * 0.85} transform={`translate(${(1 - smooth(dup)) * 150},${-20 + smooth(dup) * 20})`}>
                <rect x={0} y={0} width={CARD_W} height={CARD_H} rx={14} fill="#1c1218" stroke={K.bug} strokeWidth={2} strokeDasharray="7 6" />
                <T x={CARD_W / 2} y={CARD_H / 2 + 9} size={26} color={K.bugHi} anchor="middle" weight={700}>
                  duplicate
                </T>
              </g>
            )}
            <g transform={`translate(0,${CARD_H}) scale(1,${0.05 + 0.95 * smooth(rise)}) translate(0,${-CARD_H})`}>
            <BugCard
              x={0}
              y={0}
              w={CARD_W}
              h={CARD_H}
              o={clamp01(rise * 2)}
              title={['Checkout throws', 'a TypeError']}
              chip="confirmed"
              chipO={s.get(v.chip)}
              glow={bugGlow}
            />
            </g>
            <RecStrip x={0} y={STRIP_DY} w={CARD_W} unroll={stripU} head={s.get(v.magO) > 0.01 ? s.get(v.magU) : -1} play={s.get(v.playU)} pulse={s.get(v.pulse)} h={34} />
          </g>
          {s.get(v.recL) > 0.004 && (
            <g opacity={s.get(v.recL)}>
              <T x={b.x + 4} y={b.y + STRIP_DY + 58} size={26} color={K.recHi} weight={700}>
                recording
              </T>
              <T x={b.x + 136} y={b.y + STRIP_DY + 58} size={22} color={K.muted}>
                a replay of the run
              </T>
            </g>
          )}
          <T x={b.x + CARD_W / 2} y={b.y + STRIP_DY + 100} size={24} color={K.white} anchor="middle" o={s.get(v.lookL)} weight={600}>
            one look to believe it
          </T>
        </g>
      )}
      {s.get(v.pin) > 0.004 && (
        <g opacity={s.get(v.pin)} transform={`translate(${cx0 + 40 * m.s},${cy0 - 40 * m.s}) scale(${popS(s.get(v.pin))})`}>
          <circle r={20} fill="#2a1418" stroke={K.bug} strokeWidth={3} />
          <BugIcon x={0} y={1} s={0.7} />
        </g>
      )}

      {/* two dials */}
      {d1 > 0.004 && (
        <g opacity={clamp01(d1 * 1.5)} transform={`translate(${dl.x1},${dl.y1}) scale(${(dl.r / 112) * (0.7 + 0.3 * smooth(d1))})`}>
          <BudgetDial fill={budF} life={life} />
        </g>
      )}
      {d2 > 0.004 && (
        <g opacity={clamp01(d2 * 1.5)} transform={`translate(${dl.x2},${dl.y2}) scale(${(dl.r / 112) * (0.7 + 0.3 * smooth(d2))})`}>
          <LimitDial n={pipsN} bounce={bounce} />
        </g>
      )}
      {/* dial names: under them when big, beside them when small */}
      <DialLabel x={lerp(dl.x1, dl.x1 + dl.r + 18, small)} y={lerp(dl.y1 + dl.r + 50, dl.y1 + 10, small)} anchor={small > 0.5 ? 'start' : 'middle'} name="Budget" color={K.qaHi} o={s.get(v.budL)} sub={['credits the project', 'may spend']} subO={s.get(v.budSub)} />
      <DialLabel x={lerp(dl.x2, dl.x2 + dl.r + 18, small)} y={lerp(dl.y2 + dl.r + 50, dl.y2 + 10, small)} anchor={small > 0.5 ? 'start' : 'middle'} name="Bug limit" color={K.bugHi} o={s.get(v.limL)} sub={['most bugs QA files', 'before it stops']} subO={s.get(v.limSub)} />
      <T x={935} y={140} size={20} color={K.muted} anchor="middle" o={s.get(v.madeUpLevels)}>
        levels: made up
      </T>

      {/* the design document */}
      {docO > 0.004 && (
        <g opacity={docO} transform={`translate(${docX},${docY}) scale(${docK})`}>
          <rect x={0} y={0} width={DOC.w} height={DOC.h} rx={16} fill="#f3efe4" />
          <rect x={0} y={0} width={DOC.w} height={DOC.h} rx={16} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} />
          <path d={`M${DOC.w - 46},0 L${DOC.w},46 L${DOC.w - 46},46 Z`} fill="#d8d2c2" />
          <T x={28} y={50} size={30} color="#1a1f2b" weight={800}>
            Design document
          </T>
          <T x={28} y={84} size={22} color="#5a6170" o={s.get(v.docSub)}>
            what the app should do
          </T>
          <rect x={18} y={112} width={DOC.w - 36} height={46} rx={10} fill={K.ok} opacity={0.22 * s.get(v.linkTick)} />
          <T x={30} y={144} size={25} color="#1a1f2b" weight={600}>
            {typed('Checkout shows an order confirmation.', s.get(v.sent1))}
          </T>
          <T x={30} y={192} size={25} color="#1a1f2b" weight={600}>
            {typed('Guests can check out.', s.get(v.sent2))}
          </T>
          <T x={DOC.w - 24} y={DOC.h - 18} size={20} color="#6b7280" anchor="end" o={s.get(v.sent1) > 0 ? 1 : 0}>
            an example
          </T>
        </g>
      )}
      {link > 0.004 && (
        <g>
          <path
            d={`M${B_C.x + CARD_W},${B_C.y + 60} C${B_C.x + CARD_W + 80},${B_C.y + 60} ${DOC.x - 90},${DOC.y + 135} ${DOC.x + 12},${DOC.y + 135}`}
            fill="none"
            stroke={K.white}
            strokeWidth={3}
            strokeDasharray={`${link * 360} 400`}
          />
          {s.get(v.linkTick) > 0.004 && (
            <g opacity={s.get(v.linkTick)}>
              <circle cx={B_C.x + CARD_W + 70} cy={B_C.y + 78} r={22 * popS(s.get(v.linkTick))} fill="#0b1220" stroke={K.ok} strokeWidth={3} />
              <Tick x={B_C.x + CARD_W + 70} y={B_C.y + 78} s={popS(s.get(v.linkTick))} />
              <T x={B_C.x + CARD_W + 70} y={B_C.y + 130} size={22} color={K.white} anchor="middle" weight={600}>
                checked against
              </T>
            </g>
          )}
        </g>
      )}

      {/* the week strip */}
      {weekU > 0.004 && (
        <g>
          {WEEK_DAYS.map((d, i) => {
            const o = stag(weekU, i, 7, 2);
            if (o <= 0) return null;
            const cw = WEEK.w / 7;
            const x = WEEK.x + i * cw;
            return (
              <g key={d} opacity={o}>
                <rect x={x + 3} y={WEEK.y - WEEK.h / 2} width={cw - 6} height={WEEK.h} rx={10} fill={i >= 5 ? '#141b2c' : '#18223a'} stroke="#ffffff" strokeOpacity={0.12} />
                <T x={x + cw / 2} y={WEEK.y + 8} size={22} color={i >= 5 ? '#7b8aa6' : '#c3cee0'} anchor="middle" weight={600}>
                  {d}
                </T>
              </g>
            );
          })}
          {weekTick > 0.004 && (
            <g opacity={clamp01(weekTick * 2)}>
              <Glow x={WEEK.x + WEEK_RUN_AT * (WEEK.w / 7)} y={WEEK.y - WEEK.h / 2} r={40} color={K.prod} />
              <rect x={WEEK.x + WEEK_RUN_DAY * (WEEK.w / 7) + 3} y={WEEK.y - WEEK.h / 2} width={WEEK.w / 7 - 6} height={WEEK.h} rx={10} fill={K.prod} opacity={0.45} />
              <rect x={WEEK.x + WEEK_RUN_AT * (WEEK.w / 7) - 4} y={WEEK.y - WEEK.h / 2 - 24 * popS(weekTick)} width={8} height={22 * popS(weekTick)} rx={4} fill={K.prodHi} />
            </g>
          )}
          <T x={WEEK.x + WEEK.w + 18} y={WEEK.y + 9} size={24} color={K.prodHi} o={s.get(v.weekL)} weight={700}>
            run once a week
          </T>
        </g>
      )}
      <T x={m.x + MAP_W * m.s - 24 * m.s - 230} y={m.y - 22} size={26} color={K.prodHi} anchor="end" o={s.get(v.fineL)} weight={700}>
        a fine place to start
      </T>

      {/* the loop */}
      {loopP > 0.002 && (
        <g>
          <path d={trackD} fill="none" stroke={K.qa} strokeOpacity={0.14} strokeWidth={14} strokeDasharray={`${loopP * trackLen} ${trackLen + 10}`} strokeLinecap="round" />
          <path d={trackD} fill="none" stroke={K.qaHi} strokeWidth={3} strokeDasharray={`${loopP * trackLen} ${trackLen + 10}`} strokeLinecap="round" />
          {STATIONS.map((st, i) => {
            const o = clamp01((loopP - st.u) * 30 + 1);
            if (o <= 0) return null;
            const hi = loopHi === i ? 1 : 0;
            return <Pill key={i} x={st.x} y={st.y} text={st.label} size={26} anchor="middle" color={K.white} stroke={K.qaHi} fill="#0b1622" o={o} glow={hi} />;
          })}
        </g>
      )}

      <QADot x={dx} y={dy} o={s.get(v.dotO)} life={life} click={click} r={mode >= 5 ? 11 : Math.max(9, 13 * jScale)} />
      {/* the exploration label rides with the dot */}
      {s.get(v.exploreL) > 0.004 && (
        <g>
          <Pill x={dx + 26} y={dy - 44} text="exploration" size={26} color={K.qaHi} stroke={K.qa} fill="#0b1622" o={s.get(v.exploreL)} />
          <Pill x={dx + 26} y={dy - 92} text="like a new user" size={22} color={K.white} stroke="#3a4560" fill="#0b1622" o={s.get(v.newUserL)} />
        </g>
      )}
    </g>
  );
}

function BudgetDial({ fill, life }: { fill: number; life: number }) {
  const a0 = 150;
  const a1 = 390;
  const a = a0 + (a1 - a0) * fill;
  const [nx, ny] = polar(0, 0, 78, a);
  return (
    <g>
      <circle r={112} fill="#101827" stroke="#ffffff" strokeOpacity={0.14} strokeWidth={2} />
      <circle r={112} fill={K.qa} opacity={0.04 + 0.02 * Math.sin(life * 2)} />
      <path d={arcPath(0, 0, 88, a0, a1)} fill="none" stroke="#2a3349" strokeWidth={18} strokeLinecap="round" />
      {fill > 0.005 && <path d={arcPath(0, 0, 88, a0, a)} fill="none" stroke={K.qaHi} strokeWidth={18} strokeLinecap="round" />}
      {Array.from({ length: 9 }, (_, i) => {
        const aa = a0 + ((a1 - a0) * i) / 8;
        const [x0, y0] = polar(0, 0, 62, aa);
        const [x1, y1] = polar(0, 0, 70, aa);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={2} />;
      })}
      <line x1={0} y1={0} x2={nx} y2={ny} stroke={K.white} strokeWidth={5} strokeLinecap="round" />
      <circle r={10} fill={K.white} />
      {/* a credit coin */}
      <g transform="translate(0,48)">
        <circle r={16} fill="#1b2b33" stroke={K.qaHi} strokeWidth={2.5} />
        <circle r={8} fill="none" stroke={K.qaHi} strokeWidth={2} />
      </g>
    </g>
  );
}

function LimitDial({ n, bounce }: { n: number; bounce: number }) {
  const a0 = 150;
  const a1 = 390;
  const slotA = (i: number) => a0 + ((a1 - a0) * (i + 0.5)) / PIP_SLOTS;
  const markA = a0 + ((a1 - a0) * PIP_LIMIT) / PIP_SLOTS;
  const [mx0, my0] = polar(0, 0, 66, markA);
  const [mx1, my1] = polar(0, 0, 112, markA);
  return (
    <g>
      <circle r={112} fill="#101827" stroke="#ffffff" strokeOpacity={0.14} strokeWidth={2} />
      <path d={arcPath(0, 0, 88, a0, a1)} fill="none" stroke="#2a3349" strokeWidth={30} strokeLinecap="round" />
      {Array.from({ length: PIP_SLOTS }, (_, i) => {
        const [x, y] = polar(0, 0, 88, slotA(i));
        const o = clamp01(n - i);
        if (i >= PIP_LIMIT) return <circle key={i} cx={x} cy={y} r={9} fill="none" stroke="#3a4560" strokeWidth={2} />;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={11} fill="none" stroke="#3a4560" strokeWidth={2} />
            {o > 0 && <circle cx={x} cy={y} r={11 * popS(o)} fill={K.bug} />}
          </g>
        );
      })}
      {/* the mark */}
      <line x1={mx0} y1={my0} x2={mx1} y2={my1} stroke={K.white} strokeWidth={6} strokeLinecap="round" />
      {/* extra bugs bounce off the mark */}
      {[0, 1, 2].map((k) => {
        const u = clamp01(bounce * 1.8 - k * 0.35);
        if (u <= 0 || u >= 1) return null;
        const [sx, sy] = polar(0, 0, 88, markA - 34);
        const hitU = 0.35;
        const px = u < hitU ? lerp(sx, mx0 + (mx1 - mx0) * 0.5 - 10, u / hitU) : lerp(mx0 + (mx1 - mx0) * 0.5 - 10, sx - 70 - 30 * k, (u - hitU) / (1 - hitU));
        const fall = u < hitU ? 0 : ((u - hitU) / (1 - hitU)) ** 2 * 150;
        const py = (u < hitU ? lerp(sy - 60, (my0 + my1) / 2, u / hitU) : (my0 + my1) / 2 - 40 * Math.sin(((u - hitU) / (1 - hitU)) * Math.PI)) + fall;
        return (
          <g key={k} transform={`translate(${px},${py}) rotate(${u * 200 * (k % 2 ? -1 : 1)})`} opacity={1 - seg(u, 0.75, 1)}>
            <rect x={-20} y={-13} width={40} height={26} rx={5} fill="#1c1218" stroke={K.bug} strokeWidth={2.5} />
            <BugIcon x={0} y={1} s={0.5} />
          </g>
        );
      })}
      <BugIcon x={0} y={4} s={1.6} />
    </g>
  );
}

function DialLabel({
  x,
  y,
  name,
  color,
  o,
  sub,
  subO,
  anchor,
}: {
  x: number;
  y: number;
  name: string;
  color: string;
  o: number;
  sub: string[];
  subO: number;
  anchor: 'start' | 'middle';
}) {
  if (o <= 0.004) return null;
  return (
    <g opacity={o}>
      <T x={x} y={y} size={30} color={color} anchor={anchor} weight={700}>
        {name}
      </T>
      {sub.map((line, i) => (
        <T key={i} x={x} y={y + 32 + i * 27} size={22} color={K.white} anchor={anchor} o={subO}>
          {line}
        </T>
      ))}
    </g>
  );
}

export const vizScene = () => scene;

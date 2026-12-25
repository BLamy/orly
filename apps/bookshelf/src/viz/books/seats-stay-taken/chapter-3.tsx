// The Seats Stay Taken, chapter 3: agents visit nearly every page and try every workflow, but finish almost none.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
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
  E_SEATS,
  FAIL,
  FONT,
  GLASS,
  INK,
  LEVERS,
  Label,
  RIGHT,
  Tag,
  ROW_E,
  SeatMap,
  TEST,
  Trail,
  bump,
  clamp,
  cutPolyline,
  lerp,
  leverAt,
  onCab,
  pathD,
  smoothPath,
  span,
} from './cast';
import type { CabPose, LeverLook, Pt } from './cast';

const voice = voiceTrack(recording);
/** The brighter of line 9's two fills (the 78%), against AGENT at low strength for the 40%. */
const AGENT_HI = '#eef5ff';
const ID = 'seats-stay-taken-3';

const T = {
  watch: voice.on(0, 'watch'),
  twenty: voice.on(0, 'twenty'),
  grok: voice.on(0, 'Grok'),
  seventeen: voice.on(0, 'Seventeen'),
  l1: voice.at(1),
  ninetyEight: voice.on(1, 'ninety-eight'),
  ninetyNine: voice.on(1, 'ninety-nine'),
  l2: voice.at(2),
  three: voice.on(2, 'three'),
  four: voice.on(2, 'four in all'),
  outcome: voice.on(2, 'final outcome'),
  end2: voice.end(2),
  l3: voice.at(3),
  saveChanges: voice.on(3, 'save changes'),
  tried: voice.on(3, 'tried on the real site'),
  realSite: voice.on(3, 'real site'),
  eight: voice.on(3, 'eight models'),
  nine: voice.on(3, 'nine in ten'),
  failed: voice.on(3, 'failed in the copy'),
  l4: voice.at(4),
  same: voice.on(4, 'same cinema site'),
  local: voice.on(4, 'local check'),
  worked: voice.on(4, 'saved the booking'),
  hiddenTest: voice.on(4, 'hidden test'),
  notFound: voice.on(4, 'not-found'),
  seatSel: voice.on(4, 'seat selection'),
  submit: voice.on(4, 'ticket submission'),
  l5: voice.at(5),
  switched: voice.on(5, 'switched'),
  names: voice.on(5, 'names a tab'),
  didnt: voice.on(5, "didn't open"),
  l6: voice.at(6),
  two: voice.on(6, 'two separate gaps'),
  finding: voice.on(6, 'finding out'),
  turning: voice.on(6, 'turning that into code'),
  head: voice.on(6, 'head start'),
  l7: voice.at(7),
  clicked: voice.on(7, 'clicked through'),
  trace: voice.on(7, 'trace'),
  l8: voice.at(8),
  expertS: voice.on(8, "expert's session"),
  minutes: voice.on(8, 'minutes'),
  agentAlone: voice.on(8, 'agent working alone'),
  hours: voice.on(8, 'hours'),
  l9: voice.at(9),
  withTrace: voice.on(9, 'With the trace'),
  lastPage: voice.on(9, "last page's address"),
  forty: voice.on(9, 'forty percent'),
  seventyEight: voice.on(9, 'seventy-eight percent'),
  anAddress: voice.on(9, 'An address'),
  isnt: voice.on(9, "isn't a finished"),
  finished: voice.on(9, 'finished workflow'),
  end8: voice.end(8),
};

// ───────────────────────── geometry ─────────────────────────
const SOLO: CabPose = { x: 640, y: 58, scale: 1 };
// the pair sits a little low, leaving a band at the top for line 3's "9 in 10"
const LEFT: CabPose = { x: 370, y: 112, scale: 0.9 };
const RIGHTP: CabPose = { x: 850, y: 112, scale: 0.9 };
// line 3: a stage of its own, the pair a little smaller so a row of ten tiles fits under them
const L3_REAL: CabPose = { x: 370, y: 90, scale: 0.8 };
const L3_TWIN: CabPose = { x: 850, y: 90, scale: 0.8 };
const TEN_Y = 468;
const TEN_P = 28;
const TEN_S = 22;
const TEN_KEEP = 6; // the one that still works in the copy
// the order in which the other nine fail
const TEN_FALL = [3, 8, 0, 5, 1, 9, 4, 7, 2];
// line 4: the copy takes the middle, the real site steps aside
const FOCUS_COPY: CabPose = { x: 540, y: 40, scale: 1 };
const FOCUS_REAL: CabPose = { x: 150, y: 112, scale: 0.9 };
// line 9: the copy alone on the left, the gauge and the strip on the right
const L9_COPY: CabPose = { x: 300, y: 60, scale: 1 };
// line 5: the copy at full size, so the browser sketch on its front reads
const L5_COPY: CabPose = { x: 850, y: 64, scale: 1 };
const lerpPose = (a: CabPose, b: CabPose, u: number): CabPose => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  scale: lerp(a.scale, b.scale, u),
});
const BAY_C = { x: BAY.x + BAY.w / 2, y: BAY.y + BAY.h / 2 };
const GLASS_C = { x: GLASS.x + GLASS.w / 2, y: GLASS.y + GLASS.h / 2 };

// 127 kinds of page, as tiles on the glass
const TILES = 127;
const TCOLS = 13;
const TP = 21;
const TS = 15;
const TX0 = GLASS.x + (GLASS.w - TCOLS * TP) / 2 + (TP - TS) / 2;
const TY0 = GLASS.y + (GLASS.h - 10 * TP) / 2 + (TP - TS) / 2;
const tileAt = (i: number): Pt => {
  const r = Math.floor(i / TCOLS);
  const c = i % TCOLS;
  return [TX0 + c * TP + TS / 2, TY0 + r * TP + TS / 2];
};
/** order in which a row-by-row sweep reaches tile i */
const snake = (i: number) => {
  const r = Math.floor(i / TCOLS);
  const c = i % TCOLS;
  return r * TCOLS + (r % 2 === 0 ? c : TCOLS - 1 - c);
};
const UNSEEN = new Set([18, 77, 115]); // 124 of 127 visited
const SWEEP: Pt[] = (() => {
  const pts: Pt[] = [];
  for (let r = 0; r < 10; r++) {
    const y = TY0 + r * TP + TS / 2;
    const xa = TX0 + TS / 2;
    const xb = TX0 + (TCOLS - 1) * TP + TS / 2;
    if (r % 2 === 0) pts.push([xa, y], [xb, y]);
    else pts.push([xb, y], [xa, y]);
  }
  return pts;
})();

// levers: 121 of 122 tried, 4 reached an outcome, 109 of 122 fail in the copy
const UNTRIED = 57;
const DONE = [9, 47, 70, 104];
const rand = mulberry32(2612);
const order = Array.from({ length: LEVERS }, (_, i) => i).sort(() => rand() - 0.5);
const FAILS = new Set(order.slice(0, 109));
const CONFIRM = 49; // the copy's confirm step, which its own check exercises
const SELECT = 36; // seat selection
const SUBMIT = 116; // ticket submission
FAILS.add(SELECT);
FAILS.add(SUBMIT);
FAILS.delete(CONFIRM);
while (FAILS.size > 109) FAILS.delete(order.find((i) => FAILS.has(i) && i !== SELECT && i !== SUBMIT) ?? 0);

// twenty runs
const RUNS = Array.from({ length: 20 }, (_, k) => ({
  y: 150 + k * 14,
  reach: [4, 11, 16].includes(k) ? [0.42, 0.6, 0.7][[4, 11, 16].indexOf(k)] : 1,
  phase: k * 1.3,
}));
const RUN_X0 = 852;
const RUN_X1 = 1140;
const runPts = (k: number): Pt[] => {
  const r = RUNS[k];
  const pts: Pt[] = [];
  for (let j = 0; j <= 30; j++) {
    const x = lerp(RUN_X0, RUN_X1, j / 30);
    pts.push([x, r.y + Math.sin(x * 0.045 + r.phase) * 3]);
  }
  return pts;
};

// the expert's route across the front, in glass units
const ROUTE: Pt[] = smoothPath(
  [tileAt(0), tileAt(16), tileAt(31), tileAt(35), tileAt(50), tileAt(60), tileAt(74), tileAt(83), tileAt(97), tileAt(108), tileAt(113), tileAt(125)],
  8,
);
const nearRoute = (() => {
  const set = new Map<number, number>();
  ROUTE.forEach((p, k) => {
    for (let i = 0; i < TILES; i++) {
      const q = tileAt(i);
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 14 && !set.has(i)) set.set(i, k / (ROUTE.length - 1));
    }
  });
  return set;
})();

// line 5: a browser sketch on the copy's front: an address bar, two tabs, the tab's page
const ADDR = { x: GLASS.x + 10, y: GLASS.y + 10, w: GLASS.w - 20, h: 36 };
const TABS = ['Now showing', 'Coming soon'].map((name, k) => ({ name, x: GLASS.x + 6 + k * 146, y: GLASS.y + 56, w: 142, h: 38 }));
const URL_FULL = '/movies?tab=coming-soon';

// line 8: two bars on one scale, 2.5 hours ending at 85% of the stage width
const BAR_X0 = 170;
const BAR_END = 1088;
// line 9: the bars step right, to one smaller scale, so the copy can come back on the left beside them
const BAR_X0_9 = 560;
const BAR_END_9 = 1180;
// line 9: a horizontal gauge, 0 to 100%, and a strip of three example cards under it
const G = { x0: 600, x1: 1180, y: 168, h: 26 };
const gX = (p: number) => G.x0 + ((G.x1 - G.x0) * p) / 100;
// line 9: a workflow as three unnamed steps on a line (a sketch); the last one is the page whose address was seen
const DOTS = { y: 372, xs: [700, 890, 1080], r: 13 };
// line 4: the agent's own check sits left of the copy; the hidden test's results to its right
const OWN = { x: 210, y: 268 };
const NF_X = 948;

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const real = tl.channel('real', { ...SOLO });
  tl.tween(real, { ...LEFT }, { at: T.end2 + 0.25, dur: 1.3, ease: ease.move });
  const twinIn = tl.channel('twinIn', 0);
  tl.tween(twinIn, 1, { at: T.end2 + 0.55, dur: 1.15, ease: ease.move });
  // line 3's own, slightly smaller places; back to the usual ones as line 4 begins
  const small = tl.channel('small', 0);
  tl.tween(small, 1, { at: T.end2 + 0.25, dur: 1.3, ease: ease.move });
  tl.tween(small, 0, { at: T.l4, dur: 1.2, ease: ease.move });
  // line 2's field of levers goes back to plain before line 3
  const lv2out = tl.channel('lv2out', 0);
  tl.tween(lv2out, 1, { at: T.end2 + 0.05, dur: 0.5, ease: ease.enter });
  const realSign = tl.channel('realSign', 0);
  tl.tween(realSign, 1, { at: T.realSite - 0.1, dur: 0.5, ease: ease.enter });
  // line 4 gives the copy the middle of the stage; line 9 shifts both left for the gauge
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: T.l4, dur: 1.2, ease: ease.move });
  tl.tween(focus, 0, { at: T.l5, dur: 1.2, ease: ease.move });
  const l5f = tl.channel('l5f', 0);
  tl.tween(l5f, 1, { at: T.l5, dur: 1.2, ease: ease.move });
  tl.tween(l5f, 0, { at: T.l6, dur: 1.0, ease: ease.move });
  // line 8: both cabinets step out for the two bars; line 9: the copy comes back alone on the left
  const l8out = tl.channel('l8out', 0);
  tl.tween(l8out, 1, { at: T.l8 - 0.6, dur: 0.4, ease: ease.enter });
  const l9in = tl.channel('l9in', 0);
  tl.tween(l9in, 1, { at: T.end8 + 0.55, dur: 0.5, ease: ease.enter }); // only once the bars have gone

  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: T.watch, dur: 1.0, ease: ease.move });
  const flowsName = tl.channel('flowsName', 0);
  tl.tween(flowsName, 1, { at: T.watch + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(flowsName, 0, { at: T.l1, dur: 0.5, ease: ease.enter });

  // twenty runs
  const runs = tl.channel('runs', 0);
  tl.tween(runs, 1, { at: T.twenty, dur: 2.2, ease: ease.linear });
  const grok = tl.channel('grok', 0);
  tl.tween(grok, 1, { at: T.grok - 0.05, dur: 0.5, ease: ease.enter });
  const seventeen = tl.channel('seventeen', 0);
  tl.tween(seventeen, 1, { at: T.seventeen, dur: 0.6, ease: ease.enter });
  const runsOut = tl.channel('runsOut', 0);
  tl.tween(runsOut, 1, { at: T.l2, dur: 0.6, ease: ease.enter });

  // tiles replace the seats
  const tiles = tl.channel('tiles', 0);
  tl.tween(tiles, 1, { at: T.l1, dur: 1.2, ease: ease.move });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: T.ninetyEight, dur: 1.8, ease: ease.linear });
  const touch = tl.channel('touch', 0);
  tl.tween(touch, 1, { at: T.ninetyNine, dur: 1.4, ease: ease.linear });
  const pulled = tl.channel('pulled', 0);
  tl.tween(pulled, 1, { at: T.four - 0.05, dur: 0.6, ease: ease.move });
  const lamps = tl.channel('lamps', 0);
  tl.tween(lamps, 1, { at: T.outcome, dur: 0.4, ease: ease.enter });
  const defIn = tl.channel('defIn', 0); // the definition, only once the lights are on
  tl.tween(defIn, 1, { at: T.outcome + 0.3, dur: 0.5, ease: ease.enter });
  const fourIn = tl.channel('fourIn', 0);
  tl.tween(fourIn, 1, { at: T.four, dur: 0.5, ease: ease.enter });

  const n98 = tl.channel('n98', 0);
  tl.tween(n98, 1, { at: T.ninetyEight - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n98, 0, { at: T.end2 + 0.05, dur: 0.5, ease: ease.enter });
  const n99 = tl.channel('n99', 0);
  tl.tween(n99, 1, { at: T.ninetyNine - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n99, 0, { at: T.end2 + 0.05, dur: 0.5, ease: ease.enter });
  const n3 = tl.channel('n3', 0);
  tl.tween(n3, 1, { at: T.three - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n3, 0, { at: T.end2 + 0.05, dur: 0.5, ease: ease.enter });
  const n3move = tl.channel('n3move', 0); // stays 0: the 3% no longer travels into line 3

  // line 3: ten tried workflows that save changes; nine of them fail in the copy
  const fail = tl.channel('fail', 0);
  tl.tween(fail, 1, { at: T.failed, dur: 1.2, ease: ease.linear });
  const n90 = tl.channel('n90', 0);
  tl.tween(n90, 1, { at: T.nine - 0.4, dur: 0.35, ease: ease.enter }); // complete as "nine in ten" is said
  tl.tween(n90, 0, { at: T.l4, dur: 0.4, ease: ease.enter });
  const saveIn = tl.channel('saveIn', 0);
  tl.tween(saveIn, 1, { at: voice.on(3, 'workflows that save'), dur: 0.5, ease: ease.enter });
  tl.tween(saveIn, 0, { at: T.l4, dur: 0.4, ease: ease.enter });
  const models8 = tl.channel('models8', 0);
  // said first, before any picture: this is a different count from the 3%
  tl.tween(models8, 1, { at: T.l3, dur: 0.5, ease: ease.enter });
  tl.tween(models8, 0, { at: T.l4, dur: 0.4, ease: ease.enter });
  const ten = tl.channel('ten', 0); // the ten light, one after another
  tl.tween(ten, 1, { at: T.tried, dur: 0.9, ease: ease.linear });
  tl.tween(ten, 0, { at: T.l4, dur: 0.3, ease: ease.enter });
  const slide = tl.channel('slide', 0);
  tl.tween(slide, 1, { at: T.nine, dur: 0.9, ease: ease.move });
  const fall = tl.channel('fall', 0);
  tl.tween(fall, 1, { at: T.failed, dur: 0.85, ease: ease.linear });
  const cur = tl.channel('cur', { x: 0, y: 0 });
  const curOn = tl.channel('curOn', 0);
  tl.tween(curOn, 1, { at: T.tried - 0.45, dur: 0.4, ease: ease.enter });
  tl.tween(curOn, 0, { at: T.nine, dur: 0.4, ease: ease.enter });
  const pullOne = tl.channel('pullOne', 0);
  tl.tween(pullOne, 1, { at: T.tried, dur: 0.5, ease: ease.move });
  tl.tween(pullOne, 0, { at: T.nine, dur: 0.5, ease: ease.move });

  // line 4: the same three seats; the copy's own check saves them; the hidden test can't even find the steps
  const seatsOn = tl.channel('seatsOn', 0);
  tl.tween(seatsOn, 1, { at: T.same, dur: 0.7, ease: ease.enter });
  tl.tween(seatsOn, 0, { at: T.l5, dur: 0.5, ease: ease.enter });
  const own = tl.channel('own', 0);
  tl.tween(own, 1, { at: T.local, dur: 0.9, ease: ease.draw });
  const ok = tl.channel('ok', 0);
  tl.tween(ok, 1, { at: T.local, dur: 0.45, ease: ease.pop });
  const oneCase = tl.channel('oneCase', 0);
  tl.tween(oneCase, 1, { at: T.same, dur: 0.5, ease: ease.enter });
  const hidden = tl.channel('hidden', 0);
  tl.tween(hidden, 1, { at: T.hiddenTest - 0.05, dur: 0.45, ease: ease.enter });
  const nf = tl.channel('nf', 0);
  tl.tween(nf, 1, { at: T.notFound, dur: 0.4, ease: ease.enter });
  const sel = tl.channel('sel', 0); // probe reaches "Select seats"
  tl.tween(sel, 1, { at: T.seatSel - 0.6, dur: 0.6, ease: ease.move });
  const sub = tl.channel('sub', 0); // probe reaches "Submit tickets"
  tl.tween(sub, 1, { at: T.submit - 0.6, dur: 0.6, ease: ease.move });
  const l4Out = tl.channel('l4Out', 0);
  tl.tween(l4Out, 1, { at: T.l5, dur: 0.5, ease: ease.enter });

  // line 5: tabs
  const tabs = tl.channel('tabs', 0);
  tl.tween(tabs, 1, { at: T.l5 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(tabs, 0, { at: T.l6, dur: 0.5, ease: ease.enter });
  const tabCur = tl.channel('tabCur', 0);
  tl.tween(tabCur, 1, { at: T.switched - 0.6, dur: 0.55, ease: ease.move });
  const tabOpen = tl.channel('tabOpen', 0);
  tl.tween(tabOpen, 1, { at: T.switched, dur: 0.35, ease: ease.enter });
  const link = tl.channel('link', 0); // a fresh page; its address types out
  tl.tween(link, 1, { at: T.names, dur: 1.0, ease: ease.linear });
  const shut = tl.channel('shut', 0);
  tl.tween(shut, 1, { at: T.didnt, dur: 0.8, ease: ease.linear });

  // line 6: two gaps
  const gaps = tl.channel('gaps', 0);
  tl.tween(gaps, 1, { at: T.finding, dur: 0.6, ease: ease.enter });
  const gaps2 = tl.channel('gaps2', 0);
  tl.tween(gaps2, 1, { at: T.turning, dur: 0.6, ease: ease.enter });
  const gapsOut = tl.channel('gapsOut', 0);
  tl.tween(gapsOut, 1, { at: T.l7, dur: 0.5, ease: ease.enter });
  const flag = tl.channel('flag', 0);
  tl.tween(flag, 1, { at: T.head, dur: 0.8, ease: ease.pop });
  tl.tween(flag, 2, { at: T.l8 - 0.6, dur: 0.4, ease: ease.enter });

  // line 7: the expert's route and trace
  const route = tl.channel('route', 0);
  tl.tween(route, 1, { at: T.clicked, dur: 2.0, ease: ease.draw });
  const scroll = tl.channel('scroll', 0);
  tl.tween(scroll, 1, { at: T.trace, dur: 1.6, ease: ease.move });
  tl.tween(scroll, 2, { at: T.l8 - 0.6, dur: 0.35, ease: ease.enter });

  // line 8: minutes and hours
  const timers = tl.channel('timers', 0);
  tl.tween(timers, 1, { at: T.l8 - 0.3, dur: 0.35, ease: ease.enter });
  tl.tween(timers, 0, { at: T.end8 + 0.1, dur: 0.4, ease: ease.enter }); // held through "hours", then gone
  const tExpert = tl.channel('tExpert', 0);
  tl.tween(tExpert, 1, { at: T.minutes - 0.1, dur: 0.5, ease: ease.move });
  const agentName = tl.channel('agentName', 1); // both names are there from the first word
  const tAgent = tl.channel('tAgent', 0);
  tl.tween(tAgent, 1, { at: T.agentAlone, dur: T.hours + 0.1 - T.agentAlone, ease: ease.move });
  // the bars no longer step aside for line 9: they leave before the copy comes back
  const barsShift = tl.channel('barsShift', 0);

  // line 9: the route lights the copy's front; the gauge
  const route2 = tl.channel('route2', 0);
  tl.tween(route2, 1, { at: T.withTrace, dur: T.lastPage + 0.4 - T.withTrace, ease: ease.draw });
  const gauge = tl.channel('gauge', 0); // after the bars have left, with its first value
  tl.tween(gauge, 1, { at: T.forty - 0.45, dur: 0.45, ease: ease.enter });
  // two fills on one track: a lighter one to 40% (alone), a brighter one past it to 78% (with the trace); both stay
  const fill = tl.channel('fill', 0);
  tl.tween(fill, 40, { at: T.forty - 0.05, dur: 0.6, ease: ease.move });
  const fill78 = tl.channel('fill78', 0);
  tl.tween(fill78, 77.8, { at: T.seventyEight - 0.05, dur: 0.9, ease: ease.move });
  const mark40 = tl.channel('mark40', 0);
  tl.tween(mark40, 1, { at: T.forty - 0.05, dur: 0.45, ease: ease.enter });
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: T.anAddress, dur: 0.5, ease: ease.enter });
  const notDone = tl.channel('notDone', 0);
  tl.tween(notDone, 1, { at: T.isnt, dur: 0.45, ease: ease.enter });
  const lastDot = tl.channel('lastDot', 0);
  tl.tween(lastDot, 1, { at: T.finished, dur: 0.45, ease: ease.enter });
  const noLink = tl.channel('noLink', 0);
  tl.tween(noLink, 1, { at: T.finished + 0.3, dur: 0.45, ease: ease.enter });

  return {
    tl, clock, real, twinIn, realSign, focus, l5f, l8out, l9in, defIn, saveIn, oneCase, nf, agentName, strip, noLink, open, flowsName, runs, grok, seventeen, runsOut, tiles, sweep, touch,
    pulled, lamps, fourIn, n98, n99, n3, n3move, fail, n90, cur, curOn, pullOne, seatsOn, own, ok, hidden,
    small, lv2out, models8, ten, slide, fall, barsShift, fill78, lastDot,
    sel, sub, l4Out, tabs, tabCur, tabOpen, link, shut, gaps, gaps2, gapsOut, flag, route, scroll, timers, tExpert,
    tAgent, route2, gauge, fill, mark40, notDone,
  };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────

function Tiles({ lit, route, alpha = 1, copy = false }: { lit: (i: number) => number; route: (i: number) => number; alpha?: number; copy?: boolean }) {
  if (alpha <= 0.001) return null;
  const els: ReactNode[] = [];
  for (let i = 0; i < TILES; i++) {
    const [x, y] = tileAt(i);
    const l = lit(i);
    const r = route(i);
    const fill = r > 0.01 ? AMBER : l > 0.01 ? '#a9bddc' : copy ? '#1d3a3a' : '#283043';
    const op = r > 0.01 ? 0.35 + 0.65 * r : l > 0.01 ? 0.3 + 0.55 * l : 1;
    els.push(<rect key={i} x={x - TS / 2} y={y - TS / 2} width={TS} height={TS} rx={3} fill={fill} opacity={op} />);
  }
  return <g opacity={alpha}>{els}</g>;
}

function CodeGlyph({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={34} fill={AGENT} opacity={0.08} />
      <text x={x} y={y} fontSize={34} fontWeight={700} fill={AGENT} textAnchor="middle" dominantBaseline="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        {'</>'}
      </text>
    </g>
  );
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const focus = s.get(scene.focus);
  const l8out = s.get(scene.l8out);
  const l9in = s.get(scene.l9in);
  const small = s.get(scene.small);
  const lv2out = s.get(scene.lv2out);
  const realBase = lerpPose(s.get(scene.real), L3_REAL, small);
  const real: CabPose = lerpPose(realBase, FOCUS_REAL, focus);
  const realO = (1 - focus) * (1 - l8out);
  const twinIn = s.get(scene.twinIn) * (l9in > 0 ? l9in : 1 - l8out);
  const grok = s.get(scene.grok);
  const fourIn = s.get(scene.fourIn);
  const seatsOn = s.get(scene.seatsOn);
  const sel = s.get(scene.sel);
  const sub = s.get(scene.sub);
  const open = s.get(scene.open);
  const runs = s.get(scene.runs);
  const seventeen = s.get(scene.seventeen);
  const runsOut = s.get(scene.runsOut);
  const tiles = s.get(scene.tiles);
  const sweep = s.get(scene.sweep);
  const touch = s.get(scene.touch);
  const pulled = s.get(scene.pulled);
  const lamps = s.get(scene.lamps);
  const fail = s.get(scene.fail);
  const curOn = s.get(scene.curOn);
  const pullOne = s.get(scene.pullOne);
  const own = s.get(scene.own);
  const ok = s.get(scene.ok);
  const hidden = s.get(scene.hidden);
  const l4Out = s.get(scene.l4Out);
  const tabs = s.get(scene.tabs);
  const tabCur = s.get(scene.tabCur);
  const tabOpen = s.get(scene.tabOpen);
  const link = s.get(scene.link);
  const shut = s.get(scene.shut);
  const gaps = s.get(scene.gaps);
  const gaps2 = s.get(scene.gaps2);
  const gapsOut = s.get(scene.gapsOut);
  const flag = s.get(scene.flag);
  const route = s.get(scene.route);
  const scroll = s.get(scene.scroll);
  const timers = s.get(scene.timers);
  const tExpert = s.get(scene.tExpert);
  const tAgent = s.get(scene.tAgent);
  const route2 = s.get(scene.route2);
  const gauge = s.get(scene.gauge);
  const fill = s.get(scene.fill);
  const fill78 = s.get(scene.fill78);
  const mark40 = s.get(scene.mark40);
  const notDone = s.get(scene.notDone);
  const breath = 0.5 + 0.5 * Math.sin(t * 1.4);
  const twinHome = lerpPose({ ...RIGHTP, y: RIGHTP.y + (1 - s.get(scene.twinIn)) * 40 }, { ...L3_TWIN, y: L3_TWIN.y + (1 - s.get(scene.twinIn)) * 40 }, small);
  const twin0 = lerpPose(lerpPose(twinHome, L5_COPY, s.get(scene.l5f)), FOCUS_COPY, focus);
  const twin: CabPose = l9in > 0 ? { ...L9_COPY, y: L9_COPY.y + (1 - l9in) * 24 } : twin0;

  // the agent's sweep across the tiles
  const sweepCut = cutPolyline(SWEEP, sweep);
  const seenTile = (i: number) => (UNSEEN.has(i) ? 0 : clamp(sweep * TILES * 1.02 - snake(i)));
  const routeCut = cutPolyline(ROUTE, route);
  const routeTile = (i: number) => {
    const k = nearRoute.get(i);
    return route > 0 && k !== undefined && k <= route ? 1 : 0;
  };
  const route2Cut = cutPolyline(ROUTE, route2);
  const route2Tile = (i: number) => {
    const k = nearRoute.get(i);
    return route2 > 0 && k !== undefined && k <= route2 ? 1 : 0;
  };

  const realGlass = (
    <g>
      <g opacity={1 - tiles}>
        <SeatMap id={`${ID}-map`} {...CAB_MAP} letters onlyRow={ROW_E} />
      </g>
      <Tiles lit={seenTile} route={routeTile} alpha={tiles} />
      {sweep > 0 && sweep < 1 && <Trail pts={sweepCut.pts} width={2} opacity={1 - span(sweep, 0.85, 1)} />}
      {route > 0 && <Trail pts={routeCut.pts} color={AMBER} width={2.6} />}
      {route > 0 && route < 1 && <Cursor x={routeCut.tip[0]} y={routeCut.tip[1]} size={0.9} color={AMBER_HI} />}
    </g>
  );

  const touchX = lerp(BAY.x, BAY.x + BAY.w, touch);
  const realLever = (i: number): LeverLook | null => {
    const L = leverAt(i);
    const look: LeverLook = {};
    if (i !== UNTRIED && touch > 0 && lv2out < 1) look.touched = clamp((touchX - L.x) / 20) * (0.75 + 0.25 * (i % 3 === 0 ? breath : 1)) * (1 - lv2out);
    if (DONE.includes(i) && lv2out < 1) {
      look.pull = pulled * (1 - lv2out);
      look.lit = lamps * (1 - lv2out);
      look.hi = pulled * (1 - lv2out);
    }
    if (i === 30 && pullOne > 0) {
      look.pull = pullOne;
      look.lit = pullOne;
    }
    return look.touched || look.pull || look.lit || look.hi ? look : null;
  };

  // the copy's front and levers
  const twinGlass = (
    <g>
      <Tiles lit={(i) => (route2 > 0 ? 0 : seenTile(i) * 0.5)} route={(i) => route2Tile(i) * (0.72 + 0.28 * Math.sin(t * 1.8 - (nearRoute.get(i) ?? 0) * 6) ** 2)} alpha={(1 - tabs) * (1 - seatsOn)} copy />
      {seatsOn > 0.01 && (
        <g opacity={seatsOn}>
          <SeatMap
            id={`${ID}-copymap`}
            {...CAB_MAP}
            onlyRow={ROW_E}
            letterSize={22}
            seat={(r, c) => (r === ROW_E && E_SEATS.includes(c) ? { amber: 1, glow: bump(t, T.worked, T.worked + 1.2) } : {})}
          />
        </g>
      )}
      {route2 > 0 && <Trail pts={route2Cut.pts} color={AMBER} width={2.6} />}
      {tabs > 0.01 && (
        <g opacity={tabs}>
          {(() => {
            // before the link: the click works. With the link: a fresh page types its address and opens on the wrong tab
            const fresh = link > 0;
            const active = fresh ? 0 : tabOpen;
            const typed = fresh ? URL_FULL.slice(0, Math.max(7, Math.round(link * URL_FULL.length))) : '/movies';
            const red = shut > 0 ? Math.max(bump(shut, 0, 0.45), 0.7 * span(shut, 0.3, 0.6)) : 0;
            const wipe = bump(link, 0, 0.25);
            return (
              <>
                <rect x={ADDR.x} y={ADDR.y} width={ADDR.w} height={ADDR.h} rx={ADDR.h / 2} fill="#0b0e15" stroke={COPY} strokeOpacity={0.7} strokeWidth={1.5} />
                <text x={ADDR.x + 12} y={ADDR.y + ADDR.h / 2 + 1} fontSize={20.5} fill={fresh ? '#e8f6ff' : DIM} fontFamily={FONT} fontWeight={600} dominantBaseline="middle">
                  {typed}
                </text>
                {TABS.map((b, k) => {
                  const on = k === 1 ? active : 1 - active;
                  const r = k === 1 ? red : 0;
                  return (
                    <g key={k}>
                      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} fill={r > 0.05 ? FAIL : on > 0.5 ? COPY : '#1d2633'} fillOpacity={r > 0.05 ? 0.15 + 0.35 * r : on > 0.5 ? 0.9 : 1} stroke={r > 0.05 ? FAIL : COPY} strokeWidth={1.5 + 1.5 * r} />
                      <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 1} fontSize={20} fontWeight={600} fill={on > 0.5 ? '#0b0e15' : '#b9c4d6'} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT}>
                        {b.name}
                      </text>
                    </g>
                  );
                })}
                <rect x={GLASS.x + 10} y={GLASS.y + 104} width={GLASS.w - 20} height={124} rx={10} fill="#111a22" stroke={COPY} strokeOpacity={0.4} />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={GLASS.x + 28} y={GLASS.y + 126 + k * 32} width={active > 0.5 ? [210, 150, 180][k] : [120, 170, 90][k]} height={12} rx={6} fill={active > 0.5 ? COPY : '#3a4459'} opacity={0.75} />
                ))}
                {wipe > 0.01 && <rect x={GLASS.x} y={GLASS.y} width={GLASS.w} height={GLASS.h} rx={10} fill="#e8f6ff" opacity={0.35 * wipe} />}
              </>
            );
          })()}
        </g>
      )}
    </g>
  );
  const twinLever = (i: number): LeverLook | null => {
    const look: LeverLook = {};
    if (FAILS.has(i) && fail > 0) {
      const at = (order.indexOf(i) / LEVERS) * 0.6;
      const u = clamp((fail - at) / 0.4);
      look.red = u < 0.5 ? u * 2 : Math.max(0.35, 1 - (u - 0.5) * 1.3);
      look.socket = 0;
    }
    if (i === CONFIRM && own > 0 && l4Out < 1) {
      look.hi = span(own, 0.8, 1) * (1 - l4Out);
      look.solid = span(own, 0.8, 1) * (1 - l4Out);
    }
    const hit = i === SELECT ? sel : i === SUBMIT ? sub : 0;
    if (hit > 0 && l4Out < 1) {
      const at = i === SELECT ? T.seatSel : T.submit;
      look.red = Math.max(look.red ?? 0, (bump(t, at, at + 0.5) * 0.4 + 0.6 * span(hit, 0.9, 1)) * (1 - l4Out) + 0.4 * span(hit, 0.9, 1) * (1 - l4Out));
      look.hi = span(hit, 0.9, 1) * (1 - l4Out);
    }
    return look.red || look.hi || look.solid ? look : null;
  };

  // stage points
  const twinBay = (lx: number, ly: number) => onCab(twin, lx, ly);
  const conf = leverAt(CONFIRM);
  const confPt = twinBay(conf.x, (conf.y0 + conf.y1) / 2);
  const selL = leverAt(SELECT);
  const selPt = twinBay(selL.x, (selL.y0 + selL.y1) / 2);
  const subL = leverAt(SUBMIT);
  const subPt = twinBay(subL.x, (subL.y0 + subL.y1) / 2);
  const gapX = (real.x + (CABW / 2) * real.scale + twin.x - (CABW / 2) * twin.scale) / 2;

  // cursor that works a lever on the real cabinet in line 3
  const lv = leverAt(30);
  const lvPt = onCab(real, lv.x, lv.y0 + lerp(2, 20, pullOne));

  const tabCurPt: Pt = (() => {
    const b = TABS[1];
    const a = onCab(twin, GLASS_C.x + 40, GLASS_C.y + 60);
    const z = onCab(twin, b.x + b.w - 16, b.y + b.h - 8);
    return [lerp(a[0], z[0], tabCur), lerp(a[1], z[1], tabCur)];
  })();

  // labels' column at the right of the copy
  const colX = twin.x + (CABW / 2) * twin.scale + 24;

  const runsO = 1 - runsOut;

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-scroll`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f6e7c6" />
          <stop offset="1" stopColor="#d8c49a" />
        </linearGradient>
      </defs>

      {/* the real cabinet */}
      <Cabinet id={`${ID}-real`} {...real} bayOpen={open} glass={realGlass} lever={realLever} bulbs={t / 9} sign={s.get(scene.realSign) > 0.01 ? 'Real site' : undefined} signOpacity={s.get(scene.realSign)} opacity={realO} />
      {/* the copy */}
      {twinIn > 0.01 && <Cabinet id={`${ID}-twin`} {...twin} variant="copy" glass={twinGlass} lever={twinLever} sign="Copy" opacity={twinIn} />}
      {fail > 0 && fail < 1 && (
        <rect
          x={onCab(twin, BAY.x, 0)[0]}
          y={onCab(twin, 0, BAY.y)[1]}
          width={BAY.w * twin.scale}
          height={BAY.h * twin.scale}
          rx={8}
          fill={FAIL}
          opacity={0.22 * bump(fail, 0, 1)}
        />
      )}

      {/* line 0: the levers are workflows; twenty runs */}
      <Label x={real.x - CABW / 2 - 26} y={onCab(real, 0, BAY_C.y)[1]} size={28} anchor="end" opacity={s.get(scene.flowsName)}>
        Workflows
      </Label>
      {runs > 0 && runsO > 0.01 && (
        <g opacity={runsO}>
          {RUNS.map((r, k) => {
            const cut = cutPolyline(runPts(k), Math.min(runs * 1.05, r.reach));
            const shortOne = r.reach < 1;
            const o = shortOne ? 1 - seventeen : 0.55 + 0.45 * seventeen;
            return <path key={k} d={pathD(cut.pts)} stroke={AGENT} strokeWidth={shortOne ? 1.6 : 2} fill="none" opacity={o * 0.9} strokeLinecap="round" />;
          })}
          <CodeGlyph x={1186} y={RUNS[9].y + 7} opacity={span(runs, 0.6, 1)} />
          <Label x={(RUN_X0 + RUN_X1) / 2 + 20} y={112} size={28} opacity={span(t, T.twenty, T.twenty + 0.5)}>
            20 runs<tspan opacity={grok}> of Grok 4.6</tspan>
          </Label>
          <Label x={(RUN_X0 + RUN_X1) / 2 + 20} y={462} size={28} color={AGENT} weight={700} opacity={seventeen}>
            17 reached code
          </Label>
        </g>
      )}

      {/* lines 1 and 2: seen, tried, finished */}
      {s.get(scene.n98) > 0.01 && (
        <g opacity={s.get(scene.n98)}>
          <Label x={real.x - CABW / 2 - 30} y={onCab(real, 0, GLASS.y + 80)[1]} size={90} weight={800} anchor="end" color={AGENT}>
            98%
          </Label>
          <Label x={real.x - CABW / 2 - 30} y={onCab(real, 0, GLASS.y + 150)[1]} size={26} anchor="end" color={INK}>
            of page kinds seen
          </Label>
        </g>
      )}
      {s.get(scene.n99) > 0.01 && (
        <g opacity={s.get(scene.n99)}>
          <Label x={real.x - CABW / 2 - 30} y={onCab(real, 0, BAY.y + 22)[1]} size={90} weight={800} anchor="end" color={AGENT}>
            99%
          </Label>
          <Label x={real.x - CABW / 2 - 30} y={onCab(real, 0, BAY.y + 90)[1]} size={26} anchor="end" color={INK}>
            of workflows tried
          </Label>
        </g>
      )}
      {s.get(scene.n3) > 0.01 && (
        <g opacity={s.get(scene.n3)}>
          {(() => {
            const m = s.get(scene.n3move);
            const x = lerp(SOLO.x + CABW / 2 + 40, gapX, m);
            const y = lerp(250, onCab(LEFT, 0, BAY.y + 10)[1], m);
            const anchor = m < 0.5 ? 'start' : 'middle';
            const defO = s.get(scene.defIn) * (1 - span(m, 0, 0.3));
            return (
              <>
                <Label x={x} y={y} size={lerp(90, 72, m)} weight={800} anchor={anchor} color={AMBER}>
                  3%
                </Label>
                <Label x={x} y={y + lerp(70, 52, m)} size={lerp(32, 28, m)} weight={700} anchor={anchor} color={AMBER_HI} opacity={fourIn}>
                  4 in all
                </Label>
                {defO > 0.01 && (
                  <g opacity={defO}>
                    <Label x={x} y={y + 138} size={26} anchor="start" color={INK} weight={700}>
                      Final outcome:
                    </Label>
                    <Label x={x} y={y + 172} size={26} anchor="start" color={INK}>
                      a workflow done to its end
                    </Label>
                    <Label x={x} y={y + 208} size={22} anchor="start" color={DIM} weight={500}>
                      e.g. a booking confirmed
                    </Label>
                  </g>
                )}
              </>
            );
          })()}
        </g>
      )}

      {/* line 3: ten tried workflows that save changes cross to the copy; nine fail there */}
      {s.get(scene.ten) > 0.001 && (
        <g>
          {(() => {
            const ten = s.get(scene.ten);
            const slide = s.get(scene.slide);
            const fall = s.get(scene.fall);
            const out = t >= T.l4 ? ten : 1; // the leaving fade, once line 4 begins
            const cx = lerp(L3_REAL.x, L3_TWIN.x, slide);
            const els: ReactNode[] = [];
            for (let k = 0; k < 10; k++) {
              const on = t >= T.l4 ? 1 : clamp(ten * 12 - k * 0.9);
              if (on <= 0.001) continue;
              const x = cx + (k - 4.5) * TEN_P;
              const fi = TEN_FALL.indexOf(k);
              const f = fi < 0 ? 0 : clamp((fall - fi * 0.05) / 0.5);
              const red = clamp(f * 2.5);
              const drop = f * f * 8;
              const y = TEN_Y + drop;
              const color = red > 0.5 ? FAIL : AMBER;
              els.push(
                <g key={k} opacity={on * out} transform={`translate(${x},${y}) rotate(${fi < 0 ? 0 : f * (k % 2 ? 9 : -9)}) scale(${0.6 + 0.4 * on})`}>
                  <rect x={-TEN_S / 2 - 4} y={-TEN_S / 2 - 4} width={TEN_S + 8} height={TEN_S + 8} rx={8} fill={color} opacity={0.16} />
                  <rect x={-TEN_S / 2} y={-TEN_S / 2} width={TEN_S} height={TEN_S} rx={5} fill={color} />
                  <line x1={-4} y1={6} x2={3} y2={-5} stroke="#1a1208" strokeWidth={2.4} strokeLinecap="round" />
                  <circle cx={3.5} cy={-5.5} r={3} fill="#1a1208" />
                </g>,
              );
            }
            return (
              <>
                {els}
                <Label x={cx} y={TEN_Y + 52} size={24} color={AMBER_HI} weight={600} opacity={span(ten, 0.3, 0.7) * out}>
                  tried on the real site
                </Label>
              </>
            );
          })()}
        </g>
      )}
      {s.get(scene.n90) > 0.01 && (
        <g opacity={s.get(scene.n90)}>
          <text x={640} y={58} fontSize={30} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT} fill={INK}>
            <tspan fontSize={52} fontWeight={800} fill={FAIL}>
              About 9 in 10
            </tspan>
            <tspan fontSize={30} fontWeight={600} opacity={span(t, T.failed - 0.05, T.failed + 0.35)} dx={14}>
              fail in the copy
            </tspan>
          </text>
        </g>
      )}
      {s.get(scene.saveIn) > 0.01 && (
        <g opacity={s.get(scene.saveIn)}>
          <Label x={colX} y={onCab(twin, 0, BAY_C.y)[1] - 44} size={26} anchor="start" color={INK} weight={700}>
            Workflows that
          </Label>
          <Label x={colX} y={onCab(twin, 0, BAY_C.y)[1] - 10} size={26} anchor="start" color={INK} weight={700}>
            save changes
          </Label>
        </g>
      )}
      <Tag x={colX} y={onCab(twin, 0, BAY_C.y)[1] - 124} size={24} chars={18} color={INK} opacity={s.get(scene.models8)}>
        A different count:
      </Tag>
      <Tag x={colX} y={onCab(twin, 0, BAY_C.y)[1] - 90} size={24} chars={18} color={INK} opacity={s.get(scene.models8)}>
        all 8 models
      </Tag>
      <Cursor x={lvPt[0]} y={lvPt[1] - 4} size={1} opacity={curOn} press={bump(t, T.tried, T.tried + 0.45)} />

      {/* line 4: the copy's own check saves the booking; the hidden test can't find the steps */}
      {s.get(scene.oneCase) > 0.01 && l4Out < 1 && (
        <Tag x={OWN.x} y={128} size={24} anchor="middle" color={DIM} chars={20} opacity={s.get(scene.oneCase) * (1 - l4Out)}>
          One case, not a rate
        </Tag>
      )}
      {own > 0.01 && l4Out < 1 && (
        <g opacity={1 - l4Out}>
          {(() => {
            const start: Pt = [OWN.x, OWN.y + 78];
            const pts = cutPolyline([start, [OWN.x, confPt[1]], [confPt[0] - 8, confPt[1]]], own).pts;
            const tip = pts[pts.length - 1];
            return (
              <>
                <path d={pathD(pts)} stroke={AGENT} strokeWidth={2.5} fill="none" strokeDasharray="5 5" />
                <Cursor x={tip[0]} y={tip[1]} size={0.9} opacity={1 - span(own, 0.9, 1) * 0.3} />
              </>
            );
          })()}
          {ok > 0.01 && (
            <g opacity={ok}>
              <circle cx={OWN.x} cy={OWN.y - 54} r={24} fill={RIGHT} opacity={0.18} />
              <path d={`M${OWN.x - 11},${OWN.y - 54} l7,9 l15,-18`} stroke={RIGHT} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <Label x={OWN.x} y={OWN.y} size={26} color={RIGHT} weight={700}>
                Own check:
              </Label>
              <Label x={OWN.x} y={OWN.y + 32} size={26} color={RIGHT} weight={700}>
                passed
              </Label>
            </g>
          )}
        </g>
      )}
      {hidden > 0.01 && l4Out < 1 && (
        <g opacity={1 - l4Out}>
          <Label x={colX} y={selPt[1] - 56} size={26} anchor="start" color={TEST} weight={700} opacity={hidden}>
            Hidden test:<tspan fill={FAIL} fontWeight={800} opacity={s.get(scene.nf)}> NOT FOUND (404)</tspan>
          </Label>
          {[
            { u: sel, pt: selPt, name: 'Select seats' },
            { u: sub, pt: subPt, name: 'Submit tickets' },
          ].map(({ u, pt, name }) => {
            if (u <= 0.001) return null;
            const x = lerp(colX - 10, pt[0] + 8, u);
            const done = span(u, 0.95, 1);
            return (
              <g key={name}>
                <line x1={colX - 10} y1={pt[1]} x2={x} y2={pt[1]} stroke={TEST} strokeWidth={2.5} strokeLinecap="round" />
                <path d={`M${x},${pt[1]} l11,-6 l0,12 Z`} fill={TEST} />
                <Label x={colX} y={pt[1]} size={26} anchor="start" color={INK} weight={600}>
                  {name}
                </Label>
                <Label x={NF_X} y={pt[1]} size={26} anchor="start" color={FAIL} weight={800} opacity={done}>
                  NOT FOUND
                </Label>
              </g>
            );
          })}
        </g>
      )}

      {/* line 5 */}
      {tabs > 0.01 && (
        <g opacity={tabs}>
          <Cursor x={tabCurPt[0]} y={tabCurPt[1]} size={0.95} press={bump(t, T.switched, T.switched + 0.45)} />
          <Label x={colX} y={onCab(twin, 0, GLASS.y + 70)[1]} size={26} anchor="start" color={INK} weight={700} opacity={tabOpen}>
            Click: works
          </Label>
          <Label x={colX} y={onCab(twin, 0, GLASS.y + 70)[1] + 66} size={26} anchor="start" color={INK} opacity={span(link, 0, 0.3)}>
            Direct link:
          </Label>
          <Label x={colX} y={onCab(twin, 0, GLASS.y + 70)[1] + 100} size={26} anchor="start" color={FAIL} weight={700} opacity={span(shut, 0, 0.3)}>
            tab not active
          </Label>
          <Label x={colX} y={onCab(twin, 0, GLASS.y + 70)[1] + 152} size={22} anchor="start" color={DIM} weight={500}>
            a sketch
          </Label>
        </g>
      )}

      {/* line 6: two gaps */}
      {gaps > 0.01 && gapsOut < 1 && (
        <g opacity={1 - gapsOut}>
          {(() => {
            const g0 = onCab(LEFT, GLASS.x, GLASS.y);
            const g1 = onCab(LEFT, GLASS.x, GLASS.y + GLASS.h);
            const x = g0[0] - 14;
            return (
              <g opacity={gaps}>
                <path d={`M${x + 10},${g0[1]} H${x} V${g1[1]} H${x + 10}`} stroke={AGENT} strokeWidth={2.5} fill="none" />
                <Label x={x - 14} y={(g0[1] + g1[1]) / 2} size={30} anchor="end" weight={700}>
                  Find out
                </Label>
              </g>
            );
          })()}
          {(() => {
            const b0 = onCab(twin, BAY.x + BAY.w, BAY.y);
            const b1 = onCab(twin, BAY.x + BAY.w, BAY.y + BAY.h);
            const x = b0[0] + 14;
            return (
              <g opacity={gaps2}>
                <path d={`M${x - 10},${b0[1]} H${x} V${b1[1]} H${x - 10}`} stroke={COPY} strokeWidth={2.5} fill="none" />
                <Label x={x + 14} y={(b0[1] + b1[1]) / 2} size={30} anchor="start" weight={700} color={COPY}>
                  Build it
                </Label>
              </g>
            );
          })()}
        </g>
      )}
      {flag > 0.01 && flag < 2 && (
        <g opacity={flag <= 1 ? 1 : 1 - (flag - 1)}>
          {(() => {
            const base = onCab(LEFT, GLASS.x - 30, GLASS.y + 30);
            const h = 70 * Math.min(1, flag);
            return (
              <g>
                <line x1={base[0]} y1={base[1]} x2={base[0]} y2={base[1] - h} stroke={AMBER_HI} strokeWidth={3} strokeLinecap="round" />
                <path d={`M${base[0]},${base[1] - h} l34,10 l-34,12 Z`} fill={AMBER} opacity={Math.min(1, flag)} />
              </g>
            );
          })()}
        </g>
      )}

      {/* line 7: the expert and the trace */}
      <Label x={onCab(LEFT, GLASS.x, 0)[0] - 30} y={onCab(LEFT, 0, GLASS.y + 120)[1]} size={28} anchor="end" color={AMBER_HI} opacity={span(t, T.clicked, T.clicked + 0.5) * (1 - span(t, T.l8 - 0.6, T.l8 - 0.3))}>
        Expert
      </Label>
      {scroll > 0.01 && scroll < 2 && (
        <g opacity={scroll <= 1 ? 1 : 1 - (scroll - 1)}>
          {(() => {
            const u = Math.min(1, scroll);
            const a = onCab(LEFT, ROUTE[ROUTE.length - 1][0], ROUTE[ROUTE.length - 1][1]);
            const b: Pt = [gapX, 280];
            const x = lerp(a[0], b[0], u);
            const y = lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * 60;
            const w = lerp(20, 130, u);
            return (
              <g>
                <rect x={x - w / 2} y={y - 22} width={w} height={44} rx={6} fill={`url(#${ID}-scroll)`} />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={x - w / 2 + 12} y={y - 12 + k * 10} width={Math.max(0, w - 24 - k * 18)} height={4} rx={2} fill="#7a6640" opacity={0.7} />
                ))}
                <Cursor x={x + w / 2 + 4} y={y + 10} size={0.9} opacity={span(u, 0.7, 1)} />
                <Label x={x} y={y - 72} size={26} color={AMBER_HI} opacity={span(u, 0.6, 1)}>
                  Expert's
                </Label>
                <Label x={x} y={y - 42} size={26} color={AMBER_HI} opacity={span(u, 0.6, 1)}>
                  trace
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 8: minutes against hours, on one scale; 2.5 hours ends at 85% of the stage width */}
      {timers > 0.01 && (() => {
        const bs = s.get(scene.barsShift);
        const x0 = lerp(BAR_X0, BAR_X0_9, bs);
        const x1 = lerp(BAR_END, BAR_END_9, bs);
        const mx = (min: number) => x0 + ((x1 - x0) * min) / 150;
        const lab = lerp(30, 28, bs);
        return (
          <g opacity={timers}>
            <Label x={x0} y={196} size={lab} anchor="start" color={AMBER_HI} weight={700}>
              Expert<tspan opacity={tExpert}>: just over 5 min (median)</tspan>
            </Label>
            <rect x={x0} y={226} width={x1 - x0} height={24} rx={6} fill="none" stroke="#4a5570" strokeWidth={1.5} />
            {tExpert > 0.01 && <rect x={x0} y={226} width={Math.max(2, (mx(5.3) - x0) * tExpert)} height={24} rx={5} fill={AMBER} />}
            <Label x={x0} y={316} size={lab} anchor="start" color={INK} weight={700} opacity={s.get(scene.agentName)}>
              Agent alone<tspan opacity={span(tAgent, 0.5, 1)}>: 1.5 to 2.5 hours</tspan>
            </Label>
            <rect x={x0} y={342} width={x1 - x0} height={32} rx={16} fill="none" stroke="#4a5570" strokeWidth={1.5} />
            {tAgent > 0.01 && (
              <g>
                <rect x={x0} y={342} width={Math.max(32, (x1 - x0) * tAgent)} height={32} rx={16} fill={AGENT} opacity={0.35} />
                <rect x={x0} y={342} width={Math.max(32, Math.min(mx(90) - x0, (x1 - x0) * tAgent))} height={32} rx={16} fill={AGENT} opacity={0.95} />
              </g>
            )}
            <line x1={x0} x2={x1} y1={404} y2={404} stroke="#4a5570" strokeWidth={2} />
            {[0, 60, 120].map((m) => (
              <g key={m}>
                <line x1={mx(m)} x2={mx(m)} y1={398} y2={410} stroke={DIM} strokeWidth={2} />
                <Label x={mx(m)} y={432} size={20} color={DIM} weight={500}>
                  {m === 0 ? '0' : `${m / 60} h`}
                </Label>
              </g>
            ))}
          </g>
        );
      })()}

      {/* line 9: a gauge of a different thing from the 3%: the last page visited; then why that isn't finishing */}
      {gauge > 0.01 && (
        <g opacity={gauge}>
          <Label x={G.x0} y={112} size={28} weight={700} anchor="start" color={INK}>
            Median site: last address seen before coding
          </Label>
          <rect x={G.x0} y={G.y - G.h / 2} width={G.x1 - G.x0} height={G.h} rx={G.h / 2} fill="#121722" stroke="#4a5570" strokeWidth={1.5} />
          {fill > 0.5 && <rect x={G.x0 + 3} y={G.y - G.h / 2 + 3} width={Math.max(0, gX(fill) - G.x0 - 6)} height={G.h - 6} rx={(G.h - 6) / 2} fill={AGENT} opacity={0.5} />}
          {fill78 > 0.5 && <rect x={G.x0 + 3} y={G.y - G.h / 2 + 8} width={Math.max(0, gX(fill78) - G.x0 - 6)} height={G.h - 16} rx={(G.h - 16) / 2} fill={AGENT_HI} opacity={1} />}
          {mark40 > 0.01 && (
            <g opacity={mark40}>
              <line x1={gX(40)} x2={gX(40)} y1={G.y - 22} y2={G.y + 22} stroke={INK} strokeWidth={3} strokeLinecap="round" />
              <Label x={gX(40)} y={G.y + 50} size={34} weight={800} color={INK}>
                40%
              </Label>
              <Label x={gX(40)} y={G.y + 82} size={22} color={INK} weight={500}>
                alone
              </Label>
            </g>
          )}
          <g opacity={t > T.seventyEight - 0.1 ? span(fill78, 58, 74) : 0}>
            <Label x={gX(77.8)} y={G.y + 52} size={48} weight={800} color={AGENT}>
              78%
            </Label>
            <Label x={gX(77.8)} y={G.y + 88} size={22} color={INK} weight={500}>
              with trace
            </Label>
          </g>
        </g>
      )}
      {s.get(scene.strip) > 0.01 && (
        <g opacity={s.get(scene.strip)}>
          <line x1={DOTS.xs[0]} x2={DOTS.xs[2]} y1={DOTS.y} y2={DOTS.y} stroke="#4a5570" strokeWidth={2.5} strokeLinecap="round" />
          {/* what the gauge counts is lit: the address was seen. The finished workflow stays an open, dashed ring, and
              "finished" draws that ring in amber */}
          {DOTS.xs.map((x, k) => {
            const seen = k === 1;
            const wanted = k === 2 ? s.get(scene.lastDot) : 0;
            return (
              <g key={k}>
                {seen && <circle cx={x} cy={DOTS.y} r={DOTS.r + 12} fill={AGENT} opacity={0.18} />}
                <circle cx={x} cy={DOTS.y} r={DOTS.r + 3 * wanted} fill={seen ? AGENT_HI : '#1b2231'} stroke={seen ? AGENT_HI : wanted > 0.5 ? AMBER_HI : '#5a6782'} strokeWidth={2 + wanted} strokeDasharray={k === 2 ? '6 5' : undefined} />
                <Label x={x} y={DOTS.y + 44} size={22} color={seen ? AGENT_HI : wanted > 0.5 ? AMBER_HI : DIM} weight={600}>
                  {['pages visited', 'address seen', 'workflow finished'][k]}
                </Label>
              </g>
            );
          })}
          <Label x={(G.x0 + G.x1) / 2} y={DOTS.y - 58} size={28} weight={700} color={AMBER_HI} opacity={notDone}>
            Address seen is not finished
          </Label>
          <Label x={(G.x0 + G.x1) / 2} y={DOTS.y + 86} size={22} color={DIM} weight={500} opacity={s.get(scene.noLink)}>
            visits: no positive link to browser pass rates (8 models)
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

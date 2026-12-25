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
  l3: voice.at(3),
  ninety: voice.on(3, 'ninety'),
  booking: voice.on(3, 'booking'),
  failed: voice.on(3, 'failed in the copy'),
  tried: voice.on(3, 'tried them'),
  realSite: voice.on(3, 'real site'),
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
  minutes: voice.on(8, 'minutes'),
  hours: voice.on(8, 'hours'),
  l9: voice.at(9),
  withTrace: voice.on(9, 'With the trace'),
  seventyEight: voice.on(9, 'seventy-eight'),
  visited: voice.on(9, 'visited the last page'),
  upFrom: voice.on(9, 'up from forty'),
  finishing: voice.on(9, 'rougher measure'),
};

// ───────────────────────── geometry ─────────────────────────
const SOLO: CabPose = { x: 640, y: 58, scale: 1 };
const LEFT: CabPose = { x: 370, y: 74, scale: 0.9 };
const RIGHTP: CabPose = { x: 850, y: 74, scale: 0.9 };
// line 4: the copy takes the middle, the real site steps aside
const FOCUS_COPY: CabPose = { x: 540, y: 40, scale: 1 };
const FOCUS_REAL: CabPose = { x: 150, y: 74, scale: 0.9 };
// line 9: both shift left to make room for the gauge
const SHIFT = 56;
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

// tabs on the copy's front
const TABS = [0, 1, 2].map((k) => ({ x: GLASS.x + 18 + k * 92, y: GLASS.y + 22, w: 84, h: 34 }));

// gauge
const G = { x: 1086, base: 470, top: 196 };
const gY = (p: number) => G.base - ((G.base - G.top) * p) / 100;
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
  tl.tween(real, { ...LEFT }, { at: T.l3, dur: 1.3, ease: ease.move });
  const twinIn = tl.channel('twinIn', 0);
  tl.tween(twinIn, 1, { at: T.l3 + 0.5, dur: 1.2, ease: ease.move });
  const realSign = tl.channel('realSign', 0);
  tl.tween(realSign, 1, { at: T.realSite - 0.1, dur: 0.5, ease: ease.enter });
  // line 4 gives the copy the middle of the stage; line 9 shifts both left for the gauge
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: T.l4, dur: 1.2, ease: ease.move });
  tl.tween(focus, 0, { at: T.l5, dur: 1.2, ease: ease.move });
  const shift = tl.channel('shift', 0);
  tl.tween(shift, 1, { at: T.l9, dur: 1.1, ease: ease.move });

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
  tl.tween(lamps, 1, { at: T.four + 0.25, dur: 0.5, ease: ease.enter });
  const fourIn = tl.channel('fourIn', 0);
  tl.tween(fourIn, 1, { at: T.four, dur: 0.5, ease: ease.enter });

  const n98 = tl.channel('n98', 0);
  tl.tween(n98, 1, { at: T.ninetyEight - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n98, 0, { at: T.l3, dur: 0.5, ease: ease.enter });
  const n99 = tl.channel('n99', 0);
  tl.tween(n99, 1, { at: T.ninetyNine - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n99, 0, { at: T.l3, dur: 0.5, ease: ease.enter });
  const n3 = tl.channel('n3', 0);
  tl.tween(n3, 1, { at: T.three - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n3, 0, { at: T.l4, dur: 0.5, ease: ease.enter });
  const n3move = tl.channel('n3move', 0);
  tl.tween(n3move, 1, { at: T.l3, dur: 1.3, ease: ease.move });

  // the copy fails nine in ten
  const fail = tl.channel('fail', 0);
  tl.tween(fail, 1, { at: T.failed, dur: 1.2, ease: ease.linear });
  const n90 = tl.channel('n90', 0);
  tl.tween(n90, 1, { at: T.ninety, dur: 0.6, ease: ease.enter });
  tl.tween(n90, 0, { at: T.l5, dur: 0.5, ease: ease.enter });
  const triedPulse = tl.channel('triedPulse', 0);
  tl.tween(triedPulse, 1, { at: T.tried, dur: 1.2, ease: ease.linear });
  const cur = tl.channel('cur', { x: 0, y: 0 });
  const curOn = tl.channel('curOn', 0);
  tl.tween(curOn, 1, { at: T.booking - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(curOn, 0, { at: T.l4, dur: 0.4, ease: ease.enter });
  const pullOne = tl.channel('pullOne', 0);
  tl.tween(pullOne, 1, { at: T.tried, dur: 0.5, ease: ease.move });
  tl.tween(pullOne, 0, { at: T.l4, dur: 0.5, ease: ease.move });

  // line 4: the same three seats; the copy's own check saves them; the hidden test can't even find the steps
  const seatsOn = tl.channel('seatsOn', 0);
  tl.tween(seatsOn, 1, { at: T.same, dur: 0.7, ease: ease.enter });
  tl.tween(seatsOn, 0, { at: T.l5, dur: 0.5, ease: ease.enter });
  const own = tl.channel('own', 0);
  tl.tween(own, 1, { at: T.local, dur: 0.9, ease: ease.draw });
  const ok = tl.channel('ok', 0);
  tl.tween(ok, 1, { at: T.local, dur: 0.45, ease: ease.pop });
  const hidden = tl.channel('hidden', 0);
  tl.tween(hidden, 1, { at: T.hiddenTest - 0.05, dur: 0.45, ease: ease.enter });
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
  const link = tl.channel('link', 0);
  tl.tween(link, 1, { at: T.names, dur: 0.8, ease: ease.move });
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
  tl.tween(flag, 2, { at: T.l8, dur: 0.5, ease: ease.enter });

  // line 7: the expert's route and trace
  const route = tl.channel('route', 0);
  tl.tween(route, 1, { at: T.clicked, dur: 2.0, ease: ease.draw });
  const scroll = tl.channel('scroll', 0);
  tl.tween(scroll, 1, { at: T.trace, dur: 1.6, ease: ease.move });
  tl.tween(scroll, 2, { at: T.l8 + 0.2, dur: 0.6, ease: ease.enter });

  // line 8: minutes and hours
  const timers = tl.channel('timers', 0);
  tl.tween(timers, 1, { at: T.l8, dur: 0.5, ease: ease.enter });
  tl.tween(timers, 0, { at: T.l9, dur: 0.5, ease: ease.enter });
  const tExpert = tl.channel('tExpert', 0);
  tl.tween(tExpert, 1, { at: T.minutes, dur: 0.4, ease: ease.enter });
  const tAgent = tl.channel('tAgent', 0);
  tl.tween(tAgent, 1, { at: T.hours, dur: 1.4, ease: ease.linear });

  // line 9: the route lights the copy's front; the gauge
  const route2 = tl.channel('route2', 0);
  tl.tween(route2, 1, { at: T.withTrace, dur: 1.8, ease: ease.draw });
  const gauge = tl.channel('gauge', 0);
  tl.tween(gauge, 1, { at: T.visited - 0.05, dur: 0.6, ease: ease.enter });
  const fill = tl.channel('fill', 0);
  tl.tween(fill, 77.8, { at: T.seventyEight - 0.05, dur: 1.1, ease: ease.move });
  const mark40 = tl.channel('mark40', 0);
  tl.tween(mark40, 1, { at: T.upFrom - 0.05, dur: 0.45, ease: ease.enter });
  const notDone = tl.channel('notDone', 0);
  tl.tween(notDone, 1, { at: T.finishing, dur: 0.5, ease: ease.enter });

  return {
    tl, clock, real, twinIn, realSign, focus, shift, open, flowsName, runs, grok, seventeen, runsOut, tiles, sweep, touch,
    pulled, lamps, fourIn, n98, n99, n3, n3move, fail, n90, triedPulse, cur, curOn, pullOne, seatsOn, own, ok, hidden,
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
  const shift = s.get(scene.shift);
  const realBase = s.get(scene.real);
  const real0 = lerpPose(realBase, FOCUS_REAL, focus);
  const real: CabPose = { ...real0, x: real0.x - SHIFT * shift };
  const realO = 1 - focus;
  const twinIn = s.get(scene.twinIn);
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
  const triedPulse = s.get(scene.triedPulse);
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
  const mark40 = s.get(scene.mark40);
  const notDone = s.get(scene.notDone);
  const breath = 0.5 + 0.5 * Math.sin(t * 1.4);
  const twin0 = lerpPose({ ...RIGHTP, y: RIGHTP.y + (1 - twinIn) * 40 }, FOCUS_COPY, focus);
  const twin: CabPose = { ...twin0, x: twin0.x - SHIFT * shift };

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
    if (i !== UNTRIED && touch > 0) look.touched = clamp((touchX - L.x) / 20) * (0.75 + 0.25 * (i % 3 === 0 ? breath : 1));
    if (DONE.includes(i)) {
      look.pull = pulled;
      look.lit = lamps;
      look.hi = lamps * (1 - s.get(scene.n3move));
    }
    if (i === 30 && pullOne > 0) {
      look.pull = pullOne;
      look.lit = pullOne;
    }
    if (triedPulse > 0 && triedPulse < 1 && i !== UNTRIED) look.touched = Math.min(1, (look.touched ?? 0) + bump(triedPulse, 0, 1) * 0.6);
    return look.touched || look.pull || look.lit || look.hi ? look : null;
  };

  // the copy's front and levers
  const twinGlass = (
    <g>
      <Tiles lit={(i) => (route2 > 0 ? 0 : seenTile(i) * 0.5)} route={route2Tile} alpha={(1 - tabs) * (1 - seatsOn)} copy />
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
          {TABS.map((b, k) => {
            const isOpen = k === 1 ? tabOpen : 0;
            const red = k === 2 ? bump(shut, 0, 0.5) : 0;
            return (
              <g key={k}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} fill={red > 0.05 ? FAIL : isOpen > 0.5 ? COPY : '#1d2633'} fillOpacity={red > 0.05 ? 0.25 + 0.6 * red : isOpen > 0.5 ? 0.9 : 1} stroke={red > 0.05 ? FAIL : COPY} strokeWidth={1.5} />
                <rect x={b.x + 20} y={b.y + 14} width={44} height={6} rx={3} fill={isOpen > 0.5 ? '#0b0e15' : '#5a6782'} />
              </g>
            );
          })}
          <rect x={GLASS.x + 18} y={GLASS.y + 66} width={268} height={150} rx={10} fill="#111a22" stroke={COPY} strokeOpacity={0.4} />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={GLASS.x + 36} y={GLASS.y + 88 + k * 30} width={tabOpen > 0.5 ? [200, 150, 180, 120][k] : [120, 170, 90, 140][k]} height={10} rx={5} fill={tabOpen > 0.5 ? COPY : '#3a4459'} opacity={0.7} />
          ))}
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
    const z = onCab(twin, b.x + b.w / 2, b.y + b.h / 2);
    return [lerp(a[0], z[0], tabCur), lerp(a[1], z[1], tabCur)];
  })();
  const tab3 = onCab(twin, TABS[2].x + TABS[2].w / 2, TABS[2].y);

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
            const y = lerp(onCab(SOLO, 0, BAY.y + 22)[1], onCab(LEFT, 0, BAY.y + 10)[1], m);
            const anchor = m < 0.5 ? 'start' : 'middle';
            return (
              <>
                <Label x={x} y={y} size={lerp(90, 72, m)} weight={800} anchor={anchor} color={AMBER}>
                  3%
                </Label>
                <Label x={x} y={y + lerp(62, 52, m)} size={26} anchor={anchor} color={INK} opacity={1 - span(m, 0.2, 0.5)}>
                  reached a final outcome
                </Label>
                <Label x={x} y={y + lerp(98, 52, m)} size={lerp(30, 28, m)} weight={700} anchor={anchor} color={AMBER_HI} opacity={fourIn}>
                  4 in all
                </Label>
              </>
            );
          })()}
        </g>
      )}

      {/* line 3 */}
      {s.get(scene.n90) > 0.01 && (
        <g opacity={s.get(scene.n90)}>
          <Label x={colX} y={170} size={72} weight={800} anchor="start" color={FAIL}>
            90%
          </Label>
          <Label x={colX} y={226} size={26} anchor="start" color={INK}>
            fail in the copy
          </Label>
        </g>
      )}
      <Cursor x={lvPt[0]} y={lvPt[1] - 4} size={1} opacity={curOn} press={bump(t, T.tried, T.tried + 0.45)} />

      {/* line 4: the copy's own check saves the booking; the hidden test can't find the steps */}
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
                booking saved
              </Label>
            </g>
          )}
        </g>
      )}
      {hidden > 0.01 && l4Out < 1 && (
        <g opacity={1 - l4Out}>
          <Label x={colX} y={selPt[1] - 56} size={26} anchor="start" color={TEST} weight={700} opacity={hidden}>
            Hidden test:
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
          <Label x={colX} y={150} size={26} anchor="start" color={INK} opacity={tabOpen}>
            Click: works
          </Label>
          {link > 0.01 && (
            <g>
              {(() => {
                const a: Pt = [1250, 70];
                const b: Pt = [tab3[0] + 6, tab3[1] - 8];
                const pts = cutPolyline(smoothPath([a, [1120, 40], [b[0] + 50, b[1] - 40], b], 8), link).pts;
                const tip = pts[pts.length - 1];
                return (
                  <>
                    <path d={pathD(pts)} stroke={AGENT} strokeWidth={2.5} fill="none" strokeDasharray="7 5" />
                    <circle cx={tip[0]} cy={tip[1]} r={5} fill={AGENT} />
                  </>
                );
              })()}
              <Label x={colX} y={236} size={26} anchor="start" color={INK} opacity={span(link, 0.5, 1)}>
                Direct link:
              </Label>
              <Label x={colX} y={270} size={26} anchor="start" color={FAIL} opacity={span(shut, 0, 0.3)}>
                doesn't
              </Label>
            </g>
          )}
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
      <Label x={onCab(LEFT, GLASS.x, 0)[0] - 30} y={onCab(LEFT, 0, GLASS.y + 120)[1]} size={28} anchor="end" color={AMBER_HI} opacity={span(t, T.clicked, T.clicked + 0.5) * (1 - span(t, T.l8, T.l8 + 0.5))}>
        Expert
      </Label>
      {scroll > 0.01 && scroll < 2 && (
        <g opacity={scroll <= 1 ? 1 : 1 - (scroll - 1)}>
          {(() => {
            const u = Math.min(1, scroll);
            const a = onCab(LEFT, ROUTE[ROUTE.length - 1][0], ROUTE[ROUTE.length - 1][1]);
            const b: Pt = [gapX, 200];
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
                <Label x={x} y={y - 50} size={26} color={AMBER_HI} opacity={span(u, 0.6, 1)}>
                  Expert's trace
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 8: minutes against hours */}
      {timers > 0.01 && (
        <g opacity={timers}>
          <Label x={colX} y={150} size={28} anchor="start" color={AMBER_HI} weight={700}>
            Expert
          </Label>
          <rect x={colX} y={174} width={8 * tExpert} height={22} rx={4} fill={AMBER} />
          <Label x={colX + 20} y={186} size={24} anchor="start" color={AMBER_HI} opacity={tExpert}>
            minutes
          </Label>
          <Label x={colX} y={262} size={28} anchor="start" color={INK} weight={700}>
            Agent alone
          </Label>
          <rect x={colX} y={286} width={lerp(0, 1320 - colX, tAgent)} height={22} rx={4} fill={AGENT} />
          <Label x={colX + 12} y={330} size={24} anchor="start" color={AGENT} opacity={span(tAgent, 0.2, 0.5)}>
            hours
          </Label>
        </g>
      )}

      {/* line 9: the gauge measures a different thing from the 3%: the last page visited */}
      {gauge > 0.01 && (
        <g opacity={gauge}>
          <Label x={G.x} y={G.top - 98} size={28} weight={700} color={INK}>
            Last page visited<tspan opacity={notDone}>,</tspan>
          </Label>
          <Label x={G.x} y={G.top - 64} size={26} weight={700} color={AMBER_HI} opacity={notDone}>
            not an outcome
          </Label>
          <rect x={G.x - 14} y={G.top} width={28} height={G.base - G.top} rx={14} fill="#121722" stroke="#4a5570" strokeWidth={1.5} />
          {fill > 2 && <rect x={G.x - 10} y={gY(fill)} width={20} height={Math.max(0, G.base - gY(fill) - 4)} rx={10} fill={AGENT} opacity={0.9} />}
          <Label x={G.x} y={G.top - 22} size={22} color={DIM}>
            100%
          </Label>
          <g opacity={span(t, T.seventyEight - 0.05, T.seventyEight + 0.4)}>
            <Label x={G.x + 28} y={gY(fill) + 2} size={58} weight={800} anchor="start" color={AGENT}>
              78%
            </Label>
            <Label x={G.x + 30} y={gY(fill) + 50} size={24} anchor="start" color={INK}>
              with trace
            </Label>
          </g>
          {mark40 > 0.01 && (
            <g opacity={mark40}>
              <line x1={G.x - 24} x2={G.x + 24} y1={gY(40)} y2={gY(40)} stroke={INK} strokeWidth={3} />
              <Label x={G.x - 32} y={gY(40) - 2} size={34} weight={800} anchor="end" color={INK}>
                40%
              </Label>
              <Label x={G.x - 32} y={gY(40) + 30} size={24} anchor="end" color={INK}>
                alone
              </Label>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

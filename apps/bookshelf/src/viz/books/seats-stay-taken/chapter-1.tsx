// The Seats Stay Taken, chapter 1: a cinema's seat map is booked, copied, restarted, and the copy forgets row E.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AGENT,
  AMBER,
  AMBER_HI,
  COPY,
  ClockRing,
  Cursor,
  DIM,
  Disk,
  E_SEATS,
  FAIL,
  FONT,
  INK,
  Label,
  Leader,
  Padlock,
  PowerGlyph,
  ROW_E,
  SeatMap,
  Tag,
  TimerFrame,
  Trail,
  bump,
  clamp,
  cutPolyline,
  lerp,
  mapBox,
  pathD,
  seatX,
  seatY,
  smoothPath,
  span,
  stag,
} from './cast';
import type { MapGeom, Pt, SeatLook } from './cast';

const voice = voiceTrack(recording);
const ID = 'seats-stay-taken-1';

// ───────────────────────── moments ─────────────────────────
const T = {
  cinema: voice.on(0, 'cinema'),
  agent: voice.on(0, 'agent'),
  clicks: voice.on(0, 'clicks'),
  browser: voice.on(0, 'browser'),
  see: voice.on(0, 'see'),
  code: voice.on(0, 'code'),
  l1: voice.at(1),
  sixteen: voice.on(1, 'sixteen'),
  build: voice.on(1, 'build'),
  three: voice.on(2, 'three'),
  seats2: voice.on(2, 'seats'),
  next: voice.on(2, 'next'),
  row: voice.on(2, 'row'),
  total: voice.on(2, 'one total'),
  l3: voice.at(3),
  confirm: voice.on(3, 'confirm'),
  taken: voice.on(3, 'taken'),
  everyone: voice.on(3, 'everyone'),
  off: voice.on(3, 'switched'),
  onAgain: voice.on(3, 'and on again'),
  owner: voice.on(3, 'owner'),
  l4: voice.at(4),
  workflow: voice.on(4, 'workflow'),
  copy: voice.on(4, 'copy'),
  lookSame: voice.on(4, 'look the same'),
  whileRuns: voice.on(4, 'only while it runs'),
  wipes: voice.on(4, 'a restart wipes it'),
  end4: voice.end(4),
  l5: voice.at(5),
  books: voice.on(5, 'books'),
  restarts: voice.on(5, 'restarts'),
  savedData: voice.on(5, 'saved data'),
  looks: voice.on(5, 'looks'),
  l6: voice.at(6),
  seventy: voice.on(6, 'seventy'),
  fortySix: voice.on(6, 'forty-six'),
  bench: voice.on(6, 'WebsiteBench'),
  benchmark: voice.on(6, 'benchmark'),
  l7: voice.at(7),
  eight: voice.on(7, 'eight'),
  twentySix: voice.on(7, 'twenty-six'),
  seven: voice.on(7, 'seven'),
  l8: voice.at(8),
  fails: voice.on(8, 'fails'),
  seventyOne: voice.on(8, 'seventy-one'),
  twentyTwo: voice.on(8, 'twenty-two'),
  l9: voice.at(9),
  rebuild: voice.on(9, 'rebuild'),
  end8: voice.end(8),
};

// ───────────────────────── geometry ─────────────────────────
const SOLO: MapGeom = { x: 640, y: 322, pitch: 42 };
const REAL: MapGeom = { x: 300, y: 286, pitch: 38 };
const TWIN: MapGeom = { x: 980, y: 286, pitch: 38 };
// the saved data under each map: a small disk
const DISK_Y = 502;
const DISK_REAL: Pt = [REAL.x - 70, DISK_Y];
const DISK_TWIN: Pt = [TWIN.x - 70, DISK_Y];
// "An example copy", sitting on the bottom edge of the copy's frame
const EXAMPLE_TAG: Pt = [mapBox(TWIN).x1 - 92, mapBox(TWIN).y1];
const GAP_X = 640;

// the wall of seventy sites
const WALL = { x0: 60, y0: 112, cols: 10, rows: 7, w: 60, h: 46, gap: 8 };
const tileC = (i: number): Pt => {
  const c = i % WALL.cols;
  const r = Math.floor(i / WALL.cols);
  return [WALL.x0 + c * (WALL.w + WALL.gap) + WALL.w / 2, WALL.y0 + r * (WALL.h + WALL.gap) + WALL.h / 2];
};
const HOME_TILE = 3 * WALL.cols + 3;
const HOME = tileC(HOME_TILE);
const tileDist = Array.from({ length: 70 }, (_, i) => {
  const [x, y] = tileC(i);
  return Math.hypot(x - HOME[0], y - HOME[1]);
});
const MAXD = Math.max(...tileDist);

// eight models on a 0..100% scale
const BASE_Y = 470;
const TOP_Y = 130;
const pctY = (p: number) => BASE_Y - ((BASE_Y - TOP_Y) * p) / 100;
const TUBE_X = (i: number) => 130 + i * 80;
const TUBE_W = 50;
/** The eight models' overall pass rates, in percent, tallest first. */
const MODELS = [26.1, 20.2, 17.1, 14.7, 13.5, 12.1, 10.6, 7.3];

// code lines that peek out from behind the site
const CODE = Array.from({ length: 11 }, (_, i) => ({
  y: 150 + i * 28,
  indent: [0, 1, 2, 2, 1, 2, 3, 3, 2, 1, 0][i] * 18,
  len: [120, 150, 90, 170, 110, 140, 70, 160, 100, 130, 60][i],
  hue: i % 3 === 0 ? '#a78bfa' : i % 3 === 1 ? '#7dd3fc' : '#8b95ab',
}));

// the agent's path while it pokes at the site
const P0: Pt = [880, 470];
const CUR_A: Pt = [seatX(SOLO, 2), seatY(SOLO, 2)];

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const mapIn = tl.channel('mapIn', 0);
  tl.tween(mapIn, 1, { at: 0.2, dur: 1.8, ease: ease.enter });

  // the real map: alone in the middle, then on the left once a copy is being built
  const realPose = tl.channel('realPose', { x: SOLO.x, y: SOLO.y, p: SOLO.pitch });
  tl.tween(realPose, { x: REAL.x, y: REAL.y, p: REAL.pitch }, { at: T.build, dur: 1.3, ease: ease.move });
  tl.tween(realPose, { x: HOME[0], y: HOME[1], p: 6.4 }, { at: T.seventy, dur: 1.0, ease: ease.move });
  tl.set(realPose, { x: REAL.x, y: REAL.y, p: REAL.pitch }, T.l9);

  const siteName = tl.channel('siteName', 0);
  tl.tween(siteName, 1, { at: T.cinema, dur: 0.6, ease: ease.enter });
  tl.tween(siteName, 0, { at: T.build, dur: 0.5, ease: ease.enter });
  const names = tl.channel('names', 0); // "Real site" / "Offline copy"
  tl.tween(names, 1, { at: T.build + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(names, 0, { at: T.seventy, dur: 0.4, ease: ease.enter });
  tl.tween(names, 1, { at: T.l9 + 0.3, dur: 0.6, ease: ease.enter });

  // cursor
  const cur = tl.channel('cur', { x: P0[0], y: P0[1] });
  const curOn = tl.channel('curOn', 0);
  tl.tween(curOn, 1, { at: T.agent, dur: 0.5, ease: ease.enter });
  tl.tween(cur, { x: CUR_A[0] + 30, y: CUR_A[1] + 40 }, { at: T.agent, dur: 1.0, ease: ease.move });
  tl.tween(cur, { x: CUR_A[0], y: CUR_A[1] }, { at: T.clicks - 0.25, dur: 0.3, ease: ease.move });
  tl.tween(cur, { x: seatX(SOLO, 2), y: seatY(SOLO, 6) }, { at: T.clicks + 0.4, dur: 1.2, ease: ease.move });
  tl.tween(cur, { x: seatX(SOLO, 2) + 4, y: seatY(SOLO, 3) }, { at: T.browser - 0.7, dur: 0.6, ease: ease.move });
  tl.tween(cur, { x: seatX(REAL, 5), y: seatY(REAL, 2) }, { at: T.build, dur: 1.3, ease: ease.move });
  // picks E2, E3, E4
  E_SEATS.forEach((c, k) => {
    const at = [T.three, T.seats2, T.next][k];
    tl.tween(cur, { x: seatX(REAL, c), y: seatY(REAL, ROW_E) }, { at: at - 0.32, dur: 0.3, ease: ease.move });
  });
  tl.tween(cur, { x: seatX(REAL, 3) + 70, y: seatY(REAL, ROW_E) + 70 }, { at: T.row + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(cur, { x: seatX(REAL, 3) + 6, y: seatY(REAL, ROW_E) + 4 }, { at: T.confirm - 0.35, dur: 0.33, ease: ease.move });
  tl.tween(cur, { x: seatX(REAL, 6), y: seatY(REAL, 6) + 30 }, { at: T.confirm + 0.4, dur: 1.2, ease: ease.move });
  tl.tween(curOn, 0, { at: T.l4, dur: 0.5, ease: ease.enter });
  const agentTag = tl.channel('agentTag', 0);
  tl.tween(agentTag, 1, { at: T.agent + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(agentTag, 0, { at: T.build, dur: 0.4, ease: ease.enter });

  // ripple when the agent touches the site through the browser
  const ripple = tl.channel('ripple', 0);
  tl.tween(ripple, 1, { at: T.browser, dur: 1.5, ease: ease.linear });

  // code peeks out, then the glass covers it
  const codePeek = tl.channel('codePeek', 0);
  tl.tween(codePeek, 1, { at: T.see - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(codePeek, 0, { at: T.code + 0.45, dur: 0.3, ease: ease.enter });
  const glass = tl.channel('glass', 0);
  tl.tween(glass, 1, { at: T.code, dur: 0.6, ease: ease.move });
  tl.tween(glass, 2, { at: T.l1, dur: 0.8, ease: ease.move });

  // sixteen hours: a ring around the map, then a badge between the maps
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: T.sixteen, dur: 1.5, ease: ease.draw });
  const ringBadge = tl.channel('ringBadge', 0);
  tl.tween(ringBadge, 1, { at: T.build, dur: 1.3, ease: ease.move });
  const ringOut = tl.channel('ringOut', 0);
  tl.tween(ringOut, 1, { at: T.l3, dur: 0.5, ease: ease.enter });

  // the copy
  const twinFrame = tl.channel('twinFrame', 0);
  tl.tween(twinFrame, 1, { at: T.build + 0.3, dur: 1.6, ease: ease.draw });
  const twinGhost = tl.channel('twinGhost', 0);
  tl.tween(twinGhost, 1, { at: T.build + 1.2, dur: T.lookSame - T.build - 1.2, ease: ease.linear });
  tl.tween(twinFrame, 0, { at: T.seventy, dur: 0.4, ease: ease.enter });
  tl.tween(twinFrame, 1, { at: T.l9 + 0.1, dur: 0.9, ease: ease.draw });
  const twinFill = tl.channel('twinFill', 0);
  tl.tween(twinFill, 1, { at: T.lookSame, dur: 1.2, ease: ease.move });
  tl.tween(twinFill, 0, { at: T.seventy, dur: 0.4, ease: ease.enter });
  tl.tween(twinFill, 1, { at: T.l9 + 0.1, dur: 1.2, ease: ease.move });

  // row E: picked, booked
  const pick = tl.channel('pick', 0);
  tl.tween(pick, 1, { at: T.three, dur: T.next + 0.3 - T.three, ease: ease.linear });
  const book = tl.channel('book', 0);
  tl.tween(book, 1, { at: T.confirm, dur: 0.5, ease: ease.enter });
  const rowName = tl.channel('rowName', 0);
  tl.tween(rowName, 1, { at: T.row, dur: 0.5, ease: ease.enter });
  tl.tween(rowName, 0, { at: T.l4, dur: 0.5, ease: ease.enter });
  const tag = tl.channel('tag', 0);
  tl.tween(tag, 1, { at: T.total, dur: 0.6, ease: ease.pop });
  tl.tween(tag, 0, { at: T.confirm, dur: 0.45, ease: ease.move });
  // the owner can still cancel or move them: a brief note, the seats stay amber
  const owner = tl.channel('owner', 0);
  tl.tween(owner, 1, { at: T.owner - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(owner, 0, { at: T.l4, dur: 0.5, ease: ease.enter });
  const takenWord = tl.channel('takenWord', 0);
  tl.tween(takenWord, 1, { at: T.taken, dur: 0.5, ease: ease.enter });
  tl.tween(takenWord, 0, { at: T.l4, dur: 0.5, ease: ease.enter });

  // everyone else finds the seats blocked
  const others = tl.channel('others', 0);
  tl.tween(others, 1, { at: T.everyone, dur: 1.0, ease: ease.move });
  tl.tween(others, 2, { at: T.everyone + 1.2, dur: 0.7, ease: ease.enter });

  // restarts
  const power = tl.channel('power', 0); // shows the glyph
  tl.tween(power, 1, { at: T.off - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(power, 0, { at: T.l4 + 0.3, dur: 0.4, ease: ease.enter });
  const off1 = tl.channel('off1', 0);
  tl.tween(off1, 1, { at: T.off + 0.2, dur: 0.3, ease: ease.move });
  tl.tween(off1, 0, { at: T.onAgain, dur: 0.35, ease: ease.enter });

  // the workflow thread
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: T.workflow - 0.6, dur: 1.4, ease: ease.draw });
  tl.tween(thread, 2, { at: T.l5, dur: 0.5, ease: ease.enter });

  // line 4: why the copy forgets. It holds the booking only while it runs: its seats light amber; then a restart
  // runs through the copy only, held a full second, and only after it do the three seats go back to slate.
  const twinAmber = tl.channel('twinAmber', 0);
  tl.tween(twinAmber, 1, { at: T.whileRuns, dur: 0.5, ease: ease.enter });
  const lostNote = tl.channel('lostNote', 0);
  tl.tween(lostNote, 1, { at: T.whileRuns + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lostNote, 0, { at: T.end4 + 0.3, dur: 0.4, ease: ease.enter });
  const flick4 = tl.channel('flick4', 0);
  tl.tween(flick4, 2, { at: T.wipes, dur: 1.05, ease: ease.linear }); // two passes through the copy
  const offTwin = tl.channel('offTwin', 0);
  tl.tween(offTwin, 1, { at: T.wipes + 0.05, dur: 0.25, ease: ease.move });
  tl.tween(offTwin, 0, { at: T.wipes + 0.75, dur: 0.3, ease: ease.enter });
  tl.tween(twinAmber, 0, { at: T.wipes + 1.05, dur: 0.4, ease: ease.move });
  tl.tween(twinAmber, 1, { at: T.books + 0.1, dur: 0.45, ease: ease.enter }); // the test books them again

  // the hidden test: book, restart, look
  const steps = tl.channel('steps', 0);
  tl.tween(steps, 1, { at: T.books, dur: 0.45, ease: ease.enter });
  tl.tween(steps, 2, { at: T.restarts, dur: 0.45, ease: ease.enter });
  tl.tween(steps, 3, { at: T.looks, dur: 0.45, ease: ease.enter });
  tl.tween(steps, 4, { at: T.l6, dur: 0.5, ease: ease.enter });
  const off2 = tl.channel('off2', 0);
  tl.tween(off2, 1, { at: T.restarts, dur: 0.3, ease: ease.move });
  tl.tween(off2, 0, { at: T.restarts + 0.75, dur: 0.35, ease: ease.enter });
  const flick = tl.channel('flick', 0);
  tl.tween(flick, 1, { at: T.off + 0.15, dur: 0.75, ease: ease.linear });
  tl.tween(flick, 2, { at: T.restarts, dur: 0.75, ease: ease.linear });
  const scan = tl.channel('scan', 0); // probe sweeping the copy, row by row
  tl.tween(scan, 1, { at: T.looks - 0.1, dur: 1.1, ease: ease.linear });
  const forgot = tl.channel('forgot', 0); // 0 amber, 1 red flash, 2 slate
  const redAt = T.looks + 0.42;
  tl.tween(forgot, 1, { at: redAt, dur: 0.25, ease: ease.enter });
  tl.tween(forgot, 2, { at: redAt + 0.45, dur: 0.6, ease: ease.move });
  // Kept / Gone, named as the copy's row E fails
  const verdictE = tl.channel('verdictE', 0);
  tl.tween(verdictE, 1, { at: redAt, dur: 0.4, ease: ease.enter });
  tl.tween(verdictE, 0, { at: T.seventy, dur: 0.4, ease: ease.enter });
  // the saved data: a disk under each map; only the real site writes the seats to it
  const disks = tl.channel('disks', 0);
  tl.tween(disks, 1, { at: T.books - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(disks, 0, { at: T.seventy, dur: 0.4, ease: ease.enter });
  const diskDots = tl.channel('diskDots', 0);
  tl.tween(diskDots, 1, { at: T.books + 0.25, dur: 0.8, ease: ease.move });
  // the tag that says this copy is made up
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: T.restarts, dur: 0.5, ease: ease.enter });
  tl.tween(example, 0, { at: T.seventy, dur: 0.4, ease: ease.enter });
  tl.tween(example, 1, { at: T.l9 + 0.8, dur: 0.5, ease: ease.enter });

  // seventy sites
  const wall = tl.channel('wall', 0);
  tl.tween(wall, 1, { at: T.seventy + 0.6, dur: 1.4, ease: ease.linear });
  tl.tween(wall, 2, { at: T.eight, dur: 0.9, ease: ease.move });
  const realOut = tl.channel('realOut', 0);
  tl.tween(realOut, 1, { at: T.seventy + 0.75, dur: 0.4, ease: ease.enter });
  tl.tween(realOut, 0, { at: T.l9, dur: 0.6, ease: ease.enter });
  const nums = tl.channel('nums', 0);
  tl.tween(nums, 1, { at: T.seventy + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(nums, 0, { at: T.l8, dur: 0.5, ease: ease.enter });
  const count = tl.channel('count', 0);
  tl.tween(count, 46916, { at: T.fortySix, dur: 1.6, ease: ease.enter });
  const countOn = tl.channel('countOn', 0);
  tl.tween(countOn, 1, { at: T.fortySix, dur: 0.4, ease: ease.enter });
  tl.tween(countOn, 0, { at: T.l8, dur: 0.5, ease: ease.enter });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: T.benchmark, dur: 0.6, ease: ease.enter });
  tl.tween(title, 0, { at: T.eight, dur: 0.5, ease: ease.enter });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: T.bench, dur: 1.6, ease: ease.linear }); // the set is named as one: a light runs across it

  // eight models: eight solid bars at their real heights
  const tubes = tl.channel('tubes', 0);
  tl.tween(tubes, 1, { at: T.eight, dur: 1.3, ease: ease.move });
  tl.tween(tubes, 2, { at: T.fails, dur: 0.6, ease: ease.enter });

  // the best model splits: single pages against workflows
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: T.fails, dur: 1.0, ease: ease.move });
  const pages = tl.channel('pages', 26.1);
  tl.tween(pages, 71.2, { at: T.seventyOne, dur: 1.0, ease: ease.move });
  const flows = tl.channel('flows', 26.1);
  tl.tween(flows, 21.8, { at: T.twentyTwo, dur: 0.8, ease: ease.move });
  const barsOut = tl.channel('barsOut', 0);
  // one second of the finished pair after the line's last word, then gone before line 9 begins
  tl.tween(barsOut, 1, { at: T.end8 + 0.9, dur: 0.5, ease: ease.enter });

  // the closing pair
  const verdict = tl.channel('verdict', 0);
  tl.tween(verdict, 1, { at: T.rebuild, dur: 0.6, ease: ease.enter });
  const forgets = tl.channel('forgets', 0);
  tl.tween(forgets, 1, { at: T.rebuild + 0.35, dur: 0.6, ease: ease.enter });

  return {
    tl, clock, mapIn, realPose, siteName, names, cur, curOn, agentTag, ripple, codePeek, glass, ring, ringBadge, ringOut,
    twinFrame, twinGhost, twinFill, flick4, offTwin, twinAmber, lostNote, pick, book, rowName, tag, owner, takenWord, others, power, off1, thread, steps, off2, flick,
    scan, forgot, verdictE, disks, diskDots, example, wall, realOut, nums, count, countOn, title, sweep, tubes, split, pages,
    flows, barsOut, verdict, forgets,
  };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────

/** A mini seat map: one of the seventy sites. */
function MiniPattern() {
  const cells: ReactNode[] = [];
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 8; c++)
      cells.push(
        <rect key={`${r}${c}`} x={0.1 + c * 0.1 + (c >= 4 ? 0.02 : 0)} y={0.24 + r * 0.115} width={0.07} height={0.075} rx={0.015} fill="#7483a0" />,
      );
  return (
    <pattern id={`${ID}-mini`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
      <rect x={0} y={0} width={1} height={1} fill="#141a26" />
      <path d="M0.18,0.14 Q0.5,0.06 0.82,0.14" stroke="#d8d2c4" strokeWidth={0.03} fill="none" opacity={0.7} />
      {cells}
    </pattern>
  );
}

function Bar({ x, w, pct, color, opacity = 1 }: { x: number; w: number; pct: number; color: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const y = pctY(pct);
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y} width={w} height={BASE_Y - y} rx={Math.min(6, w / 4)} fill={color} opacity={0.88} />
      <rect x={x - w / 2} y={y} width={w} height={Math.min(4, BASE_Y - y)} rx={2} fill="#ffffff" opacity={0.35} />
    </g>
  );
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const mapIn = s.get(scene.mapIn);
  const rp = s.get(scene.realPose);
  const real: MapGeom = { x: rp.x, y: rp.y, pitch: rp.p };
  const cur = s.get(scene.cur);
  const curOn = s.get(scene.curOn);
  const ripple = s.get(scene.ripple);
  const codePeek = s.get(scene.codePeek);
  const glass = s.get(scene.glass);
  const ring = s.get(scene.ring);
  const ringBadge = s.get(scene.ringBadge);
  const ringOut = s.get(scene.ringOut);
  const twinFrame = s.get(scene.twinFrame);
  const twinFill = s.get(scene.twinFill);
  const pick = s.get(scene.pick);
  const book = s.get(scene.book);
  const tag = s.get(scene.tag);
  const others = s.get(scene.others);
  const power = s.get(scene.power);
  const off1 = s.get(scene.off1);
  const off2 = s.get(scene.off2);
  const flick = s.get(scene.flick);
  const flick4 = s.get(scene.flick4);
  const offTwin = s.get(scene.offTwin);
  const twinAmber = s.get(scene.twinAmber);
  const lostNote = s.get(scene.lostNote);
  const thread = s.get(scene.thread);
  const steps = s.get(scene.steps);
  const scan = s.get(scene.scan);
  const forgot = s.get(scene.forgot);
  const wall = s.get(scene.wall);
  const realOut = s.get(scene.realOut);
  const nums = s.get(scene.nums);
  const count = s.get(scene.count);
  const countOn = s.get(scene.countOn);
  const title = s.get(scene.title);
  const sweep = s.get(scene.sweep);
  const tubes = s.get(scene.tubes);
  const owner = s.get(scene.owner);
  const verdictE = s.get(scene.verdictE);
  const disks = s.get(scene.disks);
  const diskDots = s.get(scene.diskDots);
  const example = s.get(scene.example);
  const split = s.get(scene.split);
  const pages = s.get(scene.pages);
  const flows = s.get(scene.flows);
  const barsOut = s.get(scene.barsOut);
  const verdict = s.get(scene.verdict);
  const forgets = s.get(scene.forgets);
  const breath = 0.5 + 0.5 * Math.sin(t * 1.3);

  // presses of the cursor
  const pressAt = [T.clicks, T.browser, T.three, T.seats2, T.next, T.confirm];
  let press = 0;
  for (const a of pressAt) press = Math.max(press, bump(t, a, a + 0.45));

  // ripple through the seats from where the agent touched
  const rippleR = ripple * 520;
  const rippleSrc: Pt = [seatX(SOLO, 2), seatY(SOLO, 3)];

  // the real site's seats
  const flash1 = 1 - off1;
  const realPower = Math.min(1 - 0.88 * off1, 1 - 0.88 * off2);
  const pickedE = (c: number) => (E_SEATS.includes(c) ? clamp((pick * 3 - E_SEATS.indexOf(c)) * 2.2) : 0);
  const rebook = bump(t, T.books, T.books + 0.6);
  const realSeat = (r: number, c: number): SeatLook => {
    const look: SeatLook = {};
    if (ripple > 0 && ripple < 1) {
      const d = Math.hypot(seatX(real, c) - rippleSrc[0], seatY(real, r) - rippleSrc[1]);
      look.glow = clamp(1 - Math.abs(d - rippleR) / 60) * (1 - ripple);
    }
    if (r === ROW_E && E_SEATS.includes(c)) {
      const p = pickedE(c);
      look.outline = p * (1 - book);
      look.glow = Math.max(look.glow ?? 0, bump(p, 0, 1) * 0.9);
      look.amber = Math.max(book, rebook * 0.15 + book * 0);
      if (t > T.looks + 0.7 && t < T.looks + 1.4) look.glow = bump(t, T.looks + 0.7, T.looks + 1.4);
    }
    return look;
  };
  const twinSeat = (r: number, c: number): SeatLook => {
    if (r === ROW_E && E_SEATS.includes(c)) {
      if (forgot <= 0) return { amber: twinAmber };
      return { amber: forgot < 1 ? 1 : 1 - clamp(forgot - 1) * 1, red: forgot <= 1 ? forgot : 1 - clamp(forgot - 1) };
    }
    return {};
  };
  const scanY = lerp(TWIN.y - 4.6 * TWIN.pitch, TWIN.y + 4.4 * TWIN.pitch, scan);
  const twinRowPower = (r: number) => {
    if (off2 > 0.01 && scan <= 0) return 1 - off2;
    if (t < T.restarts) return 1;
    if (scan <= 0) return 0;
    return clamp((scanY - seatY(TWIN, r) + 10) / 24);
  };
  const twinPower = t > T.restarts && scan < 1 ? lerp(1 - 0.88 * off2, 1, scan) : 1 - 0.85 * offTwin;

  const showReal = 1 - realOut;
  const box = mapBox(real);
  const twinBox = mapBox(TWIN);

  // glass slab and code strip, right of the solo map
  const codeX0 = mapBox(SOLO).x1 + 26;
  const slabX = glass <= 1 ? lerp(1300, codeX0 - 10, glass) : lerp(codeX0 - 10, box.x0, glass - 1);
  const slabW = glass <= 1 ? 236 : lerp(236, box.x1 - box.x0, glass - 1);
  const slabO = glass <= 1 ? clamp(glass * 3) : 1 - (glass - 1);

  // sixteen hours: traced around the map's frame, then a badge between the maps
  const solo = mapBox(SOLO);

  // the workflow thread through the real map
  const threadPts = smoothPath(
    [
      [REAL.x + 0.25 * REAL.pitch, REAL.y - 4.55 * REAL.pitch],
      [seatX(REAL, 1) + 6, seatY(REAL, 2) + 4],
      [seatX(REAL, E_SEATS[0]), seatY(REAL, ROW_E)],
      [seatX(REAL, E_SEATS[1]), seatY(REAL, ROW_E)],
      [seatX(REAL, E_SEATS[2]), seatY(REAL, ROW_E)],
      [seatX(REAL, 5), seatY(REAL, 6) + 4],
      [seatX(REAL, 6), seatY(REAL, 7) + 22],
    ],
    12,
  );
  const threadCut = cutPolyline(threadPts, Math.min(thread, 1));
  const threadO = thread <= 1 ? 1 : 1 - (thread - 1);

  // other people around the map
  const OTHERS: { from: Pt; to: Pt }[] = [
    { from: [700, 380], to: [seatX(REAL, 4) + 14, seatY(REAL, ROW_E) + 14] },
    { from: [690, 480], to: [seatX(REAL, 3) + 12, seatY(REAL, ROW_E) + 30] },
    { from: [330, 560], to: [seatX(REAL, 2) + 4, seatY(REAL, ROW_E) + 32] },
    { from: [150, 560], to: [seatX(REAL, 1) - 8, seatY(REAL, ROW_E) + 32] },
  ];
  const othersO = others <= 1 ? clamp(others * 3) : 1 - (others - 1);

  // the wall
  const wallReveal = (i: number) => clamp(wall * 2.2 - (tileDist[i] / MAXD) * 1.1);
  const wallGone = (i: number) => (wall > 1 ? stag(wall - 1, i % WALL.cols, WALL.cols, 0.5) : 0);
  const sweepX = lerp(WALL.x0 - 80, WALL.x0 + 760, sweep);

  // tube split
  const tubesO = tubes <= 1 ? tubes : 1 - (tubes - 1);
  const pagesX = lerp(TUBE_X(0) - 12, 490, split);
  const flowsX = lerp(TUBE_X(0) + 12, 790, split);
  const splitW = lerp(TUBE_W / 2, 130, split);
  const splitO = split > 0 ? 1 - barsOut : 0;
  const scaleO = Math.max(tubesO, splitO);

  const stepsWords = ['Book.', 'Restart.', 'Look.'];
  const stepsO = steps <= 3 ? 1 : 1 - (steps - 3);

  const twinSeen = t >= T.build && t < T.seventy + 0.6 ? 1 : t >= T.l9 ? 1 : 0;

  return (
    <g>
      <defs>
        <MiniPattern />
        <linearGradient id={`${ID}-slab`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d2331" />
          <stop offset="1" stopColor="#0b0e15" />
        </linearGradient>
        <linearGradient id={`${ID}-flick`} x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#dfe9ff" stopOpacity={0.22} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
        <clipPath id={`${ID}-twinclip`}>
          <rect x={mapBox(TWIN).x0} y={mapBox(TWIN).y0} width={mapBox(TWIN).x1 - mapBox(TWIN).x0} height={mapBox(TWIN).y1 - mapBox(TWIN).y0} rx={TWIN.pitch * 0.45} />
        </clipPath>
        <radialGradient id={`${ID}-pool`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={AMBER} stopOpacity={0.1} />
          <stop offset="1" stopColor={AMBER} stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* a pool of warm light under the real site */}
      {showReal > 0.01 && (
        <ellipse cx={real.x} cy={real.y} rx={real.pitch * 7.5} ry={real.pitch * 6.2} fill={`url(#${ID}-pool)`} opacity={(0.7 + 0.3 * breath) * mapIn * showReal} />
      )}

      {/* code behind the site, and the dark glass over it */}
      {codePeek > 0.01 && (
        <g opacity={codePeek}>
          {CODE.map((c, i) => (
            <rect key={i} x={codeX0 + c.indent - (1 - codePeek) * 120} y={c.y} width={c.len} height={9} rx={4.5} fill={c.hue} opacity={0.75} />
          ))}
        </g>
      )}
      {slabO > 0.01 && (
        <g opacity={slabO}>
          <rect x={slabX} y={glass <= 1 ? 130 : lerp(130, box.y0, glass - 1)} width={slabW} height={glass <= 1 ? 330 : lerp(330, box.y1 - box.y0, glass - 1)} rx={16} fill={`url(#${ID}-slab)`} stroke="#465068" strokeWidth={1.5} />
          {glass <= 1.05 && (
            <g opacity={clamp(glass * 2 - 1) * (1 - clamp((glass - 1) * 8))}>
              <path d={`M${slabX + 30},130 L${slabX + 80},130 L${slabX + 20},460 L${slabX},460 L${slabX},300 Z`} fill="#fff" opacity={0.04} />
              <Padlock x={slabX + 118} y={262} size={34} shut={span(t, T.code + 0.35, T.code + 0.7)} color="#aab6cc" />
              <Label x={slabX + 118} y={318} size={26}>
                No source code
              </Label>
            </g>
          )}
        </g>
      )}

      {/* sixteen hours */}
      {ring > 0 && ringOut < 1 && (
        <g opacity={1 - ringOut}>
          <TimerFrame x0={solo.x0 - 12} y0={solo.y0 - 12} x1={solo.x1 + 12} y1={solo.y1 + 12} r={26} draw={ring} sweep={16 * ring} opacity={1 - clamp(ringBadge * 3)} />
          <ClockRing cx={GAP_X} cy={146} r={30} draw={1} sweep={16} width={4} inward opacity={clamp(ringBadge * 2 - 1)} />
          <Label x={lerp(1060, GAP_X, ringBadge)} y={lerp(300, 208, ringBadge)} size={lerp(58, 32, ringBadge)} weight={700} opacity={span(t, T.sixteen + 0.1, T.sixteen + 0.6)}>
            16 hours
          </Label>
        </g>
      )}

      {/* the real site */}
      {showReal > 0.01 && (
        <SeatMap
          id={`${ID}-real`}
          {...real}
          seat={realSeat}
          reveal={mapIn}
          power={realPower}
          frame={t >= T.l1 + 0.5 ? 'real' : 'none'}
          frameDraw={span(t, T.l1 + 0.5, T.l1 + 0.9)}
          letters={real.pitch > 24}
          onlyRow={t >= T.build + 0.6 ? ROW_E : undefined}
          opacity={showReal}
        />
      )}

      {/* the workflow */}
      {thread > 0 && threadO > 0.01 && (
        <g opacity={threadO}>
          <Trail pts={threadCut.pts} color={AMBER} width={3} />
          <path d={pathD(threadCut.pts)} stroke={AMBER_HI} strokeWidth={2} fill="none" strokeDasharray="3 14" strokeDashoffset={-t * 30} strokeLinecap="round" />
          <circle cx={threadPts[threadPts.length - 1][0]} cy={threadPts[threadPts.length - 1][1]} r={9} fill="none" stroke={AMBER_HI} strokeWidth={2} opacity={span(thread, 0.9, 1)} />
          <Label x={box.x1 + 22} y={threadPts[threadPts.length - 1][1]} size={30} anchor="start" color={AMBER_HI} opacity={span(t, T.workflow, T.workflow + 0.5)}>
            Workflow
          </Label>
        </g>
      )}

      {/* the copy */}
      {twinSeen > 0 && (twinFrame > 0.01 || twinFill > 0.01) && (
        <g>
          <SeatMap
            id={`${ID}-twin`}
            {...TWIN}
            seat={twinSeat}
            reveal={twinFill}
            ghost={s.get(scene.twinGhost)}
            onlyRow={ROW_E}
            power={twinPower}
            rowPower={t > T.restarts && t < T.l6 ? twinRowPower : undefined}
            frame="copy"
            frameDraw={twinFrame}
          />
          {scan > 0 && scan < 1 && (
            <g opacity={bump(scan, 0, 1) * 1.6 > 1 ? 1 : bump(scan, 0, 1) * 1.6}>
              <line x1={twinBox.x0 + 6} x2={twinBox.x1 - 6} y1={scanY} y2={scanY} stroke={AMBER_HI} strokeWidth={2.5} />
              <rect x={twinBox.x0 + 6} y={scanY - 10} width={twinBox.x1 - twinBox.x0 - 12} height={20} fill={AMBER} opacity={0.12} />
            </g>
          )}
        </g>
      )}

      {/* line 4: a restart runs through the copy only */}
      {flick4 > 0 && flick4 < 2 && (
        <g clipPath={`url(#${ID}-twinclip)`}>
          <rect x={lerp(twinBox.x0 - 180, twinBox.x1, flick4 % 1)} y={twinBox.y0} width={180} height={twinBox.y1 - twinBox.y0} fill={`url(#${ID}-flick)`} />
          <rect x={lerp(twinBox.x0 - 180, twinBox.x1, flick4 % 1)} y={twinBox.y0} width={180} height={twinBox.y1 - twinBox.y0} fill={`url(#${ID}-flick)`} />
        </g>
      )}
      <Label x={TWIN.x - 10} y={twinBox.y1 + 36} size={26} color={COPY} weight={600} opacity={lostNote}>
        kept until the restart, then lost
      </Label>

      {/* names */}
      <Label x={SOLO.x} y={mapBox(SOLO).y0 - 38} size={30} opacity={s.get(scene.siteName) * (1 - ringBadge)}>
        A cinema booking site
      </Label>
      <Label x={REAL.x} y={mapBox(REAL).y0 - 24} size={30} color={AMBER_HI} opacity={s.get(scene.names)}>
        Real site
      </Label>
      <Label x={TWIN.x} y={twinBox.y0 - 24} size={30} color={COPY} opacity={s.get(scene.names) * Math.max(twinFrame, twinFill)}>
        Offline copy
      </Label>

      {/* row E: name, total tag, taken */}
      <Label x={GAP_X} y={seatY(REAL, ROW_E)} size={28} color={AMBER_HI} opacity={s.get(scene.rowName)} spacing={1}>
        E2 · E3 · E4
      </Label>
      <Label x={GAP_X} y={seatY(REAL, ROW_E) - 50} size={34} color={AMBER} weight={700} opacity={s.get(scene.takenWord)}>
        Taken
      </Label>
      {tag > 0.01 && (
        <g opacity={clamp(tag * 2)}>
          <line x1={seatX(REAL, 2)} y1={seatY(REAL, ROW_E) + 14} x2={seatX(REAL, 2)} y2={seatY(REAL, ROW_E) + 14 + 34 * tag} stroke={AMBER_HI} strokeWidth={1.5} />
          <g transform={`translate(${seatX(REAL, 2)},${seatY(REAL, ROW_E) + 48 * tag + 70})`}>
            <rect x={-130} y={-42} width={260} height={92} rx={12} fill="#141821" stroke={AMBER_HI} strokeWidth={1.5} />
            <text x={-108} y={-12} fontSize={28} fill={INK} fontFamily={FONT} fontWeight={700} dominantBaseline="middle">
              Total
            </text>
            <line x1={4} x2={110} y1={0} y2={0} stroke={AMBER_HI} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
            <text x={-108} y={26} fontSize={21} fill={DIM} fontFamily={FONT} dominantBaseline="middle">
              with fees and tax
            </text>
          </g>
        </g>
      )}

      {/* everyone else */}
      {othersO > 0.01 &&
        OTHERS.map((o, i) => {
          const u = clamp(others * 1.15 - i * 0.05);
          const back = bump(others, 0.85, 1.2) * 10;
          const dx = o.to[0] - o.from[0];
          const dy = o.to[1] - o.from[1];
          const L = Math.hypot(dx, dy);
          const x = lerp(o.from[0], o.to[0], u) - (dx / L) * back;
          const y = lerp(o.from[1], o.to[1], u) - (dy / L) * back;
          return (
            <g key={i}>
              <Cursor x={x} y={y} size={0.8} color="#b8c2d4" opacity={othersO * 0.85} />
              {u > 0.9 && <circle cx={o.to[0]} cy={o.to[1]} r={12} fill="none" stroke={AMBER} strokeWidth={2} opacity={othersO * bump(others, 0.9, 1.6)} />}
            </g>
          );
        })}
      <Label x={GAP_X} y={420} size={26} color={DIM} opacity={othersO}>
        Everyone else
      </Label>

      {/* the owner can still cancel or move them (the seats stay amber) */}
      {owner > 0.01 && (
        <g opacity={owner}>
          <Label x={GAP_X} y={seatY(REAL, ROW_E) + 50} size={24} color={INK} weight={600}>
            Owner can
          </Label>
          <Label x={GAP_X} y={seatY(REAL, ROW_E) + 80} size={24} color={INK} weight={600}>
            cancel or move
          </Label>
        </g>
      )}

      {/* the saved data under each map */}
      {disks > 0.01 && (
        <g opacity={disks}>
          {E_SEATS.map((c, k) => {
            const u = clamp(diskDots * 1.6 - k * 0.3);
            if (u <= 0.01 || u >= 0.99) return null;
            const a: Pt = [seatX(REAL, c), seatY(REAL, ROW_E)];
            const b: Pt = [DISK_REAL[0] + (k - 1) * 15, DISK_Y + 6];
            return <circle key={k} cx={lerp(a[0], b[0], u)} cy={lerp(a[1], b[1], u * u)} r={5} fill={AMBER_HI} opacity={0.9} />;
          })}
          <Disk x={DISK_REAL[0]} y={DISK_Y} w={60} h={38} dots={E_SEATS.reduce((n, _c, k) => n + (clamp(diskDots * 1.6 - k * 0.3) >= 0.99 ? 1 : 0), 0)} pulse={bump(t, T.savedData, T.savedData + 1.1)} />
          <Disk x={DISK_TWIN[0]} y={DISK_Y} w={60} h={38} variant="copy" pulse={bump(t, T.savedData, T.savedData + 1.1)} />
          <Label x={DISK_REAL[0] + 46} y={DISK_Y} size={24} anchor="start" color={INK}>
            Saved data
          </Label>
          <Label x={DISK_TWIN[0] + 46} y={DISK_Y} size={24} anchor="start" color={INK}>
            Saved data
          </Label>
        </g>
      )}

      {/* the copy's row E is gone; the real one is kept */}
      {verdictE > 0.01 && (
        <g opacity={verdictE}>
          <Label x={mapBox(REAL).x1 + 14} y={seatY(REAL, ROW_E)} size={26} anchor="start" color={AMBER_HI} weight={700}>
            Kept
          </Label>
          <Label x={twinBox.x0 - 40} y={seatY(TWIN, ROW_E)} size={34} anchor="end" color={FAIL} weight={800}>
            Gone
          </Label>
          <Leader a={[twinBox.x0 - 32, seatY(TWIN, ROW_E)]} b={[twinBox.x0 - 4, seatY(TWIN, ROW_E)]} color={FAIL} />
        </g>
      )}

      {/* this copy is made up */}
      <Tag x={EXAMPLE_TAG[0]} y={EXAMPLE_TAG[1]} size={22} chars={15} anchor="middle" color={COPY} opacity={example * Math.max(twinFrame, twinFill) * twinSeen}>
        An example copy
      </Tag>

      {/* restart */}
      {power > 0.01 && (
        <g opacity={power}>
          <PowerGlyph x={GAP_X} y={150} size={44} on={flash1 * (1 - off1)} />
          <Label x={GAP_X} y={200} size={24} color={DIM}>
            Restart
          </Label>
        </g>
      )}
      {stepsO > 0.01 && steps > 0 && (
        <g opacity={stepsO}>
          {stepsWords.map((w, i) => (
            <Label key={w} x={GAP_X} y={372 + i * 42} size={30} weight={700} color={i === 2 ? AMBER_HI : INK} opacity={clamp(steps - i) * (steps - 1 > i + 0.99 && steps < 3.01 ? 0.55 : 1)}>
              {w}
            </Label>
          ))}
          <PowerGlyph x={GAP_X} y={150} size={44} on={1 - off2} opacity={clamp(steps - 1)} />
        </g>
      )}

      {/* the agent */}
      {curOn > 0.01 && (
        <g>
          <Cursor x={cur.x} y={cur.y} size={1.15} opacity={curOn} press={press} />
          <Tag x={cur.x + 30} y={cur.y + 48} size={26} chars={8} color={AGENT} opacity={s.get(scene.agentTag) * curOn}>
            AI agent
          </Tag>
        </g>
      )}

      {/* a restart flicker across the stage */}
      {[flick > 0 && flick < 1 ? flick : -1, flick > 1 && flick < 2 ? flick - 1 : -1].map((f, i) =>
        f >= 0 ? <rect key={i} x={lerp(-260, 1280, f)} y={40} width={260} height={560} fill={`url(#${ID}-flick)`} /> : null,
      )}

      {/* seventy sites */}
      {wall > 0 && wall < 2 && (
        <g>
          {Array.from({ length: 70 }, (_, i) => {
            const u = wallReveal(i);
            const g = wallGone(i);
            if (u <= 0.01 || g >= 0.99) return null;
            const [cx, cy] = tileC(i);
            const k = lerp(0.6, 1, u) * (1 - 0.3 * g);
            const lit = sweep > 0 && sweep < 1 ? clamp(1 - Math.abs(cx - sweepX) / 90) : 0;
            const dim = 1 - 0.6 * title;
            return (
              <g key={i} opacity={u * (1 - g) * (i === HOME_TILE ? 1 : 0.85 + 0.15 * lit) * dim} transform={`translate(${cx},${cy + g * 60}) scale(${k})`}>
                <rect x={-WALL.w / 2} y={-WALL.h / 2} width={WALL.w} height={WALL.h} rx={5} fill={`url(#${ID}-mini)`} stroke={i === HOME_TILE ? AMBER : lit > 0.3 ? AMBER_HI : '#3d475c'} strokeWidth={i === HOME_TILE ? 2 : 1} />
              </g>
            );
          })}
        </g>
      )}
      {title > 0.01 && (
        <g opacity={title}>
          <rect x={WALL.x0 + 100} y={256} width={480} height={90} rx={14} fill="#0b0e15" stroke="#3d475c" strokeWidth={1.5} />
          <Label x={WALL.x0 + 340} y={301} size={50} weight={800} spacing={1}>
            WebsiteBench
          </Label>
        </g>
      )}
      {nums > 0.01 && (
        <g opacity={nums}>
          <Label x={1010} y={190} size={110} weight={800} color={INK}>
            70
          </Label>
          <Label x={1010} y={262} size={30} color={DIM}>
            full-stack websites
          </Label>
          <g opacity={countOn}>
            <Label x={1010} y={378} size={84} weight={800} color={INK}>
              {Math.round(count).toLocaleString('en-US')}
            </Label>
            <Label x={1010} y={440} size={30} color={DIM}>
              hidden tests
            </Label>
          </g>
        </g>
      )}

      {/* eight models, on a scale to 100% */}
      {scaleO > 0.01 && (
        <g opacity={scaleO}>
          <line x1={lerp(96, 390, split)} x2={lerp(730, 890, split)} y1={BASE_Y} y2={BASE_Y} stroke={DIM} strokeWidth={2} />
          <line x1={lerp(96, 390, split)} x2={lerp(730, 890, split)} y1={TOP_Y} y2={TOP_Y} stroke={DIM} strokeWidth={1.5} strokeDasharray="4 8" opacity={0.7} />
          <Label x={lerp(730, 890, split) + 14} y={TOP_Y} size={24} anchor="start" color={DIM}>
            100%
          </Label>
        </g>
      )}
      {tubesO > 0.01 && (
        <g opacity={tubesO}>
          {MODELS.map((pct, i) => {
            const u = clamp(tubes * 1.7 - i * 0.09);
            if (u <= 0.001 || (i === 0 && split > 0)) return null;
            const glow = i === 0 ? bump(t, T.twentySix, T.twentySix + 1.2) : i === 7 ? bump(t, T.seven, T.seven + 1.2) : 0;
            return (
              <g key={i}>
                {glow > 0.01 && <rect x={TUBE_X(i) - TUBE_W / 2 - 6} y={pctY(pct * u) - 6} width={TUBE_W + 12} height={BASE_Y - pctY(pct * u) + 6} rx={9} fill={COPY} opacity={0.22 * glow} />}
                <Bar x={TUBE_X(i)} w={TUBE_W} pct={pct * u} color={COPY} />
              </g>
            );
          })}
          <Label x={TUBE_X(0)} y={pctY(MODELS[0]) - 30} size={30} color={INK} weight={700} opacity={span(t, T.twentySix, T.twentySix + 0.45) * (1 - split)}>
            Best: 26%
          </Label>
          <g opacity={span(t, T.seven, T.seven + 0.45)}>
            <Label x={TUBE_X(7)} y={pctY(MODELS[6]) - 34} size={30} color={INK} weight={700}>
              Weakest: 7%
            </Label>
            <line x1={TUBE_X(7)} x2={TUBE_X(7)} y1={pctY(MODELS[6]) - 14} y2={pctY(MODELS[7]) - 6} stroke={INK} strokeWidth={1.5} opacity={0.6} />
          </g>
          <Label x={(TUBE_X(0) + TUBE_X(7)) / 2} y={BASE_Y + 32} size={28} color={INK} weight={700} opacity={clamp(tubes * 2 - 0.6)}>
            8 models
          </Label>
        </g>
      )}
      {splitO > 0.01 && (
        <g opacity={splitO}>
          <Bar x={pagesX} w={splitW} pct={pages} color={COPY} />
          <Bar x={flowsX} w={splitW} pct={flows} color={COPY} />
          {/* a slow band of light rising through both bars, so the held frame stays alive */}
          {t > T.twentyTwo + 0.9 &&
            [
              [pagesX, pages],
              [flowsX, flows],
            ].map(([bx, pct], k) => {
              const u = ((t - T.twentyTwo - 0.9) / 2.6 + k * 0.35) % 1;
              const top = pctY(pct);
              const y = BASE_Y - 10 - u * (BASE_Y - top - 14);
              return (
                <rect key={k} x={bx - splitW / 2 + 3} y={y} width={splitW - 6} height={8} rx={3} fill="#ffffff" opacity={0.22 * Math.sin(u * Math.PI) * span(t, T.twentyTwo + 0.9, T.twentyTwo + 1.4)} />
              );
            })}
          <g opacity={span(split, 0.6, 1)}>
            <Tag x={490} y={pctY(pages) - 112} size={30} chars={17} anchor="middle" color={INK}>
              Single-page tests
            </Tag>
            <Tag x={790} y={pctY(flows) - 112} size={30} chars={14} anchor="middle" color={INK}>
              Workflow tests
            </Tag>
          </g>
          <Label x={490} y={pctY(pages) - 42} size={76} weight={800} color={COPY} opacity={span(t, T.seventyOne - 0.05, T.seventyOne + 0.4)}>
            71%
          </Label>
          <Label x={790} y={pctY(flows) - 42} size={76} weight={800} color={COPY} opacity={span(t, T.twentyTwo - 0.05, T.twentyTwo + 0.4)}>
            22%
          </Label>
        </g>
      )}

      {/* the closing words */}
      <Label x={GAP_X} y={170} size={30} opacity={verdict}>
        Looks the same
      </Label>
      {verdict > 0.01 && (
        <g opacity={verdict} stroke={DIM} strokeWidth={1.5} fill="none">
          <path d={`M${GAP_X - 70},196 L${box.x1 - 8},196`} opacity={0.5} />
          <path d={`M${GAP_X + 70},196 L${twinBox.x0 + 8},196`} opacity={0.5} />
        </g>
      )}
      {forgets > 0.01 && (
        <g opacity={forgets}>
          <Label x={GAP_X} y={seatY(TWIN, ROW_E)} size={34} weight={700} color={FAIL}>
            Forgets
          </Label>
          <Leader a={[GAP_X + 70, seatY(TWIN, ROW_E)]} b={[twinBox.x0 - 8, seatY(TWIN, ROW_E)]} color={FAIL} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

// Five Doors, chapter 2: the week strip bends into a week ring; a staging environment gets its fields, its login and a
// cron line that lights five 9 pm ticks; a sweep asks who is due; the queue fills; one journey is excluded; a test tenant;
// and the longest waits, a week against three days.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Cross,
  DAYS,
  Dust,
  EnvTag,
  Glow,
  K,
  MONO,
  PROD_DAY,
  PROD_HOUR,
  Pill,
  QADot,
  T,
  Tick,
  UI,
  WeekRing,
  arcPath,
  clamp01,
  envTagW,
  lerp,
  polar,
  popS,
  ringAngle,
  seg,
  smooth,
  stag,
  typed,
} from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;

// ------------------------------------------------------------------ geometry

const RC = { x: 380, y: 338 };
const R = 196;
const BAND = 48;
const R0 = R - BAND;
interface RingT {
  x: number;
  y: number;
  k: number;
}
const RING_HOME: RingT = { x: 0, y: 0, k: 1 };
// shrink toward the left in line 7 (translation of the ring centre, then scale)
const RING_AWAY: RingT = { x: 200 - RC.x, y: -10, k: 0.5 };

// the week strip from chapter 1
const WEEK = { x: 270, y: 470, w: 740, h: 46 };
const CW = WEEK.w / 7;

// right column
const COL = 716;
const CARD = { x: 716, y: 150, w: 514 };
const ROW_H = 50;
const ROWS = ['name', 'kind', 'address', 'trigger', 'login'];
const rowY = (i: number) => CARD.y + 98 + i * ROW_H;
const SETTINGS = { x: 870, y: 52, w: 360, h: 74 };

// the cron line, field by field (centres from the ring centre)
const CRON_FIELDS = [
  { t: '0', dx: -117 },
  { t: '21', dx: -67 },
  { t: '*', dx: -15 },
  { t: '*', dx: 25 },
  { t: '1-5', dx: 93 },
];

// the lens of line 4
const MON9 = polar(RC.x, RC.y, R - BAND / 2, ringAngle(0, 21));
const LENS = { x: 900, y: 340, r: 150 };

// the queue
const JOURNEYS = ['Guest checkout', 'Sign in and view orders', 'Apply coupon', 'Search and filter'];
const Q = { x: 740, y: 160, w: 420, h: 48, gap: 9 };
const qY = (i: number) => Q.y + i * (Q.h + Q.gap);
const OUT = { x: 760, y: qY(4) + 18, w: 400, h: 50 };

// line 7 pages
const PAGE_P = { x: 430, y: 168, w: 340, h: 240 };
const PAGE_T = { x: 860, y: 168, w: 340, h: 240 };

// line 8 bars: 72 px a day
const PER_DAY = 72;
const BAR_X = 716;

// ------------------------------------------------------------------ timeline

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const bend = ch('bend');
  const ringT = tl.channel<RingT>('ring place', RING_HOME);
  const ringLbl = ch('ring labels', 1);
  const prodTag = ch('production tag', 1);
  const prodTagPos = ch('production tag to page');
  const question = ch('question');
  const flag = ch('release flag');
  const stageIn = ch('staging card');
  const rows = ROWS.map((r) => ch('row ' + r));
  const madeUpVals = ch('made-up values');
  const settings = ch('project settings');
  const inherit = ch('inherit lines');
  const pencil = ch('pencil');
  const drop = ch('staging login drop');
  const byName = ch('by name');
  const inUse = ch('in use');
  const madeUpLogins = ch('made-up logins');
  const trig = ch('trigger schedule');
  const collapse = ch('card collapse');
  const compact = ch('card compact');
  const weeklyO = ch('weekly label', 1);
  const cron = ch('cron typed');
  const cronLbl = ch('cron label');
  const c21 = ch('21 lit');
  const c15 = ch('1-5 lit');
  const tz = ch('timezone');
  const ticks = ch('ticks');
  const cronOut = ch('cron out');

  const lens = ch('lens');
  const lensMin = ch('lens minute', 30);
  const lensFlash = ch('lens flash');
  const everyMin = ch('every minute label');
  const askP = ch('ask production');
  const askS = ch('ask staging');
  const due = ch('staging due');

  const duePulse = ch('due pulse');
  const queue = ch('queue');
  const qIn = ch('queue cards');
  const outCard = ch('outside card');
  const runStart = ch('run starts');
  const runDot = ch('run dot');
  const excl = ch('excluded tag');
  const stillProd = ch('still runs on production');
  const ghosts = ch('ghost crosses');
  const wipe = ch('wipe');

  const pages = ch('pages');
  const dotO = ch('dot');
  const dotX = ch('dot x', PAGE_P.x + 170);
  const dotY = ch('dot y', PAGE_P.y + 300);
  const click1 = ch('click 1');
  const pop1 = ch('receipt pop');
  const submitsL = ch('submits label');
  const tenant = ch('test tenant');
  const click2 = ch('click 2');
  const pop2 = ch('test receipt');
  const instr = ch('instructions');
  const stageTagO = ch('staging tag o', 1);

  const greenArc = ch('green arc');
  const amberArc = ch('amber arc');
  const tickPulse = ch('tick pulse');
  const sumL = ch('sum');
  const sumR = ch('sum result');
  const barP = ch('production bar');
  const barS = ch('staging bar');

  // line 0
  tl.tween(bend, 1, { at: 0.25, dur: 1.7, ease: ease.move });
  tl.tween(flag, 1, { at: voice.on(0, 'what breaks') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(question, 1, { at: voice.on(0, 'what breaks'), dur: 0.5, ease: ease.enter });
  tl.tween(stageIn, 1, { at: voice.on(0, 'add a staging') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(question, 0, { at: voice.end(0) + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(flag, 0, { at: voice.end(0) + 0.6, dur: 0.4, ease: ease.move });

  // line 1
  const rowWords = ['a name', 'a kind', 'a target address', 'a trigger'];
  tl.tween(ringLbl, 0, { at: voice.on(1, 'a name') - 0.2, dur: 0.5, ease: ease.move });
  rowWords.forEach((w, i) => tl.tween(rows[i], 1, { at: voice.on(1, w) - 0.05, dur: 0.6, ease: ease.linear }));
  tl.tween(madeUpVals, 1, { at: voice.on(1, 'a target address'), dur: 0.4, ease: ease.enter });
  tl.tween(settings, 1, { at: voice.on(1, 'inherits') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(inherit, 1, { at: voice.on(1, 'project settings'), dur: 0.8, ease: ease.draw });
  tl.tween(rows[4], 1, { at: voice.on(1, 'settings'), dur: 0.5, ease: ease.linear });
  tl.tween(pencil, 1, { at: voice.on(1, 'override'), dur: 0.4, ease: ease.linear });

  // line 2
  tl.tween(drop, 1, { at: voice.on(2, 'layer'), dur: 0.9, ease: ease.move });
  tl.tween(madeUpLogins, 1, { at: voice.on(2, 'layer'), dur: 0.4, ease: ease.enter });
  tl.tween(byName, 1, { at: voice.on(2, 'by name') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(inUse, 1, { at: voice.on(2, 'staging credentials'), dur: 0.5, ease: ease.linear });
  for (const c of [settings, inherit, byName, madeUpLogins]) tl.tween(c, 0, { at: voice.end(2) + 0.4, dur: 0.4, ease: ease.move });

  // line 3
  tl.tween(trig, 1, { at: voice.on(3, 'a schedule') - 0.05, dur: 0.5, ease: ease.linear });
  tl.tween(ringLbl, 1, { at: voice.on(3, 'Nightly'), dur: 0.5, ease: ease.enter });
  tl.tween(compact, 1, { at: voice.at(3) - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(cronLbl, 1, { at: voice.on(3, 'one cron line') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(cron, 1, { at: voice.on(3, 'one cron line'), dur: 0.9, ease: ease.linear });
  tl.tween(c21, 1, { at: voice.on(3, 'nine'), dur: 0.4, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(3, 'nine'), dur: 0.5, ease: ease.linear });
  tl.tween(c15, 1, { at: voice.on(3, 'Monday through') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ticks, 5, { at: voice.on(3, 'Monday through'), dur: 0.9, ease: ease.linear });
  tl.tween(tz, 1, { at: voice.on(3, 'in your timezone'), dur: 0.4, ease: ease.enter });

  // line 4: the card folds to its tag, a lens opens on Monday 9 pm
  const a4 = voice.at(4);
  tl.tween(collapse, 1, { at: a4 - 0.7, dur: 0.8, ease: ease.move });
  for (const c of [c21, c15, tz, cronLbl]) tl.tween(c, 0, { at: a4 - 0.7, dur: 0.4, ease: ease.move });
  tl.tween(cronOut, 1, { at: a4 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(lens, 1, { at: voice.on(4, 'sweep') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(weeklyO, 0, { at: voice.on(4, 'asks') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(lensFlash, 1, { at: voice.on(4, 'wakes'), dur: 0.5, ease: ease.linear });
  tl.tween(lensMin, 45, { at: voice.on(4, 'every fifteen'), dur: 0.6, ease: ease.move });
  tl.tween(everyMin, 1, { at: voice.on(4, 'every fifteen'), dur: 0.4, ease: ease.enter });
  tl.tween(askP, 1, { at: voice.on(4, 'asks'), dur: 0.5, ease: ease.enter });
  tl.tween(askS, 1, { at: voice.on(4, 'environment'), dur: 0.5, ease: ease.enter });
  tl.tween(lensMin, 60, { at: voice.on(4, 'cron') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(due, 1, { at: voice.on(4, 'cron') + 0.15, dur: 0.4, ease: ease.linear });

  // line 5
  const a5 = voice.at(5);
  tl.tween(lens, 0, { at: a5 - 0.2, dur: 0.7, ease: ease.move });
  for (const c of [everyMin, askP]) tl.tween(c, 0, { at: a5 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(ringLbl, 0, { at: a5 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(runStart, 0, { at: voice.end(5) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(duePulse, 1, { at: voice.on(5, 'comes due'), dur: 0.9, ease: ease.linear });
  tl.tween(queue, 1, { at: voice.on(5, 'every approved') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(qIn, 1, { at: voice.on(5, 'every approved'), dur: 2.5, ease: ease.linear });
  tl.tween(outCard, 1, { at: voice.on(5, 'not excluded'), dur: 0.5, ease: ease.enter });
  tl.tween(runStart, 1, { at: voice.on(5, 'nightly run') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(runDot, 1, { at: voice.on(5, 'nightly run'), dur: 2.4, ease: ease.linear });

  // line 6
  tl.tween(excl, 1, { at: voice.on(6, 'Excluding') - 0.05, dur: 0.5, ease: ease.linear });
  tl.tween(stillProd, 1, { at: voice.on(6, 'production only'), dur: 0.5, ease: ease.enter });
  tl.tween(ghosts, 1, { at: voice.on(6, 'from failing'), dur: 1.4, ease: ease.linear });
  tl.tween(wipe, 1, { at: voice.on(6, 'against staging') - 0.1, dur: 0.9, ease: ease.move });

  // line 7: careful on production
  const a7 = voice.at(7);
  for (const c of [queue, qIn, outCard, runStart, excl, stillProd, askS, due, duePulse]) tl.tween(c, 0, { at: a7 - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(ringT, RING_AWAY, { at: a7, dur: 1.1, ease: ease.move });
  tl.tween(stageTagO, 0, { at: a7, dur: 0.4, ease: ease.move });
  tl.tween(pages, 1, { at: a7 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(prodTagPos, 1, { at: a7 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(dotO, 1, { at: voice.on(7, 'QA submits') - 0.4, dur: 0.3, ease: ease.enter });
  tl.tween(dotY, PAGE_P.y + 205, { at: voice.on(7, 'QA submits') - 0.4, dur: 0.7, ease: ease.move });
  tl.tween(submitsL, 1, { at: voice.on(7, 'submits'), dur: 0.4, ease: ease.enter });
  tl.tween(click1, 1, { at: voice.on(7, 'forms'), dur: 0.5, ease: ease.linear });
  tl.tween(pop1, 1, { at: voice.on(7, 'triggers'), dur: 0.7, ease: ease.linear });
  tl.tween(tenant, 1, { at: voice.on(7, 'Use a test') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(dotX, PAGE_T.x + 170, { at: voice.on(7, 'tenant'), dur: 0.8, ease: ease.move });
  tl.tween(click2, 1, { at: voice.on(7, 'tenant') + 0.85, dur: 0.5, ease: ease.linear });
  tl.tween(pop2, 1, { at: voice.on(7, 'tenant') + 0.95, dur: 0.6, ease: ease.linear });
  tl.tween(instr, 1, { at: voice.on(7, 'say what') - 0.05, dur: 0.5, ease: ease.enter });

  // line 8: the waits
  const a8 = voice.at(8);
  for (const c of [pages, submitsL, tenant, instr, pop1, pop2, dotO]) tl.tween(c, 0, { at: a8 - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(prodTagPos, 0, { at: a8 - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(ringT, RING_HOME, { at: a8 - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(ringLbl, 1, { at: a8 + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(stageTagO, 1, { at: a8 + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(greenArc, 1, { at: voice.on(8, 'weekly') - 0.1, dur: 1.3, ease: ease.draw });
  tl.tween(tickPulse, 1, { at: voice.on(8, 'staging'), dur: 0.8, ease: ease.linear });
  tl.tween(amberArc, 1, { at: voice.on(8, 'weekday nights'), dur: 0.9, ease: ease.draw });
  tl.tween(sumL, 1, { at: voice.on(8, 'nights') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(barP, 1, { at: voice.on(8, 'up to a week') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(barS, 1, { at: voice.on(8, 'up to three') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(sumR, 1, { at: voice.on(8, 'three days'), dur: 0.35, ease: ease.linear });

  return {
    tl, life, bend, ringT, ringLbl, prodTag, prodTagPos, question, flag, stageIn, rows, madeUpVals, settings, inherit, pencil,
    drop, byName, inUse, madeUpLogins, trig, collapse, cron, cronLbl, c21, c15, tz, ticks, cronOut,
    compact, weeklyO, lens, lensMin, lensFlash, everyMin, askP, askS, due, duePulse, queue, qIn, outCard, runStart, runDot, excl, stillProd, ghosts, wipe,
    pages, dotO, dotX, dotY, click1, pop1, submitsL, tenant, click2, pop2, instr, stageTagO,
    greenArc, amberArc, tickPulse, sumL, sumR, barP, barS,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ the bending strip

function cellPoly(i: number, u: number): string {
  const pts: string[] = [];
  const N = 10;
  const a0 = ringAngle(i) + 0.8;
  const a1 = ringAngle(i + 1) - 0.8;
  const top: [number, number][] = [];
  const bot: [number, number][] = [];
  for (let k = 0; k <= N; k++) {
    const t = k / N;
    const sx = WEEK.x + i * CW + 3 + t * (CW - 6);
    const a = lerp(a0, a1, t);
    const [ox, oy] = polar(RC.x, RC.y, R, a);
    const [ix, iy] = polar(RC.x, RC.y, R0, a);
    top.push([lerp(sx, ox, u), lerp(WEEK.y - WEEK.h / 2, oy, u)]);
    bot.push([lerp(sx, ix, u), lerp(WEEK.y + WEEK.h / 2, iy, u)]);
  }
  for (const p of top) pts.push(`${p[0]},${p[1]}`);
  for (const p of bot.reverse()) pts.push(`${p[0]},${p[1]}`);
  return 'M' + pts.join(' L') + ' Z';
}

function BendingWeek({ u }: { u: number }) {
  const e = smooth(u);
  const [tx0, ty0] = polar(RC.x, RC.y, R0 - 4, ringAngle(PROD_DAY, PROD_HOUR));
  const [tx1, ty1] = polar(RC.x, RC.y, R + 14, ringAngle(PROD_DAY, PROD_HOUR));
  const sx = WEEK.x + (PROD_DAY + PROD_HOUR / 24) * CW;
  return (
    <g>
      {DAYS.map((d, i) => (
        <path key={d} d={cellPoly(i, e)} fill={i >= 5 ? '#141b2c' : '#18223a'} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1.5} />
      ))}
      <path d={cellPoly(PROD_DAY, e)} fill={K.prod} opacity={0.45 * (1 - e)} />
      {DAYS.map((d, i) => {
        const [lx, ly] = polar(RC.x, RC.y, R - BAND / 2, ringAngle(i + 0.5));
        const x = lerp(WEEK.x + (i + 0.5) * CW, lx, e);
        const y = lerp(WEEK.y + 8, ly + 8, e);
        return (
          <text key={d} x={x} y={y} textAnchor="middle" fontSize={22} fontWeight={600} fill={i >= 5 ? '#7b8aa6' : '#c3cee0'} fontFamily={UI}>
            {d}
          </text>
        );
      })}
      <line
        x1={lerp(sx, tx0, e)}
        y1={lerp(WEEK.y - WEEK.h / 2 - 2, ty0, e)}
        x2={lerp(sx, tx1, e)}
        y2={lerp(WEEK.y - WEEK.h / 2 - 24, ty1, e)}
        stroke={K.prodHi}
        strokeWidth={lerp(8, 6, e)}
        strokeLinecap="round"
      />
    </g>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const v = scene;
  const life = s.get(v.life);
  const bend = s.get(v.bend);
  const rt = s.get(v.ringT);
  const ringLbl = s.get(v.ringLbl);
  const ticksN = s.get(v.ticks);
  const tickPulse = s.get(v.tickPulse);
  const stageTicks = [0, 1, 2, 3, 4].map((i) => clamp01(ticksN - i) * (1 + 0.25 * Math.sin(tickPulse * Math.PI)));
  const ringTransform = `translate(${RC.x + rt.x},${RC.y + rt.y}) scale(${rt.k}) translate(${-RC.x},${-RC.y})`;

  // card state
  const stageIn = s.get(v.stageIn);
  const collapse = s.get(v.collapse);
  const rowsU = v.rows.map((r) => s.get(r));
  const drop = s.get(v.drop);
  const trig = s.get(v.trig);
  const compact = smooth(s.get(v.compact));
  const rowsShown = rowsU.reduce((a, u, i) => a + smooth(clamp01(u * 2)) * (i === 3 ? 1 : 1 - compact), 0);
  const cardH = lerp(64 + rowsShown * ROW_H + (rowsShown > 0 ? 20 : 0), 0, smooth(collapse));
  const rowsO = 1 - seg(collapse, 0, 0.5);

  // staging tag: card header, then the compact tag at the top
  const tagX = lerp(CARD.x + 20, COL, smooth(collapse));
  const tagY = lerp(CARD.y + 38, 70, smooth(collapse));
  const stageTagO = s.get(v.stageTagO);
  const duePulse = s.get(v.duePulse);

  // production tag: top-left, or on the production page in line 7
  const ptp = smooth(s.get(v.prodTagPos));
  const pTagX = lerp(56, PAGE_P.x + 18, ptp);
  const pTagY = lerp(70, PAGE_P.y + 34, ptp);

  // cron
  const cronU = s.get(v.cron);
  const cronO = 1 - s.get(v.cronOut);
  const c21 = s.get(v.c21);
  const c15 = s.get(v.c15);
  const cronSize = 40;
  const chW = cronSize * 0.6;
  const cronY = RC.y + 4;

  // lens
  const lensU = s.get(v.lens);
  const lensMin = s.get(v.lensMin);
  const lensR = LENS.r * smooth(lensU);
  const lx = lerp(MON9[0], LENS.x, smooth(lensU));
  const ly = lerp(MON9[1], LENS.y, smooth(lensU));
  const minuteShown = Math.round(lensMin) % 60;
  const hourShown = lensMin >= 59.5 ? 9 : 8;
  const askP = s.get(v.askP);
  const askS = s.get(v.askS);
  const due = s.get(v.due);

  // queue
  const queue = s.get(v.queue);
  const qIn = s.get(v.qIn);
  const outCard = s.get(v.outCard);
  const runDot = s.get(v.runDot);
  const excl = s.get(v.excl);
  const ghosts = s.get(v.ghosts);
  const wipe = s.get(v.wipe);

  // pages
  const pagesO = s.get(v.pages);
  const tenant = s.get(v.tenant);

  // waits
  const greenArc = s.get(v.greenArc);
  const amberArc = s.get(v.amberArc);
  const barP = s.get(v.barP);
  const barS = s.get(v.barS);
  const prodA = ringAngle(PROD_DAY, PROD_HOUR);
  const friA = ringAngle(4, 21);
  const monA = ringAngle(7, 21);

  return (
    <g>
      <Dust life={life} />

      {/* the ring */}
      <g transform={ringTransform}>
        <Glow x={RC.x} y={RC.y} r={R * 1.25} color={K.stage} o={0.25 * clamp01(ticksN)} />
        {bend < 1 ? (
          <BendingWeek u={bend} />
        ) : (
          <WeekRing cx={RC.x} cy={RC.y} r={R} band={BAND} labels={ringLbl} prodTick={1} stageTicks={stageTicks} life={life} />
        )}
        {/* release flag and the question */}
        {s.get(v.flag) > 0.004 &&
          (() => {
            const a = ringAngle(3, 12);
            const [fx, fy] = polar(RC.x, RC.y, R + 6, a);
            const [gx, gy] = polar(RC.x, RC.y, R + 34, ringAngle(2, 12));
            const f = s.get(v.flag);
            return (
              <g opacity={f}>
                <line x1={fx} y1={fy} x2={fx + 4} y2={fy - 54 * popS(f)} stroke={K.white} strokeWidth={4} strokeLinecap="round" />
                <path d={`M${fx + 4},${fy - 54 * popS(f)} l34,10 l-34,12 z`} fill={K.white} />
                <T x={gx} y={gy + 12} size={40} color={K.stageHi} anchor="middle" weight={800} o={0.6 + 0.4 * Math.sin(life * 6)}>
                  ?
                </T>
              </g>
            );
          })()}
        {/* the longest waits */}
        {greenArc > 0.004 && (
          <g>
            <path d={arcPath(RC.x, RC.y, R + 20, prodA, prodA + 359.9 * greenArc)} fill="none" stroke={K.prodHi} strokeWidth={9} strokeLinecap="round" />
            <path d={arcPath(RC.x, RC.y, R + 20, prodA, prodA + 359.9 * greenArc)} fill="none" stroke={K.prod} strokeOpacity={0.25} strokeWidth={22} strokeLinecap="round" />
          </g>
        )}
        {amberArc > 0.004 && (
          <g>
            <path d={arcPath(RC.x, RC.y, R + 40, friA, friA + (monA - friA) * amberArc)} fill="none" stroke={K.stage} strokeOpacity={0.3} strokeWidth={24} strokeLinecap="round" />
            <path d={arcPath(RC.x, RC.y, R + 40, friA, friA + (monA - friA) * amberArc)} fill="none" stroke={K.stageHi} strokeWidth={10} strokeLinecap="round" />
          </g>
        )}
        {/* ghost failures on the five nights, wiped by the exclusion */}
        {ghosts > 0.004 &&
          [0, 1, 2, 3, 4].map((i) => {
            const u = stag(ghosts, i, 5, 2);
            if (u <= 0) return null;
            const a = ringAngle(i, 21);
            const [x, y] = polar(RC.x, RC.y, lerp(R + 110, R + 26, smooth(u)), a);
            const w = stag(wipe, i, 5, 1.5);
            return <Cross key={i} x={x} y={y} s={1.3 * (1 - w)} o={u * (1 - w)} w={5} />;
          })}
        {wipe > 0.004 && wipe < 1 && <path d={arcPath(RC.x, RC.y, R + 30, ringAngle(0, 21) - 10, ringAngle(0, 21) - 10 + wipe * 240)} fill="none" stroke={K.stageHi} strokeWidth={4} opacity={Math.sin(wipe * Math.PI)} />}
      </g>

      {/* ring centre: the question, the cron line, the sum */}
      <g opacity={s.get(v.question)}>
        <T x={RC.x} y={RC.y - 8} size={30} color={K.white} anchor="middle" weight={700}>
          what breaks
        </T>
        <T x={RC.x} y={RC.y + 30} size={30} color={K.white} anchor="middle" weight={700}>
          before a release?
        </T>
      </g>
      {cronO > 0.004 && (cronU > 0 || s.get(v.cronLbl) > 0) && (
        <g opacity={cronO}>
          <T x={RC.x} y={cronY - 56} size={22} color={K.muted} anchor="middle" o={s.get(v.cronLbl)} weight={600}>
            cron: one line
          </T>
          {CRON_FIELDS.map((f, i) => {
            const shown = clamp01(cronU * CRON_FIELDS.length - i);
            const hi = i === 1 ? c21 : i === 4 ? c15 : 0;
            if (shown <= 0 || hi <= 0.004) return null;
            const w = f.t.length * chW;
            return <rect key={i} x={RC.x + f.dx - w / 2 - 8} y={cronY - 36} width={w + 16} height={50} rx={10} fill={K.stage} opacity={0.32 * hi * shown} />;
          })}
          {/* the cron line is one piece of text, its fields placed one by one */}
          <text y={cronY} fontSize={cronSize} fontFamily={MONO} fontWeight={700} fill={K.white} textAnchor="middle">
            {CRON_FIELDS.map((f, i) => {
              const shown = clamp01(cronU * CRON_FIELDS.length - i);
              if (shown <= 0) return null;
              return (
                <tspan key={i} x={RC.x + f.dx} fillOpacity={shown}>
                  {f.t}
                </tspan>
              );
            })}
          </text>
          <T x={RC.x + CRON_FIELDS[1].dx} y={cronY + 42} size={24} color={K.stageHi} anchor="middle" o={c21} weight={700}>
            9 pm
          </T>
          <T x={RC.x + CRON_FIELDS[4].dx} y={cronY + 42} size={24} color={K.stageHi} anchor="middle" o={c15} weight={700}>
            Mon–Fri
          </T>
          <T x={RC.x} y={cronY + 82} size={22} color={K.muted} anchor="middle" o={s.get(v.tz)}>
            in your timezone
          </T>
        </g>
      )}
      {s.get(v.sumL) > 0.004 && (
        <g>
          <T x={RC.x} y={RC.y - 4} size={26} color={K.white} anchor="middle" o={s.get(v.sumL)} weight={600}>
            Fri 9 pm → Mon 9 pm
          </T>
          <T x={RC.x} y={RC.y + 44} size={40} color={K.stageHi} anchor="middle" o={s.get(v.sumR)} weight={800}>
            = 3 days
          </T>
        </g>
      )}

      {/* production tag */}
      <T x={56 + envTagW('prod', 22) + 14} y={78} size={24} color={K.white} o={s.get(v.weeklyO) * (1 - smooth(s.get(v.prodTagPos)) * 3)} weight={600}>
        weekly
      </T>
      {askP > 0.004 && (
        <Pill x={56 + envTagW('prod', 22) + 110} y={70} text="— not due" size={22} color={K.muted} stroke="#3a4560" o={askP} />
      )}

      {/* the staging card */}
      {stageIn > 0.004 && (
        <g opacity={clamp01(stageIn * 2) * stageTagO} transform={`translate(${(1 - smooth(stageIn)) * 160},0)`}>
          {cardH > 2 && (
            <g>
              <rect x={CARD.x} y={CARD.y} width={CARD.w} height={cardH} rx={18} fill={K.card} stroke={K.stage} strokeOpacity={0.8} strokeWidth={2.5} />
              <rect x={CARD.x} y={CARD.y} width={8} height={cardH} rx={4} fill={K.stage} />
            </g>
          )}
          {duePulse > 0 && duePulse < 1 && (
            <rect x={tagX - 10 - 30 * duePulse} y={tagY - 30 - 30 * duePulse} width={envTagW('stage', 22) + 20 + 60 * duePulse} height={60 + 60 * duePulse} rx={20} fill="none" stroke={K.stageHi} strokeWidth={3} opacity={1 - duePulse} />
          )}
          <EnvTag x={tagX} y={tagY} env="stage" size={22} glow={due} />
          <T x={CARD.x + CARD.w - 20} y={CARD.y + 46} size={20} color={K.muted} anchor="end" o={s.get(v.madeUpVals) * rowsO * (1 - compact)}>
            made-up values
          </T>
          {collapse > 0.5 && (
            <T x={COL + envTagW('stage', 22) + 14} y={78} size={22} color={K.white} o={seg(collapse, 0.5, 1) * (1 - due)} mono weight={600}>
              0 21 * * 1-5
            </T>
          )}
          {askS > 0.004 && (
            <Pill
              x={COL + envTagW('stage', 22) + 14 + (1 - due) * 178}
              y={70}
              text={due > 0.5 ? 'due' : 'not yet'}
              size={22}
              color={due > 0.5 ? '#1a1206' : K.muted}
              fill={due > 0.5 ? K.stageHi : K.card}
              stroke={due > 0.5 ? K.stageHi : '#3a4560'}
              o={askS}
            />
          )}
          {rowsO > 0.004 &&
            ROWS.map((key, i) => {
              const u = rowsU[i];
              if (u <= 0.004) return null;
              const y = i === 3 ? lerp(rowY(3), rowY(0), compact) : rowY(i);
              const ko = i === 3 ? 1 : 1 - compact;
              if (ko <= 0.004) return null;
              const keyText = i === 4 ? 'LOGIN_EMAIL' : key;
              let val = '';
              let valColor: string = K.white;
              if (i === 0) val = typed('staging', u);
              if (i === 1) val = typed('staging', u);
              if (i === 2) val = typed('staging.shop.example.com', u);
              if (i === 3) {
                val = trig > 0.5 ? 'schedule' : 'none yet';
                valColor = trig > 0.5 ? K.stageHi : K.muted;
              }
              return (
                <g key={key} opacity={clamp01(u * 3) * rowsO * ko}>
                  <line x1={CARD.x + 24} y1={y - 32} x2={CARD.x + CARD.w - 24} y2={y - 32} stroke="#ffffff" strokeOpacity={0.07} />
                  <T x={CARD.x + 28} y={y} size={i === 4 ? 20 : 22} color={s.get(v.byName) > 0 && i === 4 ? K.stageHi : K.muted} weight={600} mono={i === 4}>
                    {keyText}
                  </T>
                  {i < 4 && (
                    <T x={CARD.x + (i === 2 ? 160 : 190)} y={y} size={i === 2 ? 22 : 24} color={valColor} mono weight={600}>
                      {val}
                    </T>
                  )}
                  {i === 3 && trig > 0 && trig < 1 && <rect x={CARD.x + 186} y={y - 24} width={140} height={32} rx={8} fill={K.stage} opacity={0.3 * Math.sin(trig * Math.PI)} />}
                  {i === 4 && (
                    <g>
                      <T x={CARD.x + 190} y={y} size={22} color={K.muted} mono o={1 - smooth(drop)}>
                        qa@example.com
                      </T>
                      {drop > 0.004 && (
                        <g transform={`translate(0,${(1 - smooth(drop)) * -46})`} opacity={clamp01(drop * 2)}>
                          <rect x={CARD.x + 180} y={y - 26} width={290} height={36} rx={8} fill="#2a2210" stroke={K.stage} strokeWidth={1.5} />
                          <T x={CARD.x + 192} y={y} size={22} color={K.stageHi} mono weight={700}>
                            stg-qa@example.com
                          </T>
                        </g>
                      )}
                    </g>
                  )}
                </g>
              );
            })}
          {/* the pencil on the overridable login */}
          {s.get(v.pencil) > 0.004 && rowsO > 0.004 && compact < 1 && (
            <g opacity={s.get(v.pencil) * rowsO * (1 - compact)} transform={`translate(${CARD.x + CARD.w - 34},${rowY(4) - 8}) rotate(-40)`}>
              <rect x={-4} y={-16} width={8} height={26} rx={2} fill={K.stageHi} />
              <path d="M-4,10 L0,17 L4,10 Z" fill={K.white} />
            </g>
          )}
          {s.get(v.inUse) > 0.004 && rowsO > 0.004 && compact < 1 && (
            <T x={CARD.x + 28} y={rowY(4) + 34} size={20} color={K.stageHi} o={s.get(v.inUse) * rowsO * (1 - compact)} weight={600}>
              staging signs in with this
            </T>
          )}
        </g>
      )}
      {/* project settings, underneath */}
      {s.get(v.settings) > 0.004 && (
        <g opacity={s.get(v.settings)}>
          <rect x={SETTINGS.x} y={SETTINGS.y} width={SETTINGS.w} height={SETTINGS.h} rx={14} fill="#141c2e" stroke="#8da2be" strokeOpacity={0.6} strokeWidth={2} strokeDasharray="6 5" />
          <T x={SETTINGS.x + 18} y={SETTINGS.y + 30} size={20} color={K.muted} weight={700} ls={1}>
            PROJECT SETTINGS
          </T>
          <T x={SETTINGS.x + 18} y={SETTINGS.y + 60} size={20} color={s.get(v.byName) > 0 ? K.stageHi : K.white} mono weight={600}>
            LOGIN_EMAIL qa@example.com
          </T>
          <path
            d={`M${SETTINGS.x + SETTINGS.w - 14},${SETTINGS.y + SETTINGS.h} C${SETTINGS.x + SETTINGS.w + 20},${SETTINGS.y + 200} ${CARD.x + CARD.w + 20},${rowY(4) - 60} ${CARD.x + CARD.w - 8},${rowY(4) - 8}`}
            fill="none"
            stroke="#8da2be"
            strokeWidth={2.5}
            strokeDasharray={`6 6`}
            strokeDashoffset={0}
            opacity={s.get(v.inherit)}
          />
          <T x={SETTINGS.x - 14} y={SETTINGS.y + 44} size={22} color={K.white} anchor="end" o={s.get(v.inherit)} weight={600}>
            inherited
          </T>
        </g>
      )}
      <T x={CARD.x + CARD.w} y={CARD.y + cardH + 34} size={20} color={K.muted} anchor="end" o={s.get(v.madeUpLogins) * rowsO}>
        made-up logins
      </T>

      {/* the lens on Monday 9 pm */}
      {lensU > 0.004 && (
        <g>
          <path
            d={`M${MON9[0]},${MON9[1]} L${lx},${ly - lensR} M${MON9[0]},${MON9[1]} L${lx},${ly + lensR}`}
            stroke={K.stageHi}
            strokeOpacity={0.35 * lensU}
            strokeWidth={2}
          />
          <circle cx={lx} cy={ly} r={lensR + 6} fill={K.stage} opacity={0.08} />
          <circle cx={lx} cy={ly} r={lensR} fill="#0d1424" stroke={K.stageHi} strokeWidth={3} />
          {lensU > 0.6 &&
            (() => {
              const o = seg(lensU, 0.6, 1);
              const handA = -90 + lensMin * 6;
              const [hx, hy] = polar(lx, ly, lensR - 26, handA);
              const flash = s.get(v.lensFlash);
              return (
                <g opacity={o}>
                  {Array.from({ length: 60 }, (_, k) => {
                    const a = -90 + k * 6;
                    const [x0, y0] = polar(lx, ly, lensR - 8, a);
                    const [x1, y1] = polar(lx, ly, lensR - (k % 5 === 0 ? 22 : 15), a);
                    const swept = k === 30 || (k === 45 && lensMin >= 44.5) || (k === 0 && lensMin >= 59.5);
                    return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={swept ? K.stageHi : '#ffffff'} strokeOpacity={k % 5 === 0 ? 0.6 : 0.3} strokeWidth={k % 5 === 0 ? 3 : 1.5} />;
                  })}
                  {flash > 0 && flash < 1 && <circle cx={lx} cy={ly} r={lensR * (0.3 + 0.7 * flash)} fill="none" stroke={K.white} strokeWidth={3} opacity={1 - flash} />}
                  <line x1={lx} y1={ly} x2={hx} y2={hy} stroke={K.white} strokeWidth={5} strokeLinecap="round" />
                  <circle cx={lx} cy={ly} r={8} fill={K.white} />
                  <T x={lx} y={ly + 54} size={38} color={hourShown === 9 ? K.stageHi : K.white} anchor="middle" weight={800} mono>
                    {`${hourShown}:${String(minuteShown).padStart(2, '0')} pm`}
                  </T>
                  <T x={lx} y={ly + 94} size={22} color={K.white} anchor="middle" o={askP} weight={600}>
                    is it due?
                  </T>
                </g>
              );
            })()}
          <T x={LENS.x} y={LENS.y + LENS.r + 42} size={26} color={K.white} anchor="middle" o={s.get(v.everyMin) * lensU} weight={700}>
            sweep: every 15 minutes
          </T>
          <T x={LENS.x} y={LENS.y + LENS.r + 72} size={20} color={K.muted} anchor="middle" o={s.get(v.everyMin) * lensU} weight={600}>
            as in the product’s code
          </T>
          {askP > 0.004 && <path d={`M${lx - lensR * 0.7},${ly - lensR * 0.7} Q${580},${74} ${470},${72}`} fill="none" stroke="#8da2be" strokeWidth={2} strokeDasharray="5 6" opacity={askP * lensU} />}
          {askS > 0.004 && <path d={`M${lx},${ly - lensR}  L${COL + 60},${96}`} fill="none" stroke={K.stageHi} strokeWidth={2} strokeDasharray="5 6" opacity={askS * lensU} />}
        </g>
      )}

      {/* the queue */}
      {queue > 0.004 && (
        <g opacity={queue}>
          <T x={Q.x} y={Q.y - 20} size={28} color={K.white} weight={700}>
            Queue
          </T>
          <T x={Q.x + 100} y={Q.y - 20} size={20} color={K.muted}>
            example journeys
          </T>
          <rect x={Q.x - 12} y={Q.y - 8} width={Q.w + 24} height={4 * (Q.h + Q.gap) + 8} rx={16} fill="none" stroke={K.stage} strokeOpacity={0.45} strokeWidth={2} />
          {JOURNEYS.map((j, i) => {
            const u = stag(qIn, i, 4, 1.2);
            if (u <= 0) return null;
            const y = qY(i);
            const run = i === 0 ? runDot : 0;
            return (
              <g key={j} opacity={clamp01(u * 2)} transform={`translate(${(1 - smooth(u)) * 220},0)`}>
                <rect x={Q.x} y={y} width={Q.w} height={Q.h} rx={12} fill={K.cardHi} stroke="#ffffff" strokeOpacity={0.22} strokeWidth={1.5} />
                {run > 0 && <rect x={Q.x} y={y} width={Q.w * run} height={Q.h} rx={12} fill={K.qa} opacity={0.22} />}
                <path d={`M${Q.x + 18},${y + Q.h / 2} h22`} stroke={K.white} strokeWidth={5} strokeLinecap="round" />
                <T x={Q.x + 54} y={y + Q.h / 2 + 8} size={23} color={K.white} weight={600}>
                  {j}
                </T>
              </g>
            );
          })}
          {s.get(v.runStart) > 0.004 && (
            <g>
              <QADot x={Q.x + 30 + (Q.w - 60) * runDot} y={qY(0) + Q.h / 2} r={11} life={life} o={s.get(v.runStart)} />
              <T x={COL + envTagW('stage', 22) + 90} y={78} size={22} color={K.qaHi} o={s.get(v.runStart)} weight={700}>
                nightly run starts
              </T>
            </g>
          )}
        </g>
      )}
      {outCard > 0.004 && (
        <g opacity={outCard}>
          <rect x={OUT.x} y={OUT.y} width={OUT.w} height={OUT.h} rx={12} fill="#141a28" stroke="#ffffff" strokeOpacity={0.3} strokeDasharray="6 5" strokeWidth={1.5} />
          <path d={`M${OUT.x + 18},${OUT.y + OUT.h / 2} h22`} stroke="#8a96ad" strokeWidth={5} strokeLinecap="round" />
          <T x={OUT.x + 54} y={OUT.y + OUT.h / 2 + 8} size={23} color="#aab5c8" weight={600}>
            Live payment capture
          </T>
          {excl > 0.004 && (
            <g opacity={clamp01(excl * 2)} transform={`translate(${OUT.x + OUT.w},${OUT.y + OUT.h + 26}) rotate(-3) scale(${popS(excl)})`}>
              <rect x={-206} y={-18} width={232} height={34} rx={8} fill="#2a2210" stroke={K.stageHi} strokeWidth={2} />
              <T x={-90} y={6} size={20} color={K.stageHi} anchor="middle" weight={800}>
                excluded for staging
              </T>
            </g>
          )}
          {s.get(v.stillProd) > 0.004 && (
            <g opacity={s.get(v.stillProd)}>
              <Tick x={68} y={112} s={1} color={K.prodHi} />
              <T x={88} y={120} size={22} color={K.prodHi} weight={700}>
                live payment still runs here
              </T>
            </g>
          )}
        </g>
      )}

      {/* line 7: a production page and a test tenant */}
      {pagesO > 0.004 && <ShopPage box={PAGE_P} o={pagesO} tag="" />}
      {pagesO > 0.004 && tenant > 0.004 && (
        <g opacity={tenant} transform={`translate(${(1 - smooth(tenant)) * 60},0)`}>
          <ShopPage box={PAGE_T} o={1} tag="TEST TENANT" />
        </g>
      )}
      {pagesO > 0.004 && <Consequences x={PAGE_P.x + 170} y={PAGE_P.y + 60} u={s.get(v.pop1)} real={true} o={pagesO} />}
      {pagesO > 0.004 && <Consequences x={PAGE_T.x + 170} y={PAGE_T.y + 60} u={s.get(v.pop2)} real={false} o={pagesO * tenant} />}
      <EnvTag x={pTagX} y={pTagY} env="prod" size={22} glow={0} />
      <T x={PAGE_P.x + PAGE_P.w / 2} y={PAGE_P.y + PAGE_P.h + 44} size={26} color={K.white} anchor="middle" o={s.get(v.submitsL)} weight={700}>
        QA submits forms
      </T>
      <T x={PAGE_T.x + PAGE_T.w / 2} y={PAGE_T.y + PAGE_T.h + 44} size={26} color={K.white} anchor="middle" o={tenant * pagesO} weight={700}>
        Use a test tenant
      </T>
      {s.get(v.instr) > 0.004 && (
        <g opacity={s.get(v.instr)} transform={`translate(0,${(1 - smooth(s.get(v.instr))) * 20})`}>
          <rect x={560} y={470} width={520} height={58} rx={14} fill="#f3efe4" />
          <T x={584} y={508} size={24} color="#5a6170" weight={700}>
            Instructions
          </T>
          <T x={740} y={508} size={24} color="#1a1f2b" weight={700}>
            Leave alone: live payments
          </T>
        </g>
      )}
      {s.get(v.dotO) > 0.004 && (
        <QADot
          x={s.get(v.dotX)}
          y={s.get(v.dotY)}
          o={s.get(v.dotO)}
          life={life}
          click={s.get(v.click2) > 0 ? s.get(v.click2) : s.get(v.click1)}
        />
      )}

      {/* line 8: the two waits as bars, 72 px a day */}
      {barP > 0.004 && (
        <g>
          <T x={BAR_X} y={212} size={28} color={K.prodHi} weight={700} o={clamp01(barP * 3)}>
            Production
          </T>
          <T x={BAR_X + 168} y={212} size={28} color={K.white} weight={700} o={clamp01(barP * 3)}>
            up to 7 days
          </T>
          <rect x={BAR_X} y={232} width={7 * PER_DAY * smooth(barP)} height={44} rx={8} fill={K.prod} />
          {Array.from({ length: 6 }, (_, k) => (k + 1) * PER_DAY < 7 * PER_DAY * smooth(barP) && <line key={k} x1={BAR_X + (k + 1) * PER_DAY} y1={236} x2={BAR_X + (k + 1) * PER_DAY} y2={272} stroke="#0b1220" strokeOpacity={0.45} strokeWidth={2} />)}
        </g>
      )}
      {barS > 0.004 && (
        <g>
          <T x={BAR_X} y={336} size={28} color={K.stageHi} weight={700} o={clamp01(barS * 3)}>
            Staging
          </T>
          <T x={BAR_X + 124} y={336} size={28} color={K.white} weight={700} o={clamp01(barS * 3)}>
            up to 3 days
          </T>
          <rect x={BAR_X} y={356} width={3 * PER_DAY * smooth(barS)} height={44} rx={8} fill={K.stage} />
          {Array.from({ length: 2 }, (_, k) => (k + 1) * PER_DAY < 3 * PER_DAY * smooth(barS) && <line key={k} x1={BAR_X + (k + 1) * PER_DAY} y1={360} x2={BAR_X + (k + 1) * PER_DAY} y2={396} stroke="#0b1220" strokeOpacity={0.45} strokeWidth={2} />)}
        </g>
      )}
    </g>
  );
}

function ShopPage({ box, o, tag }: { box: { x: number; y: number; w: number; h: number }; o: number; tag: string }) {
  return (
    <g opacity={o}>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={18} fill="#121a2c" stroke={tag ? '#8da2be' : K.prod} strokeWidth={2.5} strokeDasharray={tag ? '8 6' : undefined} />
      <line x1={box.x} y1={box.y + 66} x2={box.x + box.w} y2={box.y + 66} stroke="#ffffff" strokeOpacity={0.08} />
      {tag && (
        <g>
          <rect x={box.x + 18} y={box.y + 14} width={190} height={40} rx={9} fill="#334155" />
          <T x={box.x + 113} y={box.y + 42} size={22} color={K.white} anchor="middle" weight={800} ls={1}>
            {tag}
          </T>
        </g>
      )}
      <rect x={box.x + 24} y={box.y + 88} width={92} height={70} rx={8} fill="#ffffff" opacity={0.12} />
      <rect x={box.x + 132} y={box.y + 92} width={170} height={12} rx={4} fill="#ffffff" opacity={0.18} />
      <rect x={box.x + 132} y={box.y + 116} width={120} height={10} rx={4} fill="#ffffff" opacity={0.12} />
      <rect x={box.x + 70} y={box.y + 180} width={200} height={50} rx={12} fill={tag ? '#475569' : K.prod} />
      <T x={box.x + 170} y={box.y + 213} size={24} color={K.white} anchor="middle" weight={700}>
        Place order
      </T>
    </g>
  );
}

/** A receipt and a card fly out of the button: red and real on production, grey on the test tenant. */
function Consequences({ x, y, u, real, o }: { x: number; y: number; u: number; real: boolean; o: number }) {
  if (u <= 0.004 || o <= 0.004) return null;
  const e = popS(u);
  const c = real ? K.bugHi : '#8a96ad';
  return (
    <g opacity={clamp01(u * 3) * o}>
      {real && <Glow x={x} y={y - 30} r={120 * e} color={K.bug} o={0.8} />}
      <g transform={`translate(${x - 70 * e},${y - 70 * e}) rotate(${-12 * e})`}>
        <path d="M-26,-34 h52 v62 l-9,-6 l-9,6 l-8,-6 l-8,6 l-9,-6 l-9,6 z" fill={real ? '#fff7ed' : '#cbd5e1'} />
        {[0, 1, 2].map((k) => (
          <rect key={k} x={-17} y={-22 + k * 13} width={34 - k * 8} height={5} rx={2} fill="#475569" />
        ))}
      </g>
      <g transform={`translate(${x + 72 * e},${y - 64 * e}) rotate(${10 * e})`}>
        <rect x={-38} y={-24} width={76} height={48} rx={7} fill={real ? '#fbbf24' : '#94a3b8'} />
        <rect x={-38} y={-12} width={76} height={9} fill="#1f2937" opacity={0.7} />
        <rect x={-28} y={8} width={22} height={7} rx={2} fill="#1f2937" opacity={0.5} />
      </g>
      <circle cx={x} cy={y - 110 * e} r={22} fill={real ? K.bug : '#475569'} />
      <T x={x} y={y - 110 * e + 9} size={28} color={K.white} anchor="middle" weight={900}>
        {real ? '!' : '✓'}
      </T>
      {!real && (
        <T x={x} y={y - 150 * e} size={22} color="#cbd5e1" anchor="middle" weight={700}>
          nothing real
        </T>
      )}
      <circle cx={x} cy={y - 110 * e} r={22} fill="none" stroke={c} strokeWidth={2} />
    </g>
  );
}

export const vizScene = () => scene;

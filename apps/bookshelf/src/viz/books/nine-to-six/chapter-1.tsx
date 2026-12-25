// Nine to Six, chapter 1: one clock face from nine to six fills with work, is graded record by record, and fails on one miss.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CREAM,
  Clock,
  GOOD,
  Handbook,
  INK,
  LAMP,
  Lamp,
  MISS,
  MONO,
  Nib,
  PAPER,
  RingBar,
  SERIF,
  Slip,
  Stamp,
  T,
  Tick,
  bump,
  clamp,
  dayDeg,
  lerp,
  mix,
  polar,
  smooth,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;

// ── layout ───────────────────────────────────────────────────────────────────
const CX = 640;
const CY = 296;
const R = 236;
const ID = 'nine-to-six-1';

// the crowd of small message slips that lands across the face
const rand = mulberry32(907);
const CROWD = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * 360 + (rand() - 0.5) * 16;
  const rr = 100 + rand() * 78;
  const [x, y] = polar(CX, CY, rr, a);
  return { x, y, rot: (rand() - 0.5) * 40, ph: rand() * 6.28 };
});
// the project splits into pieces for other people: the paper's own job titles
const PIECES = [
  { name: 'Sales Manager', x: 506, y: 390, w: 166, rot: -8 },
  { name: 'Accountant', x: 571, y: 452, w: 136, rot: -3 },
  { name: 'IT Specialist', x: 713, y: 452, w: 144, rot: 4 },
  { name: 'Finance Manager', x: 770, y: 390, w: 186, rot: 7 },
];
// where every slip comes to rest when it slides off the dial: a pile below the clock
const PILE_N = CROWD.length + 2 + PIECES.length;
const pileAt = (k: number): { x: number; y: number; rot: number } => {
  const r2 = mulberry32(300 + k);
  const col = k % 8;
  const layer = Math.floor(k / 8);
  return { x: CX - 150 + col * 43 + (r2() - 0.5) * 14, y: CY + R + 46 - layer * 9 + (r2() - 0.5) * 4, rot: (r2() - 0.5) * 26 };
};
// steps along the arc
const STEP_H = [10, 11.4, 12.8, 14.2, 15.6, 17];
const STEPS = STEP_H.map((h) => polar(CX, CY, R - 10, dayDeg(h)));
// fifteen colleagues in a ring, inside the numerals
const RING = Array.from({ length: 15 }, (_, i) => polar(CX, CY, 140, (i * 360) / 15 + 12));
// records on the face, each with its check lamp
const ROWS = Array.from({ length: 9 }, (_, i) => {
  const y = CY - 152 + i * 38;
  const hw = Math.sqrt(190 * 190 - (y - CY) * (y - CY));
  return { y, x0: CX - hw + 6, x1: CX + hw - 34, lx: CX + hw - 14 };
});
const VERDICT = [1, 1, 1, 0, 1, 1, 1, 1, 1]; // 1 = yes; row 3 is the one that comes back no
const CELL_ROW = 2; // a cell with the right value
const MSG_ROW = 4; // a message posted in a channel
const LATE_ROW = 6; // the one with a deadline stamp
const TAG_X = CX + R + 34; // the checks' names sit just outside the bezel
// line 5: the fixed set of situations, in a row; the paper at its end; the clock waits small at the right
const SET_X = Array.from({ length: 6 }, (_, i) => 160 + i * 130);
const SET_Y = 320;
const SET_NAMES = ['message', 'bill', 'project', '', '', ''];
const PAPER_X = 960;
const ASIDE = { x: 1150, y: 300, k: 0.32 };
const BACK = { x: CX, y: 342, k: 0.84 };
// line 8: the wrong channel, at the right of the clock
const CARD_X = 1092;
const CARD_Y = 345;
const CARD_W = 270;
const CARD_H = 170;
// line 9: two rings, side by side, eighteen ticks each
const RING_Y = 270;
const RING_R = 120;
const RINGS_X = [390, 890];
const TICKS_FROM = [11, 29].map((seed) => {
  const r = mulberry32(seed);
  return Array.from({ length: 18 }, () => r() * 340 + 10).sort((a, b) => a - b);
});
const tickSlot = (i: number) => (i + 0.5) * 20;

type Place = { x: number; y: number; k: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);

  // the slow life: rim light and the hand creeping on
  const sheen = tl.channel('sheen', -30);
  tl.tween(sheen, 330 + 360, { at: 0, dur: D, ease: ease.linear });
  const creep = tl.channel('creep', 0);
  tl.tween(creep, 0.4, { at: voice.end(0), dur: D - voice.end(0), ease: ease.linear });
  const drift = tl.channel('drift', 0);
  tl.tween(drift, D * 0.9, { at: 0, dur: D, ease: ease.linear });
  // where the clock stands: home, then aside for one task against a day, then below the name
  const place = tl.channel<Place>('place', { x: CX, y: CY, k: 1 });

  // ── line 0: 09:07, an envelope lands
  const clockIn = tl.channel('clockIn', 0);
  tl.tween(clockIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const tick = tl.channel('tick', 0);
  tl.tween(tick, 7 / 60, { at: voice.on(0, 'nine') - 0.1, dur: 0.5, ease: ease.pop });
  const readout = tl.channel('readout', 0);
  tl.tween(readout, 1, { at: voice.on(0, 'nine'), dur: 0.4, ease: ease.enter });
  tl.tween(readout, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  const env = tl.channel('env', 0);
  tl.tween(env, 1, { at: voice.on(0, 'emails'), dur: 0.6, ease: ease.move });
  const envGlow = tl.channel('envGlow', 0);
  tl.tween(envGlow, 1, { at: voice.on(0, 'emails') + 0.5, dur: 0.5, ease: ease.enter });
  const envPulse = tl.channel('envPulse', 0);
  tl.tween(envPulse, 1, { at: voice.on(0, 'Nobody'), dur: 1.6, ease: ease.linear });

  // ── line 1: the handbook in its folder, the right rule, every step
  const envOpen = tl.channel('envOpen', 0);
  tl.tween(envOpen, 1, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(env, 0, { at: voice.on(1, 'handbook') + 0.1, dur: 0.5, ease: ease.enter });
  const book = tl.channel('book', 0);
  tl.tween(book, 1, { at: voice.on(1, 'handbook'), dur: 0.9, ease: ease.move });
  const tab = tl.channel('tab', 0);
  tl.tween(tab, 1, { at: voice.on(1, 'folder'), dur: 0.5, ease: ease.enter });
  const fan = tl.channel('fan', 0);
  tl.tween(fan, 1, { at: voice.on(1, 'Finding') - 0.1, dur: 0.6, ease: ease.move });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(1, 'right rule'), dur: 0.9, ease: ease.move });
  tl.tween(fan, 0, { at: voice.on(1, 'right rule') + 0.4, dur: 0.6, ease: ease.move });
  const which = tl.channel('which', 0);
  tl.tween(which, 1, { at: voice.on(1, 'right rule'), dur: 0.5, ease: ease.enter });
  const steps = tl.channel('steps', 0);
  tl.tween(steps, 1, { at: voice.on(1, 'every step'), dur: 1.0, ease: ease.linear });
  // all of it clears for the crowd
  tl.tween(book, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(lift, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(which, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  const stepsOut = tl.channel('stepsOut', 0);
  tl.tween(stepsOut, 1, { at: voice.at(2) + 0.2, dur: 0.5, ease: ease.enter });

  // ── line 2: message, bill, project → pieces with job titles; a crowd
  const msg = tl.channel('msg', 0);
  tl.tween(msg, 1, { at: voice.on(2, 'message'), dur: 0.6, ease: ease.move });
  const bill = tl.channel('bill', 0);
  tl.tween(bill, 1, { at: voice.on(2, 'bill'), dur: 0.6, ease: ease.move });
  const proj = tl.channel('proj', 0);
  tl.tween(proj, 1, { at: voice.on(2, 'project'), dur: 0.6, ease: ease.move });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(2, 'other people'), dur: 0.9, ease: ease.move });
  const crowd = tl.channel('crowd', 0);
  tl.tween(crowd, 1, { at: voice.on(2, 'more arrives'), dur: voice.end(2) - voice.on(2, 'more arrives'), ease: ease.linear });

  // ── line 3: every slip slides off into a pile; the empty dial asks; the agent alone; the lights go out
  const pile = tl.channel('pile', 0);
  tl.tween(pile, 1, { at: voice.on(3, 'question'), dur: 1.1, ease: ease.move });
  const quest = tl.channel('quest', 0);
  tl.tween(quest, 1, { at: voice.on(3, 'question') + 0.45, dur: 0.8, ease: ease.move });
  const nib = tl.channel('nib', 0);
  tl.tween(quest, 0, { at: voice.on(3, 'agent'), dur: 0.5, ease: ease.move });
  tl.tween(nib, 1, { at: voice.on(3, 'agent'), dur: 0.6, ease: ease.pop });
  const numerals = tl.channel('numerals', 1);
  tl.tween(numerals, 0, { at: voice.on(3, 'question') - 0.1, dur: 0.4, ease: ease.enter });
  const dark = tl.channel('dark', 0);
  tl.tween(dark, 1, { at: voice.on(3, 'nobody watching'), dur: 0.8, ease: ease.move });
  const whole = tl.channel('whole', 0);
  tl.tween(whole, 1, { at: voice.on(3, 'whole day'), dur: 0.5, ease: ease.enter });
  const nobody = tl.channel('nobody', 0);
  tl.tween(nobody, 1, { at: voice.on(3, 'nobody watching'), dur: 0.5, ease: ease.enter });
  const right = tl.channel('right', 0);
  tl.tween(right, 1, { at: voice.on(3, 'carry out'), dur: 0.5, ease: ease.enter });

  // ── line 4: one clear task on the left; the crowded day rises back on the right
  tl.tween(whole, 0, { at: voice.at(4) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(nobody, 0, { at: voice.at(4) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(right, 0, { at: voice.at(4) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(nib, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(place, { x: 905, y: 300, k: 0.78 }, { at: voice.at(4), dur: 1.1, ease: ease.move });
  const one = tl.channel('one', 0);
  tl.tween(one, 1, { at: voice.on(4, 'one clear task'), dur: 0.6, ease: ease.move });
  const oneTick = tl.channel('oneTick', 0);
  tl.tween(oneTick, 1, { at: voice.on(4, 'mark'), dur: 0.6, ease: ease.draw });
  tl.tween(pile, 0, { at: voice.on(4, 'A day') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(dark, 0, { at: voice.on(4, 'A day'), dur: 0.9, ease: ease.move });
  const dayLab = tl.channel('dayLab', 0);
  tl.tween(dayLab, 1, { at: voice.on(4, 'A day') + 0.2, dur: 0.5, ease: ease.enter });

  // ── line 5: the benchmark. The clock shrinks to an outline at the right; a fixed set of situations lines up;
  //    the paper drops in at the row's end; the name; then the clock comes back, fifteen lamps, the whole arc
  tl.tween(one, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(dayLab, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  tl.tween(place, ASIDE, { at: voice.at(5), dur: 1.0, ease: ease.move });
  const outline = tl.channel('outline', 0);
  tl.tween(outline, 1, { at: voice.at(5), dur: 0.7, ease: ease.move });
  const clear = tl.channel('clear', 0);
  tl.tween(clear, 1, { at: voice.at(5), dur: 0.8, ease: ease.move });
  const set = tl.channel('set', 0);
  tl.tween(set, 1, { at: voice.on(5, 'fixed set') - 0.05, dur: 1.0, ease: ease.linear });
  const setLab = tl.channel('setLab', 0);
  tl.tween(setLab, 1, { at: voice.on(5, 'fixed set') + 0.2, dur: 0.5, ease: ease.enter });
  const paper = tl.channel('paper', 0);
  tl.tween(paper, 1, { at: voice.on(5, 'research paper'), dur: 0.6, ease: ease.move });
  const org = tl.channel('org', 0);
  tl.tween(org, 1, { at: voice.on(5, 'called ORGWorld') + 0.1, dur: 0.6, ease: ease.enter });
  // the clock comes back; the row folds into it
  const gather = tl.channel('gather', 0);
  tl.tween(gather, 1, { at: voice.on(5, 'simulated'), dur: 0.9, ease: ease.move });
  tl.tween(place, BACK, { at: voice.on(5, 'simulated'), dur: 1.1, ease: ease.move });
  tl.tween(outline, 0, { at: voice.on(5, 'simulated'), dur: 0.9, ease: ease.move });
  tl.tween(numerals, 1, { at: voice.on(5, 'simulated') + 0.6, dur: 0.6, ease: ease.enter });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(5, 'fifteen'), dur: 1.3, ease: ease.linear });
  const fifteen = tl.channel('fifteen', 0);
  tl.tween(fifteen, 1, { at: voice.on(5, 'fifteen'), dur: 0.5, ease: ease.enter });
  const dayGlow = tl.channel('dayGlow', 0);
  tl.tween(dayGlow, 1, { at: voice.on(5, 'nine-hour'), dur: 1.0, ease: ease.draw });

  // ── line 6: at six the records are read, row by row; the report is pushed aside
  tl.tween(place, { x: CX, y: CY, k: 1 }, { at: voice.at(6) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(numerals, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  // the hand sweeps clockwise from nine round through twelve and three to six, arriving as "six" lands
  const handSix = tl.channel('handSix', 0);
  tl.tween(handSix, 1, { at: voice.on(6, 'six') - 0.55, dur: 0.9, ease: ease.move });
  const six = tl.channel('six', 0);
  tl.tween(six, 1, { at: voice.on(6, 'six') + 0.25, dur: 0.6, ease: ease.enter });
  tl.tween(dayGlow, 0, { at: voice.on(6, 'six'), dur: 0.8, ease: ease.enter });
  tl.tween(org, 0, { at: voice.at(6) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(fifteen, 0, { at: voice.at(6) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(ring, 0, { at: voice.on(6, 'grader'), dur: 0.6, ease: ease.enter });
  const rows = tl.channel('rows', 0);
  tl.tween(rows, 1, { at: voice.on(6, 'opens'), dur: 1.0, ease: ease.linear });
  const agent = tl.channel('agent', 0);
  tl.tween(agent, 1, { at: voice.on(6, 'opens'), dur: 0.6, ease: ease.enter });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(6, 'item by item'), dur: 1.6, ease: ease.linear });
  const push = tl.channel('push', 0);
  tl.tween(push, 1, { at: voice.on(6, 'ignores'), dur: 1.0, ease: ease.move });
  const recs = tl.channel('recs', 0);
  tl.tween(recs, 1, { at: voice.on(6, 'ignores'), dur: 0.5, ease: ease.enter });
  tl.tween(six, 0.35, { at: voice.on(6, 'item'), dur: 0.8, ease: ease.enter });

  // ── line 7: every record gets a yes or a no; three kinds of check, each named
  tl.tween(recs, 0, { at: voice.at(7) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(agent, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  const lamps = tl.channel('lamps', 0);
  tl.tween(lamps, 1, { at: voice.on(7, 'check'), dur: 0.5, ease: ease.enter });
  const checkLab = tl.channel('checkLab', 0);
  tl.tween(checkLab, 1, { at: voice.on(7, 'check'), dur: 0.5, ease: ease.enter });
  const verdict = tl.channel('verdict', 0);
  tl.tween(verdict, 1, { at: voice.on(7, 'yes-or-no'), dur: 1.0, ease: ease.linear });
  const yesno = tl.channel('yesno', 0);
  tl.tween(yesno, 1, { at: voice.on(7, 'yes-or-no'), dur: 0.5, ease: ease.enter });
  const cell = tl.channel('cell', 0);
  tl.tween(cell, 1, { at: voice.on(7, 'cell'), dur: 0.5, ease: ease.enter });
  const cellOk = tl.channel('cellOk', 0);
  tl.tween(cellOk, 1, { at: voice.on(7, 'right value'), dur: 0.4, ease: ease.enter });
  const post = tl.channel('post', 0);
  tl.tween(post, 1, { at: voice.on(7, 'message'), dur: 0.6, ease: ease.move });
  const postOk = tl.channel('postOk', 0);
  tl.tween(postOk, 1, { at: voice.on(7, 'posted'), dur: 0.4, ease: ease.enter });
  const stampT = tl.channel('stampT', 0); // a deadline marker riding the rim
  tl.tween(stampT, 1, { at: voice.on(7, 'and it all'), dur: 0.5, ease: ease.enter });
  const stampH = tl.channel('stampH', 16.6);
  tl.tween(stampH, 18.5, { at: voice.on(7, 'before its deadline') - 0.1, dur: 1.0, ease: ease.move });
  const timeLab = tl.channel('timeLab', 0);
  tl.tween(timeLab, 1, { at: voice.on(7, 'and it all'), dur: 0.5, ease: ease.enter });

  // ── line 8: a forbidden move, a missed item, the stamp
  tl.tween(yesno, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(checkLab, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.enter });
  for (const c of [cell, post, timeLab]) tl.tween(c, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(stampT, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(lamps, 0, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  // a confidential slip lifts off the bottom record; the nib carries it into another department's channel
  const fLift = tl.channel('fLift', 0);
  tl.tween(fLift, 1, { at: voice.on(8, 'forbidden'), dur: 0.7, ease: ease.move });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(8, 'forbidden') + 0.3, dur: 0.6, ease: ease.enter });
  const fCarry = tl.channel('fCarry', 0);
  tl.tween(fCarry, 1, { at: voice.on(8, 'posting'), dur: 1.6, ease: ease.move });
  const fDrop = tl.channel('fDrop', 0);
  tl.tween(fDrop, 1, { at: voice.on(8, 'wrong channel'), dur: 0.5, ease: ease.move });
  const fNib = tl.channel('fNib', 0);
  tl.tween(fNib, 1, { at: voice.on(8, 'forbidden') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(fNib, 0, { at: voice.on(8, 'wrong channel') + 0.9, dur: 0.5, ease: ease.enter });
  const fLamp = tl.channel('fLamp', 0);
  tl.tween(fLamp, 1, { at: voice.on(8, 'channel') + 0.1, dur: 0.4, ease: ease.pop });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(8, 'whole day fails') - 0.05, dur: 0.45, ease: ease.enter });

  // ── line 9: the clock steps away; two rings side by side, eighteen ticks each, each median on its own
  const clockOut = tl.channel('clockOut', 0);
  // everything from line 8 leaves in the pause after it, before the rings arrive
  const gap9 = voice.end(8) + 0.15;
  tl.tween(clockOut, 1, { at: gap9, dur: 0.55, ease: ease.enter });
  tl.tween(stamp, 0, { at: gap9, dur: 0.5, ease: ease.enter });
  const fOut = tl.channel('fOut', 0);
  tl.tween(fOut, 1, { at: gap9, dur: 0.5, ease: ease.enter });
  // one ring alone, centred, from the first word; on "Rank them" it slides left and the second ring comes in beside it
  const rings = tl.channel('rings', 0);
  tl.tween(rings, 1, { at: voice.at(9) - 0.1, dur: 0.6, ease: ease.enter });
  const nameL = tl.channel('nameL', 0);
  tl.tween(nameL, 1, { at: voice.on(9, 'checks passed'), dur: 0.5, ease: ease.enter });
  const rankL = tl.channel('rankL', 0);
  tl.tween(rankL, 1, { at: voice.on(9, 'Rank'), dur: 0.9, ease: ease.linear });
  const medL = tl.channel('medL', 0);
  tl.tween(medL, 1, { at: voice.on(9, 'median'), dur: 0.5, ease: ease.enter });
  const fillL = tl.channel('fillL', 0);
  tl.tween(fillL, 0.849, { at: voice.on(9, 'the middle score'), dur: voice.on(9, '84.9') - voice.on(9, 'the middle score'), ease: ease.move });
  const nL = tl.channel('nL', 0);
  tl.tween(nL, 1, { at: voice.on(9, '84.9'), dur: 0.5, ease: ease.enter });
  const slide = tl.channel('slide', 0);
  tl.tween(slide, 1, { at: voice.on(9, 'Rank them'), dur: 0.9, ease: ease.move });
  const ring2 = tl.channel('ring2', 0);
  tl.tween(ring2, 1, { at: voice.on(9, 'Rank them') + 0.2, dur: 0.6, ease: ease.enter });
  const rankR = tl.channel('rankR', 0);
  tl.tween(rankR, 1, { at: voice.on(9, 'Rank them') + 0.3, dur: 0.9, ease: ease.linear });
  const nameR = tl.channel('nameR', 0);
  tl.tween(nameR, 1, { at: voice.on(9, 'days passed'), dur: 0.5, ease: ease.enter });
  const medR = tl.channel('medR', 0);
  tl.tween(medR, 1, { at: voice.on(9, 'median#2'), dur: 0.5, ease: ease.enter });
  const fillR = tl.channel('fillR', 0);
  tl.tween(fillR, 0.098, { at: voice.on(9, '9.8'), dur: 0.7, ease: ease.move });
  const nR = tl.channel('nR', 0);
  tl.tween(nR, 1, { at: voice.on(9, '9.8'), dur: 0.5, ease: ease.enter });

  return {
    tl,
    place,
    ch: {
      sheen, creep, drift, clockIn, tick, readout, env, envGlow, envPulse, envOpen, book, tab, fan, lift, which, steps,
      stepsOut, msg, bill, proj, split, crowd, pile, quest, nib, dark, whole, nobody, right, one, oneTick, dayLab, clear,
      outline, set, setLab, paper, gather, numerals, org, ring, fifteen, dayGlow, handSix, six, rows, agent, sweep, push,
      recs, lamps, checkLab, verdict, yesno, cell, cellOk, post, postOk, stampT, stampH, timeLab, fLift, card, fCarry,
      fDrop, fNib, fLamp, fOut, stamp, clockOut, rings, nameL, rankL, medL, fillL, nL, slide, ring2, rankR, nameR, medR,
      fillR, nR,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type Vals = { [K in keyof Ch]: number };

function sample(s: SceneState): Vals {
  const out = {} as Vals;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) out[k] = s.get(scene.ch[k]) as number;
  return out;
}

/** a slip dropping in by p: from above, larger, to rest */
function drop(p: number) {
  const e = smooth(p);
  return { dy: (1 - e) * -70, k: lerp(1.35, 1, e), o: clamp(p * 2.2) };
}

/** a slip's place: on the face, sliding off into the pile, flying out when the face clears */
function slipPos(x: number, y: number, rot: number, k: number, v: Vals) {
  const pk = pileAt(k);
  const pe = smooth(clamp(v.pile * 1.25 - (k / PILE_N) * 0.25));
  const out = smooth(v.clear);
  return {
    x: lerp(x, pk.x, pe) + (x - CX) * out * 0.9,
    y: lerp(y, pk.y, pe) + (y - CY) * out * 0.9,
    rot: lerp(rot, pk.rot, pe),
    k: lerp(1, 0.62, pe),
    /** labels are read on the face, not in the pile */
    labelO: 1 - clamp(pe * 2.5),
  };
}

/** a check's name, just outside the bezel, with a faint lead to its lamp */
function CheckTag({ y, lx, text, color, o }: { y: number; lx: number; text: string; color: string; o: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={clamp(o)}>
      <line x1={lx + 16} y1={y} x2={TAG_X - 10} y2={y} stroke={color} strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="3 5" />
      <T x={TAG_X} y={y + 9} size={26} anchor="start" color={color} weight={650}>
        {text}
      </T>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = sample(s);
  const P = s.get(scene.place);
  const hours = lerp(9 + v.tick + v.creep, 18, v.handSix);
  const slipsO = 1 - v.clear;
  const darkSlips = lerp(1, 0.4, v.dark);
  const bob = (i: number, ph: number) => Math.sin(v.drift * 0.9 + ph + i) * 2.2 * (1 - v.pile);
  const placeT = `translate(${P.x},${P.y}) scale(${P.k}) translate(${-CX},${-CY})`;
  // small labels on the face are read when the clock is full size, not when it stands aside
  const bigO = clamp((P.k - 0.79) / 0.04);
  const smallO = clamp((P.k - 0.72) / 0.06);

  return (
    <g>
      <g transform={placeT}>
        <Clock
          id={ID}
          cx={CX}
          cy={CY}
          r={R}
          hours={hours}
          o={v.clockIn * (1 - v.clockOut)}
          dark={Math.max(v.dark, v.outline)}
          sheen={v.sheen}
          dayGlow={v.dayGlow}
          sixGlow={v.six}
          numerals={v.numerals}
        >
          {/* steps along the arc */}
          {v.steps > 0.001 &&
            STEPS.map(([x, y], i) => {
              const p = stag(v.steps, i, STEPS.length, 2);
              const o = p * (1 - v.stepsOut);
              if (o <= 0.002) return null;
              return (
                <rect
                  key={i}
                  x={x - 13}
                  y={y - 13}
                  width={26}
                  height={26}
                  rx={4}
                  fill="#15120e"
                  stroke={PAPER}
                  strokeWidth={2.4}
                  opacity={o}
                  transform={`rotate(${dayDeg(STEP_H[i])}, ${x}, ${y})`}
                />
              );
            })}

          {/* records being graded */}
          {v.rows > 0.001 &&
            ROWS.map((r, i) => {
              const p = stag(v.rows, i, ROWS.length, 2);
              if (p <= 0.001) return null;
              const sweepY = lerp(CY - 175, CY + 175, v.sweep);
              const lit = v.sweep > 0 && v.sweep < 1 ? Math.max(0, 1 - Math.abs(sweepY - r.y) / 34) : 0;
              const read = v.sweep >= 1 || sweepY > r.y ? 1 : 0;
              const hi = (i === CELL_ROW ? v.cell : 0) + (i === MSG_ROW ? v.post : 0) + (i === LATE_ROW ? v.timeLab : 0);
              const x1 = lerp(r.x0, r.x1, smooth(p));
              const w = 4 + lit * 2 + hi * 2;
              return (
                <g key={i}>
                  <line x1={r.x0} y1={r.y} x2={x1} y2={r.y} stroke={CREAM} strokeOpacity={0.3 + 0.2 * read + 0.5 * lit + 0.45 * hi} strokeWidth={w} strokeLinecap="round" />
                  <line x1={r.x0} y1={r.y} x2={r.x0 + (r.x1 - r.x0) * 0.28 * smooth(p)} y2={r.y} stroke={CREAM} strokeOpacity={0.55 + 0.4 * lit} strokeWidth={w} strokeLinecap="round" />
                </g>
              );
            })}
          {v.sweep > 0.001 && v.sweep < 0.999 && (
            <g clipPath={`url(#${ID}-clip)`}>
              <defs>
                <clipPath id={`${ID}-clip`}>
                  <circle cx={CX} cy={CY} r={R - 24} />
                </clipPath>
              </defs>
              <rect x={CX - 240} y={lerp(CY - 175, CY + 175, v.sweep) - 26} width={480} height={52} fill={AMBER} opacity={0.13} />
              <line x1={CX - 240} y1={lerp(CY - 175, CY + 175, v.sweep)} x2={CX + 240} y2={lerp(CY - 175, CY + 175, v.sweep)} stroke="#fff1cf" strokeOpacity={0.75} strokeWidth={2.5} />
            </g>
          )}
          {/* a spreadsheet cell holding a value */}
          {v.cell > 0.001 &&
            (() => {
              const r = ROWS[CELL_ROW];
              const x = r.lx - 64;
              return (
                <g opacity={v.cell} transform={`translate(${x},${r.y}) scale(${lerp(1.3, 1, smooth(v.cell))})`}>
                  <rect x={-26} y={-15} width={52} height={30} rx={3} fill="#15120e" stroke={mix(CREAM, GOOD, v.cellOk)} strokeWidth={2.2} />
                  <rect x={-16} y={-4} width={32 * v.cellOk + 6} height={8} rx={2} fill={mix(CREAM, GOOD, v.cellOk)} opacity={0.9} />
                </g>
              );
            })()}
          {/* a message slip landing in its channel */}
          {v.post > 0.001 &&
            (() => {
              const r = ROWS[MSG_ROW];
              return <Slip x={r.lx - 62} y={r.y - 4 + (1 - smooth(v.post)) * -40} w={50} h={32} rot={-6} o={clamp(v.post * 2)} lines={2} glow={v.postOk * 0.6} glowColor={GOOD} />;
            })()}
          {/* check lamps */}
          {v.lamps > 0.001 &&
            ROWS.map((r, i) => {
              let p = stag(v.verdict, i, ROWS.length, 1.5);
              let color = VERDICT[i] ? GOOD : MISS;
              if (i === CELL_ROW) p = v.cellOk;
              if (i === MSG_ROW) p = v.postOk;
              if (i === LATE_ROW) {
                p = v.stampT > 0 ? v.stampT : 0;
                color = v.stampH > 18 ? MISS : GOOD;
              }
              return <Lamp key={i} x={r.lx} y={r.y} s={11} level={p} color={color} o={v.lamps} stem={false} />;
            })}
          {/* the deadline marker on the rim, tied to its record */}
          {v.stampT > 0.001 &&
            (() => {
              const [mx, my] = polar(CX, CY, R - 10, dayDeg(Math.min(v.stampH, 18)) + Math.max(0, v.stampH - 18) * 30);
              const late = v.stampH > 18;
              const c = late ? MISS : PAPER;
              const r = ROWS[LATE_ROW];
              return (
                <g opacity={v.stampT}>
                  <line x1={r.lx} y1={r.y} x2={mx} y2={my} stroke={c} strokeOpacity={0.55} strokeWidth={1.6} strokeDasharray="4 5" />
                  <circle cx={mx} cy={my} r={20} fill="#15120e" stroke={c} strokeWidth={3.5} />
                  <line x1={mx} y1={my} x2={mx} y2={my - 12} stroke={c} strokeWidth={2.4} strokeLinecap="round" />
                  <line x1={mx} y1={my} x2={mx + 8} y2={my + 4} stroke={c} strokeWidth={2.4} strokeLinecap="round" />
                </g>
              );
            })()}

          {/* fifteen colleagues */}
          {v.ring > 0.001 &&
            RING.map(([x, y], i) => {
              const p = stag(v.ring, i, 15, 2);
              return <Lamp key={i} x={x} y={y} s={15} level={p} color={LAMP} stem={false} o={clamp(p * 3)} />;
            })}
          <T x={CX} y={CY + 56} size={30} color={LAMP} o={v.fifteen} weight={650}>
            15 colleagues
          </T>

          {/* the crowd: messages */}
          {slipsO > 0.002 &&
            CROWD.map((c, i) => {
              const p = stag(v.crowd, i, CROWD.length, 2.5);
              if (p <= 0.001) return null;
              const d = drop(p);
              const q = slipPos(c.x, c.y + d.dy + bob(i, c.ph), c.rot, i, v);
              return <Slip key={i} x={q.x} y={q.y} w={56} h={38} rot={q.rot} scale={d.k * q.k} o={d.o * slipsO * darkSlips} lines={2} />;
            })}
          {/* message, bill */}
          {[
            { p: v.msg, x: 525, y: 205, rot: -9, label: 'message', w: 150 },
            { p: v.bill, x: 770, y: 212, rot: 7, label: 'bill', w: 120 },
          ].map((m, i) => {
            if (m.p <= 0.001 || slipsO <= 0.002) return null;
            const d = drop(m.p);
            const q = slipPos(m.x, m.y + d.dy, m.rot, CROWD.length + i, v);
            return <Slip key={i} x={q.x} y={q.y} w={m.w} h={62} rot={q.rot} scale={d.k * q.k} o={d.o * slipsO * darkSlips} label={m.label} labelSize={26} labelO={q.labelO * smallO} lines={2} />;
          })}
          {/* the project, and its pieces for other people */}
          {v.proj > 0.001 &&
            slipsO > 0.002 &&
            (() => {
              const d = drop(v.proj);
              const sp = smooth(v.split);
              return (
                <g>
                  <Slip x={CX} y={400 + d.dy} w={190} h={70} scale={d.k} o={d.o * slipsO * (1 - sp)} label="project" labelSize={28} />
                  {sp > 0.001 &&
                    PIECES.map((pc, i) => {
                      const q = slipPos(lerp(CX, pc.x, sp), lerp(400, pc.y, sp), pc.rot * sp, CROWD.length + 2 + i, v);
                      return (
                        <Slip
                          key={i}
                          x={q.x}
                          y={q.y}
                          w={pc.w}
                          h={44}
                          rot={q.rot}
                          scale={q.k}
                          o={slipsO * clamp(sp * 2) * darkSlips}
                          tone={mix(PAPER, '#bfe3dc', sp)}
                          label={pc.name}
                          labelSize={22}
                          labelO={q.labelO * bigO}
                          lines={2}
                        />
                      );
                    })}
                </g>
              );
            })()}
        </Clock>
      </g>

      {/* a fixed set of situations, the same for every model; the paper at the end of the row */}
      {v.set > 0.001 &&
        v.gather < 0.999 &&
        SET_X.map((x, i) => {
          const p = stag(v.set, i, SET_X.length, 2);
          if (p <= 0.001) return null;
          const d = drop(p);
          const g = smooth(clamp(v.gather * 1.3 - i * 0.05));
          return (
            <Slip
              key={i}
              x={lerp(x, BACK.x, g)}
              y={lerp(SET_Y + d.dy, BACK.y, g)}
              w={112}
              h={76}
              rot={(i % 2 ? 3 : -3) * (1 - g)}
              scale={d.k * lerp(1, 0.25, g)}
              o={d.o * (1 - g)}
              label={SET_NAMES[i] || undefined}
              labelSize={23}
              labelO={1 - clamp(g * 3)}
              lines={2}
            />
          );
        })}
      <T x={(SET_X[0] + SET_X[5]) / 2} y={SET_Y + 92} size={30} color={CREAM} o={v.setLab * (1 - v.gather)} weight={600}>
        the same set for every model
      </T>
      {v.paper > 0.001 &&
        v.gather < 0.999 &&
        (() => {
          const d = drop(v.paper);
          const o = d.o * (1 - smooth(v.gather));
          return (
            <g opacity={o} transform={`translate(${PAPER_X},${SET_Y - 6 + d.dy}) scale(${d.k})`}>
              <rect x={-49} y={-62} width={104} height={136} rx={3} fill="#000" opacity={0.35} />
              <rect x={-52} y={-68} width={104} height={136} rx={3} fill={PAPER} />
              <rect x={-52} y={-68} width={104} height={24} rx={3} fill={AMBER} />
              {[0, 1, 2, 3, 4].map((k) => (
                <rect key={k} x={-38} y={-28 + k * 17} width={k === 4 ? 40 : 76} height={5} rx={2} fill="#2a241b" opacity={0.3} />
              ))}
            </g>
          );
        })()}
      <T x={PAPER_X} y={SET_Y + 92} size={24} color={CREAM} o={v.paper * (1 - v.gather)} weight={600}>
        research paper
      </T>

      {/* ORGWorld, in the margin above the dial */}
      <T x={CX} y={100} size={56} color={INK} o={v.org} weight={700} spacing={1}>
        ORGWorld
      </T>

      {/* 09:07 */}
      <T x={CX} y={CY + 108} size={64} color={AMBER} o={v.readout} font={MONO} weight={600}>
        09:07
      </T>

      {/* the envelope */}
      {v.env > 0.001 &&
        (() => {
          const d = drop(v.env);
          const glow = v.envGlow * (0.75 + 0.25 * Math.cos(v.envPulse * Math.PI * 4));
          const flap = 1 - 2 * smooth(v.envOpen);
          return (
            <Slip x={CX} y={200 + d.dy} w={150} h={100} scale={d.k} o={d.o * clamp(v.env * 3)} glow={glow} lines={0}>
              <path d={`M-75,-50 L0,${-50 + 52 * flap} L75,-50`} fill={flap < 0 ? '#e2d6b8' : 'none'} stroke="#8a7a5a" strokeWidth={2} />
            </Slip>
          );
        })()}

      {/* the handbook, its pages, the right rule */}
      <Handbook id={`${ID}-book`} x={CX - 14} y={lerp(330, 238, smooth(v.book))} w={140} h={180} d={34} scale={lerp(0.3, 1, smooth(v.book))} o={clamp(v.book * 2)} fan={v.fan} edges={22} tab={v.tab} />
      {v.lift > 0.001 && (
        <g transform={`translate(${lerp(CX - 10, CX + 120, smooth(v.lift))},${lerp(238, 200, smooth(v.lift))}) rotate(${lerp(0, 8, v.lift)}) scale(${lerp(1, 0.9, v.lift)})`} opacity={clamp(v.lift * 2) * clamp(v.book * 2)}>
          <rect x={-74} y={-96} width={148} height={192} rx={10} fill={AMBER} opacity={0.18} />
          <rect x={-62} y={-84} width={124} height={168} rx={3} fill={PAPER} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={-46} y={-60 + i * 22} width={i === 2 ? 92 : 70 - (i % 3) * 10} height={6} rx={2} fill={i === 2 ? AMBER : '#2a241b'} opacity={i === 2 ? 0.95 : 0.3} />
          ))}
        </g>
      )}
      <T x={CX} y={CY + 108} size={34} color={INK} o={v.which} weight={650}>
        Which rule applies?
      </T>

      {/* the question in the empty dial, then the agent alone */}
      {v.quest > 0.001 && (
        <g opacity={clamp(v.quest * 1.6)} transform={`translate(${CX},${lerp(300, 236, smooth(v.quest))}) scale(${lerp(0.6, 1, smooth(v.quest))})`}>
          <circle cx={0} cy={-40} r={110} fill={AMBER} opacity={0.08} />
          <text x={0} y={34} fontSize={200} fill={AMBER} textAnchor="middle" fontFamily={SERIF} fontWeight={700}>
            ?
          </text>
        </g>
      )}
      <Nib id={`${ID}-nib`} x={CX} y={196} s={lerp(20, 40, v.nib)} o={clamp(v.nib * 1.5)} glow={1} />
      <T x={CX} y={CY + 40} size={40} color={INK} o={v.whole} weight={700}>
        A whole day.
      </T>
      <T x={CX} y={CY + 90} size={40} color={INK} o={v.right} weight={700}>
        Done correctly.
      </T>
      <T x={CX} y={CY + 140} size={40} color={INK} o={v.nobody} weight={700}>
        Nobody watching.
      </T>

      {/* one clear task, against a day */}
      {v.one > 0.001 && (
        <g opacity={v.one}>
          <Slip x={300} y={286} w={290} h={176} scale={lerp(0.8, 1, smooth(v.one))} label="One task" labelSize={42} lines={0} glow={v.oneTick * 0.6} glowColor={GOOD} />
          <Tick x={300 + 96} y={326} s={46} p={v.oneTick} w={8} />
        </g>
      )}
      <T x={905} y={300 - (R + 12) * 0.78 - 18} size={36} color={INK} o={v.dayLab} weight={700}>
        A day
      </T>

      {/* the agent and its report, set aside */}
      {v.agent > 0.001 && (
        <g opacity={v.agent}>
          <Nib id={`${ID}-nib2`} x={lerp(1010, 1040, smooth(v.push))} y={218} s={32} rot={lerp(10, 24, smooth(v.push))} />
          <Slip
            x={lerp(1010, 1170, smooth(v.push))}
            y={lerp(332, 380, smooth(v.push))}
            w={130}
            h={160}
            rot={lerp(-4, 22, smooth(v.push))}
            o={1 - smooth(v.push)}
            lines={6}
            tone={PAPER}
          />
          <T x={1010} y={448} size={26} color={CREAM} o={1 - smooth(v.push)} weight={600}>
            its report
          </T>
        </g>
      )}
      <T x={205} y={300} size={32} color={INK} o={v.recs} weight={650}>
        Records,
      </T>
      <T x={205} y={342} size={32} color={INK} o={v.recs * 0.75} weight={500}>
        not reports
      </T>

      {/* a check, its yes and no, and three kinds of it */}
      <T x={225} y={312} size={44} color={INK} o={v.checkLab} weight={700}>
        check
      </T>
      <T x={TAG_X - 30} y={ROWS[0].y + 9} size={26} anchor="start" color={GOOD} o={v.yesno} weight={700}>
        yes <tspan fill={CREAM} fontWeight={500}>or</tspan> <tspan fill={MISS}>no</tspan>
      </T>
      <CheckTag y={ROWS[CELL_ROW].y} lx={ROWS[CELL_ROW].lx} text="cell" color={GOOD} o={v.cell * v.cellOk} />
      <CheckTag y={ROWS[MSG_ROW].y} lx={ROWS[MSG_ROW].lx} text="message" color={GOOD} o={v.post * v.postOk} />
      <CheckTag y={ROWS[LATE_ROW].y} lx={ROWS[LATE_ROW].lx} text="time" color={v.stampH > 18 ? MISS : CREAM} o={v.timeLab} />

      {/* another department's channel, and the confidential slip carried into it */}
      {v.card > 0.001 && v.fOut < 0.999 && (
        <g opacity={v.card * (1 - v.fOut)}>
          <rect x={CARD_X - CARD_W / 2 + 5} y={CARD_Y - CARD_H / 2 + 8} width={CARD_W} height={CARD_H} rx={12} fill="#000" opacity={0.4} />
          <rect x={CARD_X - CARD_W / 2} y={CARD_Y - CARD_H / 2} width={CARD_W} height={CARD_H} rx={12} fill="#17140f" stroke={CREAM} strokeOpacity={0.6} strokeWidth={1.8} />
          <rect x={CARD_X - CARD_W / 2} y={CARD_Y - CARD_H / 2} width={CARD_W} height={34} rx={12} fill={CREAM} opacity={0.12} />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={CARD_X - CARD_W / 2 + 18 + k * 34} y={CARD_Y - CARD_H / 2 + 14} width={24} height={6} rx={3} fill={CREAM} opacity={0.4} />
          ))}
          <T x={CARD_X} y={CARD_Y - CARD_H / 2 - 40} size={24} color={CREAM}>
            {"another department's"}
          </T>
          <T x={CARD_X} y={CARD_Y - CARD_H / 2 - 12} size={24} color={CREAM}>
            channel
          </T>
          <Lamp x={CARD_X} y={CARD_Y + CARD_H / 2 + 36} s={16} level={v.fLamp} color={MISS} stem={false} />
          {v.fLamp > 0.01 && <circle cx={CARD_X} cy={CARD_Y + CARD_H / 2 + 36} r={34} fill={MISS} opacity={0.18 * bump(v.fLamp, 0, 1.0001) + 0.1 * v.fLamp} />}
        </g>
      )}
      {v.fLift > 0.001 &&
        v.fOut < 0.999 &&
        (() => {
          const r = ROWS[ROWS.length - 1];
          const lift = smooth(v.fLift);
          const c = smooth(v.fCarry);
          const dr = smooth(v.fDrop);
          const x0 = CX;
          const y0 = lerp(r.y, 388, lift);
          const x = lerp(x0, CARD_X, c);
          const y = lerp(y0, CARD_Y - 10, c) - Math.sin(c * Math.PI) * 70 + dr * 35;
          const k = lerp(0.45, 1, lift) * lerp(1, 0.9, dr);
          return (
            <g opacity={1 - v.fOut}>
              <Slip x={x} y={y} w={264} h={58} rot={lerp(-3, 0, c)} scale={k} o={clamp(v.fLift * 2)} label="Finance: confidential" labelSize={22} labelColor="#9c2f1c" lines={0}>
                <rect x={-124} y={-23} width={248} height={46} rx={4} fill="none" stroke="#9c2f1c" strokeWidth={2} opacity={0.75} />
              </Slip>
              <Nib id={`${ID}-nib3`} x={x - 100 * k} y={y - 58 * k} s={34} rot={-30} o={v.fNib} glow={0.8} />
            </g>
          );
        })()}

      {/* the stamp across the face */}
      <Stamp x={CX} y={CY + 4} w={620} h={124} text="One miss fails the day" size={46} p={v.stamp} rot={-9} />

      {/* one ring, then two side by side: checks passed, days finished; eighteen ticks each, one per model */}
      {v.rings > 0.001 &&
        [0, 1].map((j) => {
          const rx = j === 0 ? lerp(CX, RINGS_X[0], smooth(v.slide)) : RINGS_X[1] + (1 - smooth(v.ring2)) * 60;
          const ro = j === 0 ? v.rings : v.ring2;
          if (ro <= 0.001) return null;
          const rank = j === 0 ? v.rankL : v.rankR;
          const med = j === 0 ? v.medL : v.medR;
          const fill = j === 0 ? v.fillL : v.fillR;
          const n = j === 0 ? v.nL : v.nR;
          const color = j === 0 ? GOOD : AMBER;
          const k = lerp(0.85, 1, smooth(ro));
          return (
            <g key={j} opacity={ro} transform={`translate(${rx},${RING_Y}) scale(${k}) translate(${-rx},${-RING_Y})`}>
              <RingBar cx={rx} cy={RING_Y} r={RING_R} share={fill} color={color} w={20} />
              <circle cx={rx} cy={RING_Y} r={RING_R + 10} fill="none" stroke={CREAM} strokeOpacity={0.25} strokeWidth={1} />
              {TICKS_FROM[j].map((a0, i) => {
                const t = smooth(stag(rank, i, 18, 4));
                const a = lerp(a0, tickSlot(i), t);
                const mid = i === 8 || i === 9 ? med : 0;
                const [x0, y0] = polar(rx, RING_Y, RING_R + 16, a);
                const [x1, y1] = polar(rx, RING_Y, RING_R + 28 + 6 * mid, a);
                return (
                  <line
                    key={i}
                    x1={x0}
                    y1={y0}
                    x2={x1}
                    y2={y1}
                    stroke={mix(CREAM, color, mid)}
                    strokeOpacity={0.55 + 0.45 * Math.max(t, mid)}
                    strokeWidth={2.4 + 2 * mid}
                    strokeLinecap="round"
                  />
                );
              })}
              {j === 0 ? (
                <T x={rx} y={RING_Y - RING_R - 52} size={30} color={INK} o={v.nameL} weight={650}>
                  checks passed
                </T>
              ) : (
                <g opacity={v.nameR}>
                  <T x={rx} y={RING_Y - RING_R - 76} size={30} color={INK} weight={650}>
                    days passed in full:
                  </T>
                  <T x={rx} y={RING_Y - RING_R - 44} size={24} color={CREAM} weight={550}>
                    full-workday pass rate
                  </T>
                </g>
              )}
              <T x={rx} y={RING_Y + 6} size={58} color={color} o={n} weight={700}>
                {j === 0 ? '84.9%' : '9.8%'}
              </T>
              <T x={rx} y={RING_Y + 66} size={26} color={color} o={n} weight={600}>
                {j === 0 ? 'of checks' : 'of days'}
              </T>
            </g>
          );
        })}
      {v.medL > 0.001 &&
        (() => {
          const bx = lerp(CX, RINGS_X[0], smooth(v.slide));
          return (
            <g opacity={v.medL * v.rings}>
              <path
                d={`M${bx - 34},${RING_Y + RING_R + 42} v8 h68 v-8 M${bx},${RING_Y + RING_R + 50} v8`}
                fill="none"
                stroke={GOOD}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
              <T x={bx} y={RING_Y + RING_R + 84} size={24} color={CREAM} weight={600}>
                median = the middle score of 18 models
              </T>
            </g>
          );
        })()}
    </g>
  );
}

export const vizScene = () => scene;

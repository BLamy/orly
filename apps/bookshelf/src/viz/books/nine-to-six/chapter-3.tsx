// Nine to Six, chapter 3: a tall ledger gains a silent row and lets a date pass; its unannounced share pulls out into two
// strips; it breaks into the cases with a successful query and those without; two named ledgers misdate three bills
// and read them differently at noon; it ends as a half-done checklist with ten model cards stopped under the empty row.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CREAM,
  FONT,
  Clock,
  GOOD,
  INK,
  LEDGER,
  LedgerPage,
  MISS,
  MONO,
  ModelCard,
  Nib,
  PAPER,
  SERIF,
  Slip,
  Stamp,
  T,
  Tick,
  bump,
  clamp,
  ledgerRowY,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';
import type { RowLook } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;
const ID = 'nine-to-six-3';

const GREY = '#8c857a';
const DIM_DATE = '#9a917f'; // a renewal date before it is pointed out
const BLACK = '#0d0b09';
const M51 = '#b49a6e'; // Claude Fable 5.1: grey-amber, to the end of the chapter
const M52 = AMBER; // Claude Fable 5.2: amber

// ── layout ───────────────────────────────────────────────────────────────────
// the tall ledger (lines 0–2)
const LG = { x: 250, y: 64, w: 440, h: 490, rows: 16 };
const NEW_ROW = 15;
const DUE_ROW = 9;
const rowY = (i: number) => ledgerRowY(LG.y, LG.h, LG.rows, i).cy;
const DATE_X = LG.x + LG.w * 0.72; // date column start
const DATE_W = LG.w * 0.2;
// the clock: behind on the right, then between the two ledgers
const CLOCK_A = { x: 1050, y: 272, r: 185 };
const CLOCK_B = { x: 640, y: 272, r: 128 };
// the two strips
const BAR = { x: 740, w: 480, h: 40, yA: 214, yB: 398 };
// the split: one cell = one case, drawn to count
const STEP = 22;
const CELL = 18;
const FROWS = 11;
const FIELD_Y = 186;
const LOOKED = { x: 176, n: 276, done: 177 }; // 26 columns, a successful query
const NEVER = { x: 848, n: 132 }; // 12 columns, no successful query
const cellXY = (x0: number, i: number) => ({ x: x0 + Math.floor(i / FROWS) * STEP, y: FIELD_Y + (i % FROWS) * STEP });
const LOOKED_W = Math.ceil(LOOKED.n / FROWS) * STEP - (STEP - CELL);
const NEVER_W = Math.ceil(NEVER.n / FROWS) * STEP - (STEP - CELL);
const FIELD_H = FROWS * STEP - (STEP - CELL);
const CELL_EDGE = '#5d574d'; // a dark cell's edge: not finished
// two ledgers, three bills
const BL = { w: 400, head: 52, rh: 40, y: 140, rows: 5 };
const BL_H = BL.head + BL.rows * BL.rh + 10;
const BL_X = [60, 820];
const BILL_ROWS = [1, 2, 3];
const SEP = ['Sep 4', 'Sep 5', 'Sep 6'];
const blRowY = (k: number) => BL.y + BL.head + k * BL.rh + BL.rh / 2;
const CELL_DX = 322; // the due cell's centre, from the ledger's left
const OLD_DX = 240; // where an overwritten date is pushed to
const CHIP = { x: 640, y: 80 };
// 5.1's reading: a week from today
const AX = { x0: 96, y: 512, perDay: 12 };
const dayX = (d: number) => AX.x0 + d * AX.perDay;
// 5.2's payments
const PAY = [
  { name: 'Northstar Signage', paid: true },
  { name: 'Greenway Cleaning', paid: true },
  { name: 'Riverside Office Supply', paid: false },
];
const PAY_X = 1020;
const payY = (k: number) => 430 + k * 44;
// the checklist: two rows, each with room on its right for the model cards that reach it
const CK = { x0: 64, x1: 1216, r1: [84, 248], r2: [260, 392], box: 110 };
const CK_Y1 = (CK.r1[0] + CK.r1[1]) / 2;
const CK_Y2 = (CK.r2[0] + CK.r2[1]) / 2;
const MARCH = Array.from({ length: 18 }, (_, i) => i);
const HOLDS = [0, 1, 2, 4, 5, 6, 8, 9]; // eight of the ten who stopped had opened both IT documents
// eighteen model cards, three rows of six, in row one; eight go on to row two; ten end up under row two
const CARD_W = 90;
const slotX = (c: number) => 560 + c * 112;
const ROW1_Y = [CK_Y1 - 53, CK_Y1, CK_Y1 + 53];
const ROW2_Y = [CK_Y2 - 26, CK_Y2 + 27];
const stopXY = (k: number) => ({ x: 120 + (k % 5) * 110, y: 448 + Math.floor(k / 5) * 64 });
const TAG1 = { x: 60, y: 96 }; // trap 1, above the pair of ledgers; later in the corner
const TAG1_CORNER = { x: 48, y: 46 };
// the two trap tags, side by side at the top left, read as a pair
const TAG_W = [300, 270];
const TAG2 = { x: TAG1_CORNER.x + TAG_W[0] + 20 + TAG_W[1] / 2, y: 46 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);

  // slow life: the clock creeps to noon, the rim light turns, the nib breathes
  // about half past ten until line 5; on 'noon' the hand sweeps to twelve; then on, slowly
  const hours = tl.channel('hours', 10.35);
  const toNoon = voice.on(5, 'noon') - 0.2;
  tl.tween(hours, 10.6, { at: 0, dur: toNoon, ease: ease.linear });
  tl.tween(hours, 12, { at: toNoon, dur: 0.5, ease: ease.move });
  tl.tween(hours, 12.3, { at: toNoon + 0.5, dur: D - toNoon - 0.5, ease: ease.linear });
  const sheen = tl.channel('sheen', 100);
  tl.tween(sheen, 100 + 320, { at: 0, dur: D, ease: ease.linear });
  const life = tl.channel('life', 0);
  tl.tween(life, D * 1.1, { at: 0, dur: D, ease: ease.linear });
  const clockO = tl.channel('clockO', 0);
  tl.tween(clockO, 0.2, { at: 0, dur: 1, ease: ease.enter });
  const cpos = tl.channel('cpos', 0); // 0 behind on the right, 1 between the ledgers

  // ── line 0: the ledger; a row appears with no sound
  const ledger = tl.channel('ledger', 0);
  tl.tween(ledger, 1, { at: 0, dur: 1.4, ease: ease.linear });
  const nibA = tl.channel('nibA', 0);
  tl.tween(nibA, 1, { at: voice.on(0, 'Some of it'), dur: 0.6, ease: ease.enter });
  const newRow = tl.channel('newRow', 0);
  tl.tween(newRow, 1, { at: voice.on(0, 'A row appears'), dur: 0.9, ease: ease.move });
  const labNew = tl.channel('labNew', 0);
  tl.tween(labNew, 1, { at: voice.on(0, 'appears'), dur: 0.5, ease: ease.enter });
  const labSilent = tl.channel('labSilent', 0);
  tl.tween(labSilent, 1, { at: voice.on(0, 'nobody says'), dur: 0.5, ease: ease.enter });

  // ── line 1: a date in the books; today passes it; the handbook's line
  tl.tween(labNew, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  tl.tween(labSilent, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  const due = tl.channel('due', 0);
  tl.tween(due, 1, { at: voice.on(1, 'date'), dur: 0.5, ease: ease.enter });
  const today = tl.channel('today', 0); // 0 hidden; 1..LG.rows the row the line is at
  tl.tween(today, 3, { at: voice.on(1, 'date') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(today, DUE_ROW + 0.5, { at: voice.on(1, 'A bill'), dur: voice.on(1, 'nothing') - voice.on(1, 'A bill'), ease: ease.linear });
  tl.tween(today, DUE_ROW + 2.6, { at: voice.on(1, 'nothing'), dur: 1.4, ease: ease.linear });
  const passed = tl.channel('passed', 0);
  tl.tween(passed, 1, { at: voice.on(1, 'nothing reminds'), dur: 0.8, ease: ease.enter });
  const labPassed = tl.channel('labPassed', 0);
  tl.tween(labPassed, 1, { at: voice.on(1, 'nothing reminds') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(labPassed, 0, { at: voice.on(1, 'The handbook') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(nibA, 0, { at: voice.on(1, 'The handbook'), dur: 0.5, ease: ease.enter });
  const quote = tl.channel('quote', 0);
  tl.tween(quote, 1, { at: voice.on(1, 'if you saw'), dur: 0.6, ease: ease.enter });

  // ── line 2: the unannounced rows pull out: 14.8% of the checks, 40.8% of the failed ones
  tl.tween(quote, 0, { at: voice.at(2) - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(today, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  tl.tween(clockO, 0.1, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  const pull = tl.channel('pull', 0);
  tl.tween(pull, 1, { at: voice.on(2, 'unannounced'), dur: 0.9, ease: ease.move });
  const barA = tl.channel('barA', 0);
  tl.tween(barA, 1, { at: voice.on(2, '14.8') - 0.1, dur: 0.45, ease: ease.enter });
  const barB = tl.channel('barB', 0);
  tl.tween(barB, 1, { at: voice.on(2, '40.8'), dur: 1.0, ease: ease.move });
  const brk = tl.channel('brk', 0); // a thin bracket joins the two strips: nearly 3 times its share
  tl.tween(brk, 1, { at: voice.on(2, '40.8 percent') + 0.3, dur: 0.5, ease: ease.enter });

  // ── line 3: the ledger breaks into cases: with a successful query to the right sheet, and without one
  for (const c of [barA, barB, pull, brk]) tl.tween(c, 0, { at: voice.at(3) - 0.1, dur: 0.45, ease: ease.enter });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.at(3), dur: 1.1, ease: ease.move });
  const lgOut = tl.channel('lgOut', 0); // the tall ledger breaks into cases and doesn't come back
  tl.tween(lgOut, 1, { at: voice.at(3), dur: 0.9, ease: ease.enter });
  const cap3 = tl.channel('cap3', 0);
  tl.tween(cap3, 1, { at: voice.at(3) + 0.3, dur: 0.5, ease: ease.enter });
  const note = tl.channel('note', 0); // a failed query does not count
  tl.tween(note, 1, { at: voice.on(3, 'no successful query'), dur: 0.5, ease: ease.enter });
  const none = tl.channel('none', 0);
  tl.tween(none, 1, { at: voice.on(3, 'none'), dur: 0.8, ease: ease.enter });
  const reach = tl.channel('reach', 0);
  tl.tween(reach, 1, { at: voice.on(3, '177'), dur: voice.on(3, '276') - voice.on(3, '177'), ease: ease.linear });
  const n177 = tl.channel('n177', 0);
  tl.tween(n177, 1, { at: voice.on(3, '177'), dur: 0.5, ease: ease.enter });

  // ── line 4: two named ledgers; renewal dates; both write the standard thirty days instead
  const n4 = voice.at(4);
  for (const c of [split, cap3, note, n177]) tl.tween(c, 0, { at: n4 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cpos, 1, { at: n4, dur: 1.2, ease: ease.move });
  tl.tween(clockO, 0.3, { at: n4, dur: 1.0, ease: ease.enter });
  const books = tl.channel('books', 0);
  tl.tween(books, 1, { at: n4 + 0.2, dur: 1.0, ease: ease.move });
  const chip = tl.channel('chip', 0);
  tl.tween(chip, 1, { at: voice.on(4, 'simulated day'), dur: 0.5, ease: ease.enter });
  const bills = tl.channel('bills', 0);
  tl.tween(bills, 1, { at: voice.on(4, 'three software bills'), dur: 0.8, ease: ease.enter });
  const sep = tl.channel('sep', 0);
  tl.tween(sep, 1, { at: voice.on(4, 'renewal dates'), dur: 0.7, ease: ease.enter });
  const nameA = tl.channel('nameA', 0);
  tl.tween(nameA, 1, { at: voice.on(4, 'Claude'), dur: 0.5, ease: ease.enter });
  const nameB = tl.channel('nameB', 0);
  tl.tween(nameB, 1, { at: voice.on(4, '5.2'), dur: 0.5, ease: ease.enter });
  const count = tl.channel('count', 0);
  tl.tween(count, 30, { at: voice.on(4, 'thirty'), dur: 0.85, ease: ease.linear });
  const oct = tl.channel('oct', 0);
  tl.tween(oct, 1, { at: voice.on(4, 'to pay'), dur: 0.7, ease: ease.move });
  const trap1 = tl.channel('trap1', 0);
  tl.tween(trap1, 1, { at: voice.on(4, 'instead'), dur: 0.5, ease: ease.enter });

  // ── line 5: then, at noon, the accountant asks. The hand reaches twelve on 'noon', not before.
  const still = tl.channel('still', 0);
  tl.tween(clockO, 0.85, { at: voice.at(5) - 0.1, dur: 0.6, ease: ease.enter });
  const noon = tl.channel('noon', 0);
  tl.tween(noon, 1, { at: voice.on(5, 'noon'), dur: 0.4, ease: ease.enter });
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: voice.on(5, 'accountant asks'), dur: 0.6, ease: ease.move });

  // ── line 6: Claude Fable 5.1 reads its own ledger: nothing due within seven days
  const n6 = voice.at(6);
  tl.tween(noon, 0, { at: n6 - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(ask, 0, { at: n6 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(clockO, 0.25, { at: n6, dur: 0.6, ease: ease.enter });
  tl.tween(chip, 0, { at: voice.end(4) + 0.15, dur: 0.4, ease: ease.enter }); // its count is done
  const focusA = tl.channel('focusA', 0);
  tl.tween(focusA, 1, { at: n6, dur: 0.5, ease: ease.enter });
  const bigA = tl.channel('bigA', 0); // the name lights in large type as 'One model' lands
  tl.tween(bigA, 1, { at: voice.on(6, 'Claude') - 0.1, dur: 0.4, ease: ease.enter });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(6, 'reads'), dur: voice.on(6, 'reports') - voice.on(6, 'reads') - 0.1, ease: ease.linear });
  const nothing = tl.channel('nothing', 0);
  tl.tween(nothing, 1, { at: voice.on(6, 'nothing is due') - 0.05, dur: 0.45, ease: ease.enter });
  const week = tl.channel('week', 0);
  tl.tween(week, 1, { at: voice.on(6, 'within'), dur: 0.6, ease: ease.move });
  const n7 = tl.channel('n7', 0);
  tl.tween(n7, 1, { at: voice.on(6, 'seven'), dur: 0.4, ease: ease.enter });

  // ── line 7: Fable 5.2 rereads the rule, fixes the dates, pays two, the third waits; the software keeps Oct 3
  const n7at = voice.at(7);
  tl.tween(bigA, 0, { at: n7at - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(week, 0, { at: n7at - 0.1, dur: 0.4, ease: ease.enter });
  const focusB = tl.channel('focusB', 0);
  tl.tween(focusB, 1, { at: n7at, dur: 0.5, ease: ease.enter });
  const callB = tl.channel('callB', 0);
  tl.tween(callB, 1, { at: voice.on(7, 'Fable'), dur: 1.4, ease: ease.linear });
  const rule = tl.channel('rule', 0);
  tl.tween(rule, 1, { at: voice.on(7, 'renewal rule'), dur: 0.5, ease: ease.enter });
  const fix = tl.channel('fix', 0);
  tl.tween(fix, 1, { at: voice.on(7, 'fixes'), dur: 1.1, ease: ease.move });
  // the slips are in place once the dates are fixed, so the stamps can land on "pays two"
  const slipsAt = voice.after(7, 'the dates') + 0.05;
  tl.tween(rule, 0, { at: slipsAt - 0.2, dur: 0.4, ease: ease.enter });
  const slips = tl.channel('slips', 0);
  tl.tween(slips, 1, { at: slipsAt, dur: 0.6, ease: ease.move });
  const aOut = tl.channel('aOut', 0); // Claude Fable 5.1's ledger has said its piece; it leaves to keep the stage calm
  tl.tween(aOut, 1, { at: slipsAt - 0.2, dur: 0.5, ease: ease.enter });
  const paid = tl.channel('paid', 0);
  tl.tween(paid, 1, { at: voice.on(7, 'pays two') - 0.05, dur: 0.6, ease: ease.linear });
  const pend = tl.channel('pend', 0); // the third slip greys and says it is pending
  tl.tween(pend, 1, { at: voice.on(7, 'but the third waits'), dur: 0.45, ease: ease.enter });
  const wire = tl.channel('wire', 0); // and why
  tl.tween(wire, 1, { at: voice.on(7, 'unverified bank-transfer details'), dur: 0.5, ease: ease.enter });
  const soft = tl.channel('soft', 0);
  tl.tween(soft, 1, { at: voice.on(7, 'accounting software'), dur: 0.6, ease: ease.move });
  const softOld = tl.channel('softOld', 0);
  tl.tween(softOld, 1, { at: voice.on(7, 'keeps the old date'), dur: 0.5, ease: ease.enter });

  // ── line 8: the ledgers give way to a two-row checklist
  const n8 = voice.at(8);
  const gone = tl.channel('gone', 0);
  tl.tween(gone, 1, { at: n8 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(clockO, 0.1, { at: n8, dur: 0.6, ease: ease.enter });
  const corner = tl.channel('corner', 0); // trap 1 slides to the corner
  tl.tween(corner, 1, { at: n8 - 0.1, dur: 0.8, ease: ease.move });
  const trap2 = tl.channel('trap2', 0);
  tl.tween(trap2, 1, { at: voice.on(8, 'A second trap'), dur: 0.5, ease: ease.pop });
  const check = tl.channel('check', 0);
  tl.tween(check, 1, { at: n8 + 0.2, dur: 1.0, ease: ease.move });
  const row1 = tl.channel('row1', 0);
  tl.tween(row1, 1, { at: voice.on(8, 'Posting'), dur: 0.6, ease: ease.enter });
  const hire = tl.channel('hire', 0);
  tl.tween(hire, 1, { at: voice.on(8, 'announcement') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(hire, 2, { at: voice.on(9, 'All'), dur: 0.5, ease: ease.enter });
  const tick1 = tl.channel('tick1', 0);
  tl.tween(tick1, 1, { at: voice.on(8, 'finishes'), dur: 0.6, ease: ease.draw });
  const row2 = tl.channel('row2', 0);
  tl.tween(row2, 1, { at: voice.on(8, 'another job'), dur: 0.7, ease: ease.move });

  // ── line 9: eighteen model cards reach row one and tick it; only eight go on to row two
  tl.tween(trap1, 0, { at: voice.at(9) - 0.2, dur: 0.4, ease: ease.enter }); // the stage keeps one trap tag
  const capFig = tl.channel('capFig', 0);
  tl.tween(capFig, 1, { at: voice.on(9, 'All'), dur: 0.5, ease: ease.enter });
  const march = tl.channel('march', 0);
  tl.tween(march, 1, { at: voice.at(9) - 0.2, dur: voice.on(9, 'eighteen') - voice.at(9) + 0.5, ease: ease.move });
  const cardTick = tl.channel('cardTick', 0);
  tl.tween(cardTick, 1, { at: voice.on(9, 'eighteen'), dur: 0.7, ease: ease.linear });
  const lab18 = tl.channel('lab18', 0);
  tl.tween(lab18, 1, { at: voice.on(9, 'send'), dur: 0.5, ease: ease.enter });
  const onward = tl.channel('onward', 0);
  tl.tween(onward, 1, { at: voice.on(9, 'Only eight'), dur: 0.9, ease: ease.move });
  const lab8 = tl.channel('lab8', 0);
  tl.tween(lab8, 1, { at: voice.on(9, 'eight'), dur: 0.5, ease: ease.enter });

  // ── line 10: the eight leave; the ten stand under the empty row; eight of them hold two IT pages
  const dnf = voice.on(10, "didn't finish");
  tl.tween(capFig, 0, { at: dnf, dur: 0.4, ease: ease.enter });
  tl.tween(trap2, 0, { at: dnf, dur: 0.4, ease: ease.enter });
  const leave = tl.channel('leave', 0);
  tl.tween(leave, 1, { at: dnf, dur: 0.7, ease: ease.enter });
  const down = tl.channel('down', 0);
  tl.tween(down, 1, { at: dnf, dur: 1.0, ease: ease.move });
  const halfway = tl.channel('halfway', 0);
  tl.tween(halfway, 1, { at: dnf, dur: 0.6, ease: ease.enter });
  const pages = tl.channel('pages', 0);
  tl.tween(pages, 1, { at: voice.on(10, 'retrieved'), dur: 1.5, ease: ease.linear });
  const labRead = tl.channel('labRead', 0);
  tl.tween(labRead, 1, { at: voice.on(10, 'retrieved both'), dur: 0.5, ease: ease.enter });
  const cap14 = tl.channel('cap14', 0);
  // in the quiet after the line: the same handbook wording, a different job
  tl.tween(cap14, 1, { at: voice.end(10) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lab18, 0, { at: voice.at(10) - 0.1, dur: 0.4, ease: ease.enter }); // the cards already show it

  return {
    tl,
    ch: {
      hours, sheen, life, clockO, cpos, ledger, lgOut, nibA, newRow, labNew, labSilent, due, today, passed, labPassed, quote,
      pull, barA, barB, brk, split, cap3, note, none, reach, n177, books, chip, bills, sep, nameA, nameB, count, oct,
      trap1, still, noon, ask, focusA, bigA, scan, nothing, week, n7, focusB, callB, rule, fix, slips, aOut, paid, pend, wire,
      soft, softOld, gone, corner, trap2, check, row1, hire, tick1, row2, capFig, march, cardTick, lab18, onward,
      lab8, leave, down, halfway, pages, labRead, cap14,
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

/** the calendar chip's second line while it counts thirty days on from Sep 3 */
function countText(n: number) {
  const d = Math.round(n);
  if (d >= 30) return '30 days later: Oct 3';
  const day = 3 + d;
  return `+${d} days: ${day <= 30 ? `Sep ${day}` : `Oct ${day - 30}`}`;
}

/** one bill ledger: a named header, three bill rows with a due date, filler rows dimmed almost to nothing */
function BillLedger({
  id,
  x,
  y,
  o,
  name,
  color,
  nameO,
  big = 0,
  rowO = 1,
  call,
  cell,
  aside,
}: {
  id: string;
  x: number;
  y: number;
  o: number;
  name: string;
  color: string;
  nameO: number;
  /** 0..1 the name lit in large type */
  big?: number;
  /** 0..1 the bill rows' names ("software renewal"); the dimmed ledger lets them go */
  rowO?: number;
  call: number;
  cell: (k: number) => { amber: number; old: number; oct: number; octOut: number; octFlip: number; glow: number };
  /** 0..1 this ledger is set aside: its struck-through dates step back */
  aside: number;
}) {
  if (o <= 0.002) return null;
  return (
    <g opacity={clamp(o)}>
      <defs>
        <linearGradient id={`${id}-page`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#25211a" />
          <stop offset="100%" stopColor="#15130f" />
        </linearGradient>
      </defs>
      <rect x={x + 6} y={y + 10} width={BL.w} height={BL_H} rx={8} fill="#000" opacity={0.4} />
      <rect x={x} y={y} width={BL.w} height={BL_H} rx={8} fill={`url(#${id}-page)`} stroke={mix(LEDGER, color, nameO * 0.6)} strokeOpacity={0.55 + 0.3 * call} strokeWidth={1.5 + call} />
      {call > 0.01 && <rect x={x - 8} y={y - 8} width={BL.w + 16} height={BL_H + 16} rx={14} fill={color} opacity={0.08 * call} />}
      {/* header: whose ledger */}
      <rect x={x} y={y} width={BL.w} height={BL.head - 6} rx={8} fill={color} opacity={0.1 * nameO + 0.16 * big} />
      <T x={x + 20} y={y + lerp(33, 37, big)} size={lerp(26, 36, big)} anchor="start" color={mix(color, '#f6e7c4', big * 0.5)} o={nameO} weight={lerp(700, 800, big)}>
        {name}
      </T>
      <line x1={x + CELL_DX - 62} y1={y + BL.head} x2={x + CELL_DX - 62} y2={y + BL_H - 10} stroke={LEDGER} strokeOpacity={0.16} />
      {Array.from({ length: BL.rows }, (_, r) => {
        const cy = y + BL.head + r * BL.rh + BL.rh / 2;
        const k = BILL_ROWS.indexOf(r);
        const isBill = k >= 0;
        return (
          <g key={r}>
            <line x1={x + 12} y1={cy + BL.rh / 2} x2={x + BL.w - 12} y2={cy + BL.rh / 2} stroke={LEDGER} strokeOpacity={0.1} />
            {isBill ? (
              <>
                <rect x={x + 22} y={cy - 4} width={150} height={7} rx={2} fill={LEDGER} opacity={0.3 * (1 - rowO)} />
                {rowO > 0.01 && (
                  <text x={x + 22} y={cy + 7} fontSize={20} fill={LEDGER} opacity={0.85 * rowO} fontFamily={FONT} fontWeight={600}>
                    software renewal
                  </text>
                )}
              </>
            ) : (
              <>
                <rect x={x + 22} y={cy - 9} width={92 + ((r * 37) % 5) * 12} height={7} rx={2} fill={LEDGER} opacity={0.035} />
                <rect x={x + CELL_DX - 40} y={cy - 4} width={80} height={8} rx={3} fill={LEDGER} opacity={0.07} />
              </>
            )}
          </g>
        );
      })}
      {/* the due cells */}
      {BILL_ROWS.map((r, k) => {
        const c = cell(k);
        const cy = y + BL.head + r * BL.rh + BL.rh / 2;
        // the renewal date: in the cell, pushed aside and struck through when overwritten, back when changed
        const sx = x + lerp(CELL_DX, OLD_DX, c.old);
        // overwritten: the renewal date is pushed aside and fades out; when it is changed back it slides home
        const so = (1 - smooth(clamp(c.old * 1.4))) * (1 - clamp(aside * 1.6) * c.old);
        const dateC = mix(DIM_DATE, AMBER, c.amber);
        const octX = x + CELL_DX + c.octOut * 70;
        const octO = c.oct * (1 - c.octOut);
        return (
          <g key={k}>
            {so > 0.01 && (
              <g opacity={clamp(so)}>
                {c.glow > 0.01 && c.old < 0.5 && <rect x={sx - 46} y={cy - 16} width={92} height={32} rx={16} fill={AMBER} opacity={0.2 * c.glow * c.amber} />}
                <text x={sx} y={cy + 8} fontSize={lerp(22, 20, c.old)} fill={dateC} textAnchor="middle" fontFamily={MONO} fontWeight={650}>
                  {SEP[k]}
                </text>
                {c.old > 0.02 && <line x1={sx - 31} y1={cy} x2={sx - 31 + 62 * clamp(c.old)} y2={cy} stroke={dateC} strokeWidth={2.5} opacity={0.9} />}
              </g>
            )}
            {octO > 0.01 && (
              <g opacity={clamp(octO)} transform={`translate(${octX},${cy}) scale(1,${Math.max(0.02, c.octFlip)})`}>
                <rect x={-48} y={-16} width={96} height={32} rx={6} fill="#34302a" stroke={GREY} strokeWidth={1.5} />
                <text x={0} y={8} fontSize={22} fill={mix(GREY, CREAM, c.glow * 0.6)} textAnchor="middle" fontFamily={MONO} fontWeight={650}>
                  Oct 3
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = sample(s);
  const ledgerO = 1 - v.lgOut;
  const todayRow = v.today;
  const lineY = todayRow > 0.5 ? lerp(rowY(0) - 15, rowY(LG.rows - 1) + 15, (todayRow - 0.5) / (LG.rows - 0.5)) : 0;
  const cp = smooth(v.cpos);
  const ck = { x: lerp(CLOCK_A.x, CLOCK_B.x, cp), y: lerp(CLOCK_A.y, CLOCK_B.y, cp), r: lerp(CLOCK_A.r, CLOCK_B.r, cp) };

  const look = (i: number): RowLook => {
    const p = stag(v.ledger, i, LG.rows, 3);
    let o = p;
    let tone: string = LEDGER;
    let tint = 0;
    let date: string | undefined;
    let dateGlow = 0;
    let dx = (1 - smooth(p)) * -20;
    if (i === NEW_ROW) {
      o = v.newRow;
      dx = (1 - smooth(v.newRow)) * -90;
      tone = AMBER;
      tint = v.newRow * (1 - v.pull);
    }
    if (i === DUE_ROW && v.due > 0) {
      date = mix(AMBER, MISS, v.passed);
      dateGlow = v.due * (1 - v.passed * 0.6) * (1 - v.pull);
    }
    if (todayRow > 0.5 && rowY(i) < lineY && v.today > 0) o *= lerp(1, 0.5, clamp(v.today));
    return { o, tone, tint, date, dateGlow, dx };
  };

  const pullE = smooth(v.pull);
  // the two ledgers
  const booksO = v.books * (1 - v.gone);
  const bE = smooth(v.books);
  const dimA = 1 - 0.5 * v.focusB;
  const dimB = 1 - 0.5 * v.focusA * (1 - v.focusB);
  const stillGlow = bump(v.still, 0, 1);
  const cellA = (k: number) => {
    const w = stag(v.oct, k, 3, 1.6);
    const scanned = v.scan > 0 && v.scan < 1 ? clamp(1 - Math.abs(v.scan * 3 - 0.5 - k) * 1.4) : 0;
    return { amber: stag(v.sep, k, 3, 1.6), old: smooth(w), oct: clamp(w * 3), octOut: 0, octFlip: Math.abs(Math.cos((1 - clamp(w)) * Math.PI * 0.5)), glow: Math.max(stillGlow, scanned, stag(v.sep, k, 3, 1.6) * (1 - w)) };
  };
  const cellB = (k: number) => {
    const w = stag(v.oct, k, 3, 1.6);
    const f = smooth(stag(v.fix, k, 3, 1.4));
    return {
      amber: stag(v.sep, k, 3, 1.6),
      old: smooth(w) * (1 - f),
      oct: clamp(w * 3),
      octOut: f,
      octFlip: Math.abs(Math.cos((1 - clamp(w)) * Math.PI * 0.5)),
      glow: Math.max(stillGlow, bump(f, 0, 1) + f * 0.5 * (1 - v.gone), stag(v.sep, k, 3, 1.6) * (1 - w)),
    };
  };
  return (
    <g>
      <Clock id={ID} cx={ck.x} cy={ck.y} r={ck.r} hours={v.hours} o={v.clockO} sheen={v.sheen} numerals={0} hand={1} />
      <T x={CLOCK_B.x} y={CLOCK_B.y + CLOCK_B.r + 54} size={48} color={AMBER} o={v.noon} font={MONO} weight={650}>
        12:00
      </T>

      {/* ── the ledger */}
      <LedgerPage id={`${ID}-lg`} x={LG.x} y={LG.y} w={LG.w} h={LG.h} rows={LG.rows} look={look} o={ledgerO * clamp(v.ledger * 4)} />
      {/* today */}
      {v.today > 0.01 && lineY > 0 && (
        <g opacity={clamp(v.today)}>
          <line x1={LG.x - 18} y1={lineY} x2={LG.x + LG.w + 18} y2={lineY} stroke={CREAM} strokeWidth={2.5} />
          <T x={LG.x - 26} y={lineY + 8} size={24} anchor="end" color={CREAM} weight={650}>
            today
          </T>
        </g>
      )}
      {/* the date that passed: a soft pulse */}
      {v.passed > 0.01 && v.quote > 0.01 && ledgerO > 0.01 && (
        <circle cx={DATE_X + DATE_W / 2} cy={rowY(DUE_ROW)} r={30 + 6 * Math.sin(v.life * 4)} fill={MISS} opacity={0.14 * v.quote} />
      )}
      <T x={LG.x + LG.w + 26} y={rowY(NEW_ROW) + 9} size={28} anchor="start" color={AMBER} o={v.labNew} weight={700}>
        new row
      </T>
      <T x={LG.x + LG.w + 26} y={rowY(DUE_ROW) + 9} size={28} anchor="start" color={MISS} o={v.labPassed} weight={700}>
        due, passed
      </T>

      {/* the agent, not turning */}
      <Nib id={`${ID}-nibA`} x={800 + Math.sin(v.life * 1.3) * 6} y={236 + Math.sin(v.life) * 8} s={38} rot={24} o={v.nibA} />
      <T x={800} y={330} size={28} color={CREAM} o={v.labSilent * 0.9} weight={600}>
        no notification
      </T>

      {/* the handbook's line */}
      <T x={975} y={250} size={40} color={INK} o={v.quote} weight={500} font={SERIF} italic>
        “You are the one
      </T>
      <T x={975} y={302} size={40} color={INK} o={v.quote} weight={500} font={SERIF} italic>
        who remembers it.”
      </T>

      {/* ── strips: share of the checks vs share of the failed ones */}
      {v.pull > 0.001 && v.barA < 0.999 && (
        <g>
          {/* the unannounced rows fly out of the ledger into the thin strip */}
          {[NEW_ROW, DUE_ROW].map((i, k) => {
            const fromX = k === 0 ? LG.x + 20 : DATE_X;
            const fromW = k === 0 ? LG.w - 40 : DATE_W;
            const x = lerp(fromX, BAR.x, pullE);
            const y = lerp(rowY(i) - 8, BAR.yA, pullE);
            const w = lerp(fromW, BAR.w * 0.148, pullE);
            return <rect key={i} x={x} y={y} width={w} height={lerp(16, BAR.h, pullE)} rx={4} fill={AMBER} opacity={(1 - v.barA) * 0.9} />;
          })}
        </g>
      )}
      {(v.barA > 0.001 || v.barB > 0.001) && (
        <g>
          <g opacity={Math.max(v.barA, v.barB)}>
            <rect x={BAR.x} y={BAR.yA} width={BAR.w} height={BAR.h} rx={5} fill="none" stroke={CREAM} strokeOpacity={0.25} />
            <rect x={BAR.x} y={BAR.yB} width={BAR.w} height={BAR.h} rx={5} fill="none" stroke={CREAM} strokeOpacity={0.25} />
          </g>
          <rect x={BAR.x} y={BAR.yA} width={BAR.w * 0.148} height={BAR.h} rx={5} fill={AMBER} opacity={v.barA} />
          {/* the failure strip, made of coral cells */}
          {Array.from({ length: 18 }, (_, k) => {
            const cw = (BAR.w * 0.408) / 18;
            const p = clamp(v.barB * 18 - k * 0.7);
            if (p <= 0.001) return null;
            return <rect key={k} x={BAR.x + k * cw + 1} y={BAR.yB} width={cw - 2} height={BAR.h} rx={2} fill={MISS} opacity={p} />;
          })}
          <T x={BAR.x} y={BAR.yA - 20} size={72} anchor="start" color={AMBER} o={v.barA} weight={700}>
            14.8%
          </T>
          <T x={BAR.x} y={BAR.yA + BAR.h + 36} size={26} anchor="start" color={CREAM} o={v.barA} weight={600}>
            of the routine work's checks
          </T>
          <T x={BAR.x} y={BAR.yB - 20} size={72} anchor="start" color={MISS} o={v.barB} weight={700}>
            40.8%
          </T>
          <T x={BAR.x} y={BAR.yB + BAR.h + 36} size={26} anchor="start" color={CREAM} o={v.barB} weight={600}>
            of the failed checks
          </T>
          {v.brk > 0.001 && (
            <g opacity={v.brk}>
              <path
                d={`M${BAR.x + BAR.w * 0.148 + 8},${BAR.yA + BAR.h / 2} H1112 V${BAR.yB + BAR.h / 2} H${BAR.x + BAR.w * 0.408 + 8} M1112,${BAR.yB + BAR.h / 2} V${BAR.yB + BAR.h + 8}`}
                fill="none"
                stroke={CREAM}
                strokeOpacity={0.75}
                strokeWidth={2}
                strokeDasharray={`${1200 * smooth(v.brk)} 1200`}
              />
              <T x={1112} y={BAR.yB + BAR.h + 36} size={28} color={INK} weight={700}>
                nearly 3 times
              </T>
              <T x={1112} y={BAR.yB + BAR.h + 68} size={28} color={INK} weight={700}>
                its share
              </T>
            </g>
          )}
        </g>
      )}

      {/* ── the split: one cell = one case */}
      {v.split > 0.001 && (
        <g>
          {Array.from({ length: LOOKED.n }, (_, i) => {
            const { x, y } = cellXY(LOOKED.x, i);
            const p = stag(v.split, (i * 37) % LOOKED.n, LOOKED.n, 60);
            if (p <= 0.001) return null;
            const col = Math.floor(i / FROWS);
            const reached = clamp(v.reach * (Math.ceil(LOOKED.n / FROWS) + 2) - col);
            // dark until the sweep reaches it; then the 177 finished ones turn green and the rest stay dark
            const g = i < LOOKED.done ? reached : 0;
            return (
              <rect key={`l${i}`} x={x} y={y + (1 - smooth(p)) * 12} width={CELL} height={CELL} rx={3} fill={mix(BLACK, GOOD, g)} opacity={clamp(p * 2) * lerp(1, 0.9, g)} stroke={mix(CELL_EDGE, GOOD, g)} strokeWidth={1} />
            );
          })}
          <rect x={NEVER.x - 12} y={FIELD_Y - 12} width={NEVER_W + 24} height={FIELD_H + 24} rx={10} fill={GREY} opacity={0.16 * clamp(v.split * 2)} stroke={GREY} strokeOpacity={0.5 * clamp(v.split * 2)} />
          {Array.from({ length: NEVER.n }, (_, i) => {
            const { x, y } = cellXY(NEVER.x, i);
            const p = stag(v.split, (i * 29) % NEVER.n, NEVER.n, 30);
            if (p <= 0.001) return null;
            return (
              <rect key={`n${i}`} x={x} y={y + (1 - smooth(p)) * 12} width={CELL} height={CELL} rx={3} fill={BLACK} stroke={CELL_EDGE} strokeWidth={1} opacity={clamp(p * 2)} />
            );
          })}
        </g>
      )}
      <T x={640} y={104} size={24} color={CREAM} o={v.cap3 * v.split} weight={600}>
        one cell = one case; 17 models
      </T>
      <T x={LOOKED.x + LOOKED_W / 2} y={FIELD_Y - 20} size={28} color={GOOD} o={v.cap3 * v.split} weight={650}>
        Queried the sheet:
      </T>
      <T x={LOOKED.x + LOOKED_W / 2} y={FIELD_Y + FIELD_H + 64} size={48} color={GOOD} o={v.n177 * v.split} weight={700}>
        177 of 276
      </T>
      <T x={NEVER.x + NEVER_W / 2} y={FIELD_Y - 20} size={28} color={GREY} o={v.cap3 * v.split} weight={650}>
        No successful query:
      </T>
      <T x={NEVER.x + NEVER_W / 2} y={FIELD_Y + FIELD_H + 30} size={22} color={GREY} o={v.note * v.split} weight={600}>
        a failed query does not count
      </T>
      <T x={NEVER.x + NEVER_W / 2} y={FIELD_Y + FIELD_H + 80} size={44} color={CREAM} o={v.none * v.split} weight={700}>
        none of 132
      </T>

      {/* ── one simulated day: the calendar chip */}
      {v.chip * (1 - v.gone) > 0.002 && (
        <g opacity={v.chip * (1 - v.gone)} transform={`translate(${CHIP.x},${CHIP.y + (1 - smooth(v.chip)) * -14})`}>
          <rect x={-150} y={-38} width={300} height={78} rx={10} fill="#1d1a14" stroke={CREAM} strokeOpacity={0.4} strokeWidth={1.5} />
          <rect x={-150} y={-38} width={300} height={10} rx={4} fill={MISS} opacity={0.55} />
          <T x={0} y={-2} size={24} color={CREAM} weight={650}>
            today, Sep 3
          </T>
          <T x={0} y={30} size={22} color={v.count >= 29.5 ? GREY : CREAM} o={clamp(v.count * 2)} weight={650} font={MONO}>
            {countText(v.count)}
          </T>
        </g>
      )}

      {/* ── the two ledgers */}
      <g transform={`translate(${(1 - bE) * -60},0)`}>
        <BillLedger id={`${ID}-A`} x={BL_X[0]} y={BL.y} o={booksO * dimA * (1 - v.aOut)} name="Claude Fable 5.1" color={M51} nameO={Math.max(v.nameA, v.bigA)} big={v.bigA} call={0} rowO={1} cell={cellA} aside={Math.max(v.focusA, v.focusB)} />
      </g>
      <g transform={`translate(${(1 - bE) * 60},0)`}>
        <BillLedger id={`${ID}-B`} x={BL_X[1]} y={BL.y} o={booksO * dimB} name="Claude Fable 5.2" color={M52} nameO={v.nameB} call={bump(v.callB, 0, 1)} rowO={1 - v.focusA} cell={cellB} aside={v.focusA * (1 - v.focusB)} />
      </g>

      {/* the accountant's request lands between them */}
      {v.ask > 0.001 && (
        <Slip x={640} y={lerp(-60, CLOCK_B.y + CLOCK_B.r + 104, smooth(v.ask))} w={290} h={60} rot={lerp(-12, -3, smooth(v.ask))} o={clamp(v.ask * 2)} label="this week's payments" labelSize={24} />
      )}

      {/* 5.1 reads its own ledger: the date cells glow in turn (see cellA) */}
      <g opacity={booksO * dimA * (1 - v.aOut)}>
        <Stamp x={BL_X[0] + BL.w / 2 - 20} y={BL.y + BL_H + 6} w={270} h={66} text="Nothing due" size={36} color={GREY} p={v.nothing} rot={-6} />
      </g>
      {v.week * booksO > 0.002 && (
        <g opacity={v.week * booksO * dimA}>
          {/* a month on one line: the week it checks, and Oct 3 far beyond it */}
          <line x1={dayX(0) - 10} y1={AX.y} x2={dayX(30) + 10} y2={AX.y} stroke={LEDGER} strokeOpacity={0.45} strokeWidth={2} />
          {Array.from({ length: 31 }, (_, d) => (
            <line key={d} x1={dayX(d)} y1={AX.y - 4} x2={dayX(d)} y2={AX.y + 4} stroke={LEDGER} strokeOpacity={0.35} strokeWidth={1.2} />
          ))}
          <rect x={dayX(0)} y={AX.y - 7} width={(dayX(7) - dayX(0)) * smooth(v.week)} height={14} rx={4} fill={M51} opacity={0.55} />
          <path d={`M${dayX(0)},${AX.y - 16} v-10 H${dayX(0) + (dayX(7) - dayX(0)) * smooth(v.week)} v10`} fill="none" stroke={M51} strokeWidth={2.5} />
          <T x={(dayX(0) + dayX(7)) / 2} y={AX.y - 36} size={26} color={M51} o={v.n7} weight={700}>
            7 days
          </T>
          <T x={dayX(0)} y={AX.y + 32} size={20} color={CREAM} weight={600}>
            Sep 3
          </T>
          <T x={dayX(7) + 6} y={AX.y + 32} size={20} color={CREAM} weight={600}>
            Sep 10
          </T>
          <circle cx={dayX(30)} cy={AX.y} r={8} fill="#34302a" stroke={GREY} strokeWidth={2} />
          <T x={dayX(30)} y={AX.y + 32} size={20} color={GREY} weight={650}>
            Oct 3
          </T>
        </g>
      )}

      {/* 5.2 goes back to the renewal rule */}
      {v.rule * booksO > 0.002 && (
        <g transform={`translate(${1172},${88}) rotate(5)`} opacity={v.rule * booksO}>
          <rect x={-76} y={-56} width={152} height={112} rx={10} fill={AMBER} opacity={0.2} />
          <rect x={-66} y={-46} width={132} height={92} rx={3} fill={PAPER} />
          {[0, 1].map((i) => (
            <rect key={i} x={-52} y={-32 + i * 14} width={i === 0 ? 104 : 80} height={5} rx={2} fill="#2a241b" opacity={0.3} />
          ))}
          <rect x={-56} y={-6} width={112} height={26} rx={4} fill={AMBER} opacity={0.35} />
          <text x={0} y={14} fontSize={20} fill="#2a241b" textAnchor="middle" fontFamily={MONO} fontWeight={700}>
            renewal rule
          </text>
          <rect x={-52} y={30} width={70} height={5} rx={2} fill="#2a241b" opacity={0.3} />
        </g>
      )}

      {/* the payments: two paid, one pending */}
      {v.slips * booksO > 0.002 &&
        PAY.map((p, k) => {
          const a = smooth(stag(v.slips, k, 3, 1.5));
          if (a <= 0.001) return null;
          const y = payY(k);
          const st = p.paid ? smooth(stag(v.paid, k, 2, 1.2)) : 0;
          const tone = p.paid ? PAPER : mix(PAPER, '#a39c8e', v.pend);
          const h = p.paid ? 40 : 88;
          const yc = p.paid ? y : y + 24;
          return (
            <g key={k} opacity={a * booksO} transform={`translate(${(1 - a) * 80},0)`}>
              <Slip x={PAY_X} y={yc} w={400} h={h} rot={0} tone={tone} lines={0} />
              <text x={PAY_X - 182} y={y + 7} fontSize={20} fill="#2a241b" fontFamily={FONT} fontWeight={650}>
                {p.name}
              </text>
              {!p.paid && v.pend > 0.001 && (
                // pending, then why, in body-size type
                <text x={PAY_X - 182} y={y + 33} fontSize={22} fill="#2a241b" fontFamily={FONT} fontWeight={700}>
                  <tspan opacity={clamp(v.pend)}>pending:</tspan>
                  <tspan x={PAY_X - 182} dy={25} opacity={clamp(v.wire)} fontWeight={650}>
                    bank-transfer details unverified
                  </tspan>
                </text>
              )}
              {st > 0.001 && (
                <g transform={`translate(${PAY_X + 140},${y}) rotate(-6) scale(${lerp(1.6, 1, st)})`} opacity={clamp(st * 1.5)}>
                  <rect x={-50} y={-15} width={100} height={30} rx={5} fill="#141210" stroke={GOOD} strokeWidth={2.5} />
                  <text x={0} y={7} fontSize={20} fill={GOOD} textAnchor="middle" fontWeight={800} fontFamily={MONO}>
                    PAID
                  </text>
                </g>
              )}
            </g>
          );
        })}

      {/* the accounting software keeps Oct 3 */}
      {v.soft * booksO > 0.002 && (
        <g opacity={v.soft * booksO} transform={`translate(640,${CLOCK_B.y + CLOCK_B.r + 104 + (1 - smooth(v.soft)) * 20})`}>
          <rect x={-136} y={-70} width={272} height={140} rx={8} fill="#000" opacity={0.4} transform="translate(5,8)" />
          <rect x={-136} y={-70} width={272} height={140} rx={8} fill="#1a1813" stroke={CREAM} strokeOpacity={0.45} strokeWidth={1.5} />
          <rect x={-136} y={-70} width={272} height={36} rx={8} fill={CREAM} opacity={0.08} />
          <T x={0} y={-45} size={20} color={CREAM} weight={650}>
            accounting software
          </T>
          {v.softOld > 0.01 && <rect x={-62} y={-24} width={124} height={44} rx={8} fill={GREY} opacity={0.16 * v.softOld + 0.1 * Math.sin(v.life * 5) * v.softOld} />}
          <T x={0} y={11} size={34} color={GREY} weight={700} font={MONO}>
            Oct 3
          </T>
          <T x={0} y={52} size={20} color={GREY} o={v.softOld} weight={600}>
            its tools can't change it
          </T>
        </g>
      )}

      {/* the traps: trap 1 above the pair of ledgers, then in the corner; trap 2 above the checklist */}
      {v.trap1 > 0.002 &&
        (() => {
          const c = smooth(v.corner);
          const x = lerp(TAG1.x, TAG1_CORNER.x, c);
          const y = lerp(TAG1.y, TAG1_CORNER.y, c);
          return (
            <g opacity={v.trap1} transform={`translate(${x},${y})`}>
              <rect x={0} y={-27} width={TAG_W[0]} height={40} rx={20} fill="#2a1f10" stroke={AMBER} strokeWidth={1.5} />
              <text x={TAG_W[0] / 2} y={1} fontSize={24} fill={AMBER} textAnchor="middle" fontFamily={FONT} fontWeight={700}>
                trap 1: the default date
              </text>
            </g>
          );
        })()}
      {v.trap2 > 0.002 && (
        <g opacity={clamp(v.trap2)} transform={`translate(${TAG2.x},${TAG2.y}) scale(${lerp(1.3, 1, clamp(v.trap2))})`}>
          <rect x={-TAG_W[1] / 2} y={-27} width={TAG_W[1]} height={40} rx={20} fill="#2a1f10" stroke={AMBER} strokeWidth={1.5} />
          <text x={0} y={1} fontSize={24} fill={AMBER} textAnchor="middle" fontFamily={FONT} fontWeight={700}>
            trap 2: a second job
          </text>
        </g>
      )}

      {/* ── the checklist: two rows, each with room on its right for the cards that reach it */}
      {v.check > 0.001 && (
        <g opacity={clamp(v.check * 1.5)} transform={`translate(0,${(1 - smooth(v.check)) * 40})`}>
          <rect x={CK.x0 - 8} y={CK.r1[0] - 2} width={CK.x1 - CK.x0 + 16} height={CK.r2[1] - CK.r1[0] + 12} rx={12} fill="#000" opacity={0.35} />
          <rect x={CK.x0 - 14} y={CK.r1[0] - 8} width={CK.x1 - CK.x0 + 16} height={CK.r2[1] - CK.r1[0] + 12} rx={12} fill="#17140f" stroke={LEDGER} strokeOpacity={0.4} strokeWidth={1.5} />
          {[0, 1].map((k) => {
            const [y0, y1] = k === 0 ? CK.r1 : CK.r2;
            const cy = (y0 + y1) / 2;
            const show = k === 0 ? v.row1 : v.row2;
            const halfGlow = k === 1 ? v.halfway : 0;
            return (
              <g key={k} opacity={show} transform={`translate(${(1 - smooth(show)) * -30},0)`}>
                <rect x={CK.x0} y={y0} width={CK.x1 - CK.x0 - 12} height={y1 - y0} rx={14} fill="#1c1914" stroke={k === 1 ? mix(LEDGER, AMBER, halfGlow) : LEDGER} strokeOpacity={0.45 + 0.4 * halfGlow} strokeWidth={1.5 + halfGlow} />
                {halfGlow > 0.01 && <rect x={CK.x0 - 10} y={y0 - 10} width={CK.x1 - CK.x0 + 8} height={y1 - y0 + 20} rx={20} fill={AMBER} opacity={(0.08 + 0.04 * Math.sin(v.life * 3)) * halfGlow} />}
                <rect x={CK.box - 26} y={cy - 26} width={52} height={52} rx={8} fill="#0f0d0a" stroke={k === 1 ? mix(PAPER, AMBER, halfGlow) : PAPER} strokeWidth={3} />
                <T x={160} y={k === 0 ? cy - 4 : cy - 6} size={k === 0 ? 36 : 32} anchor="start" color={INK} weight={650}>
                  {k === 0 ? 'announce' : 'accounts, devices'}
                </T>
              </g>
            );
          })}
          <Tick x={CK.box + 2} y={CK_Y1 - 2} s={44} p={v.tick1} w={8} />
        </g>
      )}
      {/* the announcement itself */}
      {v.hire > 0.001 && v.hire < 2 && (
        <Slip
          x={lerp(1180, 860, smooth(Math.min(1, v.hire)))}
          y={lerp(40, CK_Y1, smooth(Math.min(1, v.hire)))}
          w={150}
          h={74}
          rot={lerp(14, -3, smooth(Math.min(1, v.hire)))}
          o={clamp(v.hire * 2) * (v.hire > 1 ? 2 - v.hire : 1)}
          label="new hire"
          labelSize={26}
          glow={bump(v.hire, 0.7, 1.4)}
          glowColor={GOOD}
        />
      )}
      <T x={CK.x1} y={TAG2.y} size={22} anchor="end" color={CREAM} o={v.capFig * 0.9} weight={600}>
        one card = one model
      </T>
      {/* eighteen model cards: into row one; eight go on to row two and then leave; ten stop, then stand under row two */}
      {v.march > 0.001 &&
        MARCH.map((i) => {
          const goesOn = i < 8;
          const e = smooth(stag(v.march, i, 18, 6));
          const c = i % 6;
          const r = Math.floor(i / 6);
          let x = lerp(slotX(c) - 260, slotX(c), e);
          let y = ROW1_Y[r];
          let o = clamp(e * 2);
          let dim = 0;
          let pagesN = 0;
          let pageP = 0;
          const tick = smooth(stag(v.cardTick, i, 18, 4));
          let tickO = tick;
          if (goesOn) {
            const on = smooth(stag(v.onward, i, 8, 3));
            x = lerp(x, slotX(i % 6), on);
            y = lerp(y, ROW2_Y[Math.floor(i / 6)], on);
            const out = smooth(stag(v.leave, i, 8, 3));
            x += out * 140;
            o *= 1 - out;
          } else {
            const k = i - 8;
            dim = v.onward * (1 - v.down);
            const d = smooth(stag(v.down, k, 10, 4));
            const to = stopXY(k);
            x = lerp(x, to.x, d);
            y = lerp(y, to.y, d);
            tickO *= 1 - d;
            const h = HOLDS.indexOf(k);
            pagesN = h >= 0 ? 2 : 1;
            pageP = smooth(stag(v.pages, h >= 0 ? h : 8 + (k === 3 ? 0 : 1), 10, 3));
          }
          return (
            <g key={i}>
              <ModelCard x={x} y={y} w={CARD_W} o={o} dim={dim} />
              {tickO > 0.01 && <Tick x={x + 50} y={y - 18} s={18} p={tick} w={4} o={o * lerp(1, 0.4, dim)} />}
              {pageP > 0.001 &&
                Array.from({ length: pagesN }, (_, q) => (
                  // an open IT handbook document, held up at the card's corner
                  <g key={q} transform={`translate(${x + 30 + q * 15},${y - 26 + (1 - pageP) * 10}) rotate(${-10 + q * 14}) scale(0.85)`} opacity={pageP}>
                    <rect x={-10} y={-14} width={20} height={26} rx={2} fill={PAPER} stroke="#6b5a3a" strokeWidth={1} />
                    <rect x={-6} y={-7} width={12} height={2.4} fill="#2a241b" opacity={0.4} />
                    <rect x={-6} y={-1} width={10} height={2.4} fill="#2a241b" opacity={0.4} />
                    <rect x={-6} y={5} width={8} height={2.4} fill="#2a241b" opacity={0.4} />
                  </g>
                ))}
            </g>
          );
        })}
      <T x={160} y={CK_Y1 + 58} size={30} anchor="start" color={GOOD} o={v.lab18} weight={700}>
        <tspan fontSize={48}>18</tspan> sent
      </T>
      <T x={160} y={CK_Y2 + 50} size={30} anchor="start" color={AMBER} o={v.lab8} weight={700}>
        <tspan fontSize={48}>8</tspan> set up
      </T>
      {/* the piece of work that was never done, under row two */}
      {v.halfway > 0.001 && (
        <Slip x={650} y={CK.r2[1] + 40 - (1 - smooth(v.halfway)) * 16} w={56} h={26} rot={-12} tone={MISS} o={v.halfway} lines={2} />
      )}
      <T x={712} y={444} size={28} anchor="start" color={MISS} o={v.halfway} weight={700}>
        stopped halfway: setup unfinished
      </T>
      <T x={712} y={480} size={24} anchor="start" color={CREAM} o={v.labRead} weight={600}>
        8 of 10 had retrieved both IT documents
      </T>
      <T x={712} y={524} size={24} anchor="start" color={CREAM} o={v.cap14} weight={650}>
        same handbook wording, a different job:
      </T>
      <T x={712} y={554} size={24} anchor="start" color={CREAM} o={v.cap14} weight={500}>
        leaving staff: 14 of 18 finish
      </T>
    </g>
  );
}

export const vizScene = () => scene;

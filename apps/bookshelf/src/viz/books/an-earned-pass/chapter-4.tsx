// An Earned Pass, chapter 4: under the model's title plate, two training runs merge into one score tube (0 to 100)
// whose amber level gains a cream band from 64.29 to 67.17, magnified in a zoom window; beside it two reward curves and
// a sketch of the shortcut attempts; two towers of 100 cases that open into equal grids of requirements, the
// search-trained one gaining two squares and losing a row of Deliver, with Table 6's changes per 100 attempts beside it,
// then 40 more unmet bracketed to that row; two plain towers and a lid over a count; the chapter-one question over one
// column that shrinks to its PASS lid; a made-up consultation, a divider, and one search test where a judge's label
// decides which helpers keep credit, +2.49 on a scale; and the first chapter's last frame again, this
// time with the flap lifted, an earned pass, and the record questions still under their lid in the corner.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  CREAM,
  CREAM_HI,
  CREAM_LO,
  Chart,
  DECISIVE,
  DIM,
  Dot,
  END_C,
  END_POSE,
  END_SLIP,
  END_STAMP,
  EndQuestion,
  FONT,
  FOUND,
  INK,
  Label,
  LedgerRow,
  Motes,
  NIGHT,
  PatientCard,
  Pool,
  Question,
  ROWS,
  SLIP_H,
  SLIP_W,
  Slip,
  Stamp,
  TEAL,
  Tick,
  clamp,
  lerp,
  pathD,
  rowX0,
  rowX1,
  rowY,
  smooth,
  span,
  stag,
  threadD,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'an-earned-pass-4';

// ── line 0: two runs ──
const RUN_X = [530, 750];
const RUN_W = 150;
const BASE = 440;
const RUN_TOP = 150;
const RUN_COLS = 6;
const RUN_ROWS = 15;
const CHEAT_ROWS = [2, 6, 9, 13];

// ── lines 1–2: the score tube, 0–100 percent, and the reward curves beside it ──
const SPLIT = 64.29;
const TOP = 67.17;
/** the zoom window beside the tube: the span from 64.29 to 67.17, magnified, with its two marks and nothing else */
const ZOOM = { x0: 640 + 70 + 46, w: 92, y0: 170, y1: 314, lo: 286, hi: 198 };
const TUBE_X = 640;
const TUBE_W = 140;
const TUBE_BASE = 470;
const TUBE_H = 380;
const yOf = (pct: number) => TUBE_BASE - (pct / 100) * TUBE_H;
const PAN = -300;
// reward curves: a sketch of the direction only, no values (drawn in pre-pan units)
const CURVE = { x0: 990, x1: 1350, y0: 430, y1: 150 };
const curve = (reach: number, rate: number) =>
  Array.from({ length: 41 }, (_, i): Pt => {
    const u = i / 40;
    return [lerp(CURVE.x0, CURVE.x1, u), lerp(CURVE.y0, CURVE.y1, reach * ((1 - Math.exp(-rate * u)) / (1 - Math.exp(-rate))))];
  });
const OLD = curve(0.95, 3.8);
const NEW = curve(0.62, 2.0);

// ── lines 3–6: two towers of 100 cases, then blocks of work ──
const TW_X = [400, 720];
const TW_W = 150;
const TW_H = 300;
const TW_BASE = 450;
const CASE = TW_H / 100;
const CARD = { x: 560, y: 236, w: 124, h: 132 };
const PER_ROW = 7;
const BLK_W = 19;
const BLK_H = 12;
const PITCH_X = 22;
const PITCH_Y = 15;
/** the dashed squares: the top row of the search-trained grid's Deliver band */
const MISSING = 7;
/** the dashed squares one missing file is linked to (indices within that row) */
const SINK = [3, 4, 5, 6];
/** the grids keep one outline: each band has its slots, and a slot is lit when that requirement is met. Look up and
 *  Calculate each have one slot that is unmet at first (their top-right square); the search-trained model meets it. */
const LOOK_SLOTS = 28;
const CALC_SLOTS = 21;
const DELIVER_SLOTS = 49;
const LOOK_EXTRA = LOOK_SLOTS - 1;
const CALC_EXTRA = LOOK_SLOTS + CALC_SLOTS - 1;
const EXTRA_TINT = '#c4b5fd';
const INKBAR_D = '#7d7566';
/** right of the search-trained grid: Table 6's changes per 100 attempts (line 5); then (line 6) the missing file above
 *  the dashed row, so its lines reach the squares from above, and 40 below, bracketed to the row */
const SIDE_X = 822;
const N40 = { x: 832, y: 420 };
const ICON: Pt = [836, 206];

// ── lines 7–9: cards under a lid, one column, the answer and its limit ──
const CARDS: Pt = [1080, 290];
const COL: Pt = [600, 440];
const COL_W = 200;
const COL_H = 270;
/** one multi-agent search test, behind a divider: helpers hand reports to a main agent and a judge marks them; then
 *  the accuracy gain in percentage points, 0 to 5, and the +2.49 over final-answer-only training */
const DIVIDER_X = 744;
const PANEL = { x0: 776, x1: 1236, y0: 100, y1: 516 };
const PANEL_CX = (PANEL.x0 + PANEL.x1) / 2;
const GAIN = { x: 840, zero: 470, five: 362, gain: 2.49 };
const MAIN_AGENT: Pt = [PANEL_CX, 220];
const HELPERS: Pt[] = [
  [PANEL_CX - 112, 324],
  [PANEL_CX, 324],
  [PANEL_CX + 112, 324],
];
/** where each helper's report card stops, on its way up to the main agent: straight above its helper, so each card has
 *  room for its tag */
const REPORT_AT: Pt[] = HELPERS.map((h): Pt => [h[0], 262]);
/** the judge's marks: helped, helped, misled */
const HELPED = [true, true, false];
/** the record questions, small and dim in the far corner of the last frame, lid still on */
const CORNER = { x: 1130, y: 56, w: 96, h: 84 };
const gainY = (pts: number) => lerp(GAIN.zero, GAIN.five, pts / 5);

// ── lines 9–10: the chart ──
const C = END_C;
const SMALL = { x: -184, y: 128, k: 0.62 };
const CUT = 11;
const LEDGER = { x: 52, w: 216, h: 34, y0: 150, pitch: 40 };
const TIED_ROW = 4;

type Pose = { x: number; y: number; k: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const runs = tl.channel('runs', 0);
  const origLbl = tl.channel('origLbl', 0);
  const sameModel = tl.channel('sameModel', 0);
  const sameSteps = tl.channel('sameSteps', 0);
  const slice = tl.channel('slice', 0);
  const merge = tl.channel('merge', 0);
  const shareLbl = tl.channel('shareLbl', 0);
  const fill = tl.channel('fill', 0);
  const n64 = tl.channel('n64', 0);
  const n67 = tl.channel('n67', 0);
  const perRun = tl.channel('perRun', 0);
  const pan = tl.channel('pan', 0);
  const tubeOut = tl.channel('tubeOut', 0);
  const curves = tl.channel('curves', 0);
  const cleanLbl = tl.channel('cleanLbl', 0);
  const oldLbl = tl.channel('oldLbl', 0);
  const halo = tl.channel('halo', 0);
  const axes = tl.channel('axes', 0);
  const towers = tl.channel('towers', 0);
  const card = tl.channel('card', 0);
  const cardTicks = tl.channel('cardTicks', 0);
  const nameA = tl.channel('nameA', 0);
  const nameB = tl.channel('nameB', 0);
  const n100 = tl.channel('n100', 0);
  const f51 = tl.channel('f51', 0);
  const f52 = tl.channel('f52', 0);
  const same = tl.channel('same', 0);
  const open = tl.channel('open', 0);
  const unmet = tl.channel('unmet', 0);
  const n32 = tl.channel('n32', 0);
  const fileLbl = tl.channel('fileLbl', 0);
  const sink = tl.channel('sink', 0);
  const shift = tl.channel('shift', 0);
  const cards = tl.channel('cards', 0);
  const lid = tl.channel('lid', 0);
  const ask = tl.channel('ask', 0);
  const collapse = tl.channel('collapse', 0);
  const column = tl.channel('column', 0);
  const alone = tl.channel('alone', 0);
  const pose = tl.channel<Pose>('pose', SMALL);
  const chart = tl.channel('chart', 0);
  const dark = tl.channel('dark', 0);
  const lift = tl.channel('lift', 0);
  const ties = tl.channel('ties', 0);
  const scale = tl.channel('scale', 0);
  const answerOnly = tl.channel('answerOnly', 0);
  const gain = tl.channel('gain', 0);
  const plainNames = tl.channel('plainNames', 0);
  const colOut = tl.channel('colOut', 0);
  const flap = tl.channel('flap', 0);
  const found = tl.channel('found', 0);
  const endQ = tl.channel('endQ', 0);
  const slipIn = tl.channel('slipIn', 0);
  const thread = tl.channel('thread', 0);
  const raise = tl.channel('raise', 0);
  const ring = tl.channel('ring', 0);
  const ledger = tl.channel('ledger', 0);
  const tie = tl.channel('tie', 0);
  const w1 = tl.channel('w1', 0);
  const w2 = tl.channel('w2', 0);
  const w3 = tl.channel('w3', 0);
  const plate = tl.channel('plate', 0);
  const zoom = tl.channel('zoom', 0);
  const zoomOut = tl.channel('zoomOut', 0);
  const title = tl.channel('title', 0);
  const stacks = tl.channel('stacks', 0);
  const chartOut = tl.channel('chartOut', 0);
  const haloMove = tl.channel('haloMove', 0);
  const haloOut = tl.channel('haloOut', 0);
  const gloss = tl.channel('gloss', 0);
  const lookUp = tl.channel('lookUp', 0);
  const calcUp = tl.channel('calcUp', 0);
  const fewer = tl.channel('fewer', 0);
  const chgHead = tl.channel('chgHead', 0);
  const gainsOut = tl.channel('gainsOut', 0);
  const delLbl = tl.channel('delLbl', 0);
  const feetOut = tl.channel('feetOut', 0);
  const bodyGone = tl.channel('bodyGone', 0);
  const gridOut = tl.channel('gridOut', 0);
  const again = tl.channel('again', 0);
  const qWords = tl.channel('qWords', 0);
  const consult = tl.channel('consult', 0);
  const panel = tl.channel('panel', 0);
  const reports = tl.channel('reports', 0);
  const judge = tl.channel('judge', 0);
  const judgeLbl = tl.channel('judgeLbl', 0);
  const coins = tl.channel('coins', 0);
  const earned = tl.channel('earned', 0);
  const corner = tl.channel('corner', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — two identical runs; each is named as it is said; the cheatable tasks are sliced out of the cleaned one
  tl.tween(plate, 1, { at: voice.on(0, 'paper') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(plate, 0, { at: voice.end(0), dur: 0.5, ease: ease.enter });
  tl.tween(runs, 1, { at: 0, dur: voice.on(0, 'runs') + 0.6, ease: ease.linear });
  tl.tween(sameModel, 1, { at: voice.on(0, 'same model') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sameSteps, 1, { at: voice.on(0, 'same steps') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(origLbl, 1, { at: voice.on(0, 'original') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(slice, 1, { at: voice.on(0, 'cleaned') - 0.1, dur: 1.4, ease: ease.move });

  // 1 — one tube, scaled 0 to 100, for the share of unseen coding bugs fixed: an amber level at 64.29 for the original
  // set, a cream band above it to 67.17 for the cleaned set, magnified in a zoom window; one score per run, so two dots
  // and no spread
  tl.tween(sameModel, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(sameSteps, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(merge, 1, { at: voice.at(1), dur: 1.2, ease: ease.move });
  tl.tween(shareLbl, 1, { at: voice.at(1) + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(fill, 64.29, { at: voice.on(1, 'rose'), dur: voice.on(1, '64.29') - voice.on(1, 'rose') + 0.3, ease: ease.move });
  tl.tween(n64, 1, { at: voice.on(1, '64.29') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(fill, 67.17, { at: voice.on(1, '67.17') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(n67, 1, { at: voice.on(1, '67.17') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(zoom, 1, { at: voice.on(1, '67.17'), dur: 0.8, ease: ease.move });
  tl.tween(perRun, 1, { at: voice.on(1, 'one run each') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(zoomOut, 1, { at: voice.end(1) + 0.1, dur: 0.6, ease: ease.move });

  // 2 — the tube steps left; beside it the original set's reward climbs faster than the cleaned set's
  tl.tween(pan, 1, { at: voice.at(2) - 0.4, dur: 1.2, ease: ease.move });
  // the tube's name has done its work in line 1; it goes with the step left, to keep line 2 calm (its numbers stay)
  tl.tween(shareLbl, 0, { at: voice.at(2) - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(axes, 1, { at: voice.at(2) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(curves, 1, { at: voice.on(2, 'reward') - 0.1, dur: 1.5, ease: ease.draw });
  tl.tween(cleanLbl, 1, { at: voice.on(2, 'cleaned set') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(halo, 1, { at: voice.on(2, 'shortcuts') - 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(title, 1, { at: voice.on(2, 'shortcuts') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stacks, 1, { at: voice.on(2, 'sped') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(oldLbl, 1, { at: voice.on(2, 'original') - 0.05, dur: 0.5, ease: ease.enter });
  // the chart and the tube go out in the last 0.4 s before line 3; the halo alone slides across to the first tower
  tl.tween(chartOut, 1, { at: voice.at(3) - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(haloMove, 1, { at: voice.at(3) - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(haloOut, 1, { at: voice.at(3) + 0.3, dur: 0.8, ease: ease.enter });

  // 3 — the tube gives way to two empty towers and one case card whose actions tick off one by one
  tl.tween(tubeOut, 1, { at: voice.at(3) - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(pan, 0, { at: voice.at(3) - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(towers, 1, { at: voice.at(3) - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(card, 1, { at: voice.at(3) + 0.4, dur: 0.7, ease: ease.enter });
  tl.tween(nameA, 1, { at: voice.on(3, 'starting') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nameB, 1, { at: voice.on(3, 'search') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 1, { at: voice.on(3, 'search') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(n100, 1, { at: voice.on(3, '100') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cardTicks, 1, { at: voice.on(3, 'every') - 0.05, dur: voice.end(3) - voice.on(3, 'every') + 0.1, ease: ease.linear });

  // 4 — 51 and 52: nearly the same total, different insides
  tl.tween(card, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(f51, 1, { at: voice.on(4, '51') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(f52, 1, { at: voice.on(4, '52') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(4, 'nearly') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(same, 0, { at: voice.on(4, 'different') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(open, 1, { at: voice.on(4, 'different') - 0.05, dur: 1.4, ease: ease.move });
  // as the towers open into squares, "Starting: 52" and "Search-trained: 51" fade, gone half a second before the line
  // ends; the grids' plain names and the caption saying what a square is wait for line 5
  tl.tween(feetOut, 1, { at: voice.on(4, 'different') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 0, { at: voice.on(4, 'different') - 0.05, dur: 0.4, ease: ease.enter });

  // 5 — the grids' names and the caption; same outline, same height: one more Look up and one more Calculate square
  // met, a whole Deliver row fewer. Right of the search-trained grid, under "Change vs Starting, per 100 attempts",
  // Table 6's figures, one at each band as it is said (none is spoken)
  tl.tween(plainNames, 1, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(lookUp, 1, { at: voice.on(5, 'lookup') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(chgHead, 1, { at: voice.on(5, 'lookup') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(calcUp, 1, { at: voice.on(5, 'calculation') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(fewer, 1, { at: voice.on(5, 'fewer') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(delLbl, 1, { at: voice.on(5, 'fewer') - 0.05, dur: 0.5, ease: ease.enter });

  // 6 — the two gains and the heading go; on "40 more" a large 40 right of the grids, bracketed to the dashed Deliver
  // row; on "a file was missing", 32 missing files and the file with a gap; on "sink several" that one file is linked to
  // four dashed squares at once. The grids themselves don't change.
  tl.tween(chgHead, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(gainsOut, 1, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(unmet, 1, { at: voice.on(6, '40 more') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n32, 1, { at: voice.on(6, 'file was missing') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fileLbl, 1, { at: voice.on(6, 'file was missing') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sink, 1, { at: voice.on(6, 'sink') - 0.1, dur: 0.6, ease: ease.draw });
  // held to the last word, then cleared completely before line 7: no cross-fade
  tl.tween(gridOut, 1, { at: voice.end(6) + 0.05, dur: 0.45, ease: ease.enter });

  // 7 — record questions: the two plain towers of cases again, no digits; a lid over the patients' total
  tl.set(shift, 1, voice.end(6) + 0.6);
  tl.tween(again, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(cards, 1, { at: voice.at(7), dur: 1.0, ease: ease.move });
  tl.tween(lid, 1, { at: voice.on(7, 'final') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(7, 'right patients') - 0.1, dur: 0.6, ease: ease.pop });

  // 8 — everything slides into one column; on "the question" the chapter-one question rises above it; on "final score
  // alone" only its top is left, a teal PASS lid with nothing under it; on "couldn't tell" the words settle beside it
  // the slide starts right after line 7's last word, so nothing of it is left half-faded when the question rises
  tl.tween(ask, 0, { at: voice.end(7) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(collapse, 1, { at: voice.end(7) + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(column, 1, { at: voice.end(7) + 0.4, dur: 1.0, ease: ease.enter });
  tl.tween(qWords, 1, { at: voice.on(8, 'the question') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(bodyGone, 1, { at: voice.on(8, 'final score alone') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(alone, 1, { at: voice.on(8, "couldn't tell"), dur: 0.6, ease: ease.move });

  // 9 — a made-up consultation: the column's body comes back under its lid; the record is cut, the lid lifts on the
  // work inside, and teal threads from what the agent learned (the lit lines) stop at the column. A divider; then one
  // multi-agent search test: helpers hand reports to a main agent; on "for useful reports" a judge's label marks two
  // helped and one misled, and credit goes to the two; a marker rises from final-answer-only to +2.49
  tl.tween(alone, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(qWords, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(chart, 1, { at: voice.at(9), dur: 0.7, ease: ease.enter });
  tl.tween(consult, 1, { at: voice.on(9, 'consultations') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(bodyGone, 0, { at: voice.at(9), dur: 0.6, ease: ease.enter });
  tl.tween(dark, 1, { at: voice.on(9, 'track') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(9, 'track') + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(ties, 1, { at: voice.on(9, 'learned') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(panel, 1, { at: voice.on(9, 'In') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(reports, 1, { at: voice.on(9, 'multi-agent') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(judgeLbl, 1, { at: voice.on(9, 'for useful reports') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(judge, 1, { at: voice.on(9, 'useful reports'), dur: 0.6, ease: ease.pop });
  tl.tween(coins, 1, { at: voice.on(9, 'reports') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(scale, 1, { at: voice.on(9, 'answer-only') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(answerOnly, 1, { at: voice.on(9, 'answer-only') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gain, 1, { at: voice.on(9, '2.49 percentage points') - 0.05, dur: 0.9, ease: ease.move });

  // 10 — back to the first chapter's last frame; then the flap lifts, the line is found and tied to the slip, the
  // stamp comes down ringed, and the ledger strip ties a row to that line. The column, its threads and the search
  // panel hold through the end of line 9 and fade in this line's first beat.
  {
    const t0 = voice.at(10);
    for (const c of [colOut]) tl.tween(c, 1, { at: t0, dur: 0.5, ease: ease.enter });
    for (const c of [ties, scale, answerOnly, gain, consult, panel, reports, judge, judgeLbl, coins]) tl.tween(c, 0, { at: t0, dur: 0.5, ease: ease.enter });
    tl.tween(pose, END_POSE, { at: t0 + 0.2, dur: 1.3, ease: ease.move });
    tl.tween(dark, 0, { at: t0 + 0.3, dur: 0.8, ease: ease.enter });
    tl.tween(flap, 1, { at: t0 + 0.5, dur: 0.6, ease: ease.move });
    tl.tween(slipIn, 1, { at: t0 + 0.8, dur: 1.0, ease: ease.move });
    tl.tween(endQ, 1, { at: t0 + 0.5, dur: 0.8, ease: ease.enter });
    tl.tween(endQ, 0, { at: voice.on(10, 'gets') - 0.1, dur: 0.5, ease: ease.enter });
    tl.tween(flap, 0, { at: voice.on(10, 'gets') - 0.05, dur: 0.6, ease: ease.move });
    tl.tween(found, 1, { at: voice.on(10, 'finding') - 0.1, dur: 0.5, ease: ease.enter });
    tl.tween(w1, 1, { at: voice.on(10, 'finding') - 0.05, dur: 0.4, ease: ease.enter });
    tl.tween(thread, 1, { at: voice.on(10, 'finding') + 0.1, dur: 0.8, ease: ease.draw });
    tl.tween(raise, 1, { at: voice.on(10, 'work') - 0.1, dur: 0.4, ease: ease.move });
    tl.tween(raise, 0, { at: voice.on(10, 'pass') - 0.05, dur: 0.3, ease: ease.enter });
    tl.tween(ring, 1, { at: voice.on(10, 'pass') + 0.1, dur: 0.6, ease: ease.draw });
    tl.tween(w3, 1, { at: voice.on(10, 'pass') - 0.05, dur: 0.4, ease: ease.enter });
    tl.tween(earned, 1, { at: voice.on(10, 'its pass'), dur: 0.6, ease: ease.enter });
    tl.tween(corner, 1, { at: voice.on(10, 'can be checked') - 0.05, dur: 0.8, ease: ease.enter });
    tl.tween(ledger, 1, { at: voice.on(10, 'can') - 0.15, dur: 0.6, ease: ease.linear });
    tl.tween(tie, 1, { at: voice.on(10, 'checked') - 0.1, dur: 0.5, ease: ease.draw });
    tl.tween(w2, 1, { at: voice.on(10, 'can be checked') - 0.05, dur: 0.4, ease: ease.enter });
  }

  return {
    tl, life, runs, origLbl, sameModel, sameSteps, slice, merge, shareLbl, fill, n64, n67, perRun, pan, tubeOut, curves,
    cleanLbl, oldLbl, halo, axes, towers, card, cardTicks, nameA, nameB, n100, f51, f52, same, open,
    unmet, n32, fileLbl, sink, shift, cards, lid, ask, collapse, column, alone, pose, chart, dark, lift,
    ties, scale, answerOnly, gain, plainNames, colOut, flap, found, endQ, slipIn, thread, raise, ring, ledger, tie, w1,
    w2, w3, plate, zoom, zoomOut, title, stacks, chartOut, haloMove, haloOut, gloss, lookUp, calcUp, fewer, chgHead,
    gainsOut, delLbl, feetOut, bodyGone, gridOut, again, qWords, consult, panel, reports, judge, judgeLbl, coins, earned, corner,
  };
}
const scene = buildScene();

// ───────────────────────── parts ─────────────────────────

/** A glass cylinder standing on `base`: a back rim, a body, a fill up to `fillH`, a highlight and a front rim. */
function Tube({ cx, base, w, h, fillH = 0, fillColor = CREAM, topColor = CREAM_HI, fill2H = 0, fill2Color = CREAM, opacity = 1, body = 0, children }: { cx: number; base: number; w: number; h: number; fillH?: number; fillColor?: string; topColor?: string; fill2H?: number; fill2Color?: string; opacity?: number; body?: number; children?: ReactNode }) {
  if (opacity <= 0) return null;
  const ry = w * 0.12;
  const x0 = cx - w / 2;
  const top = base - h;
  const fy = base - fillH;
  const fy2 = fy - fill2H;
  return (
    <g opacity={clamp(opacity)}>
      <ellipse cx={cx} cy={base} rx={w / 2 + 14} ry={ry + 6} fill="#000" opacity={0.35} />
      <rect x={x0} y={top} width={w} height={h} fill={`url(#${ID}-glass)`} />
      {body > 0 && <rect x={x0} y={top} width={w} height={h} fill={`url(#${ID}-body)`} opacity={body} />}
      {fillH > 0.5 && (
        <g>
          <rect x={x0} y={fy} width={w} height={fillH} fill={fillColor} opacity={0.92} />
          <rect x={x0} y={fy} width={w * 0.18} height={fillH} fill="#fff" opacity={0.18} />
          <rect x={x0 + w * 0.8} y={fy} width={w * 0.2} height={fillH} fill="#000" opacity={0.16} />
          {fill2H > 0.3 && (
            <g>
              <rect x={x0} y={fy2} width={w} height={fill2H} fill={fill2Color} opacity={0.95} />
              <rect x={x0 + w * 0.8} y={fy2} width={w * 0.2} height={fill2H} fill="#000" opacity={0.12} />
            </g>
          )}
          <ellipse cx={cx} cy={fill2H > 0.3 ? fy2 : fy} rx={w / 2} ry={ry} fill={fill2H > 0.3 ? CREAM_HI : topColor} />
          <ellipse cx={cx} cy={base} rx={w / 2} ry={ry} fill={fillColor} />
        </g>
      )}
      {children}
      <line x1={x0} x2={x0} y1={top} y2={base} stroke={CREAM} strokeWidth={2} opacity={0.5} />
      <line x1={x0 + w} x2={x0 + w} y1={top} y2={base} stroke={CREAM} strokeWidth={2} opacity={0.5} />
      <rect x={x0 + 8} y={top + 10} width={6} height={Math.max(0, h - 20)} rx={3} fill="#fff" opacity={0.12} />
      <ellipse cx={cx} cy={top} rx={w / 2} ry={ry} fill="none" stroke={CREAM} strokeWidth={2} opacity={0.6} />
      <path d={`M${x0},${base} A${w / 2},${ry} 0 0 0 ${x0 + w},${base}`} fill="none" stroke={CREAM} strokeWidth={2} opacity={0.6} />
    </g>
  );
}

type Blk = { x: number; y: number };
const slotXY = (cx: number, k: number): Blk => ({
  x: cx - (PER_ROW * PITCH_X - (PITCH_X - BLK_W)) / 2 + (k % PER_ROW) * PITCH_X,
  y: TW_BASE - (Math.floor(k / PER_ROW) + 1) * PITCH_Y + (PITCH_Y - BLK_H),
});
const BAND_FILL = [CREAM_LO, CREAM, '#ffffff'];
/** the vertical middle of slots k0..k1-1, for a label level with a band */
const bandY = (k0: number, k1: number) => (slotXY(0, k0).y + slotXY(0, k1 - 1).y + BLK_H) / 2 + 9;

/** A file with a dashed outline: the file that was never handed in. */
function FileGap({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0) return null;
  const w = 8 * s;
  const h = 10 * s;
  return (
    <path
      d={`M${x - w / 2},${y - h / 2} L${x + w / 2 - 3 * s},${y - h / 2} L${x + w / 2},${y - h / 2 + 3 * s} L${x + w / 2},${y + h / 2} L${x - w / 2},${y + h / 2} Z`}
      fill="none"
      stroke={INK}
      strokeWidth={1.3 * Math.min(s, 2)}
      strokeDasharray={`${2 * s} ${1.5 * s}`}
      opacity={opacity}
    />
  );
}

/** One case: a card of required actions, ticked off one by one. A pass needs every row. */
function CaseCard({ opacity, ticks }: { opacity: number; ticks: number }) {
  if (opacity <= 0) return null;
  const { x, y, w, h } = CARD;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  return (
    <g opacity={clamp(opacity)}>
      <rect x={x0 + 4} y={y0 + 6} width={w} height={h} rx={8} fill="#000" opacity={0.3} />
      <rect x={x0} y={y0} width={w} height={h} rx={8} fill="#e4dcc6" />
      {[0, 1, 2, 3].map((r) => {
        const ry = y0 + 26 + r * 27;
        const on = clamp(ticks * 4.4 - r * 1.1);
        return (
          <g key={r}>
            <rect x={x0 + 12} y={ry - 4} width={w - 56} height={8} rx={4} fill="#7d7566" opacity={0.75} />
            <rect x={x0 + w - 36} y={ry - 10} width={20} height={20} rx={4} fill="none" stroke="#7d7566" strokeWidth={1.5} />
            {on > 0 && <path d={`M${x0 + w - 32},${ry} L${x0 + w - 27},${ry + 5} L${x0 + w - 19},${ry - 6}`} fill="none" stroke="#1f8f86" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={on} />}
          </g>
        );
      })}
      <Label x={x} y={y0 - 16} text="One case" size={26} anchor="middle" />
    </g>
  );
}

// ───────────────────────── render ─────────────────────────

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const runs = s.get(scene.runs);
  const slice = s.get(scene.slice);
  const merge = smooth(s.get(scene.merge));
  const fill = s.get(scene.fill);
  const tubeOut = s.get(scene.tubeOut);
  const curves = s.get(scene.curves);
  const halo = s.get(scene.halo);
  const towers = s.get(scene.towers);
  const f51 = s.get(scene.f51);
  const f52 = s.get(scene.f52);
  const open = s.get(scene.open);
  const unmet = s.get(scene.unmet);
  const sink = s.get(scene.sink);
  const shift = smooth(s.get(scene.shift));
  const cards = s.get(scene.cards);
  const lid = s.get(scene.lid);
  const collapse = smooth(s.get(scene.collapse));
  const column = s.get(scene.column);
  const bodyGone = s.get(scene.bodyGone);
  const lift = s.get(scene.lift);
  const colOut = s.get(scene.colOut);
  const chartOn = s.get(scene.chart);
  const P = s.get(scene.pose);
  const px = PAN * smooth(s.get(scene.pan));
  const gridOut = s.get(scene.gridOut);
  const gridOp = 1 - gridOut;
  const again = s.get(scene.again);

  // run columns slide together into the tube
  const runOp = runs > 0 ? 1 - merge : 0;
  const tubeOp = merge * (1 - tubeOut);
  const chartOp = merge * (1 - s.get(scene.chartOut));

  // the zoom window, and where 67.17 stands: right of the zoom while it is open, back beside the tube once it closes
  const zoomU = smooth(s.get(scene.zoom)) * (1 - s.get(scene.zoomOut));
  const away = 1 - smooth(s.get(scene.zoomOut));
  const n67x = lerp(0, ZOOM.x0 + ZOOM.w + 34 - (TUBE_X + TUBE_W / 2 + 26), away);
  const n67y = lerp(yOf(TOP) + 22, ZOOM.hi + 22, away);

  // towers and their contents
  const tw = smooth(towers);
  const twX = (i: number) => lerp(TUBE_X, TW_X[i], tw);
  const sx = -170 * shift;
  const contentsOp = 1 - collapse;
  const plain = s.get(scene.plainNames) * gridOp;
  const lookUp = s.get(scene.lookUp);
  const calcUp = s.get(scene.calcUp);
  const fewer = smooth(s.get(scene.fewer));

  // the column and the chart
  const colTop = COL[1] - COL_H;
  const lidY = colTop - lift * 90;
  const lidTilt = lift * -10;
  const colOp = column * (1 - colOut);
  const lit: number[] = Array.from({ length: ROWS }, (_, i) => (FOUND.includes(i) ? 1 : i === DECISIVE ? s.get(scene.found) : 0));
  const bob = Math.sin(t * 0.35) * 3 * span(P.k, 0.7, 1);
  const toChart = (p: Pt): Pt => [p[0] * P.k + P.x, p[1] * P.k + P.y + bob];

  const tubeL = TUBE_X - TUBE_W / 2 + px;
  const tubeR = TUBE_X + TUBE_W / 2 + px;
  const cut = (pts: Pt[], u: number) => pts.slice(0, Math.max(2, Math.round(clamp(u) * (pts.length - 1)) + 1));
  const shiftPts = (pts: Pt[]) => pts.map((p): Pt => [p[0] + px, p[1]]);

  // the stamp in the last line: inked on the slip as chapter 1 left it, lifted, then pressed again with a ring
  const raise = s.get(scene.raise);
  const slipIn = s.get(scene.slipIn);
  const decisiveEnd: Pt = [rowX1(C) + 10, rowY(C, DECISIVE)];
  const ledgerOn = s.get(scene.ledger);

  // the shortcut halo: around the amber line, then slid across onto the first tower as the towers are drawn
  const haloMove = smooth(s.get(scene.haloMove));
  const haloOp = halo * (1 - s.get(scene.haloOut));
  const haloPts = shiftPts(OLD).map((p, i): Pt => [lerp(p[0], twX(0), haloMove), lerp(p[1], TW_BASE - 10 - (i / 40) * (TW_H - 20), haloMove)]);

  // the attempt stacks, at one point on each line
  const SI = 14;
  const pO: Pt = [OLD[SI][0] + px, OLD[SI][1]];
  const pN: Pt = [NEW[SI][0] + px, NEW[SI][1]];
  const STACK_O = ['w', 'a', 'w', 'a', 'w'];
  const stacks = s.get(scene.stacks);

  // the search panel
  const panelOp = s.get(scene.panel);
  const reports = s.get(scene.reports);
  const judge = s.get(scene.judge);
  const coins = s.get(scene.coins);

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-glass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.07" />
        </linearGradient>
        <linearGradient id={`${ID}-body`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3b362e" />
          <stop offset="0.4" stopColor="#24211c" />
          <stop offset="1" stopColor="#15130f" />
        </linearGradient>
        <clipPath id={`${ID}-zoom`}>
          <rect x={ZOOM.x0} y={ZOOM.y0} width={ZOOM.w} height={ZOOM.y1 - ZOOM.y0} rx={8} />
        </clipPath>
      </defs>
      <Pool id={ID} cx={640} cy={470} rx={600} ry={130} opacity={0.08} />
      <Motes t={t} />

      {/* 0 — the model's title plate from chapter 1: the paper is this team's */}
      {s.get(scene.plate) > 0 && (
        <g opacity={s.get(scene.plate)}>
          <rect x={640 - 190} y={40} width={380} height={46} rx={8} fill="#1d1a16" stroke={INK} strokeWidth={1.2} strokeOpacity={0.5} />
          <Label x={640} y={73} text="LingSante-3.1-flash" size={30} anchor="middle" mono weight={600} />
        </g>
      )}

      {/* 0 — two runs made of task blocks; a few of the cleaned run's are cheatable and are sliced out */}
      {runOp > 0 &&
        RUN_X.map((x, r) => {
          const cx = lerp(x, TUBE_X, merge);
          const h = (BASE - RUN_TOP) * smooth(clamp(runs * 1.3 - r * 0.15));
          const cells: ReactNode[] = [];
          const cw = RUN_W / RUN_COLS;
          const ch = (BASE - RUN_TOP) / RUN_ROWS;
          for (let row = 0; row < RUN_ROWS; row++) {
            const y = BASE - (row + 1) * ch;
            if (y < BASE - h) continue;
            for (let c = 0; c < RUN_COLS; c++) {
              const cheat = c === RUN_COLS - 1 && CHEAT_ROWS.includes(row);
              const out = cheat && r === 1 ? smooth(slice) : 0;
              cells.push(
                <rect key={`${row}-${c}`} x={cx - RUN_W / 2 + c * cw + 2 + out * 46} y={y + 2} width={cw - 4} height={ch - 4} rx={2} fill={cheat ? AMBER : CREAM} opacity={cheat ? 0.95 : 0.55 + 0.1 * ((row + c) % 3)} />,
              );
            }
          }
          return (
            <g key={r} opacity={runOp}>
              {cells}
            </g>
          );
        })}
      {runOp > 0 && (
        <g opacity={runOp * (1 - span(merge, 0, 0.3))}>
          <Label x={RUN_X[0]} y={RUN_TOP - 26} text="Original set" size={28} anchor="middle" color={AMBER} opacity={s.get(scene.origLbl)} />
          <Label x={RUN_X[1]} y={RUN_TOP - 26} text="Cleaned set" size={28} anchor="middle" color={CREAM} opacity={span(slice, 0, 0.4)} />
          <g opacity={s.get(scene.sameModel)}>
            <line x1={RUN_X[0] - RUN_W / 2 - 30} x2={RUN_X[1] + RUN_W / 2 + 30} y1={BASE + 10} y2={BASE + 10} stroke={INK} strokeWidth={3} strokeLinecap="round" />
            <Label x={RUN_X[0] - RUN_W / 2 - 46} y={BASE + 20} text="Same model" size={30} anchor="end" />
          </g>
          <g opacity={s.get(scene.sameSteps)}>
            <line x1={RUN_X[0] - RUN_W / 2 - 30} x2={RUN_X[1] + RUN_W / 2 + 30} y1={RUN_TOP - 4} y2={RUN_TOP - 4} stroke={INK} strokeWidth={2} strokeDasharray="7 6" />
            <Label x={RUN_X[0] - RUN_W / 2 - 46} y={RUN_TOP + 6} text="Same steps" size={30} anchor="end" />
          </g>
          <Label x={RUN_X[1] + RUN_W / 2 + 62} y={BASE - 196} text="cheatable" size={26} weight={600} opacity={span(slice, 0.3, 0.8)} />
        </g>
      )}

      {/* 1–2 — the score tube, with its 0 and 100 marks: the original set's amber level, the cleaned set's cream band */}
      <g transform={`translate(${px},0)`}>
        <Tube
          cx={TUBE_X}
          base={TUBE_BASE}
          w={TUBE_W}
          h={TUBE_H}
          fillH={(Math.min(fill, SPLIT) / 100) * TUBE_H}
          fillColor={AMBER}
          topColor={AMBER_HI}
          fill2H={(Math.max(0, fill - SPLIT) / 100) * TUBE_H}
          fill2Color={CREAM}
          opacity={tubeOp}
        />
        {tubeOp > 0 && (
          <g opacity={tubeOp}>
            <line x1={TUBE_X - TUBE_W / 2 - 14} x2={TUBE_X - TUBE_W / 2 - 14} y1={yOf(0)} y2={yOf(100)} stroke={DIM} strokeWidth={2} />
            {[0, 100].map((v) => (
              <g key={v}>
                <line x1={TUBE_X - TUBE_W / 2 - 26} x2={TUBE_X - TUBE_W / 2 - 2} y1={yOf(v)} y2={yOf(v)} stroke={INK} strokeWidth={2} />
                <Label x={TUBE_X - TUBE_W / 2 - 34} y={yOf(v) + 9} text={v ? '100' : '0'} size={26} anchor="end" color={DIM} weight={500} />
              </g>
            ))}
            {fill > 1 && <path d={`M${TUBE_X + TUBE_W / 2 + 2},${yOf(fill)} l12,-6 l0,12 Z`} fill={INK} />}
            {/* one score per run: two dots on the scale, no spread */}
            {[SPLIT, TOP].map((v) => (
              <circle key={v} cx={TUBE_X - TUBE_W / 2 - 14} cy={yOf(v)} r={5.5} fill={v > 65 ? CREAM : AMBER} opacity={s.get(scene.perRun)} />
            ))}
          </g>
        )}
        {/* the zoom window: a bracket round the span from 64.29 to 67.17, magnified beside the tube, two marks only */}
        {zoomU > 0 && tubeOp > 0 &&
          (() => {
            const bx = TUBE_X + TUBE_W / 2 + 22;
            const yLo = yOf(SPLIT);
            const yHi = yOf(TOP);
            return (
              <g opacity={zoomU * tubeOp}>
                <path d={`M${bx - 5},${yHi} L${bx},${yHi} L${bx},${yLo} L${bx - 5},${yLo}`} fill="none" stroke={INK} strokeWidth={2} />
                <line x1={bx} y1={yHi} x2={ZOOM.x0} y2={ZOOM.y0} stroke={DIM} strokeWidth={1.5} />
                <line x1={bx} y1={yLo} x2={ZOOM.x0} y2={ZOOM.y1} stroke={DIM} strokeWidth={1.5} />
                <rect x={ZOOM.x0} y={ZOOM.y0} width={ZOOM.w} height={ZOOM.y1 - ZOOM.y0} rx={8} fill="#ffffff" fillOpacity={0.04} />
                <g clipPath={`url(#${ID}-zoom)`}>
                  <rect x={ZOOM.x0} y={ZOOM.lo} width={ZOOM.w} height={ZOOM.y1 - ZOOM.lo} fill={AMBER} opacity={0.92} />
                  <rect x={ZOOM.x0} y={ZOOM.hi} width={ZOOM.w} height={ZOOM.lo - ZOOM.hi} fill={CREAM} opacity={0.95} />
                </g>
                <rect x={ZOOM.x0} y={ZOOM.y0} width={ZOOM.w} height={ZOOM.y1 - ZOOM.y0} rx={8} fill="none" stroke={CREAM} strokeOpacity={0.55} strokeWidth={1.5} />
                {[ZOOM.lo, ZOOM.hi].map((y) => (
                  <line key={y} x1={ZOOM.x0 - 8} x2={ZOOM.x0 + ZOOM.w + 8} y1={y} y2={y} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
                ))}
              </g>
            );
          })()}
      </g>
      {tubeOp > 0 && (
        <g opacity={tubeOp}>
          <Label x={tubeR + 26} y={yOf(100) + 22} text="Share of coding" size={28} color={DIM} weight={500} opacity={s.get(scene.shareLbl)} />
          <Label x={tubeR + 26} y={yOf(100) + 54} text="bugs fixed" size={28} color={DIM} weight={500} opacity={s.get(scene.shareLbl)} />
          <Label x={tubeL - 44} y={yOf(SPLIT) + 30} text="64.29" size={48} weight={700} anchor="end" opacity={s.get(scene.n64)} />
          <Label x={tubeL - 44} y={yOf(SPLIT) + 92} text="Original set" size={24} anchor="end" weight={600} color={AMBER} opacity={s.get(scene.n64)} />
          <Label x={tubeR + 26 + n67x} y={n67y} text="67.17" size={64} weight={700} color={CREAM} opacity={s.get(scene.n67)} />
          <Label x={tubeR + 28 + n67x} y={n67y + 68} text="Cleaned set" size={26} weight={600} color={CREAM} opacity={s.get(scene.n67)} />
        </g>
      )}

      {/* 2 — reward in training: the original set's faster, the cleaned set's slower (no values); the authors'
          suggestion as a sketch: some attempts on the original set skipped the work */}
      {s.get(scene.axes) > 0 && chartOp > 0 && (
        <g opacity={chartOp}>
          <line x1={CURVE.x0 + px} x2={CURVE.x1 + px + 20} y1={CURVE.y0} y2={CURVE.y0} stroke={DIM} strokeWidth={2} opacity={0.7 * s.get(scene.axes)} />
          <line x1={CURVE.x0 + px} x2={CURVE.x0 + px} y1={CURVE.y0} y2={CURVE.y1 - 24} stroke={DIM} strokeWidth={2} opacity={0.7 * s.get(scene.axes)} />
          <circle cx={CURVE.x0 + px} cy={CURVE.y0} r={5} fill={INK} opacity={s.get(scene.axes)} />
          <Label x={CURVE.x1 + px + 20} y={CURVE.y0 + 32} text="training steps" size={22} anchor="end" color={DIM} weight={500} opacity={s.get(scene.axes)} />
          <g transform={`translate(${CURVE.x0 + px - 18},${(CURVE.y0 + CURVE.y1) / 2}) rotate(-90)`}>
            <Label x={0} y={0} text="training reward" size={22} anchor="middle" color={DIM} weight={500} opacity={s.get(scene.axes)} />
          </g>
          {curves > 0 && <path d={pathD(shiftPts(cut(OLD, curves)))} fill="none" stroke={AMBER} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />}
          {curves > 0 && <path d={pathD(shiftPts(cut(NEW, curves)))} fill="none" stroke={CREAM} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />}
          <Label x={OLD[40][0] + px + 14} y={OLD[40][1] + 9} text="Original set" size={28} color={AMBER} opacity={s.get(scene.oldLbl)} />
          <Label x={NEW[40][0] + px + 14} y={NEW[40][1] + 9} text="Cleaned set" size={28} color={CREAM} opacity={s.get(scene.cleanLbl)} />
          <Label x={CURVE.x0 + px + 30} y={CURVE.y1 - 58} text="Shortcuts may have contributed" size={30} opacity={s.get(scene.title)} />
          <Label x={CURVE.x0 + px + 30} y={CURVE.y1 - 22} text="to faster reward growth" size={30} opacity={s.get(scene.title)} />
          {/* attempt stacks: at one point on the amber line, white dots and a few amber squares that skipped the work;
              at the same point on the pale line, white dots only. A sketch, no counts. */}
          {stacks > 0 && (
            <g>
              {STACK_O.map((kind, i) => {
                const u = smooth(stag(stacks, i, STACK_O.length, 0.5));
                if (u <= 0) return null;
                const y = pO[1] - 16 - i * 15 * u;
                return kind === 'a' ? (
                  <rect key={i} x={pO[0] - 6} y={y - 6} width={12} height={12} rx={2} fill={AMBER} opacity={u} />
                ) : (
                  <circle key={i} cx={pO[0]} cy={y} r={5.5} fill="#ffffff" opacity={u} />
                );
              })}
              {[0, 1, 2, 3].map((i) => {
                const u = smooth(stag(stacks, i, 4, 0.5));
                return u > 0 ? <circle key={i} cx={pN[0]} cy={pN[1] - 16 - i * 15 * u} r={5.5} fill="#ffffff" opacity={u} /> : null;
              })}
              <Label x={pO[0] - 18} y={pO[1] - 60} text="skipped" size={22} anchor="end" color={AMBER} weight={600} opacity={span(stacks, 0.6, 1)} />
              <Label x={pO[0] - 18} y={pO[1] - 36} text="the work" size={22} anchor="end" color={AMBER} weight={600} opacity={span(stacks, 0.6, 1)} />
            </g>
          )}
        </g>
      )}
      {/* the shortcut halo: it rides the amber line, then carries the problem across to the first tower */}
      {haloOp > 0 && <path d={pathD(haloPts)} fill="none" stroke={AMBER} strokeWidth={26 + 6 * Math.sin(t * 2)} opacity={0.14 * haloOp} strokeLinecap="round" strokeLinejoin="round" />}

      {/* 3–4 and 7 — two towers of 100 cases; in line 7 they come back plain, without digits */}
      {towers > 0 &&
        [0, 1].map((i) => {
          const op = clamp(1 - span(open, 0, 0.6) + again) * contentsOp;
          const fv = i === 0 ? 52 * f52 : 51 * f51;
          return <Tube key={i} cx={twX(i) + sx} base={TW_BASE} w={TW_W} h={TW_H * tw} fillH={fv * CASE} opacity={op * clamp(towers * 2)} />;
        })}
      <CaseCard opacity={s.get(scene.card)} ticks={s.get(scene.cardTicks)} />
      {s.get(scene.same) > 0 && (
        <line x1={TW_X[0] - TW_W / 2 - 20} x2={TW_X[1] + TW_W / 2 + 20} y1={TW_BASE - 51.5 * CASE} y2={TW_BASE - 51.5 * CASE} stroke={INK} strokeWidth={2} strokeDasharray="7 6" opacity={s.get(scene.same)} />
      )}
      {/* 4–6 — the towers open into two grids of the same outline: each square one requirement a case demands */}
      {open > 0 && contentsOp > 0 && gridOp > 0 && (
        <g opacity={contentsOp * gridOp}>
          {[0, 1].map((tower) => {
            const cx = TW_X[tower] + sx;
            const total = LOOK_SLOTS + CALC_SLOTS + DELIVER_SLOTS;
            const out: ReactNode[] = [];
            for (let k = 0; k < total; k++) {
              const u = clamp(open * (total + 12) - k);
              if (u <= 0) continue;
              const band = k < LOOK_SLOTS ? 0 : k < LOOK_SLOTS + CALC_SLOTS ? 1 : 2;
              const p = slotXY(cx, k);
              const extra = k === LOOK_EXTRA ? lookUp : k === CALC_EXTRA ? calcUp : -1;
              if (extra >= 0) {
                // unmet in the starting grid; the search-trained model meets it
                const on = tower === 1 ? extra : 0;
                out.push(
                  <g key={k} opacity={u}>
                    <rect x={p.x + 0.5} y={p.y + 0.5} width={BLK_W - 1} height={BLK_H - 1} rx={2} fill="#ffffff" fillOpacity={0.06} stroke={DIM} strokeWidth={1} strokeOpacity={0.6} />
                    {on > 0 && <rect x={p.x - 4} y={p.y - 4} width={BLK_W + 8} height={BLK_H + 8} rx={4} fill={EXTRA_TINT} opacity={0.3 * on} />}
                    {on > 0 && <rect x={p.x} y={p.y} width={BLK_W} height={BLK_H} rx={2} fill={EXTRA_TINT} opacity={on} />}
                  </g>,
                );
                continue;
              }
              // the search-trained grid's top Deliver row: fewer met, on "fewer execution and delivery"
              const m = tower === 1 && band === 2 ? k - (total - MISSING) : -1;
              if (m >= 0) {
                const o = fewer;
                out.push(
                  <g key={k} opacity={u}>
                    <rect x={p.x} y={p.y} width={BLK_W} height={BLK_H} rx={2} fill={BAND_FILL[band]} opacity={0.95 * (1 - o)} />
                    {o > 0 && <rect x={p.x + 0.75} y={p.y + 0.75} width={BLK_W - 1.5} height={BLK_H - 1.5} rx={2} fill="none" stroke={INK} strokeWidth={1.3} strokeDasharray="3 2" opacity={o} />}
                  </g>,
                );
              } else {
                out.push(<rect key={k} x={p.x} y={p.y} width={BLK_W} height={BLK_H} rx={2} fill={BAND_FILL[band]} opacity={u * 0.95} />);
              }
            }
            return <g key={tower}>{out}</g>;
          })}
          {/* one missing file, several unmet requirements: thin lines from the file to four dashed squares at once */}
          {sink > 0 &&
            SINK.map((g, k) => {
              const p = slotXY(TW_X[1] + sx, LOOK_SLOTS + CALC_SLOTS + DELIVER_SLOTS - MISSING + g);
              return <path key={k} d={threadD([ICON[0] + sx - 12, ICON[1] + 8], [p.x + BLK_W / 2, p.y - 2], -(6 + k * 3), clamp(sink))} fill="none" stroke={INK} strokeWidth={1.6} opacity={0.85} />;
            })}
          {/* Table 6's changes vs the starting model, per 100 attempts, one level with each band; none is spoken */}
          <Label x={SIDE_X + sx} y={226} text="Change vs Starting, per 100 attempts" size={22} weight={500} color={DIM} opacity={s.get(scene.chgHead)} />
          <Label x={SIDE_X + sx} y={bandY(0, LOOK_SLOTS)} text="Look up +1.7" size={26} weight={600} color={EXTRA_TINT} opacity={lookUp * (1 - s.get(scene.gainsOut))} />
          <Label x={SIDE_X + sx} y={bandY(LOOK_SLOTS, LOOK_SLOTS + CALC_SLOTS)} text="Calculate +1.1" size={26} weight={600} color={EXTRA_TINT} opacity={calcUp * (1 - s.get(scene.gainsOut))} />
          <Label x={SIDE_X + sx} y={bandY(LOOK_SLOTS + CALC_SLOTS, LOOK_SLOTS + CALC_SLOTS + DELIVER_SLOTS)} text={'Deliver \u221213.2'} size={26} weight={600} color={INK} opacity={s.get(scene.delLbl) * (1 - s.get(scene.gainsOut))} />
        </g>
      )}

      {/* towers: names, 100 cases, 51 and 52 */}
      {towers > 0 && contentsOp > 0 && (
        <g opacity={contentsOp}>
          {/* the feet carry 52 and 51 only while the towers are cases in line 4; after that, only the names */}
          <Label x={twX(0) + sx} y={TW_BASE + 44} text={'Starting' + (f52 > 0 ? ': 52' : '')} size={28} anchor="middle" opacity={s.get(scene.nameA) * (1 - s.get(scene.feetOut))} />
          <Label x={twX(1) + sx} y={TW_BASE + 44} text={'Search-trained' + (f51 > 0 ? ': 51' : '')} size={28} anchor="middle" opacity={s.get(scene.nameB) * (1 - s.get(scene.feetOut))} />
          <Label x={twX(1) + sx} y={TW_BASE + 72} text="trained on search tasks" size={22} anchor="middle" color={DIM} weight={500} opacity={s.get(scene.gloss)} />
          {clamp(plain + again) > 0 && (
            <g opacity={clamp(plain + again)}>
              <Label x={twX(0) + sx} y={TW_BASE + 44} text="Starting" size={28} anchor="middle" />
              <Label x={twX(1) + sx} y={TW_BASE + 44} text="Search-trained" size={28} anchor="middle" />
            </g>
          )}
          <Label x={(TW_X[0] + TW_X[1]) / 2 + sx} y={TW_BASE + 86} text="each square = one requirement a case demands (a sketch, not to scale)" size={24} anchor="middle" color={DIM} weight={500} opacity={plain} />
          <Label x={(TW_X[0] + TW_X[1]) / 2 + sx} y={TW_BASE - TW_H - 26} text="cases passed" size={28} anchor="middle" color={DIM} weight={500} opacity={again} />
          <g opacity={s.get(scene.n100) * (1 - span(open, 0, 0.5))}>
            <Label x={TW_X[0] - TW_W / 2 - 24} y={TW_BASE - TW_H + 50} text="100" size={64} weight={700} anchor="end" />
            <Label x={TW_X[0] - TW_W / 2 - 24} y={TW_BASE - TW_H + 120} text="cases" size={30} anchor="end" color={DIM} weight={500} />
          </g>
          <Label x={TW_X[1]} y={TW_BASE - 51 * CASE - 22} text="51" size={72} weight={700} anchor="middle" opacity={f51 * (1 - span(open, 0, 0.4))} />
          <Label x={TW_X[0]} y={TW_BASE - 52 * CASE - 22} text="52" size={72} weight={700} anchor="middle" opacity={f52 * (1 - span(open, 0, 0.4))} />
          <Label x={TW_X[1] + TW_W / 2 + 26} y={TW_BASE - 51.5 * CASE + 10} text="nearly the same" size={28} color={DIM} weight={500} opacity={s.get(scene.same)} />
        </g>
      )}
      {/* 40 more unmet than Starting, bracketed to the dashed Deliver row; then 32 missing files */}
      {unmet > 0 && contentsOp > 0 && gridOp > 0 &&
        (() => {
          const row = slotXY(TW_X[1] + sx, LOOK_SLOTS + CALC_SLOTS + DELIVER_SLOTS - 1);
          const bx = row.x + BLK_W + 6;
          const y0 = row.y - 2;
          const y1 = row.y + BLK_H + 2;
          return (
            <g opacity={unmet * contentsOp * gridOp}>
              <path d={`M${bx - 4},${y0} L${bx},${y0} L${bx},${y1} L${bx - 4},${y1} M${bx},${(y0 + y1) / 2} L${N40.x + sx - 8},${N40.y - 52}`} fill="none" stroke={INK} strokeWidth={1.6} />
              <Label x={N40.x + sx} y={N40.y} text="40" size={84} weight={700} />
              <Label x={N40.x + sx + 2} y={N40.y + 36} text="more unmet than Starting" size={24} weight={600} />
              <Label x={ICON[0] + sx + 24} y={ICON[1] + 10} text="32 of the 40: a missing file" size={28} weight={600} opacity={s.get(scene.n32)} />
              {/* one missing file, the source of the lines that sink several */}
              <FileGap x={ICON[0] + sx} y={ICON[1]} s={2.4} opacity={s.get(scene.fileLbl)} />
            </g>
          );
        })()}

      {/* 7 — patient cards under a lid with one total on top */}
      {cards > 0 && contentsOp > 0 && (
        <g opacity={contentsOp}>
          {Array.from({ length: 9 }, (_, i) => {
            const p: Pt = [CARDS[0] + ((i % 3) - 1) * 68, CARDS[1] + (Math.floor(i / 3) - 1) * 88];
            const u = smooth(stag(cards, i, 9, 0.4));
            return <PatientCard key={i} x={p[0] + (1 - u) * 80} y={p[1]} opacity={u} lit={[1, 3, 5, 7].includes(i) ? 1 : 0} />;
          })}
          <rect x={CARDS[0] - 82} y={CARDS[1] - 178} width={164} height={44} rx={10} fill={NIGHT} stroke={INK} strokeWidth={2} opacity={smooth(cards)} />
          <Label x={CARDS[0]} y={CARDS[1] - 146} text="Total" size={26} anchor="middle" opacity={smooth(cards)} />
          {lid > 0 && (
            <g>
              <rect x={CARDS[0] - 124} y={lerp(CARDS[1] - 400, CARDS[1] - 140, smooth(lid))} width={248} height={280} rx={14} fill="#d9d1bb" />
              <rect x={CARDS[0] - 124} y={lerp(CARDS[1] - 400, CARDS[1] - 140, smooth(lid))} width={248} height={10} rx={5} fill="#fff" opacity={0.4} />
            </g>
          )}
          <Question x={CARDS[0]} y={CARDS[1] + 82} size={130} color="#3a352c" opacity={s.get(scene.ask) * lid} />
          <Label x={CARDS[0]} y={CARDS[1] - 90} text="Final answer only" size={26} anchor="middle" color="#2a2620" opacity={span(lid, 0.6, 1)} />
        </g>
      )}

      {/* 8–9 — one column; its top says PASS; then the lid lifts on the work inside */}
      {colOp > 0 && (
        <g opacity={colOp}>
          <Tube cx={COL[0]} base={COL[1]} w={COL_W} h={COL_H} opacity={1 - bodyGone}>
            <g>
              {Array.from({ length: 60 }, (_, k) => {
                const per = 8;
                const x = COL[0] - (per * 23) / 2 + (k % per) * 23 + 2;
                const y = COL[1] - (Math.floor(k / per) + 1) * 17;
                const band = k < 20 ? 0 : k < 38 ? 1 : 2;
                return <rect key={k} x={x} y={y} width={19} height={13} rx={2} fill={BAND_FILL[band]} opacity={0.92} />;
              })}
            </g>
          </Tube>
          <g transform={`translate(${COL[0]},${lidY}) rotate(${lidTilt})`}>
            <ellipse cx={0} cy={4} rx={COL_W / 2 + 6} ry={COL_W * 0.12 + 4} fill="#0f2d2a" />
            <ellipse cx={0} cy={0} rx={COL_W / 2 + 6} ry={COL_W * 0.12 + 4} fill="#164a45" stroke={TEAL} strokeWidth={3} />
            {/* the final score alone: the lid says PASS, with nothing under it */}
            <text y={11} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={32} letterSpacing={1} fill={TEAL} opacity={bodyGone}>
              PASS
            </text>
          </g>
        </g>
      )}
      {/* the question from the end of chapter 1, in its type there, risen above the column */}
      {s.get(scene.qWords) > 0 &&
        (() => {
          const q = s.get(scene.qWords);
          const dy = (1 - smooth(q)) * 36;
          return (
            <g opacity={clamp(q * 1.5)}>
              <Question x={COL[0] - 236} y={118 + dy} size={lerp(90, 124, smooth(q))} />
              <Label x={COL[0] - 182} y={110 + dy} text="Right answer, right reason?" size={32} />
            </g>
          );
        })()}
      {/* on "couldn't tell": the words settle beside the lid */}
      <Label x={COL[0] + COL_W / 2 + 36 + (1 - smooth(s.get(scene.alone))) * 24} y={colTop + 2} text="In both, the score" size={32} opacity={s.get(scene.alone)} />
      <Label x={COL[0] + COL_W / 2 + 36 + (1 - smooth(s.get(scene.alone))) * 24} y={colTop + 42} text="alone can't say" size={32} opacity={s.get(scene.alone)} />

      {/* 9 — the consultation, named as made up, kept apart from the search test by a divider */}
      <Label x={64} y={120} text="Consultation example (made up)" size={24} weight={600} opacity={s.get(scene.consult)} />
      {panelOp > 0 && (
        <g opacity={panelOp}>
          <line x1={DIVIDER_X} x2={DIVIDER_X} y1={PANEL.y0 + 6} y2={PANEL.y1 - 6} stroke={CREAM} strokeOpacity={0.35} strokeWidth={1.5} />
          <rect x={PANEL.x0} y={PANEL.y0} width={PANEL.x1 - PANEL.x0} height={PANEL.y1 - PANEL.y0} rx={12} fill="#ffffff" fillOpacity={0.03} stroke={CREAM} strokeOpacity={0.25} strokeWidth={1.5} />
          <Label x={PANEL_CX} y={PANEL.y0 + 38} text="One multi-agent search test" size={26} anchor="middle" />
          <Label x={PANEL_CX} y={PANEL.y0 + 72} text="Judge's label decides who keeps credit" size={22} anchor="middle" weight={600} opacity={s.get(scene.judgeLbl)} />
        </g>
      )}
      {/* helpers hand their reports up to the main agent; a judge marks them; credit lands on the helpful ones.
          A sketch of the method, no counts. */}
      {reports > 0 && panelOp > 0 && (
        <g opacity={panelOp}>
          <Dot x={MAIN_AGENT[0]} y={MAIN_AGENT[1]} r={13} opacity={clamp(reports * 4)} />
          {HELPERS.map((h, i) => {
            const u = smooth(stag(reports, i, 3, 0.5));
            const c: Pt = [lerp(h[0], REPORT_AT[i][0], u), lerp(h[1] - 18, REPORT_AT[i][1], u)];
            const coinU = HELPED[i] ? smooth(stag(coins, i, 2, 0.7)) : 0;
            return (
              <g key={i}>
                <Dot x={h[0]} y={h[1]} r={9} opacity={clamp(reports * 4)} />
                {u > 0 && (
                  <g opacity={clamp(u * 3)}>
                    <rect x={c[0] - 11} y={c[1] - 14} width={22} height={28} rx={3} fill={CREAM} />
                    <rect x={c[0] - 6} y={c[1] - 6} width={12} height={3} rx={1.5} fill={INKBAR_D} />
                    <rect x={c[0] - 6} y={c[1] + 1} width={9} height={3} rx={1.5} fill={INKBAR_D} />
                  </g>
                )}
                {judge > 0 &&
                  (HELPED[i] ? (
                    <Tick x={c[0] + 24} y={c[1]} r={10} opacity={judge} />
                  ) : (
                    <g transform={`translate(${c[0] + 24},${c[1]})`} opacity={judge}>
                      <circle r={10} fill={NIGHT} stroke={AMBER} strokeWidth={2.5} />
                      <path d="M-4,-4 L4,4 M4,-4 L-4,4" stroke={AMBER} strokeWidth={2.5} strokeLinecap="round" />
                    </g>
                  ))}
                {/* the judge's label, a tiny tag on the card */}
                <Label x={c[0] + 6} y={c[1] + 38} text={HELPED[i] ? 'helpful' : 'harmful'} size={20} weight={600} anchor="middle" color={HELPED[i] ? TEAL : AMBER} opacity={judge} />
                {/* credit: a coin drops beside each ticked helper only */}
                {coinU > 0 && (
                  <g transform={`translate(${h[0] - 28},${lerp(h[1] - 30, h[1], coinU)})`} opacity={clamp(coinU * 3)}>
                    <circle r={9} fill={CREAM_HI} stroke="#8c846f" strokeWidth={2} />
                    <circle r={5} fill="none" stroke="#8c846f" strokeWidth={1.5} />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}
      {/* the gain on a 0 to 5 scale, over final-answer-only training at 0 */}
      {s.get(scene.scale) > 0 && (
        <g opacity={s.get(scene.scale) * panelOp}>
          <line x1={GAIN.x} x2={GAIN.x} y1={GAIN.zero} y2={GAIN.five - 8} stroke={DIM} strokeWidth={2} />
          {[0, 5].map((v) => (
            <g key={v}>
              <line x1={GAIN.x - 10} x2={GAIN.x} y1={gainY(v)} y2={gainY(v)} stroke={DIM} strokeWidth={2} />
              <Label x={GAIN.x - 18} y={gainY(v) + 8} text={String(v)} size={22} anchor="end" color={DIM} weight={500} />
            </g>
          ))}
          {s.get(scene.answerOnly) > 0 && (
            <g opacity={s.get(scene.answerOnly)}>
              <line x1={GAIN.x} x2={GAIN.x + 110} y1={GAIN.zero} y2={GAIN.zero} stroke={DIM} strokeWidth={4} strokeLinecap="round" />
              <Label x={GAIN.x} y={GAIN.zero + 30} text="Answer-only training" size={22} color={DIM} weight={600} />
            </g>
          )}
          {s.get(scene.gain) > 0 &&
            (() => {
              const y = lerp(GAIN.zero, gainY(GAIN.gain), smooth(s.get(scene.gain)));
              const bx = GAIN.x + 128;
              const on = span(s.get(scene.gain), 0.7, 1);
              return (
                <g>
                  <line x1={GAIN.x} x2={GAIN.x + 110} y1={y} y2={y} stroke={INK} strokeWidth={4} strokeLinecap="round" />
                  <circle cx={GAIN.x} cy={y} r={5} fill={INK} />
                  {/* the bracket between final-answer-only and the marker */}
                  <path d={`M${bx - 8},${GAIN.zero} L${bx},${GAIN.zero} L${bx},${y} L${bx - 8},${y}`} fill="none" stroke={INK} strokeWidth={2} opacity={on} />
                  <Label x={bx + 16} y={gainY(GAIN.gain) + 14} text="+2.49" size={44} weight={700} opacity={on} />
                  <Label x={bx + 18} y={gainY(GAIN.gain) + 42} text="percentage points" size={22} weight={500} opacity={on} />
                </g>
              );
            })()}
        </g>
      )}

      {/* the chart: small beside the column, then back to the first chapter's last frame */}
      {chartOn > 0 && (
        <g>
          <g transform={`translate(${P.x},${P.y + bob}) scale(${P.k})`}>
            <Chart id={ID} c={C} lit={lit} cutRow={CUT} dark={s.get(scene.dark)} flap={s.get(scene.flap)} sheen={t / 16} show={chartOn} />
            {s.get(scene.thread) > 0 && (
              <g>
                <path d={threadD(decisiveEnd, [END_SLIP[0] - SLIP_W / 2 + 10, END_SLIP[1] - SLIP_H / 2 + 6], -24, s.get(scene.thread))} fill="none" stroke="#fff" strokeWidth={2.2} />
                <circle cx={decisiveEnd[0]} cy={decisiveEnd[1]} r={5} fill={AMBER} />
              </g>
            )}
            <Slip cx={lerp(END_SLIP[0] + 380, END_SLIP[0], smooth(slipIn))} cy={END_SLIP[1]} opacity={clamp(slipIn * 1.6)} />
            <Stamp
              cx={lerp(END_STAMP[0] + 380, END_STAMP[0], smooth(slipIn))}
              cy={END_STAMP[1] - 110 * raise}
              scale={lerp(0.92, 1.3, raise)}
              opacity={clamp(slipIn * 1.6)}
              ring={s.get(scene.ring)}
            />
            {/* the name for it, under the ringed stamp, as in chapter 1 */}
            <Label x={END_STAMP[0]} y={END_STAMP[1] + 96} text="An earned pass" anchor="middle" size={30} color={INK} opacity={s.get(scene.earned)} />
          </g>
          {/* teal threads from the chart's lit lines to the work in the column; they stop at the column */}
          {s.get(scene.ties) > 0 &&
            FOUND.map((r, k) => {
              const b = toChart([rowX1(C) + 8, rowY(C, r)]);
              const a: Pt = [COL[0] - COL_W / 2 + 4, COL[1] - 150 + k * 50];
              return <path key={r} d={threadD(a, b, 14 + k * 8, stag(s.get(scene.ties), k, 3, 0.5))} fill="none" stroke={TEAL} strokeWidth={2} opacity={0.9} />;
            })}
          {/* the ledger strip from chapter 2, one row tied to the line that was found */}
          {ledgerOn > 0 &&
            Array.from({ length: 6 }, (_, i) => {
              const u = stag(ledgerOn, i, 6, 0.5);
              return <LedgerRow key={i} i={i} x={LEDGER.x} y={LEDGER.y0 + i * LEDGER.pitch} w={LEDGER.w} h={LEDGER.h} opacity={u} slide={(1 - u) * -20} lit={i === TIED_ROW ? s.get(scene.tie) : 0} />;
            })}
          {s.get(scene.tie) > 0 &&
            (() => {
              const a: Pt = [LEDGER.x + LEDGER.w + 6, LEDGER.y0 + TIED_ROW * LEDGER.pitch];
              const b = toChart([rowX0(C) - 18, rowY(C, DECISIVE)]);
              return (
                <g>
                  <path d={threadD(a, b, 8, s.get(scene.tie))} fill="none" stroke="#fff" strokeWidth={2.2} />
                  {s.get(scene.tie) >= 1 && <circle cx={b[0]} cy={b[1]} r={5} fill={AMBER} />}
                </g>
              );
            })()}
          <EndQuestion q={s.get(scene.endQ)} words1={s.get(scene.endQ)} words2={s.get(scene.endQ)} />
          <Label x={1100} y={250} text="Found." size={40} anchor="middle" color={AMBER} opacity={s.get(scene.w1)} />
          <Label x={1100} y={310} text="Checked." size={40} anchor="middle" color={CREAM} opacity={s.get(scene.w2)} />
          <Label x={1100} y={370} text="Passed." size={40} anchor="middle" color={TEAL} opacity={s.get(scene.w3)} />
          {/* the paper's own limit, small and dim in the corner: record questions are still scored on the answer alone */}
          {s.get(scene.corner) > 0 && (
            <g opacity={0.6 * s.get(scene.corner)}>
              {[-1, 0, 1].map((k) => (
                <rect key={k} x={CORNER.x + CORNER.w / 2 + k * 28 - 12} y={CORNER.y + CORNER.h - 8} width={24} height={20} rx={3} fill="#a39d8a" />
              ))}
              <rect x={CORNER.x} y={CORNER.y} width={CORNER.w} height={CORNER.h} rx={10} fill="#bfb7a1" />
              <rect x={CORNER.x} y={CORNER.y} width={CORNER.w} height={7} rx={3.5} fill="#fff" opacity={0.35} />
              <Label x={CORNER.x - 16} y={CORNER.y + 34} text="Record questions:" size={22} anchor="end" color={DIM} weight={500} />
              <Label x={CORNER.x - 16} y={CORNER.y + 62} text="final answer only" size={22} anchor="end" color={DIM} weight={500} />
            </g>
          )}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

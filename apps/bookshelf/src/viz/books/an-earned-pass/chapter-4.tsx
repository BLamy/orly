// An Earned Pass, chapter 4: two training runs merge into one score tube (0 to 100) that rises from 64.29 to 67.17;
// beside it two reward curves; two towers of 100 cases that open into blocks of work, the search-trained one with its
// Deliver blocks left as outlines (each square one required step); a lid over a count; one column whose top says PASS;
// the paper's answer, with one search test's +2.49 on a scale; and the first chapter's last frame again, this time
// with the flap lifted.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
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
const RUN_TOP = 130;
const RUN_COLS = 6;
const RUN_ROWS = 15;
const CHEAT_ROWS = [2, 6, 9, 13];

// ── lines 1–2: the score tube, 0–100 percent, and the reward curves beside it ──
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
const START_COUNTS = [28, 21, 49];
const MISSING = 40;
/** of the 40 missing blocks, these 8 are not missing a file (32 are) */
const NO_FILE = new Set([3, 9, 15, 22, 27, 31, 36, 39]);
const SINK = [33, 34, 35, 26];
const NUMS_X = 990;
const ICON: Pt = [1004, 424];

// ── lines 7–9: cards under a lid, one column, the answer and its limit ──
const CARDS: Pt = [1080, 290];
const COL: Pt = [600, 440];
const COL_W = 200;
const COL_H = 270;
/** one multi-agent search test: accuracy gain in percentage points, 0 to 5, and the +2.49 over answer-only training */
const PANEL = { x0: 784, x1: 1226, y0: 108, y1: 498 };
const GAIN = { x: 880, zero: 440, five: 240, gain: 2.49 };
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
  const bands = tl.channel('bands', 0);
  const bandsB = tl.channel('bandsB', 0);
  const grow = tl.channel('grow', 0);
  const outline = tl.channel('outline', 0);
  const unmet = tl.channel('unmet', 0);
  const files = tl.channel('files', 0);
  const n32 = tl.channel('n32', 0);
  const fileLbl = tl.channel('fileLbl', 0);
  const sink = tl.channel('sink', 0);
  const shift = tl.channel('shift', 0);
  const cards = tl.channel('cards', 0);
  const lid = tl.channel('lid', 0);
  const ask = tl.channel('ask', 0);
  const collapse = tl.channel('collapse', 0);
  const column = tl.channel('column', 0);
  const opaque = tl.channel('opaque', 0);
  const catchQ = tl.channel('catchQ', 0);
  const alone = tl.channel('alone', 0);
  const pose = tl.channel<Pose>('pose', SMALL);
  const chart = tl.channel('chart', 0);
  const dark = tl.channel('dark', 0);
  const lift = tl.channel('lift', 0);
  const ties = tl.channel('ties', 0);
  const tryLid = tl.channel('tryLid', 0);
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

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — two identical runs; each is named as it is said; the cheatable tasks are sliced out of the cleaned one
  tl.tween(runs, 1, { at: 0, dur: voice.on(0, 'runs') + 0.6, ease: ease.linear });
  tl.tween(sameModel, 1, { at: voice.on(0, 'same model') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sameSteps, 1, { at: voice.on(0, 'same steps') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(origLbl, 1, { at: voice.on(0, 'original') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(slice, 1, { at: voice.on(0, 'cleaned') - 0.1, dur: 1.4, ease: ease.move });

  // 1 — one tube, scaled 0 to 100, for the share of unseen tasks fixed: 64.29 for the original set, 67.17 for the
  // cleaned set; one score per run, so two dots and no spread
  tl.tween(sameModel, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(sameSteps, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(merge, 1, { at: voice.at(1), dur: 1.2, ease: ease.move });
  tl.tween(shareLbl, 1, { at: voice.on(1, 'share') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fill, 64.29, { at: voice.on(1, 'rose'), dur: voice.on(1, '64.29') - voice.on(1, 'rose') + 0.3, ease: ease.move });
  tl.tween(n64, 1, { at: voice.on(1, '64.29') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(fill, 67.17, { at: voice.on(1, '67.17') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(n67, 1, { at: voice.on(1, '67.17') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(perRun, 1, { at: voice.on(1, 'one run each') - 0.1, dur: 0.6, ease: ease.pop });

  // 2 — the tube steps left; beside it the original set's reward climbs faster than the cleaned set's
  tl.tween(pan, 1, { at: voice.at(2) - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(axes, 1, { at: voice.at(2) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(curves, 1, { at: voice.on(2, 'reward') - 0.1, dur: 1.5, ease: ease.draw });
  tl.tween(cleanLbl, 1, { at: voice.on(2, 'cleaned set') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(halo, 1, { at: voice.on(2, 'shortcuts') - 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(oldLbl, 1, { at: voice.on(2, 'original') - 0.05, dur: 0.5, ease: ease.enter });

  // 3 — the tube gives way to two empty towers and one case card whose actions tick off one by one
  tl.tween(tubeOut, 1, { at: voice.at(3) - 0.5, dur: 0.7, ease: ease.enter });
  tl.tween(pan, 0, { at: voice.at(3) - 0.5, dur: 1.0, ease: ease.move });
  tl.tween(towers, 1, { at: voice.at(3) - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(card, 1, { at: voice.at(3) + 0.4, dur: 0.7, ease: ease.enter });
  tl.tween(nameA, 1, { at: voice.on(3, 'starting') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nameB, 1, { at: voice.on(3, 'search') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(n100, 1, { at: voice.on(3, '100') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cardTicks, 1, { at: voice.on(3, 'every') - 0.05, dur: voice.end(3) - voice.on(3, 'every') + 0.1, ease: ease.linear });

  // 4 — 51 and 52: nearly the same total, different insides
  tl.tween(card, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(f51, 1, { at: voice.on(4, '51') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(f52, 1, { at: voice.on(4, '52') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(4, 'nearly') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(same, 0, { at: voice.on(4, 'different') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(open, 1, { at: voice.on(4, 'different') - 0.05, dur: 1.4, ease: ease.move });
  // as the towers open into squares, their feet lose 52 and 51, and one caption says what a square is
  tl.tween(plainNames, 1, { at: voice.on(4, 'different') - 0.05, dur: 0.6, ease: ease.enter });

  // 5 — better at looking up and calculating, worse at delivering: the missing Deliver blocks become outlines
  tl.tween(bands, 1, { at: voice.on(5, 'looking') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bandsB, 1, { at: voice.on(5, 'looking') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(grow, 1, { at: voice.on(5, 'looking'), dur: voice.after(5, 'calculating') - voice.on(5, 'looking'), ease: ease.linear });
  tl.tween(outline, 1, { at: voice.on(5, 'delivering') - 0.1, dur: 1.0, ease: ease.move });

  // 6 — 40 more unmet; on "32 of them" 32 of those squares get a file icon with a gap, "32 missing files"; one missing
  // file sinks several
  tl.tween(unmet, 1, { at: voice.on(6, '40') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n32, 1, { at: voice.on(6, '32') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(files, 1, { at: voice.on(6, '32') - 0.05, dur: voice.after(6, 'them') - voice.on(6, '32') + 0.1, ease: ease.linear });
  tl.tween(fileLbl, 1, { at: voice.on(6, 'required file') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bandsB, 0, { at: voice.on(6, 'one missing') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(sink, 1, { at: voice.on(6, 'sink') - 0.15, dur: 0.8, ease: ease.draw });

  // 7 — record questions: a lid over the patients, only the final answer shows
  tl.tween(sink, 0, { at: voice.at(7) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(plainNames, 0, { at: voice.at(7) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(bands, 0, { at: voice.at(7) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(unmet, 0, { at: voice.at(7) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(shift, 1, { at: voice.at(7) - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(cards, 1, { at: voice.at(7), dur: 1.0, ease: ease.move });
  tl.tween(lid, 1, { at: voice.on(7, 'final') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(7, 'right patients') - 0.1, dur: 0.6, ease: ease.pop });

  // 8 — everything slides into one column; only its top shows: PASS, and the question
  tl.tween(ask, 0, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  tl.tween(collapse, 1, { at: voice.at(8), dur: 1.3, ease: ease.move });
  tl.tween(column, 1, { at: voice.at(8) + 0.4, dur: 1.0, ease: ease.enter });
  tl.tween(catchQ, 1, { at: voice.on(8, 'catch') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(opaque, 1, { at: voice.on(8, 'final') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(alone, 1, { at: voice.on(8, 'final') - 0.05, dur: 0.6, ease: ease.enter });

  // 9 — cut the record, score the work (the lid lifts on the work inside), test the grader (a dot tries the lid's
  // edge); beside the column, one multi-agent search test on a 0 to 5 scale: a marker rises from answer-only to +2.49
  tl.tween(alone, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(catchQ, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(chart, 1, { at: voice.at(9), dur: 0.7, ease: ease.enter });
  tl.tween(dark, 1, { at: voice.on(9, 'cut') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(9, 'cut') + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(opaque, 0, { at: voice.on(9, 'cut') + 0.2, dur: 0.9, ease: ease.enter });
  tl.tween(ties, 1, { at: voice.on(9, 'work') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(tryLid, 1, { at: voice.on(9, 'test') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(scale, 1, { at: voice.on(9, 'multi-agent') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(answerOnly, 1, { at: voice.on(9, 'accuracy-only') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gain, 1, { at: voice.on(9, '2.49') - 0.05, dur: 0.9, ease: ease.move });

  // 10 — back to the first chapter's last frame; then the flap lifts, the line is found and tied to the slip, the
  // stamp comes down ringed, and the ledger strip ties a row to that line. The column, its threads and the search
  // panel hold through the end of line 9 and fade in this line's first beat.
  {
    const t0 = voice.at(10);
    for (const c of [colOut]) tl.tween(c, 1, { at: t0, dur: 0.5, ease: ease.enter });
    for (const c of [ties, scale, answerOnly, gain]) tl.tween(c, 0, { at: t0, dur: 0.5, ease: ease.enter });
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
    tl.tween(ledger, 1, { at: voice.on(10, 'can') - 0.15, dur: 0.6, ease: ease.linear });
    tl.tween(tie, 1, { at: voice.on(10, 'checked') - 0.1, dur: 0.5, ease: ease.draw });
    tl.tween(w2, 1, { at: voice.on(10, 'checked') - 0.05, dur: 0.4, ease: ease.enter });
  }

  return {
    tl, life, runs, origLbl, sameModel, sameSteps, slice, merge, shareLbl, fill, n64, n67, perRun, pan, tubeOut, curves,
    cleanLbl, oldLbl, halo, axes, towers, card, cardTicks, nameA, nameB, n100, f51, f52, same, open, bands, bandsB, grow,
    outline, unmet, files, n32, fileLbl, sink, shift, cards, lid, ask, collapse, column, opaque, catchQ, alone, pose, chart, dark, lift,
    ties, tryLid, scale, answerOnly, gain, plainNames, colOut, flap, found, endQ, slipIn, thread, raise, ring, ledger, tie, w1,
    w2, w3,
  };
}
const scene = buildScene();

// ───────────────────────── parts ─────────────────────────

/** A glass cylinder standing on `base`: a back rim, a body, a fill up to `fillH`, a highlight and a front rim. */
function Tube({ cx, base, w, h, fillH = 0, fillColor = CREAM, opacity = 1, body = 0, children }: { cx: number; base: number; w: number; h: number; fillH?: number; fillColor?: string; opacity?: number; body?: number; children?: ReactNode }) {
  if (opacity <= 0) return null;
  const ry = w * 0.12;
  const x0 = cx - w / 2;
  const top = base - h;
  const fy = base - fillH;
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
          <ellipse cx={cx} cy={fy} rx={w / 2} ry={ry} fill={CREAM_HI} />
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
const BAND_NAMES = ['Look up', 'Calculate', 'Deliver'];
/** the vertical middle of slots k0..k1-1, for a band's name */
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
  const grow = s.get(scene.grow);
  const outline = s.get(scene.outline);
  const unmet = s.get(scene.unmet);
  const files = s.get(scene.files);
  const sink = s.get(scene.sink);
  const shift = smooth(s.get(scene.shift));
  const cards = s.get(scene.cards);
  const lid = s.get(scene.lid);
  const collapse = smooth(s.get(scene.collapse));
  const column = s.get(scene.column);
  const opaque = s.get(scene.opaque);
  const lift = s.get(scene.lift);
  const colOut = s.get(scene.colOut);
  const chartOn = s.get(scene.chart);
  const P = s.get(scene.pose);
  const px = PAN * smooth(s.get(scene.pan));

  // run columns slide together into the tube
  const runOp = runs > 0 ? 1 - merge : 0;
  const tubeOp = merge * (1 - tubeOut);

  // towers and their contents
  const tw = smooth(towers);
  const twX = (i: number) => lerp(TUBE_X, TW_X[i], tw);
  const sx = -170 * shift;
  const contentsOp = 1 - collapse;
  const look = Math.round(lerp(28, 35, span(grow, 0, 0.5)));
  const calc = Math.round(lerp(21, 28, span(grow, 0.5, 1)));
  const searchCounts = [look, calc, 49];
  const bandsOp = s.get(scene.bands);
  const bandsBOp = s.get(scene.bandsB);
  const plain = s.get(scene.plainNames);

  // the column and the chart
  const colTop = COL[1] - COL_H;
  const lidY = colTop - lift * 90;
  const lidTilt = lift * -10;
  const colOp = column * (1 - colOut);
  const lit: number[] = Array.from({ length: ROWS }, (_, i) => (FOUND.includes(i) ? 1 : i === DECISIVE ? s.get(scene.found) : 0));
  const bob = Math.sin(t * 0.35) * 3 * span(P.k, 0.7, 1);
  const toChart = (p: Pt): Pt => [p[0] * P.k + P.x, p[1] * P.k + P.y + bob];

  // the amber dot trying the lid's edge
  const tryU = s.get(scene.tryLid);
  const tryX = lerp(COL[0] + 190, COL[0] + COL_W / 2 + 4, Math.sin(Math.PI * clamp(tryU * 1.4)) * (tryU < 0.72 ? 1 : 0));
  const tryY = lidY - 6 + (tryU > 0.35 && tryU < 0.72 ? -18 * Math.sin(((tryU - 0.35) / 0.37) * Math.PI) : 0);

  const tubeL = TUBE_X - TUBE_W / 2 + px;
  const tubeR = TUBE_X + TUBE_W / 2 + px;
  const cut = (pts: Pt[], u: number) => pts.slice(0, Math.max(2, Math.round(clamp(u) * (pts.length - 1)) + 1));
  const shiftPts = (pts: Pt[]) => pts.map((p): Pt => [p[0] + px, p[1]]);

  // the stamp in the last line: inked on the slip as chapter 1 left it, lifted, then pressed again with a ring
  const raise = s.get(scene.raise);
  const slipIn = s.get(scene.slipIn);
  const decisiveEnd: Pt = [rowX1(C) + 10, rowY(C, DECISIVE)];
  const ledgerOn = s.get(scene.ledger);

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
      </defs>
      <Pool id={ID} cx={640} cy={470} rx={600} ry={130} opacity={0.08} />
      <Motes t={t} />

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
        <g opacity={runOp}>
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

      {/* 1–2 — the score tube, with its 0 and 100 marks */}
      <g transform={`translate(${px},0)`}>
        <Tube cx={TUBE_X} base={TUBE_BASE} w={TUBE_W} h={TUBE_H} fillH={(fill / 100) * TUBE_H} fillColor={CREAM} opacity={tubeOp} />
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
            {[64.29, 67.17].map((v) => (
              <circle key={v} cx={TUBE_X - TUBE_W / 2 - 14} cy={yOf(v)} r={5.5} fill={v > 65 ? CREAM : AMBER} opacity={s.get(scene.perRun)} />
            ))}
          </g>
        )}
      </g>
      {tubeOp > 0 && (
        <g opacity={tubeOp}>
          <Label x={tubeR + 26} y={yOf(100) + 22} text="Share fixed" size={28} color={DIM} weight={500} opacity={s.get(scene.shareLbl)} />
          <Label x={tubeL - 44} y={yOf(64.29) + 30} text="64.29" size={48} weight={700} anchor="end" opacity={s.get(scene.n64)} />
          <Label x={tubeL - 44} y={yOf(64.29) + 60} text="Original set" size={24} anchor="end" weight={600} color={AMBER} opacity={s.get(scene.n64)} />
          <Label x={tubeR + 26} y={yOf(67.17) + 22} text="67.17" size={64} weight={700} color={CREAM} opacity={s.get(scene.n67)} />
          <Label x={tubeR + 28} y={yOf(67.17) + 64} text="Cleaned set" size={26} weight={600} color={CREAM} opacity={s.get(scene.n67)} />
        </g>
      )}

      {/* 2 — reward in training: the original set's faster, the cleaned set's slower (no values) */}
      {s.get(scene.axes) > 0 && tubeOp > 0 && (
        <g opacity={tubeOp}>
          <line x1={CURVE.x0 + px} x2={CURVE.x1 + px + 20} y1={CURVE.y0} y2={CURVE.y0} stroke={DIM} strokeWidth={2} opacity={0.7 * s.get(scene.axes)} />
          <line x1={CURVE.x0 + px} x2={CURVE.x0 + px} y1={CURVE.y0} y2={CURVE.y1 - 24} stroke={DIM} strokeWidth={2} opacity={0.7 * s.get(scene.axes)} />
          <circle cx={CURVE.x0 + px} cy={CURVE.y0} r={5} fill={INK} opacity={s.get(scene.axes)} />
          <Label x={CURVE.x1 + px + 20} y={CURVE.y0 + 32} text="training steps" size={22} anchor="end" color={DIM} weight={500} opacity={s.get(scene.axes)} />
          <g transform={`translate(${CURVE.x0 + px - 18},${(CURVE.y0 + CURVE.y1) / 2}) rotate(-90)`}>
            <Label x={0} y={0} text="training reward" size={22} anchor="middle" color={DIM} weight={500} opacity={s.get(scene.axes)} />
          </g>
          {halo > 0 && <path d={pathD(shiftPts(OLD))} fill="none" stroke={AMBER} strokeWidth={26 + 6 * Math.sin(t * 2)} opacity={0.14 * halo} strokeLinecap="round" />}
          {curves > 0 && <path d={pathD(shiftPts(cut(OLD, curves)))} fill="none" stroke={AMBER} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />}
          {curves > 0 && <path d={pathD(shiftPts(cut(NEW, curves)))} fill="none" stroke={CREAM} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />}
          <Label x={OLD[40][0] + px + 14} y={OLD[40][1] + 9} text="Original set" size={28} color={AMBER} opacity={s.get(scene.oldLbl)} />
          <Label x={NEW[40][0] + px + 14} y={NEW[40][1] + 9} text="Cleaned set" size={28} color={CREAM} opacity={s.get(scene.cleanLbl)} />
          <Label x={CURVE.x0 + px + 30} y={CURVE.y1 - 46} text="Shortcuts may have helped" size={30} opacity={halo} />
        </g>
      )}

      {/* 3–6 — two towers of 100 cases; then they open into blocks of work */}
      {towers > 0 &&
        [0, 1].map((i) => {
          const op = (1 - span(open, 0, 0.6)) * contentsOp;
          const fv = i === 0 ? 52 * f52 : 51 * f51;
          return <Tube key={i} cx={twX(i) + sx} base={TW_BASE} w={TW_W} h={TW_H * tw} fillH={fv * CASE} opacity={op * clamp(towers * 2)} />;
        })}
      <CaseCard opacity={s.get(scene.card)} ticks={s.get(scene.cardTicks)} />
      {s.get(scene.same) > 0 && (
        <line x1={TW_X[0] - TW_W / 2 - 20} x2={TW_X[1] + TW_W / 2 + 20} y1={TW_BASE - 51.5 * CASE} y2={TW_BASE - 51.5 * CASE} stroke={INK} strokeWidth={2} strokeDasharray="7 6" opacity={s.get(scene.same)} />
      )}
      {open > 0 && contentsOp > 0 && (
        <g opacity={contentsOp}>
          {[0, 1].map((tower) => {
            const counts = tower === 0 ? START_COUNTS : searchCounts;
            const cx = TW_X[tower] + sx;
            const total = counts[0] + counts[1] + counts[2];
            const out: ReactNode[] = [];
            let k = 0;
            counts.forEach((n, band) => {
              for (let i = 0; i < n; i++, k++) {
                const u = clamp(open * (total + 12) - k);
                if (u <= 0) continue;
                const p = slotXY(cx, k);
                // the search-trained tower's last 40 Deliver blocks are the steps it left undone
                const m = tower === 1 && band === 2 ? i - (n - MISSING) : -1;
                if (m >= 0) {
                  const o = smooth(outline);
                  const pulse = unmet > 0 ? 0.75 + 0.25 * Math.sin(t * 3 + m * 0.4) : 1;
                  const fileOn = NO_FILE.has(m) ? 0 : stag(files, m, MISSING, 0.3);
                  out.push(
                    <g key={k} opacity={u}>
                      <rect x={p.x} y={p.y} width={BLK_W} height={BLK_H} rx={2} fill={BAND_FILL[band]} opacity={0.95 * (1 - o)} />
                      {o > 0 && <rect x={p.x + 0.75} y={p.y + 0.75} width={BLK_W - 1.5} height={BLK_H - 1.5} rx={2} fill="none" stroke={INK} strokeWidth={1.3} strokeDasharray="3 2" opacity={o * pulse} />}
                      <FileGap x={p.x + BLK_W / 2} y={p.y + BLK_H / 2} s={0.85} opacity={fileOn} />
                    </g>,
                  );
                } else {
                  out.push(<rect key={k} x={p.x} y={p.y} width={BLK_W} height={BLK_H} rx={2} fill={BAND_FILL[band]} opacity={u * 0.95} />);
                }
              }
            });
            return <g key={tower}>{out}</g>;
          })}
          {/* one missing file, several unmet steps */}
          {sink > 0 &&
            SINK.map((g, k) => {
              const p = slotXY(TW_X[1] + sx, searchCounts[0] + searchCounts[1] + 49 - MISSING + g);
              return <path key={k} d={threadD([ICON[0] - 14, ICON[1]], [p.x + BLK_W, p.y + BLK_H / 2], 8 + k * 5, clamp(sink * 1.5 - k * 0.15))} fill="none" stroke={INK} strokeWidth={1.6} opacity={0.85} />;
            })}
        </g>
      )}

      {/* towers: names, 100 cases, 51 and 52 */}
      {towers > 0 && contentsOp > 0 && (
        <g opacity={contentsOp}>
          {/* the feet carry 52 and 51 while the towers are cases; once they are squares of steps, only the names */}
          <Label x={twX(0) + sx} y={TW_BASE + 44} text={'Starting' + (f52 > 0 ? ': 52' : '')} size={28} anchor="middle" opacity={s.get(scene.nameA) * (1 - plain)} />
          <Label x={twX(1) + sx} y={TW_BASE + 44} text={'Search-trained' + (f51 > 0 ? ': 51' : '')} size={28} anchor="middle" opacity={s.get(scene.nameB) * (1 - plain)} />
          {plain > 0 && (
            <g opacity={plain}>
              <Label x={twX(0) + sx} y={TW_BASE + 44} text="Starting" size={28} anchor="middle" />
              <Label x={twX(1) + sx} y={TW_BASE + 44} text="Search-trained" size={28} anchor="middle" />
              <Label x={(TW_X[0] + TW_X[1]) / 2 + sx} y={TW_BASE + 86} text="each square = one required step (schematic)" size={24} anchor="middle" color={DIM} weight={500} />
            </g>
          )}
          <g opacity={s.get(scene.n100) * (1 - span(open, 0, 0.5))}>
            <Label x={TW_X[0] - TW_W / 2 - 24} y={TW_BASE - TW_H + 50} text="100" size={64} weight={700} anchor="end" />
            <Label x={TW_X[0] - TW_W / 2 - 24} y={TW_BASE - TW_H + 88} text="cases" size={30} anchor="end" color={DIM} weight={500} />
          </g>
          <Label x={TW_X[1]} y={TW_BASE - 51 * CASE - 22} text="51" size={72} weight={700} anchor="middle" opacity={f51 * (1 - span(open, 0, 0.4))} />
          <Label x={TW_X[0]} y={TW_BASE - 52 * CASE - 22} text="52" size={72} weight={700} anchor="middle" opacity={f52 * (1 - span(open, 0, 0.4))} />
          <Label x={TW_X[1] + TW_W / 2 + 26} y={TW_BASE - 51.5 * CASE + 10} text="nearly the same" size={28} color={DIM} weight={500} opacity={s.get(scene.same)} />
          {/* the three bands, named on both towers */}
          {[0, 1].map((tower) => {
            const counts = tower === 0 ? START_COUNTS : searchCounts;
            const op = tower === 0 ? bandsOp : bandsBOp;
            if (op <= 0) return null;
            const starts = [0, counts[0], counts[0] + counts[1], counts[0] + counts[1] + counts[2]];
            return BAND_NAMES.map((name, b) => (
              <Label
                key={`${tower}-${b}`}
                x={tower === 0 ? TW_X[0] + sx - 92 : TW_X[1] + sx + 92}
                y={bandY(starts[b], starts[b + 1])}
                text={name}
                size={26}
                anchor={tower === 0 ? 'end' : 'start'}
                color={b === 2 ? INK : CREAM}
                opacity={op}
              />
            ));
          })}
        </g>
      )}
      {/* 40 unmet; 32 of them missing a file */}
      {unmet > 0 && contentsOp > 0 && (
        <g opacity={unmet * contentsOp}>
          <Label x={NUMS_X} y={220} text="40" size={84} weight={700} />
          <Label x={NUMS_X + 4} y={268} text="unmet" size={30} weight={600} />
          <g opacity={s.get(scene.n32)}>
            <Label x={NUMS_X} y={340} text="32" size={60} weight={700} />
            <Label x={NUMS_X + 4} y={378} text="missing files" size={28} weight={600} />
          </g>
          {/* one missing file, the source of the threads that sink several steps */}
          <FileGap x={ICON[0]} y={ICON[1]} s={2.4} opacity={s.get(scene.fileLbl)} />
        </g>
      )}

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
              <rect x={CARDS[0] - 124} y={lerp(CARDS[1] - 400, CARDS[1] - 140, smooth(lid))} width={248} height={280} rx={14} fill="#d9d1bb" opacity={0.97} />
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
          <Tube cx={COL[0]} base={COL[1]} w={COL_W} h={COL_H} body={opaque} opacity={1}>
            <g opacity={1 - opaque}>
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
          </g>
          <Stamp cx={COL[0]} cy={COL[1] - COL_H / 2 + 10} r={50} opacity={opaque} />
        </g>
      )}
      <Question x={COL[0]} y={colTop - 40} size={110} opacity={s.get(scene.catchQ) * (1 - colOut)} />
      <Label x={COL[0] + COL_W / 2 + 40} y={COL[1] - COL_H / 2} text="The score alone" size={32} opacity={s.get(scene.alone)} />
      <Label x={COL[0] + COL_W / 2 + 40} y={COL[1] - COL_H / 2 + 42} text="can't say" size={32} opacity={s.get(scene.alone)} />
      {tryU > 0 && tryU < 1 && colOp > 0 && <Dot x={tryX} y={tryY} r={10} amber opacity={Math.sin(Math.PI * tryU)} />}

      {/* 9 — one multi-agent search test: accuracy gain in percentage points on a 0 to 5 scale; answer-only training at
          0, and a marker that rises to 2.49. The paper gives no bar heights, so there are no bars. */}
      {s.get(scene.scale) > 0 && (
        <g opacity={s.get(scene.scale)}>
          <rect x={PANEL.x0} y={PANEL.y0} width={PANEL.x1 - PANEL.x0} height={PANEL.y1 - PANEL.y0} rx={12} fill="#ffffff" fillOpacity={0.03} stroke={CREAM} strokeOpacity={0.25} strokeWidth={1.5} />
          <Label x={(PANEL.x0 + PANEL.x1) / 2} y={PANEL.y0 + 42} text="One multi-agent search test" size={26} anchor="middle" />
          <Label x={(PANEL.x0 + PANEL.x1) / 2} y={PANEL.y0 + 76} text="Accuracy gain, percentage points" size={22} anchor="middle" color={DIM} weight={500} />
          <line x1={GAIN.x} x2={GAIN.x} y1={GAIN.zero} y2={GAIN.five - 10} stroke={DIM} strokeWidth={2} />
          {[0, 5].map((v) => (
            <g key={v}>
              <line x1={GAIN.x - 10} x2={GAIN.x} y1={gainY(v)} y2={gainY(v)} stroke={DIM} strokeWidth={2} />
              <Label x={GAIN.x - 18} y={gainY(v) + 8} text={String(v)} size={24} anchor="end" color={DIM} weight={500} />
            </g>
          ))}
          {s.get(scene.answerOnly) > 0 && (
            <g opacity={s.get(scene.answerOnly)}>
              <line x1={GAIN.x} x2={GAIN.x + 110} y1={GAIN.zero} y2={GAIN.zero} stroke={DIM} strokeWidth={4} strokeLinecap="round" />
              <Label x={GAIN.x + 55} y={GAIN.zero + 32} text="Answer only" size={22} anchor="middle" color={DIM} weight={600} />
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
                  {/* the bracket between answer-only and the marker */}
                  <path d={`M${bx - 8},${GAIN.zero} L${bx},${GAIN.zero} L${bx},${y} L${bx - 8},${y}`} fill="none" stroke={INK} strokeWidth={2} opacity={on} />
                  <Label x={bx + 16} y={(GAIN.zero + gainY(GAIN.gain)) / 2 + 4} text="+2.49" size={48} weight={700} opacity={on} />
                  <Label x={bx + 18} y={(GAIN.zero + gainY(GAIN.gain)) / 2 + 36} text="percentage points" size={22} weight={500} opacity={on} />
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
          </g>
          {/* teal threads from the work in the column to the lines the agent really found */}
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
          <Label x={1100} y={310} text="Checked." size={40} anchor="middle" color={TEAL} opacity={s.get(scene.w2)} />
          <Label x={1100} y={370} text="Passed." size={40} anchor="middle" color={TEAL} opacity={s.get(scene.w3)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

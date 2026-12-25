// Holes That Follow, chapter 3: two flanges score a perfect 1.000 against the original; resized from 40 to 64 mm, the
// fixed one's holes stay 6 mm short and cut the ribs, and the score, taken at 40 mm, never sees it. Then a tube sealed
// inside still scores 0.996, only 6 of 71 benchmarks count holes, a millimeter costs a model nothing, and nobody yet
// knows which numbers a model should estimate and which it should write as formulas.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  BENCH_TEXT_X,
  BenchWall,
  DIM,
  Dim,
  Draft,
  FIXED,
  FONT,
  Flange,
  FlangeDefs,
  INK,
  METER,
  MONO,
  Meter,
  PLAN,
  PhotoCard,
  Pool,
  R,
  RULE,
  RH,
  RW,
  Ruler,
  Sweep,
  T,
  Txt,
  W,
  camera,
  clamp,
  dimension,
  fixedHoles,
  lerp,
  pathD,
  ribsFor,
  ring,
  ruleHoles,
} from './cast';
import type { View } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'holes-that-follow-3';
const S2 = 8.4;
const TOP_Y = 146;
const BOT_Y = 386;
const CX = 560;
const RULER_Y = 267;
const MX = 1030;
const M1 = { y: TOP_Y - 80, h: 110 };
const M2 = { y: BOT_Y - 46, h: 110 };
// how far the reference slides sideways to show the idea of shared volume: a fifth of the plate, in mm
const SLIDE = 8;
/** The overlap score of two equal plates offset by (dx, dy) mm: shared area over the area they cover together. */
const iou = (dx: number, dy: number) => {
  const a = 40 * W;
  const inter = Math.max(0, 40 - Math.abs(dx)) * Math.max(0, W - Math.abs(dy));
  return inter / (2 * a - inter);
};
/** a line of words with a number in it (the paper's bushing bore: 4 mm radius) */
const TOKENS = ['radius', 'is', '4', 'mm'];
/** line 9's flange, large and tilted so the rib height shows; line 10's, from above */
const SOLO9 = { cx: 782, cy: 330, s: 12.5, el: 0.62 };
const SOLO10 = { cx: 560, cy: 330, s: 10.6, el: PLAN };
/** the six benchmarks that check topology (which ones is not the point; how few is) */
const SIX = [3, 14, 29, 40, 52, 66];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  const pair = tl.channel('pair', 0);
  const cxk = tl.channel('cxk', 0);
  const pairOut = tl.channel('pairOut', 0);
  const lTags = tl.channel('lTags', 0);
  const l10 = tl.channel('l10', 0);
  const ruleBr = tl.channel('ruleBr', 0);
  const fixBr = tl.channel('fixBr', 0);
  const rulerB = tl.channel('rulerB', 0);
  const ghost = tl.channel('ghost', 0);
  const slide = tl.channel('slide', 0);
  const share = tl.channel('share', 0);
  const union = tl.channel('union', 0);
  const meters = tl.channel('meters', 0);
  const mFill = tl.channel('mFill', 0);
  const vals = tl.channel('vals', 0);
  const stale = tl.channel('stale', 0);
  const iouName = tl.channel('iouName', 0);
  const rule64 = tl.channel('rule64', 0);
  const L = tl.channel('L', 40);
  const ruler = tl.channel('ruler', 0);
  const rulerGhost = tl.channel('rulerGhost', 0);
  const sweep = tl.channel('sweep', 0);
  const goodRim = tl.channel('goodRim', 0);
  const amberRim = tl.channel('amberRim', 0);
  const belong = tl.channel('belong', 0);
  const six = tl.channel('six', 0);
  const cut = tl.channel('cut', 0);
  const lRib = tl.channel('lRib', 0);
  const ribTag = tl.channel('ribTag', 0);
  const mPulse = tl.channel('mPulse', 0);
  const frameK = tl.channel('frameK', 0);
  // the tube
  const tube = tl.channel('tube', 0);
  const tubeDraw = tl.channel('tubeDraw', 0);
  const bore = tl.channel('bore', 0);
  const seal = tl.channel('seal', 0);
  const sliver = tl.channel('sliver', 0);
  const lWeb = tl.channel('lWeb', 0);
  const pairT = tl.channel('pairT', 0);
  const outside = tl.channel('outside', 0);
  const tm = tl.channel('tm', 0);
  const tmv = tl.channel('tmv', 0);
  const tmVal = tl.channel('tmVal', 0);
  const shaft = tl.channel('shaft', 0);
  const count = tl.channel('count', 0);
  const cutLabels = tl.channel('cutLabels', 1);
  const tubeOut = tl.channel('tubeOut', 0);
  // the 71 benchmarks
  const wall = tl.channel('wall', 0);
  const wallOp = tl.channel('wallOp', 0);
  const lit6 = tl.channel('lit6', 0);
  const wallZoom = tl.channel('wallZoom', 0);
  // a number is one more word
  const gauge = tl.channel('gauge', 0);
  const endView = tl.channel('endView', 0);
  const offMm = tl.channel('offMm', 0);
  const wordsOut = tl.channel('wordsOut', 0);
  // estimate or formula
  const solo = tl.channel('solo', 0);
  const bEst = tl.channel('bEst', 0);
  const bForm = tl.channel('bForm', 0);
  const rulePulse = tl.channel('rulePulse', 0);
  const title = tl.channel('title', 0);
  const q = tl.channel('q', 0);
  const choiceOut = tl.channel('choiceOut', 0);
  const callA = tl.channel('callA', 0);
  const callB = tl.channel('callB', 0);
  const callC = tl.channel('callC', 0);
  const photoQ = tl.channel('photoQ', 0);
  const costCap = tl.channel('costCap', 0);
  const sumCap = tl.channel('sumCap', 0);
  const words = tl.channel('words', 0);
  // the close
  const toFixed = tl.channel('toFixed', 0);
  const soloL = tl.channel('soloL', 40);
  const soloCut = tl.channel('soloCut', 0);
  const sm = tl.channel('sm', 0);
  const smStale = tl.channel('smStale', 0);
  const soloRuler = tl.channel('soloRuler', 0);
  const pull = tl.channel('pull', 0);
  const sweep2 = tl.channel('sweep2', 0);

  // 0 · the two programs, side by side, each over a 40 mm ruler; the rule's bracket draws from the centre mark as
  //     L/4 = 10 mm, then the fixed one's bracket draws just as long as a plain 10 mm
  tl.tween(pair, 1, { at: voice.on(0, 'Back') - 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(ruler, 1, { at: voice.on(0, 'Back') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(rulerB, 1, { at: voice.on(0, 'Back') + 0.3, dur: 0.6, ease: ease.enter });
  const tTies = voice.on(0, 'ties the holes to the length');
  tl.tween(ruleBr, 1, { at: tTies - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(lTags, 1, { at: tTies + 0.2, dur: 0.5, ease: ease.enter });
  const tTen = voice.on(0, 'ten millimeters');
  tl.tween(fixBr, 1, { at: tTen - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(l10, 1, { at: tTen - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ruler, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(rulerB, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.enter });

  // 1 · the original, ghosted over each; on "share" it slides a fifth of the plate sideways and the volume both have
  //     in common is shaded; on "cover together" one outline goes round both and the meter fills part way; then the
  //     ghost slides back, the shading fills the whole outline and the meter fills to full
  tl.tween(ghost, 1, { at: voice.on(1, 'volume') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(meters, 1, { at: voice.on(1, 'overlap score') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(iouName, 1, { at: voice.on(1, 'overlap score') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(iouName, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(cxk, 1, { at: voice.on(1, 'overlap score') - 0.2, dur: 1.0, ease: ease.move });
  const tShare = voice.on(1, 'share');
  tl.tween(slide, 1, { at: tShare - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(share, 1, { at: tShare + 0.1, dur: 0.6, ease: ease.enter });
  const tCover = voice.on(1, 'cover together');
  tl.tween(union, 1, { at: tCover - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(mFill, 1, { at: tCover, dur: 0.6, ease: ease.move });
  tl.tween(slide, 0, { at: voice.end(1) + 0.15, dur: 1.4, ease: ease.move });

  // 2 · both read a perfect 1.000 against the original
  tl.tween(vals, 1, { at: voice.on(2, 'perfect') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(union, 0, { at: voice.on(2, 'checker') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(share, 0, { at: voice.on(2, 'perfect') + 0.6, dur: 0.7, ease: ease.enter });
  tl.tween(ghost, 0, { at: voice.end(2), dur: 0.7, ease: ease.enter });

  // 3 · resized from 40 to 64 mm; the scores were taken at 40 mm and go stale; the rule's holes move out with the plate
  //     (no "held" here: that word is first used in chapter 4). The ribs tag says the ribs' places are this drawing's.
  tl.tween(ruler, 1, { at: voice.on(3, 'forty') - 0.1, dur: 0.6, ease: ease.enter });
  const t64 = voice.on(3, 'sixty-four');
  tl.tween(ribTag, 1, { at: t64 - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(ribTag, 0, { at: voice.end(4) + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(L, 64, { at: t64 - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(rulerGhost, 1, { at: t64 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(stale, 1, { at: t64 - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(sweep, 1, { at: voice.on(3, 'runs') - 0.1, dur: 1.3, ease: ease.linear });
  // the rule meter's 1.000 at 64 mm is our expectation (the paper reports 1.000 only at 40 mm); both captions on "sixty-four"
  tl.tween(rule64, 1, { at: t64 - 0.05, dur: 0.5, ease: ease.enter });
  // "move out": the rule's circles glow in its own color for a moment
  tl.tween(goodRim, 1, { at: voice.on(3, 'move out') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(goodRim, 0, { at: voice.end(3) + 0.1, dur: 0.6, ease: ease.enter });

  // 4 · the fixed holes stay where they were, 6 mm short of where they belong, and cut into the inner ribs
  tl.tween(amberRim, 1, { at: voice.on(4, 'keeps') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(belong, 1, { at: voice.on(4, 'where') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(six, 1, { at: voice.on(4, 'six') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(amberRim, 0, { at: voice.on(4, 'inner') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(cut, 1, { at: voice.on(4, 'inner') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(lRib, 1, { at: voice.on(4, 'ribs') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 · the score never saw it: it judges the part at rest, at 40 mm
  tl.tween(ruler, 0, { at: voice.at(5) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(lRib, 0, { at: voice.at(5) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(mPulse, 1, { at: voice.on(5, 'never') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(mPulse, 0, { at: voice.on(5, 'never') + 1.2, dur: 0.6, ease: ease.enter });
  tl.tween(frameK, 1, { at: voice.on(5, 'rest') - 0.1, dur: 0.45, ease: ease.pop });

  // 6 · a second trap: the flanges slide out as a tube, cut open, slides in; a 1 mm web seals its bore; from outside
  //     the open and the sealed tube match, and the score says 0.996
  const t6 = voice.at(6);
  tl.tween(meters, 0, { at: t6, dur: 0.6, ease: ease.enter });
  tl.tween(frameK, 0, { at: t6, dur: 0.5, ease: ease.enter });
  tl.tween(pairOut, 1, { at: voice.on(6, 'bushing') - 0.35, dur: 1.1, ease: ease.move });
  tl.tween(tube, 1, { at: voice.on(6, 'bushing'), dur: 0.8, ease: ease.move });
  tl.tween(tubeDraw, 1, { at: voice.on(6, 'bushing') + 0.4, dur: 1.0, ease: ease.draw });
  tl.tween(bore, 1, { at: voice.on(6, 'tube') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bore, 0, { at: voice.on(6, 'Seal') + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(seal, 1, { at: voice.on(6, 'Seal') - 0.15, dur: 0.75, ease: ease.move });
  tl.tween(pairT, 1, { at: voice.after(6, 'Seal its hole') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lWeb, 1, { at: voice.on(6, 'one') - 0.05, dur: 0.5, ease: ease.enter });
  // on "sliver" only the 1 mm disc glows while the rest of the tube dims: a thin slice of the whole
  tl.tween(sliver, 1, { at: voice.on(6, 'sliver') - 0.1, dur: 0.5, ease: ease.enter });
  // beside them, what the sliver and the tube come to, in the paper's numbers
  tl.tween(sumCap, 1, { at: voice.on(6, 'sliver'), dur: 0.5, ease: ease.enter });
  tl.tween(sumCap, 0, { at: voice.on(7, 'looks') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sliver, 0, { at: voice.on(7, 'looks') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tm, 1, { at: voice.on(6, 'overlap') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tmv, 0.996, { at: voice.on(6, 'overlap') + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(tmVal, 1, { at: voice.on(6, 'almost') - 0.05, dur: 0.5, ease: ease.enter });

  // 7 · it looks the same; inside no shaft fits; a hole count would catch it; 6 of 71 benchmarks check topology
  tl.tween(outside, 1, { at: voice.on(7, 'looks') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(outside, 0, { at: voice.on(7, 'yet') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(shaft, 1, { at: voice.on(7, 'no shaft fits') - 0.1, dur: 0.85, ease: ease.move });
  tl.tween(count, 1, { at: voice.on(7, 'Counting') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(cutLabels, 0, { at: voice.on(7, 'Counting') - 0.45, dur: 0.35, ease: ease.enter });
  const t71 = voice.on(7, 'seventy-one');
  tl.tween(tubeOut, 1, { at: t71 - 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(wallOp, 1, { at: t71 - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(wall, 1, { at: t71 - 0.1, dur: 1.1, ease: ease.linear });
  tl.tween(lit6, 1, { at: voice.on(7, 'topology') - 0.1, dur: 0.6, ease: ease.pop });
  // the tally stays up through the quiet after the line, and the wall fades slowly under the first words of the next
  const tWallOut = voice.at(8) + 0.05;
  tl.tween(wallZoom, 1, { at: t71 + 1.0, dur: tWallOut + 1.3 - (t71 + 1.0), ease: ease.linear });

  // 8 · the bore, seen end-on, drawn once in white where it belongs; a penalty gauge reading 0; on "millimeter" an amber
  //     bore slides a visible 1 mm off it, and the gauge stays at 0
  tl.tween(wallOp, 0, { at: tWallOut, dur: 1.3, ease: ease.linear });
  tl.tween(endView, 1, { at: voice.at(8) + 0.6, dur: 1.4, ease: ease.draw });
  tl.tween(words, 1, { at: voice.on(8, 'ordinary words') - 0.05, dur: 0.7, ease: ease.move });
  // the gauge for what training charges an error stands at 0 as the survey names that gap
  tl.tween(gauge, 1, { at: voice.on(8, 'survey') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(offMm, 1, { at: voice.on(8, 'millimeter') - 0.25, dur: 0.55, ease: ease.move });

  // 9 · one large flange keeps the stage. On "choose" the title; on "numbers" the hole size (given in the input: just
  //     copy it, a third case); on "estimate" the rib height (only in a photo: fit it); on "formulas" the hole spacing
  //     (a rule, L/4). On
  //     "estimate" a photo slides in at the left with a dashed ? on its rib height; on "formulas" and "hole rule" the L/4
  //     brackets light; on "still open" a ? rests between the two, and the caption says what finer numbers can't fix.
  const t9 = voice.at(9);
  // the flange comes up on "must choose" as the bore ring fades beneath it
  const tMust = voice.on(9, 'must choose') - 0.1;
  tl.tween(wordsOut, 1, { at: tMust, dur: 0.9, ease: ease.enter });
  tl.tween(solo, 1, { at: tMust, dur: 0.7, ease: ease.enter });
  tl.tween(title, 1, { at: voice.on(9, 'choose') - 0.05, dur: 0.5, ease: ease.enter });
  const tNum = voice.on(9, 'numbers') - 0.1;
  tl.tween(callA, 1, { at: tNum, dur: 0.45, ease: ease.enter });
  tl.tween(callB, 1, { at: voice.on(9, 'estimate') - 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(callC, 1, { at: voice.on(9, 'formulas') - 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(bEst, 1, { at: voice.on(9, 'estimate') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(photoQ, 1, { at: voice.on(9, 'estimate') + 0.6, dur: 0.45, ease: ease.pop });
  tl.tween(bForm, 1, { at: voice.on(9, 'formulas') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rulePulse, 1, { at: voice.on(9, 'hole rule') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(rulePulse, 0, { at: voice.on(9, 'hole rule') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(q, 1, { at: voice.on(9, 'still open') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(costCap, 1, { at: voice.on(9, 'still open'), dur: 0.5, ease: ease.enter });

  // 10 · a top score at one size says nothing of another: the fixed flange, scored at 40 mm, is stretched and breaks;
  //      to see the design, change the program and run it again
  const t10 = voice.at(10);
  tl.tween(choiceOut, 1, { at: t10 + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(toFixed, 1, { at: t10 + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(sm, 1, { at: voice.on(10, 'top score') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(soloRuler, 1, { at: voice.on(10, 'one size') - 0.1, dur: 0.6, ease: ease.draw });
  const tAnother = voice.on(10, 'another');
  tl.tween(soloL, 64, { at: tAnother - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(smStale, 1, { at: tAnother + 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(soloCut, 1, { at: tAnother + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(pull, 1, { at: voice.on(10, 'change') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(sweep2, 1, { at: voice.on(10, 'run') - 0.1, dur: 1.0, ease: ease.linear });

  return {
    tl, D, life, pair, cxk, pairOut, lTags, l10, ruleBr, fixBr, rulerB, ghost, slide, share, union, meters, mFill, vals, stale, iouName, rule64, L, ruler, rulerGhost,
    sweep, goodRim, amberRim, belong, six, cut, lRib, ribTag, mPulse, frameK, tube, tubeDraw, bore, seal, sliver, lWeb, pairT, outside, tm,
    tmv, tmVal, shaft, count, cutLabels, tubeOut, wall, wallOp, lit6, wallZoom, gauge, endView, offMm, wordsOut, solo,
    bEst, bForm, rulePulse, title, q, choiceOut, callA, callB, callC, photoQ, costCap, sumCap, words, toFixed, soloL, soloCut, sm, smStale, soloRuler, pull, sweep2,
  };
}
const scene = buildScene();

/** The top face of the flange at length L (outline and holes). */
function topFace(v: View, L: number, holes: number[]) {
  const c = camera(v);
  return pathD([c.P([-L / 2, -W / 2, T]), c.P([L / 2, -W / 2, T]), c.P([L / 2, W / 2, T]), c.P([-L / 2, W / 2, T])]) +
    holes.map((hx) => pathD(ring(hx, T).map((p) => c.P(p)))).join('');
}

// ───────── the tube: the paper's example, a bushing 48 mm long, 10 mm outer and 4 mm inner radius ─────────
const TUBE_C = { x: 580, y: 318 };
const TS = 10.5;
const SMALL = [{ x: 410, label: 'open' }, { x: 740, label: 'sealed' }];
const SMALL_Y = 92;
const TSS = 3.6;
/** the tube's meter: lower, so the sum sits under its reading */
const TM = { y: 228, h: 200 };
/** the sum beside the tube's left end */
const SUM = { x0: 66, x1: 292, y: 236 };

/** The tube seen from outside: a lit cylinder lying on its side, its open end toward us on the left. */
function Outside({ x, y, s, op, glow }: { x: number; y: number; s: number; op: number; glow: number }) {
  if (op <= 0.001) return null;
  const len = 48 * s;
  const ro = 10 * s;
  const ri = 4 * s;
  const k = 0.3;
  const xl = -len / 2;
  const xr = len / 2;
  return (
    <g opacity={op} transform={`translate(${x},${y})`}>
      {glow > 0.01 && <rect x={xl - 16} y={-ro - 12} width={len + 32} height={2 * ro + 24} rx={18} fill={INK} opacity={0.1 * glow} />}
      <path d={`M${xl},${-ro}L${xr},${-ro}A${ro * k},${ro} 0 0 1 ${xr},${ro}L${xl},${ro}Z`} fill={`url(#${ID}-tube)`} />
      <path d={`M${xl},${-ro}L${xr},${-ro}`} stroke="#f2f8ff" strokeOpacity={0.7} strokeWidth={1.4} />
      <path d={`M${xl},${-ro}A${ro * k},${ro} 0 1 0 ${xl},${ro}A${ro * k},${ro} 0 1 0 ${xl},${-ro}Z M${xl},${-ri}A${ri * k},${ri} 0 1 1 ${xl},${ri}A${ri * k},${ri} 0 1 1 ${xl},${-ri}Z`}
        fillRule="evenodd" fill="#b8c8d6" stroke="#eef5fb" strokeWidth={1.2} />
      <ellipse cx={xl} cy={0} rx={ri * k} ry={ri} fill="#0d141c" />
    </g>
  );
}

/** The tube cut open along its length: two walls, the bore between them, the web and the shaft inside. */
function Section({ op, draw, bore, seal, shaft, sliver }: { op: number; draw: number; bore: number; seal: number; shaft: number; sliver: number }) {
  if (op <= 0.001) return null;
  const len = 48 * TS;
  const ro = 10 * TS;
  const ri = 4 * TS;
  const web = 1 * TS;
  const xl = -len / 2;
  const hatch: string[] = [];
  for (let x = xl - ro; x < len / 2; x += 14) {
    hatch.push(`M${x},${-ro}L${x + (ro - ri)},${-ri}M${x},${ri}L${x + (ro - ri)},${ro}`);
  }
  const shaftR = 3.5 * TS;
  const tip = lerp(xl - 120, -web / 2 - 1, shaft);
  const webX = lerp(len / 2 + 60, 0, seal);
  return (
    <g opacity={op} transform={`translate(${TUBE_C.x},${TUBE_C.y})`}>
      <defs>
        <clipPath id={`${ID}-draw`}>
          <rect x={xl - 4} y={-ro - 10} width={(len + 8) * draw} height={2 * ro + 20} />
        </clipPath>
        <clipPath id={`${ID}-walls`}>
          <rect x={xl} y={-ro} width={len} height={ro - ri} />
          <rect x={xl} y={ri} width={len} height={ro - ri} />
        </clipPath>
      </defs>
      <ellipse cx={0} cy={ro + 30} rx={len * 0.6} ry={22} fill="#000" opacity={0.35} />
      <g clipPath={`url(#${ID}-draw)`} opacity={1 - 0.72 * sliver}>
        {/* the bore: the far inside of the tube, in shadow */}
        <rect x={xl} y={-ri} width={len} height={2 * ri} fill={`url(#${ID}-borech)`} />
        {bore > 0.01 && <rect x={xl} y={-ri} width={len} height={2 * ri} fill={INK} opacity={0.18 * bore} />}
        {/* the cut walls, hatched */}
        <rect x={xl} y={-ro} width={len} height={ro - ri} fill={`url(#${ID}-tube)`} />
        <rect x={xl} y={ri} width={len} height={ro - ri} fill={`url(#${ID}-tube)`} />
        <path d={hatch.join('')} stroke="#33414f" strokeOpacity={0.55} strokeWidth={1.6} clipPath={`url(#${ID}-walls)`} />
        <path d={`M${xl},${-ro}L${len / 2},${-ro}M${xl},${ro}L${len / 2},${ro}`} stroke="#f2f8ff" strokeOpacity={0.7} strokeWidth={1.6} />
        <path d={`M${xl},${-ri}L${len / 2},${-ri}M${xl},${ri}L${len / 2},${ri}`} stroke="#dbe6f0" strokeOpacity={0.6} strokeWidth={1.4} />
        <path d={`M${xl},${-ro}L${xl},${-ri}M${xl},${ri}L${xl},${ro}M${len / 2},${-ro}L${len / 2},${-ri}M${len / 2},${ri}L${len / 2},${ro}`} stroke="#f2f8ff" strokeOpacity={0.6} strokeWidth={1.4} />
      </g>
      {/* the shaft, pushed in from the left */}
      {shaft > 0.001 && (
        <g opacity={clamp(shaft * 4)}>
          <rect x={tip - 300} y={-shaftR} width={300} height={2 * shaftR} fill={`url(#${ID}-rod)`} />
          <path d={`M${tip},${-shaftR}L${tip},${shaftR}`} stroke="#eef5fb" strokeWidth={2} />
          <Txt x={xl - 14} y={-ro - 2} size={28} anchor="end" weight={700}>shaft</Txt>
          <path d={`M${xl - 40},${-ro + 14}L${xl - 40},${-shaftR - 4}`} stroke={INK} strokeWidth={2} />
        </g>
      )}
      {/* the 1 mm web, bright white; on "sliver" it glows while the rest of the tube dims */}
      {seal > 0.001 && (
        <g opacity={clamp(seal * 3)}>
          {sliver > 0.01 && <rect x={webX - web / 2 - 16} y={-ri - 10} width={web + 32} height={2 * ri + 20} rx={10} fill="#ffffff" opacity={0.22 * sliver} />}
          <rect x={webX - web / 2 - 6} y={-ri} width={web + 12} height={2 * ri} fill="#ffffff" opacity={0.25 + 0.3 * sliver} />
          <rect x={webX - web / 2} y={-ri} width={web} height={2 * ri} fill="#ffffff" />
        </g>
      )}
    </g>
  );
}

function Cursor({ x, y, flip }: { x: number; y: number; flip: boolean }) {
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -1.5 : 1.5},1.5)`}>
      <path d="M14,8 L44,8 M36,1 L44,8 L36,15" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M0,0 L0,34 L9,26 L16,42 L22,39 L15,23 L27,23 Z" fill={INK} stroke="#0b1118" strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  // straight down from above, so construction lines stay square
  const yaw = 0;
  const L = s.get(S.L);
  const pair = s.get(S.pair);
  // they leave by fading where they stand: a slide to the left would cut their names at the edge
  const outX = -40 * s.get(S.pairOut);
  const cxv = lerp(650, CX, s.get(S.cxk));
  const vTop: View = { cx: cxv + outX, cy: TOP_Y, s: S2, yaw, elev: PLAN };
  const vBot: View = { cx: cxv + outX, cy: BOT_Y, s: S2, yaw, elev: PLAN };
  const ruleH = ruleHoles(L);
  const fixH = fixedHoles();
  const ribs = ribsFor(L);
  const cTop = camera(vTop);
  const cBot = camera(vBot);
  const nameX = cxv + outX - (L / 2) * S2 - 28;
  const pairOn = pair > 0.001 && s.get(S.pairOut) < 0.999;

  // the original, ghosted behind each, sliding into register
  const ghost = s.get(S.ghost);
  const slide = s.get(S.slide);
  const share = s.get(S.share);
  const union = s.get(S.union);
  const gx = slide * SLIDE;
  const score = iou(gx, 0);
  const mv = lerp(0, score, s.get(S.mFill));
  const ghostView = (v: View): View => ({ ...v, cx: v.cx + gx * S2 });
  // the outline of both together: the part and its ghost, which slides along x only
  const unionFace = (v: View) => {
    const c = camera(v);
    const x0 = Math.min(-20, -20 + gx);
    const x1 = Math.max(20, 20 + gx);
    return pathD([c.P([x0, -W / 2, T]), c.P([x1, -W / 2, T]), c.P([x1, W / 2, T]), c.P([x0, W / 2, T])]);
  };

  // the 6 mm gap on the fixed flange
  const belong = s.get(S.belong);
  const six = s.get(S.six);
  const d6 = dimension(vBot, 10, 16, R + 2.6);
  // outside the plate's right end, with a leader back to the right-hand ring
  const intendedAt = cBot.P([L / 2, R + 0.6, T]);
  const intendedFrom = cBot.P([16 + R * 0.75, R * 0.75, T]);

  // the frame around the size the score looked at
  const frameK = s.get(S.frameK);
  const fc = [cBot.P([-20, -W / 2, T]), cBot.P([20, -W / 2, T]), cBot.P([20, W / 2, 0]), cBot.P([-20, W / 2, 0])];
  const fx0 = Math.min(fc[0][0], fc[3][0]) - 12;
  const fx1 = Math.max(fc[1][0], fc[2][0]) + 12;
  const fy0 = Math.min(fc[0][1], fc[1][1]) - 10;
  const fy1 = Math.max(fc[2][1], fc[3][1]) + 10;
  const fsc = lerp(1.18, 1, Math.min(1, frameK));
  const fmx = (fx0 + fx1) / 2;
  const fmy = (fy0 + fy1) / 2;
  const corner = (x: number, y: number, sx: number, sy: number) => `M${x + sx * 30},${y}L${x},${y}L${x},${y + sy * 30}`;

  const meters = s.get(S.meters) * pair;
  const vals = s.get(S.vals);
  const stale = s.get(S.stale);

  // the tube
  const tubeOp = s.get(S.tube) * (1 - s.get(S.tubeOut));
  const tubeX = lerp(900, 0, s.get(S.tube));
  const pairT = s.get(S.pairT) * (1 - s.get(S.tubeOut));
  const tmOp = s.get(S.tm) * (1 - s.get(S.tubeOut));

  // the wall of benchmarks
  const wallOp = s.get(S.wallOp);
  const lit6 = s.get(S.lit6);

  // the words
  const wordsOp = 1 - s.get(S.wordsOut);
  const gauge = s.get(S.gauge) * wordsOp;
  const ringDraw = s.get(S.endView);
  const offMm = s.get(S.offMm);
  const wordsK = s.get(S.words);
  // the bore seen end-on, large in the middle: 4 mm radius, so 1 mm is a gap you can see
  const BV = { x: 640, y: 262, s: 34 };
  const br = 4 * BV.s;

  // estimate or formula, then the close
  const solo = s.get(S.solo);
  const choice = 1 - s.get(S.choiceOut);
  const toFixed = s.get(S.toFixed);
  const soloL = s.get(S.soloL);
  const pull = s.get(S.pull);
  const vSolo: View = {
    cx: lerp(SOLO9.cx, SOLO10.cx, toFixed), cy: lerp(SOLO9.cy, SOLO10.cy, toFixed), s: lerp(SOLO9.s, SOLO10.s, toFixed), yaw,
    elev: lerp(SOLO9.el, SOLO10.el, toFixed),
  };
  const cSolo = camera(vSolo);
  const soloLen = soloL + 3 * pull;
  const soloHoles = toFixed > 0.5 ? fixH : ruleHoles(soloLen);
  const bEst = s.get(S.bEst) * choice;
  const bForm = s.get(S.bForm) * choice;
  // the three callouts on the one flange
  const callA = s.get(S.callA) * choice;
  const callB = s.get(S.callB) * choice;
  const callC = s.get(S.callC) * choice;
  const rulePulse = s.get(S.rulePulse);
  const lightC = Math.max(bForm, rulePulse);
  const BR_Y = -W / 2 - 5;
  const dForm = dimension(vSolo, 0, 10, BR_Y);
  // the hole size: a diameter across the left hole, and a leader up to its words
  const hA = [cSolo.P([-10 - R, 0, T]), cSolo.P([-10 + R, 0, T])];
  const hTop = cSolo.P([-10, -R, T]);
  const A_AT: [number, number] = [500, 114];
  // the rib height: a bracket beside the right rib's front face, and a leader out to its words at the right
  const ribX = ribsFor(40)[1] + RW / 2 + 0.9;
  const rb0 = cSolo.P([ribX, W / 2, T]);
  const rb1 = cSolo.P([ribX, W / 2, T + RH]);
  const B_AT: [number, number] = [1052, 400];
  // the photo, at the left; the ? between it and the L/4 brackets
  const photoX = lerp(-260, 240, s.get(S.bEst));
  const ends = [cSolo.P([-soloLen / 2, 0, T]), cSolo.P([soloLen / 2, 0, T])];
  const soloLeft = cSolo.P([-soloLen / 2, -W / 2, T]);
  const sm = s.get(S.sm);
  const smStale = s.get(S.smStale);
  const soloRuler = s.get(S.soloRuler);

  return (
    <g>
      <defs>
        <FlangeDefs id={ID} />
        <linearGradient id={`${ID}-tube`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dce7f1" />
          <stop offset="0.3" stopColor="#a9bccd" />
          <stop offset="0.75" stopColor="#5b6e80" />
          <stop offset="1" stopColor="#2a3644" />
        </linearGradient>
        <linearGradient id={`${ID}-borech`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d141c" />
          <stop offset="1" stopColor="#36485a" />
        </linearGradient>
        <linearGradient id={`${ID}-rod`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0f5fa" />
          <stop offset="0.45" stopColor="#9fb0c0" />
          <stop offset="1" stopColor="#3a4654" />
        </linearGradient>
      </defs>

      {pairOn && (
        <g opacity={pair * (1 - s.get(S.pairOut))}>
          <Pool id={ID} x={cxv + outX} y={(TOP_Y + BOT_Y) / 2 + 30} rx={520} ry={300} />
          {/* the rule flange */}
          <Flange id={ID} view={vTop} L={L} holes={ruleH} ribs={ribs} />
          <Sweep id={ID} view={vTop} L={L} u={s.get(S.sweep)} />
          <Draft view={vTop} L={L} holes={ruleH} color={RULE} width={1.8 + 0.8 * s.get(S.goodRim)} opacity={0.9} glow={s.get(S.goodRim)} />
          {ruleH.map((hx, i) => <Dim key={i} view={vTop} xa={0} xb={hx} y={-7.5} color={RULE} width={3} ext={false} u={s.get(S.ruleBr)} />)}
          {/* the fixed flange */}
          <Flange id={ID} view={vBot} L={L} holes={fixH} ribs={ribs} cut={s.get(S.cut)} rim={s.get(S.amberRim)} rimColor={FIXED} />
          <Draft view={vBot} L={L} holes={fixH} color={FIXED} width={1.8} opacity={0.9} />
          {fixH.map((hx, i) => <Dim key={i} view={vBot} xa={0} xb={hx} y={-7.5} color={FIXED} width={3} ext={false} u={s.get(S.fixBr)} />)}
          {/* where the fixed holes were meant to go, and the gap */}
          {belong > 0.001 && (
            <g opacity={belong}>
              {ruleH.map((hx, i) => (
                <path key={i} d={pathD(ring(hx, T, R, 48).map((p) => cBot.P(p)))} fill="none" stroke={INK} strokeWidth={2.4} strokeDasharray="6 5" />
              ))}
              <path d={`M${intendedFrom[0]},${intendedFrom[1]} L${intendedAt[0] + 14},${intendedAt[1]}`} stroke={INK} strokeWidth={1.4} strokeOpacity={0.8} fill="none" />
              <Txt x={intendedAt[0] + 20} y={intendedAt[1] + 8} size={24} anchor="start" weight={650}>intended</Txt>
            </g>
          )}
          <Dim view={vBot} xa={16} xb={10} y={R + 2.6} color={INK} u={six} width={2.6} ext={false} />
          <Txt x={d6.mid[0]} y={d6.mid[1] + 24} size={30} weight={750} opacity={clamp(six * 2 - 1)}>6 mm</Txt>
          {s.get(S.ribTag) > 0.001 && (() => {
            const ra = cBot.P([ribs[0], W / 2, 0]);
            const rb = cBot.P([ribs[1], W / 2, 0]);
            const ty = ra[1] + 34;
            return (
              <g opacity={s.get(S.ribTag)}>
                <path d={`M${ra[0]},${ra[1] + 6}L${ra[0]},${ty - 14}M${rb[0]},${rb[1] + 6}L${rb[0]},${ty - 14}`} stroke={INK} strokeWidth={2} strokeLinecap="round" />
                <Txt x={(ra[0] + rb[0]) / 2} y={ty + 4} size={24} weight={650}>ribs scaled with the plate in this drawing</Txt>
              </g>
            );
          })()}

          {/* the original, ghosted: the volume both share (shaded), inside the outline they cover together */}
          {ghost > 0.001 && [vTop, vBot].map((v, i) => (
            <g key={i}>
              <clipPath id={`${ID}-part-${i}`}>
                <path d={topFace(v, 40, ruleHoles(40))} fillRule="evenodd" clipRule="evenodd" />
              </clipPath>
              {share > 0.001 && (
                <path d={topFace(ghostView(v), 40, ruleHoles(40))} fillRule="evenodd" fill={RULE} opacity={0.5 * share} clipPath={`url(#${ID}-part-${i})`} />
              )}
              <path d={topFace(ghostView(v), 40, ruleHoles(40))} fillRule="evenodd" fill="none"
                stroke="#ffffff" strokeWidth={2.6} strokeDasharray="8 6" opacity={ghost * 0.85 * (1 - 0.6 * union)} />
              {union > 0.001 && <path d={unionFace(v)} fill="none" stroke="#ffffff" strokeWidth={3.4} opacity={union} />}
            </g>
          ))}
          <Txt x={camera(ghostView(vTop)).P([20, -W / 2, T])[0] + 40} y={TOP_Y - 82} size={26} anchor="start" color={INK} weight={650} opacity={ghost}>original</Txt>
          {/* named once, on the top pair */}
          {(() => {
            const sh = cTop.P([12.5, 7.5, T]);
            const tg = cTop.P([Math.max(20, 20 + gx), 0, T]);
            return (
              <g>
                <Txt x={sh[0]} y={sh[1]} size={28} weight={750} opacity={share * ghost}>shared</Txt>
                <Txt x={tg[0] + 16} y={tg[1]} size={28} anchor="start" weight={750} opacity={union * ghost}>together</Txt>
              </g>
            );
          })()}
          <Txt x={cxv + outX} y={RULER_Y} size={22} color={DIM} weight={500} italic opacity={clamp(slide * 3) * ghost}>shifted to show the idea</Txt>

          {/* names and their numbers */}
          <Txt x={nameX} y={TOP_Y - 18} size={34} anchor="end" color={RULE} weight={700}>rule</Txt>
          <Txt x={nameX} y={TOP_Y + 20} size={30} anchor="end" color={RULE} weight={650} opacity={s.get(S.lTags)}>{`L/4 = ${Math.round(L / 4)} mm`}</Txt>
          <Txt x={nameX} y={BOT_Y - 18} size={34} anchor="end" color={FIXED} weight={700}>fixed</Txt>
          <Txt x={nameX} y={BOT_Y + 20} size={30} anchor="end" color={FIXED} weight={650} opacity={s.get(S.l10)}>10 mm</Txt>
        </g>
      )}

      {/* line 0: the bottom plate's own 40 mm ruler (the top one's is the shared ruler below) */}
      <Ruler view={vBot} L={L} opacity={s.get(S.rulerB) * pair} label={`${Math.round(L)} mm`} labelSize={28} />
      {/* the shared ruler between them */}
      <Ruler view={{ cx: cxv, cy: RULER_Y - (W / 2 + 5) * S2, s: S2, yaw, elev: PLAN }} L={L} opacity={s.get(S.ruler)}
        label={`${Math.round(L)} mm`} labelSize={28} ghostL={40} ghostLabel="" ghostOpacity={s.get(S.rulerGhost)} />

      {/* the frame: what the score looks at */}
      {frameK > 0.001 && (
        <g opacity={clamp(frameK * 2)} transform={`translate(${fmx},${fmy}) scale(${fsc}) translate(${-fmx},${-fmy})`}>
          <path d={topFace(vBot, 40, fixedHoles())} fillRule="evenodd" fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={1.8} strokeDasharray="4 5" />
          <path d={corner(fx0, fy0, 1, 1) + corner(fx1, fy0, -1, 1) + corner(fx1, fy1, -1, -1) + corner(fx0, fy1, 1, -1)}
            fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <Txt x={fmx} y={fy1 + 26} size={28} weight={700}>at rest</Txt>
        </g>
      )}

      {/* the meters: both are overlap scores. After the resize the rule's is read again at 64 mm, once it has run;
          the fixed one's is plainly the 40 mm reading */}
      {meters > 0.001 && [M1, M2].map((m, i) => {
        const g = i === 1 ? stale : 0;
        return (
          <g key={i}>
            <Meter x={MX} y={m.y} h={m.h} v={mv} opacity={meters} grey={g} pulse={i === 1 ? s.get(S.mPulse) : 0} />
            <Txt x={MX + 28} y={m.y + 20} size={40} anchor="start" weight={750} color={g > 0.5 ? DIM : INK} opacity={vals * meters}>1.000</Txt>
          </g>
        );
      })}
      <Txt x={MX} y={M1.y + M1.h + 24} size={24} color={INK} weight={650} opacity={s.get(S.rule64) * meters}>our expectation at 64 mm</Txt>
      <Txt x={MX} y={M1.y + M1.h + 76} size={24} color={METER} weight={650} opacity={meters}>overlap score</Txt>
      <Txt x={MX} y={M1.y + M1.h + 104} size={20} color={DIM} weight={550} italic opacity={s.get(S.iouName) * meters}>volumetric IoU in the paper</Txt>
      <Txt x={MX} y={M2.y + M2.h + 26} size={24} color={INK} weight={650} opacity={stale * meters}>scored at 40 mm</Txt>

      {/* the tube: open and sealed from outside, and cut open */}
      {tubeOp > 0.001 && (
        <g transform={`translate(${tubeX},0)`}>
          <Section op={tubeOp} draw={s.get(S.tubeDraw)} bore={s.get(S.bore)} seal={s.get(S.seal)} shaft={s.get(S.shaft)} sliver={s.get(S.sliver)} />
          <Txt x={TUBE_C.x - 24 * TS} y={TUBE_C.y - 10 * TS - 26} size={30} anchor="start" weight={650} opacity={tubeOp * s.get(S.tubeDraw) * s.get(S.cutLabels)}>bushing, cut open</Txt>
          {s.get(S.lWeb) * s.get(S.cutLabels) > 0.001 && (
            <g opacity={s.get(S.lWeb) * tubeOp * s.get(S.cutLabels)}>
              <path d={`M${TUBE_C.x + 6},${TUBE_C.y - 4 * TS - 2}L${TUBE_C.x + 70},${TUBE_C.y - 10 * TS - 14}`} stroke="#ffffff" strokeWidth={2} />
              <Txt x={TUBE_C.x + 76} y={TUBE_C.y - 10 * TS - 28} size={28} anchor="start" weight={700}>1 mm wall</Txt>
            </g>
          )}
          <Txt x={TUBE_C.x + 24 * TS} y={TUBE_C.y + 10 * TS + 34} size={22} anchor="end" color={DIM} weight={500} italic opacity={tubeOp * s.get(S.tubeDraw)}>the paper's example</Txt>
        </g>
      )}
      {SMALL.map((sm2, i) => {
        const op = i === 0 ? tubeOp * clamp(s.get(S.tubeDraw) * 2) : pairT;
        if (op <= 0.001) return null;
        return (
          <g key={i} transform={`translate(${tubeX},0)`}>
            <Outside x={sm2.x} y={SMALL_Y} s={TSS} op={op} glow={s.get(S.outside)} />
            <Txt x={sm2.x + 24 * TSS + 18} y={SMALL_Y + 2} size={26} anchor="start" weight={650} opacity={op}>{sm2.label}</Txt>
            <Txt x={sm2.x} y={SMALL_Y + 10 * TSS + 34} size={30} weight={750} color={i === 0 ? INK : BAD} opacity={op * s.get(S.count)}>{`holes: ${1 - i}`}</Txt>
          </g>
        );
      })}
      <Meter x={1080} y={TM.y} h={TM.h} v={s.get(S.tmv)} opacity={tmOp} />
      <Txt x={1080} y={150} size={44} weight={750} opacity={s.get(S.tmVal) * tmOp}>0.996</Txt>
      <Txt x={1080} y={194} size={24} color={INK} weight={600} opacity={s.get(S.tmVal) * tmOp}>4,032 ÷ 4,048</Txt>
      <Txt x={1080} y={TM.y + TM.h + 34} size={24} color={METER} weight={650} opacity={tmOp}>overlap score</Txt>
      {/* what the sliver is worth: the web, the open tube, and the two together (the sealed tube) */}
      {s.get(S.sumCap) * tubeOp > 0.001 && (
        <g opacity={s.get(S.sumCap) * tubeOp} transform={`translate(${tubeX},0)`}>
          {[['wall', '16', '#ffffff'], ['tube', '4,032', DIM], ['together', '4,048', INK]].map(([name, n, c], i) => (
            <Txt key={i} x={SUM.x0} y={SUM.y + i * 38 + (i === 2 ? 10 : 0)} size={26} anchor="start" color={c} weight={i === 1 ? 600 : 750}>
              {name}
              <tspan x={SUM.x1} textAnchor="end" fontFamily={MONO}>{n}</tspan>
            </Txt>
          ))}
          <path d={`M${SUM.x0},${SUM.y + 57}L${SUM.x1},${SUM.y + 57}`} stroke={DIM} strokeOpacity={0.6} strokeWidth={1.4} />
          <Txt x={SUM.x0} y={SUM.y + 120} size={20} anchor="start" color={DIM} weight={500}>wall 16 of 4,048:</Txt>
          <Txt x={SUM.x0} y={SUM.y + 146} size={20} anchor="start" color={DIM} weight={500}>our arithmetic</Txt>
        </g>
      )}

      {/* the 71 benchmarks; six check topology */}
      {wallOp > 0.001 && (
        <g opacity={wallOp}>
          <g transform={`translate(420,300) scale(${1 + 0.035 * s.get(S.wallZoom)}) translate(-420,-300)`}>
            <BenchWall fill={s.get(S.wall)} lit={SIX} litK={lit6} />
          </g>
          <Txt x={BENCH_TEXT_X} y={200} size={120} weight={800} opacity={clamp(1 - lit6 * 2)}>71</Txt>
          <Txt x={BENCH_TEXT_X} y={200} size={120} weight={800} color={RULE} opacity={clamp(lit6 * 2 - 1)}>6</Txt>
          <Txt x={BENCH_TEXT_X} y={285} size={30} color={DIM} weight={600} opacity={clamp(1 - lit6 * 2)}>benchmarks</Txt>
          <Txt x={BENCH_TEXT_X} y={285} size={30} color={INK} weight={650} opacity={clamp(lit6 * 2 - 1)}>of 71 check topology</Txt>
          <Txt x={BENCH_TEXT_X} y={332} size={22} color={DIM} weight={600} opacity={clamp(lit6 * 2 - 1)}>topology, such as</Txt>
          <Txt x={BENCH_TEXT_X} y={360} size={22} color={DIM} weight={600} opacity={clamp(lit6 * 2 - 1)}>the hole count</Txt>
        </g>
      )}

      {/* the bore where it belongs, a penalty that reads 0, and the same bore 1 mm off */}
      {ringDraw > 0.001 && wordsOp > 0.001 && (
        <g opacity={wordsOp}>
          <Txt x={BV.x} y={BV.y - br - 34} size={28} weight={650} opacity={clamp(ringDraw * 2)}>the bore</Txt>
          {/* a line of words with a number in it: the number is one more word, no heavier than its neighbours */}
          {wordsK > 0.001 && (() => {
            let x = BV.x - br - 44 - TOKENS.reduce((a, w) => a + w.length * 14.5 + 28, 0) - 10 * (TOKENS.length - 1);
            const y = BV.y + 30 * (1 - wordsK);
            return (
              <g opacity={wordsK}>
                {TOKENS.map((w, i) => {
                  const cw = w.length * 14.5 + 28;
                  const x0 = x;
                  x += cw + 10;
                  return (
                    <g key={i}>
                      <rect x={x0} y={y - 22} width={cw} height={44} rx={10} fill="#1a2530" stroke={DIM} strokeOpacity={0.6} strokeWidth={1.4} />
                      <Txt x={x0 + cw / 2} y={y + 1} size={26} weight={600}>{w}</Txt>
                    </g>
                  );
                })}
              </g>
            );
          })()}
          <circle cx={BV.x} cy={BV.y} r={br} fill="none" stroke={INK} strokeWidth={4} pathLength={1}
            strokeDasharray={ringDraw < 1 ? `${ringDraw} 1` : undefined} transform={`rotate(-90 ${BV.x} ${BV.y})`} />
          {offMm > 0.001 && (
            <g opacity={clamp(offMm * 4)}>
              <circle cx={BV.x + offMm * BV.s} cy={BV.y} r={br} fill="none" stroke={FIXED} strokeWidth={7} />
              <g opacity={clamp(offMm * 3 - 2)}>
                <path d={`M${BV.x + br + 4},${BV.y}L${BV.x + br + BV.s - 6},${BV.y}M${BV.x + br + BV.s - 13},${BV.y - 6}L${BV.x + br + BV.s - 6},${BV.y}L${BV.x + br + BV.s - 13},${BV.y + 6}`}
                  fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                <Txt x={BV.x + br + BV.s + 18} y={BV.y} size={30} anchor="start" weight={750}>1 mm</Txt>
              </g>
            </g>
          )}
        </g>
      )}
      {gauge > 0.001 && (() => {
        const gy = BV.y + br + 62;
        const g0 = BV.x - 150;
        return (
          <g opacity={gauge}>
            <path d={`M${g0},${gy}L${g0 + 300},${gy}`} stroke={INK} strokeOpacity={0.35} strokeWidth={10} strokeLinecap="round" />
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={i} d={`M${g0 + i * 75},${gy - 14}L${g0 + i * 75},${gy - 8}`} stroke={INK} strokeOpacity={0.5} strokeWidth={2} />
            ))}
            <path d={`M${g0},${gy - 22}L${g0},${gy + 22}`} stroke={BAD} strokeWidth={4} strokeLinecap="round" />
            <Txt x={g0 + 322} y={gy + 1} size={36} anchor="start" weight={800}>0</Txt>
            <Txt x={BV.x} y={gy + 44} size={26} weight={650}>penalty for the error</Txt>
          </g>
        );
      })()}

      {/* estimate or formula, then the fixed flange broken by a resize */}
      {solo > 0.001 && (
        <g opacity={solo}>
          <Pool id={ID} x={vSolo.cx} y={vSolo.cy + 40} rx={soloLen * vSolo.s} ry={260} />
          <Flange id={ID} view={vSolo} L={soloLen} holes={soloHoles} ribs={ribsFor(soloLen)} cut={s.get(S.soloCut)} />
          <Sweep id={ID} view={vSolo} L={soloLen} u={s.get(S.sweep2)} />
          <Draft view={vSolo} L={soloLen} holes={soloHoles} color={FIXED} width={2} opacity={0.9 * clamp(toFixed * 2 - 1)} />
          {/* the hole size: given in the input, so copy it */}
          {callA > 0.001 && (
            <g opacity={callA}>
              <path d={`M${hA[0][0]},${hA[0][1]}L${hA[1][0]},${hA[1][1]}`} stroke={INK} strokeWidth={2.4} />
              <path d={`M${hA[0][0]},${hA[0][1] - 8}L${hA[0][0]},${hA[0][1] + 8}M${hA[1][0]},${hA[1][1] - 8}L${hA[1][0]},${hA[1][1] + 8}`} stroke={INK} strokeWidth={2.4} />
              <path d={`M${A_AT[0] + 10},${A_AT[1] + 18}L${hTop[0]},${hTop[1] - 6}`} stroke={INK} strokeOpacity={0.8} strokeWidth={1.6} />
              <Txt x={A_AT[0]} y={A_AT[1]} size={24} weight={650}>given in the input: just copy it</Txt>
            </g>
          )}
          {/* the rib height: only in a photo, so fit it */}
          {callB > 0.001 && (
            <g opacity={callB}>
              {(() => {
                const ax = rb0[0] + 8;
                const up = rb1[1] < rb0[1] ? -1 : 1;
                const hd = 9;
                return (
                  <path d={`M${ax},${rb0[1]}L${ax},${rb1[1]}M${ax - hd},${rb0[1] + up * hd}L${ax},${rb0[1]}L${ax + hd},${rb0[1] + up * hd}M${ax - hd},${rb1[1] - up * hd}L${ax},${rb1[1]}L${ax + hd},${rb1[1] - up * hd}`}
                    fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
                );
              })()}
              <path d={`M${rb0[0] + 14},${(rb0[1] + rb1[1]) / 2}L${B_AT[0] - 12},${B_AT[1] + 2}`} stroke={INK} strokeOpacity={0.8} strokeWidth={1.6} />
              <Txt x={B_AT[0]} y={B_AT[1] - 30} size={26} anchor="start" weight={750}>estimate:</Txt>
              <Txt x={B_AT[0]} y={B_AT[1] + 2} size={24} anchor="start" weight={650}>fit it,</Txt>
              <Txt x={B_AT[0]} y={B_AT[1] + 32} size={24} anchor="start" weight={650}>as from a photo</Txt>
            </g>
          )}
          {/* the hole spacing: a rule, L/4 from the middle to each hole */}
          {callC > 0.001 && (
            <g opacity={callC}>
              {[10, -10].map((hx) => (
                <Dim key={hx} view={vSolo} xa={0} xb={hx} y={BR_Y} color={RULE} width={2.4 + 1.6 * lightC} ext={false} opacity={0.6 + 0.4 * lightC} />
              ))}
              {lightC > 0.01 && [10, -10].map((hx) => (
                <Dim key={'g' + hx} view={vSolo} xa={0} xb={hx} y={BR_Y} color={RULE} width={10} ext={false} opacity={0.22 * lightC} />
              ))}
              <Txt x={dForm.mid[0]} y={dForm.mid[1] - 30} size={28 + 4 * rulePulse} color={RULE} weight={750}>formula: a rule, L/4</Txt>
            </g>
          )}
          <Txt x={B_AT[0]} y={B_AT[1] + 78} size={22} anchor="start" color={DIM} weight={500} italic opacity={callA}>an example</Txt>
          {/* the photo a model must estimate from, with a dashed ? on its rib height */}
          <PhotoCard id={ID} x={photoX} y={330} w={400} op={bEst} ribQ={s.get(S.photoQ)} qSize={60} qStroke={3.6} />
          {/* still open: a ? between the photo's dashed bracket and the L/4 brackets */}
          <Txt x={482} y={212} size={64} weight={800} opacity={s.get(S.q) * choice}>?</Txt>
          <Txt x={640} y={548} size={28} weight={650} opacity={s.get(S.costCap) * choice}>finer numbers help with given values only</Txt>
          <Txt x={640} y={56} size={44} weight={750} opacity={s.get(S.title) * choice}>Estimate or formula?</Txt>
          {/* the fixed program, scored at 40 mm, stretched */}
          <Txt x={soloLeft[0] - 14} y={soloLeft[1] + 10} size={32} anchor="end" color={FIXED} weight={700} opacity={toFixed}>fixed</Txt>
          <Ruler view={vSolo} L={soloL} u={soloRuler} opacity={Math.min(1, soloRuler * 3)} label={`${Math.round(soloL)} mm`} labelSize={28} />
          {pull > 0.001 && (
            <g opacity={clamp(pull * 3)}>
              <Cursor x={ends[0][0] - 10} y={ends[0][1] - 4} flip />
              <Cursor x={ends[1][0] + 10} y={ends[1][1] - 4} flip={false} />
            </g>
          )}
        </g>
      )}
      <Meter x={1110} y={200} h={230} v={1} opacity={sm} grey={smStale} />
      <Txt x={1110} y={160} size={42} weight={750} color={smStale > 0.5 ? DIM : INK} opacity={sm}>1.000</Txt>
      <Txt x={1110} y={460} size={24} color={METER} weight={650} opacity={sm}>overlap score</Txt>
      <Txt x={1110} y={494} size={22} color={DIM} weight={600} opacity={sm * smStale}>scored at 40 mm</Txt>
    </g>
  );
}

export const vizScene = () => scene;

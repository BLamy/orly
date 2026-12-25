// Holes That Follow, chapter 4: the proposed test. A size dial beside the flange: change it, run it again, and
// compare with a reference. The rule flange holds; the fixed one breaks; only 1 of 71 benchmarks does anything like it.
// The answer is the two flanges from chapter 2: identical at 40 mm, told apart only by the resize.
import { interpolateRgb } from 'd3';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  BENCH_TEXT_X,
  BenchWall,
  DIM,
  Dial,
  Dim,
  Draft,
  FIXED,
  FONT,
  Flange,
  FlangeDefs,
  GOOD,
  INK,
  METER,
  Meter,
  PLAN,
  PaperTag,
  PhotoCard,
  Ruler,
  Pool,
  R,
  RH,
  RULE,
  RW,
  Sweep,
  T,
  Txt,
  W,
  benchTile,
  BENCH,
  camera,
  clamp,
  fixedHoles,
  stag,
  lerp,
  pathD,
  ribsFor,
  ring,
  ruleHoles,
} from './cast';
import type { Pt, View } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'holes-that-follow-4';
type Frame = { cx: number; cy: number; s: number };
const HOME: Frame = { cx: 720, cy: 290, s: 11 };
const COMPARE: Frame = { cx: 720, cy: 380, s: 7.8 };
/** line 4: a little smaller, so the reason fits above the plate and the verdict beside it */
const FAIL: Frame = { cx: 700, cy: 320, s: 9.4 };
/** the ruler under the plate in lines 3 and 4, mm from the plate's middle */
const RUL4 = W / 2 + 4;
const REF_CY = 165;
/** line 8: rule above, fixed below; centered, then (on "looked identical") the 64 mm pair moves to the right half and
 *  a copy at 40 mm takes the left half. Same scale in both halves, so the two lengths compare truly. */
const P8 = { cx: 640, lx: 340, rx: 940, top: 196, bot: 404, s: 6.4 };
/** ruler depth, mm from the plate's middle: just under the top plate, between the two */
const RUL = W / 2 + 3;
/** line 9: the rule and fixed flanges side by side, their inner ends fixed so they grow outward, away from the meters */
const CLOSE = { lIn: 462, rIn: 818, y: 340, s: 6.2 };
/** line 9's dial, small, between the title and the meters */
const DIAL9 = { x: 640, y: 205, r: 24 };
/** line 2: the card of named parameters, above the dial; the hidden edit and the model's eye below it */
const PARAMS = { x: 190, y: 150, w: 250, h: 96 };
const HIDE = { env: 92, wall: 290, eye: 340, y: 474 };
/** the limits: the part a little smaller and to the left, so two checklists fit beside it */
const LIMITS: Frame = { cx: 560, cy: 290, s: 8.5 };
const CARD_A = { x: 840, y: 290 };
const CARD_B = { x: 1120, y: 290 };
const DIAL = { x: 190, y: 300 };
const turnFor = (L: number) => 0.1 + ((L - 40) / 40) * 0.8;
const ONE = 31;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  const frame = tl.channel<Frame>('frame', HOME);
  const paper = tl.channel('paper', 0);
  const part = tl.channel('part', 0);
  const L = tl.channel('L', 40);
  const amber = tl.channel('amber', 0);
  const sweep = tl.channel('sweep', 0);
  const sweep2 = tl.channel('sweep2', 0);
  const rings = tl.channel('rings', 0);
  const lHeld = tl.channel('lHeld', 0);
  const look = tl.channel('look', 0);
  const ruler = tl.channel('ruler', 0);
  const tagCut = tl.channel('tagCut', 0);
  const pulse = tl.channel('pulse', 0);
  const byAuthors = tl.channel('byAuthors', 0);
  const twoCap = tl.channel('twoCap', 0);
  const dial = tl.channel('dial', 0);
  const lit = tl.channel('lit', 0);
  const intent = tl.channel('intent', 0);
  const holeGlow = tl.channel('holeGlow', 0);
  const dims = tl.channel('dims', 0);
  const secret = tl.channel('secret', 0);
  const wide = tl.channel('wide', 0);
  const open = tl.channel('open', 0);
  const ref = tl.channel('ref', 0);
  const align = tl.channel('align', 0);
  const ribsOk = tl.channel('ribsOk', 0);
  const grey = tl.channel('grey', 0);
  const link = tl.channel('link', 1);
  const cut = tl.channel('cut', 0);
  const cross = tl.channel('cross', 0);
  const tiles = tl.channel('tiles', 0);
  const tilesOp = tl.channel('tilesOp', 0);
  const lBench = tl.channel('lBench', 0);
  const big71 = tl.channel('big71', 0);
  const one = tl.channel('one', 0);
  const partly = tl.channel('partly', 0);
  const proposal = tl.channel('proposal', 0);
  const page = tl.channel('page', 0);
  const page2 = tl.channel('page2', 0);
  const marks = tl.channel('marks', 0);
  const sameQ = tl.channel('sameQ', 0);
  const photo = tl.channel('photo', 0);
  const marked = tl.channel('marked', 1);
  const noParams = tl.channel('noParams', 0);
  const choice7 = tl.channel('choice7', 0);
  // the answer
  const pair = tl.channel('pair', 0);
  const pairL = tl.channel('pairL', 40);
  const pSweep = tl.channel('pSweep', 0);
  const pRings = tl.channel('pRings', 0);
  const pCut = tl.channel('pCut', 0);
  const pCross = tl.channel('pCross', 0);
  const split = tl.channel('split', 0);
  const belong = tl.channel('belong', 0);
  const pRul = tl.channel('pRul', 0);
  const arrow = tl.channel('arrow', 0);
  const cap40 = tl.channel('cap40', 0);
  const cap64 = tl.channel('cap64', 0);
  const pHeld = tl.channel('pHeld', 0);
  // line 2's card, line 6's tag, line 7's photo brackets, line 9's dial and caption
  const params = tl.channel('params', 0);
  const paramLink = tl.channel('paramLink', 0);
  const exTag = tl.channel('exTag', 0);
  const photoQ = tl.channel('photoQ', 0);
  const dial9 = tl.channel('dial9', 0);
  const scored = tl.channel('scored', 0);
  // the close
  const close = tl.channel('close', 0);
  const words = tl.channel('words', 0);
  const meter = tl.channel('meter', 0);
  const verdict9 = tl.channel('verdict9', 0);
  const copyOut = tl.channel('copyOut', 0);

  // 0 · the survey's authors, named; the dial turns on "changing it", the sweep on "running it again", and on
  //     "comparing" a mark over each hole (no title: the instruction is said, not written again)
  tl.tween(paper, 1, { at: voice.on(0, 'authors') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(paper, 0, { at: voice.on(0, 'changing') - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(part, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(dial, 1, { at: 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(L, 64, { at: voice.on(0, 'changing') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(sweep, 1, { at: voice.on(0, 'running') - 0.05, dur: 1.1, ease: ease.linear });
  tl.tween(look, 1, { at: voice.on(0, 'comparing') - 0.05, dur: 0.5, ease: ease.draw });

  // 1 · write the intent down: holes at L/4
  const t1 = voice.at(1);
  tl.tween(look, 0, { at: t1 - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(L, 40, { at: t1, dur: 1.1, ease: ease.move });
  tl.tween(intent, 1, { at: voice.on(1, 'intent') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(holeGlow, 1, { at: voice.on(1, 'mounting') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dims, 1, { at: voice.on(1, 'quarter') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(holeGlow, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.enter });

  // 2 · name the numbers allowed to change: a card, "named parameters", opens above the dial with one entry, length; on
  //     "length" the dial lights and a thin line joins it to that entry; on "hidden" the sealed envelope sits beside the
  //     dial, behind a wall from the model's eye
  tl.tween(params, 1, { at: voice.on(2, 'Name the numbers') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(lit, 1, { at: voice.on(2, 'length') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(paramLink, 1, { at: voice.on(2, 'length') - 0.05, dur: 0.5, ease: ease.draw });
  tl.tween(secret, 1, { at: voice.on(2, 'hidden') - 0.1, dur: 0.6, ease: ease.enter });
  // the hidden edit is a resize: its arrow stretches on the word, and again on "test"
  tl.tween(wide, 1, { at: voice.on(2, 'resize') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(wide, 2, { at: voice.on(2, 'test') - 0.05, dur: 1.0, ease: ease.linear });

  // 3 · change that number and run it again; compare with a reference: did the holes move as asked (only now the green
  //     rings and "held"), and did anything else shift?
  const t3 = voice.at(3);
  tl.tween(open, 1, { at: t3, dur: 0.5, ease: ease.move });
  // a ruler under the plate reads 40 mm, and stretches with it on "change that number" (the written intent makes room)
  tl.tween(intent, 0, { at: t3 - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(ruler, 1, { at: t3 + 0.05, dur: 0.5, ease: ease.enter });
  // the hidden edit clears as it is used, before the ruler's end reaches it
  tl.tween(secret, 0, { at: voice.on(3, 'change') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(L, 64, { at: voice.on(3, 'change') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(sweep2, 1, { at: voice.on(3, 'run') - 0.05, dur: 1.1, ease: ease.linear });
  tl.tween(dims, 0, { at: voice.on(3, 'Compare') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(params, 0, { at: voice.on(3, 'Compare') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(paramLink, 0, { at: voice.on(3, 'Compare') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(frame, COMPARE, { at: voice.on(3, 'Compare') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(ref, 1, { at: voice.on(3, 'reference') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(align, 1, { at: voice.on(3, 'did the holes') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(rings, 1, { at: voice.on(3, 'did the holes') + 0.3, dur: 0.7, ease: ease.draw });
  tl.tween(lHeld, 1, { at: voice.on(3, 'asked') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(ribsOk, 1, { at: voice.on(3, 'accident') - 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(lit, 0, { at: voice.end(3), dur: 0.5, ease: ease.enter });

  // 4 · no number to change, or one that breaks: fails
  const t4 = voice.at(4);
  for (const c of [rings, lHeld, ribsOk, ref, align]) tl.tween(c, 0, { at: t4 - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(frame, FAIL, { at: t4 - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(L, 40, { at: t4 - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(amber, 1, { at: t4, dur: 0.6, ease: ease.enter });
  tl.tween(grey, 1, { at: voice.on(4, 'no number') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(link, 0, { at: voice.on(4, 'no number') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(grey, 0, { at: voice.on(4, 'or') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(link, 1, { at: voice.on(4, 'or') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(L, 64, { at: voice.on(4, 'or') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(cut, 1, { at: voice.on(4, 'breaks') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cross, 1, { at: voice.on(4, 'fails') - 0.1, dur: 0.5, ease: ease.pop });
  // from "breaks" the cut marks (and, once it lands, the cross) pulse slowly to the end of the line; the reason in words
  const tBreaks = voice.on(4, 'breaks') - 0.1;
  tl.tween(tagCut, 1, { at: tBreaks + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: tBreaks + 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.enter });

  // 5 · few benchmarks do this: the wall comes in on "Few benchmarks"; of 71, only one rebuilds, and only partly
  const tFew = voice.on(5, 'Few');
  tl.tween(tilesOp, 1, { at: tFew - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(tiles, 1, { at: tFew - 0.1, dur: voice.on(5, 'seventy-one') - (tFew - 0.1), ease: ease.linear });
  tl.tween(part, 0, { at: tFew + 0.25, dur: 0.45, ease: ease.enter });
  tl.tween(dial, 0, { at: tFew + 0.25, dur: 0.45, ease: ease.enter });
  tl.tween(cross, 0, { at: tFew + 0.25, dur: 0.45, ease: ease.enter });
  tl.tween(tagCut, 0, { at: tFew + 0.25, dur: 0.45, ease: ease.enter });
  tl.tween(ruler, 0, { at: tFew + 0.25, dur: 0.45, ease: ease.enter });
  tl.tween(lBench, 1, { at: voice.on(5, 'benchmarks') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(big71, 1, { at: voice.on(5, 'seventy-one') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(one, 1, { at: voice.on(5, 'only one') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(partly, 1, { at: voice.on(5, 'partly') - 0.1, dur: 0.5, ease: ease.enter });

  // 6 · two limits: the checklist card arrives tagged "a proposal"; on "labeled" its ticks and crosses are written in,
  //     under one caption that stays while either card is there; on "second person" a second checklist with some marks
  //     in other places, and "same labels?"
  const t6 = voice.at(6);
  tl.tween(tilesOp, 0, { at: t6 - 0.3, dur: 0.7, ease: ease.enter });
  tl.set(cut, 0, t6 - 0.3);
  tl.set(amber, 0, t6 - 0.3);
  tl.set(L, 40, t6 - 0.3);
  tl.set(frame, LIMITS, t6 - 0.3);
  tl.tween(part, 1, { at: t6, dur: 0.8, ease: ease.enter });
  tl.tween(dial, 1, { at: t6, dur: 0.8, ease: ease.enter });
  const tProp = voice.on(6, 'proposal');
  tl.tween(page, 1, { at: tProp - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(proposal, 1, { at: tProp + 0.2, dur: 0.5, ease: ease.pop });
  const tLabeled = voice.on(6, 'labeled');
  tl.tween(marks, 1, { at: tLabeled - 0.1, dur: 1.1, ease: ease.linear });
  tl.tween(exTag, 1, { at: tLabeled + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(byAuthors, 1, { at: voice.on(6, 'authors') - 0.05, dur: 0.5, ease: ease.enter });
  const tSecond = voice.on(6, 'second person');
  tl.tween(page2, 1, { at: tSecond - 0.15, dur: 0.7, ease: ease.move });
  tl.tween(twoCap, 1, { at: tSecond, dur: 0.6, ease: ease.move });
  tl.tween(sameQ, 1, { at: tSecond + 0.5, dur: 0.5, ease: ease.pop });

  // 7 · a part read from a photo has no named parameters
  const t7 = voice.at(7);
  tl.tween(page, 2, { at: t7 - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(page2, 2, { at: t7 - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(proposal, 0, { at: t7 - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(sameQ, 0, { at: t7 - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(photo, 1, { at: voice.on(7, 'photo') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(photoQ, 1, { at: voice.on(7, 'photo') + 0.5, dur: 0.5, ease: ease.pop });
  tl.tween(marked, 0, { at: voice.at(7) + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(noParams, 1, { at: voice.on(7, 'no named') + 0.05, dur: 0.5, ease: ease.enter });
  // "the choice comes back": the photo's two ? marks become estimate? (rib height) and formula? (hole spacing)
  tl.tween(choice7, 1, { at: voice.on(7, 'estimate') - 0.1, dur: 0.5, ease: ease.enter });

  // 8 · the proposed test, for a part with named parameters: rule above, fixed below, both at 40 mm with rulers; change
  //     the design and both stretch to 64 mm; run it again; see what holds (green rings on the rule; on the fixed, dashed
  //     rings where its holes belong and red ribs, but no verdict yet). On "looked identical" the stage splits: the pair
  //     back at 40 mm on the left, the 64 mm pair on the right; on "resize" an arrow from one ruler to the other; on "told
  //     them apart" the fixed one fails and the rule reads held.
  const tAns = voice.on(8, 'The survey');
  tl.tween(photo, 2, { at: tAns - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(photoQ, 0, { at: tAns - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(noParams, 0, { at: tAns - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(marked, 1, { at: tAns + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(pair, 1, { at: tAns, dur: 0.9, ease: ease.move });
  tl.tween(pRul, 1, { at: tAns + 0.5, dur: 0.6, ease: ease.draw });
  const tChange = voice.on(8, 'change');
  tl.tween(pairL, 64, { at: tChange - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(pSweep, 1, { at: voice.on(8, 'run') - 0.05, dur: 1.1, ease: ease.linear });
  const tHolds = voice.on(8, 'what holds');
  tl.tween(pRings, 1, { at: tHolds - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(belong, 1, { at: tHolds - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(pCut, 1, { at: tHolds + 0.1, dur: 0.5, ease: ease.enter });
  const tSplit = Math.max(voice.on(8, 'looked identical') - 1.0, voice.after(8, 'what holds') + 0.2);
  tl.tween(split, 1, { at: tSplit, dur: 0.9, ease: ease.move });
  tl.tween(dial, 0, { at: tSplit, dur: 0.5, ease: ease.enter });
  tl.tween(cap40, 1, { at: tSplit + 0.4, dur: 0.45, ease: ease.enter });
  tl.tween(arrow, 1, { at: voice.on(8, 'resize') - 0.05, dur: 0.6, ease: ease.draw });
  const tApart = voice.on(8, 'told them apart');
  tl.tween(pCross, 1, { at: tApart, dur: 0.5, ease: ease.pop });
  tl.tween(pHeld, 1, { at: tApart, dur: 0.4, ease: ease.enter });
  tl.tween(cap64, 1, { at: tApart, dur: 0.4, ease: ease.enter });

  // 9 · "Looks right is a picture": rule and fixed side by side at 40 mm, each beside a meter at 1.000, alike.
  //     "Coded right survives a change": the title; the dial turns and both stretch to 64 mm while the meters stay at
  //     1.000, scored at 40 mm; thick green rings and "held" on the rule, red cuts and "fails" on the fixed. That frame
  //     holds to the end.
  const t9 = voice.at(9);
  const tOut = t9 - 0.25;
  tl.tween(close, 1, { at: tOut, dur: 1.1, ease: ease.move });
  tl.tween(pairL, 40, { at: tOut, dur: 1.1, ease: ease.move });
  // line 8's picture clears as that line ends, before the pair moves, so nothing of it lingers under the new one
  const tClear = Math.min(tOut - 0.45, voice.end(8) + 0.15);
  for (const c of [pRings, pCut, pCross, pHeld, belong, cap40, cap64, arrow, pRul, copyOut]) tl.tween(c, c === copyOut ? 1 : 0, { at: tClear, dur: 0.4, ease: ease.enter });
  tl.tween(meter, 1, { at: t9 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(words, 1, { at: t9 - 0.05, dur: 0.5, ease: ease.enter });
  const tSurv = voice.on(9, 'survives') - 0.15;
  tl.tween(dial9, 1, { at: tSurv - 0.45, dur: 0.4, ease: ease.enter });
  tl.tween(pairL, 64, { at: tSurv, dur: 0.7, ease: ease.move });
  tl.tween(scored, 1, { at: tSurv + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pRings, 1, { at: tSurv + 0.35, dur: 0.45, ease: ease.draw });
  tl.tween(pCut, 1, { at: tSurv + 0.35, dur: 0.4, ease: ease.enter });
  tl.tween(verdict9, 1, { at: voice.on(9, 'change') - 0.1, dur: 0.35, ease: ease.enter });

  return {
    tl, D, life, frame, paper, part, L, amber, sweep, sweep2, rings, lHeld, look, ruler, tagCut, pulse, byAuthors, twoCap, dial, lit, intent, holeGlow, dims,
    secret, wide, open, ref, align, ribsOk, grey, link, cut, cross, tiles, tilesOp, lBench, big71, one, partly, proposal, page,
    page2, marks, sameQ, photo, marked, noParams, choice7, pair, pairL, pSweep, pRings, pCut, pCross, split, belong, pRul, arrow,
    cap40, cap64, pHeld, params, paramLink, exTag, photoQ, dial9, scored, close, words, meter, verdict9, copyOut,
  };
}
const scene = buildScene();

const toAmber = interpolateRgb(RULE, FIXED);

function Eye({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <path d="M-34,0 Q0,-26 34,0 Q0,26 -34,0 Z" fill="#0e1620" stroke={INK} strokeWidth={2.4} />
      <circle cx={-12} cy={0} r={10} fill={INK} />
      <circle cx={-14} cy={-1} r={4} fill="#0e1620" />
    </g>
  );
}

function Envelope({ x, y, open, wide = 0 }: { x: number; y: number; open: number; wide?: number }) {
  const flapY = lerp(0, -52, open);
  const a = 24 + 12 * wide;
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-46} y={-30} width={92} height={60} rx={5} fill="#e9eef3" stroke="#9fb0c0" strokeWidth={1.5} />
      <path d={`M-46,-30 L0,${flapY + 6} L46,-30`} fill={open > 0.5 ? '#cfd8e1' : 'none'} stroke="#7d8e9f" strokeWidth={1.8} />
      <path d={`M${-a},12 L${a},12 M${8 - a},4 L${-a},12 L${8 - a},20 M${a - 8},4 L${a},12 L${a - 8},20`} fill="none" stroke={RULE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** A checklist card: a benchmark name on each row, and beside it a tick or a cross for whether its checks run.
 *  `u` writes the marks in, row by row. */
const CARD = { w: 160, h: 220 };
function Checklist({ x, y, marks, u }: { x: number; y: number; marks: boolean[]; u: number }) {
  const n = marks.length;
  const row0 = -CARD.h / 2 + 62;
  const step = 32;
  const names = [58, 40, 66, 48, 54];
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-CARD.w / 2} y={-CARD.h / 2} width={CARD.w} height={CARD.h} rx={8} fill="#efe9dc" />
      <text x={-CARD.w / 2 + 16} y={-CARD.h / 2 + 26} fontFamily={FONT} fontSize={18} fontWeight={700} fill="#4a4f57" dominantBaseline="middle">benchmarks</text>
      {marks.map((ok, i) => {
        const yy = row0 + i * step;
        const k = stag(u, i, n, 0.5);
        return (
          <g key={i}>
            <path d={`M${-CARD.w / 2 + 16},${yy}L${-CARD.w / 2 + 16 + names[i % names.length]},${yy}`} stroke="#4a4f57" strokeWidth={4} strokeLinecap="round" />
            <path d={`M${-CARD.w / 2 + 16},${yy + 12}L${CARD.w / 2 - 16},${yy + 12}`} stroke="#c9c1b0" strokeWidth={1} />
            {k > 0.01 && (ok ? (
              <path d={`M${CARD.w / 2 - 44},${yy}L${CARD.w / 2 - 36},${yy + 8}L${CARD.w / 2 - 20},${yy - 10}`} fill="none" stroke="#2f7d4a"
                strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={k} />
            ) : (
              <path d={`M${CARD.w / 2 - 42},${yy - 9}L${CARD.w / 2 - 24},${yy + 9}M${CARD.w / 2 - 24},${yy - 9}L${CARD.w / 2 - 42},${yy + 9}`} fill="none"
                stroke="#b5473f" strokeWidth={4} strokeLinecap="round" opacity={k} />
            ))}
          </g>
        );
      })}
    </g>
  );
}
const MARKS_A = [true, false, true, true, false];
const MARKS_B = [true, true, false, true, true];

/** Green rings closing around holes: the sign that a hole held. */
function Rings({ view, holes, u, w = 4 }: { view: View; holes: number[]; u: number; w?: number }) {
  if (u <= 0.001) return null;
  const { P } = camera(view);
  return (
    <g>
      {holes.map((hx, i) => {
        const d = pathD(ring(hx, T, R + 1.7, 56).map((p) => P(p)));
        return (
          <g key={i}>
            <path d={d} fill="none" stroke={GOOD} strokeOpacity={0.25} strokeWidth={w * 3} pathLength={1} strokeDasharray={`${u} 1`} />
            <path d={d} fill="none" stroke={GOOD} strokeWidth={w} pathLength={1} strokeDasharray={`${u} 1`} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}

/** A red cross over a part that fails. */
function Cross({ x, y, k, size = 90 }: { x: number; y: number; k: number; size?: number }) {
  if (k <= 0.001) return null;
  const d = `M${-size},${-size} L${size},${size} M${size},${-size} L${-size},${size}`;
  return (
    <g opacity={clamp(k * 2)} transform={`translate(${x},${y}) scale(${lerp(1.4, 1, Math.min(1, k))})`}>
      <path d={d} stroke="#0b1118" strokeOpacity={0.6} strokeWidth={size / 3} strokeLinecap="round" />
      <path d={d} stroke={BAD} strokeWidth={size / 4.5} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life) * S.D;
  // straight down from above, so construction lines stay square
  const yaw = 0;
  const fr = s.get(S.frame);
  const view: View = { cx: fr.cx, cy: fr.cy, s: fr.s, yaw, elev: PLAN };
  const cam = camera(view);
  const L = s.get(S.L);
  const amber = s.get(S.amber);
  const isFixed = amber > 0.5;
  const holes = isFixed ? fixedHoles() : ruleHoles(L);
  const ribs = ribsFor(L);
  const part = s.get(S.part);
  const photo = s.get(S.photo);
  const photoIn = Math.min(1, photo);
  const photoOut = clamp(photo - 1);
  const pair = s.get(S.pair);
  const partOp = part * (1 - photoIn) * (1 - pair);
  const draftColor = toAmber(amber);

  // the reference, at the new size, above the part
  const ref = s.get(S.ref);
  const refView: View = { ...view, cy: REF_CY };
  const refCam = camera(refView);
  const align = s.get(S.align);

  // the ribs' outline, holding still
  const ribsOk = s.get(S.ribsOk);
  const ribOutline = ribs.map((c) => pathD([
    cam.P([c - RW / 2, -W / 2, T + RH]), cam.P([c + RW / 2, -W / 2, T + RH]), cam.P([c + RW / 2, W / 2, T + RH]), cam.P([c - RW / 2, W / 2, T + RH]),
  ]));
  const ribLabel = cam.P([ribs[1] + RW / 2, W / 2, T]);

  // the link from dial to part
  const leftEnd = cam.P([-L / 2, 0, T]);
  const rightEnd = cam.P([L / 2, 0, T]);
  const link = s.get(S.link);
  const dialOp = s.get(S.dial);
  const grey = s.get(S.grey);

  // tiles
  const tilesOp = s.get(S.tilesOp);
  const one = s.get(S.one);
  const partly = s.get(S.partly);

  // the photo
  const photoX = 720;
  const photoY = 300 + photoOut * 420 + 6 * Math.sin(t * 0.7);

  const page = s.get(S.page);
  const page2 = s.get(S.page2);
  const slideIn = (k: number, x: number) => (k <= 1 ? lerp(1400, x, k) : lerp(x, 1480, k - 1));
  const slideOp = (k: number) => (k <= 1 ? clamp(k * 2) : clamp(2 - k));
  const cardAX = slideIn(page, CARD_A.x);
  const cardBX = slideIn(page2, CARD_B.x);

  // a slow pulse on the cuts and the cross while line 4 is on them
  const pulseK = s.get(S.pulse);
  const throb = 0.5 + 0.5 * Math.sin(t * 2.6);
  const intent = s.get(S.intent);
  const secret = s.get(S.secret);
  const front = cam.P([0, W / 2, 0]);

  // the answer (line 8): rule above, fixed below; then split into a 40 mm half and a 64 mm half. The close (line 9):
  // side by side, each by its meter.
  const close = s.get(S.close);
  const pairL = s.get(S.pairL);
  const split = s.get(S.split);
  const v8 = (cy: number): View => ({ cx: lerp(P8.cx, P8.rx, split), cy, s: P8.s, yaw, elev: PLAN });
  const v9 = (left: boolean): View => ({
    cx: left ? CLOSE.lIn - (pairL * CLOSE.s) / 2 : CLOSE.rIn + (pairL * CLOSE.s) / 2, cy: CLOSE.y, s: CLOSE.s, yaw, elev: PLAN,
  });
  const mix = (a: View, b: View): View => ({ cx: lerp(a.cx, b.cx, close), cy: lerp(a.cy, b.cy, close), s: lerp(a.s, b.s, close), yaw, elev: PLAN });
  const vTop = mix(v8(P8.top), v9(true));
  const vBot = mix(v8(P8.bot), v9(false));
  const cTop = camera(vTop);
  const cBot = camera(vBot);
  // the copy at 40 mm, peeling off to the left half
  const copyL = lerp(pairL, 40, split);
  const copyK = split * (1 - close) * (1 - s.get(S.copyOut));
  const vTopL: View = { cx: lerp(P8.cx, P8.lx, split), cy: P8.top, s: P8.s, yaw, elev: PLAN };
  const vBotL: View = { ...vTopL, cy: P8.bot };
  const topLeft = cTop.P([-pairL / 2, 0, T]);
  const topRight = cTop.P([pairL / 2, 0, T]);
  const botLeft = cBot.P([-pairL / 2, 0, T]);
  const botRight = cBot.P([pairL / 2, 0, T]);
  const topCorner = cTop.P([-pairL / 2, -W / 2, T]);
  const botCorner = cBot.P([-pairL / 2, -W / 2, T]);
  const pCross = s.get(S.pCross) * (1 - close);
  const pRul = s.get(S.pRul) * (1 - close);
  const arrowK = s.get(S.arrow);
  const arrowA = camera(vTopL).P([copyL / 2, RUL, 0]);
  const arrowB = cTop.P([-pairL / 2, RUL, 0]);
  const linkTargets: Pt[] = pair > 0.5 ? [topLeft, botLeft] : [leftEnd];
  const dialL = pair > 0.5 ? pairL : L;

  return (
    <g>
      <defs>
        <FlangeDefs id={ID} />
      </defs>

      {/* the reference program's part: a ghost at the new size */}
      {ref > 0.001 && (
        <g opacity={ref}>
          <path d={pathD([refCam.P([-L / 2, -W / 2, T]), refCam.P([L / 2, -W / 2, T]), refCam.P([L / 2, W / 2, T]), refCam.P([-L / 2, W / 2, T])]) +
            ruleHoles(L).map((hx) => pathD(ring(hx, T).map((p) => refCam.P(p)))).join('')}
            fillRule="evenodd" fill="#ffffff" fillOpacity={0.06} stroke={INK} strokeWidth={2.2} strokeDasharray="8 6" />
          {ribsFor(L).map((c, i) => (
            <path key={i} d={pathD([refCam.P([c - RW / 2, -W / 2, T]), refCam.P([c + RW / 2, -W / 2, T]), refCam.P([c + RW / 2, W / 2, T]), refCam.P([c - RW / 2, W / 2, T])])}
              fill="none" stroke={INK} strokeOpacity={0.5} strokeWidth={1.6} strokeDasharray="4 5" />
          ))}
          <Txt x={refCam.P([-L / 2, 0, T])[0] - 22} y={REF_CY} size={30} anchor="end" weight={700}>reference</Txt>
          {align > 0.001 && ruleHoles(L).map((hx, i) => {
            const a = refCam.P([hx, R + 0.5, T]);
            const b = cam.P([hx, -R - 0.5, T]);
            return <path key={i} d={`M${a[0]},${a[1]}L${lerp(a[0], b[0], align)},${lerp(a[1], b[1], align)}`} stroke={GOOD} strokeWidth={2} strokeDasharray="4 6" />;
          })}
        </g>
      )}

      {/* the part */}
      {partOp > 0.001 && (
        <g opacity={partOp}>
          <Pool id={ID} x={fr.cx} y={fr.cy + 40} rx={L * fr.s} ry={250 * fr.s / 11} />
          <Flange id={ID} view={view} L={L} holes={holes} ribs={ribs} cut={s.get(S.cut) * (1 - 0.45 * pulseK * throb)} rim={s.get(S.holeGlow)} rimColor={INK}
            cutWidth={pulseK > 0.001 ? 3 + 3 * pulseK * (1 - throb) : undefined} />
          {/* on "comparing": a mark over each hole, where the result is looked at */}
          {s.get(S.look) > 0.001 && holes.map((hx, i) => {
            const d = pathD(ring(hx, T, R + 1.6, 48).map((q2) => cam.P(q2)));
            const c = cam.P([hx, 0, T]);
            const rr = (R + 1.6) * fr.s;
            const lk = s.get(S.look);
            return (
              <g key={i} opacity={clamp(lk * 3)}>
                <path d={d} fill="none" stroke={INK} strokeWidth={3} pathLength={1} strokeDasharray={`${lk} 1`} />
                <path d={`M${c[0]},${c[1] - rr - 14}L${c[0]},${c[1] - rr + 2}M${c[0]},${c[1] + rr - 2}L${c[0]},${c[1] + rr + 14}M${c[0] - rr - 14},${c[1]}L${c[0] - rr + 2},${c[1]}M${c[0] + rr - 2},${c[1]}L${c[0] + rr + 14},${c[1]}`}
                  stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={clamp(lk * 2 - 1)} />
              </g>
            );
          })}
          {/* lines 3 and 4: the plate's length, on a ruler that stretches with it */}
          <Ruler view={view} L={L} y={RUL4} opacity={s.get(S.ruler)} label={`${Math.round(L)} mm`} labelSize={28} />
          <Sweep id={ID} view={view} L={L} u={s.get(S.sweep)} />
          <Sweep id={ID} view={view} L={L} u={s.get(S.sweep2)} />
          <Draft view={view} L={L} holes={holes} color={draftColor} width={1.8} opacity={0.85} />
          {ruleHoles(L).map((hx, i) => (
            <Dim key={i} view={view} xa={0} xb={hx} y={-W / 2 - 3.5} color={RULE} u={s.get(S.dims)} width={2.4} />
          ))}
          <Rings view={view} holes={holes} u={s.get(S.rings)} />
          <Txt x={rightEnd[0] + 28} y={rightEnd[1]} size={32} anchor="start" color={GOOD} weight={750} opacity={s.get(S.lHeld)}>held</Txt>
          {ribsOk > 0.001 && (
            <g opacity={ribsOk}>
              {ribOutline.map((d, i) => <path key={i} d={d} fill="none" stroke={INK} strokeWidth={2.4} strokeDasharray="5 4" />)}
              <Txt x={ribLabel[0] + 10} y={ribLabel[1] + 26} size={28} anchor="start">ribs</Txt>
            </g>
          )}
          <g opacity={1 - 0.35 * pulseK * throb}>
            <Cross x={fr.cx} y={fr.cy} k={s.get(S.cross)} />
          </g>
          <Txt x={rightEnd[0] + 30} y={rightEnd[1]} size={44} anchor="start" color={BAD} weight={750} opacity={clamp(s.get(S.cross) * 2)}>fails</Txt>
          <Txt x={fr.cx} y={fr.cy - (W / 2) * fr.s - 34} size={28} weight={650} opacity={s.get(S.tagCut)}>the fixed holes still cut the ribs</Txt>
        </g>
      )}

      {/* the intent, written down */}
      {intent > 0.001 && (
        <g opacity={intent * partOp} transform={`translate(0,${(1 - intent) * 30})`}>
          <rect x={front[0] - 120} y={front[1] + 14} width={240} height={52} rx={10} fill="#0e1620" stroke={RULE} strokeOpacity={0.7} strokeWidth={1.5} />
          <Txt x={front[0]} y={front[1] + 41} size={30} color={INK} weight={650}>holes at L/4</Txt>
        </g>
      )}

      {/* the answer: rule above, fixed below (line 8), then side by side (line 9) */}
      {pair > 0.001 && (
        <g opacity={pair}>
          <Pool id={ID} x={(vTop.cx + vBot.cx) / 2} y={(vTop.cy + vBot.cy) / 2} rx={pairL * vTop.s * 1.1 + 260 * close} ry={300} />
          {/* the copy at 40 mm, in the left half */}
          {copyK > 0.001 && (
            <g opacity={copyK}>
              <Flange id={ID} view={vTopL} L={copyL} holes={ruleHoles(copyL)} ribs={ribsFor(copyL)} />
              <Draft view={vTopL} L={copyL} holes={ruleHoles(copyL)} color={RULE} width={1.8} opacity={0.85} />
              <Flange id={ID} view={vBotL} L={copyL} holes={fixedHoles()} ribs={ribsFor(copyL)} />
              <Draft view={vBotL} L={copyL} holes={fixedHoles()} color={FIXED} width={1.8} opacity={0.85} />
              <Ruler view={vTopL} L={copyL} y={RUL} label={`${Math.round(copyL)} mm`} labelSize={28} />
            </g>
          )}
          <Flange id={ID} view={vTop} L={pairL} holes={ruleHoles(pairL)} ribs={ribsFor(pairL)} />
          <Sweep id={ID} view={vTop} L={pairL} u={s.get(S.pSweep)} />
          <Draft view={vTop} L={pairL} holes={ruleHoles(pairL)} color={RULE} width={1.8} opacity={0.85} />
          <Rings view={vTop} holes={ruleHoles(pairL)} u={s.get(S.pRings)} w={4 + 3 * close} />
          <Flange id={ID} view={vBot} L={pairL} holes={fixedHoles()} ribs={ribsFor(pairL)} cut={s.get(S.pCut)} cutWidth={close > 0.5 ? 7 : undefined} />
          <Sweep id={ID} view={vBot} L={pairL} u={s.get(S.pSweep)} />
          <Draft view={vBot} L={pairL} holes={fixedHoles()} color={FIXED} width={1.8} opacity={0.85} />
          {/* where the fixed program's holes belong */}
          {s.get(S.belong) > 0.001 && ruleHoles(pairL).map((hx, i) => (
            <path key={i} d={pathD(ring(hx, T, R, 48).map((q2) => cBot.P(q2)))} fill="none" stroke={INK} strokeWidth={2.2} strokeDasharray="6 5"
              opacity={s.get(S.belong)} />
          ))}
          {/* rulers: one under each plate, then (split) one between each pair */}
          <Ruler view={vTop} L={pairL} y={RUL} u={pRul} opacity={Math.min(1, pRul * 3)} label={`${Math.round(pairL)} mm`} labelSize={28} />
          <Ruler view={vBot} L={pairL} y={RUL} u={pRul} opacity={Math.min(1, pRul * 3) * (1 - split)} label={`${Math.round(pairL)} mm`} labelSize={28} />
          {arrowK > 0.001 && (() => {
            const x0 = arrowA[0] + 14;
            const x1 = lerp(x0, arrowB[0] - 14, arrowK);
            const y = arrowA[1] - 4;
            return (
              <g stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={1 - close}>
                <path d={`M${x0},${y}L${x1},${y}`} />
                {arrowK > 0.9 && <path d={`M${x1 - 12},${y - 8}L${x1},${y}L${x1 - 12},${y + 8}`} strokeLinejoin="round" />}
              </g>
            );
          })()}
          {/* names: beside the plates in line 8, above them in line 9 */}
          <Txt x={topLeft[0] - 14} y={topLeft[1] - 30} size={30} anchor="end" color={RULE} weight={700} opacity={clamp(1 - close * 2.5)}>rule</Txt>
          <Txt x={botLeft[0] - 14} y={botLeft[1] + 30} size={30} anchor="end" color={FIXED} weight={700} opacity={clamp(1 - close * 2.5)}>fixed</Txt>
          <Txt x={topCorner[0] + 4} y={topCorner[1] - 24} size={32} anchor="start" color={RULE} weight={700} opacity={clamp(close * 2 - 1)}>rule</Txt>
          <Txt x={botCorner[0] + 4} y={botCorner[1] - 24} size={32} anchor="start" color={FIXED} weight={700} opacity={clamp(close * 2 - 1)}>fixed</Txt>
          {/* the verdict, only once the resize has told them apart */}
          <Txt x={topRight[0] + 20} y={topRight[1]} size={30} anchor="start" color={GOOD} weight={750} opacity={s.get(S.pHeld) * (1 - close)}>held</Txt>
          {pCross > 0.001 && <Cross x={vBot.cx} y={vBot.cy} k={pCross} size={56} />}
          <Txt x={botRight[0] + 20} y={botRight[1]} size={30} anchor="start" color={BAD} weight={750} opacity={clamp(pCross * 2)}>fails</Txt>
          <Txt x={P8.lx} y={58} size={30} weight={700} opacity={s.get(S.cap40) * (1 - close)}>40 mm: identical</Txt>
          <Txt x={P8.rx} y={58} size={28} weight={700} opacity={s.get(S.cap64) * (1 - close)}>64 mm: the rule held, the fixed number broke</Txt>
        </g>
      )}

      {/* the dial, and its link to the part */}
      {dialOp > 0.001 && (
        <g opacity={dialOp}>
          {link > 0.01 && (partOp > 0.01 || pair > 0.5) && linkTargets.map((q2, i) => (
            <g key={i} opacity={link * Math.max(partOp, pair)}>
              <path d={`M${DIAL.x + 80},${DIAL.y}L${q2[0] - 6},${q2[1]}`} stroke={pair > 0.5 ? DIM : draftColor} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
              <circle cx={q2[0] - 6} cy={q2[1]} r={5} fill={pair > 0.5 ? DIM : draftColor} />
            </g>
          ))}
          <Dial id={ID} x={DIAL.x} y={DIAL.y} turn={lerp(0.42, turnFor(dialL), s.get(S.marked))} marked={s.get(S.marked)}
            lit={s.get(S.lit)} grey={grey} color={pair > 0.5 ? RULE : draftColor} label="length" />
          {/* line 4's first case, named: the dial is dead and nothing links it to the part */}
          <Txt x={DIAL.x} y={DIAL.y - 150} size={28} color={INK} weight={650} opacity={grey}>no number</Txt>
          <Txt x={DIAL.x} y={DIAL.y - 116} size={28} color={INK} weight={650} opacity={grey}>to change</Txt>
          <Txt x={DIAL.x} y={DIAL.y - 150} size={28} color={INK} weight={650} opacity={s.get(S.noParams)}>no named</Txt>
          <Txt x={DIAL.x} y={DIAL.y - 116} size={28} color={INK} weight={650} opacity={s.get(S.noParams)}>parameters</Txt>
        </g>
      )}

      {/* the numbers allowed to change, named: for our flange, one entry */}
      {s.get(S.params) > 0.001 && (() => {
        const k = s.get(S.params);
        const x0 = PARAMS.x - PARAMS.w / 2;
        const y0 = PARAMS.y - PARAMS.h / 2;
        const entryY = y0 + 66;
        const lk = s.get(S.paramLink);
        const lit2 = s.get(S.lit);
        return (
          <g opacity={k} transform={`translate(0,${(1 - k) * 16})`}>
            <rect x={x0} y={y0} width={PARAMS.w} height={PARAMS.h} rx={12} fill="#0e1620" stroke={DIM} strokeOpacity={0.6} strokeWidth={1.5} />
            <Txt x={x0 + 18} y={y0 + 26} size={22} anchor="start" color={DIM} weight={650}>named parameters</Txt>
            <rect x={x0 + 12} y={entryY - 20} width={PARAMS.w - 24} height={40} rx={8} fill={RULE} fillOpacity={0.14 * lit2}
              stroke={RULE} strokeOpacity={0.35 + 0.55 * lit2} strokeWidth={1.4} />
            <Txt x={x0 + 28} y={entryY + 1} size={28} anchor="start" color={INK} weight={700}>length</Txt>
            {lk > 0.001 && (
              <path d={`M${PARAMS.x},${entryY + 20}L${PARAMS.x},${lerp(entryY + 20, DIAL.y - 82, lk)}`} stroke={RULE} strokeWidth={2} strokeLinecap="round" />
            )}
          </g>
        );
      })()}

      {/* the hidden edit, beside the dial, behind a wall from the model's eye */}
      {secret > 0.001 && (
        <g opacity={secret * dialOp}>
          <Envelope x={HIDE.env} y={HIDE.y} open={s.get(S.open)}
            wide={Math.sin(Math.PI * (s.get(S.wide) % 1)) * (s.get(S.wide) > 1 ? 0.6 : 1)} />
          <Txt x={HIDE.env + 58} y={HIDE.y + 2} size={24} anchor="start" weight={650}>hidden edit</Txt>
          <path d={`M${HIDE.wall},${HIDE.y - 40}L${HIDE.wall},${HIDE.y + 34}`} stroke={DIM} strokeWidth={4} strokeLinecap="round" />
          <Eye x={HIDE.eye} y={HIDE.y} />
          <Txt x={HIDE.eye + 46} y={HIDE.y + 2} size={26} anchor="start" color={DIM} weight={600}>model</Txt>
        </g>
      )}

      {/* the authors' checklist, tagged as a proposal; a second labeller's, which may not agree */}
      {slideOp(page) > 0.001 && (
        <g opacity={slideOp(page)}>
          <Checklist x={cardAX} y={CARD_A.y} marks={MARKS_A} u={s.get(S.marks)} />
          {s.get(S.proposal) > 0.001 && (
            <g opacity={clamp(s.get(S.proposal) * 2)}
              transform={`translate(${cardAX + CARD.w / 2 - 20},${CARD_A.y - CARD.h / 2 - 2}) rotate(${8 + (1 - s.get(S.proposal)) * 14})`}>
              <rect x={-70} y={-20} width={140} height={40} rx={8} fill={RULE} />
              <text x={0} y={1} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT} fontSize={23} fontWeight={750} fill="#0b1118">a proposal</text>
            </g>
          )}
        </g>
      )}
      {slideOp(page2) > 0.001 && (
        <g opacity={slideOp(page2)}>
          <Checklist x={cardBX} y={CARD_B.y} marks={MARKS_B} u={1} />
        </g>
      )}
      {/* who labeled them, under the first card; then what the cards are: one card's labels, then two people's */}
      <Txt x={CARD_A.x} y={CARD_A.y + CARD.h / 2 + 30} size={24} weight={650} opacity={Math.min(s.get(S.byAuthors), slideOp(page))}>by the survey's authors</Txt>
      {(() => {
        const two = s.get(S.twoCap);
        const op = Math.min(s.get(S.exTag), Math.max(slideOp(page), slideOp(page2)));
        const x = lerp(CARD_A.x, (CARD_A.x + CARD_B.x) / 2, two);
        const y = CARD_A.y + CARD.h / 2 + 68;
        return (
          <g>
            <Txt x={x} y={y} size={24} color={DIM} weight={600} italic opacity={op * clamp(1 - two * 2)}>an example of labels</Txt>
            <Txt x={x} y={y} size={24} color={DIM} weight={600} italic opacity={op * clamp(two * 2 - 1)}>an example of two people's labels</Txt>
          </g>
        );
      })()}
      {s.get(S.sameQ) > 0.001 && (
        <g opacity={s.get(S.sameQ)}>
          <Txt x={(CARD_A.x + CARD_B.x) / 2} y={CARD_A.y - 20} size={64} weight={800}>?</Txt>
          <Txt x={(CARD_A.x + CARD_B.x) / 2} y={CARD_A.y + 40} size={24} weight={700}>same</Txt>
          <Txt x={(CARD_A.x + CARD_B.x) / 2} y={CARD_A.y + 68} size={24} weight={700}>labels?</Txt>
        </g>
      )}

      {/* the photo: the same card as chapter 3's, with its dashed ? over the rib height and over the hole spacing */}
      {photoIn > 0.001 && photoOut < 1 && (
        <g opacity={photoIn * (1 - photoOut)}>
          <PhotoCard id={ID} x={photoX} y={photoY} w={440} rot={-4 + 1.2 * Math.sin(t * 0.5) + photoOut * 10} op={1}
            ribQ={s.get(S.photoQ)} spaceQ={s.get(S.photoQ)} ribText="estimate?" spaceText="formula?" textK={s.get(S.choice7)}
            qSize={56} qStroke={3.6} textSize={32} />
          <Txt x={photoX - 238} y={photoY + 130} size={28} anchor="end" weight={650} opacity={1 - photoOut}>photo</Txt>
        </g>
      )}

      {/* the 71 suites */}
      {tilesOp > 0.001 && (
        <g opacity={tilesOp}>
          <BenchWall fill={s.get(S.tiles)} lit={[ONE]} litK={one} />
          {one > 0.01 && (() => {
            const [x, y] = benchTile(ONE);
            const cx = x + BENCH.tile / 2;
            const cy = y + BENCH.tile / 2;
            const r = 22;
            const a0 = Math.PI * 0.75;
            const sweepA = Math.PI * 1.5 * lerp(1, 0.5, partly);
            const arc: Pt[] = [];
            for (let i = 0; i <= 30; i++) arc.push([cx + r * Math.cos(a0 + (i / 30) * sweepA), cy + r * Math.sin(a0 + (i / 30) * sweepA)]);
            const pa = a0 + sweepA * (0.5 + 0.5 * Math.sin(t * 2.2)) * 0.98;
            return (
              <g opacity={clamp(one)}>
                <circle cx={cx} cy={cy} r={r + 6} fill="#0e1620" fillOpacity={0.5} />
                <path d={pathD(arc, false)} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
                <path d={`M${cx},${cy}L${cx + (r - 6) * Math.cos(pa)},${cy + (r - 6) * Math.sin(pa)}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
              </g>
            );
          })()}
          <Txt x={BENCH_TEXT_X} y={200} size={120} weight={800} opacity={s.get(S.big71)}>71</Txt>
          <Txt x={BENCH_TEXT_X} y={285} size={30} color={DIM} weight={600} opacity={s.get(S.lBench)}>benchmarks</Txt>
          <Txt x={BENCH_TEXT_X} y={385} size={100} weight={800} color={RULE} opacity={clamp(one)}>1</Txt>
          <Txt x={BENCH_TEXT_X} y={460} size={30} color={RULE} weight={650} opacity={clamp(one)}>{partly > 0.5 ? 'rebuilds, partly' : 'rebuilds'}</Txt>
        </g>
      )}

      {/* the end: looks right is not coded right, and the score can't tell */}
      <Txt x={640} y={76} size={60} weight={800} opacity={s.get(S.words)}>Looks right ≠ coded right</Txt>
      {/* each plate's meter stands beside it, toward the middle; one caption for both */}
      {[CLOSE.lIn + 68, CLOSE.rIn - 68].map((mx, i) => (
        <g key={i}>
          <Meter x={mx} y={240} h={200} v={1} opacity={s.get(S.meter)} />
          <Txt x={mx} y={210} size={38} weight={750} opacity={s.get(S.meter)}>1.000</Txt>
        </g>
      ))}
      {/* the meters' name above them, to the end; under them, in its own place, when they were read and when tested */}
      <Txt x={640} y={142} size={26} color={METER} weight={650} opacity={s.get(S.meter)}>overlap score</Txt>
      <Txt x={640} y={474} size={26} weight={650} opacity={s.get(S.scored)}>scored at 40 mm, tested at 64 mm</Txt>
      {/* the verdicts, under each plate */}
      {(() => {
        const k = s.get(S.verdict9) * close;
        if (k <= 0.001) return null;
        const yv = CLOSE.y + (W / 2) * CLOSE.s + 40;
        return (
          <g opacity={k}>
            <Txt x={CLOSE.lIn - (pairL * CLOSE.s) / 2} y={yv} size={38} color={GOOD} weight={800}>held</Txt>
            <Txt x={CLOSE.rIn + (pairL * CLOSE.s) / 2} y={yv} size={38} color={BAD} weight={800}>fails</Txt>
          </g>
        );
      })()}
      <Dial id={`${ID}-9`} x={DIAL9.x} y={DIAL9.y} r={DIAL9.r} turn={turnFor(pairL)} opacity={s.get(S.dial9)} color={RULE} />

      <PaperTag opacity={s.get(S.paper)} />
    </g>
  );
}

export const vizScene = () => scene;

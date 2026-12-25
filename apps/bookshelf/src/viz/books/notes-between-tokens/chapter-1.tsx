// Notes Between Tokens, chapter 1: one token card thinks in eight turns and throws the thinking away; the two
// obvious ways of handing it on smudge or flatten the card, and on the loss ruler both come out slightly worse.
import { Timeline, colors, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  CastDefs,
  DIM,
  GLYPH_S,
  GLYPH_Y,
  LABEL,
  Label,
  LoopRing,
  LossRuler,
  Motes,
  Note,
  RULER,
  StageLight,
  TEAL,
  TokenCard,
  lerp,
  rulerX,
} from './cast';
import type { RulerMarker } from './cast';

const voice = voiceTrack(recording);
const UID = 'notes-between-tokens-1';
const ui = colors.font.ui;

// ---- the sentence on a tape: the card being read sits in the middle, large ------------------------------------
const WORDS = ['The', 'capital', 'of', 'France', 'is'];
// the card being read stands left of centre, so the four words still to come fit beside the ring at full strength
const HX = 510;
const CX = 640;
const HY = 300;
const RING_R = 236;
const TAPE_S = 0.38;
// layout of a card by its distance d from the one being read
const LAY: Record<number, { x: number; s: number; o: number }> = {
  [-2]: { x: -60, s: 0.32, o: 0 },
  [-1]: { x: 150, s: 0.42, o: 1 },
  0: { x: HX, s: 1, o: 1 },
  1: { x: 832, s: TAPE_S, o: 1 },
  2: { x: 941, s: TAPE_S, o: 1 },
  3: { x: 1050, s: TAPE_S, o: 1 },
  4: { x: 1159, s: TAPE_S, o: 1 },
  5: { x: 1300, s: TAPE_S, o: 0 },
};
const TAPE_MID = (832 + 1159) / 2;
// the two earlier designs, named on line 4 beside the ring before they split out under their cards
const PAIR_X = 1000;
const PAIR_Y = [282, 332];
function layout(d: number) {
  const c = Math.max(-2, Math.min(5, d));
  const i = Math.min(4, Math.floor(c));
  const u = c - i;
  const a = LAY[i];
  const b = LAY[i + 1];
  return { x: lerp(a.x, b.x, u), s: lerp(a.s, b.s, u), o: lerp(a.o, b.o, u) };
}

// ---- the two earlier designs and the looped model with no note -------------------------------------------------
const MULT_GREY = '#bdb8ae';
const DESIGNS = {
  adds: { name: 'adds the note', full: 'Recycler = adds the note', glyph: '+', color: AMBER },
  mult: { name: 'multiplies the note in', full: 'Full-bandwidth = multiplies it in', glyph: '×', color: MULT_GREY },
  looped: { name: 'looped model, no note', color: TEAL },
};
// where the cards stand: act 5 (two designs), act 6 (three side by side), act 7 (waiting above the ruler)
const S5 = 0.72;
const L5 = { x: 320, y: 285 };
const R5 = { x: 960, y: 285 };
const S6 = 0.75;
const Y6 = 250;
const X6 = [300, 640, 980];
const Y7 = 115;
// the token's shutters on the note it multiplies in: which slats it lets through, then a second setting
const GATE_A = [1, 0.15, 0.9, 1, 0.1, 0.85];
const GATE_B = [0.15, 0.95, 0.2, 0.1, 1, 0.2];

type Pose = { x: number; y: number; s: number; o: number };
type NotePose = { x: number; y: number; r: number; o: number; s: number };

const nameY = (p: { y: number; s: number }) => p.y + (340 * p.s) / 2 + 30;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const V = voice;

  const life = tl.channel('life', 0);
  const cardIn = tl.channel('cardIn', 0);
  const tapeOut = tl.channel('tapeOut', 0);
  const rightOut = tl.channel('rightOut', 0);
  const lightX = tl.channel('lightX', HX);
  const pairLbl = tl.channel('pairLbl', 0);
  const pairMove = tl.channel('pairMove', 0);
  const shutLbl = tl.channel('shutLbl', 0);
  const paperTag = tl.channel('paperTag', 0);
  const trace = tl.channel('trace', 0);
  const tokenLbl = tl.channel('tokenLbl', 0);
  const ring = tl.channel('ring', 0);
  const turns = tl.channel('turns', 0);
  const lit = tl.channel('lit', 0);
  const glow = tl.channel('glow', 0);
  const core = tl.channel('core', 0);
  const loopLbl = tl.channel('loopLbl', 0);
  const eightLbl = tl.channel('eightLbl', 0);
  const write1 = tl.channel('write1', 0);
  const pos = tl.channel('pos', 0);
  const peel = tl.channel<NotePose>('peel', { x: HX, y: HY + 28, r: 0, o: 0, s: 0.7 });
  const fall = tl.channel('fall', 0);
  const thrown = tl.channel('thrown', 0);
  const note = tl.channel<NotePose>('note', { x: 250, y: 190, r: -6, o: 0, s: 0.6 });
  const thread = tl.channel('thread', 0);
  const threadOut = tl.channel('threadOut', 0);
  const split = tl.channel('split', 0);
  const hero = tl.channel<Pose>('hero', { x: HX, y: HY, s: 1, o: 1 });
  const heroInk = tl.channel('heroInk', 1);
  const sideL = tl.channel<Pose>('sideL', { x: HX, y: HY, s: 1, o: 0 });
  const sideR = tl.channel<Pose>('sideR', { x: HX, y: HY, s: 1, o: 0 });
  const sideInk = tl.channel('sideInk', 1);
  const noteL = tl.channel<NotePose>('noteL', { x: 752, y: 150, r: 9, o: 0, s: 0.9 });
  const noteR = tl.channel<NotePose>('noteR', { x: 752, y: 150, r: 9, o: 0, s: 0.9 });
  const addLbl = tl.channel('addLbl', 0);
  const multLbl = tl.channel('multLbl', 0);
  const paperLbl = tl.channel('paperLbl', 1);
  const glyphs = tl.channel('glyphs', 1);
  const smudgeL = tl.channel('smudgeL', 0);
  const flatR = tl.channel('flatR', 0);
  const gate = tl.channel('gate', 0);
  const traceR = tl.channel('traceR', 0);
  const listLbl = tl.channel('listLbl', 0);
  const loopedLbl = tl.channel('loopedLbl', 0);
  const budget = tl.channel('budget', 0);
  const budgetO = tl.channel('budgetO', 0);
  const flopsLbl = tl.channel('flopsLbl', 0);
  const hand = tl.channel('hand', 0);
  const heroBack = tl.channel('heroBack', 0);
  const ruler = tl.channel('ruler', 0);
  const rulerDraw = tl.channel('rulerDraw', 0);
  const lossLbl = tl.channel('lossLbl', 0);
  const better = tl.channel('better', 0);
  const landC = tl.channel('landC', 0);
  const landL = tl.channel('landL', 0);
  const landR = tl.channel('landR', 0);
  const n0 = tl.channel('n0', 0);
  const n12 = tl.channel('n12', 0);
  const worse = tl.channel('worse', 0);
  const gap = tl.channel('gap', 0);
  const tag113 = tl.channel('tag113', 0);
  const why = tl.channel('why', 0);
  const smudge = tl.channel('smudge', 0);
  const q1 = tl.channel('q1', 0);
  const q2 = tl.channel('q2', 0);
  const lastNote = tl.channel<NotePose>('lastNote', { x: 640, y: 120, r: 12, o: 0, s: 0.85 });

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0: one card, the word "The"; the next words wait to the right, at full strength from the first frame.
  //    On [token] its edge is traced.
  tl.tween(cardIn, 1, { at: 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(trace, 1, { at: V.on(0, 'token'), dur: 1.1, ease: ease.draw });
  tl.tween(tokenLbl, 1, { at: V.on(0, 'token'), dur: 0.5, ease: ease.enter });
  tl.tween(trace, 0, { at: V.on(1, 'some designs'), dur: 0.6, ease: ease.move });
  tl.tween(tokenLbl, 0, { at: V.on(1, 'some designs'), dur: 0.5, ease: ease.move });

  // 1: the ring of eight ticks; it turns round on [again and again]; [looped model] names it.
  tl.tween(ring, 1, { at: V.on(1, 'some designs'), dur: 0.9, ease: ease.enter });
  tl.tween(turns, 1.7, { at: V.on(1, 'again'), dur: 1.5, ease: ease.move });
  tl.tween(loopLbl, 1, { at: V.on(1, 'looped model'), dur: 0.5, ease: ease.enter });

  // 2: eight turns, one tick each; the card brightens; an amber core glows; [picks the next word] writes "capital".
  const t8a = V.at(2);
  const t8b = V.after(2, 'eight turns');
  tl.tween(turns, 9.7, { at: t8a, dur: t8b - t8a, ease: ease.linear });
  tl.tween(lit, 8, { at: t8a, dur: t8b - t8a, ease: ease.linear });
  tl.tween(glow, 1, { at: t8a, dur: t8b - t8a, ease: ease.linear });
  tl.tween(eightLbl, 1, { at: V.on(2, 'eight'), dur: 0.5, ease: ease.enter });
  tl.tween(core, 1, { at: t8b - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(write1, 1, { at: V.on(2, 'picks the next word'), dur: 0.7, ease: ease.enter });
  tl.tween(turns, 10.2, { at: t8b, dur: 3, ease: ease.linear });

  // 3: [throws the finished thinking away]: the amber core lifts out of the card and falls out of the frame.
  const thr = V.on(3, 'throws');
  tl.tween(core, 0, { at: thr, dur: 0.5, ease: ease.move });
  tl.tween(peel, { x: HX, y: HY + 28, r: 0, o: 1, s: 0.8 }, { at: thr, dur: 0.2, ease: ease.enter });
  tl.tween(peel, { x: 700, y: 150, r: 10, o: 1, s: 0.95 }, { at: thr + 0.15, dur: 0.6, ease: ease.move });
  tl.tween(fall, 1, { at: thr + 0.8, dur: 1.3, ease: ease.linear });
  tl.tween(thrown, 1, { at: V.on(3, 'away'), dur: 0.5, ease: ease.enter });
  tl.tween(thrown, 0, { at: V.at(4) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(eightLbl, 0, { at: thr, dur: 0.5, ease: ease.move });
  tl.tween(loopLbl, 0, { at: thr, dur: 0.5, ease: ease.move });
  const shift = V.on(3, 'the next token');
  tl.tween(pos, 1, { at: shift, dur: 1.3, ease: ease.move });
  tl.tween(lit, 0, { at: shift, dur: 0.8, ease: ease.move });
  tl.tween(glow, 0, { at: shift, dur: 0.8, ease: ease.move });
  tl.tween(turns, 11, { at: shift, dur: 4, ease: ease.linear });

  // 4: this time the note is kept and travels along a thread to the next card; on [hand it to the next token] the
  //    words still to come step aside for the two earlier designs' names. [two earlier designs]: the card splits
  //    into two copies, the note goes to both, the ring goes, and each name glides under its copy.
  tl.tween(note, { x: 150, y: 178, r: -6, o: 1, s: 0.62 }, { at: V.on(4, 'keep'), dur: 0.7, ease: ease.enter });
  const handT = V.on(4, 'hand it');
  tl.tween(thread, 1, { at: handT, dur: 0.9, ease: ease.draw });
  tl.tween(note, { x: HX + 112, y: 150, r: 9, o: 1, s: 0.9 }, { at: handT + 0.25, dur: 1.2, ease: ease.move });
  tl.tween(rightOut, 1, { at: handT, dur: 0.4, ease: ease.move });
  tl.tween(pairLbl, 1, { at: handT + 0.1, dur: 0.6, ease: ease.enter });
  const two = V.on(4, 'two earlier');
  tl.tween(threadOut, 1, { at: two, dur: 0.8, ease: ease.move });
  tl.tween(tapeOut, 1, { at: two, dur: 0.9, ease: ease.move });
  // the names step out of the way while the copies split, and come back under them once they stand
  tl.tween(pairLbl, 0, { at: two, dur: 0.3, ease: ease.move });
  tl.set(pairMove, 1, two + 0.35);
  tl.tween(pairLbl, 1, { at: two + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(lightX, CX, { at: two, dur: 1.3, ease: ease.move });
  tl.set(sideL, { x: HX, y: HY, s: 1, o: 1 }, two);
  tl.set(sideR, { x: HX, y: HY, s: 1, o: 1 }, two);
  tl.tween(sideL, { ...L5, s: S5, o: 1 }, { at: two, dur: 1.3, ease: ease.move });
  tl.tween(sideR, { ...R5, s: S5, o: 1 }, { at: two + 0.1, dur: 1.3, ease: ease.move });
  tl.set(split, 1, two);
  tl.set(noteL, { x: HX + 112, y: 150, r: 9, o: 1, s: 0.9 }, two);
  tl.set(noteR, { x: HX + 112, y: 150, r: 9, o: 1, s: 0.9 }, two);
  const cornerL = { x: L5.x + 112 * S5, y: L5.y - 150 * S5, r: 9, o: 1, s: 0.9 };
  const cornerR = { x: R5.x + 112 * S5, y: R5.y - 150 * S5, r: 9, o: 1, s: 1.05 };
  tl.tween(noteL, cornerL, { at: two + 0.1, dur: 1.3, ease: ease.move });
  tl.tween(noteR, cornerR, { at: two + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(turns, 12.5, { at: two, dur: 4, ease: ease.linear });
  tl.tween(ring, 0, { at: two, dur: 0.8, ease: ease.move });
  tl.tween(hero, { x: HX, y: HY + 20, s: 0.9, o: 0 }, { at: two, dur: 0.8, ease: ease.move });

  // 5: [adds the note]: it sinks into the left copy and its letters blur. [multiplies the note]: on the right, the
  //    token's shutters open and close across the note from [a filter that the token sets], named, for about three
  //    seconds; [either way] it presses the card flat.
  const add = V.on(5, 'adds the note');
  tl.tween(addLbl, 1, { at: add, dur: 0.5, ease: ease.enter });
  tl.tween(noteL, { x: L5.x, y: L5.y, r: 0, o: 0, s: 1.1 }, { at: add, dur: 0.9, ease: ease.move });
  tl.tween(smudgeL, 1, { at: add + 0.3, dur: 0.8, ease: ease.move });
  const mult = V.on(5, 'multiplies the note');
  tl.tween(multLbl, 1, { at: mult, dur: 0.5, ease: ease.enter });
  tl.tween(noteR, { ...cornerR, x: R5.x + 190, y: R5.y - 5, r: 0, s: 1.25 }, { at: mult, dur: 0.8, ease: ease.move });
  const filt = V.on(5, 'a filter') - 0.05;
  tl.tween(gate, 1, { at: filt, dur: 0.6, ease: ease.move });
  tl.tween(shutLbl, 1, { at: filt, dur: 0.45, ease: ease.enter });
  tl.tween(traceR, 1, { at: V.on(5, 'token sets'), dur: 0.7, ease: ease.draw });
  tl.tween(gate, 2, { at: V.on(5, 'token sets') + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(gate, 1, { at: V.on(5, 'token sets') + 1.0, dur: 0.7, ease: ease.move });
  const eith = V.on(5, 'either way');
  tl.tween(traceR, 0, { at: eith, dur: 0.5, ease: ease.move });
  tl.tween(noteR, { x: R5.x, y: R5.y - 20, r: 0, o: 0, s: 1.5 }, { at: eith, dur: 0.9, ease: ease.move });
  tl.tween(flatR, 1, { at: eith + 0.35, dur: 0.8, ease: ease.move });
  tl.tween(listLbl, 1, { at: V.on(5, 'one list of numbers'), dur: 0.6, ease: ease.enter });

  // 6: the looped model with no note returns between them; all three get the same budget on [same budget].
  const a6 = V.at(6);
  tl.tween(listLbl, 0, { at: a6, dur: 0.5, ease: ease.move });
  tl.tween(paperLbl, 0, { at: a6, dur: 0.5, ease: ease.move });
  tl.tween(glyphs, 0, { at: a6, dur: 0.5, ease: ease.move });
  tl.tween(sideL, { x: X6[0], y: Y6, s: S6, o: 1 }, { at: a6, dur: 1.1, ease: ease.move });
  tl.tween(sideR, { x: X6[2], y: Y6, s: S6, o: 1 }, { at: a6, dur: 1.1, ease: ease.move });
  tl.set(hero, { x: X6[1], y: Y6 + 40, s: S6, o: 0 }, a6);
  tl.tween(paperTag, 1, { at: V.on(6, 'The authors'), dur: 0.5, ease: ease.enter });
  tl.tween(paperTag, 0, { at: V.end(6) + 0.15, dur: 0.5, ease: ease.move });
  const small = V.on(6, 'small looped model');
  tl.tween(hero, { x: X6[1], y: Y6, s: S6, o: 1 }, { at: small, dur: 0.8, ease: ease.enter });
  tl.tween(loopedLbl, 1, { at: V.on(6, 'looped model'), dur: 0.5, ease: ease.enter });
  tl.tween(budgetO, 1, { at: V.on(6, 'giving'), dur: 0.5, ease: ease.enter });
  tl.tween(budget, 1, { at: V.on(6, 'same budget'), dur: 1.3, ease: ease.move });
  tl.tween(flopsLbl, 1, { at: V.on(6, 'FLOPs#2'), dur: 0.6, ease: ease.enter });

  // 7: the three shrink and wait above a loss ruler; on [Lower is better] the looped model lands at 2.098.
  const a7 = V.at(7);
  tl.tween(budgetO, 0, { at: a7, dur: 0.6, ease: ease.move });
  tl.tween(flopsLbl, 0, { at: a7, dur: 0.6, ease: ease.move });
  tl.tween(sideInk, 0, { at: a7, dur: 0.5, ease: ease.move });
  tl.tween(heroInk, 0, { at: a7, dur: 0.5, ease: ease.move });
  tl.tween(sideL, { x: X6[0], y: Y7, s: GLYPH_S, o: 1 }, { at: a7, dur: 1.1, ease: ease.move });
  tl.tween(hero, { x: X6[1], y: Y7, s: GLYPH_S, o: 1 }, { at: a7, dur: 1.1, ease: ease.move });
  tl.tween(sideR, { x: X6[2], y: Y7, s: GLYPH_S, o: 1 }, { at: a7, dur: 1.1, ease: ease.move });
  tl.set(hand, 1, a7 + 1.15);
  tl.tween(ruler, 1, { at: a7 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(rulerDraw, 1, { at: a7 + 0.3, dur: 1.3, ease: ease.draw });
  tl.tween(lossLbl, 1, { at: V.on(7, 'loss'), dur: 0.5, ease: ease.enter });
  const low = V.on(7, 'lower is better');
  tl.tween(better, 1, { at: low, dur: 0.6, ease: ease.enter });
  tl.tween(landC, 1, { at: low, dur: 0.9, ease: ease.move });
  tl.tween(n0, 1, { at: low + 0.6, dur: 0.5, ease: ease.enter });

  // 8: from the first word, a "113M model" tag under the ruler's title. [a little worse]: the two note-passing
  //    designs land to its right, at 2.102 and 2.118, gaps beside them; [more loss] lights which way is worse;
  //    [hurt the model slightly] draws the gap; [Chapter three shows why]: a tag points ahead, until the question.
  tl.tween(tag113, 1, { at: V.at(8), dur: 0.5, ease: ease.enter });
  const higher = V.on(8, 'a little worse');
  tl.tween(landL, 1, { at: higher, dur: 0.9, ease: ease.move });
  tl.tween(landR, 1, { at: higher + 0.15, dur: 1.0, ease: ease.move });
  tl.tween(n12, 1, { at: higher + 0.7, dur: 0.5, ease: ease.enter });
  tl.tween(worse, 1, { at: V.on(8, 'more loss'), dur: 0.6, ease: ease.enter });
  tl.tween(gap, 1, { at: V.on(8, 'hurt the model slightly'), dur: 1.0, ease: ease.draw });
  tl.tween(why, 1, { at: V.on(8, 'Chapter three shows why'), dur: 0.5, ease: ease.enter });

  // 9: the card alone, faintly smudged, with the note beside it; the question follows the words.
  const a9 = V.at(9);
  tl.tween(ruler, 0, { at: a9, dur: 0.8, ease: ease.move });
  tl.set(heroBack, 1, a9);
  tl.set(hero, { x: rulerX(2.098), y: GLYPH_Y, s: GLYPH_S, o: 1 }, a9);
  tl.tween(hero, { x: 420, y: 300, s: 1, o: 1 }, { at: a9 + 0.2, dur: 1.5, ease: ease.move });
  tl.tween(lightX, 420, { at: a9 + 0.2, dur: 1.5, ease: ease.move });
  tl.tween(heroInk, 1, { at: a9 + 0.8, dur: 0.8, ease: ease.enter });
  tl.tween(smudge, 0.22, { at: a9 + 0.6, dur: 1.2, ease: ease.move });
  tl.tween(lastNote, { x: 610, y: 150, r: 12, o: 1, s: 0.85 }, { at: a9 + 1.0, dur: 1.0, ease: ease.enter });
  tl.tween(q1, 1, { at: V.on(9, 'pass') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(q2, 1, { at: V.on(9, 'without spoiling') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(smudge, 0.6, { at: V.on(9, 'spoiling'), dur: 0.7, ease: ease.move });

  return {
    tl,
    ch: { life, cardIn, tapeOut, rightOut, lightX, pairLbl, pairMove, shutLbl, paperTag, trace, tokenLbl, ring, turns, lit, glow, core, loopLbl, eightLbl, write1, pos },
    ch2: { peel, fall, thrown, note, thread, threadOut, split, hero, heroInk, sideL, sideR, sideInk, noteL, noteR },
    ch3: { addLbl, multLbl, paperLbl, glyphs, smudgeL, flatR, gate, traceR, listLbl, loopedLbl, budget, budgetO, flopsLbl },
    ch4: { hand, heroBack, ruler, rulerDraw, lossLbl, better, landC, landL, landR, n0, n12, worse, gap, tag113, why, smudge, q1, q2, lastNote },
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const { ch: c, ch2: c2, ch3: c3, ch4: c4 } = scene;
  const t = s.get(c.life);
  const pos = s.get(c.pos);
  const cardIn = s.get(c.cardIn);
  const tapeOut = s.get(c.tapeOut);
  const rightOut = s.get(c.rightOut);
  const hero = s.get(c2.hero);
  const bob = Math.sin(t * 0.9) * 3;
  const ring = s.get(c.ring);
  const back = s.get(c4.heroBack) > 0.5;
  const hand = s.get(c4.hand) > 0.5 && !back;
  const onRuler = s.get(c4.hand) > 0.5;
  const write1 = s.get(c.write1);

  // the tape: whichever card sits at d = 0 is the one being read; after the shift, "capital" is posed by `hero`
  const cards = WORDS.map((word, i) => {
    const d = i - pos;
    const L = layout(d);
    const isHero = Math.abs(d) < 0.5 || (i === 1 && pos > 0.5);
    let x = L.x;
    let y = HY + bob * L.s;
    let sc = L.s;
    let o = L.o;
    // every word on the tape is printed at full strength; "capital" lights up when it is picked
    let ink = 1;
    if (i === 1 && pos >= 0.999) {
      x = hero.x;
      y = hero.y + bob * hero.s;
      sc = hero.s;
      o = hand ? 0 : hero.o;
      ink = s.get(c2.heroInk);
    } else {
      if (d > 0.5) o *= 1 - rightOut;
      if (i === 0) o = Math.abs(d) < 0.5 ? cardIn * L.o : L.o * (1 - tapeOut);
      if (i === 0 && Math.abs(d) < 0.5) sc *= lerp(0.9, 1, cardIn);
    }
    return { word, i, x, y, sc, o, isHero, ink };
  });

  const sideL = s.get(c2.sideL);
  const sideR = s.get(c2.sideR);
  const sideInk = s.get(c2.sideInk);
  const peel = s.get(c2.peel);
  const fall = s.get(c2.fall);
  const note = s.get(c2.note);
  const split = s.get(c2.split) > 0.5;
  const noteL = s.get(c2.noteL);
  const noteR = s.get(c2.noteR);
  const gate = s.get(c3.gate);
  const slats = gate > 0.001 ? GATE_A.map((a, k) => (gate <= 1 ? lerp(1, a, gate) : lerp(a, GATE_B[k], gate - 1))) : undefined;
  const glyphs = s.get(c3.glyphs);
  const paperO = s.get(c3.paperLbl);
  const lightX = s.get(c.lightX);

  // the peeled core: lifts out to the right, then drops out through the bottom of the frame
  const peelY = peel.y + fall * fall * 640;
  const peelX = peel.x + fall * 50;

  const markers: RulerMarker[] = [
    {
      kind: 'looped',
      v: 2.098,
      name: DESIGNS.looped.name,
      value: '2.098',
      color: TEAL,
      land: s.get(c4.landC),
      from: [X6[1], Y7],
      show: hand ? 1 : 0,
      num: s.get(c4.n0),
      label: { x: rulerX(2.098) - 34, y: 358, anchor: 'end' },
    },
    {
      kind: 'adds',
      v: 2.102,
      name: DESIGNS.adds.name,
      value: '2.102',
      delta: '+0.004',
      color: AMBER,
      land: s.get(c4.landL),
      from: [X6[0], Y7],
      show: onRuler ? 1 : 0,
      num: s.get(c4.n12),
      label: { x: 652, y: 212, anchor: 'start' },
    },
    {
      kind: 'mult',
      v: 2.118,
      name: DESIGNS.mult.name,
      value: '2.118',
      delta: '+0.020',
      color: MULT_GREY,
      land: s.get(c4.landR),
      from: [X6[2], Y7],
      show: onRuler ? 1 : 0,
      num: s.get(c4.n12),
      label: { x: rulerX(2.118), y: 288, anchor: 'middle' },
    },
  ];

  // a design's name: on line 4 "paper's name = what it does" beside the ring, then under its copy of the card;
  // from line 6 just what it does
  const pairO = s.get(c.pairLbl);
  const pairMove = s.get(c.pairMove);
  const sideName = (p: Pose, d: typeof DESIGNS.adds, k: number, glyphO: number) => {
    if (pairO <= 0.002 || onRuler) return null;
    const fs = 26;
    const x = lerp(PAIR_X, p.x, pairMove);
    const y = lerp(PAIR_Y[k], nameY(p), pairMove);
    const w = d.full.length * fs * 0.5;
    return (
      <g opacity={pairO}>
        <Label x={x} y={y} text={d.full} size={fs} color={d.color} opacity={paperO} />
        <Label x={p.x} y={nameY(p)} text={d.name} size={fs} color={d.color} opacity={1 - paperO} />
        <text x={x - w / 2 - 14} y={y + 1} textAnchor="end" fontFamily={ui} fontWeight={700} fontSize={36} fill={d.color} opacity={glyphs * glyphO}>
          {d.glyph}
        </text>
      </g>
    );
  };

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={lightX} y={HY + 40} rx={560} ry={330} />
      <Motes t={t} opacity={0.9} />

      {/* the loop ring */}
      <LoopRing uid={UID} x={HX} y={HY + bob} r={RING_R} opacity={ring} lit={s.get(c.lit)} spin={s.get(c.turns)} comet={ring} />

      {/* the two earlier designs: copies of the card that carry the note */}
      {!onRuler &&
        [
          { p: sideL, sm: s.get(c3.smudgeL), fl: 0, tr: 0 },
          { p: sideR, sm: 0, fl: s.get(c3.flatR), tr: s.get(c3.traceR) },
        ].map(({ p, sm, fl, tr }, k) => (
          <TokenCard key={k} uid={UID} x={p.x} y={p.y + bob * p.s} scale={p.s} word="capital" ink={sideInk} opacity={p.o} smudge={sm} flat={fl} lit={0.3} trace={tr} />
        ))}

      {cards.map((k) => (
        <TokenCard
          key={k.i}
          uid={UID}
          x={k.x}
          y={k.y}
          scale={k.sc}
          word={k.word}
          ink={k.ink}
          fontSize={k.word === 'capital' ? 58 : undefined}
          opacity={k.o}
          lit={k.isHero ? 0.35 + 0.65 * s.get(c.glow) : k.i === 1 ? 0.6 * write1 * (1 - pos) : 0}
          core={k.isHero ? s.get(c.core) : 0}
          smudge={k.i === 1 ? s.get(c4.smudge) : 0}
          trace={k.i === 0 ? s.get(c.trace) : 0}
        />
      ))}

      {/* the thinking thrown away */}
      <Note uid={UID} x={peelX} y={peelY} w={120 * peel.s} h={84 * peel.s} rot={peel.r + fall * 70} opacity={peel.o * (peelY < 800 ? 1 : 0)} crumple={fall * 0.5} />
      <Label x={790} y={122} text="thrown away" anchor="start" size={30} color={LABEL} opacity={s.get(c2.thrown)} />

      {/* the note, kept and handed on along a thread */}
      {(() => {
        const draw = s.get(c2.thread);
        const out = s.get(c2.threadOut);
        if (draw <= 0 || out >= 1) return null;
        const d = `M150 178 Q${(150 + HX + 112) / 2} 40 ${HX + 112} 150`;
        return (
          <g opacity={1 - out}>
            <path d={d} fill="none" stroke={AMBER} strokeOpacity={0.22} strokeWidth={10} pathLength={1} strokeDasharray={`${draw} 1`} strokeLinecap="round" />
            <path d={d} fill="none" stroke="#ffd48a" strokeWidth={3} pathLength={1} strokeDasharray={`${draw} 1`} strokeLinecap="round" />
          </g>
        );
      })()}
      {!split && <Note uid={UID} x={note.x} y={note.y + bob * 0.5} w={120 * note.s} h={84 * note.s} rot={note.r} opacity={note.o} />}
      <Note uid={UID} x={noteL.x} y={noteL.y + bob * 0.5} w={120 * noteL.s} h={84 * noteL.s} rot={noteL.r} opacity={noteL.o} />
      <Note uid={UID} x={noteR.x} y={noteR.y + bob * 0.5} w={120 * noteR.s} h={84 * noteR.s} rot={noteR.r} opacity={noteR.o} slats={slats} />
      {slats && noteR.o > 0.05 && (
        <g opacity={s.get(c.shutLbl) * noteR.o}>
          <Label x={noteR.x} y={noteR.y - 84 * noteR.s * 0.5 - 46} text="shutters set" size={26} color={LABEL} />
          <Label x={noteR.x} y={noteR.y - 84 * noteR.s * 0.5 - 16} text="by the token" size={26} color={LABEL} />
        </g>
      )}

      {/* labels */}
      <Label x={HX} y={528} text="token" opacity={s.get(c.tokenLbl)} />
      <Label x={HX - RING_R - 34} y={HY - 6} text="looped model" anchor="end" size={30} color={TEAL} opacity={s.get(c.loopLbl)} />
      <Label x={HX - RING_R - 34} y={HY + 40} text="eight turns" anchor="end" size={30} color={DIM} opacity={s.get(c.eightLbl)} />
      <Label x={TAPE_MID} y={HY + (340 * TAPE_S) / 2 + 44} text="an invented example sentence" size={22} color={DIM} weight={500} opacity={1 - rightOut} />

      {sideName(sideL, DESIGNS.adds, 0, s.get(c3.addLbl))}
      {sideName(sideR, DESIGNS.mult, 1, s.get(c3.multLbl))}
      {!onRuler && <Label x={hero.x} y={nameY(hero)} text={DESIGNS.looped.name} size={26} color={TEAL} opacity={s.get(c3.loopedLbl) * hero.o} />}

      {/* both designs end up as one list of numbers */}
      {(() => {
        const o = s.get(c3.listLbl);
        if (o <= 0.002) return null;
        const y = L5.y + 10;
        return (
          <g opacity={o} stroke={LABEL} strokeWidth={2.5} strokeLinecap="round" fill="none">
            <Label x={CX} y={y} text="one list of numbers" size={30} />
            <line x1={CX - 150} x2={L5.x + 112} y1={y - 10} y2={y - 10} strokeOpacity={0.6} />
            <path d={`M${L5.x + 124} ${y - 20} L${L5.x + 110} ${y - 10} L${L5.x + 124} ${y}`} strokeOpacity={0.6} />
            <line x1={CX + 150} x2={R5.x - 112} y1={y - 10} y2={y - 10} strokeOpacity={0.6} />
            <path d={`M${R5.x - 124} ${y - 20} L${R5.x - 110} ${y - 10} L${R5.x - 124} ${y}`} strokeOpacity={0.6} />
          </g>
        );
      })()}

      {/* the same budget for all three */}
      {(() => {
        const o = s.get(c3.budgetO);
        if (o <= 0.002) return null;
        const b = s.get(c3.budget);
        const y = nameY({ y: Y6, s: S6 }) + 26;
        return (
          <g opacity={o}>
            {X6.map((x) => (
              <g key={x}>
                <rect x={x - 95} y={y} width={190} height={14} rx={7} fill="#ffffff" opacity={0.1} />
                <rect x={x - 95} y={y} width={190 * b} height={14} rx={7} fill={LABEL} opacity={0.85} />
              </g>
            ))}
            <Label x={CX} y={y + 66} text="FLOPs = additions and multiplications" size={30} opacity={s.get(c3.flopsLbl)} />
          </g>
        );
      })()}

      {/* the loss ruler */}
      <LossRuler
        uid={UID}
        opacity={s.get(c4.ruler)}
        draw={s.get(c4.rulerDraw)}
        loss={s.get(c4.lossLbl)}
        better={s.get(c4.better)}
        worse={s.get(c4.worse)}
        gap={s.get(c4.gap)}
        markers={markers}
      />
      {/* which test this is, under the ruler's title, and a pointer ahead to the reason */}
      {s.get(c4.tag113) * s.get(c4.ruler) > 0.002 && (
        <text x={RULER.x1} y={RULER.y + 106} textAnchor="end" fontFamily={ui} fontSize={24} fill={LABEL} opacity={s.get(c4.tag113) * s.get(c4.ruler)}>
          <tspan fontWeight={600}>113M model</tspan>
          <tspan fontWeight={500} fill={DIM}>{'  ·  '}</tspan>
          <tspan fontWeight={500}>one run each (single-seed)</tspan>
        </text>
      )}
      {/* the paper the authors wrote */}
      {(() => {
        const o = s.get(c.paperTag);
        if (o <= 0.002) return null;
        return (
          <g opacity={o}>
            <rect x={CX - 252} y={58} width={504} height={40} rx={20} fill="#11141b" stroke={LABEL} strokeOpacity={0.35} strokeWidth={1.5} />
            <Label x={CX} y={86} text="Recurloop Transformer · arXiv 2612.03907" size={22} weight={500} color={LABEL} />
          </g>
        );
      })()}
      {(() => {
        const w = s.get(c4.why) * s.get(c4.ruler);
        if (w <= 0.002) return null;
        return (
          <g opacity={w} transform={`translate(${(1 - s.get(c4.why)) * 14} 0)`}>
            <rect x={952} y={190} width={214} height={42} rx={21} fill="#11141b" stroke={AMBER} strokeOpacity={0.7} strokeWidth={2} />
            <Label x={1059} y={219} text="why: chapter 3" size={24} weight={600} color={AMBER} />
          </g>
        );
      })()}

      {/* the note beside the card, and the question */}
      {(() => {
        const n = s.get(c4.lastNote);
        return <Note uid={UID} x={n.x} y={n.y + bob * 0.5} w={120 * n.s} h={84 * n.s} rot={n.r} opacity={n.o} />;
      })()}
      {(() => {
        const a = s.get(c4.q1);
        const b = s.get(c4.q2);
        if (a + b <= 0.002) return null;
        return (
          <g fontFamily={ui} fontWeight={600} fill={LABEL} fontSize={46}>
            <text x={700} y={262} opacity={a} transform={`translate(${(1 - a) * 16} 0)`}>
              Can a note travel
            </text>
            <g opacity={b} transform={`translate(${(1 - b) * 16} 0)`}>
              <text x={700} y={322}>
                without spoiling
              </text>
              <text x={700} y={382}>
                the token?
              </text>
            </g>
          </g>
        );
      })()}
    </g>
  );
}

export const vizScene = () => scene;

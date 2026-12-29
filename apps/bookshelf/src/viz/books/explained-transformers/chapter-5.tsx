// Transformers, chapter 5: one bar chart of twelve candidate next words. Scores become probabilities, a
// temperature dial flattens and sharpens them, greedy and sampled paths branch, top k cuts the tail, and the
// book ends on one chosen word.
import { MathLabel, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import type { ReactElement } from 'react';
import {
  ATTN,
  ATTN_HI,
  Arrow,
  Chip,
  DIM,
  Defs,
  EDIT,
  GOLD,
  Glow,
  HALO,
  HEAD_COLORS,
  INK,
  LILAC,
  Label,
  Pool,
  ROSE,
  SKY,
  SOFT,
  WORDBAR,
  WordBar,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-transformers-5';

// ── the book's made-up scores ─────────────────────────────────────────────
const WORDS = ['mat', 'floor', 'chair', 'sofa', 'rug', 'bed', 'table', 'grass', 'roof', 'fence', 'moon', 'keyboard'];
const SCORES = [6.0, 4.4, 4.0, 3.8, 3.5, 3.1, 2.8, 2.4, 1.9, 1.4, 0.4, -0.5];
const N = WORDS.length;
const NAMED = [0, 1, 2, 10];
const MOON = 10;
function probs(T: number): number[] {
  const e = SCORES.map((s) => Math.exp((s - SCORES[0]) / T));
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / z);
}
const P1 = probs(1);
const TOP3 = P1[0] + P1[1] + P1[2]; // 0.7936
const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
// ten draws at T = 0.7, in order (0 = mat, 1 = floor)
const DRAWS = [0, 0, 1, 0, 0, 0, 0, 0, 1, 0];

// ── geometry ──────────────────────────────────────────────────────────────
interface CG {
  x0: number;
  base: number;
  pitch: number;
  bw: number;
  hs: number;
}
const CG_A: CG = { x0: 340, base: 470, pitch: 62, bw: 42, hs: 1 };
const CG_B: CG = { x0: 150, base: 470, pitch: 62, bw: 42, hs: 1 };
const CG_MINI: CG = { x0: 74, base: 205, pitch: 24, bw: 16, hs: 0.42 };
const CG_C: CG = { x0: 250, base: 470, pitch: 62, bw: 42, hs: 1 };
const CG_LEFT: CG = { x0: 84, base: 262, pitch: 22, bw: 15, hs: 0.42 };
const CG_END: CG = { x0: 300, base: 490, pitch: 62, bw: 42, hs: 1 };
const PROB_PX = 300; // 100% in px
const SCORE_PX = 42;
const EXP_PX = 330; // e^6 in px
const barXc = (g: CG, i: number) => g.x0 + i * g.pitch;

interface DialG {
  x: number;
  y: number;
  r: number;
}
const DIAL_BIG: DialG = { x: 1090, y: 330, r: 105 };
const DIAL_SMALL: DialG = { x: 1150, y: 112, r: 50 };
const DIAL_MID: DialG = { x: 640, y: 196, r: 78 };
const DIAL_END: DialG = { x: 1110, y: 300, r: 70 };
const T_MIN = 0.1;
const T_MAX = 5;
const tU = (T: number) => (Math.log(T) - Math.log(T_MIN)) / (Math.log(T_MAX) - Math.log(T_MIN));
const HOT = '#f0708a';

// sentences (lines 8–9)
const PRE_END = 700;
const ROW_Y = [300, 372, 444];
const BRANCH_Y = 446;
// thumbnails (line 13)
const TH_X = [160, 400, 640, 880, 1120];
const TH_Y = 290;
const TH_W = 196;
const TH_H = 140;
const TH_WORD = ['directions', 'order', 'many heads', 'one stream', 'a choice'];

// ── timeline ──────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  const cg = tl.channel<CG>('cg', CG_A);
  const chartO = tl.channel('chartO', 1);
  const rise = tl.channel('rise', 0);
  const T = tl.channel('T', 1);
  const exp = tl.channel('exp', 0);
  const div = tl.channel('div', 0);

  // line 0: the model, and a score for every word
  const box = tl.channel('box', 0);
  const boxPos = tl.channel('boxPos', { x: 640, s: 1.35 });
  tl.tween(boxPos, { x: 150, s: 1 }, { at: voice.on(0, 'It') - 0.3, dur: 1.1, ease: ease.move });
  const boxEmpty = tl.channel('boxEmpty', 0);
  const scoreLbl = tl.channel('scoreLbl', 0);
  const tag = tl.channel('tag', 0);
  const names = tl.channel('names', 0);
  tl.tween(box, 1, { at: 0, dur: 0.7, ease: ease.enter });
  tl.tween(boxEmpty, 1, { at: voice.on(0, 'answer') - 0.5, dur: 1.0, ease: ease.linear });
  tl.tween(rise, 1, { at: voice.on(0, 'ends') - 0.1, dur: 2.0, ease: ease.linear });
  tl.tween(scoreLbl, 1, { at: voice.on(0, 'score'), dur: 0.5, ease: ease.enter });
  tl.tween(names, 1, { at: voice.on(0, 'word') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(tag, 1, { at: voice.on(0, 'say') - 0.2, dur: 0.5, ease: ease.enter });

  // line 1: the prompt; mat, floor, chair, moon light up
  const prompt = tl.channel('prompt', 0);
  const promptPos = tl.channel('promptPos', { x: 640, y: 92, s: 1 });
  const lit = NAMED.map((_, j) => tl.channel(`lit${j}`, 0));
  const scoresO = tl.channel('scoresO', 1);
  tl.tween(scoreLbl, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(prompt, 1, { at: voice.on(1, 'prompt') - 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(lit[0], 1, { at: voice.on(1, 'mat') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lit[1], 1, { at: voice.on(1, 'floor') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lit[2], 1, { at: voice.on(1, 'chair') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lit[3], 1, { at: voice.on(1, 'moon') - 0.1, dur: 0.4, ease: ease.enter });

  // line 2: softmax: exponentiate, divide; slices of one bar
  const softLbl = tl.channel('softLbl', 0);
  const strip = tl.channel('strip', 0);
  const stripX = tl.channel('stripX', 1130);
  const p59 = tl.channel('p59', 0);
  for (const ch of lit) tl.tween(ch, 0, { at: voice.on(2, 'exponentiate') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(scoresO, 0, { at: voice.on(2, 'exponentiate') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(softLbl, 1, { at: voice.on(2, 'softmax') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(exp, 1, { at: voice.on(2, 'exponentiate'), dur: 1.1, ease: ease.move });
  tl.tween(div, 1, { at: voice.on(2, 'divide'), dur: 1.1, ease: ease.move });
  tl.tween(p59, 1, { at: voice.on(2, 'total') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(strip, 1, { at: voice.on(2, 'Every') - 0.1, dur: 1.4, ease: ease.linear });

  // line 3: the temperature dial
  const dialO = tl.channel('dialO', 0);
  const dialG = tl.channel<DialG>('dialG', DIAL_BIG);
  const dialRing = tl.channel('dialRing', 0);
  const tempLbl = tl.channel('tempLbl', 0);
  const formula = tl.channel('formula', 0);
  const l3 = voice.at(3);
  tl.tween(box, 0, { at: l3 - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(softLbl, 0, { at: l3 - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(p59, 0, { at: l3 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(cg, CG_B, { at: l3 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(stripX, 900, { at: l3 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(promptPos, { x: 490, y: 70, s: 0.85 }, { at: l3 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(dialO, 1, { at: voice.on(3, 'formula'), dur: 0.7, ease: ease.enter });
  tl.tween(dialRing, 1, { at: voice.on(3, 'dial') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(tempLbl, 1, { at: voice.on(3, 'temperature') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(formula, 1, { at: voice.on(3, 'divides') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(T, 1.6, { at: voice.on(3, 'changes') - 0.2, dur: 0.45, ease: ease.move });
  tl.tween(T, 0.6, { at: voice.on(3, 'changes') + 0.25, dur: 0.5, ease: ease.move });
  tl.tween(T, 1, { at: voice.on(3, 'everything') + 0.1, dur: 0.4, ease: ease.move });

  // line 4: cold
  const madeUp = tl.channel('madeUp', 0);
  const near100 = tl.channel('near100', 0);
  tl.tween(formula, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(T, 0.2, { at: voice.on(4, 'cold') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(near100, 1, { at: voice.on(4, 'mat') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(madeUp, 1, { at: voice.on(4, 'zero'), dur: 0.5, ease: ease.enter });

  // line 5: hot
  const flat = tl.channel('flat', 0);
  const moonO = tl.channel('moonO', 0);
  tl.tween(near100, 0, { at: voice.on(5, 'hot') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(T, 3, { at: voice.on(5, 'hot') - 0.1, dur: 1.7, ease: ease.move });
  tl.tween(flat, 1, { at: voice.on(5, 'uniform') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(moonO, 1, { at: voice.on(5, 'moon') - 0.1, dur: 0.6, ease: ease.enter });

  // line 6: settle at 0.7; best word or roll the dice
  const p79 = tl.channel('p79', 0);
  const btn1 = tl.channel('btn1', 0);
  const btn2 = tl.channel('btn2', 0);
  const point = tl.channel('point', 0);
  tl.tween(flat, 0, { at: voice.at(6) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(moonO, 0, { at: voice.at(6) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(tempLbl, 0, { at: voice.at(6) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(strip, 0, { at: voice.at(6) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(T, 0.7, { at: voice.on(6, 'Settle'), dur: 1.4, ease: ease.move });
  tl.tween(p79, 1, { at: voice.on(6, 'moderate'), dur: 0.5, ease: ease.enter });
  tl.tween(dialG, DIAL_SMALL, { at: voice.on(6, 'real') - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(btn1, 1, { at: voice.on(6, 'always') - 0.3, dur: 0.6, ease: ease.pop });
  tl.tween(btn2, 1, { at: voice.on(6, 'roll') - 0.5, dur: 0.6, ease: ease.pop });
  tl.tween(point, 1, { at: voice.on(6, 'best') - 0.2, dur: 0.8, ease: ease.draw });
  const dice = tl.channel('dice', 0);
  tl.tween(dice, 1, { at: voice.on(6, 'roll'), dur: 0.8, ease: ease.linear });

  // line 7: greedy's pin; ten draws
  const pin = tl.channel('pin', 0);
  const drawsLbl = tl.channel('drawsLbl', 0);
  const balls = tl.channel('balls', 0); // seconds into the draws
  const ballsO = tl.channel('ballsO', 1);
  tl.tween(point, 0, { at: voice.on(7, 'Greedy') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(p79, 0, { at: voice.on(7, 'Greedy') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(pin, 1, { at: voice.on(7, 'Greedy'), dur: 0.7, ease: ease.move });
  tl.tween(drawsLbl, 1, { at: voice.on(7, 'Sampling') - 0.1, dur: 0.5, ease: ease.enter });
  const DRAW_T0 = voice.on(7, 'draws') - 0.1;
  const DRAW_DT = (voice.on(7, 'not') - 0.2 - DRAW_T0) / (DRAWS.length - 1);
  tl.tween(balls, 1, { at: DRAW_T0, dur: DRAW_DT * (DRAWS.length - 1) + 0.9, ease: ease.linear });

  // line 8: the chart shrinks; the greedy sentence, three times
  const rows = tl.channel('rows', 0);
  const thread = tl.channel('thread', 0);
  const same = tl.channel('same', 0);
  const invented = tl.channel('invented', 0);
  const tallyPos = tl.channel('tallyPos', 0);
  const l8 = voice.at(8);
  for (const ch of [btn1, btn2, dice, dialO, prompt]) tl.tween(ch, 0, { at: l8 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(ballsO, 0, { at: l8 - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(cg, CG_MINI, { at: l8 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(tallyPos, 1, { at: l8 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(thread, 1, { at: voice.on(8, 'difference'), dur: 1.0, ease: ease.draw });
  tl.tween(rows, 1, { at: voice.on(8, 'greedy'), dur: 0.6, ease: ease.enter });
  tl.tween(rows, 2, { at: voice.on(8, 'exact'), dur: 0.6, ease: ease.enter });
  tl.tween(rows, 3, { at: voice.on(8, 'sentence') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(same, 1, { at: voice.on(8, 'every') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(invented, 1, { at: voice.on(8, 'retells'), dur: 0.5, ease: ease.enter });

  // line 9: one different turn
  const merge = tl.channel('merge', 0);
  const branch = tl.channel('branch', 0);
  const never = tl.channel('never', 0);
  tl.tween(same, 0, { at: voice.at(9) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(merge, 1, { at: voice.at(9) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(branch, 1, { at: voice.on(9, 'takes'), dur: 1.0, ease: ease.draw });
  tl.tween(branch, 2, { at: voice.on(9, 'whole'), dur: 1.4, ease: ease.linear });
  tl.tween(never, 1, { at: voice.on(9, 'greedy') - 0.1, dur: 0.6, ease: ease.enter });

  // line 10: top k
  const bracket = tl.channel('bracket', 0);
  const keep = tl.channel('keep', 0);
  const cut = tl.channel('cut', 0);
  const renorm = tl.channel('renorm', 0);
  const l10 = voice.at(10);
  for (const ch of [rows, thread, invented, never, branch, merge, drawsLbl, pin]) tl.tween(ch, 0, { at: l10 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(balls, 0, { at: l10 - 0.4, dur: 0.01, ease: ease.linear });
  tl.tween(cg, CG_C, { at: l10 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(T, 1, { at: l10 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(stripX, 1100, { at: l10 - 0.3, dur: 0.01, ease: ease.linear });
  tl.tween(strip, 1, { at: l10 + 0.2, dur: 0.8, ease: ease.linear });
  tl.tween(bracket, 1, { at: voice.on(10, 'Top') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(keep, 1, { at: voice.on(10, 'keep') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cut, 1, { at: voice.on(10, 'cut') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(renorm, 1, { at: voice.on(10, 'renormalize') - 0.1, dur: 0.6, ease: ease.enter });

  // line 11: the survivors absorb the tail
  const absorb = tl.channel('absorb', 0);
  const sum748 = tl.channel('sum748', 0);
  const slots = tl.channel('slots', 1);
  tl.tween(absorb, 1, { at: voice.on(11, 'absorb') - 0.2, dur: 2.4, ease: ease.move });
  tl.tween(sum748, 1, { at: voice.on(11, 'three#2') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(slots, 0, { at: voice.on(11, 'silly') - 0.1, dur: 0.9, ease: ease.move });

  // line 12: one dial trades reliability for surprise
  const scale = tl.channel('scale', 0);
  const chips = [0, 1, 2, 3].map((j) => tl.channel(`chip${j}`, 0));
  const ends = tl.channel('ends', 0);
  const l12 = voice.at(12);
  for (const ch of [bracket, keep, renorm, sum748, strip]) tl.tween(ch, 0, { at: l12 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(cg, CG_LEFT, { at: l12 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(absorb, 0, { at: l12 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(cut, 0, { at: l12 - 0.2, dur: 1.2, ease: ease.move });
  tl.set(dialG, DIAL_MID, l12 - 0.3);
  tl.tween(dialO, 1, { at: voice.on(12, 'dial') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(scale, 1, { at: voice.on(12, 'trades') - 0.4, dur: 0.9, ease: ease.draw });
  tl.tween(ends, 1, { at: voice.on(12, 'reliability') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(ends, 2, { at: voice.on(12, 'surprise') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(T, 0.2, { at: voice.on(12, 'Cold') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(chips[0], 1, { at: voice.on(12, 'facts') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(chips[1], 1, { at: voice.on(12, 'code') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(T, 2.2, { at: voice.on(12, 'warm') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(chips[2], 1, { at: voice.on(12, 'stories') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(chips[3], 1, { at: voice.on(12, 'brainstorms') - 0.1, dur: 0.5, ease: ease.pop });

  // line 13: the whole machine, in five thumbnails
  const thumbs = tl.channel('thumbs', 0);
  const thLit = TH_X.map((_, j) => tl.channel(`th${j}`, 0));
  const l13 = voice.at(13);
  for (const ch of [scale, ends, dialO, ...chips]) tl.tween(ch, 0, { at: l13 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(chartO, 0, { at: l13 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(thumbs, 1, { at: l13, dur: 1.2, ease: ease.linear });
  const thWords = ['directions', 'order', 'heads', 'stream', 'choice'];
  thWords.forEach((w, j) => tl.tween(thLit[j], 1, { at: voice.on(13, w) - 0.3, dur: 0.5, ease: ease.enter }));

  // line 14: weighed, warmed, chosen
  const endO = tl.channel('endO', 0);
  const warmTurn = tl.channel('warmTurn', 0);
  const chosen = tl.channel('chosen', 0);
  const wwc = [0, 1, 2].map((j) => tl.channel(`wwc${j}`, 0));
  const l14 = voice.at(14);
  tl.tween(thumbs, 0, { at: l14 - 0.5, dur: 0.6, ease: ease.move });
  tl.set(cg, CG_END, l14 - 0.3);
  tl.set(T, 1, l14 - 0.3);
  tl.set(rise, 0, l14 - 0.3);
  tl.set(dialG, DIAL_END, l14 - 0.3);
  tl.tween(chartO, 1, { at: l14 - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(endO, 1, { at: l14 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(rise, 1, { at: voice.on(14, 'weighed') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(wwc[0], 1, { at: voice.on(14, 'weighed') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dialO, 1, { at: voice.on(14, 'warmed') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(T, 0.8, { at: voice.on(14, 'warmed') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(warmTurn, 1, { at: voice.on(14, 'warmed') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(wwc[1], 1, { at: voice.on(14, 'warmed') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(chosen, 1, { at: voice.on(14, 'chosen') - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(wwc[2], 1, { at: voice.on(14, 'chosen') - 0.1, dur: 0.4, ease: ease.enter });

  return {
    tl, life, cg, chartO, rise, T, exp, div, box, boxPos, boxEmpty, scoreLbl, tag, names, prompt, promptPos, lit, scoresO,
    softLbl, strip, stripX, p59, dialO, dialG, dialRing, tempLbl, formula, madeUp, near100, flat, moonO, p79, btn1,
    btn2, point, dice, pin, drawsLbl, balls, ballsO, rows, thread, same, invented, tallyPos, merge, branch, never, bracket, keep,
    cut, renorm, absorb, sum748, slots, scale, chips, ends, thumbs, thLit, endO, warmTurn, chosen, wwc, DRAW_T0, DRAW_DT,
  };
}
const scene = buildScene();

// ── pieces ────────────────────────────────────────────────────────────────
function Dial({ g, T, opacity, ring = 0 }: { g: DialG; T: number; opacity: number; ring?: number }) {
  if (opacity <= 0.01) return null;
  const { x, y, r } = g;
  const ang = (u: number) => ((lerp(-120, 120, u) - 90) * Math.PI) / 180;
  const segs: ReactElement[] = [];
  const NS = 16;
  for (let k = 0; k < NS; k++) {
    const a0 = ang(k / NS);
    const a1 = ang((k + 1) / NS);
    segs.push(
      <path
        key={k}
        d={`M ${x + Math.cos(a0) * r} ${y + Math.sin(a0) * r} A ${r} ${r} 0 0 1 ${x + Math.cos(a1) * r} ${y + Math.sin(a1) * r}`}
        fill="none"
        stroke={mix(SKY, HOT, (k + 0.5) / NS)}
        strokeWidth={Math.max(6, r * 0.13)}
        strokeLinecap="butt"
      />,
    );
  }
  const u = clamp01(tU(T));
  const a = ang(u);
  const big = r > 70;
  const ticks = big ? [0.2, 1, 3] : [];
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.08} fill="#151b27" stroke={SOFT} strokeOpacity={0.25} strokeWidth={2} />
      {segs}
      {ticks.map((tv) => {
        const ta = ang(tU(tv));
        return (
          <g key={tv}>
            <line x1={x + Math.cos(ta) * r * 0.84} y1={y + Math.sin(ta) * r * 0.84} x2={x + Math.cos(ta) * r * 1.12} y2={y + Math.sin(ta) * r * 1.12} stroke={INK} strokeWidth={2.5} />
            <Label x={x + Math.cos(ta) * r * 1.34} y={y + Math.sin(ta) * r * 1.3} text={`${tv}`} size={22} color={SOFT} weight={700} />
          </g>
        );
      })}
      <line x1={x} y1={y} x2={x + Math.cos(a) * r * 0.78} y2={y + Math.sin(a) * r * 0.78} stroke={INK} strokeWidth={Math.max(3, r * 0.06)} strokeLinecap="round" />
      <circle cx={x} cy={y} r={Math.max(5, r * 0.1)} fill={mix(SKY, HOT, u)} stroke={INK} strokeWidth={2} />
      <Label x={x} y={y + r * 0.5} text={`T = ${T.toFixed(1)}`} size={Math.max(20, r * 0.3)} color={INK} weight={800} />
      {ring > 0.01 && ring < 0.999 && <circle cx={x} cy={y} r={r * (1.2 + 0.25 * ring)} fill="none" stroke={ATTN_HI} strokeWidth={4} opacity={bump(ring)} />}
    </g>
  );
}

function Pin({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M 0 0 C -6 -10 -16 -18 -16 -30 A 16 16 0 1 1 16 -30 C 16 -18 6 -10 0 0 Z" fill={ATTN} stroke={HALO} strokeWidth={2} />
      <circle cx={0} cy={-30} r={6} fill="#fff3e0" />
    </g>
  );
}

function Die({ x, y, s, rot, opacity }: { x: number; y: number; s: number; rot: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const pips: [number, number][] = [
    [-0.5, -0.5],
    [0.5, 0.5],
    [0, 0],
    [0.5, -0.5],
    [-0.5, 0.5],
  ];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={opacity}>
      <rect x={-16} y={-16} width={32} height={32} rx={7} fill={INK} stroke={HALO} strokeWidth={2} />
      {pips.map(([px, py], k) => (
        <circle key={k} cx={px * 18} cy={py * 18} r={3.4} fill={HALO} />
      ))}
    </g>
  );
}

/** A small picture of each chapter's hero, for line 13. */
function Thumb({ j, x, y, lit, o }: { j: number; x: number; y: number; lit: number; o: number }) {
  if (o <= 0.01) return null;
  const w = TH_W;
  const h = TH_H;
  const L = x - w / 2;
  const Tt = y - h / 2;
  const els: ReactElement[] = [];
  if (j === 0) {
    // the word map: a few dots, and king − man + woman as a parallelogram
    const pts: [number, number, string][] = [
      [0.2, 0.75, '#b8c4d6'],
      [0.45, 0.78, '#b8c4d6'],
      [0.25, 0.3, GOLD],
      [0.5, 0.33, GOLD],
      [0.72, 0.62, SKY],
      [0.85, 0.48, SKY],
      [0.78, 0.25, ROSE],
    ];
    els.push(<line key="a1" x1={L + 0.2 * w} y1={Tt + 0.75 * h} x2={L + 0.45 * w} y2={Tt + 0.78 * h} stroke={GOLD} strokeWidth={3} />);
    els.push(<line key="a2" x1={L + 0.25 * w} y1={Tt + 0.3 * h} x2={L + 0.5 * w} y2={Tt + 0.33 * h} stroke={GOLD} strokeWidth={3} />);
    pts.forEach(([px, py, c], k) => els.push(<circle key={k} cx={L + px * w} cy={Tt + py * h} r={7} fill={c} />));
  } else if (j === 1) {
    [SKY, LILAC, GOLD].forEach((c, k) => {
      const f = [0.11, 0.055, 0.025][k];
      const yy = Tt + h * (0.28 + k * 0.24);
      let d = '';
      for (let q = 0; q <= 40; q++) {
        const xx = L + 14 + (q / 40) * (w - 28);
        d += `${q === 0 ? 'M' : 'L'} ${xx.toFixed(1)} ${(yy + Math.sin((xx - L) * f) * 12).toFixed(1)} `;
      }
      els.push(<path key={k} d={d} fill="none" stroke={c} strokeWidth={3.5} />);
    });
  } else if (j === 2) {
    HEAD_COLORS.forEach((c, k) => {
      const yy = Tt + h * (0.32 + k * 0.24);
      for (let q = 0; q < 6; q++) els.push(<circle key={`${k}-${q}`} cx={L + 26 + q * 29} cy={yy} r={5.5} fill={c} />);
      const a = [1, 4, 6][k];
      const b = [0, 1, 7][k] % 6;
      const x1 = L + 26 + a * 29;
      const x2 = L + 26 + b * 29;
      els.push(<path key={`arc${k}`} d={`M ${x1} ${yy - 6} Q ${(x1 + x2) / 2} ${yy - 26} ${x2} ${yy - 6}`} fill="none" stroke={c} strokeWidth={2.5} />);
    });
  } else if (j === 3) {
    els.push(<rect key="road" x={L + 8} y={Tt + h * 0.58} width={w - 16} height={h * 0.3} fill="#252e40" />);
    els.push(<line key="ln" x1={L + 8} x2={L + w - 8} y1={Tt + h * 0.73} y2={Tt + h * 0.73} stroke={INK} strokeOpacity={0.4} strokeWidth={2} strokeDasharray="10 8" />);
    [0.5, -0.35, 0.4].forEach((v, k) => {
      const bx = L + w * 0.42 + k * 16;
      const by = Tt + h * 0.73;
      els.push(<rect key={`b${k}`} x={bx} y={v > 0 ? by - v * 40 : by} width={11} height={Math.abs(v) * 40} fill="#a9a397" />);
      els.push(<rect key={`e${k}`} x={bx} y={v > 0 ? by - v * 40 - 7 : by + Math.abs(v) * 40} width={11} height={7} fill={EDIT} />);
    });
    els.push(<rect key="box" x={L + w * 0.38} y={Tt + h * 0.14} width={w * 0.3} height={h * 0.26} rx={6} fill="#232a3b" stroke="#7f93b8" strokeWidth={2} />);
  } else {
    const ps = probs(0.8);
    for (let q = 0; q < 8; q++) {
      const hh = 6 + ps[q] * 120;
      els.push(<rect key={q} x={L + 22 + q * 20} y={Tt + h * 0.86 - hh} width={14} height={hh} rx={2} fill={q === 0 ? mix(WORDBAR, ATTN, lit) : WORDBAR} />);
    }
  }
  return (
    <g opacity={o}>
      <rect x={L} y={Tt} width={w} height={h} rx={14} fill="#141a26" stroke={lit > 0.5 ? INK : SOFT} strokeOpacity={lerp(0.25, 0.8, lit)} strokeWidth={2} />
      <g opacity={lerp(0.35, 1, lit)}>{els}</g>
      <Label x={x} y={Tt + h + 34} text={TH_WORD[j]} size={26} color={INK} weight={700} opacity={lit} />
      {lit > 0.01 && lit < 0.999 && <rect x={L - 4} y={Tt - 4} width={w + 8} height={h + 8} rx={17} fill="none" stroke={ATTN_HI} strokeWidth={3} opacity={bump(lit)} />}
    </g>
  );
}

// ── render ────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life) * voice.duration;
  const g = s.get(S.cg);
  const T = s.get(S.T);
  const exp = s.get(S.exp);
  const div = s.get(S.div);
  const rise = s.get(S.rise);
  const absorb = s.get(S.absorb);
  const cut = s.get(S.cut);
  const keep = s.get(S.keep);
  const chartO = s.get(S.chartO);
  const p = probs(T);
  const renormF = lerp(1, 1 / TOP3, absorb);
  const heights = SCORES.map((sc, i) => {
    const hS = sc * SCORE_PX;
    const hE = EXP_PX * Math.exp(sc - SCORES[0]);
    const hP = PROB_PX * p[i] * (i < 3 ? renormF : 1);
    const u = stag(rise, i, N, 4);
    return lerp(lerp(hS, hE, exp), hP, div) * g.hs * smooth(u);
  });
  const topY = (i: number) => g.base - Math.max(0, heights[i]);

  // the draws (line 7)
  const ballsT = s.get(S.balls) * (S.DRAW_DT * (DRAWS.length - 1) + 0.9);
  const landed = [0, 0];
  const ballEls: ReactElement[] = [];
  const barFlash = new Array<number>(N).fill(0);
  if (ballsT > 0) {
    DRAWS.forEach((bi, k) => {
      const tk = k * S.DRAW_DT;
      const u = (ballsT - tk) / 0.55;
      if (u <= 0) return;
      const idx = DRAWS.slice(0, k).filter((d) => d === bi).length;
      const xb = barXc(g, bi);
      const yLand = topY(bi) - 11 - idx * 20;
      const r = 9;
      let yb: number;
      if (u < 1) yb = lerp(60, yLand, u * u);
      else {
        landed[bi] += 1;
        const after = (ballsT - tk - 0.55) / 0.3;
        yb = yLand - (after < 1 ? 10 * bump(after) : 0);
        if (after < 2) barFlash[bi] = Math.max(barFlash[bi], 1 - after / 2);
      }
      ballEls.push(<circle key={`ball${k}`} cx={xb} cy={yb} r={r} fill={bi === 0 ? INK : ATTN_HI} stroke={HALO} strokeWidth={2} />);
    });
  }

  // the chart
  const chartEls: ReactElement[] = [];
  const fallOf = (i: number) => (i >= 3 ? smooth(clamp01(cut * 1.6 - (i - 3) * 0.07)) : 0);
  const slotsO = s.get(S.slots);
  if (chartO > 0.01) {
    chartEls.push(<line key="base" x1={g.x0 - g.pitch * 0.6} x2={barXc(g, N - 1) + g.pitch * 0.6} y1={g.base} y2={g.base} stroke={INK} strokeOpacity={0.55 * clamp01(rise * 4)} strokeWidth={2} />);
    const pinPick = s.get(S.pin);
    const chosen = s.get(S.chosen);
    SCORES.forEach((_, i) => {
      const x = barXc(g, i);
      const h = heights[i];
      const fall = fallOf(i);
      const dim = keep > 0 && i >= 3 ? lerp(1, 0.45, keep) : 1;
      let pick = 0;
      if (i === 0) pick = Math.max(pinPick, s.get(S.lit[0]) * 0.35, chosen);
      if (i === 1 && s.get(S.branch) > 0.4) pick = clamp01((s.get(S.branch) - 0.4) * 2) * 0.8;
      const flash = barFlash[i];
      if (fall > 0.001) {
        // the slot it leaves behind
        if (slotsO > 0.01 && h > 0.5) chartEls.push(<rect key={`slot${i}`} x={x - g.bw / 2} y={g.base - h} width={g.bw} height={h} rx={4} fill="none" stroke={SOFT} strokeWidth={1.5} strokeDasharray="5 5" opacity={0.5 * slotsO * fall} />);
      }
      const lift = i === 0 ? -chosen * 14 : 0;
      chartEls.push(
        <g key={`bar${i}`} transform={fall > 0.001 ? `translate(${fall * 30 * (i % 2 ? 1 : -1)} ${fall * 260}) rotate(${fall * (i % 2 ? 25 : -25)} ${x} ${g.base})` : lift ? `translate(0 ${lift})` : undefined} opacity={dim * (1 - fall)}>
          {h >= 0 ? (
            <WordBar id={ID} x={x} base={g.base} h={h} w={g.bw} pick={pick} />
          ) : (
            <rect x={x - g.bw / 2} y={g.base} width={g.bw} height={-h} rx={4} fill={`url(#${ID}-word)`} opacity={0.85} />
          )}
          {flash > 0.01 && h > 0 && <rect x={x - g.bw / 2 - 3} y={g.base - h - 3} width={g.bw + 6} height={h + 6} rx={6} fill="none" stroke={i === 0 ? INK : ATTN_HI} strokeWidth={3} opacity={flash} />}
        </g>,
      );
    });
    // word names under the named bars
    const namesO = s.get(S.names) * (g.hs > 0.6 ? 1 : 0);
    if (namesO > 0.01) {
      NAMED.forEach((i) => {
        if (i === MOON && s.get(S.lit[3]) < 0.01 && t < voice.at(2)) return;
        const fall = fallOf(i);
        chartEls.push(<Label key={`nm${i}`} x={barXc(g, i)} y={g.base + 28} text={WORDS[i]} size={22} color={i === 0 && (s.get(S.pin) > 0.5 || s.get(S.chosen) > 0.5) ? ATTN_HI : SOFT} weight={700} opacity={namesO * (1 - fall)} />);
      });
    }
  }

  // values above named bars (line 1)
  const valueEls: ReactElement[] = [];
  const scoresO = s.get(S.scoresO);
  NAMED.forEach((i, j) => {
    const o = s.get(S.lit[j]) * scoresO * chartO;
    if (o <= 0.01) return;
    valueEls.push(<Label key={`v${i}`} x={barXc(g, i)} y={topY(i) - 24} text={SCORES[i].toFixed(1)} size={i === 0 ? 34 : 26} color={i === 0 ? ATTN_HI : INK} weight={800} opacity={o} />);
    if (i === 0) valueEls.push(<Glow key="g0" id={ID} x={barXc(g, 0)} y={topY(0) + 60} r={110} opacity={o * 0.8} />);
  });

  // the slice strip
  const stripO = s.get(S.strip);
  const stripX = s.get(S.stripX);
  const stripEls: ReactElement[] = [];
  if (stripO > 0.01) {
    let acc = 0;
    const sliceP = p.map((v, i) => v * (i < 3 ? renormF : 1));
    sliceP.forEach((v, i) => {
      const grow = stag(stripO, i, N, 4);
      if (grow <= 0) return;
      const fall = fallOf(i);
      const hh = v * PROB_PX * grow;
      const y1 = 470 - acc - hh;
      acc += hh * (1 - fall);
      stripEls.push(<rect key={`sl${i}`} x={stripX - 18 + fall * 40} y={y1 + fall * 200} width={36} height={Math.max(0.5, hh - 1)} fill={i === 0 && s.get(S.chosen) > 0 ? ATTN : i % 2 ? '#6b5fd0' : WORDBAR} opacity={1 - fall} />);
    });
    stripEls.push(<rect key="frame" x={stripX - 20} y={470 - PROB_PX} width={40} height={PROB_PX} rx={4} fill="none" stroke={INK} strokeOpacity={0.6} strokeWidth={2} />);
  }

  // the dial
  const dialG = s.get(S.dialG);
  const dialO = s.get(S.dialO);

  // sentences
  const rows = s.get(S.rows);
  const merge = s.get(S.merge);
  const branch = s.get(S.branch);
  const tallyPos = s.get(S.tallyPos);
  const drawsLbl = s.get(S.drawsLbl);
  const tx = lerp(1060, 1240, tallyPos);
  const tAnchor = tallyPos > 0.5 ? 'end' : 'middle';

  // the end: the prompt
  const prompt = s.get(S.prompt);
  const pp = s.get(S.promptPos);
  const endO = s.get(S.endO);
  const chosen = s.get(S.chosen);
  const fly = smooth(clamp01((chosen - 0.25) / 0.75));
  const matFromX = barXc(g, 0);
  const matFromY = g.base + 28;
  const ENDP = { x: 640, y: 104 };

  // the temperature scale (line 12)
  const scaleO = s.get(S.scale);
  const SC_X0 = 300;
  const SC_X1 = 980;
  const SC_Y = 372;
  const knobX = lerp(SC_X0, SC_X1, clamp01(tU(T)));

  return (
    <g>
      <Defs id={ID}>
        <linearGradient id={`${ID}-temp`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={SKY} />
          <stop offset="1" stopColor={HOT} />
        </linearGradient>
      </Defs>
      <Pool id={ID} x={640} y={330} rx={720} ry={420} />

      {/* line 0: the model */}
      {s.get(S.box) > 0.01 && (
        <g opacity={s.get(S.box)}>
          {['the', 'cat', 'sat', 'on', 'the'].map((w, k) => {
            const u = clamp01((t - 0.15 - k * 0.32) / 1.3);
            if (u <= 0 || u >= 1) return null;
            const bp = s.get(S.boxPos);
            return <Chip key={k} id={ID} x={lerp(-60, bp.x - 150, smooth(u))} y={325} word={w} w={80} h={40} fs={23} opacity={clamp01((1 - u) * 5)} scale={lerp(1, 0.82, u)} />;
          })}
          <g transform={`translate(${s.get(S.boxPos).x} 325) scale(${s.get(S.boxPos).s})`}>
            <rect x={-90} y={-75} width={180} height={150} rx={18} fill="#1b2232" stroke={SOFT} strokeOpacity={0.6} strokeWidth={2.5} />
            <rect x={-90} y={-75} width={180} height={150} rx={18} fill="none" stroke={LILAC} strokeWidth={3} opacity={0.5 * bump(clamp01(t / 2.6)) * (0.6 + 0.4 * Math.sin(t * 8))} />
            <Label x={0} y={-100} text={s.get(S.softLbl) > 0.5 ? 'softmax' : 'the model'} size={28} color={s.get(S.softLbl) > 0.5 ? LILAC : INK} weight={800} />
            {s.get(S.boxEmpty) > 0.01 && s.get(S.softLbl) < 0.5 && (
              <g opacity={bump(s.get(S.boxEmpty))}>
                <Label x={0} y={0} text="no answer" size={24} color={DIM} weight={700} italic />
              </g>
            )}
            {s.get(S.softLbl) > 0.01 && <MathLabel tex={'e^{s}\\;\\div\\;\\Sigma'} x={0} y={0} fontSize={30} color={LILAC} opacity={s.get(S.softLbl)} anchor="middle" />}
          </g>
          <Arrow x1={248} y1={325} x2={300} y2={325} color={SOFT} w={4} p={clamp01(s.get(S.rise) * 3)} opacity={s.get(S.boxPos).x < 200 ? 1 : 0} />
        </g>
      )}
      <Label x={60} y={556} text={s.get(S.madeUp) > 0.5 ? 'same made-up scores' : 'made-up scores'} size={22} color={DIM} anchor="start" weight={600} italic opacity={s.get(S.tag) * chartO * (1 - s.get(S.thumbs)) * (1 - endO)} />
      <Label x={680} y={150} text="a score for every word" size={32} color={INK} weight={700} opacity={s.get(S.scoreLbl)} />

      {/* the prompt */}
      {prompt > 0.01 && (
        <g opacity={prompt} transform={`translate(${pp.x} ${pp.y}) scale(${pp.s})`}>
          <Label x={-8} y={0} text="the cat sat on the" size={40} color={INK} weight={700} anchor="end" />
          <line x1={10} x2={110} y1={18} y2={18} stroke={ATTN_HI} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}

      {/* the chart */}
      {chartO > 0.01 && <g opacity={chartO}>{chartEls}</g>}
      {valueEls}
      {s.get(S.ballsO) > 0.01 && <g opacity={s.get(S.ballsO)}>{ballEls}</g>}
      <Pin x={barXc(g, 0) - g.bw / 2 - 18 * Math.max(0.5, g.hs)} y={lerp(40, topY(0) + 52 * g.hs, smooth(s.get(S.pin)))} s={Math.max(0.5, g.hs)} opacity={clamp01(s.get(S.pin) * 3) * chartO} />
      <Label x={barXc(g, 0)} y={topY(0) - 32} text={`${pct(p[0])}`} size={34} color={INK} weight={800} opacity={s.get(S.p59)} />
      <Label x={barXc(g, 0) - 24} y={topY(0) - 34} text="mat: nearly 100%" size={32} color={INK} weight={800} anchor="start" opacity={s.get(S.near100)} />
      {s.get(S.flat) > 0.01 && (
        <g opacity={s.get(S.flat)}>
          <Label x={barXc(g, 0)} y={topY(0) - 28} text={`mat ${pct(p[0])}`} size={30} color={INK} weight={800} />
        </g>
      )}
      {s.get(S.moonO) > 0.01 && (
        <g opacity={s.get(S.moonO)}>
          <ellipse cx={barXc(g, MOON)} cy={topY(MOON) + 2} rx={36} ry={30} fill="none" stroke={ATTN_HI} strokeWidth={3} />
          <Label x={barXc(g, MOON)} y={topY(MOON) - 46} text={`moon ${pct(p[MOON])}`} size={30} color={INK} weight={800} />
        </g>
      )}
      {s.get(S.p79) > 0.01 && (
        <g opacity={s.get(S.p79)}>
          <Label x={barXc(g, 0)} y={topY(0) - 28} text={pct(p[0])} size={32} color={INK} weight={800} />
          <Label x={barXc(g, 1) + 6} y={topY(1) - 26} text={pct(p[1])} size={26} color={INK} weight={800} />
        </g>
      )}

      {/* line 2 strip */}
      {stripO > 0.01 && <g opacity={Math.min(1, stripO * 2) * chartO}>{stripEls}</g>}
      <Label x={stripX} y={470 - PROB_PX - 24} text="100%" size={24} color={INK} weight={800} opacity={clamp01(stripO * 2) * (t < voice.at(3) - 0.2 || t > voice.at(10) ? 1 : 0) * chartO} />
      <Label x={1240} y={98} text="slices add up to 100%" size={26} color={SOFT} weight={700} anchor="end" opacity={stripO * (t < voice.at(3) ? 1 : 0)} />

      {/* line 3: the dial and the formula */}
      <Dial g={dialG} T={T} opacity={dialO} ring={s.get(S.dialRing)} />
      <Label x={DIAL_BIG.x} y={DIAL_BIG.y + DIAL_BIG.r + 46} text="temperature" size={40} color={INK} weight={800} opacity={s.get(S.tempLbl) * (dialG.r > 90 ? 1 : 0)} />
      {s.get(S.formula) > 0.01 && (
        <g>
          <MathLabel tex={'p_i=\\dfrac{e^{\\,s_i/T}}{\\sum_j e^{\\,s_j/T}}'} x={DIAL_BIG.x} y={108} fontSize={30} color={INK} opacity={s.get(S.formula)} anchor="middle" />
          <Label x={DIAL_BIG.x} y={178} text="score ÷ T first" size={26} color={GOLD} weight={700} opacity={s.get(S.formula)} />
        </g>
      )}

      {/* line 6: the two buttons */}
      {s.get(S.btn1) > 0.01 && (
        <g transform={`translate(1060 240) scale(${s.get(S.btn1)})`} opacity={clamp01(s.get(S.btn1))}>
          <rect x={-130} y={-36} width={260} height={72} rx={36} fill="#2a2440" stroke={ATTN_HI} strokeWidth={3} />
          <Label x={0} y={1} text="best word" size={30} color={INK} weight={800} />
        </g>
      )}
      {s.get(S.btn2) > 0.01 && (
        <g transform={`translate(1060 340) scale(${s.get(S.btn2)})`} opacity={clamp01(s.get(S.btn2))}>
          <rect x={-130} y={-36} width={260} height={72} rx={36} fill="#2a2440" stroke={LILAC} strokeWidth={3} />
          <Label x={22} y={1} text="roll the dice" size={30} color={INK} weight={800} />
          <Die x={-92} y={0} s={0.9} rot={s.get(S.dice) * 360 + Math.sin(t * 2) * 6} opacity={1} />
        </g>
      )}
      {s.get(S.point) > 0.01 && (
        <path
          d={`M 928 236 Q ${(928 + barXc(g, 0)) / 2} ${topY(0) - 170} ${barXc(g, 0) + g.bw / 2 + 8} ${topY(0) + 20}`}
          fill="none"
          stroke={ATTN_HI}
          strokeWidth={4}
          strokeDasharray={`${1100 * s.get(S.point)} 3000`}
          opacity={s.get(S.point)}
        />
      )}
      {drawsLbl > 0.01 && (
        <g opacity={drawsLbl}>
          <g opacity={1 - tallyPos}>
            <Label x={tx} y={430} text="10 draws at T = 0.7" size={28} color={SOFT} weight={700} anchor={tAnchor} />
            <Label x={tx} y={474} text={`mat × ${landed[0]}`} size={32} color={INK} weight={800} anchor={tAnchor} />
            <Label x={tx} y={516} text={`floor × ${landed[1]}`} size={32} color={ATTN_HI} weight={800} anchor={tAnchor} />
          </g>
          <Label x={1240} y={62} text={`10 draws: mat × ${landed[0]}, floor × ${landed[1]}`} size={22} color={SOFT} weight={700} anchor="end" opacity={tallyPos} />
        </g>
      )}
      {/* lines 8–9: the sentences */}
      {s.get(S.thread) > 0.01 && (
        <path d={`M ${barXc(g, 0) + 10} ${g.base + 14} C ${barXc(g, 0) + 80} ${ROW_Y[0] + 40}, ${PRE_END - 420} ${ROW_Y[0] - 40}, ${PRE_END - 330} ${ROW_Y[0] - 30}`} fill="none" stroke={ATTN_HI} strokeWidth={3} strokeDasharray={`${700 * s.get(S.thread)} 2000`} opacity={s.get(S.thread) * 0.8} />
      )}
      {rows > 0.01 &&
        ROW_Y.map((y0, r) => {
          const o = clamp01(rows - r) * (r === 0 ? 1 : 1 - merge);
          if (o <= 0.01) return null;
          const y = r === 0 ? y0 : lerp(y0, ROW_Y[0], merge);
          return (
            <g key={`row${r}`} opacity={o}>
              <Label x={PRE_END - 372} y={y} text={`run ${r + 1}`} size={22} color={DIM} weight={700} anchor="end" opacity={1 - merge} />
              <Label x={PRE_END} y={y} text="the cat sat on the" size={32} color={SOFT} weight={700} anchor="end" family={mono} />
              <text x={PRE_END + 16} y={y} fontSize={32} fontWeight={700} fontFamily={mono} fill={INK} dominantBaseline="middle" stroke={HALO} strokeWidth={5} strokeOpacity={0.75} paintOrder="stroke">
                <tspan fill={ATTN_HI}>mat</tspan>
                <tspan> and purred.</tspan>
              </text>
            </g>
          );
        })}
      {s.get(S.same) > 0.01 && (
        <g opacity={s.get(S.same)}>
          <path d={`M 1050 ${ROW_Y[0] - 14} q 16 0 16 16 L 1066 ${ROW_Y[1] - 12} q 0 12 12 12 q -12 0 -12 12 L 1066 ${ROW_Y[2] - 2} q 0 16 -16 16`} fill="none" stroke={INK} strokeWidth={3} />
          <Label x={1092} y={ROW_Y[1]} text="identical" size={28} color={INK} weight={800} anchor="start" />
        </g>
      )}
      {branch > 0.01 && (
        <g>
          <path d={`M ${PRE_END + 6} ${ROW_Y[0] + 14} C ${PRE_END + 6} ${BRANCH_Y - 30}, ${PRE_END + 6} ${BRANCH_Y}, ${PRE_END + 24} ${BRANCH_Y}`} fill="none" stroke={ATTN_HI} strokeWidth={3.5} strokeDasharray={`${200 * clamp01(branch)} 400`} />
          <text x={PRE_END + 30} y={BRANCH_Y} fontSize={32} fontWeight={700} fontFamily={mono} fill={INK} dominantBaseline="middle" stroke={HALO} strokeWidth={5} strokeOpacity={0.75} paintOrder="stroke">
            <tspan fill={ATTN_HI} opacity={clamp01((branch - 0.6) * 3)}>floor</tspan>
            <tspan opacity={clamp01((branch - 1) * 1.5)}> by the</tspan>
            <tspan opacity={clamp01((branch - 1.5) * 2)}> door.</tspan>
          </text>
        </g>
      )}
      {s.get(S.never) > 0.01 && (
        <g opacity={s.get(S.never)}>
          <g stroke={DIM} strokeWidth={5} strokeLinecap="round">
            <line x1={PRE_END + 34} y1={BRANCH_Y + 42} x2={PRE_END + 54} y2={BRANCH_Y + 62} />
            <line x1={PRE_END + 54} y1={BRANCH_Y + 42} x2={PRE_END + 34} y2={BRANCH_Y + 62} />
          </g>
          <Label x={PRE_END + 70} y={BRANCH_Y + 52} text="greedy never says this" size={26} color={SOFT} weight={700} anchor="start" />
        </g>
      )}
      <Label x={640} y={560} text="an invented continuation" size={22} color={DIM} weight={600} italic opacity={s.get(S.invented)} />

      {/* lines 10–11: top k */}
      {s.get(S.bracket) > 0.01 && (
        <g opacity={clamp01(s.get(S.bracket) * 2)}>
          <path d={`M ${barXc(g, 0) - 26} ${g.base - PROB_PX * P1[0] - 52} l 0 -16 L ${lerp(barXc(g, 0) - 26, barXc(g, 2) + 26, s.get(S.bracket))} ${g.base - PROB_PX * P1[0] - 68} l 0 ${s.get(S.bracket) > 0.98 ? 16 : 0}`} fill="none" stroke={ATTN_HI} strokeWidth={3.5} strokeLinejoin="round" transform={`translate(0 ${-PROB_PX * P1[0] * (renormF - 1)})`} />
          <Label x={barXc(g, 1)} y={g.base - PROB_PX * P1[0] * renormF - 100} text="top k, k = 3" size={30} color={ATTN_HI} weight={800} />
        </g>
      )}
      {s.get(S.cut) > 0.01 && t < voice.at(12) && (
        <g opacity={clamp01(cut * 2) * (1 - absorb)}>
          <Label x={720} y={300} text="keep 3, cut the rest" size={30} color={INK} weight={700} />
          <Label x={stripX - 30} y={470 - PROB_PX * TOP3 - 30 * 0 - PROB_PX * (1 - TOP3) / 2} text={`${pct(1 - TOP3, 1)} cut`} size={24} color={ROSE} weight={800} anchor="end" />
        </g>
      )}
      {s.get(S.renorm) > 0.01 && (
        <g opacity={s.get(S.renorm)}>
          <rect x={stripX - 20} y={470 - PROB_PX} width={40} height={PROB_PX * (1 - TOP3) * (1 - absorb)} fill="none" stroke={ROSE} strokeWidth={2} strokeDasharray="5 4" />
          <Label x={stripX + 34} y={470 - (PROB_PX * TOP3 * renormF) / 2} text={absorb < 0.5 ? `${pct(TOP3, 1)} left` : '100%'} size={24} color={INK} weight={800} anchor="start" />
        </g>
      )}
      {absorb > 0.01 && t < voice.at(12) && (
        <g>
          <Label x={barXc(g, 0)} y={topY(0) - 26} text={pct(P1[0] * renormF, 1)} size={30} color={INK} weight={800} />
          <Label x={barXc(g, 1) - 4} y={topY(1) - 24} text={pct(P1[1] * renormF, 1)} size={22} color={INK} weight={800} />
          <Label x={barXc(g, 2) + 22} y={topY(2) - 50} text={pct(P1[2] * renormF, 1)} size={22} color={INK} weight={800} />
          <Label x={700} y={230} text={`mat ${pct(P1[0], 1)} → ${pct(P1[0] / TOP3, 1)}`} size={32} color={INK} weight={800} opacity={clamp01(absorb * 3 - 2)} />
          <Label x={700} y={280} text={`${(P1[0] * 100).toFixed(2)} ÷ ${(TOP3 * 100).toFixed(2)} = ${((P1[0] / TOP3) * 100).toFixed(1)}`} size={28} color={GOLD} weight={700} opacity={s.get(S.sum748)} />
        </g>
      )}

      {/* line 12: the trade */}
      {scaleO > 0.01 && (
        <g>
          <rect x={SC_X0} y={SC_Y - 13} width={(SC_X1 - SC_X0) * scaleO} height={26} rx={13} fill={`url(#${ID}-temp)`} opacity={0.9} />
          {scaleO > 0.9 && <circle cx={knobX} cy={SC_Y} r={20} fill={INK} stroke={HALO} strokeWidth={3} />}
          <Label x={SC_X0} y={SC_Y + 52} text="cold: reliable" size={30} color={SKY} weight={800} anchor="start" opacity={clamp01(s.get(S.ends))} />
          <Label x={SC_X1} y={SC_Y + 52} text="warm: surprising" size={30} color={HOT} weight={800} anchor="end" opacity={clamp01(s.get(S.ends) - 1)} />
        </g>
      )}
      {(['facts', 'code', 'stories', 'brainstorms'] as const).map((w, j) => {
        const o = s.get(S.chips[j]);
        const x = [SC_X0 + 70, SC_X0 + 210, SC_X1 - 290, SC_X1 - 100][j];
        return <Chip key={w} id={ID} x={x} y={SC_Y + 130} word={w} w={w === 'brainstorms' ? 190 : 120} h={54} fs={26} opacity={clamp01(o)} scale={Math.max(0.01, o)} />;
      })}

      {/* line 13: thumbnails */}
      {TH_X.map((x, j) => (
        <Thumb key={j} j={j} x={x} y={TH_Y} lit={s.get(S.thLit[j])} o={smooth(stag(s.get(S.thumbs), j, 5, 2))} />
      ))}

      {/* line 14: the end */}
      {endO > 0.01 && (
        <g opacity={endO}>
          <Label x={ENDP.x + 90} y={ENDP.y} text="the cat sat on the" size={44} color={INK} weight={700} anchor="end" />
          <line x1={ENDP.x + 108} x2={ENDP.x + 218} y1={ENDP.y + 22} y2={ENDP.y + 22} stroke={ATTN_HI} strokeWidth={4} strokeLinecap="round" opacity={1 - fly * 0.6} />
          {chosen > 0.01 && (
            <Label
              x={lerp(matFromX, ENDP.x + 163, fly)}
              y={lerp(matFromY - chosen * 14, ENDP.y, fly)}
              text="mat"
              size={lerp(22, 44, fly)}
              color={ATTN_HI}
              weight={800}
            />
          )}
          {[0, 1, 2].map((j) => (
            <Label key={j} x={[470, 640, 810][j]} y={566} text={['weighed', 'warmed', 'chosen'][j]} size={28} color={j === 2 ? ATTN_HI : INK} weight={800} opacity={s.get(S.wwc[j])} />
          ))}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

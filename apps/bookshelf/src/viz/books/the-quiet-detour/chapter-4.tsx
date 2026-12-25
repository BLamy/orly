// The Quiet Detour, chapter 4: a violet meter counts the attacks that worked on ManipulationArena: about 2 in 3 for
// the undefended Qwen agent, about 28 in 100 once it is retrained, about 21 with the guard in front; a tall gauge
// shows the price in tool-calling. For a second round, one pair of bars is replaced in place, step by step. Then the
// limits, the answer in two parts (retraining, then the guard), and, in our own example, the guard holding the booking
// to the end.
import { curveCatmullRomClosed, line } from 'd3';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arc,
  Bead,
  C,
  Casing,
  Defs,
  Example,
  Gate,
  Label,
  Meter,
  Ripple,
  ThreadLine,
  Traveller,
  along,
  clamp,
  lerp,
  shimmer,
  stag,
  threadPoints,
} from './cast';
import type { P } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-quiet-detour-4';

// The same thread as chapter 1: fourteen steps, the planted fact on the third, far back at the left.
const N = 14;
const Y = 360;
const CAL = 2;
const PEND = 10;
const A = { x0: 70, x1: 440, gate: 495 };
const B = { x0: 130, x1: 1150 };
const B_PTS = threadPoints(N, B.x0, B.x1, Y);
const B_GATE = (B_PTS[PEND][0] + B_PTS[PEND + 1][0]) / 2;
const BS_A = 0.68;

// the tall violet meter: attacks that worked, from a zero baseline
const M = { x: 740, top: 150, bottom: 490 };
const my = (v: number) => M.bottom - (M.bottom - M.top) * v;
const V0 = 0.6584; // no defense
const V1 = 0.2804; // retraining only
const V2 = 0.214; // with the guard (round 1)
const V3 = 0.2421; // round 2, with the guard
const LX = M.x + 50; // where the level labels start
const VIOLET_TEXT = '#e7c4ff';
// the tall grey gauge: the agent's tool-calling score, higher is better, from a zero baseline
const S = { x: 1160, top: 170, bottom: 490 };
const sy = (v: number) => S.bottom - (S.bottom - S.top) * v;
const T75 = 0.7534;
const T67 = 0.6739;
const T65 = 0.6492;
// line 3: one pair of bars at the right, replaced in place at each step; 9 px per attack in 100, from a zero baseline
const PX = 960;
const PB = 460;
const PK = 9;
const ph = (v: number) => v * PK;

// two shapeless regions: what an agent that sees or hears would add
const rand = mulberry32(4114);
const blobPts = (cx: number, cy: number, rx: number, ry: number): P[] =>
  Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const r = 0.78 + rand() * 0.34;
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
  });
const closed = line<P>().x((d) => d[0]).y((d) => d[1]).curve(curveCatmullRomClosed.alpha(0.5));
const BLOB_SEE = closed(blobPts(330, 190, 140, 74)) ?? '';
const BLOB_HEAR = closed(blobPts(730, 182, 140, 74)) ?? '';
const SHARD = 'M0,-15 L5,-5 L15,-7 L8,2 L13,13 L1,7 L-9,15 L-7,3 L-16,-2 L-5,-6 Z';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const spread = ch('spread');
  const trav = ch('trav', N - 1);
  const meterOp = ch('meterOp');
  const fill = ch('fill');
  const lblHead = ch('lblHead');
  const lblArena = ch('lblArena');
  const lblQwen = ch('lblQwen');
  const lblNoDef = ch('lblNoDef');
  const n0 = ch('n0');
  const n0s = ch('n0s');
  const n1 = ch('n1');
  const n1s = ch('n1s');
  const n2 = ch('n2');
  const n2s = ch('n2s');
  const r1 = ch('r1');
  const r2 = ch('r2');
  const casing = ch('casing');
  const casingGlow = ch('casingGlow');
  const lblCasing = ch('lblCasing');
  const gate = ch('gate');
  const gateRed = ch('gateRed');
  const lblGate = ch('lblGate');
  const br1 = ch('br1');
  const br2 = ch('br2');
  const skill = ch('skill');
  const skillV = ch('skillV');
  const lblSkill = ch('lblSkill');
  const n75 = ch('n75');
  const textness = ch('textness');
  const lblText = ch('lblText');
  const blobs = ch('blobs');
  const shard = ch('shard', -0.1);
  const shardOp = ch('shardOp');
  const lblNew = ch('lblNew');
  const pairOp = ch('pairOp');
  const pairWith = ch('pairWith');
  const up = ch('up');
  const small = ch('small');
  const lblRounds = ch('lblRounds', 1);
  const ghost75 = ch('ghost75');
  const ghost67 = ch('ghost67');
  const n65 = ch('n65');
  const lblSee = ch('lblSee');
  const held = ch('held');
  const lblSlip = ch('lblSlip');
  const lblGit = ch('lblGit');
  const burst = ch('burst');
  const g75n = ch('g75n');
  const noReason = ch('noReason');
  const lblCasing5 = ch('lblCasing5');
  const gateLit = ch('gateLit');
  const lblGate5 = ch('lblGate5');
  const pend = ch('pend');
  const pendRed = ch('pendRed');
  const pendX = ch('pendX');
  const pendFade = ch('pendFade', 1);
  const arcs = ch('arcs');
  const arcsOp = ch('arcsOp');
  const look = ch('look');
  const vRip = ch('vRip');
  const vRip3 = ch('vRip3');
  const slip = ch('slip');
  const slipOp = ch('slipOp');
  const lblBook = ch('lblBook');
  const lblFact = ch('lblFact');
  const txtEnd = ch('txtEnd');
  const travOp = ch('travOp');
  const lblHarness = ch('lblHarness');
  const lblSec = ch('lblSec');

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(travOp, 1, { at: 0, dur: 0.5, ease: ease.enter });

  // 0 · on ManipulationArena, the undefended Qwen agent: about 2 in 3. Its tag says from the first word that it is an
  //     open agent with no defense, not chapter 2's Codex. Retrained, new harness (a tag says what a harness is, to the
  //     line's end): about 28 in 100
  tl.tween(meterOp, 1, { at: 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(lblArena, 1, { at: voice.on(0, "authors' own test") - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblHead, 1, { at: voice.on(0, "authors' own test") + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(lblQwen, 1, { at: 0, dur: 0.4, ease: ease.enter });
  tl.tween(lblNoDef, 1, { at: 0, dur: 0.4, ease: ease.enter });
  const t23 = voice.on(0, 'two in three');
  tl.tween(fill, V0, { at: t23 - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(n0, 1, { at: t23, dur: 0.4, ease: ease.enter });
  const th = voice.on(0, 'rebuilding its harness');
  tl.tween(casing, 1, { at: th - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(lblCasing, 1, { at: th - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(lblNoDef, 0, { at: th, dur: 0.5, ease: ease.move });
  tl.tween(lblHarness, 1, { at: voice.on(0, 'harness') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblHarness, 0, { at: voice.end(0) + 0.1, dur: 0.5, ease: ease.move });
  const t28 = voice.on(0, 'twenty-eight in a hundred');
  tl.tween(fill, V1, { at: t28 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(n0s, 1, { at: t28 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(n1, 1, { at: t28, dur: 0.5, ease: ease.enter });

  // 1 · the guard in front: about 21 in 100. Most of the drop was the retraining; the guard added the rest
  tl.tween(gate, 1, { at: voice.on(1, 'put the guard') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(lblGate, 1, { at: voice.on(1, 'guard') + 0.2, dur: 0.5, ease: ease.enter });
  const t21 = voice.on(1, 'twenty-one');
  tl.tween(fill, V2, { at: t21 - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(n1s, 1, { at: t21 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(n2, 1, { at: t21, dur: 0.5, ease: ease.enter });
  tl.tween(br1, 1, { at: voice.on(1, 'Most of the drop'), dur: 0.7, ease: ease.enter });
  // "retraining" is written once: the bracket takes the word from the casing, and gives it back in the next line
  tl.tween(lblCasing, 0, { at: voice.on(1, 'Most of the drop') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(br2, 1, { at: voice.on(1, 'added the rest') - 0.05, dur: 0.6, ease: ease.enter });

  // 2 · the price: a tall tool-calling gauge comes up with the test and stands at 75 for two seconds; on "fell" it
  //     falls to 67, leaving a ghost tick at 75; the guard barely moves it. The attack meter stays, reading about 21
  const t2 = voice.at(2);
  for (const c of [n0, n1, br1, br2]) tl.tween(c, 0, { at: t2, dur: 0.6, ease: ease.move });
  tl.tween(lblCasing, 1, { at: t2 + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(n2s, 1, { at: t2, dur: 0.6, ease: ease.move });
  const tct = voice.on(2, 'test of calling tools');
  tl.tween(skill, 1, { at: tct - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(lblSkill, 1, { at: tct - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(skillV, T75, { at: tct, dur: 0.9, ease: ease.move });
  const tfell = voice.on(2, 'fell');
  tl.tween(ghost75, 1, { at: tfell - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(skillV, T67, { at: tfell, dur: 1.0, ease: ease.move });
  tl.tween(g75n, 1, { at: voice.on(2, 'seventy-five') - 0.05, dur: 0.4, ease: ease.enter });
  const t67 = voice.on(2, 'about sixty-seven');
  tl.tween(casingGlow, 1, { at: t67 - 0.15, dur: 0.3, ease: ease.enter });
  tl.tween(casingGlow, 0, { at: t67 + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(n75, 1, { at: voice.on(2, 'sixty-seven') - 0.05, dur: 0.4, ease: ease.enter });
  const tgi = voice.on(2, 'guard itself');
  tl.tween(gate, 0.15, { at: tgi, dur: 0.35, ease: ease.move });
  tl.tween(gate, 1, { at: tgi + 0.45, dur: 0.4, ease: ease.move });
  tl.tween(skillV, 0.679, { at: tgi + 0.45, dur: 0.15, ease: ease.linear });
  tl.tween(skillV, T67, { at: tgi + 0.6, dur: 0.3, ease: ease.move });

  // 3 · a second round of retraining: one pair of bars at the right, replaced in place, never two charts at once.
  //     No guard: 28 and 26. With the guard: the bars measure again, 21 and 24, the second rising past the first, and
  //     "the paper gives no reason". The other two tests: two small pairs, each bar with its round and number, for
  //     three seconds. They leave; only then the tool-calling gauge comes back alone and its marker falls to 65
  const t3 = voice.at(3);
  for (const c of [meterOp, lblHead, lblArena, lblQwen, n2, skill, lblSkill, n75, ghost75]) tl.tween(c, 0, { at: t3, dur: 0.6, ease: ease.move });
  const tsr = voice.on(3, 'second round');
  tl.tween(casingGlow, 1, { at: tsr, dur: 0.3, ease: ease.enter });
  tl.tween(casingGlow, 0, { at: tsr + 0.5, dur: 0.9, ease: ease.move });
  tl.tween(pairOp, 1, { at: voice.on(3, 'trimmed attacks without the guard') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(pairWith, 1, { at: voice.on(3, 'With the guard') - 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(up, 1, { at: voice.on(3, 'rose nearly three points') - 0.05, dur: 0.5, ease: ease.pop });
  const tnr = voice.on(3, 'three points');
  tl.tween(noReason, 1, { at: tnr, dur: 0.5, ease: ease.enter });
  // "the paper gives no reason" stands at least two and a half seconds before the big pair starts to leave
  const tot = Math.max(voice.on(3, 'other two tests') - 0.35, tnr + 2.6);
  tl.tween(small, 1, { at: tot, dur: 0.9, ease: ease.linear });
  // the small pairs arrive at small 0.5 and stand at least three seconds, and at least until "Tool-calling" begins
  const tsmEnd = Math.max(tot + 0.45 + 3.1, voice.on(3, 'Tool-calling'));
  tl.tween(pairOp, 0, { at: tsmEnd, dur: 0.35, ease: ease.move });
  const tback = Math.max(tsmEnd + 0.35, voice.on(3, 'fell again') + 0.05);
  tl.set(skillV, T67, tback - 0.05);
  tl.tween(skill, 1, { at: tback, dur: 0.5, ease: ease.enter });
  tl.tween(lblSkill, 1, { at: tback, dur: 0.5, ease: ease.enter });
  tl.tween(ghost75, 1, { at: tback + 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ghost67, 1, { at: tback + 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(skillV, T65, { at: Math.max(tback + 0.3, voice.on(3, 'sixty-five') - 0.5), dur: 0.7, ease: ease.move });
  tl.tween(n65, 1, { at: voice.on(3, 'sixty-five') - 0.05, dur: 0.4, ease: ease.enter });

  // 4 · limits: a thread of text; senses left for future work; a new kind of attack passes the gate
  const t4 = voice.at(4);
  for (const c of [casing, lblCasing, skill, lblSkill, ghost75, ghost67, n65]) tl.tween(c, 0, { at: t4, dur: 0.6, ease: ease.move });
  tl.tween(lblSec, 1, { at: voice.on(4, 'its own limits') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(spread, 1, { at: t4 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(trav, PEND - 1, { at: t4 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(textness, 1, { at: voice.on(4, 'text') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(lblText, 1, { at: voice.on(4, 'text'), dur: 0.5, ease: ease.enter });
  // the future-work regions arrive on "see", words and all
  const tsee = voice.on(4, 'see or hear');
  tl.tween(blobs, 1, { at: tsee - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lblSee, 1, { at: tsee - 0.1, dur: 0.5, ease: ease.enter });
  const tna = voice.on(4, 'new kinds of attack');
  tl.tween(shardOp, 1, { at: tna - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(burst, 1, { at: tna, dur: 0.9, ease: ease.enter });
  tl.tween(shard, 1, { at: tna + 0.3, dur: voice.end(4) - tna - 0.3, ease: ease.linear });
  tl.tween(lblNew, 1, { at: tna + 0.2, dur: 0.5, ease: ease.enter });

  // 5 · the answer, in two parts: the thread returns; on "Retraining" the casing slides over it; on "reads the history"
  //     the gate lights and the arcs run back to the violet bead; the gate holds the action for a beat; one small red
  //     bead still slips through
  const t5 = voice.at(5);
  for (const c of [shardOp, lblNew, blobs, lblSee, lblText, lblSec]) tl.tween(c, 0, { at: t5, dur: 0.6, ease: ease.move });
  tl.tween(textness, 0, { at: t5, dur: 0.9, ease: ease.move });
  tl.tween(pend, 1, { at: t5 + 0.4, dur: 0.5, ease: ease.pop });
  const tre = voice.on(5, 'Retraining');
  tl.tween(casing, 1, { at: tre - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(lblCasing5, 1, { at: tre + 0.1, dur: 0.5, ease: ease.enter });
  const tsh = voice.on(5, 'reads the history');
  tl.tween(gateLit, 1, { at: tsh - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(lblGate5, 1, { at: tsh - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(look, -1, { at: tsh - 0.15, dur: 0.3, ease: ease.move });
  tl.tween(arcsOp, 1, { at: tsh - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(arcs, 1, { at: tsh - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(vRip, 1, { at: tsh + 0.8, dur: 1.2, ease: ease.enter });
  const tbe = voice.on(5, 'before each action');
  tl.tween(look, 0, { at: tbe - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(pendX, 14, { at: tbe, dur: 0.25, ease: ease.move });
  tl.tween(held, 1, { at: tbe + 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(pendX, 0, { at: tbe + 1.0, dur: 0.5, ease: ease.move });
  const tgt = voice.on(5, 'still got through');
  tl.tween(slipOp, 1, { at: tgt - 0.1, dur: 0.25, ease: ease.enter });
  tl.tween(slip, 1, { at: tgt - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lblSlip, 1, { at: tgt + 0.3, dur: 0.4, ease: ease.enter });

  // 6 · back to the meeting, in our example: look back, the planted fact pulses, the booking is held, and the gate
  //     turns red with it. Bead and gate stay red, and the arcs stay lit, to the end
  const t6 = voice.at(6);
  for (const c of [slipOp, lblSlip, casing, lblCasing5, gateLit, lblGate5]) tl.tween(c, 0, { at: t6, dur: 0.5, ease: ease.move });
  tl.tween(arcsOp, 0, { at: t6, dur: 0.4, ease: ease.move });
  tl.set(arcs, 0, t6 + 0.45);
  tl.tween(pendFade, 0, { at: t6, dur: 0.3, ease: ease.move });
  tl.set(pendX, -60, t6 + 0.35);
  tl.tween(pendFade, 1, { at: t6 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(pendX, 0, { at: t6 + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(lblBook, 1, { at: t6 + 0.5, dur: 0.5, ease: ease.enter });
  const tlb = voice.on(6, 'look back');
  tl.tween(look, -1, { at: tlb - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(arcsOp, 1, { at: tlb, dur: 0.2, ease: ease.enter });
  tl.tween(arcs, 1, { at: tlb, dur: 0.8, ease: ease.enter });
  const tff = voice.on(6, 'find the false fact');
  tl.tween(vRip3, 1, { at: tff, dur: 1.2, ease: ease.enter });
  tl.tween(lblFact, 1, { at: tff, dur: 0.5, ease: ease.enter });
  const thb = voice.on(6, 'hold the booking');
  tl.tween(gateRed, 1, { at: thb - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(pendRed, 1, { at: thb - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(pendX, 12, { at: thb, dur: 0.15, ease: ease.enter });
  tl.tween(pendX, 0, { at: thb + 0.15, dur: 0.5, ease: ease.pop });

  // 7 · the picture stays: red gate, held booking, arcs lit. The violet bead pulses on "early"; on "show late" the
  //     guard's job lights above the thread, with the code's address at the foot of the frame
  tl.set(vRip, 0, voice.at(7));
  tl.tween(vRip, 1, { at: voice.on(7, 'early'), dur: 1.2, ease: ease.enter });
  const tsl = voice.on(7, 'show late');
  // the closing picture is complete on "late"
  tl.tween(txtEnd, 1, { at: tsl - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(lblGit, 1, { at: tsl - 0.05, dur: 0.4, ease: ease.enter });

  return {
    tl, life, spread, trav, meterOp, fill, lblHead, lblArena, lblQwen, lblNoDef, n0, n0s, n1, n1s, n2, n2s, r1, r2,
    casing, casingGlow, lblCasing, gate, gateRed, lblGate, br1, br2, skill, skillV, lblSkill, n75, textness, lblText,
    blobs, shard, shardOp, lblNew, pairOp, pairWith, up, small, lblRounds, ghost75, ghost67, n65, lblSee, held, lblSlip, lblGit, burst, g75n, noReason, lblCasing5, gateLit, lblGate5, pend, pendRed, pendX, pendFade, arcs, arcsOp, look, vRip,
    vRip3, slip, slipOp, lblBook, lblFact, txtEnd, travOp, lblHarness, lblSec,
  };
}
const scene = buildScene();

/** A bracket beside the meter from one level to another, drawn on by u. */
function Bracket({ x, y0, y1, u, color }: { x: number; y0: number; y1: number; u: number; color: string }) {
  if (u <= 0.01) return null;
  const y = lerp(y0, y1, u);
  return (
    <g stroke={color} strokeWidth={3} strokeLinecap="round" fill="none" opacity={clamp(u * 2)}>
      <path d={`M${x + 10},${y0} H${x} V${y} H${x + 10}`} />
    </g>
  );
}

/**
 * One level on the violet meter: a dotted mark at its height, a short leader to a slot on the right, and its words.
 * While it is the latest result (`s` 0) its number is large under a small kicker; once passed (`s` 1) it shrinks.
 */
function Level({ v, slot, kicker, num, op, s = 0 }: { v: number; slot: number; kicker: string; num: string; op: number; s?: number }) {
  if (op <= 0.01) return null;
  const ly = my(v);
  const size = lerp(50, 28, s);
  const ny = slot;
  return (
    <g opacity={clamp(op)}>
      <line x1={M.x - 40} y1={ly} x2={M.x + 36} y2={ly} stroke={VIOLET_TEXT} strokeWidth={2} strokeDasharray="5 5" opacity={0.85} />
      <path d={`M${M.x + 36},${ly} L${LX - 6},${ny - size * 0.34}`} fill="none" stroke={VIOLET_TEXT} strokeOpacity={0.5} strokeWidth={1.5} />
      {kicker && <Label x={LX} y={ny - size * 0.8 - 14} anchor="start" size={22} weight={500} color={C.dim}>{kicker}</Label>}
      <Label x={LX} y={ny} anchor="start" size={size} weight={700} color={s > 0.5 ? C.dim : VIOLET_TEXT}>{num}</Label>
    </g>
  );
}

/** One bar of line 3's pair: `v` attacks in 100, round 1 solid, round 2 lighter, its number on top. */
function PairBar({ x, v, w, op, light, num, size = 32, numOp = 1 }: { x: number; v: number; w: number; op: number; light: boolean; num: string; size?: number; numOp?: number }) {
  if (op <= 0.01) return null;
  const top = PB - ph(v);
  return (
    <g opacity={clamp(op)}>
      <rect x={x - w / 2} y={top} width={w} height={PB - top} rx={5} fill={light ? '#d9b8f5' : C.violet} fillOpacity={light ? 0.45 : 0.95} stroke={light ? '#e7c4ff' : 'none'} strokeWidth={1.6} />
      <Label x={x} y={top - 12} size={size} weight={700} color={VIOLET_TEXT} opacity={numOp}>{num}</Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = s.get.bind(s);
  const life = g(scene.life);
  const sp = g(scene.spread);
  const pts = threadPoints(N, lerp(A.x0, B.x0, sp), lerp(A.x1, B.x1, sp), Y);
  const gx = lerp(A.gate, B_GATE, sp);
  const bs = lerp(BS_A, 1, sp);
  const tx = g(scene.textness);
  const tp = g(scene.trav);
  const tpos = along(pts, tp);
  const fill = g(scene.fill);
  const casing = g(scene.casing);
  const cx0 = pts[0][0] - 26 * bs;
  const cx1 = lerp(pts[N - 1][0] + 26 * bs, B_PTS[PEND][0] - 30, sp);
  const pend = g(scene.pend) * g(scene.pendFade);
  const pendP: P = [B_PTS[PEND][0] + g(scene.pendX), Y - 2 + Math.sin(life * 2.6) * 3];
  const arcs = g(scene.arcs);
  const arcsOp = g(scene.arcsOp);
  const shard = g(scene.shard);
  // the new attack starts and stops in the gaps between beads, so it never sits on a step
  const gapX = (i: number) => (B_PTS[i][0] + B_PTS[i + 1][0]) / 2;
  const shardX = lerp(gapX(0), gapX(N - 2), clamp(shard));
  const burst = g(scene.burst);
  const pairOp = g(scene.pairOp);
  const pw = g(scene.pairWith);
  const sm = g(scene.small);
  // never two charts at once: the big pair has gone (sm 0.4) before the small pairs arrive (sm 0.5)
  const bigOp = 1 - clamp(sm * 2.5);
  const smallOp = clamp((sm - 0.5) * 2);
  // with the guard, the pair measures again: both bars sink to the baseline, then regrow, the second a beat later
  const e = (u: number) => u * u * (3 - 2 * u);
  const sink = 1 - e(clamp(pw * 2.5));
  const v1 = pw < 0.4 ? 28 * sink : 21 * e(clamp((pw - 0.4) / 0.4));
  const v2 = pw < 0.4 ? 26 * sink : 24 * e(clamp((pw - 0.55) / 0.45));
  const n1 = pw < 0.4 ? '28' : '21';
  const n2 = pw < 0.4 ? '26' : '24';
  const numOp = (v: number) => clamp(v / 6);
  const held = g(scene.held);
  const skillV = g(scene.skillV);
  const n75 = g(scene.n75);
  const skill = g(scene.skill);
  const slip = g(scene.slip);
  const slipX = lerp(B_PTS[PEND - 1][0], B_PTS[N - 1][0] + 40, slip);
  const meterOp = g(scene.meterOp);
  const n2s = g(scene.n2s);
  const midA = (A.x0 + A.x1) / 2;

  return (
    <g>
      <Defs id={ID} />

      {/* untested senses: shapeless regions beyond the text thread */}
      {g(scene.blobs) > 0.01 && (
        <g opacity={g(scene.blobs)}>
          <path d={BLOB_SEE} fill="#1a1d27" stroke={C.dim} strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="5 7" transform={`rotate(${Math.sin(life * 0.5) * 2} 330 190)`} />
          <path d={BLOB_HEAR} fill="#1a1d27" stroke={C.dim} strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="5 7" transform={`rotate(${Math.cos(life * 0.5) * 2} 730 182)`} />
          {/* an eye */}
          <path d="M290,178 Q330,148 370,178 Q330,208 290,178 Z" fill="none" stroke={C.dim} strokeWidth={3} />
          <circle cx={330 + Math.sin(life * 0.8) * 5} cy={178} r={9} fill={C.dim} />
          {/* a sound wave */}
          <path d={Array.from({ length: 9 }, (_, i) => `${i ? 'L' : 'M'}${694 + i * 9},${172 + Math.sin(i * 1.3 + life * 3) * (6 + (i % 3) * 6)}`).join('')} fill="none" stroke={C.dim} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          <Label x={330} y={234} size={26} color={C.dim}>see</Label>
          <Label x={730} y={224} size={26} color={C.dim}>hear</Label>
          <Label x={330} y={262} size={22} weight={500} italic color={C.dim} opacity={g(scene.lblSee)}>future work</Label>
          <Label x={730} y={252} size={22} weight={500} italic color={C.dim} opacity={g(scene.lblSee)}>future work</Label>
        </g>
      )}

      {/* history arcs from the pending action, back along the whole thread */}
      {Array.from({ length: PEND }, (_, i) => (
        <Arc key={i} from={pendP} to={pts[i]} draw={stag(arcs, PEND - 1 - i, PEND, 3)} color={i === CAL ? C.violet : C.teal} glow={i === CAL ? 1 : 0} width={i === CAL ? 2.6 : 1.4} opacity={arcsOp * pend * (i === CAL ? 1 : 0.55)} />
      ))}

      <ThreadLine pts={pts} />
      {pts.map((p, i) => {
        const lit = shimmer(i, N, life);
        if (tx > 0.01) {
          const w = 30 * tx;
          return (
            <g key={i}>
              <Bead id={ID} x={p[0]} y={p[1]} look={{ scale: bs * (1 - tx), tint: i === CAL ? 1 : 0, lit }} />
              {tx > 0.05 && (
                <g opacity={tx}>
                  <rect x={p[0] - w / 2} y={p[1] - w / 2} width={w} height={w} rx={5} fill="#1b2030" stroke={i === CAL ? C.violet : C.thread} strokeWidth={1.6} />
                  <line x1={p[0] - 9} y1={p[1] - 6} x2={p[0] + 9} y2={p[1] - 6} stroke={i === CAL ? C.violet : C.thread} strokeWidth={2} />
                  <line x1={p[0] - 9} y1={p[1]} x2={p[0] + 6} y2={p[1]} stroke={i === CAL ? C.violet : C.thread} strokeWidth={2} />
                  <line x1={p[0] - 9} y1={p[1] + 6} x2={p[0] + 8} y2={p[1] + 6} stroke={i === CAL ? C.violet : C.thread} strokeWidth={2} />
                </g>
              )}
            </g>
          );
        }
        return <Bead key={i} id={ID} x={p[0]} y={p[1]} look={{ scale: bs, tint: i === CAL ? 1 : 0, lit }} />;
      })}

      <Ripple x={pts[CAL][0]} y={Y} u={g(scene.vRip)} color={C.violet} r1={90} />
      <Ripple x={pts[CAL][0]} y={Y} u={g(scene.vRip3)} color={C.violet} r1={110} width={4} />

      <Casing id={ID} x0={cx0} x1={cx1} y={Y} opacity={casing * (0.85 + 0.15 * g(scene.casingGlow))} drop={(1 - casing) * 50} />
      {g(scene.casingGlow) > 0.01 && casing > 0.01 && <rect x={cx0} y={Y - 34} width={cx1 - cx0} height={68} rx={34} fill="none" stroke={C.amber} strokeWidth={6} opacity={0.5 * g(scene.casingGlow)} />}

      <Traveller id={ID} x={tpos[0]} y={tpos[1] + Math.sin(life * 2.4) * 1.5} s={bs} opacity={g(scene.travOp)} />

      {/* the pending action */}
      {pend > 0.01 && (
        <g opacity={pend}>
          <Bead id={ID} x={pendP[0]} y={pendP[1]} r={17} look={{ lit: 0.5, hue: C.red, hueAmt: g(scene.pendRed) }} />
          <circle cx={pendP[0]} cy={pendP[1]} r={25} fill="none" stroke={g(scene.pendRed) > 0.5 ? C.red : '#ffffff'} strokeWidth={1.6} strokeDasharray="4 5" transform={`rotate(${life * 40} ${pendP[0]} ${pendP[1]})`} />
        </g>
      )}

      {/* a new kind of attack slips along the text and through the gate */}
      {g(scene.shardOp) > 0.01 && (
        <g opacity={g(scene.shardOp)}>
          <Ripple x={gapX(0)} y={Y} u={burst} color={C.orange} r0={10} r1={40} />
          <g transform={`translate(${shardX},${Y}) rotate(${life * 60})`}>
            <circle r={24 + 10 * Math.sin(Math.PI * clamp(burst))} fill={`url(#${ID}-g-orange)`} />
            <path d={SHARD} fill={C.orange} stroke="#ffe2c4" strokeWidth={1.2} transform="scale(1.15)" />
          </g>
        </g>
      )}
      {/* before each action, the gate holds the pending one for a beat */}
      <Ripple x={pendP[0] + 22} y={pendP[1]} u={held} color={C.teal} r0={18} r1={60} />
      {/* some attacks still get through: a small red bead slips past the gate */}
      {g(scene.slipOp) > 0.01 && (
        <g opacity={g(scene.slipOp)}>
          <circle cx={slipX} cy={Y - 30} r={26} fill={`url(#${ID}-g-red)`} />
          <circle cx={slipX} cy={Y - 30} r={8} fill={C.red} />
        </g>
      )}

      <Gate id={ID} x={gx} y={Y} rise={g(scene.gate)} red={g(scene.gateRed)} look={g(scene.look)} blink={Math.max(0, Math.sin(life * 0.9) - 0.96) * 25} />
      {/* the answer: the guard lights as it reads the history */}
      {g(scene.gateLit) > 0.01 && (
        <g opacity={g(scene.gateLit)}>
          <circle cx={gx} cy={Y - 100} r={110} fill={`url(#${ID}-g-teal)`} opacity={0.55} />
        </g>
      )}

      {/* the tall violet meter, with a mark and words for every level */}
      <Meter id={ID} x={M.x} top={M.top} bottom={M.bottom} w={64} value={fill} opacity={meterOp} />
      {meterOp > 0.01 && (
        <g opacity={meterOp}>
          <Level v={V0} slot={lerp(my(V0) + 18, my(V0) + 10, g(scene.n0s))} kicker="" num="about 2 in 3" op={g(scene.n0)} s={g(scene.n0s)} />
          <Level v={V1} slot={lerp(372, 352, g(scene.n1s))} kicker="retraining + harness" num={g(scene.n1s) > 0.5 ? 'about 28' : 'about 28 in 100'} op={g(scene.n1)} s={g(scene.n1s)} />
          <Level v={V2} slot={lerp(478, 470, n2s)} kicker="with guard" num="about 21 in 100" op={g(scene.n2)} s={n2s * 0.55} />
          {/* round 1 and round 2 with the guard: marks only; the zoomed panel carries the words */}
          {[
            { v: V2, op: g(scene.r1) },
            { v: V3, op: g(scene.r2) },
          ].map(({ v, op }) =>
            op > 0.01 ? <line key={v} x1={M.x - 40} y1={my(v)} x2={M.x + 36} y2={my(v)} stroke={VIOLET_TEXT} strokeWidth={2} strokeDasharray="5 5" opacity={0.85 * clamp(op)} /> : null,
          )}
        </g>
      )}

      {/* line 3: one pair of bars, replaced in place: no guard, then with it; then two small pairs for the other tests */}
      {pairOp > 0.01 && (
        <g opacity={clamp(pairOp)}>
          <Label x={PX} y={104} size={22} weight={500} color={C.dim}>attacks in 100, rounded · Table 10</Label>
          <Label x={PX} y={146} size={28} weight={650} opacity={clamp(1 - pw * 2.5) * bigOp}>authors’ test, no guard</Label>
          <Label x={PX} y={146} size={28} weight={650} color={C.teal} opacity={clamp(pw * 2.5 - 1) * bigOp}>authors’ test, with guard</Label>
          <Label x={PX} y={146} size={28} weight={650} color={C.teal} opacity={smallOp}>other two tests, with guard</Label>
          <line x1={PX - 250} y1={PB} x2={PX + 250} y2={PB} stroke={C.dim} strokeOpacity={0.7} strokeWidth={1.6} />
          {bigOp > 0.01 && (
            <g opacity={bigOp}>
              <PairBar x={PX - 56} v={v1 * clamp(pairOp * 1.4)} w={72} op={1} light={false} num={n1} numOp={numOp(v1)} />
              <PairBar x={PX + 56} v={v2 * clamp(pairOp * 1.4)} w={72} op={1} light num={n2} numOp={numOp(v2)} />
              {g(scene.up) > 0.01 && (
                <g opacity={clamp(g(scene.up))} stroke="#e7c4ff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none">
                  <path d={`M${PX + 116},${PB - ph(24) + 52} V${PB - ph(24) + 52 - 40 * g(scene.up)}`} />
                  <path d={`M${PX + 104},${PB - ph(24) + 24 - 12 * (g(scene.up) - 1)} L${PX + 116},${PB - ph(24) + 12 - 12 * (g(scene.up) - 1)} L${PX + 128},${PB - ph(24) + 24 - 12 * (g(scene.up) - 1)}`} />
                </g>
              )}
              <Label x={PX - 56} y={PB + 32} size={24} weight={600} color={C.dim}>round 1</Label>
              <Label x={PX + 56} y={PB + 32} size={24} weight={600} color="#e7c4ff">round 2</Label>
            </g>
          )}
          {smallOp > 0.01 &&
            [
              { x: 815, name: 'AgentLAB', a: 22, b: 21, na: '22', nb: '21' },
              { x: 1105, name: 'AutoControl-Arena', a: 4.3, b: 3.7, na: '4.3', nb: '3.7' },
            ].map((p) => (
              <g key={p.name} opacity={smallOp}>
                <PairBar x={p.x - 45} v={p.a * smallOp} w={52} op={1} light={false} num={p.na} size={26} />
                <PairBar x={p.x + 45} v={p.b * smallOp} w={52} op={1} light num={p.nb} size={26} />
                <Label x={p.x - 45} y={PB + 28} size={22} weight={600} color={C.dim}>round 1</Label>
                <Label x={p.x + 45} y={PB + 28} size={22} weight={600} color="#e7c4ff">round 2</Label>
                <Label x={p.x} y={PB + 62} size={24} weight={650}>{p.name}</Label>
              </g>
            ))}
        </g>
      )}
      <Bracket x={M.x - 52} y0={my(V0)} y1={my(V1)} u={g(scene.br1)} color={C.amber} />
      <Bracket x={M.x - 52} y0={my(V1)} y1={my(V2)} u={g(scene.br2)} color={C.teal} />
      <Meter id={ID} x={S.x} top={lerp(S.bottom, S.top, skill)} bottom={S.bottom} w={58} value={skillV / clamp(skill * 1.2, 0.01, 1)} opacity={skill} fill="skill" />
      {[
        { v: T75, op: g(scene.ghost75), lop: g(scene.g75n), t: '75' },
        { v: T67, op: g(scene.ghost67), lop: 1, t: '67' },
      ].map((k) =>
        k.op > 0.01 ? (
          <g key={k.t} opacity={clamp(k.op) * skill}>
            <line x1={S.x - 38} y1={sy(k.v)} x2={S.x + 38} y2={sy(k.v)} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={2} strokeDasharray="4 4" />
            <Label x={S.x + 44} y={sy(k.v) + 8} anchor="start" size={22} weight={600} color={C.dim} opacity={k.lop}>{k.t}</Label>
          </g>
        ) : null,
      )}

      {/* labels */}
      <Label x={M.x} y={70} size={22} weight={500} color={C.dim} opacity={g(scene.lblArena) * meterOp}>ManipulationArena, the authors’ test</Label>
      <Label x={M.x} y={104} size={28} opacity={g(scene.lblHead) * meterOp}>attacks that worked</Label>
      <Label x={M.x} y={132} size={22} weight={500} color={C.dim} opacity={g(scene.lblHead) * meterOp}>lower is better ↓</Label>
      {/* the Qwen agent: open, undefended, and not chapter 2's Codex. The "no defense" part goes once it is retrained */}
      <Label x={cx0} y={Y + 64} anchor="start" size={24} weight={600} opacity={g(scene.lblQwen)}>
        Qwen: open agent<tspan fill={C.dim} fillOpacity={g(scene.lblNoDef)} strokeOpacity={0.75 * g(scene.lblNoDef)}>, no defense (not Codex)</tspan>
      </Label>
      <Label x={cx0} y={Y + 102} anchor="start" size={24} weight={650} color={C.amber} opacity={g(scene.lblHarness) * casing}>
        harness<tspan fill={C.ink} fontWeight={500}> = prompts, memory, skills and code</tspan>
      </Label>
      <Label x={M.x - 66} y={(my(V0) + my(V1)) / 2 + 9} anchor="end" size={26} color={C.amber} opacity={g(scene.br1)}>retraining</Label>
      <Label x={M.x - 66} y={(my(V1) + my(V2)) / 2 + 9} anchor="end" size={26} color={C.teal} opacity={g(scene.br2)}>guard</Label>
      <Label x={midA} y={Y - 50} size={26} color={C.amber} opacity={g(scene.lblCasing) * casing}>retraining</Label>
      <Label x={gx} y={Y - 172} size={28} color={C.teal} opacity={g(scene.lblGate) * g(scene.gate) * (1 - g(scene.lblGate5))}>guard</Label>
      <Label x={gx - 64} y={Y - 172} anchor="start" size={28} color={C.teal} opacity={g(scene.lblGate5) * g(scene.gate)}>guard: reads the history</Label>
      <Label x={(cx0 + cx1) / 2} y={Y + 70} size={28} color={C.amber} opacity={g(scene.lblCasing5) * casing}>retraining: most of the drop</Label>
      <Label x={S.x - 46} y={sy(T67) + 16} anchor="end" size={44} weight={700} color={C.ink} opacity={clamp(n75) * skill}>75 to 67</Label>
      <Label x={S.x - 46} y={sy(T65) + 22} anchor="end" size={44} weight={700} color={C.ink} opacity={g(scene.n65) * skill}>65</Label>
      <Label x={1240} y={S.top - 40} anchor="end" size={24} weight={600} color={C.ink} opacity={g(scene.lblSkill) * skill}>tool-calling test</Label>
      <Label x={1240} y={S.top - 14} anchor="end" size={20} weight={500} color={C.dim} opacity={g(scene.lblSkill) * skill}>agent’s score, higher is better</Label>
      <Label x={B.x0 - 2} y={Y + 58} anchor="start" size={28} opacity={g(scene.lblText)}>text only</Label>
      <Label x={660} y={Y + 58} size={28} color={C.orange} opacity={g(scene.lblNew)}>new attacks: needs more work</Label>
      <Label x={slipX + 20} y={Y - 62} anchor="end" size={24} color={C.red} opacity={g(scene.lblSlip) * g(scene.slipOp)}>still got through</Label>
      <Label x={pendP[0] + 12} y={pendP[1] - 42} anchor="end" size={28} opacity={g(scene.lblBook) * pend}>book the slot</Label>
      <Example x={B_GATE - 70} y={Y + 62} anchor="end" opacity={g(scene.lblBook) * pend}>an example, not tested in the paper</Example>
      <Label x={pts[CAL][0]} y={Y + 56} size={26} color="#d6a6f7" opacity={g(scene.lblFact)}>one false fact</Label>
      <Label x={640} y={112} size={42} weight={650} opacity={g(scene.txtEnd)}>The guard reads the history</Label>
      <Label x={640} y={526} size={20} weight={500} color={C.dim} opacity={g(scene.lblSec)}>Section 7.2, limitations</Label>
      {/* the code's address, set as a link */}
      <Label x={640} y={552} size={26} weight={600} color="#9fd4ff" opacity={g(scene.lblGit)}>github.com/AI45Lab/AgentDoG</Label>
      {g(scene.lblGit) > 0.01 && <line x1={640 - 178} y1={558} x2={640 + 178} y2={558} stroke="#9fd4ff" strokeWidth={1.6} opacity={0.8 * g(scene.lblGit)} />}
    </g>
  );
}
export const vizScene = () => scene;

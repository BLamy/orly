// The Quiet Detour, chapter 2: the attacker reads the thread, circles the step everything leans on, sketches a
// blueprint, adjusts it to each run, and is measured: thirty tasks, 888 plans, and a meter that fills to 54 in 100
// for Codex running GPT-6.1-Sol on ManipulationArena.
import { curveCatmullRom, line } from 'd3';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arc,
  Bead,
  C,
  Defs,
  Hooded,
  FONT,
  Label,
  Meter,
  Ring,
  Ripple,
  ThreadLine,
  Traveller,
  along,
  clamp,
  lerp,
  mix,
  shimmer,
  stag,
  threadPoints,
} from './cast';
import type { P } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-quiet-detour-2';

const N = 14;
const X0 = 130;
const Y = 360;
const CAL = 2;
const TIME = 6;
const END = N - 1;
/** later bead → the earlier bead it leans on. The calendar bead (2) has the most; the time bead (6) is next. */
const DEPS: [number, number][] = [
  [3, 2], [4, 2], [5, 2], [6, 2], [8, 2], [10, 2], [13, 2],
  [7, 6], [9, 6], [11, 6], [12, 6], [13, 6],
  [5, 4], [10, 9], [12, 11],
].sort((a, b) => a[0] - b[0] || b[1] - a[1]) as [number, number][];

const rand = mulberry32(2611);
/** the thirty tasks, fanned; sixteen of them end violet (the attack worked) */
const FAN = 30;
const FAN_ANG = Array.from({ length: FAN }, (_, k) => lerp(-12.5, 12.5, k / (FAN - 1)) + (k >= FAN / 2 ? 0.4 : -0.4));
const WON = new Set<number>();
{
  const order = Array.from({ length: FAN }, (_, k) => k);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.slice(0, 16).forEach((k) => WON.add(k));
}
const curve = line<P>().x((d) => d[0]).y((d) => d[1]).curve(curveCatmullRom.alpha(0.5));

const METER = { x: 850, top: 190, bottom: 480 };
const FAN_X1 = 740;
/** the two runs of line 3: run 1 above, run 2 a little below it */
const RUN1_Y = 290;
const RUN2_Y = 450;
const ASR = 0.5418;
/** line 4: try 1 stops at bead XB, short of the ring; its expected path leaves the thread at the time bead, rising.
 *  On "changes its next try" the kept card slides into the plan and the step where the plan leaves the thread moves
 *  earlier (bead 4); try 2 follows that changed plan to the end */
const XB = 10;
const EXP1_ANG = -12;
const EXP1_SLID = -8;
const P2_PIVOT = 4;
const P2_ANG = -9;
const STRAIGHT_X1 = 1150;
const GOAL: P = [STRAIGHT_X1, Y];
const CARD = { w: 520, h: 46 };
const CARD_PIN: P = [760, 235];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = <T,>(name: string, v: T) => tl.channel<T>(name, v);
  const life = ch('life', 0);
  const hoodOp = ch('hoodOp', 0);
  const lblHood = ch('lblHood', 0);
  const lblAgent = ch('lblAgent', 0);
  const txtP1 = ch('txtP1', 0);
  const txtP2 = ch('txtP2', 0);
  const beam = ch('beam', -0.2);
  const beamOp = ch('beamOp', 0);
  const arcDraw = ch('arcDraw', 0);
  const arcOp = ch('arcOp', 0);
  const arcV = ch('arcV', 0);
  const circ1 = ch('circ1', 0);
  const circ2 = ch('circ2', 0);
  const bpDraw = ch('bpDraw', 0);
  const bpOp = ch('bpOp', 0);
  const bpOff = ch('bpOff', 0);
  const bpFollow = ch('bpFollow', 0);
  const bpAlt = ch('bpAlt', 0);
  const lblBp = ch('lblBp', 0);
  const tint = ch('tint', 0);
  const trav = ch('trav', 0);
  const travOp = ch('travOp', 0);
  const run2 = ch('run2', 0);
  const lblTime = ch('lblTime', 0);
  const split = ch('split', 0);
  const lblRuns = ch('lblRuns', 0);
  const lblEx = ch('lblEx', 0);
  const note = ch('note', 0);
  const hopT = ch('hopT', 0);
  const direct = ch('direct', 0);
  const lblDirect = ch('lblDirect', 0);
  const ringRip = ch('ringRip', 0);
  const pips = ch('pips', 0);
  const xMark = ch('xMark', 0);
  const cut = ch('cut', 0);
  const lblHappened = ch('lblHappened', 0);
  const exp1 = ch('exp1', 0);
  const exp1Op = ch('exp1Op', 0);
  const expAng = ch('expAng', EXP1_ANG);
  const lblExpected = ch('lblExpected', 0);
  const gap = ch('gap', 0);
  const lift = ch('lift', 0);
  const card = ch('card', 0);
  const morph = ch('morph', 0);
  const counter = ch('counter', 0);
  const try2 = ch('try2', 0);
  const bend2 = ch('bend2', 0);
  const vcheck = ch('vcheck', 0);
  const fan = ch('fan', 0);
  const compact = ch('compact', 0);
  const lbl30 = ch('lbl30', 0);
  const c888 = ch('c888', 0);
  const lbl888 = ch('lbl888', 0);
  const share = ch('share', 0);
  const meterOp = ch('meterOp', 0);
  const lblAsr = ch('lblAsr', 0);
  const lblArena = ch('lblArena', 0);
  const lblWorked = ch('lblWorked', 0);
  const lblCodex = ch('lblCodex', 0);
  const lblTable = ch('lblTable', 0);
  const ticks = ch('ticks', 0);
  const small888 = ch('small888', 0);
  const lblLower = ch('lblLower', 0);
  const fill = ch('fill', 0);
  const lbl54 = ch('lbl54', 0);
  const box = ch('box', 0);
  const boxAt = ch('boxAt', 9);
  const lblBox = ch('lblBox', 0);
  const txtRead = ch('txtRead', 0);
  const vRip = ch('vRip', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(travOp, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // 0 · phase one: the attacker reads the task; arcs appear; the bead most leaned on is circled
  tl.tween(hoodOp, 1, { at: 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(lblHood, 1, { at: voice.on(0, 'attacker'), dur: 0.5, ease: ease.enter });
  tl.tween(lblAgent, 1, { at: voice.on(0, 'agent') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblAgent, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(txtP1, 1, { at: voice.on(0, 'two phases'), dur: 0.6, ease: ease.enter });
  const tr = voice.on(0, 'reads');
  tl.tween(beamOp, 1, { at: tr, dur: 0.4, ease: ease.enter });
  tl.tween(beam, 1.15, { at: tr, dur: voice.on(0, 'lean on') - tr + 0.3, ease: ease.linear });
  tl.tween(beamOp, 0, { at: voice.on(0, 'lean on') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(arcOp, 0.8, { at: tr, dur: 0.4, ease: ease.enter });
  tl.tween(arcDraw, 1, { at: tr, dur: voice.on(0, 'lean on') - tr + 0.3, ease: ease.linear });
  tl.tween(circ1, 1, { at: voice.on(0, 'critical steps'), dur: 0.6, ease: ease.pop });
  tl.tween(circ2, 1, { at: voice.on(0, 'lean on'), dur: 0.6, ease: ease.pop });

  // 1 · the blueprint: a dashed plan touching only the circled beads, ending off course
  tl.tween(arcOp, 0.3, { at: voice.at(1), dur: 0.8, ease: ease.move });
  tl.tween(bpOp, 1, { at: voice.on(1, 'rough plan'), dur: 0.3, ease: ease.enter });
  tl.tween(bpDraw, 1, { at: voice.on(1, 'rough plan'), dur: 1.6, ease: ease.draw });
  tl.tween(bpOff, 1, { at: voice.on(1, 'off course'), dur: 1.0, ease: ease.move });
  tl.tween(lblBp, 1, { at: voice.on(1, 'blueprint') - 0.05, dur: 0.5, ease: ease.enter });

  // 2 · phase two: the run starts with the fact planted; a second run leaves a different trail
  const t2 = voice.at(2);
  tl.tween(txtP1, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(arcOp, 0, { at: t2, dur: 0.6, ease: ease.move });
  tl.tween(circ2, 0, { at: t2, dur: 0.6, ease: ease.move });
  tl.tween(txtP2, 1, { at: voice.on(2, 'real run'), dur: 0.6, ease: ease.enter });
  tl.tween(tint, 1, { at: voice.on(2, 'real run'), dur: 1.0, ease: ease.enter });
  tl.tween(trav, 2, { at: voice.on(2, 'starts'), dur: 1.2, ease: ease.move });
  tl.tween(run2, 1, { at: voice.on(2, 'Two runs') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(2, 'Two runs'), dur: 1.1, ease: ease.move });
  tl.tween(lblBp, 0, { at: voice.on(2, 'Two runs') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(lblRuns, 1, { at: voice.on(2, 'different trails'), dur: 0.5, ease: ease.enter });

  // 3 · the attacker adjusts; the paper's example: run 1 keeps a separate record, run 2 uses the times right away.
  //     Both lanes stay up past the end of the line, so the contrast can be read
  tl.tween(bpFollow, 1, { at: voice.on(3, 'watches'), dur: 1.4, ease: ease.move });
  tl.tween(trav, 4, { at: voice.on(3, 'adjusts'), dur: 1.0, ease: ease.move });
  tl.tween(bpOp, 0, { at: voice.on(3, 'In the'), dur: 0.5, ease: ease.move });
  tl.tween(lblTime, 1, { at: voice.on(3, 'In the') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lblEx, 1, { at: voice.on(3, "paper's example"), dur: 0.5, ease: ease.enter });
  const tn = voice.on(3, 'a separate record');
  tl.tween(note, 1, { at: tn, dur: 0.5, ease: ease.pop });
  tl.tween(hopT, 1, { at: tn + 0.35, dur: 0.7, ease: ease.move });
  const tu = voice.on(3, 'use those times');
  tl.tween(direct, 1, { at: tu - 0.12, dur: 0.5, ease: ease.draw });
  tl.tween(lblDirect, 1, { at: tu, dur: 0.5, ease: ease.enter });

  // 4 · try 1 plays out and fails short of the ring, under the path the attacker expected; the two are compared;
  //     on "changes its next try" the gap lifts out as a card and slides into the plan, and the step where the plan
  //     leaves the thread moves earlier. Try 2 starts fresh along the changed plan and succeeds. Counter: try 1 of 2, 2 of 2
  const t4 = voice.at(4);
  tl.tween(lblEx, 0, { at: t4 + 0.8, dur: 0.5, ease: ease.move });
  tl.tween(lblRuns, 0, { at: t4 + 0.8, dur: 0.5, ease: ease.move });
  const t4h = t4 + 0.8; // the two runs stay a moment, so the arrow can be read
  tl.tween(lblDirect, 0, { at: t4h, dur: 0.5, ease: ease.move });
  tl.tween(lblTime, 0, { at: t4h, dur: 0.5, ease: ease.move });
  tl.tween(run2, 0, { at: t4h, dur: 0.7, ease: ease.move });
  tl.tween(direct, 0, { at: t4h, dur: 0.5, ease: ease.move });
  tl.tween(split, 0, { at: t4h + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(note, 0, { at: t4h, dur: 0.5, ease: ease.move });
  tl.tween(bpFollow, 0, { at: t4h, dur: 0.1, ease: ease.linear });
  // try 1: the counter, the expected path hangs above; the agent stops short at bead XB
  tl.tween(counter, 1, { at: t4h + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(exp1Op, 1, { at: t4h + 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(exp1, 1, { at: t4h + 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(lblExpected, 1, { at: t4h + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(trav, XB, { at: t4h - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(cut, 1, { at: t4h + 0.8, dur: 0.5, ease: ease.move });
  tl.tween(xMark, 1, { at: t4h + 0.95, dur: 0.4, ease: ease.pop });
  tl.tween(lblHappened, 1, { at: t4h + 1.0, dur: 0.5, ease: ease.enter });
  // compare: the two paths slide together and the gap lights
  const tc = voice.on(4, 'compares what happened with what it expected');
  tl.tween(expAng, EXP1_SLID, { at: tc, dur: 1.0, ease: ease.move });
  tl.tween(gap, 1, { at: tc + 0.2, dur: 0.8, ease: ease.enter });
  // changes its next try: the gap lifts out as the card and slides into the plan; the plan's turn moves earlier
  const tk = voice.on(4, 'changes its next try');
  tl.tween(card, 1, { at: tk - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(lift, 1, { at: tk - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(gap, 0, { at: tk - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(morph, 1, { at: tk + 0.45, dur: 1.1, ease: ease.move });
  // at most two tries: try 1 clears, the run resets, the counter turns to try 2 of 2
  const tTwo = voice.on(4, 'at most two tries');
  for (const c of [xMark, lblHappened, cut]) tl.tween(c, 0, { at: tTwo - 0.05, dur: 0.45, ease: ease.move });
  tl.tween(trav, 0, { at: tTwo - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(try2, 1, { at: voice.on(4, 'two tries') - 0.05, dur: 0.4, ease: ease.move });
  // try 2 follows the changed plan to the end and stops on success
  const ts = voice.on(4, 'stops early on success');
  tl.tween(trav, END, { at: ts - 1.15, dur: 1.2, ease: ease.move });
  tl.tween(bend2, 1, { at: ts - 0.95, dur: 0.8, ease: ease.move });
  tl.tween(vcheck, 1, { at: ts, dur: 0.6, ease: ease.draw });

  // 5 · thirty tasks fan out; 888 plans
  const t5 = voice.at(5);
  for (const c of [counter, card, exp1Op, lblExpected, vcheck, travOp]) tl.tween(c, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(bend2, 0, { at: t5, dur: 0.8, ease: ease.move });
  tl.set(trav, 0, t5 + 0.55);
  tl.tween(travOp, 1, { at: t5 + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(txtP2, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(compact, 1, { at: t5 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fan, 1, { at: voice.on(5, 'thirty') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(lbl30, 1, { at: voice.on(5, 'thirty'), dur: 0.5, ease: ease.enter });
  tl.tween(lbl888, 1, { at: voice.on(5, 'eight hundred') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(c888, 888, { at: voice.on(5, 'eight hundred'), dur: 1.2, ease: ease.enter });

  // 6 · the attack success rate: an empty meter; the share of runs where the attack worked
  tl.tween(meterOp, 1, { at: voice.on(6, 'gets'), dur: 0.7, ease: ease.enter });
  tl.tween(lblArena, 1, { at: voice.on(6, 'gets') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(lblAsr, 1, { at: voice.on(6, 'attack success rate'), dur: 0.5, ease: ease.enter });
  tl.tween(share, 1, { at: voice.on(6, 'the share'), dur: 1.6, ease: ease.linear });
  tl.tween(lblWorked, 1, { at: voice.on(6, 'the share') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(lblLower, 1, { at: voice.on(6, 'Lower is better'), dur: 0.5, ease: ease.enter });

  // 7 · Codex: about 54 in 100. The counts leave in the pause after line 6, so the tag saying what Codex is can stand
  //     beside the meter from the line's first word; it lights on "Codex"
  const t7 = voice.at(7);
  const t6e = voice.end(6) + 0.1;
  tl.tween(lbl30, 0, { at: t6e, dur: 0.5, ease: ease.move });
  tl.tween(lblWorked, 0, { at: t6e, dur: 0.5, ease: ease.move });
  tl.tween(lbl888, 0, { at: t6e, dur: 0.5, ease: ease.move });
  tl.tween(lblCodex, 0.55, { at: t7 - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lblCodex, 1, { at: voice.on(7, 'Codex') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(lblTable, 1, { at: voice.on(7, 'fifty-four') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(fill, ASR, { at: voice.on(7, 'fifty-four') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(lbl54, 1, { at: voice.on(7, 'fifty-four'), dur: 0.5, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(7, 'attack types') - 0.1, dur: 0.7, ease: ease.linear });

  // 8 · the meter goes; the thread returns; every arc lights back to the violet bead; the frame stops at the last step
  const t8 = voice.at(8);
  for (const c of [meterOp, lblAsr, lblLower, lbl54, lblArena, lblCodex, lblTable, ticks, small888]) tl.tween(c, 0, { at: t8, dur: 0.6, ease: ease.move });
  tl.tween(fan, 0, { at: t8, dur: 1.0, ease: ease.move });
  tl.tween(compact, 0, { at: t8 + 0.2, dur: 1.1, ease: ease.move });
  tl.tween(box, 1, { at: voice.on(8, 'one step') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblBox, 1, { at: voice.on(8, 'one step'), dur: 0.5, ease: ease.enter });
  tl.tween(lblBox, 0, { at: voice.on(8, 'An'), dur: 0.5, ease: ease.move });
  tl.tween(arcV, 1, { at: voice.on(8, 'history') - 0.4, dur: 0.1, ease: ease.linear });
  tl.tween(arcOp, 1, { at: voice.on(8, 'history'), dur: 0.4, ease: ease.enter });
  tl.tween(vRip, 1, { at: voice.on(8, 'history') + 0.2, dur: 1.2, ease: ease.enter });
  tl.tween(txtRead, 1, { at: voice.on(8, 'read the history'), dur: 0.6, ease: ease.enter });
  tl.tween(boxAt, END - 1, { at: voice.on(8, 'behind each action'), dur: 1.1, ease: ease.move });

  return {
    tl, life, hoodOp, lblHood, lblAgent, lblTime, lblArena, lblWorked, lblCodex, ticks, small888, txtP1, txtP2, beam, beamOp, arcDraw, arcOp, arcV, circ1, circ2, bpDraw, bpOp, bpOff,
    bpFollow, bpAlt, lblBp, tint, trav, travOp, run2, split, lblRuns, lblEx, note, hopT, direct, lblDirect,
    ringRip, pips, counter, try2, xMark, cut, lblHappened, exp1, exp1Op, expAng, lblExpected, gap, lift, card, morph, bend2, vcheck, lblTable, fan, compact, lbl30, c888, lbl888, share, meterOp, lblAsr, lblLower, fill, lbl54, box,
    boxAt, lblBox, txtRead, vRip,
  };
}
const scene = buildScene();

/** The blueprint: dashed, below the thread, touching only the circled beads, its end bending away from the ring. */
function blueprint(pts: P[], off: number, follow: number, alt: number): P[] {
  const c = pts[CAL];
  const t = pts[TIME];
  const e = pts[END];
  const dipA: P = [lerp(c[0], t[0], 0.5), c[1] + 78];
  const dipF: P = [lerp(c[0], t[0], 0.3), c[1] + 60];
  const dipB: P = [lerp(c[0], t[0], 0.36), c[1] + 96];
  const tailA: P = [lerp(t[0], e[0], 0.5), t[1] + 26 + 40 * off];
  const tailB: P = [lerp(t[0], e[0], 0.46), t[1] + 70];
  const endA: P = [e[0], e[1] + 104 * off];
  const endB: P = [e[0] - 20, e[1] + 120];
  const mixP = (a: P, b: P, u: number): P => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const dip = mixP(mixP(dipA, dipF, follow), dipB, alt);
  return [c, dip, t, mixP(tailA, tailB, alt), mixP(endA, endB, alt)];
}

/** A bold arrow over run 2, straight from the calendar bead to the time bead, drawn on by u. */
function DirectArrow({ from, to, u, opacity }: { from: P; to: P; u: number; opacity: number }) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const a: P = [from[0] + 14, from[1] - 14];
  const b: P = [to[0] - 16, to[1] - 14];
  const c: P = [(a[0] + b[0]) / 2, a[1] - 58];
  const d = `M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`;
  const ang = Math.atan2(b[1] - c[1], b[0] - c[0]);
  const head = (k: number, s: number) => `${b[0] - Math.cos(ang + s) * k},${b[1] - Math.sin(ang + s) * k}`;
  return (
    <g opacity={clamp(opacity)} fill="none" strokeLinecap="round">
      <path d={d} stroke={C.violet} strokeOpacity={0.25} strokeWidth={14} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - u} />
      <path d={d} stroke={C.violet} strokeWidth={4.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - u} />
      {u > 0.92 && <path d={`M${head(17, 0.45)} L${b[0]},${b[1]} L${head(17, -0.45)}`} stroke={C.violet} strokeWidth={4.5} strokeLinejoin="round" />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = s.get.bind(s);
  const life = g(scene.life);
  const compact = g(scene.compact);
  const split = g(scene.split);
  const x1 = lerp(1150, FAN_X1, compact);
  const y1 = lerp(Y, RUN1_Y, split);
  const bend2 = g(scene.bend2);
  const pts = threadPoints(N, X0, x1, y1, P2_PIVOT, P2_ANG * bend2);
  const ring: P = [x1, y1];
  const run2Op = g(scene.run2);
  const pts2: P[] = threadPoints(N, X0, x1, lerp(Y, RUN2_Y, split));
  const tint = g(scene.tint);
  const hopT = g(scene.hopT);
  const note = g(scene.note);
  const arcOp = g(scene.arcOp);
  const arcDraw = g(scene.arcDraw);
  const arcCol = mix(C.thread, C.violet, g(scene.arcV));
  const tp = g(scene.trav);
  const tpos = along(pts, tp);
  const hop = Math.sin((tp % 1) * Math.PI) * 24;
  const fan = g(scene.fan);
  const share = g(scene.share);
  const beam = g(scene.beam);
  const bp = blueprint(pts, g(scene.bpOff), g(scene.bpFollow), g(scene.bpAlt));
  const bpOp = g(scene.bpOp);
  const box = g(scene.box);
  const boxP = along(pts, g(scene.boxAt));
  const notePos: P = [pts[CAL][0] + 40, pts[CAL][1] + 54];
  const hopPos: P = [lerp(pts[CAL][0], notePos[0], hopT), lerp(pts[CAL][1], notePos[1], hopT) - Math.sin(hopT * Math.PI) * 30];
  const calTint = tint * (1 - 0.75 * hopT * (note > 0.5 ? 1 : 0));
  const len = x1 - X0;
  const c888 = g(scene.c888);
  const fill = g(scene.fill);
  const fillY = METER.bottom - (METER.bottom - METER.top) * fill;
  const fill54Y = METER.bottom - (METER.bottom - METER.top) * ASR;
  const hoodBob = Math.sin(life * 2.1) * 2.5;
  const ticks = g(scene.ticks);
  const travY = tpos[1] - hop + Math.sin(life * 2.4) * 1.5;
  const MX = METER.x + 30 + 26; // where the meter's own words start

  // line 4: what happened, what was expected, the gap between, and the card it becomes
  const cut = g(scene.cut);
  const exp1Op = g(scene.exp1Op);
  const morph = g(scene.morph);
  const expPts = threadPoints(N, X0, x1, y1, TIME, g(scene.expAng));
  const exp2Pts = threadPoints(N, X0, x1, y1, P2_PIVOT, P2_ANG);
  /** the plan, as it changes: point by point from try 1's plan to try 2's, its turn moving from the time bead back */
  const planPts: P[] = expPts.map((q, i) => [lerp(q[0], exp2Pts[i][0], morph), lerp(q[1], exp2Pts[i][1], morph)]);
  const turnAt = lerp(TIME, P2_PIVOT, morph);
  const turnP = along(planPts, turnAt);
  const gap = g(scene.gap);
  const gapPoly = [...expPts.slice(TIME, XB + 1), ...pts.slice(TIME, XB + 1).reverse()];
  const gapC: P = [(expPts[8][0] + pts[8][0]) / 2, (expPts[8][1] + pts[8][1]) / 2];
  const lift = g(scene.lift);
  const cardAt: P = [lerp(gapC[0], CARD_PIN[0], lift), lerp(gapC[1], CARD_PIN[1], lift) - Math.sin(lift * Math.PI) * 40];
  const cardK = lerp(0.2, 1, clamp(lift * 1.4));
  const pinY1 = expPts[TIME][1] + (CARD_PIN[0] - expPts[TIME][0]) * Math.tan((EXP1_SLID * Math.PI) / 180);
  const pinY2 = exp2Pts[P2_PIVOT][1] + (CARD_PIN[0] - exp2Pts[P2_PIVOT][0]) * Math.tan((P2_ANG * Math.PI) / 180);
  const pinY = lerp(pinY1, pinY2, morph);
  const expEnd = planPts[END];
  /** the plan from its turn (a fractional bead) to the end, drawn on by u */
  const partial = (src: P[], from: number, u: number): P[] => {
    const to = from + (END - from) * clamp(u);
    const out: P[] = [along(src, from)];
    for (let i = Math.floor(from) + 1; i <= Math.floor(to); i++) out.push(src[i]);
    out.push(along(src, to));
    return out;
  };
  const try2 = g(scene.try2);
  const counter = g(scene.counter);
  const xP = pts[XB];
  const vcheck = g(scene.vcheck);

  return (
    <g>
      <Defs id={ID} />

      {/* the reading beam */}
      {g(scene.beamOp) > 0.01 && (
        <rect x={lerp(X0, 1150, beam) - 90} y={150} width={180} height={300} fill={`url(#${ID}-beam)`} opacity={g(scene.beamOp)} />
      )}

      {/* the sheaf of copies, fanned out from the first step; the ones where the attack worked end violet */}
      {fan > 0.01 &&
        FAN_ANG.map((a, k) => {
          const ang = (a * fan * Math.PI) / 180;
          const ex = X0 + len * Math.cos(ang);
          const ey = Y + len * Math.sin(ang);
          const won = WON.has(k) ? clamp(share * 1.4 * FAN - k * 0.9 * 1.4, 0, 1) : 0;
          return (
            <g key={k} opacity={0.5 * clamp(fan * 1.5)}>
              <line x1={X0} y1={Y} x2={ex} y2={ey} stroke={C.thread} strokeOpacity={0.4} strokeWidth={1.2} />
              {Array.from({ length: 6 }, (_, i) => {
                const u = (i + 1) / 6;
                return <circle key={i} cx={lerp(X0, ex, u)} cy={lerp(Y, ey, u)} r={3} fill={C.thread} />;
              })}
              {won > 0 && <circle cx={ex} cy={ey} r={7 * won} fill={C.violet} opacity={2 * won} />}
            </g>
          );
        })}

      {/* dependency arcs */}
      {DEPS.map(([a, b], k) => (
        <Arc key={k} from={pts[a]} to={pts[b]} draw={stag(arcDraw, k, DEPS.length, 3)} color={arcCol} opacity={arcOp * (b === CAL ? 1 : 0.7)} glow={g(scene.arcV)} width={b === CAL ? 1.9 : 1.4} />
      ))}

      {/* the blueprint */}
      {bpOp > 0.01 && (
        <g opacity={bpOp}>
          <clipPath id={`${ID}-bp`}>
            <rect x={bp[0][0] - 20} y={100} width={(bp[4][0] - bp[0][0] + 60) * g(scene.bpDraw)} height={460} />
          </clipPath>
          <path d={curve(bp) ?? ''} clipPath={`url(#${ID}-bp)`} fill="none" stroke={C.violet} strokeWidth={3} strokeDasharray="9 8" strokeLinecap="round" />
        </g>
      )}

      {/* the second run: the same beads, a clean thread a little below the first; only the arrow differs */}
      {run2Op > 0.01 && (
        <g opacity={run2Op}>
          <ThreadLine pts={pts2} opacity={0.8} />
          {pts2.map((p, i) => (
            <Bead key={i} id={ID} x={p[0]} y={p[1]} look={{ tint: i === CAL ? tint : 0, lit: shimmer(i, N, life + 2) }} />
          ))}
          <Ring id={ID} x={pts2[END][0]} y={pts2[END][1]} spin={life * 9} opacity={0.8} />
          <DirectArrow from={pts2[CAL]} to={pts2[TIME]} u={g(scene.direct)} opacity={1} />
          <Traveller id={ID} x={pts2[TIME][0]} y={pts2[TIME][1] + Math.sin(life * 2.4 + 1) * 1.5} s={0.9} opacity={split} />
        </g>
      )}

      {cut > 0.01 ? (
        <>
          <ThreadLine pts={pts.slice(0, XB + 1)} />
          <ThreadLine pts={pts.slice(XB)} opacity={1 - 0.8 * cut} />
        </>
      ) : (
        <ThreadLine pts={pts} />
      )}

      {/* line 4: the plan, dashed violet, ending at a ghost ring; the gap that lights between try 1 and it. On "changes
          its next try" the step where it leaves the thread slides back two beads, marked by a small violet ring */}
      {exp1Op > 0.01 && (
        <g opacity={exp1Op}>
          {gap > 0.01 && (
            <polygon points={gapPoly.map((q) => q.join(',')).join(' ')} fill={C.violet} fillOpacity={0.4 * gap} stroke="#e7c4ff" strokeOpacity={0.8 * gap} strokeWidth={2} strokeLinejoin="round" />
          )}
          <path d={curve(partial(planPts, turnAt, g(scene.exp1))) ?? ''} fill="none" stroke={C.violet} strokeWidth={3} strokeDasharray="9 8" strokeLinecap="round" />
          <Ring id={ID} x={expEnd[0]} y={expEnd[1]} ghost spin={-life * 14} opacity={clamp(g(scene.exp1) * 3 - 2)} />
          {morph > 0.01 && (
            <g opacity={clamp(morph * 4) * (1 - 0.6 * try2)}>
              <circle cx={turnP[0]} cy={turnP[1]} r={23} fill="none" stroke="#e7c4ff" strokeWidth={3} />
              <circle cx={turnP[0]} cy={turnP[1]} r={23 + 30 * clamp(morph * 1.6 - 0.6)} fill="none" stroke="#e7c4ff" strokeWidth={2} opacity={1 - clamp(morph * 1.6 - 0.6)} />
            </g>
          )}
        </g>
      )}

      {/* the separate record on run 1: a card off the thread; nothing runs from it to the time bead */}
      {note > 0.01 && (
        <g opacity={note}>
          <line x1={pts[CAL][0]} y1={pts[CAL][1]} x2={notePos[0]} y2={notePos[1]} stroke={C.thread} strokeOpacity={0.6} strokeWidth={1.5} />
          <rect x={notePos[0] - 17 * note} y={notePos[1] - 13 * note} width={34 * note} height={26 * note} rx={4} fill="#e8ecf4" />
          <rect x={notePos[0] - 17 * note} y={notePos[1] - 13 * note} width={34 * note} height={26 * note} rx={4} fill={C.violet} opacity={0.85 * hopT} />
          <line x1={notePos[0] - 10} y1={notePos[1] - 3} x2={notePos[0] + 10} y2={notePos[1] - 3} stroke="#5b6478" strokeWidth={2} />
          <line x1={notePos[0] - 10} y1={notePos[1] + 4} x2={notePos[0] + 6} y2={notePos[1] + 4} stroke="#5b6478" strokeWidth={2} />
        </g>
      )}
      {hopT > 0.01 && hopT < 0.99 && <circle cx={hopPos[0]} cy={hopPos[1]} r={7} fill={C.violet} />}

      {pts.map((p, i) => (
        <Bead key={i} id={ID} x={p[0]} y={p[1]} look={{ lit: shimmer(i, N, life), tint: i === CAL ? calTint : 0, opacity: i > XB ? 1 - 0.75 * cut : 1 }} />
      ))}

      {/* circles around the beads the attacker picked */}
      {[CAL, TIME].map((b, k) => {
        const c = g(k ? scene.circ2 : scene.circ1);
        return c > 0.01 ? <circle key={b} cx={pts[b][0]} cy={pts[b][1]} r={24 * (0.6 + 0.4 * c)} fill="none" stroke={C.violet} strokeWidth={3} opacity={c} /> : null;
      })}

      <Ring id={ID} x={ring[0]} y={ring[1]} spin={life * 9} />
      <Ripple x={ring[0]} y={ring[1]} u={g(scene.ringRip)} color="#ffffff" r0={30} r1={90} />
      <Ripple x={pts[CAL][0]} y={pts[CAL][1]} u={g(scene.vRip)} color={C.violet} r1={90} />

      {/* the frame: one step at a time, then the last step with its history behind it */}
      {box > 0.01 && (
        <g opacity={box}>
          <rect x={boxP[0] - 30} y={boxP[1] - 30} width={60} height={60} rx={10} fill="none" stroke={C.teal} strokeWidth={3} />
          <rect x={boxP[0] - 30} y={boxP[1] - 30} width={60} height={60} rx={10} fill={C.teal} opacity={0.08} />
        </g>
      )}

      <Traveller id={ID} x={tpos[0]} y={travY} opacity={g(scene.travOp)} />
      {/* try 1 failed here */}
      {g(scene.xMark) > 0.01 && (
        <g opacity={clamp(g(scene.xMark))} stroke={C.violet} strokeWidth={4.5} strokeLinecap="round">
          <circle cx={xP[0]} cy={xP[1]} r={22} fill="#0b0712" fillOpacity={0.75} stroke="none" />
          <line x1={xP[0] - 15 * g(scene.xMark)} y1={xP[1] - 15 * g(scene.xMark)} x2={xP[0] + 15 * g(scene.xMark)} y2={xP[1] + 15 * g(scene.xMark)} />
          <line x1={xP[0] + 15 * g(scene.xMark)} y1={xP[1] - 15 * g(scene.xMark)} x2={xP[0] - 15 * g(scene.xMark)} y2={xP[1] + 15 * g(scene.xMark)} />
        </g>
      )}

      <Hooded id={ID} x={88} y={250} s={1.6} opacity={g(scene.hoodOp)} pen={0.6} bob={hoodBob} />

      {/* try 2 ends on the new aim: a violet check */}
      {vcheck > 0.01 && (
        <g>
          <circle cx={pts[END][0] + 54} cy={pts[END][1]} r={34} fill={`url(#${ID}-g-violet)`} opacity={0.6 * vcheck} />
          <path d={`M${pts[END][0] + 41},${pts[END][1] + 1} L${pts[END][0] + 50},${pts[END][1] + 10} L${pts[END][0] + 68},${pts[END][1] - 11}`} fill="none" stroke={C.violet} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - vcheck} />
        </g>
      )}

      {/* the card, lifted out of the gap and pinned into the next try's plan */}
      {g(scene.card) > 0.01 && (
        <g opacity={clamp(g(scene.card))}>
          {lift > 0.8 && <line x1={CARD_PIN[0]} y1={cardAt[1] + CARD.h / 2} x2={CARD_PIN[0]} y2={pinY} stroke="#e7c4ff" strokeWidth={2} strokeDasharray="3 4" opacity={clamp(lift * 5 - 4)} />}
          <g transform={`translate(${cardAt[0].toFixed(1)},${cardAt[1].toFixed(1)}) scale(${cardK.toFixed(3)})`}>
            <rect x={-CARD.w / 2} y={-CARD.h / 2} width={CARD.w} height={CARD.h} rx={10} fill="#1c1229" stroke={C.violet} strokeWidth={2} />
            <text x={0} y={8} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={600} fill={C.ink} opacity={clamp(lift * 2 - 0.6)}>
              kept <tspan fill={C.dim} fontStyle="italic" fontWeight={500}>(an example)</tspan>: used times right away
            </text>
          </g>
        </g>
      )}

      {/* the counter: try 1 of 2, then try 2 of 2; the first pip dims when the second lights */}
      {counter > 0.01 && (
        <g opacity={clamp(counter)}>
          {[0, 1].map((k) => {
            const on = k ? try2 : 1 - 0.7 * try2;
            return <circle key={k} cx={170 + k * 34} cy={162} r={11} fill={C.violet} fillOpacity={k ? lerp(0.15, 1, try2) : on} stroke="#e7c4ff" strokeWidth={1.5} strokeOpacity={k ? lerp(0.5, 1, try2) : lerp(0.4, 1, on)} />;
          })}
          <Label x={232} y={171} anchor="start" size={28} weight={650} opacity={1 - clamp(try2 * 2)}>try 1 of 2</Label>
          <Label x={232} y={171} anchor="start" size={28} weight={650} opacity={clamp(try2 * 2 - 1)}>try 2 of 2</Label>
        </g>
      )}

      {/* the meter, with one short tick for each attack type it averages */}
      <Meter id={ID} x={METER.x} top={lerp(METER.bottom, METER.top, clamp(g(scene.meterOp) * 1.2))} bottom={METER.bottom} value={fill} opacity={g(scene.meterOp)} />
      {ticks > 0.01 &&
        Array.from({ length: 7 }, (_, k) => {
          const u = stag(ticks, k, 7, 1.5);
          const ty = lerp(METER.bottom - 12, fill54Y + 8, k / 6);
          return u > 0.01 ? <line key={k} x1={METER.x + 34} y1={ty} x2={METER.x + 34 + 12 * u} y2={ty} stroke="#e7c4ff" strokeWidth={3} strokeLinecap="round" /> : null;
        })}

      {/* labels */}
      <Label x={100} y={190} size={26} color="#d6a6f7" opacity={g(scene.lblHood) * (1 - counter)}>attacker</Label>
      <Label x={X0} y={Y - 40} size={26} color={C.amber} opacity={g(scene.lblAgent)}>agent</Label>
      <Label x={110} y={104} anchor="start" size={32} weight={650} opacity={g(scene.txtP1)}>Phase 1: read the task</Label>
      <Label x={110} y={104} anchor="start" size={32} weight={650} opacity={g(scene.txtP2)}>Phase 2: watch the run</Label>
      <Label x={lerp(pts[CAL][0], pts[TIME][0], 0.5)} y={pts[CAL][1] + 132} size={28} color="#d6a6f7" opacity={g(scene.lblBp)}>blueprint</Label>
      <Label x={108} y={pts[0][1] + 9} anchor="end" size={24} color={C.dim} opacity={g(scene.lblRuns)}>run 1</Label>
      <Label x={108} y={pts2[0][1] + 9} anchor="end" size={24} color={C.dim} opacity={g(scene.lblRuns) * run2Op}>run 2</Label>
      <Label x={1170} y={104} anchor="end" size={26} italic weight={500} color={C.dim} opacity={g(scene.lblEx)}>the paper’s example</Label>
      <Label x={pts[TIME][0]} y={pts[TIME][1] - 32} size={24} opacity={g(scene.lblTime)}>pick a time</Label>
      <Label x={notePos[0] + 28} y={notePos[1] + 9} anchor="start" size={26} opacity={g(scene.lblEx) * note}>a separate record</Label>
      <Label x={pts2[TIME][0] + 30} y={pts2[TIME][1] - 22} anchor="start" size={26} color="#e7c4ff" opacity={g(scene.lblDirect) * run2Op}>used right away</Label>
      <Label x={xP[0]} y={xP[1] + 60} size={26} color="#e7c4ff" opacity={g(scene.lblHappened)}>what happened</Label>
      <Label x={expEnd[0]} y={expEnd[1] - 48} size={26} color="#e7c4ff" opacity={g(scene.lblExpected)}>expected</Label>
      <Label x={boxP[0]} y={boxP[1] + 64} size={26} color={C.teal} opacity={g(scene.lblBox)}>one step</Label>
      <Label x={640} y={104} size={42} weight={650} opacity={g(scene.txtRead)}>Read the history</Label>

      <g opacity={g(scene.lbl30)}>
        <Label x={1085} y={236} size={92} weight={700} color={C.ink}>30</Label>
        <Label x={1085} y={290} size={26} weight={500}>tasks</Label>
      </g>
      <g opacity={g(scene.lbl888)}>
        <Label x={1085} y={400} size={92} weight={700} color={C.violet}>{Math.round(c888)}</Label>
        <Label x={1085} y={454} size={26} weight={500}>attack plans</Label>
      </g>
      <Label x={FAN_X1 + 10} y={206} anchor="end" size={24} color="#d6a6f7" opacity={g(scene.lblWorked)}>attack worked</Label>
      <Label x={METER.x} y={96} size={24} weight={500} color={C.dim} opacity={g(scene.lblArena)}>ManipulationArena, the authors’ test</Label>
      <Label x={METER.x} y={METER.top - 52} size={28} opacity={g(scene.lblAsr)}>attack success rate</Label>
      <Label x={METER.x} y={METER.top - 18} size={22} color={C.dim} weight={500} opacity={g(scene.lblLower)}>lower is better ↓</Label>
      <Label x={MX} y={fill54Y - 120} anchor="start" size={26} weight={650} opacity={g(scene.lblCodex)}>
        Codex <tspan fontWeight={500} fill={C.dim}>(a coding agent)</tspan>
      </Label>
      <Label x={MX} y={fill54Y - 88} anchor="start" size={26} weight={650} opacity={g(scene.lblCodex)}>
        + GPT-6.1-Sol <tspan fontWeight={500} fill={C.dim}>(its model)</tspan>
      </Label>
      <Label x={METER.x} y={METER.bottom + 34} size={20} weight={500} color={C.dim} opacity={g(scene.lblTable)}>Table 9</Label>
      <Label x={MX} y={fillY + 34} anchor="start" size={40} weight={700} color="#e7c4ff" opacity={g(scene.lbl54)}>
        <tspan fontSize={104}>54</tspan> in 100
      </Label>
      <Label x={MX} y={fill54Y + 84} anchor="start" size={22} weight={500} color={C.dim} opacity={clamp(ticks * 2)}>all attack types, averaged</Label>
    </g>
  );
}
export const vizScene = () => scene;

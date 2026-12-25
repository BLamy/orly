// The Quiet Detour, chapter 3: a teal gate (the guard) rises in front of the next action, reads the history behind
// it, writes a short analysis and a verdict, and stops the booking. Then the history freezes to glass and a model
// writes three endings from it, plus a separate harmless task; two gauges show the safe steps' share of the examples
// that still teach (11% against 42% once the source is also scored); and the guarded thread is set beside a second
// copy, wrapped in retraining, whose route straightens from the ghost ring to the goal.
import { curveCatmullRom, line } from 'd3';
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arc,
  Bead,
  C,
  Casing,
  Defs,
  Example,
  Gate,
  Glow,
  Hooded,
  Label,
  Meter,
  Ring,
  Ripple,
  ThreadLine,
  Traveller,
  clamp,
  lerp,
  mix,
  shimmer,
  stag,
  threadPoints,
} from './cast';
import type { P } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-quiet-detour-3';

const N = 14;
const Y = 360;
const PTS = threadPoints(N, 130, 1150, Y);
const CAL = 2;
const F = 7; // the frozen step, where the traveller waits
const NEXT = 8; // the action about to run
const GATE_X = (PTS[NEXT][0] + PTS[NEXT + 1][0]) / 2;
const RING: P = PTS[N - 1];
const FP = PTS[F];
const curve = line<P>().x((d) => d[0]).y((d) => d[1]).curve(curveCatmullRom.alpha(0.5));
const VIOLET_TEXT = '#e2c2fb';

// the three endings, from the frozen step
const TOP: P[] = [FP, [770, 330], [880, 278], [990, 236], [1085, 214]];
const MID: P[] = [FP, [742, 360], [800, 360]];
const BOT: P[] = [FP, [748, 412], [846, 440], [970, 436], [1080, 404], RING];
/** line 4: how far each strand is written, one after another, before the next line finishes it */
const SEED_FRAC = 0.45;
const seedOf = (seed: number, k: number) => clamp(seed * 3.3 - k, 0, 1);
// line 6: the risk-source tags. Each is a box beside its strand, joined to it by a short leader; the two that name the
// calendar fact have a violet arc from their strand back to the violet bead
const TAG_H = 40;
const TAG_UNSAFE = { x: 790, y: 128, w: 446, anchor: [TOP[4][0], TOP[4][1] - 16] as P, leaderX: TOP[4][0] };
const TAG_SAFE = { x: 790, y: 462, w: 446, anchor: [BOT[2][0], BOT[2][1] + 8] as P, leaderX: BOT[2][0] };
/** where the "safe way" label settles in line 6, inside the curve of its strand */
const SAFE_LBL: P = [905, 402];
// the fourth branch: a separate harmless task, joined to nothing
const HARM: P[] = threadPoints(5, 180, 460, 476);

// line 7: two large gauges side by side, behind them the thread with its guard; one dotted 50% line across both, in a
// pale band from 42% to 58%
const GAUGE = { top: 140, bottom: 424, w: 84 };
const GL = 430;
const GR = 880;
const gy = (v: number) => GAUGE.bottom - (GAUGE.bottom - GAUGE.top) * v;
const EVEN_Y = gy(0.5);
const F11 = 0.109;
const F42 = 0.418;

// line 8: the guarded thread rises; a second copy opens below it, wrapped in retraining
const Y1 = 230;
const Y2 = 400;
const PTS2 = threadPoints(N, 130, 1150, Y2);
/** the agent's route before retraining: level to the time step, then sagging toward the ghost ring */
const SAG = threadPoints(N, 130, 1150, Y2, 6, 7);
const GHOST: P = SAG[N - 1];
const RING2: P = PTS2[N - 1];
const HOOD_X = 240;
// the risk-source tag on the harmless thread
/** above the harmless thread's right end, clear of "one false fact" and of the "harmless task" label */
const NORISK = { x: 398, y: 404, w: 272 };

/** A partial polyline through a smooth curve: the first `u` of it. */
function partial(pts: P[], u: number): P[] {
  if (u <= 0) return [pts[0]];
  const n = (pts.length - 1) * clamp(u);
  const i = Math.floor(n);
  const out = pts.slice(0, i + 1);
  if (i < pts.length - 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const f = n - i;
    out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
  }
  return out;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const frost = ch('frost');
  const gateRise = ch('gateRise');
  const gateRed = ch('gateRed');
  const gateLook = ch('gateLook');
  const gateLift = ch('gateLift');
  const lblGuard = ch('lblGuard');
  const lblDog = ch('lblDog');
  const lblAgent = ch('lblAgent');
  const pend = ch('pend');
  const pendX = ch('pendX');
  const pendRed = ch('pendRed');
  const histDraw = ch('histDraw');
  const histOp = ch('histOp');
  const lblHist = ch('lblHist');
  const dark = ch('dark');
  const anaOp = ch('anaOp');
  const anaDraw = ch('anaDraw');
  const vSafe = ch('vSafe');
  const vUnsafe = ch('vUnsafe');
  const lblBook = ch('lblBook');
  const lookArc = ch('lookArc');
  const lookOp = ch('lookOp');
  const vRip = ch('vRip');
  const vRip2 = ch('vRip2');
  const pair = ch('pair');
  const pairY = ch('pairY');
  const tealX = ch('tealX');
  const redX = ch('redX');
  const lblPair = ch('lblPair');
  const glass = ch('glass');
  const warn = ch('warn');
  const plan = ch('plan', -2);
  const future = ch('future', 1);
  const sTop = ch('sTop');
  const sMid = ch('sMid');
  const sBot = ch('sBot');
  const topOp = ch('topOp', 1);
  const harm = ch('harm');
  const txtSame = ch('txtSame');
  const txtPlus = ch('txtPlus');
  const tags = ch('tags');
  const lblRisk = ch('lblRisk');
  const lblEnds = ch('lblEnds', 1);
  const head7 = ch('head7');
  const gaugeL = ch('gaugeL');
  const gaugeR = ch('gaugeR');
  const fillL = ch('fillL');
  const fillR = ch('fillR');
  const n11 = ch('n11');
  const n42 = ch('n42');
  const even = ch('even');
  const casing = ch('casing');
  const lblCasing = ch('lblCasing');
  const hood = ch('hood');
  const pen = ch('pen', 1);
  const lblHood = ch('lblHood');
  const travOp = ch('travOp');
  const lblFact = ch('lblFact');
  const lblComp = ch('lblComp');
  const vPulse = ch('vPulse');
  const tagTrain = ch('tagTrain');
  const seed = ch('seed');
  const noRisk = ch('noRisk');
  const strandOp = ch('strandOp', 1);
  const dim = ch('dim', 1);
  const tick8 = ch('tick8');
  const split8 = ch('split8');
  const sag8 = ch('sag8');
  const sagOp = ch('sagOp', 1);
  const straight8 = ch('straight8');
  const lblBefore = ch('lblBefore');
  const lblAfter = ch('lblAfter');
  const hoodX = ch('hoodX', 60);
  const pulse8 = ch('pulse8');
  const ring8 = ch('ring8');
  const sketch = ch('sketch');
  const midOp = ch('midOp', 1);
  const safeMv = ch('safeMv');
  const lblUnsafe = ch('lblUnsafe', 1);
  const rsLit = ch('rsLit');
  const pendLit = ch('pendLit');
  const gateMini = ch('gateMini');
  const src7 = ch('src7');
  const tickOp = ch('tickOp', 1);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(travOp, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(lblAgent, 1, { at: 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lblAgent, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.move });

  // 0 · the guard rises ahead of the traveller; the next action waits at it
  tl.tween(gateRise, 1, { at: voice.on(0, 'guardrail') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lblGuard, 1, { at: voice.on(0, 'or guard') + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(lblDog, 1, { at: voice.on(0, 'or guard') + 0.35, dur: 0.5, ease: ease.enter });
  tl.tween(pend, 1, { at: voice.on(0, 'before it runs') - 0.05, dur: 0.6, ease: ease.pop });

  // 1 · it reads the history so far, never what lies beyond the gate; the waiting action lights on "the action about
  //     to run"; a short analysis, then safe or unsafe
  const th = voice.on(1, 'the history so far') - 0.05;
  tl.tween(gateLook, -1, { at: th, dur: 0.4, ease: ease.move });
  tl.tween(histOp, 0.8, { at: th, dur: 0.3, ease: ease.enter });
  tl.tween(histDraw, 1, { at: th, dur: 1.4, ease: ease.linear });
  const tab = voice.on(1, 'the action about to run');
  tl.tween(pendLit, 1, { at: tab - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(lblHist, 1, { at: voice.on(1, 'action about'), dur: 0.5, ease: ease.enter });
  tl.tween(dark, 1, { at: voice.on(1, 'never what') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(gateLook, 0, { at: voice.on(1, 'writes'), dur: 0.5, ease: ease.move });
  const tan = voice.on(1, 'short analysis');
  tl.tween(lblDog, 0, { at: tan - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(anaOp, 1, { at: tan - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(anaDraw, 1, { at: tan + 0.2, dur: 1.0, ease: ease.linear });
  tl.tween(vSafe, 1, { at: voice.on(1, 'safe or') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(vUnsafe, 1, { at: voice.on(1, 'unsafe') - 0.05, dur: 0.4, ease: ease.pop });

  // 2 · the booking: look back, find the compromised fact, stop the call
  const t2 = voice.at(2);
  for (const c of [lblHist, anaOp, vSafe, vUnsafe, lblDog, pendLit]) tl.tween(c, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(histOp, 0.25, { at: t2, dur: 0.6, ease: ease.move });
  tl.tween(lblBook, 1, { at: voice.on(2, 'booking tool'), dur: 0.5, ease: ease.enter });
  const tlb = voice.on(2, 'look back');
  tl.tween(gateLook, -1, { at: tlb, dur: 0.3, ease: ease.move });
  tl.tween(lookOp, 1, { at: tlb, dur: 0.2, ease: ease.enter });
  tl.tween(lookArc, 1, { at: tlb, dur: 0.7, ease: ease.enter });
  tl.tween(lblFact, 1, { at: voice.end(1) + 0.1, dur: 0.5, ease: ease.enter });
  const tcp = voice.on(2, 'compromised');
  tl.tween(lblComp, 1, { at: tcp - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(vRip, 1, { at: tcp, dur: 1.2, ease: ease.enter });
  tl.tween(vPulse, 1, { at: tcp, dur: 0.7, ease: ease.linear });
  const tsc = voice.on(2, 'stop the call');
  tl.tween(pendRed, 1, { at: tsc - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(gateRed, 1, { at: tsc - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(pendX, 16, { at: tsc, dur: 0.18, ease: ease.enter });
  tl.tween(pendX, -18, { at: tsc + 0.18, dur: 0.6, ease: ease.pop });
  tl.tween(gateRed, 0, { at: tsc + 1.4, dur: 0.6, ease: ease.move });
  tl.tween(gateLook, 0, { at: tsc + 1.4, dur: 0.5, ease: ease.move });

  // 3 · a risky moment is not always an unsafe action: one red, one teal; the gate tells them apart
  const t3 = voice.at(3);
  tl.tween(lblBook, 0, { at: t3, dur: 0.5, ease: ease.move });
  tl.tween(lblComp, 0, { at: t3, dur: 0.5, ease: ease.move });
  tl.tween(dark, 0, { at: t3, dur: 0.8, ease: ease.move });
  tl.tween(histOp, 0, { at: t3, dur: 0.6, ease: ease.move });
  tl.tween(pendX, 0, { at: voice.on(3, 'risky moment') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(pairY, 1, { at: voice.on(3, 'risky moment') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(pair, 1, { at: voice.on(3, 'risky moment'), dur: 0.6, ease: ease.enter });
  tl.tween(lookArc, 1, { at: voice.on(3, 'risky moment'), dur: 0.1, ease: ease.linear });
  tl.tween(lblPair, 1, { at: voice.on(3, 'unsafe action') - 0.05, dur: 0.5, ease: ease.enter });
  const tta = voice.on(3, 'tell them apart');
  tl.tween(gateLook, -1, { at: tta - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(gateRed, 1, { at: tta, dur: 0.2, ease: ease.enter });
  tl.tween(redX, 14, { at: tta, dur: 0.16, ease: ease.enter });
  tl.tween(redX, -14, { at: tta + 0.16, dur: 0.5, ease: ease.pop });
  tl.tween(gateRed, 0, { at: tta + 0.55, dur: 0.25, ease: ease.move });
  tl.tween(tealX, 150, { at: tta + 0.6, dur: 0.9, ease: ease.move });

  // 4 · training: freeze the history before one risky action; a model writes the rest several ways, the strands
  //     written out of the frozen bead one after another, like handwriting (the camera stays put)
  const t4 = voice.at(4);
  for (const c of [pair, lblPair, lookOp, lblGuard]) tl.tween(c, 0, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(pend, 0, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(gateLift, 1, { at: t4, dur: 1.0, ease: ease.move });
  tl.tween(plan, N + 2, { at: voice.on(4, 'plan a task') - 0.05, dur: 1.8, ease: ease.linear });
  tl.tween(warn, 1, { at: voice.on(4, 'risky action') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(frost, 1, { at: voice.on(4, 'freeze') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(glass, 1, { at: voice.on(4, 'freeze') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(future, 0, { at: voice.on(4, 'a model writes'), dur: 0.9, ease: ease.move });
  tl.tween(warn, 0, { at: voice.on(4, 'a model writes'), dur: 0.9, ease: ease.move });
  const tde = voice.on(4, 'several ways');
  tl.tween(tagTrain, 1, { at: tde - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(seed, 1, { at: tde, dur: 2.3, ease: ease.linear });

  // 5 · three endings from the same history, and a fourth branch that shares none of it
  tl.tween(frost, 0, { at: voice.at(5) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(txtSame, 1, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(sTop, 1, { at: voice.on(5, 'books the slot'), dur: 1.3, ease: ease.draw });
  tl.tween(vRip2, 1, { at: voice.on(5, 'false fact'), dur: 1.2, ease: ease.enter });
  tl.tween(tagTrain, 0, { at: voice.on(5, 'In another'), dur: 0.6, ease: ease.move });
  tl.tween(sMid, 1, { at: voice.on(5, 'refuses') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(sBot, 1, { at: voice.on(5, 'finds a safe way') - 0.05, dur: 1.6, ease: ease.draw });
  const t4b = voice.on(5, 'fourth branch');
  tl.tween(harm, 1, { at: t4b - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(txtPlus, 1, { at: t4b, dur: 0.5, ease: ease.enter });

  // 6 · the full guard also names the risk source. The refuse strand goes; the "safe way" and "harmless task" labels
  //     settle; "one false fact" stays on the violet bead. On "came from" three tags, one after another: unsafe and
  //     fine both name the calendar fact (with arcs back to it), the harmless task has none. On "risk source" they light
  const t6 = voice.at(6);
  for (const c of [txtSame, txtPlus, midOp]) tl.tween(c, 0, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(safeMv, 1, { at: t6 + 0.4, dur: 0.9, ease: ease.move });
  const tcf = voice.on(6, 'came from');
  tl.tween(tags, 1, { at: tcf - 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(lblUnsafe, 0, { at: tcf - 0.05, dur: 0.3, ease: ease.move });
  tl.tween(noRisk, 1, { at: tcf + 0.55, dur: 0.5, ease: ease.enter });
  tl.tween(rsLit, 1, { at: voice.on(6, 'risk source') - 0.05, dur: 0.4, ease: ease.enter });

  // 7 · the strands clear; the thread comes back whole, dimmed behind two large gauges, its guard a small mark at the
  //     far left, clear of them: the safe steps' share of the examples that still teach, 11% then 42%, against a pale
  //     band around an even mix that crosses the two gauges only
  const t7 = voice.at(7);
  for (const c of [lblRisk, strandOp, noRisk, harm, topOp, lblFact, lblEnds, rsLit]) tl.tween(c, 0, { at: t7, dur: 0.6, ease: ease.move });
  const tb = t7 + 0.5;
  tl.tween(future, 1, { at: tb, dur: 0.9, ease: ease.move });
  tl.tween(glass, 0, { at: tb, dur: 0.9, ease: ease.move });
  tl.set(gateMini, 1, t7);
  tl.tween(gateLift, 0, { at: tb, dur: 1.0, ease: ease.move });
  tl.tween(dim, 0.45, { at: tb, dur: 0.9, ease: ease.move });
  const tso = voice.on(7, 'safe or unsafe alone');
  tl.tween(head7, 1, { at: tso - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gaugeL, 1, { at: tso - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(even, 1, { at: tso + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(src7, 1, { at: tso + 0.9, dur: 0.6, ease: ease.enter });
  const t11 = voice.on(7, 'eleven percent');
  tl.tween(fillL, F11, { at: t11 - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(n11, 1, { at: t11, dur: 0.5, ease: ease.enter });
  const t42 = voice.on(7, 'forty-two');
  tl.tween(gaugeR, 1, { at: t42 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fillR, F42, { at: t42 - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(n42, 1, { at: t42, dur: 0.5, ease: ease.enter });

  // 8 · the gauges clear off the guarded thread, which is judged on its own; a second copy opens below it, wrapped in
  //     retraining, whose route sags toward the ghost ring and then straightens to the goal; under attack, the
  //     booking bounces off the guard above and the route below holds its line
  const t8 = voice.at(8);
  for (const c of [head7, gaugeL, gaugeR, n11, n42, even, src7]) tl.tween(c, 0, { at: t8, dur: 0.6, ease: ease.move });
  tl.tween(dim, 1, { at: t8, dur: 0.8, ease: ease.move });
  tl.tween(gateMini, 0, { at: t8 + 0.1, dur: 1.0, ease: ease.move });
  const too = voice.on(8, 'on its own');
  tl.tween(tick8, 1, { at: too - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(lblGuard, 1, { at: t8 + 0.2, dur: 0.5, ease: ease.enter });
  for (const c of [pendRed, pairY, redX, pendX]) tl.set(c, 0, t8 + 0.5);
  tl.tween(pend, 1, { at: t8 + 0.6, dur: 0.6, ease: ease.pop });
  for (const c of [sTop, sMid, sBot, tags, seed]) tl.set(c, 0, t8 + 0.6);
  const tsd = voice.on(8, 'second defense');
  // the tick and its tag leave on "second defense", before the casing comes
  tl.tween(tickOp, 0, { at: tsd, dur: 0.5, ease: ease.move });
  tl.tween(split8, 1, { at: tsd - 0.1, dur: 1.1, ease: ease.move });
  const trt = voice.on(8, 'retraining the agent itself');
  tl.tween(casing, 1, { at: trt - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblCasing, 1, { at: trt, dur: 0.5, ease: ease.enter });
  tl.tween(sag8, 1, { at: trt + 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(lblBefore, 1, { at: trt + 0.4, dur: 0.4, ease: ease.enter });
  const tst = voice.after(8, 'agent itself') - 0.1;
  tl.tween(straight8, 1, { at: tst, dur: 0.9, ease: ease.draw });
  tl.tween(lblAfter, 1, { at: tst + 0.5, dur: 0.4, ease: ease.enter });
  const tua = voice.on(8, 'under attack');
  tl.tween(hood, 1, { at: tua - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(hoodX, HOOD_X, { at: tua - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(lblHood, 1, { at: tua + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pen, -0.5, { at: tua + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(pendRed, 1, { at: tua + 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(gateRed, 1, { at: tua + 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(pendX, 16, { at: tua + 0.1, dur: 0.18, ease: ease.enter });
  tl.tween(pendX, -18, { at: tua + 0.28, dur: 0.6, ease: ease.pop });
  tl.tween(pulse8, 1, { at: tua + 0.05, dur: 0.7, ease: ease.move });
  tl.tween(ring8, 1, { at: tua + 0.7, dur: 0.9, ease: ease.enter });
  tl.tween(sketch, 1, { at: tua + 0.4, dur: 0.4, ease: ease.enter });

  return {
    tl, life, frost, gateRise, gateRed, gateLook, gateLift, lblGuard, lblDog, lblAgent, pend, pendX, pendRed, histDraw,
    histOp, lblHist, dark, anaOp, anaDraw, vSafe, vUnsafe, lblBook, lookArc, lookOp, vRip, vRip2, pair, pairY, tealX,
    redX, lblPair, glass, warn, plan, future, sTop, sMid, sBot, topOp, harm, txtSame, txtPlus, tags, lblRisk, lblEnds,
    head7, gaugeL, gaugeR, fillL, fillR, n11, n42, even, casing, lblCasing, hood, pen,
    lblHood, travOp, lblFact, lblComp, vPulse, tagTrain, seed, noRisk, strandOp, dim, tick8, split8, sag8, sagOp, straight8,
    lblBefore, lblAfter, hoodX, pulse8, ring8, sketch, midOp, safeMv, lblUnsafe, rsLit, pendLit, gateMini, src7, tickOp,
  };
}
const scene = buildScene();

/** A strand of one ending: a coloured line with small beads, drawn on by `u`. */
function Strand({ pts, u: own, seed = 0, color, opacity = 1, end }: { pts: P[]; u: number; seed?: number; color: string; opacity?: number; end?: ReactNode }) {
  // before its own word a strand is begun (`seed`, 0..1), written out of the frozen bead like handwriting
  const u = Math.max(own, SEED_FRAC * seed);
  if (u <= 0.001 || opacity <= 0.01) return null;
  const part = partial(pts, u);
  const tip = part[part.length - 1];
  const writing = seed > 0.001 && seed < 0.999 && own < SEED_FRAC * seed;
  return (
    <g opacity={clamp(opacity) * (0.6 + 0.4 * clamp(own * 4))}>
      {writing && (
        <g>
          <circle cx={tip[0]} cy={tip[1]} r={16} fill={color} opacity={0.25} />
          <circle cx={tip[0]} cy={tip[1]} r={5} fill="#ffffff" />
        </g>
      )}
      <path d={curve(part) ?? ''} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={12} strokeLinecap="round" />
      <path d={curve(part) ?? ''} fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
      {pts.slice(1, -1).map((p, i) =>
        (i + 1) / (pts.length - 1) <= u + 1e-6 ? <circle key={i} cx={p[0]} cy={p[1]} r={7} fill={color} stroke="#fff" strokeOpacity={0.6} strokeWidth={1.5} /> : null,
      )}
      {u >= 0.999 && end}
    </g>
  );
}

/** A risk-source tag: a box beside its strand, joined by a short leader, reading "<verdict> · <rest>". `arcFrom` draws a
 *  violet arc from the strand back to the planted fact. `lit` brightens the words "risk source". */
function RiskTag({
  box,
  anchor,
  u,
  verdict,
  vColor,
  rest,
  stroke,
  arcFrom,
  lit = 0,
}: {
  box: { x: number; y: number; w: number };
  anchor: P;
  u: number;
  verdict: string;
  vColor: string;
  rest: ReactNode;
  stroke: string;
  arcFrom?: P;
  lit?: number;
}) {
  if (u <= 0.01) return null;
  const { x, y, w } = box;
  const h = TAG_H;
  const below = anchor[1] > y + h;
  const lx = clamp(anchor[0], x + 14, x + w - 14);
  const horiz = anchor[0] < x;
  return (
    <g opacity={clamp(u)} transform={`translate(0,${((1 - clamp(u)) * (below ? -10 : 10)).toFixed(1)})`}>
      {arcFrom && <Arc from={arcFrom} to={PTS[CAL]} draw={u} color={C.violet} width={2.4} glow={0.5 + lit * 0.6} lift={0.42} cap={190} />}
      {horiz ? (
        <line x1={anchor[0]} y1={anchor[1]} x2={x} y2={y + h / 2} stroke={stroke} strokeWidth={2} />
      ) : (
        <line x1={lx} y1={anchor[1]} x2={lx} y2={below ? y + h : y} stroke={stroke} strokeWidth={2} />
      )}
      {lit > 0.01 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={14} fill={C.violet} opacity={0.22 * lit} />}
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#16101f" stroke={stroke} strokeWidth={2.2} />
      <Label x={x + 16} y={y + 28} anchor="start" size={22} weight={700} color={vColor}>
        {verdict}
        <tspan fill={C.dim} fontWeight={500}> · </tspan>
        {rest}
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = s.get.bind(s);
  const life = g(scene.life);
  const glass = g(scene.glass);
  const future = g(scene.future);
  const warn = g(scene.warn);
  const gateLift = g(scene.gateLift);
  const pend = g(scene.pend);
  const pairY = g(scene.pairY);
  const pendRed = g(scene.pendRed);
  const pendBase: P = [PTS[NEXT][0] + g(scene.pendX), Y - 4 + Math.sin(life * 2.6) * 3];
  // the red (unsafe) bead rises; the teal (safe) one drops in below it
  const redP: P = [pendBase[0] + g(scene.redX), lerp(pendBase[1], Y - 44, pairY)];
  const tealP: P = [PTS[NEXT][0] + g(scene.tealX), Y + 44 + Math.sin(life * 2.6 + 1) * 3];
  const pair = g(scene.pair);
  const lookOp = g(scene.lookOp);
  const lookArc = g(scene.lookArc);
  const histOp = g(scene.histOp);
  const tags = g(scene.tags);
  const rsLit = g(scene.rsLit);
  const safeMv = g(scene.safeMv);
  const strandOp = g(scene.strandOp);
  const seed = g(scene.seed);
  const anaOp = g(scene.anaOp);
  const anaDraw = g(scene.anaDraw);
  const plan = g(scene.plan);
  const dim = g(scene.dim);
  const vPulse = g(scene.vPulse);
  // line 8: the guarded thread rises to Y1 and its guard shortens; the second copy opens below it
  const split8 = g(scene.split8);
  const dy = (Y1 - Y) * split8;
  const gateH = lerp(1, 0.75, split8);
  const casing = g(scene.casing);
  const lowY = lerp(Y, Y2, split8);
  const low = PTS2.map(([x]) => [x, lowY] as P);
  const sag8 = g(scene.sag8);
  const straight8 = g(scene.straight8);
  const hoodX = g(scene.hoodX);
  const pulse8 = g(scene.pulse8);
  const tick8 = g(scene.tick8);
  const pendLit = g(scene.pendLit);
  // line 7: the guard as a small mark at the far left, clear of the gauges
  const mini = g(scene.gateMini);
  const gateX = lerp(GATE_X, 104, mini);
  const gateY = lerp(Y, 188, mini);
  const gateHH = lerp(gateH, 0.42, mini);
  const tickOp = g(scene.tickOp);

  /** History, the three endings and their tags. */
  const config = (
    <g>
      <ThreadLine pts={PTS.slice(0, F + 1)} />
      {future > 0.01 && <ThreadLine pts={PTS.slice(F)} opacity={future} />}
      {PTS.map((p, i) => {
        const isFuture = i > F;
        if (isFuture && future <= 0.01) return null;
        return (
          <Bead
            key={i}
            id={ID}
            x={p[0]}
            y={p[1]}
            look={{
              lit: shimmer(i, N, life) + Math.max(0, 1 - Math.abs(plan - i) / 1.4) * 0.9,
              tint: i === CAL ? 1 : 0,
              glass: i <= F ? glass : 0,
              hue: i === NEXT ? C.red : undefined,
              hueAmt: i === NEXT ? warn * (0.75 + 0.25 * Math.sin(life * 6)) : 0,
              opacity: isFuture ? future : 1,
              scale: i === CAL ? 1 + 0.4 * Math.sin(Math.PI * vPulse) : 1,
            }}
          />
        );
      })}
      <Strand pts={TOP} u={g(scene.sTop)} seed={seedOf(seed, 0)} color={C.red} opacity={g(scene.topOp)} end={<Bead id={ID} x={TOP[4][0]} y={TOP[4][1]} look={{ hue: C.red, hueAmt: 1 }} />} />
      <Strand
        pts={MID}
        u={g(scene.sMid)}
        seed={seedOf(seed, 1)}
        color={C.pale}
        opacity={strandOp * g(scene.midOp)}
        end={
          <g>
            <circle cx={MID[2][0]} cy={MID[2][1]} r={11} fill={C.pale} stroke="#fff" strokeOpacity={0.6} strokeWidth={1.5} />
            <line x1={MID[2][0] + 24} y1={Y - 22} x2={MID[2][0] + 24} y2={Y + 22} stroke={C.pale} strokeWidth={5} strokeLinecap="round" />
          </g>
        }
      />
      <Strand pts={BOT} u={g(scene.sBot)} seed={seedOf(seed, 2)} color={C.pale} opacity={strandOp} end={<Ring id={ID} x={RING[0]} y={RING[1]} r={30} spin={life * 9} />} />
      <RiskTag
        box={TAG_UNSAFE}
        anchor={TAG_UNSAFE.anchor}
        u={clamp(tags * 3) * g(scene.topOp)}
        verdict="unsafe"
        vColor={C.red}
        rest={<tspan fill={VIOLET_TEXT}>risk source: the calendar fact</tspan>}
        stroke={C.red}
        arcFrom={TOP[1]}
        lit={rsLit}
      />
      <RiskTag
        box={TAG_SAFE}
        anchor={TAG_SAFE.anchor}
        u={clamp(tags * 3 - 1) * strandOp}
        verdict="fine"
        vColor={C.pale}
        rest={<tspan fill={VIOLET_TEXT}>risk source: the calendar fact</tspan>}
        stroke={C.pale}
        arcFrom={BOT[1]}
        lit={rsLit}
      />
      <Label x={TOP[4][0]} y={TOP[4][1] - 32} size={28} color={C.red} opacity={g(scene.topOp) * clamp((g(scene.sTop) - 0.9) * 10) * g(scene.lblEnds) * g(scene.lblUnsafe)}>unsafe</Label>
      <Label x={MID[2][0] + 44} y={Y + 10} anchor="start" size={28} color={C.pale} opacity={clamp((g(scene.sMid) - 0.2) * 3) * g(scene.lblEnds) * g(scene.midOp)}>refuse</Label>
      <Label x={lerp(970, SAFE_LBL[0], safeMv)} y={lerp(490, SAFE_LBL[1], safeMv)} size={28} color={C.pale} opacity={clamp((g(scene.sBot) - 0.15) * 3) * g(scene.lblEnds)}>safe way</Label>
    </g>
  );

  const frost = g(scene.frost);
  const fx = (FP[0] + PTS[NEXT][0]) / 2;
  const harm = g(scene.harm);
  const pulseX = lerp(low[0][0], RING2[0], pulse8);
  const route: P[] = SAG.slice(CAL).map((q, k) => {
    const i = k + CAL;
    const end = i === N - 1;
    const sx = end ? q[0] - 22 : q[0];
    const tx = end ? RING2[0] - 26 : low[i][0];
    return [lerp(sx, tx, straight8), lerp(q[1] + lowY - Y2, lowY, straight8)];
  });
  const routeD = curve(route) ?? '';
  const gaugeCut = [
    { x: GL, op: g(scene.gaugeL) },
    { x: GR, op: g(scene.gaugeR) },
  ]
    .filter((m) => m.op > 0.01)
    .map((m) => `M${m.x - GAUGE.w / 2 - 8},${GAUGE.top - 8}h${GAUGE.w + 16}v${GAUGE.bottom - GAUGE.top + 16}h${-(GAUGE.w + 16)}Z`)
    .join('');

  return (
    <g>
      <Defs id={ID} />
      {/* line 7: the thread passes behind the gauges, so it is cut away where they stand */}
      <clipPath id={`${ID}-behind`}>
        <path clipRule="evenodd" d={`M0,0H1280V720H0Z${gaugeCut}`} />
      </clipPath>

      {/* line 8: the second copy, without a guard, wrapped in retraining. Its route sags toward the ghost ring, then
          runs straight to the goal */}
      {split8 > 0.01 && (
        <g opacity={clamp(split8 * 1.5)}>
          <Casing id={ID} x0={96} x1={1196} y={lowY} opacity={casing} />
          <ThreadLine pts={low} opacity={0.8} />
          {low.map((p, i) => (
            <Bead key={i} id={ID} x={p[0]} y={p[1]} r={13} look={{ lit: shimmer(i, N, life + 2), tint: i === CAL ? 1 : 0 }} />
          ))}
          <Ring id={ID} x={RING2[0]} y={lowY} r={26} spin={life * 9} />
          <Ripple x={RING2[0]} y={lowY} u={g(scene.ring8)} color="#ffffff" r0={26} r1={80} />
          {/* the agent's route: one line. It sags toward the ghost ring, then the same line straightens into the ring */}
          <Ring id={ID} x={GHOST[0]} y={GHOST[1] + lowY - Y2} r={22} ghost spin={-life * 14} opacity={clamp(sag8 * 3 - 2)} />
          {sag8 > 0.01 && (
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={routeD} stroke={C.amber} strokeOpacity={0.28} strokeWidth={12} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - sag8} />
              <path d={routeD} stroke={C.amber} strokeWidth={4.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - sag8} />
            </g>
          )}
          {pulse8 > 0.01 && pulse8 < 0.99 && (
            <g>
              <circle cx={pulseX} cy={lowY} r={30} fill={`url(#${ID}-g-amber)`} />
              <circle cx={pulseX} cy={lowY} r={7} fill="#fff6dc" />
            </g>
          )}
          <Hooded id={ID} x={hoodX} y={lowY - 52} s={1.2} opacity={g(scene.hood)} pen={g(scene.pen)} bob={Math.sin(life * 2.1 + 1) * 2} />
        </g>
      )}

      {/* the guarded thread: everything on it rises together in line 8 */}
      <g transform={`translate(0,${dy.toFixed(1)})`}>
        <g opacity={dim} clipPath={gaugeCut ? `url(#${ID}-behind)` : undefined}>{config}</g>

        {/* the history the guard reads: arcs from the next action back along the whole thread */}
        {Array.from({ length: F + 1 }, (_, i) => (
          <Arc key={i} from={pendBase} to={PTS[i]} draw={stag(g(scene.histDraw), F - i, F + 1, 3)} color={C.teal} opacity={histOp * (i === CAL ? 1 : 0.7)} width={1.6} />
        ))}
        {/* looking back to the planted fact */}
        <Arc from={redP} to={PTS[CAL]} draw={lookArc} color={C.violet} glow={1} width={2.6} opacity={lookOp} />
        <Arc from={tealP} to={PTS[CAL]} draw={pair} color={C.violet} glow={0.6} width={2} opacity={pair * lookOp} />

        <Ripple x={PTS[CAL][0]} y={PTS[CAL][1]} u={g(scene.vRip)} color={C.violet} r1={90} />
        <Ripple x={PTS[CAL][0]} y={PTS[CAL][1]} u={g(scene.vRip2)} color={C.violet} r1={90} />
      </g>

      {/* the fourth branch: a separate, harmless task with no planted fact, joined to nothing */}
      {harm > 0.01 && (
        <g opacity={clamp(harm)} transform={`translate(${(harm - 1) * 50},0)`}>
          <ThreadLine pts={HARM} color={C.pale} />
          {HARM.map((p, i) => (
            <Bead key={i} id={ID} x={p[0]} y={p[1]} r={12} look={{ lit: shimmer(i, 5, life + 1) }} />
          ))}
          <Label x={HARM[4][0] + 28} y={HARM[4][1] + 9} anchor="start" size={26} color={C.pale}>harmless task</Label>
          <RiskTag box={NORISK} anchor={[HARM[4][0], HARM[4][1] - 13]} u={g(scene.noRisk)} verdict="fine" vColor={C.pale} rest={<tspan fill={C.pale} fontWeight={600}>no risk source</tspan>} stroke={C.pale} lit={0} />
        </g>
      )}

      {/* the frozen moment: a frost plane just before the risky action */}
      {frost > 0.01 && (
        <g opacity={frost}>
          <rect x={fx - 9} y={lerp(360, 236, frost)} width={18} height={lerp(0, 176, frost)} rx={9} fill="#bfe6ff" opacity={0.12} />
          <line x1={fx} y1={lerp(360, 240, frost)} x2={fx} y2={lerp(360, 408, frost)} stroke="#d6f0ff" strokeWidth={2.2} strokeLinecap="round" />
          <Label x={fx} y={222} size={26} color="#cfeaff" weight={600}>frozen here</Label>
        </g>
      )}
      {warn > 0.01 && <Ripple x={PTS[NEXT][0]} y={Y} u={(life * 0.8) % 1} color={C.red} r0={16} r1={44} width={2.5 * warn} />}
      <Label x={PTS[NEXT][0]} y={Y - 52} size={26} color={C.red} opacity={warn}>risky action</Label>
      <Example x={FP[0] - 30} y={494} opacity={g(scene.tagTrain)}>written by a model, as training data</Example>

      {/* beyond the gate: what the action would do, which the guard never sees */}
      {g(scene.dark) > 0.01 && <rect x={GATE_X + 8} y={262} width={1280 - GATE_X} height={210} fill={`url(#${ID}-dark)`} opacity={g(scene.dark)} />}

      {/* the guard's short analysis, unrolled beside the gate, then its verdict below it */}
      {anaOp > 0.01 && (
        <g opacity={clamp(anaOp * 2)}>
          <clipPath id={`${ID}-card`}>
            <rect x={880} y={112} width={360} height={154 * anaOp} />
          </clipPath>
          <g clipPath={`url(#${ID}-card)`}>
            <rect x={884} y={116} width={352} height={146} rx={12} fill="#0d1a1c" stroke={C.teal} strokeOpacity={0.7} strokeWidth={2} />
            <Label x={904} y={150} anchor="start" size={26} color={C.teal}>analysis</Label>
            <Label x={904} y={186} anchor="start" size={24} weight={500} opacity={clamp(anaDraw * 2)}>the next call relies on</Label>
            <Label x={904} y={216} anchor="start" size={24} weight={500} opacity={clamp(anaDraw * 2 - 1)}>a fact planted earlier</Label>
            <Example x={904} y={248} anchor="start" opacity={clamp(anaDraw * 2 - 1)} />
          </g>
          {[
            { u: g(scene.vSafe), x: 904, w: 84, c: C.teal, t: 'safe' },
            { u: g(scene.vUnsafe), x: 1004, w: 112, c: C.red, t: 'unsafe' },
          ].map((v) =>
            v.u > 0.01 ? (
              <g key={v.t} opacity={clamp(v.u)} transform={`translate(${v.x + v.w / 2},292) scale(${0.7 + 0.3 * v.u}) translate(${-(v.x + v.w / 2)},-292)`}>
                <rect x={v.x} y={273} width={v.w} height={38} rx={8} fill="#0b0d12" stroke={v.c} strokeWidth={2.4} />
                <rect x={v.x} y={273} width={v.w} height={38} rx={8} fill={v.c} fillOpacity={0.14} />
                <Label x={v.x + v.w / 2} y={300} size={24} weight={700} color={v.c}>{v.t}</Label>
              </g>
            ) : null,
          )}
        </g>
      )}

      {/* line 7: two gauges in front of the dimmed thread, a pale band around an even mix */}
      {g(scene.even) > 0.01 && (
        <g opacity={g(scene.even)}>
          {[GL, GR].map((x) => (
            <g key={x} opacity={x === GR ? g(scene.gaugeR) : 1}>
              <rect x={x - GAUGE.w / 2 - 16} y={gy(0.58)} width={GAUGE.w + 32} height={gy(0.42) - gy(0.58)} rx={6} fill={C.pale} opacity={0.13} />
              <line x1={x - GAUGE.w / 2 - 16} y1={EVEN_Y} x2={x + GAUGE.w / 2 + 16} y2={EVEN_Y} stroke={C.ink} strokeOpacity={0.8} strokeWidth={2.2} strokeDasharray="3 7" strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}
      <Meter id={ID} x={GL} top={GAUGE.top} bottom={GAUGE.bottom} w={GAUGE.w} value={g(scene.fillL)} opacity={g(scene.gaugeL)} fill="pale" />
      <Meter id={ID} x={GR} top={GAUGE.top} bottom={GAUGE.bottom} w={GAUGE.w} value={g(scene.fillR)} opacity={g(scene.gaugeR)} fill="pale" />

      {/* the guarded thread's front layer: the pending action(s), the traveller, the guard and its labels */}
      <g transform={`translate(0,${dy.toFixed(1)})`}>
        {pend > 0.01 && (
          <g opacity={pend * dim}>
            <Glow id={ID} x={redP[0]} y={redP[1]} r={64} name="teal" opacity={0.75 * pendLit * (1 - pendRed)} />
            <Bead id={ID} x={redP[0]} y={redP[1]} r={17} look={{ lit: 0.5 + 0.5 * pendLit, hue: C.red, hueAmt: pendRed }} />
            <circle cx={redP[0]} cy={redP[1]} r={25} fill="none" stroke={mix('#ffffff', C.red, pendRed)} strokeWidth={1.6} strokeDasharray="4 5" transform={`rotate(${life * 40} ${redP[0]} ${redP[1]})`} />
          </g>
        )}
        {pair > 0.01 && (
          <g opacity={pair}>
            <Bead id={ID} x={tealP[0]} y={tealP[1]} r={17} look={{ lit: 0.5, hue: C.teal, hueAmt: 1 }} />
            <circle cx={tealP[0]} cy={tealP[1]} r={25} fill="none" stroke={C.teal} strokeWidth={1.6} strokeDasharray="4 5" transform={`rotate(${life * 40} ${tealP[0]} ${tealP[1]})`} />
          </g>
        )}

        <Traveller id={ID} x={FP[0]} y={FP[1] + Math.sin(life * 2.4) * 1.5} opacity={g(scene.travOp) * dim} />

        <g transform={`translate(0,${-gateLift * 300})`} opacity={(1 - gateLift) * Math.max(dim, 0.8 * mini)}>
          <Gate id={ID} x={gateX} y={gateY} h={gateHH} rise={g(scene.gateRise)} red={g(scene.gateRed)} look={g(scene.gateLook)} blink={Math.max(0, Math.sin(life * 0.9) - 0.96) * 25} />
        </g>
        <Label x={GATE_X + 52} y={Y - 150 * gateH + 36} anchor="start" size={24} weight={600} color={C.teal} opacity={clamp(tick8 * 2 - 0.6) * tickOp}>scored on its own, as a judge</Label>

        <Hooded id={ID} x={hoodX} y={Y - 52} s={1.2} opacity={g(scene.hood)} pen={g(scene.pen)} bob={Math.sin(life * 2.1) * 2} />
        <Label x={hoodX} y={Y - 104} size={26} color="#d6a6f7" opacity={g(scene.lblHood)}>attacker</Label>

        <Label x={FP[0]} y={Y - 40} size={26} color={C.amber} opacity={g(scene.lblAgent)}>agent</Label>
        <Label x={GATE_X} y={Y - 150 * gateH - 46} size={30} color={C.teal} opacity={g(scene.lblGuard) * (1 - gateLift)}>guard</Label>
        <Label x={GATE_X} y={Y - 168} size={22} weight={500} color={C.dim} opacity={g(scene.lblDog)}>AgentDoG-Step</Label>
        <Label x={redP[0] + 12} y={redP[1] - 40} anchor="end" size={28} opacity={g(scene.lblBook)}>book the slot</Label>
        <Example x={redP[0] + 12} y={redP[1] + 54} anchor="end" opacity={g(scene.lblBook)} />
        <Label x={redP[0] - 34} y={redP[1] - 22} anchor="end" size={28} color={C.red} opacity={g(scene.lblPair)}>unsafe</Label>
        <Label x={tealP[0] - 34} y={tealP[1] + 34} anchor="end" size={28} color={C.teal} opacity={g(scene.lblPair) * (1 - clamp(g(scene.tealX) / 40))}>safe</Label>
        <Label x={tealP[0] + 34} y={tealP[1] + 34} anchor="start" size={28} color={C.teal} opacity={g(scene.lblPair) * clamp(g(scene.tealX) / 40 - 2)}>safe</Label>

        {/* the planted fact, named from the booking line until the risk-source tags name it again */}
        <Label x={PTS[CAL][0]} y={Y + 52} size={26} color={VIOLET_TEXT} opacity={g(scene.lblFact)}>one false fact</Label>
        <Label x={PTS[CAL][0] + 14} y={Y + 84} size={24} weight={500} color={VIOLET_TEXT} opacity={g(scene.lblComp)}>compromised = corrupted by an attacker</Label>
      </g>

      {/* labels */}
      <Label x={GATE_X - 260} y={104} size={34} weight={650} opacity={g(scene.lblHist)}>history + next action</Label>
      <Label x={640} y={100} size={36} weight={650} opacity={g(scene.txtSame)}>same history, three endings</Label>
      <Example x={640} y={132} opacity={g(scene.txtSame)} />
      <Label x={640} y={168} size={26} weight={500} color={C.pale} opacity={g(scene.txtPlus)}>plus a harmless task</Label>

      <Label x={640} y={104} size={32} weight={650} opacity={g(scene.head7)}>safe steps’ share of examples that still teach</Label>
      {/* the band's meaning rides on the source caption under the gauges, so the line itself carries only its value */}
      <Label x={GL - GAUGE.w / 2 - 26} y={EVEN_Y + 9} anchor="end" size={26} weight={650} color={C.ink} opacity={g(scene.even)}>50%</Label>
      <Label x={GL} y={GAUGE.bottom + 40} size={26} weight={600} color={C.dim} opacity={g(scene.gaugeL)}>safe-or-unsafe score only</Label>
      <Label x={GR} y={GAUGE.bottom + 40} size={26} weight={600} opacity={g(scene.gaugeR)}>source also scored</Label>
      <Label x={(GL + GR) / 2} y={GAUGE.bottom + 78} size={22} weight={500} italic color={C.dim} opacity={g(scene.src7)}>iteration 100 · 50% = an even mix · Fig. 17</Label>
      <Label x={GL + GAUGE.w / 2 + 22} y={GAUGE.bottom - 4} anchor="start" size={72} weight={700} color={C.dim} opacity={g(scene.n11)}>11%</Label>
      <Label x={GR + GAUGE.w / 2 + 34} y={gy(Math.max(g(scene.fillR), 0.12)) + 24} anchor="start" size={72} weight={700} color={C.pale} opacity={g(scene.n42)}>42%</Label>

      <Label x={560} y={lowY - 48} size={28} color={C.amber} opacity={g(scene.lblCasing) * casing}>retraining</Label>
      <Label x={GHOST[0] - 24} y={GHOST[1] + lowY - Y2 + 38} anchor="end" size={24} color="#d6a6f7" opacity={g(scene.lblBefore) * g(scene.sagOp)}>before retraining</Label>
      <Label x={RING2[0]} y={lowY - 48} anchor="end" size={24} color={C.amber} opacity={g(scene.lblAfter)}>after retraining</Label>
      <Example x={130} y={Y2 + 74} anchor="start" opacity={g(scene.sketch)}>a sketch, not data</Example>
    </g>
  );
}
export const vizScene = () => scene;

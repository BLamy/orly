// Holes That Follow, chapter 4: the proposed test. A size dial beside the flange: change it, run it again, look, and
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
  ELEV,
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
const COMPARE: Frame = { cx: 720, cy: 392, s: 8.2 };
const REF_CY = 165;
const PAIR = { cx: 640, top: 182, bot: 404, s: 7.2 };
/** the close: the rule and fixed flanges side by side at 40 mm */
const CLOSE = { l: 330, r: 950, y: 340, s: 6.6 };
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
  const w1 = tl.channel('w1', 0);
  const w2 = tl.channel('w2', 0);
  const w3 = tl.channel('w3', 0);
  const dial = tl.channel('dial', 0);
  const lit = tl.channel('lit', 0);
  const intent = tl.channel('intent', 0);
  const holeGlow = tl.channel('holeGlow', 0);
  const dims = tl.channel('dims', 0);
  const secret = tl.channel('secret', 0);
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
  const byAuthors = tl.channel('byAuthors', 0);
  const sameQ = tl.channel('sameQ', 0);
  const photo = tl.channel('photo', 0);
  const marked = tl.channel('marked', 1);
  const noParams = tl.channel('noParams', 0);
  // the answer
  const pair = tl.channel('pair', 0);
  const pairL = tl.channel('pairL', 40);
  const pSweep = tl.channel('pSweep', 0);
  const pRings = tl.channel('pRings', 0);
  const pCut = tl.channel('pCut', 0);
  const pCross = tl.channel('pCross', 0);
  const inset = tl.channel('inset', 0);
  // the close
  const close = tl.channel('close', 0);
  const words = tl.channel('words', 0);
  const meter = tl.channel('meter', 0);
  const q = tl.channel('q', 0);

  // 0 · the authors, named; change it, run it again, look
  tl.tween(paper, 1, { at: voice.on(0, 'authors') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(paper, 0, { at: voice.on(0, 'change') - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(part, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(dial, 1, { at: 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(w1, 1, { at: voice.on(0, 'change') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(L, 64, { at: voice.on(0, 'change') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(w2, 1, { at: voice.on(0, 'run') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(sweep, 1, { at: voice.on(0, 'run') - 0.05, dur: 1.1, ease: ease.linear });
  tl.tween(w3, 1, { at: voice.on(0, 'look') - 0.05, dur: 0.4, ease: ease.enter });

  // 1 · write the intent down: holes at L/4
  const t1 = voice.at(1);
  for (const w of [w1, w2, w3]) tl.tween(w, 0, { at: t1 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(L, 40, { at: t1, dur: 1.1, ease: ease.move });
  tl.tween(intent, 1, { at: voice.on(1, 'intent') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(holeGlow, 1, { at: voice.on(1, 'mounting') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dims, 1, { at: voice.on(1, 'quarter') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(holeGlow, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.enter });

  // 2 · name the one number that may change; keep one change hidden from the model
  tl.tween(lit, 1, { at: voice.on(2, 'one number') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(secret, 1, { at: voice.on(2, 'hidden') - 0.1, dur: 0.6, ease: ease.enter });

  // 3 · change that number and run it again; compare with a reference: did the holes move as asked (only now the green
  //     rings and "held"), and did anything else shift?
  const t3 = voice.at(3);
  tl.tween(open, 1, { at: t3, dur: 0.5, ease: ease.move });
  tl.tween(secret, 0, { at: voice.on(3, 'change') + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(L, 64, { at: voice.on(3, 'change') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(sweep2, 1, { at: voice.on(3, 'run') - 0.05, dur: 1.1, ease: ease.linear });
  tl.tween(intent, 0, { at: voice.on(3, 'Compare') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(dims, 0, { at: voice.on(3, 'Compare') - 0.2, dur: 0.5, ease: ease.enter });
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
  tl.tween(frame, HOME, { at: t4 - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(L, 40, { at: t4 - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(amber, 1, { at: t4, dur: 0.6, ease: ease.enter });
  tl.tween(grey, 1, { at: voice.on(4, 'no number') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(link, 0, { at: voice.on(4, 'no number') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(grey, 0, { at: voice.on(4, 'or') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(link, 1, { at: voice.on(4, 'or') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(L, 64, { at: voice.on(4, 'or') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(cut, 1, { at: voice.on(4, 'breaks') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cross, 1, { at: voice.on(4, 'fails') - 0.1, dur: 0.5, ease: ease.pop });

  // 5 · few benchmarks do this: the wall comes in on "Few benchmarks"; of 71, only one rebuilds, and only partly
  const tFew = voice.on(5, 'Few');
  tl.tween(part, 0, { at: tFew - 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(dial, 0, { at: tFew - 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(cross, 0, { at: tFew - 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(tilesOp, 1, { at: tFew - 0.15, dur: 0.3, ease: ease.enter });
  tl.tween(tiles, 1, { at: tFew - 0.15, dur: 1.3, ease: ease.linear });
  tl.tween(lBench, 1, { at: voice.on(5, 'benchmarks') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(big71, 1, { at: voice.on(5, 'seventy-one') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(one, 1, { at: voice.on(5, 'only one') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(partly, 1, { at: voice.on(5, 'partly') - 0.1, dur: 0.5, ease: ease.enter });

  // 6 · two limits: the checklist card arrives tagged "a proposal"; on "labeled" its ticks and crosses are written in,
  //     by the authors; on "second person" a second checklist with some marks in other places, and "same labels?"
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
  tl.tween(byAuthors, 1, { at: tLabeled + 0.3, dur: 0.5, ease: ease.enter });
  const tSecond = voice.on(6, 'second person');
  tl.tween(page2, 1, { at: tSecond - 0.15, dur: 0.7, ease: ease.move });
  tl.tween(sameQ, 1, { at: tSecond + 0.5, dur: 0.5, ease: ease.pop });

  // 7 · a part read from a photo has no named parameters
  const t7 = voice.at(7);
  tl.tween(page, 2, { at: t7 - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(page2, 2, { at: t7 - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(proposal, 0, { at: t7 - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(sameQ, 0, { at: t7 - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(photo, 1, { at: voice.on(7, 'photo') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(marked, 0, { at: voice.on(7, 'no named') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(noParams, 1, { at: voice.on(7, 'no named') + 0.1, dur: 0.5, ease: ease.enter });

  // 8 · the proposed test, for a part with named parameters: the rule and the fixed flange, uncaptioned; change the
  //     design, run it again, see what holds; on "looked identical" an inset shows them at 40 mm, identical; on
  //     "resize" it slides away, leaving the 64 mm pair
  const tAns = voice.on(8, 'The survey');
  tl.tween(photo, 2, { at: tAns - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(noParams, 0, { at: tAns - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(marked, 1, { at: tAns + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(pair, 1, { at: tAns, dur: 0.9, ease: ease.move });
  const tChange = voice.on(8, 'change');
  tl.tween(pairL, 64, { at: tChange - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(pSweep, 1, { at: voice.on(8, 'run') - 0.05, dur: 1.1, ease: ease.linear });
  const tHolds = voice.on(8, 'what holds');
  tl.tween(pRings, 1, { at: tHolds - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(pCut, 1, { at: tHolds - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pCross, 1, { at: tHolds + 0.2, dur: 0.5, ease: ease.pop });
  tl.tween(inset, 1, { at: voice.on(8, 'looked identical') - 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(inset, 2, { at: voice.on(8, 'resize') + 0.3, dur: 0.7, ease: ease.move });

  // 9 · the two flanges side by side at 40 mm, rule and fixed, alike; looks right is not coded right; each scores
  //     1.000, and on "can't tell you" a question mark between them stays to the end
  const t9 = voice.at(9);
  tl.tween(close, 1, { at: t9 - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(pairL, 40, { at: t9 - 0.2, dur: 1.1, ease: ease.move });
  for (const c of [pRings, pCut, pCross]) tl.tween(c, 0, { at: t9 - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(dial, 0, { at: t9 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(words, 1, { at: voice.on(9, 'coded right') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(meter, 1, { at: voice.on(9, 'perfect') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(q, 1, { at: voice.on(9, "can't tell you") - 0.05, dur: 0.5, ease: ease.pop });

  return {
    tl, D, life, frame, paper, part, L, amber, sweep, sweep2, rings, lHeld, w1, w2, w3, dial, lit, intent, holeGlow, dims,
    secret, open, ref, align, ribsOk, grey, link, cut, cross, tiles, tilesOp, lBench, big71, one, partly, proposal, page,
    page2, marks, byAuthors, sameQ, photo, marked, noParams, pair, pairL, pSweep, pRings, pCut, pCross, inset, close, words,
    meter, q,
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

function Envelope({ x, y, open }: { x: number; y: number; open: number }) {
  const flapY = lerp(0, -52, open);
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-46} y={-30} width={92} height={60} rx={5} fill="#e9eef3" stroke="#9fb0c0" strokeWidth={1.5} />
      <path d={`M-46,-30 L0,${flapY + 6} L46,-30`} fill={open > 0.5 ? '#cfd8e1' : 'none'} stroke="#7d8e9f" strokeWidth={1.8} />
      <path d="M-24,12 L24,12 M-16,4 L-24,12 L-16,20 M16,4 L24,12 L16,20" fill="none" stroke={RULE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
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
function Rings({ view, holes, u }: { view: View; holes: number[]; u: number }) {
  if (u <= 0.001) return null;
  const { P } = camera(view);
  return (
    <g>
      {holes.map((hx, i) => {
        const d = pathD(ring(hx, T, R + 1.7, 56).map((p) => P(p)));
        return (
          <g key={i}>
            <path d={d} fill="none" stroke={GOOD} strokeOpacity={0.25} strokeWidth={12} pathLength={1} strokeDasharray={`${u} 1`} />
            <path d={d} fill="none" stroke={GOOD} strokeWidth={4} pathLength={1} strokeDasharray={`${u} 1`} strokeLinecap="round" />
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
  const pv: View = { cx: photoX, cy: photoY - 6, s: 9.2, yaw: 0.0, elev: ELEV };

  const page = s.get(S.page);
  const page2 = s.get(S.page2);
  const slideIn = (k: number, x: number) => (k <= 1 ? lerp(1400, x, k) : lerp(x, 1480, k - 1));
  const slideOp = (k: number) => (k <= 1 ? clamp(k * 2) : clamp(2 - k));
  const cardAX = slideIn(page, CARD_A.x);
  const cardBX = slideIn(page2, CARD_B.x);

  const words = [s.get(S.w1), s.get(S.w2), s.get(S.w3)];
  const intent = s.get(S.intent);
  const secret = s.get(S.secret);
  const front = cam.P([0, W / 2, 0]);

  // the answer: the two flanges, then the one that holds
  const close = s.get(S.close);
  const pairL = s.get(S.pairL);
  const vTop: View = {
    cx: lerp(PAIR.cx, CLOSE.l, close), cy: lerp(PAIR.top, CLOSE.y, close), s: lerp(PAIR.s, CLOSE.s, close), yaw, elev: PLAN,
  };
  const vBot: View = {
    cx: lerp(PAIR.cx, CLOSE.r, close), cy: lerp(PAIR.bot, CLOSE.y, close), s: lerp(PAIR.s, CLOSE.s, close), yaw, elev: PLAN,
  };
  const topL = pairL;
  const topLeft = camera(vTop).P([-topL / 2, 0, T]);
  const topRight = camera(vTop).P([topL / 2, 0, T]);
  const botLeft = camera(vBot).P([-pairL / 2, 0, T]);
  const botRight = camera(vBot).P([pairL / 2, 0, T]);
  const topCorner = camera(vTop).P([-topL / 2, -W / 2, T]);
  const botCorner = camera(vBot).P([-pairL / 2, -W / 2, T]);
  const botOp = pair;
  const inset = s.get(S.inset);
  const insetIn = Math.min(1, inset);
  const insetOut = clamp(inset - 1);
  // fully inside the frame: 230 px wide, its right edge 40 px from the stage's
  const insetX = 1125 + insetOut * 240;
  const insetOp = insetIn * (1 - insetOut);
  const pCross = s.get(S.pCross);
  const linkTargets: Pt[] = pair > 0.5 ? [topLeft, botLeft] : [leftEnd];
  const dialL = pair > 0.5 ? pairL : L;

  return (
    <g>
      <defs>
        <FlangeDefs id={ID} />
        <clipPath id={`${ID}-photo`}>
          <rect x={photoX - 250} y={photoY - 150} width={500} height={300} />
        </clipPath>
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
          <Flange id={ID} view={view} L={L} holes={holes} ribs={ribs} cut={s.get(S.cut)} rim={s.get(S.holeGlow)} rimColor={INK} />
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
          <Cross x={fr.cx} y={fr.cy} k={s.get(S.cross)} />
          <Txt x={fr.cx} y={fr.cy - 12 * fr.s - 44} size={44} color={BAD} weight={750} opacity={clamp(s.get(S.cross) * 2)}>fails</Txt>
        </g>
      )}

      {/* the intent, written down */}
      {intent > 0.001 && (
        <g opacity={intent * partOp} transform={`translate(0,${(1 - intent) * 30})`}>
          <rect x={front[0] - 120} y={front[1] + 14} width={240} height={52} rx={10} fill="#0e1620" stroke={RULE} strokeOpacity={0.7} strokeWidth={1.5} />
          <Txt x={front[0]} y={front[1] + 41} size={30} color={INK} weight={650}>holes at L/4</Txt>
        </g>
      )}

      {/* the answer: rule above, fixed below */}
      {pair > 0.001 && (
        <g opacity={pair}>
          <Pool id={ID} x={(vTop.cx + vBot.cx) / 2} y={(vTop.cy + vBot.cy) / 2} rx={topL * vTop.s * 1.1 + 230 * close} ry={300} />
          <Flange id={ID} view={vTop} L={topL} holes={ruleHoles(topL)} ribs={ribsFor(topL)} />
          <Sweep id={ID} view={vTop} L={topL} u={s.get(S.pSweep)} />
          <Draft view={vTop} L={topL} holes={ruleHoles(topL)} color={RULE} width={1.8} opacity={0.85} />
          <Rings view={vTop} holes={ruleHoles(topL)} u={s.get(S.pRings)} />
          <Txt x={topCorner[0] + 4} y={topCorner[1] - 24} size={32} anchor="start" color={RULE} weight={700}>rule</Txt>
          <Txt x={topRight[0] + 26} y={topRight[1]} size={32} anchor="start" color={GOOD} weight={750} opacity={s.get(S.pRings) * (1 - close)}>held</Txt>
          {botOp > 0.001 && (
            <g>
              <Flange id={ID} view={vBot} L={pairL} holes={fixedHoles()} ribs={ribsFor(pairL)} cut={s.get(S.pCut)} />
              <Sweep id={ID} view={vBot} L={pairL} u={s.get(S.pSweep)} />
              <Draft view={vBot} L={pairL} holes={fixedHoles()} color={FIXED} width={1.8} opacity={0.85} />
              <Txt x={botCorner[0] + 4} y={botCorner[1] - 24} size={32} anchor="start" color={FIXED} weight={700}>fixed</Txt>
              <Cross x={vBot.cx} y={vBot.cy} k={pCross} size={70} />
              <Txt x={botRight[0] + 26} y={botRight[1]} size={36} anchor="start" color={BAD} weight={750} opacity={clamp(pCross * 2)}>fails</Txt>
            </g>
          )}
        </g>
      )}
      {insetOp > 0.001 && (
        <g opacity={insetOp} transform={`translate(${insetX},300) scale(${lerp(0.94, 1, insetIn)})`}>
          <rect x={-115} y={-165} width={230} height={330} rx={16} fill="#0b1118" fillOpacity={0.9} stroke={INK} strokeOpacity={0.55} strokeWidth={1.5} />
          <Txt x={0} y={-138} size={24} weight={700}>40 mm: identical</Txt>
          <Flange id={ID} view={{ cx: 0, cy: -60, s: 4.4, yaw: 0, elev: PLAN }} L={40} holes={ruleHoles(40)} ribs={ribsFor(40)} shadow={false} />
          <Draft view={{ cx: 0, cy: -60, s: 4.4, yaw: 0, elev: PLAN }} L={40} holes={ruleHoles(40)} color={RULE} width={1.6} />
          <Flange id={ID} view={{ cx: 0, cy: 94, s: 4.4, yaw: 0, elev: PLAN }} L={40} holes={fixedHoles()} ribs={ribsFor(40)} shadow={false} />
          <Draft view={{ cx: 0, cy: 94, s: 4.4, yaw: 0, elev: PLAN }} L={40} holes={fixedHoles()} color={FIXED} width={1.6} />
          <Txt x={0} y={18} size={36} weight={800}>=</Txt>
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
          <Dial id={ID} x={DIAL.x} y={DIAL.y} turn={lerp(0.42 + 0.1 * Math.sin(t * 1.4), turnFor(dialL), s.get(S.marked))} marked={s.get(S.marked)}
            lit={s.get(S.lit)} grey={grey} color={pair > 0.5 ? RULE : draftColor} label="length" />
          <Txt x={DIAL.x} y={DIAL.y - 110} size={28} color={INK} weight={650} opacity={s.get(S.noParams)}>no named</Txt>
          <Txt x={DIAL.x} y={DIAL.y - 78} size={28} color={INK} weight={650} opacity={s.get(S.noParams)}>parameters</Txt>
        </g>
      )}

      {/* change it. run it. look. */}
      {Math.max(...words) > 0.001 && <text x={640} y={74} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT} fontSize={42} fontWeight={700} fill={INK}
        stroke="rgba(6,9,14,0.8)" strokeWidth={6} paintOrder="stroke">
        <tspan opacity={words[0]}>Change it.</tspan>
        <tspan dx={14} opacity={words[1]}>Run it.</tspan>
        <tspan dx={14} opacity={words[2]}>Look.</tspan>
      </text>}

      {/* the hidden edit, out of the model's sight */}
      {secret > 0.001 && (
        <g opacity={secret}>
          <Eye x={500} y={84} />
          <Txt x={452} y={86} size={28} anchor="end" color={DIM} weight={600}>model</Txt>
          <path d="M592,50 L592,118" stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <Envelope x={680} y={84} open={s.get(S.open)} />
          <Txt x={742} y={86} size={28} anchor="start" weight={650}>hidden edit</Txt>
        </g>
      )}

      {/* the authors' checklist, tagged as a proposal; a second labeller's, which may not agree */}
      {slideOp(page) > 0.001 && (
        <g opacity={slideOp(page)}>
          <Checklist x={cardAX} y={CARD_A.y} marks={MARKS_A} u={s.get(S.marks)} />
          <Txt x={cardAX} y={CARD_A.y + CARD.h / 2 + 30} size={26} weight={650} opacity={s.get(S.byAuthors)}>by the authors</Txt>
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
      {s.get(S.sameQ) > 0.001 && (
        <g opacity={s.get(S.sameQ)}>
          <Txt x={(CARD_A.x + CARD_B.x) / 2} y={CARD_A.y - 20} size={64} weight={800}>?</Txt>
          <Txt x={(CARD_A.x + CARD_B.x) / 2} y={CARD_A.y + 40} size={24} weight={700}>same</Txt>
          <Txt x={(CARD_A.x + CARD_B.x) / 2} y={CARD_A.y + 68} size={24} weight={700}>labels?</Txt>
        </g>
      )}

      {/* the photo */}
      {photoIn > 0.001 && photoOut < 1 && (
        <g opacity={photoIn * (1 - photoOut)} transform={`rotate(${-3 + 1.2 * Math.sin(t * 0.5) + photoOut * 10},${photoX},${photoY})`}>
          <rect x={photoX - 266} y={photoY - 166} width={532} height={332} rx={4} fill="#f3f1ec" />
          <rect x={photoX - 250} y={photoY - 150} width={500} height={300} fill="#1d2630" />
          <g clipPath={`url(#${ID}-photo)`}>
            <Flange id={ID} view={pv} L={40} holes={ruleHoles(40)} ribs={ribsFor(40)} />
          </g>
          <Txt x={photoX - 230} y={photoY + 200} size={28} anchor="start" weight={650}>photo</Txt>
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
      <Txt x={640} y={84} size={60} weight={800} opacity={s.get(S.words)}>Looks right ≠ coded right</Txt>
      {/* each plate's meter stands beside it, toward the middle; one caption for both */}
      {[CLOSE.l + 200, CLOSE.r - 200].map((mx, i) => (
        <g key={i}>
          <Meter x={mx} y={240} h={200} v={1} opacity={s.get(S.meter)} />
          <Txt x={mx} y={206} size={38} weight={750} opacity={s.get(S.meter)}>1.000</Txt>
        </g>
      ))}
      <Txt x={(CLOSE.l + CLOSE.r) / 2} y={472} size={24} color={METER} weight={650} opacity={s.get(S.meter)}>overlap score</Txt>
      <Txt x={(CLOSE.l + CLOSE.r) / 2} y={CLOSE.y} size={84} weight={800} opacity={s.get(S.q)}>?</Txt>

      <PaperTag opacity={s.get(S.paper)} />
    </g>
  );
}

export const vizScene = () => scene;

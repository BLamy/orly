// Where They Look, chapter 1: a long reply scrolls in, the reader hunts down it, and one line in the middle turns out
// to be the one that mattered, with a tail of lines after it that mostly add nothing.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  Bracket,
  CARD,
  COL,
  CYAN,
  Card,
  Check,
  DIM,
  Eye,
  Ghost,
  Halo,
  INK,
  LEN,
  Label,
  Line,
  MARK_X,
  MUTED,
  Marker,
  Motes,
  N,
  REPLY,
  SHEET,
  SHEET_C,
  Sheet,
  Thread,
  bar,
  cardH,
  clamp,
  lerp,
  mix,
  placeAt,
  rolled,
  rowMid,
  rowY,
  rr,
  smooth,
  stag,
  typed,
  wordsPath,
} from './cast';
import type { BarState } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'where-they-look-1';

/** the answered line: bar 5 */
const AMB = 4;
/** the tail bars that turn out to add nothing, in the order they go hollow */
const EMPTY = [5, 6, 8, 10, 11];
/** the tail bar that held something new */
const NEW = 9;
const CENTER = { x: SHEET.x + SHEET.w / 2, y: SHEET.y + SHEET.h / 2 };
const FAN = { x: 965, y: 790, r: 440 };
/** ghost replies fanned behind: each lights one line, in different places */
const GHOSTS = (() => {
  const rand = mulberry32(40375);
  return Array.from({ length: 9 }, (_, k) => ({ amber: Math.floor(rand() * 12), k }));
})();
/** The 13-word reply: about half an average report line, in the report's own type, on a one-line card of its own. */
const SHORT_W = Math.round((LEN.reduce((a, b) => a + b, 0) / N / 2) * COL.w);
/** the card sits level with the report's first row, beside the 310 counter: one line against twelve */
const SHORT_PAD = 36;
const SHORT_CARD = { x: 930, y: rowY(0) - SHORT_PAD, w: SHORT_W + 2 * SHORT_PAD, h: COL.h + 2 * SHORT_PAD };
const CARD_TEXT = 'which test failed?';
const QUESTION = ['Which line', 'will they answer?'];
/** the three places an answered line can sit (line 2, 7 and 11) */
const POS = [
  { amber: 1, name: 'early' },
  { amber: 6, name: 'in the middle' },
  { amber: 10, name: 'near the end' },
];
const POS_K = 0.24;
const POS_X = [770, 939, 1102];
const POS_Y = 362;
/** the 351 tails that held something new: a count, drawn as a 27-by-13 grid of pips across most of the stage */
const PIP = { x: 266, y: 128, cols: 27, step: 36, r: 16.4, rLit: 18 };
const PIP_N = 351;
const PIP_ROWS = Math.ceil(PIP_N / PIP.cols);
/** the eight taken up first, spread over the upper rows (kept above the phone's caption) */
const PIP_LIT = [5, 44, 63, 103, 138, 176, 241, 251];
const pipXY = (k: number) => ({ x: PIP.x + (k % PIP.cols) * PIP.step, y: PIP.y + Math.floor(k / PIP.cols) * PIP.step });
/** while the grid is up, the reply shrinks to a small card at the left */
const SMALL = { x: 140, y: 330, k: 0.33 };
const colK = (u: number) => lerp(1, SMALL.k, u);
const colAt = (u: number) => placeAt(lerp(SHEET_C.x, SMALL.x, u), lerp(SHEET_C.y, SMALL.y, u), colK(u));
/** a point of the reply, in stage units, while it is shrunk by u */
const colPt = (x: number, y: number, u: number) => ({
  x: lerp(SHEET_C.x, SMALL.x, u) + (x - SHEET_C.x) * colK(u),
  y: lerp(SHEET_C.y, SMALL.y, u) + (y - SHEET_C.y) * colK(u),
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const ask = tl.channel('ask', 0);
  const rise = tl.channel('rise', 0);
  const cnt = tl.channel('cnt', 0);
  const cntOp = tl.channel('cntOp', 0);
  const cntUp = tl.channel('cntUp', 0);
  const edits = tl.channel('edits', 0);
  const options = tl.channel('options', 0);
  const mk = tl.channel('mk', 0);
  const mkOp = tl.channel('mkOp', 0);
  const dim = tl.channel('dim', 0);
  const short = tl.channel('short', 0);
  const shortGo = tl.channel('shortGo', 0);
  const pile = tl.channel('pile', 0);
  const deck = tl.channel('deck', 0);
  const deckAmb = tl.channel('deckAmb', 0);
  const c40 = tl.channel('c40', 0);
  const c40Op = tl.channel('c40Op', 0);
  const c40Up = tl.channel('c40Up', 0);
  const realT = tl.channel('realT', 0);
  const oneOrMore = tl.channel('oneOrMore', 0);
  const amb = tl.channel('amb', 0);
  const notLast = tl.channel('notLast', 0);
  const brk = tl.channel('brk', 0);
  const early = tl.channel('early', 0);
  const middle = tl.channel('middle', 0);
  const late = tl.channel('late', 0);
  const midPulse = tl.channel('midPulse', 0);
  const tail = tl.channel('tail', 0);
  const tailLbl = tl.channel('tailLbl', 0);
  const n1000 = tl.channel('n1000', 0);
  const n23 = tl.channel('n23', 0);
  const hollowP = tl.channel('hollowP', 0);
  const newG = tl.channel('newG', 0);
  const thr = tl.channel('thr', 0);
  const thrOp = tl.channel('thrOp', 1);
  const newDef = tl.channel('newDef', 0);
  const shrink = tl.channel('shrink', 0);
  const pips = tl.channel('pips', 0);
  const pipOp = tl.channel('pipOp', 0);
  const pipLit = tl.channel('pipLit', 0);
  const n8 = tl.channel('n8', 0);
  const checks = tl.channel('checks', 0);
  const checksOp = tl.channel('checksOp', 1);
  const outl = tl.channel('outl', 0);
  const halo = tl.channel('halo', 0);
  const q = tl.channel('q', 0);
  const qOp = tl.channel('qOp', 1);
  const eye = tl.channel('eye', 0);
  const eyeX = tl.channel('eyeX', 0);
  const tail2 = tl.channel('tail2', 0);
  const card = tl.channel('card', 0);
  const cardThr = tl.channel('cardThr', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the question, then the wall of report
  tl.tween(ask, 1, { at: voice.on(0, 'ask'), dur: 0.6, ease: ease.enter });
  tl.tween(rise, 1, { at: voice.on(0, 'sends') - 0.1, dur: 2.4, ease: ease.move });
  tl.tween(cntOp, 1, { at: voice.on(0, '310-word'), dur: 0.4, ease: ease.enter });
  tl.tween(cnt, 1, { at: voice.on(0, '310-word'), dur: 1.3, ease: ease.enter });
  tl.tween(edits, 1, { at: voice.on(0, 'edits'), dur: 0.6, ease: ease.enter });
  tl.tween(options, 1, { at: voice.on(0, 'follow-up'), dur: 0.6, ease: ease.enter });
  tl.tween(ask, 0, { at: voice.at(1) - 0.3, dur: 0.6, ease: ease.move });

  // 1 — the eye hunts down it
  tl.tween(mkOp, 1, { at: voice.on(1, 'scroll'), dur: 0.4, ease: ease.enter });
  tl.tween(mk, 6.2, { at: voice.on(1, 'past'), dur: 1.3, ease: ease.move });
  tl.tween(mk, 11, { at: voice.on(1, 'options'), dur: 1.0, ease: ease.move });
  tl.tween(mk, 7.2, { at: voice.on(1, 'hunting'), dur: 1.5, ease: ease.move });
  tl.tween(mk, 8.6, { at: voice.on(1, 'yes'), dur: 1.3, ease: ease.move });

  // 2 — a 13-word reply would have done
  const t13 = voice.on(2, '13-word');
  tl.tween(short, 1, { at: t13, dur: 0.8, ease: ease.enter });
  tl.tween(dim, 1, { at: t13, dur: 0.9, ease: ease.move });
  tl.tween(mkOp, 0, { at: t13, dur: 0.5, ease: ease.move });
  tl.tween(edits, 0, { at: t13, dur: 0.5, ease: ease.move });
  tl.tween(options, 0, { at: t13, dur: 0.5, ease: ease.move });
  tl.tween(pile, 1, { at: voice.on(2, 'pile'), dur: 0.8, ease: ease.pop });

  // 3 — not one chat: forty thousand
  tl.tween(shortGo, 1, { at: voice.at(3), dur: 0.8, ease: ease.move });
  tl.tween(cntOp, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(dim, 0, { at: voice.at(3) + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(pile, 0, { at: voice.at(3) + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(deck, 1, { at: voice.on(3, 'researchers'), dur: 1.6, ease: ease.move });
  // the counter rolls quickly and stops on the number while it is still being said
  const t40 = voice.on(3, '40,375');
  tl.tween(c40Op, 1, { at: t40, dur: 0.3, ease: ease.enter });
  tl.tween(c40, 1, { at: t40, dur: 0.6, ease: ease.enter });
  tl.tween(realT, 1, { at: voice.on(3, 'real'), dur: 0.5, ease: ease.enter });
  tl.tween(deckAmb, 1, { at: t40, dur: 3.0, ease: ease.linear });
  tl.set(mk, 0, voice.on(3, 'answers') - 0.5);
  tl.tween(mk, AMB, { at: voice.on(3, 'answers'), dur: 0.9, ease: ease.move });
  tl.tween(mkOp, 1, { at: voice.on(3, 'answers'), dur: 0.4, ease: ease.enter });
  tl.tween(amb, 1, { at: voice.on(3, 'one or more'), dur: 0.7, ease: ease.enter });
  // the label is a set of lines, not one: said on 'answers', after the number and 'real turns'
  tl.tween(oneOrMore, 1, { at: voice.on(3, 'answers'), dur: 0.5, ease: ease.enter });

  // 4 — the answered line isn't the last one
  tl.tween(deck, 0, { at: voice.at(4), dur: 1.1, ease: ease.move });
  tl.tween(c40Up, 1, { at: voice.at(4), dur: 1.0, ease: ease.move });
  tl.tween(notLast, 1, { at: voice.on(4, "isn't"), dur: 0.5, ease: ease.enter });
  tl.tween(brk, 1, { at: voice.on(4, "isn't"), dur: 0.9, ease: ease.draw });
  tl.tween(early, 1, { at: voice.on(4, 'early'), dur: 0.6, ease: ease.enter });
  tl.tween(middle, 1, { at: voice.on(4, 'middle') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(midPulse, 1, { at: voice.on(4, 'middle'), dur: 0.3, ease: ease.enter });
  tl.tween(midPulse, 0, { at: voice.on(4, 'middle') + 0.3, dur: 0.7, ease: ease.move });
  tl.tween(late, 1, { at: voice.on(4, 'near'), dur: 0.6, ease: ease.enter });

  // 5 — the tail, and how much of it is empty
  tl.tween(early, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(middle, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(late, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(c40Op, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(realT, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(oneOrMore, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  const tTail = voice.on(5, 'tail');
  tl.tween(notLast, 0, { at: tTail - 0.15, dur: 0.4, ease: ease.move });
  tl.tween(tail, 1, { at: tTail, dur: 1.0, ease: ease.move });
  tl.tween(tailLbl, 1, { at: tTail, dur: 0.5, ease: ease.enter });
  tl.tween(n1000, 1, { at: voice.on(5, 'thousand'), dur: 0.5, ease: ease.enter });
  tl.tween(n23, 1, { at: voice.on(5, 'two'), dur: 0.5, ease: ease.enter });
  tl.tween(hollowP, 1, { at: voice.on(5, 'nothing'), dur: 1.7, ease: ease.linear });
  tl.tween(newDef, 1, { at: voice.on(5, 'nothing'), dur: 0.5, ease: ease.enter });

  // 6 — something new, rarely used first: 8 of 351
  tl.tween(newG, 1, { at: voice.on(6, 'something'), dur: 0.7, ease: ease.enter });
  tl.tween(thr, 0.86, { at: voice.on(6, 'rarely'), dur: 1.1, ease: ease.draw });
  tl.tween(thrOp, 0, { at: voice.on(6, 'rarely') + 1.0, dur: 0.7, ease: ease.move });
  const t351 = voice.on(6, '351');
  // the audit's labels go; the reply shrinks aside and the grid of 351 takes the stage
  for (const c of [n1000, n23, newDef, tailLbl, brk]) tl.tween(c, 0, { at: t351 - 0.15, dur: 0.5, ease: ease.move });
  tl.tween(shrink, 1, { at: t351 - 0.15, dur: 0.75, ease: ease.move });
  tl.tween(pipOp, 1, { at: t351, dur: 0.4, ease: ease.enter });
  tl.tween(pips, 1, { at: t351 + 0.3, dur: 1.3, ease: ease.linear });
  tl.tween(pipLit, 1, { at: voice.on(6, 'eight'), dur: 1.4, ease: ease.linear });
  tl.tween(n8, 1, { at: voice.on(6, 'eight'), dur: 0.5, ease: ease.enter });

  // 7 — accurate, on topic, and still hard to use
  tl.tween(newG, 0, { at: voice.at(7), dur: 0.6, ease: ease.move });
  // the grid leaves as the new line starts, and the reply comes back to the middle
  for (const c of [pipOp, n8]) tl.tween(c, 0, { at: voice.at(7), dur: 0.6, ease: ease.move });
  tl.tween(shrink, 0, { at: voice.at(7) + 0.2, dur: 1.1, ease: ease.move });
  const tAcc = voice.on(7, 'accurate');
  tl.tween(tail, 0, { at: tAcc, dur: 1.0, ease: ease.move });
  tl.tween(hollowP, 0, { at: tAcc, dur: 1.0, ease: ease.move });
  tl.tween(tailLbl, 0, { at: tAcc - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(brk, 0, { at: tAcc - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(amb, 0, { at: tAcc, dur: 0.8, ease: ease.move });
  tl.tween(checks, 1, { at: tAcc, dur: 1.6, ease: ease.linear });
  tl.tween(checksOp, 0, { at: voice.on(7, 'what'), dur: 0.6, ease: ease.move });
  tl.tween(outl, 1, { at: voice.on(7, 'which'), dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 660, y: 330, k: 1.05 }, { at: voice.on(7, 'which'), dur: 6, ease: ease.move });

  // 8 — the question
  const tQ = voice.on(8, 'which');
  tl.tween(q, 1, { at: tQ, dur: 1.1, ease: ease.linear });
  tl.tween(halo, 1, { at: tQ, dur: 0.7, ease: ease.enter });

  // 9 — the record holds only what they type back
  tl.tween(qOp, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.at(9), dur: 1.6, ease: ease.move });
  tl.tween(eye, 1, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(eyeX, 1, { at: voice.on(9, "doesn't"), dur: 0.6, ease: ease.draw });
  tl.tween(eye, 0, { at: voice.on(9, 'eyes') + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(mkOp, 0, { at: voice.on(9, "doesn't"), dur: 0.9, ease: ease.move });
  tl.tween(halo, 0, { at: voice.on(9, "doesn't"), dur: 0.9, ease: ease.move });
  tl.tween(tail2, 1, { at: voice.on(9, 'holds'), dur: 0.8, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(9, 'what') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cardThr, 1, { at: voice.on(9, 'what#2'), dur: 0.8, ease: ease.draw });

  return {
    tl, cam, life, ask, rise, cnt, cntOp, cntUp, edits, options, mk, mkOp, dim, short, shortGo, pile, deck, deckAmb,
    c40, c40Op, c40Up, realT, oneOrMore, amb, notLast, brk, early, middle, late, midPulse, tail, tailLbl, n1000, n23, hollowP, newG,
    thr, thrOp, newDef, shrink, pips, pipOp, pipLit, n8, checks, checksOp, outl, halo, q, qOp, eye, eyeX, tail2, card, cardThr,
  };
}
const scene = buildScene();

/** Tilt for the "pile" jumble, per line. */
const TILT = (() => {
  const rand = mulberry32(13);
  return Array.from({ length: N }, () => ({ a: (rand() - 0.5) * 9, x: (rand() - 0.5) * 26 }));
})();

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const rise = s.get(S.rise);
  const mk = s.get(S.mk);
  const mkOp = s.get(S.mkOp);
  const dim = s.get(S.dim);
  const pile = s.get(S.pile);
  const amb = s.get(S.amb);
  const tail = s.get(S.tail);
  const hollowP = s.get(S.hollowP);
  const newG = s.get(S.newG);
  const outl = s.get(S.outl);
  const halo = s.get(S.halo);
  const midPulse = s.get(S.midPulse);
  const tail2 = s.get(S.tail2);
  const checks = s.get(S.checks);
  const checksOp = s.get(S.checksOp);
  const deck = s.get(S.deck);
  const float = Math.sin(life * Math.PI * 2 * 5) * 2.5;
  const short = s.get(S.short);
  const shortGo = s.get(S.shortGo);
  const shortOp = short * (1 - shortGo);
  const shrink = s.get(S.shrink);
  const colT = shrink > 0.001 ? colAt(shrink) : undefined;

  // ── the reply's twelve lines ──
  const bars: BarState[] = [];
  for (let i = 0; i < N; i++) {
    const r = stag(rise, i, N, 0.28);
    const pass = mkOp * Math.exp(-((i - mk) ** 2) / 0.7) * (s.t < voice.at(3) ? 1 : 0);
    const isTail = i > AMB;
    const tailK = isTail ? Math.max(tail, tail2) : 0;
    const hollowK = EMPTY.includes(i) ? clamp(hollowP * EMPTY.length - EMPTY.indexOf(i)) : 0;
    let tone = REPLY;
    tone = mix(tone, DIM, tailK * 0.85);
    tone = mix(tone, '#ffffff', pass * 0.65);
    if (i === AMB) tone = mix(tone, AMBER, amb);
    if (i === NEW) tone = mix(tone, '#f4f0e6', newG * 0.9);
    bars.push(
      bar(i, {
        tone,
        op: r * (1 - dim * 0.62),
        dy: (1 - r) * 90 + float,
        dx: TILT[i].x * pile,
        tilt: TILT[i].a * pile,
        hollow: hollowK,
        glow: i === AMB ? Math.max(amb * 0.9, halo * 0.8, midPulse) : i === NEW ? newG * 0.5 : pass * 0.25,
        outline: i === AMB ? outl * (0.75 + 0.25 * Math.sin(life * Math.PI * 2 * 22)) : 0,
        numColor: i === AMB && (amb > 0.5 || outl > 0.5) ? AMBER : tailK > 0.5 ? '#4b5468' : '#7f8aa0',
        soft: tailK,
      }),
    );
  }
  const markerY = rowMid(mk) + float;

  // ── the deck of other replies ──
  // a hand of small replies thrown out of the big one, each with its own answered line
  const ghosts = deck > 0.003
    ? GHOSTS.map(({ amber, k }) => {
        const u = smooth(clamp(deck * 1.5 - k * 0.06));
        const a = ((k - 4) / 4) * 27 + Math.sin(life * 9 + k) * 0.8;
        const ar = (a * Math.PI) / 180;
        const fx = FAN.x + Math.sin(ar) * FAN.r;
        const fy = FAN.y - Math.cos(ar) * FAN.r + float;
        const cx = lerp(CENTER.x, fx, u);
        const cy = lerp(CENTER.y, fy, u);
        const kk = lerp(1, 0.27, u);
        const lit = clamp(s.get(S.deckAmb) * (GHOSTS.length + 2) - k);
        return (
          <g key={k} transform={`rotate(${(a * u).toFixed(2)} ${cx.toFixed(1)} ${cy.toFixed(1)})`}>
            <Ghost x={cx - CENTER.x * kk} y={cy - CENTER.y * kk} k={kk} op={u} amber={amber} amberOp={lit} />
          </g>
        );
      })
    : null;

  // ── counters ──
  const cntUp = s.get(S.cntUp);
  const cntSize = lerp(124, 84, cntUp);
  const cntX = 930;
  const cntY = lerp(340, 222, cntUp);
  const c40Up = s.get(S.c40Up);
  const c40Op = s.get(S.c40Op);

  // the small replies showing early, middle and late answered lines
  const posOp = [s.get(S.early), s.get(S.middle), s.get(S.late)];

  // stats
  const n1000 = s.get(S.n1000);
  const n23 = s.get(S.n23);
  const newDef = s.get(S.newDef);
  const pips = s.get(S.pips);
  const pipOp = s.get(S.pipOp);
  const pipLit = s.get(S.pipLit);
  const n8 = s.get(S.n8);
  const SX = 836;

  const thr = s.get(S.thr);
  const card = s.get(S.card);
  const cardY = rowMid(AMB) - cardH(28) / 2;
  const cardX = 790 + (1 - card) * 40;
  const q = s.get(S.q);
  const ask = s.get(S.ask);
  const eye = s.get(S.eye);

  return (
    <>
    <Camera {...s.get(S.cam)}>
      <Motes life={life} />
      {ghosts}
      <g transform={colT}>
      <g transform={`translate(0 ${((1 - rise) * 140).toFixed(1)})`}>
        <Sheet id={ID} op={clamp(rise * 1.6) * (1 - dim * 0.4)} life={life * 6} />
      </g>

      {/* the bracket and its names */}
      <Bracket x={MARK_X + 58} a={AMB + 1} b={N - 1} op={Math.max(s.get(S.notLast), s.get(S.tailLbl))} p={s.get(S.brk)} />
      <Label x={MARK_X + 74} y={rowMid(AMB) + 10} text="not the last line" size={30} color={AMBER} op={s.get(S.notLast)} />
      <Label x={MARK_X + 74} y={rowMid(7) + 10} text="the tail" size={30} color="#9aa6bd" op={s.get(S.tailLbl)} />
      <Label x={MARK_X + 74} y={rowMid(NEW) + 9} text="new info" size={24} color="#f4f0e6" op={newG * (1 - clamp(shrink * 3))} />

      {/* edits / options */}
      <Bracket x={MARK_X + 58} a={0} b={6} op={s.get(S.edits)} p={s.get(S.edits)} />
      <Label x={MARK_X + 74} y={rowMid(3) + 10} text="edits" size={28} color="#c5cede" op={s.get(S.edits)} />
      <Bracket x={MARK_X + 58} a={7} b={N - 1} op={s.get(S.options)} p={s.get(S.options)} />
      <Label x={MARK_X + 74} y={rowMid(9) + 10} text="options" size={28} color="#c5cede" op={s.get(S.options)} />

      {/* the reply */}
      {bars.map((b, i) => (
        <Line key={i} i={i} s={b} numbers={0} />
      ))}

      {/* green ticks: every line accurate */}
      {checksOp > 0.003 &&
        bars.map((b, i) => {
          const p = stag(checks, i, N, 0.35);
          return p > 0 ? <Check key={i} x={COL.x + COL.w * b.len + 26} y={rowMid(i) + float} s={0.62} p={p} op={checksOp} /> : null;
        })}

      {/* the thread that never lands */}
      <Thread x0={MARK_X - 12} y0={rowMid(AMB) + 10 + float} x1={COL.x + COL.w * LEN[NEW] + 10} y1={rowMid(NEW) + float} p={thr} op={s.get(S.thrOp)} color={CYAN} bow={0.5} width={3} />

      <Marker x={MARK_X} y={markerY} op={mkOp} life={life} />
      <Label x={MARK_X} y={markerY + 44} text="your eye" size={24} color={CYAN} op={mkOp * clamp((voice.at(2) - s.t) / 0.5) * clamp((s.t - voice.on(1, 'scroll')) / 0.4)} anchor="middle" />

      </g>

      {/* the 13-word reply: a one-line card of its own, the report's type and line height, level with its first row */}
      {shortOp > 0.003 && (() => {
        const c = SHORT_CARD;
        const cx = c.x + (1 - short) * 40;
        const lx = cx + SHORT_PAD;
        return (
          <g opacity={shortOp}>
            <path d={rr(cx + 3, c.y + 6 + float, c.w, c.h, 18)} fill="#000" opacity={0.3} />
            <path d={rr(cx, c.y + float, c.w, c.h, 18)} fill="#1a2232" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={1.5} />
            <Halo x={lx} y={rowY(0) + float} w={SHORT_W * short} h={COL.h} op={0.6 * short} />
            <clipPath id={`${ID}-short`}>
              <rect x={lx - 4} y={rowY(0) - 10 + float} width={(SHORT_W + 8) * short} height={COL.h + 20} />
            </clipPath>
            <path d={wordsPath(N * 2 + 1, lx, rowY(0) + float, SHORT_W, COL.h)} fill={AMBER} clipPath={`url(#${ID}-short)`} />
            <Label x={c.x} y={c.y + c.h + 44} text="13 words" size={34} color={AMBER} weight={700} />
          </g>
        );
      })()}

      {/* the question you asked */}
      <Card x={800} y={110 - (1 - ask) * 20} text="is the fix done?" size={30} op={ask} />
      <Label x={800} y={92 - (1 - ask) * 20} text="you ask" size={22} color={MUTED} op={ask} weight={500} />
      <Label x={800} y={202 - (1 - ask) * 20} text="an example message" size={20} color={MUTED} op={ask} weight={500} />

      {/* 310 words */}
      <Label x={cntX} y={cntY} text={rolled(310, s.get(S.cnt))} size={cntSize} color={INK} op={s.get(S.cntOp)} weight={700} />
      <Label x={lerp(cntX + 4, cntX + 186, cntUp)} y={lerp(cntY + 66, cntY, cntUp)} text="words" size={30} color={MUTED} op={s.get(S.cntOp)} />

      {/* 40,375 */}
      <Label x={lerp(965, 1090, c40Up)} y={lerp(150, 116, c40Up)} text={rolled(40375, s.get(S.c40))} size={lerp(84, 52, c40Up)} color={INK} op={c40Op} weight={700} anchor="middle" />
      <Label x={lerp(965, 1090, c40Up)} y={lerp(204, 150, c40Up)} text="real turns" size={lerp(30, 24, c40Up)} color={MUTED} op={s.get(S.realT)} anchor="middle" />
      <Label x={lerp(965, 1090, c40Up)} y={lerp(246, 178, c40Up)} text="each answers one or more lines" size={lerp(26, 22, c40Up)} color="#c5cede" op={s.get(S.oneOrMore)} anchor="middle" weight={500} />

      {/* answered early, in the middle, near the end */}
      {POS.map((p, k) => {
        const op = posOp[k];
        if (op <= 0.003) return null;
        const dy = (1 - op) * 20;
        const cx = POS_X[k] + (SHEET.w * POS_K) / 2;
        return (
          <g key={p.name}>
            <Ghost x={POS_X[k] - SHEET.x * POS_K} y={POS_Y - SHEET.y * POS_K + dy} k={POS_K} op={op} amber={p.amber} slab={1} />
            <Label x={cx} y={POS_Y - 14 + dy} text={p.name} size={22} color={INK} op={op} anchor="middle" />
          </g>
        );
      })}

      {/* the audit */}
      {/* the audit counted turns, not replies */}
      <Label x={SX} y={170} text="1,000" size={56} color={INK} op={n1000} weight={700} />
      <Label x={SX} y={206} text="audited replies (mid-reply turns)" size={24} color={MUTED} op={n1000} />
      <Label x={SX} y={296} text="64.9%" size={56} color={INK} op={n23} weight={700} />
      <Label x={SX} y={332} text="of tails: nothing new" size={26} color={MUTED} op={n23} />
      <Label x={SX} y={388} text="new = fact, caveat, option," size={22} color="#c5cede" op={newDef} weight={500} />
      <Label x={SX} y={416} text="command, question" size={22} color="#c5cede" op={newDef} weight={500} />

      {/* the 351 tails with something new, and the 8 taken up first */}
      {pipOp > 0.003 && (
        <g opacity={pipOp}>
          <Label x={PIP.x - PIP.r} y={88} text="351" size={40} color={INK} weight={700} />
          <Label x={PIP.x - PIP.r + 90} y={88} text="tails with something new" size={24} color={MUTED} />
          {Array.from({ length: PIP_N }, (_, k) => {
            const p = clamp(pips * (PIP_ROWS + 3) - Math.floor(k / PIP.cols) - (k % PIP.cols) / PIP.cols);
            if (p <= 0) return null;
            const { x, y } = pipXY(k);
            return <circle key={k} cx={x} cy={y} r={PIP.r * p} fill="#4c556b" />;
          })}
          {PIP_LIT.map((k, j) => {
            const p = clamp(pipLit * (PIP_LIT.length + 2) - j);
            if (p <= 0) return null;
            const { x, y } = pipXY(k);
            const m = colPt(MARK_X, rowMid(AMB) + float, shrink);
            return (
              <g key={k}>
                <Thread x0={m.x + 6} y0={m.y} x1={x} y1={y} p={p} op={0.6} color={CYAN} width={1.6} bow={0.4} />
                <circle cx={x} cy={y} r={PIP.rLit + 8} fill={AMBER} opacity={0.22 * p} />
                <circle cx={x} cy={y} r={PIP.rLit * (0.7 + 0.3 * p)} fill={AMBER} opacity={p} />
              </g>
            );
          })}
        </g>
      )}
      <Label x={760} y={92} text="8 of 351" size={56} color={AMBER} op={n8 * pipOp} weight={700} />
      <Label x={1018} y={92} text="taken up first" size={26} color={MUTED} op={n8 * pipOp} />

      {/* the question */}
      {q > 0 && (
        <g opacity={s.get(S.qOp)}>
          <Label x={792} y={278} text={typed(QUESTION[0], q * 1.9)} size={44} color={INK} weight={700} />
          <Label x={792} y={334} text={typed(QUESTION[1], q * 1.9 - 0.9)} size={44} color={INK} weight={700} />
        </g>
      )}

      {/* the eye a record can't see */}
      <Eye x={960} y={250} s={1.25} op={eye} cross={s.get(S.eyeX)} look={Math.sin(life * 60) * 0.6} />
      <Label x={960} y={345} text="where eyes go" size={26} color={CYAN} op={eye} anchor="middle" />

      {/* what they type back */}
      <Thread x0={cardX - 4} y0={rowMid(AMB)} x1={COL.x + COL.w * LEN[AMB] + 14} y1={rowMid(AMB) + float} p={s.get(S.cardThr)} op={card} color={CARD} />
      <Card x={cardX} y={cardY} text={CARD_TEXT} size={28} op={card} />
      <Label x={cardX} y={cardY - 16} text="what they type back" size={26} color={INK} op={card} weight={600} />
      <Label x={cardX} y={cardY + cardH(28) + 30} text="an example message" size={20} color={MUTED} op={card} weight={500} />
    </Camera>
    {/* one quiet note for the whole chapter */}
    <Label x={40} y={34} text="sketches · numbers are the paper's" size={20} color={MUTED} weight={500} />
    </>
  );
}
export const vizScene = () => scene;

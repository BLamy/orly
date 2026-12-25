// Where They Look, chapter 2: the user's next message pulls a thread to the one line it answers; that line becomes
// the known answer, the message is hidden, and a model has to land on the line by itself.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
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
  FONT,
  GREEN,
  Ghost,
  INK,
  LEN,
  Label,
  MARK_X,
  MUTED,
  Marker,
  Motes,
  N,
  REPLY,
  ROSE,
  Reply,
  SHEET,
  SHEET_C,
  Thread,
  WindowFrame,
  bar,
  cardH,
  clamp,
  lerp,
  mix,
  placeAt,
  rowMid,
  rowY,
  rr,
  stag,
  typed,
} from './cast';
import type { BarState } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'where-they-look-2';

/** the answered line in the paper's case: line 3 */
const ANS = 2;
/** lines 4, 6 and 8 report the phrases going in */
const DONE = [3, 5, 7];
const PALE_GREEN = '#86e3bd';
const SQUEEZED = 0.55;
const ASK = { x: 790, y: 150 };
const NEXT = { x: 784, y: 196, text: 'but why is this necessary: …' };
const NEXT_SIZE = 24;
const NEXT_H = cardH(NEXT_SIZE);
/** the key that marks the known answer: in the gutter, just above the thread's end */
const KEY = { x: MARK_X + 38, y: rowMid(ANS) - 30 };
const SHELF = { x: 790, y: 470, n: 6, k: 0.17 };
const RANKS = [
  { row: ANS, n: 1 },
  { row: 7, n: 2 },
  { row: 11, n: 3 },
];

const WIN_ROWS = 5;
/** small rose marks gathering beside the earlier line: the corrections */
const CORR: [number, number, number][] = [
  [42, -22, -30], [62, 4, 15], [44, 26, 40], [78, -18, -10], [84, 22, 25], [100, -2, -35], [64, -40, 20], [64, 44, -20],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const enter = tl.channel('enter', 0);
  const n310 = tl.channel('n310', 0);
  const hunt = tl.channel('hunt', 3);
  const huntOp = tl.channel('huntOp', 0);
  const mk = tl.channel('mk', 6);
  const mkOp = tl.channel('mkOp', 0);
  const wob = tl.channel('wob', 0);
  const which = tl.channel('which', 0);
  const ask = tl.channel('ask', 0);
  const phrases = tl.channel('phrases', 0);
  const count = tl.channel('count', 0);
  const lines12 = tl.channel('lines12', 0);
  const done = tl.channel('done', 0);
  const doneThr = tl.channel('doneThr', 0);
  const amb = tl.channel('amb', 0);
  const squeeze = tl.channel('squeeze', 0);
  const next = tl.channel('next', 0);
  const nextThr = tl.channel('nextThr', 0);
  const nextLbl = tl.channel('nextLbl', 0);
  const hidLbl = tl.channel('hidLbl', 0);
  const numsOn = tl.channel('numsOn', 0);
  const realLbl = tl.channel('realLbl', 0);
  const attOp = tl.channel('attOp', 0);
  const attUp = tl.channel('attUp', 0);
  const eye = tl.channel('eye', 0);
  const eyeX = tl.channel('eyeX', 0);
  const stamp = tl.channel('stamp', 0);
  const several = tl.channel('several', 0);
  const sevLbl = tl.channel('sevLbl', 0);
  const bright = tl.channel('bright', 0);
  const ride = tl.channel('ride', 0);
  const w1 = tl.channel('w1', 0);
  const w2 = tl.channel('w2', 0);
  const w3 = tl.channel('w3', 0);
  const modelLbl = tl.channel('modelLbl', 0);
  const twin = tl.channel('twin', 0);
  const agree = tl.channel('agree', 0);
  const shelf = tl.channel('shelf', 0);
  const key = tl.channel('key', 0);
  const cover = tl.channel('cover', 0);
  const outl = tl.channel('outl', 0);
  const nums = tl.channel('nums', 0);
  const rank = tl.channel('rank', 0);
  const rankOp = tl.channel('rankOp', 0);
  const top = tl.channel('top', 0);
  const hit = tl.channel('hit', 0);
  const keyTab = tl.channel('keyTab', 0);
  const wide = tl.channel('wide', 0);
  const meter = tl.channel('meter', 0);
  const meterFall = tl.channel('meterFall', 0);
  const ring = tl.channel('ring', 0);
  const split = tl.channel('split', 0);
  const lastA = tl.channel('lastA', 0);
  const earlyB = tl.channel('earlyB', 0);
  const corr = tl.channel('corr', 0);
  const qType = tl.channel('qType', 0);
  const win = tl.channel('win', 0);
  const shade = tl.channel('shade', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — somewhere in it is the line you answered
  tl.tween(enter, 1, { at: 0, dur: 1.4, ease: ease.move });
  tl.tween(n310, 1, { at: voice.on(0, '310-word'), dur: 0.5, ease: ease.enter });
  tl.tween(huntOp, 1, { at: voice.on(0, 'line'), dur: 0.4, ease: ease.enter });
  tl.tween(hunt, 8, { at: voice.on(0, 'line'), dur: 1.4, ease: ease.move });
  tl.tween(hunt, 5, { at: voice.on(0, 'how'), dur: 1.4, ease: ease.move });
  tl.tween(huntOp, 0, { at: voice.on(0, 'which') + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(mkOp, 1, { at: voice.on(0, 'how'), dur: 0.4, ease: ease.enter });
  tl.tween(wob, 1, { at: voice.on(0, 'how'), dur: 0.5, ease: ease.enter });
  tl.tween(which, 1, { at: voice.on(0, 'which'), dur: 0.5, ease: ease.enter });

  // 1 — the real case: the report leaves, and a numbered 12-line reply takes its place
  const swap = voice.at(1) - 0.5;
  tl.tween(enter, 0, { at: swap, dur: 0.5, ease: ease.move });
  tl.set(numsOn, 1, swap + 0.5);
  tl.tween(enter, 1, { at: voice.on(1, 'real'), dur: 1.3, ease: ease.move });
  tl.tween(realLbl, 1, { at: voice.on(1, 'real') + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(which, 0, { at: swap, dur: 0.4, ease: ease.move });
  tl.tween(mkOp, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(wob, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(1, 'asks'), dur: 0.6, ease: ease.enter });
  tl.tween(phrases, 1, { at: voice.on(1, 'two'), dur: 0.7, ease: ease.enter });
  tl.tween(count, 1, { at: voice.on(1, 'twelve'), dur: 1.1, ease: ease.linear });
  tl.tween(lines12, 1, { at: voice.on(1, 'twelve'), dur: 0.5, ease: ease.enter });
  tl.tween(done, 1, { at: voice.on(1, 'three'), dur: 0.7, ease: ease.enter });
  tl.tween(doneThr, 1, { at: voice.on(1, 'report'), dur: 1.0, ease: ease.draw });
  tl.tween(n310, 0, { at: swap, dur: 0.5, ease: ease.move });

  // 2 — they jump to a different line and ask why
  tl.tween(lines12, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.set(mk, 1, voice.at(2));
  tl.tween(mkOp, 1, { at: voice.on(2, 'check'), dur: 0.4, ease: ease.enter });
  tl.tween(mk, 5, { at: voice.on(2, 'check'), dur: 1.0, ease: ease.move });
  tl.tween(ask, 0, { at: voice.on(2, 'instead'), dur: 0.6, ease: ease.move });
  tl.tween(phrases, 0, { at: voice.on(2, 'instead'), dur: 0.6, ease: ease.move });
  tl.tween(doneThr, 0, { at: voice.on(2, 'instead'), dur: 0.6, ease: ease.move });
  tl.tween(mk, ANS, { at: voice.on(2, 'jump'), dur: 0.5, ease: ease.move });
  tl.tween(amb, 1, { at: voice.on(2, 'different'), dur: 0.6, ease: ease.enter });
  tl.tween(done, 0, { at: voice.on(2, 'different'), dur: 0.8, ease: ease.move });
  tl.tween(squeeze, 1, { at: voice.on(2, 'squeezed'), dur: 0.8, ease: ease.move });
  tl.tween(next, 1, { at: voice.on(2, 'ask'), dur: 0.5, ease: ease.enter });
  tl.tween(nextThr, 1, { at: voice.on(2, 'ask') + 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(nextLbl, 1, { at: voice.on(2, 'ask'), dur: 0.5, ease: ease.enter });
  tl.tween(nextLbl, 0, { at: voice.at(4) + 0.5, dur: 0.6, ease: ease.move });

  // 3 — the paper counts the line the follow-up addresses as attended: a stand-in, not eye tracking
  tl.tween(realLbl, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(bright, 1, { at: voice.on(3, 'counts'), dur: 0.6, ease: ease.enter });
  tl.tween(ride, 1, { at: voice.on(3, 'follow-up'), dur: 1.6, ease: ease.move });
  tl.tween(w1, 1, { at: voice.on(3, 'answers'), dur: 0.6, ease: ease.enter });
  tl.tween(w2, 1, { at: voice.on(3, 'questions'), dur: 0.6, ease: ease.enter });
  tl.tween(w3, 1, { at: voice.on(3, 'pushes'), dur: 0.6, ease: ease.enter });
  tl.tween(attOp, 1, { at: voice.on(3, 'attended'), dur: 0.5, ease: ease.pop });
  const tStand = voice.on(3, 'stand-in');
  for (const c of [w1, w2, w3]) tl.tween(c, 0, { at: tStand - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(attUp, 1, { at: tStand - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(eye, 1, { at: tStand, dur: 0.6, ease: ease.enter });
  tl.tween(eyeX, 1, { at: voice.on(3, 'not'), dur: 0.6, ease: ease.draw });

  // 4 — a model marks it, twice, and both must agree
  tl.tween(w1, 0, { at: voice.at(4), dur: 0.6, ease: ease.move });
  tl.tween(w2, 0, { at: voice.at(4), dur: 0.6, ease: ease.move });
  tl.tween(w3, 0, { at: voice.at(4), dur: 0.6, ease: ease.move });
  for (const c of [attOp, eye]) tl.tween(c, 0, { at: voice.at(4), dur: 0.6, ease: ease.move });
  tl.set(ride, 0, voice.on(4, 'reads') - 0.05);
  tl.tween(ride, 1, { at: voice.on(4, 'reads'), dur: 1.5, ease: ease.move });
  tl.tween(modelLbl, 1, { at: voice.on(4, 'model'), dur: 0.5, ease: ease.enter });
  tl.tween(twin, 1, { at: voice.on(4, 'twice'), dur: 0.9, ease: ease.move });
  tl.tween(agree, 1, { at: voice.on(4, 'same'), dur: 0.6, ease: ease.pop });

  // 5 — a benchmark, with the line as its known answer
  tl.tween(agree, 0, { at: voice.on(5, 'benchmark') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(twin, 0, { at: voice.on(5, 'benchmark'), dur: 0.9, ease: ease.move });
  tl.tween(shelf, 1, { at: voice.on(5, 'benchmark'), dur: 1.4, ease: ease.move });
  tl.tween(modelLbl, 0, { at: voice.on(5, 'benchmark'), dur: 0.5, ease: ease.move });
  tl.tween(mkOp, 0, { at: voice.on(5, 'benchmark'), dur: 0.5, ease: ease.move });
  tl.tween(key, 1, { at: voice.on(5, 'known#2'), dur: 0.6, ease: ease.pop });
  tl.tween(stamp, 1, { at: voice.on(5, 'two'), dur: 0.5, ease: ease.pop });

  // 6 — hide the follow-up; the model ranks the lines
  tl.tween(shelf, 0, { at: voice.at(6), dur: 0.7, ease: ease.move });
  tl.tween(cover, 1, { at: voice.on(6, 'hide'), dur: 0.7, ease: ease.move });
  tl.tween(hidLbl, 1, { at: voice.on(6, 'hide') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(amb, 0, { at: voice.on(6, 'follow-up'), dur: 0.6, ease: ease.move });
  tl.tween(outl, 1, { at: voice.on(6, 'follow-up'), dur: 0.6, ease: ease.enter });
  tl.tween(key, 0, { at: voice.on(6, 'follow-up'), dur: 0.5, ease: ease.move });
  tl.tween(stamp, 0, { at: voice.on(6, 'follow-up'), dur: 0.5, ease: ease.move });
  tl.tween(bright, 0, { at: voice.on(6, 'follow-up'), dur: 0.5, ease: ease.move });
  tl.tween(nums, 1, { at: voice.on(6, 'numbered'), dur: 1.0, ease: ease.linear });
  tl.set(mk, 0, voice.on(6, 'ranks') - 0.5);
  tl.tween(mkOp, 1, { at: voice.on(6, 'ranks'), dur: 0.3, ease: ease.enter });
  tl.tween(rankOp, 1, { at: voice.on(6, 'ranks'), dur: 0.3, ease: ease.enter });
  tl.tween(rank, 3, { at: voice.on(6, 'ranks'), dur: 2.6, ease: ease.linear });
  const r0 = voice.on(6, 'ranks');
  tl.tween(mk, RANKS[0].row, { at: r0, dur: 0.5, ease: ease.move });
  tl.tween(mk, RANKS[1].row, { at: r0 + 0.87, dur: 0.6, ease: ease.move });
  tl.tween(mk, RANKS[2].row, { at: r0 + 1.74, dur: 0.6, ease: ease.move });
  // a guess can be one line or several: guess 1 stretches over lines 3 and 4
  tl.tween(mk, ANS + 0.5, { at: voice.on(6, 'one') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(several, 1, { at: voice.on(6, 'several') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(sevLbl, 1, { at: voice.on(6, 'a guess'), dur: 0.5, ease: ease.enter });
  tl.tween(hidLbl, 0, { at: voice.on(6, 'a guess') - 0.2, dur: 0.4, ease: ease.move });

  // 7 — the top pick is a hit if it lands on the answer key's line; a guess naming all lines always hits
  const tTop = voice.on(7, 'top');
  tl.tween(top, 1, { at: tTop, dur: 0.6, ease: ease.move });
  tl.tween(sevLbl, 0, { at: tTop, dur: 0.5, ease: ease.move });
  tl.tween(mk, ANS, { at: tTop, dur: 0.6, ease: ease.move });
  tl.tween(several, 0, { at: tTop, dur: 0.6, ease: ease.move });
  // the black bar lifts off the card, which is now the answer key
  tl.tween(cover, 0, { at: voice.on(7, 'pick'), dur: 0.5, ease: ease.move });
  tl.tween(keyTab, 1, { at: voice.on(7, 'pick') + 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(amb, 1, { at: voice.on(7, 'hit'), dur: 0.5, ease: ease.enter });
  tl.tween(hit, 1, { at: voice.on(7, 'hit'), dur: 0.5, ease: ease.pop });
  // the meter (share of the named lines that are right) comes with the hit: full, 1 right of 1 named
  tl.tween(meter, 1, { at: voice.on(7, 'hit') + 0.3, dur: 0.5, ease: ease.enter });
  // the guess swells over all twelve lines and still hits; the box and the meter move together, so the meter never
  // reads 1 of 1 beside the twelve-line box: it falls to one twelfth while the box is still widening
  const tAll = voice.on(7, 'naming all lines');
  tl.tween(wide, 1, { at: tAll, dur: 1.0, ease: ease.move });
  tl.tween(meterFall, 1, { at: tAll, dur: 0.8, ease: ease.move });
  // the paper marks down broad guesses: the meter's reading is circled
  tl.tween(ring, 1, { at: voice.on(7, 'marks down broad guesses'), dur: 0.7, ease: ease.draw });

  // 8 — last line half the time; earlier lines carry the corrections
  const t8 = voice.at(8);
  tl.tween(hit, 0, { at: t8, dur: 0.5, ease: ease.move });
  for (const c of [keyTab, wide, meter, ring]) tl.tween(c, 0, { at: t8, dur: 0.5, ease: ease.move });
  tl.tween(next, 0, { at: t8, dur: 0.5, ease: ease.move });
  tl.tween(outl, 0, { at: t8, dur: 0.5, ease: ease.move });
  tl.tween(rankOp, 0, { at: t8, dur: 0.5, ease: ease.move });
  tl.tween(several, 0, { at: t8, dur: 0.5, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(8, 'half'), dur: 1.2, ease: ease.move });
  tl.tween(lastA, 1, { at: voice.on(8, 'last'), dur: 0.6, ease: ease.enter });
  tl.tween(earlyB, 1, { at: voice.on(8, 'earlier'), dur: 0.6, ease: ease.enter });
  tl.tween(corr, 1, { at: voice.on(8, 'corrections'), dur: 1.4, ease: ease.linear });

  // 9 — what does a missed line cost? limit what the user reads
  const t9 = voice.at(9);
  tl.tween(split, 0, { at: t9, dur: 1.2, ease: ease.move });
  tl.tween(lastA, 0, { at: t9, dur: 0.6, ease: ease.move });
  tl.tween(earlyB, 0, { at: t9, dur: 0.6, ease: ease.move });
  tl.tween(corr, 0, { at: t9, dur: 0.6, ease: ease.move });
  tl.tween(mkOp, 0, { at: t9, dur: 0.6, ease: ease.move });
  tl.tween(qType, 1, { at: voice.on(9, 'whether'), dur: 1.8, ease: ease.linear });
  tl.tween(win, 1, { at: voice.on(9, 'limiting'), dur: 0.9, ease: ease.move });
  tl.tween(shade, 1, { at: voice.on(9, 'how'), dur: 0.9, ease: ease.move });

  return {
    tl, cam, life, enter, n310, nextLbl, hidLbl, hunt, huntOp, mk, mkOp, wob, which, ask, phrases, count, lines12, done, doneThr, amb,
    squeeze, next, nextThr, bright, ride, w1, w2, w3, numsOn, realLbl, attOp, attUp, eye, eyeX, stamp, several, sevLbl, modelLbl, twin, agree, shelf, key, cover, outl, nums,
    rank, rankOp, top, hit, keyTab, wide, meter, meterFall, ring, split, lastA, earlyB, corr, qType, win, shade,
  };
}
const scene = buildScene();

function Key({ x, y, op }: { x: number; y: number; op: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={clamp(op)} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * clamp(op)})`}>
      <circle cx={-12} cy={0} r={11} fill="none" stroke={AMBER} strokeWidth={4} />
      <path d="M-1,0 H22 M14,0 V8 M20,0 V6" stroke={AMBER} strokeWidth={4} strokeLinecap="round" fill="none" />
    </g>
  );
}

/** A small tab sitting on a card's top edge, naming the card. */
function CardTab({ x, y, text, op, amber = false }: { x: number; y: number; text: string; op: number; amber?: boolean }) {
  if (op <= 0.003) return null;
  const w = text.length * 9.6 + 28;
  return (
    <g opacity={clamp(op)}>
      <path d={rr(x, y - 30, w, 34, 10)} fill={amber ? AMBER : '#b9c3d6'} />
      <text x={x + 14} y={y - 7} fontSize={20} fontWeight={700} fill="#141a28" fontFamily={FONT}>
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const enter = s.get(S.enter);
  const float = Math.sin(life * Math.PI * 2 * 6) * 2;
  const amb = s.get(S.amb);
  const squeeze = s.get(S.squeeze);
  const done = s.get(S.done);
  const count = s.get(S.count);
  const nums = s.get(S.nums);
  const outl = s.get(S.outl);
  const split = s.get(S.split);
  const lastA = s.get(S.lastA);
  const earlyB = s.get(S.earlyB);
  const shade = s.get(S.shade);
  const win = s.get(S.win);

  const flashAt = (p: number, i: number) => {
    const f = p * (N + 2) - i;
    return f > 0 && f < 2 ? Math.sin((f / 2) * Math.PI) : 0;
  };

  // ── the main reply ──
  const bars: BarState[] = [];
  for (let i = 0; i < N; i++) {
    const flash = Math.max(flashAt(count, i), flashAt(nums, i));
    let tone = REPLY;
    if (DONE.includes(i)) tone = mix(tone, PALE_GREEN, done);
    if (i === ANS) tone = mix(tone, AMBER, amb * (1 - split));
    const shaded = i >= WIN_ROWS ? shade : 0;
    tone = mix(tone, DIM, shaded * 0.7);
    bars.push(
      bar(i, {
        tone,
        op: stag(enter, i, N, 0.4) * (1 - shaded * 0.55),
        dx: (1 - stag(enter, i, N, 0.4)) * -60,
        dy: float,
        len: i === ANS ? lerp(LEN[i], SQUEEZED, squeeze) : LEN[i],
        glow: i === ANS ? amb * 0.9 * (1 - split) : 0,
        outline: i === ANS ? Math.max(outl, 0) * (1 - split) : 0,
        numColor: i === ANS && (amb > 0.5 || outl > 0.5) ? AMBER : mix('#7f8aa0', '#ffffff', flash),
        numOp: 1,
        soft: shaded,
      }),
    );
  }
  const ansEnd = COL.x + COL.w * lerp(LEN[ANS], SQUEEZED, squeeze) + 14;

  // where the reply sits: home, or the left copy when split
  const kA = lerp(1, 0.72, split);
  const atA = placeAt(lerp(SHEET_C.x, 330, split), lerp(SHEET_C.y, 300, split), kA);
  const atB = placeAt(lerp(SHEET_C.x, 950, split), lerp(SHEET_C.y, 300, split), kA);

  // copy A during the split: last line answered
  const barsA = split > 0.003
    ? bars.map((b, i) => ({ ...b, tone: i === N - 1 ? mix(REPLY, AMBER, lastA) : REPLY, glow: i === N - 1 ? lastA * 0.9 : 0, outline: 0, numColor: i === N - 1 && lastA > 0.5 ? AMBER : '#7f8aa0' }))
    : bars;
  const barsB = bars.map((b, i) => ({ ...b, tone: i === ANS ? mix(REPLY, AMBER, earlyB) : REPLY, glow: i === ANS ? earlyB * 0.9 : 0, outline: 0, numColor: i === ANS && earlyB > 0.5 ? AMBER : '#7f8aa0' }));

  // marker
  const mkOp = s.get(S.mkOp);
  const wob = s.get(S.wob);
  const mkRow = s.get(S.mk) + wob * Math.sin(life * 95) * 2.2;
  const markerY = rowMid(mkRow) + float;

  // rank badges, dropped as the marker passes
  const rank = s.get(S.rank);
  const rankOp = s.get(S.rankOp);
  const top = s.get(S.top);
  const several = s.get(S.several);
  const wide = s.get(S.wide);

  // the unknown answered line drifting
  const hunt = s.get(S.hunt);
  const huntOp = s.get(S.huntOp);
  const hy = rowY(hunt) + float;

  // the next message and its thread
  const next = s.get(S.next);
  const cover = s.get(S.cover);
  const nx = NEXT.x + (1 - next) * 50;
  const bright = s.get(S.bright);
  const twin = s.get(S.twin);
  const shelf = s.get(S.shelf);
  const agree = s.get(S.agree);

  const qType = s.get(S.qType);
  const winH = rowY(WIN_ROWS - 1) + COL.h + 16 - (SHEET.y + 10);

  return (
    <>
    <Camera {...s.get(S.cam)}>
      <Motes life={life} />

      {/* the second run's copy, behind */}
      {twin > 0.003 && (
        <g opacity={twin}>
          <Ghost x={46 * twin} y={-14 * twin + float} op={0.9} amber={ANS} amberOp={1} />
          <Marker x={MARK_X + 46 * twin} y={rowMid(ANS) - 14 * twin + float} op={twin} life={life + 0.3} />
        </g>
      )}

      {/* the reply (copy A when split) */}
      <Reply id={`${ID}-a`} bars={barsA} at={atA} life={life * 5} op={clamp(enter * 2)} numbers={(1 - split) * s.get(S.numsOn)}>
        {/* the drifting unknown */}
        {huntOp > 0.003 && <path d={rr(COL.x - 10, hy - 10, COL.w + 20, COL.h + 20, 10)} fill="none" stroke={AMBER} strokeWidth={2.6} opacity={huntOp} strokeDasharray="10 7" />}
        {/* shade below the window */}
        {shade > 0.003 && <path d={rr(SHEET.x + 2, rowY(WIN_ROWS) - 12, SHEET.w - 4, SHEET.y + SHEET.h - rowY(WIN_ROWS) + 10, 24)} fill="#04060a" opacity={0.55 * shade} />}
        <Marker x={MARK_X} y={split > 0.003 ? rowMid(N - 1) + float : markerY} op={split > 0.003 ? lastA : mkOp * (1 - wide)} life={life} />
        <Label x={MARK_X} y={markerY - 30} text="model" size={24} color={CYAN} op={s.get(S.modelLbl) * (1 - split)} anchor="middle" />
        <Label x={MARK_X} y={markerY + 46} text="your eye" size={24} color={CYAN} op={mkOp * clamp((s.t - voice.on(2, 'check')) / 0.4) * clamp((voice.on(2, 'ask') - s.t) / 0.4)} anchor="middle" />
        <Label x={SHEET.x + 30} y={SHEET.y + SHEET.h - 16} text="a real case, text left out" size={20} color={MUTED} op={s.get(S.realLbl)} weight={500} />
      </Reply>

      {/* copy B during the split: an earlier line answered */}
      <Reply id={`${ID}-b`} bars={barsB} at={atB} op={split} life={life * 5} numbers={0}>
        <Marker x={MARK_X} y={rowMid(ANS + Math.sin(life * 140) * 1.3 * earlyB) + float} op={earlyB} life={life} />
        {CORR.map(([cx, cy, a], k) => {
          const p = clamp(s.get(S.corr) * (CORR.length + 1) - k);
          return p > 0 ? <rect key={k} x={MARK_X + cx - 11} y={rowMid(ANS) + cy - 3.5} width={22} height={7} rx={3.5} fill={ROSE} opacity={p} transform={`rotate(${a} ${MARK_X + cx} ${rowMid(ANS) + cy})`} /> : null;
        })}
      </Reply>
      <Label x={330} y={82} text="last line: just over half" size={28} color={INK} op={lastA} anchor="middle" />
      <Label x={950} y={82} text="earlier line: most corrections" size={28} color={INK} op={earlyB} anchor="middle" />

      {/* rank badges */}
      {rankOp > 0.003 &&
        RANKS.map(({ row, n }, k) => {
          const p = clamp((rank - k) * 3);
          const keep = k === 0 ? 1 - s.get(S.hit) : 1 - top;
          if (p <= 0 || keep <= 0) return null;
          const bx = MARK_X + 40;
          return (
            <g key={n} opacity={p * keep * rankOp}>
              <circle cx={bx} cy={rowMid(k === 0 ? row + 0.5 * several : row) + float} r={14} fill={CYAN} />
              <text x={bx} y={rowMid(k === 0 ? row + 0.5 * several : row) + float + 7} fontSize={20} fontWeight={700} textAnchor="middle" fill="#071018" fontFamily="sans-serif">
                {n}
              </text>
            </g>
          );
        })}
      {/* the guesses, drawn round the lines they name: guess 1 grows from line 3 over line 4 */}
      {rankOp > 0.003 &&
        RANKS.map(({ row }, k) => {
          const p = clamp((rank - k) * 3);
          const keep = k === 0 ? 1 - split : 1 - top;
          if (p <= 0 || keep <= 0) return null;
          const len0 = k === 0 ? Math.max(SQUEEZED * squeeze + LEN[ANS] * (1 - squeeze), LEN[ANS + 1] * several) : LEN[row];
          const len = k === 0 ? lerp(len0, Math.max(...LEN), wide) : len0;
          const pad = 15;
          const y0 = (k === 0 ? lerp(rowY(row), rowY(0), wide) : rowY(row)) - pad + float;
          const h = COL.h + 2 * pad + (k === 0 ? several * COL.gap + wide * (N - 1) * COL.gap : 0);
          return <path key={k} d={rr(COL.x - pad, y0, COL.w * len + 2 * pad, h, 12)} fill={CYAN} fillOpacity={0.06} stroke={CYAN} strokeWidth={2.2} strokeDasharray="7 5" opacity={p * keep * rankOp} />;
        })}
      <Label x={MARK_X + 80} y={346} text="a guess can be several lines" size={28} color={CYAN} op={s.get(S.sevLbl)} />

      {/* green threads: the phrases going in */}
      {DONE.map((row, k) => (
        <Thread key={row} x0={ASK.x - 4} y0={ASK.y + 112 + k * 0} x1={COL.x + COL.w * LEN[row] + 12} y1={rowMid(row) + float} p={stag(s.get(S.doneThr), k, 3, 0.6)} op={s.get(S.phrases)} color={PALE_GREEN} width={1.8} />
      ))}

      {/* what they asked for */}
      <Label x={ASK.x} y={ASK.y - 18} text="they ask" size={22} color={MUTED} op={s.get(S.ask)} weight={500} />
      <Card x={ASK.x} y={ASK.y - (1 - s.get(S.ask)) * 16} text="apply the rewrite" size={26} op={s.get(S.ask)} />
      {['converge', 'causal fix'].map((ph, k) => {
        const p = clamp(s.get(S.phrases) * 2 - k * 0.5);
        const px = ASK.x + 20 + k * 168;
        return p > 0.003 ? (
          <g key={ph} opacity={p}>
            <path d={rr(px, ASK.y + 92, ph.length * 14 + 30, 40, 20)} fill="none" stroke={PALE_GREEN} strokeWidth={2.2} />
            <Label x={px + 15} y={ASK.y + 120} text={ph} size={24} color={PALE_GREEN} />
          </g>
        ) : null;
      })}
      <Label x={MARK_X + 70} y={rowMid(9.5) + 10} text="12 lines" size={32} color={INK} op={s.get(S.lines12)} />
      <Bracket x={MARK_X + 52} a={0} b={N - 1} op={s.get(S.lines12)} p={s.get(S.lines12)} />
      <Label x={MARK_X + 70} y={rowMid(5.5) + 10} text="Which line?" size={44} color={INK} op={s.get(S.which)} weight={700} />
      <Label x={1230} y={120} text="310 words" size={40} color={INK} op={s.get(S.n310)} weight={700} anchor="end" />

      {/* the next message */}
      <Thread x0={nx - 4} y0={NEXT.y + NEXT_H / 2} x1={ansEnd} y1={rowMid(ANS) + float} p={s.get(S.nextThr)} op={next * (1 - split)} color={bright > 0.5 ? '#ffffff' : CARD} width={2 + bright * 1.6} bow={0.45} dot={s.get(S.ride)} />
      {[S.w1, S.w2, S.w3].map((w, k) => {
        const p = s.get(w);
        const y = NEXT.y + NEXT_H + 56 + k * 48;
        return p > 0.003 ? (
          <g key={k}>
            <Thread x0={NEXT.x + 10} y0={y - 9} x1={ansEnd + 4} y1={rowMid(ANS) + 6 + float} p={p} op={p * 0.8} color={AMBER} width={1.6} bow={0.6} />
            <Label x={NEXT.x + 22} y={y} text={['answers', 'questions', 'pushes back'][k]} size={28} color={AMBER} op={p} />
          </g>
        ) : null;
      })}
      {/* counted as attended; a stand-in, not eye tracking */}
      {s.get(S.attOp) > 0.003 && (() => {
        const ay = lerp(NEXT.y + NEXT_H + 56 + 3 * 48, NEXT.y + NEXT_H + 56, s.get(S.attUp));
        return (
          <g>
            <Check x={NEXT.x + 18} y={ay - 9} s={0.9} p={s.get(S.attOp)} op={s.get(S.attOp)} color={CYAN} />
            <Label x={NEXT.x + 46} y={ay} text="counted as attended" size={30} color={INK} op={s.get(S.attOp)} weight={700} />
          </g>
        );
      })()}
      <Eye x={NEXT.x + 52} y={NEXT.y + NEXT_H + 150} s={0.6} op={s.get(S.eye)} cross={s.get(S.eyeX)} look={Math.sin(life * 60) * 0.6} />
      <Label x={NEXT.x + 112} y={NEXT.y + NEXT_H + 142} text="a stand-in," size={28} color={INK} op={s.get(S.eye)} />
      <Label x={NEXT.x + 112} y={NEXT.y + NEXT_H + 176} text="not eye tracking" size={28} color={INK} op={s.get(S.eye) * clamp(s.get(S.eyeX) * 3)} />
      <Label x={NEXT.x} y={NEXT.y + NEXT_H + 38} text="follow-up hidden" size={26} color={INK} op={s.get(S.hidLbl)} weight={700} />
      {/* the card's own tab, on its top edge: whose words these are, then what the card has become */}
      <CardTab x={nx + 16} y={NEXT.y} text="the user's real follow-up, shortened" op={s.get(S.nextLbl) * next} />
      <CardTab x={nx + 16} y={NEXT.y} text="answer key, as two runs read it" op={s.get(S.keyTab) * next * (1 - split)} amber />
      <Card x={nx} y={NEXT.y} text={NEXT.text} size={NEXT_SIZE} op={next * (1 - split)} cover={cover} />

      {/* two runs agree */}
      <Label x={NEXT.x} y={NEXT.y + NEXT_H + 70} text="two runs must agree" size={30} color={INK} op={twin * (1 - shelf)} />
      <Check x={MARK_X + 96} y={rowMid(ANS) - 14 + float} s={1.1} p={agree} op={agree} color={GREEN} />

      {/* the shelf of cases */}
      {shelf > 0.003 && (
        <g>
          {Array.from({ length: SHELF.n }, (_, k) => {
            const p = clamp(shelf * 1.6 - k * 0.12);
            const gx = SHELF.x + k * 74;
            const gy = SHELF.y - SHEET.y * SHELF.k - (SHEET.h * SHELF.k) - 8 + (1 - p) * -40;
            return <Ghost key={k} x={gx - SHEET.x * SHELF.k} y={gy} k={SHELF.k} op={p} amber={[2, 7, 11, 4, 0, 9][k]} amberOp={1} />;
          })}
          <rect x={SHELF.x - 14} y={SHELF.y} width={SHELF.n * 74 + 22} height={6} rx={3} fill="#c9b79a" opacity={0.5 * shelf} />
          <Label x={SHELF.x} y={SHELF.y - SHEET.h * SHELF.k - 30} text="benchmark" size={40} color={INK} op={shelf} weight={700} />
        </g>
      )}
      <Key x={KEY.x} y={KEY.y + float} op={s.get(S.key)} />
      <Label x={KEY.x + 36} y={KEY.y + 9 + float} text="known answer" size={26} color={AMBER} op={s.get(S.key)} />
      {s.get(S.stamp) > 0.003 && (
        <g opacity={s.get(S.stamp)} transform={`rotate(-4 ${KEY.x + 316} ${KEY.y + float})`}>
          <path d={rr(KEY.x + 232, KEY.y - 19 + float, 168, 36, 8)} fill="none" stroke={GREEN} strokeWidth={2.2} />
          <Label x={KEY.x + 316} y={KEY.y + 7 + float} text="two runs agree" size={22} color={GREEN} anchor="middle" weight={700} />
        </g>
      )}

      {/* hit */}
      <Label x={MARK_X + 34} y={rowMid(ANS) + 17 + float} text="hit" size={48} color={AMBER} op={s.get(S.hit)} weight={800} />
      {/* a guess that names every line still hits, so the paper also scores the share of named lines that are right */}
      {s.get(S.meter) > 0.003 && (() => {
        const mx = MARK_X + 44;
        const mw = 320;
        const mh = 22;
        const fall = s.get(S.meterFall);
        const v = lerp(1, 1 / N, fall);
        const my = rowMid(6.6) + float;
        return (
          <g opacity={s.get(S.meter)}>
            <path d={rr(mx, my, mw, mh, mh / 2)} fill="#2a3244" />
            <path d={rr(mx, my, Math.max(mh, mw * v), mh, mh / 2)} fill={CYAN} />
            <path d={rr(mx, my, mw, mh, mh / 2)} fill="none" stroke="#ffffff" strokeOpacity={0.2} strokeWidth={1.2} />
            {/* its two ends */}
            <line x1={mx} x2={mx} y1={my + mh + 8} y2={my + mh + 15} stroke={MUTED} strokeWidth={2} />
            <line x1={mx + mw} x2={mx + mw} y1={my + mh + 8} y2={my + mh + 15} stroke={MUTED} strokeWidth={2} />
            <Label x={mx} y={my + mh + 38} text="0" size={24} color={MUTED} anchor="middle" weight={600} />
            <Label x={mx + mw} y={my + mh + 38} text="1" size={24} color={MUTED} anchor="middle" weight={600} />
            {/* the reading is our worked example, not a measurement; it swaps early in the fall, while the box is still narrow */}
            <Label x={mx} y={my + mh + 84} text="worked example · 1 right of 1 named" size={26} color={INK} weight={600} op={1 - clamp(fall * 3)} />
            <Label x={mx} y={my + mh + 84} text="worked example · 1 right of 12 named" size={26} color={INK} weight={600} op={clamp(fall * 3 - 1)} />
            {/* marked down: the reading circled */}
            {s.get(S.ring) > 0.003 && (
              <ellipse cx={mx + 12} cy={my + mh / 2} rx={30} ry={17} fill="none" stroke={INK} strokeWidth={2.6} pathLength={1} strokeDasharray={`${clamp(s.get(S.ring))} 2`} transform={`rotate(180 ${mx + 12} ${my + mh / 2})`} />
            )}
          </g>
        );
      })()}

      {/* the reading window */}
      {win > 0.003 && <WindowFrame x={SHEET.x + 10} y={SHEET.y + 10 - (1 - win) * 60 + float} w={SHEET.w - 20} h={winH} op={win} />}
      <Label x={MARK_X + 70} y={370} text={typed('What does a', qType * 1.7)} size={44} color={INK} weight={700} />
      <Label x={MARK_X + 70} y={426} text={typed('missed line cost?', qType * 1.7 - 0.7)} size={44} color={INK} weight={700} />
    </Camera>
    {/* one quiet note, while the 310-word report (our picture of it) is on the stage */}
    <Label x={40} y={34} text="the report is our picture; the numbers are the paper's" size={20} color={MUTED} weight={500} op={enter * (1 - s.get(S.numsOn))} />
    </>
  );
}
export const vizScene = () => scene;

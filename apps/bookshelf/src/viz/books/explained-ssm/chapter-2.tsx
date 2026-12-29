// State-Space Models, chapter 2: one eight-number violet state, twenty tokens poured into it twice — fixed gates
// blend the flagged token away (recall 0.67 → 0.05), gates set by the token keep it whole (recall 1.00).
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  CastDefs,
  DIM,
  FLAG,
  FLAG_LIT,
  GATE,
  Gate,
  GlassBar,
  Label,
  Meter,
  READ_LIT,
  RIGHT,
  SIGNAL,
  STATE,
  STATE_LIT,
  StateCase,
  TROUBLE,
  Tile,
  Verdict,
  bump,
  clamp01,
  lerp,
  mono,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-ssm-2';

// ── the copy task, run for real (copied from the book's earlier scene) ─────
const D = 8;
const T = 20;
const SIG = 4; // the flagged token is the fifth
const rand = mulberry32(20260702);
function randUnit(): number[] {
  const v = Array.from({ length: D }, () => rand() * 2 - 1);
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
}
randUnit(); // the earlier scene drew a key first; keep the stream identical
const VAL = randUnit();
const TOKENS: number[][] = Array.from({ length: T }, (_, t) => (t === SIG ? VAL : randUnit()));
function run(gate: (t: number) => { a: number; b: number }): number[][] {
  let h = new Array<number>(D).fill(0);
  const out: number[][] = [];
  for (let t = 0; t < T; t++) {
    const g = gate(t);
    h = h.map((hi, i) => g.a * hi + g.b * TOKENS[t][i]);
    out.push([...h]);
  }
  return out;
}
const cos = (u: number[], v: number[]) => {
  const n = Math.hypot(...u) * Math.hypot(...v);
  return n < 1e-12 ? 0 : u.reduce((acc, x, i) => acc + x * v[i], 0) / n;
};
const H_FIX = run(() => ({ a: 0.85, b: 0.5 }));
const H_SEL = run((t) => (t === SIG ? { a: 0, b: 1 } : { a: 1, b: 0 }));
const ZERO = new Array<number>(D).fill(0);

// ── geometry ───────────────────────────────────────────────────────────────
const ROW_Y = 104;
const TILE_S = 40;
const rowX = (i: number) => 110 + i * 50;
const ANSWER = { x: 1172, y: ROW_Y };
type Place = { x: number; y: number; k: number };
const BOX_MAIN: Place = { x: 540, y: 385, k: 1 };
const BOX_LEFT: Place = { x: 200, y: 390, k: 0.42 };
const BOX_MID: Place = { x: 640, y: 400, k: 0.8 };
const BOX_END: Place = { x: 640, y: 472, k: 0.58 };
const PITCH = 72;
const BAR_W = 50;
const SCALE = 180;
const CASE = { x: -302, y: -170, w: 604, h: 330 };
const colX = (i: number) => (i - (D - 1) / 2) * PITCH;
const MOUTH_Y = CASE.y; // tokens enter through the top of the case
const DIAL = { x: 122, keep: 285, write: 445, r: 40 };
type MeterPos = { x: number; top: number; zero: number; bottom: number };
const METER_ONE: MeterPos = { x: 950, top: 232, zero: 470, bottom: 540 };
const METER_L: MeterPos = { x: 560, top: 232, zero: 470, bottom: 540 };
const METER_R: MeterPos = { x: 880, top: 232, zero: 470, bottom: 540 };
const METER_EL: MeterPos = { x: 150, top: 450, zero: 530, bottom: 552 };
const METER_ER: MeterPos = { x: 1130, top: 450, zero: 530, bottom: 552 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const DUR = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, DUR, { at: 0, dur: DUR, ease: ease.linear });

  const box = tl.channel<Place>('box', BOX_MAIN);
  const boxOp = tl.channel('boxOp', 0);
  const stream = tl.channel('stream', 0);
  const flag = tl.channel('flag', 0);
  const answer = tl.channel('answer', 0);
  const introLbl = tl.channel('introLbl', 0);
  const dials = tl.channel('dials', 0);
  const keepV = tl.channel('keepV', 0.85);
  const writeV = tl.channel('writeV', 0.5);
  const sameLbl = tl.channel('sameLbl', 0);
  const fx = tl.channel('fx', 0);
  const sx = tl.channel('sx', 0);
  const runSel = tl.channel('runSel', 0);
  const clear = tl.channel('clear', 0);
  const refill = tl.channel('refill', 0);
  const meter = tl.channel('meter', 0);
  const ghost = tl.channel('ghost', 0);
  const peak = tl.channel('peak', 0);
  const num067 = tl.channel('num067', 0);
  const num005 = tl.channel('num005', 0);
  const moreLbl = tl.channel('moreLbl', 0);
  const mush = tl.channel('mush', 0);
  const noiseLbl = tl.channel('noiseLbl', 0);
  const memo005 = tl.channel('memo005', 0);
  const selLbl = tl.channel('selLbl', 0);
  const demo = tl.channel('demo', 0); // 0 none, 1 grey tile at the door, 2 gold tile at the door
  const door = tl.channel('door', 0);
  const boringLbl = tl.channel('boringLbl', 0);
  const flaggedLbl = tl.channel('flaggedLbl', 0);
  const goldGlow = tl.channel('goldGlow', 0);
  const sameRunLbl = tl.channel('sameRunLbl', 0);
  const handLbl = tl.channel('handLbl', 0);
  const shield = tl.channel('shield', 0);
  const distLbl = tl.channel('distLbl', 0);
  const num100 = tl.channel('num100', 0);
  const perfectLbl = tl.channel('perfectLbl', 0);
  const meterPos = tl.channel<MeterPos>('meterPos', METER_ONE);
  const meterL = tl.channel<MeterPos>('meterL', METER_L);
  const cmp = tl.channel('cmp', 0);
  const cmpR = tl.channel('cmpR', 0);
  const answerFill = tl.channel('answerFill', 0);
  const cmpLbl = tl.channel('cmpLbl', 0);
  const perfectGate = tl.channel('perfectGate', 0);
  const byHand = tl.channel('byHand', 0);
  const steer = tl.channel('steer', 0);
  const steerLbl = tl.channel('steerLbl', 0);
  const smallLbl = tl.channel('smallLbl', 0);
  const bend = tl.channel('bend', 0);
  const tick = tl.channel('tick', 0);
  const scramble = tl.channel('scramble', 0);
  const cross = tl.channel('cross', 0);
  const rowOp = tl.channel('rowOp', 1);

  // 0 — twenty tokens stream past, one flagged; repeat it back
  tl.tween(boxOp, 1, { at: 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(stream, 1, { at: voice.on(0, 'twenty') - 0.1, dur: 1.8, ease: ease.linear });
  tl.tween(introLbl, 1, { at: voice.on(0, 'twenty'), dur: 0.5, ease: ease.enter });
  tl.tween(flag, 1, { at: voice.on(0, 'flagged') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(answer, 1, { at: voice.on(0, 'repeat') - 0.1, dur: 0.6, ease: ease.pop });

  // 1 — fixed gates: every token decays the state the same and writes in the same
  const r1 = voice.at(1);
  tl.tween(introLbl, 0, { at: voice.on(1, 'fixed') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(dials, 1, { at: voice.on(1, 'fixed') - 0.1, dur: 0.6, ease: ease.enter });
  const fixStarts = [voice.on(1, 'decays') - 0.5, voice.on(1, 'amount') - 0.4, voice.on(1, 'writes') - 0.4, voice.on(1, 'weight') - 0.3];
  fixStarts.forEach((at, i) => tl.tween(fx, i + 1, { at, dur: 1.0, ease: ease.linear }));
  tl.tween(sameLbl, 1, { at: voice.on(1, 'cannot'), dur: 0.5, ease: ease.enter });
  void r1;

  // 2 — the recall meter: the flag lands at 0.67, then fifteen more tokens dilute it
  tl.tween(meter, 1, { at: voice.on(2, 'recall') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(2, 'recall') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(fx, 5, { at: voice.on(2, 'flagged') - 0.2, dur: 1.1, ease: ease.linear });
  tl.tween(num067, 1, { at: voice.on(2, 'point') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(peak, 1, { at: voice.on(2, 'point') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(num067, 0, { at: voice.on(2, 'fifteen'), dur: 0.4, ease: ease.enter });
  tl.tween(moreLbl, 1, { at: voice.on(2, 'fifteen'), dur: 0.4, ease: ease.enter });
  tl.tween(fx, T, { at: voice.on(2, 'fifteen'), dur: voice.on(3, 'collapsed') + 0.3 - voice.on(2, 'fifteen'), ease: ease.linear });
  tl.tween(sameLbl, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });

  // 3 — collapsed to 0.05; noise; the answer blended away
  tl.tween(num005, 1, { at: voice.on(3, 'point') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(mush, 1, { at: voice.on(3, 'essentially') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(noiseLbl, 1, { at: voice.on(3, 'essentially') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(answerFill, 1, { at: voice.on(3, 'essentially') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(answerFill, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 0, { at: voice.on(3, 'blended'), dur: 1.6, ease: ease.move });

  // 4 — the fix: let the input set the gates. A boring token: door slammed. The flagged token: the whole state.
  const r4 = voice.at(4);
  tl.tween(moreLbl, 0, { at: r4, dur: 0.4, ease: ease.enter });
  tl.tween(peak, 0, { at: r4, dur: 0.4, ease: ease.enter });
  tl.tween(noiseLbl, 0, { at: r4, dur: 0.4, ease: ease.enter });
  tl.tween(num005, 0, { at: r4, dur: 0.4, ease: ease.enter });
  tl.tween(memo005, 1, { at: r4 + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(clear, 1, { at: r4, dur: 1.0, ease: ease.move });
  tl.tween(mush, 0, { at: r4, dur: 1.0, ease: ease.move });
  tl.tween(refill, 1, { at: r4 + 0.4, dur: 1.4, ease: ease.move });
  tl.set(runSel, 1, r4 + 1.05);
  tl.tween(selLbl, 1, { at: voice.on(4, 'let'), dur: 0.5, ease: ease.enter });
  tl.tween(demo, 1, { at: voice.on(4, 'boring') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(keepV, 1, { at: voice.on(4, 'boring') + 0.3, dur: 0.4, ease: ease.pop });
  tl.tween(writeV, 0, { at: voice.on(4, 'boring') + 0.3, dur: 0.4, ease: ease.pop });
  tl.tween(boringLbl, 1, { at: voice.on(4, 'boring') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(door, 1, { at: voice.on(4, 'slammed') - 0.1, dur: 0.25, ease: ease.enter });
  tl.tween(demo, 2, { at: voice.on(4, 'flagged') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(keepV, 0, { at: voice.on(4, 'flagged') + 0.2, dur: 0.4, ease: ease.pop });
  tl.tween(writeV, 1, { at: voice.on(4, 'flagged') + 0.2, dur: 0.4, ease: ease.pop });
  tl.tween(flaggedLbl, 1, { at: voice.on(4, 'flagged') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(door, 0, { at: voice.on(4, 'whole') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(goldGlow, 1, { at: voice.on(4, 'whole') - 0.1, dur: 0.5, ease: ease.enter });

  // 5 — the same twenty tokens again; write opens only for the flag, keep protects it afterwards
  const r5 = voice.at(5);
  tl.tween(boringLbl, 0, { at: r5, dur: 0.4, ease: ease.enter });
  tl.tween(flaggedLbl, 0, { at: r5, dur: 0.4, ease: ease.enter });
  tl.tween(selLbl, 0, { at: r5, dur: 0.4, ease: ease.enter });
  tl.tween(goldGlow, 0, { at: r5, dur: 0.5, ease: ease.enter });
  tl.tween(demo, 0, { at: r5, dur: 0.7, ease: ease.move });
  tl.tween(keepV, 1, { at: r5 + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(writeV, 0, { at: r5 + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(door, 1, { at: r5 + 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(sameRunLbl, 1, { at: voice.on(5, 'same') , dur: 0.5, ease: ease.enter });
  tl.tween(handLbl, 1, { at: voice.on(5, 'write'), dur: 0.5, ease: ease.enter });
  const gIn = voice.on(5, 'flagged') - 0.3;
  tl.tween(sx, 4, { at: voice.on(5, 'now') - 0.1, dur: gIn - voice.on(5, 'now'), ease: ease.linear });
  tl.tween(keepV, 0, { at: gIn + 0.25, dur: 0.3, ease: ease.pop });
  tl.tween(writeV, 1, { at: gIn + 0.25, dur: 0.3, ease: ease.pop });
  tl.tween(door, 0, { at: gIn + 0.2, dur: 0.3, ease: ease.move });
  tl.tween(sx, 5, { at: gIn, dur: 0.9, ease: ease.linear });
  tl.tween(keepV, 1, { at: voice.on(5, 'forget'), dur: 0.4, ease: ease.pop });
  tl.tween(writeV, 0, { at: voice.on(5, 'forget'), dur: 0.4, ease: ease.pop });
  tl.tween(door, 1, { at: voice.on(5, 'forget'), dur: 0.3, ease: ease.enter });
  tl.tween(shield, 1, { at: voice.on(5, 'protects') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sameRunLbl, 0, { at: voice.on(6, 'fifteen') - 0.4, dur: 0.4, ease: ease.enter });

  // 6 — recall jumps to 1.00 and stays; fifteen distractors bounce off
  const dStart = voice.after(5, 'afterwards') + 0.1;
  tl.tween(sx, T, { at: dStart, dur: voice.after(6, 'later') + 0.6 - dStart, ease: ease.linear });
  tl.tween(num100, 1, { at: voice.on(6, 'one') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(distLbl, 1, { at: dStart, dur: 0.4, ease: ease.enter });
  tl.tween(perfectLbl, 1, { at: voice.on(6, 'perfect') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(answerFill, 2, { at: voice.on(6, 'perfect') - 0.1, dur: 0.6, ease: ease.enter });

  // 7 — side by side: 0.05 against 1.00; the selective gates were set by hand
  const r7 = voice.at(7);
  for (const ch of [distLbl, handLbl, perfectLbl, dials, memo005]) tl.tween(ch, 0, { at: r7, dur: 0.4, ease: ease.enter });
  tl.tween(box, BOX_LEFT, { at: r7, dur: 1.2, ease: ease.move });
  tl.tween(meterPos, METER_R, { at: r7, dur: 1.2, ease: ease.move });
  tl.tween(cmpR, 1, { at: r7, dur: 1.2, ease: ease.move });
  tl.tween(cmp, 1, { at: voice.on(7, '0.05') - 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(rowOp, 0.45, { at: r7, dur: 0.8, ease: ease.enter });
  tl.tween(refill, 2, { at: r7, dur: 1.2, ease: ease.move });
  tl.tween(cmpLbl, 1, { at: voice.on(7, 'same'), dur: 0.5, ease: ease.enter });
  tl.tween(byHand, 1, { at: voice.on(7, 'set'), dur: 0.5, ease: ease.enter });
  tl.tween(perfectGate, 1, { at: voice.on(7, 'perfect') - 0.1, dur: 0.5, ease: ease.enter });

  // 8 — compression you can steer; the state is still small
  const r8 = voice.at(8);
  tl.tween(cmpLbl, 0, { at: r8, dur: 0.4, ease: ease.enter });
  tl.tween(perfectGate, 0, { at: r8, dur: 0.4, ease: ease.enter });
  tl.tween(byHand, 0, { at: r8, dur: 0.4, ease: ease.enter });
  tl.tween(meterPos, METER_ER, { at: r8, dur: 1.2, ease: ease.move });
  tl.tween(meterL, METER_EL, { at: r8, dur: 1.2, ease: ease.move });
  tl.tween(box, BOX_MID, { at: r8 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(steer, 1, { at: voice.on(8, 'compression') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(steerLbl, 1, { at: voice.on(8, 'compression') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(smallLbl, 1, { at: voice.on(8, 'small') - 0.1, dur: 0.5, ease: ease.enter });

  // 9 — the fixed recurrence is also one convolution; the selective one is not
  const r9 = voice.at(9);
  tl.tween(steer, 0, { at: r9, dur: 0.4, ease: ease.enter });
  tl.tween(steerLbl, 0, { at: r9, dur: 0.4, ease: ease.enter });
  tl.tween(smallLbl, 0, { at: r9, dur: 0.4, ease: ease.enter });
  tl.tween(box, BOX_END, { at: r9, dur: 1.0, ease: ease.move });
  tl.tween(rowOp, 1, { at: r9, dur: 0.6, ease: ease.enter });
  tl.tween(bend, 1, { at: voice.on(9, 'one giant') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(tick, 1, { at: voice.on(9, 'convolution') + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(scramble, 1, { at: voice.on(9, 'selective') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cross, 1, { at: voice.on(9, 'cannot') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, box, boxOp, stream, flag, answer, introLbl, dials, keepV, writeV, sameLbl, fx, sx, runSel, clear, refill,
    meter, ghost, peak, num067, num005, moreLbl, mush, noiseLbl, memo005, selLbl, demo, door, boringLbl, flaggedLbl,
    goldGlow, sameRunLbl, handLbl, shield, distLbl, num100, perfectLbl, meterPos, meterL, cmp, cmpLbl, perfectGate,
    byHand, steer, steerLbl, smallLbl, bend, tick, scramble, cross, rowOp, cmpR, answerFill,
  };
}
const scene = buildScene();

/** y of token i in the bent row: its weight 0.5·0.85^(19−i) under fixed gates; under selective gates the weights
 *  depend on the data (the flag alone at 1 here), so they jump about */
const W_Y0 = 262;
const W_SCALE = 195; // px per unit of weight
function bentY(i: number, scr: number, life: number) {
  const wFix = 0.5 * Math.pow(0.85, T - 1 - i);
  const wSel = i === SIG ? 1 : 0.12 + 0.12 * Math.sin(life * (4 + (i % 5)) + i * 1.7);
  return W_Y0 - W_SCALE * lerp(wFix, wSel, smooth(scr));
}

/** the state after a stream that has reached `p` tokens (fractional: the last one is landing) */
function stateAt(H: number[][], p: number, landFrom = 0.6) {
  const t = Math.min(T - 1, Math.floor(p));
  if (p >= T) return H[T - 1];
  const u = p - t;
  const prev = t > 0 ? H[t - 1] : ZERO;
  const w = smooth((u - landFrom) / (1 - landFrom));
  return prev.map((v, i) => lerp(v, H[t][i], w));
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const box = s.get(scene.box);
  const boxOp = s.get(scene.boxOp);
  const stream = s.get(scene.stream);
  const flag = s.get(scene.flag);
  const fx = s.get(scene.fx);
  const sx = s.get(scene.sx);
  const runSel = s.get(scene.runSel) > 0.5;
  const clear = s.get(scene.clear);
  const refill = s.get(scene.refill);
  const ghost = s.get(scene.ghost);
  const mush = s.get(scene.mush);
  const demo = s.get(scene.demo);
  const door = s.get(scene.door);
  const goldGlow = s.get(scene.goldGlow);
  const shield = s.get(scene.shield);
  const mp = s.get(scene.meterPos);
  const ml = s.get(scene.meterL);
  const cmp = s.get(scene.cmp);
  const cmpR = s.get(scene.cmpR);
  const bend = s.get(scene.bend);
  const scramble = s.get(scene.scramble);
  const rowOp = s.get(scene.rowOp);
  const keepV = s.get(scene.keepV);
  const writeV = s.get(scene.writeV);
  const toScreen = (lx: number, ly: number): [number, number] => [box.x + lx * box.k, box.y + ly * box.k];

  // ── the state on show ──
  const state = runSel ? stateAt(H_SEL, sx) : stateAt(H_FIX, fx).map((v) => v * (1 - clear));
  const nrm = Math.hypot(...state);
  const flagIn = runSel ? sx > SIG + 0.6 : fx > SIG + 0.6 && clear < 0.5;
  const recall = flagIn ? cos(state, VAL) : null;
  const selGold = runSel && sx > SIG + 0.6 ? smooth((sx - SIG - 0.6) / 0.4) : 0;

  // ── the row of tokens ──
  const [mouthX, mouthY] = toScreen(0, MOUTH_Y);
  const tiles = TOKENS.map((vec, i) => {
    const isFlag = i === SIG;
    const slide = clamp01(stream * 1.6 - (i / T) * 0.6);
    let x = lerp(1320, rowX(i), smooth(slide));
    let y = ROW_Y;
    let op = slide > 0 ? 1 : 0;
    let sc = 1;
    // fixed run: fly into the case and dissolve
    const back = clamp01(refill); // tokens come back to the row for the second run
    const uF = clamp01(fx - i);
    const uS = clamp01(sx - i);
    if (!runSel && uF > 0) {
      const e = smooth(uF / 0.6);
      x = lerp(rowX(i), mouthX, e);
      y = lerp(ROW_Y, mouthY + 30, e) - Math.sin(Math.PI * e) * 30;
      sc = lerp(1, 0.7, e);
      op = 1 - clamp01((uF - 0.55) / 0.2);
    }
    if (runSel) {
      const r = clamp01(back);
      if (uS <= 0) {
        // waiting in the row (it came back after the first run)
        op = r;
        y = lerp(ROW_Y - 40, ROW_Y, r);
        // the demo of line 4 lifts one tile to the door
        const dGrey = i === 2 ? clamp01(demo) * (1 - clamp01(demo - 1)) : 0;
        const dGold = i === SIG ? clamp01(demo - 1) : 0;
        const d = smooth(Math.max(dGrey, dGold));
        if (d > 0) {
          x = lerp(x, mouthX, d);
          y = lerp(y, mouthY - 46, d);
        }
      } else if (isFlag) {
        const e = smooth(uS / 0.6);
        x = lerp(rowX(i), mouthX, e);
        y = lerp(ROW_Y, mouthY + 30, e) - Math.sin(Math.PI * e) * 30;
        sc = lerp(1, 0.7, e);
        op = 1 - clamp01((uS - 0.55) / 0.2);
      } else {
        // a distractor: up to the closed door, then bounced away
        const a = smooth(uS / 0.5);
        const b = clamp01((uS - 0.5) / 0.5);
        x = lerp(rowX(i), mouthX, a) + b * (i % 2 ? 160 : -160);
        y = lerp(ROW_Y, mouthY - 26, a) - Math.sin(Math.PI * b) * 50 - b * 20;
        op = 1 - b;
      }
      // after the comparison begins the row is shown again, faint: the same twenty tokens
      if (refill > 1) {
        const r2 = clamp01(refill - 1);
        if (uS >= 1) {
          op = r2;
          x = rowX(i);
          y = ROW_Y;
        }
      }
    }
    // the bent row of line 9: each token sits at the weight it has in the final state
    if (bend > 0) {
      x = rowX(i);
      y = lerp(ROW_Y, bentY(i, scramble, life), smooth(bend));
      op = 1;
    }
    y += Math.sin(life * 1.3 + i * 0.7) * 2; // the row breathes
    return { x, y, op: op * rowOp, sc, isFlag, vec };
  });

  const [cx0, cyTop] = toScreen(CASE.x, CASE.y);
  const [cx1, cyBot] = toScreen(CASE.x + CASE.w, CASE.y + CASE.h);
  const nMore = runSel ? Math.max(0, Math.min(15, Math.floor(sx - SIG - 0.4))) : Math.max(0, Math.min(15, Math.floor(fx - SIG - 0.4)));
  const shieldPulse = 0.6 + 0.4 * Math.sin(life * 3);
  const meterVal = (m: MeterPos, v: number | null, op: number, key: string) => (
    <Meter key={key} x={m.x} top={m.top} zero={m.zero} bottom={m.bottom} value={v} w={m.zero - m.top > 150 ? 36 : 20} opacity={op} />
  );
  const small = mp.zero - mp.top < 150;

  return (
    <g>
      <CastDefs id={ID} />

      {/* the gates */}
      {s.get(scene.dials) > 0.001 && (
        <g opacity={s.get(scene.dials)}>
          <Gate x={DIAL.x} y={DIAL.keep} r={DIAL.r} value={keepV} />
          <Label x={DIAL.x} y={DIAL.keep + 72} text={`keep ${keepV > 0.98 ? '1' : keepV < 0.02 ? '0' : keepV.toFixed(2)}`} size={26} color={GATE} family={mono} />
          <Gate x={DIAL.x} y={DIAL.write} r={DIAL.r} value={writeV} />
          <Label x={DIAL.x} y={DIAL.write + 72} text={`write ${writeV > 0.98 ? '1' : writeV < 0.02 ? '0' : writeV.toFixed(1)}`} size={26} color={GATE} family={mono} />
          <Label x={DIAL.x} y={DIAL.keep - 58} text="gates" size={28} color={GATE} />
        </g>
      )}

      {/* the state case and its eight bars */}
      {boxOp > 0.001 && (
        <g>
          {shield > 0.001 && (
            <rect
              x={cx0 - 12}
              y={cyTop - 12}
              width={cx1 - cx0 + 24}
              height={cyBot - cyTop + 24}
              rx={26}
              fill="none"
              stroke={FLAG}
              strokeWidth={3 + 2 * shieldPulse}
              opacity={shield * (0.5 + 0.5 * shieldPulse)}
            />
          )}
          <g transform={`translate(${box.x},${box.y}) scale(${box.k})`} opacity={boxOp}>
            {goldGlow > 0 && <ellipse cx={0} cy={0} rx={420} ry={240} fill={`url(#${ID}-goldglow)`} opacity={goldGlow} />}
            <StateCase id={ID} x={CASE.x} y={CASE.y} w={CASE.w} h={CASE.h} glow={0.6} />
            {Array.from({ length: D }, (_, i) => (
              <rect key={`slot${i}`} x={colX(i) - BAR_W / 2 - 6} y={CASE.y + 14} width={BAR_W + 12} height={CASE.h - 28} rx={8} fill="#ffffff" opacity={0.025} />
            ))}
            <line x1={CASE.x + 14} y1={0} x2={CASE.x + CASE.w - 14} y2={0} stroke={STATE} strokeOpacity={0.5} strokeWidth={1.5} />
            {state.map((v, i) => (
              <g key={i}>
                <GlassBar id={ID} x={colX(i) - BAR_W / 2} base={0} w={BAR_W} h={v * SCALE} opacity={1 - mush * 0.55 - selGold} />
                {selGold > 0 && <GlassBar id={ID} x={colX(i) - BAR_W / 2} base={0} w={BAR_W} h={v * SCALE} gold opacity={selGold} glow={shield} />}
                {mush > 0 && (
                  <rect x={colX(i) - BAR_W / 2} y={Math.min(0, -v * SCALE)} width={BAR_W} height={Math.max(1, Math.abs(v * SCALE))} rx={5} fill="#8a8796" opacity={mush * 0.75} />
                )}
              </g>
            ))}
            {/* the flagged token's own pattern, scaled to the state: recall is how well the bars fill it */}
            {ghost > 0.001 &&
              nrm > 1e-6 &&
              VAL.map((v, i) => {
                const h = v * nrm * SCALE;
                return (
                  <rect
                    key={`gh${i}`}
                    x={colX(i) - BAR_W / 2 - 3}
                    y={Math.min(0, -h)}
                    width={BAR_W + 6}
                    height={Math.max(2, Math.abs(h))}
                    rx={6}
                    fill="none"
                    stroke={FLAG}
                    strokeWidth={2.5}
                    strokeDasharray="6 5"
                    opacity={ghost * 0.9}
                  />
                );
              })}
            {/* the door over the case's mouth */}
            {door > 0.001 && (
              <g>
                <rect x={CASE.x - 8} y={CASE.y - 16} width={(CASE.w + 16) * door} height={22} rx={6} fill="#5d5a6b" stroke={GATE} strokeWidth={2} />
                <rect x={CASE.x - 8} y={CASE.y - 16} width={(CASE.w + 16) * door} height={6} rx={3} fill="#ffffff" opacity={0.18} />
              </g>
            )}
          </g>
          <Label x={cx0 + 6} y={cyTop - (door > 0.01 ? 30 : 16)} text="state: 8 numbers" size={box.k < 0.6 ? 24 : 28} color={STATE_LIT} anchor="start" opacity={boxOp * (1 - s.get(scene.smallLbl))} />
          <Label x={cx1 - 6} y={cyTop - 16} text="gold outline: the flagged token" size={22} color={FLAG} anchor="end" opacity={ghost * (box.k > 0.9 ? 1 : 0) * (1 - mush) * (door > 0.01 ? 0 : 1)} />
          <Label x={(cx0 + cx1) / 2} y={cyTop + 50} text="essentially noise" size={32} color={TROUBLE} opacity={s.get(scene.noiseLbl)} />
        </g>
      )}

      {/* the token row */}
      {bend > 0.001 && (
        <path
          d={`M${tiles.map((t) => `${t.x.toFixed(1)},${t.y.toFixed(1)}`).join('L')}`}
          fill="none"
          stroke={scramble > 0.5 ? TROUBLE : RIGHT}
          strokeWidth={3}
          opacity={0.7 * bend}
        />
      )}
      {tiles.map((t, i) => (
        <Tile
          key={i}
          x={t.x}
          y={t.y}
          s={TILE_S * t.sc}
          vec={t.vec}
          flag={t.isFlag && flag > 0.5}
          opacity={t.op}
          glow={t.isFlag ? bump(flag) + (bend > 0 ? 0.4 : 0) : 0}
        />
      ))}
      {s.get(scene.answer) > 0.001 && (
        <g opacity={s.get(scene.answer) * (1 - cmp)}>
          <rect x={ANSWER.x - 26} y={ANSWER.y - 26} width={52} height={52} rx={9} fill="#2a2414" stroke={FLAG} strokeWidth={2.5} strokeDasharray="6 4" />
          <text x={ANSWER.x} y={ANSWER.y + 13} textAnchor="middle" fontSize={36} fontWeight={700} fill={FLAG_LIT} opacity={1 - Math.min(1, s.get(scene.answerFill))}>
            ?
          </text>
          {s.get(scene.answerFill) > 0.001 && s.get(scene.answerFill) <= 1.001 && (
            <g opacity={s.get(scene.answerFill)}>
              <Tile x={ANSWER.x} y={ANSWER.y} s={44} vec={H_FIX[T - 1].map((v) => v / Math.hypot(...H_FIX[T - 1]))} />
              <rect x={ANSWER.x - 24} y={ANSWER.y - 24} width={48} height={48} rx={8} fill="none" stroke={TROUBLE} strokeWidth={3} />
            </g>
          )}
          {s.get(scene.answerFill) > 1 && <Tile x={ANSWER.x} y={ANSWER.y} s={44} vec={VAL} flag opacity={s.get(scene.answerFill) - 1} glow={1} />}
        </g>
      )}
      <Label x={110} y={52} text="20 tokens, one flagged" size={28} anchor="start" opacity={s.get(scene.introLbl)} />
      <Label x={110} y={170} text="token = a made-up piece of input" size={22} color={DIM} anchor="start" opacity={s.get(scene.introLbl)} />
      <Label x={1215} y={170} text="task: repeat it back" size={26} color={FLAG_LIT} anchor="end" opacity={s.get(scene.introLbl)} />
      <Label x={110} y={52} text={`same 20 tokens, same 8-number state`} size={26} anchor="start" opacity={s.get(scene.sameRunLbl)} />
      <Label x={1215} y={52} text="gates set by hand in this demo" size={24} color={DIM} anchor="end" opacity={s.get(scene.handLbl)} />

      {/* labels of the gates and the door */}
      <Label x={DIAL.x} y={DIAL.write + 112} text="same for every token" size={22} color={DIM} opacity={s.get(scene.sameLbl)} />
      <Label x={DIAL.x} y={DIAL.write + 112} text="example values" size={22} color={DIM} opacity={s.get(scene.dials) * (1 - s.get(scene.sameLbl)) * (runSel ? 0 : 1)} />
      <Label x={110} y={52} text="selective: the gates depend on the token" size={28} anchor="start" opacity={s.get(scene.selLbl)} />
      <Label x={mouthX + 70} y={mouthY - 40} text="boring token: write 0" size={26} anchor="start" opacity={s.get(scene.boringLbl) * (1 - s.get(scene.flaggedLbl))} />
      <Label x={mouthX + 70} y={mouthY - 40} text="flagged token: write 1" size={26} color={FLAG_LIT} anchor="start" opacity={s.get(scene.flaggedLbl)} />

      {/* the recall meter(s) */}
      {s.get(scene.meter) > 0.001 && (
        <g>
          {meterVal(mp, runSel ? recall : recall, s.get(scene.meter), 'm1')}
          {!small && s.get(scene.cmpR) < 0.5 && (
            <g opacity={s.get(scene.meter) * (1 - s.get(scene.cmpR) * 2)}>
              <Label x={mp.x} y={mp.top - 30} text="recall" size={30} color={READ_LIT} />
              <Label x={mp.x + 34} y={mp.top + 8} text="1 = same" size={22} color={DIM} anchor="start" />
              <Label x={mp.x + 34} y={mp.zero + 8} text="0 = unrelated" size={22} color={DIM} anchor="start" />
            </g>
          )}
          {s.get(scene.peak) > 0.001 && (
            <g opacity={s.get(scene.peak)}>
              <line x1={mp.x - 30} y1={mp.zero - (mp.zero - mp.top) * 0.67} x2={mp.x + 30} y2={mp.zero - (mp.zero - mp.top) * 0.67} stroke={FLAG} strokeWidth={3} />
              <Label x={mp.x - 36} y={mp.zero - (mp.zero - mp.top) * 0.67 + 8} text="0.67 at the flag" size={22} color={FLAG_LIT} anchor="end" />
            </g>
          )}
          <Label x={1125} y={380} text="0.67" size={80} weight={700} color={SIGNAL} opacity={s.get(scene.num067)} />
          <Label x={1125} y={380} text="0.05" size={80} weight={700} color={TROUBLE} opacity={s.get(scene.num005)} />
          <Label x={1125} y={420} text="this example run" size={22} color={DIM} opacity={Math.max(s.get(scene.num067), s.get(scene.num005))} />
          <Label
            x={lerp(1125, mp.x, cmpR)}
            y={lerp(380, mp.top - 48, cmpR)}
            text="1.00"
            size={small ? 30 : lerp(80, 72, cmpR)}
            weight={700}
            color={RIGHT}
            opacity={s.get(scene.num100) * (small ? 0 : 1)}
          />
          <Label x={1125} y={420} text="perfect recall" size={26} color={RIGHT} opacity={s.get(scene.perfectLbl)} />
          <Label x={1125} y={170} text="fixed gates: 0.05" size={26} color={TROUBLE} opacity={s.get(scene.memo005)} />
          <Label x={(cx0 + cx1) / 2} y={cyBot + 36} text={runSel ? `${nMore} distractors bounced off` : `${nMore} more tokens`} size={26} color={DIM} opacity={runSel ? s.get(scene.distLbl) : s.get(scene.moreLbl)} />
        </g>
      )}

      {/* the comparison: the fixed run's meter beside the selective one */}
      {(cmp > 0.001 || s.get(scene.cmpR) > 0.001) && (
        <g>
          {meterVal(ml, 0.05, cmp, 'm2')}
          {!small && (
            <g>
              <Label x={ml.x} y={ml.top - 48} text="0.05" size={72} weight={700} color={TROUBLE} opacity={cmp} />
              <Label x={ml.x} y={ml.bottom + 44} text="fixed gates" size={30} opacity={cmp} />
              <Label x={mp.x} y={mp.bottom + 44} text="gates set by hand" size={30} opacity={s.get(scene.cmpR)} />
              <Label x={mp.x + 40} y={mp.top + 8} text="to the flag's position" size={24} color={DIM} anchor="start" opacity={s.get(scene.byHand)} />
              <Label x={mp.x + 40} y={mp.top + 44} text="what a perfect gate gives" size={24} color={RIGHT} anchor="start" opacity={s.get(scene.perfectGate)} />
              <Label x={720} y={52} text="same 20 example tokens, same task" size={28} opacity={s.get(scene.cmpLbl)} />
              <Label x={(ml.x + mp.x) / 2} y={ml.zero + 8} text="recall" size={26} color={READ_LIT} opacity={s.get(scene.cmpR)} />
            </g>
          )}
          {small && (
            <g opacity={cmp}>
              <Label x={ml.x} y={ml.top - 16} text="0.05" size={30} weight={700} color={TROUBLE} />
              <Label x={mp.x} y={mp.top - 16} text="1.00" size={30} weight={700} color={RIGHT} />
              <Label x={ml.x} y={ml.bottom + 30} text="fixed gates" size={22} color={DIM} />
              <Label x={mp.x} y={mp.bottom + 30} text="set by hand" size={22} color={DIM} />
            </g>
          )}
        </g>
      )}

      {/* steering */}
      {s.get(scene.steer) > 0.001 && (
        <g opacity={s.get(scene.steer)} transform={`translate(${cx1 + 90},${(cyTop + cyBot) / 2}) rotate(${Math.sin(life * 0.9) * 50})`}>
          <circle r={44} fill="none" stroke={FLAG} strokeWidth={6} />
          <circle r={10} fill={FLAG} />
          {[0, 120, 240].map((a) => (
            <line key={a} x1={0} y1={0} x2={44 * Math.cos((a * Math.PI) / 180)} y2={44 * Math.sin((a * Math.PI) / 180)} stroke={FLAG} strokeWidth={5} />
          ))}
        </g>
      )}
      <Label x={640} y={190} text="compression you can steer" size={36} weight={700} opacity={s.get(scene.steerLbl)} />
      <Label x={640} y={cyBot + 40} text="same small state" size={28} color={STATE_LIT} opacity={s.get(scene.smallLbl)} />

      {/* the convolution verdicts */}
      <Label x={110} y={W_Y0 + 42} text="weight of each token in the final state" size={22} color={DIM} anchor="start" opacity={s.get(scene.bend) * (1 - scramble)} />
      <Verdict x={60} y={362} w={360} text="fixed gates: a convolution" ok opacity={s.get(scene.tick)} mark={s.get(scene.tick)} />
      <Verdict x={860} y={362} w={360} text="selective gates: it cannot" ok={false} opacity={s.get(scene.cross)} mark={s.get(scene.cross)} />
      <Label x={110} y={W_Y0 + 42} text="selective: weights change with the data" size={22} color={TROUBLE} anchor="start" opacity={scramble} />
    </g>
  );
}
export const vizScene = () => scene;

// The Delta Rule, chapter 2: the same twelve writes run into the grid twice — blind adding recalls 0.59, the delta rule 0.89.
import type { ReactNode } from 'react';
import { MathLabel, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  DIM,
  INK,
  KEY,
  MemoryGrid,
  PURPLE_LIT,
  RecallChip,
  SOFT,
  TROUBLE,
  Txt,
  VAL,
  VecBar,
  bump,
  clamp01,
  cosine,
  lerp,
  mix,
  readOut,
  stag,
  unitVec,
  zeros,
} from './cast';
import type { Mat, Vec } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);

// ── the real run: d = 16, 4 keys × 3 rounds = 12 writes, β = 1 (seed 20260711) ──
const D = 16;
const NK = 4;
const NW = 12;
const rand = mulberry32(20260711);
const KEYS: Vec[] = Array.from({ length: NK }, () => unitVec(rand, D));
const STREAM: { ki: number; v: Vec }[] = [];
for (let r = 0; r < 3; r++) for (let ki = 0; ki < NK; ki++) STREAM.push({ ki, v: unitVec(rand, D) });
const LATEST: Vec[] = KEYS.map((_, ki) => STREAM[8 + ki].v);
const ACC: Mat[] = [zeros(D)];
const DELTA: Mat[] = [zeros(D)];
const ERASED: Mat[] = [zeros(D)]; // ERASED[q + 1] = (I − k kᵀ) DELTA[q], the state between erase and write
for (const w of STREAM) {
  const k = KEYS[w.ki];
  const A = ACC[ACC.length - 1];
  ACC.push(A.map((r, i) => r.map((x, j) => x + k[i] * w.v[j])));
  const B = DELTA[DELTA.length - 1];
  const pred = readOut(B, k);
  ERASED.push(B.map((r, i) => r.map((x, j) => x - k[i] * pred[j])));
  DELTA.push(B.map((r, i) => r.map((x, j) => x + k[i] * (w.v[j] - pred[j]))));
}
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const AVG_ACC = avg(KEYS.map((k, ki) => cosine(readOut(ACC[NW], k), LATEST[ki]))); // 0.59
const AVG_DELTA = avg(KEYS.map((k, ki) => cosine(readOut(DELTA[NW], k), LATEST[ki]))); // 0.89
// line 3: the fifth write (key A returns) — the prediction and the error
const PRED5 = readOut(DELTA[4], KEYS[0]);
const NEW5 = STREAM[4].v;
const ERR5 = NEW5.map((x, j) => x - PRED5[j]);
// line 6: shrink the finished state along key A, then write A's latest value fresh
const S_END = DELTA[NW];
const PRED_END = readOut(S_END, KEYS[0]);
const SHRUNK = S_END.map((r, i) => r.map((x, j) => x - KEYS[0][i] * PRED_END[j]));
const REWRITTEN = SHRUNK.map((r, i) => r.map((x, j) => x + KEYS[0][i] * LATEST[0][j]));

const HEAT = 0.34;
const LETTERS = ['A', 'B', 'C', 'D'];
const OLD = '#6b6680';
const ERRC = '#a78bfa';

type Box = { x: number; y: number; p: number };
const A_MAIN: Box = { x: 180, y: 150, p: 22 };
const A_THUMB: Box = { x: 60, y: 160, p: 10 };
const A_FINAL: Box = { x: 270, y: 150, p: 18 };
const B_MAIN: Box = { x: 300, y: 150, p: 22 };
const B_SIDE: Box = { x: 110, y: 110, p: 18 };
const B_FINAL: Box = { x: 722, y: 150, p: 18 };
type Spot = { x: number; y: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 60, { at: 0, dur: T, ease: ease.linear });

  const aOn = tl.channel('aOn', 0);
  const aBox = tl.channel<Box>('aBox', A_MAIN);
  const bOn = tl.channel('bOn', 0);
  const bBox = tl.channel<Box>('bBox', B_MAIN);
  const wa = tl.channel('wa', 0); // blind writes landed
  const wb = tl.channel('wb', 0); // delta writes landed (each: erase half, write half)
  const rowOn = tl.channel('rowOn', 0);
  const rowX = tl.channel('rowX', A_MAIN.x);
  const exOn = tl.channel('exOn', 0);
  tl.tween(aOn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(exOn, 1, { at: voice.on(0, 'twelve'), dur: 0.5, ease: ease.enter });

  // line 0: the stream
  const rowIn = tl.channel('rowIn', 0);
  const keysHi = tl.channel('keysHi', 0);
  const roundsHi = tl.channel('roundsHi', 0);
  const latestOn = tl.channel('latestOn', 0);
  const countOn = tl.channel('countOn', 0);
  const verOn = tl.channel('verOn', 0);
  tl.tween(rowOn, 1, { at: voice.on(0, 'stream'), dur: 0.3, ease: ease.enter });
  tl.tween(rowIn, 1, { at: voice.on(0, 'stream'), dur: 1.2, ease: ease.enter });
  tl.tween(countOn, 1, { at: voice.on(0, 'twelve'), dur: 0.5, ease: ease.enter });
  tl.tween(keysHi, 1, { at: voice.on(0, 'four'), dur: 0.9, ease: ease.linear });
  tl.tween(verOn, 1, { at: voice.on(0, 'three'), dur: 0.5, ease: ease.enter });
  tl.tween(roundsHi, 1, { at: voice.on(0, 'new') , dur: 1.4, ease: ease.linear });
  tl.tween(latestOn, 1, { at: voice.on(0, 'answer'), dur: 0.5, ease: ease.enter });
  tl.tween(countOn, 0, { at: voice.at(1) + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(verOn, 0, { at: voice.at(1) + 0.4, dur: 0.5, ease: ease.enter });

  // line 1: blind adds
  const aName = tl.channel('aName', 0);
  const stackA = tl.channel('stackA', 0);
  tl.tween(aName, 1, { at: voice.on(1, 'blind'), dur: 0.5, ease: ease.enter });
  tl.tween(stackA, 1, { at: voice.on(1, 'three') - 0.3, dur: 0.5, ease: ease.enter });
  const land0 = voice.on(1, 'three');
  const landStep = (voice.end(1) - 0.1 - land0) / NW;
  for (let q = 0; q < NW; q++) tl.tween(wa, q + 1, { at: land0 + q * landStep, dur: landStep * 0.92, ease: ease.linear });
  tl.tween(rowOn, 0, { at: voice.end(1) + 0.1, dur: 0.3, ease: ease.enter });

  // line 2: read the latest values back
  const askA = tl.channel('askA', 0);
  const chipA = tl.channel('chipA', 0);
  const chipAVal = tl.channel('chipAVal', 0);
  const blend = tl.channel('blend', 0);
  const oldOn = tl.channel('oldOn', 0);
  tl.tween(askA, 1, { at: voice.on(2, 'ask'), dur: 1.6, ease: ease.linear });
  tl.tween(chipA, 1, { at: voice.on(2, 'average'), dur: 0.5, ease: ease.enter });
  tl.tween(chipAVal, AVG_ACC, { at: voice.on(2, 'average') + 0.2, dur: voice.on(2, 'nine') + 0.2 - voice.on(2, 'average') - 0.2, ease: ease.enter });
  tl.tween(blend, 1, { at: voice.on(2, 'blend'), dur: 1.0, ease: ease.move });
  tl.tween(oldOn, 1, { at: voice.on(2, 'old'), dur: 0.5, ease: ease.enter });

  // line 3: the delta rule asks first
  const l3 = voice.at(3);
  const chipASpot = tl.channel<Spot>('chipASpot', { x: 1080, y: 330 });
  const chipAMini = tl.channel('chipAMini', 0);
  const bName = tl.channel('bName', 0);
  const predOn = tl.channel('predOn', 0);
  const newOn = tl.channel('newOn', 0);
  const errOn = tl.channel('errOn', 0);
  const errLbl = tl.channel('errLbl', 0);
  const hoverA = tl.channel('hoverA', 0);
  tl.tween(stackA, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(oldOn, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(aName, 0, { at: l3, dur: 0.4, ease: ease.enter });
  tl.tween(aBox, A_THUMB, { at: voice.on(3, 'delta'), dur: 1.1, ease: ease.move });
  tl.tween(chipASpot, { x: 140, y: 400 }, { at: voice.on(3, 'delta'), dur: 1.1, ease: ease.move });
  tl.tween(chipAMini, 1, { at: voice.on(3, 'delta'), dur: 1.1, ease: ease.move });
  tl.tween(bOn, 1, { at: voice.on(3, 'delta') + 0.4, dur: 0.7, ease: ease.enter });
  tl.tween(bName, 1, { at: voice.on(3, 'delta') + 0.4, dur: 0.6, ease: ease.enter });
  tl.set(rowX, B_MAIN.x, l3);
  tl.tween(rowOn, 1, { at: voice.on(3, 'humility'), dur: 0.5, ease: ease.enter });
  const first4 = voice.on(3, 'before');
  for (let q = 0; q < 4; q++) tl.tween(wb, q + 1, { at: first4 + q * 0.42, dur: 0.4, ease: ease.linear });
  tl.tween(hoverA, 1, { at: voice.on(3, 'asks') , dur: 0.7, ease: ease.move });
  tl.tween(newOn, 1, { at: voice.on(3, 'asks'), dur: 0.5, ease: ease.enter });
  tl.tween(predOn, 1, { at: voice.on(3, 'predict') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(errOn, 1, { at: voice.on(3, 'difference') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(errLbl, 1, { at: voice.on(3, 'error'), dur: 0.4, ease: ease.enter });

  // line 4: the same twelve writes, corrected
  const stackB = tl.channel('stackB', 0);
  const sameOn = tl.channel('sameOn', 0);
  const corrOn = tl.channel('corrOn', 0);
  tl.tween(sameOn, 1, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  for (const ch of [predOn, newOn, errOn, errLbl]) tl.tween(ch, 0, { at: voice.on(4, 'when') - 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(stackB, 1, { at: voice.on(4, 'when') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(wb, 4.5, { at: voice.on(4, 'wrong'), dur: 0.9, ease: ease.linear });
  tl.tween(hoverA, 2, { at: voice.on(4, 'new') - 0.2, dur: 0.3, ease: ease.move });
  tl.tween(wb, 5, { at: voice.on(4, 'new'), dur: 0.8, ease: ease.linear });
  const rest0 = voice.on(4, 'correction');
  const restStep = (voice.end(4) + 0.6 - rest0) / 7;
  for (let q = 5; q < NW; q++) tl.tween(wb, q + 1, { at: rest0 + (q - 5) * restStep, dur: restStep * 0.92, ease: ease.linear });
  tl.tween(corrOn, 1, { at: voice.on(4, 'correction'), dur: 0.5, ease: ease.enter });
  tl.tween(rowOn, 0, { at: voice.end(4) + 0.7, dur: 0.3, ease: ease.enter });
  tl.tween(sameOn, 0, { at: voice.on(4, 'correction') - 0.35, dur: 0.3, ease: ease.enter });

  // line 5: read back
  const askB = tl.channel('askB', 0);
  const chipB = tl.channel('chipB', 0);
  const chipBVal = tl.channel('chipBVal', 0);
  const ghostsOn = tl.channel('ghostsOn', 0);
  tl.tween(askB, 1, { at: voice.on(5, 'read'), dur: 1.6, ease: ease.linear });
  tl.tween(chipB, 1, { at: voice.on(5, 'average'), dur: 0.5, ease: ease.enter });
  tl.tween(chipBVal, AVG_DELTA, { at: voice.on(5, 'average') + 0.2, dur: voice.on(5, 'nine') + 0.2 - voice.on(5, 'average') - 0.2, ease: ease.enter });
  tl.tween(ghostsOn, 1, { at: voice.on(5, 'stale'), dur: 0.6, ease: ease.enter });

  // line 6: the algebra
  const l6 = voice.at(6);
  const chipBSpot = tl.channel<Spot>('chipBSpot', { x: 1080, y: 410 });
  const eq1 = tl.channel('eq1', 0);
  const eq2 = tl.channel('eq2', 0);
  const shrink = tl.channel('shrink', 0); // 0 → 1 shrink along k, 1 → 2 write fresh
  const keyOn = tl.channel('keyOn', 0);
  const eraseHi = tl.channel('eraseHi', 0);
  const writeHi = tl.channel('writeHi', 0);
  const braceOn = tl.channel('braceOn', 0);
  for (const ch of [stackB, ghostsOn, corrOn, bName]) tl.tween(ch, 0, { at: l6, dur: 0.5, ease: ease.enter });
  tl.tween(aOn, 0, { at: l6, dur: 0.6, ease: ease.enter });
  tl.tween(chipA, 0, { at: l6, dur: 0.6, ease: ease.enter });
  tl.tween(bBox, B_SIDE, { at: l6 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(chipBSpot, { x: 254, y: 492 }, { at: l6 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(eq1, 1, { at: voice.on(6, 'algebra'), dur: 0.7, ease: ease.enter });
  tl.tween(eq2, 1, { at: voice.on(6, 'exactly') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(keyOn, 1, { at: voice.on(6, 'shrinking') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(eraseHi, 1, { at: voice.on(6, 'shrinking'), dur: 0.4, ease: ease.enter });
  tl.tween(shrink, 1, { at: voice.on(6, 'shrinking'), dur: 1.3, ease: ease.move });
  tl.tween(writeHi, 1, { at: voice.on(6, 'writing#2'), dur: 0.4, ease: ease.enter });
  tl.tween(shrink, 2, { at: voice.on(6, 'writing#2'), dur: 1.0, ease: ease.move });
  tl.tween(braceOn, 1, { at: voice.on(6, 'erase'), dur: 1.4, ease: ease.draw });
  tl.tween(eq1, 0, { at: voice.at(7) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(keyOn, 0, { at: voice.at(7) + 0.2, dur: 0.5, ease: ease.enter });

  // line 7: one knob
  const eqUp = tl.channel('eqUp', 0);
  const oldOut = tl.channel('oldOut', 0);
  const newIn = tl.channel('newIn', 0);
  const knob = tl.channel('knob', 0);
  const betaLbl = tl.channel('betaLbl', 0);
  const pin = tl.channel('pin', 0);
  tl.tween(eqUp, 1, { at: voice.at(7) + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(braceOn, 0, { at: voice.at(7) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(chipB, 0, { at: voice.end(6) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(eraseHi, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(writeHi, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(oldOut, 1, { at: voice.on(7, 'old'), dur: 0.5, ease: ease.enter });
  tl.tween(newIn, 1, { at: voice.on(7, 'new'), dur: 0.5, ease: ease.enter });
  tl.tween(knob, 1, { at: voice.on(7, 'share'), dur: 0.6, ease: ease.pop });
  tl.tween(betaLbl, 1, { at: voice.on(7, 'beta'), dur: 0.4, ease: ease.enter });
  tl.tween(pin, 1, { at: voice.on(7, 'keep'), dur: 0.5, ease: ease.pop });

  // line 8: side by side
  const l8 = voice.at(8);
  const fin = tl.channel('fin', 0);
  const finA = tl.channel('finA', 0);
  const finB = tl.channel('finB', 0);
  const bridge = tl.channel('bridge', 0);
  const reads = tl.channel('reads', 0);
  for (const ch of [eq2, oldOut, newIn, knob, betaLbl, pin]) tl.tween(ch, 0, { at: l8 - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(bBox, B_FINAL, { at: l8 - 0.4, dur: 1.2, ease: ease.move });
  tl.set(aBox, A_FINAL, l8 - 0.4);
  tl.tween(aOn, 1, { at: l8 - 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(fin, 1, { at: l8 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(finA, 1, { at: voice.on(8, 'point#1'), dur: 0.5, ease: ease.enter });
  tl.tween(finB, 1, { at: voice.on(8, 'point#2'), dur: 0.5, ease: ease.enter });
  tl.tween(bridge, 1, { at: voice.on(8, 'same'), dur: 0.6, ease: ease.enter });
  tl.tween(reads, 1, { at: voice.on(8, 'reads'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, aOn, aBox, bOn, bBox, wa, wb, rowOn, rowX, exOn,
    rowIn, keysHi, roundsHi, latestOn, countOn, verOn,
    aName, stackA, askA, chipA, chipAVal, blend, oldOn,
    chipASpot, chipAMini, bName, predOn, newOn, errOn, errLbl, hoverA,
    stackB, sameOn, corrOn, askB, chipB, chipBVal, ghostsOn,
    chipBSpot, eq1, eq2, shrink, keyOn, eraseHi, writeHi, braceOn,
    eqUp, oldOut, newIn, knob, betaLbl, pin,
    fin, finA, finB, bridge, reads,
  };
}
const scene = buildScene();

const wipe = (f: number, i: number, j: number) => clamp01(f * 1.7 - ((i + j) / 30) * 0.7);
function blindValues(w: number): Mat {
  const q = Math.min(NW, Math.floor(w));
  const f = w - q;
  if (q >= NW || f <= 0) return ACC[q];
  return ACC[q].map((r, i) => r.map((x, j) => x + (ACC[q + 1][i][j] - x) * wipe(f, i, j)));
}
function deltaValues(w: number, shrink: number): Mat {
  if (shrink > 0) {
    if (shrink <= 1) return S_END.map((r, i) => r.map((x, j) => lerp(x, SHRUNK[i][j], shrink)));
    return SHRUNK.map((r, i) => r.map((x, j) => lerp(x, REWRITTEN[i][j], shrink - 1)));
  }
  const q = Math.min(NW, Math.floor(w));
  const f = w - q;
  if (q >= NW || f <= 0) return DELTA[q];
  const E = ERASED[q + 1];
  if (f < 0.5) return DELTA[q].map((r, i) => r.map((x, j) => x + (E[i][j] - x) * wipe(f * 2, i, j)));
  return E.map((r, i) => r.map((x, j) => x + (DELTA[q + 1][i][j] - x) * wipe(f * 2 - 1, i, j)));
}

const TILE = 44;
const tileX = (x0: number, i: number) => x0 + i * 52 + Math.floor(i / 4) * 26;
const ROW_Y = 62;

/** the queue of twelve writes along the top; a tile flies into the grid's key edge as it lands */
function TileRow({ s, w, box, hover }: { s: SceneState; w: number; box: Box; hover: number }) {
  const rowOn = s.get(scene.rowOn);
  if (rowOn <= 0.01) return null;
  const rowIn = s.get(scene.rowIn);
  const x0 = s.get(scene.rowX);
  const keysHi = s.get(scene.keysHi);
  const roundsHi = s.get(scene.roundsHi);
  const latest = s.get(scene.latestOn);
  const H = box.p * D;
  const items: ReactNode[] = [];
  for (let i = 0; i < NW; i++) {
    const ki = STREAM[i].ki;
    const inU = stag(rowIn, i, NW, 3);
    let land = clamp01(w - i);
    // the fifth tile hovers at the key edge while the delta rule asks (line 3), then lands (line 4)
    let x = tileX(x0, i) + (1 - inU) * 120;
    let y = ROW_Y;
    let sc = 1;
    if (i === 4 && hover > 0) {
      const hv = Math.min(1, hover);
      x = lerp(x, box.x - TILE - 26, hv);
      y = lerp(y, box.y + H / 2 - TILE / 2, hv);
      if (hover > 1) land = Math.max(land, 0);
    }
    if (land >= 0.999) continue;
    if (land > 0) {
      const u = clamp01(land * 2.2);
      x = lerp(x, box.x - TILE / 2, u);
      y = lerp(y, box.y + H / 2 - TILE / 2, u);
      sc = lerp(1, 0.8, u);
    }
    const r = Math.floor(i / 4);
    const hiK = keysHi > 0 && keysHi < 1 ? bump(clamp01(keysHi * 4 - ki)) * (r === 0 ? 1 : 0) : 0;
    const hiR = roundsHi > 0 && roundsHi < 1 ? bump(clamp01(roundsHi * 3 - r)) : 0;
    const isLatest = r === 2 ? latest : 0;
    const op = inU * (land > 0 ? 1 - clamp01(land * 3 - 1.4) : 1);
    items.push(
      <g key={i} opacity={op} transform={`translate(${x + TILE / 2} ${y + TILE / 2 - 8 * Math.max(hiK, hiR)}) scale(${sc})`}>
        <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE} rx={9} fill={mix('#123433', '#1d5c57', Math.max(hiK, hiR))} stroke={isLatest > 0.01 ? mix('#2a8f86', VAL, isLatest) : '#2a8f86'} strokeWidth={isLatest > 0.01 ? 2 + isLatest : 2} />
        <text x={0} y={6} fontSize={24} fontWeight={700} fill={KEY} textAnchor="middle" fontFamily="sans-serif">
          {LETTERS[ki]}
        </text>
        <rect x={-14} y={11} width={28} height={4} rx={2} fill={VAL} opacity={0.85} />
      </g>,
    );
  }
  const endX = tileX(x0, NW - 1) + TILE + 18;
  return (
    <g opacity={rowOn}>
      {items}
      <Txt x={endX} y={ROW_Y + 30} size={28} anchor="start" color={VAL} opacity={latest * clamp01(1 - w + 8) * (x0 === A_MAIN.x ? 1 : 0)}>
        ← latest
      </Txt>
    </g>
  );
}

/** per key, the versions the grid holds: blind keeps all three, the delta rule erases the old on the way in */
function Stacks({ s, mode, x, y, on }: { s: SceneState; mode: 'blind' | 'delta'; x: number; y: number; on: number }) {
  if (on <= 0.01) return null;
  const w = mode === 'blind' ? s.get(scene.wa) : s.get(scene.wb);
  const blend = mode === 'blind' ? s.get(scene.blend) : 0;
  const ask = mode === 'blind' ? s.get(scene.askA) : s.get(scene.askB);
  const ghosts = mode === 'delta' ? s.get(scene.ghostsOn) : 0;
  const oldOn = mode === 'blind' ? s.get(scene.oldOn) : 0;
  const items: ReactNode[] = [];
  const BW = 50;
  for (let ki = 0; ki < NK; ki++) {
    const ry = y + ki * 48;
    const hi = ask > 0 && ask < 1 ? bump(clamp01(ask * 4 - ki)) : 0;
    items.push(
      <Txt key={`l${ki}`} x={x} y={ry + 12} size={32} color={mix('#2dd4bf', '#ffffff', hi)} weight={700}>
        {LETTERS[ki]}
      </Txt>,
    );
    for (let r = 0; r < 3; r++) {
      const q = r * NK + ki;
      const written = mode === 'blind' ? clamp01((w - q) * 2) : clamp01((w - q - 0.5) * 2);
      const next = q + NK;
      const sup = r < 2 ? (mode === 'blind' ? clamp01((w - next) * 2) : clamp01((w - next) * 2)) : 0;
      if (written <= 0.01) continue;
      if (mode === 'blind') {
        const gap = lerp(8, 0, blend);
        const bx = x + 30 + r * (BW + gap);
        items.push(
          <rect key={`b${ki}-${r}`} x={bx} y={ry - 16} width={BW * written} height={34} rx={lerp(7, 2, blend)} fill={mix(VAL, OLD, sup)} stroke={hi > 0.1 ? '#ffffff' : 'none'} strokeOpacity={hi} />,
        );
      } else {
        const bx = x + 30;
        if (sup > 0 && sup < 0.999) {
          items.push(
            <rect key={`e${ki}-${r}`} x={bx} y={ry - 16 + 17 * sup} width={BW} height={34 * (1 - sup)} rx={7} fill={mix(VAL, TROUBLE, Math.min(1, sup * 3))} />,
          );
        } else if (sup <= 0) {
          items.push(<rect key={`b${ki}-${r}`} x={bx} y={ry - 16} width={BW * written} height={34} rx={7} fill={VAL} stroke={hi > 0.1 ? '#ffffff' : 'none'} strokeOpacity={hi} />);
        }
        if (sup >= 0.999 && ghosts > 0.01) {
          const gx = x + 30 + (2 - r) * (BW + 8);
          items.push(
            <g key={`g${ki}-${r}`} opacity={ghosts}>
              <rect x={gx} y={ry - 16} width={BW} height={34} rx={7} fill="none" stroke={OLD} strokeWidth={2} strokeDasharray="5 4" />
              <line x1={gx + 4} y1={ry + 14} x2={gx + BW - 4} y2={ry - 12} stroke={TROUBLE} strokeWidth={3} />
            </g>,
          );
        }
      }
    }
  }
  return (
    <g opacity={on}>
      <Txt x={x - 18} y={y - 44} size={26} anchor="start" color={SOFT} weight={600}>
        {mode === 'blind' ? 'versions held' : 'versions held'}
      </Txt>
      {items}
      {oldOn > 0.01 && (
        <g opacity={oldOn}>
          <Txt x={x + 30 + BW} y={y - 22} size={22} color={DIM} weight={600}>
            old
          </Txt>
          <Txt x={x + 30 + BW * 2.5} y={y - 22} size={22} color={VAL} weight={600}>
            latest
          </Txt>
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const aBox = s.get(scene.aBox);
  const bBox = s.get(scene.bBox);
  const aOn = s.get(scene.aOn);
  const bOn = s.get(scene.bOn);
  const wa = s.get(scene.wa);
  const wb = s.get(scene.wb);
  const shrink = s.get(scene.shrink);
  const hoverA = s.get(scene.hoverA);
  const inBlind = s.get(scene.bOn) < 0.5;
  const aW = aBox.p * D;
  const bW = bBox.p * D;
  const chipASpot = s.get(scene.chipASpot);
  const mini = s.get(scene.chipAMini);
  const chipBSpot = s.get(scene.chipBSpot);
  const fin = s.get(scene.fin);
  const keyOn = s.get(scene.keyOn);
  const eraseHi = s.get(scene.eraseHi);
  const writeHi = s.get(scene.writeHi);

  // key-row glow on the delta grid while it is being asked (line 5) or shrunk along k (line 6)

  return (
    <g>
      {/* blind grid */}
      <MemoryGrid id="explained-delta-rule-2-a" x={aBox.x} y={aBox.y} values={blindValues(wa)} heat={HEAT} pitch={aBox.p} life={life} opacity={aOn} sheets={Math.min(12, wa) * (aBox.p / 22)} />
      <Txt x={640} y={220} size={40} anchor="start" opacity={s.get(scene.aName)}>
        blind add
      </Txt>
      {s.get(scene.aName) > 0.01 && <MathLabel tex="S + k\,v^{\top}" x={640} y={262} fontSize={30} anchor="start" color={SOFT} opacity={s.get(scene.aName)} />}
      <Stacks s={s} mode="blind" x={660} y={350} on={s.get(scene.stackA)} />
      <RecallChip
        id="explained-delta-rule-2-ca"
        x={chipASpot.x}
        y={chipASpot.y}
        w={lerp(240, 170, mini)}
        h={lerp(124, 88, mini)}
        size={lerp(84, 56, mini)}
        label={mini > 0.5 ? 'blind add' : 'recall of latest'}
        value={s.get(scene.chipAVal).toFixed(2)}
        opacity={s.get(scene.chipA) * (1 - fin)}
      />

      {/* delta grid */}
      <MemoryGrid id="explained-delta-rule-2-b" x={bBox.x} y={bBox.y} values={deltaValues(wb, shrink)} heat={HEAT} pitch={bBox.p} life={life} opacity={bOn} sheets={Math.min(12, Math.floor(wb + 0.5)) * (bBox.p / 22)} />
      <Txt x={700} y={214} size={40} anchor="start" opacity={s.get(scene.bName) * (1 - fin)}>
        delta rule
      </Txt>
      <Txt x={700} y={256} size={26} anchor="start" color={SOFT} weight={500} opacity={s.get(scene.sameOn) * s.get(scene.bName)}>
        same 12 writes · same size
      </Txt>
      <Txt x={700} y={256} size={26} anchor="start" color={RIGHT_SOFT} weight={600} opacity={s.get(scene.corrOn) * (1 - s.get(scene.sameOn)) * s.get(scene.bName)}>
        correction, not accumulation
      </Txt>
      <Stacks s={s} mode="delta" x={720} y={350} on={s.get(scene.stackB)} />
      <RecallChip
        id="explained-delta-rule-2-cb"
        x={chipBSpot.x}
        y={chipBSpot.y}
        w={lerp(240, 200, clamp01((1080 - chipBSpot.x) / 860))}
        h={lerp(124, 100, clamp01((1080 - chipBSpot.x) / 860))}
        size={lerp(84, 64, clamp01((1080 - chipBSpot.x) / 860))}
        label={chipBSpot.x < 600 ? 'delta rule' : 'recall of latest'}
        value={s.get(scene.chipBVal).toFixed(2)}
        opacity={s.get(scene.chipB) * (1 - fin)}
      />

      <TileRow s={s} w={inBlind ? wa : wb} box={inBlind ? aBox : bBox} hover={inBlind ? 0 : hoverA} />

      {/* line 0 counts */}
      <Txt x={660} y={240} size={48} anchor="start" weight={700} opacity={s.get(scene.countOn)}>
        12 writes
      </Txt>
      <Txt x={660} y={290} size={30} anchor="start" color={SOFT} weight={500} opacity={s.get(scene.verOn)}>
        4 keys × 3 versions
      </Txt>
      <Txt x={660} y={340} size={30} anchor="start" color={VAL} weight={600} opacity={s.get(scene.latestOn) * s.get(scene.verOn)}>
        answer with the latest
      </Txt>

      {/* line 3: new value, prediction, error */}
      <AskBars s={s} />

      {/* line 6 key along the delta grid */}
      <VecBar x={bBox.x} y={bBox.y} values={KEYS[0]} pitch={bBox.p} side="left" color={KEY} scale={50} gap={8} depth={34} opacity={keyOn * (1 - fin)} />

      <Equations s={s} eraseHi={eraseHi} writeHi={writeHi} />

      {/* line 8: side by side */}
      <Final s={s} aW={aW} bW={bW} />

      <Txt x={640} y={576} size={22} color={DIM} weight={500} opacity={s.get(scene.exOn)}>
        made-up values, an example · our own small run
      </Txt>
    </g>
  );
}

const RIGHT_SOFT = '#6ee7b7';

function AskBars({ s }: { s: SceneState }) {
  const newOn = s.get(scene.newOn);
  const predOn = s.get(scene.predOn);
  const errOn = s.get(scene.errOn);
  const errLbl = s.get(scene.errLbl);
  if (newOn <= 0.01 && predOn <= 0.01) return null;
  const x0 = 700;
  const P = 20;
  return (
    <g>
      <g opacity={newOn}>
        <Txt x={x0} y={300} size={26} anchor="start" color={VAL}>
          new value for A
        </Txt>
        <VecBar x={x0} y={370} values={NEW5} pitch={P} side="top" color={VAL} scale={55} gap={0} depth={56} />
      </g>
      <g opacity={predOn}>
        <Txt x={x0} y={384} size={26} anchor="start" color={SOFT}>
          prediction (what it holds)
        </Txt>
        <VecBar x={x0} y={454} values={PRED5} pitch={P} side="top" color={VAL} scale={55} gap={0} depth={56} ghost />
      </g>
      {errOn > 0.01 && (
        <g opacity={Math.min(1, errOn * 1.5)}>
          <Txt x={x0} y={468} size={26} anchor="start" color={ERRC} opacity={errLbl > 0 ? 1 : 0.0001 + errOn}>
            {errLbl > 0.5 ? 'error = new − prediction' : 'new − prediction'}
          </Txt>
          <VecBar x={x0} y={538} values={ERR5} pitch={P} side="top" color={ERRC} scale={42} gap={0} depth={56} reveal={errOn} />
        </g>
      )}
    </g>
  );
}

function Equations({ s, eraseHi, writeHi }: { s: SceneState; eraseHi: number; writeHi: number }) {
  const eq1 = s.get(scene.eq1);
  const eq2 = s.get(scene.eq2);
  if (eq1 <= 0.01 && eq2 <= 0.01) return null;
  const up = s.get(scene.eqUp);
  const brace = s.get(scene.braceOn);
  const oldOut = s.get(scene.oldOut);
  const newIn = s.get(scene.newIn);
  const knob = s.get(scene.knob);
  const betaLbl = s.get(scene.betaLbl);
  const pin = s.get(scene.pin);
  const life = s.get(scene.life);
  const y2 = lerp(310, 200, up);
  // equation 2 pieces, left to right
  const xE = 680;
  const xPlus = 885;
  const xW = 985;
  const eraseCol = mix('#e6edf6', TROUBLE, eraseHi);
  const writeCol = mix('#e6edf6', RIGHT_SOFT, writeHi);
  const turn = Math.sin(life * 0.9) * 0.5;
  return (
    <g>
      {eq1 > 0.01 && (
        <g opacity={eq1}>
          <MathLabel tex="S + \beta\,k\,(v - S^{\top}k)^{\top}" x={790} y={190} fontSize={46} />
          <Txt x={790} y={128} size={26} color={SOFT} weight={500}>
            write the error
          </Txt>
        </g>
      )}
      {eq2 > 0.01 && (
        <g opacity={eq2}>
          <MathLabel tex="=" x={470} y={y2} fontSize={46} opacity={1 - up} />
          <MathLabel tex="(I - \beta\,k\,k^{\top})\,S" x={xE} y={y2} fontSize={46} color={eraseCol} />
          <MathLabel tex="+" x={xPlus} y={y2} fontSize={46} />
          <MathLabel tex="\beta\,k\,v^{\top}" x={xW} y={y2} fontSize={46} color={writeCol} />
          <Txt x={xE} y={y2 + 66} size={28} color={TROUBLE} opacity={Math.max(eraseHi, oldOut)}>
            {oldOut > 0.5 ? 'old goes out' : 'erase along k'}
          </Txt>
          <Txt x={xW} y={y2 + 66} size={28} color={RIGHT_SOFT} opacity={Math.max(writeHi, newIn)}>
            {newIn > 0.5 ? 'new comes in' : 'write fresh'}
          </Txt>
          {brace > 0.01 && (
            <g>
              <path d={`M${xE - 120} ${y2 + 90} v10 H${lerp(xE - 120, xW + 70, brace)} v-10`} fill="none" stroke={PURPLE_LIT} strokeWidth={3} />
              <Txt x={(xE + xW) / 2 - 20} y={y2 + 136} size={28} color={PURPLE_LIT} opacity={clamp01(brace * 2 - 1)}>
                erase + write, one line
              </Txt>
            </g>
          )}
          {knob > 0.01 && (
            <g opacity={Math.min(1, knob)}>
              <line x1={835} y1={400} x2={xE - 64} y2={y2 + 34} stroke={PURPLE_LIT} strokeWidth={2.5} strokeDasharray="6 5" />
              <line x1={835} y1={400} x2={xW - 26} y2={y2 + 34} stroke={PURPLE_LIT} strokeWidth={2.5} strokeDasharray="6 5" />
              <g transform={`translate(835 430) scale(${lerp(0.6, 1, Math.min(1, knob))})`}>
                <circle r={52} fill="#241a36" stroke={PURPLE_LIT} strokeWidth={3} />
                <circle r={40} fill="none" stroke={PURPLE_LIT} strokeOpacity={0.35} strokeWidth={8} strokeDasharray="2 9" />
                <line x1={0} y1={0} x2={38 * Math.sin(turn)} y2={-38 * Math.cos(turn)} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" />
                <circle r={pin > 0.01 ? 9 * pin : 0} fill={PURPLE_LIT} />
              </g>
              <Txt x={920} y={444} size={44} anchor="start" color={INK} opacity={betaLbl}>
                β
              </Txt>
              <Txt x={962} y={442} size={28} anchor="start" color={SOFT} weight={500} opacity={betaLbl}>
                one knob for both
              </Txt>
            </g>
          )}
        </g>
      )}
    </g>
  );
}

function Final({ s, aW, bW }: { s: SceneState; aW: number; bW: number }) {
  const fin = s.get(scene.fin);
  if (fin <= 0.01) return null;
  const finA = s.get(scene.finA);
  const finB = s.get(scene.finB);
  const bridge = s.get(scene.bridge);
  const reads = s.get(scene.reads);
  const aCx = A_FINAL.x + aW / 2;
  const bCx = B_FINAL.x + bW / 2;
  return (
    <g opacity={fin}>
      <Txt x={640} y={88} size={30} color={SOFT} weight={600}>
        recall of the latest values
      </Txt>
      <RecallChip id="explained-delta-rule-2-fa" x={140} y={310} w={200} h={120} size={76} label="blind add" value={AVG_ACC.toFixed(2)} valueColor={VAL} opacity={finA} />
      <RecallChip id="explained-delta-rule-2-fb" x={1140} y={310} w={200} h={120} size={76} label="delta rule" value={AVG_DELTA.toFixed(2)} opacity={finB} />
      <g opacity={bridge}>
        <Txt x={640} y={286} size={24} color={SOFT} weight={500}>
          same
        </Txt>
        <Txt x={640} y={316} size={24} color={SOFT} weight={500}>
          stream
        </Txt>
        <path d="M600 334 H680" stroke={SOFT} strokeWidth={2} markerEnd="" />
      </g>
      <Txt x={aCx} y={492} size={28} color={SOFT} weight={500} opacity={reads}>
        just adds
      </Txt>
      <Txt x={bCx} y={492} size={28} color={RIGHT_SOFT} opacity={reads}>
        reads before it writes
      </Txt>
    </g>
  );
}

export const vizScene = () => scene;

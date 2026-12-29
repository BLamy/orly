// Jeva: Fresh Decisions, chapter 1: a round plane where the white request arrow is refined against fixed option
// arrows; a third option tips the state up or down (seen in a magnifying lens) and reverses the winner.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  CastDefs,
  Crown,
  DIM,
  EncoderGate,
  GOLD,
  INK,
  Label,
  MemoryRow,
  OPT,
  OptionDisc,
  Padlock,
  REQ,
  ReqArrow,
  SOFT,
  TextSlip,
  bump,
  cellX,
  clamp01,
  lerp,
  smooth,
  stag,
  textWidth,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'jeva-fresh-decisions-1';

// ── the paper's Proposition 1 construction, computed exactly ─────────────────
// One 2-D head, identity projections, z0=(1,0), A=(4,3)/5, B=(4,-3)/5, C±=(3,±4)/5,
// tau_set = 3/20 and alpha = 1/20. An existence construction, not a trained model's output.
type V2 = readonly [number, number];
const TAU_SET = 3 / 20;
const ALPHA = 1 / 20;
const Z0: V2 = [1, 0];
const VA: V2 = [4 / 5, 3 / 5];
const VB: V2 = [4 / 5, -3 / 5];
const VC: V2 = [3 / 5, 4 / 5];
const VD: V2 = [-4 / 5, -3 / 5]; // an option far from the request, for the last point
const dot = (a: V2, b: V2) => a[0] * b[0] + a[1] * b[1];
function refine(z0: V2, us: V2[]) {
  const logits = us.map((u) => dot(z0, u) / TAU_SET);
  const mx = Math.max(...logits);
  const ex = logits.map((l) => Math.exp(l - mx));
  const sum = ex.reduce((p, c) => p + c, 0);
  const w = ex.map((e) => e / sum);
  const m: V2 = [us.reduce((p, u, i) => p + w[i] * u[0], 0), us.reduce((p, u, i) => p + w[i] * u[1], 0)];
  const z1: V2 = [z0[0] + ALPHA * m[0], z0[1] + ALPHA * m[1]];
  return { w, m, z1 };
}
const AB = refine(Z0, [VA, VB]); // weights 0.5 / 0.5, message (0.8, 0), state (1.04, 0)
const PLUS = refine(Z0, [VA, VB, VC]); // weights 0.442 / 0.442 / 0.116, state (1.0388, +0.0046)
const W_AB = AB.w[0];
const W_A3 = PLUS.w[0];
const W_C3 = PLUS.w[2];
const GAP = dot(VA, PLUS.z1) - dot(VB, PLUS.z1); // = 24·α·t/25 ≈ 0.0056
const GAP_TXT = GAP.toFixed(4);

// ── the plane ─────────────────────────────────────────────────────────────────
const CX = 610;
const CY = 300;
const RU = 205; // one unit
const DISC_R = 245;
const P = (v: V2): [number, number] => [CX + v[0] * RU, CY - v[1] * RU];
const OPT_R = 20;
const dotRand = mulberry32(9090);
const STARS = Array.from({ length: 80 }, () => {
  const a = dotRand() * Math.PI * 2;
  const r = Math.sqrt(dotRand()) * (DISC_R - 14);
  return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r, r: 0.8 + dotRand() * 1.3, ph: dotRand() * 6.28 };
});
const TICKS = Array.from({ length: 72 }, (_, i) => (i / 72) * Math.PI * 2);

// ── the lens: the arrow's tip, magnified the same on both axes ────────────────
const LX = 1070;
const LY = 300;
const LR = 150;
const LWIN = 1.039; // world x at the lens centre
const LS = 11000; // px per unit inside the lens
const lensP = (x: number, y: number): [number, number] => [LX + (x - LWIN) * LS, LY - y * LS];

// ── memory rows ───────────────────────────────────────────────────────────────
const MX = 56;
const ROW_Y = (slot: number) => 200 + slot * 96;
const CW = 76;
const CH = 52;
const CELL0 = cellX(MX, 0, CW, CH) - CW / 2; // left edge of the vector cell
const W_SCALE = 240; // a weight of 1 is as long as the three cells

// ── the encoder lane (line 1) ─────────────────────────────────────────────────
const GATE_X = 890;
const CARD_X = 925;
const CARDS = [
  { y: 165, text: 'Request: …', color: REQ, to: P(Z0) },
  { y: 285, text: 'Option for choice: A', color: OPT.A, to: P(VA) },
  { y: 355, text: 'Option for choice: B', color: OPT.B, to: P(VB) },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const L = voice.on.bind(voice);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const plane = tl.channel('plane', 0);
  tl.tween(plane, 1, { at: 0, dur: 0.5, ease: ease.enter });

  // line 0 — the request changes, the options stay
  const sway = tl.channel('sway', 0);
  tl.tween(sway, 1, { at: L(0, 'changing'), dur: 0.5, ease: ease.enter });
  tl.tween(sway, 0, { at: 4.6, dur: 0.9, ease: ease.move });
  const optIn = tl.channel('optIn', 0);
  tl.tween(optIn, 1, { at: L(0, 'options') - 0.1, dur: 0.8, ease: ease.enter });
  const lab0 = tl.channel('lab0', 0);
  tl.tween(lab0, 1, { at: L(0, 'changing'), dur: 0.4, ease: ease.enter });
  tl.tween(lab0, 0, { at: voice.at(1) + 0.05, dur: 0.4, ease: ease.move });
  const lab0b = tl.channel('lab0b', 0);
  tl.tween(lab0b, 1, { at: L(0, 'options'), dur: 0.4, ease: ease.enter });
  tl.tween(lab0b, 0, { at: voice.at(1) + 0.6, dur: 0.4, ease: ease.move });

  // line 1 — one shared encoder
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: L(1, 'same'), dur: 0.6, ease: ease.enter });
  tl.tween(gate, 0, { at: voice.end(1) + 0.9, dur: 0.5, ease: ease.move });
  const cardIn = [
    tl.channel('card0', 0),
    tl.channel('card1', 0),
    tl.channel('card2', 0),
  ];
  const pass = [tl.channel('pass0', 0), tl.channel('pass1', 0), tl.channel('pass2', 0)];
  const cardAt = [L(1, 'reads'), L(1, 'each'), L(1, 'separately')];
  cardAt.forEach((t, i) => {
    tl.tween(cardIn[i], 1, { at: t - 0.45, dur: 0.45, ease: ease.enter });
    tl.tween(pass[i], 1, { at: t, dur: 0.9, ease: ease.move });
    tl.tween(cardIn[i], 0, { at: voice.end(1) + 0.9, dur: 0.5, ease: ease.move });
  });
  const typeHi = tl.channel('typeHi', 0);
  tl.tween(typeHi, 1, { at: L(1, 'type'), dur: 0.35, ease: ease.enter });
  tl.tween(typeHi, 0, { at: voice.end(1) + 0.9, dur: 0.5, ease: ease.move });
  const textHi = tl.channel('textHi', 0);
  tl.tween(textHi, 1, { at: L(1, 'text'), dur: 0.35, ease: ease.enter });
  tl.tween(textHi, 0, { at: voice.end(1) + 0.9, dur: 0.5, ease: ease.move });
  const barrier = tl.channel('barrier', 0);
  tl.tween(barrier, 1, { at: L(1, 'no current') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(barrier, 0, { at: voice.end(1) + 0.9, dur: 0.5, ease: ease.move });

  // line 2 — the option vectors become a memory
  const memFly = tl.channel('memFly', 0);
  tl.tween(memFly, 1, { at: L(2, 'become'), dur: 1.1, ease: ease.move });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: L(2, 'memory'), dur: 0.5, ease: ease.enter });
  const keyIn = tl.channel('keyIn', 0);
  tl.tween(keyIn, 1, { at: L(2, 'keys'), dur: 0.5, ease: ease.enter });
  const valIn = tl.channel('valIn', 0);
  tl.tween(valIn, 1, { at: L(2, 'values'), dur: 0.5, ease: ease.enter });
  const proj = tl.channel('proj', 0);
  tl.tween(proj, 1, { at: L(2, 'projects'), dur: 1.2, ease: ease.linear });
  const keepLock = tl.channel('keepLock', 0);
  tl.tween(keepLock, 1, { at: L(2, 'without'), dur: 1.6, ease: ease.linear });
  const headers = tl.channel('headers', 1);
  tl.tween(headers, 0, { at: voice.at(4) + 0.2, dur: 0.5, ease: ease.move });

  // line 3 — query, weights, message, a small step
  const query = tl.channel('query', 0);
  tl.tween(query, 1, { at: L(3, 'supplies'), dur: 0.8, ease: ease.draw });
  tl.tween(query, 0, { at: voice.end(3) + 0.4, dur: 0.5, ease: ease.move });
  const wIn = tl.channel('wIn', 0);
  tl.tween(wIn, 1, { at: L(3, 'weights'), dur: 0.8, ease: ease.enter });
  const wLab = tl.channel('wLab', 0);
  tl.tween(wLab, 1, { at: L(3, 'weights'), dur: 0.4, ease: ease.enter });
  tl.tween(wLab, 0, { at: voice.at(4) + 0.4, dur: 0.4, ease: ease.move });
  const msg = tl.channel('msg', 0);
  tl.tween(msg, 1, { at: L(3, 'weighted'), dur: 1.0, ease: ease.move });
  const msgVis = tl.channel('msgVis', 1);
  tl.tween(msgVis, 0, { at: L(4, 'Two') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(msgVis, 1, { at: L(5, 'pulls'), dur: 1.0, ease: ease.enter });
  tl.tween(msgVis, 0, { at: L(7, 'reading'), dur: 0.5, ease: ease.move });
  tl.tween(msgVis, 1, { at: L(8, 'weighted'), dur: 0.6, ease: ease.enter });
  const msgLab = tl.channel('msgLab', 0);
  tl.tween(msgLab, 1, { at: L(3, 'sum'), dur: 0.4, ease: ease.enter });
  tl.tween(msgLab, 0, { at: voice.at(4) + 0.4, dur: 0.4, ease: ease.move });
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: L(3, 'nudges'), dur: 0.9, ease: ease.move });
  const stepLab = tl.channel('stepLab', 0);
  tl.tween(stepLab, 1, { at: L(3, 'nudges') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(stepLab, 0, { at: voice.at(4) + 0.4, dur: 0.4, ease: ease.move });

  // line 4 — the paper's own example, a tie
  const tag = tl.channel('tag', 0);
  tl.tween(tag, 1, { at: L(4, 'paper') - 0.05, dur: 0.5, ease: ease.enter });
  const coords = tl.channel('coords', 0);
  tl.tween(coords, 1, { at: L(4, 'two'), dur: 0.5, ease: ease.enter });
  tl.tween(coords, 0, { at: voice.at(5) - 0.1, dur: 0.4, ease: ease.move });
  const projTie = tl.channel('projTie', 0);
  tl.tween(projTie, 1, { at: L(4, 'initially'), dur: 0.7, ease: ease.draw });
  tl.tween(projTie, 0, { at: L(5, 'pulls'), dur: 0.5, ease: ease.move });
  const lens = tl.channel('lens', 0);
  tl.tween(lens, 1, { at: L(4, 'initially'), dur: 0.8, ease: ease.enter });
  const tieLab = tl.channel('tieLab', 0);
  tl.tween(tieLab, 1, { at: L(4, 'tie'), dur: 0.4, ease: ease.enter });
  tl.tween(tieLab, 0, { at: L(5, 'pulls'), dur: 0.4, ease: ease.move });
  const magLab = tl.channel('magLab', 0);
  tl.tween(magLab, 1, { at: L(4, 'initially') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(magLab, 0, { at: L(5, 'upper'), dur: 0.4, ease: ease.move });

  // line 5 — a third option above the axis
  const cShow = tl.channel('cShow', 0);
  tl.tween(cShow, 1, { at: L(5, 'third') + 0.1, dur: 0.6, ease: ease.enter });
  const cRow = tl.channel('cRow', 0);
  tl.tween(cRow, 1, { at: L(5, 'above'), dur: 0.9, ease: ease.move });
  const cOn = tl.channel('cOn', 0);
  tl.tween(cOn, 1, { at: L(5, 'pulls'), dur: 1.3, ease: ease.move });
  const wNum = tl.channel('wNum', 0);
  tl.tween(wNum, 1, { at: L(5, 'upward'), dur: 0.4, ease: ease.enter });
  const cy = tl.channel('cy', 1);
  const sg = tl.channel('sg', 1);
  const crown = tl.channel('crown', 0);
  const crownSide = tl.channel('crownSide', 1);
  tl.tween(crown, 1, { at: L(5, 'wins') - 0.1, dur: 0.5, ease: ease.pop });
  const winA = tl.channel('winA', 0);
  tl.tween(winA, 1, { at: L(5, 'wins') - 0.1, dur: 0.4, ease: ease.enter });
  const unmoved = tl.channel('unmoved', 0);
  tl.tween(unmoved, 1, { at: L(5, 'neither'), dur: 0.5, ease: ease.enter });
  tl.tween(unmoved, 0, { at: voice.end(5) + 1.8, dur: 0.4, ease: ease.move });

  // line 6 — reflect only the third option
  tl.tween(cy, -1, { at: L(6, 'reflection') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(sg, -1, { at: L(6, 'state'), dur: 1.0, ease: ease.move });
  const ghostUp = tl.channel('ghostUp', 0);
  tl.tween(ghostUp, 1, { at: L(6, 'state'), dur: 0.5, ease: ease.enter });
  tl.tween(winA, 0.6, { at: L(6, 'state'), dur: 0.5, ease: ease.move });
  tl.tween(crownSide, -1, { at: L(6, 'wins') - 0.1, dur: 0.6, ease: ease.move });
  const winB = tl.channel('winB', 0);
  tl.tween(winB, 1, { at: L(6, 'wins') - 0.1, dur: 0.4, ease: ease.enter });

  // line 7 — the reversal needs the whole set
  const liveTip = tl.channel('liveTip', 1);
  const ghostDown = tl.channel('ghostDown', 0);
  tl.tween(liveTip, 0, { at: L(7, 'reversal'), dur: 0.5, ease: ease.move });
  tl.tween(ghostDown, 1, { at: L(7, 'reversal'), dur: 0.5, ease: ease.enter });
  tl.tween(winA, 1, { at: L(7, 'reversal'), dur: 0.4, ease: ease.enter });
  tl.tween(crown, 0, { at: L(7, 'reversal'), dur: 0.4, ease: ease.move });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: L(7, 'reading'), dur: 1.0, ease: ease.draw });
  const setLab = tl.channel('setLab', 0);
  tl.tween(setLab, 1, { at: L(7, 'reading'), dur: 0.4, ease: ease.enter });
  const alone = tl.channel('alone', 0);
  tl.tween(alone, 1, { at: L(7, 'Independently'), dur: 0.7, ease: ease.draw });
  tl.tween(cy, 1, { at: L(7, 'reverse'), dur: 1.0, ease: ease.move });
  const end7 = voice.end(7) + 1.5;
  for (const ch of [ring, setLab, alone]) tl.tween(ch, 0, { at: end7, dur: 0.5, ease: ease.move });
  for (const ch of [ghostUp, ghostDown, winA, winB]) tl.tween(ch, 0, { at: voice.at(8) - 0.2, dur: 0.5, ease: ease.move });

  // line 8 — reorder: weights travel, the state stays
  tl.set(sg, 1, voice.at(8) - 0.3);
  tl.set(crownSide, 1, voice.at(8) - 0.3);
  tl.tween(liveTip, 1, { at: voice.at(8) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(crown, 1, { at: voice.at(8) - 0.1, dur: 0.5, ease: ease.enter });
  const order = tl.channel('order', 0);
  tl.tween(order, 1, { at: L(8, 'reorder'), dur: 1.4, ease: ease.move });
  const orderLab = tl.channel('orderLab', 0);
  tl.tween(orderLab, 1, { at: L(8, 'reorder') + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(orderLab, 0, { at: voice.end(8) + 2.0, dur: 0.4, ease: ease.move });
  const wPulse = tl.channel('wPulse', 0);
  tl.tween(wPulse, 1, { at: L(8, 'weights'), dur: 1.4, ease: ease.linear });
  const sumLab = tl.channel('sumLab', 0);
  tl.tween(sumLab, 1, { at: L(8, 'weighted'), dur: 0.4, ease: ease.enter });
  tl.tween(sumLab, 0, { at: voice.end(8) + 2.0, dur: 0.4, ease: ease.move });
  const tipLock = tl.channel('tipLock', 0);
  tl.tween(tipLock, 1, { at: L(8, 'stay'), dur: 0.5, ease: ease.pop });
  tl.tween(tipLock, 0, { at: voice.end(8) + 2.0, dur: 0.4, ease: ease.move });
  const sameLab = tl.channel('sameLab', 0);
  tl.tween(sameLab, 1, { at: L(8, 'stay'), dur: 0.4, ease: ease.enter });
  tl.tween(sameLab, 0, { at: voice.end(8) + 2.0, dur: 0.4, ease: ease.move });
  const exactLab = tl.channel('exactLab', 0);
  tl.tween(exactLab, 1, { at: L(8, 'exact'), dur: 0.4, ease: ease.enter });
  tl.tween(exactLab, 0, { at: voice.end(8) + 2.0, dur: 0.4, ease: ease.move });

  // line 9 — a capability, not a guarantee
  const banner = tl.channel('banner', 0);
  tl.tween(banner, 1, { at: L(9, 'capability'), dur: 0.5, ease: ease.enter });
  tl.tween(banner, 0, { at: voice.at(10) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(ghostUp, 1, { at: L(9, 'Set'), dur: 0.5, ease: ease.enter });
  tl.tween(ghostDown, 1, { at: L(9, 'Set'), dur: 0.5, ease: ease.enter });
  tl.tween(winA, 1, { at: L(9, 'Set'), dur: 0.5, ease: ease.enter });
  tl.tween(winB, 1, { at: L(9, 'Set'), dur: 0.5, ease: ease.enter });
  const dIn = tl.channel('dIn', 0);
  tl.tween(dIn, 1, { at: L(9, 'not every'), dur: 0.7, ease: ease.enter });
  tl.tween(dIn, 0, { at: voice.at(10) + 0.1, dur: 0.6, ease: ease.move });
  const dLab = tl.channel('dLab', 0);
  tl.tween(dLab, 1, { at: L(9, 'little'), dur: 0.4, ease: ease.enter });
  tl.tween(dLab, 0, { at: voice.at(10) + 0.1, dur: 0.5, ease: ease.move });
  const stir = tl.channel('stir', 0);
  tl.tween(stir, 1, { at: L(9, 'change#2'), dur: 1.2, ease: ease.linear });

  // line 10 — options reusable, judgment moves with the set
  const memGlow = tl.channel('memGlow', 0);
  tl.tween(memGlow, 1, { at: L(10, 'reusable'), dur: 1.6, ease: ease.linear });
  const fixedLab = tl.channel('fixedLab', 0);
  tl.tween(fixedLab, 1, { at: L(10, 'reusable'), dur: 0.5, ease: ease.enter });
  const moveLab = tl.channel('moveLab', 0);
  tl.tween(moveLab, 1, { at: L(10, 'judgment'), dur: 0.5, ease: ease.enter });
  tl.tween(moveLab, 0, { at: L(10, 'whether') - 0.5, dur: 0.4, ease: ease.move });
  tl.tween(cy, -1, { at: L(10, 'remains'), dur: 0.9, ease: ease.move });
  tl.tween(sg, -1, { at: L(10, 'remains'), dur: 0.9, ease: ease.move });
  tl.tween(crownSide, -1, { at: L(10, 'remains'), dur: 0.9, ease: ease.move });
  tl.tween(winA, 0, { at: L(10, 'remains'), dur: 0.6, ease: ease.move });
  // the reflected set stays to the end: the lower option is the winner of this set
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: L(10, 'whether'), dur: 1.3, ease: ease.move });

  return {
    tl, life, plane, sway, optIn, lab0, lab0b, gate, cardIn, pass, typeHi, textHi, barrier,
    memFly, title, keyIn, valIn, proj, keepLock, headers,
    query, wIn, wLab, msg, msgVis, msgLab, grow, stepLab,
    tag, coords, projTie, lens, tieLab, magLab,
    cShow, cRow, cOn, wNum, cy, sg, crown, crownSide, winA, winB, unmoved, ghostUp, ghostDown, liveTip,
    ring, setLab, alone, order, orderLab, wPulse, sumLab, tipLock, sameLab, exactLab,
    banner, dIn, dLab, stir, memGlow, fixedLab, moveLab, ask,
  };
}
const scene = buildScene();
type Scene = typeof scene;

const qbez = (a: [number, number], c: [number, number], b: [number, number], u: number): [number, number] => {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
};
const fmtW = (w: number) => w.toFixed(3);

function Plane({ s, k }: { s: SceneState; k: Scene }) {
  const t = s.get(k.life);
  const op = s.get(k.plane);
  const sweepA = (t * 22) % 360;
  return (
    <g opacity={op}>
      <defs>
        <radialGradient id={`${UID}-plane`} cx="42%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#1a2a46" />
          <stop offset="70%" stopColor="#0f1a2e" />
          <stop offset="100%" stopColor="#0a1222" />
        </radialGradient>
      </defs>
      <circle cx={CX} cy={CY} r={DISC_R + 18} fill="#4aa3ff" fillOpacity={0.04} />
      <circle cx={CX} cy={CY} r={DISC_R} fill={`url(#${UID}-plane)`} stroke="#7fb4ff" strokeOpacity={0.35} strokeWidth={2} />
      {Array.from({ length: 9 }, (_, i) => {
        const a0 = ((sweepA - i * 3.5) * Math.PI) / 180;
        const a1 = ((sweepA - (i + 1) * 3.5) * Math.PI) / 180;
        const r = DISC_R - 6;
        return (
          <path
            key={i}
            d={`M${CX},${CY} L${CX + Math.cos(a0) * r},${CY - Math.sin(a0) * r} A${r},${r} 0 0 0 ${CX + Math.cos(a1) * r},${CY - Math.sin(a1) * r} Z`}
            fill="#9cc8ff"
            fillOpacity={0.07 * (1 - i / 9)}
          />
        );
      })}
      {STARS.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#cfe2ff" fillOpacity={0.12 + 0.12 * Math.sin(t * 1.3 + d.ph)} />
      ))}
      {[0.25, 0.5, 0.75].map((f) => (
        <circle key={f} cx={CX} cy={CY} r={RU * f} fill="none" stroke="#7fa6d8" strokeOpacity={0.14} strokeWidth={1} />
      ))}
      <circle cx={CX} cy={CY} r={RU} fill="none" stroke="#a9c8f0" strokeOpacity={0.32} strokeWidth={1.5} strokeDasharray="3 6" />
      <line x1={CX - DISC_R + 10} y1={CY} x2={CX + DISC_R - 10} y2={CY} stroke="#a9c8f0" strokeOpacity={0.22} strokeWidth={1.2} />
      <line x1={CX} y1={CY - DISC_R + 10} x2={CX} y2={CY + DISC_R - 10} stroke="#a9c8f0" strokeOpacity={0.12} strokeWidth={1} />
      {TICKS.map((a, i) => {
        const r0 = DISC_R - (i % 6 === 0 ? 14 : 7);
        return (
          <line
            key={i}
            x1={CX + Math.cos(a) * r0}
            y1={CY - Math.sin(a) * r0}
            x2={CX + Math.cos(a) * (DISC_R - 2)}
            y2={CY - Math.sin(a) * (DISC_R - 2)}
            stroke="#a9c8f0"
            strokeOpacity={i % 6 === 0 ? 0.5 : 0.25}
            strokeWidth={i % 6 === 0 ? 2 : 1}
          />
        );
      })}
    </g>
  );
}

/** a thin coloured vector from the centre to an option's disc */
function Spoke({ v, color, opacity, width = 2.2 }: { v: V2; color: string; opacity: number; width?: number }) {
  if (opacity <= 0.01) return null;
  const [x, y] = P(v);
  const L = Math.hypot(x - CX, y - CY) || 1;
  const ex = x - ((x - CX) / L) * OPT_R;
  const ey = y - ((y - CY) / L) * OPT_R;
  return <line x1={CX} y1={CY} x2={ex} y2={ey} stroke={color} strokeOpacity={0.75 * opacity} strokeWidth={width} strokeLinecap="round" />;
}

export function Render({ s }: { s: SceneState }) {
  const k = scene;
  const t = s.get(k.life);

  // ── the state ──
  const cOn = s.get(k.cOn);
  const sgn = s.get(k.sg);
  const grow = s.get(k.grow);
  const tipX = lerp(1, lerp(AB.z1[0], PLUS.z1[0], cOn), grow);
  const tipY = PLUS.z1[1] * cOn * sgn;
  const sway = s.get(k.sway) * 0.12 * Math.sin(t * 2.4);
  const tipW: V2 = [tipX * Math.cos(sway), tipX * Math.sin(sway) + tipY];
  const msgV: V2 = [lerp(AB.m[0], PLUS.m[0], cOn), PLUS.m[1] * cOn * sgn];
  const wA = lerp(W_AB, W_A3, cOn);
  const wC = W_C3 * cOn;
  const cyv = s.get(k.cy);
  const VCnow: V2 = [VC[0], VC[1] * cyv];

  // ── memory rows ──
  const ord = s.get(k.order);
  const memFly = s.get(k.memFly);
  const cRow = s.get(k.cRow);
  const rows = [
    { letter: 'A', from: 0, to: 1, src: P(VA), fly: stag(memFly, 0, 2, 0.6), w: wA },
    { letter: 'B', from: 1, to: 2, src: P(VB), fly: stag(memFly, 1, 2, 0.6), w: wA },
    { letter: 'C', from: 2, to: 0, src: P(VCnow), fly: cRow, w: wC },
  ];
  const keyIn = s.get(k.keyIn);
  const valIn = s.get(k.valIn);
  const proj = s.get(k.proj);
  const keepLock = s.get(k.keepLock);
  const wIn = s.get(k.wIn);
  const wNum = s.get(k.wNum);
  const wPulse = bump(s.get(k.wPulse));
  const memGlow = bump(s.get(k.memGlow));
  const flipFlash = bump((1 - cyv) / 2) + bump((cyv + 1) / 2) * 0; // flash while C flips
  const msg = s.get(k.msg);
  const msgVis = s.get(k.msgVis);

  // ── lens ──
  const lens = s.get(k.lens);
  const liveTip = s.get(k.liveTip);
  const tipL = lensP(tipX, tipY);
  const ghostUpL = lensP(PLUS.z1[0], PLUS.z1[1]);
  const ghostDnL = lensP(PLUS.z1[0], -PLUS.z1[1]);
  const lensK = 0.35 + 0.65 * smooth(lens);
  const tipP = P(tipW);

  const crownV = s.get(k.crown);
  const cs = s.get(k.crownSide);
  const crownA = crownV * smooth((cs + 0.4) / 0.8);
  const crownB = crownV * smooth((-cs + 0.4) / 0.8);
  const outward = (v: V2, extra: number): [number, number] => [CX + v[0] * (RU + extra), CY - v[1] * (RU + extra)];

  const ringU = s.get(k.ring);
  const aliveP = s.get(k.alone);
  const projTie = s.get(k.projTie);
  const footP = P([0.8, 0]);

  const ask = s.get(k.ask);
  const dIn = s.get(k.dIn);

  const stirV = bump(s.get(k.stir)) * 0.6;

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <clipPath id={`${UID}-lensclip`}>
          <circle cx={LX} cy={LY} r={LR - 2} />
        </clipPath>
        <linearGradient id={`${UID}-lensbg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10243f" />
          <stop offset="50%" stopColor="#0b1424" />
          <stop offset="100%" stopColor="#0f2a22" />
        </linearGradient>
      </defs>

      <Plane s={s} k={k} />

      {/* ring: the whole set read together */}
      {ringU > 0.01
        ? (() => {
            const angs = [VA, VB, VCnow].map((v) => Math.atan2(v[1], v[0]));
            const a0 = Math.min(...angs) - 0.2;
            const a1 = Math.max(...angs) + 0.2;
            const r = RU;
            const span = (a1 - a0) * ringU;
            const e = a0 + span;
            return (
              <g opacity={ringU}>
                <path
                  d={`M${CX + Math.cos(a0) * r},${CY - Math.sin(a0) * r} A${r},${r} 0 0 0 ${CX + Math.cos(e) * r},${CY - Math.sin(e) * r}`}
                  fill="none"
                  stroke={REQ}
                  strokeOpacity={0.16}
                  strokeWidth={58}
                  strokeLinecap="round"
                />
                <path
                  d={`M${CX + Math.cos(a0) * r},${CY - Math.sin(a0) * r} A${r},${r} 0 0 0 ${CX + Math.cos(e) * r},${CY - Math.sin(e) * r}`}
                  fill="none"
                  stroke={REQ}
                  strokeOpacity={0.8}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              </g>
            );
          })()
        : null}

      {/* option vectors and discs */}
      <Spoke v={VA} color={OPT.A} opacity={stag(s.get(k.optIn), 0, 2, 0.5)} />
      <Spoke v={VB} color={OPT.B} opacity={stag(s.get(k.optIn), 1, 2, 0.5)} />
      <Spoke v={VCnow} color={OPT.C} opacity={s.get(k.cShow)} />
      <Spoke v={VD} color={OPT.D} opacity={dIn * 0.7} width={1} />

      {/* the dotted drops from A and B onto the request axis: their scores */}
      {Math.max(projTie, aliveP) > 0.01
        ? (() => {
            const u = Math.max(projTie, aliveP);
            const [ax, ay] = P(VA);
            const [bx, by] = P(VB);
            return (
              <g opacity={Math.min(1, u * 2)}>
                <line x1={ax} y1={ay + OPT_R} x2={ax} y2={lerp(ay + OPT_R, footP[1], u)} stroke={OPT.A} strokeWidth={2.5} strokeDasharray="3 6" strokeLinecap="round" />
                <line x1={bx} y1={by - OPT_R} x2={bx} y2={lerp(by - OPT_R, footP[1], u)} stroke={OPT.B} strokeWidth={2.5} strokeDasharray="3 6" strokeLinecap="round" />
                <circle cx={footP[0]} cy={footP[1]} r={7 * clamp01(u * 1.5 - 0.5)} fill={SOFT} />
              </g>
            );
          })()
        : null}

      {/* message: the weighted sum of the values */}
      {msg > 0.01 && msgVis > 0.01
        ? (() => {
            const [ax, ay] = P(VA);
            const [bx, by] = P(VB);
            const [mx, my] = P(msgV);
            const u = smooth(msg);
            const len = clamp01(msg * 1.4 - 0.4);
            const hx = lerp(CX, mx, len);
            const hy = lerp(CY, my, len);
            return (
              <g opacity={msgVis}>
                {msg < 0.999
                  ? [
                      [ax, ay],
                      [bx, by],
                    ].map(([x, y], i) => (
                      <circle key={i} cx={lerp(x, mx, u)} cy={lerp(y, my, u)} r={7} fill={GOLD} fillOpacity={1 - len} />
                    ))
                  : null}
                {len > 0.02 ? <ReqArrow x1={CX} y1={CY} x2={hx} y2={hy} width={7} color={GOLD} head={20} opacity={0.9} glow={bump(s.get(k.wPulse))} /> : null}
              </g>
            );
          })()
        : null}

      {/* the request state */}
      <ReqArrow x1={CX} y1={CY} x2={tipP[0]} y2={tipP[1]} width={4.5} glow={s.get(k.sway) + grow * 0.3} opacity={smooth(s.get(k.plane) * 1.4)} head={18} />
      <circle cx={CX} cy={CY} r={6} fill={REQ} opacity={s.get(k.plane)} />

      {/* the small step at the tip */}
      {s.get(k.stepLab) > 0.01 ? (
        <g opacity={s.get(k.stepLab)}>
          <line x1={P(Z0)[0]} y1={CY - 16} x2={P(Z0)[0]} y2={CY + 16} stroke={REQ} strokeOpacity={0.6} strokeWidth={2} />
          <Label x={P(Z0)[0] + 34} y={CY + 9} text="a small step" size={28} color={INK} anchor="start" />
        </g>
      ) : null}

      {/* the lens callout */}
      {lens > 0.01 ? (
        <g opacity={smooth(lens)}>
          <circle cx={tipP[0]} cy={tipP[1]} r={13} fill="none" stroke={SOFT} strokeOpacity={0.8} strokeWidth={1.6} />
          <line x1={tipP[0] + 9} y1={tipP[1] - 9} x2={LX + Math.cos((140 * Math.PI) / 180) * LR * lensK} y2={LY - Math.sin((140 * Math.PI) / 180) * LR * lensK} stroke={SOFT} strokeOpacity={0.35} strokeWidth={1.4} />
          <line x1={tipP[0] + 9} y1={tipP[1] + 9} x2={LX + Math.cos((220 * Math.PI) / 180) * LR * lensK} y2={LY - Math.sin((220 * Math.PI) / 180) * LR * lensK} stroke={SOFT} strokeOpacity={0.35} strokeWidth={1.4} />
        </g>
      ) : null}

      {/* A and B, then C, then D */}
      {(['A', 'B'] as const).map((L, i) => {
        const u = stag(s.get(k.optIn), i, 2, 0.5);
        if (u <= 0.01) return null;
        const v = L === 'A' ? VA : VB;
        const [x, y] = P(v);
        const drop = (1 - smooth(u)) * -26;
        const pass1 = s.get(k.pass[i + 1]);
        const land = pass1 > 0.85 && pass1 < 1 ? bump((pass1 - 0.85) / 0.15) : 0;
        return (
          <g key={L}>
            <OptionDisc uid={UID} x={x} y={y + drop} r={OPT_R} letter={L} opacity={smooth(u)} lock={clamp01(u * 2 - 1)} glow={land + memGlow * 0.6 + keepLock * 0} />
            {s.get(k.unmoved) > 0.01 ? (
              <circle cx={x} cy={y} r={OPT_R + 9} fill="none" stroke={OPT[L]} strokeWidth={2} strokeDasharray="5 5" opacity={s.get(k.unmoved)} />
            ) : null}
          </g>
        );
      })}
      {s.get(k.cShow) > 0.01 ? (
        <OptionDisc uid={UID} x={P(VCnow)[0]} y={P(VCnow)[1]} r={OPT_R * (0.55 + 0.45 * Math.abs(cyv))} letter="C" opacity={s.get(k.cShow)} lock={1} glow={flipFlash * 0.8} />
      ) : null}
      {dIn > 0.01 ? <OptionDisc uid={UID} x={P(VD)[0]} y={P(VD)[1]} r={OPT_R} letter="D" opacity={dIn * 0.75} /> : null}

      {/* crowns */}
      <Crown x={outward(VA, 44)[0]} y={outward(VA, 44)[1]} opacity={crownA} />
      <Crown x={outward(VB, 44)[0]} y={outward(VB, 44)[1]} opacity={crownB} />

      {/* line 0 labels */}
      <Label x={P(Z0)[0] + 34} y={CY + 10} text="request: changes" size={30} color={INK} anchor="start" opacity={s.get(k.lab0)} />
      <Label x={P(VA)[0] + 34} y={P(VA)[1] + 10} text="options: fixed" size={30} color={OPT.A} anchor="start" opacity={s.get(k.lab0b)} />

      {/* line 4 coordinates */}
      {s.get(k.coords) > 0.01 ? (
        <g opacity={s.get(k.coords)}>
          <Label x={P(VA)[0] + 32} y={P(VA)[1] + 10} text="(4, 3)/5" size={28} color={OPT.A} anchor="start" />
          <Label x={P(VB)[0] + 32} y={P(VB)[1] + 10} text="(4, −3)/5" size={28} color={OPT.B} anchor="start" />
          <Label x={P(Z0)[0] + 4} y={CY + 44} text="(1, 0)" size={28} color={INK} anchor="middle" />
        </g>
      ) : null}
      {/* C's coordinates, true only while C sits at one of its two places */}
      <Label x={P(VC)[0] - 30} y={P(VC)[1] + 8} text="(3, 4)/5" size={28} color={OPT.C} anchor="end" opacity={s.get(k.cShow) * smooth((cyv - 0.85) / 0.15) * (1 - s.get(k.ask))} />
      <Label x={P(VC)[0] - 30} y={CY + VC[1] * RU + 12} text="(3, −4)/5" size={28} color={OPT.C} anchor="end" opacity={s.get(k.cShow) * smooth((-cyv - 0.85) / 0.15) * (1 - s.get(k.ask))} />

      {/* the tie, and scored alone */}
      <Label x={CX - 26} y={CY - 22} text="A 0.8 = B 0.8" size={30} color={INK} anchor="end" weight={700} opacity={s.get(k.tieLab)} />
      <Label x={CX - 26} y={CY + 34} text="score = state · option" size={20} color={DIM} anchor="end" opacity={s.get(k.tieLab)} />
      {aliveP > 0.01 ? (
        <g opacity={clamp01(aliveP * 2)}>
          <Label x={CX - 26} y={CY - 60} text="scored alone:" size={28} color={SOFT} anchor="end" />
          <Label x={CX - 26} y={CY - 22} text="A 0.8 = B 0.8" size={30} color={INK} anchor="end" weight={700} />
        </g>
      ) : null}

      <Label x={CX - 26} y={CY + 46} text="message" size={30} color={GOLD} anchor="end" weight={700} opacity={s.get(k.msgLab)} />
      <Label x={CX - 26} y={CY + 46} text="same sum" size={30} color={GOLD} anchor="end" weight={700} opacity={s.get(k.sumLab)} />
      <Label x={P(VB)[0] + 34} y={P(VB)[1] + 48} text="never moved" size={26} color={SOFT} anchor="start" opacity={s.get(k.unmoved)} />

      {/* D: an option far from the request gets almost no attention */}
      {s.get(k.dLab) > 0.01 ? (
        <>
          <Label x={P(VD)[0] + 30} y={P(VD)[1] + 60} text="D is our own addition:" size={26} color={OPT.D} anchor="start" opacity={s.get(k.dIn)} />
          <Label x={P(VD)[0] + 30} y={P(VD)[1] + 94} text="attention 0.00001 → tiny push" size={26} color={OPT.D} anchor="start" opacity={s.get(k.dLab)} />
        </>
      ) : null}

      {/* the question */}
      {ask > 0.01 ? (
        <g opacity={smooth(ask)}>
          <text x={470} y={290 - 40 * smooth(ask)} textAnchor="middle" fontSize={190} fontWeight={700} fontFamily={ui} fill={INK} fillOpacity={0.88}>
            ?
          </text>
        </g>
      ) : null}

      {/* ── memory ── */}
      <Label x={MX} y={150} text="memory" size={30} color={INK} anchor="start" weight={700} opacity={s.get(k.title) * (1 - s.get(k.orderLab)) * (1 - s.get(k.fixedLab))} />
      <Label x={MX} y={150} text="memory · new order" size={30} color={INK} anchor="start" weight={700} opacity={s.get(k.orderLab)} />
      <Label x={MX} y={150} text="memory · fixed" size={30} color={INK} anchor="start" weight={700} opacity={s.get(k.fixedLab)} />
      {(() => {
        const h = s.get(k.headers);
        const v0 = stag(memFly, 0, 2, 0.6);
        return (
          <g>
            <Label x={cellX(MX, 0, CW, CH)} y={186} text="vector" size={22} color={DIM} opacity={h * v0} />
            <Label x={cellX(MX, 1, CW, CH)} y={186} text="key" size={22} color={DIM} opacity={h * keyIn} />
            <Label x={cellX(MX, 2, CW, CH)} y={186} text="value" size={22} color={DIM} opacity={h * valIn} />
          </g>
        );
      })()}
      {rows.map((r) => {
        if (r.fly <= 0.01) return null;
        const slot = lerp(r.from, r.to, smooth(ord));
        const arcX = r.letter === 'C' ? bump(ord) * 26 : -bump(ord) * 6;
        const y = ROW_Y(slot);
        const landed = clamp01((r.fly - 0.75) / 0.25);
        const isC = r.letter === 'C';
        const cells = isC ? [landed, landed, landed] : [landed, keyIn, valIn];
        const projF = isC ? 0 : bump(proj);
        const vflash = isC ? 0 : bump(keepLock) * 0.7;
        const valFlash = isC ? 0 : bump(clamp01((msg - 0) / 0.6));
        const fl = [vflash + (isC ? flipFlash : 0), projF + (isC ? flipFlash : 0), projF + valFlash + (isC ? flipFlash : 0)];
        // the copy flying from the plane into its row
        const [sx, sy] = r.src;
        const dx = MX + CH * 0.42;
        const dy = y + CH / 2;
        const fp = qbez([sx, sy], [(sx + dx) / 2, Math.min(sy, dy) - 120], [dx, dy], smooth(clamp01(r.fly / 0.8)));
        const barY = y + CH + 10;
        const bw = W_SCALE * r.w * smooth(wIn);
        const glowRow = memGlow * (isC ? 0.5 : 1);
        return (
          <g key={r.letter}>
            {r.fly < 0.999 ? <OptionDisc uid={UID} x={fp[0]} y={fp[1]} r={OPT_R} letter={r.letter} opacity={1 - landed} /> : null}
            <MemoryRow
              uid={UID}
              x={MX + arcX}
              y={y}
              letter={r.letter}
              cellW={CW}
              cellH={CH}
              cells={cells}
              opacity={landed}
              lock={1}
              glow={glowRow}
              flash={fl}
              flashColor={isC ? OPT.C : '#ffffff'}
              marks={isC && cyv < 0 ? 'C2' : r.letter}
            />
            {bw > 0.5 ? (
              <g opacity={landed}>
                <rect x={CELL0 + arcX} y={barY} width={bw} height={10} rx={5} fill={OPT[r.letter]} fillOpacity={0.9} />
                {wPulse > 0.01 ? <rect x={CELL0 + arcX - 3} y={barY - 3} width={bw + 6} height={16} rx={8} fill="none" stroke="#ffffff" strokeOpacity={wPulse} strokeWidth={2} /> : null}
                <Label x={CELL0 + arcX + bw + 10} y={barY + 10} text={isC ? `${fmtW(r.w)} attention` : fmtW(r.w)} size={22} color={OPT[r.letter]} anchor="start" opacity={wNum} />
              </g>
            ) : null}
          </g>
        );
      })}
      <Label x={CELL0 + W_SCALE * W_AB + 10} y={ROW_Y(0) + CH + 20} text="attention" size={22} color={SOFT} anchor="start" opacity={s.get(k.wLab)} />

      {/* the query: the request reads every key */}
      {s.get(k.query) > 0.01
        ? (['A', 'B'] as const).map((L, i) => {
            const qu = s.get(k.query);
            const end: [number, number] = [cellX(MX, 1, CW, CH), ROW_Y(i)];
            const ctrl: [number, number] = [(CX + end[0]) / 2 + 40, Math.min(CY, end[1]) - 40 + i * 40];
            const N = 24;
            const pts = Array.from({ length: N + 1 }, (_, j) => qbez([CX, CY], ctrl, end, (j / N) * smooth(qu)));
            const d = pts.map((p, j) => `${j ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
            return (
              <g key={L} opacity={qu > 0.99 ? 1 : Math.min(1, qu * 3)}>
                <path d={d} fill="none" stroke={REQ} strokeOpacity={0.55} strokeWidth={2} />
                {qu > 0.99
                  ? [0, 0.33, 0.66].map((o) => {
                      const p = qbez([CX, CY], ctrl, end, (t * 0.6 + o) % 1);
                      return <circle key={o} cx={p[0]} cy={p[1]} r={3.5} fill={REQ} />;
                    })
                  : null}
              </g>
            );
          })
        : null}
      <Label x={470} y={262} text="query" size={28} color={INK} opacity={s.get(k.query)} />

      {/* ── line 1: the shared encoder ── */}
      <EncoderGate uid={UID} x={GATE_X} y={140} h={290} glow={Math.max(...k.pass.map((p) => bump(s.get(p))))} opacity={s.get(k.gate)} />
      <Label x={GATE_X + 10} y={118} text="same encoder" size={28} color={INK} opacity={s.get(k.gate)} />
      {CARDS.map((c, i) => {
        const u = s.get(k.cardIn[i]);
        if (u <= 0.01) return null;
        const pu = s.get(k.pass[i]);
        const slide = (1 - smooth(u)) * 60;
        // the encoded result flies from the gate to its place on the plane
        const fp = qbez([GATE_X, c.y], [(GATE_X + c.to[0]) / 2 + 20, Math.min(c.y, c.to[1]) - 30], c.to, smooth(pu));
        return (
          <g key={i}>
            <TextSlip x={CARD_X + slide} y={c.y} text={c.text} color={c.color} opacity={u * (i === 0 ? 1 : 1)} size={24} w={300} />
            {pu > 0.01 && pu < 0.999 ? (
              <g>
                <circle cx={fp[0]} cy={fp[1]} r={14} fill={c.color} fillOpacity={0.25} />
                <circle cx={fp[0]} cy={fp[1]} r={6} fill={c.color} />
              </g>
            ) : null}
          </g>
        );
      })}
      {/* type and text: the only things an option reads */}
      {(() => {
        const base = CARD_X + 14;
        const pre = textWidth('Option for ', 24);
        const typeW = textWidth('choice', 24);
        const pre2 = textWidth('Option for choice: ', 24);
        const aW = textWidth('A', 24);
        const th = s.get(k.typeHi);
        const xh = s.get(k.textHi);
        return (
          <g>
            {th > 0.01 ? <rect x={base + pre - 2} y={285 + 16} width={typeW + 4} height={4} rx={2} fill={OPT.A} opacity={th} /> : null}
            {xh > 0.01 ? <rect x={base + pre2 - 2} y={285 + 16} width={aW + 4} height={4} rx={2} fill={OPT.A} opacity={xh} /> : null}
            <Label x={base + pre + typeW / 2} y={285 - 32} text="type" size={22} color={OPT.A} opacity={th} />
            <Label x={base + pre2 + aW / 2 + 16} y={285 - 32} text="text" size={22} color={OPT.A} opacity={xh} />
          </g>
        );
      })()}
      {s.get(k.barrier) > 0.01
        ? (() => {
            const u = s.get(k.barrier);
            const by = lerp(140, 214, Math.min(1.08, u));
            return (
              <g opacity={clamp01(u * 2)}>
                <line x1={CARD_X - 10} y1={by} x2={1238} y2={by} stroke="#ff5d6c" strokeWidth={5} strokeLinecap="round" />
                <g transform={`translate(${1196},${by})`}>
                  <circle r={17} fill="#1a0c12" stroke="#ff5d6c" strokeWidth={3} />
                  <path d="M-7,-7 L7,7 M7,-7 L-7,7" stroke="#ff5d6c" strokeWidth={3.5} strokeLinecap="round" />
                </g>
                <Label x={1080} y={438} text="an option never" size={30} color={INK} />
                <Label x={1080} y={474} text="sees the request" size={30} color={INK} />
              </g>
            );
          })()
        : null}

      {/* ── the lens ── */}
      {lens > 0.01 ? (
        <g opacity={smooth(lens)} transform={`translate(${LX},${LY}) scale(${lensK}) translate(${-LX},${-LY})`}>
          <circle cx={LX} cy={LY} r={LR + 14} fill="#9fd0ff" fillOpacity={0.05} />
          <g clipPath={`url(#${UID}-lensclip)`}>
            <rect x={LX - LR} y={LY - LR} width={LR * 2} height={LR * 2} fill={`url(#${UID}-lensbg)`} />
            <rect x={LX - LR} y={LY - LR} width={LR * 2} height={LR} fill={OPT.A} fillOpacity={0.07} />
            <rect x={LX - LR} y={LY} width={LR * 2} height={LR} fill={OPT.B} fillOpacity={0.07} />
            {Array.from({ length: 13 }, (_, i) => {
              const off = (i - 6) * 0.0025 * LS;
              return (
                <g key={i}>
                  <line x1={LX + off} y1={LY - LR} x2={LX + off} y2={LY + LR} stroke="#9fb8d8" strokeOpacity={0.08} />
                  <line x1={LX - LR} y1={LY + off} x2={LX + LR} y2={LY + off} stroke="#9fb8d8" strokeOpacity={0.08} />
                </g>
              );
            })}
            <line x1={LX - LR} y1={LY} x2={LX + LR} y2={LY} stroke="#cfe0f5" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="8 6" />
            {/* ghost tips */}
            {[
              { p: ghostUpL, u: s.get(k.ghostUp), c: OPT.A },
              { p: ghostDnL, u: s.get(k.ghostDown), c: OPT.B },
            ].map((gT, i) =>
              gT.u > 0.01 ? (
                <g key={i} opacity={gT.u}>
                  <line x1={LX - LR} y1={gT.p[1]} x2={gT.p[0] - 14} y2={gT.p[1]} stroke={REQ} strokeOpacity={0.35} strokeWidth={3} strokeDasharray="6 6" />
                  <circle cx={gT.p[0]} cy={gT.p[1]} r={13} fill="none" stroke={gT.c} strokeWidth={2.5} strokeDasharray="4 4" />
                  <circle cx={gT.p[0]} cy={gT.p[1]} r={4} fill={gT.c} />
                </g>
              ) : null,
            )}
            {/* the live state: the arrow comes in from the far-away centre, nearly level */}
            {liveTip > 0.01 ? (
              <g opacity={liveTip}>
                <ReqArrow x1={LX - LR - 10} y1={tipL[1] + stirV} x2={tipL[0]} y2={tipL[1] + stirV} width={6} head={24} glow={0.6} />
                <circle cx={tipL[0]} cy={tipL[1] + stirV} r={20} fill={REQ} fillOpacity={0.08 + 0.05 * Math.sin(t * 3)} />
              </g>
            ) : null}
            {s.get(k.tipLock) > 0.01 ? <Padlock x={tipL[0] - 6} y={tipL[1] - 34} s={1.5} shut={s.get(k.tipLock)} opacity={clamp01(s.get(k.tipLock) * 2)} /> : null}
          </g>
          <circle cx={LX} cy={LY} r={LR} fill="none" stroke="#cfe6ff" strokeOpacity={0.75} strokeWidth={3} />
          <path d={`M${LX - LR * 0.75},${LY - LR * 0.55} A${LR * 0.93},${LR * 0.93} 0 0 1 ${LX - LR * 0.1},${LY - LR * 0.92}`} fill="none" stroke="#ffffff" strokeOpacity={0.25} strokeWidth={5} strokeLinecap="round" />
          <Label x={LX + 92} y={LY - 14} text="tie" size={28} color={INK} opacity={s.get(k.tieLab)} />
        </g>
      ) : null}
      <Label x={LX} y={LY + LR + 40} text="the tip, magnified" size={26} color={DIM} opacity={s.get(k.magLab)} />
      <Label x={LX} y={LY - LR - 22} text={`C above: A leads by ${GAP_TXT}`} size={30} color={OPT.A} weight={700} opacity={s.get(k.winA) * (1 - s.get(k.sameLab))} />
      <Label x={LX} y={LY + LR + 42} text={`C below: B leads by ${GAP_TXT}`} size={30} color={OPT.B} weight={700} opacity={s.get(k.winB) * (1 - s.get(k.magLab))} />
      <Label x={LX} y={LY - LR - 22} text="same state" size={30} color={INK} weight={700} opacity={s.get(k.sameLab)} />
      <Label x={LX} y={LY + LR + 42} text="in exact arithmetic" size={28} color={SOFT} opacity={s.get(k.exactLab)} />

      {/* ── top banners ── */}
      <Label x={MX} y={74} text="the paper's example, not model output" size={24} color={DIM} anchor="start" opacity={s.get(k.tag) * (1 - s.get(k.dIn))} />
      {/* what a key and a value are for, in the row C fills later */}
      <Label x={MX} y={424} text="key: matched with the request" size={20} color={SOFT} anchor="start" opacity={s.get(k.keyIn) * (1 - s.get(k.cShow))} />
      <Label x={MX} y={454} text="value: what the option adds" size={20} color={SOFT} anchor="start" opacity={s.get(k.valIn) * (1 - s.get(k.cShow))} />
      <Label x={1238} y={74} text="read as a set" size={32} color={INK} anchor="end" weight={700} opacity={s.get(k.setLab)} />
      <Label x={1238} y={74} text="a capability, not a guarantee" size={32} color={INK} anchor="end" weight={700} opacity={s.get(k.banner)} />
      <Label x={1238} y={74} text="judgment moves with the set" size={32} color={INK} anchor="end" weight={700} opacity={s.get(k.moveLab)} />
      <Label x={1238} y={74} text="does any option belong at all?" size={32} color={INK} anchor="end" weight={700} opacity={smooth(ask)} />
    </g>
  );
}

export const vizScene = () => scene;

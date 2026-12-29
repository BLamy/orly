// Agents, chapter 1: one ruled notebook page with the reason-and-act loop running around its edge. Each lap of the
// loop drops cards onto the page — a thought, two lookups, one subtraction — until the boxed answer sits on top.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Beam,
  Bubble,
  CLAIM,
  CLAIM_INK,
  CLAIM_LIT,
  Calculator,
  Card,
  CastDefs,
  Check,
  Dust,
  EVID,
  EVID_INK,
  EVID_LIT,
  Eye,
  FAIL,
  FAIL_INK,
  FAIL_LIT,
  Glow,
  INK,
  INK_SOFT,
  Lock,
  Magnifier,
  Page,
  Play,
  Rover,
  SOFT,
  TEXT,
  THOUGHT,
  THOUGHT_INK,
  THOUGHT_LIT,
  Txt,
  WIN,
  WIN_LIT,
  Wrench,
  beamEnds,
  blip,
  clamp01,
  hand,
  lerp,
  mix,
  mono,
  span,
  track,
  typed,
  win,
} from './cast';
import type { P } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-agents-1';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tPredicts = voice.on(0, 'predicts the next token');
const tStops = voice.on(0, 'stops');
const tMemory = voice.on(0, 'answers from memory');
const tNoEvidence = voice.on(0, 'no evidence');
const tFadeAnswer = voice.at(1) + 1.2;
const tClose = voice.on(1, 'close the loop');
const tAct = voice.on(1, 'let the model act');
const tActWord = voice.on(1, 'act');
const tShow = voice.on(1, 'show it what happened');
const tRead = voice.on(1, 'read its own results');
const tAgain = voice.on(1, 'speaking again');
const tPrompt = voice.on(2, 'the prompt');
const tThought2 = voice.on(2, 'a thought');
const tAction2 = voice.on(2, 'an action');
const tToolCall = voice.on(2, 'tool call');
const tObs2 = voice.on(2, 'an observation');
const tResult = voice.on(2, 'tool result');
const tAppended = voice.on(2, 'appended back into the context');
const tRun = voice.at(3);
const tRovers = voice.on(3, 'which mars rover');
const tThought3 = voice.on(3, 'a thought');
const tOdometry = voice.on(3, 'odometry');
const tLookItUp = voice.on(3, 'look it up');
const tFirst = voice.on(4, 'first action');
const tLookOpp = voice.on(4, 'look up opportunity');
const tComesBack = voice.on(4, 'observation comes back');
const tFortyFive = voice.on(4, 'forty five');
const tNotRemembered = voice.on(4, 'not remembered');
const tFetched = voice.on(4, 'fetched');
const tContext4 = voice.on(4, 'context');
const tEvidence = voice.on(4, 'evidence');
const tAround = voice.on(5, 'around the loop again');
const tCuriosity = voice.on(5, 'curiosity');
const tThirtyEight = voice.on(5, 'thirty eight');
const tOctober = voice.on(5, 'as of october');
const tVerified = voice.on(5, 'one verified fact');
const tThird = voice.on(6, 'third lap');
const tCalc = voice.on(6, 'calculator tool');
const tMinusA = voice.on(6, 'forty five');
const tMinusB = voice.on(6, 'thirty eight');
const tSeven = voice.on(6, 'seven kilometers');
const tSpeak = voice.on(6, 'only now');
const tCompare = voice.at(7);
const tPredictor = voice.on(7, 'the predictor produced');
const tTrail = voice.on(7, 'claim plus a trail');
const tTwoLookups = voice.on(7, 'two lookups');
const tSubtraction = voice.on(7, 'one subtraction');
const tReplay = voice.on(7, 'anyone can replay');
const tSame = voice.on(7, 'same words');
const tWeight = voice.on(7, 'epistemic weight');
const tMachinery = voice.on(8, 'machinery');
const tFineTuned = voice.on(8, 'nothing was fine-tuned');
const tTrained = voice.on(8, 'trained');
const tIntelligence = voice.on(8, 'intelligence is the model');
const tWiring = voice.on(8, 'the agency is the wiring');
const tOneQ = voice.at(9);
const tLaps = voice.on(9, 'three laps');
const tGrounded = voice.on(9, 'one grounded answer');
const tBreaks = voice.on(9, 'what breaks');
const tSucceeded = voice.on(9, 'says it succeeded');

// ── the ring: a rounded rectangle that can morph into a circle ─────────────
interface RR {
  cx: number;
  cy: number;
  w: number;
  h: number;
  r: number;
}
const TRACK: RR = { cx: 640, cy: 312, w: 668, h: 508, r: 44 };
const CIRCLE: RR = { cx: 640, cy: 330, w: 440, h: 440, r: 220 };
const rrLerp = (a: RR, b: RR, u: number): RR => ({
  cx: lerp(a.cx, b.cx, u),
  cy: lerp(a.cy, b.cy, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
  r: lerp(a.r, b.r, u),
});
function rrPath(g: RR): string {
  const x0 = g.cx - g.w / 2;
  const y0 = g.cy - g.h / 2;
  const x1 = g.cx + g.w / 2;
  const y1 = g.cy + g.h / 2;
  const r = g.r;
  return `M ${x0 + r} ${y0} H ${x1 - r} A ${r} ${r} 0 0 1 ${x1} ${y0 + r} V ${y1 - r} A ${r} ${r} 0 0 1 ${x1 - r} ${y1} H ${x0 + r} A ${r} ${r} 0 0 1 ${x0} ${y1 - r} V ${y0 + r} A ${r} ${r} 0 0 1 ${x0 + r} ${y0} Z`;
}
/** the point a share f of the way round, clockwise from the top-left end of the top edge */
function rrAt(g: RR, f: number): P {
  const x0 = g.cx - g.w / 2;
  const y0 = g.cy - g.h / 2;
  const x1 = g.cx + g.w / 2;
  const y1 = g.cy + g.h / 2;
  const r = g.r;
  const a = Math.max(0, g.w - 2 * r);
  const b = Math.max(0, g.h - 2 * r);
  const q = (Math.PI * r) / 2;
  const L = 2 * a + 2 * b + 4 * q;
  let s = (((f % 1) + 1) % 1) * L;
  const arc = (cx: number, cy: number, from: number, u: number): P => {
    const ang = from + (u * Math.PI) / 2;
    return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
  };
  if (s < a) return [x0 + r + s, y0];
  s -= a;
  if (s < q) return arc(x1 - r, y0 + r, -Math.PI / 2, s / q);
  s -= q;
  if (s < b) return [x1, y0 + r + s];
  s -= b;
  if (s < q) return arc(x1 - r, y1 - r, 0, s / q);
  s -= q;
  if (s < a) return [x1 - r - s, y1];
  s -= a;
  if (s < q) return arc(x0 + r, y1 - r, Math.PI / 2, s / q);
  s -= q;
  if (s < b) return [x0, y1 - r - s];
  s -= b;
  return arc(x0 + r, y0 + r, Math.PI, Math.min(1, s / q));
}
/** where on the track each stop sits, as a share of the way round */
const nearest = (g: RR, p: P) => {
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < 2000; i++) {
    const q = rrAt(g, i / 2000);
    const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
    if (d < bd) {
      bd = d;
      best = i / 2000;
    }
  }
  return best;
};
const STOP_TRACK = [nearest(TRACK, [306, 172]), nearest(TRACK, [974, 172]), nearest(TRACK, [974, 446]), nearest(TRACK, [306, 446])];
const STOP_CIRCLE = [0.875, 0.125, 0.375, 0.625];
const STOP_NAME = ['prompt', 'thought', 'action', 'observation'];
const STOP_SUB = ['', '', 'a tool call', "the tool's result"];
const STOP_COL = [WIN, THOUGHT, CLAIM, EVID];
const STOP_LIT = [WIN_LIT, THOUGHT_LIT, CLAIM_LIT, EVID_LIT];

/** the marker's place: laps run 0, 0.25 (thought), 0.5 (action), 0.75 (observation), 1 (back at the prompt) … */
const LAPS: [number, number][] = [
  [tAct, 0.25],
  [tActWord - 0.35, 0.5],
  [tShow, 0.75],
  [tAgain - 0.6, 1],
  [tThought2 - 0.2, 1.25],
  [tAction2 - 0.2, 1.5],
  [tObs2 - 0.2, 1.75],
  [tAppended, 2],
  [tThought3 - 0.6, 2.25],
  [tFirst, 2.5],
  [tComesBack, 2.75],
  [tContext4 - 0.6, 3],
  [tAround, 3.25],
  [tCuriosity - 0.5, 3.5],
  [tThirtyEight - 0.9, 3.75],
  [tVerified - 0.6, 4],
  [tThird - 0.2, 4.25],
  [tCalc - 0.6, 4.5],
  [tSeven - 0.9, 4.75],
  [tSpeak - 0.5, 5],
];
const lapAt = (T: number) => {
  const base = track(T, LAPS, 0, 0.75, ease.move);
  // the wiring keeps turning while chapter 1 looks at the model inside it
  return base + Math.max(0, Math.min(T, tOneQ) - (tMachinery + 1)) * (2 / (tOneQ - tMachinery - 1));
};
const stopShare = (stops: number[], lap: number) => {
  const seq = [stops[0], stops[1] + 1, stops[2] + 1, stops[3] + 1, stops[0] + 1];
  const k = Math.floor(lap * 4);
  const v = lap * 4 - k;
  const lapN = Math.floor(k / 4);
  const i = k % 4;
  return lapN + lerp(seq[i], seq[i + 1], v);
};

// ── the page ───────────────────────────────────────────────────────────────
const PG = { x: 340, y: 92, w: 600, h: 440 };
const ANS_Y = 196;
const THOUGHT_ROW = { x: 364, y: 236, w: 552, h: 52 };
const ROW_Y = [306, 376, 446];
const ROW_H = 56;
const ACT = { x: 364, w: 304 };
const OBS = { x: 700, w: 216 };
const STOP_ON_TRACK = STOP_TRACK.map((f) => rrAt(TRACK, f));

/** A card that flies from a ring stop to its slot, and maybe back again. */
function fly(T: number, from: P, to: P, at: number, dur = 0.7, back?: number): { x: number; y: number; k: number; o: number } {
  const u = win(T, at, dur, ease.move);
  const b = back === undefined ? 0 : win(T, back, 0.6, ease.move);
  const x = lerp(lerp(from[0], to[0], u), from[0], b);
  const y = lerp(lerp(from[1], to[1], u), from[1], b);
  const k = lerp(lerp(0.25, 1, u), 0.2, b);
  const o = Math.min(win(T, at, 0.25), 1 - win(T, back ?? Infinity, 0.6));
  return { x, y, k, o };
}
function Flying({ f, w, h, children }: { f: { x: number; y: number; k: number; o: number }; w: number; h: number; children: ReactNode }) {
  if (f.o <= 0.01) return null;
  return (
    <g opacity={f.o} transform={`translate(${f.x} ${f.y}) scale(${f.k}) translate(${-w / 2} ${-h / 2})`}>
      {children}
    </g>
  );
}
const slotCenter = (x: number, y: number, w: number, h: number): P => [x + w / 2, y + h / 2];
const Squiggle = ({ x, y, w, color }: { x: number; y: number; w: number; color: string }) => (
  <path
    d={`M ${x} ${y} q ${w * 0.08} -8 ${w * 0.16} 0 t ${w * 0.16} 0 t ${w * 0.16} 0 t ${w * 0.16} 0 t ${w * 0.16} 0`}
    fill="none"
    stroke={color}
    strokeWidth={3}
    strokeLinecap="round"
    opacity={0.55}
  />
);
const Badge = ({ x, y, o }: { x: number; y: number; o: number }) =>
  o <= 0.01 ? null : (
    <g opacity={o} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * o})`}>
      <circle r={13} fill={EVID} stroke="#fff" strokeWidth={2} />
      <Check x={0} y={0} s={0.62} color="#fff" width={3} />
    </g>
  );

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── where the page is: full, split to the right, shrunk into the model, full again
  const toSplit = win(T, tCompare, 1.3, ease.move);
  const toModel = win(T, tMachinery - 0.5, 1.2, ease.move);
  const splitEff = toSplit * (1 - toModel);
  const backFull = win(T, tOneQ, 1.2, ease.move);
  const tilt = win(T, tWeight, 1.3, ease.move) * (1 - win(T, tMachinery - 0.9, 0.6));
  const beamO = span(T, tSame, tMachinery - 0.9, 0.6, 0.5);
  const tiltDeg = 5 * tilt;
  const [beamL, beamR] = beamEnds(640, 98, 300, tiltDeg);
  const drop = beamR[1] - 98;
  const lift = beamL[1] - 98;
  let pk = lerp(1, 0.92, splitEff);
  let pxTop = lerp(640, 938, splitEff);
  let pyTop = lerp(90, 150, splitEff) + drop * splitEff;
  const modelK = 0.45;
  const mk = lerp(1, 0, backFull) * toModel;
  pk = lerp(pk, modelK, mk);
  pxTop = lerp(pxTop, 640, mk);
  pyTop = lerp(pyTop, 330 - (312 - 90) * modelK, mk);
  const pageTf = `translate(${pxTop - 640 * pk} ${pyTop - 90 * pk}) scale(${pk})`;
  const contentO = 1 - Math.min(1, mk * 1.6);
  const pageO = win(T, 0, 0.5) * (1 - clamp01((mk - 0.75) * 4));

  // ── the ring
  const ringIn = win(T, tClose, 1.3, ease.draw);
  const ringOutSplit = win(T, tCompare, 0.6, ease.move);
  const ringBackModel = win(T, tMachinery, 1.2, ease.draw);
  const ringMorph = clamp01(Math.min(win(T, tMachinery - 0.6, 0.01), 1 - backFull));
  const g = rrLerp(TRACK, CIRCLE, ringMorph);
  const ringO = T < tCompare + 0.7 ? Math.min(1, ringIn * 3) * (1 - ringOutSplit) : ringBackModel;
  const ringDraw = T < tCompare + 0.7 ? ringIn : ringBackModel;
  const wiringGlow = win(T, tWiring, 0.8) * (1 - win(T, tOneQ, 1.0));
  const ringFlash = blip(T, tAround, 1.0) + blip(T, tThird, 1.0) * 0.7;
  const ringColor = mix('#7d8ba3', CLAIM_LIT, Math.max(wiringGlow, ringFlash * 0.8));
  const stopsShare = STOP_TRACK.map((f, i) => lerp(f, STOP_CIRCLE[i], ringMorph));
  const stops = stopsShare.map((f) => rrAt(g, f));
  const lap = lapAt(T);
  const marker = rrAt(g, stopShare(stopsShare, lap));
  const markerO = win(T, tAct - 0.3, 0.4) * ringO;
  const litOf = (i: number) => {
    const ph = (lap * 4) % 4;
    const d = Math.min(Math.abs(ph - i), Math.abs(ph - i - 4), Math.abs(ph - i + 4));
    return clamp01(1 - d * 3);
  };
  const stopsO = ringO * win(T, tClose + 0.6, 0.6);
  const namesO = (i: number) =>
    span(T, [tPrompt, tThought2, tAction2, tObs2][i], tRun, 0.4, 0.5) * ringO;
  const subO = (i: number) => (i === 2 ? span(T, tToolCall, tRun, 0.4, 0.5) : i === 3 ? span(T, tResult, tRun, 0.4, 0.5) : 0);
  const loopPillO = span(T, tClose, tRun, 0.5, 0.5) * ringO;

  // ── line 0: the predictor's bare answer
  const tokens = ['Opportunity', ', by', ' about', ' …'];
  const tokT = [tPredicts, tPredicts + 0.35, tPredicts + 0.6, tPredicts + 1.0];
  const nTok = tokens.filter((_, i) => T >= tokT[i]).length;
  const answerText = tokens.slice(0, nTok).join('');
  const answerO = 1 - win(T, tFadeAnswer, 0.6, ease.move);
  const stopDot = win(T, tStops, 0.3, ease.pop);
  const memStamp = win(T, tMemory + 0.25, 0.4, ease.pop) * answerO;
  const noEvO = span(T, tNoEvidence, tRead + 0.5, 0.5, 0.4);
  const dashO = noEvO;

  // ── the demo lap (lines 1–2): blank cards that go back into the ring when the real run starts
  const demoObs = fly(T, STOP_ON_TRACK[3], slotCenter(OBS.x, ROW_Y[0], OBS.w, ROW_H), tRead, 0.8, tRun);
  const demoThought = fly(T, STOP_ON_TRACK[1], slotCenter(THOUGHT_ROW.x, THOUGHT_ROW.y, THOUGHT_ROW.w, THOUGHT_ROW.h), tThought2, 0.7, tRun);
  const demoAct = fly(T, STOP_ON_TRACK[2], slotCenter(ACT.x, ROW_Y[0], ACT.w, ROW_H), tAction2, 0.7, tRun);
  const eyeO = span(T, tRead + 0.6, tRun, 0.4, 0.4);
  const promptGlow = span(T, tPrompt, tRun, 0.4, 0.5);
  const contextGlow = blip(T, tAppended, 1.6);

  // ── the real run
  const rovers = span(T, tRovers, tSpeak - 0.3, 0.6, 0.3);
  const roverNames = rovers;
  const thoughtF = fly(T, STOP_ON_TRACK[1], slotCenter(THOUGHT_ROW.x, THOUGHT_ROW.y, THOUGHT_ROW.w, THOUGHT_ROW.h), tThought3 - 0.1, 0.7);
  const thoughtA = 'Don’t guess odometry.';
  const thoughtB = ' Look it up.';
  const thoughtText = typed(thoughtA, win(T, tThought3 + 0.5, 1.6, ease.linear)) + typed(thoughtB, win(T, tLookItUp, 0.5, ease.linear));
  const magO = win(T, tLookItUp + 0.4, 0.4, ease.pop);
  const glossO = span(T, tOdometry, voice.end(3) + 2.0, 0.4, 0.5);

  const actF = [
    fly(T, STOP_ON_TRACK[2], slotCenter(ACT.x, ROW_Y[0], ACT.w, ROW_H), tLookOpp - 0.3, 0.7),
    fly(T, STOP_ON_TRACK[2], slotCenter(ACT.x, ROW_Y[1], ACT.w, ROW_H), tCuriosity - 0.3, 0.7),
    fly(T, STOP_ON_TRACK[2], slotCenter(ACT.x, ROW_Y[2], ACT.w, ROW_H), tCalc - 0.3, 0.7),
  ];
  const actText = ['lookup("opportunity")', 'lookup("curiosity")', 'calc(45.16 − 38.16)'];
  const actTyped = [tLookOpp + 0.2, tCuriosity + 0.2, tCalc + 0.2].map((t0, i) => typed(actText[i], win(T, t0, 0.8, ease.linear)));
  const obsF = [
    fly(T, STOP_ON_TRACK[3], slotCenter(OBS.x, ROW_Y[0], OBS.w, ROW_H), tFortyFive - 0.75, 0.75),
    fly(T, STOP_ON_TRACK[3], slotCenter(OBS.x, ROW_Y[1], OBS.w, ROW_H), tThirtyEight - 0.75, 0.75),
    fly(T, STOP_ON_TRACK[3], slotCenter(OBS.x, ROW_Y[2], OBS.w, ROW_H), tSeven - 0.75, 0.75),
  ];
  const obsNum = ['45.16 km', '38.16 km', '7.00 km'];
  const obsNumO = [tFortyFive, tThirtyEight, tSeven].map((t0) => win(T, t0, 0.3));
  const badgeO = [win(T, tEvidence, 0.4, ease.pop), win(T, tVerified, 0.4, ease.pop), win(T, tSeven + 0.4, 0.4, ease.pop)];

  // the request threads out to the sources, and the sources themselves (gone when the page splits)
  const outsideO = 1 - win(T, tCompare, 0.5, ease.move);
  const tagsO = 1 - win(T, tThird + 1.2, 0.6, ease.move);
  const thread0 = win(T, tLookOpp + 0.6, 0.7, ease.draw);
  const thread1 = win(T, tCuriosity + 0.6, 0.7, ease.draw);
  const fetchedGlow = win(T, tFetched, 0.5);
  const tag0 = win(T, tLookOpp + 1.0, 0.5);
  const tag0b = win(T, tFortyFive + 0.4, 0.5);
  const tag1 = win(T, tCuriosity + 1.0, 0.5);
  const tag1b = win(T, tOctober, 0.5);
  const tag1Glow = blip(T, voice.on(5, 'october'), 1.4);
  // "not from memory" → "fetched" → "evidence", under the first number
  const memX = span(T, tNotRemembered, tFetched - 0.15, 0.3, 0.25);
  const memStrike = win(T, tNotRemembered + 0.45, 0.35, ease.draw);
  const fetchedO = span(T, tFetched, tEvidence - 0.1, 0.3, 0.2);
  const evidenceO = span(T, tEvidence, tCuriosity - 0.1, 0.3, 0.4);
  // facts fetched
  const factsO = win(T, tEvidence, 0.5) * outsideO;
  const factRoll = win(T, tVerified, 0.6, ease.move);
  // the calculator's inputs
  const inA = span(T, tMinusA, tCompare, 0.5, 0.5);
  const inB = span(T, tMinusB, tCompare, 0.5, 0.5);
  const glowA = blip(T, tMinusA, 1.4);
  const glowB = blip(T, tMinusB, 1.4);
  // the answer
  const ansU = win(T, tSpeak, 0.9, ease.move);
  const ansO = win(T, tSpeak, 0.3);
  const ansGlow = Math.max(blip(T, tSpeak + 0.6, 1.4), win(T, tGrounded, 0.6) * 0.9);
  const ansBox = win(T, tGrounded, 0.6, ease.draw);

  // ── line 7: claim vs claim plus trail
  const leftBubble = span(T, tPredictor, tMachinery - 0.9, 0.5, 0.5);
  const leftLabel = span(T, tPredictor + 0.4, tMachinery - 0.9, 0.5, 0.5);
  const trailLabel = span(T, tTrail, tMachinery - 0.9, 0.5, 0.5);
  const flashRow = (i: number) =>
    Math.max(blip(T, [tTwoLookups, tTwoLookups + 0.5, tSubtraction][i], 0.9), blip(T, tReplay + 0.1 + i * 0.45, 0.8));
  const playU = win(T, tReplay, 1.5, ease.linear);
  const playO = span(T, tReplay, tReplay + 1.7, 0.2, 0.3);
  const weightO = span(T, tWeight, tMachinery - 0.9, 0.5, 0.5);

  // ── line 8: the model inside the wiring
  const modelO = clamp01((mk - 0.6) * 3) * (1 - backFull);
  const lockO = win(T, tFineTuned, 0.5);
  const lockClosed = win(T, tTrained, 0.5, ease.pop);
  const modelGlow = win(T, tIntelligence, 0.6) * (1 - backFull);
  const wiringLabel = win(T, tWiring + 0.2, 0.5) * (1 - win(T, tOneQ, 0.6));

  // ── line 9: the finished page
  const bands = win(T, tLaps, 0.8, ease.draw);
  const lapsLabel = win(T, tLaps + 0.2, 0.5);
  const oneAnswer = win(T, tGrounded, 0.5);
  const crack = win(T, tBreaks, 1.2, ease.draw);
  const qMark = win(T, tBreaks + 0.8, 0.5, ease.pop);
  const didIt = win(T, tSucceeded, 0.6, ease.pop);

  const pageContent = (
    <g opacity={contentO}>
      {/* the question: the prompt */}
      {promptGlow > 0.01 && (
        <rect x={372} y={104} width={536} height={54} rx={12} fill={WIN} opacity={0.12 * promptGlow} stroke={WIN} strokeWidth={3} strokeOpacity={promptGlow} />
      )}
      <Txt x={640} y={142} size={32} weight={700} color={INK}>
        Which rover drove farther?
      </Txt>

      {/* line 0: the bare answer, typed token by token */}
      {answerO > 0.01 && T >= tPredicts && (
        <g opacity={answerO}>
          <text x={384} y={ANS_Y + 10} fontFamily={hand} fontStyle="italic" fontSize={30} fill={INK_SOFT}>
            {answerText}
            {T < tStops && <tspan fill={CLAIM} fontStyle="normal"> ▸</tspan>}
            {stopDot > 0.01 && (
              <tspan fill={CLAIM} fontStyle="normal" fontWeight={900}>
                {' '}●
              </tspan>
            )}
          </text>
          {memStamp > 0.01 && (
            <g transform={`translate(836 ${ANS_Y}) rotate(-7) scale(${0.8 + 0.2 * memStamp})`} opacity={memStamp}>
              <rect x={-74} y={-20} width={148} height={38} rx={6} fill="none" stroke={THOUGHT_INK} strokeWidth={3} />
              <Txt x={0} y={7} size={21} weight={800} color={THOUGHT_INK}>
                from memory
              </Txt>
            </g>
          )}
        </g>
      )}
      {dashO > 0.01 && (
        <g opacity={dashO}>
          <rect x={364} y={240} width={552} height={262} rx={14} fill="none" stroke={FAIL_INK} strokeWidth={2.5} strokeDasharray="10 8" opacity={0.7} />
          <Txt x={640} y={384} size={34} weight={700} color={FAIL_INK}>
            no evidence
          </Txt>
        </g>
      )}

      {/* the rovers in the answer slot */}
      {rovers > 0.01 && (
        <g opacity={rovers}>
          <Rover x={412} y={ANS_Y - 2} s={1.05} color={INK_SOFT} />
          <Txt x={446} y={ANS_Y + 9} size={26} anchor="start" color={INK} opacity={roverNames}>
            Opportunity
          </Txt>
          <Txt x={640} y={ANS_Y + 12} size={36} weight={800} color={CLAIM_INK}>
            ?
          </Txt>
          <Txt x={834} y={ANS_Y + 9} size={26} anchor="end" color={INK} opacity={roverNames}>
            Curiosity
          </Txt>
          <Rover x={868} y={ANS_Y - 2} s={1.05} color={INK_SOFT} flip />
        </g>
      )}

      {/* demo cards */}
      <Flying f={demoThought} w={THOUGHT_ROW.w} h={THOUGHT_ROW.h}>
        <Card x={0} y={0} w={THOUGHT_ROW.w} h={THOUGHT_ROW.h} edge={THOUGHT} uid={UID}>
          <Squiggle x={28} y={27} w={300} color={THOUGHT_INK} />
        </Card>
      </Flying>
      <Flying f={demoAct} w={ACT.w} h={ROW_H}>
        <Card x={0} y={0} w={ACT.w} h={ROW_H} edge={CLAIM} uid={UID}>
          <Squiggle x={28} y={29} w={200} color={CLAIM_INK} />
        </Card>
      </Flying>
      <Flying f={demoObs} w={OBS.w} h={ROW_H}>
        <Card x={0} y={0} w={OBS.w} h={ROW_H} edge={EVID} uid={UID} glow={contextGlow}>
          <Squiggle x={30} y={29} w={110} color={EVID_INK} />
          <Eye x={OBS.w - 44} y={28} s={1.1} color={EVID_INK} opacity={eyeO} />
        </Card>
      </Flying>

      {/* the trail */}
      <Flying f={thoughtF} w={THOUGHT_ROW.w} h={THOUGHT_ROW.h}>
        <Card x={0} y={0} w={THOUGHT_ROW.w} h={THOUGHT_ROW.h} edge={THOUGHT} uid={UID}>
          <text x={26} y={35} fontFamily={hand} fontStyle="italic" fontSize={26} fill={THOUGHT_INK}>
            {thoughtText}
          </text>
          <Magnifier x={474} y={26} s={1.15} color={THOUGHT_INK} opacity={magO} />
        </Card>
      </Flying>
      {[0, 1, 2].map((i) => {
        const fl = flashRow(i) * trailLabel;
        return (
          <g key={i}>
            <Flying f={actF[i]} w={ACT.w} h={ROW_H}>
              <Card x={0} y={0} w={ACT.w} h={ROW_H} edge={CLAIM} uid={UID} glow={fl}>
                {i === 2 && <Calculator x={30} y={28} s={0.95} />}
                <text x={i === 2 ? 50 : 22} y={36} fontFamily={mono} fontSize={22} fontWeight={600} fill={CLAIM_INK}>
                  {actTyped[i]}
                </text>
              </Card>
            </Flying>
            {actF[i].o > 0.5 && obsF[i].o < 0.5 && (
              <path d={`M ${ACT.x + ACT.w + 4} ${ROW_Y[i] + ROW_H / 2} h 22`} stroke={CLAIM} strokeWidth={3} opacity={0.6} />
            )}
            {obsF[i].o > 0.5 && <path d={`M ${ACT.x + ACT.w + 6} ${ROW_Y[i] + ROW_H / 2} h 18 l -6 -6 m 6 6 l -6 6`} stroke={INK_SOFT} strokeWidth={2.5} fill="none" />}
            <Flying f={obsF[i]} w={OBS.w} h={ROW_H}>
              <Card x={0} y={0} w={OBS.w} h={ROW_H} edge={EVID} uid={UID} glow={Math.max(fl, i === 0 ? glowA : i === 1 ? glowB : 0, i === 0 ? fetchedGlow * (1 - win(T, tEvidence + 1.2, 0.8)) * 0.8 : 0)}>
                <Txt x={OBS.w / 2 + 4} y={39} size={32} weight={800} color={EVID_INK} opacity={obsNumO[i]}>
                  {obsNum[i]}
                </Txt>
              </Card>
            </Flying>
            <Badge x={OBS.x + OBS.w - 4} y={ROW_Y[i] + 2} o={badgeO[i]} />
          </g>
        );
      })}

      {/* the calculator reads the two fetched numbers */}
      {inA > 0.01 && (
        <path d={`M ${OBS.x + 20} ${ROW_Y[0] + ROW_H} C ${OBS.x - 30} ${ROW_Y[0] + 110}, ${ACT.x + 250} ${ROW_Y[2] - 60}, ${ACT.x + 230} ${ROW_Y[2]}`} fill="none" stroke={EVID} strokeWidth={3} strokeDasharray="1 1" pathLength={1} strokeDashoffset={1 - win(T, tMinusA, 0.7, ease.draw)} opacity={inA} />
      )}
      {inB > 0.01 && (
        <path d={`M ${OBS.x + 20} ${ROW_Y[1] + ROW_H} C ${OBS.x - 10} ${ROW_Y[1] + 80}, ${ACT.x + 290} ${ROW_Y[2] - 30}, ${ACT.x + 280} ${ROW_Y[2]}`} fill="none" stroke={EVID} strokeWidth={3} strokeDasharray="1 1" pathLength={1} strokeDashoffset={1 - win(T, tMinusB, 0.7, ease.draw)} opacity={inB} />
      )}

      {/* "not from memory" → "fetched" → "evidence" */}
      {memX > 0.01 && (
        <g opacity={memX}>
          <Txt x={OBS.x + OBS.w / 2} y={ROW_Y[1] + 36} size={24} weight={700} color={THOUGHT_INK}>
            from memory
          </Txt>
          <line x1={OBS.x + 30} x2={OBS.x + 30 + 160 * memStrike} y1={ROW_Y[1] + 28} y2={ROW_Y[1] + 26} stroke={FAIL} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      <Txt x={OBS.x + OBS.w / 2} y={ROW_Y[1] + 36} size={26} weight={800} color={EVID_INK} opacity={fetchedO}>
        fetched
      </Txt>
      {evidenceO > 0.01 && (
        <g opacity={evidenceO} transform={`translate(${OBS.x + OBS.w / 2} ${ROW_Y[1] + 26}) rotate(-6) scale(${0.85 + 0.15 * evidenceO})`}>
          <rect x={-78} y={-22} width={156} height={44} rx={6} fill="none" stroke={EVID_INK} strokeWidth={3} />
          <Txt x={0} y={9} size={26} weight={800} color={EVID_INK}>
            evidence
          </Txt>
        </g>
      )}

      {/* line 9: three laps, one band each */}
      {bands > 0.01 &&
        [0, 1, 2].map((i) => {
          const u = clamp01(bands * 3 - i);
          return (
            <g key={i}>
              <rect x={346} y={ROW_Y[i]} width={10} height={(ROW_H / 2) * u} rx={2} fill={CLAIM} />
              <rect x={346} y={ROW_Y[i] + ROW_H / 2} width={10} height={(ROW_H / 2) * clamp01(u * 2 - 1)} rx={2} fill={EVID} />
            </g>
          );
        })}
      {crack > 0.01 && (
        <path
          d="M 340 516 l 60 -6 l 30 8 l 50 -10 l 40 9 l 60 -7 l 30 6 l 70 -9 l 40 8 l 60 -6 l 45 7 l 60 -8 l 55 5"
          fill="none"
          stroke={FAIL}
          strokeWidth={4}
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - crack}
        />
      )}
    </g>
  );

  // the answer bubble lives on the page, and rises out of the last card
  const ansFrom: P = [640, ANS_Y + 14];
  const ansTo: P = [640, ANS_Y];
  const ax = lerp(ansFrom[0], ansTo[0], ansU);
  const ay = lerp(ansFrom[1], ansTo[1], ansU);
  const ak = lerp(0.75, 1, ansU);

  return (
    <g>
      <CastDefs uid={UID} />
      <Dust T={T} />

      {/* the balance (line 7) */}
      <Beam x={640} y={98} L={300} deg={tiltDeg} uid={UID} opacity={beamO} />
      {beamO > 0.01 && (
        <g opacity={beamO} stroke="#b9c5d8" strokeWidth={2}>
          <line x1={beamL[0]} y1={beamL[1]} x2={330} y2={250 + lift - 28} />
          <line x1={beamR[0]} y1={beamR[1]} x2={938} y2={pyTop + 2} />
        </g>
      )}
      <Txt x={640} y={68} size={28} weight={700} opacity={weightO}>
        epistemic weight
      </Txt>
      <Txt x={640} y={138} size={22} weight={500} color={SOFT} opacity={weightO}>
        how far to trust it
      </Txt>

      {/* the ring */}
      {ringO > 0.01 && (
        <g opacity={ringO}>
          {wiringGlow > 0.01 && <path d={rrPath(g)} fill="none" stroke={CLAIM} strokeWidth={26} opacity={0.14 * wiringGlow} />}
          <path d={rrPath(g)} fill="none" stroke={ringColor} strokeWidth={5} pathLength={1} strokeDasharray={`${ringDraw} 1.01`} strokeLinecap="round" />
          {ringDraw > 0.98 && (
            <path d={rrPath(g)} fill="none" stroke={mix('#cfd9e8', CLAIM_LIT, wiringGlow)} strokeWidth={2.5} strokeDasharray="2 22" strokeDashoffset={-T * 34} opacity={0.75} />
          )}
          {/* stops */}
          {stops.map((p, i) => {
            const lit = litOf(i) * markerO;
            return (
              <g key={i} opacity={stopsO}>
                <Glow x={p[0]} y={p[1]} r={46} color={STOP_COL[i]} opacity={lit} />
                <circle cx={p[0]} cy={p[1]} r={16 + 4 * lit} fill="#0e1626" stroke={mix(STOP_COL[i], STOP_LIT[i], lit)} strokeWidth={4} />
                {i === 0 && (
                  <g stroke={WIN_LIT} strokeWidth={2.2} strokeLinecap="round">
                    <line x1={p[0] - 6} x2={p[0] + 6} y1={p[1] - 5} y2={p[1] - 5} />
                    <line x1={p[0] - 6} x2={p[0] + 6} y1={p[1]} y2={p[1]} />
                    <line x1={p[0] - 6} x2={p[0] + 3} y1={p[1] + 5} y2={p[1] + 5} />
                  </g>
                )}
                {i === 1 && [-6, 0, 6].map((dx) => <circle key={dx} cx={p[0] + dx} cy={p[1]} r={2.3} fill={THOUGHT_LIT} />)}
                {i === 2 && <Wrench x={p[0]} y={p[1]} s={0.72 + 0.25 * blip(T, tAct, 1.2)} color={CLAIM_LIT} />}
                {i === 3 && <Eye x={p[0]} y={p[1]} s={0.6} color={EVID_LIT} />}
              </g>
            );
          })}
          {markerO > 0.01 && (
            <g opacity={markerO}>
              <circle cx={marker[0]} cy={marker[1]} r={22} fill="#fff" opacity={0.12} />
              <circle cx={marker[0]} cy={marker[1]} r={8} fill="#fff" />
            </g>
          )}
          {/* the stops' names, on line 2 */}
          {stops.map((p, i) => {
            const right = i === 1 || i === 2;
            const o = namesO(i);
            if (o <= 0.01) return null;
            return (
              <g key={`n${i}`} opacity={o}>
                <Txt x={p[0] + (right ? 30 : -30)} y={p[1] + 10} size={30} weight={700} anchor={right ? 'start' : 'end'} color={STOP_LIT[i]}>
                  {STOP_NAME[i]}
                </Txt>
                {STOP_SUB[i] && (
                  <Txt x={p[0] + (right ? 30 : -30)} y={p[1] + 42} size={22} weight={500} anchor={right ? 'start' : 'end'} color={SOFT} opacity={subO(i)}>
                    {STOP_SUB[i]}
                  </Txt>
                )}
              </g>
            );
          })}
          {loopPillO > 0.01 && (
            <g opacity={loopPillO}>
              <rect x={572} y={41} width={136} height={36} rx={18} fill="#0e1626" stroke="#7d8ba3" strokeWidth={2} />
              <Txt x={640} y={67} size={24} weight={700}>
                the loop
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* the page */}
      <g transform={pageTf}>
        <g opacity={pageO}>
          {contextGlow > 0.01 && <rect x={PG.x - 10} y={PG.y - 10} width={PG.w + 20} height={PG.h + 20} rx={16} fill={WIN} opacity={0.18 * contextGlow} />}
          <Page x={PG.x} y={PG.y} w={PG.w} h={PG.h} uid={UID} />
        </g>
        {pageContent}
        {/* the answer */}
        {ansO > 0.01 && contentO > 0.01 && (
          <g opacity={ansO * contentO} transform={`translate(${ax} ${ay}) scale(${ak}) translate(${-640} ${-ANS_Y})`}>
            {ansBox > 0.01 && (
              <rect x={414} y={ANS_Y - 40} width={452} height={80} rx={14} fill="none" stroke={CLAIM} strokeWidth={3} pathLength={1} strokeDasharray={`${ansBox} 1`} />
            )}
            <Bubble cx={640} cy={ANS_Y} w={420} h={56} uid={UID} tail="none" glow={ansGlow}>
              <Txt x={640} y={ANS_Y + 10} size={30} weight={800} color={CLAIM_INK}>
                Opportunity, by 7 km so far
              </Txt>
            </Bubble>
          </g>
        )}
        {/* the model card the page shrinks into */}
        {modelO > 0.01 && (
          <g opacity={modelO} transform={`translate(640 312) scale(${1 / pk}) translate(-640 -312)`}>
            <Glow x={640} y={312} r={190} color={WIN} opacity={modelGlow} />
            <rect x={490} y={242} width={300} height={140} rx={18} fill="#14233b" stroke={mix(WIN, WIN_LIT, modelGlow)} strokeWidth={3 + 2 * modelGlow} />
            <Txt x={640} y={304} size={36} weight={800}>
              the model
            </Txt>
            <Lock x={562} y={340} s={0.9} opacity={lockO} open={1 - lockClosed} />
            <Txt x={588} y={350} size={24} weight={600} anchor="start" color={WIN_LIT} opacity={lockO}>
              not changed
            </Txt>
          </g>
        )}
      </g>

      {/* play button running down the trail (line 7) */}
      {playO > 0.01 && (() => {
        const y0 = pyTop + (ROW_Y[0] + ROW_H / 2 - 90) * pk;
        const y1 = pyTop + (ROW_Y[2] + ROW_H / 2 - 90) * pk;
        const x = pxTop + (PG.x - 640) * pk - 26;
        return <Play x={x} y={lerp(y0, y1, playU)} s={1.2} color={EVID_LIT} opacity={playO} />;
      })()}

      {/* outside the page: gloss, sources, the fact counter */}
      {glossO > 0.01 && (
        <g opacity={glossO}>
          <Txt x={286} y={254} size={26} weight={700} anchor="end" color={THOUGHT_LIT}>
            odometry =
          </Txt>
          <Txt x={286} y={286} size={24} weight={500} anchor="end" color={SOFT}>
            distance driven
          </Txt>
        </g>
      )}
      {thread0 > 0.01 && (
        <path d={`M ${obsF[0].o > 0.5 ? OBS.x + OBS.w + 4 : ACT.x + ACT.w + 4} ${ROW_Y[0] + ROW_H / 2} H 988`} stroke={mix(CLAIM, EVID_LIT, fetchedGlow)} strokeWidth={2.5 + 2 * fetchedGlow * (1 - win(T, tEvidence + 1.2, 0.8))} strokeDasharray="6 6" fill="none" opacity={thread0 * tagsO} strokeDashoffset={-T * 10} />
      )}
      {thread1 > 0.01 && (
        <path d={`M ${obsF[1].o > 0.5 ? OBS.x + OBS.w + 4 : ACT.x + ACT.w + 4} ${ROW_Y[1] + ROW_H / 2} H 988`} stroke={obsF[1].o > 0.5 ? EVID : CLAIM} strokeWidth={2.5} strokeDasharray="6 6" fill="none" opacity={thread1 * tagsO} strokeDashoffset={-T * 10} />
      )}
      {tag0 > 0.01 && (
        <g opacity={tag0 * tagsO}>
          <Txt x={996} y={ROW_Y[0] + 22} size={24} weight={800} anchor="start" color={TEXT}>
            NASA, at mission end
          </Txt>
          <Txt x={996} y={ROW_Y[0] + 50} size={20} weight={500} anchor="start" color={SOFT} opacity={tag0b}>
            Feb 2019: 28.06 miles
          </Txt>
        </g>
      )}
      {tag1 > 0.01 && (
        <g opacity={tag1 * tagsO}>
          {tag1Glow > 0.01 && <rect x={986} y={ROW_Y[1] + 30} width={240} height={30} rx={8} fill={EVID} opacity={0.22 * tag1Glow} />}
          <Txt x={996} y={ROW_Y[1] + 22} size={24} weight={800} anchor="start" color={TEXT}>
            Wikipedia
          </Txt>
          <Txt x={996} y={ROW_Y[1] + 52} size={20} weight={600} anchor="start" color={mix('#c8d2e0', '#ffffff', tag1Glow)} opacity={tag1b}>
            as of 30 October 2026
          </Txt>
        </g>
      )}
      {factsO > 0.01 && (
        <g opacity={factsO}>
          <Txt x={176} y={318} size={26} weight={700} color={EVID_LIT}>
            facts fetched
          </Txt>
          <clipPath id={`${UID}-roll`}>
            <rect x={100} y={330} width={152} height={100} />
          </clipPath>
          <g clipPath={`url(#${UID}-roll)`}>
            <Txt x={176} y={410 - 100 * factRoll} size={92} weight={800}>
              1
            </Txt>
            <Txt x={176} y={510 - 100 * factRoll} size={92} weight={800}>
              2
            </Txt>
          </g>
        </g>
      )}

      {/* line 7: the predictor's bare claim, hanging from the other end of the beam */}
      <Bubble cx={330} cy={250 + lift} w={420} h={58} uid={UID} tail="down" opacity={leftBubble}>
        <text x={330} y={260 + lift} textAnchor="middle" fontFamily={hand} fontStyle="italic" fontSize={28} fill={INK}>
          Opportunity, by about …
        </text>
      </Bubble>
      <Txt x={330} y={338 + lift} size={32} weight={700} opacity={leftLabel}>
        a claim
      </Txt>
      {trailLabel > 0.01 && (
        <g opacity={trailLabel}>
          <Txt x={612} y={pyTop + (ROW_Y[1] + ROW_H / 2 - 90) * pk + 10} size={30} weight={700} anchor="end" color={EVID_LIT}>
            + a trail
          </Txt>
          <path
            d={`M 628 ${pyTop + (ROW_Y[0] - 90) * pk} q -12 0 -12 14 V ${pyTop + (ROW_Y[2] + ROW_H - 90) * pk - 14} q 0 14 12 14`}
            fill="none"
            stroke={EVID_LIT}
            strokeWidth={3}
          />
        </g>
      )}

      {/* line 8: the wiring */}
      {wiringLabel > 0.01 && (
        <g opacity={wiringLabel}>
          <Txt x={884} y={318} size={34} weight={800} anchor="start" color={CLAIM_LIT}>
            the wiring
          </Txt>
          <Txt x={884} y={352} size={24} weight={500} anchor="start" color={SOFT}>
            the loop around it
          </Txt>
        </g>
      )}

      {/* line 9 */}
      <Txt x={262} y={ROW_Y[1] + 38} size={32} weight={800} anchor="end" color={TEXT} opacity={lapsLabel}>
        3 laps
      </Txt>
      <Txt x={262} y={ANS_Y + 11} size={32} weight={800} anchor="end" color={CLAIM_LIT} opacity={oneAnswer}>
        1 answer
      </Txt>
      <Txt x={262} y={536} size={48} weight={800} anchor="end" color={FAIL_LIT} opacity={qMark}>
        ?
      </Txt>
      <Bubble cx={1112} cy={120} w={196} h={60} uid={UID} tail="left" dashed opacity={didIt}>
        <Txt x={1112} y={131} size={30} weight={800} color={CLAIM_INK}>
          I did it
        </Txt>
      </Bubble>
    </g>
  );
}
export const vizScene = () => scene;

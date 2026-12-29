// Probability, chapter 4: one amber belief rides a hallway: it slides, spreads, multiplies with a ping, and snaps thin.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER, AMBER_HI, BLUE, BLUE_HI, DIM, GREY, INK, Ping, ROSE, Robot, RobotDefs, T, clamp, lerp, ramp, smooth, stagger,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-probability-4';

// ───────────── the filter run (example numbers: v 0.78, Q 0.06, R 0.30) ─────────────
interface Belief { mu: number; v: number }
const V = 0.78;
const Q = 0.06;
const R = 0.3;
const rand = mulberry32(1769);
const noise = gaussian(rand);
const N_STEPS = 10;
const TRUE: number[] = [1.15];
for (let k = 1; k < N_STEPS; k++) TRUE.push(TRUE[k - 1] + V + noise() * 0.05);
const Z: number[] = TRUE.map((x) => x + noise() * Math.sqrt(R));
const SCATTER: number[] = Array.from({ length: 6 }, () => TRUE[0] + noise() * Math.sqrt(R));
const predict = (b: Belief): Belief => ({ mu: b.mu + V, v: b.v + Q });
const update = (b: Belief, z: number): Belief => {
  const K = b.v / (b.v + R);
  return { mu: b.mu + K * (z - b.mu), v: (1 - K) * b.v };
};
const PRED: Belief[] = new Array(N_STEPS);
const POST: Belief[] = new Array(N_STEPS);
POST[0] = { mu: Z[0] + 0.12, v: 0.55 };
PRED[1] = predict(POST[0]);
PRED[2] = predict(PRED[1]); // a missed ping: predict on predict
POST[2] = update(PRED[2], Z[2]);
for (let k = 3; k < N_STEPS; k++) {
  PRED[k] = predict(POST[k - 1]);
  POST[k] = update(PRED[k], Z[k]);
}
const K2 = PRED[2].v / (PRED[2].v + R);

// pings while the robot first rolls in
const ROLL0 = -0.9;
const ROLL_T0 = 0.15;
const ROLL_T1 = 5.6;
const rollAt = (t: number) => ROLL0 + ((TRUE[0] - ROLL0) * (t - ROLL_T0)) / (ROLL_T1 - ROLL_T0);
const ROLL_PINGS = [2.37, 3.45, 4.5].map((t) => ({ t, x: rollAt(t) + noise() * Math.sqrt(R) }));

// ───────────── the bend (a sketch, not data) ─────────────
// After step 9 the track turns. A filter that believes in straight lines lags outside it; tuning
// pulls it closer; an extended filter follows the turn as a chain of short straight steps.
const TURN = 0.16;
const BEND_N = 7;
interface P2 { x: number; y: number }
const BEND: P2[] = [{ x: TRUE[9], y: 0 }];
for (let k = 1; k <= BEND_N; k++) {
  const a = TURN * (k - 0.5);
  BEND.push({ x: BEND[k - 1].x + V * Math.cos(a), y: BEND[k - 1].y + V * Math.sin(a) });
}
const BEND_Z: P2[] = BEND.map((p, k) => (k === 0 ? { x: Z[9], y: 0 } : { x: p.x + noise() * Math.sqrt(R), y: p.y + noise() * Math.sqrt(R) }));
function runFilter(q: number, heading: boolean): { est: P2[]; pred: P2[] } {
  let e: P2 = { x: POST[9].mu, y: 0 };
  let v = POST[9].v;
  const est: P2[] = [e];
  const pred: P2[] = [e];
  for (let k = 1; k <= BEND_N; k++) {
    const a = heading ? TURN * (k - 0.5) : 0;
    const p = { x: e.x + V * Math.cos(a), y: e.y + V * Math.sin(a) };
    v += q;
    const K = v / (v + R);
    e = { x: p.x + K * (BEND_Z[k].x - p.x), y: p.y + K * (BEND_Z[k].y - p.y) };
    v *= 1 - K;
    est.push(e);
    pred.push(p);
  }
  return { est, pred };
}
const WRONG = runFilter(Q, false).est;
const TUNED = runFilter(0.6, false).est;
const EXT = runFilter(Q, true);

// ───────────── drawing ─────────────
const FLOOR = 455;
const PING_Y = FLOOR + 24;
const CX = 520;
const H0 = 110; // a hump's peak is H0 / σ: taller means surer
const sd = (v: number) => Math.sqrt(v);
const peak = (v: number) => H0 / sd(v);
/** fade things panned toward the stage edges (keeps 40px clear) */
const edgeO = (x: number) => clamp((x - 45) / 45) * clamp((1235 - x) / 45);

/** the trail lifted into rows: step 9 stays on the floor, earlier steps rise */
const rowY = (k: number, lift: number) => FLOOR - (9 - k) * 38 * smooth(lift);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const ch = {
    life: c('life'),
    cam: tl.channel<CameraState>('cam', { x: 560, y: 400, k: 1.6 }, cameraInterp),
    truthHide: c('truthHide'),
    hall: c('hall'),
    robotX: c('robotX', ROLL0),
    pan: c('pan', 1.0),
    ppu: c('ppu', 150),
    rollPings: c('rollPings'),
    rollOut: c('rollOut'),
    gpsTxt: c('gpsTxt'),
    truthTxt: c('truthTxt'),
    scatter: c('scatter'),
    brace: c('brace'),
    scatterOut: c('scatterOut'),
    numDot: c('numDot'),
    bell: c('bell'),
    mu: c('mu', POST[0].mu),
    v: c('v', POST[0].v),
    scan: c('scan'),
    beliefTxt: c('beliefTxt'),
    tallerTxt: c('tallerTxt'),
    gauss: c('gauss'),
    muMark: c('muMark'),
    sigMark: c('sigMark'),
    l3Out: c('l3Out'),
    varTxt: c('varTxt'),
    slideTxt: c('slideTxt'),
    spreadTxt: c('spreadTxt'),
    l4Out: c('l4Out'),
    exNote: c('exNote'),
    miss: c('miss'),
    ghosts: c('ghosts'),
    chainTxt: c('chainTxt'),
    stepTxt: c('stepTxt'),
    melt: c('melt'),
    l5Out: c('l5Out'),
    ping: c('ping'),
    sensor: c('sensor'),
    yourTxt: c('yourTxt'),
    sensorTxt: c('sensorTxt'),
    old: c('old'),
    mulTxt: c('mulTxt'),
    f21: c('f21'),
    arrows: c('arrows'),
    l7Out: c('l7Out'),
    slider: c('slider'),
    kTxt: c('kTxt'),
    kForm: c('kForm'),
    trust: c('trust'),
    l8Out: c('l8Out'),
    dots: c('dots'), // how many estimate dots are on the hallway (0..8)
    pings: c('pings'), // how many loop pings are on the hallway (0..8)
    loopTxt: c('loopTxt'),
    phase: c('phase'), // 0 predict, 1 correct
    bellOut: c('bellOut'),
    lift: c('lift'),
    tightTxt: c('tightTxt'),
    weightTxt: c('weightTxt'),
    bend: c('bend'),
    drive: c('drive'), // robot's progress along the bend, 0..BEND_N
    wrongTxt: c('wrongTxt'),
    guarTxt: c('guarTxt'),
    tune: c('tune'),
    knobs: c('knobs'),
    knobsOut: c('knobsOut'),
    segs: c('segs'),
    ext: c('ext'),
    extTxt: c('extTxt'),
    approxTxt: c('approxTxt'),
  };
  const E = ease;
  const v = voice;
  tl.tween(ch.life, v.duration, { at: 0, dur: v.duration, ease: E.linear });

  // 0 · a robot rolls down a hallway; GPS pings
  tl.tween(ch.hall, 1, { at: 0.05, dur: 1.2, ease: E.draw });
  tl.tween(ch.robotX, TRUE[0], { at: ROLL_T0, dur: ROLL_T1 - ROLL_T0, ease: E.linear });
  tl.tween(ch.rollPings, 1, { at: ROLL_PINGS[0].t, dur: ROLL_PINGS[2].t - ROLL_PINGS[0].t + 0.4, ease: E.linear });
  tl.tween(ch.gpsTxt, 1, { at: v.on(0, 'GPS'), dur: 0.5, ease: E.enter });
  // 1 · pings scatter around the truth
  tl.tween(ch.rollOut, 1, { at: v.at(1), dur: 0.6, ease: E.move });
  tl.tween(ch.scatter, 1, { at: v.on(1, 'somewhere') - 0.1, dur: 1.4, ease: E.linear });
  tl.tween(ch.truthTxt, 1, { at: v.on(1, 'truth'), dur: 0.5, ease: E.enter });
  tl.tween(ch.brace, 1, { at: v.on(1, 'Near'), dur: 0.7, ease: E.draw });
  // 2 · don't store a number, store a belief
  tl.tween(ch.cam, CAMERA_HOME, { at: v.at(2), dur: 1.6, ease: E.move });
  tl.tween(ch.scatterOut, 1, { at: v.at(2), dur: 0.6, ease: E.move });
  tl.tween(ch.numDot, 1, { at: v.on(2, 'number'), dur: 0.4, ease: E.pop });
  tl.tween(ch.bell, 1, { at: v.on(2, 'store#2'), dur: 1.1, ease: E.move });
  tl.tween(ch.beliefTxt, 1, { at: v.on(2, 'belief'), dur: 0.5, ease: E.enter });
  tl.tween(ch.scan, 1, { at: v.on(2, 'every'), dur: 2.1, ease: E.linear });
  tl.tween(ch.tallerTxt, 1, { at: v.on(2, 'weighted'), dur: 0.5, ease: E.enter });
  // 3 · one Gaussian: μ and σ
  tl.tween(ch.truthHide, 1, { at: v.on(3, 'Gaussian') - 0.1, dur: 0.3, ease: E.move });
  tl.tween(ch.truthHide, 0, { at: v.at(4) + 0.3, dur: 0.5, ease: E.move });
  tl.tween(ch.gauss, 1, { at: v.on(3, 'Gaussian'), dur: 0.5, ease: E.enter });
  tl.tween(ch.muMark, 1, { at: v.on(3, 'guess'), dur: 0.6, ease: E.draw });
  tl.tween(ch.sigMark, 1, { at: v.on(3, 'doubt'), dur: 0.6, ease: E.draw });
  tl.tween(ch.varTxt, 1, { at: v.after(3, 'doubt') + 0.2, dur: 0.5, ease: E.enter });
  tl.tween(ch.l3Out, 1, { at: v.at(4) - 0.1, dur: 0.5, ease: E.move });
  // 4 · the robot moves; slide; spread
  tl.tween(ch.robotX, TRUE[1], { at: v.on(4, 'robot'), dur: 1.1, ease: E.move });
  tl.tween(ch.pan, 1.75, { at: v.on(4, 'robot'), dur: 2.4, ease: E.move });
  tl.tween(ch.mu, PRED[1].mu, { at: v.on(4, 'Slide'), dur: 0.9, ease: E.move });
  tl.tween(ch.slideTxt, 1, { at: v.on(4, 'Slide'), dur: 0.5, ease: E.enter });
  tl.tween(ch.exNote, 1, { at: v.on(4, 'Slide'), dur: 0.5, ease: E.enter });
  tl.tween(ch.v, PRED[1].v, { at: v.on(4, 'spread'), dur: 0.8, ease: E.move });
  tl.tween(ch.spreadTxt, 1, { at: v.on(4, 'spread'), dur: 0.5, ease: E.enter });
  tl.tween(ch.l4Out, 1, { at: v.end(4) + 0.2, dur: 0.5, ease: E.move });
  // 5 · a missed ping; doubt adds up; a slow melt
  tl.tween(ch.miss, 1, { at: v.on(5, 'Miss'), dur: 0.5, ease: E.pop });
  tl.tween(ch.robotX, TRUE[2], { at: v.on(5, 'ping') + 0.1, dur: 1.1, ease: E.move });
  tl.tween(ch.pan, 2.5, { at: v.on(5, 'ping') + 0.1, dur: 2.2, ease: E.move });
  tl.tween(ch.mu, PRED[2].mu, { at: v.on(5, 'doubt'), dur: 0.9, ease: E.move });
  tl.tween(ch.v, PRED[2].v, { at: v.on(5, 'keeps'), dur: 0.8, ease: E.move });
  tl.tween(ch.chainTxt, 1, { at: v.on(5, 'keeps'), dur: 0.5, ease: E.enter });
  tl.tween(ch.ghosts, 1, { at: v.on(5, 'each'), dur: 0.8, ease: E.enter });
  tl.tween(ch.stepTxt, 1, { at: v.on(5, 'adds'), dur: 0.5, ease: E.enter });
  tl.tween(ch.melt, 1, { at: v.on(5, 'slow'), dur: 1.3, ease: E.move });
  tl.tween(ch.l5Out, 1, { at: v.end(5) + 0.1, dur: 0.6, ease: E.move });
  // 6 · a ping arrives, with its own Gaussian
  tl.tween(ch.ppu, 280, { at: v.at(6), dur: 1.1, ease: E.move });
  tl.tween(ch.pan, 2.72, { at: v.at(6), dur: 1.1, ease: E.move });
  tl.tween(ch.ping, 1, { at: v.on(6, 'ping'), dur: 0.5, ease: E.enter });
  tl.tween(ch.truthHide, 1, { at: v.at(6), dur: 0.4, ease: E.move });
  tl.tween(ch.truthHide, 0, { at: v.on(10, 'truth'), dur: 0.5, ease: E.move });
  tl.tween(ch.sensor, 1, { at: v.on(6, 'its own'), dur: 0.9, ease: E.move });
  tl.tween(ch.yourTxt, 1, { at: v.on(6, 'its own'), dur: 0.5, ease: E.enter });
  tl.tween(ch.sensorTxt, 1, { at: v.on(6, "sensor's"), dur: 0.5, ease: E.enter });
  // 7 · multiply: taller and thinner
  tl.set(ch.old, 1, v.on(7, 'Multiply') - 0.01);
  tl.tween(ch.mu, POST[2].mu, { at: v.on(7, 'Multiply'), dur: 1.3, ease: E.move });
  tl.tween(ch.v, POST[2].v, { at: v.on(7, 'Multiply'), dur: 1.3, ease: E.move });
  tl.tween(ch.mulTxt, 1, { at: v.on(7, 'belief'), dur: 0.5, ease: E.enter });
  tl.tween(ch.f21, 1, { at: v.on(7, 'two'), dur: 0.5, ease: E.enter });
  tl.tween(ch.arrows, 1, { at: v.on(7, 'taller'), dur: 0.6, ease: E.enter });
  tl.tween(ch.l7Out, 1, { at: v.end(7) + 0.2, dur: 0.5, ease: E.move });
  // 8 · the Kalman gain: who to trust, by how much
  tl.tween(ch.slider, 1, { at: v.on(8, 'Kalman'), dur: 0.8, ease: E.draw });
  tl.tween(ch.kTxt, 1, { at: v.on(8, 'K'), dur: 0.4, ease: E.pop });
  tl.tween(ch.kForm, 1, { at: v.on(8, 'just'), dur: 0.5, ease: E.enter });
  tl.tween(ch.trust, 1, { at: v.on(8, 'who'), dur: 0.5, ease: E.enter });
  tl.tween(ch.l8Out, 1, { at: v.end(8) + 0.15, dur: 0.6, ease: E.move });
  tl.tween(ch.dots, 1, { at: v.end(8) + 0.3, dur: 0.4, ease: E.pop });
  tl.tween(ch.pings, 1, { at: v.end(8) + 0.3, dur: 0.01, ease: E.linear });
  // 9 · predict, correct, on repeat
  tl.tween(ch.ppu, 150, { at: v.at(9), dur: 1.1, ease: E.move });
  tl.tween(ch.pan, 3.3, { at: v.at(9), dur: 1.1, ease: E.move });
  tl.tween(ch.loopTxt, 1, { at: v.on(9, 'run'), dur: 0.5, ease: E.enter });
  const cycles: [number, number, number][] = [
    [v.on(9, 'slide'), v.on(9, 'spread'), v.on(9, 'snap')],
    [v.on(9, 'Predict'), v.on(9, 'Predict') + 0.01, v.on(9, 'correct')],
    [v.on(9, 'predict#2'), v.on(9, 'predict#2') + 0.01, v.on(9, 'correct#2')],
  ];
  cycles.forEach(([slide, spread, snap], j) => {
    const k = j + 3;
    tl.set(ch.phase, 0, slide);
    tl.tween(ch.robotX, TRUE[k], { at: slide, dur: 0.75, ease: E.move });
    tl.tween(ch.pan, TRUE[k] + 0.15, { at: slide, dur: 1.2, ease: E.move });
    tl.tween(ch.mu, PRED[k].mu, { at: slide, dur: 0.55, ease: E.move });
    tl.tween(ch.v, PRED[k].v, { at: spread, dur: 0.5, ease: E.move });
    tl.tween(ch.pings, j + 2, { at: snap - 0.15, dur: 0.15, ease: E.linear });
    tl.set(ch.phase, 1, snap);
    tl.tween(ch.mu, POST[k].mu, { at: snap, dur: 0.4, ease: E.move });
    tl.tween(ch.v, POST[k].v, { at: snap, dur: 0.4, ease: E.move });
    tl.tween(ch.dots, j + 2, { at: snap + 0.3, dur: 0.3, ease: E.linear });
  });
  // 10 · the estimate hugs the truth; then the track bends
  tl.tween(ch.bellOut, 1, { at: v.at(10), dur: 0.8, ease: E.move });
  tl.tween(ch.loopTxt, 0, { at: v.at(10), dur: 0.5, ease: E.move });
  tl.tween(ch.ppu, 140, { at: v.at(10), dur: 1.4, ease: E.move });
  tl.tween(ch.pan, 5.6, { at: v.at(10), dur: 1.4, ease: E.move });
  tl.tween(ch.lift, 1, { at: v.on(10, 'hugs'), dur: 1.3, ease: E.linear });
  tl.tween(ch.lift, 0, { at: v.on(10, 'But'), dur: 0.9, ease: E.linear });
  [6, 7, 8, 9].forEach((k, j) => {
    const at = v.at(10) + 0.5 + j * 0.75;
    tl.tween(ch.robotX, TRUE[k], { at, dur: 0.6, ease: E.move });
    tl.tween(ch.pings, k - 1, { at: at + 0.35, dur: 0.15, ease: E.linear });
    tl.tween(ch.dots, k - 1, { at: at + 0.55, dur: 0.15, ease: E.linear });
  });
  tl.tween(ch.tightTxt, 1, { at: v.on(10, 'tighter'), dur: 0.5, ease: E.enter });
  tl.tween(ch.weightTxt, 1, { at: v.on(10, 'trust'), dur: 0.5, ease: E.enter });
  tl.tween(ch.tightTxt, 0, { at: v.on(10, 'But'), dur: 0.4, ease: E.move });
  tl.tween(ch.weightTxt, 0, { at: v.on(10, 'But'), dur: 0.4, ease: E.move });
  tl.tween(ch.pan, 9.5, { at: v.on(10, 'But'), dur: 1.4, ease: E.move });
  tl.tween(ch.ppu, 110, { at: v.on(10, 'But'), dur: 1.4, ease: E.move });
  tl.tween(ch.bend, 1, { at: v.on(10, 'if'), dur: 1.0, ease: E.draw });
  tl.tween(ch.drive, BEND_N, { at: v.on(10, 'model'), dur: 3.4, ease: E.linear });
  tl.tween(ch.wrongTxt, 1, { at: v.on(10, 'wrong'), dur: 0.5, ease: E.enter });
  tl.tween(ch.guarTxt, 1, { at: v.on(10, 'no longer'), dur: 0.5, ease: E.enter });
  tl.tween(ch.knobs, 1, { at: v.on(10, 'Tuning'), dur: 0.5, ease: E.enter });
  tl.tween(ch.tune, 1, { at: v.on(10, 'Tuning'), dur: 1.0, ease: E.move });
  tl.tween(ch.guarTxt, 0, { at: v.on(10, 'curves'), dur: 0.4, ease: E.move });
  tl.tween(ch.wrongTxt, 0, { at: v.on(10, 'curves'), dur: 0.4, ease: E.move });
  tl.tween(ch.segs, 1, { at: v.on(10, 'curves'), dur: 1.2, ease: E.draw });
  tl.tween(ch.extTxt, 1, { at: v.on(10, 'extended'), dur: 0.5, ease: E.enter });
  tl.tween(ch.ext, 1, { at: v.on(10, 'extended'), dur: 1.0, ease: E.move });
  tl.tween(ch.cam, { x: 600, y: 320, k: 1.14 }, { at: v.on(10, 'extended'), dur: 1.6, ease: E.move });
  tl.tween(ch.knobsOut, 1, { at: v.on(10, 'which'), dur: 0.5, ease: E.move });
  tl.tween(ch.approxTxt, 1, { at: v.on(10, 'only'), dur: 0.5, ease: E.enter });
  return { tl, ch };
}
const scene = buildScene();
const { ch } = scene;
type S = SceneState;
const g = (s: S, k: Exclude<keyof typeof ch, 'cam'>) => s.get(ch[k]);
const g2 = (s: S) => s.get(ch.cam);

/** A hump over the hallway. */
function humpPath(mu: number, v: number, sxOf: (x: number) => number, wxOf: (sx: number) => number, scale = 1, close = false) {
  let d = '';
  const n = 140;
  for (let i = 0; i <= n; i++) {
    const sx = 40 + (1200 * i) / n;
    const x = wxOf(sx);
    const y = FLOOR - scale * peak(v) * Math.exp(-((x - mu) ** 2) / (2 * v));
    d += `${i ? 'L' : 'M'}${sx.toFixed(1)},${y.toFixed(1)}`;
  }
  if (close) d += `L1240,${FLOOR}L40,${FLOOR}Z`;
  return d;
}

function Knob({ x, y, turn, label, o }: { x: number; y: number; turn: number; label: string; o: number }) {
  if (o < 0.01) return null;
  const a = -130 + 260 * turn;
  const rad = (a - 90) * (Math.PI / 180);
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={26} fill="#111827" stroke={INK} strokeWidth={2.5} />
      <line x1={x} y1={y} x2={x + 20 * Math.cos(rad)} y2={y + 20 * Math.sin(rad)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <T x={x + 40} y={y + 9} size={26}>{label}</T>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = g(s, 'life');
  const pan = g(s, 'pan');
  const ppu = g(s, 'ppu');
  const sx = (x: number) => CX + (x - pan) * ppu;
  const wx = (px: number) => pan + (px - CX) / ppu;
  const hall = g(s, 'hall');
  const robotX = g(s, 'robotX');
  const mu = g(s, 'mu');
  const v = g(s, 'v');
  const bell = smooth(g(s, 'bell'));
  const bellOut = g(s, 'bellOut');
  const bellO = bell * (1 - bellOut);
  const old = g(s, 'old') * (1 - g(s, 'l8Out'));
  const sensor = g(s, 'sensor') * (1 - g(s, 'l8Out'));
  const ping = g(s, 'ping');
  const dots = g(s, 'dots');
  const pings = g(s, 'pings');
  const bend = g(s, 'bend');
  const drive = g(s, 'drive');
  const tune = smooth(g(s, 'tune'));
  const ext = smooth(g(s, 'ext'));
  const segs = g(s, 'segs');
  const lift = g(s, 'lift');

  // the robot: on the hallway, or driving the bend
  let rX = sx(robotX);
  let rY = FLOOR;
  let rRot = 0;
  if (drive > 0) {
    const k = Math.min(BEND_N - 1, Math.floor(drive));
    const u = drive - k;
    const a = BEND[k];
    const b = BEND[k + 1];
    rX = sx(lerp(a.x, b.x, u));
    rY = FLOOR - lerp(a.y, b.y, u) * ppu;
    rRot = -(TURN * (k + u)) * (180 / Math.PI);
  }
  const spin = (robotX + drive * V) * 160;
  const blink = 0.5 + 0.5 * Math.sin(life * 4);

  const muSX = sx(mu);
  const pk = peak(v);
  const oldMu = PRED[2].mu;
  const oldV = PRED[2].v;

  // floor tiles move with the pan, so the hallway reads as travelled
  const tiles: number[] = [];
  for (let x = Math.floor(wx(40) * 2) / 2; x <= wx(1240); x += 0.5) tiles.push(x);

  const scan = g(s, 'scan');
  const scanX = lerp(muSX - 2.6 * sd(v) * ppu, muSX + 2.6 * sd(v) * ppu, scan);
  const scanY = FLOOR - bell * pk * Math.exp(-((wx(scanX) - mu) ** 2) / (2 * v));

  const melt = g(s, 'melt');
  const meltV = lerp(PRED[2].v, 2.6, melt);
  const meltMu = lerp(PRED[2].mu, PRED[2].mu + 1.2, melt);

  // the slider for K
  const sl = g(s, 'slider') * (1 - g(s, 'l8Out'));
  const slA = sx(oldMu);
  const slB = sx(Z[2]);
  const slY = 150;
  const handleX = lerp(slA, slB, K2 * smooth(ramp(g(s, 'slider'), 0.3, 1)));

  // the loop text: which phase is on
  const phase = g(s, 'phase');
  const loopTxt = g(s, 'loopTxt');

  // the bend: screen positions
  const b2s = (p: P2) => ({ x: sx(p.x), y: FLOOR - p.y * ppu });
  const bendPath = BEND.map((p, k) => `${k ? 'L' : 'M'}${b2s(p).x.toFixed(1)},${b2s(p).y.toFixed(1)}`).join('');

  return (
    <g>
      <defs>
        <RobotDefs id={ID} />
        <linearGradient id={`${ID}-belief`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={AMBER} stopOpacity={0.55} />
          <stop offset="1" stopColor={AMBER} stopOpacity={0.04} />
        </linearGradient>
        <linearGradient id={`${ID}-sensor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE} stopOpacity={0.3} />
          <stop offset="1" stopColor={BLUE} stopOpacity={0.02} />
        </linearGradient>
        <linearGradient id={`${ID}-floor`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={INK} stopOpacity={0} />
          <stop offset="0.08" stopColor={INK} stopOpacity={0.65} />
          <stop offset="0.92" stopColor={INK} stopOpacity={0.65} />
          <stop offset="1" stopColor={INK} stopOpacity={0} />
        </linearGradient>
      </defs>

      <Camera {...g2(s)}>
      {/* the hallway */}
      <rect x={640 - 600 * hall} width={1200 * hall} y={FLOOR} height={3} fill={`url(#${ID}-floor)`} />
      <g opacity={hall * 0.5}>
        {tiles.map((x) => {
          const px = sx(x);
          if (px < 50 || px > 1230) return null;
          return <line key={x} x1={px} x2={px - 6} y1={FLOOR + 6} y2={FLOOR + 14} stroke={INK} strokeWidth={1.5} />;
        })}
      </g>

      {/* the bend (a sketch) */}
      {bend > 0.01 && (
        <path d={bendPath} fill="none" stroke={ROSE} strokeWidth={4} strokeOpacity={0.55} strokeLinecap="round"
          strokeDasharray={`${700 * bend} 2000`} />
      )}

      {/* the sensor's hump */}
      {sensor > 0.01 && (
        <g opacity={sensor}>
          <path d={humpPath(Z[2], R, sx, wx, smooth(sensor), true)} fill={`url(#${ID}-sensor)`} />
          <path d={humpPath(Z[2], R, sx, wx, smooth(sensor))} fill="none" stroke={BLUE} strokeWidth={3.5} strokeDasharray="9 7" />
        </g>
      )}
      {/* the old belief, as an outline, while the new one grows */}
      {old > 0.01 && bellO > 0.01 && (
        <path d={humpPath(oldMu, oldV, sx, wx)} fill="none" stroke={AMBER} strokeWidth={2.5} strokeOpacity={0.8 * old}
          strokeDasharray="3 6" />
      )}
      {/* ghosts of the spread, step by step */}
      {g(s, 'ghosts') > 0.01 && (
        <g opacity={g(s, 'ghosts') * (1 - g(s, 'l5Out'))}>
          {[POST[0], PRED[1]].map((b, k) => (
            <path key={k} d={humpPath(b.mu, b.v, sx, wx)} fill="none" stroke={AMBER} strokeWidth={2.2} strokeOpacity={0.75}
              strokeDasharray="4 6" />
          ))}
        </g>
      )}
      {melt > 0.01 && (
        <path d={humpPath(meltMu, meltV, sx, wx)} fill="none" stroke={AMBER} strokeWidth={2.5} strokeDasharray="10 8"
          opacity={(1 - g(s, 'l5Out')) * Math.min(1, melt * 3)} />
      )}

      {/* the belief */}
      {bellO > 0.01 && (
        <g opacity={bellO}>
          <path d={humpPath(mu, v, sx, wx, bell, true)} fill={`url(#${ID}-belief)`} />
          <path d={humpPath(mu, v, sx, wx, bell)} fill="none" stroke={AMBER} strokeWidth={12} strokeOpacity={0.12} />
          <path d={humpPath(mu, v, sx, wx, bell)} fill="none" stroke={old > 0.5 ? AMBER_HI : AMBER} strokeWidth={4} />
          {scan > 0 && scan < 1 && (
            <g>
              <line x1={scanX} x2={scanX} y1={FLOOR} y2={scanY} stroke={AMBER_HI} strokeWidth={3} />
              <circle cx={scanX} cy={scanY} r={8} fill={AMBER_HI} />
            </g>
          )}
        </g>
      )}
      {/* a number, before it became a belief */}
      {g(s, 'numDot') > 0.01 && bell < 1 && (
        <circle cx={muSX} cy={FLOOR} r={10 * g(s, 'numDot')} fill={AMBER} opacity={1 - bell} />
      )}

      {/* μ and σ */}
      {g(s, 'gauss') > 0.01 && (
        <g opacity={1 - g(s, 'l3Out')}>
          <T x={muSX} y={FLOOR - pk - 30} size={30} anchor="middle" weight={700} o={g(s, 'gauss')}>
            Gaussian: a bell-shaped belief
          </T>
          {g(s, 'muMark') > 0.01 && (
            <g>
              <line x1={muSX} x2={muSX} y1={FLOOR} y2={FLOOR - pk * g(s, 'muMark')} stroke={INK} strokeWidth={3} />
              <T x={muSX - 14} y={FLOOR - pk * 0.35} size={28} anchor="end" weight={700} halo o={g(s, 'muMark')}>μ = best guess</T>
            </g>
          )}
          {g(s, 'sigMark') > 0.01 && (
            <g>
              <line x1={muSX} x2={muSX + sd(v) * ppu * g(s, 'sigMark')} y1={FLOOR - pk * 0.6065} y2={FLOOR - pk * 0.6065}
                stroke={INK} strokeWidth={3} />
              <line x1={muSX + sd(v) * ppu} x2={muSX + sd(v) * ppu} y1={FLOOR - pk * 0.6065 - 10} y2={FLOOR - pk * 0.6065 + 10}
                stroke={INK} strokeWidth={3} opacity={g(s, 'sigMark')} />
              <T x={muSX + sd(v) * ppu + 16} y={FLOOR - pk * 0.6065 + 9} size={28} weight={700} halo o={g(s, 'sigMark')}>
                σ = doubt
              </T>
              <T x={muSX + sd(v) * ppu + 84} y={FLOOR - pk * 0.6065 + 43} size={24} color={DIM} halo o={g(s, 'varTxt')}>
                σ² = variance
              </T>
            </g>
          )}
        </g>
      )}

      {/* the first pings, and the scatter */}
      {ROLL_PINGS.map((p, k) => (
        <Ping key={k} x={sx(p.x)} y={PING_Y} o={stagger(g(s, 'rollPings'), k, 3, 0.3) * (1 - g(s, 'rollOut'))} />
      ))}
      <T x={sx(ROLL_PINGS[0].x) - 4} y={PING_Y + 40} size={24} color={BLUE} weight={700} anchor="middle"
        o={g(s, 'gpsTxt') * (1 - g(s, 'rollOut'))}>
        GPS ping
      </T>
      {SCATTER.map((x, k) => (
        <Ping key={k} x={sx(x)} y={PING_Y} o={stagger(g(s, 'scatter'), k, 6, 1) * (1 - g(s, 'scatterOut'))} />
      ))}
      {g(s, 'brace') > 0.01 && (
        <g opacity={g(s, 'brace') * (1 - g(s, 'scatterOut'))}>
          <path
            d={`M${sx(Math.min(...SCATTER))},${PING_Y + 22} v10 H${sx(Math.max(...SCATTER))} v-10`}
            fill="none" stroke={BLUE_HI} strokeWidth={2.5}
          />
          <T x={sx(Math.max(...SCATTER)) + 28} y={PING_Y + 9} size={24} color={BLUE_HI} weight={600}>
            pings scatter around it
          </T>
        </g>
      )}

      {/* a missed ping */}
      {g(s, 'miss') > 0.01 && (
        <g opacity={g(s, 'miss') * (1 - g(s, 'l5Out'))}>
          <Ping x={sx(TRUE[2])} y={PING_Y} color={GREY} glow={false} />
          <T x={sx(TRUE[2]) + 24} y={PING_Y + 8} size={24} color={DIM}>no ping, no correction</T>
        </g>
      )}

      {/* the trail: each step's ping and estimate; lifted into a ladder (one row per step) to compare */}
      {lift > 0.01 && (
        <g opacity={smooth(ramp(lift, 0.3, 1))}>
          <path d={[2, 3, 4, 5, 6, 7, 8, 9].filter((k, j) => clamp(dots - j) > 0.5)
            .map((k, j) => `${j ? 'L' : 'M'}${sx(TRUE[k]).toFixed(1)},${rowY(k, lift).toFixed(1)}`).join('')}
            fill="none" stroke={ROSE} strokeWidth={2.5} strokeOpacity={0.6} />
          {[2, 3, 4, 5, 6, 7, 8, 9].map((k, j) => {
            if (clamp(dots - j) <= 0.01) return null;
            const y = rowY(k, lift);
            return (
              <g key={k}>
                <line x1={sx(TRUE[k])} x2={sx(Z[k])} y1={y} y2={y} stroke={BLUE} strokeWidth={2} strokeOpacity={0.7} />
                <line x1={sx(TRUE[k])} x2={sx(POST[k].mu)} y1={y} y2={y} stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
                <line x1={sx(TRUE[k])} x2={sx(TRUE[k])} y1={y - 12} y2={y + 12} stroke={ROSE} strokeWidth={3.5} />
              </g>
            );
          })}
        </g>
      )}
      {lift > 0.01 && (
        <g opacity={smooth(ramp(lift, 0.3, 1))}>
          <line x1={66} x2={66} y1={FLOOR - 4} y2={rowY(2, 1) + 4} stroke={DIM} strokeWidth={2} />
          <path d={`M58,${rowY(2, 1) + 14} L66,${rowY(2, 1)} L74,${rowY(2, 1) + 14}`} fill="none" stroke={DIM} strokeWidth={2} />
          <g transform={`rotate(-90 52 ${(FLOOR + rowY(2, 1)) / 2})`}>
            <T x={52} y={(FLOOR + rowY(2, 1)) / 2} size={24} anchor="middle" color={DIM}>earlier steps</T>
          </g>
          <T x={1190} y={FLOOR + 44} size={24} anchor="end" color={DIM}>position →</T>
        </g>
      )}
      {ping > 0.01 && (
        <Ping x={sx(Z[2])} y={lerp(lerp(PING_Y - 120, PING_Y, smooth(ping)), rowY(2, lift), smooth(lift))} o={Math.min(1, ping * 2) * (1 - segs)}
          size={lift > 0.5 ? 9 : 11} />
      )}
      {[3, 4, 5, 6, 7, 8, 9].map((k, j) => (
        <Ping key={k} x={sx(Z[k])} y={lerp(PING_Y, rowY(k, lift), smooth(lift))} o={clamp(pings - 1 - j) * (k < 9 ? 1 - segs : 1) * edgeO(sx(Z[k]))} size={lift > 0.5 || ppu < 140 ? 9 : 11} />
      ))}
      {[2, 3, 4, 5, 6, 7, 8, 9].map((k, j) => {
        const o = clamp(dots - j) * (k < 9 ? 1 - segs : 1) * edgeO(sx(POST[k].mu));
        if (o <= 0.01) return null;
        const y = lerp(FLOOR - 1, rowY(k, lift), smooth(lift));
        return (
          <g key={k} opacity={o}>
            <circle cx={sx(POST[k].mu)} cy={y} r={14} fill={AMBER} opacity={0.2} />
            <circle cx={sx(POST[k].mu)} cy={y} r={7} fill={AMBER} />
          </g>
        );
      })}
      <T x={sx(POST[2].mu)} y={PING_Y + 50} size={26} anchor="middle" color={AMBER} weight={700}
        o={clamp(dots) * (1 - g(s, 'bellOut'))}>
        estimate
      </T>

      {/* the bend: pings, the straight-line model, its dots */}
      {drive > 0 && (
        <g>
          {BEND_Z.slice(1).map((p, k) => (
            <Ping key={k} x={b2s(p).x} y={b2s(p).y} size={9} o={clamp(drive - k)} />
          ))}
          <line x1={sx(TRUE[9])} y1={FLOOR} x2={sx(WRONG[BEND_N].x + 0.6)} y2={FLOOR} stroke={AMBER} strokeWidth={2.5}
            strokeDasharray="10 8" opacity={g(s, 'wrongTxt') * (1 - ext)} />
          <T x={sx(WRONG[BEND_N].x + 0.6)} y={FLOOR + 40} size={24} anchor="end" weight={600} color={AMBER}
            o={g(s, 'wrongTxt') * (1 - ext)}>
            straight-line model
          </T>
          {segs > 0.01 &&
            EXT.est.slice(0, BEND_N).map((e, k) => {
              const a = b2s(e);
              const b = b2s(EXT.pred[k + 1]);
              const u = clamp(segs * BEND_N - k);
              return u > 0 ? (
                <line key={k} x1={a.x} y1={a.y} x2={lerp(a.x, b.x, u)} y2={lerp(a.y, b.y, u)} stroke={INK} strokeWidth={3.5}
                  strokeLinecap="round" />
              ) : null;
            })}
          {WRONG.slice(1).map((w, k) => {
            const o = clamp(drive - k - 0.3);
            if (o <= 0) return null;
            const t = TUNED[k + 1];
            const e = EXT.est[k + 1];
            const p = b2s({ x: lerp(lerp(w.x, t.x, tune), e.x, ext), y: lerp(lerp(w.y, t.y, tune), e.y, ext) });
            return (
              <g key={k} opacity={o}>
                <circle cx={p.x} cy={p.y} r={13} fill={AMBER} opacity={0.2} />
                <circle cx={p.x} cy={p.y} r={7} fill={AMBER} />
              </g>
            );
          })}
        </g>
      )}

      {/* the robot, the truth */}
      <g transform={`rotate(${rRot} ${rX} ${rY})`}>
        <Robot x={rX} y={rY} spin={spin} blink={blink} id={ID} o={Math.min(1, hall * 2)} s={ppu < 120 ? 0.85 : 1} />
      </g>
      <T x={rX} y={rY - 82} size={28} anchor="middle" color={ROSE} weight={700} o={(1 - g(s, 'truthTxt')) * Math.min(1, hall * 2)}>
        robot
      </T>
      <T x={drive > 0 ? rX + 44 : rX} y={drive > 0 ? rY - 30 : rY - 82} size={28} anchor={drive > 0 ? 'start' : 'middle'}
        color={ROSE} weight={700} halo o={g(s, 'truthTxt') * (1 - g(s, 'truthHide'))}>
        the truth
      </T>

      {/* words that belong to the picture */}
      <T x={muSX} y={FLOOR - pk * bell - 30} size={30} anchor="middle" weight={700} color={AMBER}
        o={g(s, 'beliefTxt') * (1 - g(s, 'gauss'))}>
        a belief, not a number
      </T>
      <T x={muSX + 2.2 * sd(v) * ppu} y={FLOOR - pk * 0.55} size={26} weight={600} o={g(s, 'tallerTxt') * (1 - g(s, 'gauss'))}>
        taller = more confident
      </T>
      <g opacity={1 - g(s, 'l4Out')}>
        <T x={muSX + 150} y={FLOOR - pk - 6} size={30} weight={700} o={g(s, 'slideTxt')}>slide: μ + 0.78</T>
        <T x={muSX + 150} y={FLOOR - pk + 34} size={30} weight={700} o={g(s, 'spreadTxt')}>spread: σ² 0.55 → 0.61</T>
      </g>
      <g opacity={1 - g(s, 'l5Out')}>
        <T x={muSX + 160} y={FLOOR - pk - 30} size={30} weight={700} o={g(s, 'chainTxt')}>σ² 0.55 → 0.61 → 0.67</T>
        <T x={muSX + 160} y={FLOOR - pk + 8} size={26} color={DIM} o={g(s, 'stepTxt')}>+0.06 each step</T>
      </g>
      <g opacity={1 - g(s, 'l8Out')}>
        <T x={sx(oldMu) - 70} y={FLOOR - peak(oldV) - 20} size={26} anchor="end" weight={700} color={AMBER} o={g(s, 'yourTxt')}>
          your belief: σ² = 0.67
        </T>
        <T x={sx(Z[2]) + 90} y={FLOOR - peak(R) - 10} size={26} weight={700} color={BLUE} o={g(s, 'sensorTxt')}>
          the sensor: σ² = 0.30
        </T>
      </g>
      <g opacity={1 - g(s, 'l7Out')}>
        <T x={640} y={84} size={32} anchor="middle" weight={700} o={g(s, 'mulTxt')}>belief × evidence = new belief</T>
        <T x={640} y={124} size={26} anchor="middle" color={DIM} o={g(s, 'f21')}>0.67 × 0.30 ÷ (0.67 + 0.30) ≈ 0.21</T>
        {g(s, 'arrows') > 0.01 && (
          <g opacity={g(s, 'arrows')} stroke={AMBER_HI} strokeWidth={3} strokeLinecap="round" fill="none">
            <line x1={muSX + 46} x2={muSX + 46} y1={FLOOR - peak(oldV)} y2={FLOOR - pk + 6} />
            <path d={`M${muSX + 38},${FLOOR - pk + 16} L${muSX + 46},${FLOOR - pk + 4} L${muSX + 54},${FLOOR - pk + 16}`} />
            <line x1={muSX - 1.177 * sd(v) * ppu} x2={muSX + 1.177 * sd(v) * ppu} y1={FLOOR - pk / 2} y2={FLOOR - pk / 2} />
            <line x1={sx(oldMu) - 1.177 * sd(oldV) * ppu} x2={sx(oldMu) + 1.177 * sd(oldV) * ppu} y1={FLOOR - peak(oldV) / 2}
              y2={FLOOR - peak(oldV) / 2} strokeDasharray="3 6" strokeOpacity={0.8} />
          </g>
        )}
        <T x={muSX - 40} y={FLOOR - pk - 10} size={26} weight={700} anchor="end" color={AMBER_HI} o={g(s, 'arrows')}>
          taller, thinner
        </T>
      </g>
      </Camera>
      {sl > 0.01 && (
        <g opacity={sl}>
          <line x1={slA} x2={lerp(slA, slB, Math.min(1, g(s, 'slider') * 1.5))} y1={slY} y2={slY} stroke={INK} strokeWidth={4}
            strokeLinecap="round" />
          <circle cx={slA} cy={slY} r={9} fill={AMBER} />
          <Ping x={slB} y={slY} size={9} glow={false} />
          <line x1={handleX} x2={handleX} y1={slY} y2={FLOOR - pk} stroke={AMBER_HI} strokeWidth={2} strokeDasharray="4 5" />
          <circle cx={handleX} cy={slY} r={13} fill={AMBER_HI} stroke="#111827" strokeWidth={3} />
          <T x={handleX} y={slY - 26} size={34} anchor="middle" weight={700} o={g(s, 'kTxt')}>K ≈ 0.69</T>
          <T x={slA - 22} y={slY + 9} size={26} anchor="end" weight={700} color={AMBER} o={g(s, 'trust')}>old guess 31%</T>
          <T x={slB + 22} y={slY + 9} size={26} weight={700} color={BLUE} o={g(s, 'trust')}>ping 69%</T>
          <T x={640} y={72} size={24} anchor="middle" color={DIM} o={g(s, 'kForm')}>K = 0.67 ÷ (0.67 + 0.30) ≈ 0.69</T>
        </g>
      )}
      {loopTxt > 0.01 && (
        <g opacity={loopTxt}>
          <circle cx={92} cy={98} r={8} fill={phase < 0.5 ? AMBER : 'none'} stroke={AMBER} strokeWidth={2} />
          <T x={110} y={108} size={30} weight={phase < 0.5 ? 700 : 500}>predict: slide + spread</T>
          <circle cx={92} cy={142} r={8} fill={phase >= 0.5 ? BLUE : 'none'} stroke={BLUE} strokeWidth={2} />
          <T x={110} y={152} size={30} weight={phase >= 0.5 ? 700 : 500}>correct: pull toward the ping by K</T>
        </g>
      )}
      <T x={80} y={108} size={30} weight={700} color={AMBER} o={g(s, 'tightTxt')}>estimates: tighter than any ping</T>
      <T x={80} y={148} size={28} o={g(s, 'weightTxt')}>trust, weighted</T>
      <T x={80} y={108} size={30} weight={700} o={g(s, 'wrongTxt')}>model wrong: a straight line</T>
      <T x={80} y={148} size={28} color={DIM} o={g(s, 'guarTxt')}>best estimate no longer guaranteed</T>
      <T x={80} y={108} size={30} weight={700} o={g(s, 'extTxt')}>extended filter: curve as short lines</T>
      <T x={80} y={148} size={28} color={DIM} o={g(s, 'approxTxt')}>only approximates</T>
      <g opacity={1 - g(s, 'knobsOut')}>
        <T x={960} y={236} size={30} weight={700} o={g(s, 'knobs')}>tuning helps</T>
        <Knob x={990} y={290} turn={0.3 + 0.4 * tune} label="process noise" o={g(s, 'knobs')} />
        <Knob x={990} y={360} turn={0.6 - 0.25 * tune} label="sensor noise" o={g(s, 'knobs')} />
      </g>
      <T x={1200} y={560} size={22} anchor="end" color={DIM} o={g(s, 'exNote') * (1 - ramp(bend, 0, 0.3))}>example numbers</T>
      <T x={1200} y={560} size={22} anchor="end" color={DIM} o={smooth(ramp(bend, 0.4, 1))}>the bend: a sketch, not data</T>
    </g>
  );
}
export const vizScene = () => scene;

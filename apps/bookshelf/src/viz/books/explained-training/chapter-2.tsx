// Training, chapter 2: one noisy blue bowl walked at a high rate, a low rate and a cosine schedule, then a cold start against a warmup.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BALL,
  BOWL_HI,
  Arrow,
  Backdrop,
  Bowl,
  DIAL,
  DIM,
  Dial,
  HALO,
  INK,
  MOM,
  Marble,
  MarbleDefs,
  NOISE,
  RIGHT,
  SOFT,
  Txt,
  along,
  bowlRings,
  clamp01,
  lerp,
  ringPath,
  smooth,
} from './cast';
import type { BowlShape, Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-training-2';

// ── the landscape: ½(x² + 2.5y²) + 0.04(x² + y²)² ──────────────────────────
const AX = 1.0;
const AY = 2.5;
const Q = 0.04;
const LOSS = (x: number, y: number) => 0.5 * (AX * x * x + AY * y * y) + Q * (x * x + y * y) ** 2;
const GRAD = (x: number, y: number): Pt => {
  const r2 = x * x + y * y;
  return [AX * x + 4 * Q * r2 * x, AY * y + 4 * Q * r2 * y];
};
const SHAPE: BowlShape = { min: [0, 0], hxx: AX, hxy: 0, hyy: AY, q: Q };
const LEVELS = Array.from({ length: 13 }, (_, k) => 0.08 * (k + 1) ** 2);
const RIM_FROM = 10; // rings 10.. are the steep rim, shown when the camera pulls out
const RINGS_W = bowlRings(SHAPE, LEVELS, (p) => p, 144);

// ── real stochastic descent: three schedules, one noise sequence ───────────
const N_STEPS = 300;
const START: Pt = [-2.4, 1.5];
const SIGMA = 0.9;
const ETA_HI = 0.2;
const ETA_LO = 0.008;
const ETA_MIN = 0.004;
const cosEta = (i: number) => ETA_MIN + 0.5 * (ETA_HI - ETA_MIN) * (1 + Math.cos((Math.PI * Math.min(i, N_STEPS)) / N_STEPS));
type EtaFn = (i: number) => number;
function runSGD(etaFn: EtaFn, seed: number, start: Pt, n: number) {
  const g = gaussian(mulberry32(seed));
  let [x, y] = start;
  const pts: Pt[] = [[x, y]];
  const shove: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [gx, gy] = GRAD(x, y);
    const e = etaFn(i);
    const nx = SIGMA * g();
    const ny = SIGMA * g();
    shove.push([nx, ny]);
    x -= e * (gx + nx);
    y -= e * (gy + ny);
    pts.push([x, y]);
    if (!Number.isFinite(LOSS(x, y)) || Math.hypot(x, y) > 4.8) break;
  }
  return { pts, shove };
}
const SEEDS = [11, 22, 33, 44, 55, 66, 77, 88];
/** the displayed run (seed 11) and the mean distance over steps 201–300 across 8 seeds */
function schedule(etaFn: EtaFn) {
  let sum = 0;
  let cnt = 0;
  for (const seed of SEEDS) {
    const r = runSGD(etaFn, seed, START, N_STEPS);
    for (let i = N_STEPS - 99; i <= N_STEPS; i++) {
      sum += Math.hypot(r.pts[i][0], r.pts[i][1]);
      cnt++;
    }
  }
  return { pts: runSGD(etaFn, 11, START, N_STEPS).pts, dist: sum / cnt };
}
const HI = schedule(() => ETA_HI);
const LO = schedule(() => ETA_LO);
const CO = schedule(cosEta);
const FIRST = runSGD(() => ETA_HI, 11, START, 1);
// warmup against a cold start on the steep rim, same peak rate
const W_START: Pt = [-2.9, 1.65];
const ETA_PEAK = 0.6;
const RAMP = 25;
const W_STEPS = 80;
const warmEta: EtaFn = (i) => (i < RAMP ? ETA_LO + ((ETA_PEAK - ETA_LO) * i) / RAMP : ETA_PEAK);
const COLD = runSGD(() => ETA_PEAK, 7, W_START, W_STEPS).pts;
const WARM = runSGD(warmEta, 7, W_START, W_STEPS).pts;
// one step further along the cold run's last direction, to leave the stage
const COLD_OUT: Pt[] = (() => {
  const a = COLD[COLD.length - 2];
  const b = COLD[COLD.length - 1];
  return [...COLD, [b[0] + (b[0] - a[0]) * 1.5, b[1] + (b[1] - a[1]) * 1.5]];
})();
// curvature on the rim: the largest eigenvalue of the Hessian at the cold start
const RIM_CURV = (() => {
  const [x, y] = W_START;
  const r2 = x * x + y * y;
  const hxx = AX + 4 * Q * r2 + 8 * Q * x * x;
  const hyy = AY + 4 * Q * r2 + 8 * Q * y * y;
  const hxy = 8 * Q * x * y;
  return (hxx + hyy) / 2 + Math.sqrt(((hxx - hyy) / 2) ** 2 + hxy * hxy);
})(); // ≈ 7.8

// final losses as the narration gives them (average of 8 runs at step 300)
const FINAL = [
  { name: 'high', v: 0.063, text: '0.063' },
  { name: 'low', v: 0.026, text: '0.026' },
  { name: 'cosine', v: 0.0046, text: '0.0046' },
];

// ── stage ──────────────────────────────────────────────────────────────────
const S = 128;
const CX = 450;
const CY = 320;
type Cam = { x: number; y: number; k: number };
const HOME: Cam = { x: CX, y: CY, k: 1 };
const viewOf = (c: Cam) => (p: Pt): Pt => [CX + c.k * (CX + S * p[0] - c.x), CY + c.k * (CY - S * p[1] - c.y)];

const HI_C = NOISE;
const LO_C = MOM;
const CO_C = RIGHT;

// strip chart
type Box = { x0: number; x1: number; y0: number; y1: number };
const SMALL_BOX: Box = { x0: 905, x1: 1215, y0: 478, y1: 340 };
const BIG_BOX: Box = { x0: 190, x1: 1090, y0: 470, y1: 130 };
const finalEta = (i: number) => {
  if (i < 30) return 0.6 * (i / 30);
  if (i < 110) return 0.6;
  const u = (i - 110) / 190;
  return 0.03 + 0.5 * (0.6 - 0.03) * (1 + Math.cos(Math.PI * u));
};

const READ = ['how far a step moves', 'η = 0.2', 'η = 0.008', '', 'η = 0.6, no warmup', 'warmup to 0.6'];
const READ_C = [SOFT, HI_C, LO_C, CO_C, NOISE, BALL];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: 0, dur: T, ease: ease.linear });
  const cam = tl.channel<Cam>('cam', HOME);
  const bowlIn = tl.channel('bowlIn', 0);
  tl.tween(bowlIn, 1, { at: 0, dur: 2.2, ease: ease.enter });
  const bowlOp = tl.channel('bowlOp', 1);
  const rim = tl.channel('rim', 0);
  const ballIn = tl.channel('ballIn', 0);
  tl.tween(ballIn, 1, { at: 0.3, dur: 0.6, ease: ease.pop });

  // dial
  const dialIn = tl.channel('dialIn', 0);
  tl.tween(dialIn, 1, { at: voice.on(0, 'learning') - 0.1, dur: 0.6, ease: ease.enter });
  const eta = tl.channel('eta', 0.12);
  const mode = tl.channel('mode', 0);
  const wob = voice.on(0, 'stay fixed') - 0.1;
  tl.tween(eta, 0.3, { at: wob, dur: 0.5, ease: ease.pulse });
  tl.tween(eta, 0.05, { at: wob + 0.5, dur: 0.6, ease: ease.pulse });
  tl.tween(eta, 0.2, { at: wob + 1.1, dur: 0.6, ease: ease.pulse });

  // line 1: the strip chart draws three schedules
  const chartIn = tl.channel('chartIn', 0);
  tl.tween(chartIn, 1, { at: voice.on(1, 'schedule') - 0.1, dur: 0.6, ease: ease.enter });
  const hiLine = tl.channel('hiLine', 0);
  tl.tween(hiLine, 1, { at: voice.on(1, 'Hold it high') - 0.1, dur: 0.9, ease: ease.draw });
  const loLine = tl.channel('loLine', 0);
  tl.tween(loLine, 1, { at: voice.on(1, 'hold it low') - 0.1, dur: 0.9, ease: ease.draw });
  const coLine = tl.channel('coLine', 0);
  tl.tween(coLine, 1, { at: voice.on(1, 'glide') - 0.1, dur: 2.0, ease: ease.draw });
  const ymax = tl.channel('ymax', 0.25);
  const box = tl.channel<Box>('box', SMALL_BOX);
  const hiLit = tl.channel('hiLit', 0);
  const coLit = tl.channel('coLit', 0);

  // runs
  const run = tl.channel('run', 0); // 0 HI, 1 LO, 2 CO, 3 COLD, 4 WARM
  const slide = tl.channel('slide', 1);
  const prog = [0, 1, 2, 3, 4].map((i) => tl.channel(`prog${i}`, 0));
  const startRun = (i: number, at: number) => {
    tl.set(run, i, at);
    tl.set(slide, 0, at);
    tl.tween(slide, 1, { at, dur: 0.8, ease: ease.move });
  };

  // line 2: the noisy bowl; the first step's two parts
  const shove = tl.channel('shove', 0);
  tl.tween(shove, 1, { at: voice.on(2, 'noisy') - 0.1, dur: 0.8, ease: ease.move });
  const shove2 = tl.channel('shove2', 0);
  tl.tween(shove2, 1, { at: voice.on(2, 'random shove') - 0.1, dur: 0.7, ease: ease.move });
  for (const c of [shove, shove2]) tl.tween(c, 0, { at: voice.on(3, 'races') - 0.1, dur: 0.4, ease: ease.move });
  const noisyTag = tl.channel('noisyTag', 0);
  tl.tween(noisyTag, 1, { at: voice.on(2, 'every gradient') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(noisyTag, 0, { at: voice.on(3, 'most') , dur: 0.5, ease: ease.move });
  tl.tween(hiLit, 1, { at: voice.on(2, 'constant high') - 0.1, dur: 0.5, ease: ease.enter });
  tl.set(mode, 1, voice.on(2, 'constant high') - 0.1);
  tl.tween(eta, ETA_HI, { at: voice.on(2, 'constant high') - 0.1, dur: 0.6, ease: ease.move });

  // line 3: races downhill, 24 steps
  const races = voice.on(3, 'races') - 0.1;
  tl.tween(prog[0], 24, { at: races, dur: voice.on(3, 'couple') + 0.2 - races, ease: (u) => u });
  const distBar = tl.channel('distBar', 0);
  tl.tween(distBar, 1, { at: races, dur: 0.4, ease: ease.enter });
  tl.tween(distBar, 0, { at: voice.on(4, 'Near'), dur: 0.5, ease: ease.move });

  // line 4: never lands, orbits in a jitter cloud
  tl.tween(prog[0], N_STEPS, { at: voice.at(4), dur: voice.end(5) - voice.at(4), ease: (u) => u });
  tl.tween(cam, { x: CX, y: CY, k: 2.6 }, { at: voice.on(4, 'never') - 0.1, dur: 1.6, ease: ease.move });
  const cloud = tl.channel('cloud', 0);
  tl.tween(cloud, 1, { at: voice.on(4, 'jitter') - 0.1, dur: 0.7, ease: ease.enter });
  const cloudR = tl.channel('cloudR', HI.dist);
  const rateTag = tl.channel('rateTag', 0);
  tl.tween(rateTag, 1, { at: voice.on(4, 'set by') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(rateTag, 0, { at: voice.on(5, 'third') - 0.2, dur: 0.5, ease: ease.move });

  // line 5: last 100 steps: about 0.3 from the bottom; restless
  const shade = tl.channel('shade', 0);
  tl.tween(shade, 1, { at: voice.on(5, 'last hundred') - 0.1, dur: 0.6, ease: ease.enter });
  const ruler = tl.channel('ruler', 0);
  tl.tween(ruler, 1, { at: voice.on(5, 'third') - 0.1, dur: 0.7, ease: ease.move });
  const restless = tl.channel('restless', 0);
  tl.tween(restless, 1, { at: voice.on(5, 'Fast') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(shade, 0, { at: voice.on(6, 'low') , dur: 0.5, ease: ease.move });
  for (const c of [ruler, restless]) tl.tween(c, 0, { at: voice.on(6, 'low'), dur: 0.5, ease: ease.move });

  // line 6: the low rate: steps 25 times smaller, the floor bound 25 times lower
  tl.tween(hiLit, 0, { at: voice.on(6, 'low'), dur: 0.5, ease: ease.move });
  tl.set(mode, 2, voice.on(6, 'low') - 0.1);
  tl.tween(eta, ETA_LO, { at: voice.on(6, 'low') - 0.1, dur: 0.8, ease: ease.move });
  const ratio = tl.channel('ratio', 0);
  tl.tween(ratio, 1, { at: voice.on(6, 'twenty-five') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cloudR, HI.dist / 5, { at: voice.on(6, 'twenty-five') - 0.1, dur: 1.2, ease: ease.move });
  const floor = tl.channel('floor', 0);
  tl.tween(floor, 1, { at: voice.on(6, 'loss floor') - 0.1, dur: 0.5, ease: ease.enter });
  const floorDrop = tl.channel('floorDrop', 0);
  tl.tween(floorDrop, 1, { at: voice.on(6, 'falls') - 0.1, dur: 1.0, ease: ease.move });
  const l7 = voice.at(7);
  for (const c of [ratio, floor, cloud]) tl.tween(c, 0, { at: l7, dur: 0.5, ease: ease.move });

  // line 7: 300 steps later, still crawling
  tl.tween(cam, HOME, { at: l7, dur: 1.0, ease: ease.move });
  startRun(1, l7);
  tl.tween(prog[1], N_STEPS, { at: l7 + 0.2, dur: voice.after(7, 'slope') - l7 - 0.2, ease: (u) => u });
  const loCount = tl.channel('loCount', 0);
  tl.tween(loCount, 1, { at: l7 + 0.2, dur: 0.4, ease: ease.enter });
  const onSlope = tl.channel('onSlope', 0);
  tl.tween(onSlope, 1, { at: voice.on(7, 'still') - 0.1, dur: 0.6, ease: ease.enter });
  const inTime = tl.channel('inTime', 0);
  // push in so the gap still left to the bottom can be read
  const loEnd = LO.pts[N_STEPS];
  tl.tween(cam, { x: CX + (S * loEnd[0]) / 2, y: CY - (S * loEnd[1]) / 2, k: 3.0 }, { at: voice.on(7, 'still') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(cam, HOME, { at: voice.at(8), dur: 1.0, ease: ease.move });
  for (const c of [loCount, onSlope, inTime]) tl.tween(c, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });

  // line 8: the cosine schedule; the cloud shrinks with the rate
  tl.tween(coLit, 1, { at: voice.on(8, 'cosine') - 0.1, dur: 0.5, ease: ease.enter });
  startRun(2, voice.at(8) + 0.3);
  tl.set(mode, 3, voice.on(8, 'cosine') - 0.1);
  const coGo = voice.on(8, 'open') - 0.1;
  tl.tween(prog[2], N_STEPS, { at: coGo, dur: voice.end(8) - coGo, ease: (u) => u });
  tl.tween(eta, ETA_HI, { at: voice.on(8, 'cosine') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: CX, y: CY, k: 2.6 }, { at: voice.on(8, 'decay') - 0.1, dur: 1.2, ease: ease.move });
  const coCloud = tl.channel('coCloud', 0);
  tl.tween(coCloud, 1, { at: voice.on(8, 'decay') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(coCloud, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(coLit, 0, { at: voice.at(9) + 0.4, dur: 0.5, ease: ease.move });

  // line 9: all three, same start and noise; the cosine lands closest
  tl.tween(cam, HOME, { at: voice.at(9), dur: 1.0, ease: ease.move });
  const all = tl.channel('all', 0);
  tl.tween(all, 1, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  const allProg = tl.channel('allProg', 0);
  const allGo = voice.on(9, 'same noise') - 0.1;
  const allDur = voice.on(9, 'lands') - voice.on(9, 'same noise');
  tl.tween(allProg, N_STEPS, { at: allGo, dur: allDur, ease: (u) => u });
  startRun(2, voice.at(9));
  tl.set(prog[2], 0, voice.at(9));
  tl.tween(prog[2], N_STEPS, { at: allGo, dur: allDur, ease: (u) => u });
  tl.tween(all, 0, { at: voice.on(9, 'lands') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: CX, y: CY, k: 3.2 }, { at: voice.on(9, 'lands') - 0.1, dur: 1.0, ease: ease.move });
  const rings = tl.channel('rings', 0);
  tl.tween(rings, 1, { at: voice.on(9, 'lands') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(rings, 0, { at: voice.on(10, 'six') - 0.4, dur: 0.5, ease: ease.move });

  // line 10: the averaged final losses
  tl.tween(bowlOp, 0, { at: voice.on(10, 'six') - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(ballIn, 0, { at: voice.on(10, 'six') - 0.4, dur: 0.4, ease: ease.move });
  const bar = [voice.on(10, 'six'), voice.on(10, 'three'), voice.on(10, 'five')].map((at, i) => {
    const c = tl.channel(`bar${i}`, 0);
    tl.tween(c, 1, { at: at - 0.1, dur: 0.8, ease: ease.move });
    return c;
  });
  const barsOut = voice.on(11, 'wrinkle');
  for (const c of bar) tl.tween(c, 0, { at: barsOut, dur: 0.6, ease: ease.move });

  // line 11: the steep rim; a cold start at 0.6 explodes
  tl.set(cam, { x: CX, y: CY, k: 0.74 }, barsOut);
  tl.tween(bowlOp, 1, { at: barsOut + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(rim, 1, { at: voice.on(11, 'steep rim') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(cam, { x: CX - 30, y: CY + 70, k: 0.7 }, { at: voice.on(11, 'steep rim') - 0.1, dur: 1.2, ease: ease.move });
  startRun(3, voice.on(11, 'steep rim') - 0.1);
  tl.tween(ballIn, 1, { at: voice.on(11, 'steep rim') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(ymax, 0.65, { at: voice.on(11, 'huge') - 0.1, dur: 0.9, ease: ease.move });
  tl.set(mode, 4, voice.on(11, 'cold') - 0.1);
  tl.tween(eta, ETA_PEAK, { at: voice.on(11, 'cold') - 0.1, dur: 0.35, ease: ease.move });
  const coldTag = tl.channel('coldTag', 0);
  tl.tween(coldTag, 1, { at: voice.on(11, 'cold') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(prog[3], 1, { at: voice.on(11, 'converge') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(prog[3], 2, { at: voice.on(11, 'all') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(prog[3], 3, { at: voice.on(11, 'explodes') - 0.1, dur: 0.5, ease: ease.move });
  const burst = tl.channel('burst', 0);
  tl.tween(burst, 1, { at: voice.on(11, 'explodes'), dur: 0.9, ease: ease.enter });
  tl.tween(coldTag, 0, { at: voice.on(12, 'ramp') - 0.1, dur: 0.5, ease: ease.move });

  // line 12: a warmup ramp survives; ImageNet warmed up for 5 epochs
  startRun(4, voice.at(12));
  tl.set(mode, 5, voice.on(12, 'ramp') - 0.1);
  tl.tween(eta, ETA_LO, { at: voice.at(12), dur: 0.5, ease: ease.move });
  const rampGo = voice.on(12, 'ramp') - 0.1;
  const fullAt = voice.on(12, 'full speed');
  tl.tween(prog[4], RAMP, { at: rampGo, dur: fullAt - rampGo, ease: (u) => u });
  tl.tween(eta, ETA_PEAK, { at: rampGo, dur: fullAt - rampGo, ease: (u) => u });
  tl.tween(prog[4], W_STEPS, { at: fullAt, dur: voice.end(12) - fullAt, ease: (u) => u });
  const warmLine = tl.channel('warmLine', 0);
  tl.tween(warmLine, 1, { at: rampGo, dur: voice.end(12) - rampGo, ease: (u) => u });
  const rampTag = tl.channel('rampTag', 0);
  tl.tween(rampTag, 1, { at: rampGo + 0.5, dur: 0.6, ease: ease.enter });
  const epochs = tl.channel('epochs', 0);
  tl.tween(epochs, 1, { at: voice.on(12, 'five epochs') - 0.1, dur: 0.6, ease: ease.enter });
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: voice.on(12, 'five passes') - 0.1, dur: 0.6, ease: ease.enter });
  const l13 = voice.at(13);
  for (const c of [rampTag, epochs, pass, dialIn, bowlOp, ballIn, rim]) tl.tween(c, 0, { at: l13 + 0.3, dur: 0.6, ease: ease.move });

  // line 13: the whole craft — one schedule, large
  tl.tween(box, BIG_BOX, { at: l13 + 0.3, dur: 1.2, ease: ease.move });
  const final = tl.channel('final', 0);
  tl.tween(final, 1, { at: l13 + 0.6, dur: 1.4, ease: ease.draw });
  const finalBall = tl.channel('finalBall', 0);
  tl.tween(finalBall, 300, { at: voice.on(13, 'big') - 0.1, dur: voice.end(13) - voice.on(13, 'big') + 0.1, ease: ease.move });
  const tTravel = tl.channel('tTravel', 0);
  tl.tween(tTravel, 1, { at: voice.on(13, 'travel') - 0.1, dur: 0.6, ease: ease.enter });
  const tLand = tl.channel('tLand', 0);
  tl.tween(tLand, 1, { at: voice.on(13, 'land') - 0.1, dur: 0.6, ease: ease.enter });
  const tWarm = tl.channel('tWarm', 0);
  tl.tween(tWarm, 1, { at: voice.on(13, 'gentle') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, flow, cam, bowlIn, bowlOp, rim, ballIn, dialIn, eta, mode, chartIn, hiLine, loLine, coLine, ymax, box, hiLit, coLit, run, slide,
    prog, shove, shove2, noisyTag, distBar, cloud, cloudR, rateTag, shade, ruler, restless, ratio, floor, floorDrop, loCount, onSlope,
    inTime, coCloud, all, allProg, rings, bar, coldTag, burst, warmLine, rampTag, epochs, pass, final, finalBall, tTravel, tLand, tWarm,
  };
}
const scene = buildScene();

const RUNS: Pt[][] = [HI.pts, LO.pts, CO.pts, COLD_OUT, WARM];
const RUN_START: Pt[] = [START, START, START, W_START, W_START];

function Chart({ s, b }: { s: SceneState; b: Box }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const chartIn = g(scene.chartIn);
  if (chartIn <= 0.002) return null;
  const ymax = g(scene.ymax);
  const big = clamp01((b.x1 - b.x0 - 310) / 590);
  const X = (i: number) => b.x0 + ((b.x1 - b.x0) * i) / N_STEPS;
  const Y = (v: number) => b.y0 + (b.y1 - b.y0) * (v / ymax);
  const line = (f: (i: number) => number, upto: number, n = 60) => {
    let d = '';
    const last = Math.max(1, Math.round(n * clamp01(upto)));
    for (let k = 0; k <= last; k++) {
      const i = (N_STEPS * k) / n;
      d += `${k ? 'L' : 'M'}${X(i).toFixed(1)},${Y(f(i)).toFixed(1)}`;
    }
    return d;
  };
  const final = g(scene.final);
  const others = 1 - clamp01(big * 2);
  const hiLit = g(scene.hiLit);
  const coLit = g(scene.coLit);
  const warmLine = g(scene.warmLine);
  const coStep = Math.round(g(scene.prog[2]));
  const showCoMark = g(scene.run) === 2 && coLit > 0.5;
  const fb = g(scene.finalBall);
  const fbPt: Pt = [X(fb), Y(finalEta(fb))];
  const tick = ymax < 0.4 ? 0.2 : 0.6;
  const lab = clamp01((0.32 - ymax) * 20);
  return (
    <g opacity={chartIn}>
      <rect x={b.x0 - 20} y={b.y1 - 46} width={b.x1 - b.x0 + 40} height={b.y0 - b.y1 + 84} rx={16} fill={HALO} opacity={0.6} />
      <line x1={b.x0} y1={b.y0} x2={b.x1} y2={b.y0} stroke={SOFT} strokeWidth={2.5} opacity={0.8} />
      <line x1={b.x0} y1={b.y0} x2={b.x0} y2={b.y1 - 6} stroke={SOFT} strokeWidth={2.5} opacity={0.8} />
      <Txt x={b.x0 - 8} y={b.y1 - 16} size={24} color={SOFT} anchor="middle">
        η
      </Txt>
      <Txt x={b.x1} y={b.y0 + 28} size={22} color={SOFT} anchor="end">
        {big > 0.5 ? 'step' : 'step 300'}
      </Txt>
      <g opacity={others}>
        <line x1={b.x0 - 6} y1={Y(tick)} x2={b.x0} y2={Y(tick)} stroke={SOFT} strokeWidth={2.5} />
        <Txt x={b.x0 - 10} y={Y(tick) + 7} size={22} color={SOFT} anchor="end">
          {tick === 0.2 ? '0.2' : '0.6'}
        </Txt>
        {g(scene.shade) > 0 && (
          <g opacity={g(scene.shade)}>
            <rect x={X(200)} y={b.y1} width={X(300) - X(200)} height={b.y0 - b.y1} fill={HI_C} opacity={0.2} />
            <Txt x={(X(200) + X(300)) / 2} y={b.y1 + 22} size={22} color={INK} anchor="middle">
              last 100
            </Txt>
          </g>
        )}
        {g(scene.hiLine) > 0 && (
          <>
            <path d={line(() => ETA_HI, g(scene.hiLine), 2)} fill="none" stroke={HI_C} strokeWidth={3.5 + 3 * hiLit} strokeLinecap="round" />
            <Txt x={X(4)} y={Y(ETA_HI) - 10} size={22} color={HI_C} opacity={g(scene.hiLine) * lab}>
              high: η = 0.2
            </Txt>
          </>
        )}
        {g(scene.loLine) > 0 && (
          <>
            <path d={line(() => ETA_LO, g(scene.loLine), 2)} fill="none" stroke={LO_C} strokeWidth={3.5} strokeLinecap="round" />
            <Txt x={X(296)} y={Y(ETA_LO) - 10} size={22} color={LO_C} anchor="end" opacity={g(scene.loLine) * lab}>
              low: η = 0.008
            </Txt>
          </>
        )}
        {g(scene.coLine) > 0 && (
          <>
            <path d={line(cosEta, g(scene.coLine))} fill="none" stroke={CO_C} strokeWidth={3.5 + 3 * coLit} strokeLinecap="round" />
            <Txt x={X(118)} y={Y(cosEta(118)) - 10} size={22} color={CO_C} opacity={clamp01(g(scene.coLine) * 2 - 1) * lab}>
              cosine: 0.2 → 0.004
            </Txt>
          </>
        )}
        {showCoMark && <circle cx={X(coStep)} cy={Y(cosEta(coStep))} r={8} fill={BALL} stroke={HALO} strokeWidth={2} />}
        {warmLine > 0 && (
          <>
            <path d={line(warmEta, (warmLine * W_STEPS) / N_STEPS, 120)} fill="none" stroke={BALL} strokeWidth={4.5} strokeLinecap="round" />
            <Txt x={X(34)} y={Y(0.6) + 28} size={22} color={BALL}>
              warmup
            </Txt>
          </>
        )}
      </g>
      <Txt x={b.x1} y={b.y1 - 16} size={22} color={DIM} anchor="end" opacity={others * clamp01(g(scene.hiLine) * 2)}>
        example values
      </Txt>
      {final > 0 && (
        <>
          <path d={line(finalEta, final, 150)} fill="none" stroke={BALL} strokeWidth={7} strokeLinecap="round" />
          <Txt x={X(15) + 22} y={Y(0.3) + 10} size={34} color={BALL} opacity={g(scene.tWarm)}>
            warm up
          </Txt>
          <Txt x={X(70)} y={Y(0.6) - 22} size={36} color={INK} anchor="middle" opacity={g(scene.tTravel)}>
            travel
          </Txt>
          <Txt x={X(240) + 30} y={Y(finalEta(240)) - 30} size={36} color={INK} anchor="middle" opacity={g(scene.tLand)}>
            land
          </Txt>
          {fb > 0 && <Marble id={`${ID}-ball`} x={fbPt[0]} y={fbPt[1]} r={16} />}
        </>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const flow = g(scene.flow);
  const cam = g(scene.cam);
  const view = viewOf(cam);
  const bowlOp = g(scene.bowlOp);
  const rim = g(scene.rim);
  const ringsS = RINGS_W.map((r) => r.map(view));
  const paths = ringsS.map(ringPath);
  const shown = ringsS.filter((_, k) => k < RIM_FROM || rim > 0.01);
  const shownPaths = paths.filter((_, k) => k < RIM_FROM || rim > 0.01);
  const center = view([0, 0]);

  const run = Math.round(g(scene.run));
  const f = g(scene.prog[run]);
  const pts = RUNS[run];
  const raw = run === 3 ? along(pts, f) : along(pts, f);
  const sl = g(scene.slide);
  const prevEnd: Pt[] = [START, HI.pts[N_STEPS], LO.pts[N_STEPS], CO.pts[N_STEPS], COLD_OUT[COLD_OUT.length - 1]];
  const from = prevEnd[run];
  const ballW: Pt = sl >= 1 ? raw : [lerp(from[0], RUN_START[run][0], smooth(sl)), lerp(from[1], RUN_START[run][1], smooth(sl))];
  const ball = view(ballW);
  const kNow = cam.k;

  // trails (screen)
  const trailPath = (p: Pt[], upto: number, n0 = 0) => {
    const last = Math.min(p.length - 1, Math.floor(upto));
    let d = '';
    for (let i = n0; i <= last; i++) {
      const q = view(p[i]);
      d += `${i > n0 ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`;
    }
    if (upto > last && last + 1 < p.length) {
      const q = view(along(p, upto));
      d += `L${q[0].toFixed(1)},${q[1].toFixed(1)}`;
    }
    return d;
  };

  const hiF = g(scene.prog[0]);
  const loF = g(scene.prog[1]);
  const coF = g(scene.prog[2]);
  const all = g(scene.all);
  const allF = g(scene.allProg);

  // jitter cloud: positions of the high run from step 25 on, as dots
  const cloud = g(scene.cloud);
  const cloudR = g(scene.cloudR);
  const shrink = cloudR / HI.dist;
  const cloudDots: Pt[] = [];
  if (run === 0 || cloud > 0) {
    const last = Math.min(N_STEPS, Math.floor(hiF));
    for (let i = 25; i <= last; i++) {
      const p = HI.pts[i];
      cloudDots.push(view([p[0] * shrink, p[1] * shrink]));
    }
  }
  const coCloud = g(scene.coCloud);
  const coEta = cosEta(Math.min(N_STEPS, coF));
  const coR = HI.dist * Math.sqrt(coEta / ETA_HI);

  // the distance bar (line 3)
  const d0 = Math.hypot(START[0], START[1]);
  const dNow = Math.hypot(ballW[0], ballW[1]);
  const distBar = g(scene.distBar);

  // first step: downhill part and shove part, drawn to scale (×1)
  const s0 = view(START);
  const gr = GRAD(START[0], START[1]);
  const downW: Pt = [START[0] - ETA_HI * gr[0], START[1] - ETA_HI * gr[1]];
  const down = view(downW);
  const sh = FIRST.shove[0];
  const end = view([downW[0] - ETA_HI * sh[0], downW[1] - ETA_HI * sh[1]]);

  const floorH = 230 * lerp(1, 1 / 25, smooth(g(scene.floorDrop)));
  const b = g(scene.box);
  const burst = g(scene.burst);
  const coldEnd = view(COLD[COLD.length - 1]);

  const ringsU = g(scene.rings);
  const rr = (d: number) => d * S * kNow;

  return (
    <>
      <Backdrop id={ID} cx={CX} cy={CY} />
      <MarbleDefs id={`${ID}-ball`} />
      <defs>
        <radialGradient id={`${ID}-cloud`}>
          <stop offset="0%" stopColor={NOISE} stopOpacity={0.45} />
          <stop offset="75%" stopColor={NOISE} stopOpacity={0.18} />
          <stop offset="100%" stopColor={NOISE} stopOpacity={0} />
        </radialGradient>
      </defs>

      <g opacity={bowlOp}>
        <Bowl
          rings={shown}
          paths={shownPaths}
          center={center}
          reveal={g(scene.bowlIn)}
          flow={flow * 5}
          beads={8}
        />
        {rim > 0 && (
          <path d={paths[RINGS_W.length - 1]} fill="none" stroke={BOWL_HI} strokeWidth={4} opacity={rim * 0.8} />
        )}
        {/* the high run: a smooth race, then a cloud of restless positions */}
        {run === 0 && hiF > 0 && (
          <path d={trailPath(HI.pts, Math.min(hiF, 24))} fill="none" stroke={HI_C} strokeWidth={3.5} strokeLinejoin="round" opacity={0.95} />
        )}
        {cloudDots.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r={3.2} fill={HI_C} opacity={0.75} />
        ))}
        {cloud > 0 && (
          <>
            <circle cx={center[0]} cy={center[1]} r={rr(cloudR) * 1.25} fill={`url(#${ID}-cloud)`} opacity={cloud} />
            <circle cx={center[0]} cy={center[1]} r={rr(cloudR)} fill="none" stroke={NOISE} strokeWidth={3} strokeDasharray="8 7" opacity={cloud} />
            <Txt x={center[0] + rr(cloudR) + 16} y={center[1] - rr(cloudR) * 0.55} size={30} color={NOISE} opacity={cloud}>
              jitter cloud
            </Txt>
          </>
        )}
        <Txt x={center[0]} y={center[1] + rr(cloudR) * 1.25 + 34} size={28} color={SOFT} anchor="middle" opacity={g(scene.rateTag)}>
          bigger rate → bigger cloud
        </Txt>
        {/* the ruler: mean distance over the last 100 steps */}
        {g(scene.ruler) > 0 && (
          <g opacity={Math.min(1, g(scene.ruler) * 2)}>
            <line x1={center[0]} y1={center[1]} x2={center[0] - rr(HI.dist) * smooth(g(scene.ruler))} y2={center[1]} stroke={INK} strokeWidth={4} strokeLinecap="round" />
            <Txt x={center[0] - rr(HI.dist) / 2} y={center[1] - 16} size={30} anchor="middle">
              ≈ 0.3
            </Txt>
            <Txt x={center[0] - rr(HI.dist) - 16} y={center[1] + 10} size={28} anchor="end" color={SOFT}>
              last 100 steps
            </Txt>
          </g>
        )}
        <Txt x={center[0] + rr(cloudR) + 16} y={center[1] + rr(cloudR) * 0.6 + 20} size={32} color={NOISE} opacity={g(scene.restless)}>
          fast, but restless
        </Txt>
        <Txt x={center[0] + rr(cloudR) + 16} y={center[1] + rr(cloudR) * 0.6 + 60} size={22} color={DIM} opacity={g(scene.restless)}>
          an example run
        </Txt>

        {/* the low run */}
        {run === 1 && loF > 0 && (
          <path d={trailPath(LO.pts, loF)} fill="none" stroke={LO_C} strokeWidth={3.5} strokeLinejoin="round" opacity={0.95} />
        )}
        {/* the cosine run */}
        {run === 2 && coF > 0 && s.t >= voice.at(9) && (
          <path d={trailPath(CO.pts, coF)} fill="none" stroke={CO_C} strokeWidth={4} strokeLinejoin="round" opacity={0.95 * all} />
        )}
        {run === 2 && coF > 0 && s.t < voice.at(9) && (
          <>
            <path d={trailPath(CO.pts, Math.min(coF, 40))} fill="none" stroke={CO_C} strokeWidth={3.5} strokeLinejoin="round" opacity={0.95} />
            {coF > 40 &&
              Array.from({ length: Math.min(40, Math.floor(coF) - 40) }, (_, j) => {
                const p = view(CO.pts[Math.floor(coF) - j]);
                return <circle key={j} cx={p[0]} cy={p[1]} r={3.2} fill={CO_C} opacity={0.8 * (1 - j / 40)} />;
              })}
          </>
        )}
        {coCloud > 0 && (
          <>
            <circle cx={center[0]} cy={center[1]} r={rr(coR) * 1.25} fill={`url(#${ID}-cloud)`} opacity={coCloud} />
            <circle cx={center[0]} cy={center[1]} r={rr(coR)} fill="none" stroke={NOISE} strokeWidth={3} strokeDasharray="8 7" opacity={coCloud} />
            <Txt x={center[0] + rr(coR) + 14} y={center[1] - rr(coR) * 0.5} size={28} color={NOISE} opacity={coCloud}>
              cloud shrinks with η
            </Txt>
          </>
        )}
        {/* line 9: all three runs together */}
        {all > 0 && (
          <g opacity={all}>
            <path d={trailPath(HI.pts, allF)} fill="none" stroke={HI_C} strokeWidth={3} strokeLinejoin="round" opacity={0.8} />
            <path d={trailPath(LO.pts, allF)} fill="none" stroke={LO_C} strokeWidth={3} strokeLinejoin="round" opacity={0.9} />
            {[HI.pts, LO.pts].map((p, k) => {
              const q = view(along(p, allF));
              return <circle key={k} cx={q[0]} cy={q[1]} r={8} fill={k ? LO_C : HI_C} stroke={HALO} strokeWidth={2} />;
            })}
            <Txt x={view(START)[0] + 20} y={view(START)[1] - 20} size={28} opacity={all}>
              same start, same noise
            </Txt>
          </g>
        )}
        {ringsU > 0 && (
          <g opacity={ringsU}>
            {[
              { d: HI.dist, c: HI_C, n: 'high', a: -0.6 },
              { d: LO.dist, c: LO_C, n: 'low', a: 0.75 },
              { d: CO.dist, c: CO_C, n: 'cosine', a: Math.PI },
            ].map((r, k) => {
              const R = rr(r.d) * smooth(ringsU);
              return (
                <g key={k}>
                  <circle cx={center[0]} cy={center[1]} r={R} fill="none" stroke={HALO} strokeWidth={9} />
                  <circle cx={center[0]} cy={center[1]} r={R} fill={r.c} fillOpacity={0.06} stroke={r.c} strokeWidth={5} />
                  <Txt x={center[0] + R * Math.cos(r.a) + (k === 2 ? -14 : 14)} y={center[1] + R * Math.sin(r.a) + 10} size={30} color={r.c} anchor={k === 2 ? 'end' : 'start'}>
                    {r.n}
                  </Txt>
                </g>
              );
            })}
            <Txt x={center[0]} y={center[1] - rr(HI.dist) - 26} size={28} anchor="middle">
              mean distance, last 100 steps
            </Txt>
          </g>
        )}
        {/* line 11/12: the rim runs */}
        {run === 3 && f > 0 && (
          <path d={trailPath(COLD_OUT, f)} fill="none" stroke={NOISE} strokeWidth={4} strokeLinejoin="round" opacity={0.95} />
        )}
        {run === 4 && f > 0 && (
          <path d={trailPath(WARM, f)} fill="none" stroke={BALL} strokeWidth={3} strokeLinejoin="round" opacity={0.9} />
        )}
      </g>

      {/* first step = downhill + shove, to scale */}
      <Arrow x1={s0[0]} y1={s0[1]} x2={down[0]} y2={down[1]} color={BALL} grow={g(scene.shove)} opacity={Math.min(1, g(scene.shove) * 3)} width={5} head={16} />
      <Txt x={(s0[0] + down[0]) / 2 + 18} y={(s0[1] + down[1]) / 2 - 6} size={26} color={BALL} opacity={g(scene.shove)}>
        downhill
      </Txt>
      <Arrow x1={down[0]} y1={down[1]} x2={end[0]} y2={end[1]} color={NOISE} grow={g(scene.shove2)} opacity={Math.min(1, g(scene.shove2) * 3)} width={5} head={14} />
      <Txt x={end[0] + 16} y={end[1] + 26} size={26} color={NOISE} opacity={g(scene.shove2)}>
        + random shove
      </Txt>
      <Txt x={470} y={58} size={28} color={SOFT} anchor="middle" opacity={g(scene.noisyTag)}>
        every gradient has noise added
      </Txt>
      <Txt x={470} y={90} size={22} color={DIM} anchor="middle" opacity={g(scene.noisyTag)}>
        an example
      </Txt>

      {/* line 6: 25× smaller steps, the floor bound 25× lower */}
      <Txt x={60} y={96} size={44} color={LO_C} weight={700} opacity={g(scene.ratio)}>
        0.2 ÷ 0.008 = 25
      </Txt>
      {g(scene.floor) > 0 && (
        <g opacity={g(scene.floor)}>
          <rect x={92} y={440 - floorH} width={56} height={floorH} rx={6} fill={NOISE} opacity={0.85} />
          <line x1={80} y1={440} x2={160} y2={440} stroke={SOFT} strokeWidth={3} />
          <Txt x={120} y={426 - floorH} size={26} color={SOFT} anchor="middle">
            loss floor
          </Txt>
          <Txt x={170} y={448 - floorH} size={30} color={NOISE} opacity={smooth(g(scene.floorDrop))}>
            ÷ 25
          </Txt>
          <Txt x={60} y={476} size={22} color={DIM} opacity={smooth(g(scene.floorDrop))}>
            the bound follows the rate
          </Txt>
        </g>
      )}

      {/* line 7 */}
      <Txt x={300} y={120} size={44} color={LO_C} weight={700} anchor="middle" opacity={g(scene.loCount)}>
        {`step ${Math.min(N_STEPS, Math.floor(loF + 1e-6))}`}
      </Txt>
      {g(scene.loCount) > 0 && (
        <g opacity={g(scene.loCount)}>
          <circle cx={440} cy={106} r={22} fill="none" stroke="#3b4658" strokeWidth={6} />
          <path
            d={(() => {
              const a = (2 * Math.PI * Math.min(1, loF / N_STEPS)) - 1e-4;
              return `M440,84 A22,22 0 ${a > Math.PI ? 1 : 0} 1 ${440 + 22 * Math.sin(a)},${106 - 22 * Math.cos(a)}`;
            })()}
            fill="none"
            stroke={LO_C}
            strokeWidth={6}
            strokeLinecap="round"
          />
        </g>
      )}
      <Txt x={ball[0] + 24} y={ball[1] - 26} size={30} color={LO_C} opacity={g(scene.onSlope)}>
        still on the slope
      </Txt>

      {/* line 10: three bars, to scale from zero */}
      {FINAL.map((r, i) => {
        const u = g(scene.bar[i]);
        if (u <= 0.002) return null;
        const H = (260 * r.v) / 0.063;
        const x = 190 + i * 210;
        const c = [HI_C, LO_C, CO_C][i];
        return (
          <g key={i} opacity={Math.min(1, u * 2)}>
            <rect x={x} y={470 - H * smooth(u)} width={130} height={H * smooth(u)} rx={8} fill={c} opacity={0.9} />
            {i === 2 && <rect x={x - 8} y={470 - H - 8} width={146} height={H + 16} rx={12} fill="none" stroke={CO_C} strokeWidth={3} />}
            <Txt x={x + 65} y={470 - H - 22} size={44} color={c} anchor="middle" weight={700}>
              {r.text}
            </Txt>
            <Txt x={x + 65} y={470 - H - 72} size={30} anchor="middle">
              {r.name}
            </Txt>
          </g>
        );
      })}
      {g(scene.bar[0]) > 0 && (
        <>
          <line x1={170} y1={470} x2={760} y2={470} stroke={SOFT} strokeWidth={3} opacity={Math.min(1, g(scene.bar[0]) * 2)} />
          <Txt x={170} y={76} size={30} color={SOFT} opacity={Math.min(1, g(scene.bar[0]) * 2)}>
            average loss at step 300
          </Txt>
          <Txt x={170} y={108} size={22} color={DIM} opacity={Math.min(1, g(scene.bar[0]) * 2)}>
            average of 8 runs (an example)
          </Txt>
        </>
      )}

      {/* the ball */}
      <Marble id={`${ID}-ball`} x={ball[0]} y={ball[1]} opacity={g(scene.ballIn) * bowlOp} r={13} />
      {burst > 0 && burst < 1 && (
        <g opacity={1 - burst}>
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            const r0 = 20 + 90 * burst;
            const cx = clamp01((coldEnd[0] - 40) / 1200) * 0 + Math.min(Math.max(coldEnd[0], 60), 1220);
            const cy = Math.max(coldEnd[1], 40);
            return <line key={i} x1={cx + r0 * 0.4 * Math.cos(a)} y1={cy + r0 * 0.4 * Math.sin(a)} x2={cx + r0 * Math.cos(a)} y2={cy + r0 * Math.sin(a)} stroke={NOISE} strokeWidth={5} strokeLinecap="round" />;
          })}
        </g>
      )}
      <Txt x={60} y={96} size={34} color={NOISE} weight={700} opacity={g(scene.coldTag)}>
        {`0.6 × ${RIM_CURV.toFixed(1)} ≈ ${(0.6 * RIM_CURV).toFixed(1)} > 2`}
      </Txt>
      <Txt x={60} y={130} size={22} color={DIM} opacity={g(scene.coldTag)}>
        an example
      </Txt>
      <Txt x={60} y={96} size={28} color={BALL} opacity={g(scene.rampTag)}>
        our ramp: 25 steps (an example)
      </Txt>
      <Txt x={60} y={146} size={30} opacity={g(scene.epochs)}>
        ImageNet: warmup for 5 epochs
      </Txt>
      <Txt x={60} y={184} size={26} color={SOFT} opacity={g(scene.pass)}>
        epoch = one pass over the data
      </Txt>

      {/* the distance bar (line 3) */}
      {distBar > 0 && (
        <g opacity={distBar}>
          <Txt x={905} y={240} size={24} color={s.t >= voice.on(3, 'most') ? INK : SOFT}>
            {s.t >= voice.on(3, 'most') ? 'most of the distance is gone' : 'distance to go'}
          </Txt>
          <rect x={905} y={252} width={310} height={18} rx={6} fill="#3b4658" />
          <rect x={905} y={252} width={310 * Math.min(1, dNow / d0)} height={18} rx={6} fill={HI_C} />
        </g>
      )}
      <Txt x={60} y={100} size={44} color={HI_C} weight={700} opacity={distBar}>
        {`step ${Math.floor(hiF + 1e-6)}`}
      </Txt>

      <Chart s={s} b={b} />

      <Dial
        cx={1060}
        cy={140}
        r={62}
        max={0.6}
        value={g(scene.eta)}
        opacity={g(scene.dialIn)}
        readout={READ[Math.round(g(scene.mode))]}
        readoutColor={READ_C[Math.round(g(scene.mode))]}
        caption="learning rate η"
      />
    </>
  );
}
export const vizScene = () => scene;

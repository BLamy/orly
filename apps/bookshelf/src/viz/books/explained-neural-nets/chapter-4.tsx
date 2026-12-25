// Neural Networks, chapter 4: one plot, a pale ghost of the truth, 12 noisy dots and one amber polynomial whose degree
// a teal dial turns. Real least-squares fits (seed 7): degree 1 underfits (0.081), degree 11 threads every dot
// (0.00003) and swings to 17.7 at the edge; ten held-out rings score it 1.80, and the error-versus-degree chart
// draws the U with its bottom at degree 3 (0.022).
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  Bead,
  CastDefs,
  DIM,
  GREEN_LIT,
  Ghost,
  INK,
  Label,
  Plate,
  Ring,
  SOFT,
  TEAL_LIT,
  TROUBLE,
  TRUTH,
  Wire,
  bump,
  clamp,
  lerp,
  pathOf,
  smooth,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-neural-nets-4';

// ── the hidden truth, the samples, the fits ──
const TRUE_F = (x: number) => 0.65 * Math.sin(2.6 * x) + 0.25 * x;
const rand = mulberry32(7);
const gauss = gaussian(rand);
const TX: number[] = [];
const TY: number[] = [];
for (let i = 0; i < 12; i++) {
  const x = -0.95 + (1.9 * i) / 11 + 0.05 * (rand() - 0.5);
  TX.push(x);
  TY.push(TRUE_F(x) + 0.13 * gauss());
}
const SX: number[] = [];
const SY: number[] = [];
for (let i = 0; i < 10; i++) {
  const x = -0.88 + (1.76 * i) / 9 + 0.08 * (rand() - 0.5);
  SX.push(x);
  SY.push(TRUE_F(x) + 0.13 * gauss());
}
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / M[r][r];
  }
  return x;
}
function fitPoly(deg: number): number[] {
  const m = deg + 1;
  const A = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const b = new Array<number>(m).fill(0);
  for (let i = 0; i < TX.length; i++) {
    const p = [1];
    for (let k = 1; k <= deg; k++) p.push(p[k - 1] * TX[i]);
    for (let r = 0; r < m; r++) {
      b[r] += p[r] * TY[i];
      for (let c = 0; c < m; c++) A[r][c] += p[r] * p[c];
    }
  }
  for (let r = 0; r < m; r++) A[r][r] += 1e-9;
  return solve(A, b);
}
const evalPoly = (c: readonly number[], x: number) => {
  let s = 0;
  for (let p = c.length - 1; p >= 0; p--) s = s * x + c[p];
  return s;
};
const mse = (c: readonly number[], xs: readonly number[], ys: readonly number[]) => xs.reduce((s, x, i) => s + (evalPoly(c, x) - ys[i]) ** 2, 0) / xs.length;
const MAX_DEG = 11;
const FITS: number[][] = [[]];
const TRAIN: number[] = [NaN];
const TEST: number[] = [NaN];
for (let d = 1; d <= MAX_DEG; d++) {
  const c = fitPoly(d);
  FITS.push(c);
  TRAIN.push(mse(c, TX, TY));
  TEST.push(mse(c, SX, SY));
}
const BEST = TEST.reduce((b, v, d) => (d >= 1 && v < TEST[b] ? d : b), 1); // 3
const fitAt = (degF: number, x: number) => {
  const f = clamp(degF, 1, MAX_DEG);
  const lo = Math.min(MAX_DEG - 1, Math.floor(f));
  const t = f - lo;
  return lerp(evalPoly(FITS[lo], x), evalPoly(FITS[lo + 1], x), smooth(t));
};
const EDGE = evalPoly(FITS[MAX_DEG], 1); // 17.7, at x = 1
const fmtErr = (v: number) => (v >= 0.01 ? v.toFixed(3) : v >= 0.001 ? v.toFixed(4) : v.toFixed(5));

// ── layout ──
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface YDom {
  y0: number;
  y1: number;
}
const R_FULL: Rect = { x: 60, y: 46, w: 760, h: 494 };
const R_LEFT: Rect = { x: 40, y: 70, w: 560, h: 400 };
const R_SMALL: Rect = { x: 40, y: 60, w: 520, h: 300 };
const Y_NORMAL: YDom = { y0: -1.5, y1: 1.5 };
const Y_WIDE: YDom = { y0: -7, y1: 19.5 };
const Y_MISS: YDom = { y0: -1.5, y1: 3.3 };
const COL = 1050;
const DIAL = { x: COL, y: 210, r: 100 };
const dialAng = (d: number) => ((-225 + ((d - 1) * 270) / (MAX_DEG - 1)) * Math.PI) / 180;
const CH = { x0: 700, x1: 1200, y0: 450, y1: 110 };
const LOG_LO = -4.8;
const LOG_HI = 0.6;
const cX = (d: number) => CH.x0 + ((d - 1) / (MAX_DEG - 1)) * (CH.x1 - CH.x0);
const cY = (v: number) => CH.y0 + ((Math.log10(v) - LOG_LO) / (LOG_HI - LOG_LO)) * (CH.y1 - CH.y0);
const TRAIN_COL = '#8fb8ff';

// ── the timeline ──
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (c: ChannelRef<number>, at: number, dur = 0.5, to = 1) => tl.tween(c, to, { at, dur, ease: ease.enter });
  const off = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });
  const rect = tl.channel<Rect>('rect', R_FULL);
  const ydom = tl.channel<YDom>('ydom', Y_NORMAL);
  const deg = ch('deg', 1);
  const toDeg = (d: number, at: number, dur = 0.45) => tl.tween(deg, d, { at, dur, ease: ease.move });

  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const plate = ch('plate');
  on(plate, 0, 0.4);

  // line 0 — twelve noisy measurements; the truth as a ghost
  const dots = ch('dots');
  tl.tween(dots, 1, { at: voice.on(0, 'Twelve'), dur: 1.6, ease: ease.linear });
  const c12 = ch('c12');
  on(c12, voice.on(0, 'Twelve'), 0.4);
  off(c12, voice.on(1, 'chosen') - 0.5, 0.4);
  const ghost = ch('ghost');
  tl.tween(ghost, 1, { at: voice.on(0, 'smooth truth'), dur: 1.4, ease: ease.draw });
  const ghostO = ch('ghostO', 1);
  tl.tween(ghostO, 0.3, { at: voice.end(0) + 0.2, dur: 0.8, ease: ease.move });
  const truthLbl = ch('truthLbl');
  on(truthLbl, voice.on(0, 'ghost'));
  const hiddenLbl = ch('hiddenLbl');
  on(hiddenLbl, voice.on(0, 'in real life'));
  off(truthLbl, voice.end(0) + 0.2);
  off(hiddenLbl, voice.end(0) + 0.2);

  // line 1 — a straight line by least squares: underfitting
  const fitIn = ch('fitIn');
  tl.tween(fitIn, 1, { at: voice.on(1, 'straight'), dur: 0.9, ease: ease.draw });
  const whisk = ch('whisk');
  on(whisk, voice.on(1, 'least squares'), 0.6);
  off(whisk, voice.at(2));
  const nudge = ch('nudge');
  tl.tween(nudge, 1, { at: voice.on(1, 'too stiff'), dur: 0.5, ease: ease.move });
  tl.tween(nudge, 0, { at: voice.on(1, 'bend'), dur: 0.7, ease: ease.pop });
  const dial = ch('dial');
  on(dial, voice.on(1, 'chosen'), 0.6);
  off(dial, voice.on(7, 'measure'), 0.6);
  const under = ch('under');
  on(under, voice.on(1, 'underfitting'));
  off(under, voice.on(2, 'turn'), 0.4); // its error is degree 1's: gone as soon as the dial leaves 1

  // line 2 — turn the dial to three
  toDeg(2, voice.on(2, 'turn'), 0.6);
  const dialGlow = ch('dialGlow');
  tl.tween(dialGlow, 1, { at: voice.on(2, 'degree dial'), dur: 1.0, ease: ease.linear });
  toDeg(3, voice.on(2, 'around'), 0.7);
  const deg3 = ch('deg3');
  on(deg3, voice.on(2, 'three'));
  off(deg3, voice.at(3));

  // line 3 — crank to eleven; every dot hit
  const k0 = voice.on(3, 'cranking');
  const k1 = voice.on(3, 'eleven');
  for (let d = 4; d <= 11; d++) toDeg(d, k0 + ((k1 - k0) * (d - 4)) / 7, 0.3);
  const hit = ch('hit');
  tl.tween(hit, 1, { at: voice.on(3, 'threads'), dur: voice.after(3, 'exactly') - voice.on(3, 'threads'), ease: ease.linear });
  off(hit, voice.at(4));
  // the training error of the degree the dial is on (11 by now), never an older degree's number
  const trainErr = ch('trainErr');
  on(trainErr, voice.on(3, 'training error'));
  const collapse = ch('collapse');
  tl.tween(collapse, 1, { at: voice.on(3, 'collapses'), dur: 1.0, ease: ease.move });
  off(trainErr, voice.end(4) + 0.2);

  // line 4 — look between the points: wild swings
  tl.tween(ydom, Y_WIDE, { at: voice.on(4, 'look'), dur: 1.3, ease: ease.move });
  const swing = ch('swing');
  on(swing, voice.on(4, 'whips'));
  const calm = ch('calm');
  on(calm, voice.on(4, 'truth'));
  tl.tween(ghostO, 0.9, { at: voice.on(4, 'truth'), dur: 0.6, ease: ease.move });
  off(swing, voice.at(5) + 0.2);
  off(calm, voice.at(5) + 0.2);

  // line 5 — the exam: ten fresh points
  tl.tween(ydom, Y_NORMAL, { at: voice.at(5), dur: 1.2, ease: ease.move });
  const rings = ch('rings');
  tl.tween(rings, 1, { at: voice.on(5, 'fresh'), dur: 1.6, ease: ease.linear });
  const ringLbl = ch('ringLbl');
  on(ringLbl, voice.on(5, 'fresh'));
  const neverLbl = ch('neverLbl');
  on(neverLbl, voice.on(5, 'never seen'));
  off(ringLbl, voice.end(6) + 0.2);
  off(neverLbl, voice.end(6) + 0.2);
  tl.tween(ghostO, 0.3, { at: voice.end(5) + 0.2, dur: 0.6, ease: ease.move });

  // line 6 — it misses them badly; it memorized the noise
  tl.tween(ydom, Y_MISS, { at: voice.on(6, 'misses'), dur: 0.9, ease: ease.move });
  const miss = ch('miss');
  tl.tween(miss, 1, { at: voice.on(6, 'misses'), dur: 0.8, ease: ease.enter });
  const testErr = ch('testErr');
  on(testErr, voice.on(6, 'misses'));
  const memo = ch('memo');
  tl.tween(memo, 1, { at: voice.on(6, 'memorized'), dur: 1.6, ease: ease.linear });
  off(miss, voice.at(7));
  off(testErr, voice.end(7) + 0.2);

  // line 7 — measure it properly: every degree, two numbers
  tl.tween(rect, R_LEFT, { at: voice.on(7, 'measure'), dur: 1.1, ease: ease.move });
  tl.tween(ydom, Y_NORMAL, { at: voice.on(7, 'measure'), dur: 1.1, ease: ease.move });
  toDeg(1, voice.on(7, 'measure'), 1.0);
  const chart = ch('chart');
  on(chart, voice.on(7, 'For every'), 0.5);
  const sw0 = voice.on(7, 'every degree');
  const sw1 = voice.on(7, 'two numbers');
  const sweep = ch('sweep');
  tl.tween(sweep, 1, { at: sw0, dur: sw1 - sw0, ease: ease.linear });
  for (let d = 2; d <= 11; d++) toDeg(d, sw0 + ((sw1 - sw0) * (d - 1.5)) / 10, 0.25);
  const trainName = ch('trainName');
  on(trainName, voice.on(7, 'training points'));
  const testName = ch('testName');
  on(testName, voice.on(7, 'held out'));

  // line 8 — training error only falls
  const trainLine = ch('trainLine');
  tl.tween(trainLine, 1, { at: voice.on(8, 'Training'), dur: voice.after(8, 'falls') - voice.on(8, 'Training'), ease: ease.draw });
  const noWarn = ch('noWarn');
  tl.tween(noWarn, 1, { at: voice.on(8, 'never warn'), dur: 0.5, ease: ease.pop });
  off(noWarn, voice.at(9) + 0.4);

  // line 9 — test error falls, bottoms out, climbs: the U
  const testLine = ch('testLine', 0);
  tl.tween(testLine, 0.2, { at: voice.on(9, 'falls'), dur: 0.7, ease: ease.move });
  tl.tween(testLine, 0.7, { at: voice.on(9, 'bottoms'), dur: 0.9, ease: ease.move });
  tl.tween(testLine, 1, { at: voice.on(9, 'climbs'), dur: 1.2, ease: ease.move });
  const uGlow = ch('uGlow');
  tl.tween(uGlow, 1, { at: voice.on(9, 'That U'), dur: 1.2, ease: ease.linear });
  const memoSide = ch('memoSide');
  on(memoSide, voice.on(9, 'overfitting'), 0.6);

  // line 10 — the sweet spot, degree 3
  const sweet = ch('sweet');
  tl.tween(sweet, 1, { at: voice.on(10, 'bottom'), dur: 0.6, ease: ease.pop });
  toDeg(BEST, voice.on(10, 'degree three'), 1.2);
  const bestErr = ch('bestErr');
  on(bestErr, voice.on(10, 'degree three'));

  // line 11 — the real test
  tl.tween(rect, R_SMALL, { at: voice.at(11), dur: 1.0, ease: ease.move });
  off(bestErr, voice.at(11));
  const litTrain = ch('litTrain');
  tl.tween(litTrain, 1, { at: voice.on(11, 'Fitting'), dur: 1.6, ease: ease.linear });
  const litTest = ch('litTest');
  on(litTest, voice.on(11, 'the real test'), 0.6);
  const lesson = ch('lesson');
  on(lesson, voice.on(11, 'the real test'), 0.6);

  return {
    tl, life, rect, ydom, deg, plate, dots, c12, ghost, ghostO, truthLbl, hiddenLbl, fitIn, whisk, nudge, dial, under, dialGlow,
    deg3, hit, trainErr, collapse, swing, calm, rings, ringLbl, neverLbl, miss, testErr, memo, chart, sweep, trainName,
    testName, trainLine, noWarn, testLine, uGlow, memoSide, sweet, bestErr, litTrain, litTest, lesson,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const R = s.get(scene.rect);
  const yd = s.get(scene.ydom);
  const X = (x: number) => R.x + 40 + ((x + 1) / 2) * (R.w - 80);
  const Y = (y: number) => R.y + R.h - 24 - ((y - yd.y0) / (yd.y1 - yd.y0)) * (R.h - 48);
  const degF = n(scene.deg);
  const nudge = n(scene.nudge);
  const xs = Array.from({ length: 241 }, (_, i) => -1 + (2 * i) / 240);
  const model = (x: number) => fitAt(degF, x) + nudge * 0.45 * x;
  const fitIn = n(scene.fitIn);
  const curveD = fitIn > 0 ? pathOf(xs.filter((_, i) => i <= 240 * fitIn).map((x) => [X(x), Y(model(x))] as const)) : '';
  const ghostD = n(scene.ghost) > 0 ? pathOf(xs.filter((_, i) => i <= 240 * n(scene.ghost)).map((x) => [X(x), Y(TRUE_F(x))] as const)) : '';
  const small = R.w < 600;
  const dotR = small ? 8 : 11;
  const dRound = Math.round(degF);
  const chart = n(scene.chart);
  const sweepD = 1 + n(scene.sweep) * (MAX_DEG - 1);
  const breathe = 0.5 + 0.5 * Math.sin(life * 400);

  return (
    <g>
      <CastDefs uid={ID} light={0.5 + 0.5 * Math.sin(life * Math.PI * 2 * 1.4)} />
      <clipPath id={`${ID}-clip`}>
        <rect x={R.x} y={R.y} width={R.w} height={R.h} rx={20} />
      </clipPath>
      <Plate uid={ID} x={R.x} y={R.y} w={R.w} h={R.h} r={20} o={n(scene.plate)} />
      <g clipPath={`url(#${ID}-clip)`}>
        <line x1={R.x} y1={Y(0)} x2={R.x + R.w} y2={Y(0)} stroke="#c9dcff" strokeOpacity={0.14} strokeWidth={1.5} />
        {/* line 4: the band the truth stays in */}
        {n(scene.calm) > 0 && <rect x={R.x} y={Y(1)} width={R.w} height={Y(-1) - Y(1)} fill={TRUTH} opacity={0.12 * n(scene.calm)} />}
        <Ghost d={ghostD} o={n(scene.ghostO)} w={3} />
        {/* whiskers from the dots to the line */}
        {n(scene.whisk) > 0 &&
          TX.map((x, i) => <line key={i} x1={X(x)} y1={Y(TY[i])} x2={X(x)} y2={Y(model(x))} stroke={TROUBLE} strokeWidth={3} opacity={n(scene.whisk)} />)}
        {/* misses on the held-out rings */}
        {n(scene.miss) > 0 &&
          SX.map((x, i) => (
            <line key={i} x1={X(x)} y1={Y(SY[i])} x2={X(x)} y2={lerp(Y(SY[i]), Y(model(x)), n(scene.miss))} stroke={TROUBLE} strokeWidth={4} opacity={clamp(n(scene.miss) * 2)} />
          ))}
        {/* memorized: the curve bent to every single dot */}
        {n(scene.memo) > 0 &&
          TX.map((x, i) => {
            const u = bump(stag(n(scene.memo), i, 12, 4));
            return u > 0 ? <circle key={i} cx={X(x)} cy={Y(TY[i])} r={18 + 10 * u} fill={`url(#${ID}-glow)`} opacity={u} /> : null;
          })}
        <Wire d={curveD} w={small ? 4.5 : 5.5} />
      </g>

      {/* the dots and the held-out rings */}
      {TX.map((x, i) => {
        const u = stag(n(scene.dots), i, 12, 3);
        if (u <= 0) return null;
        const y = Y(TY[i]);
        if (y < R.y || y > R.y + R.h) return null;
        return <Bead key={i} uid={ID} x={X(x)} y={y} r={dotR * ease.pop(u)} kind="pale" />;
      })}
      {n(scene.hit) > 0 &&
        TX.map((x, i) => {
          const u = stag(n(scene.hit), i, 12, 2);
          return u > 0 ? <Ring key={i} x={X(x)} y={Y(TY[i])} r={dotR + 6 + 8 * (1 - u)} color={GREEN_LIT} w={3} o={u} /> : null;
        })}
      {n(scene.rings) > 0 &&
        SX.map((x, i) => {
          const u = stag(n(scene.rings), i, 10, 3);
          const y = Y(SY[i]);
          if (u <= 0 || y < R.y || y > R.y + R.h) return null;
          return <Ring key={i} x={X(x)} y={y} r={(dotR - 1) * ease.pop(u)} color="#ffffff" w={3.5} />;
        })}

      {/* when the curve leaves the plot, say so where it leaves */}
      {fitIn >= 1 && chart < 0.5 && (() => {
        let hiX = 0;
        let hiV = -Infinity;
        for (const x of xs) {
          const v = model(x);
          if (v > hiV) {
            hiV = v;
            hiX = x;
          }
        }
        const out = Y(hiV) < R.y + 4;
        const o = out ? clamp((R.y + 4 - Y(hiV)) / 40) : 0;
        if (o <= 0) return null;
        const lx = clamp(X(hiX), R.x + 110, R.x + R.w - 110);
        return (
          <Label x={lx} y={R.y + 34} size={26} color={AMBER} anchor="middle" weight={800} o={o}>
            {'↑ off the chart'}
          </Label>
        );
      })()}

      {/* labels on the plot */}
      {n(scene.truthLbl) > 0 && (
        <g opacity={n(scene.truthLbl)}>
          <Label x={X(0.6)} y={Y(TRUE_F(0.6)) - 34} size={30} color={TRUTH} anchor="middle" weight={700}>
            the truth
          </Label>
          <Label x={X(0.6)} y={Y(TRUE_F(0.6)) - 4} size={24} color={TRUTH} anchor="middle" weight={500} o={n(scene.hiddenLbl)}>
            hidden in real life
          </Label>
        </g>
      )}
      {n(scene.swing) > 0 && (
        <g opacity={n(scene.swing)}>
          <circle cx={X(1)} cy={Y(EDGE)} r={9} fill={AMBER} />
          <Label x={X(1) - 22} y={Y(EDGE) + 18} size={64} color={AMBER} anchor="end" weight={800}>
            {EDGE.toFixed(1)}
          </Label>
          <Label x={X(1) - 22} y={Y(EDGE) + 52} size={24} color={SOFT} anchor="end">
            at the edge, x = 1
          </Label>
        </g>
      )}
      <Label x={X(-0.95)} y={Y(1) - 14} size={26} color={TRUTH} weight={700} o={n(scene.calm)}>
        the truth stays within 1
      </Label>
      {n(scene.ringLbl) > 0 && (
        <g opacity={n(scene.ringLbl)}>
          <Ring x={R.x + 44} y={R.y + 38} r={9} color="#fff" w={3} />
          <Label x={R.x + 64} y={R.y + 47} size={26} color={INK} weight={700}>
            10 fresh points: held out
          </Label>
          <Label x={R.x + 64} y={R.y + 78} size={22} color={SOFT} weight={500} o={n(scene.neverLbl)}>
            never used for fitting
          </Label>
        </g>
      )}
      {n(scene.bestErr) > 0 && (
        <g opacity={n(scene.bestErr)}>
          <Label x={R.x + R.w / 2} y={R.y + R.h + 44} size={36} color={GREEN_LIT} anchor="middle" weight={800}>
            {`degree ${BEST} · held-out error ${TEST[BEST].toFixed(3)}`}
          </Label>
        </g>
      )}

      {/* ── right column: the dial ── */}
      {n(scene.c12) > 0 && (
        <g opacity={n(scene.c12)}>
          <Label x={COL} y={210} size={120} color={INK} anchor="middle" weight={800}>
            {Math.round(clamp(n(scene.dots) * 1.1) * 12)}
          </Label>
          <Label x={COL} y={262} size={32} color={SOFT} anchor="middle">
            noisy points
          </Label>
        </g>
      )}
      {n(scene.dial) > 0 && (() => {
        const a = dialAng(degF);
        const hx = DIAL.x + Math.cos(a) * DIAL.r;
        const hy = DIAL.y + Math.sin(a) * DIAL.r;
        const g = bump(n(scene.dialGlow));
        return (
          <g opacity={n(scene.dial)}>
            <circle cx={DIAL.x + 4} cy={DIAL.y + 8} r={DIAL.r + 14} fill="#000" opacity={0.35} />
            <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r + 14} fill={`url(#${ID}-plate)`} stroke="#c9dcff" strokeOpacity={0.25} strokeWidth={1.5} />
            <path
              d={`M${DIAL.x + Math.cos(dialAng(1)) * DIAL.r},${DIAL.y + Math.sin(dialAng(1)) * DIAL.r}A${DIAL.r},${DIAL.r} 0 ${degF - 1 > (MAX_DEG - 1) * (2 / 3) ? 1 : 0} 1 ${hx},${hy}`}
              fill="none"
              stroke={TEAL_LIT}
              strokeWidth={6}
              strokeLinecap="round"
              opacity={0.85}
            />
            {Array.from({ length: MAX_DEG }, (_, k) => {
              const ang = dialAng(k + 1);
              const on = k + 1 <= degF + 0.01;
              return (
                <g key={k}>
                  <line
                    x1={DIAL.x + Math.cos(ang) * (DIAL.r - 14)}
                    y1={DIAL.y + Math.sin(ang) * (DIAL.r - 14)}
                    x2={DIAL.x + Math.cos(ang) * (DIAL.r - 26)}
                    y2={DIAL.y + Math.sin(ang) * (DIAL.r - 26)}
                    stroke={on ? TEAL_LIT : DIM}
                    strokeWidth={3}
                    strokeLinecap="round"
                  />
                  {(k === 0 || k === MAX_DEG - 1) && (
                    <Label x={DIAL.x + Math.cos(ang) * (DIAL.r + 34)} y={DIAL.y + Math.sin(ang) * (DIAL.r + 34) + 8} size={22} color={DIM} anchor="middle" weight={600}>
                      {k + 1}
                    </Label>
                  )}
                </g>
              );
            })}
            {g > 0 && <circle cx={hx} cy={hy} r={30 + 10 * g} fill={TEAL_LIT} opacity={0.25 * g} />}
            <circle cx={hx} cy={hy} r={15} fill={TEAL_LIT} stroke="#fff" strokeWidth={3} />
            <Label x={DIAL.x} y={DIAL.y + 22} size={72} color={INK} anchor="middle" weight={800}>
              {dRound}
            </Label>
            <Label x={DIAL.x} y={DIAL.y + 56} size={22} color={SOFT} anchor="middle">
              degree
            </Label>
          </g>
        );
      })()}
      {n(scene.under) > 0 && (
        <g opacity={n(scene.under)}>
          <Label x={COL} y={400} size={42} color={TROUBLE} anchor="middle" weight={800}>
            underfitting
          </Label>
          <Label x={COL} y={444} size={30} color={SOFT} anchor="middle">
            {`error ${TRAIN[1].toFixed(3)}`}
          </Label>
        </g>
      )}
      <Label x={COL} y={410} size={40} color={GREEN_LIT} anchor="middle" weight={800} o={n(scene.deg3)}>
        degree 3
      </Label>
      {n(scene.trainErr) > 0 && (() => {
        const c = smooth(n(scene.collapse));
        const f = clamp(degF, 1, MAX_DEG);
        const lo = Math.min(MAX_DEG - 1, Math.floor(f));
        const v = Math.pow(10, lerp(Math.log10(TRAIN[lo]), Math.log10(TRAIN[lo + 1]), smooth(f - lo)));
        return (
          <g opacity={n(scene.trainErr)}>
            <Label x={COL} y={392} size={26} color={SOFT} anchor="middle">
              training error
            </Label>
            <Label x={COL} y={452} size={60} color={c > 0.95 ? GREEN_LIT : INK} anchor="middle" weight={800}>
              {fmtErr(v)}
            </Label>
            <Label x={COL} y={492} size={24} color={GREEN_LIT} anchor="middle" o={clamp(n(scene.collapse) * 3)}>
              12 of 12 dots hit
            </Label>
          </g>
        );
      })()}
      {n(scene.testErr) > 0 && (
        <g opacity={n(scene.testErr) * (1 - chart)}>
          <Label x={COL} y={392} size={26} color={SOFT} anchor="middle">
            test error
          </Label>
          <Label x={COL} y={460} size={76} color={TROUBLE} anchor="middle" weight={800}>
            {TEST[MAX_DEG].toFixed(2)}
          </Label>
          <Label x={COL} y={500} size={24} color={SOFT} anchor="middle">
            {`train error ${fmtErr(TRAIN[MAX_DEG])}`}
          </Label>
        </g>
      )}

      {/* ── the chart: error against degree ── */}
      {chart > 0 && (() => {
        const shown = (d: number) => clamp((sweepD - d) * 3 + 1);
        const tl = n(scene.trainLine);
        const tsl = n(scene.testLine);
        const trainPts = Array.from({ length: MAX_DEG }, (_, k) => [cX(k + 1), cY(TRAIN[k + 1])] as const);
        const testPts = Array.from({ length: MAX_DEG }, (_, k) => [cX(k + 1), cY(TEST[k + 1])] as const);
        const upTo = (pts: readonly (readonly [number, number])[], u: number) => {
          const f = u * (pts.length - 1);
          const i = Math.min(pts.length - 2, Math.floor(f));
          const t = f - i;
          return [...pts.slice(0, i + 1), [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)] as const];
        };
        const lt = bump(n(scene.litTrain));
        const lit = n(scene.litTest);
        const memoSide = n(scene.memoSide);
        const climbFrom = 8;
        return (
          <g opacity={chart}>
            <rect x={CH.x0 - 60} y={CH.y1 - 50} width={CH.x1 - CH.x0 + 100} height={CH.y0 - CH.y1 + 110} rx={20} fill={`url(#${ID}-plate)`} stroke="#c9dcff" strokeOpacity={0.18} />
            <line x1={CH.x0 - 20} y1={CH.y0 + 16} x2={CH.x1 + 20} y2={CH.y0 + 16} stroke={DIM} strokeWidth={2} />
            {[1, 3, 5, 7, 9, 11].map((d) => (
              <Label key={d} x={cX(d)} y={CH.y0 + 44} size={22} color={DIM} anchor="middle" weight={600}>
                {d}
              </Label>
            ))}
            <Label x={CH.x0 - 40} y={CH.y1 - 18} size={22} color={SOFT} weight={600}>
              error, log scale
            </Label>
            {/* the degree handle riding the axis */}
            {n(scene.sweep) < 1 && <circle cx={cX(degF)} cy={CH.y0 + 16} r={10} fill={TEAL_LIT} stroke="#fff" strokeWidth={2.5} />}
            {/* the sweet spot */}
            {n(scene.sweet) > 0 && (
              <g opacity={clamp(n(scene.sweet))}>
                <line x1={cX(BEST)} y1={CH.y0 + 16} x2={cX(BEST)} y2={cY(TEST[BEST])} stroke={GREEN_LIT} strokeWidth={2.5} strokeDasharray="6 6" />
                <Ring x={cX(BEST)} y={cY(TEST[BEST])} r={20 + 3 * breathe} color={GREEN_LIT} w={4} />
                <Label x={cX(BEST) + 14} y={CH.y0 - 6} size={30} color={GREEN_LIT} weight={800}>
                  sweet spot
                </Label>
              </g>
            )}
            {/* the lines */}
            {tl > 0 && <path d={pathOf(upTo(trainPts, tl))} fill="none" stroke={TRAIN_COL} strokeWidth={5 + 4 * lt} strokeLinejoin="round" opacity={0.95} />}
            {tsl > 0 && (
              <>
                {n(scene.uGlow) > 0 && <path d={pathOf(upTo(testPts, tsl))} fill="none" stroke="#fff" strokeWidth={22} strokeLinejoin="round" opacity={0.12 * bump(n(scene.uGlow)) + 0.05 * clamp(n(scene.uGlow) * 2)} />}
                <path d={pathOf(upTo(testPts, tsl))} fill="none" stroke="#fff" strokeWidth={4 + 3 * lit} strokeLinejoin="round" />
                {memoSide > 0 && <path d={pathOf(testPts.slice(climbFrom - 1))} fill="none" stroke={TROUBLE} strokeWidth={6 + 3 * lit} strokeLinejoin="round" opacity={memoSide} />}
              </>
            )}
            {/* the dots, placed as the dial passes each degree */}
            {Array.from({ length: MAX_DEG }, (_, k) => {
              const u = shown(k + 1);
              if (u <= 0) return null;
              const d = k + 1;
              return (
                <g key={k} opacity={u}>
                  <circle cx={cX(d)} cy={cY(TRAIN[d])} r={8} fill={TRAIN_COL} stroke="#05070d" strokeWidth={1.5} />
                  <circle cx={cX(d)} cy={cY(TEST[d])} r={8} fill="#0b1120" stroke={d >= climbFrom && memoSide > 0.5 ? TROUBLE : '#fff'} strokeWidth={3} />
                </g>
              );
            })}
            <Label x={cX(11) - 18} y={cY(TRAIN[11]) + 8} size={24} color={TRAIN_COL} anchor="end" weight={700} o={n(scene.trainName)}>
              training
            </Label>
            <Label x={cX(11) - 16} y={cY(TEST[11]) + 8} size={24} color="#fff" anchor="end" weight={700} o={n(scene.testName)}>
              held out
            </Label>
            <Label x={cX(8.5)} y={cY(TEST[9]) - 28} size={26} color={TROUBLE} anchor="middle" weight={800} o={memoSide}>
              memorizing
            </Label>
            {/* training only falls: an arrow down, and no warning */}
            {tl > 0.6 && (
              <g opacity={clamp((tl - 0.6) * 3)}>
                <path d={`M${cX(4.6)},${cY(TRAIN[5]) + 22}L${cX(4.6)},${cY(TRAIN[5]) + 62}`} stroke={TRAIN_COL} strokeWidth={4} strokeLinecap="round" />
                <path d={`M${cX(4.6) - 8},${cY(TRAIN[5]) + 52}L${cX(4.6)},${cY(TRAIN[5]) + 63}L${cX(4.6) + 8},${cY(TRAIN[5]) + 52}`} fill="none" stroke={TRAIN_COL} strokeWidth={4} strokeLinecap="round" />
                <Label x={cX(4.6) + 14} y={cY(TRAIN[5]) + 50} size={24} color={TRAIN_COL} weight={700}>
                  only falls
                </Label>
              </g>
            )}
            {n(scene.noWarn) > 0 && (
              <g opacity={clamp(n(scene.noWarn))} transform={`translate(${cX(6.4)}, ${cY(TRAIN[8]) + 100}) scale(${lerp(1.3, 1, clamp(n(scene.noWarn)))})`}>
                <rect x={-80} y={-24} width={160} height={40} rx={20} fill="#2a1410" stroke={TROUBLE} strokeWidth={2.5} />
                <Label x={0} y={4} size={24} color={TROUBLE} anchor="middle" weight={800}>
                  no warning
                </Label>
              </g>
            )}
          </g>
        );
      })()}

      {/* line 11 */}
      {n(scene.lesson) > 0 && (
        <g opacity={n(scene.lesson)}>
          <Label x={R.x + R.w / 2} y={R.y + R.h + 60} size={40} color={INK} anchor="middle" weight={800}>
            the real test
          </Label>
          <Label x={R.x + R.w / 2} y={R.y + R.h + 104} size={32} color={SOFT} anchor="middle" weight={700}>
            {'= data you haven\u2019t seen'}
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

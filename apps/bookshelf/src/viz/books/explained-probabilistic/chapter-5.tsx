// Probabilistic ML, chapter 5: the ensemble's band is put on trial. Two hundred fresh points from the same
// noisy world rain onto the chart and are counted: the spread-only band catches 32%, the band with a noise
// term catches 86%, against a promise of 90%. The tally on the right keeps the score.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import type { ReactNode } from 'react';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  BLUE_LIT,
  CREAM,
  CastDefs,
  DATA,
  DIM,
  FAINT,
  FITS,
  INK,
  Label,
  MAGENTA,
  N_FITS,
  N_NOISY,
  NOISE_LEFT,
  RIGHT,
  SIGMA_HAT,
  SOFT,
  TROUBLE,
  TRUE_F,
  TRUTH,
  VIOLET,
  Walker,
  Z90,
  bandPath,
  bump,
  clamp01,
  curvePath,
  evalCubic,
  halfEpi,
  halfTotal,
  lerp,
  lin,
  meanFit,
  mix,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-probabilistic-5';

// ── the chart: the noisy region of chapter 1 ───────────────────────────────
const X0 = 0;
const X1 = 1.5;
const sx = lin(X0, X1, 90, 800);
const sy = lin(2.2, -1.4, 80, 560);

// ── the trial: 200 fresh points from the same noisy world (seed 76) ────────
interface TestPt {
  x: number;
  y: number;
  inE: boolean; // inside the spread-only band
  inT: boolean; // inside the band with the noise term
  rank: number; // order of the counting sweep, left to right
  drop: number; // order of the rain
}
const N_TEST = 200;
const TEST: TestPt[] = (() => {
  const rand = mulberry32(76);
  const g = gaussian(rand);
  const pts = Array.from({ length: N_TEST }, (_, i) => {
    const x = rand() * 1.4;
    const y = TRUE_F(x) + NOISE_LEFT * g();
    const d = Math.abs(y - meanFit(x));
    return { x, y, inE: d < halfEpi(x), inT: d < halfTotal(x), rank: 0, drop: i };
  });
  [...pts].sort((a, b) => a.x - b.x).forEach((p, r) => (p.rank = r));
  return pts;
})();
const BY_RANK = [...TEST].sort((a, b) => a.rank - b.rank);
const PRE_E = [0];
const PRE_T = [0];
BY_RANK.forEach((p, i) => {
  PRE_E.push(PRE_E[i] + (p.inE ? 1 : 0));
  PRE_T.push(PRE_T[i] + (p.inT ? 1 : 0));
});
const CAUGHT_E = PRE_E[N_TEST]; // 64
const CAUGHT_T = PRE_T[N_TEST]; // 172
const PCT_E = Math.round((100 * CAUGHT_E) / N_TEST); // 32
const PCT_T = Math.round((100 * CAUGHT_T) / N_TEST); // 86
const TRAIN = DATA.slice(0, N_NOISY);

// ── the tally ──────────────────────────────────────────────────────────────
const BY = 450; // baseline
const BH = 260; // height of 100%
const B1 = 935;
const B2 = 1125;
const BW = 100;
const PROMISE_Y = BY - 0.9 * BH;
// names for the band sit in the empty lower right of the chart, with leaders up to the band
const LX = 430;
const LY = 446;
const NX = 650;

const hash = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const axes = tl.channel('axes', 0);
  const train = tl.channel('train', 0);
  const fits = tl.channel('fits', 0);
  const fitsOp = tl.channel('fitsOp', 1);
  const ensTag = tl.channel('ensTag', 0);
  const dropTag = tl.channel('dropTag', 0);
  const blink = tl.channel('blink', 0);
  const band = tl.channel('band', 0);
  const disLbl = tl.channel('disLbl', 0);
  const scale = tl.channel('scale', 0);
  const tilt = tl.channel('tilt', 0);
  const claimed = tl.channel('claimed', 0);
  const job = tl.channel('job', 0);
  const meter = tl.channel('meter', 0);
  const rain = tl.channel('rain', 0);
  const title = tl.channel('title', 0);
  const world = tl.channel('world', 0);
  const tally = tl.channel('tally', 0);
  const count1 = tl.channel('count1', 0);
  const counters = tl.channel('counters', 0);
  const promise = tl.channel('promise', 0);
  const num1 = tl.channel('num1', 0);
  const ignLbl = tl.channel('ignLbl', 0);
  const noiseBand = tl.channel('noiseBand', 0);
  const missing = tl.channel('missing', 0);
  const noiseTag = tl.channel('noiseTag', 0);
  const resid = tl.channel('resid', 0);
  const dimTest = tl.channel('dimTest', 0);
  const widen = tl.channel('widen', 0);
  const reset = tl.channel('reset', 0);
  const name2 = tl.channel('name2', 0);
  const count2 = tl.channel('count2', 0);
  const num2 = tl.channel('num2', 0);
  const close = tl.channel('close', 0);
  const nets = tl.channel('nets', 0);
  const strong = tl.channel('strong', 0);
  const drop = tl.channel('drop', 0);
  const both = tl.channel('both', 0);
  const calib = tl.channel('calib', 0);
  const clf = tl.channel('clf', 0);
  const med1 = tl.channel('med1', 0);
  const med2 = tl.channel('med2', 0);
  const med3 = tl.channel('med3', 0);
  const promiseTxt = tl.channel('promiseTxt', 0);
  const auditTxt = tl.channel('auditTxt', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · deep networks borrow the ideas on the cheap
  tl.tween(axes, 1, { at: 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(train, 1, { at: 0.8, dur: 1.4, ease: ease.enter });
  const tr = voice.on(0, 'train');
  tl.tween(fits, 1, { at: tr, dur: 1.6, ease: ease.linear });
  tl.tween(ensTag, 1, { at: voice.on(0, 'ensemble'), dur: 0.5, ease: ease.enter });
  tl.tween(dropTag, 1, { at: voice.on(0, 'dropout'), dur: 0.5, ease: ease.enter });
  tl.tween(blink, 1, { at: voice.on(0, 'dropout'), dur: 0.4, ease: ease.move });
  const dis = voice.on(0, 'disagreement');
  tl.tween(blink, 0, { at: dis, dur: 0.4, ease: ease.move });
  tl.tween(band, 1, { at: dis, dur: 0.9, ease: ease.enter });
  tl.tween(disLbl, 1, { at: dis, dur: 0.5, ease: ease.enter });
  tl.tween(fitsOp, 0.3, { at: dis + 0.4, dur: 1.0, ease: ease.move });

  // 1 · a claimed ninety percent interval has one job
  const s1 = voice.at(1);
  tl.tween(ensTag, 0, { at: s1, dur: 0.5, ease: ease.move });
  tl.tween(dropTag, 0, { at: s1, dur: 0.5, ease: ease.move });
  tl.tween(disLbl, 0, { at: voice.on(1, 'claimed') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(scale, 1, { at: voice.on(1, 'trial'), dur: 0.5, ease: ease.enter });
  tl.tween(tilt, 1, { at: voice.on(1, 'trial'), dur: 0.9, ease: ease.pop });
  tl.tween(claimed, 1, { at: voice.on(1, 'claimed'), dur: 0.5, ease: ease.enter });
  tl.tween(job, 1, { at: voice.on(1, 'one job'), dur: 0.5, ease: ease.enter });
  tl.tween(meter, 1, { at: voice.on(1, 'catch'), dur: 1.6, ease: ease.linear });

  // 2 · two hundred brand new points, counted
  const th = voice.on(2, 'two hundred');
  tl.tween(train, 0, { at: voice.at(2) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(fitsOp, 0, { at: voice.at(2) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(scale, 0, { at: th - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(job, 0, { at: th - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(meter, 0, { at: th - 0.3, dur: 0.01, ease: ease.linear });
  tl.tween(title, 1, { at: th, dur: 0.4, ease: ease.enter });
  tl.tween(rain, 1, { at: th, dur: 5.4, ease: ease.linear });
  tl.tween(world, 1, { at: voice.on(2, 'same noisy'), dur: 0.5, ease: ease.enter });
  const ct = voice.on(2, 'counted');
  tl.tween(tally, 1, { at: ct, dur: 0.5, ease: ease.enter });
  tl.tween(counters, 1, { at: ct, dur: 0.4, ease: ease.enter });
  tl.tween(count1, N_TEST + 3, { at: ct + 0.1, dur: voice.on(3, 'verdict') - ct - 0.2, ease: ease.linear });

  // 3 · the verdict: thirty two
  const sold = voice.on(3, 'sold');
  tl.tween(claimed, 0, { at: sold, dur: 0.4, ease: ease.move });
  tl.tween(promise, 1, { at: sold, dur: 0.8, ease: ease.draw });
  const t32 = voice.on(3, 'thirty two');
  tl.tween(num1, 1, { at: t32, dur: 0.5, ease: ease.pop });
  tl.tween(counters, 0, { at: t32, dur: 0.4, ease: ease.move });
  tl.tween(ignLbl, 1, { at: voice.on(3, 'Model disagreement'), dur: 0.5, ease: ease.enter });
  tl.tween(noiseBand, 1, { at: voice.on(3, 'never'), dur: 0.8, ease: ease.enter });
  tl.tween(missing, 1, { at: voice.on(3, 'never'), dur: 0.5, ease: ease.enter });

  // 4 · add the noise term; the band widens; same trial again
  const add = voice.on(4, 'Add');
  tl.tween(missing, 0, { at: add, dur: 0.4, ease: ease.move });
  tl.tween(noiseTag, 1, { at: voice.on(4, 'noise term'), dur: 0.5, ease: ease.enter });
  tl.tween(name2, 1, { at: voice.on(4, 'noise term'), dur: 0.5, ease: ease.enter });
  const res = voice.on(4, 'residuals');
  tl.tween(resid, 1, { at: res, dur: 0.6, ease: ease.enter });
  tl.tween(dimTest, 1, { at: res, dur: 0.4, ease: ease.move });
  const wd = voice.on(4, 'widens');
  tl.tween(widen, 1, { at: voice.on(4, 'band'), dur: 1.2, ease: ease.move });
  tl.tween(noiseBand, 0, { at: voice.on(4, 'band'), dur: 0.6, ease: ease.move });
  tl.tween(reset, 1, { at: wd, dur: 0.4, ease: ease.move });
  tl.tween(resid, 0, { at: wd + 0.9, dur: 0.5, ease: ease.move });
  tl.tween(dimTest, 0, { at: wd + 0.9, dur: 0.5, ease: ease.move });
  const st = voice.on(4, 'Same trial');
  tl.tween(count2, N_TEST + 3, { at: st + 0.1, dur: voice.on(4, 'eighty six') - st - 0.2, ease: ease.linear });
  tl.tween(num2, 1, { at: voice.on(4, 'eighty six'), dur: 0.5, ease: ease.pop });
  tl.tween(world, 0, { at: add, dur: 0.4, ease: ease.move });
  tl.tween(title, 0, { at: voice.on(4, 'Close') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(close, 1, { at: voice.on(4, 'Close'), dur: 0.5, ease: ease.enter });

  // 5 · the honest state of Bayesian deep learning
  const s5 = voice.on(5, 'honest');
  tl.tween(tally, 0, { at: s5, dur: 0.6, ease: ease.move });
  tl.tween(title, 0, { at: s5, dur: 0.6, ease: ease.move });
  tl.tween(close, 0, { at: s5, dur: 0.6, ease: ease.move });
  tl.tween(noiseTag, 0, { at: s5, dur: 0.6, ease: ease.move });
  tl.tween(dimTest, 0.55, { at: s5, dur: 0.6, ease: ease.move });
  tl.tween(fitsOp, 0.5, { at: voice.on(5, 'ensembles'), dur: 0.6, ease: ease.enter });
  tl.tween(nets, 1, { at: voice.on(5, 'ensembles'), dur: 0.6, ease: ease.enter });
  tl.tween(strong, 1, { at: voice.on(5, 'strong'), dur: 0.5, ease: ease.enter });
  tl.tween(drop, 1, { at: voice.on(5, 'dropout'), dur: 0.5, ease: ease.enter });
  tl.tween(blink, 1, { at: voice.on(5, 'dropout'), dur: 0.4, ease: ease.move });
  tl.tween(both, 1, { at: voice.on(5, 'both'), dur: 0.6, ease: ease.enter });
  tl.tween(blink, 0, { at: voice.on(5, 'both'), dur: 0.4, ease: ease.move });

  // 6 · none of it earns trust by construction: calibration
  const s6 = voice.on(6, 'none');
  tl.tween(nets, 0, { at: s6, dur: 0.5, ease: ease.move });
  tl.tween(strong, 0, { at: s6, dur: 0.5, ease: ease.move });
  tl.tween(drop, 0, { at: s6, dur: 0.5, ease: ease.move });
  tl.tween(both, 0, { at: s6, dur: 0.5, ease: ease.move });
  tl.tween(fitsOp, 0, { at: s6, dur: 0.5, ease: ease.move });
  tl.tween(dimTest, 0, { at: s6, dur: 0.5, ease: ease.move });
  tl.tween(tally, 1, { at: s6 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(calib, 1, { at: voice.on(6, 'calibration'), dur: 0.5, ease: ease.enter });
  tl.tween(clf, 1, { at: voice.on(6, 'classifiers'), dur: 0.6, ease: ease.enter });

  // 7 · end where the book began
  const bg = voice.on(7, 'began');
  tl.tween(tally, 0, { at: bg, dur: 0.6, ease: ease.move });
  tl.tween(calib, 0, { at: bg, dur: 0.6, ease: ease.move });
  tl.tween(clf, 0, { at: bg + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(dimTest, 0.82, { at: bg, dur: 0.8, ease: ease.move });
  tl.tween(med1, 1, { at: voice.on(7, 'separate'), dur: 0.7, ease: ease.enter });
  tl.tween(med2, 1, { at: voice.on(7, 'state'), dur: 0.7, ease: ease.enter });
  tl.tween(med3, 1, { at: voice.on(7, 'sample'), dur: 0.7, ease: ease.enter });

  // 8 · make it stand trial; probability is a promise, calibration is the audit
  const sd = voice.on(8, 'stand trial');
  tl.tween(med1, 0, { at: sd - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(med2, 0, { at: sd - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(med3, 0, { at: sd - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(dimTest, 0, { at: sd, dur: 0.6, ease: ease.move });
  tl.tween(tally, 1, { at: sd + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(promiseTxt, 1, { at: voice.on(8, 'Probability'), dur: 0.6, ease: ease.enter });
  tl.tween(auditTxt, 1, { at: voice.on(8, 'calibration'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, axes, train, fits, fitsOp, ensTag, dropTag, blink, band, disLbl, scale, tilt, claimed, job, meter, rain, title,
    world, tally, count1, counters, promise, num1, ignLbl, noiseBand, missing, noiseTag, resid, dimTest, widen, reset, name2,
    count2, num2, close, nets, strong, drop, both, calib, clf, med1, med2, med3, promiseTxt, auditTxt,
  };
}
const scene = buildScene();

/** A small neural network: three layers of nodes; some may be switched off. */
function Net({ x, y, op, off = () => false }: { x: number; y: number; op: number; off?: (l: number, i: number) => boolean }) {
  if (op <= 0.003) return null;
  const layers = [3, 4, 2];
  const pos = layers.map((n, l) => Array.from({ length: n }, (_, i) => [x + (l - 1) * 38, y + (i - (n - 1) / 2) * 20] as const));
  return (
    <g opacity={op}>
      <rect x={x - 60} y={y - 48} width={120} height={96} rx={12} fill="#0f1626" stroke={FAINT} strokeWidth={1.5} />
      {pos.slice(0, -1).map((col, l) =>
        col.flatMap(([ax, ay], i) =>
          pos[l + 1].map(([bx, by], j) => (
            <line
              key={`${l}-${i}-${j}`}
              x1={ax}
              y1={ay}
              x2={bx}
              y2={by}
              stroke={BLUE}
              strokeWidth={1.4}
              opacity={off(l, i) || off(l + 1, j) ? 0.06 : 0.4}
            />
          )),
        ),
      )}
      {pos.map((col, l) =>
        col.map(([cx, cy], i) => (
          <circle key={`${l}-${i}`} cx={cx} cy={cy} r={6} fill={off(l, i) ? '#1b2435' : BLUE_LIT} stroke={off(l, i) ? FAINT : '#ffffff'} strokeWidth={1.2} />
        )),
      )}
    </g>
  );
}

/** A thin line from a name up to the thing it names. */
function Leader({ x, y, tx, ty, color, op }: { x: number; y: number; tx: number; ty: number; color: string; op: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op}>
      <line x1={x} y1={y} x2={tx} y2={ty + 6} stroke={color} strokeWidth={2} opacity={0.7} />
      <circle cx={tx} cy={ty} r={4} fill={color} />
    </g>
  );
}

/** A round recap badge with a small picture inside. */
function Medallion({ x, y, op, children }: { x: number; y: number; op: number; children: ReactNode }) {
  if (op <= 0.003) return null;
  const k = 0.85 + 0.15 * ease.move(clamp01(op));
  return (
    <g opacity={op} transform={`translate(${x},${y}) scale(${k})`}>
      <circle r={50} fill="#0f1626" stroke={FAINT} strokeWidth={2} />
      {children}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const axes = s.get(scene.axes);
  const fits = s.get(scene.fits);
  const fitsOp = s.get(scene.fitsOp);
  const blink = s.get(scene.blink);
  const band = s.get(scene.band);
  const rain = s.get(scene.rain);
  const tally = s.get(scene.tally);
  const c1 = s.get(scene.count1);
  const c2 = s.get(scene.count2);
  const widen = s.get(scene.widen);
  const reset = s.get(scene.reset);
  const dimTest = s.get(scene.dimTest);
  const resid = s.get(scene.resid);
  const noiseBand = s.get(scene.noiseBand);
  const num1 = s.get(scene.num1);
  const num2 = s.get(scene.num2);
  const promise = s.get(scene.promise);
  const meter = s.get(scene.meter);
  const train = s.get(scene.train);

  const half = (x: number) => halfEpi(x) * band;
  const shimmer = 0.04 * Math.sin(life * 1.7);
  const fitTick = Math.floor(life * 6);

  // tally numbers
  const k1 = Math.min(N_TEST, Math.floor(c1));
  const k2 = Math.min(N_TEST, Math.floor(c2));
  const in1 = PRE_E[k1];
  const out1 = k1 - in1;
  const h1 = (PRE_E[k1] / N_TEST) * BH;
  const h2 = (PRE_T[k2] / N_TEST) * BH;

  const curveOp = fitsOp * clamp01(fits * 3);

  return (
    <>
      <CastDefs uid={UID} />
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${UID}-vignette)`} />

      {/* axes */}
      {axes > 0.003 && (
        <g opacity={0.9}>
          <line x1={sx(0)} y1={sy(-1.4)} x2={lerp(sx(0), sx(X1), axes)} y2={sy(-1.4)} stroke={FAINT} strokeWidth={2} />
          <line x1={sx(0) - 1} y1={sy(-1.4)} x2={sx(0) - 1} y2={lerp(sy(-1.4), sy(2.2), axes)} stroke={FAINT} strokeWidth={2} />
          <Label x={sx(X1)} y={sy(-1.4) + 28} size={20} color={DIM} anchor="end" weight={500} opacity={axes}>
            input x
          </Label>
          <Label x={sx(0) + 10} y={sy(2.2) + 14} size={20} color={DIM} weight={500} opacity={axes}>
            output y
          </Label>
        </g>
      )}

      {/* the true noise, drawn when it is shown to be missing */}
      {noiseBand > 0.003 && (
        <g opacity={noiseBand}>
          <path
            d={bandPath((x) => TRUE_F(x) - Z90 * NOISE_LEFT, (x) => TRUE_F(x) + Z90 * NOISE_LEFT, 0, 1.4, 60, sx, sy)}
            fill={AMBER}
            opacity={0.08}
          />
          {[-1, 1].map((sgn) => (
            <path
              key={sgn}
              d={curvePath((x) => TRUE_F(x) + sgn * Z90 * NOISE_LEFT, 0, 1.4, 60, sx, sy)}
              fill="none"
              stroke={AMBER}
              strokeWidth={2.5}
              strokeDasharray="9 7"
              opacity={0.85}
            />
          ))}
        </g>
      )}

      {/* the band: the noise term (amber) around the ensemble's spread (blue) */}
      {widen > 0.003 && (
        <g>
          <path
            d={bandPath((x) => meanFit(x) - lerp(halfEpi(x), halfTotal(x), widen), (x) => meanFit(x) + lerp(halfEpi(x), halfTotal(x), widen), X0, X1, 80, sx, sy)}
            fill={AMBER}
            opacity={0.14 + shimmer}
          />
          {[-1, 1].map((sgn) => (
            <path
              key={sgn}
              d={curvePath((x) => meanFit(x) + sgn * lerp(halfEpi(x), halfTotal(x), widen), X0, X1, 80, sx, sy)}
              fill="none"
              stroke={AMBER}
              strokeWidth={3}
              opacity={0.85}
            />
          ))}
        </g>
      )}
      {band > 0.003 && (
        <g>
          <path d={bandPath((x) => meanFit(x) - half(x), (x) => meanFit(x) + half(x), X0, X1, 80, sx, sy)} fill={BLUE} opacity={(0.42 + shimmer) * band} />
          <path d={curvePath(meanFit, X0, X1, 80, sx, sy)} fill="none" stroke={BLUE_LIT} strokeWidth={2.5} opacity={band} />
        </g>
      )}

      {/* the twelve ensemble curves, blinking when dropout is on */}
      {curveOp > 0.003 &&
        FITS.map((c, k) => {
          const grow = clamp01(fits * 1.5 - (k / N_FITS) * 0.5);
          const vis = hash(k * 7.13 + fitTick * 3.7) > 0.45 ? 1 : 0.08;
          const op = curveOp * lerp(1, vis, blink);
          if (grow <= 0.003 || op <= 0.003) return null;
          return (
            <path
              key={k}
              d={curvePath((x) => evalCubic(c, x), X0, lerp(X0, X1, ease.draw(grow)), 60, sx, sy)}
              fill="none"
              stroke={BLUE}
              strokeWidth={2.2}
              opacity={op * 0.85}
            />
          );
        })}

      {/* the training data, and its residuals */}
      {(train > 0.003 || resid > 0.003) &&
        TRAIN.map((p, i) => {
          const op = Math.max(train * 0.6, resid);
          const m = meanFit(p.x);
          return (
            <g key={i} opacity={op}>
              {resid > 0.003 && <line x1={sx(p.x)} y1={sy(m)} x2={sx(p.x)} y2={sy(m) + (sy(p.y) - sy(m)) * resid} stroke={AMBER} strokeWidth={3} opacity={0.9} />}
              <circle cx={sx(p.x)} cy={sy(p.y)} r={5.5} fill={CREAM} stroke="#0a0e1a" strokeWidth={1.2} />
            </g>
          );
        })}

      {/* the 200 fresh points */}
      {rain > 0.003 &&
        TEST.map((p) => {
          const w = 0.12;
          const u = clamp01((rain * (1 + w) - p.drop / N_TEST) / w);
          if (u <= 0.003) return null;
          const yTo = sy(p.y);
          const y = lerp(-20, yTo, ease.enter(u));
          let col = CREAM;
          let popU = 0;
          if (c1 > p.rank) {
            col = p.inE ? RIGHT : TROUBLE;
            popU = bump(clamp01((c1 - p.rank) / 3)) * (1 - reset);
          }
          col = mix(col, CREAM, reset);
          if (c2 > p.rank) {
            col = p.inT ? RIGHT : TROUBLE;
            popU = bump(clamp01((c2 - p.rank) / 3));
          }
          const op = clamp01(u * 2) * (1 - 0.8 * dimTest);
          return <circle key={p.drop} cx={sx(p.x)} cy={y} r={5.5 + 3 * popU} fill={col} stroke="#0a0e1a" strokeWidth={1.2} opacity={op} />;
        })}

      {/* chapter-start tags */}
      <Label x={870} y={150} size={28} color={BLUE_LIT} opacity={s.get(scene.ensTag)}>
        ensemble = several models
      </Label>
      <Label x={870} y={200} size={28} color={BLUE_LIT} opacity={s.get(scene.dropTag)}>
        dropout = switch parts off
      </Label>
      <Leader x={LX + 70} y={LY - 30} tx={sx(0.9)} ty={sy(meanFit(0.9) - halfEpi(0.9))} color={BLUE_LIT} op={Math.max(s.get(scene.disLbl), s.get(scene.claimed), s.get(scene.ignLbl))} />
      <Label x={LX} y={LY} size={28} color={BLUE_LIT} opacity={s.get(scene.disLbl)}>
        disagreement = uncertainty?
      </Label>

      {/* the trial: scale, claim, and what the claim means */}
      {s.get(scene.scale) > 0.003 && (
        <g opacity={s.get(scene.scale)} transform={`translate(1050,170)`}>
          <line x1={0} y1={-46} x2={0} y2={34} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <path d="M-30,38 L30,38" stroke={SOFT} strokeWidth={5} strokeLinecap="round" />
          <g transform={`rotate(${-9 * s.get(scene.tilt)})`}>
            <line x1={-70} y1={-40} x2={70} y2={-40} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
            {[-70, 70].map((px) => (
              <g key={px}>
                <line x1={px} y1={-40} x2={px - 18} y2={-6} stroke={DIM} strokeWidth={2} />
                <line x1={px} y1={-40} x2={px + 18} y2={-6} stroke={DIM} strokeWidth={2} />
                <path d={`M${px - 24},-6 Q${px},14 ${px + 24},-6 Z`} fill={px < 0 ? BLUE : CREAM} opacity={0.85} />
              </g>
            ))}
          </g>
          <circle cx={0} cy={-46} r={6} fill={SOFT} />
        </g>
      )}
      <Label x={LX} y={LY + 4} size={36} weight={800} color={BLUE_LIT} opacity={s.get(scene.claimed)}>
        claimed 90%
      </Label>
      {s.get(scene.job) > 0.003 && (
        <g opacity={s.get(scene.job)}>
          <Label x={1050} y={330} size={26} color={INK} anchor="middle">
            should catch 90
          </Label>
          <Label x={1050} y={362} size={24} color={SOFT} anchor="middle">
            of every 100 new points
          </Label>
          {Array.from({ length: 100 }, (_, i) => {
            const col = i % 20;
            const row = Math.floor(i / 20);
            const lit = i < 90 && i < meter * 90;
            return (
              <rect
                key={i}
                x={890 + col * 16}
                y={392 + row * 16}
                width={13}
                height={13}
                rx={2.5}
                fill={lit ? RIGHT : 'none'}
                stroke={i < 90 ? RIGHT : FAINT}
                strokeWidth={1.2}
                opacity={lit ? 0.95 : 0.55}
              />
            );
          })}
        </g>
      )}

      {/* panel title: the new points, counted as they land */}
      <Label x={1050} y={112} size={32} weight={700} color={INK} anchor="middle" opacity={s.get(scene.title) * (1 - s.get(scene.calib))}>
        {`${Math.round(N_TEST * clamp01(rain * 1.12))} new points`}
      </Label>
      <Label x={1050} y={144} size={22} color={SOFT} anchor="middle" opacity={s.get(scene.world) * (1 - s.get(scene.calib))}>
        same noisy world · our own trial
      </Label>
      <Label x={1040} y={112} size={30} weight={700} color={AMBER_LIT} anchor="middle" opacity={s.get(scene.close)}>
        close, not perfect
      </Label>

      {/* the tally */}
      {tally > 0.003 && (
        <g opacity={tally}>
          <line x1={850} y1={BY} x2={1215} y2={BY} stroke={DIM} strokeWidth={2} />
          {h1 > 0.5 && <rect x={B1 - BW / 2} y={BY - h1} width={BW} height={h1} rx={4} fill={BLUE} opacity={0.85} />}
          {h2 > 0.5 && (
            <g>
              <rect x={B2 - BW / 2} y={BY - h2} width={BW} height={h2} rx={4} fill={BLUE} opacity={0.85} />
              <rect x={B2 - BW / 2} y={BY - h2} width={BW} height={h2} rx={4} fill="none" stroke={AMBER} strokeWidth={4} />
            </g>
          )}
          <Label x={B1} y={BY + 30} size={22} color={BLUE_LIT} anchor="middle">
            spread only
          </Label>
          <Label x={B2} y={BY + 30} size={22} color={AMBER_LIT} anchor="middle" opacity={s.get(scene.name2)}>
            spread + noise
          </Label>
          <Label x={B1} y={BY + 56} size={20} color={DIM} anchor="middle" weight={500} opacity={num1}>
            {`${CAUGHT_E} of ${N_TEST}`}
          </Label>
          <Label x={B2} y={BY + 56} size={20} color={DIM} anchor="middle" weight={500} opacity={num2}>
            {`${CAUGHT_T} of ${N_TEST}`}
          </Label>
          {promise > 0.003 && (
            <g>
              <line x1={850} y1={PROMISE_Y} x2={lerp(850, 1215, promise)} y2={PROMISE_Y} stroke={SOFT} strokeWidth={3} strokeDasharray="10 7" />
              <Label x={852} y={PROMISE_Y + 30} size={24} color={SOFT} opacity={clamp01(promise * 2 - 0.6)}>
                promised 90%
              </Label>
            </g>
          )}
          <Label x={B1} y={BY - h1 - 16} size={72} weight={800} color={TROUBLE} anchor="middle" opacity={num1}>
            {`${PCT_E}%`}
          </Label>
          <Label x={B2} y={PROMISE_Y - 12} size={72} weight={800} color={RIGHT} anchor="middle" opacity={num2}>
            {`${PCT_T}%`}
          </Label>
        </g>
      )}
      {s.get(scene.counters) > 0.003 && (
        <g opacity={s.get(scene.counters) * tally}>
          <circle cx={862} cy={296} r={8} fill={RIGHT} />
          <Label x={880} y={305} size={28} color={RIGHT}>
            {`inside: ${in1}`}
          </Label>
          <circle cx={862} cy={336} r={8} fill={TROUBLE} />
          <Label x={880} y={345} size={28} color={TROUBLE}>
            {`outside: ${out1}`}
          </Label>
        </g>
      )}

      {/* names on the band */}
      <Label x={LX} y={LY} size={30} weight={700} color={BLUE_LIT} opacity={s.get(scene.ignLbl)}>
        ignorance
      </Label>
      <Leader x={NX + 40} y={LY - 30} tx={sx(1.3)} ty={sy(meanFit(1.3) - halfTotal(1.3))} color={AMBER} op={clamp01(widen * 2 - 1)} />
      <Label x={NX} y={LY} size={30} weight={700} color={AMBER} opacity={clamp01(widen * 2 - 1)}>
        noise
      </Label>
      <Label x={110} y={226} size={30} weight={700} color={AMBER} opacity={s.get(scene.missing)}>
        noise: missing
      </Label>
      {s.get(scene.noiseTag) > 0.003 && (
        <g opacity={s.get(scene.noiseTag)}>
          <Label x={110} y={140} size={30} weight={700} color={AMBER}>
            {`noise term σ̂ ≈ ${SIGMA_HAT.toFixed(2)}`}
          </Label>
          <Label x={110} y={170} size={22} color={AMBER_LIT}>
            from our residuals
          </Label>
        </g>
      )}

      {/* the honest state: ensembles and dropout */}
      {s.get(scene.nets) > 0.003 && (
        <g>
          {[3, 2, 1, 0].map((k) => (
            <Net key={k} x={960 - k * 10} y={190 - k * 10} op={s.get(scene.nets) * (k === 0 ? 1 : 0.55)} />
          ))}
          <Label x={1045} y={176} size={30} weight={700} color={BLUE_LIT} opacity={s.get(scene.nets)}>
            ensemble
          </Label>
          <Label x={1045} y={204} size={22} color={SOFT} opacity={s.get(scene.nets)}>
            several models
          </Label>
          <Label x={1045} y={230} size={22} color={RIGHT} opacity={s.get(scene.strong)}>
            strong baseline
          </Label>
        </g>
      )}
      {s.get(scene.drop) > 0.003 && (
        <g>
          <Net x={960} y={330} op={s.get(scene.drop)} off={(l, i) => l < 2 && hash(l * 11 + i * 3.3 + fitTick * 1.9) < 0.35} />
          <Label x={1045} y={322} size={30} weight={700} color={BLUE_LIT} opacity={s.get(scene.drop)}>
            dropout
          </Label>
          <Label x={1045} y={350} size={22} color={SOFT} opacity={s.get(scene.drop)}>
            cheaper, rougher
          </Label>
        </g>
      )}
      {s.get(scene.both) > 0.003 && (
        <g opacity={s.get(scene.both)}>
          <path d="M950,392 L950,412 L1150,412 L1150,392" fill="none" stroke={AMBER} strokeWidth={3} />
          <rect x={900} y={420} width={300 * ease.move(clamp01(s.get(scene.both)))} height={12} rx={6} fill={AMBER} opacity={0.8} />
          <Label x={1050} y={466} size={26} weight={700} color={AMBER} anchor="middle">
            both need the noise term
          </Label>
        </g>
      )}

      {/* calibration */}
      {s.get(scene.calib) > 0.003 && (
        <g opacity={s.get(scene.calib)}>
          <Label x={1040} y={100} size={34} weight={800} color={INK} anchor="middle">
            calibration
          </Label>
          <Label x={1040} y={130} size={22} color={SOFT} anchor="middle">
            claim vs what actually happens
          </Label>
        </g>
      )}
      {s.get(scene.clf) > 0.003 && (
        <g opacity={s.get(scene.clf)}>
          <Label x={110} y={136} size={26} weight={700} color={INK}>
            same trial, for classifiers
          </Label>
          <rect x={112} y={154} width={170 * 0.9 * ease.move(clamp01(s.get(scene.clf)))} height={16} rx={4} fill={BLUE} opacity={0.85} />
          <rect x={112} y={178} width={170 * 0.7 * ease.move(clamp01(s.get(scene.clf)))} height={16} rx={4} fill={TRUTH} opacity={0.85} />
          <Label x={300} y={168} size={20} color={SOFT} weight={500}>
            confidence
          </Label>
          <Label x={300} y={192} size={20} color={SOFT} weight={500}>
            accuracy
          </Label>
          <Label x={112} y={218} size={20} color={DIM} weight={500}>
            an example
          </Label>
        </g>
      )}

      {/* recap medallions */}
      <Medallion x={925} y={170} op={s.get(scene.med1)}>
        <path d={bandPath((t) => -12 * Math.sin(t * 2.4) - 15, (t) => -12 * Math.sin(t * 2.4) + 15, -0.95, 0.95, 24, (t) => t * 40, (v) => v)} fill={AMBER} opacity={0.3} />
        <path d={bandPath((t) => -12 * Math.sin(t * 2.4) - 5, (t) => -12 * Math.sin(t * 2.4) + 5, -0.95, 0.95, 24, (t) => t * 40, (v) => v)} fill={BLUE} opacity={0.8} />
      </Medallion>
      <Medallion x={925} y={300} op={s.get(scene.med2)}>
        <path
          d={bandPath(
            (t) => -14 * Math.sin(t * 2) - (2 + 14 * Math.min(Math.abs(t + 0.5), Math.abs(t - 0.3)) ** 1.2),
            (t) => -14 * Math.sin(t * 2) + (2 + 14 * Math.min(Math.abs(t + 0.5), Math.abs(t - 0.3)) ** 1.2),
            -0.95,
            0.95,
            30,
            (t) => t * 40,
            (v) => v,
          )}
          fill={BLUE}
          opacity={0.4}
        />
        <path d={curvePath((t) => -14 * Math.sin(t * 2), -0.95, 0.95, 30, (t) => t * 40, (v) => v)} fill="none" stroke={BLUE_LIT} strokeWidth={2.5} />
        {[-0.5, 0.3].map((t) => (
          <circle key={t} cx={t * 40} cy={-14 * Math.sin(t * 2)} r={4.5} fill={CREAM} stroke="#0a0e1a" strokeWidth={1} />
        ))}
      </Medallion>
      <Medallion x={925} y={430} op={s.get(scene.med3)}>
        <circle cx={12} cy={12} r={22} fill={`url(#${UID}-glow-truth)`} />
        <circle cx={22} cy={-20} r={14} fill={`url(#${UID}-glow-truth)`} />
        <ellipse cx={12} cy={12} rx={16} ry={13} fill="none" stroke={VIOLET} strokeWidth={2.5} />
        <polyline points="-34,-8 -26,-22 -18,-12 -12,-28 -4,-18" fill="none" stroke={MAGENTA} strokeWidth={2} opacity={0.8} />
        <Walker uid={UID} x={-4} y={-18} r={5} />
      </Medallion>
      {[
        [170, 'separate', 'the two doubts', s.get(scene.med1)],
        [300, 'distributions', 'when you can', s.get(scene.med2)],
        [430, 'sample / optimize', 'when you cannot', s.get(scene.med3)],
      ].map(([y, a, b, op]) => (
        <g key={String(a)} opacity={Number(op)}>
          <Label x={990} y={Number(y) - 2} size={28} weight={700} color={INK}>
            {String(a)}
          </Label>
          <Label x={990} y={Number(y) + 26} size={22} color={SOFT}>
            {String(b)}
          </Label>
        </g>
      ))}

      {/* the last two sentences */}
      <Label x={sx(0.75)} y={128} size={40} weight={800} color={BLUE_LIT} anchor="middle" opacity={s.get(scene.promiseTxt)}>
        probability is a promise
      </Label>
      <Label x={1052} y={124} size={32} weight={800} color={INK} anchor="middle" opacity={s.get(scene.auditTxt)}>
        calibration is the audit
      </Label>
    </>
  );
}

export const vizScene = () => scene;

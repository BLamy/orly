// Probabilistic ML, chapter 1: one wide chart where a bootstrap fan tears open past the data (ignorance, blue)
// while the scatter in the crowded part never narrows (noise, amber).
import { CAMERA_HOME, Camera, CanvasLayer, Timeline, cameraInterp, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  BLUE_LIT,
  CREAM,
  CLEAN,
  CastDefs,
  DATA,
  DIM,
  DataDot,
  FAN_X_MAX,
  FITS,
  FIT_ALL,
  Glow,
  INK,
  Label,
  N_FITS,
  N_NOISY,
  NOISE_LEFT,
  RESAMPLES,
  SOFT,
  SPREAD_RATIO,
  TRUE_F,
  Z90,
  bandPath,
  bump,
  clamp01,
  curvePath,
  evalCubic,
  fitCubic,
  lerp,
  lin,
  mix,
  stag,
  ui,
} from './cast';
import type { Cubic } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-probabilistic-1';

// ── the chart ──────────────────────────────────────────────────────────────
const X0 = 130;
const X1 = 1150;
const Y_TOP = 70;
const Y_BOT = 560;
const sx = lin(0, 4, X0, X1);
const sy = lin(2.4, -5.4, Y_TOP, Y_BOT);
const Y_CLIP: [number, number] = [-5.4, 2.4];
const EDGE = 2.6;

/** each resample's multiplicity of every data point, to flash the dots a refit was drawn from */
const COUNTS: number[][] = RESAMPLES.map((idx) => {
  const c = new Array<number>(DATA.length).fill(0);
  for (const i of idx) c[i]++;
  return c;
});

/** "imagine more data": ghost points in the empty zone, and the same twelve refits with them added */
const GHOSTS = Array.from({ length: 7 }, (_, i) => {
  const x = 2.8 + (0.6 * i) / 6;
  return { x, y: TRUE_F(x) };
});
const FITS_PINCHED: Cubic[] = RESAMPLES.map((idx) => {
  const xs = idx.map((i) => DATA[i].x);
  const ys = idx.map((i) => DATA[i].y);
  for (const g of GHOSTS) {
    xs.push(g.x, g.x);
    ys.push(g.y, g.y);
  }
  return fitCubic(xs, ys);
});

const meanOf = (cs: Cubic[], x: number) => cs.reduce((a, c) => a + evalCubic(c, x), 0) / cs.length;

/** the noise band: mean curve ± 1.645 × 0.3 over the crowded part */
const BAND_X0 = 0.02;
const BAND_X1 = 1.4;
const HALF = Z90 * NOISE_LEFT;
const meanFit = (x: number) => meanOf(FITS, x);

/** a million imagined points: 1,600 of them drawn, from the same noisy world */
const FLOOD = (() => {
  const rand = mulberry32(2024);
  const g = gaussian(rand);
  return Array.from({ length: 1600 }, () => {
    const x = BAND_X0 + rand() * (BAND_X1 - BAND_X0);
    return { x, y: TRUE_F(x) + NOISE_LEFT * g() };
  });
})();

const PRED = { x: sx(1.0), y: sy(TRUE_F(1.0)) };
const ZONE_X = sx(EDGE);
const CAM_EDGE: CameraState = { x: 690, y: 345, k: 1.05 };
const CAM_CROWD: CameraState = { x: 430, y: 262, k: 1.35 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const axes = tl.channel('axes', 0);
  const pred = tl.channel('pred', 0);
  const predLbl = tl.channel('predLbl', 0);
  const qmark = tl.channel('qmark', 0);
  const doubt = tl.channel('doubt', 0);
  const example = tl.channel('example', 0);
  const noisyP = tl.channel('noisyP', 0);
  const noisyLbl = tl.channel('noisyLbl', 0);
  const cleanP = tl.channel('cleanP', 0);
  const cleanLbl = tl.channel('cleanLbl', 0);
  const zone = tl.channel('zone', 0);
  const zoneLbl = tl.channel('zoneLbl', 0);
  const zoneLit = tl.channel('zoneLit', 0);
  const fitReach = tl.channel('fitReach', 0);
  const fitLbl = tl.channel('fitLbl', 0);
  const face = tl.channel('face', 0);
  const fitGrey = tl.channel('fitGrey', 0);
  const fitOp = tl.channel('fitOp', 1);
  const fanP = tl.channel('fanP', 0);
  const fanLbl = tl.channel('fanLbl', 0);
  const resample = tl.channel('resample', 0);
  const agree = tl.channel('agree', 0);
  const reach = tl.channel('reach', EDGE);
  const brackets = tl.channel('brackets', 0);
  const outB = tl.channel('outB', 0);
  const axisLbl = tl.channel('axisLbl', 1);
  const ratio = tl.channel('ratio', 0);
  const epi = tl.channel('epi', 0);
  const epiLbl = tl.channel('epiLbl', 0);
  const epiSub = tl.channel('epiSub', 0);
  const ghosts = tl.channel('ghosts', 0);
  const pinch = tl.channel('pinch', 0);
  const ticks = tl.channel('ticks', 0);
  const agreeLbl = tl.channel('agreeLbl', 0);
  const scatterLbl = tl.channel('scatterLbl', 0);
  const ale = tl.channel('ale', 0);
  const aleLbl = tl.channel('aleLbl', 0);
  const aleSub = tl.channel('aleSub', 0);
  const flood = tl.channel('flood', 0);
  const floodOp = tl.channel('floodOp', 0);
  const same = tl.channel('same', 0);
  const tagBlue = tl.channel('tagBlue', 0);
  const tagAmber = tl.channel('tagAmber', 0);
  const head = tl.channel('head', 0);
  const shimmer = tl.channel('shimmer', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · a prediction, and a question
  tl.tween(axes, 1, { at: 0, dur: 1.2, ease: ease.draw });
  tl.tween(pred, 1, { at: 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(predLbl, 1, { at: voice.on(0, 'prediction'), dur: 0.5, ease: ease.enter });
  tl.tween(qmark, 1, { at: voice.on(0, 'question'), dur: 0.5, ease: ease.pop });
  tl.tween(doubt, 1, { at: voice.on(0, 'what kind'), dur: 1.1, ease: ease.move });

  // 1 · a dataset with a personality
  tl.tween(predLbl, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(qmark, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(doubt, 0, { at: voice.on(1, 'personality') - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(example, 1, { at: voice.on(1, 'made-up'), dur: 0.5, ease: ease.enter });
  tl.tween(noisyP, 1, { at: voice.on(1, 'crowded'), dur: 1.6, ease: ease.linear });
  tl.tween(pred, 0, { at: voice.on(1, 'crowded') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(noisyLbl, 1, { at: voice.on(1, 'noisy'), dur: 0.5, ease: ease.enter });
  tl.tween(cleanP, 1, { at: voice.on(1, 'clean'), dur: 1.0, ease: ease.linear });
  tl.tween(cleanLbl, 1, { at: voice.on(1, 'clean'), dur: 0.5, ease: ease.enter });
  tl.tween(zone, 1, { at: voice.on(1, 'nothing'), dur: 0.9, ease: ease.move });
  tl.tween(zoneLbl, 1, { at: voice.on(1, 'nothing') + 0.3, dur: 0.5, ease: ease.enter });

  // 2 · one fit, the same straight face everywhere
  const fit = voice.on(2, 'Fit');
  tl.tween(noisyLbl, 0, { at: fit, dur: 0.5, ease: ease.move });
  tl.tween(cleanLbl, 0, { at: fit, dur: 0.5, ease: ease.move });
  tl.tween(fitReach, FAN_X_MAX, { at: fit, dur: voice.on(2, 'face') - fit - 0.2, ease: ease.linear });
  tl.tween(fitLbl, 1, { at: voice.on(2, 'one'), dur: 0.5, ease: ease.enter });
  tl.tween(face, 1, { at: voice.on(2, 'face') - 0.3, dur: 0.6, ease: ease.pop });

  // 3 · twelve refits on twelve resamplings
  const confess = voice.on(3, 'confess');
  tl.tween(fitGrey, 1, { at: confess, dur: 0.8, ease: ease.move });
  tl.tween(face, 0, { at: confess, dur: 0.6, ease: ease.move });
  tl.tween(fitLbl, 0, { at: confess, dur: 0.5, ease: ease.move });
  tl.tween(fanP, N_FITS, { at: voice.on(3, 'twelve'), dur: 4.1, ease: ease.linear });
  tl.tween(fanLbl, 1, { at: voice.on(3, 'twelve'), dur: 0.4, ease: ease.enter });
  tl.tween(fitOp, 0, { at: voice.on(3, 'twelve') + 2.6, dur: 1.2, ease: ease.move });
  tl.tween(resample, 1, { at: voice.on(3, 'resamplings'), dur: 0.5, ease: ease.enter });
  tl.tween(agree, 1, { at: voice.on(3, 'curves agree'), dur: 0.6, ease: ease.enter });

  // 4 · past the edge, the bundle tears apart
  tl.tween(resample, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(cam, CAM_EDGE, { at: voice.on(4, 'follow'), dur: 1.8, ease: ease.move });
  tl.tween(agree, 0, { at: voice.on(4, 'past'), dur: 0.8, ease: ease.move });
  tl.tween(reach, FAN_X_MAX, { at: voice.on(4, 'past'), dur: voice.after(4, 'apart') - voice.on(4, 'past'), ease: ease.move });
  tl.tween(outB, 1, { at: voice.on(4, 'a short walk'), dur: 0.7, ease: ease.enter });
  tl.tween(ratio, 1, { at: voice.on(4, 'nearly'), dur: 0.6, ease: ease.pop });
  tl.tween(brackets, 1, { at: voice.on(4, 'than inside'), dur: 0.6, ease: ease.enter });

  // 5 · that spread is ignorance; more data would shrink it
  tl.tween(epi, 1, { at: voice.on(5, 'spread'), dur: 0.8, ease: ease.enter });
  tl.tween(epiLbl, 1, { at: voice.on(5, 'spread'), dur: 0.5, ease: ease.enter });
  tl.tween(fanLbl, 0, { at: voice.on(5, 'spread'), dur: 0.5, ease: ease.move });
  tl.tween(epiSub, 1, { at: voice.on(5, 'epistemic'), dur: 0.5, ease: ease.enter });
  tl.tween(zoneLit, 1, { at: voice.on(5, 'data is missing'), dur: 0.5, ease: ease.enter });
  const more = voice.on(5, 'more data');
  tl.tween(zoneLit, 0, { at: more, dur: 0.6, ease: ease.move });
  tl.tween(brackets, 0, { at: more - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(outB, 0, { at: more - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(zoneLbl, 0, { at: more - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(ratio, 0, { at: more - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(ghosts, 1, { at: more, dur: 0.5, ease: ease.enter });
  tl.tween(pinch, 1, { at: more, dur: 1.1, ease: ease.move });
  tl.tween(ghosts, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(pinch, 0, { at: voice.end(5) + 0.4, dur: 1.0, ease: ease.pop });

  // 6 · back in the crowded region: the curves agree, the points still scatter
  tl.tween(cam, CAM_CROWD, { at: voice.on(6, 'look back'), dur: 1.7, ease: ease.move });
  tl.tween(epiLbl, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(epiSub, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(axisLbl, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(axisLbl, 1, { at: voice.at(8) + 1.2, dur: 0.5, ease: ease.enter });
  tl.tween(agreeLbl, 1, { at: voice.on(6, 'twelve'), dur: 0.5, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(6, 'yet'), dur: 1.2, ease: ease.draw });
  tl.tween(scatterLbl, 1, { at: voice.on(6, 'points'), dur: 0.5, ease: ease.enter });

  // 7 · that scatter is noise; a million more points won't shrink it
  const sc = voice.on(7, 'scatter');
  tl.tween(agreeLbl, 0, { at: voice.at(7), dur: 0.4, ease: ease.move });
  tl.tween(scatterLbl, 0, { at: voice.at(7), dur: 0.4, ease: ease.move });
  tl.tween(ale, 1, { at: sc, dur: 1.0, ease: ease.move });
  tl.tween(ticks, 0, { at: sc + 0.3, dur: 0.7, ease: ease.move });
  tl.tween(aleLbl, 1, { at: sc, dur: 0.5, ease: ease.enter });
  tl.tween(aleSub, 1, { at: voice.on(7, 'aleatoric'), dur: 0.5, ease: ease.enter });
  const million = voice.on(7, 'million');
  tl.tween(floodOp, 1, { at: million, dur: 0.3, ease: ease.enter });
  tl.tween(flood, 1, { at: million, dur: 2.2, ease: ease.enter });
  tl.tween(same, 1, { at: voice.on(7, 'will not'), dur: 0.5, ease: ease.enter });

  // 8 · two doubts, two responses
  tl.tween(cam, CAMERA_HOME, { at: voice.at(8), dur: 1.6, ease: ease.move });
  tl.tween(floodOp, 0, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(same, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(epiLbl, 1, { at: voice.at(8) + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(tagBlue, 1, { at: voice.on(8, 'Ignorance says'), dur: 0.5, ease: ease.enter });
  tl.tween(tagAmber, 1, { at: voice.on(8, 'Noise says'), dur: 0.5, ease: ease.enter });

  // 9 · the whole chart, and a shimmer of what comes next
  tl.tween(head, 1, { at: voice.on(9, 'telling'), dur: 0.6, ease: ease.enter });
  tl.tween(shimmer, 1, { at: voice.on(9, 'a model'), dur: 1.2, ease: ease.move });

  return {
    tl, cam, life, axes, pred, predLbl, qmark, doubt, example, noisyP, noisyLbl, cleanP, cleanLbl, zone, zoneLbl, zoneLit,
    fitReach, fitLbl, face, fitGrey, fitOp, fanP, fanLbl, resample, agree, reach, brackets, outB, axisLbl, ratio, epi, epiLbl, epiSub,
    ghosts, pinch, ticks, agreeLbl, scatterLbl, ale, aleLbl, aleSub, flood, floodOp, same, tagBlue, tagAmber, head, shimmer,
  };
}
const scene = buildScene();

/** world → screen under the camera, for the canvas layer drawn outside it */
const toScreen = (c: CameraState, x: number, y: number): [number, number] => [640 + (x - c.x) * c.k, 360 + (y - c.y) * c.k];

function drawFlood(ctx: CanvasRenderingContext2D, s: SceneState) {
  const op = s.get(scene.floodOp);
  if (op <= 0.003) return;
  const c = s.get(scene.cam);
  const n = Math.round(FLOOD.length * s.get(scene.flood));
  ctx.globalAlpha = 0.75 * op;
  ctx.fillStyle = CREAM;
  for (let i = 0; i < n; i++) {
    const [x, y] = toScreen(c, sx(FLOOD[i].x), sy(FLOOD[i].y));
    ctx.beginPath();
    ctx.arc(x, y, 1.6 * c.k, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function Render({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const life = s.get(scene.life);
  const axes = s.get(scene.axes);
  const pred = s.get(scene.pred);
  const doubt = s.get(scene.doubt);
  const noisyP = s.get(scene.noisyP);
  const cleanP = s.get(scene.cleanP);
  const zone = s.get(scene.zone);
  const zoneLit = s.get(scene.zoneLit);
  const fitReach = s.get(scene.fitReach);
  const fitGrey = s.get(scene.fitGrey);
  const fitOp = s.get(scene.fitOp);
  const fanP = s.get(scene.fanP);
  const agree = s.get(scene.agree);
  const reach = s.get(scene.reach);
  const brackets = s.get(scene.brackets);
  const ratio = s.get(scene.ratio);
  const epi = s.get(scene.epi);
  const ghosts = s.get(scene.ghosts);
  const pinch = s.get(scene.pinch);
  const ticks = s.get(scene.ticks);
  const ale = s.get(scene.ale);
  const flood = s.get(scene.flood);
  const shimmer = s.get(scene.shimmer);

  // the twelve curves, as they stand now (pinched toward imagined data, shimmering at the end)
  const curveF = (k: number) => (x: number) => {
    const base = lerp(evalCubic(FITS[k], x), evalCubic(FITS_PINCHED[k], x), pinch);
    return base + shimmer * 0.05 * Math.sin(life * 3.1 + k * 1.7 + x * 2.3);
  };
  const fanNow = Array.from({ length: N_FITS }, (_, k) => curveF(k));
  const fanMean = (x: number) => fanNow.reduce((a, f) => a + f(x), 0) / N_FITS;
  const fanSd = (x: number) => {
    const m = fanMean(x);
    return Math.sqrt(fanNow.reduce((a, f) => a + (f(x) - m) ** 2, 0) / N_FITS);
  };
  const fanMax = (x: number) => Math.max(...fanNow.map((f) => f(x)));
  const fanMin = (x: number) => Math.min(...fanNow.map((f) => f(x)));
  const drawn = Math.min(N_FITS, Math.floor(fanP + 0.001));
  const breathe = 0.5 + 0.5 * Math.sin(life * 1.6);

  // which refit is being drawn now, to flash the points it was drawn from
  const kNow = Math.floor(fanP);
  const flashU = fanP > 0 && fanP < N_FITS ? bump(fanP - kNow) : 0;

  const zoneW = (X1 - ZONE_X) * zone;
  const hatch = (life * 9) % 18;

  const inX = sx(0.7);
  const outX = sx(3.4);
  const sdIn = fanSd(0.7);
  const sdOut = fanSd(3.4);

  return (
    <>
      <CastDefs uid={UID} />
      <defs>
        <pattern id={`${UID}-hatch`} patternUnits="userSpaceOnUse" width={18} height={18} patternTransform={`rotate(45) translate(${hatch},0)`}>
          <line x1={0} y1={0} x2={0} y2={18} stroke="#8fa3c2" strokeWidth={1.4} opacity={0.22} />
        </pattern>
        <linearGradient id={`${UID}-zone`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7d8fb0" stopOpacity="0.02" />
          <stop offset="1" stopColor="#7d8fb0" stopOpacity="0.1" />
        </linearGradient>
        <clipPath id={`${UID}-clip`}>
          <rect x={X0} y={Y_TOP - 30} width={X1 - X0 + 20} height={Y_BOT - Y_TOP + 30} />
        </clipPath>
        <linearGradient id={`${UID}-plot`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fb3d6" stopOpacity="0.05" />
          <stop offset="1" stopColor="#9fb3d6" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${UID}-vignette)`} />
      <Camera {...cam}>
        {/* the plot floor and axes */}
        <g opacity={axes}>
          <rect x={X0} y={Y_TOP} width={X1 - X0} height={Y_BOT - Y_TOP} fill={`url(#${UID}-plot)`} />
          {[1, 2, 3].map((v) => (
            <line key={v} x1={sx(v)} y1={Y_TOP} x2={sx(v)} y2={Y_BOT} stroke="#8fa3c2" strokeOpacity={0.08} />
          ))}
          {[0, -2, -4].map((v) => (
            <line key={v} x1={X0} y1={sy(v)} x2={X1} y2={sy(v)} stroke="#8fa3c2" strokeOpacity={0.08} />
          ))}
          <line x1={X0} y1={Y_BOT} x2={X0 + (X1 - X0) * axes} y2={Y_BOT} stroke={DIM} strokeWidth={2} />
          <line x1={X0} y1={Y_BOT} x2={X0} y2={Y_BOT - (Y_BOT - Y_TOP) * axes} stroke={DIM} strokeWidth={2} />
          <Label x={X1 - 6} y={Y_BOT - 14} size={22} color={DIM} anchor="end" weight={500} opacity={s.get(scene.axisLbl)}>
            input x
          </Label>
          <Label x={X0 + 14} y={Y_TOP + 6} size={22} color={DIM} weight={500}>
            output y
          </Label>
        </g>

        {/* the empty zone past the data */}
        {zone > 0.003 && (
          <g>
            <rect x={X1 - zoneW} y={Y_TOP} width={zoneW} height={Y_BOT - Y_TOP} fill={`url(#${UID}-zone)`} />
            <rect x={X1 - zoneW} y={Y_TOP} width={zoneW} height={Y_BOT - Y_TOP} fill={`url(#${UID}-hatch)`} opacity={1 + zoneLit} />
            <rect x={X1 - zoneW} y={Y_TOP} width={zoneW} height={Y_BOT - Y_TOP} fill={BLUE} opacity={0.1 * zoneLit} />
            <line x1={X1 - zoneW} y1={Y_TOP} x2={X1 - zoneW} y2={Y_BOT} stroke={mix('#8fa3c2', BLUE, zoneLit)} strokeWidth={1.5} strokeDasharray="6 6" opacity={0.6} />
          </g>
        )}
        <Label x={(ZONE_X + X1) / 2} y={Y_TOP + 44} size={32} color={mix('#c3cee0', BLUE_LIT, zoneLit)} anchor="middle" opacity={s.get(scene.zoneLbl)}>
          no data
        </Label>

        {/* the noise band */}
        {ale > 0.003 && (
          <g>
            <path
              d={bandPath((x) => meanFit(x) - HALF * ale, (x) => meanFit(x) + HALF * ale, BAND_X0, BAND_X1, 40, sx, sy)}
              fill={AMBER}
              fillOpacity={0.13}
              stroke={AMBER}
              strokeWidth={2.2}
              strokeDasharray="9 7"
            />
          </g>
        )}

        {/* gaps between points and curves */}
        {ticks > 0.003 &&
          DATA.slice(0, N_NOISY).map((p, i) => {
            const m = meanFit(p.x);
            const u = stag(ticks, i, N_NOISY, 6);
            return <line key={i} x1={sx(p.x)} y1={sy(m)} x2={sx(p.x)} y2={sy(lerp(m, p.y, u))} stroke={SOFT} strokeWidth={2} opacity={0.7} />;
          })}

        {/* the fan's soft band, once it is called ignorance */}
        {epi > 0.003 && (
          <path d={bandPath(fanMin, fanMax, 2.2, reach, 36, sx, (y) => sy(Math.max(-5.4, y)))} fill={BLUE} opacity={(0.12 + 0.06 * breathe) * epi} />
        )}

        {/* the single fit */}
        {fitReach > 0.003 && fitOp > 0.003 && (
          <g opacity={fitOp} clipPath={`url(#${UID}-clip)`}>
            <path d={curvePath((x) => evalCubic(FIT_ALL, x), 0, fitReach, 80, sx, sy, Y_CLIP)} fill="none" stroke={mix('#ffffff', '#7f8aa0', fitGrey)} strokeWidth={8} opacity={0.12} strokeLinecap="round" />
            <path d={curvePath((x) => evalCubic(FIT_ALL, x), 0, fitReach, 80, sx, sy, Y_CLIP)} fill="none" stroke={mix('#ffffff', '#7f8aa0', fitGrey)} strokeWidth={3.2} strokeLinecap="round" />
          </g>
        )}

        {/* the twelve refits */}
        {fanP > 0.003 && (
          <g clipPath={`url(#${UID}-clip)`}>
            {agree > 0.003 && (
              <path d={curvePath(fanMean, 0, EDGE, 60, sx, sy)} fill="none" stroke={BLUE} strokeWidth={22} strokeLinecap="round" opacity={0.16 * agree} />
            )}
            {fanNow.map((f, k) => {
              const u = clamp01(fanP - k);
              if (u <= 0) return null;
              const xr = reach > EDGE + 0.001 ? reach : EDGE * u;
              const d = curvePath(f, 0, xr, 70, sx, (y) => sy(Math.max(-6.4, y)));
              return (
                <g key={k}>
                  <path d={d} fill="none" stroke={BLUE} strokeWidth={6} opacity={0.08 + 0.06 * epi} strokeLinecap="round" />
                  <path d={d} fill="none" stroke={mix(BLUE, BLUE_LIT, 0.25 * epi * breathe)} strokeWidth={2.2} opacity={0.92} strokeLinecap="round" />
                </g>
              );
            })}
          </g>
        )}

        {/* the data */}
        {DATA.map((p, i) => {
          const noisy = i < N_NOISY;
          const u = noisy ? stag(noisyP, i, N_NOISY, 8) : stag(cleanP, i - N_NOISY, DATA.length - N_NOISY, 5);
          if (u <= 0) return null;
          const e = ease.enter(u);
          const extra = flashU * (kNow < N_FITS ? COUNTS[kNow][i] : 0);
          const dim = flashU > 0 && kNow < N_FITS && COUNTS[kNow][i] === 0 ? 1 - 0.55 * flashU : 1;
          return <DataDot key={i} x={sx(p.x)} y={sy(p.y) - 40 * (1 - e)} r={(noisy ? 7 : 6.5) + 2.4 * extra} color={noisy ? CREAM : CLEAN} opacity={e * dim} />;
        })}

        {/* ghost data, imagined */}
        {ghosts > 0.003 &&
          GHOSTS.map((p, i) => (
            <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={7} fill="none" stroke={CREAM} strokeWidth={2.2} strokeDasharray="4 3" opacity={ghosts} />
          ))}
        <Label x={(ZONE_X + X1) / 2} y={Y_TOP + 44} size={28} color={CREAM} anchor="middle" opacity={ghosts}>
          imagine more data
        </Label>

        {/* the prediction, and its two unnamed doubts */}
        {pred > 0.003 && (
          <g>
            <Glow uid={UID} name="white" x={PRED.x} y={PRED.y} r={(54 + 8 * Math.sin(life * 2.2)) * pred} />
            {[0, 0.5].map((o) => {
              const ph = (life * 0.45 + o) % 1;
              return <circle key={o} cx={PRED.x} cy={PRED.y} r={14 + 70 * ph} fill="none" stroke="#ffffff" strokeWidth={1.6} opacity={0.35 * (1 - ph) * pred * (1 - doubt)} />;
            })}
            {doubt > 0.003 && (
              <g>
                <circle cx={PRED.x - 16 * doubt} cy={PRED.y} r={20 + 22 * doubt} fill="none" stroke={BLUE} strokeWidth={3} opacity={doubt * pred} />
                <circle cx={PRED.x + 16 * doubt} cy={PRED.y} r={20 + 22 * doubt} fill="none" stroke={AMBER} strokeWidth={3} opacity={doubt * pred} />
              </g>
            )}
            <circle cx={PRED.x} cy={PRED.y} r={10 * pred} fill="#ffffff" />
          </g>
        )}
        <Label x={PRED.x - 34} y={PRED.y - 30} size={30} anchor="end" opacity={s.get(scene.predLbl)}>
          a prediction
        </Label>
        <Label x={PRED.x + 70} y={PRED.y + 26} size={88} weight={700} color={INK} opacity={s.get(scene.qmark)}>
          ?
        </Label>
        <Label x={PRED.x + 132} y={PRED.y + 12} size={32} color={SOFT} opacity={doubt}>
          what kind of doubt?
        </Label>

        {/* names for the data */}
        <Label x={sx(0.7)} y={312} size={28} color={CREAM} anchor="middle" opacity={s.get(scene.noisyLbl)}>
          35 noisy points
        </Label>
        <Label x={sx(2.0)} y={312} size={28} color={CLEAN} anchor="middle" opacity={s.get(scene.cleanLbl)}>
          15 clean points
        </Label>
        <Label x={X1 - 4} y={44} size={22} color={DIM} anchor="end" weight={500} opacity={s.get(scene.example)}>
          a made-up example
        </Label>

        {/* one fit, no doubt shown */}
        <Label x={sx(2.05)} y={142} size={30} color={INK} anchor="middle" opacity={s.get(scene.fitLbl)}>
          one fit
        </Label>
        <Face x={sx(FAN_X_MAX)} y={sy(evalCubic(FIT_ALL, FAN_X_MAX))} u={s.get(scene.face)} />
        <Label x={sx(FAN_X_MAX) - 44} y={sy(evalCubic(FIT_ALL, FAN_X_MAX)) + 34} size={28} color={SOFT} anchor="end" opacity={s.get(scene.face)}>
          no doubt shown
        </Label>

        {/* the refit counter */}
        <Label x={sx(2.05)} y={142} size={32} color={BLUE_LIT} anchor="middle" opacity={s.get(scene.fanLbl)}>
          {`${Math.max(1, drawn)} ${drawn === 1 || drawn === 0 ? 'refit' : 'refits'}`}
        </Label>
        <g opacity={s.get(scene.resample)}>
          <Label x={180} y={420} size={26} color={SOFT}>
            resample = draw 50 points
          </Label>
          <Label x={180} y={456} size={26} color={SOFT}>
            from the data, repeats allowed
          </Label>
        </g>

        {/* two brackets, one inside the data and one past the edge */}
        {brackets > 0.003 && (
          <g opacity={brackets}>
            <Bracket x={inX} y0={sy(fanMean(0.7) + sdIn)} y1={sy(fanMean(0.7) - sdIn)} u={brackets} />
            <line x1={inX} y1={sy(fanMean(0.7) - sdIn) + 8} x2={inX} y2={292} stroke={BLUE} strokeWidth={1.5} strokeDasharray="3 4" />
            <Label x={inX} y={318} size={28} color={BLUE_LIT} anchor="middle">
              inside the data
            </Label>
          </g>
        )}
        {s.get(scene.outB) > 0.003 && (
          <g opacity={s.get(scene.outB)}>
            <Bracket x={outX} y0={sy(fanMean(3.4) + sdOut)} y1={sy(fanMean(3.4) - sdOut)} u={s.get(scene.outB)} />
            <Label x={outX + 24} y={sy(fanMean(3.4)) - 6} size={28} color={BLUE_LIT}>
              a short
            </Label>
            <Label x={outX + 24} y={sy(fanMean(3.4)) + 26} size={28} color={BLUE_LIT}>
              walk out
            </Label>
          </g>
        )}
        <g opacity={ratio}>
          <Label x={180} y={448} size={112} weight={700} color={BLUE}>
            {`${SPREAD_RATIO.toFixed(1)}×`}
          </Label>
          <Label x={186} y={492} size={32} color={BLUE_LIT}>
            wider
          </Label>
          <Label x={186} y={526} size={22} color={DIM} weight={500}>
            this example
          </Label>
        </g>

        {/* ignorance */}
        <Label x={1022} y={300} size={38} weight={700} color={BLUE} opacity={s.get(scene.epiLbl)}>
          ignorance
        </Label>
        <Label x={1024} y={334} size={24} color={BLUE_LIT} weight={500} opacity={s.get(scene.epiSub) * s.get(scene.epiLbl)}>
          epistemic
        </Label>
        <g opacity={s.get(scene.tagBlue)}>
          <Label x={1024} y={372} size={26} color={BLUE_LIT}>
            gather data,
          </Label>
          <Label x={1024} y={404} size={26} color={BLUE_LIT}>
            or abstain
          </Label>
        </g>

        {/* the crowded region, close up */}
        <Label x={150} y={312} size={26} color={BLUE_LIT} opacity={s.get(scene.agreeLbl)}>
          the curves agree
        </Label>
        <Label x={150} y={346} size={26} color={CREAM} opacity={s.get(scene.scatterLbl)}>
          the points still scatter
        </Label>

        {/* noise */}
        <Label x={150} y={318} size={38} weight={700} color={AMBER} opacity={s.get(scene.aleLbl)}>
          noise
        </Label>
        <Label x={152} y={350} size={24} color={AMBER_LIT} weight={500} opacity={s.get(scene.aleSub)}>
          aleatoric: in the world itself
        </Label>
        <Label x={152} y={388} size={26} color={AMBER_LIT} opacity={s.get(scene.tagAmber)}>
          plan for the spread
        </Label>

        {/* a million more points, same band */}
        <g opacity={s.get(scene.floodOp)}>
          <Label x={520} y={300} size={22} color={DIM} weight={500}>
            imagine
          </Label>
          <Label x={520} y={334} size={30} color={CREAM} family={ui}>
            {`+ ${Math.round(1_000_000 * flood).toLocaleString('en-US')} points`}
          </Label>
        </g>
        {s.get(scene.same) > 0.003 && (
          <g opacity={s.get(scene.same)}>
            {[1, -1].map((sgn) => {
              const y = sy(meanFit(0.7) + sgn * HALF);
              return (
                <g key={sgn}>
                  <path d={`M${sx(1.48)},${y} l14,-8 l0,16 z`} fill={AMBER} />
                  <line x1={sx(1.48)} y1={y} x2={sx(1.48) + 30} y2={y} stroke={AMBER} strokeWidth={2.5} />
                </g>
              );
            })}
            <Label x={520} y={372} size={28} color={AMBER_LIT}>
              same band
            </Label>
          </g>
        )}

        <Label x={640} y={44} size={30} color={INK} anchor="middle" opacity={s.get(scene.head)}>
          two doubts, two responses
        </Label>
      </Camera>
      <CanvasLayer state={s} draw={drawFlood} />
    </>
  );
}

/** a vertical measuring bracket with caps */
function Bracket({ x, y0, y1, u }: { x: number; y0: number; y1: number; u: number }) {
  const m = (y0 + y1) / 2;
  const a = lerp(m, y0, u);
  const b = lerp(m, y1, u);
  return (
    <g stroke={BLUE_LIT} strokeWidth={3} strokeLinecap="round">
      <line x1={x} y1={a} x2={x} y2={b} />
      <line x1={x - 12} y1={a} x2={x + 12} y2={a} />
      <line x1={x - 12} y1={b} x2={x + 12} y2={b} />
    </g>
  );
}

/** a small flat face: the fit's straight face */
function Face({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${u})`}>
      <circle r={19} fill="#0a0e1a" stroke="#ffffff" strokeWidth={2.5} />
      <circle cx={-6.5} cy={-4} r={2.6} fill="#ffffff" />
      <circle cx={6.5} cy={-4} r={2.6} fill="#ffffff" />
      <line x1={-8} y1={7} x2={8} y2={7} stroke="#ffffff" strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

export const vizScene = () => scene;

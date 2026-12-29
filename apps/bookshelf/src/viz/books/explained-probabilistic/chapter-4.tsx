// Probabilistic ML, chapter 4: one violet ellipse (q) slides onto the bigger of two glowing islands (p) by real
// gradient steps on KL(q ‖ p); hedging across both costs 1.86 against 0.42, so the small island is left out.
import { CanvasLayer, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  CHAIN,
  BURN,
  CastDefs,
  DIM,
  INK,
  ISLANDS,
  ISLAND_DRAWS,
  KL_FINAL,
  KL_TRAJ,
  KL_WIDE,
  Label,
  MAGENTA,
  MODES,
  Q_FINAL,
  RIGHT,
  SOFT,
  TRAJ,
  TROUBLE,
  TRUTH,
  Tick,
  VI_STEPS,
  WIDE_Q,
  bump,
  clamp01,
  lerp,
  lin,
  qDens,
} from './cast';
import type { Theta } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-probabilistic-4';
const QC = '#c4b5fd';
const QC_DEEP = '#8b5cf6';

// ── the plane (equal scale in x and y) and the loss chart ─────────────────
const PX0 = 70;
const PX1 = 750;
const PY0 = 80;
const PY1 = 560;
const px = lin(-3.4, 3.4, PX0, PX1);
const py = lin(2.8, -2.0, PY0, PY1);
const UNIT = 100;
const KX0 = 890;
const KX1 = 1200;
const KY0 = 440;
const KY1 = 180;
const kx = lin(0, VI_STEPS, KX0, KX1);
const ky = lin(0, 3.7, KY0, KY1);
const SD_DRAWN = 1.5; // ellipses drawn at 1.5 standard deviations

// the banana of chapter 3, shrunk to fit, and the Gaussian that fits it
const N_DOTS = 900;
const BAN = Array.from({ length: N_DOTS }, (_, i) => {
  const p = CHAIN[BURN + 1 + i * 5];
  return { x: p.x * 0.62, y: p.y * 0.62 - 0.05 };
});
const BAN_Q: Theta = (() => {
  const mx = BAN.reduce((a, p) => a + p.x, 0) / N_DOTS;
  const my = BAN.reduce((a, p) => a + p.y, 0) / N_DOTS;
  const sx = Math.sqrt(BAN.reduce((a, p) => a + (p.x - mx) ** 2, 0) / N_DOTS);
  const sy = Math.sqrt(BAN.reduce((a, p) => a + (p.y - my) ** 2, 0) / N_DOTS);
  return [mx, my, sx, sy];
})();

/** the optimiser's path at a fractional step */
function thetaAt(t: number): Theta {
  const f = Math.max(0, Math.min(VI_STEPS, t));
  const i = Math.min(VI_STEPS - 1, Math.floor(f));
  const u = f - i;
  return TRAJ[i].map((v, k) => lerp(v, TRAJ[i + 1][k], u)) as Theta;
}
function klAt(t: number): number {
  const f = Math.max(0, Math.min(VI_STEPS, t));
  const i = Math.min(VI_STEPS - 1, Math.floor(f));
  return lerp(KL_TRAJ[i], KL_TRAJ[i + 1], f - i);
}
const lerpTheta = (a: Theta, b: Theta, u: number) => a.map((v, k) => lerp(v, b[k], u)) as Theta;

// cached pictures: the islands, and where a wide q puts mass that p doesn't have
let islandImg: HTMLCanvasElement | null = null;
let wasteImg: HTMLCanvasElement | null = null;
function heatImage(f: (x: number, y: number) => number, rgb: [number, number, number], gamma: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const W = (PX1 - PX0) / 2;
  const H = (PY1 - PY0) / 2;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(W, H);
  let max = 0;
  const vals = new Float32Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = -3.4 + ((i + 0.5) / W) * 6.8;
      const y = 2.8 - ((j + 0.5) / H) * 4.8;
      const v = f(x, y);
      vals[j * W + i] = v;
      if (v > max) max = v;
    }
  for (let k = 0; k < W * H; k++) {
    const a = Math.pow(vals[k] / max, gamma);
    img.data[k * 4] = rgb[0];
    img.data[k * 4 + 1] = rgb[1];
    img.data[k * 4 + 2] = rgb[2];
    img.data[k * 4 + 3] = Math.round(255 * Math.min(1, a));
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
const waste = (x: number, y: number) => {
  const q = qDens(WIDE_Q, x, y);
  const p = Math.max(ISLANDS(x, y), 1e-9);
  return q * Math.max(0, Math.log(q / p));
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const dots = tl.channel('dots', 0);
  const sampLbl = tl.channel('sampLbl', 0);
  const banQ = tl.channel('banQ', 0);
  const varLbl = tl.channel('varLbl', 0);
  const morph = tl.channel('morph', 0);
  const dotsOp = tl.channel('dotsOp', 1);
  const heat = tl.channel('heat', 0);
  const pLbl = tl.channel('pLbl', 0);
  const leftLbl = tl.channel('leftLbl', 0);
  const rightLbl = tl.channel('rightLbl', 0);
  const q = tl.channel('q', 0);
  const qLbl = tl.channel('qLbl', 0);
  const chart = tl.channel('chart', 0);
  const klTitle = tl.channel('klTitle', 0);
  const bracket = tl.channel('bracket', 0);
  const descend = tl.channel('descend', 0);
  const elbo = tl.channel('elbo', 0);
  const iter = tl.channel('iter', 0);
  const sixty = tl.channel('sixty', 0);
  const counter = tl.channel('counter', 1);
  const loss = tl.channel('loss', 0);
  const klSub = tl.channel('klSub', 1);
  const endLbl = tl.channel('endLbl', 0);
  const done = tl.channel('done', 0);
  const noChains = tl.channel('noChains', 0);
  const noBurn = tl.channel('noBurn', 0);
  const plot = tl.channel('plot', 0);
  const ring = tl.channel('ring', 0);
  const ringLbl = tl.channel('ringLbl', 0);
  const nothing = tl.channel('nothing', 0);
  const wide = tl.channel('wide', 0);
  const bars = tl.channel('bars', 0);
  const hedgeLbl = tl.channel('hedgeLbl', 0);
  const commitLbl = tl.channel('commitLbl', 0);
  const lower = tl.channel('lower', 0);
  const curveOp = tl.channel('curveOp', 1);
  const wasteU = tl.channel('wasteU', 0);
  const snap = tl.channel('snap', 0);
  const picks = tl.channel('picks', 0);
  const narrow = tl.channel('narrow', 0);
  const buys = tl.channel('buys', 0);
  const pays = tl.channel('pays', 0);
  const bill = tl.channel('bill', 0);
  const fine = tl.channel('fine', 0);
  const pulse = tl.channel('pulse', 0);
  const gauge = tl.channel('gauge', 0);
  const needle = tl.channel('needle', 0);
  const sample = tl.channel('sample', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · sampling is honest but slow; variational fits a shape
  tl.tween(dots, 1, { at: 0, dur: 2.2, ease: ease.linear });
  tl.tween(sampLbl, 1, { at: voice.on(0, 'honest'), dur: 0.5, ease: ease.enter });
  tl.tween(banQ, 1, { at: voice.on(0, 'replace'), dur: 1.3, ease: ease.draw });
  tl.tween(varLbl, 1, { at: voice.on(0, 'shape'), dur: 0.5, ease: ease.enter });

  // 1 · the truth: two islands, 65% and 35%; the candidate: one Gaussian
  const tp = voice.on(1, 'true posterior');
  tl.tween(sampLbl, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(varLbl, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(banQ, 0, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(morph, 1, { at: tp, dur: 1.8, ease: ease.move });
  tl.tween(pLbl, 1, { at: tp, dur: 0.5, ease: ease.enter });
  tl.tween(heat, 1, { at: voice.on(1, 'two islands'), dur: 1.2, ease: ease.enter });
  tl.tween(dotsOp, 0, { at: voice.on(1, 'two islands') + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(leftLbl, 1, { at: voice.on(1, 'left'), dur: 0.5, ease: ease.enter });
  tl.tween(rightLbl, 1, { at: voice.on(1, 'thirds'), dur: 0.5, ease: ease.enter });
  tl.tween(q, 1, { at: voice.on(1, 'one ellipse'), dur: 0.8, ease: ease.pop });
  tl.tween(qLbl, 1, { at: voice.on(1, 'one ellipse'), dur: 0.5, ease: ease.enter });

  // 2 · inference as optimisation: KL down = ELBO up
  tl.tween(chart, 1, { at: voice.on(2, 'Turn'), dur: 0.8, ease: ease.enter });
  tl.tween(klTitle, 1, { at: voice.on(2, 'divergence'), dur: 0.5, ease: ease.enter });
  tl.tween(bracket, 1, { at: voice.on(2, 'divergence'), dur: 0.8, ease: ease.draw });
  tl.tween(descend, 1, { at: voice.on(2, 'descend'), dur: 0.6, ease: ease.enter });
  tl.tween(elbo, 1, { at: voice.on(2, 'evidence'), dur: 0.6, ease: ease.enter });
  tl.tween(leftLbl, 0, { at: voice.on(2, 'measure') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(rightLbl, 0, { at: voice.on(2, 'measure') - 0.2, dur: 0.4, ease: ease.move });

  // 3 · sixty real gradient steps
  tl.tween(sixty, 1, { at: voice.on(3, 'Sixty'), dur: 0.5, ease: ease.enter });
  tl.tween(bracket, 0, { at: voice.on(3, 'Sixty'), dur: 0.5, ease: ease.move });
  tl.tween(descend, 0, { at: voice.on(3, 'Sixty') - 0.4, dur: 0.35, ease: ease.move });
  tl.tween(elbo, 0, { at: voice.on(3, 'Sixty') - 0.4, dur: 0.35, ease: ease.move });
  const sl = voice.on(3, 'slide');
  tl.tween(iter, 8, { at: sl, dur: voice.after(3, 'island') - sl, ease: ease.linear });
  tl.tween(iter, VI_STEPS, { at: voice.after(3, 'island'), dur: voice.after(3, 'falls') - voice.after(3, 'island'), ease: ease.linear });
  tl.tween(endLbl, 1, { at: voice.on(3, 'falls'), dur: 0.5, ease: ease.enter });

  // 4 · converged in a blink; no chains, no burn-in, just a loss curve
  tl.tween(done, 1, { at: voice.on(4, 'converges'), dur: 0.5, ease: ease.pop });
  tl.tween(qLbl, 0, { at: voice.on(4, 'converges'), dur: 0.5, ease: ease.move });
  tl.tween(klSub, 0, { at: voice.on(4, 'converges'), dur: 0.5, ease: ease.move });
  tl.tween(noChains, 1, { at: voice.on(4, 'No chains'), dur: 0.5, ease: ease.enter });
  tl.tween(noBurn, 1, { at: voice.on(4, 'no burn'), dur: 0.5, ease: ease.enter });
  tl.tween(plot, 1, { at: voice.on(4, 'just'), dur: 0.8, ease: ease.enter });
  tl.tween(counter, 0, { at: voice.on(4, 'just') - 0.15, dur: 0.3, ease: ease.move });
  tl.tween(loss, 1, { at: voice.on(4, 'just'), dur: 0.5, ease: ease.enter });

  // 5 · the confession: the smaller island gets nothing
  const s5 = voice.at(5);
  tl.tween(noChains, 0, { at: s5, dur: 0.5, ease: ease.move });
  tl.tween(noBurn, 0, { at: s5, dur: 0.5, ease: ease.move });
  tl.tween(sixty, 0, { at: s5, dur: 0.5, ease: ease.move });
  tl.tween(pLbl, 0, { at: s5, dur: 0.4, ease: ease.move });
  tl.tween(ring, 1, { at: voice.on(5, 'smaller'), dur: 0.8, ease: ease.draw });
  tl.tween(ringLbl, 1, { at: voice.on(5, 'about a third'), dur: 0.5, ease: ease.enter });
  tl.tween(nothing, 1, { at: voice.on(5, 'assigns'), dur: 0.7, ease: ease.enter });

  // 6 · why not stretch? hedge 1.86 against commit 0.42
  tl.tween(wide, 1, { at: voice.on(6, 'stretch'), dur: 1.2, ease: ease.move });
  tl.tween(nothing, 0, { at: voice.on(6, 'stretch'), dur: 0.5, ease: ease.move });
  tl.tween(ringLbl, 0, { at: voice.on(6, 'stretch'), dur: 0.5, ease: ease.move });
  const op6 = voice.on(6, 'one point') - 0.3;
  tl.tween(curveOp, 0, { at: op6, dur: 0.4, ease: ease.move });
  tl.tween(endLbl, 0, { at: op6, dur: 0.4, ease: ease.move });
  tl.tween(done, 0, { at: op6, dur: 0.4, ease: ease.move });
  tl.tween(plot, 0, { at: op6, dur: 0.4, ease: ease.move });
  tl.tween(loss, 0, { at: op6, dur: 0.4, ease: ease.move });
  tl.tween(bars, 1, { at: op6, dur: 0.5, ease: ease.enter });
  tl.tween(hedgeLbl, 1, { at: voice.on(6, 'one point'), dur: 0.6, ease: ease.move });
  tl.tween(commitLbl, 1, { at: voice.on(6, 'zero point'), dur: 0.6, ease: ease.move });
  tl.tween(lower, 1, { at: voice.on(6, 'committing'), dur: 0.5, ease: ease.enter });

  // 7 · the direction of the divergence punishes waste: pick one mode, be narrow
  tl.tween(wasteU, 1, { at: voice.on(7, 'punishes'), dur: 1.0, ease: ease.enter });
  const pk = voice.on(7, 'pick');
  tl.tween(wasteU, 0, { at: pk, dur: 0.8, ease: ease.move });
  tl.tween(snap, 1, { at: pk, dur: 1.1, ease: ease.move });
  tl.tween(picks, 1, { at: pk, dur: 0.5, ease: ease.enter });
  tl.tween(narrow, 1, { at: voice.on(7, 'confidently'), dur: 0.5, ease: ease.enter });

  // 8 · the bill: buys speed and scale, pays in missed modes and overconfidence
  const s8 = voice.at(8);
  tl.tween(bars, 0, { at: s8, dur: 0.5, ease: ease.move });
  tl.tween(hedgeLbl, 0, { at: s8, dur: 0.5, ease: ease.move });
  tl.tween(commitLbl, 0, { at: s8, dur: 0.5, ease: ease.move });
  tl.tween(lower, 0, { at: s8, dur: 0.5, ease: ease.move });
  tl.tween(picks, 0, { at: s8, dur: 0.5, ease: ease.move });
  tl.tween(narrow, 0, { at: s8, dur: 0.5, ease: ease.move });
  tl.tween(curveOp, 1, { at: s8 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(buys, 1, { at: voice.on(8, 'buys'), dur: 0.5, ease: ease.enter });
  tl.tween(ring, 0.999, { at: voice.on(8, 'pays'), dur: 0.01, ease: ease.linear });
  tl.tween(pays, 1, { at: voice.on(8, 'pays'), dur: 0.5, ease: ease.enter });
  tl.tween(bill, 1, { at: voice.on(8, 'bill'), dur: 0.9, ease: ease.draw });

  // 9 · the loss curve looks fine; a diagnostic flags it; then sample
  const s9 = voice.on(9, 'loss');
  tl.tween(buys, 0, { at: s9, dur: 0.5, ease: ease.move });
  tl.tween(pays, 0, { at: s9, dur: 0.5, ease: ease.move });
  tl.tween(bill, 0, { at: s9, dur: 0.5, ease: ease.move });
  tl.tween(fine, 1, { at: s9, dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 6, { at: s9, dur: voice.duration - s9 - 0.9, ease: ease.linear });
  tl.tween(gauge, 1, { at: voice.on(9, 'separate'), dur: 0.6, ease: ease.enter });
  tl.tween(needle, 1, { at: voice.on(9, 'flag'), dur: 0.8, ease: ease.pop });
  tl.tween(sample, 1, { at: voice.on(9, 'turn to'), dur: 1.6, ease: ease.linear });

  return {
    tl, life, dots, sampLbl, banQ, varLbl, morph, dotsOp, heat, pLbl, leftLbl, rightLbl, q, qLbl, chart, klTitle, bracket,
    descend, elbo, iter, sixty, counter, loss, klSub, endLbl, done, noChains, noBurn, plot, ring, ringLbl, nothing, wide, bars, hedgeLbl, commitLbl,
    lower, curveOp, wasteU, snap, picks, narrow, buys, pays, bill, fine, pulse, gauge, needle, sample,
  };
}
const scene = buildScene();

function drawLayer(ctx: CanvasRenderingContext2D, s: SceneState) {
  const heat = s.get(scene.heat);
  const life = s.get(scene.life);
  if (heat > 0.003) {
    if (!islandImg) islandImg = heatImage(ISLANDS, [95, 208, 160], 0.7);
    if (islandImg) {
      ctx.globalAlpha = heat * (0.82 + 0.08 * Math.sin(life * 1.3));
      ctx.drawImage(islandImg, PX0, PY0, PX1 - PX0, PY1 - PY0);
    }
  }
  const w = s.get(scene.wasteU);
  if (w > 0.003) {
    if (!wasteImg) wasteImg = heatImage(waste, [251, 113, 133], 0.8);
    if (wasteImg) {
      ctx.globalAlpha = w * 0.9;
      ctx.drawImage(wasteImg, PX0, PY0, PX1 - PX0, PY1 - PY0);
    }
  }
  // the banana's dots, morphing into draws from the islands
  const d = s.get(scene.dots);
  const op = s.get(scene.dotsOp);
  if (d > 0.003 && op > 0.003) {
    const m = s.get(scene.morph);
    const n = Math.floor(N_DOTS * d);
    ctx.fillStyle = MAGENTA;
    for (let i = 0; i < n; i++) {
      const u = ease.move(clamp01(m * 1.4 - (i / N_DOTS) * 0.4));
      const a = BAN[i];
      const b = ISLAND_DRAWS[i];
      ctx.globalAlpha = 0.6 * op;
      ctx.beginPath();
      ctx.arc(px(lerp(a.x, b.x, u)), py(lerp(a.y, b.y, u)), 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // sampling, at the end: draws that cover both islands
  const sm = s.get(scene.sample);
  if (sm > 0.003) {
    const n = Math.floor(500 * sm);
    ctx.fillStyle = MAGENTA;
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < n; i++) {
      const p = ISLAND_DRAWS[N_DOTS - 1 - i];
      ctx.beginPath();
      ctx.arc(px(p.x), py(p.y), 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** q, drawn as a lit violet ellipse at 1.5 standard deviations */
function QShape({ th, op, dashed = false, tight = 0, uid }: { th: Theta; op: number; dashed?: boolean; tight?: number; uid: string }) {
  if (op <= 0.003) return null;
  const [mx, my, a, b] = th;
  const rx = SD_DRAWN * a * UNIT;
  const ry = SD_DRAWN * b * UNIT;
  return (
    <g opacity={op}>
      {!dashed && <ellipse cx={px(mx)} cy={py(my)} rx={rx} ry={ry} fill={`url(#${uid}-q)`} />}
      <ellipse cx={px(mx)} cy={py(my)} rx={rx} ry={ry} fill="none" stroke={QC} strokeWidth={dashed ? 3 : 3 + 2.5 * tight} strokeDasharray={dashed ? '10 8' : undefined} />
      {!dashed && <circle cx={px(mx)} cy={py(my)} r={5} fill={QC} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const q = s.get(scene.q);
  const chart = s.get(scene.chart);
  const iter = s.get(scene.iter);
  const wide = s.get(scene.wide);
  const snap = s.get(scene.snap);
  const bars = s.get(scene.bars);
  const curveOp = s.get(scene.curveOp);
  const ring = s.get(scene.ring);
  const pulse = s.get(scene.pulse);
  const gauge = s.get(scene.gauge);
  const needle = s.get(scene.needle);
  const narrow = s.get(scene.narrow);
  const plot = s.get(scene.plot);

  const th = thetaAt(iter);
  const kl = klAt(iter);
  const wideTh = lerpTheta(lerpTheta(Q_FINAL, WIDE_Q, ease.move(clamp01(wide))), Q_FINAL, snap);
  const wideOp = clamp01(wide * 3) * (snap < 0.98 ? 1 : 0);

  // the loss curve up to the current step
  const curvePts: string[] = [];
  const upto = Math.min(VI_STEPS, iter);
  for (let i = 0; i <= 120; i++) {
    const t = (upto * i) / 120;
    curvePts.push(`${kx(t).toFixed(1)},${ky(klAt(t)).toFixed(1)}`);
  }
  const small = MODES[1];
  const big = MODES[0];
  const ringPulse = ring > 0 ? 1 + 0.06 * bump(pulse % 1) : 1;

  return (
    <>
      <CastDefs uid={UID} />
      <defs>
        <radialGradient id={`${UID}-q`} cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor={QC} stopOpacity="0.32" />
          <stop offset="0.75" stopColor={QC_DEEP} stopOpacity="0.16" />
          <stop offset="1" stopColor={QC_DEEP} stopOpacity="0.05" />
        </radialGradient>
        <linearGradient id={`${UID}-plane`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2440" stopOpacity="0.5" />
          <stop offset="1" stopColor="#0d1426" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${UID}-vignette)`} />
      <rect x={PX0} y={PY0} width={PX1 - PX0} height={PY1 - PY0} rx={18} fill={`url(#${UID}-plane)`} stroke="#3a4866" strokeWidth={1.5} />
      <CanvasLayer state={s} draw={drawLayer} />

      {/* labels of the opening */}
      <Label x={PX0 + 26} y={PY0 + 48} size={30} color={MAGENTA} opacity={s.get(scene.sampLbl)}>
        sampling: honest but slow
      </Label>
      <QShape th={BAN_Q} op={s.get(scene.banQ)} uid={UID} />
      <Label x={px(BAN_Q[0])} y={py(BAN_Q[1] - SD_DRAWN * BAN_Q[3]) + 44} size={30} color={QC} anchor="middle" opacity={s.get(scene.varLbl)}>
        variational: fit a shape
      </Label>

      {/* p, the truth */}
      <g opacity={s.get(scene.pLbl)}>
        <Label x={PX0 + 26} y={PY0 + 48} size={32} weight={700} color={TRUTH}>
          p = the truth
        </Label>
        <Label x={PX0 + 28} y={PY0 + 76} size={22} color={DIM} weight={500}>
          two islands, made up
        </Label>
      </g>
      <g opacity={s.get(scene.leftLbl)}>
        <Label x={px(big.x) - 92} y={py(big.y) + 8} size={52} weight={800} color={INK} anchor="end">
          65%
        </Label>
        <Label x={px(big.x) - 92} y={py(big.y) + 38} size={24} color={SOFT} anchor="end">
          about ⅔
        </Label>
      </g>
      <Label x={px(small.x) + 80} y={py(small.y) + 18} size={52} weight={800} color={INK} opacity={s.get(scene.rightLbl)}>
        35%
      </Label>

      {/* q, the candidate, and its descent */}
      <QShape th={snap > 0.98 ? Q_FINAL : th} op={q} tight={narrow} uid={UID} />
      <Label x={px(th[0]) + SD_DRAWN * th[2] * UNIT + 14} y={py(th[1]) + 8} size={28} color={QC} opacity={s.get(scene.qLbl)}>
        q = one plain Gaussian
      </Label>
      {s.get(scene.bracket) > 0.003 && (
        <g opacity={s.get(scene.bracket)}>
          <path
            d={`M${px(0) - 20},${py(1.5) + 60} Q${px(-0.9)},${py(1.0)} ${px(big.x) + 30},${py(big.y) - 40}`}
            fill="none"
            stroke={INK}
            strokeWidth={2.5}
            strokeDasharray={`${300 * s.get(scene.bracket)} 300`}
          />
          <path
            d={`M${px(0) + 30},${py(1.5) + 70} Q${px(0.9)},${py(0.6)} ${px(small.x) - 20},${py(small.y) - 40}`}
            fill="none"
            stroke={INK}
            strokeWidth={2.5}
            strokeDasharray={`${300 * s.get(scene.bracket)} 300`}
          />
        </g>
      )}

      {/* the hedge: a wide ellipse across both islands */}
      <QShape th={wideTh} op={wideOp} dashed uid={UID} />
      <Label x={590} y={py(2.05)} size={26} color={TROUBLE} anchor="middle" opacity={s.get(scene.wasteU)}>
        mass where p has none
      </Label>
      <Label x={590} y={py(1.72)} size={26} color={TROUBLE} anchor="middle" opacity={s.get(scene.wasteU)}>
        KL(q ‖ p) punishes it
      </Label>
      <Label x={px(big.x)} y={py(big.y) + SD_DRAWN * Q_FINAL[3] * UNIT + 40} size={28} color={QC} anchor="middle" opacity={s.get(scene.picks)}>
        so q picks one island
      </Label>
      <Label x={px(big.x)} y={py(big.y) - SD_DRAWN * Q_FINAL[3] * UNIT - 22} size={28} color={QC} anchor="middle" opacity={narrow}>
        narrow = overconfident
      </Label>

      {/* the smaller island, left out */}
      {ring > 0.003 && (
        <g>
          <circle
            cx={px(small.x)}
            cy={py(small.y)}
            r={95 * ringPulse}
            fill="none"
            stroke={TROUBLE}
            strokeWidth={4}
            strokeDasharray={`${600 * clamp01(ring)} 600`}
            opacity={0.95}
          />
        </g>
      )}
      <g opacity={s.get(scene.ringLbl)}>
        <Label x={px(small.x)} y={py(small.y) + 132} size={28} color={TROUBLE} anchor="middle">
          35% of the truth is here
        </Label>
      </g>
      {s.get(scene.nothing) > 0.003 && (
        <g opacity={s.get(scene.nothing)}>
          <line x1={px(Q_FINAL[0]) + 70} y1={py(Q_FINAL[1]) + 20} x2={px(small.x) - 100} y2={py(small.y) - 10} stroke={QC} strokeWidth={3} strokeDasharray="7 6" />
          <path d={`M${px(small.x) - 100},${py(small.y) - 10} l-16,-12 l2,18 z`} fill={QC} />
          <Label x={px(small.x)} y={py(small.y) - 112} size={28} color={QC} anchor="middle">
            q gives it almost nothing
          </Label>
        </g>
      )}

      {/* the loss chart */}
      {chart > 0.003 && (
        <g opacity={chart}>
          {plot > 0.003 &&
            [1, 2, 3].map((v) => <line key={v} x1={KX0} y1={ky(v)} x2={KX1} y2={ky(v)} stroke="#8fa3c2" strokeOpacity={0.18 * plot} />)}
          {plot > 0.003 && <rect x={KX0 - 14} y={KY1 - 20} width={KX1 - KX0 + 30} height={KY0 - KY1 + 34} rx={10} fill="none" stroke="#56627a" strokeWidth={1.5} opacity={plot} />}
          <line x1={KX0} y1={KY0} x2={KX1} y2={KY0} stroke={DIM} strokeWidth={2} />
          <line x1={KX0} y1={KY0} x2={KX0} y2={KY1} stroke={DIM} strokeWidth={2} />
          <Label x={KX0 - 10} y={KY1 + 8} size={22} color={DIM} anchor="end" weight={500}>
            KL
          </Label>
          <Label x={KX1} y={KY0 + 30} size={22} color={DIM} anchor="end" weight={500} opacity={1 - s.get(scene.bars)}>
            step
          </Label>
          <Label x={KX0 - 10} y={KY0 + 7} size={20} color={DIM} anchor="end" weight={500}>
            0
          </Label>
          {curveOp > 0.003 && (
            <g opacity={curveOp}>
              <path d={`M${curvePts.join('L')}`} fill="none" stroke={QC} strokeWidth={8} opacity={0.15} />
              <path d={`M${curvePts.join('L')}`} fill="none" stroke={QC} strokeWidth={3.5} />
              <circle cx={kx(upto)} cy={ky(kl)} r={8} fill={QC} stroke="#ffffff" strokeWidth={2} />
            </g>
          )}
        </g>
      )}
      <g opacity={s.get(scene.klTitle) * chart}>
        <Label x={(KX0 + KX1) / 2} y={112} size={30} weight={700} color={INK} anchor="middle">
          KL divergence
        </Label>
        <Label x={(KX0 + KX1) / 2} y={142} size={24} color={SOFT} anchor="middle" opacity={s.get(scene.klSub)}>
          how far q is from p
        </Label>
      </g>
      {s.get(scene.descend) > 0.003 && (
        <g opacity={s.get(scene.descend)}>
          <line x1={KX0 + 30} y1={ky(3.2)} x2={KX0 + 30} y2={ky(0.6)} stroke={QC} strokeWidth={4} />
          <path d={`M${KX0 + 30},${ky(0.4)} l-11,-18 l22,0 z`} fill={QC} />
          <Label x={KX0 + 48} y={ky(1.9)} size={26} color={QC}>
            descend it
          </Label>
        </g>
      )}
      <g opacity={s.get(scene.elbo)}>
        <Label x={1060} y={ky(3.05)} size={24} color={SOFT} anchor="middle">
          ELBO: the same score, flipped
        </Label>
        <Label x={1080} y={ky(2.55)} size={32} weight={700} color={INK} anchor="middle">
          KL ↓ = ELBO ↑
        </Label>
      </g>
      <g opacity={s.get(scene.sixty)}>
        <Label x={1080} y={ky(3.05)} size={28} color={INK} anchor="middle" opacity={s.get(scene.counter)}>
          {`step ${Math.round(Math.min(VI_STEPS, iter))} of 60`}
        </Label>
        <Label x={(KX0 + KX1) / 2} y={KY0 + 62} size={22} color={DIM} anchor="middle" weight={500}>
          60 gradient steps, this example
        </Label>
      </g>
      <g opacity={s.get(scene.endLbl)}>
        <Label x={KX1} y={ky(KL_FINAL) - 64} size={24} color={SOFT} anchor="end">
          KL ends at
        </Label>
        <Label x={KX1} y={ky(KL_FINAL) - 18} size={50} weight={800} color={QC} anchor="end">
          {KL_FINAL.toFixed(2)}
        </Label>
      </g>
      {s.get(scene.done) > 0.003 && <Tick x={kx(6) + 4} y={ky(KL_FINAL) - 40} s={1.2} u={s.get(scene.done)} />}
      <g opacity={s.get(scene.noChains)}>
        <Label x={1000} y={ky(2.4)} size={28} color={SOFT} anchor="middle">
          chains
        </Label>
        <line x1={950} y1={ky(2.4) - 9} x2={1050} y2={ky(2.4) - 9} stroke={TROUBLE} strokeWidth={4} />
      </g>
      <g opacity={s.get(scene.noBurn)}>
        <Label x={1130} y={ky(2.4)} size={28} color={SOFT} anchor="middle">
          burn in
        </Label>
        <line x1={1075} y1={ky(2.4) - 9} x2={1185} y2={ky(2.4) - 9} stroke={TROUBLE} strokeWidth={4} />
      </g>
      <Label x={1080} y={ky(3.05)} size={28} color={INK} anchor="middle" opacity={s.get(scene.loss)}>
        just a loss curve
      </Label>

      {/* hedge against commit, on the same scale from zero */}
      {bars > 0.003 && (
        <g opacity={bars}>
          {[
            [KL_WIDE, 970, s.get(scene.hedgeLbl), 'hedge across both', TROUBLE],
            [KL_FINAL, 1120, s.get(scene.commitLbl), 'commit to one', QC],
          ].map(([v, x, u, name, color]) => {
            const h = (KY0 - ky(Number(v))) * Number(u);
            return (
              <g key={String(name)}>
                <rect x={Number(x) - 34} y={KY0 - h} width={68} height={h} rx={5} fill={String(color)} opacity={0.85} />
                <Label x={Number(x)} y={KY0 - h - 16} size={40} weight={800} color={String(color)} anchor="middle" opacity={clamp01(Number(u) * 2)}>
                  {Number(v).toFixed(2)}
                </Label>
                <Label x={Number(x)} y={KY0 - h - 62} size={22} color={SOFT} anchor="middle" opacity={clamp01(Number(u) * 2)}>
                  {String(name)}
                </Label>
              </g>
            );
          })}
        </g>
      )}
      <g opacity={s.get(scene.lower)}>
        <Label x={(KX0 + KX1) / 2} y={KY0 + 62} size={24} color={INK} anchor="middle">
          lower is better
        </Label>
        <Label x={(KX0 + KX1) / 2} y={KY0 + 88} size={20} color={DIM} anchor="middle" weight={500}>
          this example
        </Label>
      </g>

      {/* the bill */}
      <g opacity={s.get(scene.buys)}>
        <Label x={(KX0 + KX1) / 2} y={KY0 + 62} size={30} weight={700} color={RIGHT} anchor="middle">
          buys: speed, scale
        </Label>
      </g>
      <g opacity={s.get(scene.pays)}>
        <Label x={px(small.x) - 20} y={py(small.y) + 132} size={28} weight={700} color={TROUBLE} anchor="middle">
          pays: missed modes,
        </Label>
        <Label x={px(small.x) - 20} y={py(small.y) + 164} size={28} weight={700} color={TROUBLE} anchor="middle">
          overconfidence
        </Label>
      </g>
      {s.get(scene.bill) > 0.003 && (
        <path
          d={`M${px(small.x) + 110},${py(small.y) + 150} C 800,${py(small.y) + 150} 820,${KY0 + 52} ${KX0 - 10},${KY0 + 52}`}
          fill="none"
          stroke={SOFT}
          strokeWidth={2.5}
          strokeDasharray="3 7"
          strokeLinecap="round"
          opacity={s.get(scene.bill)}
        />
      )}

      {/* the end: looks fine, a diagnostic flags it, sample */}
      {s.get(scene.fine) > 0.003 && (
        <g opacity={s.get(scene.fine)}>
          <Tick x={KX1 - 150} y={ky(KL_FINAL) - 36} s={1} u={s.get(scene.fine)} />
          <Label x={KX1 - 124} y={ky(KL_FINAL) - 26} size={26} color={RIGHT}>
            looks fine
          </Label>
        </g>
      )}
      {gauge > 0.003 && <Gauge op={gauge} needle={needle} />}
      {s.get(scene.sample) > 0.003 && (
        <g opacity={clamp01(s.get(scene.sample) * 3)}>
          <path d={`M${KX0 - 40},${250} C 820,240 800,200 ${px(1.9)},${py(0.9)}`} fill="none" stroke={MAGENTA} strokeWidth={3} strokeDasharray="8 6" />
          <path d={`M${px(1.9)},${py(0.9)} l6,-18 l12,14 z`} fill={MAGENTA} />
          <Label x={px(0.2)} y={PY0 + 48} size={30} weight={700} color={MAGENTA} anchor="middle">
            then: sample (MCMC)
          </Label>
        </g>
      )}
    </>
  );
}

/** a diagnostic dial: green on the left, red on the right */
function Gauge({ op, needle }: { op: number; needle: number }) {
  const cx = 1045;
  const cy = 300;
  const r = 62;
  const pt = (v: number, rr: number): [number, number] => [cx + rr * Math.cos(Math.PI - v * Math.PI), cy - rr * Math.sin(Math.PI - v * Math.PI)];
  const arc = (a: number, b: number) => {
    const [x0, y0] = pt(a, r);
    const [x1, y1] = pt(b, r);
    return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`;
  };
  const v = lerp(0.2, 0.86, needle);
  const [nx, ny] = pt(v, r - 12);
  return (
    <g opacity={op}>
      <rect x={cx - 110} y={cy - 116} width={220} height={150} rx={12} fill="#0d1321" stroke="#56627a" strokeWidth={1.5} />
      <path d={arc(0, 0.6)} fill="none" stroke={RIGHT} strokeWidth={14} opacity={0.8} />
      <path d={arc(0.62, 1)} fill="none" stroke={TROUBLE} strokeWidth={14} opacity={0.9} />
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#ffffff" strokeWidth={4.5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={7} fill="#ffffff" />
      <Label x={cx} y={cy - 80} size={24} color={INK} anchor="middle">
        diagnostic
      </Label>
      <Label x={cx + 76} y={cy + 24} size={22} color={TROUBLE} anchor="middle" opacity={needle}>
        poor fit
      </Label>
    </g>
  );
}

export const vizScene = () => scene;

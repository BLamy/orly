// Probabilistic ML, chapter 3: a magenta walker on a dark plane follows the Metropolis rule; its burn-in is thrown away,
// its visits paint the hidden banana, and the pile of x-votes on the right lands on the true curve.
import { contours, geoPath, geoTransform } from 'd3';
import { CanvasLayer, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  ACC_RATE,
  BANANA,
  BURN,
  CHAIN,
  CLEAN,
  CastDefs,
  Cross,
  DIM,
  INK,
  Label,
  MAGENTA,
  N_STEPS,
  RIGHT,
  SOFT,
  TROUBLE,
  TRUTH,
  Tick,
  VIOLET,
  Walker,
  bump,
  clamp01,
  fmt,
  lerp,
  lin,
  mix,
  runChain,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-probabilistic-3';

// ── the plane and the right-hand panel ─────────────────────────────────────
const PX0 = 70;
const PX1 = 800;
const PY0 = 80;
const PY1 = 560;
const px = lin(-4.2, 4.2, PX0, PX1);
const py = lin(3.4, -2.6, PY0, PY1);
const inPlane = (x: number, y: number) => x > -4.2 && x < 4.2 && y > -2.6 && y < 3.4;

// histogram of x: 24 bins from -4.8 to 4.8, counted after burn-in
const N_BINS = 24;
const B0 = -4.8;
const B1 = 4.8;
const BW = (B1 - B0) / N_BINS;
const HX0 = 900;
const HX1 = 1210;
const HBASE = 500;
const hx = lin(B0, B1, HX0, HX1);
const H_SCALE = 2300; // px per unit of fraction-of-visits
const binOf = (x: number) => Math.floor((x - B0) / BW);
/** cumulative counts per bin, at every 50 steps */
const CUM: number[][] = (() => {
  const out: number[][] = [];
  const c = new Array<number>(N_BINS).fill(0);
  for (let t = 0; t <= N_STEPS; t++) {
    if (t > BURN) {
      const b = binOf(CHAIN[t].x);
      if (b >= 0 && b < N_BINS) c[b]++;
    }
    if (t % 50 === 0) out.push([...c]);
  }
  return out;
})();
function histAt(t: number): number[] {
  const f = Math.max(0, Math.min(N_STEPS, t)) / 50;
  const i = Math.min(CUM.length - 2, Math.floor(f));
  const u = f - i;
  return CUM[i].map((v, b) => lerp(v, CUM[i + 1][b], u));
}
/** the true marginal of x: a normal with standard deviation 2, as a fraction of visits per bin */
const trueFrac = (x: number) => (BW * Math.exp((-x * x) / 8)) / (2 * Math.sqrt(2 * Math.PI));

// positions along the chain, between whole steps
function chainAt(t: number): [number, number] {
  const f = Math.max(0, Math.min(N_STEPS, t));
  const i = Math.min(N_STEPS - 1, Math.floor(f));
  const u = ease.move(f - i);
  return [lerp(CHAIN[i].x, CHAIN[i + 1].x, u), lerp(CHAIN[i].y, CHAIN[i + 1].y, u)];
}

// the three steps that explain the rule (this run's own steps)
const S_UP = 13; // uphill, accepted
const S_DOWN_OK = 27; // downhill, accepted with chance 0.74
const S_DOWN_NO = 28; // downhill, chance 0.08, rejected

// the landscape's true contours, revealed late
const CG_X = 84;
const CG_Y = 60;
const CONTOURS: string[] = (() => {
  const vals: number[] = [];
  for (let j = 0; j < CG_Y; j++)
    for (let i = 0; i < CG_X; i++) {
      const x = -4.2 + (8.4 * i) / (CG_X - 1);
      const y = 3.4 - (6 * j) / (CG_Y - 1);
      vals.push(BANANA(x, y));
    }
  const gen = contours().size([CG_X, CG_Y]).thresholds([0.08, 0.3, 0.6, 0.88]);
  const proj = geoTransform({
    point(x: number, y: number) {
      this.stream.point(PX0 + ((x - 0.5) / (CG_X - 1)) * (PX1 - PX0), PY0 + ((y - 0.5) / (CG_Y - 1)) * (PY1 - PY0));
    },
  });
  const path = geoPath(proj);
  return gen(vals).map((c) => path(c) ?? '');
})();

// the probe readings of line 0
const PROBES: [number, number][] = [
  [-2.8, -1.6],
  [0.2, -1.1],
  [2.4, 2.6],
  [-1.4, 0.0],
];

// hops too small and too large, from where the walker stands at the end
const END: [number, number] = [CHAIN[N_STEPS].x, CHAIN[N_STEPS].y];
const TINY = runChain(41, END, 0.12, 6000);
const HUGE = runChain(43, END, 4, 6000);
const accOf = (c: typeof TINY) => c.slice(1).filter((p) => p.ok).length / (c.length - 1);
const ACC_TINY = accOf(TINY);
const ACC_HUGE = accOf(HUGE);

// three chains from three corners, and their histograms
const STARTS: [number, number][] = [
  [-3, 3],
  [3, 3],
  [0, -2],
];
const CH_COLORS = [MAGENTA, VIOLET, CLEAN];
const CHAINS3 = STARTS.map((s, i) => runChain(60 + i, s, 0.9, 2500));
const HIST3: number[][] = CHAINS3.map((c) => {
  const h = new Array<number>(N_BINS).fill(0);
  let n = 0;
  for (let t = 300; t < c.length; t++) {
    const b = binOf(c[t].x);
    if (b >= 0 && b < N_BINS) h[b]++;
    n++;
  }
  return h.map((v) => v / n);
});

// dust: the burn-in trail breaking up
const DUST = Array.from({ length: 250 }, (_, i) => {
  const p = CHAIN[i * 4];
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const r = a - Math.floor(a);
  return { x: p.x, y: p.y, dx: (r - 0.5) * 60, dy: 30 + r * 70 };
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const plane = tl.channel('plane', 0);
  const noFormula = tl.channel('noFormula', 0);
  const probe = tl.channel('probe', 0);
  const probeOp = tl.channel('probeOp', 1);
  const easy = tl.channel('easy', 0);
  const unknown = tl.channel('unknown', 0);
  const mcmc = tl.channel('mcmc', 0);
  const rule = tl.channel('rule', 0);
  const walker = tl.channel('walker', 0);
  const t = tl.channel('t', 0);
  const panel = tl.channel('panel', 0);
  const gStep = tl.channel('gStep', S_UP);
  const gU = tl.channel('gU', 0);
  const verdict = tl.channel('verdict', 0);
  const chance = tl.channel('chance', 0);
  const spin = tl.channel('spin', 0);
  const mark = tl.channel('mark', 0);
  const counter = tl.channel('counter', 0);
  const burnTrail = tl.channel('burnTrail', 0);
  const burnLbl = tl.channel('burnLbl', 0);
  const dust = tl.channel('dust', 0);
  const thrown = tl.channel('thrown', 0);
  const mixing = tl.channel('mixing', 0);
  const hist = tl.channel('hist', 0);
  const vote = tl.channel('vote', 0);
  const steps = tl.channel('steps', 0);
  const acc = tl.channel('acc', 0);
  const truth = tl.channel('truth', 0);
  const heat = tl.channel('heat', 0);
  const contour = tl.channel('contour', 0);
  const timeLbl = tl.channel('timeLbl', 0);
  const dial = tl.channel('dial', 0);
  const needle = tl.channel('needle', ACC_RATE);
  const tiny = tl.channel('tiny', 0);
  const huge = tl.channel('huge', 0);
  const zone = tl.channel('zone', 0);
  const run45 = tl.channel('run45', 0);
  const farther = tl.channel('farther', 0);
  const lone = tl.channel('lone', 0);
  const basin = tl.channel('basin', 0);
  const three = tl.channel('three', 0);
  const agree = tl.channel('agree', 0);
  const bells = tl.channel('bells', 0);
  const sameLbl = tl.channel('sameLbl', 0);
  const fooled = tl.channel('fooled', 0);
  const spread = tl.channel('spread', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · a posterior with no formula: any one point is easy, the whole shape is not
  tl.tween(plane, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(noFormula, 1, { at: voice.on(0, 'posterior'), dur: 0.5, ease: ease.enter });
  tl.tween(probe, PROBES.length, { at: voice.on(0, 'compute'), dur: voice.after(0, 'is') - voice.on(0, 'compute') + 0.2, ease: ease.linear });
  tl.tween(easy, 1, { at: voice.on(0, 'compute'), dur: 0.5, ease: ease.enter });
  tl.tween(unknown, 1, { at: voice.on(0, 'not the shape'), dur: 0.6, ease: ease.enter });

  // 1 · MCMC: a walker and a rule
  tl.tween(noFormula, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(mcmc, 1, { at: voice.on(1, 'Markov'), dur: 0.6, ease: ease.enter });
  tl.tween(easy, 0, { at: voice.on(1, 'release') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(unknown, 0, { at: voice.on(1, 'release') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(probeOp, 0, { at: voice.on(1, 'release') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(walker, 1, { at: voice.on(1, 'release'), dur: 0.7, ease: ease.enter });
  tl.tween(t, 12, { at: voice.on(1, 'wander'), dur: 1.9, ease: ease.linear });
  tl.tween(rule, 1, { at: voice.on(1, 'rule'), dur: 0.5, ease: ease.enter });

  // 2 · the Metropolis rule, on this run's own steps
  tl.tween(mcmc, 0, { at: voice.on(2, 'Metropolis'), dur: 0.5, ease: ease.move });
  tl.tween(rule, 0, { at: voice.on(2, 'Metropolis'), dur: 0.5, ease: ease.move });
  tl.tween(panel, 1, { at: voice.on(2, 'Metropolis'), dur: 0.6, ease: ease.enter });
  tl.tween(gU, 1, { at: voice.on(2, 'propose'), dur: 0.5, ease: ease.enter });
  tl.tween(verdict, 1, { at: voice.on(2, 'Uphill'), dur: 0.4, ease: ease.enter });
  tl.tween(mark, 1, { at: voice.on(2, 'always'), dur: 0.4, ease: ease.enter });
  tl.tween(t, 13, { at: voice.on(2, 'accept') + 0.1, dur: 0.5, ease: ease.linear });
  tl.tween(gU, 0, { at: voice.on(2, 'accept') + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(mark, 0, { at: voice.after(2, 'accept') + 0.1, dur: 0.3, ease: ease.move });
  tl.tween(verdict, 0, { at: voice.after(2, 'accept') + 0.1, dur: 0.3, ease: ease.move });
  tl.tween(t, 26, { at: voice.after(2, 'accept') + 0.15, dur: 0.75, ease: ease.linear });
  const down = voice.on(2, 'Downhill');
  tl.set(gStep, S_DOWN_OK, down - 0.05);
  tl.tween(gU, 1, { at: down, dur: 0.4, ease: ease.enter });
  tl.tween(verdict, 2, { at: down, dur: 0.01, ease: ease.linear });
  tl.tween(chance, 1, { at: voice.on(2, 'accept#2'), dur: 0.5, ease: ease.enter });
  tl.tween(spin, 1, { at: voice.on(2, 'equal'), dur: 1.0, ease: ease.move });
  tl.tween(mark, 1, { at: voice.on(2, 'plausibilities'), dur: 0.4, ease: ease.enter });
  tl.tween(t, 27, { at: voice.on(2, 'plausibilities') + 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(gU, 0, { at: voice.on(2, 'plausibilities') + 0.3, dur: 0.3, ease: ease.move });
  const oth = voice.on(2, 'Otherwise');
  tl.tween(mark, 0, { at: oth - 0.4, dur: 0.3, ease: ease.move });
  tl.tween(spin, 0, { at: oth - 0.4, dur: 0.01, ease: ease.linear });
  tl.set(gStep, S_DOWN_NO, oth - 0.1);
  tl.tween(gU, 1, { at: oth - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(verdict, 3, { at: oth, dur: 0.01, ease: ease.linear });
  tl.tween(spin, 1, { at: oth, dur: 0.4, ease: ease.move });
  tl.tween(mark, 1, { at: voice.on(2, 'stay'), dur: 0.4, ease: ease.enter });
  tl.set(t, 28, voice.after(2, 'put'));
  tl.tween(gU, 0, { at: voice.after(2, 'put') + 0.2, dur: 0.4, ease: ease.move });

  // 3 · the first thousand steps: burn-in, thrown away
  const s3 = voice.on(3, 'first');
  tl.tween(panel, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(mark, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(chance, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(verdict, 0, { at: voice.at(3), dur: 0.01, ease: ease.linear });
  tl.tween(counter, 1, { at: s3, dur: 0.5, ease: ease.enter });
  tl.tween(burnTrail, 1, { at: s3, dur: 0.4, ease: ease.enter });
  tl.tween(t, BURN, { at: s3, dur: voice.after(3, 'home') - s3, ease: ease.linear });
  tl.tween(burnLbl, 1, { at: voice.on(3, 'burn in'), dur: 0.5, ease: ease.enter });
  const thr = voice.on(3, 'Throw');
  tl.tween(dust, 1, { at: thr, dur: 1.4, ease: ease.enter });
  tl.tween(thrown, 1, { at: thr, dur: 0.5, ease: ease.pop });
  tl.tween(burnLbl, 0, { at: voice.at(4) + 0.6, dur: 0.5, ease: ease.move });

  // 4 · mixing; every step a vote
  const mx = voice.on(4, 'mixes');
  tl.tween(thrown, 0, { at: mx, dur: 0.5, ease: ease.move });
  tl.tween(mixing, 1, { at: mx, dur: 0.5, ease: ease.enter });
  tl.tween(t, 4500, { at: mx, dur: voice.after(4, 'right') - mx + 0.3, ease: ease.linear });
  tl.tween(hist, 1, { at: voice.on(4, 'Every'), dur: 0.6, ease: ease.enter });
  tl.tween(vote, 1, { at: voice.on(4, 'vote'), dur: 0.5, ease: ease.enter });

  // 5 · six thousand steps, 45% accepted, the pile matches the truth
  tl.tween(t, N_STEPS, { at: voice.after(4, 'right') + 0.3, dur: voice.after(5, 'Six thousand') - voice.after(4, 'right') - 0.3, ease: ease.linear });
  tl.tween(mixing, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(counter, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  tl.tween(vote, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  tl.tween(steps, 1, { at: voice.on(5, 'Six'), dur: 0.5, ease: ease.enter });
  tl.tween(acc, 1, { at: voice.on(5, 'forty'), dur: 0.5, ease: ease.pop });
  tl.tween(truth, 1, { at: voice.on(5, 'matches'), dur: 1.2, ease: ease.draw });

  // 6 · time spent becomes probability
  tl.tween(heat, 1, { at: voice.on(6, 'visits'), dur: 1.6, ease: ease.move });
  tl.tween(contour, 1, { at: voice.on(6, 'proportion'), dur: 1.4, ease: ease.draw });
  tl.tween(timeLbl, 1, { at: voice.on(6, 'Time'), dur: 0.6, ease: ease.enter });

  // 7 · hop size: crawl, reject, a quarter, and our 45%
  const s7 = voice.at(7);
  tl.tween(steps, 0, { at: s7, dur: 0.4, ease: ease.move });
  tl.tween(acc, 0, { at: s7, dur: 0.4, ease: ease.move });
  tl.tween(hist, 0, { at: s7, dur: 0.5, ease: ease.move });
  tl.tween(truth, 0, { at: s7, dur: 0.5, ease: ease.move });
  tl.tween(timeLbl, 0, { at: s7, dur: 0.5, ease: ease.move });
  tl.tween(dial, 1, { at: s7, dur: 0.6, ease: ease.enter });
  tl.tween(needle, ACC_TINY, { at: s7, dur: 0.01, ease: ease.linear });
  tl.tween(tiny, 1, { at: voice.on(7, 'small'), dur: 2.3, ease: ease.linear });
  const lg = voice.on(7, 'too large');
  tl.tween(needle, ACC_HUGE, { at: lg, dur: 0.8, ease: ease.move });
  tl.tween(huge, 1, { at: lg, dur: 2.4, ease: ease.linear });
  tl.tween(tiny, 2, { at: lg, dur: 0.5, ease: ease.move });
  tl.tween(zone, 1, { at: voice.on(7, 'rule of thumb'), dur: 0.6, ease: ease.enter });
  tl.tween(huge, 2, { at: voice.on(7, 'usual'), dur: 0.5, ease: ease.move });
  tl.tween(needle, ACC_RATE, { at: voice.on(7, 'forty'), dur: 0.8, ease: ease.move });
  tl.tween(run45, 1, { at: voice.on(7, 'forty'), dur: 0.5, ease: ease.enter });
  tl.tween(farther, 1, { at: voice.on(7, 'hop farther'), dur: 0.6, ease: ease.enter });

  // 8 · one chain can lie; several chains must agree
  const s8 = voice.at(8);
  tl.tween(dial, 0, { at: s8, dur: 0.5, ease: ease.move });
  tl.tween(lone, 1, { at: s8, dur: 0.6, ease: ease.enter });
  tl.tween(basin, 1, { at: voice.on(8, 'only one basin') - 0.2, dur: 0.6, ease: ease.enter });
  const pr = voice.on(8, 'several');
  tl.tween(lone, 0, { at: pr - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(basin, 0, { at: pr - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(three, 1, { at: pr, dur: 2.4, ease: ease.linear });
  tl.tween(agree, 1, { at: voice.on(8, 'demand'), dur: 0.9, ease: ease.move });

  // 9 · agreement is not proof: same centre, different spread
  tl.tween(bells, 1, { at: voice.on(9, 'Agreement'), dur: 1.0, ease: ease.move });
  tl.tween(sameLbl, 1, { at: voice.on(9, 'share'), dur: 0.5, ease: ease.enter });
  tl.tween(fooled, 1, { at: voice.on(9, 'usual check'), dur: 0.6, ease: ease.enter });
  tl.tween(spread, 1, { at: voice.on(9, 'Newer'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, plane, noFormula, probe, probeOp, easy, unknown, mcmc, rule, walker, t, panel, gStep, gU, verdict, chance, spin,
    mark, counter, burnTrail, burnLbl, dust, thrown, mixing, hist, vote, steps, acc, truth, heat, contour, timeLbl, dial,
    needle, tiny, huge, zone, run45, farther, lone, basin, three, agree, bells, sameLbl, fooled, spread,
  };
}
const scene = buildScene();

// ── canvas: the plane's texture, the burn-in trail and its dust, the visits ─
function drawPlane(ctx: CanvasRenderingContext2D, s: SceneState) {
  const plane = s.get(scene.plane);
  const life = s.get(scene.life);
  if (plane <= 0.003) return;
  // lattice
  ctx.fillStyle = '#9fb3d6';
  for (let j = 0; j <= 16; j++)
    for (let i = 0; i <= 24; i++) {
      const x = PX0 + ((PX1 - PX0) * i) / 24;
      const y = PY0 + ((PY1 - PY0) * j) / 16;
      ctx.globalAlpha = plane * (0.13 + 0.06 * Math.sin(life * 0.9 + i * 0.7 + j * 1.3));
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  const t = s.get(scene.t);
  // burn-in trail, then its dust
  const bt = s.get(scene.burnTrail);
  const dust = s.get(scene.dust);
  if (bt > 0.003 && dust < 1) {
    const upto = Math.min(BURN, Math.floor(t));
    if (dust <= 0.001) {
      ctx.globalAlpha = 0.55 * bt;
      ctx.strokeStyle = TROUBLE;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= upto; i += 2) {
        const p = CHAIN[i];
        if (!inPlane(p.x, p.y)) {
          started = false;
          continue;
        }
        if (!started) ctx.moveTo(px(p.x), py(p.y));
        else ctx.lineTo(px(p.x), py(p.y));
        started = true;
      }
      ctx.stroke();
      // the trip home, brighter
      ctx.globalAlpha = 0.95 * bt;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= Math.min(upto, 30); i++) {
        const p = CHAIN[i];
        if (i === 0) ctx.moveTo(px(p.x), py(p.y));
        else ctx.lineTo(px(p.x), py(p.y));
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = TROUBLE;
      for (const d of DUST) {
        if (!inPlane(d.x, d.y)) continue;
        ctx.globalAlpha = 0.8 * (1 - dust);
        ctx.beginPath();
        ctx.arc(px(d.x) + d.dx * dust, py(d.y) + d.dy * dust, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // visits after burn-in
  if (t > BURN) {
    const heat = s.get(scene.heat);
    const upto = Math.min(N_STEPS, Math.floor(t));
    ctx.fillStyle = mix(MAGENTA, '#ff9fd2', heat * 0.5);
    ctx.globalAlpha = 0.16 + 0.12 * heat;
    const r = 2 + 1.4 * heat;
    for (let i = BURN + 1; i <= upto; i++) {
      const p = CHAIN[i];
      if (!inPlane(p.x, p.y)) continue;
      ctx.beginPath();
      ctx.arc(px(p.x), py(p.y), r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const plane = s.get(scene.plane);
  const t = s.get(scene.t);
  const walker = s.get(scene.walker);
  const probe = s.get(scene.probe);
  const probeOp = s.get(scene.probeOp);
  const panel = s.get(scene.panel);
  const gStep = Math.round(s.get(scene.gStep));
  const gU = s.get(scene.gU);
  const verdict = Math.round(s.get(scene.verdict));
  const chance = s.get(scene.chance);
  const spin = s.get(scene.spin);
  const mark = s.get(scene.mark);
  const hist = s.get(scene.hist);
  const truth = s.get(scene.truth);
  const heat = s.get(scene.heat);
  const contour = s.get(scene.contour);
  const dial = s.get(scene.dial);
  const needle = s.get(scene.needle);
  const tiny = s.get(scene.tiny);
  const huge = s.get(scene.huge);
  const lone = s.get(scene.lone);
  const basin = s.get(scene.basin);
  const three = s.get(scene.three);
  const agree = s.get(scene.agree);
  const bells = s.get(scene.bells);

  const [wx, wy] = chainAt(t);
  const showWalker = walker > 0.003;
  const ti = Math.floor(t);

  // the walker's short fading trail
  const trail: { x1: number; y1: number; x2: number; y2: number; o: number }[] = [];
  if (showWalker && t > 0.5) {
    const n = 26;
    let prev: [number, number] = [wx, wy];
    for (let k = 1; k <= n; k++) {
      const i = ti - k + 1;
      if (i < 0) break;
      const p: [number, number] = [CHAIN[i].x, CHAIN[i].y];
      if (inPlane(p[0], p[1]) && inPlane(prev[0], prev[1])) trail.push({ x1: px(prev[0]), y1: py(prev[1]), x2: px(p[0]), y2: py(p[1]), o: 1 - k / n });
      prev = p;
    }
  }

  // rule panel numbers
  const g = CHAIN[gStep];
  const from = CHAIN[gStep - 1];
  const pOld = BANANA(from.x, from.y);
  const pNew = BANANA(g.px, g.py);
  const counts = histAt(t);
  const total = Math.max(1, Math.max(0, Math.min(N_STEPS, t) - BURN));

  // a vote in flight: every 50 steps one block flies from the walker to its bin
  const flights: { x: number; y: number }[] = [];
  if (hist > 0.5 && t > BURN + 50 && t < N_STEPS) {
    const te = Math.floor(t / 50) * 50;
    const u = (t - te) / 50;
    const p = CHAIN[te];
    const b = binOf(p.x);
    if (b >= 0 && b < N_BINS) {
      const tx = hx(B0 + (b + 0.5) * BW);
      const ty = HBASE - (counts[b] / total) * H_SCALE - 8;
      flights.push({ x: lerp(px(p.x), tx, ease.move(u)), y: lerp(py(p.y), ty, ease.move(u)) - 80 * bump(u) });
    }
  }

  const breathe = 0.5 + 0.5 * Math.sin(life * 1.5);

  return (
    <>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-plane`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2440" stopOpacity="0.55" />
          <stop offset="1" stopColor="#0d1426" stopOpacity="0.25" />
        </linearGradient>
        <clipPath id={`${UID}-clip`}>
          <rect x={PX0} y={PY0} width={PX1 - PX0} height={PY1 - PY0} rx={18} />
        </clipPath>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${UID}-vignette)`} />

      {/* the plane */}
      <g opacity={plane}>
        <rect x={PX0} y={PY0} width={PX1 - PX0} height={PY1 - PY0} rx={18} fill={`url(#${UID}-plane)`} stroke="#3a4866" strokeWidth={1.5} />
      </g>
      <CanvasLayer state={s} draw={drawPlane} />

      {/* the true landscape, once the visits have shown it */}
      {contour > 0.003 && (
        <g clipPath={`url(#${UID}-clip)`}>
          {CONTOURS.map((d, i) => (
            <path key={i} d={d} fill={TRUTH} fillOpacity={0.035 * contour} stroke={TRUTH} strokeWidth={1.6} strokeOpacity={0.75 * contour} strokeDasharray={`${1400 * contour} 1400`} />
          ))}
        </g>
      )}
      <Label x={PX1 - 14} y={PY1 - 16} size={22} color={DIM} anchor="end" weight={500} opacity={plane}>
        x
      </Label>
      <Label x={PX0 + 16} y={PY0 + 32} size={22} color={DIM} weight={500} opacity={plane}>
        y
      </Label>

      {/* probes: plausibility at single points */}
      {probe > 0.003 &&
        PROBES.map(([x, y], i) => {
          const u = clamp01(probe - i);
          if (u <= 0) return null;
          const p = BANANA(x, y);
          const h = 160 * p * ease.enter(u);
          return (
            <g key={i} opacity={probeOp}>
              <ellipse cx={px(x)} cy={py(y)} rx={20} ry={7} fill="none" stroke={TRUTH} strokeWidth={2} opacity={0.8} />
              <line x1={px(x)} y1={py(y)} x2={px(x)} y2={py(y) - h} stroke={TRUTH} strokeWidth={5} strokeLinecap="round" />
              <circle cx={px(x)} cy={py(y) - h} r={6} fill={TRUTH} />
            </g>
          );
        })}
      {probe > 0.003 && probe < PROBES.length && (
        <circle cx={px(PROBES[Math.min(PROBES.length - 1, Math.floor(probe))][0])} cy={py(PROBES[Math.min(PROBES.length - 1, Math.floor(probe))][1]) - 40 * (1 - (probe % 1))} r={8} fill="#ffffff" opacity={probeOp} />
      )}
      <Label x={435} y={140} size={34} weight={700} color={INK} anchor="middle" opacity={s.get(scene.noFormula)}>
        a posterior with no formula
      </Label>
      <Label x={px(-1.4) + 28} y={py(0) - 60} size={26} color={TRUTH} opacity={s.get(scene.easy)}>
        any one point: easy
      </Label>
      <Label x={px(0)} y={py(1.4)} size={30} color={SOFT} anchor="middle" opacity={s.get(scene.unknown)}>
        the whole shape: unknown
      </Label>

      {/* MCMC */}
      <g opacity={s.get(scene.mcmc)}>
        <Label x={PX0 + 30} y={140} size={46} weight={800} color={INK}>
          MCMC
        </Label>
        <Label x={PX0 + 32} y={176} size={26} color={SOFT}>
          Markov chain Monte Carlo
        </Label>
      </g>
      <Label x={PX0 + 32} y={214} size={28} color={MAGENTA} opacity={s.get(scene.rule)}>
        a walker + a rule
      </Label>

      {/* the ghost proposal */}
      {gU > 0.003 && (
        <g opacity={gU}>
          <line x1={px(from.x)} y1={py(from.y)} x2={px(g.px)} y2={py(g.py)} stroke="#ffffff" strokeWidth={2} strokeDasharray="5 5" opacity={0.7} />
          <circle cx={px(g.px)} cy={py(g.py)} r={10} fill="none" stroke="#ffffff" strokeWidth={2.5} strokeDasharray="4 3" />
          {verdict === 3 && mark > 0.003 && <Cross x={px(g.px)} y={py(g.py)} s={0.8} u={mark} />}
        </g>
      )}

      {/* the walker and its trail */}
      {trail.map((sgm, i) => (
        <line key={i} x1={sgm.x1} y1={sgm.y1} x2={sgm.x2} y2={sgm.y2} stroke={MAGENTA} strokeWidth={3} strokeLinecap="round" opacity={0.85 * sgm.o * walker} />
      ))}
      {showWalker && (tiny <= 0.003 || tiny >= 2) && (huge <= 0.003 || huge >= 2) && (
        <Walker uid={UID} x={px(wx)} y={py(wy) - 60 * (1 - ease.enter(walker))} r={10} opacity={walker} />
      )}

      {/* the rule panel */}
      {panel > 0.003 && verdict > 0 && (
        <g opacity={panel}>
          <Label x={1055} y={130} size={30} weight={700} color={INK} anchor="middle">
            Metropolis rule
          </Label>
          {[
            ['here', pOld, 960],
            ['proposed', pNew, 1150],
          ].map(([name, p, x]) => (
            <g key={String(name)}>
              <rect x={Number(x) - 28} y={310 - 140 * Number(p) * gU - 0.01} width={56} height={140 * Number(p) * gU} rx={6} fill={TRUTH} opacity={name === 'here' ? 0.6 : 0.95} />
              <Label x={Number(x)} y={340} size={24} color={SOFT} anchor="middle">
                {String(name)}
              </Label>
            </g>
          ))}
          <line x1={910} y1={310} x2={1200} y2={310} stroke={DIM} strokeWidth={2} />
          <Label x={1055} y={162} size={22} color={DIM} anchor="middle" weight={500}>
            plausibility
          </Label>
          <Label x={1055} y={462} size={27} color={verdict === 1 ? RIGHT : verdict === 2 ? INK : TROUBLE} anchor="middle">
            {verdict === 1 ? 'uphill: always accept' : verdict === 2 ? 'downhill: accept with' : 'otherwise: stay put'}
          </Label>
          {verdict === 2 && (
            <Label x={1055} y={494} size={27} color={INK} anchor="middle">
              chance new ÷ old
            </Label>
          )}
          {verdict === 1 && <Tick x={1055} y={240} s={1.4} u={mark} />}
          {verdict >= 2 && chance > 0.003 && (
            <g>
              <rect x={910} y={396} width={290} height={18} rx={5} fill={TROUBLE} opacity={0.55} />
              <rect x={910} y={396} width={290 * g.ratio} height={18} rx={5} fill={RIGHT} />
              <Label x={910} y={386} size={22} color={SOFT}>
                {`new ÷ old = ${g.ratio.toFixed(2)}`}
              </Label>
              <Label x={1200} y={386} size={22} color={DIM} anchor="end" weight={500}>
                this run
              </Label>
              {spin > 0.003 && (
                <g transform={`translate(${910 + 290 * lerp(0.98, g.u, ease.move(spin)) + 18 * Math.sin(spin * 18) * (1 - spin)},0)`}>
                  <path d="M0,392 l-8,-12 l16,0 z" fill="#ffffff" />
                  <line x1={0} y1={392} x2={0} y2={418} stroke="#ffffff" strokeWidth={3} />
                </g>
              )}
              {mark > 0.003 && (verdict === 2 ? <Tick x={1055} y={240} s={1.2} u={mark} /> : <Cross x={1055} y={240} s={1.1} u={mark} />)}
            </g>
          )}
        </g>
      )}

      {/* burn-in */}
      <g opacity={s.get(scene.counter)}>
        <Label x={1055} y={130} size={30} color={SOFT} anchor="middle">
          step
        </Label>
        <Label x={1055} y={200} size={72} weight={700} color={INK} anchor="middle" family="ui-monospace, SFMono-Regular, Menlo, monospace">
          {fmt(Math.min(t, N_STEPS))}
        </Label>
      </g>
      <Label x={px(-2.5) + 26} y={py(2.2) - 24} size={28} color={TROUBLE} opacity={s.get(scene.burnLbl)}>
        burn in = the trip home
      </Label>
      {s.get(scene.thrown) > 0.003 && (
        <g opacity={s.get(scene.thrown)}>
          <Cross x={px(-2.2)} y={py(1.2)} s={2.2} u={s.get(scene.thrown)} />
          <Label x={1055} y={280} size={28} color={TROUBLE} anchor="middle">
            first 1,000 steps:
          </Label>
          <Label x={1055} y={316} size={28} color={TROUBLE} anchor="middle">
            thrown away
          </Label>
        </g>
      )}
      <Label x={px(0)} y={py(3.0)} size={32} weight={700} color={MAGENTA} anchor="middle" opacity={s.get(scene.mixing)}>
        mixing
      </Label>

      {/* the histogram of x */}
      {hist > 0.003 && (
        <g opacity={hist}>
          <line x1={HX0 - 6} y1={HBASE} x2={HX1 + 6} y2={HBASE} stroke={DIM} strokeWidth={2} />
          {counts.map((c, b) => {
            const h = (c / total) * H_SCALE;
            if (h < 0.2) return null;
            return <rect key={b} x={hx(B0 + b * BW) + 1.5} y={HBASE - h} width={hx(B0 + BW) - hx(B0) - 3} height={h} rx={2} fill={MAGENTA} opacity={0.9} />;
          })}
          <Label x={HX1 + 4} y={HBASE + 30} size={22} color={DIM} anchor="end" weight={500}>
            x
          </Label>
        </g>
      )}
      {flights.map((f, i) => (
        <rect key={i} x={f.x - 6} y={f.y - 6} width={12} height={12} rx={2} fill={MAGENTA} stroke="#ffffff" strokeWidth={1.5} />
      ))}
      <Label x={1055} y={246} size={26} color={SOFT} anchor="middle" opacity={s.get(scene.vote)}>
        each step = one vote
      </Label>
      {truth > 0.003 && (
        <g>
          <path
            d={`M${Array.from({ length: 81 }, (_, i) => {
              const x = B0 + ((B1 - B0) * i) / 80;
              return `${hx(x).toFixed(1)},${(HBASE - trueFrac(x) * H_SCALE).toFixed(1)}`;
            }).join('L')}`}
            fill="none"
            stroke={TRUTH}
            strokeWidth={4}
            strokeDasharray={`${700 * truth} 700`}
          />
          <Label x={1222} y={262} size={26} color={TRUTH} anchor="end" opacity={truth}>
            true curve
          </Label>
          <Label x={1222} y={288} size={22} color={TRUTH} anchor="end" weight={500} opacity={truth}>
            marginal = x alone
          </Label>
        </g>
      )}
      <g opacity={s.get(scene.steps)}>
        <Label x={1055} y={118} size={40} weight={700} color={INK} anchor="middle">
          6,000 steps
        </Label>
      </g>
      <g opacity={s.get(scene.acc)}>
        <Label x={1040} y={200} size={76} weight={800} color={MAGENTA} anchor="end">
          45%
        </Label>
        <Label x={1052} y={186} size={30} color={INK}>
          accepted
        </Label>
        <Label x={1052} y={214} size={22} color={DIM} weight={500}>
          {`this run: ${(ACC_RATE * 100).toFixed(1)}%`}
        </Label>
      </g>
      <Label x={435} y={140} size={36} weight={700} color={INK} anchor="middle" opacity={s.get(scene.timeLbl)}>
        time spent = probability
      </Label>

      {/* hop size: the dial */}
      {dial > 0.003 && <Dial op={dial} needle={needle} zone={s.get(scene.zone)} run45={s.get(scene.run45)} farther={s.get(scene.farther)} tiny={tiny} huge={huge} />}
      {tiny > 0.003 && tiny < 2 && <DemoChain c={TINY} u={Math.min(1, tiny)} n={70} op={1 - Math.max(0, tiny - 1)} showRejects={false} uid={UID} />}
      {huge > 0.003 && huge < 2 && <DemoChain c={HUGE} u={Math.min(1, huge)} n={26} op={1 - Math.max(0, huge - 1)} showRejects uid={UID} />}

      {/* one chain, a basin it never found */}
      {lone > 0.003 && (
        <g opacity={lone}>
          <line x1={HX0 - 6} y1={HBASE} x2={HX1 + 6} y2={HBASE} stroke={DIM} strokeWidth={2} />
          {histAt(N_STEPS).map((c, b) => {
            const h = (c / (N_STEPS - BURN)) * H_SCALE;
            return <rect key={b} x={hx(B0 + b * BW) + 1.5} y={HBASE - h} width={hx(B0 + BW) - hx(B0) - 3} height={h} rx={2} fill={MAGENTA} opacity={0.9} />;
          })}
          <Label x={1055} y={150} size={28} color={INK} anchor="middle">
            one chain can miss a basin
          </Label>
        </g>
      )}
      {basin > 0.003 && (
        <g opacity={basin}>
          <path
            d={`M${Array.from({ length: 41 }, (_, i) => {
              const x = 2.2 + (2.6 * i) / 40;
              return `${hx(x).toFixed(1)},${(HBASE - 150 * Math.exp(-((x - 3.5) ** 2) / (2 * 0.35 ** 2))).toFixed(1)}`;
            }).join('L')}`}
            fill={MAGENTA}
            fillOpacity={0.08}
            stroke={SOFT}
            strokeWidth={2.5}
            strokeDasharray="6 5"
          />
          <Label x={1222} y={252} size={22} color={SOFT} anchor="end">
            a basin it
          </Label>
          <Label x={1222} y={278} size={22} color={SOFT} anchor="end">
            never found
          </Label>
          <Label x={1222} y={302} size={20} color={DIM} anchor="end" weight={500}>
            an example
          </Label>
        </g>
      )}

      {/* three chains from three corners */}
      {three > 0.003 && (
        <ThreeChains u={three} agree={agree} bells={bells} />
      )}
      {bells > 0.003 && <Bells u={bells} same={s.get(scene.sameLbl)} fooled={s.get(scene.fooled)} spread={s.get(scene.spread)} breathe={breathe} />}
    </>
  );
}

function DemoChain({ c, u, n, op, showRejects, uid }: { c: ReturnType<typeof runChain>; u: number; n: number; op: number; showRejects: boolean; uid: string }) {
  const k = Math.floor(u * n);
  const pts: string[] = [];
  for (let i = 0; i <= k; i++) pts.push(`${px(c[i].x).toFixed(1)},${py(c[i].y).toFixed(1)}`);
  const rej: [number, number][] = [];
  if (showRejects) for (let i = 1; i <= k; i++) if (!c[i].ok && inPlane(c[i].px, c[i].py)) rej.push([c[i].px, c[i].py]);
  const here = c[k];
  return (
    <g opacity={op}>
      {pts.length > 1 && <path d={`M${pts.join('L')}`} fill="none" stroke={MAGENTA} strokeWidth={3} strokeLinejoin="round" />}
      {rej.map(([x, y], i) => (
        <Cross key={i} x={px(x)} y={py(y)} s={0.45} u={1} opacity={0.85} />
      ))}
      <Walker uid={uid} x={px(here.x)} y={py(here.y)} r={9} />
    </g>
  );
}

/** acceptance dial, 0% on the left to 100% on the right */
function Dial({ op, needle, zone, run45, farther, tiny, huge }: { op: number; needle: number; zone: number; run45: number; farther: number; tiny: number; huge: number }) {
  const cx = 1055;
  const cy = 360;
  const r = 150;
  const ang = (v: number) => Math.PI - v * Math.PI;
  const pt = (v: number, rr: number): [number, number] => [cx + rr * Math.cos(ang(v)), cy - rr * Math.sin(ang(v))];
  const arc = (a: number, b: number, rr: number) => {
    const [x0, y0] = pt(a, rr);
    const [x1, y1] = pt(b, rr);
    return `M${x0},${y0} A${rr},${rr} 0 0 1 ${x1},${y1}`;
  };
  const [nx, ny] = pt(needle, r - 18);
  const [mx, my] = pt(ACC_RATE, r + 4);
  const [zx, zy] = pt(0.234, r + 30);
  return (
    <g opacity={op}>
      <path d={arc(0, 1, r)} fill="none" stroke="#2a3550" strokeWidth={22} strokeLinecap="round" />
      <path d={arc(0.15, 0.32, r)} fill="none" stroke={RIGHT} strokeWidth={22} opacity={zone} />
      <Label x={cx - r - 10} y={cy + 34} size={22} color={DIM} anchor="middle" weight={500}>
        0%
      </Label>
      <Label x={cx + r + 10} y={cy + 34} size={22} color={DIM} anchor="middle" weight={500}>
        100%
      </Label>
      <Label x={cx} y={cy + 40} size={24} color={SOFT} anchor="middle">
        accepted
      </Label>
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={10} fill="#ffffff" />
      <Label x={cx} y={150} size={28} color={INK} anchor="middle" opacity={clamp01(tiny * 5) * (1 - clamp01(huge * 3))}>
        too small: crawls
      </Label>
      <Label x={cx} y={150} size={28} color={TROUBLE} anchor="middle" opacity={clamp01(huge * 3) * (1 - zone)}>
        too large: mostly rejected
      </Label>
      <g opacity={zone}>
        <Label x={cx} y={150} size={26} color={RIGHT} anchor="middle">
          rule of thumb: ¼ accepted
        </Label>
        <line x1={zx} y1={zy} x2={pt(0.234, r + 14)[0]} y2={pt(0.234, r + 14)[1]} stroke={RIGHT} strokeWidth={2} />
      </g>
      {run45 > 0.003 && (
        <g opacity={run45}>
          <circle cx={mx} cy={my} r={12} fill={MAGENTA} stroke="#ffffff" strokeWidth={2.5} />
          <Label x={mx + 10} y={my - 24} size={28} weight={700} color={MAGENTA} anchor="middle">
            this run: 45%
          </Label>
        </g>
      )}
      {farther > 0.003 && (
        <g opacity={farther}>
          <path d={arc(0.42, 0.3, r - 46).replace('0 0 1', '0 0 0')} fill="none" stroke={MAGENTA} strokeWidth={4} />
          <Label x={cx} y={cy + 82} size={26} color={MAGENTA} anchor="middle">
            could hop farther
          </Label>
        </g>
      )}
    </g>
  );
}

function ThreeChains({ u, agree, bells }: { u: number; agree: number; bells: number }) {
  const n = 300;
  const k = Math.floor(clamp01(u) * n);
  return (
    <g>
      {CHAINS3.map((c, ci) => {
        const pts: string[] = [];
        for (let i = 0; i <= k; i++) if (inPlane(c[i].x, c[i].y)) pts.push(`${px(c[i].x).toFixed(1)},${py(c[i].y).toFixed(1)}`);
        const here = c[k];
        return (
          <g key={ci}>
            {pts.length > 1 && bells < 0.99 && <path d={`M${pts.join('L')}`} fill="none" stroke={CH_COLORS[ci]} strokeWidth={2.2} opacity={0.75 * (1 - bells)} />}
            <circle cx={px(here.x)} cy={py(here.y)} r={9} fill={CH_COLORS[ci]} stroke="#ffffff" strokeWidth={2} />
          </g>
        );
      })}
      {/* their histograms: three rows that slide together */}
      <g opacity={1 - bells}>
        {HIST3.map((h, ci) => {
          const base = lerp(250 + ci * 125, HBASE, ease.move(agree));
          const sc = lerp(900, H_SCALE, ease.move(agree));
          const d = h
            .map((v, b) => {
              const x0 = hx(B0 + b * BW);
              const x1 = hx(B0 + (b + 1) * BW);
              const y = base - v * sc * clamp01(u * 1.5);
              return `L${x0.toFixed(1)},${y.toFixed(1)}L${x1.toFixed(1)},${y.toFixed(1)}`;
            })
            .join('');
          return <path key={ci} d={`M${HX0},${base}${d}L${HX1},${base}`} fill={CH_COLORS[ci]} fillOpacity={0.12} stroke={CH_COLORS[ci]} strokeWidth={3} />;
        })}
        <Label x={1055} y={150} size={26} color={INK} anchor="middle" opacity={1 - agree}>
          several chains, different starts
        </Label>
        {agree > 0.003 && (
          <g opacity={agree}>
            <Tick x={960} y={180} s={1.2} u={agree} />
            <Label x={990} y={192} size={30} color={RIGHT}>
              do they agree?
            </Label>
          </g>
        )}
      </g>
    </g>
  );
}

/** two chains: same centre, different spread (an example) */
function Bells({ u, same, fooled, spread, breathe }: { u: number; same: number; fooled: number; spread: number; breathe: number }) {
  const bell = (sd: number, color: string) => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const x = B0 + ((B1 - B0) * i) / 80;
      const v = Math.exp(-(x * x) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
      pts.push(`${hx(x).toFixed(1)},${(HBASE - v * 520 * u).toFixed(1)}`);
    }
    return <path d={`M${HX0},${HBASE}L${pts.join('L')}L${HX1},${HBASE}`} fill={color} fillOpacity={0.14} stroke={color} strokeWidth={3.5} />;
  };
  return (
    <g opacity={clamp01(u * 1.5)}>
      <line x1={HX0 - 6} y1={HBASE} x2={HX1 + 6} y2={HBASE} stroke={DIM} strokeWidth={2} />
      {bell(1, MAGENTA)}
      {bell(2, VIOLET)}
      <line x1={hx(0)} y1={HBASE} x2={hx(0)} y2={HBASE - 225} stroke={INK} strokeWidth={2} strokeDasharray="4 5" />
      <g opacity={same}>
        <Label x={1055} y={130} size={26} color={INK} anchor="middle">
          same centre, different spread
        </Label>
        <Label x={1055} y={158} size={20} color={DIM} anchor="middle" weight={500}>
          an example
        </Label>
      </g>
      <g opacity={same}>
        {fooled < 0.5 ? <Tick x={920} y={206} s={1} u={same} /> : <Label x={920} y={220} size={40} weight={800} color={TROUBLE} anchor="middle" opacity={0.75 + 0.25 * breathe}>?</Label>}
        <Label x={946} y={216} size={24} color={fooled < 0.5 ? RIGHT : TROUBLE}>
          {fooled < 0.5 ? 'centres agree' : 'agreement can be fooled'}
        </Label>
      </g>
      {spread > 0.003 && (
        <g opacity={spread}>
          <Cross x={920} y={250} s={0.8} u={spread} />
          <Label x={946} y={260} size={24} color={INK}>
            spread check: they differ
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

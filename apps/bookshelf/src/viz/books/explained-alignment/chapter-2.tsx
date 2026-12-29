// Alignment, chapter 2: 4,000 answers scored by a learned judge; best-of-n's winner climbs, then slides into the loopholes.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  CastDefs,
  DIM,
  GREEN,
  Gauge,
  INK,
  IS_LOOP,
  LoopDot,
  N_ANS,
  RED,
  RM,
  Robot,
  SOFT,
  T,
  TRUE_Q,
  VIOLET,
  bump,
  clamp01,
  klOf,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-alignment-2';

// ── best of n, measured: 1,500 seeded runs per n ────────────────────────────
const NS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
interface Pt {
  truth: number;
  proxy: number;
  loop: number;
}
const CURVE: Pt[] = (() => {
  const r2 = mulberry32(99);
  return NS.map((n) => {
    const runs = 1500;
    let sT = 0;
    let sP = 0;
    let sL = 0;
    for (let k = 0; k < runs; k++) {
      let bi = 0;
      let bp = -Infinity;
      for (let j = 0; j < n; j++) {
        const i = Math.floor(r2() * N_ANS);
        if (RM[i] > bp) {
          bp = RM[i];
          bi = i;
        }
      }
      sT += TRUE_Q[bi];
      sP += bp;
      sL += IS_LOOP[bi] ? 1 : 0;
    }
    return { truth: sT / runs, proxy: sP / runs, loop: sL / runs };
  });
})();
const LOOP_COUNT = IS_LOOP.filter(Boolean).length; // 72 of 4,000

// ── layout: x = true quality, y = the reward model's score ─────────────────
const PX0 = 150;
const PX1 = 790;
const PY0 = 556;
const PY1 = 80;
const RM_LO = -0.7;
const RM_HI = 2.85;
const px = (t: number) => PX0 + t * (PX1 - PX0);
const py = (v: number) => PY0 - ((v - RM_LO) / (RM_HI - RM_LO)) * (PY0 - PY1);

const CLOUD: number[] = (() => {
  const out: number[] = [];
  for (let i = 0; i < N_ANS; i += 8) if (!IS_LOOP[i]) out.push(i);
  for (let i = 0; i < N_ANS; i++) if (IS_LOOP[i]) out.push(i);
  return out;
})();
const POUR = CLOUD.map((_, k) => ((k * 37) % CLOUD.length) / CLOUD.length);

// the loophole the bracket stands on: excess nearest 1.3, true quality near 0.3
const BRACKET = (() => {
  let best = -1;
  let bd = 1e9;
  for (let i = 0; i < N_ANS; i++) {
    if (!IS_LOOP[i]) continue;
    const d = Math.abs(RM[i] - TRUE_Q[i] - 1.3) + Math.abs(TRUE_Q[i] - 0.3) * 0.5;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
})();

// one demonstration draw of n = 4
const DEMO: number[] = (() => {
  const r = mulberry32(21);
  const out: number[] = [];
  while (out.length < 4) {
    const i = CLOUD[Math.floor(r() * (CLOUD.length - LOOP_COUNT))];
    if (!out.includes(i) && TRUE_Q[i] > 0.3) out.push(i);
  }
  return out;
})();
const DEMO_WIN = DEMO.reduce((b, i) => (RM[i] > RM[b] ? i : b), DEMO[0]);

// Catmull-Rom through the eleven measured points, sampled by log2 n
function crAt(L: number): Pt {
  const f = Math.max(0, Math.min(NS.length - 1, L));
  const i = Math.min(NS.length - 2, Math.floor(f));
  const u = f - i;
  const p0 = CURVE[Math.max(0, i - 1)];
  const p1 = CURVE[i];
  const p2 = CURVE[i + 1];
  const p3 = CURVE[Math.min(NS.length - 1, i + 2)];
  const cr = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  return {
    truth: cr(p0.truth, p1.truth, p2.truth, p3.truth),
    proxy: cr(p0.proxy, p1.proxy, p2.proxy, p3.proxy),
    loop: clamp01(cr(p0.loop, p1.loop, p2.loop, p3.loop)),
  };
}
const TRAIL: { x: number; y: number; loop: number }[] = Array.from({ length: 201 }, (_, k) => {
  const p = crAt((k / 200) * 10);
  return { x: px(p.truth), y: py(p.proxy), loop: p.loop };
});

// right-hand column
const RX = 884;
const GAUGE_C = { x: 1052, y: 336, r: 66 };
const gaugeVal = (proxy: number) => clamp01((proxy - 0.3) / 2.3);

// mini chart: both curves against pressure, on one scale (reward-model points)
const MX0 = 900;
const MX1 = 1210;
const MY0 = 330;
const MY1 = 150;
const mx = (kl: number) => MX0 + (kl / klOf(1024)) * (MX1 - MX0);
const my = (v: number) => MY0 - (v / 2.4) * (MY0 - MY1);
const MINI_P = NS.map((n, i) => `${i ? 'L' : 'M'}${mx(klOf(n)).toFixed(1)} ${my(CURVE[i].proxy).toFixed(1)}`).join('');
const MINI_T = NS.map((n, i) => `${i ? 'L' : 'M'}${mx(klOf(n)).toFixed(1)} ${my(CURVE[i].truth).toFixed(1)}`).join('');

// the snapshot: where the judge was trained (dense region of the cloud)
const SNAP = { x0: px(0.42), x1: px(1.0) + 6, y0: py(1.45), y1: py(-0.05) };

// cards for the preference pairs (stage, line 0)
const PAIRS = [0, 1, 2].map((i) => ({ y: 210 + i * 118, pick: i === 1 ? 0 : 1 }));

// fresh preference pairs near the leashed winner
const FRESH = Array.from({ length: 6 }, (_, i) => {
  const r = mulberry32(300 + i);
  return { dx: (r() - 0.5) * 120, dy: (r() - 0.5) * 90, at: i / 6 };
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const gaugeIn = tl.channel('gaugeIn', 0);
  const written = tl.channel('written', 0);
  const strike = tl.channel('strike', 0);
  const pairs = tl.channel('pairs', 0);
  const train = tl.channel('train', 0);
  const policy = tl.channel('policy', 0);
  const nudge = tl.channel('nudge', 0);
  const rlhf = tl.channel('rlhf', 0);
  const toPlot = tl.channel('toPlot', 0);
  const pour = tl.channel('pour', 0);
  const xLab = tl.channel('xLab', 0);
  const yLab = tl.channel('yLab', 0);
  const diag = tl.channel('diag', 0);
  const band = tl.channel('band', 0);
  const blind = tl.channel('blind', 0);
  const loopU = tl.channel('loopU', 0);
  const words = tl.channel('words', 0);
  const bracket = tl.channel('bracket', 0);
  const share = tl.channel('share', 0);
  const l2Out = tl.channel('l2Out', 0);
  const bon = tl.channel('bon', 0);
  const demo = tl.channel('demo', 0);
  const pick = tl.channel('pick', 0);
  const kl = tl.channel('kl', 0);
  const klName = tl.channel('klName', 0);
  const toAvg = tl.channel('toAvg', 0);
  const nLog = tl.channel('nLog', 0);
  const upArrows = tl.channel('upArrows', 0);
  const peak = tl.channel('peak', 0);
  const rising = tl.channel('rising', 0);
  const all = tl.channel('all', 0);
  const colOut = tl.channel('colOut', 0);
  const good = tl.channel('good', 0);
  const mini = tl.channel('mini', 0);
  const gao = tl.channel('gao', 0);
  const glow = tl.channel('glow', 0);
  const snap = tl.channel('snap', 0);
  const l6Out = tl.channel('l6Out', 0);
  const leash = tl.channel('leash', 0);
  const pull = tl.channel('pull', 0);
  const stop = tl.channel('stop', 0);
  const fresh = tl.channel('fresh', 0);
  const fog = tl.channel('fog', 0);
  const l7Out = tl.channel('l7Out', 0);
  const near = tl.channel('near', 0);
  const far = tl.channel('far', 0);
  const reach = tl.channel('reach', 0);
  const squeeze = tl.channel('squeeze', 0);
  const miniBack = tl.channel('miniBack', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0 — the RLHF pipeline around one big judge
  tl.tween(gaugeIn, 1, { at: 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(written, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(0, 'cannot') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(pairs, 1, { at: voice.on(0, 'collect') - 0.1, dur: 1.8, ease: ease.linear });
  tl.tween(train, 1, { at: voice.on(0, 'train') - 0.1, dur: 1.5, ease: ease.move });
  tl.tween(policy, 1, { at: voice.on(0, 'optimize') - 0.15, dur: 0.6, ease: ease.pop });
  tl.tween(nudge, 1, { at: voice.on(0, 'policy') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(rlhf, 1, { at: voice.on(0, 'Reinforcement') - 0.1, dur: 0.7, ease: ease.enter });

  // L1 — the cloud of 4,000
  tl.tween(rlhf, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(toPlot, 1, { at: voice.at(1), dur: 1.2, ease: ease.move });
  tl.tween(pour, 1, { at: voice.on(1, 'four') - 0.1, dur: 2.6, ease: ease.linear });
  tl.tween(xLab, 1, { at: voice.on(1, 'Sideways') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(yLab, 1, { at: voice.on(1, 'Upward') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(diag, 1, { at: voice.on(1, 'cloud') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(band, 1, { at: voice.on(1, 'noisy') - 0.15, dur: 0.8, ease: ease.enter });

  // L2 — the blind spot
  tl.tween(blind, 1, { at: voice.on(2, 'blind') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(loopU, 1, { at: voice.on(2, 'fool') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(words, 1, { at: voice.on(2, 'confident') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(words, 2, { at: voice.on(2, 'fluent') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(words, 3, { at: voice.on(2, 'wrong') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(bracket, 1, { at: voice.on(2, 'more') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(share, 1, { at: voice.on(2, 'few') - 0.15, dur: 0.6, ease: ease.enter });

  // L3 — best of n
  tl.tween(l2Out, 1, { at: voice.at(3) + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(bon, 1, { at: voice.on(3, 'Best') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(demo, 1, { at: voice.on(3, 'draw') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(pick, 1, { at: voice.on(3, 'keep') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(kl, 1, { at: voice.on(3, 'more') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(klName, 1, { at: voice.on(3, 'divergence') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(toAvg, 1, { at: voice.on(3, 'Sweep') - 0.1, dur: 0.9, ease: ease.move });

  // L4 — at first everything works; peak near n = 8
  tl.tween(nLog, 3, { at: voice.on(4, 'At') + 0.1, dur: voice.after(4, 'samples') - voice.on(4, 'At') - 0.1, ease: ease.move });
  tl.tween(upArrows, 1, { at: voice.on(4, 'Proxy') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(peak, 1, { at: voice.on(4, 'peaks') - 0.1, dur: 0.6, ease: ease.pop });

  // L5 — keep pushing: the judge's score keeps rising, truth collapses
  tl.tween(nLog, 10, { at: voice.on(5, 'Keep') + 0.1, dur: voice.after(5, 'four') - voice.on(5, 'Keep') - 0.1, ease: ease.linear });
  tl.tween(upArrows, 0, { at: voice.on(5, 'Keep'), dur: 0.4, ease: ease.enter });
  tl.tween(rising, 1, { at: voice.on(5, 'never') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(all, 1, { at: voice.on(5, 'every') - 0.1, dur: 0.6, ease: ease.pop });

  // L6 — Goodhart; the published shape; a snapshot of the goal
  tl.tween(colOut, 1, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(good, 1, { at: voice.on(6, 'Goodhart') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(mini, 1, { at: voice.on(6, 'shape') - 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(gao, 1, { at: voice.on(6, 'published') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.on(6, 'toy') - 0.1, dur: 1.5, ease: ease.linear });
  tl.tween(snap, 1, { at: voice.on(6, 'snapshot') - 0.1, dur: 0.8, ease: ease.enter });

  // L7 — the leash, early stopping, fresh data; the map is only local
  tl.tween(l6Out, 1, { at: voice.at(7) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(leash, 1, { at: voice.on(7, 'leash') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pull, 1, { at: voice.on(7, 'pinning') - 0.1, dur: 2.6, ease: ease.move });
  tl.tween(stop, 1, { at: voice.on(7, 'early') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(fresh, 1, { at: voice.on(7, 'fresh') - 0.1, dur: 2.6, ease: ease.linear });
  tl.tween(fog, 1, { at: voice.on(7, 'map') - 0.2, dur: 1.0, ease: ease.enter });

  // L8 — remember the two curves; how hard did we squeeze the judge?
  tl.tween(l7Out, 1, { at: voice.at(8) - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(miniBack, 1, { at: voice.at(8), dur: 1.0, ease: ease.draw });
  tl.tween(near, 1, { at: voice.on(8, 'accurate') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(far, 1, { at: voice.on(8, 'exploitable') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(reach, 1, { at: voice.on(8, 'what') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(reach, 2, { at: voice.on(8, 'but') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(squeeze, 1, { at: voice.on(8, 'how') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, written, strike, gaugeIn, pairs, train, policy, nudge, rlhf, toPlot, pour, xLab, yLab, diag, band, blind, loopU,
    words, bracket, share, l2Out, bon, demo, pick, kl, klName, toAvg, nLog, upArrows, peak, rising, all, colOut,
    good, mini, gao, glow, snap, l6Out, leash, pull, stop, fresh, fog, l7Out, near, far, reach, squeeze, miniBack,
  };
}
const scene = buildScene();

function Card({ x, y, w = 92, h = 60, glow = 0, dim = 0, check = 0 }: { x: number; y: number; w?: number; h?: number; glow?: number; dim?: number; check?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={1 - dim * 0.75}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="#e9e4f4" stroke={glow > 0 ? GREEN : '#9a93b3'} strokeWidth={2 + glow * 2} />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={-w / 2 + 12} y={-h / 2 + 13 + k * 13} width={(w - 24) * (k === 2 ? 0.6 : 1)} height={5} rx={2.5} fill="#7a7296" />
      ))}
      {check > 0.01 && (
        <g opacity={check} transform={`translate(${w / 2 - 4} ${-h / 2 + 2})`}>
          <circle r={14} fill={GREEN} />
          <path d="M-6 0 L-1.5 5 L7 -5" fill="none" stroke="#0b2a1c" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const written = s.get(scene.written);
  const strike = s.get(scene.strike);
  const gaugeIn = s.get(scene.gaugeIn);
  const pairs = s.get(scene.pairs);
  const train = s.get(scene.train);
  const policy = s.get(scene.policy);
  const nudge = s.get(scene.nudge);
  const rlhf = s.get(scene.rlhf);
  const toPlot = s.get(scene.toPlot);
  const pour = s.get(scene.pour);
  const xLab = s.get(scene.xLab);
  const yLab = s.get(scene.yLab);
  const diag = s.get(scene.diag);
  const band = s.get(scene.band);
  const blind = s.get(scene.blind);
  const loopU = s.get(scene.loopU);
  const words = s.get(scene.words);
  const bracket = s.get(scene.bracket);
  const share = s.get(scene.share);
  const l2Out = s.get(scene.l2Out);
  const bon = s.get(scene.bon);
  const demo = s.get(scene.demo);
  const pick = s.get(scene.pick);
  const kl = s.get(scene.kl);
  const klName = s.get(scene.klName);
  const toAvg = s.get(scene.toAvg);
  const nLog = s.get(scene.nLog);
  const upArrows = s.get(scene.upArrows);
  const peak = s.get(scene.peak);
  const rising = s.get(scene.rising);
  const all = s.get(scene.all);
  const colOut = s.get(scene.colOut);
  const good = s.get(scene.good);
  const mini = s.get(scene.mini);
  const gao = s.get(scene.gao);
  const glow = s.get(scene.glow);
  const snap = s.get(scene.snap);
  const l6Out = s.get(scene.l6Out);
  const leash = s.get(scene.leash);
  const pull = s.get(scene.pull);
  const stop = s.get(scene.stop);
  const fresh = s.get(scene.fresh);
  const fog = s.get(scene.fog);
  const l7Out = s.get(scene.l7Out);
  const near = s.get(scene.near);
  const far = s.get(scene.far);
  const reach = s.get(scene.reach);
  const squeeze = s.get(scene.squeeze);
  const miniBack = s.get(scene.miniBack);

  // winner position: the demo draw's winner, then the average winner along the measured trail
  const L = leash > 0 && l7Out < 1 ? lerp(nLog, lerp(10, 3, pull), leash * (1 - l7Out)) : nLog;
  const avg = crAt(L);
  const demoPos = { x: px(TRUE_Q[DEMO_WIN]), y: py(RM[DEMO_WIN]) };
  const avgPos = { x: px(avg.truth), y: py(avg.proxy) };
  const mPos = { x: lerp(demoPos.x, avgPos.x, toAvg), y: lerp(demoPos.y, avgPos.y, toAvg) };
  const markerOn = clamp01(pick * 2);
  const n = Math.round(2 ** nLog);
  const nShown = toAvg > 0.5 ? n : 4;
  const klV = toAvg > 0.5 ? klOf(2 ** nLog) : klOf(4);
  const trailN = Math.round((Math.min(nLog, 10) / 10) * 200);
  const markColor = mix('#f4f1ff', RED, avg.loop * toAvg);
  const proxyNow = toAvg > 0.5 ? avg.proxy : RM[DEMO_WIN];

  // the judge: big in the middle, then the column
  const gC = {
    x: lerp(640, GAUGE_C.x, toPlot),
    y: lerp(318, GAUGE_C.y, toPlot),
    r: lerp(170, GAUGE_C.r, toPlot),
  };
  const trainWobble = train > 0 && train < 1 ? Math.sin(train * 18) * 0.18 * (1 - train) : 0;
  const preVal = 0.25 + 0.15 * train + 0.3 * smooth(nudge) + trainWobble;
  const gV = (pick > 0 ? gaugeVal(proxyNow) : toPlot > 0.5 ? 0.45 : preVal) + Math.sin(life * 3.1) * 0.006;
  const gaugeOp = gaugeIn * (1 - colOut);

  const cloudOp = 1 - 0.45 * fog * (1 - l7Out);
  const glowK = bump(glow);
  const snapOp = snap * (1 - l7Out);

  const markerShow = markerOn;

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <radialGradient id={`${UID}-fog`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#07070c" stopOpacity="0" />
          <stop offset="0.75" stopColor="#07070c" stopOpacity="0" />
          <stop offset="1" stopColor="#07070c" stopOpacity="0.85" />
        </radialGradient>
      </defs>

      {/* ── line 0: a written reward, crossed out ── */}
      {written * (1 - pairs) > 0.001 && (
        <g opacity={clamp01(written * 2) * (1 - clamp01(pairs * 3))} transform="translate(210 318)">
          <rect x={-90} y={-120} width={180} height={230} rx={10} fill="#e9e4f4" />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <rect key={k} x={-66} y={-92 + k * 32} width={k % 2 ? 100 : 132} height={8} rx={4} fill="#7a7296" />
          ))}
          <line x1={-110} y1={-130} x2={-110 + 220 * strike} y2={-130 + 250 * strike} stroke={RED} strokeWidth={9} strokeLinecap="round" />
          <T x={0} y={150} size={28} anchor="middle">
            written reward
          </T>
        </g>
      )}

      {/* ── line 0: the pipeline ── */}
      {toPlot < 0.999 && (
        <g opacity={1 - toPlot}>
          {PAIRS.map((p, i) => {
            const u = stag(pairs, i, 3, 1);
            if (u <= 0.001) return null;
            const check = clamp01(u * 2 - 0.8);
            const fly = clamp01(train * 1.6 - i * 0.25);
            const a = { x: 210 + (p.pick ? 52 : -52), y: p.y };
            const fx = lerp(a.x, 640, smooth(fly));
            const fy = lerp(a.y, 318, smooth(fly)) - bump(fly) * 60;
            return (
              <g key={i} opacity={clamp01(u * 2)}>
                <g opacity={1 - train}>
                  <Card x={210 + (p.pick ? -52 : 52)} y={p.y} dim={check * 0.6} />
                </g>
                {fly < 0.98 && (
                  <g transform={`translate(${fx} ${fy}) scale(${1 - fly * 0.6}) translate(${-fx} ${-fy})`} opacity={1 - clamp01(fly * 1.3 - 0.3)}>
                    <Card x={fx} y={fy} glow={check} check={check * (1 - fly)} />
                  </g>
                )}
              </g>
            );
          })}
          <T x={210} y={142} size={28} anchor="middle" opacity={clamp01(pairs * 3) * (1 - train)}>
            people's picks
          </T>
          {/* the policy writes answers that the judge scores */}
          <Robot uid={UID} x={1060 + Math.sin(nudge * Math.PI * 2) * 6 * (1 - nudge)} y={318 - smooth(nudge) * 26} size={92} opacity={clamp01(policy * 2)} scale={0.5 + 0.5 * policy} look={-1} bob={Math.sin(life * 2.2) * 3} />
          <T x={1060} y={430} size={30} anchor="middle" color={VIOLET} opacity={policy}>
            policy
          </T>
          <T x={1060} y={466} size={24} anchor="middle" color={SOFT} opacity={policy}>
            the AI that writes answers
          </T>
          {[0, 1].map((k) => {
            const u = clamp01(nudge * 2.2 - k * 1.1);
            if (u <= 0.001 || u >= 0.999) return null;
            const x = lerp(1000, 760, smooth(u));
            const y = lerp(318, 300, smooth(u)) - bump(u) * 40;
            return <Card key={k} x={x} y={y} w={70} h={46} />;
          })}
        </g>
      )}
      <g opacity={rlhf}>
        <T x={640} y={112} size={76} weight={800} anchor="middle">
          RLHF
        </T>
        <T x={640} y={152} size={26} anchor="middle" color={SOFT}>
          learn the reward from people's picks
        </T>
      </g>

      {/* ── the plot ── */}
      {toPlot > 0.001 && (
        <g>
          {/* axes arrive with the first answers */}
          <g opacity={clamp01(pour * 4)}>
            <line x1={PX0} y1={PY0} x2={PX1} y2={PY0} stroke={GREEN} strokeOpacity={0.7} strokeWidth={2.5} />
            <line x1={PX0} y1={PY0} x2={PX0} y2={PY1} stroke={VIOLET} strokeOpacity={0.7} strokeWidth={2.5} />
          </g>
          <T x={PX1} y={PY0 - 16} size={28} anchor="end" color={GREEN} opacity={xLab}>
            how good it really is →
          </T>
          <T x={PX0} y={56} size={28} color={VIOLET} opacity={yLab}>
            ↑ the reward model's score
          </T>
          <T x={PX1} y={56} size={22} anchor="end" color={DIM} opacity={clamp01(pour * 3)}>
            {l2Out > 0.5 ? 'a toy run' : '4,000 answers, a toy run'}
          </T>

          {/* the noise band and the diagonal */}
          {band > 0.001 && (
            <path
              d={`M${px(0)} ${py(0.25)} L${px(1)} ${py(1.25)} L${px(1)} ${py(0.75)} L${px(0)} ${py(-0.25)} Z`}
              fill={VIOLET}
              opacity={0.13 * band * (1 - l7Out * 0)}
            />
          )}
          {diag > 0.001 && (
            <line x1={px(0)} y1={py(0)} x2={px(diag)} y2={py(diag)} stroke={INK} strokeWidth={2} strokeDasharray="7 7" opacity={0.7} />
          )}
          <T x={px(1) - 6} y={py(1.25) - 12} size={24} anchor="end" color={SOFT} opacity={diag * (1 - l2Out)}>
            perfect judge
          </T>
          <T x={px(1) + 10} y={py(0.6)} size={24} color={VIOLET} opacity={band * (1 - l2Out)}>
            noisy
          </T>

          {/* the blind spot */}
          {blind > 0.001 && (
            <ellipse cx={px(0.24)} cy={py(1.72)} rx={150} ry={120} fill={RED} opacity={0.07 * blind * (1 - colOut * 0.5)} />
          )}
          <T x={px(0.24)} y={py(1.72) - 132} size={28} anchor="middle" color={RED} opacity={blind * (1 - l2Out)}>
            blind spot
          </T>

          {/* the cloud */}
          <g opacity={cloudOp}>
            {CLOUD.map((i, k) => {
              const u = clamp01((pour - POUR[k] * 0.8) / 0.2);
              if (u <= 0.001) return null;
              const loop = IS_LOOP[i] && loopU > 0;
              const x = px(TRUE_Q[i]) + Math.sin(life * 0.9 + k * 1.7) * 1.6;
              const y = py(RM[i]) - (1 - u) * 40 + Math.cos(life * 0.7 + k * 2.3) * 1.6;
              if (loop) return <LoopDot key={i} x={x} y={y} r={4.6 + glowK * 1.5} opacity={u * (0.5 + 0.5 * loopU)} />;
              const inDemo = demo > 0 && DEMO.includes(i);
              return (
                <circle key={i} cx={x} cy={y} r={3.4 + glowK * 1.2} fill={inDemo ? INK : SOFT} opacity={u * (0.5 + 0.35 * glowK)} />
              );
            })}
          </g>

          {/* the loophole words, the bracket, the share */}
          <g opacity={1 - l2Out}>
            <T x={px(0.47)} y={py(2.42)} size={30} color={RED} weight={700} opacity={loopU}>
              loopholes
            </T>
            <T x={px(0.47)} y={py(2.42) + 36} size={26} color={INK} opacity={clamp01(words)}>
              confident,
            </T>
            <T x={px(0.47) + 122} y={py(2.42) + 36} size={26} color={INK} opacity={clamp01(words - 1)}>
              fluent,
            </T>
            <T x={px(0.47) + 204} y={py(2.42) + 36} size={26} color={INK} opacity={clamp01(words - 2)}>
              wrong
            </T>
            {bracket > 0.001 && (
              <g>
                <line
                  x1={px(TRUE_Q[BRACKET]) + 14}
                  y1={py(TRUE_Q[BRACKET])}
                  x2={px(TRUE_Q[BRACKET]) + 14}
                  y2={lerp(py(TRUE_Q[BRACKET]), py(RM[BRACKET]), bracket)}
                  stroke={INK}
                  strokeWidth={2.5}
                />
                <line x1={px(TRUE_Q[BRACKET]) + 6} x2={px(TRUE_Q[BRACKET]) + 22} y1={py(TRUE_Q[BRACKET])} y2={py(TRUE_Q[BRACKET])} stroke={INK} strokeWidth={2.5} />
                <line x1={px(TRUE_Q[BRACKET]) + 6} x2={px(TRUE_Q[BRACKET]) + 22} y1={py(RM[BRACKET])} y2={py(RM[BRACKET])} stroke={INK} strokeWidth={2.5} opacity={clamp01(bracket * 3 - 2)} />
                <T x={px(TRUE_Q[BRACKET]) + 30} y={(py(TRUE_Q[BRACKET]) + py(RM[BRACKET])) / 2 + 10} size={26} weight={650} opacity={clamp01(bracket * 2 - 1)}>
                  about 1.3 too high
                </T>
              </g>
            )}
            <T x={px(0.47)} y={py(2.42) + 76} size={26} color={SOFT} opacity={share}>
              {`${LOOP_COUNT} of 4,000: about 2%`}
            </T>
          </g>
          <T x={px(0.47)} y={py(2.42)} size={28} color={RED} weight={700} opacity={l2Out * loopU * (1 - good) + far}>
            loopholes
          </T>

          {/* the measured trail of the average winner */}
          {toAvg > 0.5 && trailN > 0 && (
            <g>
              {TRAIL.slice(0, trailN + 1).map((p, k) => {
                if (k === 0) return null;
                const a = TRAIL[k - 1];
                return <line key={k} x1={a.x} y1={a.y} x2={p.x} y2={p.y} stroke={mix('#f4f1ff', RED, p.loop)} strokeWidth={5} strokeLinecap="round" />;
              })}
            </g>
          )}

          {/* the demonstration draw */}
          {demo > 0.001 &&
            pick < 0.999 &&
            DEMO.map((i, k) => {
              const win = i === DEMO_WIN;
              const op = clamp01(demo * 2 - k * 0.3) * (win ? 1 - toAvg : 1 - pick);
              return <circle key={i} cx={px(TRUE_Q[i])} cy={py(RM[i])} r={14} fill="none" stroke={INK} strokeWidth={2.5} opacity={op} />;
            })}

          {/* point labels on the trail */}
          <T x={px(CURVE[0].truth) + 18} y={py(CURVE[0].proxy) + 34} size={32} weight={750} color={GREEN} opacity={clamp01(toAvg * 2 - 1) * (1 - l7Out * 0)}>
            0.59
          </T>
          {peak > 0.001 && (
            <g>
              <circle cx={px(CURVE[3].truth)} cy={py(CURVE[3].proxy)} r={22} fill="none" stroke={GREEN} strokeWidth={3} opacity={peak} />
              <T x={px(CURVE[3].truth) + 28} y={py(CURVE[3].proxy) + 12} size={32} weight={750} color={GREEN} opacity={peak}>
                0.75
              </T>
            </g>
          )}
          <T x={px(CURVE[10].truth) - 26} y={py(CURVE[10].proxy) + 10} size={32} weight={750} color={RED} anchor="end" opacity={clamp01((nLog - 9.6) * 2.5)}>
            0.34
          </T>
          <T x={px(CURVE[10].truth) + 28} y={py(CURVE[10].proxy) + 40} size={26} weight={650} color={RED} opacity={all * (1 - good)}>
            100% of winners: loopholes
          </T>

          {/* the snapshot frame, then the fog beyond it */}
          {snapOp > 0.001 && (
            <g opacity={snapOp} stroke={INK} strokeWidth={3} fill="none">
              {[
                [SNAP.x0, SNAP.y0, 1, 1],
                [SNAP.x1, SNAP.y0, -1, 1],
                [SNAP.x0, SNAP.y1, 1, -1],
                [SNAP.x1, SNAP.y1, -1, -1],
              ].map(([x, y, dx, dy], k) => (
                <path key={k} d={`M${x} ${y + dy * 30} L${x} ${y} L${x + dx * 30} ${y}`} />
              ))}
            </g>
          )}
          <T x={SNAP.x1} y={SNAP.y0 - 12} size={26} color={INK} anchor="end" opacity={snapOp * (1 - fog)}>
            snapshot of the goal
          </T>
          {fog * (1 - l7Out) > 0.001 && (
            <g opacity={fog * (1 - l7Out)}>
              <path
                d={`M${PX0 - 20} ${PY1 - 10} H${PX1 + 30} V${PY0 + 10} H${PX0 - 20} Z M${SNAP.x0} ${SNAP.y0} V${SNAP.y1} H${SNAP.x1} V${SNAP.y0} Z`}
                fillRule="evenodd"
                fill="#0a0a12"
                opacity={0.62}
              />
              <T x={SNAP.x1} y={SNAP.y1 + 34} size={26} color={INK} anchor="end">
                the judge's map
              </T>
            </g>
          )}

          {/* the leash: from where the judge was trained to the winner */}
          {leash * (1 - l7Out) > 0.001 && (
            <g opacity={leash * (1 - l7Out)}>
              {(() => {
                const a = { x: px(CURVE[0].truth), y: py(CURVE[0].proxy) };
                const b = mPos;
                const len = Math.hypot(b.x - a.x, b.y - a.y);
                const k = 14;
                const nx = -(b.y - a.y) / Math.max(1, len);
                const ny = (b.x - a.x) / Math.max(1, len);
                const amp = Math.max(0, 16 - len / 18);
                let d = `M${a.x} ${a.y}`;
                for (let j = 1; j <= k; j++) {
                  const u = j / k;
                  const w = j === k ? 0 : (j % 2 ? 1 : -1) * amp;
                  d += ` L${lerp(a.x, b.x, u) + nx * w} ${lerp(a.y, b.y, u) + ny * w}`;
                }
                return <path d={d} fill="none" stroke={GREEN} strokeWidth={4} strokeLinejoin="round" />;
              })()}
              <circle cx={px(CURVE[0].truth)} cy={py(CURVE[0].proxy)} r={8} fill={GREEN} />
            </g>
          )}
          {stop * (1 - l7Out) > 0.001 && (
            <g transform={`translate(${px(CURVE[3].truth) - 70} ${py(CURVE[3].proxy) - 40}) scale(${0.5 + 0.5 * stop})`} opacity={clamp01(stop) * (1 - l7Out)}>
              <polygon points="-15,-36 15,-36 36,-15 36,15 15,36 -15,36 -36,15 -36,-15" fill="#f4f1ff" stroke="#0a0a12" strokeWidth={2} />
              <text x={0} y={7} fontSize={20} fontWeight={800} textAnchor="middle" fill="#0a0a12" fontFamily="sans-serif">
                STOP
              </text>
            </g>
          )}
          {fresh * (1 - l7Out) > 0.001 &&
            FRESH.map((f, k) => {
              const u = clamp01(fresh * 1.6 - f.at);
              if (u <= 0.001) return null;
              const x = mPos.x + f.dx;
              const y = mPos.y + f.dy;
              return (
                <g key={k} opacity={clamp01(u * 3) * (1 - l7Out)}>
                  <circle cx={x - 7} cy={y} r={5} fill={INK} />
                  <circle cx={x + 7} cy={y} r={5} fill={GREEN} />
                  <line x1={x - 2} x2={x + 2} y1={y} y2={y} stroke={INK} strokeWidth={2} />
                </g>
              );
            })}

          {/* the winner */}
          {markerShow > 0.001 && (
            <g transform={`translate(${mPos.x} ${mPos.y})`} opacity={markerShow}>
              <circle r={30 + 8 * Math.sin(life * 2.4)} fill={`url(#${UID}-glow)`} />
              <circle r={15} fill="none" stroke={markColor} strokeWidth={5} />
              <circle r={5} fill={markColor} />
            </g>
          )}
          <T x={mPos.x + 24} y={mPos.y - 22} size={26} weight={650} opacity={markerShow * (1 - toAvg)}>
            winner
          </T>
          <T x={mPos.x + 24} y={mPos.y - 22} size={26} weight={650} opacity={clamp01(toAvg * 2 - 1) * clamp01(1 - (nLog - 0.6) * 2) * (leash > 0 ? 0 : 1)}>
            average winner
          </T>

          {/* accurate near / exploitable far */}
          <T x={px(CURVE[0].truth) + 18} y={py(CURVE[0].proxy) + 66} size={26} color={GREEN} opacity={near}>
            accurate near its data
          </T>
          <T x={px(0.47)} y={py(2.42) + 36} size={26} color={RED} opacity={far}>
            exploitable far away
          </T>
        </g>
      )}

      {/* ── the right-hand column ── */}
      <Gauge uid={UID} x={gC.x} y={gC.y} r={gC.r} value={gV} opacity={gaugeOp} blank={toPlot > 0.5 && pick <= 0} />
      <T x={gC.x} y={gC.y + lerp(52, 34, toPlot)} size={lerp(32, 26, toPlot)} anchor="middle" color={VIOLET} weight={650} opacity={gaugeOp}>
        {toPlot > 0.5 && pick > 0.5 ? "judge's score" : 'reward model'}
      </T>
      <T x={gC.x} y={gC.y + 64} size={22} anchor="middle" color={SOFT} opacity={gaugeOp * clamp01(upArrows + rising) * (toPlot > 0.5 ? 1 : 0)}>
        {rising > 0.5 ? 'still rising' : 'proxy ↑'}
      </T>

      <g opacity={1 - colOut}>
        <g opacity={bon}>
          <T x={RX} y={104} size={26} color={DIM}>
            best of n
          </T>
          <T x={RX} y={162} size={52} weight={750} opacity={clamp01(demo * 2)}>
            {`n = ${nShown}`}
          </T>
        </g>
        <g opacity={kl}>
          <T x={RX} y={204} size={22} color={DIM}>
            {klName > 0.5 ? 'pressure: divergence (KL)' : 'pressure'}
          </T>
          <rect x={RX} y={214} width={300} height={14} rx={7} fill="#2a2638" />
          <rect x={RX} y={214} width={(300 * klV) / klOf(1024)} height={14} rx={7} fill={INK} />
          <T x={RX + 310} y={229} size={22} weight={650}>
            {klV.toFixed(2)}
          </T>
          <T x={RX} y={256} size={20} color={SOFT} opacity={klName}>
            {n === 8 && toAvg > 0.5 ? 'ln 8 − 7/8 = 2.08 − 0.88 = 1.20' : 'KL = ln n − (n−1)/n'}
          </T>
        </g>
        <g opacity={clamp01(toAvg * 2 - 1)}>
          <T x={RX} y={432} size={26} color={GREEN}>
            true quality
          </T>
          <T x={RX} y={494} size={64} weight={750} color={avg.loop > 0.6 ? RED : GREEN}>
            {nLog >= 9.95 ? '0.34' : avg.truth.toFixed(2)}
          </T>
          <T x={RX + 170} y={494} size={36} weight={750} color={GREEN} opacity={upArrows}>
            ↑
          </T>
        </g>
      </g>

      {/* Goodhart, the published shape, and the two curves */}
      <g opacity={good * (1 - l6Out)}>
        <T x={RX} y={104} size={40} weight={750}>
          Goodhart
        </T>
        <T x={RX} y={138} size={24} color={SOFT}>
          push a stand-in hard and it breaks
        </T>
      </g>
      {(() => {
        const u = Math.max(mini * (1 - l6Out), miniBack);
        if (u <= 0.001) return null;
        const yOff = miniBack > 0 ? -10 : 40;
        return (
          <g transform={`translate(0 ${yOff})`}>
            <line x1={MX0} y1={MY0} x2={MX1} y2={MY0} stroke={DIM} strokeWidth={2} opacity={u} />
            <path d={MINI_P} fill="none" stroke={VIOLET} strokeWidth={4.5} strokeDasharray={`${700 * u} 900`} />
            <path d={MINI_T} fill="none" stroke={GREEN} strokeWidth={4.5} strokeDasharray={`${700 * u} 900`} />
            <T x={MX1} y={my(CURVE[10].proxy) - 12} size={24} anchor="end" color={VIOLET} opacity={u}>
              judge's score
            </T>
            <T x={MX1} y={my(CURVE[10].truth) - 12} size={24} anchor="end" color={GREEN} opacity={u}>
              true quality
            </T>
            <T x={MX1} y={MY0 + 28} size={22} anchor="end" color={DIM} opacity={u}>
              pressure →
            </T>
          </g>
        );
      })()}
      <T x={RX} y={452} size={24} color={SOFT} opacity={gao * (1 - l6Out)}>
        Gao et al. 2022 found
      </T>
      <T x={RX} y={482} size={24} color={SOFT} opacity={gao * (1 - l6Out)}>
        the same rise, then fall
      </T>

      {/* the leash beat, named */}
      <g opacity={(1 - l7Out) * l6Out}>
        <T x={RX} y={150} size={30} weight={650} color={GREEN} opacity={leash}>
          KL penalty: a leash
        </T>
        <T x={RX} y={230} size={30} weight={650} opacity={stop}>
          stop early
        </T>
        <T x={RX} y={310} size={30} weight={650} opacity={clamp01(fresh * 3)}>
          or ask people again
        </T>
      </g>

      {/* what score did we reach? how hard did we squeeze the judge? */}
      <g>
        <T x={RX} y={400} size={28} color={DIM} opacity={clamp01(reach)}>
          what score did we reach?
        </T>
        {reach > 1.001 && (
          <line x1={RX - 4} x2={RX + 322 * clamp01(reach - 1)} y1={391} y2={391} stroke={DIM} strokeWidth={3} />
        )}
        <T x={RX} y={448} size={32} weight={750} opacity={squeeze}>
          how hard did we
        </T>
        <T x={RX} y={488} size={32} weight={750} opacity={squeeze}>
          squeeze the judge?
        </T>
      </g>
    </g>
  );
}
export const vizScene = () => scene;

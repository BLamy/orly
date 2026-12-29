// Generative Models, chapter 5: the four earlier chapters as tiles, then a spiral of 240 points that melts into pure
// noise by the exact closed-form forward formula and condenses back when the film runs in reverse. The spiral shrinks
// into a corner and a board of four lanes opens (GAN, VAE, autoregressive, diffusion): where each spends its compute,
// on one shared log axis of passes per sample, and which of them play chapter one's game of making the data likely.
import type { ReactElement } from 'react';
import { MathLabel, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BLUE,
  BellMini,
  DIM,
  Detective,
  Forger,
  GREY,
  GlowDefs,
  HumpsMini,
  INK,
  LineMini,
  ORANGE,
  RED,
  ROSE,
  RingsMini,
  SOFT,
  SPIRAL,
  TEAL,
  Tile,
  Txt,
  VIOLET,
  blip,
  clamp01,
  fmt,
  keyed,
  lerp,
  mono,
  normPdf,
  rgba,
  ticked,
  win,
} from './cast';
import type { P } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-generative-5';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tThree = voice.on(0, 'three');
const tBottleneck = voice.on(0, 'bottleneck');
const tWalkable = voice.on(0, 'walkable');
const tForgery = voice.on(0, 'forgery');
const tFamous = voice.on(0, 'One famous');
const tMissing = voice.on(0, 'missing');

const tWhole = voice.on(1, 'whole chapter');
const tRebuild = voice.on(1, 'rebuild');
const tWatch = voice.on(1, 'watch');
const tCentral = voice.on(1, 'one central move');
const tRecasts = voice.on(1, 'recasts');

const tDestroy = voice.on(2, 'destroy');
const tMix = voice.on(2, 'mix');
const tEvery = voice.on(2, 'every step');
const tExact = voice.on(2, 'exact');
const tClosed = voice.on(2, 'closed-form');

const t3 = voice.at(3);
const tMelts = voice.on(3, 'melts');
const tFeatureless = voice.on(3, 'featureless');
const tPure = voice.on(3, 'pure noise');
const tEveryData = voice.on(3, 'Every dataset');
const tSame = voice.on(3, 'same place');
const tPoint = voice.on(3, 'That is the point');

const t4 = voice.at(4);
const tRun = voice.on(4, 'run');
const tBackward = voice.on(4, 'backward');
const tSliver = voice.on(4, 'sliver');
const tThousand = voice.on(4, 'thousand');
const tTwenty = voice.on(4, 'twenty');

const tCondenses = voice.on(5, 'condenses');
const tStatic = voice.on(5, 'static');
const tNoBottle = voice.on(5, 'no bottleneck');
const tNoDet = voice.on(5, 'no detective');
const tMany = voice.on(5, 'many small');

const t6 = voice.at(6);
const tFamily = voice.on(6, 'family');
const tFrame = voice.on(6, 'one frame');
const tBranch = voice.on(6, 'Every branch');
const tTurn = voice.on(6, 'turn noise into data');
const tSpends = voice.on(6, 'spends');
const tCompute6 = voice.on(6, 'compute');

const t7 = voice.at(7);
const tTraining = voice.on(7, 'training');
const tDecodes = voice.on(7, 'decodes once');
const tBlurry = voice.on(7, 'slightly blurry');
const tBound = voice.on(7, 'likelihood bound');

const t8 = voice.at(8);
const tOnePass8 = voice.on(8, 'one pass');
const tSharper = voice.on(8, 'sharper');
const tPaid = voice.on(8, 'paid');
const tNoLik = voice.on(8, 'no likelihood');
const tModes = voice.on(8, 'modes');
const tVanish = voice.on(8, 'vanish');

const t9 = voice.at(9);
const tLanguage = voice.on(9, 'language');
const tCompute9 = voice.on(9, 'compute');
const tPiece = voice.on(9, 'piece by piece');
const tConditioned = voice.on(9, 'conditioned');
const tExact9 = voice.on(9, 'Exact probabilities');
const tLong = voice.on(9, 'long walk');

const t10 = voice.at(10);
const tDiffusion = voice.on(10, 'diffusion');
const tUpTo = voice.on(10, 'up to a thousand');
const tDenoising = voice.on(10, 'denoising');
const tSample10 = voice.on(10, 'sample');
const tStable = voice.on(10, 'stable training');
const tSharp = voice.on(10, 'sharp output');
const tGenTime = voice.on(10, 'generation time');

const t11 = voice.at(11);
const tFour = voice.on(11, 'four strategies');
const tFit = voice.on(11, 'fit a density');
const tOrganize = voice.on(11, 'organize');
const tHire = voice.on(11, 'hire a critic');
const tReverse = voice.on(11, 'reverse decay');
const tTrainStab = voice.on(11, 'training stability');
const tQuality = voice.on(11, 'sample quality');
const tCompute11 = voice.on(11, 'compute');

const t12 = voice.at(12);
const tSameMove = voice.on(12, 'same move');
const tChapterOne = voice.on(12, 'chapter one');
const tLikely = voice.on(12, 'make the data likely');
const tAdv = voice.on(12, 'adversarial');
const tDifferent = voice.on(12, 'different game');
const tCritic = voice.on(12, 'critic');

// ── the exact forward-noising formula: x_t = √ᾱ_t x₀ + √(1−ᾱ_t) ε, with a cosine schedule ᾱ(t) = cos²(πt/2)
// and one fixed, seeded standard-normal ε per point ──
const abar = (t: number) => Math.cos((clamp01(t) * Math.PI) / 2) ** 2;
const EPS: P[] = (() => {
  const g = gaussian(mulberry32(113));
  return SPIRAL.map(() => [g(), g()] as P);
})();
const SP_C: P = (() => {
  const xs = SPIRAL.map((p) => p[0]);
  const ys = SPIRAL.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
})();
const noisedP = (x0: P, e: P, t: number): P => {
  const a = Math.sqrt(abar(t));
  const b = Math.sqrt(1 - abar(t));
  return [a * x0[0] + b * e[0], a * x0[1] + b * e[1]];
};
/** the one point whose path from x₀ to ε is drawn */
const HI = (() => {
  let best = 0;
  let bv = -Infinity;
  SPIRAL.forEach((x, i) => {
    const e = EPS[i];
    const v = e[1] > 1.0 && e[1] < 1.9 && e[0] < -0.6 && e[0] > -1.8 && x[0] > 1.0 && x[1] > -0.6 ? Math.hypot(e[0] - x[0], e[1] - x[1]) : -Infinity;
    if (v > bv) {
      bv = v;
      best = i;
    }
  });
  return best;
})();

// two other data sets that melt into the same cloud: a ring and a smile, with their own seeded ε
const RING: P[] = (() => {
  const r = mulberry32(31);
  const g = gaussian(r);
  return Array.from({ length: 80 }, () => {
    const th = r() * 2 * Math.PI;
    const rad = 1.3 + 0.07 * g();
    return [rad * Math.cos(th), rad * Math.sin(th)] as P;
  });
})();
const SMILE: P[] = (() => {
  const r = mulberry32(33);
  const g = gaussian(r);
  const out: P[] = [];
  for (let i = 0; i < 60; i++) {
    const th = ((200 + r() * 140) * Math.PI) / 180;
    out.push([1.4 * Math.cos(th) + 0.06 * g(), 1.4 * Math.sin(th) + 0.4 + 0.06 * g()]);
  }
  for (let i = 0; i < 20; i++) out.push([(i < 10 ? -0.55 : 0.55) + 0.1 * g(), 0.75 + 0.1 * g()]);
  return out;
})();
const EPS2: P[] = (() => {
  const g = gaussian(mulberry32(278));
  return Array.from({ length: 160 }, () => [g(), g()] as P);
})();

// ── the noise clock ────────────────────────────────────────────────────────
const STEP = 0.02;
/** forward: a little more noise at every step, then the melt */
const fwdAt = (T: number) =>
  keyed(T, [
    [tDestroy, 0],
    [tMix, 0.04],
    [t3, 0.36],
    [tMelts, 0.42],
    [tPure + 0.3, 1],
  ]);
const BACK_END = tStatic;
/** backward: 1000 denoising steps at a steady rate */
const backStep = (T: number) => 1000 * clamp01((T - tRun) / (BACK_END - tRun));
function noiseAt(T: number): number {
  if (T < tRun) {
    const f = fwdAt(T);
    return T < tMelts ? ticked(f / STEP) * STEP : f;
  }
  return 1 - backStep(T) / 1000;
}

// ── the board ──────────────────────────────────────────────────────────────
const AX0 = 600;
const AX1 = 1160;
const xl = (p: number) => AX0 + (Math.log10(p) / 3) * (AX1 - AX0);
const LX0 = 290;
const LX1 = 1215;
const LH = 82;
const Y_GAN = 230;
const Y_VAE = 325;
const Y_AR = 420;
const Y_DIFF = 515;
const LANES = [
  { name: 'GAN', color: ORANGE, y: Y_GAN, strat: 'hire a critic', tStrat: tHire, lit: [t8, t9] },
  { name: 'VAE', color: TEAL, y: Y_VAE, strat: 'organize a latent space', tStrat: tOrganize, lit: [t7, t8] },
  { name: 'autoregressive', color: VIOLET, y: Y_AR, strat: 'fit a density', tStrat: tFit, lit: [t9, t10] },
  { name: 'diffusion', color: BLUE, y: Y_DIFF, strat: 'reverse decay', tStrat: tReverse, lit: [t10, t11] },
] as const;
const AR_N = 16;
const AR_DT = 0.48;
const THUMB: P = [150, 470];
const RINGS_AT: P = [150, 120];

// ── the timeline ───────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

const SLOTS = [150, 395, 640, 885, 1130];
const TW = 215;
const TH = 156;
const TCY = 300;

/** a highlight bar behind a piece of text, sized from its length */
function hiRect(key: string, x: number, y: number, text: string, size: number, color: string, a: number) {
  if (a <= 0.01) return null;
  const w = text.length * size * 0.52 + 16;
  return <rect key={key} x={x - 8} y={y - size * 0.75} width={w} height={size * 1.5} rx={8} fill={rgba(color, 0.28 * a)} />;
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const out: ReactElement[] = [];

  // ── L0–L1: the four chapters as tiles, then the fifth slot ──
  const leave = (i: number) => win(T, tWatch + i * 0.12, 1.2, ease.move);
  const tileTimes = [tThree, tBottleneck, tWalkable, tForgery];
  const labels = ['fit rings', 'bottleneck', 'latent space', 'forger game'];
  SLOTS.forEach((cx0, i) => {
    const slot = win(T, 0.2 + i * 0.25, 0.8);
    const lv = i < 4 ? leave(i) : win(T, tWatch, 0.9, ease.move);
    const a = slot * (1 - lv);
    if (a <= 0.01) return;
    const cx = cx0 - (i < 4 ? 260 * lv : 0);
    const filled = i < 4 ? win(T, tileTimes[i], 0.7) : win(T, tFamous, 0.6);
    out.push(
      <g key={`slot${i}`} opacity={a}>
        <rect x={cx - TW / 2} y={TCY - TH / 2} width={TW} height={TH} rx={14} fill="rgba(140,160,190,0.05)" stroke="rgba(160,180,200,0.4)" strokeWidth={1.6} strokeDasharray={filled > 0.5 ? undefined : '7 6'} />
        <Txt x={cx} y={TCY - TH / 2 - 26} size={24} color={DIM}>
          {String(i + 1)}
        </Txt>
      </g>,
    );
    if (i < 4 && filled > 0.01) {
      const pic =
        i === 0 ? (
          <RingsMini cx={cx} cy={TCY} w={TW} h={TH} />
        ) : i === 1 ? (
          <LineMini cx={cx} cy={TCY} w={TW} h={TH} />
        ) : i === 2 ? (
          <BellMini cx={cx} cy={TCY} w={TW} h={TH} />
        ) : (
          <g>
            <HumpsMini cx={cx} cy={TCY + 8} w={TW} h={TH * 0.82} blur={false} />
            <Forger x={cx - TW / 2 + 24} y={TCY - TH / 2 + 24} r={15} />
            <Detective x={cx + TW / 2 - 24} y={TCY - TH / 2 + 24} r={15} />
          </g>
        );
      out.push(
        <g key={`tile${i}`} opacity={a * filled}>
          <Tile cx={cx} cy={TCY} w={TW} h={TH} label={labels[i]} stroke="none">
            {pic}
          </Tile>
        </g>,
      );
    }
  });
  const q = win(T, tMissing, 0.5, ease.pop) * (1 - win(T, tWatch, 0.6, ease.move));
  if (q > 0.01) {
    out.push(
      <Txt key="q" x={1130} y={TCY + TH / 2 + 32} size={48} weight={700} color={BLUE} opacity={Math.min(1, q)}>
        ?
      </Txt>,
    );
  }
  const wholeTag = win(T, tWhole, 0.6) * (1 - win(T, tCentral, 0.6, ease.move));
  if (wholeTag > 0.01) {
    out.push(
      <Txt key="whole" x={1236} y={TCY + TH / 2 + 84} size={22} color={DIM} anchor="end" opacity={wholeTag}>
        a whole chapter on diffusion
      </Txt>,
    );
  }
  // the other tiles dim while the narrator declines to rebuild it
  void tRebuild;

  // ── the hero spiral: one frame of reference that moves from the tile to the stage, lifts, then shrinks away ──
  const t = noiseAt(T);
  const g = win(T, tWatch, 1.6, ease.move);
  const lift = win(T, tNoBottle - 1.6, 1.2, ease.move);
  const shrink = win(T, t6 + 0.1, 1.4, ease.move);
  let hcx = lerp(1130, 640, g);
  let hcy = lerp(TCY, 345, g);
  let hk = lerp(50, 122, g) * (1 + 0.03 * clamp01((T - tWatch) / 50));
  hcy = lerp(hcy, 300, lift);
  hk = lerp(hk, 108, lift);
  hcx = lerp(hcx, THUMB[0], shrink);
  hcy = lerp(hcy, THUMB[1], shrink);
  hk = lerp(hk, 36, shrink);
  // in the corner the spiral breathes a little noise, and in L10 runs its film once more
  let tt = t;
  if (shrink > 0) {
    const breathe = 0.06 + 0.05 * Math.sin((T - t6) * 0.9) ** 2;
    const film = T < tUpTo ? win(T, tDiffusion, 2.3, ease.move) : 1 - clamp01((T - tUpTo) / (tSample10 + 0.4 - tUpTo));
    const inFilm = T > tDiffusion && T < tSample10 + 0.4 ? 1 : 0;
    tt = lerp(t, inFilm ? Math.max(breathe, film) : breathe, shrink);
  }
  const ha = Math.sqrt(abar(tt));
  const hK = hk * (0.754 + 0.246 * ha);
  const heroMap = (p: P, aCur = ha, K = hK): P => [hcx + K * (p[0] - aCur * SP_C[0]), hcy - K * (p[1] - aCur * SP_C[1])];
  const heroIn = win(T, tFamous, 0.2);
  if (heroIn > 0.01) {
    const pts: ReactElement[] = [];
    const r = lerp(lerp(2.3, 4.6, g), 2.2, shrink);
    const glowA = 0.35 + 0.4 * blip(T, tRecasts, 1.6) + 0.3 * blip(T, tCondenses, 1.8);
    SPIRAL.forEach((x0, i) => {
      const drawIn = clamp01((T - tFamous - (i / SPIRAL.length) * 1.4) / 0.3);
      if (drawIn <= 0) return;
      const [x, y] = heroMap(noisedP(x0, EPS[i], tt));
      pts.push(<circle key={i} cx={x} cy={y} r={r * drawIn} fill={BLUE} opacity={0.92} />);
    });
    out.push(
      <g key="hero">
        {g > 0.01 && shrink < 0.99 && (
          <circle cx={hcx} cy={hcy} r={hk * 2.2} fill={`url(#${UID}-blue)`} opacity={glowA * g * (1 - shrink)} />
        )}
        {pts}
      </g>,
    );
  }
  // the corner frame around the shrunk spiral
  const thumbF = win(T, t6 + 1.0, 0.6);
  if (thumbF > 0.01) {
    out.push(<rect key="thumbF" x={THUMB[0] - 100} y={THUMB[1] - 70} width={200} height={140} rx={14} fill="none" stroke="rgba(160,180,200,0.35)" strokeWidth={1.6} opacity={thumbF} />);
  }

  // banner: one central move
  const central = win(T, tCentral, 0.6) * (1 - win(T, tExact - 0.4, 0.5, ease.move));
  if (central > 0.01) {
    out.push(
      <Txt key="central" x={640} y={64} size={40} weight={700} opacity={central}>
        one central move
      </Txt>,
    );
  }
  // the formula, and its promise
  const formula = win(T, tExact, 0.6) * (1 - win(T, tEveryData, 0.6, ease.move));
  if (formula > 0.01) {
    out.push(
      <g key="formula">
        <MathLabel tex={'x_t = \\sqrt{\\bar\\alpha_t}\\,x_0 + \\sqrt{1-\\bar\\alpha_t}\\;\\varepsilon'} x={640} y={62} fontSize={40} color={INK} opacity={formula} />
        <Txt x={640} y={116} size={24} color={SOFT} opacity={formula * win(T, tClosed + 0.6, 0.5)}>
          the exact formula, not a sketch
        </Txt>
      </g>,
    );
  }
  // one point's path from x₀ toward its ε
  const path = win(T, tClosed, 0.6) * (1 - win(T, tEveryData - 0.2, 0.6, ease.move));
  if (path > 0.01) {
    let d = '';
    for (let k = 0; k <= 30; k++) {
      const [x, y] = heroMap(noisedP(SPIRAL[HI], EPS[HI], k / 30));
      d += `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    const s0 = heroMap(SPIRAL[HI]);
    const s1 = heroMap(EPS[HI]);
    const cur = heroMap(noisedP(SPIRAL[HI], EPS[HI], tt));
    out.push(
      <g key="path" opacity={path}>
        <path d={d} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="5 6" />
        <circle cx={s0[0]} cy={s0[1]} r={9} fill="none" stroke={INK} strokeWidth={2} />
        <circle cx={s1[0]} cy={s1[1]} r={9} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="3 3" />
        <circle cx={cur[0]} cy={cur[1]} r={7} fill={INK} />
        <Txt x={s0[0] + 20} y={s0[1] + 4} size={28} anchor="start">
          x₀
        </Txt>
        <Txt x={s1[0] - 18} y={s1[1] - 4} size={30} anchor="end">
          ε
        </Txt>
      </g>,
    );
  }

  // ── the noise badge ──
  const badge = win(T, tDestroy, 0.6) * (1 - win(T, tStatic + 0.8, 0.6, ease.move));
  if (badge > 0.01) {
    const ab = abar(t);
    out.push(
      <g key="badge" opacity={badge}>
        <Txt x={1090} y={196} size={24} color={DIM}>
          noise level
        </Txt>
        <Txt x={1090} y={240} size={42} font={mono} color={INK}>
          {`t = ${fmt(t, 2)}`}
        </Txt>
        <MathLabel tex={`\\bar\\alpha_t = ${ab.toFixed(2)}`} x={1090} y={288} fontSize={28} color={SOFT} />
        <rect x={1010} y={318} width={160} height={10} rx={5} fill="rgba(160,180,200,0.18)" />
        <rect x={1010} y={318} width={160 * t} height={10} rx={5} fill={BLUE} />
      </g>,
    );
  }
  const counter = win(T, tBackward, 0.6) * (1 - win(T, t6, 0.6, ease.move));
  if (counter > 0.01) {
    const n = Math.round(backStep(T));
    const thou = blip(T, tThousand, 1.2);
    out.push(
      <g key="counter" opacity={counter}>
        <Txt x={1090} y={392} size={26} color={INK}>
          denoise: 1000 steps
        </Txt>
        <Txt x={1090} y={436} size={36} font={mono} color={BLUE} opacity={1}>
          {`step ${n}`}
        </Txt>
        {thou > 0.01 && <rect x={970} y={372} width={240} height={40} rx={10} fill="none" stroke={INK} strokeWidth={2} opacity={thou} />}
        <Txt x={1090} y={498} size={22} color={SOFT} opacity={win(T, tTwenty - 1.2, 0.5)}>
          later samplers:
        </Txt>
        <Txt x={1090} y={530} size={28} font={mono} color={SOFT} opacity={win(T, tTwenty, 0.5)}>
          20 to 100 steps
        </Txt>
      </g>,
    );
  }
  void tSliver;
  void tEvery;
  void tFeatureless;

  // ── every dataset ends in the same place ──
  const others = win(T, tEveryData, 0.7) * (1 - win(T, tPoint, 1.0, ease.move));
  if (others > 0.01) {
    const tr = keyed(T, [
      [tEveryData + 1.6, 0],
      [tSame, 1],
    ]);
    const a = Math.sqrt(abar(tr));
    const pts: ReactElement[] = [];
    [
      { set: RING, c: [200, 220] as P, col: '#c4b5fd', off: 0 },
      { set: SMILE, c: [200, 455] as P, col: '#fde68a', off: 80 },
    ].forEach(({ set, c, col, off }, si) => {
      set.forEach((x0, i) => {
        const p = noisedP(x0, EPS2[off + i], tr);
        const pan: P = [c[0] + 46 * p[0], c[1] - 46 * p[1]];
        const main = heroMap(p, 0, hk * 0.754);
        const u = 1 - a;
        pts.push(<circle key={`${si}-${i}`} cx={lerp(pan[0], main[0], u)} cy={lerp(pan[1], main[1], u)} r={3.4} fill={col} opacity={0.85} />);
      });
    });
    out.push(
      <g key="others" opacity={others}>
        {pts}
      </g>,
    );
  }
  const sameL = win(T, tSame, 0.6) * (1 - win(T, tBackward, 0.6, ease.move));
  if (sameL > 0.01) {
    out.push(
      <Txt key="sameL" x={640} y={64} size={36} weight={700} opacity={sameL}>
        every dataset ends as the same cloud
      </Txt>,
    );
  }
  const pureL = win(T, tPure, 0.5) * (1 - win(T, tEveryData, 0.5, ease.move));
  if (pureL > 0.01) {
    out.push(
      <Txt key="pure" x={640} y={600 - 22} size={30} color={SOFT} opacity={pureL}>
        pure noise
      </Txt>,
    );
  }

  // ── L5: what it bought ──
  const boughtOut = 1 - win(T, t6, 0.6, ease.move);
  const nb = win(T, tNoBottle, 0.6) * boughtOut;
  const nd = win(T, tNoDet, 0.6) * boughtOut;
  if (nb > 0.01) {
    const strike = win(T, tNoBottle + 0.5, 0.4, ease.draw);
    out.push(
      <g key="nb" opacity={nb}>
        <rect x={135} y={160} width={120} height={84} rx={12} fill="rgba(140,160,190,0.07)" stroke="rgba(160,180,200,0.35)" strokeWidth={1.5} />
        <LineMini cx={195} cy={202} w={120} h={84} />
        <line x1={128} y1={252} x2={lerp(128, 262, strike)} y2={lerp(252, 152, strike)} stroke={RED} strokeWidth={5} strokeLinecap="round" />
        <Txt x={195} y={278} size={24} color={INK}>
          no bottleneck to design
        </Txt>
      </g>,
    );
  }
  if (nd > 0.01) {
    const strike = win(T, tNoDet + 0.5, 0.4, ease.draw);
    out.push(
      <g key="nd" opacity={nd}>
        <rect x={135} y={322} width={120} height={84} rx={12} fill="rgba(140,160,190,0.07)" stroke="rgba(160,180,200,0.35)" strokeWidth={1.5} />
        <Detective x={195} y={364} r={28} />
        <line x1={128} y1={414} x2={lerp(128, 262, strike)} y2={lerp(414, 314, strike)} stroke={RED} strokeWidth={5} strokeLinecap="round" />
        <Txt x={195} y={440} size={24} color={INK}>
          no detective to balance
        </Txt>
      </g>,
    );
  }
  const many = win(T, tMany, 0.6) * boughtOut;
  if (many > 0.01) {
    const levels = [1, 0.75, 0.5, 0.25, 0];
    const xs = [290, 440, 590, 740, 890];
    const pts: ReactElement[] = [];
    levels.forEach((lv, j) => {
      const a = clamp01((T - tMany - j * 0.25) / 0.4);
      if (a <= 0) return;
      const sa = Math.sqrt(abar(lv));
      const kk = 15 * (0.754 + 0.246 * sa);
      pts.push(<rect key={`m${j}`} x={xs[j] - 60} y={510} width={120} height={84} rx={10} fill="rgba(140,160,190,0.06)" stroke="rgba(160,180,200,0.3)" strokeWidth={1.2} opacity={a} />);
      SPIRAL.forEach((x0, i) => {
        if (i % 4) return;
        const p = noisedP(x0, EPS[i], lv);
        pts.push(<circle key={`m${j}-${i}`} cx={xs[j] + kk * (p[0] - sa * SP_C[0])} cy={552 - kk * (p[1] - sa * SP_C[1])} r={1.6} fill={BLUE} opacity={a} />);
      });
      if (j < 4) {
        const b = clamp01((T - tMany - j * 0.25 - 0.3) / 0.4);
        pts.push(<path key={`ar${j}`} d={`M${xs[j] + 64} 552 h26 m-8 -7 l8 7 l-8 7`} fill="none" stroke={SOFT} strokeWidth={2} opacity={b} />);
      }
    });
    out.push(
      <g key="many" opacity={many}>
        {pts}
        <Txt x={590} y={480} size={28} color={INK}>
          many small denoising problems
        </Txt>
      </g>,
    );
  }

  // ── L6 onward: the board ──
  if (T > tFamily - 0.2) {
    const board: ReactElement[] = [];
    const frame = win(T, tFrame, 0.7);
    board.push(<rect key="frame" x={LX0 - 12} y={178} width={LX1 - LX0 + 24} height={390} rx={18} fill="none" stroke="rgba(160,180,200,0.3)" strokeWidth={1.6} opacity={frame} />);

    // the axis: passes per sample, on a log scale
    const axIn = win(T, tSpends, 0.8, ease.draw);
    const tagsOut = 1 - win(T, t12, 0.8, ease.move);
    // at the four strategies the long tags fold into short ones
    const cmp = win(T, tFour - 0.5, 0.6, ease.move);
    const det = 1 - cmp;
    const shortA = cmp * tagsOut;
    if (axIn > 0.01) {
      board.push(<line key="ax" x1={AX0} y1={168} x2={lerp(AX0, AX1, axIn)} y2={168} stroke={SOFT} strokeWidth={2} />);
      [1, 10, 100, 1000].forEach((p, i) => {
        const a = win(T, tCompute6 + i * 0.15, 0.4);
        if (a <= 0.01) return;
        board.push(
          <g key={`tk${p}`} opacity={a}>
            <line x1={xl(p)} y1={162} x2={xl(p)} y2={174} stroke={SOFT} strokeWidth={2} />
            <line x1={xl(p)} y1={180} x2={xl(p)} y2={556} stroke={SOFT} strokeWidth={1} strokeDasharray="3 7" opacity={0.25} />
            <Txt x={xl(p)} y={144} size={24} font={mono} color={SOFT}>
              {String(p)}
            </Txt>
          </g>,
        );
      });
      board.push(
        <Txt key="axcap" x={1200} y={106} size={22} color={DIM} anchor="end" opacity={win(T, tCompute6, 0.5) * det}>
          {T > tDenoising ? 'passes per sample · log scale' : 'passes per sample'}
        </Txt>,
      );
    }

    // the lanes
    const fourLit = win(T, tFour, 0.6) * (1 - win(T, t12, 0.8));
    LANES.forEach((ln, i) => {
      const a = win(T, tFamily + 0.2 * i, 0.6);
      if (a <= 0.01) return;
      const own = Math.min(win(T, ln.lit[0] + 0.2, 0.6), 1 - win(T, ln.lit[1], 0.6, ease.move));
      const sweep = blip(T, tBranch + i * 0.35, 1.0);
      const lit = Math.max(own, fourLit, sweep);
      const stratA = win(T, ln.tStrat, 0.5);
      const langA = ln.name === 'autoregressive' ? win(T, tLanguage, 0.5) * (1 - win(T, t10, 0.6, ease.move)) : 0;
      const nameY = ln.y - 13 * Math.max(stratA, langA);
      const rose = ln.name === 'GAN' ? win(T, tDifferent, 0.6) : 0;
      board.push(
        <g key={`lane${i}`} opacity={a}>
          <rect
            x={LX0}
            y={ln.y - LH / 2}
            width={LX1 - LX0}
            height={LH}
            rx={12}
            fill={rgba(ln.color, 0.05 + 0.09 * lit)}
            stroke={rose > 0.01 ? rgba(ROSE, 0.3 + 0.6 * rose) : rgba(ln.color, 0.22 + 0.45 * lit)}
            strokeWidth={1.6 + rose}
            strokeDasharray={rose > 0.5 ? '8 6' : undefined}
          />
          <Txt x={LX0 + 20} y={nameY} size={30} weight={700} color={ln.color} anchor="start">
            {ln.name}
          </Txt>
          <Txt x={LX0 + 20} y={ln.y + 20} size={22} color={ln.color} anchor="start" opacity={stratA}>
            {ln.strat}
          </Txt>
        </g>,
      );
    });

    const hlStab = blip(T, tTrainStab, 1.7);
    const hlQual = blip(T, tQuality, 1.7);
    const hlComp = blip(T, tCompute11, 1.6);

    // VAE: pays at training, decodes once
    {
      const y = Y_VAE;
      const mk = win(T, tDecodes, 0.5, ease.pop);
      if (mk > 0.01) board.push(<circle key="vmk" cx={xl(1)} cy={y} r={10 * Math.min(1.2, mk) * (1 + 0.4 * hlComp)} fill={TEAL} stroke="#fff" strokeWidth={1.5} />);
      const A = win(T, tTraining, 0.5) * (1 - win(T, t8, 0.6, ease.move));
      if (A > 0.01) {
        board.push(
          <Txt key="vA" x={632} y={y - 14} size={24} color={INK} anchor="start" opacity={A}>
            {T > tDecodes ? 'pay at training, decode once' : 'pay at training'}
          </Txt>,
        );
      }
      const B = win(T, tBlurry, 0.5) * det;
      if (B > 0.01) {
        const text = T > tBound ? 'slightly blurry · likelihood bound' : 'slightly blurry';
        const yb = lerp(y + 16, y, win(T, t8, 0.6, ease.move));
        board.push(
          <g key="vB" opacity={B}>
            <Txt x={632} y={yb} size={22} color={SOFT} anchor="start">
              {text}
            </Txt>
          </g>,
        );
      }
      const gl = win(T, tBlurry, 0.6) * tagsOut;
      if (gl > 0.01) {
        const dots: P[] = [
          [-30, -8],
          [-12, 10],
          [4, -12],
          [18, 6],
          [34, -4],
          [-2, 2],
          [26, 14],
        ];
        board.push(
          <g key="vgl" opacity={gl} filter={`url(#${UID}-blur)`}>
            {dots.map(([dx, dy], k) => (
              <circle key={k} cx={1110 + dx} cy={y + dy} r={6} fill={TEAL} />
            ))}
          </g>,
        );
      }
    }

    // GAN: one pass, sharper, but no likelihood and modes can vanish
    {
      const y = Y_GAN;
      const mk = win(T, tOnePass8, 0.5, ease.pop);
      if (mk > 0.01) board.push(<circle key="gmk" cx={xl(1)} cy={y} r={10 * Math.min(1.2, mk) * (1 + 0.4 * hlComp)} fill={ORANGE} stroke="#fff" strokeWidth={1.5} />);
      const A = win(T, tOnePass8, 0.5) * det;
      if (A > 0.01) {
        const text = T > tSharper ? '1 pass, sharper' : '1 pass';
        board.push(
          <g key="gA" opacity={A}>
            <Txt x={632} y={y - 14} size={24} color={INK} anchor="start">
              {text}
            </Txt>
          </g>,
        );
      }
      const B = win(T, tPaid, 0.5) * det;
      if (B > 0.01) {
        const text = T > tModes ? 'no likelihood · modes can vanish' : T > tNoLik ? 'no likelihood' : 'paid in stability';
        board.push(
          <g key="gB" opacity={B}>
            <Txt x={632} y={y + 16} size={22} color={RED} anchor="start">
              {text}
            </Txt>
          </g>,
        );
      }
      const gl = win(T, t8 + 0.3, 0.6) * tagsOut;
      if (gl > 0.01) {
        const x0 = 1050;
        const x1 = 1170;
        const base = y + 22;
        const xx = (v: number) => lerp(x0, x1, (v + 4) / 8);
        const gone = win(T, tVanish, 0.9, ease.move);
        const flash = blip(T, tVanish - 0.2, 0.9);
        const model = (v: number) => (1 - gone) * 0.5 * normPdf(v, -2, 0.5) + 0.5 * normPdf(v, 2, 0.5) * (1 + gone);
        let d = '';
        let r = '';
        for (let k = 0; k <= 48; k++) {
          const v = -4 + (8 * k) / 48;
          d += `${k ? 'L' : 'M'}${xx(v).toFixed(1)} ${(base - 46 * model(v)).toFixed(1)}`;
          r += `${k ? 'L' : 'M'}${xx(v).toFixed(1)} ${(base - 46 * (0.5 * normPdf(v, -2, 0.5) + 0.5 * normPdf(v, 2, 0.5))).toFixed(1)}`;
        }
        board.push(
          <g key="ggl" opacity={gl}>
            <path d={r} fill="none" stroke={GREY} strokeWidth={1.5} strokeDasharray="3 4" />
            <path d={d} fill="none" stroke={ORANGE} strokeWidth={3} />
            {flash > 0.01 && <circle cx={xx(-2)} cy={base - 18} r={20} fill="none" stroke={RED} strokeWidth={2.5} opacity={flash} />}
            <line x1={x0} y1={base} x2={x1} y2={base} stroke={SOFT} strokeWidth={1.2} />
          </g>,
        );
      }
    }

    // autoregressive: one piece at a time, each conditioned on everything so far
    {
      const y = Y_AR;
      const lang = win(T, tLanguage, 0.5) * (1 - win(T, t10, 0.6, ease.move));
      if (lang > 0.01) {
        board.push(
          <Txt key="lang" x={LX0 + 20} y={y + 22} size={20} color={SOFT} anchor="start" opacity={lang}>
            how language models work
          </Txt>,
        );
      }
      const shown = clamp01((T - tCompute9) / (AR_N * AR_DT)) * AR_N;
      const nBox = Math.min(AR_N, Math.floor(shown + 1e-6));
      const bx = (k: number) => 622 + k * 34;
      const by = y - 6;
      const pulse = hlComp;
      for (let k = 0; k < nBox + 1 && k < AR_N; k++) {
        const a = clamp01((T - tCompute9 - k * AR_DT) / 0.25);
        if (a <= 0) continue;
        board.push(
          <rect key={`b${k}`} x={bx(k) - 10} y={by - 10 - 3 * pulse} width={20} height={20} rx={4} fill={rgba(VIOLET, 0.3 + 0.3 * pulse)} stroke={VIOLET} strokeWidth={1.8} opacity={a} />,
        );
        if (k > 0) {
          board.push(<line key={`c${k}`} x1={bx(k - 1) + 10} y1={by} x2={bx(k) - 10} y2={by} stroke={VIOLET} strokeWidth={1.4} opacity={a * 0.6} />);
        }
      }
      // the newest piece looks back at all the earlier ones
      const cond = win(T, tConditioned, 0.5) * (1 - win(T, t10 + 0.5, 0.6, ease.move));
      if (cond > 0.01 && nBox > 1) {
        const k = Math.min(AR_N - 1, nBox - 1);
        const fresh = clamp01((T - tCompute9 - k * AR_DT) / 0.3);
        for (let j = 0; j < k; j++) {
          const x1 = bx(k);
          const x0 = bx(j);
          const h = 8 + (x1 - x0) * 0.14;
          board.push(
            <path key={`arc${j}`} d={`M${x1} ${by - 10} Q${(x0 + x1) / 2} ${by - 10 - h} ${x0} ${by - 10}`} fill="none" stroke={VIOLET} strokeWidth={1.3} opacity={cond * fresh * 0.75} />,
          );
        }
      }
      const walk = win(T, tLong, 0.6);
      if (walk > 0.01) {
        board.push(
          <Txt key="dots" x={bx(AR_N - 1) + 34} y={by} size={30} color={VIOLET} anchor="start" opacity={walk}>
            …
          </Txt>,
        );
      }
      const tagA = win(T, tPiece, 0.5) * det;
      if (tagA > 0.01) {
        const text = T > tLong ? 'exact probabilities · a long walk' : T > tExact9 ? 'exact probabilities' : 'one piece at a time';
        board.push(
          <g key="arT" opacity={tagA}>
            <Txt x={612} y={y + 24} size={22} color={SOFT} anchor="start">
              {text}
            </Txt>
          </g>,
        );
      }
    }

    // diffusion: up to a thousand passes per sample
    {
      const y = Y_DIFF;
      const p = clamp01((T - tUpTo) / (tSample10 - tUpTo));
      if (p > 0) {
        const xe = lerp(AX0, AX1, p);
        const gen = blip(T, tGenTime, 1.4) + hlComp;
        board.push(
          <g key="dbar">
            <rect x={AX0} y={y - 16 - 2 * gen} width={xe - AX0} height={18 + 4 * gen} rx={6} fill={BLUE} opacity={0.85} />
            <circle cx={xe} cy={y - 7} r={4} fill="#fff" opacity={p < 1 ? 1 : 0} />
          </g>,
        );
        const pass = Math.round(10 ** (3 * p));
        if (p < 1 || T < tSample10 + 1.2) {
          board.push(
            <Txt key="dct" x={Math.min(xe + 14, 1150)} y={y - 34} size={24} font={mono} color={BLUE} anchor="start" opacity={1 - win(T, tSample10 + 0.8, 0.5)}>
              {String(pass)}
            </Txt>,
          );
        }
      }
      const band = win(T, tSample10, 0.6) * det;
      if (band > 0.01) {
        board.push(
          <g key="band" opacity={band}>
            <rect x={xl(20)} y={y - 20} width={xl(100) - xl(20)} height={26} rx={6} fill="rgba(255,255,255,0.22)" stroke="#fff" strokeWidth={1.5} />
            <Txt x={(xl(20) + xl(100)) / 2} y={y - 34} size={20} color={INK}>
              later: 20–100
            </Txt>
          </g>,
        );
      }
      const tag = win(T, tStable, 0.5) * det;
      if (tag > 0.01) {
        const text = T > tSharp ? 'stable training · sharp output' : 'stable training';
        board.push(
          <g key="dT" opacity={tag}>
            <Txt x={612} y={y + 24} size={22} color={SOFT} anchor="start">
              {text}
            </Txt>
          </g>,
        );
      }
    }

    // the short tags, each lit when its trade-off is named
    if (shortA > 0.01) {
      (
        [
          ['sG', 632, Y_GAN, 'sharp · unstable', ORANGE, Math.max(hlStab, hlQual)],
          ['sV', 632, Y_VAE, 'slightly blurry', TEAL, hlQual],
          ['sA', 612, Y_AR + 24, 'exact · slow', VIOLET, hlComp],
          ['sD', 612, Y_DIFF + 24, 'stable · sharp', BLUE, Math.max(hlStab, hlQual)],
        ] as [string, number, number, string, string, number][]
      ).forEach(([k, x, y, text, col, h]) => {
        board.push(
          <g key={k} opacity={shortA}>
            {hiRect(`${k}h`, x, y, text, 24, col, h)}
            <Txt x={x} y={y} size={24} color={INK} anchor="start">
              {text}
            </Txt>
          </g>,
        );
      });
    }

    // banners
    const turn = win(T, tTurn, 0.6) * (1 - win(T, tTrainStab - 0.5, 0.5, ease.move));
    if (turn > 0.01) {
      board.push(
        <Txt key="turn" x={640} y={62} size={40} weight={700} opacity={turn}>
          turn noise into data
        </Txt>,
      );
    }
    const trade = 1 - win(T, tSameMove, 0.6, ease.move);
    const tradeA = win(T, tTrainStab, 0.5) * trade;
    if (tradeA > 0.01) {
      const text = T > tCompute11 ? 'trades: stability · quality · compute' : T > tQuality ? 'trades: stability · quality' : 'trades: stability';
      board.push(
        <Txt key="trade" x={640} y={62} size={34} weight={700} color={INK} opacity={tradeA}>
          {text}
        </Txt>,
      );
    }
    const same = win(T, tLikely, 0.6);
    if (same > 0.01) {
      board.push(
        <Txt key="same" x={680} y={62} size={36} weight={700} color={TEAL} opacity={same}>
          same move: make the data likely
        </Txt>,
      );
    }

    // L12: chapter one's rings, joined to the three lanes that make the data likely
    const rings = win(T, tChapterOne, 0.6);
    if (rings > 0.01) {
      board.push(
        <g key="rings" opacity={rings}>
          <rect x={RINGS_AT[0] - 100} y={RINGS_AT[1] - 70} width={200} height={140} rx={14} fill="rgba(140,160,190,0.07)" stroke="rgba(160,180,200,0.35)" strokeWidth={1.6} />
          <RingsMini cx={RINGS_AT[0]} cy={RINGS_AT[1]} w={200} h={140} />
          <Txt x={RINGS_AT[0]} y={RINGS_AT[1] + 96} size={24} color={SOFT}>
            chapter 1
          </Txt>
        </g>,
      );
      [Y_VAE, Y_AR, Y_DIFF].forEach((ly, k) => {
        const u = win(T, tLikely + k * 0.3, 0.7, ease.draw);
        if (u <= 0.01) return;
        const x0 = RINGS_AT[0] + 100;
        const y0 = RINGS_AT[1] + 40;
        board.push(<line key={`ln${k}`} x1={x0} y1={y0} x2={lerp(x0, LX0, u)} y2={lerp(y0, ly, u)} stroke={TEAL} strokeWidth={3} strokeLinecap="round" />);
        if (u > 0.95) board.push(<circle key={`lnd${k}`} cx={LX0} cy={ly} r={5} fill={TEAL} />);
      });
    }
    const critic = win(T, tAdv, 0.6, ease.pop);
    if (critic > 0.01) {
      board.push(<Detective key="critic" x={1162} y={Y_GAN} r={28} opacity={Math.min(1, critic)} />);
    }
    const advL = win(T, tCritic, 0.5);
    if (advL > 0.01) {
      board.push(
        <Txt key="advL" x={632} y={Y_GAN} size={24} color={ROSE} anchor="start" opacity={advL}>
          adversarial: a critic, no likelihood
        </Txt>,
      );
    }

    const drift = 1 + 0.02 * clamp01((T - tFamily) / (D - tFamily));
    out.push(
      <g key="board" transform={`translate(750 370) scale(${drift}) translate(-750 -370)`}>
        {board}
      </g>,
    );
  }

  return (
    <g>
      <GlowDefs uid={UID} />
      <defs>
        <radialGradient id={`${UID}-blue`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={BLUE} stopOpacity={0.22} />
          <stop offset="60%" stopColor={BLUE} stopOpacity={0.06} />
          <stop offset="100%" stopColor={BLUE} stopOpacity={0} />
        </radialGradient>
        <filter id={`${UID}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={3.2} />
        </filter>
      </defs>
      {out}
    </g>
  );
}

export const vizScene = () => scene;

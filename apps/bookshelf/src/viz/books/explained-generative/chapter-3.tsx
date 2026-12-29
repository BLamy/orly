// Generative Models, chapter 3: the tilted cloud and its orange decoder line on the left, the latent axis on the
// right. The plain autoencoder's codes sit at an arbitrary scale with gaps; the VAE turns every code into a small
// cloud and pulls the clouds toward a green bell; a real training run packs them under it until their spread and
// their blur add up to the bell's; then a walker slides along the axis and two real points morph into each other.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AE_CODES,
  AE_FINAL,
  CLOUD,
  DIM,
  Detective,
  Forger,
  GREEN,
  GREY,
  GlowDefs,
  INK,
  LIT,
  NewDot,
  ORANGE,
  RED,
  ROSE,
  SOFT,
  TEAL,
  Txt,
  blip,
  clamp01,
  glow,
  keyed,
  lerp,
  mono,
  normPdf,
  realPdf,
  rgba,
  unit,
  win,
} from './cast';
import type { P } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-generative-3';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tCodes0 = voice.on(0, 'codes');
const tJust = voice.on(0, 'just numbers');

const tPick = voice.on(1, 'pick a code');
const tDecode1 = voice.on(1, 'decode');
const tGaps = voice.on(1, 'gaps');
const tGuess = voice.on(1, 'guess');

const t2 = voice.at(2);
const tVariational = voice.on(2, 'variational');
const tSmall = voice.on(2, 'small cloud');
const tMean = voice.on(2, 'mean');
const tWidth = voice.on(2, 'width');
const tBlur = voice.on(2, 'blur');

const t3 = voice.at(3);
const tTarget = voice.on(3, 'one fixed target');
const tBell = voice.on(3, 'bell curve');
const tPulls2 = voice.on(3, 'pulls#2');
const tNeedNot = voice.on(3, 'need not');

const t4 = voice.at(4);
const tTrain = voice.on(4, 'Train');
const tPlus = voice.on(4, 'plus that penalty');
const tWatch = voice.on(4, 'Watch');
const tFinds = voice.on(4, 'finds');

const t5 = voice.at(5);
const tEight = voice.on(5, 'point eight');
const tSix = voice.on(5, 'point six');
const tSquares = voice.on(5, 'squares');

const t6 = voice.at(6);
const tNear = voice.on(6, 'Near the codes');
const tGapsRemain = voice.on(6, 'Gaps can remain');
const tAdversary = voice.on(6, 'adversary');

const t7 = voice.at(7);
const tGlides = voice.on(7, 'glides');
const tStraight = voice.on(7, 'because');
const tCurved = voice.on(7, 'curved');

const t8 = voice.at(8);
const tTwoReal = voice.on(8, 'two real');
const tEncodeBoth = voice.on(8, 'encode both');
const tStraightLine = voice.on(8, 'straight line');
const tMidpoints = voice.on(8, 'decode the midpoints');
const tMorph = voice.on(8, 'morph');

const t9 = voice.at(9);
const tBlurEvery = voice.on(9, 'blur every');
const tTax = voice.on(9, 'tax');
const tSample = voice.on(9, 'sample');

const t10 = voice.at(10);
const tNextCh = voice.on(10, 'The next chapter');
const tFight = voice.on(10, 'fight');
const tForging = voice.on(10, 'forging');
const tCalling = voice.on(10, 'calling');

// ── the real VAE: linear encoder mean, one learned width, linear decoder, loss = error + KL ──
type Theta = [number, number, number, number, number];
const N = CLOUD.length;
function vaeLoss(th: Theta): number {
  const [a0, a1, d0, d1, ls] = th;
  const s2 = Math.exp(2 * ls);
  let L = 0;
  for (const x of CLOUD) {
    const mu = a0 * x[0] + a1 * x[1];
    const e0 = x[0] - d0 * mu;
    const e1 = x[1] - d1 * mu;
    L += e0 * e0 + e1 * e1 + s2 * (d0 * d0 + d1 * d1) + 0.5 * (mu * mu + s2 - 1 - 2 * ls);
  }
  return L / N;
}
const VAE_STEPS = 400;
const RUN: { th: Theta; loss: number }[] = (() => {
  let th: Theta = [0.4, -0.2, -0.1, 0.5, 0];
  const out = [{ th: [...th] as Theta, loss: vaeLoss(th) }];
  for (let it = 0; it < VAE_STEPS; it++) {
    const g = th.map((_, k) => {
      const h = 1e-5;
      const p = [...th] as Theta;
      const m = [...th] as Theta;
      p[k] += h;
      m[k] -= h;
      return (vaeLoss(p) - vaeLoss(m)) / (2 * h);
    });
    th = th.map((v, k) => v - 0.08 * g[k]) as Theta;
    out.push({ th: [...th] as Theta, loss: vaeLoss(th) });
  }
  return out;
})();
const FINAL = RUN[VAE_STEPS].th;
function thAt(f: number): Theta {
  const c = Math.max(0, Math.min(VAE_STEPS, f));
  const i = Math.min(VAE_STEPS - 1, Math.floor(c));
  const t = c - i;
  return RUN[i].th.map((v, k) => lerp(v, RUN[i + 1].th[k], t)) as Theta;
}
const lossAt = (f: number) => {
  const c = Math.max(0, Math.min(VAE_STEPS, f));
  const i = Math.min(VAE_STEPS - 1, Math.floor(c));
  return lerp(RUN[i].loss, RUN[i + 1].loss, c - i);
};
const muOf = (x: P, th: Theta) => th[0] * x[0] + th[1] * x[1];
const SIGMA = Math.exp(FINAL[4]);
const MUS = CLOUD.map((x) => muOf(x, FINAL));
const MU_SPREAD = (() => {
  const m = MUS.reduce((a, b) => a + b, 0) / N;
  return Math.sqrt(MUS.reduce((a, b) => a + (b - m) ** 2, 0) / N);
})();
const MAX_MU = Math.max(...MUS);
const LOSS0 = RUN[0].loss;
const LOSSN = RUN[VAE_STEPS].loss;
const S_TXT = MU_SPREAD.toFixed(2);
const W_TXT = SIGMA.toFixed(2);

// two real inputs for the morph: codes near −1.3 and +1.3
const pickNear = (target: number) => {
  let best = 0;
  CLOUD.forEach((_, i) => {
    if (Math.abs(MUS[i] - target) < Math.abs(MUS[best] - target)) best = i;
  });
  return best;
};
const A_IDX = pickNear(-1.3);
const B_IDX = pickNear(1.35);

// the plain autoencoder's codes: a gap to pick from, and a guess beyond them all
const AE_SORTED = [...AE_CODES].sort((a, b) => a - b);
const SCAN_ORDER = CLOUD.map((_, i) => i).sort((a, b) => AE_CODES[a] - AE_CODES[b]);
const AE_GAP: [number, number] = (() => {
  let g: [number, number] = [AE_SORTED[0], AE_SORTED[1]];
  for (let i = 1; i < AE_SORTED.length; i++) {
    if (AE_SORTED[i] - AE_SORTED[i - 1] > g[1] - g[0]) g = [AE_SORTED[i - 1], AE_SORTED[i]];
  }
  return g;
})();
const AE_PICK1 = (AE_GAP[0] + AE_GAP[1]) / 2;
const AE_PICK2 = AE_SORTED[AE_SORTED.length - 1] + 0.7;

// ── geometry ───────────────────────────────────────────────────────────────
const OX = 320;
const OY = 285;
const K = 92;
const toP = (p: P): P => [OX + p[0] * K, OY - p[1] * K];
const RY = 420; // the latent axis
const ZC = 975;
const ZK = 80;
const zX = (z: number) => ZC + z * ZK;
const aeX = (z: number) => ZC + z * 54;
const BELL_H = 240;
const CLOUD_H = 60;
const pdfY = (v: number) => RY - (v / 0.3989) * BELL_H;
const BOX: [number, number, number, number] = [50, 40, 650, 520];

function clipT(dir: P): [number, number] {
  let lo = -1e9;
  let hi = 1e9;
  const lim = (o: number, s: number, a: number, b: number) => {
    if (Math.abs(s) < 1e-9) return;
    const ta = (a - o) / s;
    const tb = (b - o) / s;
    lo = Math.max(lo, Math.min(ta, tb));
    hi = Math.min(hi, Math.max(ta, tb));
  };
  lim(OX, dir[0] * K, BOX[0], BOX[2]);
  lim(OY, -dir[1] * K, BOX[1], BOX[3]);
  return [lo, hi];
}

// the training clock
const stepAt = (T: number) =>
  keyed(T, [
    [tWatch, 0],
    [tWatch + 2.6, 25],
    [tFinds, 90],
    [t5 - 0.3, VAE_STEPS],
  ]);

// a smooth, repeatable wobble for the sampled code (z = mean + width × noise)
const eps = (T: number) => 0.62 * Math.sin(T * 2.1) + 0.45 * Math.sin(T * 3.7 + 1.3) + 0.3 * Math.sin(T * 5.3 + 0.4);

// ── the timeline ───────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function bellPath(mu: number, s: number, scale: number, x0 = -3.3, x1 = 3.3, n = 60) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const z = lerp(x0, x1, i / n);
    d += `${i ? 'L' : 'M'}${zX(z).toFixed(1)} ${(RY - (normPdf(z, mu, s) / 0.3989) * BELL_H * scale).toFixed(1)}`;
  }
  return d;
}

/** a dashed arc from a point on the latent axis to its decoded point on the line */
function Arc({ zx, to, color = SOFT, opacity = 1 }: { zx: number; to: P; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const c: P = [(zx + to[0]) / 2, Math.min(RY, to[1]) - 120];
  return <path d={`M${zx} ${RY - 6} Q${c[0]} ${c[1]} ${to[0]} ${to[1]}`} fill="none" stroke={color} strokeWidth={1.8} strokeDasharray="6 6" opacity={opacity} />;
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const out: ReactElement[] = [];

  // the VAE's state: before L2 the scene shows chapter 2's plain autoencoder
  const vaeOn = win(T, tVariational, 4.0, ease.move);
  const step = T < tWatch ? 0 : stepAt(T);
  const th = thAt(step);
  const aeDir = unit(AE_FINAL.v);
  const vaeDir = unit([th[2], th[3]]);
  const dir = unit([lerp(aeDir[0], vaeDir[0], vaeOn), lerp(aeDir[1], vaeDir[1], vaeOn)]);
  const decode = (z: number): P => toP([th[2] * z, th[3] * z]);
  const aeDecode = (z: number): P => toP([AE_FINAL.v[0] * z, AE_FINAL.v[1] * z]);

  // the end: everything gives way to the next chapter's two humps
  const gone = win(T, tNextCh, 1.0, ease.move);
  const keep = 1 - gone;

  // ── the cloud ──
  const cloud: ReactElement[] = [];
  cloud.push(<ellipse key="floor" cx={OX + 20} cy={OY} rx={330} ry={260} fill={`url(#${UID}-floor)`} />);
  const [lo, hi] = clipT(dir);
  const la = toP([lo * dir[0], lo * dir[1]]);
  const lb = toP([hi * dir[0], hi * dir[1]]);
  const tremble = blip(T, tBlur, 1.4);
  cloud.push(
    <g key="line">
      <line x1={la[0]} y1={la[1]} x2={lb[0]} y2={lb[1]} stroke={ORANGE} strokeWidth={14 + 8 * tremble} opacity={0.12} strokeLinecap="round" />
      <line x1={la[0]} y1={la[1]} x2={lb[0]} y2={lb[1]} stroke={ORANGE} strokeWidth={4.5} strokeLinecap="round" />
    </g>,
  );
  CLOUD.forEach((x, i) => {
    const [px, py] = toP(x);
    cloud.push(<circle key={`d${i}`} cx={px} cy={py} r={4.2} fill={GREY} opacity={0.9} />);
  });
  out.push(
    <g key="cloud" opacity={keep}>
      {cloud}
    </g>,
  );
  out.push(
    <Txt key="dec" x={lb[0] - 6} y={lb[1] + 34} size={26} color={ORANGE} anchor="end" opacity={keep * win(T, 0.2, 0.6) * (1 - win(T, tStraight - 0.2, 0.5, ease.move))}>
      decoder
    </Txt>,
  );

  // ── the latent axis ──
  const ax: ReactElement[] = [];
  ax.push(<line key="axis" x1={zX(-3.3)} y1={RY} x2={zX(3.3)} y2={RY} stroke={SOFT} strokeWidth={2.5} />);
  const zeroMark = win(T, tTarget, 0.6);
  if (zeroMark > 0.01) {
    ax.push(
      <g key="zero" opacity={zeroMark}>
        {[-2, -1, 0, 1, 2].map((z) => (
          <line key={z} x1={zX(z)} y1={RY + 4} x2={zX(z)} y2={RY + 12} stroke={SOFT} strokeWidth={2} />
        ))}
        <Txt x={zX(0)} y={RY + 30} size={22} color={SOFT} font={mono}>
          0
        </Txt>
      </g>,
    );
  }
  ax.push(
    <Txt key="lz" x={zX(-3.3) - 8} y={RY + 2} size={26} color={TEAL} anchor="end" opacity={win(T, 0.2, 0.6)}>
      z
    </Txt>,
  );

  // the prior
  const bell = win(T, tTarget, 1.2, ease.move);
  if (bell > 0.01) {
    const d = bellPath(0, 1, bell);
    ax.push(
      <g key="bell">
        <path d={`${d}L${zX(3.3)} ${RY}L${zX(-3.3)} ${RY}Z`} fill={rgba(GREEN, 0.08)} />
        <path d={d} fill="none" stroke={GREEN} strokeWidth={4} />
      </g>,
    );
    const lab = win(T, tBell, 0.5) * (1 - win(T, t9, 0.5, ease.move));
    ax.push(
      <g key="bl" opacity={lab}>
        <Txt x={ZC} y={pdfY(0.3989) - 30} size={28} color={GREEN}>
          the prior: a standard bell curve
        </Txt>
      </g>,
    );
  }

  // the aggregate of all the code clouds (L5 on): it lies on the prior
  const agg = win(T, tSquares, 1.2, ease.move);
  if (agg > 0.01) {
    let d = '';
    for (let i = 0; i <= 66; i++) {
      const z = -3.3 + (6.6 * i) / 66;
      let v = 0;
      for (const m of MUS) v += normPdf(z, m, SIGMA);
      v /= N;
      d += `${i ? 'L' : 'M'}${zX(z).toFixed(1)} ${(RY - (v / 0.3989) * BELL_H * agg).toFixed(1)}`;
    }
    ax.push(
      <g key="agg">
        <path d={`${d}L${zX(3.3)} ${RY}L${zX(-3.3)} ${RY}Z`} fill={rgba(TEAL, 0.28)} />
        <path d={d} fill="none" stroke={TEAL} strokeWidth={2.5} strokeDasharray="8 5" />
      </g>,
    );
  }

  // the codes: ticks at chapter 2's arbitrary scale, then the VAE's means, then small clouds
  const cloudsOn = win(T, tSmall, 1.0, ease.move);
  const sigma = Math.exp(th[4]);
  const tickCodes = CLOUD.map((x, i) => lerp(aeX(AE_CODES[i]), zX(muOf(x, th)), vaeOn));
  if (cloudsOn > 0.01) {
    let d = '';
    CLOUD.forEach((x, i) => {
      if (i % 2) return;
      const mu = muOf(x, th);
      for (let j = 0; j <= 16; j++) {
        const z = mu + sigma * (-2.6 + (5.2 * j) / 16);
        d += `${j ? 'L' : 'M'}${zX(z).toFixed(1)} ${(RY - (normPdf(z, mu, sigma) / 0.3989) * CLOUD_H * cloudsOn).toFixed(1)}`;
      }
    });
    ax.push(<path key="clouds" d={d} fill="none" stroke={TEAL} strokeWidth={1.1} opacity={0.32} clipPath={`url(#${UID}-zclip)`} />);
  }
  {
    let d = '';
    tickCodes.forEach((x) => (d += `M${x.toFixed(1)} ${RY - 12}V${RY + 12}`));
    ax.push(<path key="ticks" d={d} stroke={TEAL} strokeWidth={1.6} opacity={0.85} />);
  }
  const codesL = win(T, tCodes0, 0.6) * (1 - win(T, t2, 0.6, ease.move));
  if (codesL > 0.01) {
    ax.push(
      <g key="codesl" opacity={codesL}>
        <Txt x={ZC - 120} y={RY + 44} size={26} color={TEAL}>
          codes
        </Txt>
        <Txt x={ZC} y={RY - 96} size={28} color={SOFT} opacity={win(T, tJust, 0.5)}>
          any scale, any spacing
        </Txt>
      </g>,
    );
  }

  // the lit code: its own cloud, its mean and width, and a sampled code that keeps moving
  const litMu = muOf(CLOUD[LIT], th);
  const litOn = win(T, tSmall, 0.6) * (1 - win(T, t6, 0.6, ease.move)) + win(T, t9, 0.8) * (1 - win(T, tNextCh, 0.6, ease.move));
  if (litOn > 0.01 && cloudsOn > 0.01) {
    const h = CLOUD_H;
    let d = '';
    for (let j = 0; j <= 30; j++) {
      const z = litMu + sigma * (-2.8 + (5.6 * j) / 30);
      d += `${j ? 'L' : 'M'}${zX(z).toFixed(1)} ${(RY - (normPdf(z, litMu, sigma) / 0.3989) * h).toFixed(1)}`;
    }
    const peak = RY - (1 / (sigma * Math.sqrt(2 * Math.PI)) / 0.3989) * h;
    const mw = win(T, tMean, 0.5) * (1 - win(T, t3, 0.6, ease.move)) + win(T, tSix, 0.5) * (1 - win(T, t6, 0.6, ease.move));
    const sampleOn = win(T, tBlur - 0.4, 0.6);
    const zs = litMu + sigma * eps(T);
    const dp = decode(zs);
    ax.push(
      <g key="lit" opacity={Math.min(1, litOn)}>
        <path d={d} fill={rgba(TEAL, 0.16)} stroke={TEAL} strokeWidth={3} />
        {mw > 0.01 && (
          <g opacity={mw}>
            <line x1={zX(litMu)} y1={RY} x2={zX(litMu)} y2={peak} stroke={INK} strokeWidth={2} strokeDasharray="4 4" />
            <line x1={zX(litMu - sigma)} y1={peak - 16} x2={zX(litMu + sigma)} y2={peak - 16} stroke={INK} strokeWidth={2.5} />
            <line x1={zX(litMu - sigma)} y1={peak - 24} x2={zX(litMu - sigma)} y2={peak - 8} stroke={INK} strokeWidth={2.5} />
            <line x1={zX(litMu + sigma)} y1={peak - 24} x2={zX(litMu + sigma)} y2={peak - 8} stroke={INK} strokeWidth={2.5} />
            <Txt x={zX(litMu)} y={peak - 46} size={28}>
              {T < t3 ? 'mean ± width' : `each cloud ± ${W_TXT}`}
            </Txt>
          </g>
        )}
        {sampleOn > 0.01 && (
          <g opacity={sampleOn}>
            <circle cx={zX(zs)} cy={RY} r={7} fill={INK} />
            <circle cx={dp[0]} cy={dp[1]} r={8} fill="none" stroke={INK} strokeWidth={2.5} />
            <Arc zx={zX(zs)} to={dp} opacity={0.6} />
          </g>
        )}
      </g>,
    );
  }

  // L0–L1: a scan that lights each point and its code in turn
  const scan = win(T, 0.5, 0.5) * (1 - win(T, tPick - 0.4, 0.4, ease.move));
  if (scan > 0.01) {
    const u = clamp01((T - 0.6) / (tPick - 0.9));
    const j = SCAN_ORDER[Math.min(N - 1, Math.floor(u * N))];
    const p = toP(CLOUD[j]);
    const zx = aeX(AE_CODES[j]);
    ax.push(
      <g key="scan" opacity={scan}>
        <Arc zx={zx} to={p} opacity={0.55} />
        <line x1={zx} y1={RY - 22} x2={zx} y2={RY + 22} stroke={INK} strokeWidth={3} />
        <circle cx={p[0]} cy={p[1]} r={9} fill="none" stroke={INK} strokeWidth={2.5} />
      </g>,
    );
  }

  // L1: a code out of thin air — first into a gap, then beyond all codes
  const pick = win(T, tPick, 0.5) * (1 - win(T, t2, 0.5, ease.move));
  if (pick > 0.01) {
    const jump = win(T, tGuess, 0.6, ease.move);
    const z = lerp(AE_PICK1, AE_PICK2, jump);
    const px = aeX(z);
    const dec = win(T, tDecode1, 0.6);
    const q = aeDecode(z);
    const gapL = win(T, tGaps, 0.5);
    ax.push(
      <g key="pick" opacity={pick}>
        <path d={`M${px} ${RY - 10} l-12 -22 h24 z`} fill={INK} />
        {gapL > 0.01 && (
          <g opacity={gapL}>
            <rect x={aeX(AE_GAP[0])} y={RY - 18} width={aeX(AE_GAP[1]) - aeX(AE_GAP[0])} height={36} rx={4} fill={rgba(RED, 0.18)} stroke={RED} strokeWidth={1.5} />
            <Txt x={aeX(AE_GAP[1]) + 8} y={RY - 44} size={26} color={RED} anchor="end">
              a gap in the codes
            </Txt>
          </g>
        )}
        {dec > 0.01 && (
          <g opacity={dec}>
            <Arc zx={px} to={q} color={jump > 0.5 ? RED : SOFT} />
            <circle cx={q[0]} cy={q[1]} r={10} fill="none" stroke={jump > 0.5 ? RED : INK} strokeWidth={3} />
          </g>
        )}
        {jump > 0.5 && (
          <g opacity={(jump - 0.5) * 2}>
            <Txt x={q[0]} y={q[1] - 30} size={40} color={RED} weight={700}>
              ?
            </Txt>
            <Txt x={q[0] + 14} y={q[1] + 44} size={26} color={RED} anchor="start">
              a guess into the dark
            </Txt>
          </g>
        )}
      </g>,
    );
  }

  // L3: the penalty pulls each cloud toward the bell
  const pulls = win(T, tPulls2, 0.6) * (1 - win(T, tWatch, 0.6, ease.move));
  if (pulls > 0.01) {
    const arrows: ReactElement[] = [];
    [-2.2, -1.6, 1.6, 2.2].forEach((zt, j) => {
      const x0 = zX(zt);
      const x1 = zX(zt * 0.55);
      const y = RY - 70 - (j % 2) * 26;
      arrows.push(
        <g key={j}>
          <line x1={x0} y1={y} x2={x1} y2={y} stroke={GREEN} strokeWidth={3} />
          <path d={`M${x1} ${y} l${zt < 0 ? -10 : 10} -7 v14 z`} fill={GREEN} />
        </g>,
      );
    });
    ax.push(
      <g key="pulls" opacity={pulls}>
        {arrows}
        <Txt x={ZC} y={RY + 56} size={26} color={SOFT}>
          pulled toward it
        </Txt>
        <Txt x={ZC} y={RY + 86} size={22} color={DIM} opacity={win(T, tNeedNot, 0.5)}>
          not forced to fill it
        </Txt>
      </g>,
    );
  }

  // L5: the spread of the means, as a band under the axis
  const band = win(T, tEight, 0.6, ease.move) * (1 - win(T, t6, 0.6, ease.move));
  if (band > 0.01) {
    const a = zX(-MU_SPREAD * band);
    const b = zX(MU_SPREAD * band);
    ax.push(
      <g key="band">
        <rect x={a} y={RY + 14} width={b - a} height={10} rx={5} fill={TEAL} opacity={0.9} />
        <Txt x={ZC} y={RY + 50} size={28} color={TEAL} opacity={band}>
          {`means spread ${S_TXT}`}
        </Txt>
      </g>,
    );
  }

  out.push(
    <g key="axis" opacity={keep}>
      {ax}
    </g>,
  );

  // ── the step counter and the loss (L4) ──
  const train = win(T, tTrain, 0.5) * (1 - win(T, t5 + 1.0, 0.6, ease.move));
  if (train > 0.01) {
    const lossL = win(T, tPlus, 0.5);
    const done = T > t5 - 0.3;
    out.push(
      <g key="train" opacity={train}>
        <Txt x={705} y={66} size={30} font={mono} anchor="start">
          {`step ${Math.round(step)} / ${VAE_STEPS}`}
        </Txt>
        <Txt x={705} y={102} size={22} color={DIM} anchor="start">
          an example run
        </Txt>
        <g opacity={lossL}>
          <Txt x={1230} y={62} size={24} color={SOFT} anchor="end">
            {done ? `loss ${LOSS0.toFixed(2)} → ${LOSSN.toFixed(2)}` : 'loss = error + penalty'}
          </Txt>
          <Txt x={1230} y={108} size={46} weight={700} font={mono} anchor="end" color={RED}>
            {lossAt(step).toFixed(2)}
          </Txt>
        </g>
      </g>,
    );
  }

  // the sum: their squares add to one
  const sum = win(T, tSquares, 0.6) * keep;
  if (sum > 0.01) {
    out.push(
      <g key="sum" opacity={sum}>
        <Txt x={70} y={62} size={34} anchor="start" font={mono}>
          {`${S_TXT}² + ${W_TXT}² ≈ 1`}
        </Txt>
      </g>,
    );
  }
  const spreadL = win(T, tSquares + 0.8, 0.6) * (1 - win(T, t6, 0.6, ease.move));
  if (spreadL > 0.01) {
    out.push(
      <Txt key="sl" x={zX(-1.35)} y={pdfY(normPdf(-1.35, 0, 1)) - 30} size={26} color={TEAL} anchor="end" opacity={spreadL}>
        all codes together
      </Txt>,
    );
  }

  // ── L6–L7: a walker on the latent axis, decoded on the line ──
  const walk = win(T, t6, 0.5) * (1 - win(T, t8 - 0.3, 0.5, ease.move));
  if (walk > 0.01) {
    const zw =
      T < t7
        ? keyed(T, [
            [t6, -1.9],
            [tNear + 1.0, 1.0],
            [tGapsRemain, 1.0],
            [tGapsRemain + 1.0, 2.7],
          ], ease.move)
        : keyed(T, [
            [t7, 2.7],
            [tGlides, -2.2],
            [tCurved + 0.2, 2.2],
          ], ease.move);
    const dp = decode(zw);
    const inGap = zw > MAX_MU + 0.05;
    const nearL = win(T, tNear, 0.5) * (1 - win(T, tGapsRemain, 0.4, ease.move));
    out.push(
      <g key="walk" opacity={walk}>
        <Arc zx={zX(zw)} to={dp} color={inGap ? RED : SOFT} opacity={0.8} />
        <circle cx={zX(zw)} cy={RY} r={18} fill={glow(UID, 'white')} />
        <circle cx={zX(zw)} cy={RY} r={8} fill={INK} />
        <circle cx={dp[0]} cy={dp[1]} r={18} fill={glow(UID, inGap ? 'red' : 'green')} />
        <NewDot x={dp[0]} y={dp[1]} r={7} />
        <Txt x={dp[0] + 18} y={dp[1] + 30} size={26} color={GREEN} anchor="start" opacity={nearL}>
          near the codes: fine
        </Txt>
      </g>,
    );
  }
  const gapR = win(T, tGapsRemain, 0.5) * (1 - win(T, t7 + 1, 0.5, ease.move));
  if (gapR > 0.01) {
    out.push(
      <g key="gapr" opacity={gapR}>
        <rect x={zX(MAX_MU + 0.04)} y={RY - 16} width={zX(3.3) - zX(MAX_MU + 0.04)} height={32} rx={4} fill={rgba(RED, 0.18)} stroke={RED} strokeWidth={1.5} strokeDasharray="5 4" />
        <Txt x={1232} y={RY + 46} size={26} color={RED} anchor="end">
          no codes here
        </Txt>
      </g>,
    );
  }
  const adv = win(T, tAdversary, 0.6) * (1 - win(T, t7 + 1, 0.5, ease.move));
  if (adv > 0.01) {
    out.push(
      <g key="adv" opacity={adv}>
        <Detective x={1196} y={78} r={30} />
        <Txt x={1152} y={64} size={26} color={ROSE} anchor="end">
          fix: an adversary
        </Txt>
        <Txt x={1152} y={94} size={22} color={SOFT} anchor="end">
          matches the whole code cloud
        </Txt>
      </g>,
    );
  }
  const str = win(T, tStraight, 0.5) * (1 - win(T, t8 - 0.3, 0.5, ease.move));
  if (str > 0.01) {
    const p = toP([2.7 * vaeDir[0], 2.7 * vaeDir[1]]);
    out.push(
      <Txt key="str" x={p[0] + 10} y={p[1] + 36} size={26} color={ORANGE} anchor="start" opacity={str}>
        straight-line decoder
      </Txt>,
    );
  }
  const cur = win(T, tCurved, 0.8, ease.draw) * (1 - win(T, t8 - 0.3, 0.5, ease.move));
  if (cur > 0.01) {
    const a = decode(-2.2);
    const b = decode(2.2);
    const mid: P = [(a[0] + b[0]) / 2 + 70, (a[1] + b[1]) / 2 + 90];
    out.push(
      <g key="cur" opacity={cur}>
        <path d={`M${a[0]} ${a[1]} Q${mid[0]} ${mid[1]} ${b[0]} ${b[1]}`} fill="none" stroke={ORANGE} strokeWidth={2.5} strokeDasharray="8 7" opacity={0.8} />
        <Txt x={mid[0] + 10} y={mid[1] - 22} size={24} color={SOFT} anchor="start">
          curved decoder: the path bends
        </Txt>
      </g>,
    );
  }

  // ── L8: interpolate between two real inputs ──
  const interp = win(T, tTwoReal, 0.5) * (1 - win(T, t10 + 0.2, 0.6, ease.move));
  if (interp > 0.01) {
    const A = toP(CLOUD[A_IDX]);
    const B = toP(CLOUD[B_IDX]);
    const za = MUS[A_IDX];
    const zb = MUS[B_IDX];
    const enc = win(T, tEncodeBoth, 0.8, ease.move);
    const bar = win(T, tStraightLine, 0.8, ease.draw);
    const slide = clamp01((T - tMidpoints) / (tMorph + 0.6 - tMidpoints));
    const zs = lerp(za, zb, slide);
    const trail: ReactElement[] = [];
    for (let j = 1; j <= 9; j++) {
      const f = j / 10;
      if (slide >= f) {
        const p = decode(lerp(za, zb, f));
        trail.push(<NewDot key={j} x={p[0]} y={p[1]} r={5.5} />);
      }
    }
    const lab = win(T, tMidpoints, 0.5) * (1 - win(T, t9 + 0.3, 0.5, ease.move));
    out.push(
      <g key="interp" opacity={interp}>
        {[A, B].map((p, i) => (
          <g key={i}>
            <circle cx={p[0]} cy={p[1]} r={13} fill="none" stroke={GREEN} strokeWidth={3} />
            <circle cx={p[0]} cy={p[1]} r={4.5} fill={GREY} />
          </g>
        ))}
        {enc > 0.01 && (
          <g opacity={enc}>
            <Arc zx={zX(za)} to={A} color={GREEN} opacity={0.7 * (1 - win(T, tMidpoints, 0.6))} />
            <Arc zx={zX(zb)} to={B} color={GREEN} opacity={0.7 * (1 - win(T, tMidpoints, 0.6))} />
            <line x1={zX(za)} y1={RY - 18} x2={zX(za)} y2={RY + 18} stroke={GREEN} strokeWidth={4} />
            <line x1={zX(zb)} y1={RY - 18} x2={zX(zb)} y2={RY + 18} stroke={GREEN} strokeWidth={4} />
          </g>
        )}
        {bar > 0.01 && <line x1={zX(za)} y1={RY} x2={lerp(zX(za), zX(zb), bar)} y2={RY} stroke={GREEN} strokeWidth={7} strokeLinecap="round" />}
        {trail}
        {slide > 0 && slide < 1 && (
          <g>
            <circle cx={zX(zs)} cy={RY} r={10} fill={INK} />
            <Arc zx={zX(zs)} to={decode(zs)} color={GREEN} opacity={0.8} />
          </g>
        )}
        <Txt x={ZC} y={RY + 50} size={28} color={GREEN} opacity={lab}>
          encode both, decode the midpoints
        </Txt>
      </g>,
    );
  }

  // ── L9: the three words ──
  const word = (tt: number) => win(T, tt, 0.45, ease.pop) * (1 - win(T, tNextCh, 0.6, ease.move));
  const words: [number, string, string][] = [
    [tBlurEvery, 'blur every code', TEAL],
    [tTax, 'tax every departure from the bell', GREEN],
    [tSample, 'sample · walk · interpolate', INK],
  ];
  words.forEach(([tt, w, c], i) => {
    const a = word(tt);
    if (a > 0.01) {
      out.push(
        <Txt key={`w${i}`} x={1230} y={62 + i * 42} size={30} anchor="end" color={c} opacity={Math.min(1, a)}>
          {w}
        </Txt>,
      );
    }
  });

  // ── L10: the next chapter's stage ──
  const nx = win(T, tNextCh + 0.4, 1.2, ease.move);
  if (nx > 0.01) {
    const x0 = 240;
    const x1 = 1040;
    const base = 400;
    const xx = (v: number) => lerp(x0, x1, (v + 4) / 8);
    let d = '';
    for (let i = 0; i <= 80; i++) {
      const v = -4 + (8 * i) / 80;
      d += `${i ? 'L' : 'M'}${xx(v).toFixed(1)} ${(base - 210 * realPdf(v) * nx).toFixed(1)}`;
    }
    const fo = win(T, tForging, 0.6, ease.pop);
    const ca = win(T, tCalling, 0.6, ease.pop);
    out.push(
      <g key="next" opacity={Math.min(1, nx * 1.4)}>
        <line x1={x0} y1={base} x2={x1} y2={base} stroke={SOFT} strokeWidth={2.5} />
        <path d={`${d}L${x1} ${base}L${x0} ${base}Z`} fill={rgba(GREY, 0.25)} />
        <path d={d} fill="none" stroke={GREY} strokeWidth={3} />
        {[-2, 2].map((v) => (
          <Txt key={v} x={xx(v)} y={base + 32} size={26} color={SOFT} font={mono}>
            {v < 0 ? '−2' : '+2'}
          </Txt>
        ))}
        <Txt x={640} y={110} size={32} opacity={win(T, tFight, 0.5)}>
          a forger and a detective
        </Txt>
        <Forger x={420} y={200} r={40 * Math.min(1, fo)} opacity={Math.min(1, fo)} />
        <Detective x={860} y={200} r={40 * Math.min(1, ca)} opacity={Math.min(1, ca)} />
        {fo > 0.5 && ca > 0.5 && (
          <g opacity={Math.min(1, ca)}>
            <line x1={475} y1={200} x2={800} y2={200} stroke={SOFT} strokeWidth={2} strokeDasharray="6 8" />
          </g>
        )}
      </g>,
    );
  }

  const drift = 1 + 0.025 * (T / D);
  return (
    <g>
      <GlowDefs uid={UID} />
      <defs>
        <clipPath id={`${UID}-zclip`}>
          <rect x={zX(-3.3)} y={0} width={zX(3.3) - zX(-3.3)} height={RY + 2} />
        </clipPath>
      </defs>
      <g transform={`translate(640 300) scale(${drift}) translate(-640 -300)`}>{out}</g>
    </g>
  );
}

export const vizScene = () => scene;

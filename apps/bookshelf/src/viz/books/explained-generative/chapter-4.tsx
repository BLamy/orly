// Generative Models, chapter 4: one number line with two grey humps of real data at −2 and +2. An orange forger
// curve turns noise into numbers and a rose detective curve gives its verdict at every point; two real recorded
// runs play: a flexible forger smears into one wide blur, a narrow one lunges, overshoots and locks onto +2 for
// good, and its centre's trace over 600 rounds tells the story of mode collapse.
import type { ReactElement } from 'react';
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BellMini,
  DIM,
  Detective,
  Forger,
  GREY,
  GlowDefs,
  INK,
  LineMini,
  ORANGE,
  Padlock,
  RED,
  ROSE,
  RingsMini,
  SOFT,
  Tile,
  Txt,
  blip,
  clamp01,
  keyed,
  lerp,
  mono,
  normPdf,
  realPdf,
  rgba,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-generative-4';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tHumpL = voice.on(0, 'hump');
const tHumpR = voice.on(0, 'hump#2');
const tForger0 = voice.on(0, 'forger');
const tPass = voice.on(0, 'pass for real');

const tHire = voice.on(1, 'hire');
const tLearns = voice.on(1, 'learns');
const tRealFake = voice.on(1, 'real from fake');
const tFool = voice.on(1, 'fool');

const t2 = voice.at(2);
const tOrange = voice.on(2, 'orange curve');
const tNoise = voice.on(2, 'turns random noise');
const tClueless = voice.on(2, 'clueless');
const tRose = voice.on(2, 'rose curve');
const tVerdict = voice.on(2, 'detective');
const tOneReal = voice.on(2, 'one means real');
const tZeroFake = voice.on(2, 'zero means fake');

const t3 = voice.at(3);
const tAlternation = voice.on(3, 'alternation');
const tDigs = voice.on(3, 'digs valleys');
const tFlows = voice.on(3, 'flows away');

const t4 = voice.at(4);
const tStretches = voice.on(4, 'stretches');
const tWideBlur = voice.on(4, 'wide blur');
const tPartly = voice.on(4, 'partly');
const tGap = voice.on(4, 'gap between');
const end4 = voice.end(4);

const t5 = voice.at(5);
const tFixed = voice.on(5, 'fixed narrow');
const tCommit = voice.on(5, 'must commit');

const t6 = voice.at(6);
const tLunges = voice.on(6, 'lunges');
const tOvershoots = voice.on(6, 'overshoots');
const tLocks = voice.on(6, 'locks onto');
const tHalf = voice.on(6, 'Half of reality');
const tEntire = voice.on(6, 'entire hump');
const tNever = voice.on(6, 'never produced');

const t7 = voice.at(7);
const tCollapse = voice.on(7, 'mode collapse');
const tChart = voice.on(7, 'chart');
const tJump = voice.on(7, 'jump');
const tWobble = voice.on(7, 'wobble');
const tHome = voice.on(7, 'permanent home');
const tObjecting = voice.on(7, 'The detective');

const t8 = voice.at(8);
const tNoLoss = voice.on(8, 'no loss curve');
const tPull = voice.on(8, 'pull against');
const tOrbit = voice.on(8, 'orbit');
const tStall = voice.on(8, 'stall');
const tCollapse8 = voice.on(8, 'collapse');
const tSharpness = voice.on(8, 'sharpness');
const tStability = voice.on(8, 'stability');

const t9 = voice.at(9);
const tNoLikelihood = voice.on(9, 'no likelihood');
const tSeveral = voice.on(9, 'judging several');
const tRepeats = voice.on(9, 'catch repeats');

const t10 = voice.at(10);
const tOrganizes = voice.on(10, 'organizes');
const tGame = voice.on(10, 'plays a game');
const tWalking = voice.on(10, 'walking noise');

// ── two real recorded runs: a forger g(z) = mu + s·z against a detective that is logistic regression on nine
// soft bumps along the line; both take alternating gradient steps on the true game, with seeded batches of 64 ──
interface Snap {
  mu: number;
  s: number;
  w: number[];
}
const CENTRES = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const BW = 0.7;
const feats = (x: number) => [...CENTRES.map((c) => Math.exp(-((x - c) ** 2) / (2 * BW * BW))), 1];
const dfeats = (x: number) => [...CENTRES.map((c) => (-(x - c) / (BW * BW)) * Math.exp(-((x - c) ** 2) / (2 * BW * BW))), 0];
const sgm = (v: number) => 1 / (1 + Math.exp(-v));
function runGan(seed: number, iters: number, learnS: boolean, lrD: number, lrG: number): Snap[] {
  const rand = mulberry32(seed);
  const g = gaussian(rand);
  let mu = learnS ? 0.3 : 0.15;
  let s = learnS ? 1 : 0.5;
  let w = feats(0).map(() => 0);
  const out: Snap[] = [{ mu, s, w: [...w] }];
  const Dx = (x: number) => sgm(feats(x).reduce((a, v, i) => a + v * w[i], 0));
  for (let it = 0; it < iters; it++) {
    const real: number[] = [];
    const fake: number[] = [];
    for (let i = 0; i < 64; i++) {
      real.push((rand() < 0.5 ? -2 : 2) + 0.5 * g());
      fake.push(mu + s * g());
    }
    const gw = w.map(() => 0);
    for (const x of real) {
      const d = Dx(x);
      feats(x).forEach((f, i) => (gw[i] += (1 - d) * f));
    }
    for (const x of fake) {
      const d = Dx(x);
      feats(x).forEach((f, i) => (gw[i] -= d * f));
    }
    w = w.map((v, i) => v + (lrD * gw[i]) / 64);
    let gmu = 0;
    let gs = 0;
    for (let i = 0; i < 64; i++) {
      const z = g();
      const x = mu + s * z;
      const d = Dx(x);
      const dl = (1 - d) * dfeats(x).reduce((a, v, j) => a + v * w[j], 0);
      gmu += dl;
      gs += dl * z;
    }
    mu += (lrG * gmu) / 64;
    if (learnS) s = Math.max(0.05, s + (lrG * gs) / 64);
    out.push({ mu, s, w: [...w] });
  }
  return out;
}
const FLEX_N = 400;
const NARROW_N = 600;
const FLEX = runGan(9, FLEX_N, true, 1, 0.05);
const NARROW = runGan(7, NARROW_N, false, 1, 0.15);
function snapAt(run: Snap[], f: number): Snap {
  const c = Math.max(0, Math.min(run.length - 1, f));
  const i = Math.min(run.length - 2, Math.floor(c));
  const t = c - i;
  const A = run[i];
  const B = run[i + 1];
  return { mu: lerp(A.mu, B.mu, t), s: lerp(A.s, B.s, t), w: A.w.map((v, k) => lerp(v, B.w[k], t)) };
}
const dOf = (x: number, sn: Snap) => sgm(feats(x).reduce((a, v, i) => a + v * sn.w[i], 0));

// fixed noise draws: real samples (grey) and the forger's noise (each fake = mu + s·z)
const REAL_PTS: number[] = (() => {
  const r = mulberry32(41);
  const g = gaussian(r);
  return Array.from({ length: 140 }, () => (r() < 0.5 ? -2 : 2) + 0.5 * g());
})();
/** each real sample stacked in its bin: a dot plot of the data */
const STACK: { x: number; k: number }[] = (() => {
  const counts = new Map<number, number>();
  return REAL_PTS.map((v) => {
    const b = Math.round(v / 0.2);
    const k = counts.get(b) ?? 0;
    counts.set(b, k + 1);
    return { x: b * 0.2, k };
  });
})();
const NOISE: number[] = (() => {
  const g = gaussian(mulberry32(43));
  return Array.from({ length: 48 }, () => g());
})();
const NOISE2: number[] = (() => {
  const g = gaussian(mulberry32(44));
  return Array.from({ length: 48 }, () => g());
})();
const JIT: number[] = (() => {
  const r = mulberry32(47);
  return Array.from({ length: 200 }, () => r());
})();

// ── geometry ───────────────────────────────────────────────────────────────
const X0 = 150;
const X1 = 1150;
const xx = (v: number) => lerp(X0, X1, (v + 4) / 8);
const DENS = 390; // pixels per unit of density

// the round clocks
const flexAt = (T: number) =>
  keyed(T, [
    [tAlternation, 0],
    [tDigs, 8],
    [t4 - 1, 40],
    [tWideBlur, 140],
    [tGap - 0.6, FLEX_N],
  ]);
const narrowAt = (T: number) =>
  keyed(T, [
    [tLunges, 0],
    [tLunges + 1.0, 12],
    [tOvershoots + 0.1, 30],
    [tLocks + 0.4, 45],
    [tHalf, 110],
    [tNever + 0.3, NARROW_N],
  ]);
const traceAt = (T: number) =>
  keyed(T, [
    [tChart + 0.2, 0],
    [tJump, 12],
    [tWobble + 0.4, 45],
    [tHome, 130],
    [tHome + 1.8, NARROW_N],
  ]);

// ── the timeline ───────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function curve(f: (v: number) => number, base: number, k: number, n = 120, lo = -4, hi = 4) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const v = lerp(lo, hi, i / n);
    d += `${i ? 'L' : 'M'}${xx(v).toFixed(1)} ${(base - k * f(v)).toFixed(1)}`;
  }
  return d;
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const out: ReactElement[] = [];

  // which run is on stage
  const second = T >= t5 + 0.4;
  const fl = T < tAlternation ? 0 : flexAt(T);
  const nr = T < tLunges ? 0 : narrowAt(T);
  const sn = second ? snapAt(NARROW, nr) : snapAt(FLEX, fl);
  const reset = win(T, t5, 0.8, ease.move); // the flexible run leaves, the narrow one arrives
  const swap = second ? win(T, t5 + 0.4, 0.8) : 1 - reset;

  // the panel squeezes up while the trace is drawn (L7), and later shrinks into a tile (L10)
  const squeeze = win(T, tChart, 1.0, ease.move) * (1 - win(T, t9, 1.0, ease.move));
  const base = lerp(420, 236, squeeze);
  const ky = lerp(1, 0.42, squeeze);
  const tileU = win(T, t10 + 0.2, 1.3, ease.move);

  const panel: ReactElement[] = [];

  // the line
  const lineIn = win(T, 0.05, 1.0, ease.draw);
  panel.push(<line key="axis" x1={X0 - 20} y1={base} x2={lerp(X0 - 20, X1 + 20, lineIn)} y2={base} stroke={SOFT} strokeWidth={2.5} />);
  [-4, -3, -2, -1, 0, 1, 2, 3, 4].forEach((v) => {
    const a = win(T, 0.2 + (v + 4) * 0.08, 0.4) * (1 - squeeze * (Math.abs(v) === 2 || v === 0 ? 0 : 1)) * (1 - win(T, t10, 0.4));
    if (a <= 0.01) return;
    panel.push(<line key={`t${v}`} x1={xx(v)} y1={base} x2={xx(v)} y2={base + 9} stroke={SOFT} strokeWidth={2} opacity={a} />);
    if (Math.abs(v) === 2 || v === 0) {
      panel.push(
        <Txt key={`n${v}`} x={xx(v)} y={base + 30} size={26} font={mono} color={SOFT} opacity={a}>
          {v === 0 ? '0' : v < 0 ? '−2' : '+2'}
        </Txt>,
      );
    }
  });

  // the real humps, each rising on its own word, with real samples as grey dots
  const hl = win(T, tHumpL, 1.0, ease.move);
  const hr = win(T, tHumpR, 1.0, ease.move);
  const realF = (v: number) => (v < 0 ? hl : hr) * realPdf(v);
  const real = curve(realF, base, DENS * ky);
  const lost = win(T, tEntire, 0.6) * (1 - win(T, t7 + 0.4, 0.6, ease.move));
  panel.push(
    <g key="real">
      <path d={`${real}L${xx(4)} ${base}L${xx(-4)} ${base}Z`} fill={rgba(GREY, 0.22)} />
      <path d={real} fill="none" stroke={GREY} strokeWidth={3} />
      {lost > 0.01 && <path d={curve((v) => (v < 0 ? realPdf(v) : 0), base, DENS * ky, 60, -4, 0)} fill="none" stroke={RED} strokeWidth={4} opacity={lost} />}
    </g>,
  );
  STACK.forEach((o, i) => {
    const a = win(T, 0.25 + (i / STACK.length) * 2.2, 0.35);
    if (a <= 0.01) return;
    const y = base - 6 - o.k * 9 * ky;
    panel.push(<circle key={`r${i}`} cx={xx(o.x)} cy={y - 24 * (1 - a) * (1 - a)} r={3.6} fill={GREY} opacity={0.9 * a} />);
  });
  const realL = win(T, tHumpR + 0.8, 0.5) * (1 - win(T, t2, 0.6, ease.move));
  if (realL > 0.01) {
    panel.push(
      <Txt key="realL" x={640} y={base - 150} size={30} color={GREY} opacity={realL}>
        real: two humps, at −2 and +2
      </Txt>,
    );
  }

  // the detective's verdict
  const dIn = win(T, tRose, 1.2, ease.draw);
  if (dIn > 0.01) {
    const DH = 250 * ky;
    const dy = (v: number) => base - DH * v;
    const n = 120;
    let d = '';
    const last = Math.max(1, Math.round(n * dIn));
    for (let i = 0; i <= last; i++) {
      const v = -4 + (8 * i) / n;
      d += `${i ? 'L' : 'M'}${xx(v).toFixed(1)} ${dy(dOf(v, sn)).toFixed(1)}`;
    }
    const scaleL = win(T, tOneReal, 0.5);
    const zeroL = win(T, tZeroFake, 0.5);
    panel.push(
      <g key="det" opacity={T > t5 && T < t5 + 1.2 ? 1 - blip(T, t5, 1.2) * 0.6 : 1}>
        <line x1={X0} y1={dy(0.5)} x2={X1} y2={dy(0.5)} stroke={ROSE} strokeWidth={1.4} strokeDasharray="5 7" opacity={0.5} />
        <path d={d} fill="none" stroke={ROSE} strokeWidth={4} strokeLinejoin="round" />
        {squeeze < 0.5 && T < t10 + 0.4 && (
          <g opacity={1 - squeeze * 2}>
            <Txt x={X0 - 14} y={dy(1)} size={24} color={ROSE} anchor="end" opacity={scaleL}>
              1 real
            </Txt>
            <line x1={X0 - 8} y1={dy(1)} x2={X0} y2={dy(1)} stroke={ROSE} strokeWidth={2} opacity={scaleL} />
            <Txt x={X0 - 14} y={dy(0) - 14} size={24} color={ROSE} anchor="end" opacity={zeroL}>
              0 fake
            </Txt>
          </g>
        )}
      </g>,
    );
  }

  // the forger's curve and its numbers
  const fIn = win(T, tOrange, 1.2, ease.draw);
  if (fIn > 0.01) {
    const f = (v: number) => normPdf(v, sn.mu, sn.s);
    const n = 120;
    let d = '';
    const last = Math.max(1, Math.round(n * fIn));
    for (let i = 0; i <= last; i++) {
      const v = -4 + (8 * i) / n;
      d += `${i ? 'L' : 'M'}${xx(v).toFixed(1)} ${(base - DENS * ky * f(v)).toFixed(1)}`;
    }
    const wobble = second ? 1 : 1;
    panel.push(
      <g key="forger" opacity={swap * wobble}>
        <path d={`${d}L${xx(-4 + 8 * (last / n))} ${base}L${xx(-4)} ${base}Z`} fill={rgba(ORANGE, 0.14)} />
        <path d={d} fill="none" stroke={ORANGE} strokeWidth={4.5} strokeLinejoin="round" />
      </g>,
    );
  }
  // fake numbers: noise turned into numbers, under the line
  const fakeIn = win(T, tNoise, 1.6, ease.linear);
  if (fakeIn > 0.01) {
    NOISE.forEach((z, i) => {
      const u = clamp01(fakeIn * 1.6 - (i / NOISE.length) * 0.6);
      if (u <= 0) return;
      const th = T * 0.55 + i * 0.37;
      const zz = z * Math.cos(th) + NOISE2[i] * Math.sin(th);
      const v = Math.max(-4.2, Math.min(4.2, sn.mu + sn.s * zz));
      const tx = xx(v);
      const ty = base + 44 + JIT[140 + i] * 14;
      const sx = 200;
      const sy = 110;
      const e = ease.move(u);
      panel.push(<circle key={`f${i}`} cx={lerp(sx, tx, e)} cy={lerp(sy, ty, e)} r={4} fill={ORANGE} opacity={swap * (squeeze > 0 ? 1 - squeeze : 1)} />);
    });
  }

  // labels on the curves
  const forgerL = win(T, tOrange + 0.4, 0.5) * (1 - win(T, t3, 0.6, ease.move));
  if (forgerL > 0.01) {
    panel.push(
      <Txt key="fl" x={xx(sn.mu + 1.15)} y={base - DENS * normPdf(sn.mu, sn.mu, sn.s) * 0.75} size={30} color={ORANGE} anchor="start" opacity={forgerL}>
        {T > tClueless ? 'forger: a clueless blob' : 'forger'}
      </Txt>,
    );
  }
  const verdictL = win(T, tVerdict, 0.5) * (1 - win(T, t3, 0.6, ease.move));
  if (verdictL > 0.01) {
    panel.push(
      <Txt key="vl" x={xx(2.9)} y={base - 250 * 0.5 - 24} size={28} color={ROSE} opacity={verdictL}>
        detective&apos;s verdict
      </Txt>,
    );
  }
  const blurL = win(T, tWideBlur, 0.5) * (1 - win(T, t5, 0.6, ease.move));
  if (blurL > 0.01) {
    panel.push(
      <Txt key="bl" x={xx(0)} y={base - DENS * normPdf(0, 0, sn.s) - 26} size={30} color={ORANGE} opacity={blurL}>
        a wide blur
      </Txt>,
    );
  }
  const partly = win(T, tPartly, 0.5) * (1 - win(T, t5, 0.6, ease.move));
  if (partly > 0.01) {
    panel.push(
      <Txt key="pf" x={xx(2)} y={base - 250 * dOf(2, sn) - 28} size={28} color={ROSE} opacity={partly}>
        partly fooled
      </Txt>,
    );
  }
  const rare = win(T, tGap, 0.5) * (1 - win(T, t5, 0.6, ease.move));
  if (rare > 0.01) {
    const y = base - 250 * dOf(0, sn);
    panel.push(
      <g key="rare" opacity={rare}>
        <circle cx={xx(0)} cy={y} r={9} fill="none" stroke={INK} strokeWidth={2.5} />
        <line x1={xx(0)} y1={y - 12} x2={xx(0)} y2={base - 158} stroke={INK} strokeWidth={1.5} />
        <Txt x={xx(0)} y={base - 176} size={26}>
          lowest here: real data is rare
        </Txt>
      </g>,
    );
  }
  // the narrow forger's locked width
  const lock = win(T, tFixed, 0.6) * (1 - win(T, t7, 0.6, ease.move));
  if (lock > 0.01 && second) {
    const y = base - DENS * normPdf(sn.mu + 0.5, sn.mu, 0.5);
    panel.push(
      <g key="lock" opacity={lock}>
        <line x1={xx(sn.mu - 0.5)} y1={y} x2={xx(sn.mu + 0.5)} y2={y} stroke={INK} strokeWidth={2.5} />
        <Padlock x={xx(sn.mu - 0.5) - 26} y={y} color={INK} />
        <Txt x={xx(sn.mu - 0.5) - 48} y={y} size={26} anchor="end">
          fixed narrow width
        </Txt>
      </g>,
    );
  }
  // half of reality: gone
  const gone = win(T, tNever, 0.5) * (1 - win(T, t7 + 0.4, 0.6, ease.move));
  const halfL = win(T, tHalf, 0.5) * (1 - win(T, t7 + 0.4, 0.6, ease.move));
  if (halfL > 0.01) {
    const cx = xx(-2);
    const cy = base - 90;
    panel.push(
      <g key="gone">
        <Txt x={cx} y={base - 200} size={30} color={RED} opacity={halfL}>
          half of reality: gone
        </Txt>
        {gone > 0.01 && (
          <path d={`M${cx - 46} ${cy - 46} L${cx + 46} ${cy + 46} M${cx + 46} ${cy - 46} L${cx - 46} ${cy + 46}`} stroke={RED} strokeWidth={8} strokeLinecap="round" opacity={gone} />
        )}
      </g>,
    );
  }
  // the detective keeps objecting (L7)
  const obj = win(T, tObjecting, 0.5) * (1 - win(T, t8, 0.6, ease.move));
  if (obj > 0.01) {
    const y = base - 250 * ky * dOf(sn.mu, sn);
    panel.push(
      <g key="obj" opacity={obj}>
        <circle cx={xx(sn.mu)} cy={y} r={8} fill="none" stroke={ROSE} strokeWidth={2.5} />
        <Txt x={xx(sn.mu) - 18} y={y - 26} size={26} color={ROSE} anchor="end">
          the detective keeps objecting
        </Txt>
      </g>,
    );
  }

  // the critic looks at several samples together (L9)
  const crit = win(T, tSeveral, 0.6) * (1 - win(T, t10, 0.5, ease.move));
  if (crit > 0.01) {
    const near = NOISE.map((z, i) => ({ v: sn.mu + sn.s * z, i })).filter((o) => Math.abs(o.v - sn.mu) < 0.45).slice(0, 7);
    const xs = near.map((o) => xx(o.v));
    const a = Math.min(...xs) - 14;
    const b = Math.max(...xs) + 14;
    const y = base + 74;
    const rep = win(T, tRepeats, 0.5);
    panel.push(
      <g key="crit" opacity={crit}>
        <path d={`M${a} ${y - 8} V${y} H${b} V${y - 8}`} fill="none" stroke={ROSE} strokeWidth={3} />
        <Detective x={(a + b) / 2} y={y + 36} r={22} />
        <Txt x={a - 16} y={y + 30} size={26} color={ROSE} anchor="end">
          judged together
        </Txt>
        <Txt x={b + 16} y={y + 30} size={26} color={ROSE} anchor="start" opacity={rep}>
          repeats caught
        </Txt>
      </g>,
    );
  }

  // the trace of the forger's centre over 600 rounds (L7)
  const trIn = win(T, tChart, 0.8) * (1 - win(T, t8 + 0.2, 0.7, ease.move));
  if (trIn > 0.01) {
    const y0 = 300;
    const y1 = 492;
    const ty = (r: number) => lerp(y0, y1, r / NARROW_N);
    const shown = traceAt(T);
    let d = '';
    const whole = Math.floor(shown);
    for (let r = 0; r <= whole; r++) d += `${r ? 'L' : 'M'}${xx(NARROW[r].mu).toFixed(1)} ${ty(r).toFixed(1)}`;
    const cur = snapAt(NARROW, shown);
    panel.push(
      <g key="trace" opacity={trIn}>
        {[-2, 2].map((v) => (
          <line key={v} x1={xx(v)} y1={base + 46} x2={xx(v)} y2={y1 + 6} stroke={GREY} strokeWidth={1.5} strokeDasharray="6 6" />
        ))}
        <line x1={X0 + 20} y1={y0} x2={X0 + 20} y2={y1} stroke={DIM} strokeWidth={1.5} />
        <Txt x={X0 + 30} y={y0 + 4} size={22} color={DIM} anchor="start">
          round 0
        </Txt>
        <Txt x={X0 + 30} y={y1 - 4} size={22} color={DIM} anchor="start">
          {`round ${NARROW_N}`}
        </Txt>
        <path d={d} fill="none" stroke={ORANGE} strokeWidth={3.5} strokeLinejoin="round" />
        <circle cx={xx(cur.mu)} cy={ty(shown)} r={6} fill={ORANGE} stroke="#fff" strokeWidth={1.5} />
        <Txt x={xx(-1.0)} y={y0 + 70} size={26} color={ORANGE} anchor="middle" opacity={win(T, tChart, 0.6)}>
          forger&apos;s center, round by round
        </Txt>
        <Txt x={xx(2) + 60} y={lerp(y0, y1, 0.6)} size={26} color={INK} anchor="start" opacity={win(T, tHome, 0.5)}>
          a permanent home
        </Txt>
      </g>,
    );
  }

  // ── the tug of war (L8): two objectives pulling against each other ──
  const tug = win(T, tNoLoss - 0.3, 0.7) * (1 - win(T, t9, 0.7, ease.move));
  if (tug > 0.01) {
    const cy = 400;
    const L = 470;
    const R = 810;
    let kx = 640 + 26 * Math.sin((T - tPull) * 5.2) * win(T, tPull, 0.4);
    let ky2 = cy;
    if (T > tOrbit) {
      const u = clamp01((T - tOrbit) / (tStall - tOrbit));
      const ang = u * Math.PI * 2;
      kx = 640 + 36 * Math.sin(ang) * (1 - win(T, tStall, 0.2));
      ky2 = cy - 36 * (1 - Math.cos(ang)) * 0.5 * (1 - win(T, tStall, 0.2));
    }
    if (T > tStall) kx = 640;
    const col = win(T, tCollapse8, 0.7, ease.move);
    kx = lerp(kx, 520, col);
    const tilt = win(T, tSharpness, 0.9, ease.move);
    const ang = -14 * tilt;
    const noLoss = win(T, tNoLoss, 0.5) * (1 - win(T, tSharpness, 0.6, ease.move));
    const pullL = win(T, tPull, 0.5);
    panel.push(
      <g key="tug" opacity={tug}>
        <Txt x={640} y={300} size={28} color={SOFT} opacity={noLoss}>
          no steady downhill curve
        </Txt>
        <Txt x={640} y={334} size={24} color={DIM} opacity={pullL * (1 - tilt)}>
          two objectives pull against each other
        </Txt>
        <g transform={`rotate(${ang} 640 ${cy})`}>
          <line x1={L} y1={cy} x2={kx} y2={ky2} stroke={ORANGE} strokeWidth={5} strokeLinecap="round" />
          <line x1={kx} y1={ky2} x2={R} y2={cy} stroke={ROSE} strokeWidth={5} strokeLinecap="round" />
          <circle cx={kx} cy={ky2} r={11} fill={INK} />
          {tilt > 0.01 && (
            <g opacity={tilt}>
              <Txt x={L - 10} y={cy + 44} size={32} color={INK} anchor="middle">
                sharpness
              </Txt>
            </g>
          )}
          {T > tStability - 0.2 && (
            <Txt x={R + 10} y={cy - 40} size={32} color={RED} anchor="middle" opacity={win(T, tStability, 0.5)}>
              stability
            </Txt>
          )}
        </g>
        {tilt > 0.01 && <path d={`M640 ${cy + 8} l-16 30 h32 z`} fill={DIM} opacity={tilt} />}
        <Forger x={L - 44} y={cy} r={30} opacity={1 - tilt} />
        <Detective x={R + 44} y={cy} r={30} opacity={1 - tilt} />
      </g>,
    );
  }

  // the panel, shrinking into its tile at the end
  const tcx = lerp(640, 885, tileU);
  const tcy = lerp(base, 330, tileU);
  const tk = lerp(1 + 0.03 * (T / D), 0.215, tileU);
  out.push(
    <g key="panel" transform={`translate(${tcx} ${tcy}) scale(${tk}) translate(-640 ${-base})`}>
      {panel}
    </g>,
  );

  // ── icons in the corners ──
  const iconsOn = 1 - win(T, tNoLoss - 0.6, 0.5, ease.move) + win(T, t9, 0.6) - win(T, t10, 0.5, ease.move);
  const fo = win(T, tForger0, 0.6, ease.pop);
  const de = win(T, tHire, 0.6, ease.pop);
  if (iconsOn > 0.01 && T < t10 + 0.6) {
    const nudge = 30 * blip(T, tFool, 1.2);
    const scanU = clamp01((T - tLearns) / (tFool - tLearns));
    const scanning = T > tLearns && T < tFool + 0.8;
    const dx = scanning ? lerp(1100, xx(lerp(-3, 3, scanU)), Math.min(win(T, tLearns, 0.6), 1 - win(T, tFool, 0.8, ease.move))) : 1100;
    const dyy = scanning ? lerp(92, 230, Math.min(win(T, tLearns, 0.6), 1 - win(T, tFool, 0.8, ease.move))) : 92;
    const flL = win(T, tForger0, 0.5) * (1 - win(T, t3, 0.6, ease.move));
    const deL = win(T, tHire, 0.5) * (1 - win(T, t3, 0.6, ease.move));
    out.push(
      <g key="icons" opacity={Math.min(1, iconsOn)}>
        <Forger x={180 + nudge} y={92 + 4 * Math.sin(T * 2.2)} r={36} opacity={fo} />
        <Detective x={dx} y={dyy} r={36} opacity={de} />
        <Txt x={232 + nudge} y={84} size={28} color={ORANGE} anchor="start" opacity={flL}>
          {T > tFool ? 'forger: fool the detective' : T > tPass ? 'forger: pass for real' : 'forger'}
        </Txt>
        <Txt x={1048} y={84} size={28} color={ROSE} anchor="end" opacity={deL}>
          {T > tRealFake ? 'detective: real or fake?' : 'detective'}
        </Txt>
      </g>,
    );
  }

  // the badge for each run
  const badge1 = win(T, tAlternation, 0.5) * (1 - win(T, t5, 0.6, ease.move));
  const badge2 = win(T, t5 + 0.8, 0.5) * (1 - win(T, tCollapse, 0.6, ease.move));
  if (badge1 > 0.01) {
    out.push(
      <g key="b1" opacity={badge1}>
        <Txt x={640} y={150} size={30} font={mono}>
          {`flexible forger · round ${Math.round(fl)} / ${FLEX_N}`}
        </Txt>
        <Txt x={640} y={186} size={22} color={DIM}>
          an example run · they take turns
        </Txt>
      </g>,
    );
  }
  if (badge2 > 0.01) {
    out.push(
      <g key="b2" opacity={badge2}>
        <Txt x={640} y={150} size={30} font={mono}>
          {`narrow forger · round ${Math.round(nr)} / ${NARROW_N}`}
        </Txt>
        <Txt x={640} y={186} size={22} color={DIM} opacity={win(T, tCommit - 1.5, 0.5)}>
          narrow forger: a made-up example
        </Txt>
      </g>,
    );
  }
  const mc = win(T, tCollapse, 0.5, ease.pop) * (1 - win(T, t8, 0.6, ease.move));
  if (mc > 0.01) {
    out.push(
      <Txt key="mc" x={640} y={72} size={44} weight={700} color={INK} opacity={Math.min(1, mc)}>
        mode collapse
      </Txt>,
    );
  }
  const nl = win(T, tNoLikelihood, 0.5) * (1 - win(T, t10, 0.5, ease.move));
  if (nl > 0.01) {
    out.push(
      <g key="nl" opacity={nl}>
        <rect x={470} y={44} width={340} height={56} rx={14} fill="rgba(140,160,190,0.08)" stroke={ROSE} strokeWidth={1.6} />
        <Txt x={640} y={73} size={28} color={INK}>
          no likelihood · a critic
        </Txt>
      </g>,
    );
  }

  // ── L10: the family so far ──
  const tl1 = win(T, tOrganizes, 0.6);
  if (tileU > 0.01) {
    const TW = 215;
    const TH = 156;
    const cy = 330;
    const t4L = win(T, tGame, 0.5);
    const t5U = win(T, tWalking - 0.4, 0.6);
    out.push(
      <g key="tiles">
        <Tile cx={885} cy={cy} w={TW} h={TH} label="forger game" opacity={t4L} color={ORANGE} />
        <Tile cx={150} cy={cy} w={TW} h={TH} label="fit rings" opacity={tl1}>
          <RingsMini cx={150} cy={cy} w={TW} h={TH} />
        </Tile>
        <Tile cx={395} cy={cy} w={TW} h={TH} label="bottleneck" opacity={win(T, tOrganizes + 0.3, 0.6)}>
          <LineMini cx={395} cy={cy} w={TW} h={TH} />
        </Tile>
        <Tile cx={640} cy={cy} w={TW} h={TH} label="latent space" opacity={win(T, tOrganizes + 0.6, 0.6)}>
          <BellMini cx={640} cy={cy} w={TW} h={TH} />
        </Tile>
        <Tile cx={1130} cy={cy} w={TW} h={TH} opacity={t5U} dashed>
          <path d={spiralPath(1130, cy, 54)} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="5 5" />
          <Txt x={1130} y={cy - TH / 2 - 26} size={24} color={DIM}>
            chapter 5
          </Txt>
          <Txt x={1236} y={cy + TH / 2 + 62} size={24} color={SOFT} anchor="end">
            walk noise backward
          </Txt>
        </Tile>
      </g>,
    );
  }

  return (
    <g>
      <GlowDefs uid={UID} />
      {out}
    </g>
  );
}

function spiralPath(cx: number, cy: number, r: number) {
  let d = '';
  for (let i = 0; i <= 80; i++) {
    const t = 0.4 + (i / 80) * 1.8 * Math.PI;
    const rad = (r * t) / (0.4 + 1.8 * Math.PI);
    d += `${i ? 'L' : 'M'}${(cx + rad * Math.cos(t)).toFixed(1)} ${(cy - rad * Math.sin(t)).toFixed(1)}`;
  }
  return d;
}

export const vizScene = () => scene;

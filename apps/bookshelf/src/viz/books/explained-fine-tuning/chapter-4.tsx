// Fine-Tuning, chapter 4: one plot of a small network's function over x from −2 to 2, its 24 hidden units drawn as
// grey threads beneath it. It is really trained on the left wave (task A), then only on the right wave (task B), and
// the left half is torn apart while the loss on A climbs to 3.4; replay keeps it; three tools close the book.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Basket,
  DIM,
  ERROR_HI,
  FrozenBlock,
  INK,
  Label,
  NUDGE,
  NUDGE_HI,
  STUDENT_HI,
  Spring,
  TEACHER_HI,
  WEIGHT,
  clamp,
  fmt,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-fine-tuning-4';

// ───────────────────────── the network, really trained ─────────────────────────

const H = 24;
const fA = (x: number) => Math.sin(2.2 * x);
const fB = (x: number) => -Math.sin(2.2 * x) + 0.5;
const XA = Array.from({ length: 24 }, (_, i) => -2 + (2 * i) / 23);
const YA = XA.map(fA);
const XB = Array.from({ length: 24 }, (_, i) => (2 * i) / 23);
const YB = XB.map(fB);

interface Net {
  W1: number[];
  b1: number[];
  W2: number[];
  b2: number;
}
const g = gaussian(mulberry32(5));
const copyNet = (n: Net): Net => ({ W1: [...n.W1], b1: [...n.b1], W2: [...n.W2], b2: n.b2 });
const fwd = (n: Net, x: number) => {
  let y = n.b2;
  for (let h = 0; h < H; h++) y += n.W2[h] * Math.tanh(n.W1[h] * x + n.b1[h]);
  return y;
};
function trainStep(net: Net, X: number[], Y: number[], lr: number): void {
  const gW1 = new Array<number>(H).fill(0);
  const gb1 = new Array<number>(H).fill(0);
  const gW2 = new Array<number>(H).fill(0);
  let gb2 = 0;
  for (let n = 0; n < X.length; n++) {
    const x = X[n];
    const a = net.W1.map((w, h) => Math.tanh(w * x + net.b1[h]));
    let y = net.b2;
    for (let h = 0; h < H; h++) y += net.W2[h] * a[h];
    const d = (2 * (y - Y[n])) / X.length;
    gb2 += d;
    for (let h = 0; h < H; h++) {
      gW2[h] += d * a[h];
      const da = d * net.W2[h] * (1 - a[h] * a[h]);
      gW1[h] += da * x;
      gb1[h] += da;
    }
  }
  for (let h = 0; h < H; h++) {
    net.W1[h] -= lr * gW1[h];
    net.b1[h] -= lr * gb1[h];
    net.W2[h] -= lr * gW2[h];
  }
  net.b2 -= lr * gb2;
}
const loss = (n: Net, X: number[], Y: number[]) => X.reduce((a, x, i) => a + (fwd(n, x) - Y[i]) ** 2, 0) / X.length;

/** 3000 steps on A, then 3000 on B only, then (from the pretrained net) 3000 on B plus every third A point.
 *  The parameters are kept every 100 steps, and the loss on A with them. */
const RUN = (() => {
  const net: Net = {
    W1: Array.from({ length: H }, () => g() * 0.8),
    b1: Array.from({ length: H }, () => g() * 0.8),
    W2: Array.from({ length: H }, () => g() * 0.3),
    b2: 0,
  };
  const phase = (n: Net, X: number[], Y: number[]) => {
    const snaps: Net[] = [];
    const lossA: number[] = [];
    for (let s = 0; s < 3000; s++) {
      if (s % 100 === 0) {
        snaps.push(copyNet(n));
        lossA.push(loss(n, XA, YA));
      }
      trainStep(n, X, Y, 0.05);
    }
    snaps.push(copyNet(n));
    lossA.push(loss(n, XA, YA));
    return { snaps, lossA };
  };
  const A = phase(net, XA, YA);
  const pre = copyNet(net);
  const B = phase(net, XB, YB);
  const r = copyNet(pre);
  const Xm = [...XB, ...XA.filter((_, i) => i % 3 === 0)];
  const Ym = [...YB, ...YA.filter((_, i) => i % 3 === 0)];
  const Rp = phase(r, Xm, Ym);
  return { A, B, R: Rp };
})();
const netAt = (snaps: Net[], u: number): Net => {
  const f = clamp(u) * (snaps.length - 1);
  const i = Math.floor(f);
  const t = f - i;
  const a = snaps[i];
  const b = snaps[Math.min(snaps.length - 1, i + 1)];
  const L = (p: number, q: number) => p + (q - p) * t;
  return { W1: a.W1.map((v, k) => L(v, b.W1[k])), b1: a.b1.map((v, k) => L(v, b.b1[k])), W2: a.W2.map((v, k) => L(v, b.W2[k])), b2: L(a.b2, b.b2) };
};

// ───────────────────────── layout ─────────────────────────

const PX0 = 90;
const PX1 = 850;
const PY0 = 110;
const PY1 = 470;
const px = (x: number) => PX0 + ((x + 2) / 4) * (PX1 - PX0);
const py = (y: number) => PY1 - (y + 1.4) * 90;
const MID = px(0);
const NS = 96;
const XS = Array.from({ length: NS + 1 }, (_, i) => -2 + (4 * i) / NS);
const CH = { x0: 930, x1: 1200, y0: 160, y1: 430 }; // strip chart
const LMAX = 3.6;

const pathOf = (f: (x: number) => number, from = -2, to = 2) => {
  let d = '';
  for (const x of XS) {
    if (x < from - 1e-9 || x > to + 1e-9) continue;
    const y = Math.max(PY0 - 30, Math.min(PY1 + 30, py(f(x))));
    d += `${d ? 'L' : 'M'} ${px(x).toFixed(1)} ${y.toFixed(1)} `;
  }
  return d;
};

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const plot = tl.channel('plot', 0);
  const tintA = tl.channel('tintA', 0);
  const threads = tl.channel('threads', 0);
  const real = tl.channel('real', 0);
  const pA = tl.channel('pA', 0);
  const counter = tl.channel('counter', 0);
  const lossA0 = tl.channel('lossA0', 0);
  const pre = tl.channel('pre', 0);
  const tintB = tl.channel('tintB', 0);
  const bOnly = tl.channel('bOnly', 0);
  const greyA = tl.channel('greyA', 0);
  const pB = tl.channel('pB', 0);
  const nobody = tl.channel('nobody', 0);
  const torn = tl.channel('torn', 0);
  const share = tl.channel('share', 0);
  const chart = tl.channel('chart', 0);
  const fill = tl.channel('fill', 0);
  const climb = tl.channel('climb', 0);
  const bDone = tl.channel('bDone', 0);
  const gone = tl.channel('gone', 0);
  const stamp = tl.channel('stamp', 0);
  const reuse = tl.channel('reuse', 0);
  const replay = tl.channel('replay', 0);
  const rewind = tl.channel('rewind', 0);
  const mixIn = tl.channel('mixIn', 0);
  const same = tl.channel('same', 0);
  const pR = tl.channel('pR', 0);
  const rFill = tl.channel('rFill', 0);
  const rA = tl.channel('rA', 0);
  const rB = tl.channel('rB', 0);
  const pinch = tl.channel('pinch', 0);
  const chartOut = tl.channel('chartOut', 1);
  const tools = tl.channel<number[]>('tools', [0, 0, 0]);
  const scales = tl.channel('scales', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · the network fits the left wave
  tl.tween(plot, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(tintA, 1, { at: voice.on(0, 'fit'), dur: 0.6, ease: ease.enter });
  tl.tween(threads, 1, { at: voice.on(0, 'Twenty'), dur: 0.8, ease: ease.enter });
  tl.tween(real, 1, { at: voice.on(0, 'really'), dur: 0.5, ease: ease.enter });
  const aAt = voice.on(0, 'watch');
  const aEnd = voice.after(1, 'later');
  tl.tween(counter, 1, { at: aAt, dur: 0.3, ease: ease.enter });
  tl.tween(pA, 1, { at: aAt, dur: aEnd - aAt, ease: ease.linear });

  // 1 · loss 0.0002, the pretrained model
  tl.tween(real, 0, { at: voice.at(1) + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(lossA0, 1, { at: voice.on(1, 'two'), dur: 0.5, ease: ease.enter });
  tl.tween(pre, 1, { at: voice.on(1, 'pretrained'), dur: 0.5, ease: ease.enter });

  // 2 · a new job on the right, trained on B only
  tl.tween(pre, 0, { at: voice.at(2) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(tintB, 1, { at: voice.on(2, 'new'), dur: 0.6, ease: ease.enter });
  tl.tween(bOnly, 1, { at: voice.on(2, 'keep'), dur: 0.5, ease: ease.enter });
  tl.tween(greyA, 1, { at: voice.on(2, 'only#2'), dur: 0.6, ease: ease.move });

  // 3 · the right learns, the left is torn apart
  const bAt = voice.at(3) + 0.3;
  const bEnd = voice.on(3, 'because');
  tl.tween(pB, 1, { at: bAt, dur: bEnd - bAt, ease: ease.linear });
  tl.tween(nobody, 1, { at: voice.on(3, 'Nobody'), dur: 0.5, ease: ease.enter });
  tl.tween(torn, 1, { at: voice.on(3, 'torn'), dur: 0.6, ease: ease.enter });
  tl.tween(share, 1, { at: voice.on(3, 'share'), dur: 0.6, ease: ease.enter });

  // 4 · the strip chart climbs to 3.4; B is perfect; A is gone
  tl.tween(nobody, 0, { at: voice.at(4) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(bOnly, 0, { at: voice.at(4) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(share, 0, { at: voice.at(4) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(chart, 1, { at: voice.on(4, 'strip'), dur: 0.6, ease: ease.enter });
  tl.tween(fill, 1, { at: voice.on(4, 'measured'), dur: voice.after(4, 'four') - voice.on(4, 'measured'), ease: ease.linear });
  tl.tween(climb, 1, { at: voice.on(4, 'three'), dur: 0.5, ease: ease.enter });
  tl.tween(bDone, 1, { at: voice.on(4, 'Task'), dur: 0.5, ease: ease.enter });
  tl.tween(gone, 1, { at: voice.on(4, 'Task#2'), dur: 0.5, ease: ease.enter });

  // 5 · catastrophic forgetting: the shared units were reused
  tl.tween(stamp, 1, { at: voice.on(5, 'catastrophic'), dur: 0.5, ease: ease.pop });
  tl.tween(reuse, 1, { at: voice.on(5, 'units'), dur: voice.after(5, 'one') - voice.on(5, 'units'), ease: ease.linear });

  // 6 · replay: rewind, mix in one old example per three new
  const l6 = voice.at(6) + 0.1;
  tl.tween(stamp, 0, { at: l6, dur: 0.4, ease: ease.move });
  tl.tween(gone, 0, { at: l6, dur: 0.4, ease: ease.move });
  tl.tween(torn, 0, { at: voice.on(6, 'Rewind'), dur: 0.6, ease: ease.move });
  tl.tween(replay, 1, { at: voice.on(6, 'replay'), dur: 0.5, ease: ease.enter });
  tl.tween(rewind, 1, { at: voice.on(6, 'Rewind'), dur: 1.4, ease: ease.move });
  tl.tween(mixIn, 1, { at: voice.on(6, 'mix'), dur: 1.0, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(6, 'Same'), dur: 0.5, ease: ease.enter });

  // 7 · the strip chart barely twitches: A 0.009, B 0.006
  const rAt = voice.at(7) + 0.1;
  tl.tween(pR, 1, { at: rAt, dur: voice.on(7, 'holds') - rAt, ease: ease.linear });
  tl.tween(rFill, 1, { at: rAt, dur: voice.on(7, 'holds') - rAt, ease: ease.linear });
  tl.tween(rA, 1, { at: voice.on(7, 'zero'), dur: 0.5, ease: ease.enter });
  tl.tween(rB, 1, { at: voice.on(7, 'zero#4'), dur: 0.5, ease: ease.enter });
  tl.tween(pinch, 1, { at: voice.on(7, 'pinch'), dur: 0.5, ease: ease.enter });
  tl.tween(same, 0, { at: rAt, dur: 0.4, ease: ease.move });

  // 8 · the toolkit
  const l8 = voice.at(8) + 0.1;
  tl.tween(chartOut, 0, { at: l8, dur: 0.6, ease: ease.move });
  tl.tween(pinch, 0, { at: l8, dur: 0.5, ease: ease.move });
  tl.tween(tools, [1, 0, 0], { at: voice.on(8, 'Replay'), dur: 0.6, ease: ease.enter });
  tl.tween(tools, [1, 1, 0], { at: voice.on(8, 'regularization'), dur: 0.6, ease: ease.enter });
  tl.tween(tools, [1, 1, 1], { at: voice.on(8, 'freezing'), dur: 0.6, ease: ease.enter });
  tl.tween(scales, 1, { at: voice.on(8, 'win'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, plot, tintA, threads, real, pA, counter, lossA0, pre, tintB, bOnly, greyA, pB, nobody, torn, share, chart,
    fill, climb, bDone, gone, stamp, reuse, replay, rewind, mixIn, same, pR, rFill, rA, rB, pinch, chartOut, tools, scales,
  };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────

export function Render({ s }: { s: SceneState }) {
  const v = <T,>(c: { key: string; __type?: T }) => s.get(c);
  const life = v(scene.life);
  const plot = v(scene.plot);
  const tintA = v(scene.tintA);
  const threads = v(scene.threads);
  const real = v(scene.real);
  const pA = v(scene.pA);
  const counter = v(scene.counter);
  const lossA0 = v(scene.lossA0);
  const pre = v(scene.pre);
  const tintB = v(scene.tintB);
  const bOnly = v(scene.bOnly);
  const greyA = v(scene.greyA);
  const pB = v(scene.pB);
  const nobody = v(scene.nobody);
  const torn = v(scene.torn);
  const share = v(scene.share);
  const chart = v(scene.chart);
  const fill = v(scene.fill);
  const climb = v(scene.climb);
  const bDone = v(scene.bDone);
  const gone = v(scene.gone);
  const stamp = v(scene.stamp);
  const reuse = v(scene.reuse);
  const replay = v(scene.replay);
  const rewind = v(scene.rewind);
  const mixIn = v(scene.mixIn);
  const same = v(scene.same);
  const pR = v(scene.pR);
  const rFill = v(scene.rFill);
  const rA = v(scene.rA);
  const rB = v(scene.rB);
  const pinch = v(scene.pinch);
  const chartOut = v(scene.chartOut);
  const tools = v(scene.tools);
  const scales = v(scene.scales);

  // which network is drawn
  let net: Net;
  let step = 0;
  if (pR > 0) {
    net = netAt(RUN.R.snaps, pR);
    step = pR * 3000;
  } else if (pB > 0) {
    net = netAt(RUN.B.snaps, pB * (1 - rewind));
    step = pB * (1 - rewind) * 3000;
  } else {
    net = netAt(RUN.A.snaps, pA);
    step = pA * 3000;
  }
  const f = (x: number) => fwd(net, x);
  const training = (pA > 0 && pA < 1) || (pB > 0 && pB < 1 && rewind === 0) || (pR > 0 && pR < 1);

  // the 24 hidden units: each one's contribution to the output, across the whole axis
  const unitPaths = threads > 0.01
    ? Array.from({ length: H }, (_, h) => pathOf((x) => net.W2[h] * Math.tanh(net.W1[h] * x + net.b1[h]) + 0.6 - 0.6))
    : [];
  const shareGlow = Math.max(share, reuse > 0 && reuse < 1 ? 0.6 : 0);

  const leftRed = torn * (pR > 0 ? 0 : 1);

  return (
    <g>
      <defs>
        <clipPath id={`${ID}-plot`}>
          <rect x={PX0 - 6} y={PY0 - 10} width={PX1 - PX0 + 12} height={PY1 - PY0 + 20} />
        </clipPath>
        <radialGradient id={`${ID}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#2f9e6b" stopOpacity={0.14} />
          <stop offset="100%" stopColor="#2f9e6b" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={470} cy={290} rx={520} ry={290} fill={`url(#${ID}-halo)`} />

      {/* the two halves */}
      <rect x={PX0} y={PY0} width={MID - PX0} height={PY1 - PY0} rx={10} fill="#2b6fb0" opacity={0.12 * tintA} />
      <rect x={MID} y={PY0} width={PX1 - MID} height={PY1 - PY0} rx={10} fill={NUDGE} opacity={0.1 * tintB} />
      {gone > 0.01 && <rect x={PX0} y={PY0} width={MID - PX0} height={PY1 - PY0} rx={10} fill={ERROR_HI} opacity={0.12 * gone * (0.7 + 0.3 * Math.sin(life * 5))} />}
      <g opacity={plot}>
        <line x1={PX0} y1={py(0)} x2={PX1} y2={py(0)} stroke={DIM} strokeWidth={1.5} opacity={0.5} />
        <line x1={MID} y1={PY0} x2={MID} y2={PY1} stroke={DIM} strokeWidth={1.5} strokeDasharray="4 6" opacity={0.6} />
        <rect x={PX0} y={PY0} width={PX1 - PX0} height={PY1 - PY0} rx={10} fill="none" stroke={DIM} strokeOpacity={0.35} strokeWidth={1.5} />
      </g>

      <g clipPath={`url(#${ID}-plot)`}>
        {/* the units */}
        {unitPaths.map((d, h) => {
          const wave = reuse > 0 && reuse < 1 ? clamp(1 - Math.abs(reuse * (H + 6) - 3 - h) / 3) : 0;
          return (
            <path
              key={h}
              d={d}
              fill="none"
              stroke={wave > 0 ? NUDGE_HI : WEIGHT}
              strokeWidth={1.6 + 1.4 * wave}
              opacity={threads * (0.22 + 0.25 * shareGlow + 0.6 * wave)}
            />
          );
        })}
        {/* targets */}
        <path d={pathOf(fA, -2, 0)} fill="none" stroke={TEACHER_HI} strokeWidth={3} strokeDasharray="3 8" strokeLinecap="round" opacity={tintA} />
        <path d={pathOf(fB, 0, 2)} fill="none" stroke={NUDGE_HI} strokeWidth={3} strokeDasharray="3 8" strokeLinecap="round" opacity={tintB} />
        {XA.map((x, i) => {
          const kept = i % 3 === 0 ? mixIn : 0;
          const grey = greyA * (1 - kept);
          return (
            <circle
              key={`a${i}`}
              cx={px(x)}
              cy={py(YA[i])}
              r={kept > 0 ? 6 + 2 * pinch * (0.5 + 0.5 * Math.sin(life * 6)) : 5}
              fill={grey > 0.5 ? 'none' : TEACHER_HI}
              stroke={grey > 0.5 ? DIM : TEACHER_HI}
              strokeWidth={2}
              opacity={tintA * (1 - 0.55 * grey)}
            />
          );
        })}
        {XB.map((x, i) => (
          <circle key={`b${i}`} cx={px(x)} cy={py(YB[i])} r={5} fill={NUDGE_HI} opacity={tintB} />
        ))}
        {/* the network's function */}
        <path d={pathOf(f)} fill="none" stroke={STUDENT_HI} strokeWidth={12} opacity={0.12 * plot} strokeLinejoin="round" />
        <path d={pathOf(f, 0, 2)} fill="none" stroke={STUDENT_HI} strokeWidth={5} opacity={plot} strokeLinejoin="round" strokeLinecap="round" />
        <path d={pathOf(f, -2, 0)} fill="none" stroke={leftRed > 0.5 ? ERROR_HI : STUDENT_HI} strokeWidth={5} opacity={plot} strokeLinejoin="round" strokeLinecap="round" />
        {(() => {
          const xr = -2 + ((life * 0.7) % 4);
          const yr = py(f(xr));
          if (yr < PY0 - 20 || yr > PY1 + 20) return null;
          return (
            <g opacity={plot}>
              <circle cx={px(xr)} cy={yr} r={16} fill={xr < 0 && leftRed > 0.5 ? ERROR_HI : STUDENT_HI} opacity={0.18} />
              <circle cx={px(xr)} cy={yr} r={6} fill="#ffffff" opacity={0.9} />
            </g>
          );
        })()}
      </g>

      {/* names on the plot */}
      <Label x={PX0 + 18} y={PY0 + 38} text="task A" size={32} weight={700} anchor="start" color={TEACHER_HI} opacity={tintA} />
      <Label x={PX0 + 18} y={PY0 + 72} text={halfLossA(lossA0, climb, rA, pR, rewind, pB)} size={28} anchor="start" color={(climb > 0.5 || pB > 0.03) && pR === 0 && rewind < 0.5 ? ERROR_HI : INK} opacity={Math.max(lossA0, rA) * (rewind > 0 && rewind < 1 ? Math.abs(rewind - 0.5) * 2 : 1)} />
      <Label x={PX1 - 18} y={PY0 + 38} text="task B" size={32} weight={700} anchor="end" color={NUDGE_HI} opacity={tintB} />
      <Label x={PX1 - 18} y={PY0 + 72} text={rB > 0.01 ? 'loss 0.006, was 0.001' : 'loss 0.001'} size={28} anchor="end" color={INK} opacity={rB > 0.01 ? rB : bDone * (1 - rewind)} />
      <Label x={MID - 18} y={PY1 - 22} text="the network" size={28} anchor="end" color={STUDENT_HI} opacity={plot * (1 - tintB) * (1 - pre)} />
      <Label x={PX0} y={PY1 + 40} text="24 hidden units" size={28} anchor="start" color={WEIGHT} opacity={threads * (1 - tools[0])} />
      <Label x={PX0 + 230} y={PY1 + 40} text="trained for real" size={28} anchor="start" color={DIM} opacity={real} />
      <Label x={PX0 + 230} y={PY1 + 40} text="same 24 units serve both halves" size={28} anchor="start" color={WEIGHT} opacity={share} />
      <Label x={PX0 + 230} y={PY1 + 40} text="the shared units were reused" size={28} anchor="start" color={NUDGE_HI} opacity={reuse > 0 ? clamp(reuse * 6) * (1 - replay) : 0} />
      {pre > 0.01 && (
        <g opacity={pre}>
          <rect x={px(-1.6) - 10} y={PY1 - 64} width={300} height={46} rx={23} fill="#13241c" stroke={STUDENT_HI} strokeWidth={2} />
          <Label x={px(-1.6) + 140} y={PY1 - 32} text="the pretrained model" size={28} weight={700} color={STUDENT_HI} />
        </g>
      )}
      <Label x={px(-1)} y={PY1 - 40} text="nobody trains this half" size={28} color={INK} opacity={nobody} />
      {bOnly > 0.01 && (
        <g opacity={bOnly}>
          <Label x={px(1)} y={PY1 - 30} text="train on B only" size={30} weight={700} color={NUDGE_HI} />
        </g>
      )}
      {replay > 0.01 && (
        <g opacity={replay * (1 - tools[0])}>
          <Label x={PX0 + 230} y={PY1 + 40} text="replay" size={30} weight={700} anchor="start" color={TEACHER_HI} />
          <Label x={PX0 + 340} y={PY1 + 40} text="1 old example per 3 new" size={28} anchor="start" color={INK} opacity={mixIn} />
        </g>
      )}

      {/* the step counter, then the strip chart */}
      {counter > 0.01 && chart < 0.99 && (
        <g opacity={counter * (1 - chart)}>
          <Label x={1065} y={250} text="step" size={30} color={DIM} />
          <Label x={1065} y={318} text={fmt(Math.round(step / 10) * 10)} size={72} weight={800} mono color={training ? INK : INK} />
        </g>
      )}
      {chart > 0.01 && chartOut > 0.01 && (
        <Chart stampSeen={replay > 0 ? 1 : 0} chart={chart * chartOut} fill={fill} climb={climb} rFill={rFill} replay={replay} stamp={stamp} same={same} rA={rA} rewind={rewind} />
      )}

      {/* 8 · the toolkit */}
      <Tools t={tools} life={life} />
      {scales > 0.01 && <Scales x={MID} y={64} u={scales} life={life} />}
    </g>
  );
}


function halfLossA(lossA0: number, climb: number, rA: number, pR: number, rewind: number, pB: number) {
  if (rA > 0.01) return 'loss 0.009';
  if (pR > 0 || rewind > 0.5) return 'loss 0.0002';
  if (climb > 0.5) return 'loss 3.4';
  if (pB > 0.03) return `loss ${RUN.B.lossA[Math.round(pB * 30)].toFixed(1)}`; // it moves with the curve
  if (lossA0 > 0) return 'loss 0.0002';
  return '';
}

function Chart({ chart, fill, climb, rFill, replay, stamp, same, rA, rewind, stampSeen }: { stampSeen: number; chart: number; fill: number; climb: number; rFill: number; replay: number; stamp: number; same: number; rA: number; rewind: number }) {
  const { x0, x1, y0, y1 } = CH;
  const X = (i: number) => x0 + (i / 30) * (x1 - x0);
  const Y = (l: number) => y1 - (l / LMAX) * (y1 - y0);
  const ghost = replay > 0 ? 1 - 0.7 * rewind : 0;
  const nB = Math.floor(fill * 30 + 1e-6);
  const nR = Math.floor(rFill * 30 + 1e-6);
  const dB = RUN.B.lossA.slice(0, nB + 1).map((l, i) => `${i ? 'L' : 'M'} ${X(i).toFixed(1)} ${Y(l).toFixed(1)}`).join(' ');
  const dR = RUN.R.lossA.slice(0, nR + 1).map((l, i) => `${i ? 'L' : 'M'} ${X(i).toFixed(1)} ${Y(l).toFixed(1)}`).join(' ');
  return (
    <g opacity={chart}>
      <Label x={x0} y={y0 - 34} text="loss on task A (toy run)" size={26} weight={700} anchor="start" color={INK} />
      <line x1={x0} y1={y1} x2={x1} y2={y1} stroke={DIM} strokeWidth={2} />
      <line x1={x0} y1={y0} x2={x0} y2={y1} stroke={DIM} strokeWidth={2} />
      <Label x={x0 - 10} y={y1 + 8} text="0" size={22} anchor="end" color={DIM} />
      <Label x={x1} y={y1 + 34} text="every 100 steps" size={22} anchor="end" color={DIM} opacity={1 - stampSeen} />
      {fill > 0 && (
        <g opacity={replay > 0 ? 0.35 + 0.65 * (1 - ghost) : 1}>
          <path d={dB} fill="none" stroke={ERROR_HI} strokeWidth={4} strokeLinejoin="round" />
          {RUN.B.lossA.slice(0, nB + 1).map((l, i) => (
            <circle key={i} cx={X(i)} cy={Y(l)} r={4} fill={ERROR_HI} />
          ))}
          <Label x={x1} y={Y(RUN.B.lossA[30]) - 16} text={replay > 0 ? 'without replay: 3.4' : '0.0002 → 3.4'} size={replay > 0 ? 24 : 34} weight={700} anchor="end" color={ERROR_HI} opacity={climb} />
        </g>
      )}
      {rFill > 0 && (
        <g>
          <path d={dR} fill="none" stroke={STUDENT_HI} strokeWidth={4} strokeLinejoin="round" />
          {RUN.R.lossA.slice(0, nR + 1).map((l, i) => (
            <circle key={i} cx={X(i)} cy={Y(l)} r={4} fill={STUDENT_HI} />
          ))}
          <Label x={x1} y={Y(0) - 18} text="with replay: 0.009" size={26} weight={700} anchor="end" color={STUDENT_HI} opacity={rA} />
        </g>
      )}
      {stamp > 0.01 && (
        <g transform={`translate(${lerp(x0, x1, 0.6)} ${y1 - 66}) scale(${0.5 + 0.2 * clamp(stamp)})`} opacity={clamp(stamp)}>
          <rect x={-150} y={-52} width={300} height={100} rx={12} fill="#1d0f11" stroke={ERROR_HI} strokeWidth={4} />
          <Label x={0} y={-14} text="catastrophic" size={34} weight={800} color={ERROR_HI} />
          <Label x={0} y={34} text="forgetting" size={34} weight={800} color={ERROR_HI} />
        </g>
      )}
      {same > 0.01 && (
        <g opacity={same}>
          <Label x={(x0 + x1) / 2 + 20} y={y0 + 150} text="same 3,000 steps" size={28} weight={700} color={INK} />
          <Label x={(x0 + x1) / 2 + 20} y={y0 + 186} text="same learning rate" size={28} weight={700} color={INK} />
        </g>
      )}
    </g>
  );
}

function Tools({ t, life }: { t: number[]; life: number }) {
  if (t[0] < 0.01) return null;
  const x = 1010;
  return (
    <g>
      <g opacity={t[0]} transform={`translate(0 ${10 * (1 - smooth(t[0]))})`}>
        <Basket x={x - 90} y={150} w={80} />
        <Label x={x - 30} y={166} text="replay" size={30} weight={700} anchor="start" color={TEACHER_HI} />
      </g>
      <g opacity={t[1]} transform={`translate(0 ${10 * (1 - smooth(t[1]))})`}>
        <circle cx={x - 140} cy={278} r={7} fill={WEIGHT} />
        <Spring x1={x - 132} x2={x - 30 + 6 * Math.sin(life * 3)} y={278} r={12} turns={6} color={TEACHER_HI} />
        <circle cx={x - 26 + 6 * Math.sin(life * 3)} cy={278} r={9} fill={WEIGHT} />
        <Label x={x - 4} y={268} text="a spring to" size={28} weight={700} anchor="start" color={INK} />
        <Label x={x - 4} y={300} text="the old weights" size={28} weight={700} anchor="start" color={INK} />
      </g>
      <g opacity={t[2]} transform={`translate(0 ${10 * (1 - smooth(t[2]))})`}>
        <FrozenBlock id={`${ID}-frozen`} x={x - 150} y={360} size={96} strip={6} lock={1} glow={0.6 + 0.4 * Math.sin(life * 3)} dot={12} />
        <Label x={x - 34} y={400} text="freeze most" size={28} weight={700} anchor="start" color={WEIGHT} />
        <Label x={x - 34} y={434} text="+ a low-rank nudge" size={28} weight={700} anchor="start" color={NUDGE_HI} />
      </g>
    </g>
  );
}

function Scales({ x, y, u, life }: { x: number; y: number; u: number; life: number }) {
  const tilt = Math.sin(life * 1.6) * 1.5 * (1 - u) ;
  return (
    <g opacity={u}>
      <line x1={x} y1={y - 8} x2={x} y2={y + 40} stroke={INK} strokeWidth={3} />
      <g transform={`rotate(${tilt} ${x} ${y})`}>
        <line x1={x - 120} y1={y} x2={x + 120} y2={y} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <Label x={x - 130} y={y + 10} text="A" size={30} weight={800} anchor="end" color={TEACHER_HI} />
        <Label x={x + 130} y={y + 10} text="B" size={30} weight={800} anchor="start" color={NUDGE_HI} />
      </g>
      <Label x={x + 180} y={y + 10} text="win B without paying in A" size={28} weight={700} anchor="start" color={INK} />
    </g>
  );
}

export const vizScene = () => scene;

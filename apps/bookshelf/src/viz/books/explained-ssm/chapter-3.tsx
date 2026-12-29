// State-Space Models, chapter 3: one output curve painted twice — teal dots, step by step, by a four-number state
// riding along the input; a green line, all at once, by sliding one fixed violet kernel. They agree to 6.7 × 10⁻¹⁶.
import type { ReactElement } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  CastDefs,
  DIM,
  FLAG,
  FLAG_LIT,
  Gate,
  Label,
  NowDot,
  READ,
  READ_LIT,
  RIGHT,
  SIGNAL,
  STATE,
  STATE_LIT,
  STATE_RIM,
  StateCase,
  TROUBLE,
  clamp01,
  lerp,
  linePath,
  mono,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-ssm-3';

// ── one model, computed both ways (copied from the book's earlier scene) ───
const N = 4;
const T = 32;
const rand = mulberry32(20260703);
const A = Array.from({ length: N }, () => 0.7 + rand() * 0.28);
const B = Array.from({ length: N }, () => rand() * 2 - 1);
const C = Array.from({ length: N }, () => rand() * 2 - 1);
const X = Array.from({ length: T }, (_, t) => Math.sin(t * 0.4) + (t === 10 ? 1.5 : 0));
const HS: number[][] = [];
const Y_REC: number[] = (() => {
  let h = new Array<number>(N).fill(0);
  const out: number[] = [];
  for (let t = 0; t < T; t++) {
    h = h.map((hi, i) => A[i] * hi + B[i] * X[t]);
    HS.push([...h]);
    out.push(h.reduce((acc, hi, i) => acc + C[i] * hi, 0));
  }
  return out;
})();
const KERNEL = Array.from({ length: T }, (_, j) => C.reduce((acc, c, i) => acc + c * Math.pow(A[i], j) * B[i], 0));
const Y_CONV = Array.from({ length: T }, (_, t) => {
  let sum = 0;
  for (let j = 0; j <= t; j++) sum += KERNEL[j] * X[t - j];
  return sum;
});
const DIFFS = Y_REC.map((y, t) => Math.abs(y - Y_CONV[t]));
const MAX_DIFF = Math.max(...DIFFS); // 6.7e-16 with this seed
const MAX_AT = DIFFS.indexOf(MAX_DIFF);
const GAP_TEXT = (() => {
  const e = Math.floor(Math.log10(MAX_DIFF));
  const m = MAX_DIFF / Math.pow(10, e);
  const sup = String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
  return `${m.toFixed(1)} × 10${sup}`;
})();
const H_MAX = Math.max(...HS.flat().map(Math.abs));

// ── geometry ───────────────────────────────────────────────────────────────
const tx = (t: number) => 150 + t * 31.5;
type InFrame = { y: number; a: number };
const IN_BIG: InFrame = { y: 340, a: 120 };
const IN_TOP: InFrame = { y: 112, a: 36 };
const K_BASE = 300;
const K_SCALE = 260;
type OutFrame = { y0: number; s: number };
const OUT_MAIN: OutFrame = { y0: 505, s: 96 };
const OUT_LANE: OutFrame = { y0: 300, s: 62 };
const OUT_END: OutFrame = { y0: 470, s: 125 };
const yOut = (f: OutFrame, v: number) => f.y0 - f.s * v;
const BOX_W = 124;
const BOX_H = 80;
const LANE2 = { y0: 500, s: 48 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const DUR = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, DUR, { at: 0, dur: DUR, ease: ease.linear });

  const card = tl.channel('card', 0);
  const cardAway = tl.channel('cardAway', 0);
  const inDraw = tl.channel('inDraw', 0);
  const inF = tl.channel<InFrame>('inF', IN_BIG);
  const inOp = tl.channel('inOp', 1);
  const spike = tl.channel('spike', 0);
  const inLbl = tl.channel('inLbl', 0);
  const path1 = tl.channel('path1', 0);
  const boxOp = tl.channel('boxOp', 0);
  const step = tl.channel('step', 0);
  const counter = tl.channel('counter', 0);
  const chain = tl.channel('chain', 0);
  const slow = tl.channel('slow', 0);
  const scan = tl.channel('scan', 0);
  const melt = tl.channel('melt', 0);
  const bars = tl.channel('bars', 0);
  const curve = tl.channel('curve', 0);
  const unLbl = tl.channel('unLbl', 0);
  const fixLbl = tl.channel('fixLbl', 0);
  const kLbl = tl.channel('kLbl', 0);
  const onceLbl = tl.channel('onceLbl', 0);
  const fan = tl.channel('fan', 0);
  const conv = tl.channel('conv', 0);
  const noLbl = tl.channel('noLbl', 0);
  const kOp = tl.channel('kOp', 1);
  const match = tl.channel('match', 0);
  const matchLbl = tl.channel('matchLbl', 0);
  const lens = tl.channel('lens', 0);
  const gap = tl.channel('gap', 0);
  const dust = tl.channel('dust', 0);
  const same = tl.channel('same', 0);
  const out = tl.channel<OutFrame>('out', OUT_MAIN);
  const recOp = tl.channel('recOp', 1);
  const lanes = tl.channel('lanes', 0);
  const train = tl.channel('train', 0);
  const infer = tl.channel('infer', 0);
  const infStep = tl.channel('infStep', 0);
  const kBig = tl.channel('kBig', 0);
  const dials = tl.channel('dials', 0);
  const wobble = tl.channel('wobble', 0);
  const selLbl = tl.channel('selLbl', 0);
  const mamba = tl.channel('mamba', 0);
  const names = tl.channel('names', 0);
  const name2 = tl.channel('name2', 0);
  const check = tl.channel('check', 0);

  // 0 — a secret identity; one input, a sine wave with a spike on step ten
  tl.tween(card, 1, { at: 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(cardAway, 1, { at: voice.on(0, 'here') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(inDraw, 1, { at: voice.on(0, 'input'), dur: voice.on(0, 'spike') - voice.on(0, 'input') + 0.3, ease: ease.draw });
  tl.tween(inLbl, 1, { at: voice.on(0, 'sine'), dur: 0.5, ease: ease.enter });
  tl.tween(spike, 1, { at: voice.on(0, 'spike') - 0.05, dur: 0.6, ease: ease.pop });

  // 1 — path one: a four-number state reads the input one step at a time
  tl.tween(inF, IN_TOP, { at: voice.on(1, 'tiny') - 0.6, dur: 1.1, ease: ease.move });
  tl.tween(path1, 1, { at: voice.on(1, 'machine'), dur: 0.5, ease: ease.enter });
  tl.tween(boxOp, 1, { at: voice.on(1, 'four-number') - 0.1, dur: 0.5, ease: ease.enter });
  const runAt = voice.on(1, 'chews');
  const runEnd = voice.after(2, 'before') + 0.3;
  tl.tween(step, T - 1, { at: runAt, dur: runEnd - runAt, ease: ease.linear });

  // 2 — thirty two steps in order, each needing the one before; slow as a plain loop, a parallel scan helps
  tl.tween(counter, 1, { at: voice.on(2, 'thirty') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(chain, 1, { at: voice.on(2, 'each') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(path1, 0, { at: voice.on(2, 'slow') - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(slow, 1, { at: voice.on(2, 'slow') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(scan, 1, { at: voice.on(2, 'parallel') - 0.1, dur: 0.8, ease: ease.enter });

  // 3 — unroll it: each past input, weighted by what survives the decay; the weights form one fixed curve
  const r3 = voice.at(3);
  for (const ch of [counter, chain, slow, scan]) tl.tween(ch, 0, { at: r3, dur: 0.5, ease: ease.enter });
  tl.tween(melt, 1, { at: voice.on(3, 'unroll') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(unLbl, 1, { at: voice.on(3, 'unroll'), dur: 0.5, ease: ease.enter });
  tl.tween(bars, 1, { at: voice.on(3, 'each') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(curve, 1, { at: voice.on(3, 'fixed') - 0.2, dur: 1.0, ease: ease.draw });
  tl.tween(fixLbl, 1, { at: voice.on(3, 'fixed') - 0.1, dur: 0.5, ease: ease.enter });

  // 4 — a convolution kernel, computed once; slid across the whole input in one shot
  tl.tween(unLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(fixLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(kLbl, 1, { at: voice.on(4, 'kernel') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(onceLbl, 1, { at: voice.on(4, 'computed') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fan, 1, { at: voice.on(4, 'slide') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(conv, 1, { at: voice.on(4, 'one shot') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(noLbl, 1, { at: voice.on(4, 'no state') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fan, 0, { at: voice.after(4, 'waiting') + 0.2, dur: 0.8, ease: ease.enter });

  // 5 — the two land on top of each other; all thirty two values checked
  const r5 = voice.at(5);
  for (const ch of [kLbl, onceLbl, noLbl]) tl.tween(ch, 0, { at: r5, dur: 0.4, ease: ease.enter });
  tl.tween(kOp, 0, { at: r5, dur: 0.6, ease: ease.enter });
  tl.tween(inOp, 0, { at: r5, dur: 0.6, ease: ease.enter });
  tl.tween(match, 1, { at: voice.on(5, 'every') - 0.1, dur: voice.after(5, 'values') - voice.on(5, 'every') + 0.1, ease: ease.linear });
  tl.tween(matchLbl, 1, { at: voice.on(5, 'every') + 0.1, dur: 0.4, ease: ease.enter });

  // 6 — the largest gap: 6.7 × 10⁻¹⁶, floating point dust; the same function
  const r6 = voice.at(6);
  tl.tween(lens, 1, { at: r6 + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(gap, 1, { at: voice.on(6, 'seven') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dust, 1, { at: voice.on(6, 'floating') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(same, 1, { at: voice.on(6, 'same') - 0.1, dur: 0.5, ease: ease.pop });

  // 7 — training uses the parallel form; inference flips to the tiny recurrent state
  const r7 = voice.at(7);
  const lanesAt = voice.on(7, 'training') - 0.6;
  for (const ch of [lens, gap, dust, same, matchLbl, match]) tl.tween(ch, 0, { at: lanesAt - 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(out, OUT_LANE, { at: lanesAt, dur: 1.0, ease: ease.move });
  tl.tween(recOp, 0, { at: lanesAt - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lanes, 1, { at: lanesAt + 0.4, dur: 0.5, ease: ease.enter });
  void r7;
  tl.tween(train, 1, { at: voice.on(7, 'training') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(infer, 1, { at: voice.on(7, 'inference') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(infStep, T - 1, { at: voice.on(7, 'inference') - 0.1, dur: voice.at(8) + 0.6 - voice.on(7, 'inference'), ease: ease.linear });

  // 8 — the caveat: input-set gates break the fixed kernel; Mamba uses a parallel scan instead
  const r8 = voice.at(8);
  for (const ch of [lanes, train, infer, conv]) tl.tween(ch, 0, { at: r8, dur: 0.6, ease: ease.enter });
  tl.tween(kBig, 1, { at: r8 + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(dials, 1, { at: voice.on(8, 'gates') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(wobble, 1, { at: voice.on(8, 'breaks') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(selLbl, 1, { at: voice.on(8, 'breaks'), dur: 0.5, ease: ease.enter });
  tl.tween(mamba, 1, { at: voice.on(8, 'parallel') - 0.1, dur: 0.7, ease: ease.enter });

  // 9 — one model, two faces; checked to 6.7 × 10⁻¹⁶
  const r9 = voice.at(9);
  for (const ch of [kBig, dials, wobble, selLbl, mamba]) tl.tween(ch, 0, { at: r9, dur: 0.6, ease: ease.enter });
  tl.tween(out, OUT_END, { at: r9 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(conv, 1, { at: r9 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(recOp, 1, { at: r9 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(names, 1, { at: voice.on(9, 'recurrence') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(name2, 1, { at: voice.on(9, 'convolution') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(check, 1, { at: voice.on(9, 'verified') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, life, card, cardAway, inDraw, inOp, spike, inLbl, path1, boxOp, step, counter, chain, slow, scan, melt, bars,
    curve, unLbl, fixLbl, kLbl, onceLbl, fan, conv, noLbl, kOp, match, matchLbl, lens, gap, dust, same, out, recOp,
    lanes, train, infer, infStep, kBig, dials, wobble, selLbl, mamba, names, name2, check, inF,
  };
}
const scene = buildScene();

/** the four-cell violet state riding at step t */
function StateBox({ x, y, h, opacity, k = 1 }: { x: number; y: number; h: number[]; opacity: number; k?: number }) {
  if (opacity <= 0.001) return null;
  const w = BOX_W * k;
  const hh = BOX_H * k;
  const cw = (w - 16 * k) / N;
  return (
    <g opacity={opacity}>
      <StateCase id={ID} x={x - w / 2} y={y - hh / 2} w={w} h={hh} rx={10 * k} glow={0.5} />
      <line x1={x - w / 2 + 6} y1={y} x2={x + w / 2 - 6} y2={y} stroke={STATE} strokeOpacity={0.5} strokeWidth={1} />
      {h.map((v, i) => {
        const bh = (v / H_MAX) * (hh / 2 - 6);
        return (
          <rect
            key={i}
            x={x - w / 2 + 8 * k + i * cw + cw * 0.15}
            y={bh >= 0 ? y - bh : y}
            width={cw * 0.7}
            height={Math.max(1.5, Math.abs(bh))}
            rx={2}
            fill={`url(#${ID}-bar)`}
          />
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const card = s.get(scene.card);
  const cardAway = s.get(scene.cardAway);
  const inDraw = s.get(scene.inDraw);
  const inF = s.get(scene.inF);
  const yIn = (v: number) => inF.y - inF.a * v;
  const inOp = s.get(scene.inOp);
  const spike = s.get(scene.spike);
  const step = s.get(scene.step);
  const boxOp = s.get(scene.boxOp);
  const melt = s.get(scene.melt);
  const bars = s.get(scene.bars);
  const curve = s.get(scene.curve);
  const fan = s.get(scene.fan);
  const conv = s.get(scene.conv);
  const kOp = s.get(scene.kOp);
  const match = s.get(scene.match);
  const lens = s.get(scene.lens);
  const f = s.get(scene.out);
  const recOp = s.get(scene.recOp);
  const lanes = s.get(scene.lanes);
  const infStep = s.get(scene.infStep);
  const kBig = s.get(scene.kBig);
  const wobble = s.get(scene.wobble);
  const chain = s.get(scene.chain);

  const cur = Math.floor(step + 1e-6);
  const frac = step - cur;
  const stepE = cur + smooth(frac / 0.5);
  const shown = boxOp > 0 ? cur : -1; // outputs read off so far

  // ── input ──
  const inPts: [number, number][] = [];
  const inEnd = inDraw * (T - 1);
  for (let t = 0; t <= inEnd + 1e-6 && t < T; t++) inPts.push([tx(t), yIn(X[t] - (t === 10 ? 1.5 * (1 - clamp01(spike)) : 0))]);
  if (inEnd < T - 1 && inPts.length) {
    const t0 = Math.floor(inEnd);
    const u = inEnd - t0;
    inPts.push([tx(inEnd), yIn(lerp(X[t0], X[t0 + 1], u))]);
  }

  // ── outputs ──
  const outPts = Y_REC.map((y, t) => [tx(t), yOut(f, y)] as [number, number]);
  const convPts = Y_CONV.map((y, t) => [tx(t), yOut(f, y)] as [number, number]);
  const recShownTo = boxOp > 0 || melt > 0 ? Math.min(T - 1, shown + (frac > 0.6 ? 1 : 0)) : T - 1;
  const recPath = linePath(outPts.slice(0, recShownTo + 1));

  // ── the box riding along ──
  const bx = tx(Math.min(T - 1, stepE));
  const by = 238;
  const hNow = HS[Math.min(T - 1, cur + (frac > 0.5 ? 1 : 0))];

  // ── kernel ──
  // during line 3 the kernel sits under the inputs, anchored at the last step: input t gets weight K[31 − t]
  const kAnchor = T - 1;
  const kBarsShown = bars * T;
  const kernelBars: ReactElement[] = [];
  const kTop = (j: number, wob = 0) => {
    const kk = KERNEL[j] * (1 + wob);
    return K_BASE - K_SCALE * kk;
  };
  const wob = (j: number) => wobble * 0.9 * Math.sin(life * (2.3 + (j % 4) * 0.7) + j * 1.9);
  if (kOp > 0.001 && bars > 0) {
    for (let j = 0; j < T; j++) {
      const t = kAnchor - j;
      const g = clamp01(kBarsShown - j);
      if (g <= 0) continue;
      kernelBars.push(
        <rect key={j} x={tx(t) - 9} y={lerp(K_BASE, kTop(j), smooth(g))} width={18} height={Math.max(1, K_BASE - lerp(K_BASE, kTop(j), smooth(g)))} rx={4} fill={`url(#${ID}-bar)`} opacity={0.85} />,
      );
    }
  }
  const kCurvePts = Array.from({ length: T }, (_, j) => [tx(kAnchor - j), kTop(j)] as [number, number]);
  const kCurveShown = kCurvePts.slice(0, Math.max(0, Math.round(curve * T)));

  // the fan: one copy of the kernel per output step, all at once
  const fanPaths: ReactElement[] = [];
  if (fan > 0.001) {
    for (let t = 0; t < T; t++) {
      const pts: [number, number][] = [];
      for (let j = 0; j <= t; j++) pts.push([tx(t - j), lerp(kTop(j), K_BASE - K_SCALE * KERNEL[j] * 0.6, smooth(fan))]);
      // each copy unfolds from the anchored kernel to its own position
      const shift = (1 - smooth(fan)) * (kAnchor - t);
      const moved = pts.map(([x, y]) => [x + shift * 31.5, y] as [number, number]);
      fanPaths.push(<path key={t} d={linePath(moved)} fill="none" stroke={STATE_LIT} strokeWidth={1.5} opacity={0.35 * fan} />);
    }
  }

  // ── the big kernel of line 8 ──
  const bigX = (j: number) => 1126 - j * 31.5;
  const bigY = (j: number) => 500 - 480 * KERNEL[j] * (1 + 0.5 * wob(j));

  const lensPt: [number, number] = [tx(MAX_AT), yOut(f, Y_REC[MAX_AT])];

  return (
    <g>
      <CastDefs id={ID} />

      {/* the face-down card: one model, two faces */}
      {card * (1 - cardAway) > 0.001 && (
        <g opacity={card * (1 - cardAway)} transform={`translate(640,${lerp(330, 300, cardAway)}) scale(${lerp(1, 0.6, cardAway)}) rotate(${Math.sin(life * 0.8) * 3})`}>
          <rect x={-200} y={-130} width={400} height={260} rx={22} fill="#1d1730" stroke={STATE_RIM} strokeWidth={3} />
          <rect x={-184} y={-114} width={368} height={228} rx={16} fill="none" stroke={STATE} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="8 6" />
          <text x={0} y={18} textAnchor="middle" fontSize={96} fontWeight={700} fill={STATE} opacity={0.45}>
            ?
          </text>
          <Label x={0} y={-150} text="one model, two faces" size={34} weight={700} />
          <Label x={-110} y={170} text="recurrence" size={26} color={READ_LIT} />
          <Label x={110} y={170} text="convolution" size={26} color={RIGHT} />
        </g>
      )}

      {/* the input */}
      {inPts.length > 1 && (
        <g opacity={inOp}>
          <line x1={tx(0)} y1={yIn(0)} x2={tx(T - 1)} y2={yIn(0)} stroke={DIM} strokeOpacity={0.25} />
          <path d={linePath(inPts)} fill="none" stroke={SIGNAL} strokeWidth={3} strokeLinejoin="round" />
          {spike > 0.001 && (
            <g>
              <circle cx={tx(10)} cy={yIn(X[10])} r={7} fill={FLAG} opacity={spike} />
              <circle cx={tx(10)} cy={yIn(X[10])} r={18} fill={FLAG} opacity={0.18 * spike} />
              <Label x={tx(10) + 16} y={yIn(X[10]) - 6} text="spike at step 10" size={24} color={FLAG_LIT} anchor="start" opacity={spike} />
            </g>
          )}
          <Label x={tx(T - 1) + 4} y={yIn(0) - inF.a - 10} text="input" size={28} anchor="end" opacity={s.get(scene.inLbl)} />
          <Label x={tx(0) - 4} y={yIn(0) - inF.a - 12} text="a sine wave, an example" size={22} color={DIM} anchor="start" opacity={s.get(scene.inLbl)} />
          {boxOp > 0.001 && melt < 1 && <NowDot id={ID} x={tx(Math.min(T - 1, stepE))} y={yIn(X[Math.min(T - 1, Math.round(stepE))])} r={6} opacity={boxOp * (1 - melt)} />}
        </g>
      )}

      {/* the kernel: bars, curve, the fan of copies */}
      {kOp > 0.001 && (
        <g opacity={kOp}>
          {(bars > 0 || curve > 0) && <line x1={tx(0) - 12} y1={K_BASE} x2={tx(T - 1) + 12} y2={K_BASE} stroke={STATE} strokeOpacity={0.4} />}
          {bars > 0.98 &&
            curve < 0.99 &&
            Array.from({ length: T }, (_, t) => {
              const j = kAnchor - t;
              const yTop = yIn(X[t]) + 8;
              const yBot = kTop(j) - 4;
              const u = (life * 0.7 + t * 0.11) % 1;
              return (
                <g key={`cn${t}`} opacity={1 - curve}>
                  <line x1={tx(t)} y1={yTop} x2={tx(t)} y2={yBot} stroke={SIGNAL} strokeOpacity={0.18} strokeDasharray="2 4" />
                  <circle cx={tx(t)} cy={lerp(yTop, yBot, u)} r={2.5} fill={SIGNAL} opacity={0.7} />
                </g>
              );
            })}
          {kernelBars}
          {kCurveShown.length > 1 && <path d={linePath(kCurveShown)} fill="none" stroke={STATE_LIT} strokeWidth={3.5} />}
          {fanPaths}
          <Label x={tx(0)} y={K_BASE - 104} text="unrolled: output = past inputs × weights" size={26} anchor="start" opacity={s.get(scene.unLbl)} />
          <Label x={tx(0)} y={K_BASE - 70} text="the weights are one fixed curve" size={26} color={STATE_LIT} anchor="start" opacity={s.get(scene.fixLbl)} />
          <Label x={tx(0)} y={K_BASE - 104} text="kernel" size={32} color={STATE_LIT} anchor="start" weight={700} opacity={s.get(scene.kLbl)} />
          <Label x={tx(0) + 118} y={K_BASE - 104} text="computed once from the model" size={24} color={DIM} anchor="start" opacity={s.get(scene.onceLbl)} />
          <Label x={tx(0)} y={K_BASE - 70} text="no state, no order, no waiting" size={26} anchor="start" opacity={s.get(scene.noLbl)} />
        </g>
      )}

      {/* the output: the convolution's green line under the recurrence's teal dots */}
      <g>
        {conv > 0.001 && (
          <g opacity={conv}>
            <path d={linePath(convPts)} fill="none" stroke={RIGHT} strokeWidth={10} opacity={0.18} />
            <path d={linePath(convPts)} fill="none" stroke={RIGHT} strokeWidth={4} />
            {(() => {
              const u = (life * 3.2) % (T + 8);
              if (u > T - 1) return null;
              const i = Math.floor(u);
              const y = lerp(Y_CONV[i], Y_CONV[Math.min(T - 1, i + 1)], u - i);
              return <circle cx={tx(u)} cy={yOut(f, y)} r={14} fill={`url(#${ID}-dot)`} opacity={0.8} />;
            })()}
          </g>
        )}
        {recOp > 0.001 && recShownTo >= 0 && (boxOp > 0 || melt > 0) && (
          <g opacity={recOp}>
            <path d={recPath} fill="none" stroke={READ} strokeWidth={2} opacity={0.7} />
            {outPts.slice(0, recShownTo + 1).map(([x, y], t) => {
              const ok = clamp01(match * T - t);
              return (
                <g key={t}>
                  {ok > 0 && <circle cx={x} cy={y} r={9 + 3 * (1 - ok)} fill="none" stroke={RIGHT} strokeWidth={2} opacity={ok} />}
                  <circle cx={x} cy={y} r={5} fill={READ_LIT} />
                </g>
              );
            })}
            {/* each step leans on the one before */}
            {chain > 0.001 &&
              outPts.slice(1, recShownTo + 1).map(([x, y], i) => {
                const [px, py] = outPts[i];
                const mx = (px + x) / 2;
                const my = Math.min(py, y) - 14;
                return <path key={`c${i}`} d={`M${px + 3},${py - 5} Q${mx},${my} ${x - 3},${y - 5}`} fill="none" stroke={READ_LIT} strokeWidth={1.5} opacity={0.6 * chain} />;
              })}
          </g>
        )}
        {(boxOp > 0 || conv > 0) && <line x1={tx(0) - 12} y1={f.y0} x2={tx(T - 1) + 12} y2={f.y0} stroke={DIM} strokeOpacity={0.25} />}
        <Label x={tx(0) - 4} y={f.y0 + 36} text="output" size={26} anchor="start" opacity={Math.max(boxOp * (1 - lanes), conv * (1 - lanes)) * (1 - kBig)} />
      </g>

      {/* the riding state box */}
      {boxOp > 0.001 && melt < 1 && (
        <g>
          <line x1={bx} y1={yIn(X[Math.min(T - 1, Math.round(stepE))]) + 10} x2={bx} y2={by - BOX_H / 2 - 2} stroke={SIGNAL} strokeOpacity={0.35 * (1 - melt)} strokeDasharray="3 4" />
          <line x1={bx} y1={by + BOX_H / 2 + 2} x2={bx} y2={yOut(f, Y_REC[Math.min(T - 1, Math.round(stepE))]) - 10} stroke={READ_LIT} strokeOpacity={0.45 * (1 - melt)} strokeDasharray="3 4" />
          <StateBox x={bx} y={by} h={hNow} opacity={boxOp * (1 - melt)} k={1 - 0.4 * melt} />
          <Label x={bx} y={by - BOX_H / 2 - 12} text="4-number state" size={22} color={STATE_LIT} opacity={boxOp * (1 - melt) * (1 - s.get(scene.counter) * 0)} />
        </g>
      )}
      {(() => {
        const mv = clamp01((inF.y - IN_BIG.y) / (IN_TOP.y - IN_BIG.y));
        const away = boxOp > 0 ? clamp01((bx - tx(0) - 380) / 60) : 1;
        return (
          <Label x={lerp(640, tx(0), mv)} y={lerp(560 - 20, by - 6, mv)} text="path one: the recurrence" size={30} color={READ_LIT} anchor={mv > 0.5 ? 'start' : 'middle'} opacity={s.get(scene.path1) * (mv > 0.5 ? away : 1)} />
        );
      })()}
      <Label x={Math.min(1120, Math.max(220, bx))} y={by + BOX_H / 2 + 28} text={`step ${Math.min(T, cur + 1)} of 32`} size={26} weight={700} family={mono} opacity={s.get(scene.counter) * (1 - melt)} />
      <Label x={tx(0)} y={300} text="in order, each needs the one before" size={24} color={DIM} anchor="start" opacity={chain} />
      <Label x={tx(0)} y={by - 10} text="plain loop: slow on modern hardware" size={26} anchor="start" opacity={s.get(scene.slow)} />
      <Label x={tx(0)} y={by + 26} text="a parallel scan can speed it up" size={24} color={READ_LIT} anchor="start" opacity={s.get(scene.scan)} />
      <ScanTree x={tx(0) + 540} y={by + 22} p={s.get(scene.scan)} />

      {/* the check */}
      <Label x={640} y={252} text={`${Math.min(32, Math.floor(match * T + 1e-6))} of 32 values match`} size={34} weight={700} opacity={s.get(scene.matchLbl)} />
      <Label x={640} y={282} text="checked on this example" size={22} color={DIM} opacity={s.get(scene.matchLbl) * (1 - s.get(scene.same))} />
      {lens > 0.001 && (
        <g opacity={lens}>
          <circle cx={lensPt[0]} cy={lensPt[1]} r={lerp(10, 70, lens)} fill="#0d0b14" stroke={SIGNAL} strokeWidth={3} />
          <clipPath id={`${ID}-lens`}>
            <circle cx={lensPt[0]} cy={lensPt[1]} r={lerp(10, 66, lens)} />
          </clipPath>
          <g clipPath={`url(#${ID}-lens)`}>
            {/* magnified around the worst point: still one line */}
            {(() => {
              const Z = 6;
              const pts = (arr: number[]) => arr.map((y, t) => [lensPt[0] + (tx(t) - lensPt[0]) * Z, lensPt[1] + (yOut(f, y) - lensPt[1]) * Z] as [number, number]);
              return (
                <>
                  <path d={linePath(pts(Y_CONV))} fill="none" stroke={RIGHT} strokeWidth={12} />
                  <path d={linePath(pts(Y_REC))} fill="none" stroke={READ_LIT} strokeWidth={3} strokeDasharray="8 6" />
                </>
              );
            })()}
          </g>
          <line x1={lensPt[0] + 50} y1={lensPt[1] + 50} x2={lensPt[0] + 82} y2={lensPt[1] + 82} stroke={SIGNAL} strokeWidth={7} strokeLinecap="round" />
        </g>
      )}
      <Label x={640} y={112} text={GAP_TEXT} size={92} weight={700} opacity={s.get(scene.gap)} />
      <Label x={640} y={152} text="largest gap between the two" size={26} color={DIM} opacity={s.get(scene.gap)} />
      <Label x={640} y={192} text="floating-point dust: doubles keep about 16 digits" size={24} color={DIM} opacity={s.get(scene.dust)} />
      <Label x={640} y={300} text="same function" size={36} weight={700} color={RIGHT} opacity={s.get(scene.same)} />

      {/* two lanes */}
      {lanes > 0.001 && (
        <g opacity={lanes}>
          <Label x={tx(0)} y={f.y0 - 140} text="training: convolution, whole sequence at once" size={28} color={RIGHT} anchor="start" opacity={s.get(scene.train)} />
          <line x1={tx(0) - 12} y1={LANE2.y0} x2={tx(T - 1) + 12} y2={LANE2.y0} stroke={DIM} strokeOpacity={0.25} />
          <Label x={tx(0)} y={LANE2.y0 - 128} text="inference: tiny recurrent state" size={28} color={READ_LIT} anchor="start" opacity={s.get(scene.infer)} />
          {s.get(scene.infer) > 0.001 && (
            <g opacity={s.get(scene.infer)}>
              <path d={linePath(Y_REC.slice(0, Math.floor(infStep) + 1).map((y, t) => [tx(t), LANE2.y0 - LANE2.s * y]))} fill="none" stroke={READ} strokeWidth={2} />
              {Y_REC.slice(0, Math.floor(infStep) + 1).map((y, t) => (
                <circle key={t} cx={tx(t)} cy={LANE2.y0 - LANE2.s * y} r={4} fill={READ_LIT} />
              ))}
              <StateBox x={tx(infStep)} y={LANE2.y0 - 100} h={HS[Math.floor(infStep)]} opacity={1} k={0.9} />
            </g>
          )}
        </g>
      )}
      {/* the training lane repaints all at once, again and again */}
      {lanes > 0.001 && s.get(scene.train) > 0 && (
        <path d={linePath(convPts)} fill="none" stroke="#ffffff" strokeWidth={6} opacity={0.35 * s.get(scene.train) * lanes * Math.pow(Math.max(0, Math.sin(life * 2.2)), 6)} />
      )}

      {/* the big kernel and the gates that break it */}
      {kBig > 0.001 && (
        <g opacity={kBig}>
          <line x1={bigX(T - 1) - 12} y1={500} x2={bigX(0) + 12} y2={500} stroke={STATE} strokeOpacity={0.4} />
          {KERNEL.map((_, j) => (
            <rect key={j} x={bigX(j) - 10} y={bigY(j)} width={20} height={Math.max(1, 500 - bigY(j))} rx={4} fill={`url(#${ID}-bar)`} opacity={0.9} />
          ))}
          <path d={linePath(KERNEL.map((_, j) => [bigX(j), bigY(j)]))} fill="none" stroke={wobble > 0.3 ? TROUBLE : STATE_LIT} strokeWidth={3} />
          <Label x={bigX(T - 1) - 4} y={536} text="kernel" size={28} color={STATE_LIT} anchor="start" />
          <Label x={560} y={110} text="selective: no fixed kernel" size={34} weight={700} color={TROUBLE} opacity={s.get(scene.selLbl)} />
          <Label x={560} y={146} text="the weights now change with the data" size={24} color={DIM} opacity={s.get(scene.selLbl)} />
        </g>
      )}
      {s.get(scene.dials) > 0.001 && (
        <g opacity={s.get(scene.dials) * kBig}>
          <Gate x={190} y={230} r={36} value={0.5 + wobble * 0.45 * Math.sin(life * 5.1)} label="keep" />
          <Gate x={290} y={230} r={36} value={0.5 + wobble * 0.45 * Math.sin(life * 4.3 + 1.3)} label="write" />
        </g>
      )}
      {s.get(scene.mamba) > 0.001 && (
        <g opacity={s.get(scene.mamba)}>
          <rect x={860} y={120} width={330} height={96} rx={16} fill="#17222a" stroke={READ} strokeWidth={2} />
          <Label x={1025} y={158} text="Mamba:" size={28} weight={700} color={READ_LIT} />
          <Label x={1025} y={194} text="a parallel scan instead" size={26} />
        </g>
      )}

      {/* the last image: one curve, two names */}
      <Label x={tx(2)} y={yOut(f, 1.6) - 40} text="recurrence: cheap steps" size={30} color={READ_LIT} anchor="start" opacity={s.get(scene.names)} />
      <Label x={tx(T - 1)} y={yOut(f, 1.75) - 40} text="convolution: parallel training" size={30} color={RIGHT} anchor="end" opacity={s.get(scene.name2)} />
      <Label x={640} y={110} text={`checked here: largest gap ${GAP_TEXT}`} size={30} opacity={s.get(scene.check)} />
    </g>
  );
}

/** a small tree: pairs combined level by level, the shape of a parallel scan */
function ScanTree({ x, y, p }: { x: number; y: number; p: number }) {
  if (p <= 0.001) return null;
  const leaves = 8;
  const w = 150;
  const h = 54;
  const lines: ReactElement[] = [];
  let level = 0;
  let n = leaves;
  let xs = Array.from({ length: leaves }, (_, i) => x + (i * w) / (leaves - 1));
  while (n > 1) {
    const ny = y - (level + 1) * (h / 3);
    const nx: number[] = [];
    for (let i = 0; i < n; i += 2) {
      const mx = (xs[i] + xs[i + 1]) / 2;
      nx.push(mx);
      const u = stag(p, level, 3, 0.5);
      lines.push(<line key={`${level}-${i}a`} x1={xs[i]} y1={y - level * (h / 3)} x2={lerp(xs[i], mx, u)} y2={lerp(y - level * (h / 3), ny, u)} stroke={READ_LIT} strokeWidth={2} />);
      lines.push(<line key={`${level}-${i}b`} x1={xs[i + 1]} y1={y - level * (h / 3)} x2={lerp(xs[i + 1], mx, u)} y2={lerp(y - level * (h / 3), ny, u)} stroke={READ_LIT} strokeWidth={2} />);
    }
    xs = nx;
    n /= 2;
    level++;
  }
  return (
    <g opacity={p}>
      {Array.from({ length: leaves }, (_, i) => (
        <circle key={i} cx={x + (i * w) / (leaves - 1)} cy={y} r={4} fill={READ_LIT} />
      ))}
      {lines}
    </g>
  );
}

export const vizScene = () => scene;

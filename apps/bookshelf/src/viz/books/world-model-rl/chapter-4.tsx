// The Imagined Experiment, chapter 4: a fan of violet gradient arrows wobbles around the true
// direction, a few steady amber anchor arrows get louder on a weight dial, the two fuse into one
// steady green arrow, and the result is the cost and score numbers and a loop of six words.
import type { ReactNode } from 'react';
import { MathLabel, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  BLUE,
  Bead,
  CastDefs,
  CostBar,
  CRIMSON,
  DIM,
  GREEN,
  INK,
  Label,
  Lens,
  MONO,
  RED,
  VIOLET,
  bracePath,
  clamp,
  easeOut,
  fmt,
  hash,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'world-model-rl-4';
const DEG = Math.PI / 180;

// ---------------------------------------------------------------------------
// The streams
// ---------------------------------------------------------------------------
const OX = 270;
const L = 360;
// World-model arrow angles, an illustration from the plan (degrees)
const WM = [-32, 22, -18, 37, -41, 12, 29, -27, 16, -11, 33, -24];
// twelve more for "abundant": the same spread, mirrored and shifted
const WM2 = WM.map((a, i) => -a * 0.8 + (i % 2 ? 4 : -4));
const AN = [-3, 1.5, 3.5]; // three anchor arrows, nearly on the true direction

// Line 2: one anchor group, eight trajectories (example values from the plan)
const S = [0.18, 0.43, 0.61, 0.78, 0.55, 0.34, 0.7, 0.49];
const NOISE = [0.05, -0.04, 0.03, -0.06, 0.07, -0.02, -0.05, 0.04];
const DCAL = S.map((v, i) => v + 0.06 + NOISE[i]);
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const MS = mean(S);
const MD = mean(DCAL);
const VAR_S = mean(S.map((v) => (v - MS) ** 2));
const DISAGREE = mean(S.map((v, i) => (DCAL[i] - MD - (v - MS)) ** 2)) / VAR_S;
const BX = (k: number) => 748 + k * 60;
const BASE_Y = 440;
const ZERO_Y = 330;
const BSC = 300;

// Line 3: disagreement readings over time (an illustration) and their running average
const ALPHA = 1 - Math.pow(0.5, 1 / 64);
const NREAD = 160;
const rnd = mulberry32(7);
const gn = gaussian(rnd);
const READ = Array.from({ length: NREAD }, (_, k) => (k === 0 ? DISAGREE : Math.max(0.005, DISAGREE + 0.03 * Math.sin(k / 22) + 0.045 * gn())));
const EMA: number[] = [];
READ.forEach((v, k) => EMA.push(k === 0 ? v : (1 - ALPHA) * EMA[k - 1] + ALPHA * v));
const TX = (k: number) => 730 + k * 3.1;
const TY = (v: number) => 440 - v * 1000;
const MARK = 60;

// Lines 4–5: the dial
const DX = 980;
const DY = 330;
const DR = 140;
const wAngle = (w: number) => Math.PI - ((clamp(w, 1, 4) - 1) / 3) * Math.PI;

// Line 7: the order
const STOPS: [string, string][] = [
  ['choose', 'anchors'],
  ['score', 'twice'],
  ['refit', ''],
  ['measure', 'residual'],
  ['calibrate', 'the rest'],
  ['form', 'advantages'],
];
const stopX = (k: number) => 180 + k * 184;

// Line 8: cost bars on chapter 1's scale (1,174 GPU-hours = 1,080 px)
const BAR_X = 100;
const BAR_W = 1080;
const PX_PER_HOUR = BAR_W / 1174;

// Line 9: score tracks 0 to 50
const TR_X = 330;
const TR_W = 800;
const tr = (v: number) => TR_X + (v / 50) * TR_W;
const ROWS: { name: string; before: number; after: number; base: number; y: number }[] = [
  { name: 'MLE-Dojo', before: 18.8, after: 21.6, base: 9.6, y: 270 },
  { name: 'DSBench', before: 31.2, after: 32.8, base: 23.9, y: 410 },
];

// Line 10: the loop
const RING_X = 640;
const RING_Y = 290;
const RING_R = 175;
const WORDS = ['generate', 'imagine', 'anchor a few', 'bend the bias', 'weigh the noise', 'update'];
const WORD_COL = [BLUE, VIOLET, AMBER, GREEN, GREEN, INK];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (ref: ChannelRef<number>, to: number, at: number, dur = 0.5, e = ease.enter) => tl.tween(ref, to, { at, dur, ease: e });

  // line 0: bias removed, noise left
  const fan = ch('fan');
  const bias = ch('bias', 1);
  const biasLbl = ch('bias label');
  const wobble = ch('wobble', 0.35);
  const noiseLbl = ch('noise label');
  on(fan, 1, 0, 0.5);
  on(bias, 0, voice.on(0, 'removes') - 0.1, 1.4, ease.move);
  on(biasLbl, 1, voice.on(0, 'systematic') - 0.1, 0.5);
  on(wobble, 1, voice.on(0, 'wobble') - 0.2, 0.6);
  on(noiseLbl, 1, voice.on(0, 'wobble') - 0.1, 0.5);
  const l0out = ch('line 0 out');
  on(l0out, 1, voice.end(0) + 0.1, 0.5);

  // line 1: two streams
  const split = ch('split');
  const more = ch('more');
  const anchors = ch('anchors');
  on(split, 1, voice.at(1) - 0.1, 0.9, ease.move);
  on(more, 1, voice.on(1, 'abundant') - 0.1, 0.8);
  on(anchors, 1, voice.on(1, 'anchor') - 0.1, 0.7, ease.enter);
  const l1out = ch('line 1 out');
  on(l1out, 1, voice.end(1) + 0.2, 0.5);

  // line 2: one anchor group, centred and compared
  const bars = ch('bars');
  const barLbl = ch('bar labels');
  const centre = ch('centre');
  const diff = ch('diff');
  on(bars, 1, voice.on(2, 'anchor') - 0.1, 0.8, ease.move);
  on(barLbl, 1, voice.on(2, 'calibrated') - 0.1, 0.5);
  on(centre, 1, voice.on(2, 'centering') - 0.1, 0.8, ease.move);
  on(diff, 1, voice.on(2, 'group') - 0.1, 0.6);

  // line 3: running average, half-life 64
  const barsOut = ch('bars out');
  const cursor = ch('cursor');
  const mark = ch('mark');
  const half = ch('half');
  on(barsOut, 1, voice.at(3) - 0.2, 0.6);
  on(cursor, NREAD, voice.at(3) + 0.3, voice.after(3, 'ones') - voice.at(3) - 0.3, ease.linear);
  on(mark, 1, voice.on(3, 'Each') - 0.1, 0.4, ease.pop);
  on(half, 1, voice.on(3, 'sixty') - 0.1, 0.5);
  const l3out = ch('line 3 out');
  on(l3out, 1, voice.end(3) + 0.15, 0.5);

  // line 4–5: the dial
  const dial = ch('dial');
  const warm = ch('warmup count');
  const weight = ch('weight', 1);
  const extra = ch('extra label');
  on(dial, 1, voice.at(4) - 0.1, 0.6, ease.move);
  on(warm, 32, voice.on(4, 'thirty') - 0.1, voice.after(4, 'observations') - voice.on(4, 'thirty'), ease.linear);
  on(weight, 2, voice.on(4, 'sets') - 0.1, 1.2, ease.move);
  on(extra, 1, voice.on(4, 'extra') - 0.1, 0.5);
  const cap = ch('cap');
  const dis = ch('disagreement gauge');
  const disV = ch('disagreement value', 0.33);
  const formula = ch('formula');
  on(cap, 1, voice.at(5) - 0.1, 0.5);
  on(dis, 1, voice.at(5) - 0.1, 0.5);
  on(disV, 0.53, voice.on(5, 'disagreement') - 0.1, 1.2, ease.move);
  on(weight, 2.6, voice.on(5, 'raises') - 0.1, 0.9, ease.move);
  on(weight, 1, voice.on(5, 'starts') - 0.1, 0.6, ease.move);
  on(disV, 0.0, voice.on(5, 'starts') - 0.1, 0.6, ease.move);
  on(weight, 2, voice.on(5, 'two') - 0.1, 0.4, ease.pop);
  on(disV, 0.33, voice.on(5, 'two') - 0.1, 0.4, ease.move);
  on(formula, 1, voice.on(5, 'then') - 0.1, 0.5);
  on(weight, 2.4, voice.on(5, 'moves') - 0.1, 0.4, ease.move);
  on(disV, 0.46, voice.on(5, 'moves') - 0.1, 0.4, ease.move);
  on(weight, 3.0, voice.on(5, 'with') - 0.05, 0.5, ease.move);
  on(disV, 0.66, voice.on(5, 'with') - 0.05, 0.5, ease.move);
  on(weight, 1.6, voice.on(5, 'disagreement') + 0.4, 0.5, ease.move);
  on(disV, 0.2, voice.on(5, 'disagreement') + 0.4, 0.5, ease.move);
  on(weight, 4, voice.on(5, 'capped') - 0.1, 0.5, ease.pop);
  on(disV, 1.25, voice.on(5, 'capped') - 0.1, 0.5, ease.move);
  const capFlash = ch('cap flash');
  tl.set(capFlash, 1, voice.on(5, 'four'));
  on(capFlash, 0, voice.on(5, 'four'), 0.8);
  const dialOut = ch('dial out');
  on(dialOut, 1, voice.end(5) + 0.15, 0.5);

  // line 6: inverse variance, fused
  const merge = ch('merge');
  const heavy = ch('heavy');
  const fused = ch('fused');
  on(merge, 1, voice.at(6) - 0.1, 1.0, ease.move);
  on(weight, 1, voice.at(6) - 0.1, 0.6, ease.move);
  on(heavy, 1, voice.on(6, 'combine') - 0.1, 0.8, ease.move);
  on(fused, 1, voice.on(6, 'fused') - 0.1, 1.0, ease.move);
  const l6out = ch('line 6 out');
  on(l6out, 1, voice.end(6) + 0.1, 0.5);

  // line 7: the order
  const order = ch('order');
  const orderLbl = ch('order note');
  const track = ch('order track');
  on(track, 1, voice.at(7) - 0.1, 1.2, ease.draw);
  const stopsWords = ['choose', 'score', 'refit', 'measure', 'calibrate', 'form'];
  stopsWords.forEach((w, k) => on(order, k + 1, voice.on(7, w) - 0.1, 0.5, ease.move));
  on(orderLbl, 1, voice.on(7, 'measure') - 0.1, 0.5);
  const l7out = ch('line 7 out');
  on(l7out, 1, voice.end(7) + 0.1, 0.5);

  // line 8: cost
  const label9 = ch('9B label');
  const green = ch('green bar');
  const red = ch('red bar');
  const recall = ch('red recall');
  on(recall, 1, voice.at(8) - 0.2, 1.4, ease.move);
  const less = ch('less');
  on(label9, 1, voice.on(8, 'nine') - 0.1, 0.5);
  on(green, 1, voice.on(8, 'three') - 0.1, voice.after(8, 'forty') - voice.on(8, 'three') + 0.1, ease.move);
  on(red, 1, voice.on(8, 'one') - 0.1, voice.after(8, 'seventy') - voice.on(8, 'one') + 0.1, ease.move);
  on(less, 1, voice.after(8, 'seventy') + 0.05, 0.5, ease.pop);

  // line 9: scores
  const shrink = ch('cost shrink');
  const tracks = ch('tracks');
  const r1 = ch('row 1 before');
  const r1a = ch('row 1 after');
  const r2 = ch('row 2 before');
  const r2a = ch('row 2 after');
  on(shrink, 1, voice.at(9) - 0.3, 0.9, ease.move);
  on(tracks, 1, voice.on(9, 'held') - 0.1, 0.6);
  on(r1, 1, voice.on(9, 'eighteen') - 0.1, 0.4, ease.pop);
  on(r1a, 1, voice.on(9, 'twenty') - 0.1, 0.9, ease.move);
  on(r2, 1, voice.on(9, 'thirty') - 0.1, 0.4, ease.pop);
  on(r2a, 1, voice.on(9, 'thirty#2') - 0.1, 0.9, ease.move);
  const l9out = ch('line 9 out');
  on(l9out, 1, voice.end(9) + 0.1, 0.6);

  // line 10: the loop
  const ring = ch('ring');
  const words = ch('words');
  const ringWords = ['Generate', 'imagine', 'anchor', 'bend', 'weigh', 'update'];
  on(ring, 1, voice.at(10) - 0.1, 0.6);
  ringWords.forEach((w, k) => on(words, k + 1, voice.on(10, w) - 0.1, 0.6, ease.move));
  const thread10 = ch('thread 10');
  on(thread10, 1, voice.on(10, 'anchor') - 0.1, 0.8, ease.draw);

  // line 11: the last image
  const ringOut = ch('ring out');
  const title = ch('title');
  const grow = ch('lens grows');
  const thread = ch('thread');
  const realLbl = ch('real world');
  const last = ch('last words');
  on(ringOut, 1, voice.at(11) - 0.2, 0.7);
  on(title, 1, voice.at(11), 0.8);
  on(grow, 1, voice.on(11, 'scales') - 0.1, 1.2, ease.move);
  on(thread, 1, voice.on(11, 'correction') - 0.1, 1.4, ease.draw);
  on(realLbl, 1, voice.on(11, 'real') - 0.1, 0.5);
  on(last, 1, voice.on(11, 'actually') - 0.1, 0.6);

  return {
    tl, life, fan, bias, biasLbl, wobble, noiseLbl, l0out, split, more, anchors, l1out, bars, barLbl, centre, diff, barsOut,
    cursor, mark, half, l3out, dial, warm, weight, extra, cap, dis, disV, formula, capFlash, dialOut, merge, heavy, fused,
    l6out, order, orderLbl, track, l7out, label9, green, red, recall, less, shrink, tracks, r1, r1a, r2, r2a, l9out, ring, words, thread10,
    ringOut, title, grow, thread, realLbl, last,
  };
}
const scene = buildScene();

/** an arrow from (x, y) at angle a (degrees, up is positive), length len, shaft width w */
function arrow(key: string, x: number, y: number, a: number, len: number, w: number, color: string, opacity: number): ReactNode {
  if (opacity <= 0.01 || len < 2) return null;
  const c = Math.cos(a * DEG);
  const s = -Math.sin(a * DEG);
  const hl = Math.max(14, w * 2.6);
  const hw = Math.max(9, w * 1.7);
  const ex = x + c * (len - hl);
  const ey = y + s * (len - hl);
  const tx = x + c * len;
  const ty = y + s * len;
  const nx = -s;
  const ny = c;
  return (
    <g key={key} opacity={opacity}>
      <line x1={x} y1={y} x2={ex} y2={ey} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <path d={`M${tx} ${ty}L${ex + nx * hw} ${ey + ny * hw}L${ex - nx * hw} ${ey - ny * hw}Z`} fill={color} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const fan = g(scene.fan);
  const bias = g(scene.bias);
  const wobble = g(scene.wobble);
  const split = smooth(g(scene.split));
  const more = g(scene.more);
  const anchors = g(scene.anchors);
  const merge = smooth(g(scene.merge));
  const heavy = g(scene.heavy);
  const fused = g(scene.fused);
  const weight = g(scene.weight);
  const l6out = g(scene.l6out);
  const l7out = g(scene.l7out);
  const order = g(scene.order);

  // stream origins
  const wmY = lerp(lerp(300, 220, split), 300, merge);
  const anY = lerp(450, 300, merge);
  const streamsOp = fan * (1 - l6out);
  const spread = lerp(1, 0.6, split);
  const fadeBeside = 1 - 0.65 * clamp(fused * 1.4);

  const arrows: ReactNode[] = [];
  if (streamsOp > 0.01) {
    const all = [...WM, ...WM2];
    all.forEach((a0, i) => {
      const extraArrow = i >= WM.length;
      const op = extraArrow ? more : 1;
      if (op <= 0.01) return;
      const jit = Math.sin(life * (1.9 + hash(i, 1) * 1.6) + i * 1.7) * 9 * wobble;
      const a = bias * 22 + a0 * spread + jit;
      const len = L * (0.88 + 0.12 * hash(i, 4));
      arrows.push(arrow(`wm${i}`, OX, wmY, a, len, lerp(4, 2.5, heavy), VIOLET, op * streamsOp * lerp(0.85, 0.6, heavy) * fadeBeside));
    });
    if (anchors > 0.01) {
      AN.forEach((a0, i) => {
        const jit = Math.sin(life * 1.3 + i * 2.1) * 1.6;
        const w = lerp(5 * weight, 13, heavy);
        arrows.push(arrow(`an${i}`, OX, anY, a0 + jit, L * easeOut(anchors) * (0.94 + 0.04 * i), w, AMBER, anchors * streamsOp * fadeBeside));
      });
    }
  }
  const trueOp = fan * (1 - l6out);

  // ---- line 2: bars
  const barsOp = g(scene.bars) * (1 - g(scene.barsOut));
  const centre = smooth(g(scene.centre));
  const diff = g(scene.diff);
  const barEls: ReactNode[] = [];
  if (barsOp > 0.01) {
    const grow = easeOut(g(scene.bars));
    S.forEach((v, k) => {
      const d = DCAL[k];
      const top = (val: number, m: number) => lerp(BASE_Y - val * BSC * grow, ZERO_Y - (val - m) * BSC, centre);
      const bottom = lerp(BASE_Y, ZERO_Y, centre);
      const yd = top(d, MD);
      const ys = top(v, MS);
      const x = BX(k);
      barEls.push(
        <g key={k}>
          <rect x={x - 24} y={Math.min(yd, bottom)} width={22} height={Math.abs(bottom - yd)} rx={4} fill={VIOLET} />
          <rect x={x + 2} y={Math.min(ys, bottom)} width={22} height={Math.abs(bottom - ys)} rx={4} fill={AMBER} />
          {diff > 0.01 && <line x1={x} y1={yd} x2={x} y2={ys} stroke={RED} strokeWidth={5} strokeLinecap="round" opacity={diff} />}
          {diff > 0.01 && <line x1={x - 26} y1={yd} x2={x - 2} y2={yd} stroke={RED} strokeWidth={2} opacity={diff} />}
          {diff > 0.01 && <line x1={x + 2} y1={ys} x2={x + 26} y2={ys} stroke={RED} strokeWidth={2} opacity={diff} />}
        </g>,
      );
    });
  }
  const disOp = g(scene.diff) * (1 - g(scene.l3out));

  // ---- line 3: readings and the running average
  const cur = g(scene.cursor);
  const tlOp = clamp(cur * 2) * (1 - g(scene.l3out));
  let readPath = '';
  let emaPath = '';
  const shownN = Math.min(NREAD, Math.floor(cur));
  for (let k = 0; k < shownN; k++) {
    if (k !== MARK) {
      const r = 3.2;
      readPath += `M${(TX(k) - r).toFixed(1)} ${TY(READ[k]).toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
    }
    emaPath += `${k ? 'L' : 'M'}${TX(k).toFixed(1)} ${TY(EMA[k]).toFixed(1)}`;
  }
  const markWeight = Math.pow(0.5, Math.max(0, cur - MARK) / 64);

  // ---- line 4–5: dial
  const dialOp = g(scene.dial) * (1 - g(scene.dialOut));
  const warmN = Math.floor(g(scene.warm) + 0.0001);
  const na = wAngle(weight);
  const disV = g(scene.disV);
  const capFlash = g(scene.capFlash);

  // ---- line 6
  const fusedOp = fused * (1 - g(scene.l7out) * 0);
  // the green arrow: fused, then it rides along the stops (line 7)
  const greenX = lerp(OX, stopX(0) + (stopX(1) - stopX(0)) * clamp(order - 1, 0, 5) - 50, smooth(clamp(order)));
  const greenRiding = order > 0;
  const greenLen = lerp(L * 1.15 * easeOut(fused), 100, smooth(clamp(order)));
  const greenY = lerp(300, 205, smooth(clamp(order)));
  const greenOp = fusedOp * (1 - l7out);

  // ---- line 8–9: cost and scores
  const shrink = smooth(g(scene.shrink));
  const l9out = g(scene.l9out);
  const costOp = Math.max(g(scene.label9), g(scene.recall)) * (1 - l9out);
  const gW = 349 * PX_PER_HOUR * g(scene.green);
  const rW = 1174 * PX_PER_HOUR * g(scene.recall);
  const redLit = g(scene.red);
  const sc = lerp(1, 0.4, shrink);
  const redY = lerp(230, 70, shrink);
  const greenBarY = lerp(380, 108, shrink);
  const barH = lerp(40, 22, shrink);
  const tracksOp = g(scene.tracks) * (1 - l9out);

  // ---- line 10–11
  const ringOp = g(scene.ring) * (1 - g(scene.ringOut));
  const words = g(scene.words);
  const grow = smooth(g(scene.grow));
  const title = g(scene.title);
  const threadU = g(scene.thread);
  const lensOp = Math.max(ringOp, title);
  const lensW = lerp(90, 140, grow);
  const lensH = lerp(200, 270, grow);

  return (
    <g>
      <CastDefs id={ID} />

      {/* the true direction */}
      {trueOp > 0.01 && (
        <g opacity={trueOp}>
          {[wmY, anY].map((y, k) =>
            k === 1 && anchors < 0.01 && merge < 0.01 ? null : (
              <line key={k} x1={OX} y1={y} x2={OX + L + 70} y2={y} stroke={INK} strokeWidth={2} strokeDasharray="10 9" opacity={k === 1 ? anchors * (1 - merge) : 0.75} />
            ),
          )}
          <Label x={OX + L + 70} y={wmY - 14} size={24} anchor="end" color={DIM} opacity={1 - split}>
            true direction
          </Label>
        </g>
      )}
      {arrows}
      {/* the fused update */}
      {greenOp > 0.01 && (
        <g>
          {!greenRiding && <circle cx={OX + greenLen * 0.5} cy={greenY} r={greenLen * 0.08} fill={GREEN} opacity={0.08 * greenOp} />}
          {arrow('green', greenX, greenY, 0, greenLen, lerp(20, 10, smooth(clamp(order))), GREEN, greenOp)}
        </g>
      )}
      <circle cx={OX} cy={wmY} r={7} fill={INK} opacity={streamsOp} />

      {/* line 0 labels */}
      <Label x={780} y={250} size={32} weight={600} color={GREEN} opacity={g(scene.biasLbl) * (1 - g(scene.l0out))}>
        bias removed
      </Label>
      <Label x={780} y={350} size={32} weight={600} color={VIOLET} opacity={g(scene.noiseLbl) * (1 - g(scene.l0out))}>
        noise left
      </Label>

      {/* stream names */}
      <Label x={OX - 24} y={wmY + 10} size={28} anchor="end" color={VIOLET} weight={600} opacity={split * streamsOp * (1 - merge)}>
        world model
      </Label>
      <Label x={OX - 24} y={anY + 10} size={28} anchor="end" color={AMBER} weight={600} opacity={anchors * streamsOp * (1 - merge)}>
        anchors
      </Label>
      <Label x={OX + L + 90} y={wmY + 10} size={28} opacity={more * (1 - g(scene.l1out))}>
        abundant, noisy
      </Label>
      <Label x={OX + L + 90} y={anY + 10} size={28} opacity={anchors * (1 - g(scene.l1out))}>
        scarce, measured
      </Label>

      {/* line 2: one anchor group, centred and compared */}
      {barsOp > 0.01 && (
        <g opacity={barsOp}>
          <line x1={BX(0) - 40} y1={lerp(BASE_Y, ZERO_Y, centre)} x2={BX(7) + 40} y2={lerp(BASE_Y, ZERO_Y, centre)} stroke={DIM} strokeWidth={2} />
          {barEls}
          <Label x={BX(0) - 40} y={128} size={26} color={VIOLET} opacity={g(scene.barLbl)}>
            calibrated prediction
          </Label>
          <Label x={BX(7) + 40} y={128} size={26} anchor="end" color={AMBER} opacity={g(scene.barLbl)}>
            real score
          </Label>
        </g>
      )}
      {disOp > 0.01 && (
        <g opacity={disOp}>
          <Label x={(BX(0) + BX(7)) / 2} y={498} size={30} anchor="middle" color={RED} weight={700} opacity={1 - tlOp}>
            {`disagreement ${DISAGREE.toFixed(2)}`}
          </Label>
        </g>
      )}

      {/* line 3: readings over time */}
      {tlOp > 0.01 && (
        <g opacity={tlOp}>
          <line x1={TX(0)} y1={TY(0)} x2={TX(NREAD)} y2={TY(0)} stroke={DIM} strokeWidth={2} />
          {readPath && <path d={readPath} fill={RED} opacity={0.85} />}
          {emaPath && <path d={emaPath} fill="none" stroke={GREEN} strokeWidth={5} strokeLinecap="round" />}
          {shownN > MARK && (
            <g>
              <circle cx={TX(MARK)} cy={TY(READ[MARK])} r={7} fill={RED} opacity={markWeight} />
              <circle cx={TX(MARK)} cy={TY(READ[MARK])} r={14} fill="none" stroke={INK} strokeWidth={2.5} opacity={g(scene.mark)} />
            </g>
          )}
          {g(scene.half) > 0.01 && (
            <g opacity={g(scene.half)}>
              <path d={bracePath(TX(MARK), 190, TX(MARK + 64), 190, 14)} fill="none" stroke={INK} strokeWidth={2.5} />
              <Label x={TX(MARK + 32)} y={160} size={28} anchor="middle" weight={600}>
                half-life: 64
              </Label>
            </g>
          )}
          <Label x={TX(0)} y={160} size={24} color={RED}>
            disagreement
          </Label>
          <Label x={TX(0)} y={482} size={28} color={GREEN} weight={600} opacity={clamp((cur - 20) / 20)}>
            running average
          </Label>
          <Label x={TX(NREAD)} y={116} size={22} anchor="end" color={DIM}>
            a sketch, not data
          </Label>
        </g>
      )}

      {/* lines 4–5: the anchor weight dial */}
      {dialOp > 0.01 && (
        <g opacity={dialOp}>
          <path d={`M${DX - DR} ${DY}A${DR} ${DR} 0 0 1 ${DX + DR} ${DY}`} fill="none" stroke="#2a3142" strokeWidth={22} strokeLinecap="round" />
          <path
            d={`M${DX - DR} ${DY}A${DR} ${DR} 0 0 1 ${DX + DR * Math.cos(na)} ${DY - DR * Math.sin(na)}`}
            fill="none"
            stroke={AMBER}
            strokeWidth={22}
            strokeLinecap="round"
            opacity={weight > 1.01 ? 1 : 0}
          />
          {[1, 2, 3, 4].map((w) => {
            const a = wAngle(w);
            return (
              <Label key={w} x={DX + (DR + 38) * Math.cos(a)} y={DY - (DR + 38) * Math.sin(a) + 10} size={28} anchor="middle" weight={700} color={w === 4 && g(scene.cap) > 0.5 ? RED : INK}>
                {String(w)}
              </Label>
            );
          })}
          {g(scene.cap) > 0.01 && (
            <g opacity={g(scene.cap)}>
              <line x1={DX + DR - 20} y1={DY} x2={DX + DR + 20} y2={DY} stroke={RED} strokeWidth={6 + capFlash * 6} strokeLinecap="round" />
              <Label x={DX + DR + 30} y={DY + 40} size={26} anchor="middle" color={RED} weight={600}>
                cap
              </Label>
            </g>
          )}
          <line x1={DX} y1={DY} x2={DX + (DR - 26) * Math.cos(na)} y2={DY - (DR - 26) * Math.sin(na)} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <circle cx={DX} cy={DY} r={12} fill={INK} />
          <Label x={DX} y={DY + 50} size={30} anchor="middle" color={AMBER} weight={700}>
            anchor weight
          </Label>
          <Label x={DX} y={DY + 92} size={26} anchor="middle" font={MONO} opacity={clamp(g(scene.warm)) * (1 - g(scene.extra))}>
            {`warmup: ${warmN} of 32`}
          </Label>
          <Label x={DX} y={DY + 92} size={26} anchor="middle" opacity={g(scene.extra) * (1 - g(scene.formula))}>
            extra weight for the real scores
          </Label>
          {g(scene.formula) > 0.01 && <MathLabel tex={String.raw`w = \mathrm{clip}(1 + c\,s^2,\ 1,\ 4)`} x={DX} y={DY + 96} fontSize={28} color={INK} opacity={g(scene.formula)} anchor="middle" />}
          {g(scene.dis) > 0.01 && (
            <g opacity={g(scene.dis)}>
              <line x1={730} y1={420} x2={730} y2={190} stroke="#2a3142" strokeWidth={10} strokeLinecap="round" />
              <Bead x={730} y={420 - clamp(disV, 0, 1.1) * 210} r={14} color={RED} />
              <Label x={730} y={170} size={24} anchor="middle" color={RED}>
                disagreement
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 6 labels */}
      <Label x={780} y={200} size={26} opacity={heavy * (1 - l6out)}>
        trust each stream by how steady it is
      </Label>
      <Label x={780} y={420} size={30} color={GREEN} weight={700} opacity={fused * (1 - l6out)}>
        fused: steadier than either
      </Label>

      {/* line 7: the order */}
      {g(scene.track) > 0.01 && l7out < 0.999 && (
        <g opacity={1 - l7out}>
          <line x1={stopX(0)} y1={300} x2={lerp(stopX(0), stopX(5), g(scene.track))} y2={300} stroke="#2a3142" strokeWidth={6} strokeLinecap="round" />
          {STOPS.map((_, k) => (g(scene.track) * 5 >= k - 0.01 ? <circle key={k} cx={stopX(k)} cy={300} r={12} fill="#2a3142" /> : null))}
        </g>
      )}
      {order > 0.01 && l7out < 0.999 && (
        <g opacity={1 - l7out}>
          <line x1={stopX(0)} y1={300} x2={lerp(stopX(0), stopX(5), clamp((order - 1) / 5))} y2={300} stroke={GREEN} strokeWidth={4} opacity={0.6} />
          {STOPS.map(([a, b], k) => {
            const u = clamp(order - k);
            if (u <= 0.01) return null;
            const active = order >= k + 1 && order < k + 2;
            return (
              <g key={k} opacity={u}>
                <circle cx={stopX(k)} cy={300} r={46} fill={active ? GREEN : '#1a1f2c'} stroke={GREEN} strokeWidth={4} />
                <Label x={stopX(k)} y={313} size={36} anchor="middle" weight={700} color={active ? '#0a1a10' : INK}>
                  {String(k + 1)}
                </Label>
                <Label x={stopX(k)} y={386} size={30} anchor="middle">
                  {a}
                </Label>
                {b && (
                  <Label x={stopX(k)} y={422} size={30} anchor="middle">
                    {b}
                  </Label>
                )}
              </g>
            );
          })}
          <Label x={(stopX(2) + stopX(3)) / 2} y={140} size={28} anchor="middle" color={INK} opacity={g(scene.orderLbl)}>
            refit before measuring
          </Label>
        </g>
      )}

      {/* line 8–9: cost */}
      {costOp > 0.01 && (
        <g opacity={costOp}>
          <Label x={BAR_X} y={140} size={30} color={DIM} opacity={g(scene.label9) * (1 - shrink)}>
            9B agent, per training run
          </Label>
          <CostBar id={ID} x={BAR_X} y={redY} w={rW * sc} h={barH} kind="red" opacity={lerp(0.45, 1, redLit)} />
          <CostBar id={ID} x={BAR_X} y={greenBarY} w={gW * sc} h={barH} kind="green" />
          <Label x={BAR_X} y={redY - 16} size={28} color={RED} opacity={g(scene.recall) * (1 - shrink)}>
            real execution
          </Label>
          <Label x={BAR_X} y={greenBarY - 16} size={28} color={GREEN} opacity={clamp(g(scene.green) * 10) * (1 - shrink)}>
            WMRL
          </Label>
          <Label x={lerp(BAR_X + BAR_W, BAR_X + 1174 * PX_PER_HOUR * 0.4 + 16, shrink)} y={lerp(redY - 16, redY + 19, shrink)} size={lerp(44, 26, shrink)} weight={700} anchor={shrink > 0.5 ? 'start' : 'end'} opacity={clamp(g(scene.red) * 10)}>
            {`${fmt(1174)} GPU-hours`}
          </Label>
          <Label x={BAR_X + gW * sc + 18} y={lerp(greenBarY + 34, greenBarY + 19, shrink)} size={lerp(44, 26, shrink)} weight={700} opacity={clamp(g(scene.green) * 10)}>
            {`${fmt(349 * g(scene.green))} GPU-hours`}
          </Label>
          <Label x={900} y={410} size={64} weight={700} anchor="middle" color={GREEN} opacity={g(scene.less) * (1 - shrink)}>
            3.4× less
          </Label>
        </g>
      )}
      {tracksOp > 0.01 && (
        <g opacity={tracksOp}>
          <Label x={640} y={190} size={24} anchor="middle" color={DIM}>
            held-out tasks, leaderboard percentile
          </Label>
          {ROWS.map((row, k) => {
            const before = k ? g(scene.r2) : g(scene.r1);
            const after = smooth(k ? g(scene.r2a) : g(scene.r1a));
            const gx = lerp(tr(row.before), tr(row.after), after);
            return (
              <g key={row.name}>
                <line x1={tr(0)} y1={row.y} x2={tr(50)} y2={row.y} stroke="#2a3142" strokeWidth={10} strokeLinecap="round" />
                <Label x={tr(0) - 24} y={row.y + 10} size={30} anchor="end" weight={600}>
                  {row.name}
                </Label>
                <line x1={tr(row.base)} y1={row.y - 14} x2={tr(row.base)} y2={row.y + 14} stroke={DIM} strokeWidth={3} />
                <Label x={tr(row.base)} y={row.y + 44} size={22} anchor="middle" color={DIM}>
                  {k === 0 ? `untrained ${row.base}` : String(row.base)}
                </Label>
                {before > 0.01 && (
                  <g opacity={before}>
                    <Bead x={tr(row.before)} y={row.y} r={13} color={RED} />
                    <Label x={tr(row.before) - 6} y={row.y + 48} size={28} anchor="end" color={RED} weight={700}>
                      {row.before.toFixed(1)}
                    </Label>
                  </g>
                )}
                {after > 0.01 && (
                  <g>
                    <line x1={tr(row.before)} y1={row.y} x2={gx} y2={row.y} stroke={GREEN} strokeWidth={6} />
                    <Bead x={gx} y={row.y} r={15} color={GREEN} />
                    <Label x={gx + 4} y={row.y - 26} size={30} anchor="start" color={GREEN} weight={700} opacity={clamp(after * 3 - 2)}>
                      {row.after.toFixed(1)}
                    </Label>
                  </g>
                )}
                {k === 0 && (
                  <>
                    <Label x={tr(row.before) - 60} y={row.y - 26} size={24} anchor="end" color={RED} opacity={before}>
                      real execution
                    </Label>
                    <Label x={tr(row.after) + 74} y={row.y - 26} size={24} color={GREEN} opacity={clamp(after * 3 - 2)}>
                      WMRL
                    </Label>
                  </>
                )}
              </g>
            );
          })}
          <Label x={tr(50)} y={ROWS[1].y + 44} size={22} anchor="middle" color={DIM}>
            50
          </Label>
        </g>
      )}

      {/* line 10: the loop */}
      {ringOp > 0.01 && (
        <g opacity={ringOp}>
          <circle cx={RING_X} cy={RING_Y} r={RING_R} fill="none" stroke="#2a3142" strokeWidth={4} />
          {words > 0.01 && (
            <path
              d={(() => {
                const a1 = -Math.PI / 2 + (clamp(words - 1, 0, 5) / 6) * 2 * Math.PI + 0.001;
                const large = clamp(words - 1, 0, 5) / 6 > 0.5 ? 1 : 0;
                return `M${RING_X} ${RING_Y - RING_R}A${RING_R} ${RING_R} 0 ${large} 1 ${RING_X + RING_R * Math.cos(a1)} ${RING_Y + RING_R * Math.sin(a1)}`;
              })()}
              fill="none"
              stroke={INK}
              strokeWidth={4}
              opacity={0.7}
            />
          )}
          {WORDS.map((w, k) => {
            const u = clamp(words - k);
            if (u <= 0.01) return null;
            const a = -Math.PI / 2 + (k / 6) * 2 * Math.PI;
            const x = RING_X + RING_R * Math.cos(a);
            const y = RING_Y + RING_R * Math.sin(a);
            const lx = RING_X + (RING_R + (k === 0 || k === 3 ? 34 : 24)) * Math.cos(a);
            const ly = RING_Y + (RING_R + 34) * Math.sin(a);
            return (
              <g key={w} opacity={u}>
                <circle cx={x} cy={y} r={11} fill={WORD_COL[k]} />
                <Label x={lx} y={ly + 10} size={30} weight={700} color={WORD_COL[k]} anchor={k === 0 || k === 3 ? 'middle' : k < 3 ? 'start' : 'end'}>
                  {w}
                </Label>
              </g>
            );
          })}
          {words > 0.01 && words < 6 && (
            <circle
              cx={RING_X + RING_R * Math.cos(-Math.PI / 2 + (clamp(words - 1, 0, 5) / 6) * 2 * Math.PI)}
              cy={RING_Y + RING_R * Math.sin(-Math.PI / 2 + (clamp(words - 1, 0, 5) / 6) * 2 * Math.PI)}
              r={18}
              fill="#ffffff"
              opacity={0.25}
            />
          )}
          {g(scene.thread10) > 0.01 && (
            <line
              x1={1240}
              y1={RING_Y + RING_R * Math.sin(Math.PI / 6)}
              x2={lerp(1240, RING_X + RING_R * Math.cos(Math.PI / 6) + 230, g(scene.thread10))}
              y2={RING_Y + RING_R * Math.sin(Math.PI / 6)}
              stroke={AMBER}
              strokeWidth={3}
            />
          )}
        </g>
      )}

      {/* the lens in the middle (lines 10–11) */}
      {lensOp > 0.01 && (
        <g>
          {title > 0.01 &&
            Array.from({ length: 22 }, (_, k) => {
              const p = (life * 0.22 + k / 22) % 1;
              const x = lerp(100, 1180, p);
              const y = RING_Y + (hash(k, 6) - 0.5) * lerp(60, 220, grow) * (1 - Math.abs(p - 0.5) * 1.2);
              return <circle key={k} cx={x} cy={y} r={5} fill={VIOLET} opacity={title * Math.sin(p * Math.PI) * 0.8} />;
            })}
          <Lens id={ID} cx={RING_X} cy={RING_Y} w={lensW} h={lensH} glow={grow} phase={life} opacity={lensOp} />
        </g>
      )}
      {title > 0.01 && (
        <g>
          <Label x={640} y={86} size={46} anchor="middle" weight={700} opacity={title}>
            The Imagined Experiment
          </Label>
          <rect x={640 - 120 * title} y={102} width={240 * title} height={5} rx={2.5} fill={CRIMSON} />
          {threadU > 0.01 && (
            <path
              d={`M1110 ${RING_Y + 4} C 960 ${RING_Y + 120}, 820 ${RING_Y + 60}, ${RING_X + lensW * 0.45} ${RING_Y + 10}`}
              fill="none"
              stroke={AMBER}
              strokeWidth={4}
              strokeDasharray={`${threadU * 700} 700`}
              strokeLinecap="round"
            />
          )}
          <Bead x={1110} y={RING_Y + 4} r={14} color={AMBER} opacity={threadU} />
          <Label x={1110} y={RING_Y - 26} size={30} anchor="middle" color={AMBER} weight={700} opacity={g(scene.realLbl)}>
            real world
          </Label>
          <Label x={RING_X} y={RING_Y + lensH / 2 + 40} size={28} anchor="middle" color={VIOLET} weight={600} opacity={title}>
            world model
          </Label>
          <Label x={640} y={146} size={30} anchor="middle" opacity={g(scene.last)}>
            cheap at scale, anchored by real results
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

// Distributed Training, chapter 4: ZeRO shares one device's tower out eighth by eighth, 98 → 34 → 23 → 12 GiB, and pays in traffic.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Box,
  Boxes,
  CEIL,
  CEIL_GIB,
  CEIL_LIT,
  CHUNK,
  DIM,
  INK,
  MOMENTS_LIT,
  RIGHT,
  SLABS,
  SOFT,
  Txt,
  WEIGHTS,
  WEIGHTS_LIT,
  clamp01,
  gib,
  leftEdge,
  lerp,
  mix,
  mono,
  proj,
  rightEdge,
  smooth,
  stag,
} from './cast';
import type { BoxSpec, View } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-distributed-training-4';

// ── the numbers ──────────────────────────────────────────────────────────
const N = 8;
const GIBS = SLABS.map((q) => gib(q.bytes)); // 12.24, 12.24, 48.98, 24.49
const perDevice = (fw: number, fg: number, fo: number) => GIBS[0] * fw + GIBS[1] * fg + (GIBS[2] + GIBS[3]) * fo;
const STAGE_TOTALS = [perDevice(1, 1, 1), perDevice(1, 1, 1 / N), perDevice(1, 1 / N, 1 / N), perDevice(1 / N, 1 / N, 1 / N)];
if (STAGE_TOTALS.map((v) => Math.round(v)).join() !== '98,34,23,12') throw new Error('ZeRO stage totals drifted');
const OPT = GIBS[2] + GIBS[3]; // 73.5
if (Math.round(OPT) !== 73 || Math.round(OPT / N) !== 9) throw new Error('optimizer share drifted');
// fifty billion parameters at 16 bytes: 800 GB, ten 80 GB chips
if ((16 * 50e9) / 80e9 !== 10) throw new Error('50 B example drifted');

// ── layout ───────────────────────────────────────────────────────────────
const SCALE = 4.0;
const TW = 170;
const HERO = { x: 470, base: 500 };
const ROW8 = (i: number) => ({ x: 110 + i * 151, base: 500, k: 0.5 });
const ROW7 = (i: number) => ({ x: 700 + (i - 1) * 78, base: 525, k: 0.27 });
const RC = 930; // right column centre
const BARS = [160, 330, 500, 670];
const BAR_K = 0.75;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const turn = tl.channel('turn', 0);
  const row = tl.channel('row', 0);
  const title = tl.channel('title', 0);
  const red = tl.channel('red', 0);
  const optGlow = tl.channel('optGlow', 0);
  const hero = tl.channel('hero', 0);
  const zeroTag = tl.channel('zeroTag', 0);
  const eighth = tl.channel('eighth', 0);
  const why = tl.channel('why', 0);
  const counter = tl.channel('counter', 0);
  const names = tl.channel('names', 0);
  // per slab: cut marks open, then seven eighths leave
  const cut = tl.channel('cut', [0, 0, 0]); // weights, gradients, optimizer
  const drop = tl.channel('drop', [0, 0, 0]);
  const stageLbl = tl.channel('stageLbl', [0, 0, 0]);
  const sub = tl.channel('sub', [0, 0, 0]);
  const eq = tl.channel('eq', [0, 0, 0]);
  const ceil = tl.channel('ceil', 0);
  const ceilNum = tl.channel('ceilNum', 0);
  const fits = tl.channel('fits', 0);
  const wGlow = tl.channel('wGlow', 0);
  const eightfold = tl.channel('eightfold', 0);
  const bars = tl.channel('bars', 0);
  const perDev = tl.channel('perDev', 0);
  const barVals = tl.channel('barVals', [0, 0, 0, 0]);
  const chips8 = tl.channel('chips8', 0);
  const chips10 = tl.channel('chips10', 0);
  const back = tl.channel('back', 0);
  const peers = tl.channel('peers', 0);
  const gather = tl.channel('gather', 0);
  const gLbl = tl.channel('gLbl', 0);
  const traffic = tl.channel('traffic', [0, 0]);
  const balance = tl.channel('balance', 0);
  const onlyState = tl.channel('onlyState', 0);
  const act = tl.channel('act', 0);
  const zeroR = tl.channel('zeroR', 0);
  const icons = tl.channel('icons', 0);
  const blank = tl.channel('blank', 0);

  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: eight identical copies; seven redundant; the optimizer is the biggest slab
  tl.tween(row, 1, { at: 0.05, dur: 1.4, ease: ease.move });
  tl.tween(title, 1, { at: voice.on(0, 'eight devices'), dur: 0.5, ease: ease.enter });
  tl.tween(red, 1, { at: voice.on(0, 'Seven'), dur: 0.7, ease: ease.enter });
  tl.tween(optGlow, 1, { at: voice.on(0, 'biggest slab') - 0.05, dur: 0.6, ease: ease.enter });

  // line 1: device 0 comes forward; each device could update one eighth
  const l1 = voice.at(1);
  tl.tween(title, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(red, 0, { at: l1 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(hero, 1, { at: l1, dur: 1.4, ease: ease.move });
  tl.tween(names, 1, { at: l1 + 1.0, dur: 0.6, ease: ease.enter });
  tl.tween(counter, 1, { at: l1 + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(zeroTag, 1, { at: voice.on(1, 'zero redundancy'), dur: 0.5, ease: ease.enter });
  tl.tween(eighth, 1, { at: voice.on(1, 'each device could') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(why, 1, { at: voice.on(1, 'So why'), dur: 0.5, ease: ease.pop });
  tl.tween(optGlow, 0, { at: voice.on(1, 'So why') + 0.6, dur: 0.6, ease: ease.move });

  // line 2: stage one, the optimizer state; 98 → 34; under the ceiling
  const l2 = voice.at(2);
  tl.tween(zeroTag, 0, { at: l2, dur: 0.4, ease: ease.move });
  tl.tween(eighth, 0, { at: l2, dur: 0.6, ease: ease.move });
  tl.tween(why, 0, { at: l2, dur: 0.4, ease: ease.move });
  tl.tween(stageLbl, [1, 0, 0], { at: voice.on(2, 'Stage one'), dur: 0.5, ease: ease.enter });
  tl.tween(sub, [1, 0, 0], { at: voice.on(2, 'seventy three'), dur: 0.5, ease: ease.enter });
  tl.tween(cut, [0, 0, 1], { at: voice.on(2, 'divide by eight'), dur: 0.7, ease: ease.move });
  tl.tween(ceil, 1, { at: voice.on(2, 'This device') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(drop, [0, 0, 1], { at: voice.on(2, 'drops'), dur: 2.0, ease: ease.move });
  tl.tween(eq, [1, 0, 0], { at: voice.on(2, 'thirty four'), dur: 0.5, ease: ease.enter });
  tl.tween(ceilNum, 1, { at: voice.on(2, 'eighty'), dur: 0.5, ease: ease.enter });
  tl.tween(fits, 1, { at: voice.on(2, 'under'), dur: 0.5, ease: ease.pop });

  // line 3: stage two, the gradients; 23; the weights are now the biggest
  tl.tween(stageLbl, [0, 1, 0], { at: voice.on(3, 'Stage two'), dur: 0.5, ease: ease.move });
  tl.tween(fits, 0, { at: voice.on(3, 'each device'), dur: 0.5, ease: ease.move });
  tl.tween(sub, [0, 1, 0], { at: voice.on(3, 'Stage two'), dur: 0.5, ease: ease.move });
  tl.tween(eq, [0, 0, 0], { at: voice.on(3, 'Stage two'), dur: 0.4, ease: ease.move });
  tl.tween(cut, [0, 1, 1], { at: voice.on(3, 'shards the gradients'), dur: 0.7, ease: ease.move });
  tl.tween(drop, [0, 1, 1], { at: voice.on(3, 'keeps only'), dur: 2.0, ease: ease.move });
  tl.tween(eq, [0, 1, 0], { at: voice.on(3, 'twenty three'), dur: 0.5, ease: ease.enter });
  tl.tween(wGlow, 1, { at: voice.on(3, 'weights themselves'), dur: 0.6, ease: ease.enter });

  // line 4: stage three, the weights; 12 GiB; eight-fold
  tl.tween(wGlow, 0, { at: voice.on(4, 'Stage three'), dur: 0.4, ease: ease.move });
  tl.tween(stageLbl, [0, 0, 1], { at: voice.on(4, 'Stage three'), dur: 0.5, ease: ease.move });
  tl.tween(sub, [0, 0, 0], { at: voice.on(4, 'Stage three'), dur: 0.4, ease: ease.move });
  tl.tween(sub, [0, 0, 1], { at: voice.on(4, 'sixteen bytes'), dur: 0.5, ease: ease.enter });
  tl.tween(eq, [0, 0, 0], { at: voice.on(4, 'Stage three'), dur: 0.4, ease: ease.move });
  tl.tween(cut, [1, 1, 1], { at: voice.on(4, 'shards those'), dur: 0.7, ease: ease.move });
  tl.tween(drop, [1, 1, 1], { at: voice.on(4, 'Nothing is duplicated'), dur: 2.0, ease: ease.move });
  tl.tween(eq, [0, 0, 1], { at: voice.on(4, 'twelve gigabytes'), dur: 0.5, ease: ease.enter });
  tl.tween(eightfold, 1, { at: voice.on(4, 'eight fold') - 0.05, dur: 0.5, ease: ease.pop });

  // line 5: four bars; 12 × 8 chips; 50 B needs 10
  const l5 = voice.at(5);
  tl.tween(stageLbl, [0, 0, 0], { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(sub, [0, 0, 0], { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(eq, [0, 0, 0], { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(eightfold, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(counter, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(names, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(ceilNum, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(bars, 1, { at: l5, dur: 1.3, ease: ease.move });
  tl.tween(barVals, [1, 0, 0, 0], { at: voice.on(5, 'ninety eight'), dur: 0.8, ease: ease.move });
  tl.tween(barVals, [1, 1, 0, 0], { at: voice.on(5, 'thirty four'), dur: 0.8, ease: ease.move });
  tl.tween(barVals, [1, 1, 1, 0], { at: voice.on(5, 'twenty three'), dur: 0.8, ease: ease.move });
  tl.tween(barVals, [1, 1, 1, 1], { at: voice.on(5, 'twelve'), dur: 0.5, ease: ease.enter });
  tl.tween(perDev, 1, { at: voice.on(5, 'per device'), dur: 0.5, ease: ease.enter });
  tl.tween(chips8, 1, { at: voice.on(5, 'needs twelve'), dur: 1.0, ease: ease.move });
  tl.tween(chips10, 1, { at: voice.on(5, 'Fifty billion'), dur: 1.0, ease: ease.move });

  // line 6: gathered on demand; 1.5 × the traffic; memory bought with bandwidth
  const l6 = voice.at(6);
  tl.tween(bars, 2, { at: l6 + 0.4, dur: 1.2, ease: ease.move });
  tl.tween(chips8, 0, { at: l6 + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(chips10, 0, { at: l6 + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(peers, 1, { at: voice.on(6, 'parameters sharded'), dur: 1.0, ease: ease.move });
  tl.tween(gather, 2, { at: voice.on(6, 'every layer'), dur: voice.after(6, 'pass') - voice.on(6, 'every layer') + 0.3, ease: ease.linear });
  tl.tween(gLbl, 1, { at: voice.on(6, 'gathered'), dur: 0.5, ease: ease.enter });
  tl.tween(traffic, [1, 0], { at: voice.on(6, 'about one'), dur: 0.7, ease: ease.move });
  tl.tween(traffic, [1, 1], { at: voice.on(6, 'one and a half'), dur: 0.9, ease: ease.move });
  tl.tween(balance, 1, { at: voice.on(6, 'Memory is bought'), dur: 1.2, ease: ease.move });

  // line 7: twelve is model state only; activations outside; ZeRO-R; the four cuts so far, and one blank
  const l7 = voice.at(7);
  tl.tween(gLbl, 0, { at: l7, dur: 0.5, ease: ease.move });
  tl.tween(traffic, [0, 0], { at: l7, dur: 0.5, ease: ease.move });
  tl.tween(balance, 2, { at: l7, dur: 0.5, ease: ease.move });
  tl.tween(peers, 0, { at: l7, dur: 0.6, ease: ease.move });
  tl.tween(onlyState, 1, { at: voice.on(7, 'twelve'), dur: 0.5, ease: ease.enter });
  tl.tween(act, 1, { at: voice.on(7, 'Activations'), dur: 0.8, ease: ease.move });
  tl.tween(zeroR, 1, { at: voice.on(7, 'ZeRO-R'), dur: 0.5, ease: ease.enter });
  tl.tween(icons, 1, { at: voice.on(7, 'Last cut'), dur: 1.2, ease: ease.linear });
  tl.tween(blank, 1, { at: voice.on(7, 'experts'), dur: 0.6, ease: ease.pop });

  return {
    tl, turn, row, title, red, optGlow, hero, zeroTag, eighth, why, counter, names, cut, drop, stageLbl, sub, eq, ceil,
    ceilNum, fits, wGlow, eightfold, bars, perDev, barVals, chips8, chips10, back, peers, gather, gLbl, traffic, balance,
    onlyState, act, zeroR, icons, blank,
  };
}
const scene = buildScene();

// ── the sharding tower ───────────────────────────────────────────────────
interface Shard {
  cut: number[];
  drop: number[];
}
/** boxes of one device's tower; slabs that are being sharded open into eighths and seven of them slide away */
function shardedTower(o: { k: number; sh: Shard; glow?: number[]; tint?: number; litSlice?: number; slices?: number }): {
  boxes: BoxSpec[];
  flakes: BoxSpec[];
  top: number;
  mids: number[];
} {
  const boxes: BoxSpec[] = [];
  const flakes: BoxSpec[] = [];
  const mids: number[] = [];
  const w = TW * o.k;
  let y = 0;
  const group = [0, 1, 2, 2]; // slab → which shard control
  SLABS.forEach((sl, i) => {
    const g = group[i];
    const h = GIBS[i] * SCALE * o.k;
    const c = o.sh.cut[g];
    const d = smooth(o.sh.drop[g]);
    const color = mix(mix(sl.color, '#ffffff', (o.glow?.[i] ?? 0) * 0.25), CEIL, (o.tint ?? 0) * 0.35);
    if (c <= 0.001 && d <= 0.001) {
      // whole slab, maybe divided into eighths across its width (the weights' owner slices)
      if (i === 0 && (o.slices ?? 0) > 0.001) {
        for (let j = 0; j < N; j++)
          boxes.push({
            x: -w / 2 + (j + 0.5) * (w / N) + (j - 3.5) * 3 * (o.slices ?? 0),
            z: 0,
            w: w / N - 1,
            d: w,
            y0: y,
            h,
            color: j === (o.litSlice ?? 0) ? mix(color, '#bfe0ff', 0.45 * (o.slices ?? 0)) : mix(color, '#14203a', 0.55 * (o.slices ?? 0)),
            rim: 0.4,
          });
      } else boxes.push({ x: 0, z: 0, w, d: w, y0: y, h, color, rim: 0.5 });
      mids.push(y + h / 2);
      y += h;
      return;
    }
    const piece = h / N;
    const gap = 4 * o.k * c * (1 - d);
    boxes.push({ x: 0, z: 0, w, d: w, y0: y, h: piece, color, rim: 0.5 });
    for (let j = 1; j < N; j++) {
      const yy = y + j * (piece + gap) * (1 - d) + piece * j * 0 + (1 - d) * 0;
      const piece0 = { x: d * (40 + 10 * j) * o.k, z: -d * (120 + 30 * j) * o.k, w, d: w, y0: d > 0 ? y + piece + (j - 1) * (piece + gap) : yy, h: piece, color, opacity: 1 - d, rim: 0.3 };
      if (d > 0) flakes.push(piece0);
      else boxes.push(piece0);
    }
    const occupied = piece + (N - 1) * (piece + gap) * (1 - d);
    mids.push(y + occupied / 2);
    y += occupied;
  });
  return { boxes, flakes, top: y, mids };
}

/** a small icon box with a label under it */
function Icon({ x, y, label, op, children }: { x: number; y: number; label: string; op: number; children?: ReactNode }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      <rect x={x - 46} y={y - 46} width={92} height={92} rx={16} fill="#1b2230" stroke="#3a4660" strokeWidth={2} />
      {children}
      <Txt x={x} y={y + 80} size={24} anchor="middle" color={SOFT}>
        {label}
      </Txt>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const turn = s.get(scene.turn);
  const theta = 0.56 + 0.12 * Math.sin(turn * Math.PI * 2 * 2);
  const rowU = s.get(scene.row);
  const heroU = smooth(s.get(scene.hero));
  const red = s.get(scene.red);
  const optGlow = s.get(scene.optGlow);
  const eighth = s.get(scene.eighth);
  const cut = s.get(scene.cut);
  const drop = s.get(scene.drop);
  const stageLbl = s.get(scene.stageLbl);
  const sub = s.get(scene.sub);
  const eq = s.get(scene.eq);
  const ceil = s.get(scene.ceil);
  const wGlow = s.get(scene.wGlow);
  const barsU = s.get(scene.bars);
  const barVals = s.get(scene.barVals);
  const chips8 = s.get(scene.chips8);
  const chips10 = s.get(scene.chips10);
  const peers = s.get(scene.peers);
  const gather = s.get(scene.gather);
  const traffic = s.get(scene.traffic);
  const balance = s.get(scene.balance);
  const act = s.get(scene.act);
  const icons = s.get(scene.icons);
  const blank = s.get(scene.blank);

  const sh: Shard = { cut, drop };
  const glow = [wGlow, 0, optGlow, optGlow];
  const toBars = smooth(Math.min(1, barsU));
  const fromBars = smooth(clamp01(barsU - 1));

  // device 0: the row → the hero → the fourth bar → the hero again
  const p0 = ROW8(0);
  let x0 = lerp(p0.x, HERO.x, heroU);
  let k0 = lerp(p0.k, 1, heroU);
  let b0 = lerp(p0.base, HERO.base, heroU);
  x0 = lerp(x0, BARS[3], toBars);
  k0 = lerp(k0, BAR_K, toBars);
  x0 = lerp(x0, HERO.x, fromBars);
  k0 = lerp(k0, 1, fromBars);
  b0 = lerp(b0, HERO.base, toBars);
  const v0: View = { cx: x0, baseY: b0, theta };
  const t0 = shardedTower({ k: k0, sh, glow, litSlice: 0, slices: eighth });

  // the total on this device, as the slabs leave
  const live = GIBS[0] * lerp(1, 1 / N, smooth(drop[0])) + GIBS[1] * lerp(1, 1 / N, smooth(drop[1])) + (GIBS[2] + GIBS[3]) * lerp(1, 1 / N, smooth(drop[2]));
  const ceilH = CEIL_GIB * SCALE * k0;
  const re = rightEdge(TW * k0, TW * k0, theta);
  const le = leftEdge(TW * k0, TW * k0, theta);
  const counter = s.get(scene.counter);
  const names = s.get(scene.names);

  // ceiling plane on device 0
  const pw = 150 * k0;
  const plane = [proj(v0, -pw, ceilH, -pw), proj(v0, pw, ceilH, -pw), proj(v0, pw, ceilH, pw), proj(v0, -pw, ceilH, pw)];
  const planePts = plane.map((p) => p.join(',')).join(' ');
  const ceilOp = ceil * (1 - toBars);
  const [lo, hi] = (() => {
    const L: BoxSpec[] = [];
    const Hh: BoxSpec[] = [];
    for (const b of t0.boxes) {
      if (ceilOp <= 0.01 || b.y0 + b.h <= ceilH) L.push(b);
      else if (b.y0 >= ceilH) Hh.push({ ...b, edge: CEIL_LIT });
      else {
        L.push({ ...b, h: ceilH - b.y0, rim: 0 });
        Hh.push({ ...b, y0: ceilH, h: b.y0 + b.h - ceilH, edge: CEIL_LIT });
      }
    }
    return [L, Hh];
  })();

  const stageText = ['stage 1: shard the optimizer state', 'stage 2: shard the gradients too', 'stage 3: shard the weights too'];
  const subText = ['73 GiB ÷ 8 ≈ 9 GiB', '12 GiB ÷ 8 ≈ 1.5 GiB', '16 bytes ÷ 8 devices = 2 bytes per parameter'];
  const eqText = ['12.2 + 12.2 + 9.2 = 33.6 ≈ 34', '12.2 + 1.5 + 9.2 = 22.9 ≈ 23', '98 ÷ 8 ≈ 12 GiB'];

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#2b5f9e" stopOpacity={0.26} />
          <stop offset="100%" stopColor="#2b5f9e" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={HERO.x} cy={330} rx={520} ry={330} fill={`url(#${ID}-glow)`} />

      {/* devices 1–7: in the row, then small beside the hero */}
      {Array.from({ length: N - 1 }, (_, j) => {
        const i = j + 1;
        const a = ROW8(i);
        const b = ROW7(i);
        const x = lerp(a.x, b.x, heroU);
        const k = lerp(a.k, b.k, heroU);
        const base = lerp(a.base, b.base, heroU);
        const op = rowU * (1 - toBars) * (1 - clamp01(stag(rowU, i, N, 3) < 1 ? 0 : 0));
        if (op <= 0.01) return null;
        const t = shardedTower({ k, sh: { cut: [0, 0, 0], drop }, tint: red, litSlice: i, slices: eighth });
        return (
          <g key={i} opacity={op * clamp01(rowU * 2 - j * 0.1)}>
            <Boxes v={{ cx: x, baseY: base, theta }} boxes={t.boxes} />
          </g>
        );
      })}
      <Txt x={(ROW7(1).x + ROW7(7).x) / 2} y={566} size={24} anchor="middle" color={DIM} opacity={heroU * (1 - toBars)}>
        devices 1–7
      </Txt>

      {/* device 0 */}
      <Boxes v={v0} boxes={lo} />
      {ceilOp > 0.01 && (
        <g opacity={ceilOp}>
          <polygon points={planePts} fill={CEIL} fillOpacity={0.18} />
          <polygon points={planePts} fill="none" stroke={CEIL_LIT} strokeWidth={2.5} strokeDasharray="12 8" />
        </g>
      )}
      <Boxes v={v0} boxes={hi} />
      <Boxes v={v0} boxes={t0.flakes} />

      {/* line 0 labels */}
      <Txt x={640} y={130} size={40} weight={800} anchor="middle" color={INK} opacity={s.get(scene.title)}>
        8 devices × 98 GiB
      </Txt>
      <Txt x={ROW8(4).x} y={232} size={30} weight={700} anchor="middle" color={CEIL_LIT} opacity={red * (1 - heroU)}>
        7 copies are redundant
      </Txt>
      <Txt x={ROW8(0).x - 40} y={262} size={26} color={MOMENTS_LIT} opacity={optGlow * (1 - heroU)}>
        optimizer state: the biggest
      </Txt>
      <Txt x={ROW8(0).x} y={548} size={24} anchor="middle" color={SOFT} opacity={rowU * (1 - heroU)}>
        device 0
      </Txt>

      {/* slab names beside the hero */}
      {names > 0.01 &&
        (() => {
          // thin slabs share one name, so the names never pile up
          const d = drop.map((q) => smooth(clamp01(q * 2 - 0.6)));
          const items: { text: string; y: number; color: string; op: number }[] = [];
          const ny = (i: number) => b0 - t0.mids[i] + le.dz + 9;
          items.push({ text: wGlow > 0.01 ? 'weights: now the biggest' : 'weights', y: ny(0), color: WEIGHTS_LIT, op: 1 - d[0] });
          items.push({ text: 'gradients', y: ny(1), color: SLABS[1].lit, op: (1 - d[1]) * (1 - d[0]) });
          items.push({ text: 'moments', y: ny(2), color: SLABS[2].lit, op: 1 - d[2] });
          items.push({ text: 'master copy', y: ny(3), color: SLABS[3].lit, op: 1 - d[2] });
          items.push({ text: 'moments + master', y: (ny(2) + ny(3)) / 2 - 6, color: MOMENTS_LIT, op: d[2] * (1 - d[1]) });
          items.push({ text: 'gradients + optimizer', y: (ny(1) + ny(3)) / 2 - 8, color: SOFT, op: d[1] * (1 - d[0]) });
          items.push({ text: 'all four, 1/8 each', y: (ny(0) + ny(3)) / 2, color: SOFT, op: d[0] });
          return items.map((it, i) => (
            <Txt key={i} x={x0 + le.dx - 22} y={it.y} size={26} anchor="end" color={it.color} opacity={names * it.op}>
              {it.text}
            </Txt>
          ));
        })()}
      <Txt x={x0} y={b0 + 70} size={24} anchor="middle" color={SOFT} opacity={names}>
        device 0
      </Txt>

      {/* the ceiling's label */}
      {ceilOp > 0.01 &&
        (() => {
          const xl = Math.min(...plane.map((p) => p[0])) - 16;
          const yl = b0 - ceilH + 8;
          return (
            <g opacity={ceilOp}>
              <Txt x={xl} y={yl - 20} size={24} anchor="end" color={CEIL_LIT}>
                chip memory
              </Txt>
              <Txt x={xl} y={yl + 14} size={28} weight={800} anchor="end" color={CEIL_LIT} opacity={s.get(scene.ceilNum)}>
                80 GB = 74.5 GiB
              </Txt>
            </g>
          );
        })()}
      <Txt x={x0 + re.dx + 22} y={b0 - t0.top - 10} size={30} weight={800} color={RIGHT} opacity={s.get(scene.fits)}>
        fits ✓
      </Txt>

      {/* line 1: ZeRO and the owner's eighth */}
      <Txt x={RC} y={120} size={30} weight={700} anchor="middle" color={INK} opacity={s.get(scene.zeroTag)}>
        ZeRO = Zero Redundancy Optimizer
      </Txt>
      <Txt x={RC} y={346} size={26} anchor="middle" color={WEIGHTS_LIT} opacity={eighth}>
        each device updates 1/8 of the weights
      </Txt>
      <Txt x={RC} y={380} size={26} anchor="middle" color={MOMENTS_LIT} opacity={s.get(scene.why)}>
        so why keep all the moments?
      </Txt>
      {s.get(scene.why) > 0.01 && (
        <Txt x={x0 + 8} y={b0 - t0.mids[2] + 26} size={64} weight={800} anchor="middle" color={INK} opacity={s.get(scene.why)}>
          ?
        </Txt>
      )}

      {/* the stage, its arithmetic and the total */}
      {stageText.map((t, i) => (
        <Txt key={i} x={RC} y={110} size={30} weight={800} anchor="middle" color={INK} opacity={stageLbl[i]}>
          {t}
        </Txt>
      ))}
      {subText.map((t, i) => (
        <Txt key={i} x={RC} y={150} size={i === 2 ? 24 : 28} anchor="middle" color={SOFT} opacity={sub[i]} family={i === 2 ? undefined : mono}>
          {t}
        </Txt>
      ))}
      <g opacity={counter}>
        <Txt x={RC} y={262} size={100} weight={800} anchor="middle" family={mono}>
          {`${Math.round(live)} GiB`}
        </Txt>
        <Txt x={RC} y={298} size={24} anchor="middle" color={DIM}>
          on device 0
        </Txt>
      </g>
      {eqText.map((t, i) => (
        <Txt key={i} x={RC} y={340} size={26} anchor="middle" color={SOFT} family={mono} opacity={eq[i]}>
          {t}
        </Txt>
      ))}
      <Txt x={RC} y={384} size={34} weight={800} anchor="middle" color={RIGHT} opacity={s.get(scene.eightfold)}>
        8 × less
      </Txt>

      {/* line 5: the whole story in four towers */}
      {barsU > 0.01 && barsU < 2 && (
        <g opacity={toBars * (1 - fromBars)}>
          <Txt x={415} y={112} size={30} weight={700} anchor="middle" color={SOFT} opacity={s.get(scene.perDev)}>
            GiB per device
          </Txt>
          {/* the ceiling, across all four */}
          <line x1={70} x2={760} y1={HERO.base - CEIL_GIB * SCALE * BAR_K} y2={HERO.base - CEIL_GIB * SCALE * BAR_K} stroke={CEIL_LIT} strokeWidth={2.5} strokeDasharray="12 8" />
          <Txt x={560} y={HERO.base - CEIL_GIB * SCALE * BAR_K - 12} size={22} anchor="middle" color={CEIL_LIT}>
            chip: 74.5 GiB
          </Txt>
          {[0, 1, 2].map((i) => {
            const u = smooth(barVals[i]);
            if (u <= 0.01) return null;
            const fs = [
              [1, 1, 1],
              [1, 1, 1 / N],
              [1, 1 / N, 1 / N],
            ][i];
            const t = shardedTower({ k: BAR_K, sh: { cut: [0, 0, 0], drop: [fs[0] === 1 ? 0 : 1, fs[1] === 1 ? 0 : 1, fs[2] === 1 ? 0 : 1] } });
            // grow from the floor
            const boxes = t.boxes.map((b) => ({ ...b, y0: b.y0 * u, h: b.h * u }));
            return (
              <g key={i}>
                <Boxes v={{ cx: BARS[i], baseY: HERO.base, theta }} boxes={boxes} />
                <Txt x={BARS[i]} y={HERO.base - t.top * u - 46} size={34} weight={800} anchor="middle" color={INK} opacity={u}>
                  {`${Math.round(STAGE_TOTALS[i])}`}
                </Txt>
              </g>
            );
          })}
          <Txt x={BARS[3]} y={HERO.base - t0.top - 46} size={34} weight={800} anchor="middle" color={INK} opacity={barVals[3]}>
            12
          </Txt>
          {['before', 'stage 1', 'stage 2', 'stage 3'].map((t, i) => (
            <Txt key={i} x={BARS[i]} y={HERO.base + 74} size={22} anchor="middle" color={DIM} opacity={barVals[i]}>
              {t}
            </Txt>
          ))}
        </g>
      )}
      {/* 12 GiB on each of eight chips */}
      {chips8 > 0.01 && (
        <g opacity={chips8}>
          <Txt x={1010} y={150} size={28} weight={700} anchor="middle" color={INK}>
            6.6 B model: 12 GiB × 8 chips
          </Txt>
          {Array.from({ length: 8 }, (_, i) => {
            const u = stag(chips8, i, 8, 2);
            const x = 830 + i * 51;
            return (
              <g key={i} opacity={u}>
                <rect x={x} y={180} width={44} height={60} rx={8} fill="#1b2230" stroke="#3a4660" strokeWidth={1.5} />
                <rect x={x + 8} y={240 - 8 - 26 * u} width={28} height={26 * u} rx={3} fill={WEIGHTS} />
              </g>
            );
          })}
        </g>
      )}
      {chips10 > 0.01 && (
        <g opacity={chips10}>
          <Txt x={1010} y={318} size={28} weight={700} anchor="middle" color={INK}>
            example 50 B: 16 × 50 = 800 GB
          </Txt>
          {Array.from({ length: 10 }, (_, i) => {
            const u = stag(chips10, i, 10, 2);
            const x = 822 + i * 41;
            return (
              <g key={i} opacity={u}>
                <rect x={x} y={344} width={36} height={60} rx={7} fill="#1b2230" stroke={CEIL_LIT} strokeWidth={1.5} />
                <rect x={x + 6} y={404 - 8 - 44 * u} width={24} height={44 * u} rx={3} fill={mix(WEIGHTS, CEIL, 0.3)} />
              </g>
            );
          })}
          <Txt x={1010} y={448} size={28} weight={800} anchor="middle" color={INK}>
            10 chips of 80 GB, or more
          </Txt>
        </g>
      )}

      {/* line 6: the layer gathered from the seven others */}
      {peers > 0.01 && (
        <g opacity={peers}>
          {Array.from({ length: N - 1 }, (_, j) => {
            const a = (-60 + j * 20) * (Math.PI / 180);
            const px = 830 + 170 * Math.cos(a);
            const py = 300 + 170 * Math.sin(a);
            return (
              <g key={j}>
                <rect x={px - 30} y={py - 30} width={60} height={60} rx={10} fill="#1b2230" stroke="#3a4660" strokeWidth={2} />
                <rect x={px - 16} y={py - 8} width={32} height={16} rx={3} fill={WEIGHTS} />
                {/* each sends its eighth of the layer */}
                {[0, 1].map((pass) => {
                  const u = clamp01((gather - pass) * 1.0 - j * 0.04) * 2;
                  if (u <= 0 || u >= 2) return null;
                  const go = smooth(Math.min(1, u));
                  const tx = HERO.x - 75 + (j + 1) * (150 / 8);
                  const ty = HERO.base - t0.top - 70;
                  return (
                    <rect
                      key={pass}
                      x={lerp(px, tx, go) - 8}
                      y={lerp(py, ty, go) - 7}
                      width={16}
                      height={14}
                      rx={3}
                      fill={WEIGHTS_LIT}
                      opacity={u < 1 ? 1 : 1 - (u - 1)}
                    />
                  );
                })}
              </g>
            );
          })}
          {/* the full layer, assembled above the tower, used, then dropped */}
          {[0, 1].map((pass) => {
            const u = clamp01((gather - pass) * 1.0 - 0.3) * 2;
            if (u <= 0 || u >= 2) return null;
            const op = u < 1 ? smooth(u) : 1 - smooth(u - 1);
            const ty = HERO.base - t0.top - 70;
            return (
              <g key={pass} opacity={op}>
                <rect x={HERO.x - 80} y={ty - 12} width={160} height={24} rx={6} fill={WEIGHTS_LIT} opacity={0.9} />
                <Txt x={HERO.x} y={ty - 24} size={22} anchor="middle" color={INK}>
                  {pass === 0 ? 'forward' : 'backward'}
                </Txt>
              </g>
            );
          })}
          <Txt x={1030} y={308} size={24} color={DIM}>
            devices 1–7
          </Txt>
          <Txt x={HERO.x} y={HERO.base + 70} size={24} anchor="middle" color={SOFT}>
            device 0
          </Txt>
          <Txt x={640} y={100} size={26} anchor="middle" color={SOFT} opacity={s.get(scene.gLbl)}>
            each layer gathered when needed, then dropped
          </Txt>
        </g>
      )}
      {(traffic[0] > 0.01 || traffic[1] > 0.01) && (
        <g>
          {[0, 1].map((i) => {
            const u = smooth(traffic[i]);
            if (u <= 0.01) return null;
            const len = (i === 0 ? 1 : 1.5) * 200 * u;
            const y = 180 + i * 56;
            return (
              <g key={i} opacity={Math.min(1, traffic[i] * 2)}>
                <rect x={300} y={y - 18} width={len} height={36} rx={8} fill={i === 0 ? '#5b7fb0' : CEIL} opacity={0.9} />
                <Txt x={290} y={y + 9} size={24} anchor="end" color={SOFT}>
                  {i === 0 ? 'plain data parallel' : 'full sharding'}
                </Txt>
                <Txt x={310 + len} y={y + 10} size={28} weight={800} color={INK}>
                  {i === 0 ? '1 ×' : '1.5 ×'}
                </Txt>
              </g>
            );
          })}
        </g>
      )}
      {/* memory is bought with bandwidth: a balance */}
      {balance > 0.01 && balance < 2 && (
        <g opacity={Math.min(1, balance * 2) * (1 - clamp01(balance - 1))}>
          {(() => {
            const cx = 700;
            const cy = 410;
            const tilt = 14 * smooth(Math.min(balance, 1));
            const r = (tilt * Math.PI) / 180;
            const L = 90;
            const ax = cx - L * Math.cos(r);
            const ay = cy - L * Math.sin(r);
            const bx = cx + L * Math.cos(r);
            const by = cy + L * Math.sin(r);
            return (
              <>
                <polygon points={`${cx},${cy} ${cx - 16},${cy + 40} ${cx + 16},${cy + 40}`} fill={SOFT} />
                <line x1={ax} y1={ay} x2={bx} y2={by} stroke={SOFT} strokeWidth={4} />
                <rect x={ax - 44} y={ay + 10} width={88} height={14} rx={4} fill={WEIGHTS_LIT} />
                <rect x={bx - 44} y={by + 10} width={88} height={14} rx={4} fill={CEIL} />
                <Txt x={ax} y={ay - 14} size={24} anchor="middle" color={WEIGHTS_LIT}>
                  memory
                </Txt>
                <Txt x={bx} y={by + 52} size={24} anchor="middle" color={CEIL_LIT}>
                  bandwidth
                </Txt>
              </>
            );
          })()}
        </g>
      )}

      {/* line 7: model state only; activations outside; ZeRO-R; the cuts so far */}
      <Txt x={x0 + re.dx + 24} y={b0 - t0.top + 20} size={26} weight={700} color={INK} opacity={s.get(scene.onlyState)}>
        12 GiB = model state only
      </Txt>
      {act > 0.01 && (
        <g opacity={act}>
          <Box v={{ cx: x0 - 190, baseY: b0, theta }} b={{ x: 0, z: 0, w: TW * 0.8, d: TW * 0.8, y0: 0, h: 110 * smooth(act), color: '#cfd8e6', ghost: true, opacity: 0.9 }} />
          <Txt x={x0 - 190} y={b0 - 130 * smooth(act) - 54} size={26} weight={700} anchor="middle" color={INK}>
            outside it:
          </Txt>
          <Txt x={x0 - 190} y={b0 - 130 * smooth(act) - 22} size={24} anchor="middle" color={SOFT}>
            activations, buffers, fragments
          </Txt>
        </g>
      )}
      <Txt x={x0 - 190} y={b0 + 70} size={24} anchor="middle" color={DIM} opacity={s.get(scene.zeroR)}>
        ZeRO-R targets this part
      </Txt>
      {icons > 0.01 && (
        <g>
          <Icon x={680} y={250} label="data" op={stag(icons, 0, 4, 1)}>
            {[0, 1, 2].map((c) => (
              <rect key={c} x={660 + c * 5} y={238 - c * 5} width={34} height={26} rx={4} fill="#e9eef6" stroke="#0a0e1a" />
            ))}
          </Icon>
          <Icon x={795} y={250} label="tensor" op={stag(icons, 1, 4, 1)}>
            {[0, 1, 2, 3].map((c) => (
              <rect key={c} x={771 + (c % 2) * 25} y={226 + Math.floor(c / 2) * 25} width={22} height={22} rx={3} fill={c % 2 ? '#7a4fc4' : WEIGHTS} />
            ))}
          </Icon>
          <Icon x={910} y={250} label="pipeline" op={stag(icons, 2, 4, 1)}>
            {[0, 1, 2, 3].map((c) => (
              <rect key={c} x={880} y={222 + c * 15} width={60} height={11} rx={3} fill={CHUNK[3]} />
            ))}
          </Icon>
          <Icon x={1025} y={250} label="ZeRO" op={stag(icons, 3, 4, 1)}>
            {Array.from({ length: 8 }, (_, c) => (
              <rect key={c} x={995 + c * 8} y={232} width={6} height={36} rx={1.5} fill="#7a4fc4" />
            ))}
          </Icon>
        </g>
      )}
      {blank > 0.01 && (
        <g opacity={blank}>
          <rect x={1094} y={204} width={92} height={92} rx={16} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="8 6" />
          <Txt x={1140} y={268} size={52} weight={800} anchor="middle" color={INK}>
            ?
          </Txt>
          <Txt x={1140} y={330} size={24} anchor="middle" color={INK}>
            experts
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

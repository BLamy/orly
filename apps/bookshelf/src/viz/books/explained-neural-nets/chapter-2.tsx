// Neural Networks, chapter 2: one amber wire on one big plot. Two straight layers fold into one straight line; a
// hinge bends it; four hinges add into a kinked curve; then a real 1-16-1 ReLU network, trained here by full-batch
// gradient descent (seed 7, rate 0.02, 4000 epochs, loss 1.058 → 0.0012), pulls itself onto a wave.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  BLUE_LIT,
  CastDefs,
  DIM,
  GREEN_LIT,
  Ghost,
  INK,
  Label,
  Plate,
  Ring,
  SOFT,
  TEAL_LIT,
  TROUBLE,
  TRUTH,
  VIOLET,
  Wire,
  XorSquare,
  bump,
  clamp,
  lerp,
  pathOf,
  serif,
  smooth,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-neural-nets-2';

// ── the shapes ──
const relu = (z: number) => (z > 0 ? z : 0);
const f1 = (x: number) => 0.7 * x - 0.3;
const f2 = (u: number) => -1.4 * u + 0.5;
const comp = (x: number) => f2(f1(x)); // −0.98x + 0.92
const HINGES = [
  { k: -1.5, c: 0.9, col: '#2dd4bf' },
  { k: -0.5, c: -1.8, col: VIOLET },
  { k: 0.4, c: 2.0, col: '#7dd3fc' },
  { k: 1.2, c: -1.9, col: '#f0abfc' },
];
const BASE = -0.4;
const hingeSum = (x: number) => HINGES.reduce((y, h) => y + h.c * relu(x - h.k), BASE);
const SHAPES: ((x: number) => number)[] = [f1, comp, (x) => relu(comp(x)), relu, hingeSum];

// ── the real network, trained here ──
const H = 16;
const N_TRAIN = 64;
const LR = 0.02;
const EPOCHS = 4000;
const TARGET = (x: number) => 0.9 * Math.sin(2.2 * x) + 0.15 * x;
const SNAP = [0, 20, 60, 150, 400, 1000, 4000];
const NS = 201;
const SX = Array.from({ length: NS }, (_, i) => -2 + (4 * i) / (NS - 1));
const NET = (() => {
  const xs = Array.from({ length: N_TRAIN }, (_, i) => -2 + (4 * i) / (N_TRAIN - 1));
  const ys = xs.map(TARGET);
  const r = mulberry32(7);
  const u = () => r() * 2 - 1;
  const w1 = Array.from({ length: H }, () => u() * 1.5);
  const b1 = Array.from({ length: H }, () => u() * 1.5);
  const w2 = Array.from({ length: H }, () => u() * 0.5);
  let b2 = 0;
  const predict = (x: number) => {
    let y = b2;
    for (let j = 0; j < H; j++) {
      const h = w1[j] * x + b1[j];
      if (h > 0) y += w2[j] * h;
    }
    return y;
  };
  const snaps: number[][] = [];
  const loss: number[] = [];
  for (let e = 0; e <= EPOCHS; e++) {
    if (SNAP.includes(e)) snaps.push(SX.map(predict));
    const g1 = new Array<number>(H).fill(0);
    const gb1 = new Array<number>(H).fill(0);
    const g2 = new Array<number>(H).fill(0);
    let gb2 = 0;
    let mse = 0;
    for (let i = 0; i < N_TRAIN; i++) {
      const x = xs[i];
      let y = b2;
      const hs = new Array<number>(H);
      for (let j = 0; j < H; j++) {
        hs[j] = w1[j] * x + b1[j];
        if (hs[j] > 0) y += w2[j] * hs[j];
      }
      const d = y - ys[i];
      mse += d * d;
      const g = (2 * d) / N_TRAIN;
      gb2 += g;
      for (let j = 0; j < H; j++) {
        if (hs[j] > 0) {
          g2[j] += g * hs[j];
          g1[j] += g * w2[j] * x;
          gb1[j] += g * w2[j];
        }
      }
    }
    loss.push(mse / N_TRAIN);
    if (e === EPOCHS) break;
    for (let j = 0; j < H; j++) {
      w1[j] -= LR * g1[j];
      b1[j] -= LR * gb1[j];
      w2[j] -= LR * g2[j];
    }
    b2 -= LR * gb2;
  }
  // the trained net's bends: x = −b / w for each unit that is steep enough and carries weight
  const bends: number[] = [];
  for (let j = 0; j < H; j++) {
    if (Math.abs(w1[j]) < 0.05 || Math.abs(w2[j]) < 0.02) continue;
    const k = -b1[j] / w1[j];
    if (k > -2 && k < 2) bends.push(k);
  }
  bends.sort((a, b) => a - b);
  // the trained net exactly: a polyline through every kink
  const allK: number[] = [];
  for (let j = 0; j < H; j++) if (Math.abs(w1[j]) > 1e-9) allK.push(-b1[j] / w1[j]);
  const exact = (x0: number, x1: number) =>
    [x0, ...allK.filter((k) => k > x0 && k < x1).sort((a, b) => a - b), x1].map((x) => [x, predict(x)] as const);
  return { snaps, loss, bends, exact, predict };
})();
const LOSS0 = NET.loss[0]; // 1.058
const LOSS_END = NET.loss[EPOCHS]; // 0.0012
const epochOf = (p: number) => EPOCHS * Math.pow(clamp(p), 2.2);
function netAt(ep: number): number[] {
  let i = 0;
  while (i < SNAP.length - 2 && ep > SNAP[i + 1]) i++;
  const t = clamp((ep - SNAP[i]) / (SNAP[i + 1] - SNAP[i]));
  const a = NET.snaps[i];
  const b = NET.snaps[i + 1];
  return a.map((v, k) => lerp(v, b[k], smooth(t)));
}
const fmtLoss = (v: number) => (v >= 0.1 ? v.toFixed(3) : v >= 0.01 ? v.toFixed(3) : v.toFixed(4));
const WHISK_X = [-1.75, -1.25, -0.75, -0.25, 0.25, 0.75, 1.25, 1.75];

// ── the stage ──
const PLATE = { x: 60, y: 46, w: 780, h: 494 };
const PL = { x0: 100, x1: 800, y0: 516, y1: 70 }; // drawing box inside the plate
const COL = 1050;
interface Dom {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
const DOM_LIN: Dom = { x0: -2, x1: 2, y0: -2.4, y1: 3.4 };
const DOM_RELU: Dom = { x0: -2, x1: 2, y0: -1.1, y1: 2.3 };
const DOM_HINGE: Dom = { x0: -2, x1: 2, y0: -2.3, y1: 2.3 };
const DOM_SUM: Dom = { x0: -2, x1: 2, y0: -0.85, y1: 1.05 };
const DOM_NET: Dom = { x0: -2, x1: 2, y0: -1.7, y1: 1.7 };
const ZOOM_X = [0.3, 1.12] as const;
const DOM_ZOOM: Dom = (() => {
  const ys = NET.exact(ZOOM_X[0], ZOOM_X[1]).map((p) => p[1]);
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const pad = (hi - lo) * 0.25;
  return { x0: ZOOM_X[0], x1: ZOOM_X[1], y0: lo - pad, y1: hi + pad };
})();

// ── the timeline ──
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (c: ChannelRef<number>, at: number, dur = 0.5, to = 1) => tl.tween(c, to, { at, dur, ease: ease.enter });
  const off = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });
  const dom = tl.channel<Dom>('dom', DOM_LIN);
  const toDom = (d: Dom, at: number, dur = 1.1) => tl.tween(dom, d, { at, dur, ease: ease.move });

  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0 — the four dots from last time, then a plot with one straight line; layers that stack
  const xor = ch('xor', 1);
  off(xor, voice.on(0, 'stacks'), 0.7);
  // the line from last time tries again while the voice recalls it, and misses each time
  const xorAng = tl.channel('xorAng', Math.PI / 2);
  const xorOff = tl.channel('xorOff', 0.18);
  const xorMiss = ch('xorMiss');
  tl.tween(xorAng, 0.0, { at: voice.on(0, 'single'), dur: 0.7, ease: ease.move });
  tl.tween(xorOff, -0.15, { at: voice.on(0, 'single'), dur: 0.7, ease: ease.move });
  tl.tween(xorAng, -Math.PI / 4, { at: voice.on(0, 'split'), dur: 0.7, ease: ease.move });
  tl.tween(xorOff, 0.36, { at: voice.on(0, 'split'), dur: 0.7, ease: ease.move });
  on(xorMiss, voice.on(0, 'four'), 0.4);
  const plate = ch('plate');
  on(plate, voice.on(0, 'stacks') + 0.2, 0.6);
  const wireIn = ch('wireIn');
  tl.tween(wireIn, 1, { at: voice.on(0, 'stacks') + 0.35, dur: 1.0, ease: ease.draw });
  const tiles = ch('tiles');
  on(tiles, voice.on(0, 'stacks'), 0.6);
  const tileLines = ch('tileLines');
  tl.tween(tileLines, 1, { at: voice.on(0, 'if every'), dur: 1.2, ease: ease.draw });
  const qm = ch('qm');
  tl.tween(qm, 1, { at: voice.on(0, 'stacking'), dur: 0.5, ease: ease.pop });
  off(tiles, voice.at(1), 0.5);
  off(qm, voice.at(1), 0.5);

  // line 1 — f1, then f2, and the outputs carried across
  const shape = ch('shape', 0);
  const eqF1 = ch('eqF1');
  on(eqF1, voice.on(1, 'linear layer'));
  const f2In = ch('f2In');
  tl.tween(f2In, 1, { at: voice.on(1, 'feed'), dur: 0.9, ease: ease.draw });
  const eqF2 = ch('eqF2');
  on(eqF2, voice.on(1, 'second'));
  const carry = ch('carry');
  tl.tween(carry, 1, { at: voice.on(1, 'through'), dur: voice.on(1, 'shape') - voice.on(1, 'through'), ease: ease.linear });
  const carryO = ch('carryO', 1);

  // line 2 — still straight; slopes multiply, offsets fold; collapse
  const ruler = ch('ruler');
  tl.tween(ruler, 1, { at: voice.on(2, 'still'), dur: 0.9, ease: ease.draw });
  const mult = ch('mult');
  on(mult, voice.on(2, 'slopes'));
  const fold = ch('fold');
  on(fold, voice.on(2, 'offsets'));
  const collapse = ch('collapse');
  tl.tween(collapse, 1, { at: voice.on(2, 'two layers'), dur: 1.0, ease: ease.move });
  tl.set(shape, 1, voice.on(2, 'two layers') + 1.0);
  off(eqF1, voice.on(2, 'two layers'), 0.6);
  off(eqF2, voice.on(2, 'two layers'), 0.6);
  const eqComp = ch('eqComp');
  on(eqComp, voice.on(2, 'collapse'));
  off(ruler, voice.on(2, 'collapse') + 0.6);
  off(carryO, voice.on(2, 'collapse') + 0.6);
  off(mult, voice.at(3) - 0.3);
  off(fold, voice.at(3) - 0.3);

  // line 3 — a hundred layers, still one line
  const stack = ch('stack');
  tl.tween(stack, 1, { at: voice.on(3, 'Stack'), dur: voice.after(3, 'hundred') - voice.on(3, 'Stack'), ease: ease.linear }); // lands on 100 with the word
  const squeeze = ch('squeeze');
  tl.tween(squeeze, 1, { at: voice.on(3, 'single'), dur: 0.9, ease: ease.move });
  const wirePulse = ch('wirePulse');
  tl.tween(wirePulse, 1, { at: voice.on(3, 'single'), dur: 1.0, ease: ease.linear });
  off(stack, voice.end(3) + 0.3);
  off(eqComp, voice.on(3, 'Stack') - 0.1, 0.35); // the two-layer equation is not what the hundred compute

  // line 4 — bend the wire; ReLU between the layers
  tl.tween(shape, 2, { at: voice.on(4, 'bend'), dur: 1.0, ease: ease.move });
  toDom(DOM_RELU, voice.on(4, 'bend') + 0.6, 1.2);
  const bendLbl = ch('bendLbl');
  on(bendLbl, voice.on(4, 'bend') + 0.5);
  off(bendLbl, voice.on(4, 'rectified'));
  const tiles3 = ch('tiles3');
  on(tiles3, voice.on(4, 'Between'), 0.6);
  const reluEq = ch('reluEq');
  on(reluEq, voice.on(4, 'rectified'), 0.6);
  off(tiles3, voice.end(5) + 0.2);

  // line 5 — zeroes out negatives, passes positives: a hinge
  tl.tween(shape, 3, { at: voice.at(5), dur: 0.8, ease: ease.move });
  const zero = ch('zero');
  tl.tween(zero, 1, { at: voice.on(5, 'zeroes'), dur: 1.3, ease: ease.move });
  const pass = ch('pass');
  tl.tween(pass, 1, { at: voice.on(5, 'passes'), dur: 1.4, ease: ease.linear });
  const flatLbl = ch('flatLbl');
  on(flatLbl, voice.on(5, 'flat'));
  const slopeLbl = ch('slopeLbl');
  on(slopeLbl, voice.on(5, 'sloped'));
  const bendRing = ch('bendRing');
  tl.tween(bendRing, 1, { at: voice.on(5, 'single bend'), dur: 0.5, ease: ease.pop });
  off(flatLbl, voice.at(6));
  off(slopeLbl, voice.at(6));
  off(bendRing, voice.at(6));
  off(zero, voice.at(6));
  off(reluEq, voice.at(6) - 0.1);

  // line 6 — shift, scale, add
  toDom(DOM_HINGE, voice.at(6), 0.9);
  const shift = ch('shift');
  tl.tween(shift, 1, { at: voice.on(6, 'shift'), dur: voice.after(6, 'right') - voice.on(6, 'shift'), ease: ease.move });
  const scale = ch('scale');
  tl.tween(scale, 1, { at: voice.on(6, 'scale'), dur: 0.9, ease: ease.move });
  tl.tween(shape, 4, { at: voice.on(6, 'add'), dur: 1.0, ease: ease.move });
  const wShift = ch('wShift');
  on(wShift, voice.on(6, 'shift'));
  const wScale = ch('wScale');
  on(wScale, voice.on(6, 'scale'));
  const wAdd = ch('wAdd');
  on(wAdd, voice.on(6, 'add'));
  const kinkPulse = ch('kinkPulse');
  tl.tween(kinkPulse, 1, { at: voice.on(6, 'Each one'), dur: voice.after(6, 'sum') - voice.on(6, 'Each one'), ease: ease.linear });
  const hingesOut = ch('hingesOut');
  tl.tween(hingesOut, 1, { at: voice.at(7), dur: 0.7, ease: ease.move });
  off(wShift, voice.at(7));
  off(wScale, voice.at(7));
  off(wAdd, voice.at(7));

  // line 7 — a piecewise curve; every kink a unit switching on
  toDom(DOM_SUM, voice.at(7) + 0.2, 1.2);
  const kinkNums = ch('kinkNums');
  tl.tween(kinkNums, 1, { at: voice.on(7, 'Every kink'), dur: 1.0, ease: ease.linear });
  const switches = ch('switches');
  tl.tween(switches, 1, { at: voice.on(7, 'one hidden'), dur: voice.after(7, 'on') - voice.on(7, 'one hidden'), ease: ease.linear });
  const kinkTxt = ch('kinkTxt');
  on(kinkTxt, voice.on(7, 'Every kink'));
  const wireOut = ch('wireOut');
  tl.tween(wireOut, 1, { at: voice.at(8), dur: 0.6, ease: ease.move });
  off(kinkNums, voice.at(8));
  off(switches, voice.at(8));
  off(kinkTxt, voice.at(8));

  // line 8 — a target wave, and a tiny network
  toDom(DOM_NET, voice.at(8) + 0.3, 1.0);
  const target = ch('target');
  tl.tween(target, 1, { at: voice.on(8, 'wavy'), dur: 1.2, ease: ease.draw });
  const net = ch('net');
  on(net, voice.on(8, 'tiny network'), 0.7);
  const nIn = ch('nIn');
  on(nIn, voice.on(8, 'one input'));
  const nHid = ch('nHid');
  tl.tween(nHid, 1, { at: voice.on(8, 'sixteen'), dur: 0.8, ease: ease.linear });
  const nOut = ch('nOut');
  on(nOut, voice.on(8, 'one output'));
  off(net, voice.on(9, 'weights') - 0.2, 0.5);

  // line 9 — random start; gradient descent on the squared error
  const netIn = ch('netIn');
  tl.tween(netIn, 1, { at: voice.on(9, 'weights'), dur: 0.9, ease: ease.draw });
  const whisk = ch('whisk');
  on(whisk, voice.on(9, 'guess'), 0.5);
  const squares = ch('squares');
  tl.tween(squares, 1, { at: voice.on(9, 'squared'), dur: 0.5, ease: ease.move });
  tl.tween(squares, 0, { at: voice.end(9) + 0.5, dur: 0.5, ease: ease.move });
  off(whisk, voice.on(10, 'learn'), 0.4);
  const lossNum = ch('lossNum');
  on(lossNum, voice.on(9, 'random'));
  const randLbl = ch('randLbl');
  on(randLbl, voice.on(9, 'random'));
  off(randLbl, voice.on(10, 'learn'));

  // lines 10–11 — the real run replayed; the loss falls
  const run = ch('run');
  tl.tween(run, 1, { at: voice.on(10, 'learn'), dur: voice.on(11, 'refinement') + 0.4 - voice.on(10, 'learn'), ease: ease.linear });
  const epochLbl = ch('epochLbl');
  on(epochLbl, voice.on(10, 'Watch'));
  const realTag = ch('realTag');
  on(realTag, voice.on(9, 'random')); // from the first frame of the network's output: every frame is the real run
  const realPulse = ch('realPulse');
  tl.tween(realPulse, 1, { at: voice.on(10, 'real output'), dur: 1.2, ease: ease.linear });
  const chart = ch('chart');
  on(chart, voice.on(11, 'loss'), 0.6);
  const early = ch('early');
  tl.tween(early, 1, { at: voice.on(11, 'Most'), dur: 1.4, ease: ease.linear });
  off(chart, voice.at(12) + 0.1);
  off(epochLbl, voice.at(12) + 0.1);
  off(realTag, voice.at(12) + 0.1);
  off(lossNum, voice.at(12) + 0.1);

  // line 12 — a smooth wave of straight pieces
  const smoothLbl = ch('smoothLbl');
  on(smoothLbl, voice.on(12, 'smooth'));
  const piecesLbl = ch('piecesLbl');
  on(piecesLbl, voice.on(12, 'straight'));
  const zoomed = ch('zoomed');
  tl.tween(zoomed, 1, { at: voice.on(12, 'built'), dur: 1.6, ease: ease.move });
  toDom(DOM_ZOOM, voice.on(12, 'built'), 1.6);
  off(smoothLbl, voice.at(13));
  off(piecesLbl, voice.at(13));

  // line 13 — the bends sit where the units switch on; the hinges supply the bends
  toDom(DOM_NET, voice.at(13), 1.1);
  tl.tween(zoomed, 0, { at: voice.at(13), dur: 1.1, ease: ease.move });
  const ticks = ch('ticks');
  tl.tween(ticks, 1, { at: voice.on(13, 'the bends'), dur: voice.after(13, 'switch on') - voice.on(13, 'the bends'), ease: ease.linear });
  const kinkEq = ch('kinkEq');
  on(kinkEq, voice.on(13, 'hidden units'));
  const depth = ch('depth');
  tl.tween(depth, 1, { at: voice.on(13, 'hinges supply'), dur: 0.7, ease: ease.enter });

  return {
    tl, life, dom, xor, xorAng, xorOff, xorMiss, plate, wireIn, tiles, tileLines, qm, shape, eqF1, f2In, eqF2, carry, ruler, mult, fold,
    collapse, carryO, eqComp, stack, squeeze, wirePulse, bendLbl, tiles3, reluEq, zero, pass, flatLbl, slopeLbl, bendRing,
    shift, scale, wShift, wScale, wAdd, kinkPulse, hingesOut, kinkNums, switches, kinkTxt, wireOut, target, net, nIn, nHid,
    nOut, netIn, whisk, squares, lossNum, randLbl, run, epochLbl, realTag, realPulse, chart, early, smoothLbl, piecesLbl,
    zoomed, ticks, kinkEq, depth,
  };
}
const scene = buildScene();

// ── pieces ──
function Tile({ x, y, label, u, glyph, color = AMBER, draw = 1 }: { x: number; y: number; label: string; u: number; glyph: 'line' | 'hinge'; color?: string; draw?: number }) {
  if (u <= 0) return null;
  const w = 120;
  const h = 92;
  const d = glyph === 'line' ? `M${x - 38},${y + 22}L${x + 38},${y - 22}` : `M${x - 40},${y + 18}L${x},${y + 18}L${x + 36},${y - 24}`;
  return (
    <g opacity={u}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={14} fill="#141d30" stroke="#c9dcff" strokeOpacity={0.22} strokeWidth={1.5} />
      {draw > 0 && <path d={d} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${draw} 1`} />}
      <Label x={x} y={y + h / 2 + 32} size={24} color={SOFT} anchor="middle">
        {label}
      </Label>
    </g>
  );
}

function ArrowR({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0) return null;
  return (
    <g opacity={u} stroke={DIM} strokeWidth={3} fill="none" strokeLinecap="round">
      <line x1={x - 14} y1={y} x2={x + 12} y2={y} />
      <path d={`M${x + 4},${y - 8}L${x + 13},${y}L${x + 4},${y + 8}`} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const d = s.get(scene.dom);
  const life = n(scene.life);
  const X = (x: number) => PL.x0 + ((x - d.x0) / (d.x1 - d.x0)) * (PL.x1 - PL.x0);
  const Y = (y: number) => PL.y0 + ((y - d.y0) / (d.y1 - d.y0)) * (PL.y1 - PL.y0);
  const nPts = 161;
  const xsOf = (a: number, b: number) => Array.from({ length: nPts }, (_, i) => a + ((b - a) * i) / (nPts - 1));
  const xs = xsOf(d.x0, d.x1);
  const curve = (f: (x: number) => number, a = d.x0, b = d.x1) => pathOf(xsOf(a, b).map((x) => [X(x), Y(f(x))] as const));

  // the wire: a morph between consecutive shapes
  const sh = n(scene.shape);
  const si = Math.min(SHAPES.length - 2, Math.floor(sh));
  const st = sh - si;
  const coll = n(scene.collapse);
  const wireF = (x: number) => {
    if (sh < 1) return lerp(f1(x), comp(x), smooth(coll));
    return lerp(SHAPES[si](x), SHAPES[si + 1](x), st);
  };
  const wireIn = n(scene.wireIn);
  const wireOut = n(scene.wireOut);
  const wireO = 1 - wireOut;
  const wireSpanB = lerp(d.x0, d.x1, wireIn);
  const wireD = wireIn > 0 && wireO > 0 ? curve(wireF, d.x0, wireSpanB) : '';

  const scaleU = smooth(n(scene.scale));
  const hingesO = (1 - n(scene.hingesOut)) * clamp(n(scene.shift) * 4);
  const shiftU = n(scene.shift);

  // the network replay
  const netIn = n(scene.netIn);
  const ep = epochOf(n(scene.run));
  const zoomed = n(scene.zoomed);
  const netYs = netAt(ep);
  const netD = (() => {
    if (netIn <= 0) return '';
    if (zoomed > 0.001 || n(scene.run) >= 1) {
      return pathOf(NET.exact(d.x0, d.x1).map(([x, y]) => [X(x), Y(y)] as const));
    }
    const m = Math.max(2, Math.round(NS * netIn));
    return pathOf(SX.slice(0, m).map((x, i) => [X(x), Y(netYs[i])] as const));
  })();
  const netVal = (x: number) => {
    const g = clamp(((x + 2) / 4) * (NS - 1), 0, NS - 1);
    const i = Math.min(NS - 2, Math.floor(g));
    return lerp(netYs[i], netYs[i + 1], g - i);
  };
  const lossNow = NET.loss[Math.round(ep)];
  const glint = (life * 14) % 1;

  // the stack of a hundred layers
  const stackU = n(scene.stack);
  const nLayers = stackU <= 0 ? 0 : Math.max(2, Math.round(2 * Math.pow(50, clamp(stackU))));
  const squeeze = smooth(n(scene.squeeze));

  const xorO = n(scene.xor);

  return (
    <g>
      <CastDefs uid={ID} light={0.5 + 0.5 * Math.sin(life * Math.PI * 2 * 1.3)} />
      <clipPath id={`${ID}-clip`}>
        <rect x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} rx={22} />
      </clipPath>

      {/* line 0: the four dots no line can split */}
      {xorO > 0 && (
        <g opacity={xorO} transform={`translate(${lerp(450, 640, xorO)}, ${lerp(300, 300, xorO)}) scale(${lerp(0.4, 1, smooth(xorO))})`}>
          <XorSquare uid={ID} cx={0} cy={-10} size={170} angle={n(scene.xorAng)} offset={n(scene.xorOff)} miss={n(scene.xorMiss)} />
          <Label x={0} y={200} size={32} color={SOFT} anchor="middle">
            {'one straight line can\u2019t split these four'}
          </Label>
        </g>
      )}

      <Plate uid={ID} {...PLATE} o={n(scene.plate)} />
      <g clipPath={`url(#${ID}-clip)`} opacity={n(scene.plate)}>
        {/* zero lines */}
        <g stroke="#c9dcff" strokeOpacity={0.16} strokeWidth={1.5}>
          <line x1={PLATE.x} y1={Y(0)} x2={PLATE.x + PLATE.w} y2={Y(0)} />
          <line x1={X(0)} y1={PLATE.y} x2={X(0)} y2={PLATE.y + PLATE.h} />
        </g>

        {/* line 1: f2 in violet, and the outputs carried across */}
        {n(scene.f2In) > 0 && coll < 1 && (
          <path
            d={curve((x) => lerp(f2(x), comp(x), smooth(coll)))}
            fill="none"
            stroke={VIOLET}
            strokeWidth={4}
            pathLength={1}
            strokeDasharray={`${n(scene.f2In)} 1`}
            opacity={1 - smooth(coll)}
          />
        )}
        {n(scene.carry) > 0 && n(scene.carryO) > 0 &&
          [-1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6].map((x, i) => {
            const u = smooth(stag(n(scene.carry), i, 9, 3));
            const ya = f1(x);
            const yb = comp(x);
            const y = lerp(ya, yb, u);
            return (
              <g key={i} opacity={n(scene.carryO)}>
                {u > 0 && <line x1={X(x)} y1={Y(ya)} x2={X(x)} y2={Y(y)} stroke={SOFT} strokeWidth={1.5} strokeDasharray="4 5" opacity={0.7} />}
                <circle cx={X(x)} cy={Y(y)} r={7} fill="#fff" stroke="#05070d" strokeWidth={1.5} />
              </g>
            );
          })}
        {n(scene.ruler) > 0 && (
          <path d={curve(comp)} fill="none" stroke="#fff" strokeWidth={2} strokeDasharray="10 8" pathLength={1} opacity={0.8 * n(scene.ruler)} />
        )}

        {/* line 5: the negative half, zeroed */}
        {n(scene.zero) > 0 && (
          <g opacity={n(scene.zero) > 0 ? clamp(n(scene.zero) * 5) * (1 - clamp(n(scene.zero) * 1.4 - 0.9)) : 0}>
            <path d={curve((x) => x, d.x0, 0)} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="8 7" opacity={0.8} />
            {[-1.8, -1.5, -1.2, -0.9, -0.6, -0.3].map((x, i) => {
              const u = smooth(stag(n(scene.zero), i, 6, 2));
              return <line key={i} x1={X(x)} y1={Y(x * (1 - u))} x2={X(x)} y2={Y(0)} stroke={TROUBLE} strokeWidth={4} strokeLinecap="round" opacity={1 - u * 0.6} />;
            })}
          </g>
        )}

        {/* line 6: four hinges, shifted, scaled */}
        {hingesO > 0 &&
          HINGES.map((h, i) => {
            const su = smooth(stag(shiftU, i, 4, 1.5));
            const k = lerp(0, h.k, su);
            const c = lerp(1, h.c, smooth(stag(scaleU, i, 4, 2)));
            return <path key={i} d={curve((x) => c * relu(x - k))} fill="none" stroke={h.col} strokeWidth={3.5} opacity={hingesO * 0.95} />;
          })}

        {/* the target wave */}
        <Ghost d={n(scene.target) > 0 ? curve(TARGET, d.x0, lerp(d.x0, d.x1, n(scene.target))) : ''} w={3} o={0.9} />

        {/* whiskers from the target to the random guess, then squares */}
        {n(scene.whisk) > 0 &&
          WHISK_X.map((x, i) => {
            const ya = Y(TARGET(x));
            const yb = Y(netVal(x));
            const len = Math.abs(yb - ya);
            const sq = smooth(n(scene.squares));
            return (
              <g key={i} opacity={n(scene.whisk)}>
                <line x1={X(x)} y1={ya} x2={X(x)} y2={yb} stroke={TROUBLE} strokeWidth={3.5} />
                {sq > 0 && <rect x={X(x)} y={Math.min(ya, yb)} width={len * sq} height={len} fill={TROUBLE} opacity={0.28} stroke={TROUBLE} strokeWidth={1.5} />}
              </g>
            );
          })}

        {/* the wire */}
        {wireD && (
          <>
            {n(scene.wirePulse) > 0 && n(scene.wirePulse) < 1 && <Wire d={wireD} w={5 + 10 * bump(n(scene.wirePulse))} o={0.35 * bump(n(scene.wirePulse))} />}
            <Wire d={wireD} w={6} o={wireO} />
          </>
        )}
        {/* the network's output */}
        {netD && <Wire d={netD} w={zoomed > 0.5 ? 5 : 6} />}

        {/* line 5: a light running up the sloped piece */}
        {n(scene.pass) > 0 && n(scene.pass) < 1 && (
          <circle cx={X(lerp(0, 2, n(scene.pass)))} cy={Y(lerp(0, 2, n(scene.pass)))} r={14} fill={`url(#${ID}-glow)`} opacity={bump(n(scene.pass))} />
        )}

        {/* kinks of the hinge sum: pulses, numbers, switches */}
        {sh >= 3.99 &&
          wireO > 0 &&
          HINGES.map((h, i) => {
            const pu = bump(stag(n(scene.kinkPulse), i, 4, 1));
            const nu = stag(n(scene.kinkNums), i, 4, 1);
            const su = stag(n(scene.switches), i, 4, 1);
            const kx = X(h.k);
            const ky = Y(hingeSum(h.k));
            return (
              <g key={i} opacity={wireO}>
                {pu > 0 && <circle cx={kx} cy={ky} r={10 + 22 * pu} fill={h.col} opacity={0.45 * pu} />}
                {nu > 0 && (
                  <g opacity={nu}>
                    <circle cx={kx} cy={ky} r={9} fill={h.col} stroke="#05070d" strokeWidth={2} />
                    <Label x={kx} y={ky + (hingeSum(h.k + 0.3) > hingeSum(h.k) ? 46 : -26)} size={28} color={h.col} anchor="middle" weight={800}>
                      {i + 1}
                    </Label>
                  </g>
                )}
                {su > 0 && (() => {
                  const up = hingeSum(h.k + 0.3) > hingeSum(h.k);
                  const sy0 = ky + (up ? 62 : -78);
                  return (
                    <g opacity={clamp(su * 3)}>
                      <rect x={kx - 22} y={sy0} width={44} height={22} rx={11} fill={su > 0.5 ? h.col : '#1c2537'} fillOpacity={su > 0.5 ? 0.85 : 1} stroke={h.col} strokeWidth={2} />
                      <circle cx={kx - 11 + 22 * smooth(su * 2 - 0.5)} cy={sy0 + 11} r={8} fill="#fff" />
                    </g>
                  );
                })()}
              </g>
            );
          })}

        {/* line 12: the kinks, seen up close */}
        {zoomed > 0.05 &&
          NET.exact(d.x0, d.x1)
            .slice(1, -1)
            .map(([x, y], i) => <circle key={i} cx={X(x)} cy={Y(y)} r={6} fill={AMBER} stroke="#fff" strokeWidth={2} opacity={smooth(zoomed)} />)}

        {/* line 13: each unit's switch-on point, and the bend above it */}
        {n(scene.ticks) > 0 &&
          NET.bends.map((k, i) => {
            const u = stag(n(scene.ticks), i, NET.bends.length, 2);
            if (u <= 0) return null;
            const y = NET.predict(k);
            return (
              <g key={i} opacity={clamp(u * 2)}>
                <line x1={X(k)} y1={PL.y0 + 6} x2={X(k)} y2={lerp(PL.y0 + 6, Y(y), smooth(u))} stroke={TEAL_LIT} strokeWidth={2} strokeDasharray="5 6" />
                <line x1={X(k)} y1={PL.y0 - 4} x2={X(k)} y2={PL.y0 + 16} stroke={TEAL_LIT} strokeWidth={4} strokeLinecap="round" />
                {u > 0.9 && <Ring x={X(k)} y={Y(y)} r={9} color={TEAL_LIT} w={3} />}
              </g>
            );
          })}

        {/* a glint that runs along whichever wire is up */}
        {(wireD || netD) && (() => {
          const gx = lerp(d.x0, d.x1, glint);
          const gy = netD ? (zoomed > 0.001 || n(scene.run) >= 1 ? NET.predict(gx) : netVal(gx)) : wireF(gx);
          if (!netD && gx > wireSpanB) return null;
          return <circle cx={X(gx)} cy={Y(gy)} r={16} fill={`url(#${ID}-wglow)`} opacity={0.7 * bump(glint) * (netD ? 1 : wireO)} />;
        })()}
      </g>

      {/* labels on the plot */}
      <Label x={X(0.94) + 16} y={Y(0) - 18} size={28} color={AMBER} o={n(scene.bendLbl)}>
        bend the wire
      </Label>
      <Label x={X(-1.05)} y={Y(0) - 22} size={28} color={SOFT} anchor="middle" o={n(scene.flatLbl)}>
        flat piece
      </Label>
      <Label x={X(1.0) + 30} y={Y(1.0) + 14} size={28} color={SOFT} o={n(scene.slopeLbl)}>
        sloped piece
      </Label>
      {n(scene.bendRing) > 0 && (
        <g opacity={clamp(n(scene.bendRing))}>
          <Ring x={X(0)} y={Y(0)} r={18} color={TEAL_LIT} w={4} />
          <Label x={X(0)} y={Y(0) + 52} size={28} color={TEAL_LIT} anchor="middle" weight={700}>
            one bend
          </Label>
        </g>
      )}
      <Label x={X(-1.92)} y={Y(TARGET(-1.92)) - 22} size={28} color={TRUTH} o={n(scene.target) > 0.3 && n(scene.zoomed) < 0.3 ? n(scene.target) : 0}>
        target
      </Label>
      <Label x={X(-1.0)} y={Y(Math.max(...WHISK_X.map(netVal))) - 30} size={26} color={AMBER} anchor="middle" o={n(scene.randLbl)}>
        random start
      </Label>
      <Label x={PL.x1 - 6} y={PL.y1 + 10} size={22} color={DIM} anchor="end" weight={500} o={zoomed > 0.3 ? smooth(zoomed) : 0}>
        zoomed in
      </Label>

      {/* ── right-hand column ── */}
      {/* line 0: layer → layer = ? */}
      <Tile x={COL - 85} y={180} label="layer 1" u={n(scene.tiles)} glyph="line" draw={n(scene.tileLines)} />
      <ArrowR x={COL} y={180} u={n(scene.tiles)} />
      <Tile x={COL + 85} y={180} label="layer 2" u={n(scene.tiles)} glyph="line" color={VIOLET} draw={n(scene.tileLines)} />
      <Label x={COL} y={370} size={96} color={DIM} anchor="middle" weight={800} o={clamp(n(scene.qm))}>
        = ?
      </Label>

      {/* lines 1–3: the two layers, and their composition */}
      <Label x={COL} y={170} size={34} color={AMBER} anchor="middle" font={serif} o={n(scene.eqF1)}>
        {'f\u2081(x) = 0.7x \u2212 0.3'}
      </Label>
      <Label x={COL} y={226} size={34} color={VIOLET} anchor="middle" font={serif} o={n(scene.eqF2)}>
        {'f\u2082(u) = \u22121.4u + 0.5'}
      </Label>
      <Label x={COL} y={300} size={32} color={INK} anchor="middle" font={serif} o={n(scene.mult)}>
        {'0.7 \u00d7 \u22121.4 = \u22120.98'}
      </Label>
      <Label x={COL} y={350} size={32} color={INK} anchor="middle" font={serif} o={n(scene.fold)}>
        {'\u22121.4 \u00d7 \u22120.3 + 0.5 = 0.92'}
      </Label>
      {n(scene.eqComp) > 0 && (
        <g opacity={n(scene.eqComp)}>
          <Label x={COL} y={440} size={36} color={AMBER} anchor="middle" font={serif} weight={700}>
            {'y = \u22120.98x + 0.92'}
          </Label>
          <Label x={COL} y={484} size={26} color={SOFT} anchor="middle" o={1 - clamp(stackU * 4)}>
            two layers = one line
          </Label>
        </g>
      )}

      {/* line 3: a hundred thin layers, squeezed into one */}
      {stackU > 0 && (
        <g opacity={clamp(stackU * 6)}>
          {Array.from({ length: nLayers }, (_, i) => {
            const f = nLayers === 1 ? 0 : i / (nLayers - 1);
            const y = lerp(lerp(140, 300, f), 228, squeeze);
            return (
              <path
                key={i}
                d={`M${COL - 110},${y + 18}L${COL + 50},${y + 18}L${COL + 110},${y - 18}L${COL - 50},${y - 18}Z`}
                fill={i === nLayers - 1 ? '#1d2840' : '#141d30'}
                fillOpacity={0.9}
                stroke={squeeze > 0.95 ? AMBER : '#c9dcff'}
                strokeOpacity={squeeze > 0.95 ? 1 : 0.35}
                strokeWidth={squeeze > 0.95 ? 3 : 1}
              />
            );
          })}
          <Label x={COL} y={232} size={22} color={AMBER} anchor="middle" o={squeeze > 0.95 ? 1 : 0} weight={700}>
            1 line
          </Label>
          <Label x={COL} y={372} size={44} color={INK} anchor="middle" weight={800}>
            {squeeze > 0.5 ? '100 layers = 1 line' : `${nLayers} layers`}
          </Label>
        </g>
      )}

      {/* line 4–5: layer → hinge → layer; ReLU */}
      {n(scene.tiles3) > 0 && (
        <g>
          <Tile x={COL - 125} y={180} label="layer" u={n(scene.tiles3)} glyph="line" />
          <ArrowR x={COL - 62} y={180} u={n(scene.tiles3)} />
          <Tile x={COL} y={180} label="hinge" u={n(scene.tiles3)} glyph="hinge" color={TEAL_LIT} />
          <ArrowR x={COL + 62} y={180} u={n(scene.tiles3)} />
          <Tile x={COL + 125} y={180} label="layer" u={n(scene.tiles3)} glyph="line" />
        </g>
      )}
      {n(scene.reluEq) > 0 && (
        <g opacity={n(scene.reluEq)}>
          <Label x={COL} y={350} size={52} color={TEAL_LIT} anchor="middle" font={serif} weight={700}>
            max(0, z)
          </Label>
          <Label x={COL} y={404} size={32} color={SOFT} anchor="middle">
            ReLU
          </Label>
        </g>
      )}

      {/* line 6: shift, scale, add */}
      <Label x={COL} y={200} size={44} color={INK} anchor="middle" weight={800} o={n(scene.wShift)}>
        shift
      </Label>
      <Label x={COL} y={270} size={44} color={INK} anchor="middle" weight={800} o={n(scene.wScale)}>
        scale
      </Label>
      <Label x={COL} y={340} size={44} color={AMBER} anchor="middle" weight={800} o={n(scene.wAdd)}>
        add
      </Label>

      {/* line 7 */}
      {n(scene.kinkTxt) > 0 && (
        <g opacity={n(scene.kinkTxt)}>
          <Label x={COL} y={240} size={36} color={INK} anchor="middle" weight={700}>
            each kink =
          </Label>
          <Label x={COL} y={290} size={36} color={INK} anchor="middle" weight={700}>
            one unit switching on
          </Label>
        </g>
      )}

      {/* line 8: one input, sixteen hinges, one output */}
      {n(scene.net) > 0 && (() => {
        const xi = COL - 140;
        const xh = COL;
        const xo = COL + 140;
        const yc = 270;
        const hy = (j: number) => yc - 178 + (356 * j) / (H - 1);
        const hu = n(scene.nHid);
        return (
          <g opacity={n(scene.net)}>
            {Array.from({ length: H }, (_, j) => {
              const u = stag(hu, j, H, 4);
              return (
                <g key={j} opacity={0.25 + 0.75 * u}>
                  <line x1={xi} y1={yc} x2={xh - 11} y2={hy(j)} stroke={SOFT} strokeOpacity={0.35} strokeWidth={1.2} />
                  <line x1={xh + 11} y1={hy(j)} x2={xo} y2={yc} stroke={SOFT} strokeOpacity={0.35} strokeWidth={1.2} />
                  <circle cx={xh} cy={hy(j)} r={10} fill="#141d30" stroke={TEAL_LIT} strokeWidth={1.5} />
                  <path d={`M${xh - 6},${hy(j) + 3}L${xh},${hy(j) + 3}L${xh + 5},${hy(j) - 4}`} fill="none" stroke={TEAL_LIT} strokeWidth={2} />
                </g>
              );
            })}
            <circle cx={xi} cy={yc} r={16} fill={BLUE_LIT} opacity={0.3 + 0.7 * n(scene.nIn)} />
            <circle cx={xo} cy={yc} r={16} fill={AMBER} opacity={0.3 + 0.7 * n(scene.nOut)} />
            <Label x={xi} y={yc + 48} size={24} color={SOFT} anchor="middle" o={n(scene.nIn)}>
              1 input
            </Label>
            <Label x={xh} y={yc + 214} size={26} color={TEAL_LIT} anchor="middle" weight={700} o={clamp(hu * 2)}>
              16 hinges
            </Label>
            <Label x={xo} y={yc + 48} size={24} color={SOFT} anchor="middle" o={n(scene.nOut)}>
              1 output
            </Label>
          </g>
        );
      })()}

      {/* lines 9–11: the loss, the epoch, the chart */}
      {n(scene.lossNum) > 0 && (
        <g opacity={n(scene.lossNum)}>
          <Label x={COL} y={110} size={26} color={SOFT} anchor="middle">
            loss
          </Label>
          <Label x={COL} y={188} size={80} color={lossNow < 0.05 ? GREEN_LIT : TROUBLE} anchor="middle" weight={800}>
            {fmtLoss(lossNow)}
          </Label>
        </g>
      )}
      {n(scene.epochLbl) > 0 && (
        <g opacity={n(scene.epochLbl)}>
          <Label x={COL - 20} y={240} size={30} color={INK} anchor="end" weight={700}>
            {`epoch ${Math.round(ep)}`}
          </Label>
        </g>
      )}
      {n(scene.realTag) > 0 && (
        <g opacity={n(scene.realTag)}>
          <rect x={COL + 2} y={214} width={128} height={36} rx={18} fill={TEAL_LIT} fillOpacity={0.15 + 0.35 * bump(n(scene.realPulse))} stroke={TEAL_LIT} strokeWidth={2} />
          <Label x={COL + 66} y={240} size={22} color={TEAL_LIT} anchor="middle" weight={700}>
            real run
          </Label>
        </g>
      )}
      {n(scene.chart) > 0 && (() => {
        const cx0 = COL - 160;
        const cx1 = COL + 160;
        const cy0 = 470;
        const cy1 = 290;
        const ex = (e: number) => cx0 + (e / EPOCHS) * (cx1 - cx0);
        const ly = (l: number) => cy0 + (l / 1.1) * (cy1 - cy0);
        const upto = Math.round(ep);
        const pts: (readonly [number, number])[] = [];
        for (let e = 0; e <= upto; e += e < 200 ? 2 : 20) pts.push([ex(e), ly(NET.loss[e])]);
        pts.push([ex(upto), ly(NET.loss[upto])]);
        const eu = n(scene.early);
        return (
          <g opacity={n(scene.chart)}>
            <line x1={cx0} y1={cy0} x2={cx1} y2={cy0} stroke={DIM} strokeWidth={2} />
            <line x1={cx0} y1={cy0} x2={cx0} y2={cy1 - 10} stroke={DIM} strokeWidth={2} />
            {eu > 0 && <rect x={cx0} y={cy1 - 10} width={ex(400) - cx0} height={cy0 - cy1 + 10} fill={GREEN_LIT} opacity={0.14 * bump(eu) + 0.06 * clamp(eu * 2)} />}
            <path d={pathOf(pts)} fill="none" stroke={TROUBLE} strokeWidth={4} strokeLinejoin="round" />
            <circle cx={ex(upto)} cy={ly(NET.loss[upto])} r={7} fill="#fff" />
            <Label x={cx0 + 10} y={ly(LOSS0) + 6} size={22} color={SOFT}>
              {LOSS0.toFixed(3)}
            </Label>
            <Label x={cx1} y={ly(LOSS_END) - 16} size={22} color={GREEN_LIT} anchor="end" o={upto >= EPOCHS ? 1 : 0}>
              {LOSS_END.toFixed(4)}
            </Label>
            <Label x={cx0 + (ex(400) - cx0) / 2 + 30} y={cy0 + 30} size={22} color={GREEN_LIT} anchor="middle" o={clamp(eu * 2)}>
              early
            </Label>
            <Label x={cx1} y={cy0 + 30} size={22} color={DIM} anchor="end">
              epochs
            </Label>
          </g>
        );
      })()}

      {/* line 12 */}
      <Label x={COL} y={250} size={40} color={INK} anchor="middle" weight={700} o={n(scene.smoothLbl)}>
        a smooth wave
      </Label>
      <Label x={COL} y={310} size={34} color={AMBER} anchor="middle" weight={700} o={n(scene.piecesLbl)}>
        made of straight pieces
      </Label>

      {/* line 13 */}
      <Label x={COL} y={240} size={36} color={TEAL_LIT} anchor="middle" font={serif} o={n(scene.kinkEq)}>
        {'kink at x = \u2212b / w'}
      </Label>
      {n(scene.depth) > 0 && (
        <g opacity={n(scene.depth)}>
          <Label x={COL} y={400} size={56} color={INK} anchor="middle" weight={800}>
            hinges supply
          </Label>
          <Label x={COL} y={466} size={56} color={AMBER} anchor="middle" weight={800}>
            bends
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

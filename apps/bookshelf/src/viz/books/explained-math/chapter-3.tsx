// The Math, chapter 3: an 8×8 image of numbers with an edge down the middle; the amber window slides over it, a lens
// shows the nine products being added into one pixel of a 6×6 output, the average blurs the edge into a ramp, the
// Sobel weights find it, and one window becomes many.
import { interpolateRgb } from 'd3';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  BigNumber,
  DIM,
  INK,
  Label,
  NIGHT,
  Pool,
  SKY,
  SKY_HI,
  VIOLET,
  WindowFrame,
  clamp,
  lerp,
  smooth,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-math-3';

// ───────────────────────── geometry and data ─────────────────────────

const C = 46; // image cell
const IX = 60;
const IY = 100;
const LC = 90; // lens cell
const LX = 480;
const LY = 96;
const LCX = LX + LC * 1.5;
const OC = 50; // output cell
const OX = 880;
const OY = 138;
const SUM: [number, number] = [LCX, 424];

// the first look: a soft made-up picture, then the edge
const rand = mulberry32(11);
const START: number[] = [];
for (let r = 0; r < 8; r++)
  for (let c = 0; c < 8; c++) {
    const v = 0.5 + 0.35 * Math.sin(c * 0.9 + r * 0.5) * Math.cos(r * 0.7 - c * 0.3) + (rand() - 0.5) * 0.3;
    START.push(Math.round(clamp(v, 0.05, 0.95) * 10) / 10);
  }
const FINAL = (c: number) => (c < 4 ? 0.9 : 0.1);
const SOBEL = [
  [1, 0, -1],
  [2, 0, -2],
  [1, 0, -1],
];
const SOBEL_TXT = ['1', '0', '−1', '2', '0', '−2', '1', '0', '−1'];
const BLUR_ROW = [0, 1, 2, 3, 4, 5].map((c) => (FINAL(c) + FINAL(c + 1) + FINAL(c + 2)) / 3);
const SOBEL_ROW = [0, 1, 2, 3, 4, 5].map((c) => (FINAL(c) - FINAL(c + 2)) * 4);

const fmt = (v: number) => {
  const s = (Math.round(v * 100) / 100).toFixed(2);
  return s.replace(/0$/, '').replace(/\.0$/, '').replace(/\.$/, '');
};
const fmtP = (v: number) => (Math.abs(v - 0.1) < 1e-9 ? '0.1' : Math.abs(v - 0.1 / 9) < 1e-9 ? '0.011' : fmt(v));

const grey = (v: number) => {
  const g = Math.round(14 + clamp(v) * 226);
  return `rgb(${g},${g},${g + 4})`;
};
const ink = (v: number) => (v > 0.5 ? '#0b1220' : '#e2e8f0');

// ───────────────────────── the small windows of the end ─────────────────────────

type Tile = { w: number[]; cx: number; cy: number; group: number };
const TILE = 70;
const GROUP_X = [300, 640, 980];
const GROUP_Y = 250;
/** the real Sobel window lands here and stays, the middle edge-finder */
const HOME = { x: GROUP_X[0], y: GROUP_Y };
// the Sobel output, shrunk under the edge-finders
const MAP_C = 19;
const MAP_X = HOME.x - 3 * MAP_C;
const MAP_Y = 382;
const TILES: Tile[] = (() => {
  const out: Tile[] = [];
  const rnd = mulberry32(5);
  const groups = GROUP_X;
  for (let g = 0; g < 3; g++) {
    for (let i = 0; i < 9; i++) {
      const w: number[] = [];
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 3; c++) {
          let v = 0;
          if (g === 0) {
            const a = (i * 40 * Math.PI) / 180;
            v = -(Math.cos(a) * (c - 1) + Math.sin(a) * (r - 1));
          } else if (g === 1) {
            const fx = 1.2 + rnd() * 2;
            const fy = rnd() * 3;
            v = Math.sin(fx * c + fy * r + rnd() * 6);
          } else {
            const cr = 1 + (i % 3) * 0.35 - 0.35;
            const cc = 1 + Math.floor(i / 3) * 0.35 - 0.35;
            v = 2 * Math.exp(-((r - cr) ** 2 + (c - cc) ** 2) / 0.7) - 0.8;
            if (i % 2) v = -v;
          }
          w.push(clamp(v, -1, 1));
        }
      const real = g === 0 && i === 4 ? SOBEL.flat().map((v) => v / 2) : w;
      out.push({ w: real, cx: groups[g] + ((i % 3) - 1) * (TILE + 12), cy: GROUP_Y + (Math.floor(i / 3) - 1) * (TILE + 12), group: g });
    }
  }
  return out;
})();
const negC = interpolateRgb('#0b1220', '#3b4658');
const posC = interpolateRgb('#3b4658', '#fcd34d');
const tileColor = (v: number) => (v < 0 ? negC(1 + v) : posC(v));

// ───────────────────────── when things happen ─────────────────────────

const RACE_A = voice.on(7, 'Thirty-six');
const STEP_A = 0.065;
const RACE_B = voice.on(9, 'sees');
const STEP_B = 0.03;
const CLEAR = voice.on(8, 'swap');

type Stop = { r: number; c: number; at: number };
/** output pixels written one at a time, before the races */
const BLUR_STOPS: Stop[] = [
  { r: 0, c: 0, at: voice.on(3, 'output') + 0.6 },
  { r: 0, c: 1, at: voice.on(4, 'pixel') + 0.6 },
  { r: 0, c: 2, at: voice.on(5, 'between') + 0.6 },
  { r: 0, c: 5, at: voice.on(6, 'too') + 0.6 },
];
const SOBEL_STOPS: Stop[] = [
  { r: 0, c: 0, at: voice.on(9, 'agree') + 0.55 },
  { r: 0, c: 2, at: voice.on(9, 'differ') + 0.55 },
];
const BLUR_AT: number[] = Array.from({ length: 36 }, (_, i) => RACE_A + (i + 0.6) * STEP_A);
BLUR_STOPS.forEach((s) => (BLUR_AT[s.r * 6 + s.c] = s.at));
const SOBEL_AT: number[] = Array.from({ length: 36 }, (_, i) => RACE_B + (i + 0.6) * STEP_B);
SOBEL_STOPS.forEach((s) => (SOBEL_AT[s.r * 6 + s.c] = s.at));

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const fade = (name: string, on: number, off: number | null, dIn = 0.45, dOut = 0.4) => {
    const ch = tl.channel(name, 0);
    tl.tween(ch, 1, { at: on, dur: dIn, ease: ease.enter });
    if (off != null) tl.tween(ch, 0, { at: off, dur: dOut, ease: ease.move });
    return ch;
  };
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // the image
  const build = tl.channel('build', 0);
  tl.tween(build, 1, { at: 0, dur: voice.after(0, 'numbers'), ease: ease.linear });
  const left = tl.channel('left', 0);
  tl.tween(left, 1, { at: voice.on(1, 'half bright'), dur: 0.8, ease: ease.move });
  const right = tl.channel('right', 0);
  tl.tween(right, 1, { at: voice.on(1, 'half dark'), dur: 0.8, ease: ease.move });
  const gridLbl = fade('gridLbl', voice.on(0, 'grid'), voice.end(0) + 0.2);
  const ruler = fade('ruler', voice.on(0, 'brightness') - 0.1, voice.end(1) + 0.2);
  const zeroLbl = fade('zeroLbl', voice.on(0, '0'), voice.end(1) + 0.2);
  const oneLbl = fade('oneLbl', voice.on(0, '1'), voice.end(1) + 0.2);
  const halfL = fade('halfL', voice.on(1, 'half bright'), voice.at(8));
  const halfR = fade('halfR', voice.on(1, 'half dark'), voice.at(8));
  const scanOut = tl.channel('scanOut', 0);
  tl.tween(scanOut, 1, { at: voice.on(1, 'half bright') - 0.1, dur: 0.5, ease: ease.move });
  const edge = tl.channel('edge', 0);
  tl.tween(edge, 1, { at: voice.on(1, 'edge'), dur: 0.9, ease: ease.draw });
  const edgeLbl = fade('edgeLbl', voice.on(1, 'edge'), voice.end(2) + 0.2);
  const NET = voice.at(10) - 0.3; // the window becomes many
  const example = fade('example', voice.on(1, 'This'), NET, 0.5, 0.5);
  const imageOut = tl.channel('imageOut', 0);
  tl.tween(imageOut, 1, { at: NET, dur: 0.7, ease: ease.move });

  // the lens: the kernel, big; 1 = shrunk onto the window on the image
  const lens = fade('lens', voice.on(2, 'kernel'), null, 0.6);
  const lensAt = tl.channel('lensAt', 0);
  tl.tween(lensAt, 1, { at: voice.on(3, 'Lay'), dur: 0.85, ease: ease.move });
  tl.tween(lensAt, 0, { at: voice.on(3, 'multiply'), dur: 0.85, ease: ease.move });
  tl.tween(lensAt, 1, { at: RACE_A - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(lensAt, 0, { at: voice.on(8, 'machine') - 0.3, dur: 0.8, ease: ease.move });
  const kernelLbl = fade('kernelLbl', voice.on(2, 'kernel'), RACE_A - 0.1);
  tl.tween(kernelLbl, 1, { at: voice.on(8, 'machine'), dur: 0.45, ease: ease.enter });
  tl.tween(kernelLbl, 0, { at: NET, dur: 0.4, ease: ease.move });
  const grid3 = tl.channel('grid3', 0);
  tl.tween(grid3, 1, { at: voice.on(2, 'three'), dur: 0.8, ease: ease.draw });
  const weights = tl.channel('weights', 0);
  tl.tween(weights, 1, { at: voice.on(2, 'ninth') - 0.15, dur: 0.45, ease: ease.enter });
  tl.tween(weights, 0, { at: voice.on(3, 'Lay'), dur: 0.3, ease: ease.move });
  tl.tween(weights, 1, { at: voice.on(8, 'machine') - 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(weights, 0, { at: NET, dur: 0.4, ease: ease.move });
  const avgLbl = fade('avgLbl', voice.on(2, 'average'), voice.on(3, 'Lay'), 0.4, 0.3);
  const pix = tl.channel('pix', 0); // the lens shows the pixels under the window
  tl.tween(pix, 1, { at: voice.on(3, 'Lay') + 0.5, dur: 0.5, ease: ease.move });

  // pairs, products, the gathering into a sum, and its delivery to the output
  const pair = tl.channel('pair', 0);
  const prod = tl.channel('prod', 0);
  const gather = tl.channel('gather', 0);
  const deliver = tl.channel('deliver', 0);
  const stopOn = (pAt: number, prAt: number, gAt: number, dAt: number) => {
    tl.tween(pair, 1, { at: pAt, dur: 0.4, ease: ease.enter });
    tl.tween(prod, 1, { at: prAt, dur: 0.45, ease: ease.enter });
    tl.tween(gather, 1, { at: gAt, dur: 0.75, ease: ease.linear });
    tl.tween(deliver, 1, { at: dAt, dur: 0.6, ease: ease.move });
  };
  const stopOff = (at: number) => {
    tl.tween(pair, 0, { at, dur: 0.25, ease: ease.move });
    tl.tween(prod, 0, { at, dur: 0.25, ease: ease.move });
    tl.set(gather, 0, at + 0.25);
    tl.set(deliver, 0, at + 0.25);
  };
  stopOn(voice.on(3, 'multiply') + 0.4, voice.on(3, 'pair'), voice.on(3, 'add'), BLUR_STOPS[0].at - 0.6);
  stopOff(voice.on(4, 'move'));
  stopOn(voice.on(4, 'move') + 0.5, voice.on(4, 'Each'), voice.on(4, 'stop'), BLUR_STOPS[1].at - 0.6);
  stopOff(voice.on(5, 'straddles'));
  stopOn(voice.on(5, 'straddles') + 0.7, voice.on(5, 'bright'), voice.on(5, 'and'), BLUR_STOPS[2].at - 0.6);
  stopOff(voice.on(6, 'Deep'));
  stopOn(voice.on(6, 'Deep') + 0.9, voice.on(6, 'tiny'), voice.on(6, 'so'), BLUR_STOPS[3].at - 0.6);
  stopOff(RACE_A - 0.1);
  const hlL = fade('hlL', voice.on(5, 'bright'), voice.end(5) + 0.1, 0.4, 0.3);
  const hlR = fade('hlR', voice.on(5, 'dark'), voice.end(5) + 0.1, 0.4, 0.3);

  // where the window stands
  const win = tl.channel('win', { r: 0, c: 0 });
  tl.tween(win, { r: 0, c: 1 }, { at: voice.on(4, 'move'), dur: 0.5, ease: ease.move });
  tl.tween(win, { r: 0, c: 2 }, { at: voice.on(5, 'straddles'), dur: 0.6, ease: ease.move });
  tl.tween(win, { r: 0, c: 5 }, { at: voice.on(6, 'Deep'), dur: 0.9, ease: ease.move });
  const raceA = tl.channel('raceA', 0);
  tl.tween(raceA, 36, { at: RACE_A, dur: 36 * STEP_A, ease: ease.linear });
  tl.set(win, { r: 5, c: 5 }, RACE_A + 36 * STEP_A);
  tl.tween(win, { r: 0, c: 0 }, { at: voice.at(8), dur: 0.7, ease: ease.move });
  tl.tween(win, { r: 0, c: 2 }, { at: voice.on(9, 'loud'), dur: 0.5, ease: ease.move });
  const raceB = tl.channel('raceB', 0);
  tl.tween(raceB, 36, { at: RACE_B, dur: 36 * STEP_B, ease: ease.linear });
  tl.set(win, { r: 5, c: 5 }, RACE_B + 36 * STEP_B);

  // labels around the output
  const outFrame = fade('outFrame', BLUR_STOPS[0].at - 0.35, CLEAR, 0.4, 0.5);
  const sizeLbl = fade('sizeLbl', voice.on(4, 'smaller'), RACE_A - 0.1);
  const stopsLbl = fade('stopsLbl', RACE_A, CLEAR);
  const count = fade('count', RACE_A, voice.on(7, 'Averaging') - 0.2, 0.3, 0.35);
  const blurLbl = fade('blurLbl', voice.on(7, 'blur'), CLEAR);
  const ramp = fade('ramp', voice.on(7, 'Averaging'), voice.end(7) + 0.4, 0.6, 0.5);
  const rampDraw = tl.channel('rampDraw', 0);
  tl.tween(rampDraw, 1, { at: voice.on(7, 'smears'), dur: 1.4, ease: ease.draw });
  // the swap
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: CLEAR, dur: 1.1, ease: ease.linear });
  const diffLbl = fade('diffLbl', voice.on(8, 'different'), voice.end(8) + 0.2);
  const corrLbl = fade('corrLbl', voice.on(8, 'flip') - 0.1, voice.end(8) + 0.2);
  const sobelLbl = fade('sobelLbl', voice.on(9, 'Sobel'), NET);
  const signs = fade('signs', voice.on(9, 'subtracts'), voice.on(9, 'loud'));
  const outFrame2 = fade('outFrame2', SOBEL_STOPS[0].at - 0.35, null, 0.4);
  // the edge map follows its window down under the edge-finders
  const mapMove = tl.channel('mapMove', 0);
  tl.tween(mapMove, 1, { at: NET, dur: 1.0, ease: ease.move });
  const flat = fade('flat', voice.on(9, 'silent'), NET);
  const loud = fade('loud', voice.on(9, 'differ'), NET);
  const seesLbl = fade('seesLbl', voice.on(9, 'sees'), NET);
  // one window becomes many
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: NET, dur: 0.9, ease: ease.move });
  const spread = tl.channel('spread', 0);
  tl.tween(spread, 1, { at: voice.on(10, 'thousands') - 0.3, dur: 1.4, ease: ease.linear });
  const learnLbl = fade('learnLbl', voice.on(10, 'gradient') - 0.1, null);
  const mapLbl = fade('mapLbl', voice.on(10, 'edge-finders'), null);
  const g0 = fade('g0', voice.on(10, 'edge-finders'), null);
  const g1 = fade('g1', voice.on(10, 'texture-finders'), null);
  const g2 = fade('g2', voice.on(10, 'eye-finders'), null);
  const madeUp = fade('madeUp', voice.on(10, 'thousands'), null);
  const w1 = fade('w1', voice.on(10, 'slides'), null, 0.4);
  const w2 = fade('w2', voice.on(10, 'multiplies'), null, 0.4);
  const w3 = fade('w3', voice.on(10, 'adds'), null, 0.4);

  return {
    tl, life, build, left, right, gridLbl, ruler, zeroLbl, oneLbl, halfL, halfR, scanOut, edge, edgeLbl, example, imageOut, lens, lensAt, kernelLbl, grid3,
    weights, avgLbl, pix, pair, prod, gather, deliver, hlL, hlR, win, raceA, raceB, outFrame, sizeLbl, stopsLbl, count,
    blurLbl, ramp, rampDraw, flip, diffLbl, corrLbl, sobelLbl, signs, outFrame2, mapMove, mapLbl, flat, loud, seesLbl, shrink, spread, learnLbl, g0,
    g1, g2, madeUp, w1, w2, w3,
  };
}
const scene = buildScene();

// ───────────────────────── render ─────────────────────────

/** the window's position at a stop index during a race */
function racePos(race: number): { r: number; c: number } {
  const i = Math.min(35, Math.floor(race));
  const f = race - i;
  const j = Math.min(35, i + 1);
  const u = i >= 35 ? 0 : smooth(clamp((f - 0.55) / 0.45));
  return { r: lerp(Math.floor(i / 6), Math.floor(j / 6), u), c: lerp(i % 6, j % 6, u) };
}

export function Render({ s }: { s: SceneState }) {
  const t = s.t;
  const life = s.get(scene.life);
  const build = s.get(scene.build);
  const left = s.get(scene.left);
  const right = s.get(scene.right);
  const imageO = 1 - s.get(scene.imageOut);
  const scanOut = s.get(scene.scanOut);
  const scanPos = (life * 1.6) % 9.5 - 0.7;

  const raceA = s.get(scene.raceA);
  const raceB = s.get(scene.raceB);
  const win = raceA > 0 && raceA < 36 ? racePos(raceA) : raceB > 0 && raceB < 36 ? racePos(raceB) : s.get(scene.win);
  const wc = Math.round(win.c);
  const wx = IX + win.c * C;
  const wy = IY + win.r * C;

  const lensO = s.get(scene.lens);
  const lensAt = s.get(scene.lensAt);
  const shrink = s.get(scene.shrink);
  const spread = s.get(scene.spread);
  // the lens rectangle: big beside the image, or shrunk onto the window, or a tile at the end
  let lx = lerp(LX, wx, lensAt);
  let ly = lerp(LY, wy, lensAt);
  let lc = lerp(LC, C, lensAt);
  if (shrink > 0) {
    lx = lerp(lx, HOME.x - TILE / 2, shrink);
    ly = lerp(ly, HOME.y - TILE / 2, shrink);
    lc = lerp(lc, TILE / 3, shrink);
  }
  const pixO = s.get(scene.pix);
  const pairO = s.get(scene.pair);
  const prodO = s.get(scene.prod);
  const gather = s.get(scene.gather);
  const deliver = s.get(scene.deliver);
  const flip = s.get(scene.flip);
  const weightsO = s.get(scene.weights);

  const cellVals = [0, 1, 2].map((k) => FINAL(wc + k));
  const products = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => cellVals[i % 3] / 9);
  const arrive = (i: number) => clamp(gather * 1.9 - i * 0.1);
  let sum = 0;
  let arrived = 0;
  products.forEach((p, i) => {
    if (arrive(i) >= 1) {
      sum += p;
      arrived++;
    }
  });
  const nb = cellVals.filter((v) => v > 0.5).length;
  const sumName = nb === 3 ? '9 × 0.1' : nb === 0 ? '9 × 0.011' : `${nb * 3} × 0.1 + ${(3 - nb) * 3} × 0.011`;
  const outIndex = Math.round(win.r) * 6 + wc;
  const outCellX = OX + (outIndex % 6) * OC + OC / 2;
  const outCellY = OY + Math.floor(outIndex / 6) * OC + OC / 2;

  const blurPhase = t < CLEAR + 0.6;
  const clearO = blurPhase ? 1 - clamp((t - CLEAR) / 0.5) : 1;
  const outO = blurPhase ? s.get(scene.outFrame) : s.get(scene.outFrame2);
  const outlineO = blurPhase ? s.get(scene.sizeLbl) + s.get(scene.stopsLbl) * clearO : 1;
  const tilesO = shrink;
  const mm = s.get(scene.mapMove);

  // sweeping light on the image
  const sweep = (life * 0.12) % 1.6;

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-hot`}>
          <stop offset="0%" stopColor="#ffffff" stopOpacity={1} />
          <stop offset="60%" stopColor={SKY_HI} stopOpacity={0.9} />
          <stop offset="100%" stopColor={SKY} stopOpacity={0.8} />
        </radialGradient>
        <linearGradient id={`${ID}-ruler`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={grey(0)} />
          <stop offset="100%" stopColor={grey(1)} />
        </linearGradient>
        <linearGradient id={`${ID}-sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset={`${Math.max(0, sweep - 0.3) * 100}%`} stopColor="#ffffff" stopOpacity={0} />
          <stop offset={`${clamp(sweep - 0.15) * 100}%`} stopColor="#ffffff" stopOpacity={0.07} />
          <stop offset={`${clamp(sweep) * 100}%`} stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <Pool x={244} y={284} r={420} color={SKY} id={`${ID}-pool`} opacity={imageO} />

      {/* the image */}
      {imageO > 0 && (
        <g opacity={imageO}>
          <rect x={IX - 8} y={IY - 8} width={C * 8 + 16} height={C * 8 + 16} rx={10} fill={NIGHT} stroke={DIM} strokeOpacity={0.25} />
          {START.map((v0, i) => {
            const r = Math.floor(i / 8);
            const c = i % 8;
            const appear = clamp(build * 15.5 - (r + c) * 1);
            if (appear <= 0) return null;
            const v = lerp(v0, FINAL(c), c < 4 ? left : right);
            const shown = Math.round(v * 10) / 10;
            const front = clamp(1 - Math.abs(build * 15.5 - (r + c) - 1.2) / 1.6) * (build < 1 ? 1 : 0);
            const scan = clamp(1 - Math.abs(r - scanPos) * 1.3) * clamp(build * 15.5 - 15) * (1 - scanOut);
            const numO = Math.max(clamp((front - 0.35) * 5), clamp((scan - 0.3) * 4));
            return (
              <g key={i} opacity={appear}>
                <rect x={IX + c * C + 1} y={IY + r * C + 1} width={C - 2} height={C - 2} rx={4} fill={grey(v)} />
                {numO > 0.02 && (
                  <text x={IX + c * C + C / 2} y={IY + r * C + C / 2 + 1} fontSize={20} fontFamily="system-ui, sans-serif" fontWeight={600} fill={ink(v)} textAnchor="middle" dominantBaseline="middle" opacity={numO}>
                    {shown.toFixed(1)}
                  </text>
                )}
              </g>
            );
          })}
          <rect x={IX} y={IY} width={C * 8} height={C * 8} fill={`url(#${ID}-sheen)`} pointerEvents="none" />
          <Label x={IX + 2 * C} y={IY + 4 * C} size={44} weight={700} color="#0b1220" halo={false} opacity={s.get(scene.halfL) * (1 - pixO * 0)}>
            0.9
          </Label>
          <Label x={IX + 6 * C} y={IY + 4 * C} size={44} weight={700} color={INK} opacity={s.get(scene.halfR)}>
            0.1
          </Label>
          {/* the edge */}
          {s.get(scene.edge) > 0 && (
            <g>
              <line x1={IX + 4 * C} y1={IY - 12} x2={IX + 4 * C} y2={IY - 12 + (C * 8 + 24) * s.get(scene.edge)} stroke={SKY} strokeWidth={14} strokeOpacity={0.2} strokeLinecap="round" />
              <line x1={IX + 4 * C} y1={IY - 12} x2={IX + 4 * C} y2={IY - 12 + (C * 8 + 24) * s.get(scene.edge)} stroke={SKY_HI} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
          {/* the window on the image */}
          <WindowFrame x={wx} y={wy} cell={C} width={5} opacity={pixO * (1 - shrink)} />
        </g>
      )}
      <Label x={IX + 4 * C} y={66} size={32} opacity={s.get(scene.gridLbl)}>
        grid of numbers
      </Label>
      <Label x={IX + 4 * C} y={66} size={32} color={SKY_HI} opacity={s.get(scene.edgeLbl) * imageO}>
        an edge
      </Label>
      <Label x={IX + 4 * C} y={500} size={24} color={DIM} opacity={s.get(scene.example) * imageO}>
        an example image
      </Label>

      {/* the brightness ruler */}
      {s.get(scene.ruler) > 0 && (
        <g opacity={s.get(scene.ruler)}>
          <rect x={IX + 8 * C + 22} y={IY} width={18} height={C * 8} rx={6} fill={`url(#${ID}-ruler)`} stroke={DIM} strokeOpacity={0.4} />
          <Label x={IX + 8 * C + 52} y={IY + 10} size={26} anchor="start" opacity={s.get(scene.oneLbl)}>
            1 = white
          </Label>
          <Label x={IX + 8 * C + 52} y={IY + C * 8 - 10} size={26} anchor="start" opacity={s.get(scene.zeroLbl)}>
            0 = black
          </Label>
        </g>
      )}

      {/* the lens: the window, magnified */}
      {lensO > 0 && tilesO < 1 && (
        <g opacity={lensO * (1 - clamp((spread - 0.3) * 4))}>
          {/* rays from the window up to the lens */}
          {pixO > 0 && lensAt < 0.95 && shrink === 0 && (
            <g opacity={(1 - lensAt) * 0.45 * imageO}>
              <line x1={wx + 3 * C} y1={wy} x2={lx} y2={ly} stroke={AMBER} strokeWidth={2} />
              <line x1={wx + 3 * C} y1={wy + 3 * C} x2={lx} y2={ly + 3 * lc} stroke={AMBER} strokeWidth={2} />
            </g>
          )}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
            const r = Math.floor(i / 3);
            const c = i % 3;
            const x = lx + c * lc;
            const y = ly + r * lc;
            const v = cellVals[c];
            // the swap: each cell flips like a card, one after another
            const fl = clamp(flip * 1.8 - i * 0.09);
            const sx = Math.abs(Math.cos(fl * Math.PI));
            const sobelNow = fl >= 0.5;
            const tileV = SOBEL[r][c] / 2;
            const fill = shrink > 0 ? interpolateRgb(pixO > 0 ? grey(v) : '#2a1d08', tileColor(tileV))(shrink) : pixO > 0 ? interpolateRgb('#2a1d08', grey(v))(pixO) : '#2a1d08';
            const txt = ink(pixO > 0 ? v : 0);
            const fs = lc * 0.4;
            const cx = x + lc / 2;
            const cy = y + lc / 2;
            return (
              <g key={i} transform={`translate(${cx} ${cy}) scale(${sx} 1) translate(${-cx} ${-cy})`}>
                <rect x={x + 2} y={y + 2} width={lc - 4} height={lc - 4} rx={6} fill={fill} fillOpacity={lensAt > 0.9 && shrink === 0 ? 0 : 0.96} />
                {weightsO > 0 && lc > 60 && sx > 0.6 && (
                  <Label x={cx} y={cy} size={fs} weight={700} color={pixO > 0.5 && v > 0.5 ? '#7c4a03' : AMBER_HI} opacity={weightsO} halo={false}>
                    {sobelNow ? SOBEL_TXT[i] : '1/9'}
                  </Label>
                )}
                {pairO > 0 && prodO < 1 && lc > 60 && (
                  <Label x={cx} y={cy - lc * 0.2} size={20} weight={600} color={txt} opacity={pairO * (1 - prodO)} halo={false}>
                    {`${v.toFixed(1)}×1/9`}
                  </Label>
                )}
                {prodO > 0 && lc > 60 && arrive(i) <= 0 && (
                  <Label x={cx} y={cy + lc * 0.14} size={v > 0.5 ? 30 : 24} weight={700} color={txt} opacity={prodO * (v > 0.5 ? 1 : 0.75)} halo={false}>
                    {fmtP(products[i])}
                  </Label>
                )}
              </g>
            );
          })}
          {/* the column highlights */}
          {s.get(scene.hlL) > 0 && (
            <rect x={lx - 3} y={ly - 3} width={lc * 2 + 6} height={lc * 3 + 6} rx={8} fill="none" stroke={INK} strokeWidth={4} opacity={s.get(scene.hlL)} />
          )}
          {s.get(scene.hlR) > 0 && (
            <rect x={lx + lc * 2 - 1} y={ly - 3} width={lc + 4} height={lc * 3 + 6} rx={8} fill="none" stroke={DIM} strokeWidth={4} strokeDasharray="8 6" opacity={s.get(scene.hlR)} />
          )}
          {s.get(scene.signs) > 0 && (
            <g opacity={s.get(scene.signs)}>
              <rect x={lx - 3} y={ly - 3} width={lc + 6} height={lc * 3 + 6} rx={8} fill="none" stroke={SKY_HI} strokeWidth={4} />
              <rect x={lx + lc * 2 - 3} y={ly - 3} width={lc + 6} height={lc * 3 + 6} rx={8} fill="none" stroke={VIOLET} strokeWidth={4} />
              <Label x={lx + lc / 2} y={ly + lc * 3 + 24} size={26} color={SKY_HI}>
                + left
              </Label>
              <Label x={lx + lc * 2.5} y={ly + lc * 3 + 24} size={26} color={VIOLET}>
                − right
              </Label>
            </g>
          )}
          {s.get(scene.grid3) > 0 && (
            <WindowFrame x={lx} y={ly} cell={lc} width={lerp(5, 7, clamp((lc - C) / (LC - C)))} opacity={Math.min(1, s.get(scene.grid3) * 1.5)} />
          )}
          {/* products flying into the sum */}
          {gather > 0 &&
            deliver < 1 &&
            products.map((p, i) => {
              const a = arrive(i);
              if (a <= 0 || a >= 1) return null;
              const r = Math.floor(i / 3);
              const c = i % 3;
              const e = ease.move(a);
              return (
                <Label key={i} x={lerp(lx + c * lc + lc / 2, SUM[0], e)} y={lerp(ly + r * lc + lc * 0.64, SUM[1], e)} size={lerp(28, 20, e)} weight={700} color={INK} opacity={1 - a * 0.6}>
                  {fmtP(p)}
                </Label>
              );
            })}
        </g>
      )}

      {/* the sum, and its trip to the output */}
      {arrived > 0 && gather > 0 && (
        <g>
          <BigNumber x={SUM[0]} y={SUM[1]} value={fmt(sum)} name={sumName} opacity={1 - deliver} />
          {deliver > 0 && deliver < 1 && (
            <Label x={lerp(SUM[0], outCellX, ease.move(deliver))} y={lerp(SUM[1], outCellY, ease.move(deliver))} size={lerp(84, 22, deliver)} weight={700}>
              {fmt(sum)}
            </Label>
          )}
        </g>
      )}

      {/* the output image */}
      {outO > 0 && (
        <g
          opacity={outO}
          transform={
            mm > 0
              ? `translate(${lerp(OX, MAP_X, mm)} ${lerp(OY, MAP_Y, mm)}) scale(${lerp(1, MAP_C / OC, mm)}) translate(${-OX} ${-OY})`
              : undefined
          }
        >
          <rect x={OX - 6} y={OY - 6} width={OC * 6 + 12} height={OC * 6 + 12} rx={10} fill="none" stroke={DIM} strokeOpacity={0.5 * outlineO} strokeWidth={2} strokeDasharray="6 6" />
          {Array.from({ length: 36 }, (_, i) => {
            const r = Math.floor(i / 6);
            const c = i % 6;
            const x = OX + c * OC;
            const y = OY + r * OC;
            if (blurPhase) {
              const on = clamp((t - BLUR_AT[i]) / 0.15) * clearO;
              const v = BLUR_ROW[c];
              if (on <= 0) return null;
              return (
                <g key={i} opacity={on}>
                  <rect x={x + 1} y={y + 1} width={OC - 2} height={OC - 2} rx={4} fill={grey(v)} />
                  {r === 0 && (
                    <text x={x + OC / 2} y={y + OC / 2 + 1} fontSize={20} fontFamily="system-ui, sans-serif" fontWeight={600} fill={ink(v)} textAnchor="middle" dominantBaseline="middle">
                      {fmt(v)}
                    </text>
                  )}
                </g>
              );
            }
            const on = clamp((t - SOBEL_AT[i]) / 0.15);
            const v = SOBEL_ROW[c];
            const hot = v > 1;
            if (on <= 0) return null;
            return (
              <g key={i} opacity={on}>
                {hot && <rect x={x - 6} y={y - 6} width={OC + 12} height={OC + 12} rx={10} fill={SKY} fillOpacity={0.18} />}
                <rect x={x + 1} y={y + 1} width={OC - 2} height={OC - 2} rx={4} fill={hot ? `url(#${ID}-hot)` : '#1a2130'} />
                {r === 0 && hot && mm < 0.05 && (
                  <text x={x + OC / 2} y={y + OC / 2 + 1} fontSize={20} fontFamily="system-ui, sans-serif" fontWeight={700} fill={hot ? '#0b1220' : '#94a3b8'} textAnchor="middle" dominantBaseline="middle">
                    {fmt(v)}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}
      <Label x={OX + OC * 3} y={104} size={28} opacity={s.get(scene.sizeLbl)}>
        8 − 3 + 1 = 6 across
      </Label>
      <Label x={OX + OC * 3} y={104} size={28} opacity={s.get(scene.stopsLbl)}>
        6 × 6 = 36 stops
      </Label>
      <Label x={OX + OC * 3} y={474} size={30} color={SKY_HI} opacity={s.get(scene.blurLbl) * clearO}>
        blurred image
      </Label>
      <Label x={OX + OC * 3} y={474} size={30} color={SKY_HI} opacity={s.get(scene.seesLbl) * imageO}>
        it sees the edge
      </Label>

      {/* the race's count */}
      <BigNumber x={LCX} y={250} value={String(Math.max(4, Math.min(36, Math.ceil(raceA))))} name="stops" opacity={s.get(scene.count)} />

      {/* hard edge → soft ramp */}
      {s.get(scene.ramp) > 0 && (() => {
        const o = s.get(scene.ramp);
        const px = (slot: number) => 478 + (slot + 0.5) * 34;
        const py = (v: number) => 380 - v * 240;
        const step = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => [`${px(k - 0.5).toFixed(1)},${py(FINAL(k)).toFixed(1)}`, `${px(k + 0.5).toFixed(1)},${py(FINAL(k)).toFixed(1)}`]);
        const pts = BLUR_ROW.map((v, j) => [px(j + 1), py(v)] as [number, number]);
        const dr = s.get(scene.rampDraw);
        const n = Math.max(1, Math.ceil(dr * 5));
        const part = pts.slice(0, n + 1);
        const lastU = dr * 5 - (n - 1);
        if (part.length > 1 && lastU < 1) {
          const a = part[part.length - 2];
          const b = part[part.length - 1];
          part[part.length - 1] = [lerp(a[0], b[0], clamp(lastU)), lerp(a[1], b[1], clamp(lastU))];
        }
        return (
          <g opacity={o}>
            <polyline points={step.join(' ')} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="7 6" />
            <Label x={px(1.2)} y={py(0.9) - 28} size={26} color={DIM}>
              hard edge
            </Label>
            {dr > 0 && <polyline points={part.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} fill="none" stroke={SKY} strokeWidth={12} strokeOpacity={0.18} strokeLinejoin="round" />}
            {dr > 0 && <polyline points={part.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} fill="none" stroke={SKY_HI} strokeWidth={4} strokeLinejoin="round" />}
            {pts.map((p, j) =>
              j < n + (lastU >= 1 ? 1 : 0) ? <circle key={j} cx={p[0]} cy={p[1]} r={6} fill={INK} /> : null,
            )}
            <Label x={px(3) + 30} y={py(0.63) - 6} size={24} anchor="start" opacity={clamp(dr * 3 - 1)}>
              0.63
            </Label>
            <Label x={px(4) + 30} y={py(0.37) - 6} size={24} anchor="start" opacity={clamp(dr * 3 - 1.5)}>
              0.37
            </Label>
            <Label x={px(5)} y={py(0.1) + 34} size={26} color={SKY_HI} opacity={clamp(dr * 2 - 1)}>
              soft ramp
            </Label>
          </g>
        );
      })()}

      {/* words around the lens */}
      <Label x={LCX} y={66} size={32} color={AMBER_HI} opacity={s.get(scene.kernelLbl) * (1 - s.get(scene.sobelLbl))}>
        kernel
      </Label>
      <Label x={LCX} y={66} size={32} color={AMBER_HI} opacity={s.get(scene.sobelLbl)}>
        Sobel kernel
      </Label>
      <Label x={LCX} y={LY + LC * 3 + 36} size={28} opacity={s.get(scene.avgLbl)}>
        takes an average
      </Label>
      <Label x={LCX} y={LY + LC * 3 + 36} size={28} opacity={s.get(scene.diffLbl)}>
        different weights
      </Label>
      <Label x={LCX} y={LY + LC * 3 + 76} size={26} color={DIM} opacity={s.get(scene.corrLbl)}>
        no flip: correlation
      </Label>
      <BigNumber x={LCX - 90} y={440} value="0" name="flat" opacity={s.get(scene.flat)} />
      <BigNumber x={LCX + 90} y={440} value="3.2" name="edge" color={SKY_HI} opacity={s.get(scene.loud)} />

      {/* the many windows */}
      {tilesO > 0 && spread > 0 &&
        TILES.map((tile, i) => {
          const a = ease.move(clamp(spread * 2.2 - (i % 9) * 0.06 - tile.group * 0.25));
          if (a <= 0) return null;
          const lit = [s.get(scene.g0), s.get(scene.g1), s.get(scene.g2)][tile.group];
          const cx = lerp(HOME.x, tile.cx, a);
          const cy = lerp(HOME.y, tile.cy, a);
          const sz = TILE;
          const x0 = cx - sz / 2;
          const y0 = cy - sz / 2;
          const breathe = 0.5 + 0.5 * Math.sin(life * 2.2 + i * 0.7);
          return (
            <g key={i} opacity={clamp(a * 2.5) * (0.55 + 0.45 * lit)}>
              {tile.w.map((v, k) => (
                <rect key={k} x={x0 + (k % 3) * (sz / 3) + 1} y={y0 + Math.floor(k / 3) * (sz / 3) + 1} width={sz / 3 - 2} height={sz / 3 - 2} rx={2} fill={tileColor(v)} />
              ))}
              <rect x={x0} y={y0} width={sz} height={sz} rx={5} fill="none" stroke={AMBER} strokeWidth={lit > 0.5 ? 3 : 2} strokeOpacity={0.6 + 0.4 * lit * breathe} />
            </g>
          );
        })}
      <Label x={640} y={62} size={32} opacity={s.get(scene.learnLbl) * tilesO}>
        tuned by gradient descent
      </Label>
      <Label x={300} y={112} size={30} color={AMBER_HI} opacity={s.get(scene.g0)}>
        edge-finders
      </Label>
      <Label x={640} y={112} size={30} color={AMBER_HI} opacity={s.get(scene.g1)}>
        texture-finders
      </Label>
      <Label x={980} y={112} size={30} color={AMBER_HI} opacity={s.get(scene.g2)}>
        eye-finders
      </Label>
      <Label x={470} y={GROUP_Y} size={36} color={DIM} opacity={s.get(scene.g1)}>
        →
      </Label>
      <Label x={810} y={GROUP_Y} size={36} color={DIM} opacity={s.get(scene.g2)}>
        →
      </Label>
      <Label x={MAP_X - 16} y={MAP_Y + 3 * MAP_C} size={24} color={SKY_HI} anchor="end" opacity={s.get(scene.mapLbl)}>
        edge map
      </Label>
      <Label x={810} y={394} size={22} color={DIM} opacity={s.get(scene.madeUp)}>
        made-up weights
      </Label>
      <Label x={490} y={474} size={36} weight={700} opacity={s.get(scene.w1)}>
        slide
      </Label>
      <Label x={640} y={474} size={36} weight={700} opacity={s.get(scene.w2)}>
        multiply
      </Label>
      <Label x={780} y={474} size={36} weight={700} opacity={s.get(scene.w3)}>
        add
      </Label>
    </g>
  );
}

export const vizScene = () => scene;

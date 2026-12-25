// The Reader Who Draws, chapter 3: inside the head, a thick teal tube of meaning meets a thin orange pipe of raw
// detail through a dial, the gate, marked shut and open, one per patch, set by two small layers, zero at the start of
// training. The needle writes its own history on a sketch of the paper's Figure 4: without a limit it peaks early and
// floods the meaning; a bottleneck pinches the pipe and the share starts low and rises. Then a plain gradient, written
// tile by tile, shows a step at a tile edge under a lens, and three layers smooth it away. Last, a made-up sign pair.
import type { ReactNode } from 'react';
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  DETAIL,
  DIM,
  Dial,
  HEAD,
  Head,
  INK,
  Label,
  STATIC,
  dialAngle,
  PixelCanvas,
  READER,
  Reader,
  clamp,
  frac,
  lerp,
  mix,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-reader-who-draws-3';
const AMBER = '#fbbf24';

// ── layout (the junction is drawn 30px lower than these numbers; it slides up and away for the seams) ──
const RS = 0.5;
const SX = 100;
const SB = 420;
const TUBE = { x0: 178, x1: 1050, y: 360, h: 54 };
const DIAL = { x: 520, y: 250, r: 46 };
const CROP = { x: 110, y: 80, size: 80 };
const PIPE_Y = 120;
const NECK_X = 340;
const OUT = { x: 1050, y: 290, size: 140 };
const CH = { x0: 690, x1: 1170, base: 270, top: 112 };
// the meaning's own path up to the dial, through two small layers
const MPATH = { x: 380, y: 250 };
const LAYER_X = [412, 442];
// one small dial per patch, under the junction
const TINY = { x0: 478, y0: 420, step: 30, r: 11 };
const TINY_V = (() => {
  const r = mulberry32(29);
  return Array.from({ length: 16 }, () => 0.2 + 0.7 * r());
})();

// the pipe: a straight run from the crop, then a bend down into the dial
const P_A = CROP.x + CROP.size;
const P_B = DIAL.x - 60;
const SEG1 = P_B - P_A;
const SEG2 = 120;
function pipePoint(u: number): [number, number] {
  const d = u * (SEG1 + SEG2);
  if (d <= SEG1) return [P_A + d, PIPE_Y];
  const t = (d - SEG1) / SEG2;
  const a: [number, number] = [P_B, PIPE_Y];
  const c: [number, number] = [DIAL.x, PIPE_Y];
  const b: [number, number] = [DIAL.x, DIAL.y - DIAL.r];
  const v = 1 - t;
  return [v * v * a[0] + 2 * v * t * c[0] + t * t * b[0], v * v * a[1] + 2 * v * t * c[1] + t * t * b[1]];
}
const PIPE_D = `M${P_A},${PIPE_Y} L${P_B},${PIPE_Y} Q${DIAL.x},${PIPE_Y} ${DIAL.x},${DIAL.y - DIAL.r}`;
// one patch's detail numbers, as a strip of ticks under the pipe's mouth: 8 rows of 128 (1,024), or of 8 (64)
const STRIP = { x: P_A + 6, y: 134, rows: 8, pitch: 1.3, rowP: 2.4 };
const TILE = { x: P_A + 2, y: PIPE_Y - 11, size: 22 };
// the gate in plain words, under the junction: the × is drawn as a small dial
const MIX = { x: 380, y: 500 };
// the close-in on the chart in line 7: stage point (cx, cy) moves to (tx, ty), everything scaled by k
const ZOOM = { k: 1.25, cx: 718, cy: 335, tx: 640, ty: 360 };

// ── the detail's share through sampling, noise → image (a sketch of the shapes in Figure 4; no values) ──
const fWant = (p: number) => 0.02 + 0.86 * Math.pow(p, 1.25);
function fNoB(p: number) {
  if (p < 0.1) return lerp(0.18, 1, smooth(p / 0.1));
  if (p < 0.4) return lerp(1, 0.84, (p - 0.1) / 0.3);
  if (p < 0.56) return lerp(0.84, 0.13, smooth((p - 0.4) / 0.16));
  return lerp(0.13, 0.07, (p - 0.56) / 0.44);
}
// with the bottleneck: starts low and generally rises, always under the dashed expectation, ending ~a fifth lower
const fB = (p: number) => 0.67 * Math.pow(p, 1.5) + 0.02 * Math.sin(p * 15) * p;
const chartXY = (p: number, f: number): [number, number] => [lerp(CH.x0, CH.x1, p), CH.base - f * (CH.base - CH.top)];
function curve(f: (p: number) => number, upTo: number): string {
  const n = Math.max(1, Math.round(70 * upTo));
  let d = '';
  for (let k = 0; k <= n; k++) {
    const p = (k / n) * upTo;
    const [x, y] = chartXY(p, f(p));
    d += `${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return d;
}

// ── the seams sketch: one plain gradient, cut into 8×8 tiles, each written on its own ──
const GBIG = { x: 140, y: 120, size: 360 };
const NT = 8;
const TILE_OFF = (() => {
  const r = mulberry32(17);
  const out = Array.from({ length: NT * NT }, () => (r() - 0.5) * 0.11);
  // the lens looks at the edge between tiles (3,3) and (4,3): a bright step there
  out[3 * NT + 3] = -0.08;
  out[3 * NT + 4] = 0.11;
  return out;
})();
const LENS_UV: [number, number] = [0.5, 0.4375];
const LENS_SPAN = 0.065;
const LENS1 = { x: 800, y: 300, r: 120 };
const LENS2 = { x: 1080, y: 300, r: 120 };
type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const STOPS: [number, RGB][] = [
  [0, hex('#0f1a40')],
  [0.32, hex('#33468a')],
  [0.6, hex('#e9a26e')],
  [1, hex('#3a2c40')],
];
function skyAt(u: number, v: number): RGB {
  let k = 0;
  while (k < STOPS.length - 2 && v > STOPS[k + 1][0]) k++;
  const [v0, c0] = STOPS[k];
  const [v1, c1] = STOPS[k + 1];
  const t = smooth(clamp((v - v0) / (v1 - v0)));
  const glow = 0.28 * Math.exp(-((u - 0.5) ** 2 + ((v - 0.58) * 1.4) ** 2) / 0.05);
  return [c0[0] + (c1[0] - c0[0]) * t + glow, c0[1] + (c1[1] - c0[1]) * t + glow * 0.8, c0[2] + (c1[2] - c0[2]) * t + glow * 0.5];
}
/** the gradient at (u, v), with each tile written on its own when seams > 0 */
function gradAt(u: number, v: number, seams: number): RGB {
  const c = skyAt(u, v);
  if (seams <= 0) return c;
  const tx = Math.min(NT - 1, Math.floor(u * NT));
  const ty = Math.min(NT - 1, Math.floor(v * NT));
  const m = skyAt((tx + 0.5) / NT, (ty + 0.5) / NT);
  const o = TILE_OFF[ty * NT + tx] * seams;
  const f = 0.45 * seams;
  return [c[0] + (m[0] - c[0]) * f + o, c[1] + (m[1] - c[1]) * f + o, c[2] + (m[2] - c[2]) * f + o];
}
const scratch = new Map<number, { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData }>();
/** fill a res×res buffer from fn(u, v) and draw it at size×size, smoothed */
function paintField(ctx: CanvasRenderingContext2D, size: number, res: number, fn: (u: number, v: number) => RGB, circle = false) {
  let sc = scratch.get(res);
  if (!sc) {
    const c = document.createElement('canvas');
    c.width = res;
    c.height = res;
    const sctx = c.getContext('2d');
    if (!sctx) return;
    sc = { c, ctx: sctx, img: sctx.createImageData(res, res) };
    scratch.set(res, sc);
  }
  const d = sc.img.data;
  for (let j = 0; j < res; j++)
    for (let i = 0; i < res; i++) {
      const [r, g, b] = fn((i + 0.5) / res, (j + 0.5) / res);
      const q = (j * res + i) * 4;
      d[q] = clamp(r) * 255;
      d[q + 1] = clamp(g) * 255;
      d[q + 2] = clamp(b) * 255;
      d[q + 3] = 255;
    }
  sc.ctx.putImageData(sc.img, 0, 0);
  ctx.save();
  if (circle) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(sc.c, 0, 0, size, size);
  ctx.restore();
}

// ── the sign (not model output): asked for OPEN; garbled, or closer but still wrong ──
const FONT5: Record<string, string[]> = {
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  N: ['10001', '11001', '10101', '10101', '10011', '10001', '10001'],
};
const WORD = 'OPEN';
const PC = 27; // columns
const PR = 11; // rows
const PCELL = 10;
const PL_X = 640 - 40 - PC * PCELL;
const PR_X = 640 + 40;
const PY = 150;
const crisp: number[] = new Array(PC * PR).fill(0);
WORD.split('').forEach((ch, li) => {
  for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (FONT5[ch][y][x] === '1') crisp[(y + 2) * PC + 2 + li * 6 + x] = 1;
});
const garbled: number[] = (() => {
  const r = mulberry32(5);
  const out = new Array(PC * PR).fill(0);
  // each 4×4 tile of the sign is written on its own: some shift, some drop, some smear
  for (let ty = 0; ty < Math.ceil(PR / 4); ty++)
    for (let tx = 0; tx < Math.ceil(PC / 4); tx++) {
      const sx = Math.floor(r() * 3) - 1;
      const sy = Math.floor(r() * 3) - 1;
      const drop = r() < 0.25;
      for (let y = ty * 4; y < Math.min(PR, ty * 4 + 4); y++)
        for (let x = tx * 4; x < Math.min(PC, tx * 4 + 4); x++) {
          const yy = y - sy;
          const xx = x - sx;
          let v = yy >= 0 && yy < PR && xx >= 0 && xx < PC ? crisp[yy * PC + xx] : 0;
          if (drop) v = r() < 0.3 ? 1 - v : 0;
          if (r() < 0.09) v = 1 - v;
          out[y * PC + x] = v;
        }
    }
  return out;
})();
// closer, still wrong: O and P readable, the E broken, the N missing, a couple of stray marks
const closer: number[] = (() => {
  const out = crisp.slice();
  const col = (li: number) => 2 + li * 6;
  // E (third letter): its middle bar gone, its foot knocked one cell right
  for (let x = 0; x < 5; x++) out[(2 + 3) * PC + col(2) + x] = 0;
  for (let y = 5; y < 7; y++) {
    out[(y + 2) * PC + col(2)] = 0;
    out[(y + 2) * PC + col(2) + 1] = 1;
  }
  out[2 * PC + col(2) + 4] = 0;
  // N (fourth letter): missing, but for a stray mark
  for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) out[(y + 2) * PC + col(3) + x] = 0;
  out[1 * PC + col(3) + 2] = 1;
  out[9 * PC + col(1) + 3] = 1;
  return out;
})();
const tileTint: number[] = (() => {
  const r = mulberry32(17);
  return Array.from({ length: 40 }, () => (r() - 0.5) * 0.5);
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const V = voice;
  const ch = (name: string, v = 0) => tl.channel(name, v);

  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the meaning tube
  const base = ch('base');
  const tube = ch('tube');
  const meanL = ch('meanL');
  tl.tween(base, 1, { at: 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(tube, 1, { at: V.on(0, "reader's") - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(meanL, 1, { at: V.on(0, 'understanding'), dur: 0.5, ease: ease.enter });

  // 1 — the raw-detail pipe, from a crop of the noisy picture
  const pipe = ch('pipe');
  const rawL = ch('rawL');
  const crop = ch('crop');
  tl.tween(pipe, 1, { at: V.on(1, 'raw'), dur: 1.1, ease: ease.draw });
  tl.tween(rawL, 1, { at: V.on(1, 'raw') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(crop, 1, { at: V.on(1, 'noisy'), dur: 0.6, ease: ease.pop });

  // 2 — the gate: a dial marked shut and open; one per patch; set by two small layers; zero at the start
  const dial = ch('dial');
  const gate = ch('gate');
  const gateL = ch('gateL');
  const marks = ch('marks');
  const tiny = ch('tiny');
  const tinyL = ch('tinyL');
  const mpath = ch('mpath');
  const layers = ch('layers');
  const zero = ch('zero');
  const zeroL = ch('zeroL');
  tl.tween(dial, 1, { at: V.on(2, 'dial'), dur: 0.6, ease: ease.pop });
  tl.tween(gate, 0.35, { at: V.on(2, 'dial') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(marks, 1, { at: V.on(2, 'dial') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(gateL, 1, { at: V.on(2, 'gate'), dur: 0.5, ease: ease.enter });
  const mixL = ch('mixL');
  tl.tween(mixL, 1, { at: V.on(2, 'gate') + 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(tiny, 1, { at: V.on(2, 'one number'), dur: 0.9, ease: ease.linear });
  tl.tween(tinyL, 1, { at: V.on(2, 'one number') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(mpath, 1, { at: V.on(2, 'set from'), dur: 0.8, ease: ease.draw });
  tl.tween(layers, 1, { at: V.on(2, 'two small layers'), dur: 0.5, ease: ease.enter });
  tl.tween(zero, 1, { at: V.on(2, 'starts at zero'), dur: 0.7, ease: ease.move });
  tl.tween(gate, 0, { at: V.on(2, 'starts at zero'), dur: 0.7, ease: ease.move });
  tl.tween(tinyL, 0, { at: V.on(2, 'starts at zero'), dur: 0.3, ease: ease.enter });
  tl.tween(zeroL, 1, { at: V.on(2, 'starts at zero') + 0.2, dur: 0.5, ease: ease.enter });

  // 3 — junk early: our expectation (the output stays static: it is still junk)
  const junk = ch('junk');
  const axes = ch('axes');
  const want = ch('want');
  const wantL = ch('wantL');
  const clearOut = ch('clearOut');
  tl.tween(tiny, 0, { at: V.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(zeroL, 0, { at: V.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(mpath, 0, { at: V.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(layers, 0, { at: V.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(mixL, 0, { at: V.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(junk, 1, { at: V.on(3, 'junk') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(axes, 1, { at: V.on(3, "you'd"), dur: 0.8, ease: ease.draw });
  tl.tween(gate, fWant(0), { at: V.on(3, 'nearly'), dur: 0.6, ease: ease.move });
  tl.tween(want, 1, { at: V.on(3, 'opening'), dur: 1.7, ease: ease.linear });
  tl.tween(wantL, 1, { at: V.on(3, 'sharpens') + 0.2, dur: 0.5, ease: ease.enter });

  // 4 — without a limit: peaks early, then drops
  const runA = ch('runA');
  const noBL = ch('noBL');
  tl.tween(marks, 0, { at: V.at(4), dur: 0.5, ease: ease.enter });
  tl.set(clearOut, 0, V.at(4));
  const a0 = V.on(4, 'its');
  tl.tween(noBL, 1, { at: V.on(4, 'without'), dur: 0.5, ease: ease.enter });
  tl.tween(runA, 0.1, { at: a0, dur: V.on(4, 'peaked') + 0.15 - a0, ease: ease.linear });
  tl.tween(runA, 0.4, { at: V.on(4, 'peaked') + 0.15, dur: V.on(4, 'dropped') - V.on(4, 'peaked') - 0.15, ease: ease.linear });
  tl.tween(runA, 0.56, { at: V.on(4, 'dropped'), dur: 0.6, ease: ease.linear });
  tl.tween(runA, 1, { at: V.on(4, 'dropped') + 0.6, dur: 1.2, ease: ease.linear });

  // 5 — leaned on too hard: the flood
  const flood = ch('flood');
  const drown = ch('drown');
  const shortL = ch('shortL');
  tl.tween(flood, 1, { at: V.on(5, 'leaned'), dur: 1.0, ease: ease.move });
  tl.tween(drown, 1, { at: V.on(5, 'drowned'), dur: 0.9, ease: ease.move });
  tl.tween(shortL, 1, { at: V.on(5, 'generation'), dur: 0.5, ease: ease.enter });

  // 6 — the bottleneck: 1,024 → 64 → 1,024
  const neck = ch('neck');
  const neckL = ch('neckL');
  const n1024 = ch('n1024');
  const n64 = ch('n64');
  const n1024b = ch('n1024b');
  tl.tween(shortL, 0, { at: V.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(rawL, 0, { at: V.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(gateL, 0, { at: V.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(neck, 1, { at: V.on(6, 'narrow'), dur: 1.0, ease: ease.move });
  tl.tween(flood, 0, { at: V.on(6, 'narrow'), dur: 1.0, ease: ease.move });
  tl.tween(drown, 0, { at: V.on(6, 'narrow'), dur: 1.0, ease: ease.move });
  tl.tween(neckL, 1, { at: V.on(6, 'bottleneck'), dur: 0.5, ease: ease.enter });
  const strip = ch('strip');
  const squeeze = ch('squeeze');
  tl.tween(strip, 1, { at: V.on(6, "each patch's"), dur: 0.6, ease: ease.enter });
  tl.tween(squeeze, 1, { at: V.on(6, 'squeezed'), dur: 0.8, ease: ease.move });
  tl.tween(squeeze, 0, { at: V.on(6, 'expanded'), dur: 0.8, ease: ease.move });
  // each number on its own word
  tl.tween(n1024, 1, { at: V.on(6, '1,024') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(n64, 1, { at: V.on(6, '64') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(n1024b, 1, { at: V.on(6, 'expanded'), dur: 0.4, ease: ease.enter });

  // 7 — less sway: the share starts low and rises (the dashed line stays to be measured against)
  const runB = ch('runB');
  const reStatic = ch('reStatic');
  tl.tween(reStatic, 1, { at: V.on(7, 'less#2'), dur: 1.0, ease: ease.move });
  const oldDim = ch('oldDim');
  const withBL = ch('withBL');
  tl.tween(junk, 0, { at: V.on(7, 'less#2'), dur: 1.0, ease: ease.move });
  tl.tween(oldDim, 1, { at: V.on(7, 'now'), dur: 0.6, ease: ease.enter });
  tl.tween(n1024, 0, { at: V.on(7, 'now'), dur: 0.4, ease: ease.enter });
  tl.tween(n64, 0, { at: V.on(7, 'now'), dur: 0.4, ease: ease.enter });
  tl.tween(n1024b, 0, { at: V.on(7, 'now'), dur: 0.4, ease: ease.enter });
  tl.tween(strip, 0, { at: V.on(7, 'now'), dur: 0.4, ease: ease.enter });
  tl.set(clearOut, 0, V.on(7, 'now'));
  // the chart grows for the new curve; the curve starts on [starts low] and is labelled as it begins
  const chartBig = ch('chartBig');
  tl.tween(chartBig, 1, { at: V.on(7, 'less#2'), dur: 1.2, ease: ease.move });
  tl.tween(runB, 1, { at: V.on(7, 'starts low') - 0.05, dur: V.end(7) + 0.2 - V.on(7, 'starts low'), ease: ease.linear });
  tl.tween(withBL, 1, { at: V.on(7, 'starts low'), dur: 0.5, ease: ease.enter });

  // 8 — seams: a plain gradient written tile by tile; a lens on one tile edge; three layers smooth it
  const away = ch('away');
  const big = ch('big');
  const write = ch('write');
  const lens1 = ch('lens1');
  const seams = ch('seams', 1);
  const sweep = ch('sweep');
  const threeL = ch('threeL');
  const lens2 = ch('lens2');
  tl.tween(away, 1, { at: V.at(8) - 0.35, dur: 0.3, ease: ease.enter });
  const trim = ch('trim');
  tl.set(trim, 1, V.at(8) + 0.5);
  tl.tween(big, 1, { at: V.at(8) - 0.05, dur: 0.35, ease: ease.enter });
  tl.set(chartBig, 0, V.at(8) + 0.5);
  const w0 = V.on(8, 'a second problem') + 0.1;
  tl.tween(write, 1, { at: w0, dur: V.on(8, 'separately') + 0.5 - w0, ease: ease.linear });
  const drops = ch('drops');
  const lastL = ch('lastL');
  const headOut = ch('headOut');
  tl.tween(drops, 1, { at: V.on(8, 'last layer'), dur: 0.3, ease: ease.enter });
  tl.tween(lastL, 1, { at: V.on(8, 'last layer'), dur: 0.5, ease: ease.enter });
  tl.tween(headOut, 1, { at: V.on(8, 'three') - 0.5, dur: 0.4, ease: ease.enter });
  const slide = ch('slide');
  tl.tween(slide, 1, { at: V.on(8, 'edges'), dur: 0.7, ease: ease.move });
  tl.tween(lens1, 1, { at: V.on(8, 'edges') + 0.25, dur: 0.7, ease: ease.move });
  tl.tween(threeL, 1, { at: V.on(8, 'three'), dur: 0.5, ease: ease.enter });
  tl.tween(sweep, 1, { at: V.on(8, 'look'), dur: 1.7, ease: ease.move });
  tl.tween(seams, 0, { at: V.on(8, 'smooth'), dur: 0.9, ease: ease.move });
  tl.tween(lens2, 1, { at: V.on(8, 'smooth'), dur: 0.7, ease: ease.move });

  // 9 — the text-rendering score: 0.095 without, 0.275 with (a drawing-only test; the right sign is still wrong)
  const posters = ch('posters');
  const left = ch('left');
  const right = ch('right');
  const textL = ch('textL');
  tl.tween(big, 0, { at: V.at(9) - 0.4, dur: 0.3, ease: ease.enter });
  tl.tween(threeL, 0, { at: V.at(9) - 0.4, dur: 0.3, ease: ease.enter });
  // what kind of test, up from the first word, before the scores
  tl.tween(textL, 1, { at: V.at(9) - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(posters, 1, { at: V.at(9) + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(left, 1, { at: V.on(9, '0.095'), dur: 0.6, ease: ease.enter });
  tl.tween(right, 1, { at: V.on(9, '0.275'), dur: 0.6, ease: ease.enter });

  // 10 — the repaired junction: two fixes for drawing; reading still slipping
  const back = ch('back');
  const slip = ch('slip');
  const fixesL = ch('fixesL');
  const ring1 = ch('ring1');
  const ring2 = ch('ring2');
  tl.tween(posters, 0, { at: V.on(10, 'two'), dur: 0.6, ease: ease.enter });
  tl.tween(textL, 0, { at: V.on(10, 'two'), dur: 0.6, ease: ease.enter });
  tl.tween(away, 0, { at: V.on(10, 'two'), dur: 0.9, ease: ease.move });
  tl.set(clearOut, 1, V.on(10, 'two'));
  tl.set(gate, 0.15, V.on(10, 'two'));
  tl.tween(gate, 0.75, { at: V.on(10, 'two') + 0.4, dur: 2.6, ease: ease.move });
  tl.tween(back, 1, { at: V.on(10, 'two'), dur: 0.1, ease: ease.linear });
  tl.tween(fixesL, 1, { at: V.on(10, 'fixes'), dur: 0.5, ease: ease.enter });
  tl.tween(ring1, 1, { at: V.on(10, 'fixes'), dur: 0.6, ease: ease.draw });
  tl.tween(ring2, 1, { at: V.on(10, 'fixes') + 0.3, dur: 0.6, ease: ease.draw });
  tl.tween(slip, 1, { at: V.on(10, 'loss in reading'), dur: 0.8, ease: ease.move });
  // the captions make room once the heading is up; the next trick is promised beside the reader
  const capsOut = ch('capsOut');
  const nextL = ch('nextL');
  tl.tween(capsOut, 1, { at: V.on(10, 'fixes') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(nextL, 1, { at: V.on(10, 'another trick') - 0.05, dur: 0.5, ease: ease.enter });

  return {
    tl, life, base, tube, meanL, pipe, rawL, crop, dial, gate, gateL, marks, tiny, tinyL, mpath, layers, zero, zeroL, junk,
    axes, want, wantL, clearOut, runA, noBL, flood, drown, shortL, neck, neckL, n1024, n64, n1024b, runB, oldDim, withBL,
    away, big, write, reStatic, lens1, seams, sweep, threeL, lens2, posters, left, right, textL, back, slip, fixesL, ring1, ring2,
    trim, slide, mixL, strip, squeeze, drops, lastL, headOut, chartBig, capsOut, nextL,
  };
}
const scene = buildScene();

function Poster({ s, x, y, cells, cell, tint, ink, shimmer }: { s: SceneState; x: number; y: number; cells: number[]; cell: number; tint: boolean; ink: number; shimmer: number }) {
  const els: ReactNode[] = [];
  const w = PC * cell;
  const h = PR * cell;
  const f = Math.floor(Math.abs(shimmer)) % 3;
  if (ink > 0.001)
    for (let j = 0; j < PR; j++)
      for (let i = 0; i < PC; i++) {
        const on = cells[j * PC + i] === 1;
        const tt = tint ? tileTint[Math.floor(j / 4) * 10 + Math.floor(i / 4)] : 0;
        if (!on && !tint) continue;
        const fill = on ? mix('#ffe08a', tt > 0 ? '#ffffff' : '#8a6a2a', Math.abs(tt)) : mix('#1d2440', tt > 0 ? '#3a4a7a' : '#0a0e1a', Math.abs(tt) * 1.6);
        els.push(<rect key={j * PC + i} x={x + i * cell} y={y + j * cell} width={cell - 1} height={cell - 1} fill={fill} opacity={ink} />);
      }
  return (
    <g>
      <rect x={x - 8} y={y - 8} width={w + 15} height={h + 15} rx={6} fill="#1d2440" stroke="#e9edf5" strokeWidth={4} />
      {/* static, until the letters are drawn on */}
      {ink < 0.999 && (
        <g opacity={1 - ink}>
          <CanvasLayer
            state={s}
            x={x}
            y={y}
            width={w}
            height={h}
            draw={(ctx) => {
              for (let j = 0; j < PR; j++)
                for (let i = 0; i < PC; i++) {
                  const v = Math.round(STATIC[f][j * 64 + i] * 200);
                  ctx.fillStyle = `rgb(${v},${v},${Math.min(255, v + 14)})`;
                  ctx.fillRect(i * cell, j * cell, cell - 1, cell - 1);
                }
            }}
          />
        </g>
      )}
      {els}
    </g>
  );
}

/** a round lens onto the tile edge, before (seams 1) or after (seams 0) the three layers */
function Lens({ s, x, y, r, seams, o }: { s: SceneState; x: number; y: number; r: number; seams: number; o: number }) {
  if (o <= 0.001) return null;
  const k = 0.6 + 0.4 * o;
  const rr = r * k;
  const S = Math.ceil(rr * 2);
  return (
    <g opacity={clamp(o * 1.5)}>
      <circle cx={x} cy={y} r={rr + 10} fill="#000000" opacity={0.35} />
      <CanvasLayer
        state={s}
        x={x - rr}
        y={y - rr}
        width={S}
        height={S}
        draw={(ctx) => paintField(ctx, rr * 2, 72, (u, v) => gradAt(LENS_UV[0] + (u - 0.5) * 2 * LENS_SPAN, LENS_UV[1] + (v - 0.5) * 2 * LENS_SPAN, seams), true)}
      />
      <circle cx={x} cy={y} r={rr} fill="none" stroke="#dfe7f2" strokeWidth={4} />
      <circle cx={x} cy={y} r={rr + 5} fill="none" stroke="#dfe7f2" strokeWidth={1.5} opacity={0.4} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const shimmer = life * 9;

  const baseIn = g(scene.base);
  const tube = g(scene.tube);
  const pipe = g(scene.pipe);
  const dial = g(scene.dial);
  const junk = g(scene.junk);
  const flood = smooth(g(scene.flood));
  const drown = g(scene.drown);
  const neck = smooth(g(scene.neck));
  const away = smooth(g(scene.away));
  const slip = g(scene.slip);
  const zero = g(scene.zero);

  // the needle: during each run it follows the curve being written
  const runA = g(scene.runA);
  const runB = g(scene.runB);
  const want = g(scene.want);
  let gate = g(scene.gate);
  let pen = -1;
  let penF = 0;
  let penC = DETAIL;
  if (runB > 0 && runB < 1.0001 && g(scene.back) < 0.5) {
    gate = fB(runB);
    pen = runB;
    penF = gate;
    penC = READER;
  } else if (runA > 0 && runB === 0) {
    gate = fNoB(runA);
    pen = runA;
    penF = gate;
  } else if (want > 0 && want < 1 && runA === 0) {
    gate = fWant(want);
    pen = want;
    penF = gate;
    penC = INK;
  }
  if (g(scene.back) < 0.5) {
    if (runB >= 1) gate = fB(1);
    else if (runA >= 1 && runB === 0) gate = fNoB(1);
  }
  gate = lerp(gate, 0.97, flood);
  gate = clamp(gate + 0.012 * Math.sin(life * 7) * (1 - zero * (want > 0 || runA > 0 ? 0 : 1)));

  // the output picture clears with the run
  let outClear = g(scene.clearOut);
  // still static while the dot rises and peaks; it clears only as the share drops, full at the right edge
  if (runB > 0 && g(scene.back) < 0.5) outClear = Math.min(1, runB);
  else if (runA > 0 && runB === 0) outClear = span(runA, 0.4, 1) * (1 - g(scene.reStatic));

  // pipe widths
  const pipeW = lerp(13, 34, flood);
  const neckW = (x: number) => {
    const d = Math.abs(x - NECK_X);
    const pinch = neck * clamp(1 - (d - 20) / 50);
    return lerp(pipeW, 3, pinch);
  };
  const flowW = lerp(3, 12, gate) * (1 - 0.5 * neck) + flood * 30;

  // the lane after the gate is always full and lit: what changes is how much of its width is orange (detail) and how
  // much teal (meaning). A thin thread before the shortcut; four fifths on [leaned]; the meaning a thin bright strip on
  // [drowned out]; back to about a tenth with the bottleneck.
  const threadBase = clamp((lerp(3, 12, gate) * 0.8) / TUBE.h, 0.04, 0.2);
  const thread = lerp(threadBase, 0.08 + 0.04 * gate, neck);
  const oranF = lerp(lerp(thread, 0.8, flood), 0.86, drown) * dial;
  const tealH = TUBE.h * (1 - oranF);
  const oranH = TUBE.h * oranF;
  const tealF = 1 - oranF;
  const teal = mix(READER, '#c9fff7', clamp(oranF - 0.5) * 1.2);

  // grains in the pipe
  const grains: ReactNode[] = [];
  if (pipe > 0.01) {
    const n = 22;
    for (let k = 0; k < n; k++) {
      const u = frac(k / n + life * 0.32);
      if (u > pipe) continue;
      const [px, py] = pipePoint(u);
      const nw = neckW(px);
      const sz = lerp(4, 8, junk) * Math.min(1, nw / 6 + 0.35) + flood * 6;
      const jx = junk * Math.sin(life * 9 + k * 2.1) * 2.5;
      const jy = junk * Math.cos(life * 8 + k * 1.7) * Math.min(3, nw / 3);
      const c = k % 3 === 0 ? '#ffe2d4' : mix('#d8dce4', '#7c818c', junk);
      grains.push(<rect key={k} x={px - sz / 2 + jx} y={py - sz / 2 + jy} width={sz} height={sz} fill={c} opacity={0.9} />);
    }
  }
  // meaning blobs in the tube
  const blobs: ReactNode[] = [];
  if (tube > 0.01) {
    const n = 16;
    for (let k = 0; k < n; k++) {
      const u = frac(k / n + life * 0.06);
      const x = lerp(TUBE.x0, TUBE.x1, u);
      if (x > lerp(TUBE.x0, TUBE.x1, tube)) continue;
      const down = x > DIAL.x;
      const r = (6 + 5 * Math.sin(k * 2.7) ** 2) * (down ? Math.max(0.22, tealF) : 1);
      const yy = down ? TUBE.y + TUBE.h / 2 - tealH / 2 + 8 * Math.sin(k * 1.9) * tealF : TUBE.y + 8 * Math.sin(k * 1.9);
      blobs.push(<circle key={k} cx={x} cy={yy} r={r} fill="#e6fffb" opacity={down ? 0.55 + 0.35 * (1 - tealF) : 0.55} />);
    }
  }
  // grain carried in the orange part of the lane once it swells
  const laneGrain: ReactNode[] = [];
  if (oranF > 0.25 && tube > 0.99) {
    for (let k = 0; k < 14; k++) {
      const u = frac(k / 14 + life * 0.11);
      const x = lerp(DIAL.x + 8, TUBE.x1 - 8, u);
      const yy = TUBE.y - TUBE.h / 2 + oranH * (0.2 + 0.6 * frac(k * 0.618));
      laneGrain.push(<rect key={k} x={x - 3} y={yy - 3} width={6} height={6} fill={k % 3 === 0 ? '#ffe2d4' : '#d8dce4'} opacity={0.85 * clamp((oranF - 0.25) * 3)} />);
    }
  }

  // the chart
  const axes = g(scene.axes);
  const oldDim = g(scene.oldDim);

  // the seams sketch
  const big = g(scene.big);
  const write = g(scene.write);
  const seams = g(scene.seams);
  const sweep = g(scene.sweep);
  const lens1 = smooth(g(scene.lens1));
  const lens2 = smooth(g(scene.lens2));
  const markR = LENS_SPAN * GBIG.size;
  const gx = lerp(640 - GBIG.size / 2, GBIG.x, smooth(g(scene.slide)));
  const markX = gx + LENS_UV[0] * GBIG.size;
  const markY = GBIG.y + LENS_UV[1] * GBIG.size;

  const junctionO = (1 - away) * baseIn;
  const keep = 1 - g(scene.trim);
  const ty = 30;
  // line 7: the view closes in on the chart so the new curve is read large (the reader slides off to the left)
  const zu = smooth(g(scene.chartBig));
  const zk = lerp(1, ZOOM.k, zu);
  const zx = lerp(ZOOM.cx, ZOOM.tx, zu) - zk * ZOOM.cx;
  const zy = lerp(ZOOM.cy, ZOOM.ty, zu) - zk * ZOOM.cy;
  const tubeEnd = lerp(TUBE.x0, TUBE.x1, smooth(tube));
  const tinyP = g(scene.tiny);
  const mp = g(scene.mpath);
  const layers = g(scene.layers);
  const ring1 = g(scene.ring1);
  const ring2 = g(scene.ring2);
  const FIX_LENS = { x: 900, y: 226, r: 56 };
  const stripO = g(scene.strip);
  const stripCols = lerp(128, 8, smooth(g(scene.squeeze)));
  // the head's last layer, above the grid, dropping each tile into it
  const headO = big * (1 - g(scene.headOut));
  const HS = 0.7;
  const hcx = gx + GBIG.size / 2 - 16;
  const HB = 100;
  const tileS = GBIG.size / NT;
  const dropsO = g(scene.drops);
  const DROP_F = 6;

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-tube`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.4} />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.35} />
        </linearGradient>
        <linearGradient id={`${ID}-plate`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#e6fffb" stopOpacity={0} />
          <stop offset="0.5" stopColor="#e6fffb" stopOpacity={0.55} />
          <stop offset="1" stopColor="#e6fffb" stopOpacity={0} />
        </linearGradient>
      </defs>

      {junctionO > 0.001 && (
        <g opacity={junctionO} transform={`translate(${zx},${zy}) scale(${zk}) translate(0,${ty})`}>
          {/* the reader, small, at the far left */}
          <Reader id={`${ID}-r`} x={SX} base={SB} scale={RS} glow={1 - 0.25 * slip} flow={life * 0.35} />

          {/* the meaning tube */}
          {tube > 0.001 && (
            <g>
              <rect x={TUBE.x0} y={TUBE.y - TUBE.h / 2 - 14} width={tubeEnd - TUBE.x0} height={TUBE.h + 28} rx={TUBE.h / 2 + 14} fill={READER} opacity={0.08} />
              <rect x={TUBE.x0} y={TUBE.y - TUBE.h / 2} width={Math.min(tubeEnd, DIAL.x) - TUBE.x0} height={TUBE.h} fill={READER} />
              {tubeEnd > DIAL.x && (
                <g>
                  <rect x={DIAL.x} y={TUBE.y + TUBE.h / 2 - tealH} width={tubeEnd - DIAL.x} height={tealH} fill={teal} />
                  {oranH > 0.3 && <rect x={DIAL.x} y={TUBE.y - TUBE.h / 2} width={tubeEnd - DIAL.x} height={oranH} fill={DETAIL} />}
                </g>
              )}
              <rect x={TUBE.x0} y={TUBE.y - TUBE.h / 2} width={tubeEnd - TUBE.x0} height={TUBE.h} fill={`url(#${ID}-tube)`} />
              {/* the meaning's strip stays bright on top of the shading, however thin it gets */}
              {oranF > 0.4 && tubeEnd > DIAL.x && (
                <g opacity={clamp((oranF - 0.4) * 4)}>
                  <rect x={DIAL.x} y={TUBE.y + TUBE.h / 2 - tealH - 4} width={tubeEnd - DIAL.x} height={tealH + 8} rx={4} fill={READER} opacity={0.3} />
                  <rect x={DIAL.x} y={TUBE.y + TUBE.h / 2 - tealH} width={tubeEnd - DIAL.x} height={tealH} fill={teal} />
                </g>
              )}
              {blobs}
              {laneGrain}
            </g>
          )}
          {/* the meaning, still named at the picture end while it is a thin strip */}
          <Label x={TUBE.x1 - 10} y={TUBE.y + TUBE.h / 2 + 30} size={24} anchor="end" weight={600} color={READER} opacity={clamp(flood * 1.5) * keep}>
            Meaning
          </Label>
          <Label x={340} y={TUBE.y + 72} size={32} color={READER} opacity={g(scene.meanL) * keep}>
            Meaning
          </Label>

          {/* the meaning's own way up to the dial, through two small layers */}
          {mp > 0.001 && (
            <g>
              <path
                d={`M${MPATH.x},${TUBE.y - TUBE.h / 2} L${MPATH.x},${MPATH.y} L${DIAL.x - DIAL.r - 2},${MPATH.y}`}
                fill="none"
                stroke={READER}
                strokeWidth={4}
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray={`${mp} 2`}
                opacity={0.85}
              />
              {LAYER_X.map((lx, k) => (
                <g key={k} opacity={span(mp, 0.5, 1)}>
                  <rect x={lx - 13} y={MPATH.y - 20} width={26} height={40} rx={4} fill={READER} opacity={0.12 + 0.5 * layers} />
                  <rect x={lx - 4} y={MPATH.y - 17} width={8} height={34} rx={2} fill={mix('#1e4a47', '#d9fffb', layers)} />
                </g>
              ))}
              <Label x={(LAYER_X[0] + LAYER_X[1]) / 2} y={MPATH.y - 32} size={22} weight={600} color={READER} opacity={layers}>
                2 layers
              </Label>
            </g>
          )}

          {/* the gate in plain words: mix = meaning + gate × detail, the × drawn as the dial */}
          {g(scene.mixL) > 0.001 && (
            <g opacity={g(scene.mixL)}>
              <Label x={MIX.x - 24} y={MIX.y} size={28} anchor="end" weight={700} color={INK}>
                {'mix = '}
                <tspan fill={READER}>meaning</tspan>
                {' + '}
                <tspan fill="#ffffff">gate</tspan>
              </Label>
              <circle cx={MIX.x} cy={MIX.y - 9} r={16} fill="#111b25" stroke="#c9d3e0" strokeWidth={2} />
              {[0, 0.25, 0.5, 0.75, 1].map((v) => {
                const a = (dialAngle(v) * Math.PI) / 180;
                return <line key={v} x1={MIX.x + Math.sin(a) * 12} y1={MIX.y - 9 - Math.cos(a) * 12} x2={MIX.x + Math.sin(a) * 15} y2={MIX.y - 9 - Math.cos(a) * 15} stroke="#c9d3e0" strokeWidth={1.5} />;
              })}
              <Label x={MIX.x} y={MIX.y - 1} size={22} weight={800} color="#ffffff">
                ×
              </Label>
              <Label x={MIX.x + 24} y={MIX.y} size={28} anchor="start" weight={700} color={DETAIL}>
                detail
              </Label>
            </g>
          )}

          {/* the crop of the noisy picture, and the pipe */}
          {g(scene.crop) > 0.001 && (
            <g opacity={clamp(g(scene.crop) * 2)}>
              <PixelCanvas s={s} id={`${ID}-crop`} x={CROP.x} y={CROP.y + PIPE_Y - 120} size={CROP.size} clear={0} shimmer={shimmer} frame={1} glow={0} />
            </g>
          )}
          {pipe > 0.001 && (
            <g>
              <path d={PIPE_D} fill="none" stroke={DETAIL} strokeOpacity={0.16} strokeWidth={pipeW + 14} strokeLinecap="round" pathLength={1} strokeDasharray={`${pipe} 2`} />
              {neck > 0.001 ? (
                <g>
                  {Array.from({ length: 30 }, (_, k) => {
                    const x0 = P_A + (k / 30) * SEG1;
                    const x1 = P_A + ((k + 1) / 30) * SEG1;
                    const w0 = neckW((x0 + x1) / 2);
                    return <rect key={k} x={x0} y={PIPE_Y - w0 / 2} width={x1 - x0 + 0.6} height={w0} fill={DETAIL} />;
                  })}
                  <path d={`M${P_B},${PIPE_Y} Q${DIAL.x},${PIPE_Y} ${DIAL.x},${DIAL.y - DIAL.r}`} fill="none" stroke={DETAIL} strokeWidth={pipeW} />
                </g>
              ) : (
                <path d={PIPE_D} fill="none" stroke={DETAIL} strokeWidth={pipeW} strokeLinecap="round" pathLength={1} strokeDasharray={`${pipe} 2`} />
              )}
              {grains}
              {neck > 0.001 &&
                [-1, 1].map((sd) => (
                  <rect key={sd} x={NECK_X + sd * 30 - 4} y={PIPE_Y - 16 * neck} width={8} height={32 * neck} rx={3} fill="#e9edf5" opacity={neck} />
                ))}
              {/* below the dial, into the tube: as wide as the gate lets it be */}
              {pipe > 0.95 && <rect x={DIAL.x - flowW / 2} y={DIAL.y + (dial > 0 ? DIAL.r : -DIAL.r)} width={flowW} height={TUBE.y - TUBE.h / 2 - DIAL.y - (dial > 0 ? DIAL.r : -DIAL.r)} fill={DETAIL} />}
            </g>
          )}
          {/* one patch at the pipe's mouth, and its detail numbers as ticks: 1,024, squeezed to 64, back to 1,024 */}
          {stripO > 0.001 && (
            <g opacity={stripO}>
              <rect x={TILE.x} y={TILE.y} width={TILE.size} height={TILE.size} rx={2} fill="#3a404c" />
              {[0, 1, 2, 3].map((k) => (
                <rect key={k} x={TILE.x + 2 + (k % 2) * 9.5} y={TILE.y + 2 + Math.floor(k / 2) * 9.5} width={8.5} height={8.5} fill={['#9aa1ad', '#6b7280', '#c4c9d2', '#7f8794'][k]} />
              ))}
              <rect x={TILE.x} y={TILE.y} width={TILE.size} height={TILE.size} rx={2} fill="none" stroke="#ffffff" strokeWidth={2} />
              <CanvasLayer
                state={s}
                x={STRIP.x}
                y={STRIP.y}
                width={Math.ceil(128 * STRIP.pitch) + 2}
                height={Math.ceil(STRIP.rows * STRIP.rowP) + 2}
                draw={(ctx) => {
                  ctx.fillStyle = '#ffe6d9';
                  const cols = Math.round(stripCols);
                  for (let r = 0; r < STRIP.rows; r++) for (let c = 0; c < cols; c++) ctx.fillRect(c * STRIP.pitch, r * STRIP.rowP, 0.9, 1.7);
                }}
              />
              <Label x={CROP.x} y={STRIP.y + 46} size={20} anchor="start" weight={600} color={INK} opacity={1 - g(scene.n64)}>
                1,024 numbers for this one patch
              </Label>
            </g>
          )}
          <Label x={NECK_X} y={PIPE_Y - 26} size={30} color={DETAIL} opacity={g(scene.rawL)}>
            Raw detail
          </Label>
          <Label x={NECK_X - 82} y={PIPE_Y - 24} size={30} weight={700} color={INK} opacity={g(scene.n1024) * keep}>
            1,024
          </Label>
          <Label x={NECK_X} y={PIPE_Y - 24} size={34} weight={800} color={DETAIL} opacity={g(scene.n64) * keep}>
            64
          </Label>
          <Label x={NECK_X + 82} y={PIPE_Y - 24} size={30} weight={700} color={INK} opacity={g(scene.n1024b) * keep}>
            1,024
          </Label>
          <Label x={NECK_X} y={PIPE_Y + 96} size={30} color={INK} opacity={g(scene.neckL) * (1 - g(scene.capsOut))}>
            bottleneck
          </Label>

          {/* the gate */}
          <Dial x={DIAL.x} y={DIAL.y} r={DIAL.r} value={gate} scale={dial} glow={0.25 + 0.5 * gate} marks={g(scene.marks)} />
          <Label x={DIAL.x + 62} y={DIAL.y - 10} size={32} anchor="start" color={INK} opacity={g(scene.gateL)}>
            gate
          </Label>

          {/* one small gate per patch: each one number, all zero at the start of training */}
          {tinyP > 0.001 &&
            TINY_V.map((v, k) => {
              const u = smooth(stag(tinyP, k, 16, 4));
              if (u <= 0.001) return null;
              const x = TINY.x0 + (k % 8) * TINY.step;
              const y = TINY.y0 + Math.floor(k / 8) * (TINY.step + 2);
              return <Dial key={k} x={x} y={y} r={TINY.r} value={v * (1 - zero)} scale={u} ticks={2} glow={0} />;
            })}
          <Label x={TINY.x0 + 8 * TINY.step + 6} y={TINY.y0 + 24} size={24} anchor="start" weight={600} color={INK} opacity={g(scene.tinyL)}>
            one per patch
          </Label>
          <Label x={TINY.x0 + 8 * TINY.step + 6} y={TINY.y0 + 24} size={24} anchor="start" weight={600} color={INK} opacity={g(scene.zeroL)}>
            zero at the start of training
          </Label>

          {/* the output picture at the end of the tube */}
          <PixelCanvas s={s} id={`${ID}-out`} x={OUT.x} y={OUT.y} size={OUT.size} clear={outClear} sweep={0.4} shimmer={shimmer} opacity={baseIn} glow={0.4} />

          {/* the needle's history: a sketch of Figure 4 */}
          {axes > 0.001 && keep > 0 && (
            <g>
              <Label x={(CH.x0 + CH.x1) / 2} y={CH.top - 50} size={22} weight={500} italic color={DIM} opacity={span(axes, 0.4, 1)}>
                a sketch of the paper's Figure 4, no values
              </Label>
              <path d={`M${CH.x0},${CH.top - 8} L${CH.x0},${CH.base} L${CH.x1},${CH.base}`} fill="none" stroke={DIM} strokeWidth={2.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - axes} />
              <g transform={`rotate(-90,${CH.x0 - 14},${(CH.top + CH.base) / 2})`}>
                <Label x={CH.x0 - 14} y={(CH.top + CH.base) / 2} size={22} weight={500} color={DIM} opacity={span(axes, 0.5, 1)}>
                  detail's share
                </Label>
              </g>
              <Label x={CH.x0 + 4} y={CH.base + 28} size={lerp(22, 18, zu)} anchor="start" weight={500} color={DIM} opacity={span(axes, 0.5, 1)}>
                noise → image
              </Label>
              {want > 0 && <path d={curve(fWant, Math.min(1, want))} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="8 7" opacity={0.8} />}
              {/* above the dashed line's middle, under the old curve's plateau: the only clear room in the sketch */}
              <Label x={CH.x0 + 58} y={CH.base - 92} size={20} anchor="start" weight={500} color={INK} opacity={g(scene.wantL)}>
                our expectation,
              </Label>
              <Label x={CH.x0 + 58} y={CH.base - 70} size={20} anchor="start" weight={500} color={INK} opacity={g(scene.wantL)}>
                not the paper's
              </Label>
              {runA > 0 && (
                <path d={curve(fNoB, Math.min(1, runA))} fill="none" stroke={DETAIL} strokeWidth={lerp(5, 3, oldDim)} strokeLinejoin="round" opacity={lerp(1, 0.45, oldDim)} />
              )}
              <Label x={CH.x0 + 62} y={CH.top - 16} size={22} anchor="start" weight={600} color={DETAIL} opacity={g(scene.noBL) * lerp(1, 0.6, oldDim)}>
                without the bottleneck
              </Label>
              {runB > 0 && (
                <g>
                  <path d={curve(fB, Math.min(1, runB))} fill="none" stroke={READER} strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" opacity={0.18} />
                  <path d={curve(fB, Math.min(1, runB))} fill="none" stroke={READER} strokeWidth={5.5} strokeLinejoin="round" strokeLinecap="round" />
                </g>
              )}
              {/* under the axis, between its label and the output picture (read at the close-in's scale: about 24px) */}
              <Label x={OUT.x - 14} y={CH.base + 26} size={19} anchor="end" weight={600} color={READER} opacity={g(scene.withBL)}>
                with the bottleneck:
              </Label>
              <Label x={OUT.x - 14} y={CH.base + 48} size={19} anchor="end" weight={600} color={READER} opacity={g(scene.withBL)}>
                low, then rising
              </Label>
              {pen >= 0 && pen < 1 && <circle cx={chartXY(pen, penF)[0]} cy={chartXY(pen, penF)[1]} r={7} fill={penC} />}
            </g>
          )}
          <Label x={720} y={TUBE.y + 76} size={34} weight={700} color={BAD} opacity={g(scene.shortL)}>
            “generation shortcut”
          </Label>

          {/* the two fixes, picked out */}
          {g(scene.fixesL) > 0.001 && (
            <g>
              <Label x={720} y={112} size={32} weight={700} color={INK} opacity={g(scene.fixesL)}>
                Two fixes for drawing
              </Label>
              <ellipse cx={NECK_X} cy={PIPE_Y} rx={54} ry={27} fill="none" stroke={INK} strokeWidth={2.5} pathLength={1} strokeDasharray={`${ring1} 2`} opacity={0.8} />
              <g opacity={ring2}>
                <Lens s={s} x={FIX_LENS.x} y={FIX_LENS.y} r={FIX_LENS.r} seams={0} o={ring2} />
                <path d={`M${FIX_LENS.x + FIX_LENS.r * 0.7},${FIX_LENS.y + FIX_LENS.r * 0.7} L${OUT.x + 10},${OUT.y + 14}`} stroke="#dfe7f2" strokeWidth={1.5} opacity={0.5} />
              </g>
            </g>
          )}
          <Label x={48} y={SB - 214} size={28} anchor="start" weight={600} color={BAD} opacity={span(slip, 0, 0.5)}>
            Reading:
          </Label>
          <Label x={48} y={SB - 182} size={28} anchor="start" weight={600} color={BAD} opacity={span(slip, 0, 0.5)}>
            still slipping?
          </Label>
          {/* the trick chapter 4 opens on, promised beside the dimmed reader */}
          {g(scene.nextL) > 0.001 && (
            <g opacity={g(scene.nextL)}>
              <rect x={40} y={SB + 12} width={424} height={48} rx={24} fill="#16202c" stroke={READER} strokeOpacity={0.6} strokeWidth={2} />
              <Label x={252} y={SB + 45} size={26} weight={600} color={INK}>
                next trick: the masking game
              </Label>
            </g>
          )}
        </g>
      )}

      {/* the seams sketch: one plain gradient, written tile by tile */}
      {big > 0.001 && (
        <g opacity={big}>
          <CanvasLayer
            state={s}
            x={gx}
            y={GBIG.y}
            width={GBIG.size}
            height={GBIG.size}
            draw={(ctx) =>
              paintField(ctx, GBIG.size, 120, (u, v) => {
                const p = Math.min(NT - 1, Math.floor(v * NT)) * NT + Math.min(NT - 1, Math.floor(u * NT));
                const w = smooth(span(clamp((write * (NT * NT + DROP_F) - p) / DROP_F), 0.65, 1));
                const c = gradAt(u, v, seams);
                return [lerp(0.04, c[0], w), lerp(0.06, c[1], w), lerp(0.09, c[2], w)];
              })
            }
          />
          {/* the tile cuts: plain while the tiles are being written, faint after, gone once smoothed */}
          <g stroke="#c4ccd9" strokeWidth={1.5} opacity={lerp(0.55, 0.18, smooth(write)) * seams}>
            {Array.from({ length: NT - 1 }, (_, k) => {
              const v = GBIG.size * ((k + 1) / NT);
              return (
                <g key={k}>
                  <line x1={gx + v} y1={GBIG.y} x2={gx + v} y2={GBIG.y + GBIG.size} />
                  <line x1={gx} y1={GBIG.y + v} x2={gx + GBIG.size} y2={GBIG.y + v} />
                </g>
              );
            })}
          </g>
          <rect x={gx - 1.5} y={GBIG.y - 1.5} width={GBIG.size + 3} height={GBIG.size + 3} rx={3} fill="none" stroke="#c4ccd9" strokeWidth={2.5} />
          {sweep > 0.001 &&
            sweep < 0.999 &&
            [0, 1, 2].map((k) => {
              const u = clamp(sweep * 1.3 - k * 0.15);
              const x = lerp(gx - 80, gx + GBIG.size + 40, u);
              return (
                <g key={k} opacity={Math.sin(u * Math.PI)}>
                  <path d={`M${x},${GBIG.y - 30} L${x + 40},${GBIG.y - 50} L${x + 40},${GBIG.y + GBIG.size + 10} L${x},${GBIG.y + GBIG.size + 30} Z`} fill={`url(#${ID}-plate)`} />
                  <line x1={x + 20} y1={GBIG.y - 40} x2={x + 20} y2={GBIG.y + GBIG.size + 20} stroke="#e6fffb" strokeWidth={2} opacity={0.8} />
                </g>
              );
            })}
          <Label x={gx + GBIG.size / 2} y={GBIG.y - 26} size={32} color={INK} opacity={g(scene.threeL)}>
            3 smoothing layers
          </Label>
          <Label x={gx + GBIG.size / 2} y={GBIG.y + GBIG.size + 34} size={24} weight={600} color={INK}>
            each tile is a patch
          </Label>
          <Label x={gx + GBIG.size / 2} y={GBIG.y + GBIG.size + 62} size={20} weight={500} color={DIM}>
            a sketch, not model output
          </Label>

          {/* the head's last layer: tile-sized squares drop from it into the grid */}
          {headO > 0.001 && (
            <g opacity={headO}>
              <Head id={`${ID}-h`} x={hcx} base={HB} scale={HS} glow={1} flow={life * 0.5} />
              <rect x={hcx - 70} y={HB - 7} width={140} height={7} fill="#fffaf0" />
              <rect x={hcx - 76} y={HB - 12} width={152} height={16} rx={6} fill={HEAD} opacity={0.25 + 0.1 * Math.sin(life * 6)} />
              <Label x={hcx + 112} y={HB - 6} size={24} anchor="start" weight={600} color={HEAD} opacity={g(scene.lastL)}>
                the head's last layer
              </Label>
              {dropsO > 0.001 &&
                Array.from({ length: NT * NT }, (_, p) => {
                  const w = clamp((write * (NT * NT + DROP_F) - p) / DROP_F);
                  if (w <= 0 || w >= 0.65) return null;
                  const f = smooth(w / 0.65);
                  const tx = gx + (p % NT) * tileS;
                  const tyy = GBIG.y + Math.floor(p / NT) * tileS;
                  const sx = hcx - tileS / 2 + (tx + tileS / 2 - hcx) * 0.3;
                  const c = skyAt(((p % NT) + 0.5) / NT, (Math.floor(p / NT) + 0.5) / NT);
                  const fill = `rgb(${Math.round(clamp(c[0]) * 255)},${Math.round(clamp(c[1]) * 255)},${Math.round(clamp(c[2]) * 255)})`;
                  return <rect key={p} x={lerp(sx, tx, f)} y={lerp(HB, tyy, f)} width={tileS - 2} height={tileS - 2} fill={fill} stroke="#fffaf0" strokeWidth={1.5} opacity={dropsO * Math.min(1, w * 8)} />;
                })}
            </g>
          )}

          {/* the lens: where it looks, and what it sees */}
          {lens1 > 0.001 && (
            <g>
              <circle cx={markX} cy={markY} r={markR} fill="none" stroke="#dfe7f2" strokeWidth={3} opacity={lens1} />
              <path
                d={`M${markX + markR * 0.2},${markY - markR * 0.98} L${LENS1.x - LENS1.r * 0.2},${LENS1.y - LENS1.r * 0.98} M${markX + markR * 0.2},${markY + markR * 0.98} L${LENS1.x - LENS1.r * 0.2},${LENS1.y + LENS1.r * 0.98}`}
                stroke="#dfe7f2"
                strokeWidth={1.5}
                opacity={0.45 * lens1}
              />
            </g>
          )}
          <Lens s={s} x={LENS1.x} y={LENS1.y} r={LENS1.r} seams={1} o={lens1} />
          {lens1 > 0.001 && (
            <g opacity={lens1}>
              <path d={`M${LENS1.x - 9},${LENS1.y - LENS1.r - 22} L${LENS1.x + 9},${LENS1.y - LENS1.r - 22} L${LENS1.x},${LENS1.y - LENS1.r - 8} Z`} fill={BAD} />
              <path d={`M${LENS1.x - 9},${LENS1.y + LENS1.r + 22} L${LENS1.x + 9},${LENS1.y + LENS1.r + 22} L${LENS1.x},${LENS1.y + LENS1.r + 8} Z`} fill={BAD} />
              <Label x={LENS1.x} y={LENS1.y + LENS1.r + 56} size={28} weight={600} color={INK}>
                tile edge
              </Label>
            </g>
          )}
          <Lens s={s} x={LENS2.x} y={LENS2.y} r={LENS2.r} seams={0} o={lens2} />
          <Label x={LENS2.x} y={LENS2.y + LENS2.r + 56} size={28} weight={600} color={READER} opacity={lens2}>
            after 3 layers
          </Label>
        </g>
      )}

      {/* text rendering after a short run (an example): garbled, then closer but still wrong */}
      {g(scene.posters) > 0.001 && (
        <g opacity={g(scene.posters)}>
          <Label x={640} y={PY - 30} size={24} weight={600} color={INK}>
            asked for: OPEN · not model output
          </Label>
          <Poster s={s} x={PL_X} y={PY} cells={garbled} cell={PCELL} tint ink={g(scene.left)} shimmer={shimmer} />
          <Poster s={s} x={PR_X} y={PY} cells={closer} cell={PCELL} tint={false} ink={g(scene.right)} shimmer={shimmer} />
          <Label x={PL_X + (PC * PCELL) / 2} y={370} size={88} weight={800} color={BAD} opacity={g(scene.left)}>
            0.095
          </Label>
          <Label x={PR_X + (PC * PCELL) / 2} y={370} size={88} weight={800} color={AMBER} opacity={g(scene.right)}>
            0.275
          </Label>
          <Label x={640} y={444} size={28} weight={600} color={INK} opacity={g(scene.textL)}>
            drawing only · 30,000 steps (full: 310,000)
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

// Rendering the Rules, chapter 1: one example frame is coloured by depth, averaged, frozen-encoded and stamped
// with a geometry marker, becomes a coarse teal 4 × 7 token grid laid over a dense amber 15 × 26 one, is cleaned
// by the transformer, and comes out as a finished picture whose look comes from the reference.
import type { ReactElement } from 'react';
import { Camera, Timeline, cameraInterp, ease, MathLabel, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BLUE,
  BLUE_LIT,
  CELL_H,
  CELL_W,
  COLS,
  CastDefs,
  DIM,
  FRAME_H,
  FRAME_W,
  GEO,
  GEO_DEEP,
  GEO_LIT,
  GOLD,
  IMG,
  IMG_DEEP,
  IMG_LIT,
  INK,
  Label,
  MiniFrame,
  PaintedScene,
  ROSE,
  ROSE_LIT,
  ROWS,
  SOFT,
  Tag,
  VIOLET,
  VIOLET_LIT,
  arrowHead,
  blobGeom,
  bump,
  clamp01,
  colorPath,
  css,
  depthAt,
  depthT,
  greyOf,
  hash,
  hexRGB,
  lerp,
  mixRGB,
  normalAt,
  smooth,
  stag,
  ui,
} from './cast';
import type { RGB } from './cast';

const voice = voiceTrack(recording);
const UID = 'agentgarten-rendering-the-rules-1';

// ── layout ─────────────────────────────────────────────────────────────────
const HOME = { x: 640, y: 260, s: 1 };
const SLAB_X = 640;
const ICE = '#bfe3ff';
const WRONG = '#ff6a4d';

type Box = { x: number; y: number; s: number };

// ── data worked out once ───────────────────────────────────────────────────
const SHIFT_END = 1;
/** colourised depth and normals of the moved scene, and their 4 × 4 averages (2 × 3 tiles) */
const colourCells: RGB[][] = Array.from({ length: ROWS }, (_, i) =>
  Array.from({ length: COLS }, (_, j) => colorPath(depthT(depthAt(i, j, SHIFT_END)))),
);
const normalCells: RGB[][] = Array.from({ length: ROWS }, (_, i) => Array.from({ length: COLS }, (_, j) => normalAt(i, j, SHIFT_END)));
const poolOf = (f: RGB[][]): RGB[][] =>
  Array.from({ length: 2 }, (_, a) =>
    Array.from({ length: 3 }, (_, b) => {
      const acc: RGB = [0, 0, 0];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const c = f[a * 4 + i][b * 4 + j];
          acc[0] += c[0] / 16;
          acc[1] += c[1] / 16;
          acc[2] += c[2] / 16;
        }
      return acc;
    }),
  );
const POOL_D = poolOf(colourCells);
const POOL_N = poolOf(normalCells);
const lum = (c: RGB) => 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2];
const V_DEEP = hexRGB('#3a2a7a');
const V_LIT = hexRGB(VIOLET_LIT);
const latentOf = (c: RGB, lift: number): RGB => mixRGB(V_DEEP, V_LIT, clamp01(0.15 + lum(c) * 0.9 + lift));
const LAT_D = POOL_D.map((r) => r.map((c) => latentOf(c, 0)));
const LAT_N = POOL_N.map((r) => r.map((c) => latentOf(c, 0.08)));
const LAT_M = LAT_D.map((r, a) => r.map((c, b) => mixRGB(c, LAT_N[a][b], 0.5)));
const TEAL_M = LAT_M.map((r) => r.map((c) => mixRGB(hexRGB(GEO_DEEP), hexRGB(GEO_LIT), clamp01((lum(c) - 0.25) * 1.6))));
/** arbitrary labels: a jumble of unrelated colours */
const JUMBLE = ['#e6194b', '#3cb44b', '#ffe119', '#4363d8', '#f58231', '#911eb4', '#46f0f0', '#f032e6'].map(hexRGB);

// token grids at 480 × 832 output
const GR = 4;
const GC = 7;
const IR = 15;
const IC = 26;
const G_W = FRAME_W / GC;
const G_H = FRAME_H / GR;
const I_W = FRAME_W / IC;
const I_H = FRAME_H / IR;
const HI = { r: 1, c: 2 }; // the teal cell that lights up

// ── timeline ───────────────────────────────────────────────────────────────
const NAMES = [
  'life', 'frameIn', 'shift', 'simLabel', 'renLabel', 'scanIn', 'paint', 'exLabel',
  'depthLabel', 'nOut', 'textIn', 'refIn', 'anchor', 'l1Out',
  'colorP', 'strip', 'scramble', 'cross', 'l2Out',
  'pool', 'poolLabel', 'slab', 'latLabel', 'chunkLabel', 'l3Out',
  'split', 'merge', 'avgLabel', 'proj', 'projLabel', 'gTag', 'teal', 'markLabel', 'l4Out',
  'deckOut', 'bgDim', 'resLabel', 'gGrow', 'iGrow', 'counts', 'overlay', 'sideNums', 'extentLabel', 'hi', 'stamp', 'coarse', 'l6Out',
  'housing', 'read', 'noise', 'clean', 'vel', 'readOnly', 'l7Out',
  'final', 'outline', 'geoLabel', 'warm', 'refLabel', 'spinNote', 'ghosts',
] as const;
type Num = (typeof NAMES)[number];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 300, k: 1 }, cameraInterp);
  const deck = tl.channel<Box>('deck', HOME);
  const nOff = tl.channel('nOff', { x: 0, y: 0 });
  const rPos = tl.channel<Box>('rPos', { x: 1420, y: 230, s: 0.8 });
  const vb = tl.channel('vb', 5000);
  const tealX = tl.channel('tealX', -2000);
  const projX = tl.channel('projX', -2000);
  const ch = {} as Record<Num, ChannelRef<number>>;
  for (const n of NAMES) ch[n] = tl.channel(n, 0);
  const go = (n: Num, at: number, dur = 0.6, e = ease.enter, to = 1) => tl.tween(ch[n], to, { at, dur, ease: e });
  const D = voice.duration;

  go('life', 0, D, ease.linear);
  tl.tween(cam, { x: 640, y: 300, k: 1.035 }, { at: 0, dur: D, ease: ease.linear });

  // line 0: the simulator moves the blob; the renderer paints the next frame
  go('frameIn', 0.05, 0.5);
  go('exLabel', 0.3, 0.5);
  go('simLabel', voice.on(0, 'simulator') - 0.05, 0.5);
  go('shift', voice.on(0, 'decide'), 1.4, ease.move);
  go('renLabel', voice.on(0, "renderer's") - 0.1, 0.5);
  go('scanIn', voice.on(0, "renderer's"), 0.5);
  go('paint', voice.on(0, 'geometry'), voice.after(0, 'frame') - voice.on(0, 'geometry') - 0.1, ease.move);

  // line 1: the four inputs
  go('simLabel', voice.at(1) - 0.3, 0.4, ease.enter, 0);
  go('renLabel', voice.at(1) - 0.3, 0.4, ease.enter, 0);
  go('scanIn', voice.at(1) - 0.3, 0.4, ease.enter, 0);
  tl.tween(deck, { x: 288, y: 300, s: 0.7 }, { at: voice.on(1, 'takes'), dur: 1.0, ease: ease.move });
  go('paint', voice.on(1, 'depth') - 0.1, 0.7, ease.move, 0);
  go('depthLabel', voice.on(1, 'depth') - 0.05, 0.5);
  go('nOut', voice.on(1, 'surface') - 0.05, 0.9, ease.move);
  tl.tween(nOff, { x: 160, y: -94 }, { at: voice.on(1, 'surface') - 0.05, dur: 0.9, ease: ease.move });
  go('textIn', voice.on(1, 'text') - 0.1, 0.6, ease.move);
  go('refIn', voice.on(1, 'clean') - 0.05, 0.7, ease.move);
  go('anchor', voice.on(1, 'anchors') - 0.05, 0.5, ease.pop);
  const l1out = voice.end(1) + 0.55;
  go('l1Out', l1out, 0.5);
  tl.tween(nOff, { x: 0, y: 0 }, { at: l1out, dur: 0.6, ease: ease.move });
  go('nOut', l1out + 0.3, 0.3, ease.enter, 0);
  tl.tween(deck, HOME, { at: l1out, dur: 0.85, ease: ease.move });

  // line 2: depth becomes colour along a fixed path, not arbitrary labels
  go('colorP', voice.on(2, 'becomes') - 0.05, 1.1, ease.move);
  go('strip', voice.on(2, 'fixed'), 0.9, ease.draw);
  go('scramble', voice.on(2, 'instead'), 0.35, ease.enter);
  go('cross', voice.on(2, 'arbitrary') - 0.05, 0.4, ease.pop);
  go('scramble', voice.end(2) + 0.05, 0.5, ease.move, 0);
  go('cross', voice.end(2) + 0.05, 0.4, ease.enter, 0);
  go('l2Out', voice.end(2) + 0.25, 0.5);

  // line 3: average 4 × 4, shrink, frozen encoder, latent patches
  go('pool', voice.on(3, 'spatial'), 1.3, ease.move);
  go('poolLabel', voice.on(3, 'averaging') - 0.1, 0.5);
  tl.tween(nOff, { x: 14, y: 14 }, { at: voice.on(3, 'shrinks'), dur: 0.8, ease: ease.move });
  go('nOut', voice.on(3, 'shrinks'), 0.5);
  tl.tween(deck, { x: 300, y: 270, s: 0.55 }, { at: voice.on(3, 'shrinks'), dur: 1.0, ease: ease.move });
  go('slab', voice.on(3, 'frozen') - 0.1, 0.7, ease.move);
  go('poolLabel', voice.on(3, 'frozen') - 0.1, 0.4, ease.enter, 0);
  tl.set(vb, SLAB_X, voice.on(3, 'frozen'));
  tl.tween(deck, { x: 985, y: 270, s: 0.55 }, { at: voice.on(3, 'frozen') + 0.3, dur: voice.on(3, 'latent') + 0.3 - (voice.on(3, 'frozen') + 0.3), ease: ease.move });
  go('latLabel', voice.on(3, 'latent') - 0.05, 0.5);
  tl.set(vb, -5000, voice.on(3, 'latent') + 0.5);
  go('chunkLabel', voice.on(3, 'small chunks') - 0.1, 0.5);
  go('l3Out', voice.end(3) + 0.3, 0.5);

  // line 4: depth and normal patches averaged, shared projection, geometry marker
  tl.tween(deck, { x: 640, y: 250, s: 0.72 }, { at: voice.end(3) + 0.35, dur: 1.0, ease: ease.move });
  go('split', voice.on(4, 'depth') + 0.1, 0.8, ease.move);
  go('merge', voice.on(4, 'averaged') - 0.05, 0.9, ease.move);
  go('avgLabel', voice.on(4, 'averaged') + 0.3, 0.5);
  go('projLabel', voice.on(4, 'shared') - 0.1, 0.5);
  go('proj', voice.on(4, 'shared'), 1.1, ease.linear);
  tl.set(projX, 0, voice.on(4, 'shared'));
  go('gTag', voice.on(4, 'learned') - 0.05, 0.7, ease.linear);
  go('teal', voice.on(4, 'learned') + 0.15, 0.8, ease.move);
  go('markLabel', voice.on(4, 'geometry') - 0.1, 0.5);
  tl.set(tealX, 0, voice.on(4, 'learned'));
  go('l4Out', voice.end(4) + 0.4, 0.5);

  // line 5: 28 geometry tokens beside 390 image tokens at 480 × 832
  tl.tween(deck, { x: 340, y: 230, s: 0.8 }, { at: voice.on(5, 'output') - 0.1, dur: 1.1, ease: ease.move });
  go('bgDim', voice.on(5, 'output'), 0.9);
  go('resLabel', voice.on(5, 'resolution') - 0.1, 0.5);
  go('gGrow', voice.on(5, 'twenty-eight') - 0.05, 0.95, ease.linear);
  go('deckOut', voice.on(5, 'twenty-eight'), 0.6);
  tl.tween(rPos, { x: 940, y: 230, s: 0.8 }, { at: voice.on(5, 'beside') - 0.1, dur: 0.6, ease: ease.move });
  go('iGrow', voice.on(5, 'three'), voice.after(5, 'ninety') - voice.on(5, 'three'), ease.linear);
  go('counts', voice.on(5, 'twenty-eight') - 0.05, 0.4);

  // line 6: same extent, same time; coarse
  go('resLabel', voice.at(6) - 0.2, 0.4, ease.enter, 0);
  tl.tween(deck, HOME, { at: voice.on(6, 'share') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(rPos, HOME, { at: voice.on(6, 'share') - 0.1, dur: 1.2, ease: ease.move });
  go('overlay', voice.on(6, 'share') - 0.1, 1.2, ease.move);
  go('sideNums', voice.on(6, 'share') - 0.1, 1.2, ease.move);
  go('extentLabel', voice.on(6, 'same') - 0.05, 0.5);
  go('hi', voice.on(6, 'extent') - 0.1, 0.6);
  go('stamp', voice.on(6, 'time') - 0.05, 0.45, ease.pop);
  go('coarse', voice.on(6, 'much') - 0.05, 0.5);
  go('hi', voice.on(6, 'much') - 0.15, 0.3, ease.enter, 0);
  go('counts', voice.end(6) + 0.3, 0.5, ease.enter, 0);
  go('l6Out', voice.at(7) + 0.5, 0.5);

  // line 7: the transformer reads both; only the image tokens give the velocity
  go('housing', voice.on(7, 'transformer') - 0.1, 0.8, ease.move);
  go('read', voice.on(7, 'reads'), voice.after(7, 'together') - voice.on(7, 'reads'), ease.linear);
  go('noise', voice.on(7, 'noisy') - 0.05, 0.6);
  go('vel', voice.on(7, 'produce'), 0.9, ease.draw);
  go('readOnly', voice.on(7, 'produce') + 0.2, 0.5);
  go('clean', voice.on(7, 'clean'), 1.9, ease.linear);
  go('l7Out', voice.at(8) + 0.05, 0.6);

  // line 8: the finished frame; geometry gives shape, reference and text give the look; earlier frames?
  go('final', voice.at(8), 0.9, ease.move);
  go('outline', voice.on(8, 'geometry') + 0.1, 1.1, ease.draw);
  go('geoLabel', voice.on(8, 'guides') - 0.1, 0.5);
  go('warm', voice.on(8, 'reference') - 0.05, 1.3, ease.move);
  go('refLabel', voice.on(8, 'reference') - 0.05, 0.5);
  go('spinNote', voice.on(8, 'appearance'), 0.5);
  go('geoLabel', voice.on(8, 'remembering') - 0.3, 0.4, ease.enter, 0);
  go('spinNote', voice.on(8, 'remembering') - 0.3, 0.4, ease.enter, 0);
  go('ghosts', voice.on(8, 'remembering'), 1.2, ease.move);

  return { tl, cam, deck, nOff, rPos, vb, tealX, projX, ch };
}
const scene = buildScene();

// ── drawing helpers ────────────────────────────────────────────────────────
const boxOf = (b: Box) => ({ x0: b.x - (FRAME_W * b.s) / 2, y0: b.y - (FRAME_H * b.s) / 2, w: FRAME_W * b.s, h: FRAME_H * b.s });

interface LayerLook {
  kind: 'depth' | 'normal';
  shift: number;
  colorP: number;
  scramble: number;
  pool: number;
  latent: (b: number, a: number) => number;
  merge: number;
  teal: (b: number, a: number) => number;
  flash: (b: number) => number;
}

/** One layer of the deck: the frame as 8 × 12 cells that can be coloured, pooled into 2 × 3 tiles, encoded and tagged. */
function Layer({ box, look, opacity }: { box: Box; look: LayerLook; opacity: number }) {
  if (opacity <= 0.01) return null;
  const { x0, y0 } = boxOf(box);
  const p1 = clamp01(look.pool / 0.6);
  const p2 = clamp01((look.pool - 0.4) / 0.6);
  const cells: ReactElement[] = [];
  if (p2 < 0.99) {
    for (let i = 0; i < ROWS; i++)
      for (let j = 0; j < COLS; j++) {
        let c: RGB;
        if (look.kind === 'depth') {
          const d = depthAt(i, j, look.shift);
          const wave = clamp01(look.colorP * (COLS + 5) - j - (ROWS - 1 - i) * 0.3);
          c = mixRGB(greyOf(d), colorPath(depthT(d)), smooth(wave));
          if (look.scramble > 0.01) c = mixRGB(c, JUMBLE[Math.floor(hash(i, j, 3) * JUMBLE.length)], look.scramble);
        } else c = normalAt(i, j, look.shift);
        const a = Math.floor(i / 4);
        const b = Math.floor(j / 4);
        const avg = look.kind === 'depth' ? POOL_D[a][b] : POOL_N[a][b];
        c = mixRGB(c, avg, p1);
        const bcx = (b * 4 + 2) * CELL_W;
        const bcy = (a * 4 + 2) * CELL_H;
        const ccx = lerp((j + 0.5) * CELL_W, bcx, p1 * 0.5);
        const ccy = lerp((i + 0.5) * CELL_H, bcy, p1 * 0.5);
        const w = (CELL_W - 4) * lerp(1, 0.62, p1);
        const h = (CELL_H - 4) * lerp(1, 0.62, p1);
        cells.push(<rect key={`${i}-${j}`} x={ccx - w / 2} y={ccy - h / 2} width={w} height={h} rx={5} fill={css(c)} opacity={1 - p2} />);
      }
  }
  const tiles: ReactElement[] = [];
  if (p2 > 0.01) {
    const tw = 4 * CELL_W - 14;
    const th = 4 * CELL_H - 14;
    for (let a = 0; a < 2; a++)
      for (let b = 0; b < 3; b++) {
        const base = look.kind === 'depth' ? POOL_D[a][b] : POOL_N[a][b];
        const lat = look.kind === 'depth' ? LAT_D[a][b] : LAT_N[a][b];
        let c = mixRGB(base, lat, look.latent(b, a));
        c = mixRGB(c, LAT_M[a][b], look.merge);
        c = mixRGB(c, TEAL_M[a][b], look.teal(b, a));
        c = mixRGB(c, [1, 1, 1], 0.35 * look.flash(b));
        const s = lerp(0.55, 1, p2);
        const cx = (b * 4 + 2) * CELL_W;
        const cy = (a * 4 + 2) * CELL_H;
        tiles.push(
          <g key={`t${a}${b}`}>
            <rect x={cx - (tw * s) / 2} y={cy - (th * s) / 2} width={tw * s} height={th * s} rx={16} fill={css(c)} opacity={p2} />
            <rect x={cx - (tw * s) / 2 + 6} y={cy - (th * s) / 2 + 6} width={tw * s - 12} height={(th * s) * 0.32} rx={11} fill="#ffffff" opacity={0.09 * p2} />
          </g>,
        );
      }
  }
  return (
    <g opacity={opacity} transform={`translate(${x0},${y0}) scale(${box.s})`}>
      <rect x={-6} y={-6} width={FRAME_W + 12} height={FRAME_H + 12} rx={26} fill="#121722" stroke="#2c3445" strokeWidth={2} opacity={1 - p2} />
      {cells}
      {tiles}
    </g>
  );
}

function TextCard({ cx, cy, opacity }: { cx: number; cy: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={cx - 100} y={cy - 36} width={200} height={72} rx={12} fill="#e9edf3" stroke="#9aa4b4" strokeWidth={2} />
      {[0, 1].map((k) => (
        <rect key={k} x={cx - 80} y={cy - 16 + k * 22} width={k ? 110 : 160} height={10} rx={5} fill="#6b7588" />
      ))}
    </g>
  );
}

function AnchorGlyph({ x, y, size, opacity }: { x: number; y: number; size: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const s = size;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`} stroke={GOLD} strokeWidth={s * 0.11} fill="none" strokeLinecap="round">
      <circle cx={0} cy={-s * 0.42} r={s * 0.12} />
      <line x1={0} y1={-s * 0.3} x2={0} y2={s * 0.45} />
      <line x1={-s * 0.25} y1={-s * 0.12} x2={s * 0.25} y2={-s * 0.12} />
      <path d={`M ${-s * 0.42} ${s * 0.12} Q ${-s * 0.36} ${s * 0.45} 0 ${s * 0.45} Q ${s * 0.36} ${s * 0.45} ${s * 0.42} ${s * 0.12}`} />
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const v = (n: Num) => s.get(scene.ch[n]);
  const cam = s.get(scene.cam);
  const deck = s.get(scene.deck);
  const nOff = s.get(scene.nOff);
  const rPos = s.get(scene.rPos);
  const vb = s.get(scene.vb);
  const tealX0 = s.get(scene.tealX);
  const projX0 = s.get(scene.projX);
  const life = v('life');
  const step = Math.floor(life * 400);

  const frameIn = v('frameIn');
  const shift = v('shift');
  const split = v('split');
  const merge = v('merge');
  const D = boxOf(deck);
  // depth layer up, normal layer down while split (line 4)
  const sepX = 248 * smooth(split) * (1 - merge);
  const depthBox: Box = { x: deck.x - sepX, y: deck.y, s: deck.s };
  const normBox: Box = { x: deck.x + nOff.x * (1 - split) + sepX, y: deck.y + nOff.y * (1 - split), s: deck.s };
  const tileLeft = (b: Box, bi: number) => boxOf(b).x0 + bi * 4 * CELL_W * b.s;
  const tileW = 4 * CELL_W * deck.s;
  const latentFor = (b: Box) => (bi: number) => clamp01((tileLeft(b, bi) + tileW - vb) / tileW);
  const proj = v('proj');
  const projBand = D.x0 - 60 + proj * (D.w + 120);
  const flashFor = (bi: number) => (projX0 > -1000 && proj > 0 && proj < 1 ? bump((projBand - tileLeft(depthBox, bi)) / tileW) : 0);
  const tealP = v('teal');
  const tealFor = (bi: number) => (tealX0 > -1000 ? clamp01(tealP * 3.4 - bi * 1.2) : 0);
  const deckOut = v('deckOut');
  const deckOpacity = frameIn * (1 - deckOut);

  const look = (kind: 'depth' | 'normal', b: Box): LayerLook => ({
    kind,
    shift,
    colorP: v('colorP'),
    scramble: v('scramble'),
    pool: v('pool'),
    latent: latentFor(b),
    merge,
    teal: tealFor,
    flash: flashFor,
  });

  // the painted picture over the deck (line 0 wipe)
  const paint = v('paint');
  const scanIn = v('scanIn');

  // union box of the deck's visible layers, for the example label
  const nOut = v('nOut');
  const nb = boxOf(normBox);
  const db = boxOf(depthBox);
  const unionRight = nOut > 0.5 ? Math.max(db.x0 + db.w, nb.x0 + nb.w) : db.x0 + db.w;
  const unionTop = nOut > 0.5 ? Math.min(db.y0, nb.y0) : db.y0;

  // token grids
  const gGrow = v('gGrow');
  const iGrow = v('iGrow');
  const bgDim = v('bgDim');
  const overlay = v('overlay');
  const noise = v('noise');
  const clean = v('clean');
  const noiseNow = noise * (1 - Math.min(4, Math.floor(clean * 4 + 0.0001)) / 4);
  const final = v('final');
  const l7Out = v('l7Out');
  const gridsOpacity = 1 - final;
  const gCount = Math.round(28 * clamp01(gGrow * 1.04));
  const iCount = Math.round(390 * clamp01(iGrow * 1.03));

  const gb = boxOf(deck);
  const rb = boxOf(rPos);

  return (
    <Camera {...cam}>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-strip`} x1="0" y1="0" x2="1" y2="0">
          {Array.from({ length: 29 }, (_, k) => (
            <stop key={k} offset={k / 28} stopColor={css(colorPath(k / 28))} />
          ))}
        </linearGradient>
        <linearGradient id={`${UID}-slab`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9fd2ff" stopOpacity="0.05" />
          <stop offset="0.5" stopColor="#d8efff" stopOpacity="0.38" />
          <stop offset="1" stopColor="#9fd2ff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={`${UID}-band`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${UID}-read`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9c4ff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#c9c4ff" stopOpacity="0.4" />
          <stop offset="1" stopColor="#c9c4ff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${UID}-paint`}>
          <rect x={0} y={-10} width={FRAME_W * paint} height={FRAME_H + 20} />
        </clipPath>
        <clipPath id={`${UID}-hi`}>
          <rect x={HI.c * G_W} y={HI.r * G_H} width={G_W} height={G_H} />
        </clipPath>
      </defs>

      {/* ── ghosts of earlier frames (line 8) ─────────────────────────── */}
      {v('ghosts') > 0.01 &&
        [3, 2, 1].map((k) => {
          const g = v('ghosts');
          const off = [0, 92, 170, 236][k] * smooth(g);
          const sc = 1 - 0.1 * k;
          const bx = HOME.x - off;
          const w = FRAME_W * sc;
          const h = FRAME_H * sc;
          return (
            <g key={k} opacity={clamp01(g * 1.5) * (1 - 0.18 * k)}>
              <g transform={`translate(${bx - w / 2},${HOME.y - h / 2}) scale(${sc})`}>
                <PaintedScene uid={UID} shift={1 - 0.33 * k} warm={0.6} />
                <rect x={0} y={0} width={FRAME_W} height={FRAME_H} rx={22} fill="#1d3570" opacity={0.45} />
              </g>
              <rect x={bx - w / 2} y={HOME.y - h / 2} width={w} height={h} rx={22 * sc} fill="none" stroke={BLUE_LIT} strokeWidth={3} />
            </g>
          );
        })}

      {/* ── the deck: depth layer in front, normals behind ─────────────── */}
      {deckOpacity > 0.01 && (
        <g>
          <Layer box={normBox} look={look('normal', normBox)} opacity={deckOpacity * nOut * (1 - v('l4Out') * 0) * (1 - merge * 0.999)} />
          <Layer box={depthBox} look={look('depth', depthBox)} opacity={deckOpacity} />
          {/* line 0: the renderer paints the next frame */}
          {paint > 0.005 && (
            <g transform={`translate(${D.x0},${D.y0}) scale(${deck.s})`}>
              <g clipPath={`url(#${UID}-paint)`}>
                <PaintedScene uid={UID} shift={shift} />
              </g>
            </g>
          )}
          {scanIn * (paint < 0.995 ? 1 : 1 - clamp01((paint - 0.995) * 200)) > 0.01 && (
            <g opacity={scanIn}>
              <rect x={D.x0 + D.w * paint - 3} y={D.y0 - 14} width={6} height={D.h + 28} rx={3} fill="#ffffff" opacity={0.9} />
              <ellipse cx={D.x0 + D.w * paint} cy={deck.y} rx={26} ry={D.h * 0.6} fill={`url(#${UID}-glow-white)`} />
            </g>
          )}
          {/* line 4: the projection band and the G tags */}
          {proj > 0.01 && proj < 0.999 && projX0 > -1000 && (
            <g>
              <rect x={projBand - 40} y={D.y0 - 24} width={80} height={D.h + 48} fill={`url(#${UID}-band)`} />
              <rect x={projBand - 2} y={D.y0 - 24} width={4} height={D.h + 48} rx={2} fill="#ffffff" opacity={0.9} />
            </g>
          )}
          {v('gTag') > 0.01 &&
            deckOpacity > 0.01 &&
            Array.from({ length: 6 }, (_, k) => {
              const a = Math.floor(k / 3);
              const b = k % 3;
              const u = stag(v('gTag'), b + a * 0.5, 4, 1);
              if (u <= 0) return null;
              const tx = D.x0 + (b * 4 + 0.62) * CELL_W * deck.s;
              const ty = D.y0 + (a * 4 + 0.62) * CELL_H * deck.s;
              const sc = 1 + 0.6 * bump(u) * (1 - u);
              return <Tag key={k} x={tx} y={ty} letter="G" size={26 * sc} opacity={clamp01(u * 2) * deckOpacity} />;
            })}
        </g>
      )}

      {/* ── the frozen encoder slab (line 3) ──────────────────────────── */}
      {v('slab') * (1 - v('l3Out')) > 0.01 && (
        <g opacity={1 - v('l3Out')}>
          {(() => {
            const sl = v('slab');
            const hh = 150 * smooth(sl);
            return (
              <g>
                <rect x={SLAB_X - 30} y={270 - hh} width={60} height={hh * 2} rx={14} fill={`url(#${UID}-slab)`} stroke={ICE} strokeOpacity={0.7} strokeWidth={2.5} />
                {Array.from({ length: 9 }, (_, k) => {
                  const yy = 270 - hh + ((k + 0.5) / 9) * hh * 2;
                  const dx = Math.sin(life * 30 + k * 1.7) * 6;
                  return <path key={k} d={`M ${SLAB_X - 16 + dx} ${yy} l 8 -7 l 8 7 l 8 -7`} fill="none" stroke={ICE} strokeOpacity={0.45 * sl} strokeWidth={1.6} />;
                })}
                <Label x={SLAB_X} y={96} size={30} color={ICE} opacity={sl}>frozen encoder</Label>
                <Label x={SLAB_X} y={466} size={24} color={ICE} opacity={sl} weight={500}>fixed, not learning</Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* ── example label, beside the deck ─────────────────────────────── */}
      {(() => {
        const o = frameIn * (1 - v('deckOut')) * (1 - v('l4Out')) * (1 - split) * (1 - clamp01(v('slab') * 3) * (1 - v('l3Out')));
        return (
          <Label x={unionRight} y={unionTop - 18} size={22} color={DIM} anchor="end" weight={500} opacity={o}>
            an example scene
          </Label>
        );
      })()}
      {/* example label again in line 8 */}
      <Label x={HOME.x + FRAME_W / 2} y={HOME.y - FRAME_H / 2 - 18} size={22} color={DIM} anchor="end" weight={500} opacity={final}>
        an example scene
      </Label>

      {/* ── line 0 labels ─────────────────────────────────────────────── */}
      <Label x={D.x0} y={D.y0 + D.h + 48} size={28} anchor="start" opacity={v('simLabel')}>
        <tspan fill={SOFT}>simulator:</tspan> where things move
      </Label>
      <Label x={D.x0} y={D.y0 - 22} size={28} anchor="start" opacity={v('renLabel')}>
        <tspan fill={SOFT}>renderer:</tspan> the next picture
      </Label>
      {/* motion trail for the blob's move */}
      {shift > 0.02 && shift < 0.98 && (
        <g opacity={bump(shift) * 0.9}>
          {(() => {
            const b0 = blobGeom(0);
            const b1 = blobGeom(shift);
            const y = D.y0 + b0.cy * deck.s;
            return (
              <g>
                <line x1={D.x0 + b0.cx * deck.s} y1={y} x2={D.x0 + b1.cx * deck.s + 40} y2={y} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
                <path d={arrowHead(D.x0 + b1.cx * deck.s + 44, y, 0, 16)} fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
              </g>
            );
          })()}
        </g>
      )}

      {/* ── line 1: inputs ────────────────────────────────────────────── */}
      {(() => {
        const out = v('l1Out');
        const dl = v('depthLabel') * (1 - out);
        const ti = v('textIn');
        const ri = v('refIn');
        const tx = 1080 + 260 * (1 - smooth(ti)) + 200 * out;
        const rx = 1080 + 260 * (1 - smooth(ri)) + 200 * out;
        return (
          <g>
            <Label x={db.x0} y={db.y0 + db.h + 40} size={26} anchor="start" opacity={dl}>
              <tspan fill={SOFT}>depth:</tspan> distance from camera
            </Label>
            <Label x={nb.x0 + nb.w + 18} y={nb.y0 + 150} size={26} anchor="start" opacity={nOut * (1 - out) * clamp01(split < 0.01 ? 1 : 0) * (deck.s > 0.65 ? 1 : 0)}>
              <tspan fill={SOFT}>normals:</tspan>
            </Label>
            <Label x={nb.x0 + nb.w + 18} y={nb.y0 + 182} size={26} anchor="start" opacity={nOut * (1 - out) * (deck.s > 0.65 ? 1 : 0)}>
              which way a
            </Label>
            <Label x={nb.x0 + nb.w + 18} y={nb.y0 + 214} size={26} anchor="start" opacity={nOut * (1 - out) * (deck.s > 0.65 ? 1 : 0)}>
              surface faces
            </Label>
            <TextCard cx={tx} cy={150} opacity={ti * (1 - out)} />
            <Label x={tx} y={98} size={28} opacity={ti * (1 - out)}>text</Label>
            <MiniFrame uid={UID} cx={rx} cy={320} w={200} kind="ref" opacity={ri * (1 - out)} glow={0.35 * ri} />
            <AnchorGlyph x={rx - 100} y={262} size={40} opacity={v('anchor') * (1 - out)} />
            <Label x={rx} y={414} size={26} opacity={ri * (1 - out)}>reference frame,</Label>
            <Label x={rx} y={446} size={26} opacity={ri * (1 - out)}>
              <tspan fill={GOLD}>clean</tspan>, never noisy
            </Label>
          </g>
        );
      })()}

      {/* ── line 2: the fixed colour path ─────────────────────────────── */}
      {(() => {
        const st = v('strip') * (1 - v('l2Out'));
        if (st <= 0.01) return null;
        const x0 = 380;
        const w = 520;
        const y = 474;
        return (
          <g opacity={1 - v('l2Out')}>
            <rect x={x0} y={y} width={w * v('strip')} height={28} rx={8} fill={`url(#${UID}-strip)`} />
            <rect x={x0} y={y} width={w} height={28} rx={8} fill="none" stroke="#ffffff" strokeOpacity={0.35 * st} strokeWidth={2} />
            <Label x={x0 - 14} y={y + 24} size={28} anchor="end" opacity={st}>near</Label>
            <Label x={x0 + w + 14} y={y + 24} size={28} anchor="start" opacity={st}>far</Label>
            <MathLabel tex={'t = 1 - \\left(1 + d/10\\right)^{-2}'} x={1104} y={262} fontSize={24} color={INK} opacity={clamp01(st * 1.4 - 0.3)} anchor="middle" />
          </g>
        );
      })()}
      {v('cross') > 0.01 && (
        <g opacity={v('cross')}>
          <path d={`M ${HOME.x - 120} ${HOME.y - 120} L ${HOME.x + 120} ${HOME.y + 120} M ${HOME.x + 120} ${HOME.y - 120} L ${HOME.x - 120} ${HOME.y + 120}`} stroke={WRONG} strokeWidth={18} strokeLinecap="round" />
          <Label x={1100} y={140} size={28} color={WRONG}>arbitrary labels</Label>
        </g>
      )}

      {/* ── line 3 labels ─────────────────────────────────────────────── */}
      <Label x={deck.x} y={D.y0 + D.h + 46} size={28} opacity={v('poolLabel')}>
        average 4 × 4 cells → 1
      </Label>
      <Label x={985} y={142} size={30} color={VIOLET_LIT} opacity={v('latLabel') * (1 - v('l3Out'))}>
        latent patches
      </Label>
      <Label x={985} y={414} size={26} opacity={v('chunkLabel') * (1 - v('l3Out'))}>
        <tspan fill={VIOLET_LIT}>patch</tspan> = compressed video chunk
      </Label>

      {/* ── line 4 labels ─────────────────────────────────────────────── */}
      {(() => {
        const o4 = 1 - v('l4Out');
        const names = split * (1 - clamp01(merge * 1.6));
        return (
          <g>
            <Label x={deck.x - sepX} y={D.y0 - 22} size={30} opacity={names}>depth</Label>
            <Label x={deck.x + sepX} y={D.y0 - 22} size={30} opacity={names}>normal</Label>
            <Label x={D.x0 + D.w + 30} y={deck.y - 20} size={30} anchor="start" opacity={v('avgLabel') * o4}>
              (depth + normal) ÷ 2
            </Label>
            <Label x={deck.x} y={D.y0 + D.h + 48} size={28} opacity={v('projLabel') * o4}>
              same projection as images
            </Label>
            <Label x={D.x0 + D.w + 30} y={deck.y + 36} size={30} anchor="start" color={GEO_LIT} opacity={v('markLabel') * o4}>
              geometry marker G
            </Label>
          </g>
        );
      })()}

      {/* ── token grids (lines 5 to 7) ─────────────────────────────────── */}
      {gridsOpacity > 0.01 && (bgDim > 0.01 || gGrow > 0) && (
        <g opacity={gridsOpacity}>
          {/* the amber image grid */}
          {rPos.x < 1400 && (
            <g>
              <g transform={`translate(${rb.x0},${rb.y0}) scale(${rPos.s})`}>
                <PaintedScene uid={UID} shift={1} opacity={0.4 * (1 - overlay)} />
                <rect x={0} y={0} width={FRAME_W} height={FRAME_H} rx={22} fill="#141925" opacity={0.5 + 0.3 * overlay} />
                {Array.from({ length: IR * IC }, (_, k) => {
                  const r = Math.floor(k / IC);
                  const c = k % IC;
                  const u = stag(iGrow, r + c * 0.04, IR, 2);
                  if (u <= 0) return null;
                  const h = hash(r, c, step);
                  const n = noiseNow * (0.55 + 0.45 * hash(r, c, 7));
                  const base = hexRGB(IMG);
                  const nc: RGB = h > 0.5 ? [0.95, 0.93, 0.88] : [0.08, 0.07, 0.06];
                  const col = mixRGB(base, nc, n * (0.35 + 0.6 * hash(c, r, step + 1)));
                  const sz = (I_W - 5) * smooth(u);
                  const inHi = r >= 3 && r <= 7 && c >= 7 && c <= 11;
                  return (
                    <rect key={k} x={(c + 0.5) * I_W - sz / 2} y={(r + 0.5) * I_H - sz / 2} width={sz} height={sz} rx={3} fill={css(col)} opacity={inHi ? 1 : 1 - 0.6 * v('hi')} />
                  );
                })}
                {/* one teal cell's worth of image tokens lights up */}
                {v('hi') > 0.01 && (
                  <g clipPath={`url(#${UID}-hi)`} opacity={v('hi')}>
                    {Array.from({ length: 5 * 5 }, (_, k) => {
                      const r = 3 + Math.floor(k / 5);
                      const c = 7 + (k % 5);
                      return <rect key={k} x={c * I_W + 2.5} y={r * I_H + 2.5} width={I_W - 5} height={I_H - 5} rx={3} fill={IMG_LIT} />;
                    })}
                  </g>
                )}
              </g>
              <rect x={rb.x0} y={rb.y0} width={rb.w} height={rb.h} rx={22 * rPos.s} fill="none" stroke={IMG} strokeOpacity={0.8} strokeWidth={2.5} />
            </g>
          )}
          {/* the teal geometry grid */}
          <g>
            {overlay < 0.99 && (
              <g transform={`translate(${gb.x0},${gb.y0}) scale(${deck.s})`}>
                <PaintedScene uid={UID} shift={1} opacity={0.4 * bgDim * (1 - overlay)} />
                <rect x={0} y={0} width={FRAME_W} height={FRAME_H} rx={22} fill="#141925" opacity={0.5 * bgDim * (1 - overlay)} />
              </g>
            )}
            {Array.from({ length: GR * GC }, (_, k) => {
              const r = Math.floor(k / GC);
              const c = k % GC;
              const u = stag(gGrow, r * GC + c, GR * GC, 3);
              if (u <= 0) return null;
              const x = gb.x0 + c * G_W * deck.s;
              const y = gb.y0 + r * G_H * deck.s;
              const w = G_W * deck.s;
              const h = G_H * deck.s;
              const sz = smooth(u);
              const isHi = r === HI.r && c === HI.c;
              const hi = isHi ? v('hi') : 0;
              const fillA = lerp(0.88, 0.1, overlay);
              return (
                <g key={k}>
                  <rect
                    x={x + 5 + (w - 10) * (1 - sz) * 0.5}
                    y={y + 5 + (h - 10) * (1 - sz) * 0.5}
                    width={(w - 10) * sz}
                    height={(h - 10) * sz}
                    rx={10}
                    fill={GEO}
                    fillOpacity={fillA}
                    stroke={hi > 0.01 ? '#ffffff' : GEO_LIT}
                    strokeWidth={3 + 2 * hi}
                  />
                </g>
              );
            })}
            <rect x={gb.x0} y={gb.y0} width={gb.w} height={gb.h} rx={22 * deck.s} fill="none" stroke={GEO_LIT} strokeOpacity={0.8 * bgDim * (1 - overlay)} strokeWidth={2.5} />
          </g>
          {/* the transformer reading sweep */}
          {v('read') > 0.01 && v('read') < 0.999 && (
            <rect x={HOME.x - FRAME_W / 2} y={HOME.y - FRAME_H / 2 - 60 + v('read') * (FRAME_H + 60)} width={FRAME_W} height={60} fill={`url(#${UID}-read)`} />
          )}
          {/* frame t stamp */}
          {v('stamp') * (1 - v('l6Out')) > 0.01 && (
            <g opacity={v('stamp') * (1 - v('l6Out'))} transform={`translate(${HOME.x + FRAME_W / 2 - 70},${HOME.y - FRAME_H / 2 - 4}) scale(${1 + 0.3 * (1 - v('stamp'))})`}>
              <rect x={-62} y={-22} width={124} height={44} rx={22} fill="#f1f4f8" />
              <text x={0} y={10} fontSize={28} fontWeight={700} fontFamily={ui} fill="#141925" textAnchor="middle">
                frame t
              </text>
            </g>
          )}
        </g>
      )}

      {/* ── token labels ───────────────────────────────────────────────── */}
      {(() => {
        const cnt = v('counts');
        if (cnt <= 0.01) return null;
        const side = smooth(v('sideNums'));
        const gx = lerp(340, 176, side);
        const ix = lerp(940, 1104, side);
        const ny = lerp(458, 262, side);
        const ly = lerp(494, 302, side);
        const iShown = iGrow > 0 ? 1 : 0;
        return (
          <g>
            <Label x={gx} y={ny} size={92} weight={800} color={GEO_LIT} opacity={cnt}>{gCount}</Label>
            <Label x={gx} y={ly} size={28} color={GEO_LIT} opacity={cnt}>geometry tokens</Label>
            <Tag x={gx - 70 - 36 * (gCount > 9 ? 1 : 0)} y={ny - 30} letter="G" size={30} opacity={cnt} />
            <Label x={ix} y={ny} size={92} weight={800} color={IMG_LIT} opacity={cnt * iShown}>{iCount}</Label>
            <Label x={ix} y={ly} size={28} color={IMG_LIT} opacity={cnt * iShown}>image tokens</Label>
            <Tag x={ix - 66 - 28 * (iCount > 9 ? 1 : 0) - 28 * (iCount > 99 ? 1 : 0)} y={ny - 30} letter="R" size={30} opacity={cnt * iShown} />
          </g>
        );
      })()}
      <Label x={640} y={62} size={28} opacity={v('resLabel')}>480 × 832 pixels</Label>
      <Label x={HOME.x - FRAME_W / 2} y={62} size={28} anchor="start" opacity={v('extentLabel') * (1 - v('l6Out'))}>
        same extent
      </Label>
      <Label x={640} y={HOME.y + FRAME_H / 2 + 50} size={28} opacity={v('hi')}>
        one <tspan fill={GEO_LIT}>teal</tspan> cell ≈ 14 <tspan fill={IMG_LIT}>image</tspan> cells: 390 ÷ 28
      </Label>
      <Label x={640} y={HOME.y + FRAME_H / 2 + 50} size={28} opacity={v('coarse') * (1 - v('l6Out'))}>
        coarse: can drop thin structures
      </Label>

      {/* ── line 7: the transformer ────────────────────────────────────── */}
      {(() => {
        const hs = v('housing') * (1 - l7Out);
        if (hs <= 0.01) return null;
        const g = smooth(v('housing'));
        const x0 = HOME.x - FRAME_W / 2;
        const y0 = HOME.y - FRAME_H / 2;
        return (
          <g opacity={1 - l7Out}>
            {[42, 28, 14].map((m, k) => (
              <rect
                key={m}
                x={x0 - m * g}
                y={y0 - m * g}
                width={FRAME_W + 2 * m * g}
                height={FRAME_H + 2 * m * g}
                rx={22 + m}
                fill="none"
                stroke="#b3adff"
                strokeOpacity={(0.25 + 0.2 * k) * g}
                strokeWidth={3}
              />
            ))}
            <rect x={x0 - 42} y={y0 - 42 + ((life * 9) % 1) * (FRAME_H + 84 - 8)} width={FRAME_W + 84} height={8} fill="#b3adff" opacity={0.12 * g} />
            <Label x={170} y={140} size={34} color="#c9c4ff" opacity={g}>transformer</Label>
            {/* velocity: only from the image tokens */}
            {v('vel') > 0.01 &&
              [190, 260, 330].map((y, k) => {
                const p = clamp01(v('vel') * 1.4 - k * 0.2);
                const x1 = 962 + 34;
                const x2 = x1 + 150 * smooth(p);
                const pulse = clean > 0 && clean < 1 ? 0.5 + 0.5 * Math.cos((clean * 4 % 1) * Math.PI * 2) : 1;
                return (
                  <g key={y} opacity={p > 0 ? 1 : 0}>
                    <line x1={x1} y1={y} x2={x2} y2={y} stroke={ROSE} strokeWidth={7} strokeLinecap="round" opacity={0.6 + 0.4 * pulse} />
                    {p > 0.3 && <path d={arrowHead(x2 + 4, y, 0, 18)} fill="none" stroke={ROSE_LIT} strokeWidth={6} strokeLinecap="round" />}
                  </g>
                );
              })}
            <Label x={1110} y={128} size={32} color={ROSE_LIT} opacity={v('vel')}>velocity:</Label>
            <Label x={1110} y={162} size={24} color={SOFT} opacity={v('vel')}>cleans the frame</Label>
            <Label x={170} y={292} size={28} color={GEO_LIT} opacity={v('readOnly')}>geometry:</Label>
            <Label x={170} y={326} size={28} color={GEO_LIT} opacity={v('readOnly')}>read only</Label>
            <Label x={1110} y={398} size={24} color={IMG_LIT} opacity={v('noise')}>from the</Label>
            <Label x={1110} y={428} size={24} color={IMG_LIT} opacity={v('noise')}>noisy image tokens</Label>
          </g>
        );
      })()}

      {/* ── line 8: the finished frame ─────────────────────────────────── */}
      {final > 0.01 && (
        <g>
          <g transform={`translate(${HOME.x - FRAME_W / 2},${HOME.y - FRAME_H / 2})`} opacity={final}>
            <PaintedScene uid={UID} shift={1} warm={v('warm')} />
            <rect x={0} y={0} width={FRAME_W} height={FRAME_H} rx={22} fill="none" stroke="#ffffff" strokeOpacity={0.25} strokeWidth={2} />
          </g>
          {v('outline') > 0.01 &&
            (() => {
              const b = blobGeom(1);
              const cx = HOME.x - FRAME_W / 2 + b.cx;
              const cy = HOME.y - FRAME_H / 2 + b.cy;
              const per = Math.PI * (3 * (b.rx + b.ry) - Math.sqrt((3 * b.rx + b.ry) * (b.rx + 3 * b.ry)));
              return (
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx={b.rx + 6}
                  ry={b.ry + 6}
                  fill="none"
                  stroke={GEO_LIT}
                  strokeWidth={6}
                  strokeDasharray={per + 40}
                  strokeDashoffset={(per + 40) * (1 - v('outline'))}
                />
              );
            })()}
          <Label x={170} y={230} size={30} color={GEO_LIT} opacity={v('geoLabel')}>geometry:</Label>
          <Label x={170} y={266} size={28} opacity={v('geoLabel')}>what and where</Label>
          <Label x={1110} y={230} size={30} color={GOLD} opacity={v('refLabel')}>reference + text:</Label>
          <Label x={1110} y={266} size={28} opacity={v('refLabel')}>how it looks</Label>
          <MiniFrame uid={UID} cx={1110} cy={350} w={150} kind="ref" opacity={v('refLabel')} />
          <Label x={640} y={HOME.y + FRAME_H / 2 + 50} size={26} color={SOFT} weight={500} opacity={v('spinNote')}>
            geometry can’t show spin or colour
          </Label>
          <Label x={196} y={470} size={30} color={BLUE_LIT} opacity={clamp01(v('ghosts') * 1.6 - 0.4)}>earlier frames?</Label>
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;

// KTransformers, chapter 1: the 671B wall of experts beside a 24 GB card, one row waking 8 of 256, then the wall splits
// into a small hot block on the card and a huge cold block in system memory.
import type { ReactNode } from 'react';
import { CanvasLayer, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  CARD,
  CARD_LIT,
  CPU,
  CPU_LIT,
  CardVault,
  CastDefs,
  Chip,
  Glow,
  INK,
  Label,
  PoolRing,
  SOFT,
  StageLight,
  TOKEN,
  BGHEX,
  TROUBLE,
  TokenDot,
  WALL,
  WALL_IDLE,
  bump,
  clamp01,
  hash,
  lerp,
  mix,
  ui,
  smooth,
  vis,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'kt-first-token-1';

// ── the model: 61 layers, the first 3 dense, then 58 MoE layers of 256 routed experts ──
const DENSE = 3;
const MOE = 58;
const ROWS = DENSE + MOE;
const EXPERTS = 256;
const PICKS = [17, 42, 88, 121, 150, 187, 203, 239]; // the 8 experts this token wakes (an example)
const ROW = 30; // the MoE row we dive into

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
// The card is drawn to scale: the wall is 28 cards (671 GB at 1 byte per weight / 24 GB ≈ 28), 14 across and 2 down.
const W0: Rect = { x: 207, y: 150, w: 866, h: 391 };
const W1: Rect = { x: 420, y: 130, w: 709, h: 320 };
const CARD_W = W1.w / 14;
const CARD_H = W1.h / 2;
const CARD_R: Rect = { x: 140, y: W1.y + W1.h - CARD_H, w: CARD_W, h: CARD_H };
const SLOT0: Rect = { x: W1.x, y: W1.y, w: CARD_W, h: CARD_H };
// the long tail, settled on the shelf: the wall's area less the card's, laid out wide and low
const SHELF_X = 260;
const SHELF_W = 960;
const MASS_H = (W1.w * W1.h - CARD_W * CARD_H) / SHELF_W;
const SHELF_TOP = 450;
const MASS: Rect = { x: SHELF_X, y: SHELF_TOP - MASS_H, w: SHELF_W, h: MASS_H };
const BAND: Rect = { x: 140, y: 230, w: 1060, h: 200 };
const BAND_SHADE = Array.from({ length: EXPERTS }, (_, c) => c).map((_, c) => mix('#0a0e1a', mix(WALL, '#7fa3c6', 0.25), 0.75 + hash(c * 7 + 3) * 0.3));

// tile shade, bucketed so the canvas can paint each bucket with one colour
const LEVELS = 6;
const SHADE_BUCKETS: number[][] = Array.from({ length: LEVELS }, () => []);
for (let r = DENSE; r < ROWS; r++) {
  for (let c = 0; c < EXPERTS; c++) {
    const lvl = Math.floor(hash(r * 997 + c * 13) * LEVELS);
    SHADE_BUCKETS[lvl].push(r * EXPERTS + c);
  }
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0: the wall builds, is named, and its size is counted
  const build = tl.channel('build', 0);
  tl.tween(build, 1, { at: 0.2, dur: 5.0, ease: ease.draw });
  const name = tl.channel('name', 0);
  tl.tween(name, 1, { at: voice.on(0, 'Deepseek') - 0.1, dur: 0.6, ease: ease.enter });
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(0, 'six'), dur: 0.5, ease: ease.enter });
  const billion = tl.channel('billion', 0);
  tl.tween(billion, 1, { at: voice.on(0, 'billion'), dur: 0.5, ease: ease.enter });

  // L1: the wall steps back; the card appears to scale
  const wall = tl.channel<Rect>('wall', W0);
  tl.tween(wall, W1, { at: voice.at(1), dur: 1.4, ease: ease.move });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(1, 'one consumer') - 0.1, dur: 0.7, ease: ease.enter });
  const gb = tl.channel('gb', 0);
  tl.tween(gb, 1, { at: voice.on(1, 'twenty'), dur: 0.5, ease: ease.enter });
  const gbBig = tl.channel('gbBig', 1);

  // L2: a card's worth pours in, the wall is measured in cards, and it does not fit
  const pour = tl.channel('pour', 0);
  tl.tween(pour, 1, { at: voice.on(2, 'load'), dur: 1.4, ease: ease.move });
  const cardFill = tl.channel('cardFill', 0);
  tl.tween(cardFill, 1, { at: voice.on(2, 'load') + 1.0, dur: 0.5, ease: ease.enter });
  const gbUnit = tl.channel('gbUnit', 0);
  tl.tween(gbUnit, 1, { at: voice.on(2, 'hundreds'), dur: 0.6, ease: ease.enter });
  const cards28 = tl.channel('cards28', 0);
  tl.tween(cards28, 1, { at: voice.on(2, 'hundreds'), dur: 1.6, ease: ease.linear });
  const cardPulse = tl.channel('cardPulse', 0);
  tl.tween(cardPulse, 1, { at: voice.on(2, 'card holds'), dur: 1.0, ease: ease.linear });
  const red = tl.channel('red', 0);
  tl.tween(red, 1, { at: voice.on(2, 'It does'), dur: 0.5, ease: ease.enter });
  const worth = tl.channel('worth', 0);
  tl.tween(worth, 1, { at: voice.on(2, 'It is not'), dur: 0.5, ease: ease.enter });

  // L3: dive into one row; the router wakes 8
  const leave2 = tl.channel('leave2', 0);
  tl.tween(leave2, 1, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  const dive = tl.channel('dive', 0);
  tl.tween(dive, 1, { at: voice.on(3, 'watch'), dur: 1.6, ease: ease.move });
  const layerLbl = tl.channel('layerLbl', 0);
  tl.tween(layerLbl, 1, { at: voice.on(3, 'mixture'), dur: 0.6, ease: ease.enter });
  const tok = tl.channel('tok', 0);
  tl.tween(tok, 1, { at: voice.on(3, 'one token') - 0.1, dur: voice.on(3, 'router') - voice.on(3, 'one token') + 0.1, ease: ease.move });
  const tokName = tl.channel('tokName', 0);
  tl.tween(tokName, 1, { at: voice.on(3, 'word-sized') - 0.1, dur: 0.5, ease: ease.enter });
  const router = tl.channel('router', 0);
  tl.tween(router, 1, { at: voice.on(3, 'one token'), dur: 0.5, ease: ease.enter });
  const flick = tl.channel('flick', 0);
  tl.tween(flick, 1, { at: voice.on(3, 'router'), dur: 0.6, ease: ease.linear });
  const wake = tl.channel('wake', 0);
  tl.tween(wake, 1, { at: voice.on(3, 'handful'), dur: 0.7, ease: ease.enter });

  // L4: everything else sits idle; back out to a grey wall
  const sleep = tl.channel('sleep', 0);
  tl.tween(sleep, 1, { at: voice.at(4), dur: 1.4, ease: ease.move });
  const idleN = tl.channel('idleN', 0);
  tl.tween(idleN, 1, { at: voice.at(4), dur: voice.after(4, 'there') - voice.at(4), ease: ease.enter });
  const storage = tl.channel('storage', 0);
  tl.tween(storage, 1, { at: voice.on(4, 'cold storage'), dur: 0.6, ease: ease.enter });
  const leave4 = tl.channel('leave4', 0);
  tl.tween(leave4, 1, { at: voice.after(4, 'compute') + 0.05, dur: 0.4, ease: ease.enter });
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: voice.after(4, 'compute') + 0.1, dur: 1.2, ease: ease.move });
  const card2 = tl.channel('card2', 0);
  tl.tween(card2, 1, { at: voice.after(4, 'compute') + 0.6, dur: 0.6, ease: ease.enter });

  // L5: the shelf slides in; hot and cold get their places
  const shelf = tl.channel('shelf', 0);
  tl.tween(shelf, 1, { at: voice.on(5, 'heterogeneous'), dur: 1.1, ease: ease.move });
  const hot = tl.channel('hot', 0);
  tl.tween(hot, 1, { at: voice.on(5, 'keep'), dur: 0.5, ease: ease.enter });
  const hotPulse = tl.channel('hotPulse', 0);
  tl.tween(hotPulse, 1, { at: voice.on(5, 'keep'), dur: 1.4, ease: ease.linear });
  const cold = tl.channel('cold', 0);
  tl.tween(cold, 1, { at: voice.on(5, 'cold'), dur: 0.5, ease: ease.enter });
  const coldPulse = tl.channel('coldPulse', 0);
  tl.tween(coldPulse, 1, { at: voice.on(5, 'cold'), dur: 1.4, ease: ease.linear });

  // L6: the split
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: voice.on(6, 'splits') - 0.1, dur: 1.5, ease: ease.move });
  const fill2 = tl.channel('fill2', 0);
  tl.tween(fill2, 1, { at: voice.on(6, 'splits') + 1.0, dur: 0.6, ease: ease.enter });
  const hotOut = tl.channel('hotOut', 0);
  tl.tween(hotOut, 1, { at: voice.on(6, 'splits'), dur: 0.5, ease: ease.enter });
  const hotLbl = tl.channel('hotLbl', 0);
  tl.tween(hotLbl, 1, { at: voice.on(6, 'Attention'), dur: 0.5, ease: ease.enter });
  const amber = tl.channel('amber', 0);
  tl.tween(amber, 1, { at: voice.on(6, 'long tail'), dur: 1.0, ease: ease.enter });
  const settle = tl.channel('settle', 0);
  tl.tween(settle, 1, { at: voice.on(6, 'long tail') + 0.3, dur: voice.after(6, 'settles') - voice.on(6, 'long tail'), ease: ease.move });
  const sysmem = tl.channel('sysmem', 0);
  tl.tween(sysmem, 1, { at: voice.on(6, 'system') - 0.1, dur: 0.5, ease: ease.enter });
  const tailLbl = tl.channel('tailLbl', 0);
  tl.tween(tailLbl, 1, { at: voice.on(6, 'long tail'), dur: 0.5, ease: ease.enter });

  // L7: the processor side: a kernel plate, two instruction sets, a ring per memory domain
  const leave6 = tl.channel('leave6', 0);
  tl.tween(leave6, 1, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  const plate = tl.channel('plate', 0);
  tl.tween(plate, 1, { at: voice.on(7, 'dedicated') - 0.1, dur: 0.8, ease: ease.move });
  const avx = tl.channel('avx', 0);
  tl.tween(avx, 1, { at: voice.on(7, 'vector'), dur: 0.5, ease: ease.pop });
  const amx = tl.channel('amx', 0);
  tl.tween(amx, 1, { at: voice.on(7, 'matrix'), dur: 0.5, ease: ease.pop });
  const rings = tl.channel('rings', 0);
  tl.tween(rings, 1, { at: voice.on(7, 'memory'), dur: 1.0, ease: ease.enter });

  // L8: the reported result
  const leave7 = tl.channel('leave7', 0);
  tl.tween(leave7, 1, { at: voice.after(7, 'has') + 0.1, dur: 0.5, ease: ease.enter });
  const result = tl.channel('result', 0);
  tl.tween(result, 1, { at: voice.on(8, 'project') - 0.1, dur: 0.8, ease: ease.move });
  const tps = tl.channel('tps', 0);
  tl.tween(tps, 1, { at: voice.on(8, 'four'), dur: 0.5, ease: ease.enter });
  const tpsUnit = tl.channel('tpsUnit', 0);
  tl.tween(tpsUnit, 1, { at: voice.on(8, 'tokens'), dur: 0.5, ease: ease.enter });
  const dsName = tl.channel('dsName', 0);
  tl.tween(dsName, 1, { at: voice.on(8, 'Deepseek') - 0.1, dur: 0.5, ease: ease.enter });
  const dsOut = tl.channel('dsOut', 0);
  tl.tween(dsOut, 1, { at: voice.on(8, 'four') - 0.3, dur: 0.3, ease: ease.enter });
  const thrOut = tl.channel('thrOut', 0);
  tl.tween(thrOut, 1, { at: voice.on(8, 'throughput') - 0.4, dur: 0.35, ease: ease.enter });
  const thr = tl.channel('thr', 0);
  tl.tween(thr, 1, { at: voice.on(8, 'throughput') - 0.05, dur: 0.5, ease: ease.enter });
  const setup = tl.channel('setup', 0);
  tl.tween(setup, 1, { at: voice.on(8, 'one server'), dur: 0.6, ease: ease.enter });

  // L9: two memories, one model, the token crossing
  const two = tl.channel('two', 0);
  tl.tween(two, 1, { at: voice.on(9, 'Two'), dur: 0.7, ease: ease.enter });
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: voice.on(9, 'Two'), dur: 0.8, ease: ease.enter });
  const next = tl.channel('next', 0);
  tl.tween(next, 1, { at: voice.on(9, 'boots'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, build, name, count, billion, wall, card, gb, gbBig, pour, cardFill, gbUnit, cards28, cardPulse, red, worth,
    leave2, dive, layerLbl, tok, tokName, router, flick, wake, sleep, idleN, storage, leave4, back, card2, shelf, hot, hotPulse,
    cold, coldPulse, strip, fill2, hotOut, hotLbl, amber, settle, sysmem, tailLbl, leave6, plate, avx, amx, rings, leave7, result, tps,
    tpsUnit, dsName, dsOut, thrOut, thr, setup, two, cross, next,
  };
}
const scene = buildScene();
type S = typeof scene;

const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

/** the 8 lit experts in a row for the token passing at this moment (they change as tokens go by) */
function litRow(r: number, tokenIdx: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < 8; k++) out.push(Math.floor(hash(r * 31 + tokenIdx * 7.3 + k * 101.7) * EXPERTS));
  return out;
}

const IDLE_AMBER = '#6b4718';

/** Paints the wall (and the blocks that leave it) on a canvas. */
function drawWall(ctx: CanvasRenderingContext2D, s: SceneState) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g<number>(S.life);
  const build = g<number>(S.build);
  const dive = g<number>(S.dive);
  const back = g<number>(S.back);
  const sleep = g<number>(S.sleep);
  const amber = g<number>(S.amber);
  const settle = g<number>(S.settle);
  const pour = g<number>(S.pour);
  const strip = g<number>(S.strip);
  const leave2 = g<number>(S.leave2);
  const red = g<number>(S.red);

  let R = g<Rect>(S.wall);
  if (settle > 0) R = lerpRect(W1, MASS, settle);
  const zoom = dive * (1 - back); // 1 while we are inside one row
  const others = 1 - zoom; // the rest of the wall
  const idle = Math.max(sleep * back, settle > 0 ? 1 : 0, back);
  const rowH = R.h / ROWS;
  const pw = R.w / EXPERTS;
  const tileW = Math.max(0.8, pw * 0.74);
  const tileH = rowH * 0.74;

  // colour for a bucket: slate, greying when idle, turning amber when it settles into system memory
  const bucketColor = (lvl: number) => {
    const k = 0.72 + (lvl / (LEVELS - 1)) * 0.5;
    let c = k <= 1 ? mix(BGHEX, WALL, k) : mix(WALL, '#7fa3c6', (k - 1) * 1.6);
    if (idle > 0) c = mix(c, mix(BGHEX, WALL_IDLE, k + 0.15), idle * 0.7);
    if (amber > 0) c = mix(c, mix(BGHEX, IDLE_AMBER, Math.min(1.25, k + 0.1)), amber);
    return c;
  };

  if (others > 0.01) {
    ctx.globalAlpha = others;
    // the dense layers: plain bars
    for (let r = 0; r < DENSE; r++) {
      const reveal = clamp01(build * ROWS * 1.15 - r);
      if (reveal <= 0) continue;
      ctx.globalAlpha = others * reveal;
      ctx.fillStyle = mix(mix(WALL, '#6d8db0', 0.5), IDLE_AMBER, amber);
      if (strip > 0) ctx.globalAlpha *= 1 - smooth(strip, 0, 0.3);
      ctx.fillRect(R.x, R.y + r * rowH + rowH * 0.13, R.w, tileH);
    }
    for (let lvl = 0; lvl < LEVELS; lvl++) {
      ctx.fillStyle = bucketColor(lvl);
      const list = SHADE_BUCKETS[lvl];
      for (let i = 0; i < list.length; i++) {
        const id = list[i];
        const r = (id / EXPERTS) | 0;
        if (r - DENSE === ROW && zoom > 0) continue;
        const reveal = clamp01(build * ROWS * 1.15 - r);
        if (reveal <= 0) continue;
        const c = id - r * EXPERTS;
        ctx.globalAlpha = others * reveal;
        ctx.fillRect(R.x + c * pw, R.y + r * rowH + rowH * 0.13, tileW, tileH);
      }
    }
    // the wall breathing: a few tiles glint as tokens pass (once it is idle, these are the handful that wake)
    const tokenIdx = Math.floor(life / 0.7);
    const sparkle = Math.max(build >= 1 ? 0.6 : 0, idle);
    if (sparkle > 0 && build > 0.99) {
      ctx.fillStyle = amber > 0.5 ? CPU_LIT : '#cfe3ff';
      for (let r = DENSE; r < ROWS; r++) {
        if (r - DENSE === ROW && zoom > 0) continue;
        const lit = litRow(r, tokenIdx);
        const ph = (life / 0.7) % 1;
        ctx.globalAlpha = others * sparkle * Math.sin(Math.PI * ph) * 0.9;
        for (const c of lit) ctx.fillRect(R.x + c * pw, R.y + r * rowH + rowH * 0.13, tileW, tileH);
      }
    }
  }

  // a card's worth of the wall pours into the card (L2), and the hot strip moves onto it (L6)
  const block = (p: number, fade: number) => {
    if (p <= 0 || fade >= 1) return;
    const e = p;
    const Rb = lerpRect(SLOT0, CARD_R, e);
    const cols = 18;
    const rows = 29;
    const bw = Rb.w / cols;
    const bh = Rb.h / rows;
    ctx.globalAlpha = (1 - fade) * (1 - smooth(p, 0.82, 1));
    ctx.fillStyle = mix(WALL, CARD, smooth(p, 0.2, 0.8));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) ctx.fillRect(Rb.x + c * bw, Rb.y + r * bh, bw * 0.74, bh * 0.74);
  };
  block(pour, leave2);
  block(strip, 0);

  // the 27 card-sized slots that do not fit flash red
  if (red > 0 && leave2 < 1) {
    ctx.globalAlpha = 0.28 * red * (1 - leave2) * (0.75 + 0.25 * Math.sin(life * 5));
    ctx.fillStyle = TROUBLE;
    for (let k = 1; k < 28; k++) {
      const cx = k % 14;
      const cy = Math.floor(k / 14);
      ctx.fillRect(W1.x + cx * CARD_W, W1.y + cy * CARD_H, CARD_W, CARD_H);
    }
  }
  ctx.globalAlpha = 1;
}

function fmt(n: number) {
  return Math.round(n).toLocaleString('en-US');
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S: S = scene;
  const life = g<number>(S.life);
  const wall = g<Rect>(S.wall);
  const dive = g<number>(S.dive);
  const back = g<number>(S.back);
  const zoom = dive * (1 - back);
  const leave2 = g<number>(S.leave2);
  const leave4 = g<number>(S.leave4);
  const leave6 = g<number>(S.leave6);
  const leave7 = g<number>(S.leave7);
  const shelf = g<number>(S.shelf);
  const settle = g<number>(S.settle);
  const result = g<number>(S.result);
  const two = g<number>(S.two);

  // ── the card ──
  const cardOn = g<number>(S.card) * (1 - leave2) + g<number>(S.card2);
  const fillA = g<number>(S.cardFill) * (1 - leave2);
  const fill = Math.max(fillA, g<number>(S.fill2));
  const pulse = bump(g<number>(S.cardPulse)) + bump(g<number>(S.hotPulse)) + 0.6 * two;
  const over = 0;

  // ── the size counter, which follows the wall ──
  const topY = wall.y - 22;
  const count = g<number>(S.count);
  const gbUnit = g<number>(S.gbUnit);
  const labelsOut = leave2;

  // ── the band (one layer) ──
  const WRb = g<number>(S.settle) > 0 ? lerpRect(W1, MASS, g<number>(S.settle)) : wall;
  const rowH = WRb.h / ROWS;
  const B = lerpRect({ x: WRb.x, y: WRb.y + (ROW + DENSE) * rowH + rowH * 0.13, w: WRb.w, h: rowH * 0.74 }, BAND, zoom);
  const bpw = B.w / EXPERTS;
  const wake = g<number>(S.wake);
  const sleep = g<number>(S.sleep);
  const tok = g<number>(S.tok);
  const router = g<number>(S.router);
  const flick = g<number>(S.flick);
  const RX = 640;
  const RY = 142;
  const bandOn = zoom > 0.001 ? 1 : 0;
  const bandLbl = smooth(zoom, 0.6, 1) * (1 - leave4);

  // ── the shelf ──
  const shelfX = lerp(1300, SHELF_X, shelf);
  const coldPulse = bump(g<number>(S.coldPulse)) + 0.6 * two;

  // ── the kernel plate, which becomes the result plate ──
  const plate = g<number>(S.plate);
  const pcx = MASS.x + MASS.w / 2;
  const pcy = MASS.y + MASS.h / 2;
  const pw = lerp(lerp(0, 470, plate), 540, result);
  const ph = lerp(lerp(0, 150, plate), 236, result);
  const tps = g<number>(S.tps);

  // ring positions over the cold mass
  const ringXs = [345, 435, 1045, 1135];
  const rings = g<number>(S.rings);

  // token crossing card ↔ memory at the end
  const crossOn = g<number>(S.cross);
  const ph2 = (life * 0.45) % 1;
  const tri = ph2 < 0.5 ? ph2 * 2 : 2 - ph2 * 2;
  const tt = smooth(tri, 0.08, 0.92);
  const crossX = lerp(CARD_R.x + CARD_R.w / 2, 345, tt);
  const crossY = lerp(CARD_R.y + CARD_R.h * 0.55, 336, tt) - Math.sin(tt * Math.PI) * 30;

  const buildK = g<number>(S.build);
  const amberK = g<number>(S.amber);
  const WR = settle > 0 ? lerpRect(W1, MASS, settle) : wall;
  const wallOn = (1 - zoom) * Math.min(1, buildK * 4);

  const marks: ReactNode[] = [];
  // 28 card outlines over the wall
  const c28 = g<number>(S.cards28);
  const red = g<number>(S.red);
  if (c28 > 0 && dive < 1) {
    for (let k = 0; k < 28; k++) {
      const a = clamp01(c28 * 28 * 1.1 - k);
      if (a <= 0) continue;
      const cx = k % 14;
      const cy = Math.floor(k / 14);
      marks.push(
        <rect
          key={`c${k}`}
          x={W1.x + cx * CARD_W + 1}
          y={W1.y + cy * CARD_H + 1}
          width={CARD_W - 2}
          height={CARD_H - 2}
          rx={3}
          fill="none"
          stroke={k === 0 ? CARD : mix('#cbd5e1', TROUBLE, red)}
          strokeWidth={k === 0 ? 3 : 1.6}
          opacity={a * (1 - leave2) * (k === 0 ? 1 : 0.85)}
        />,
      );
    }
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={700} y={320} rx={720} ry={430} />

      {/* the shelf: system memory with the processor on it */}
      {shelf > 0.01 && (
        <g>
          <Glow uid={UID} kind="gCpu" x={shelfX + SHELF_W / 2} y={SHELF_TOP} r={520} opacity={0.25 + 0.5 * coldPulse} />
          <rect x={shelfX + 6} y={SHELF_TOP + 8} width={SHELF_W} height={46} rx={8} fill="#000" opacity={0.4} />
          <rect x={shelfX} y={SHELF_TOP} width={SHELF_W} height={46} rx={8} fill={`url(#${UID}-cpuBody)`} />
          <rect x={shelfX} y={SHELF_TOP} width={SHELF_W} height={4} rx={2} fill={CPU_LIT} opacity={0.8} />
          <Label x={shelfX + 22} y={SHELF_TOP + 32} text="cheap memory" size={24} anchor="start" color="#1b1206" halo={false} weight={700} opacity={1 - g<number>(S.sysmem)} />
          <Label x={shelfX + 22} y={SHELF_TOP + 32} text="system memory" size={24} anchor="start" color="#1b1206" halo={false} weight={700} opacity={g<number>(S.sysmem)} />
          <Label x={shelfX + SHELF_W - 78} y={SHELF_TOP + 32} text="processor" size={24} anchor="end" color="#1b1206" halo={false} weight={700} />
          <Chip x={shelfX + SHELF_W - 40} y={SHELF_TOP + 23} s={30} />
        </g>
      )}

      {/* the wall's body: a glow behind it and a rim of light around it */}
      {wallOn > 0.01 && (
        <g opacity={wallOn}>
          <ellipse cx={WR.x + WR.w / 2} cy={WR.y + WR.h / 2} rx={WR.w * 0.62} ry={WR.h * 0.75} fill={`url(#${UID}-${amberK > 0.5 ? 'gCpu' : 'gWall'})`} opacity={0.7} />
          <rect x={WR.x - 8} y={WR.y - 8} width={WR.w + 16} height={WR.h * Math.min(1, buildK * 1.15) + 16} rx={8} fill="#060a12" opacity={0.75} />
        </g>
      )}
      <CanvasLayer state={s} draw={drawWall} />
      {wallOn > 0.01 && (
        <g opacity={wallOn}>
          <rect x={WR.x - 8} y={WR.y - 8} width={WR.w + 16} height={WR.h * Math.min(1, buildK * 1.15) + 16} rx={8} fill="none" stroke={mix('#7fa3c6', CPU, amberK)} strokeOpacity={0.55} strokeWidth={2} />
          <rect x={WR.x - 6} y={WR.y - 7} width={WR.w + 12} height={2.5} rx={1} fill={mix('#cfe3ff', CPU_LIT, amberK)} opacity={0.6} />
        </g>
      )}
      {marks}

      {/* the wall's name and size */}
      <Label x={wall.x} y={topY} text="DeepSeek-V3" size={34} anchor="start" opacity={g<number>(S.name) * (1 - labelsOut) * (1 - gbUnit)} />
      {count > 0 && (
        <text x={wall.x + wall.w} y={topY} textAnchor="end" fontSize={30} fontFamily={ui} opacity={1 - labelsOut} style={{ stroke: '#0a0e1a', strokeWidth: 6, paintOrder: 'stroke' }}>
          <tspan fontSize={30} fontWeight={600} fill={SOFT} opacity={gbUnit}>
            {'about '}
          </tspan>
          <tspan fontSize={76} fontWeight={800} fill={INK} opacity={count}>
            {'671'}
          </tspan>
          <tspan fontSize={30} fontWeight={600} fill={SOFT} opacity={g<number>(S.billion) * (1 - gbUnit)} dx={gbUnit > 0.5 ? 0 : 10}>
            {gbUnit < 0.5 ? ' billion parameters' : ''}
          </tspan>
          <tspan fontSize={30} fontWeight={600} fill={SOFT} opacity={gbUnit}>
            {gbUnit >= 0.5 ? ' GB at 1 byte per weight' : ''}
          </tspan>
        </text>
      )}
      <Label x={W1.x + W1.w / 2} y={W1.y + W1.h + 46} text="about 28 cards' worth" size={32} color={TROUBLE} opacity={g<number>(S.worth) * (1 - leave2)} weight={700} />

      {/* ── one layer, up close ── */}
      {bandOn > 0.01 && (
        <g opacity={bandOn}>
          {BAND_SHADE.map((shade, c) => (
            <rect key={c} x={B.x + c * bpw} y={B.y} width={bpw * 0.72} height={B.h} fill={mix(shade, mix(BGHEX, WALL_IDLE, 1), sleep * 0.8)} opacity={0.78 + 0.22 * Math.sin(life * 1.3 + c * 0.37)} />
          ))}
          <rect x={B.x - 6} y={B.y - 6} width={B.w + 12} height={B.h + 12} rx={6} fill="none" stroke="#7fa3c6" strokeOpacity={0.35 * bandLbl} strokeWidth={1.5} />
          <Label x={B.x} y={B.y + B.h + 44} text="one layer: 256 routed experts" size={28} anchor="start" opacity={g<number>(S.layerLbl) * bandLbl} />
          {/* the shared expert, beside the row */}
          <g opacity={bandLbl}>
            <rect x={84} y={B.y} width={36} height={B.h} rx={4} fill={mix(WALL, '#7fa3c6', 0.6)} opacity={0.9} />
            <rect x={84} y={B.y} width={36} height={B.h} rx={4} fill="none" stroke="#cfe3ff" strokeWidth={1.5} />
            <Label x={84} y={B.y - 18} text="1 shared expert" size={24} color={SOFT} anchor="start" />
          </g>
          {/* router and the token */}
          {router > 0.01 && (
            <g opacity={router * (1 - sleep)}>
              <rect x={RX - 22} y={RY - 22} width={44} height={44} transform={`rotate(45 ${RX} ${RY})`} rx={5} fill="#16233a" stroke={mix('#cfe3ff', '#ffffff', bump(flick))} strokeWidth={2.5 + 3 * bump(flick)} />
              <Label x={RX + 46} y={RY + 10} text="router" size={28} anchor="start" />
              {PICKS.map((c, i) => {
                const a = clamp01(wake * 1.6 - i * 0.08);
                const tx = B.x + (c + 0.5) * bpw;
                return <line key={i} x1={RX} y1={RY + 30} x2={lerp(RX, tx, a)} y2={lerp(RY + 30, B.y - 4, a)} stroke="#e8f2ff" strokeWidth={2} opacity={0.75 * a} />;
              })}
            </g>
          )}
          <TokenDot uid={UID} x={RX} y={lerp(56, RY, tok)} r={9} opacity={tok > 0 ? 1 - sleep : 0} />
          <Label x={RX - 50} y={lerp(56, RY, tok) + 10} text="token ≈ a word" size={28} anchor="end" opacity={g<number>(S.tokName) * (1 - sleep)} />
          {/* the 8 that wake */}
          {PICKS.map((c, i) => {
            const a = clamp01(wake * 1.6 - i * 0.08) * lerp(1, 0.35, sleep) * bandLbl;
            const x = B.x + c * bpw;
            return (
              <g key={i} opacity={a}>
                <rect x={x - 6} y={B.y - 6} width={bpw + 12} height={B.h + 12} rx={5} fill="#cfe3ff" opacity={0.22} />
                <rect x={x - 0.5} y={B.y} width={bpw * 0.9 + 1} height={B.h} rx={1.5} fill={TOKEN} />
              </g>
            );
          })}
          <Label x={B.x + B.w} y={B.y + B.h + 46} text="8 wake up for this token" size={32} weight={700} anchor="end" opacity={wake * (1 - sleep) * bandLbl} />
          {/* idle */}
          {g<number>(S.idleN) > 0 && (
            <g opacity={1 - leave4}>
              <Label x={B.x + B.w} y={B.y - 54} text={fmt(248 * g<number>(S.idleN))} size={92} anchor="end" weight={800} />
              <Label x={B.x + B.w} y={B.y - 18} text="of 256 idle for this token" size={28} anchor="end" color={SOFT} />
            </g>
          )}
          <Label x={640} y={B.y + B.h / 2 + 14} text="cold storage" size={40} weight={700} opacity={g<number>(S.storage) * (1 - leave4)} />
        </g>
      )}

      {/* ── the card ── */}
      {cardOn > 0.01 && (
        <g>
          <CardVault uid={UID} x={CARD_R.x} y={CARD_R.y} w={CARD_R.w} h={CARD_R.h} fill={fill} glow={clamp01(pulse)} opacity={clamp01(cardOn)} over={over} />
          <Label x={CARD_R.x + CARD_R.w / 2} y={CARD_R.y - 62 + 10 * (1 - g<number>(S.gbBig))} text="RTX 4090" size={26} color={SOFT} opacity={clamp01(cardOn)} />
          <Label x={CARD_R.x + CARD_R.w / 2} y={CARD_R.y - 16} text="24 GB" size={lerp(40, 56, bump(g<number>(S.cardPulse)) * 0.5 + 0.5 * (1 - g<number>(S.shelf)))} color={CARD_LIT} weight={800} opacity={g<number>(S.gb) * clamp01(cardOn)} />
        </g>
      )}

      {/* hot and cold */}
      <Label x={CARD_R.x + CARD_R.w / 2} y={CARD_R.y - 112} text="hot: on the card" size={28} color={CARD} weight={700} opacity={vis(g<number>(S.hot), g<number>(S.hotOut))} />
      <Label x={SHELF_X + SHELF_W / 2} y={SHELF_TOP + 92} text="cold: beside the processor" size={28} color={CPU} weight={700} opacity={vis(g<number>(S.cold), g<number>(S.tailLbl))} />
      <Label x={100} y={CARD_R.y - 148} text="attention, router," size={26} color={CARD_LIT} anchor="start" opacity={vis(g<number>(S.hotLbl), leave6)} />
      <Label x={100} y={CARD_R.y - 116} text="a few experts you pick" size={26} color={CARD_LIT} anchor="start" opacity={vis(g<number>(S.hotLbl), leave6)} />
      <Label x={MASS.x + MASS.w} y={100} text="the long tail: most of the model" size={30} color={CPU_LIT} anchor="end" opacity={vis(g<number>(S.tailLbl), leave6)} />

      {/* the processor side: rings, then the kernel plate */}
      {rings > 0.01 &&
        ringXs.map((x, i) => (
          <PoolRing key={i} x={x} y={pcy} r={lerp(10, 34, clamp01(rings * 1.4 - i * 0.12))} turn={life * 0.6 + i} opacity={clamp01(rings * 1.4 - i * 0.12)} glow={0.5} />
        ))}
      <Label x={MASS.x + MASS.w} y={100} text="one thread pool per memory domain" size={30} color={CPU_LIT} anchor="end" opacity={vis(rings, leave7)} />

      {plate > 0.01 && (
        <g>
          <Glow uid={UID} kind="gCpu" x={pcx} y={pcy} r={pw * 0.7} opacity={0.6} />
          {Array.from({ length: 14 }, (_, i) => {
            const x = pcx - pw / 2 + ((i + 0.5) / 14) * pw;
            return (
              <g key={i}>
                <rect x={x - 4} y={pcy - ph / 2 - 9} width={8} height={9} fill={CPU} opacity={plate} />
                <rect x={x - 4} y={pcy + ph / 2} width={8} height={9} fill={CPU} opacity={plate} />
              </g>
            );
          })}
          <rect x={pcx - pw / 2} y={pcy - ph / 2} width={pw} height={ph} rx={12} fill="#1a1208" stroke={CPU} strokeWidth={3} opacity={0.96} />
          <rect x={pcx - pw / 2 + 10} y={pcy - ph / 2 + 10} width={Math.max(0, pw - 20)} height={Math.max(0, ph - 20)} rx={8} fill="none" stroke={CPU} strokeOpacity={0.3} />
          <g opacity={1 - leave7}>
            <Label x={pcx} y={pcy - 28} text="AVX-512: vector instructions" size={28} color={CPU_LIT} opacity={g<number>(S.avx)} halo={false} />
            <Label x={pcx} y={pcy + 26} text="AMX: matrix instructions" size={28} color={CPU_LIT} opacity={g<number>(S.amx)} halo={false} />
          </g>
          <g opacity={result}>
            <Label x={pcx} y={pcy - ph / 2 + 34} text="reported by the project" size={24} color={SOFT} halo={false} weight={500} opacity={1 - g<number>(S.thrOut)} />
            <Label x={pcx} y={pcy - ph / 2 + 34} text="end-to-end throughput, as reported" size={24} color={CPU_LIT} halo={false} weight={600} opacity={g<number>(S.thr)} />
            {g<number>(S.dsOut) < 1 && <Label x={pcx} y={pcy + 16} text="DeepSeek-V3" size={44} weight={700} halo={false} opacity={g<number>(S.dsName) * (1 - g<number>(S.dsOut))} />}
            {tps > 0 && <text x={pcx} y={pcy + 30} textAnchor="middle" fontWeight={800} fontSize={100} fontFamily={ui}>
              <tspan fontSize={100} fill={INK} opacity={tps}>
                {'418'}
              </tspan>
              <tspan fontSize={36} fill={CPU_LIT} opacity={g<number>(S.tpsUnit)} dx={10}>
                tokens/s
              </tspan>
            </text>}
            <Label x={pcx} y={pcy + ph / 2 - 22} text="Xeon 4 CPU + one RTX 4090" size={26} color={INK} opacity={g<number>(S.setup)} halo={false} weight={600} />
          </g>
        </g>
      )}

      {/* the token crosses between the two memories */}
      <TokenDot uid={UID} x={crossX} y={crossY} r={8} opacity={crossOn} />

      <Label x={740} y={108} text="Two memories, one model" size={40} weight={700} opacity={two} />
      <Label x={740} y={156} text="next: boot it, send a request" size={28} color={SOFT} weight={500} opacity={g<number>(S.next)} />
    </g>
  );
}

export const vizScene = () => scene;

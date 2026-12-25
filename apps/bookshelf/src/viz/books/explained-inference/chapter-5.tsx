// Inference, chapter 5: shrink the sweep itself. The 14 GB wall shrinks in place; one tile opens into a 256-point
// curve that the real block-of-64 four-bit quantizer turns into a staircase; 4,096 seeded gaussian weights snap to
// their levels (10.7% error); then the wall at 16, 8 and 4 bits beside speed bars on one scale (143, 286, 508
// tokens/s), a 3 GB student at 667, and the four attacks around the wall with their numbers.
import type { ReactNode } from 'react';
import { CanvasLayer, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  ATTACKS,
  AttackIcon,
  BAD,
  ClockRing,
  DIM,
  DRAFT,
  GOOD,
  Ghost,
  INK,
  Label,
  READ,
  VALUE,
  WEIGHT,
  WEIGHT_HI,
  Wall,
  WallDefs,
  clamp,
  lerp,
  smooth,
  span,
  wallSize,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-inference-5';

// ── the quantizer: blocks of 64, scale = largest |w| ÷ 7, codes −8..7 ──
const BLOCK = 64;
const quantize = (w: number[]) => {
  const out: number[] = [];
  const scales: number[] = [];
  for (let b = 0; b < w.length; b += BLOCK) {
    const blk = w.slice(b, b + BLOCK);
    const scale = Math.max(...blk.map(Math.abs)) / 7 || 1;
    scales.push(scale);
    for (const v of blk) out.push(Math.max(-8, Math.min(7, Math.round(v / scale))) * scale);
  }
  return { out, scales };
};
// the curve: made up, 256 points
const N = 256;
const f = (x: number) => 0.6 * Math.sin(2.1 * x) + 0.3 * Math.sin(5.7 * x + 1.2) + 0.15 * Math.sin(11.3 * x + 0.4);
const CURVE = Array.from({ length: N }, (_, i) => f((i / (N - 1)) * 6 - 3));
const { out: CURVE_Q, scales: CURVE_S } = quantize(CURVE);
const GLOBAL_S = Math.max(...CURVE.map(Math.abs)) / 7;
// 4,096 gaussian weights, spread 0.02, mulberry32(3)
const NW = 4096;
const g = gaussian(mulberry32(3));
const WTS = Array.from({ length: NW }, () => g() * 0.02);
const { out: WTS_Q } = quantize(WTS);
let e2 = 0;
let w2 = 0;
for (let i = 0; i < NW; i++) {
  e2 += (WTS[i] - WTS_Q[i]) ** 2;
  w2 += WTS[i] ** 2;
}
const REL_ERR = Math.sqrt(e2 / w2); // 0.107
const jitter = (() => {
  const r = mulberry32(5);
  return Array.from({ length: NW }, () => r());
})();

// ── sizes and speeds: bandwidth 2,000 GB/s ÷ bytes per token ──
const BW = 2000;
const GB16 = 14;
const GB8 = 7;
const GB4 = (7e9 * (4 + 32 / 64)) / 8 / 1e9; // 3.94 GB: 4-bit codes and a 32-bit scale per 64 weights
const GB4_CODES = 3.5;
const GBS = 3; // 1.5B × 2 bytes
const SCALE_FR = 1 - GB4_CODES / GB4; // share of the 4-bit weights that is scales
const TPS = [BW / GB16, BW / GB8, BW / GB4, BW / GBS]; // 143, 286, 508, 667

// ── layout ──
const PLOT = { x: 120, y: 150, w: 1040, h: 290 };
const xOf = (i: number) => PLOT.x + (i / (N - 1)) * PLOT.w;
const yOf = (v: number) => PLOT.y + PLOT.h / 2 - v * (PLOT.h / 2 / 1.05);
const WL = { x: 90, base: 440, p: 30 }; // the wall, left, anchored at its bottom-left
const BARS = { x: 560, px: 600 / TPS[3], h: 30, ys: [150, 240, 330, 420] };
const BAR_NAMES = ['16 bits · 14 GB', '8 bits · 7 GB', '4 bits + scales · 3.9 GB', 'distilled · 3 GB'];
const CLOUD = { x: 120, w: 700, y: 136, rowH: 5 };
const cloudX = (v: number) => CLOUD.x + CLOUD.w / 2 + v * (CLOUD.w / 0.14);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // line 0: the wall, made smaller
  const wallIn = tl.channel('wallIn', 0);
  tl.tween(wallIn, 1, { at: 0.1, dur: 1.4, ease: ease.enter });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(0, 'full size') - 0.3, dur: 2.2, ease: ease.linear });
  tl.tween(sweep, 2, { at: voice.on(0, 'every pass') - 0.05, dur: 0.75, ease: ease.linear });
  tl.tween(sweep, 3, { at: voice.on(0, 'every pass') + 0.75, dur: 0.75, ease: ease.linear });
  const tags0 = tl.channel('tags0', 0);
  tl.tween(tags0, 1, { at: voice.on(0, 'Every trick') - 0.05, dur: 1.2, ease: ease.enter });
  tl.tween(tags0, 0, { at: voice.end(0) + 0.1, dur: 0.5, ease: ease.enter });
  // size of the wall as a fraction of 14 GB (area), shrinking in place
  const size = tl.channel('size', 1);
  tl.tween(size, 0.5, { at: voice.on(0, 'make the weights') - 0.05, dur: 1.1, ease: ease.move });
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(0, 'make the weights') - 0.05, dur: 0.6, ease: ease.enter });
  const helps = tl.channel('helps', 0);
  tl.tween(helps, 1, { at: voice.on(0, 'every pass') - 0.05, dur: 0.6, ease: ease.enter });
  // the wall's place: centre for line 0, gone for lines 1–3, left from line 4
  const place = tl.channel('place', 0);
  const wallOut = tl.channel('wallOut', 0);
  tl.tween(wallOut, 1, { at: voice.at(1) + 0.3, dur: 0.8, ease: ease.move });
  tl.set(place, 1, voice.at(1) + 1.2);
  tl.set(size, 1, voice.at(1) + 1.2);
  tl.set(ghost, 0, voice.at(1) + 1.2);
  tl.tween(wallOut, 0, { at: voice.at(4) - 0.1, dur: 0.9, ease: ease.move });

  // line 1: one tile opens into the curve
  const tile = tl.channel('tile', 0);
  tl.tween(tile, 1, { at: voice.at(1) - 0.05, dur: 1.2, ease: ease.move });
  const curve = tl.channel('curve', 0);
  const c0 = voice.at(1) + 0.6;
  tl.tween(curve, 1, { at: c0, dur: voice.after(1, 'small numbers') - c0, ease: ease.linear });
  const bits16 = tl.channel('bits16', 0);
  tl.tween(bits16, 1, { at: voice.on(1, 'sixteen') - 0.05, dur: 0.5, ease: ease.enter });
  const bits = tl.channel('bits', 16);
  tl.tween(bits, 4, { at: voice.on(2, 'squeeze') - 0.05, dur: 0.9, ease: ease.move });

  // line 2: levels, blocks, own scale, staircase
  const levels = tl.channel('levels', 0);
  tl.tween(levels, 1, { at: voice.on(2, 'sixteen levels') - 0.05, dur: 0.7, ease: ease.draw });
  const blocks = tl.channel('blocks', 0);
  tl.tween(blocks, 1, { at: voice.on(2, 'block of sixty') - 0.05, dur: 0.8, ease: ease.draw });
  const own = tl.channel('own', 0);
  tl.tween(own, 1, { at: voice.on(2, 'each block scaled') - 0.05, dur: 1.4, ease: ease.move });
  const snap = tl.channel('snap', 0);
  tl.tween(snap, 1, { at: voice.on(2, 'curve becomes') - 0.05, dur: 1.4, ease: ease.move });
  const plotOut = tl.channel('plotOut', 0);
  tl.tween(plotOut, 1, { at: voice.end(2) + 0.2, dur: 0.6, ease: ease.enter });

  // line 3: 4,096 weights
  const cloud = tl.channel('cloud', 0);
  tl.tween(cloud, 1, { at: voice.on(3, 'Run') - 0.05, dur: voice.after(3, 'weights') - voice.on(3, 'Run'), ease: ease.linear });
  const damage = tl.channel('damage', 0);
  tl.tween(damage, 1, { at: voice.on(3, 'damage') - 0.05, dur: 1.4, ease: ease.move });
  const err = tl.channel('err', 0);
  tl.tween(err, 1, { at: voice.on(3, 'eleven') - 0.05, dur: 0.6, ease: ease.pop });
  const forgive = tl.channel('forgive', 0);
  tl.tween(forgive, 1, { at: voice.on(3, 'published') - 0.05, dur: 0.6, ease: ease.enter });
  const notFree = tl.channel('notFree', 0);
  tl.tween(notFree, 1, { at: voice.on(3, 'not free') - 0.05, dur: 0.5, ease: ease.enter });
  const cloudOut = tl.channel('cloudOut', 0);
  tl.tween(cloudOut, 1, { at: Math.max(voice.end(3) + 0.2, voice.at(4) - 0.5), dur: 0.4, ease: ease.enter });

  // line 4: half the bytes, double the speed; 16 bits: 143
  tl.tween(size, 0.5, { at: voice.on(4, 'Half') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(ghost, 1, { at: voice.on(4, 'Half') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sweep, 4, { at: voice.on(4, 'double') - 0.05, dur: 0.6, ease: ease.linear });
  tl.tween(sweep, 5, { at: voice.on(4, 'double') + 0.6, dur: 0.6, ease: ease.linear });
  const x2 = tl.channel('x2', 0);
  tl.tween(x2, 1, { at: voice.on(4, 'double') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(x2, 0, { at: voice.on(4, 'Sixteen') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(size, 1, { at: voice.on(4, 'Sixteen') - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(ghost, 0, { at: voice.on(4, 'Sixteen') - 0.4, dur: 0.4, ease: ease.enter });
  const name16 = tl.channel('name16', 0);
  tl.tween(name16, 1, { at: voice.on(4, 'Sixteen') - 0.05, dur: 0.5, ease: ease.enter });
  const bar = ['bar0', 'bar1', 'bar2', 'bar3'].map((k) => tl.channel(k, 0));
  tl.tween(bar[0], 1, { at: voice.on(4, 'one hundred') - 0.05, dur: 0.9, ease: ease.move });

  // line 5: 8 bits, 4 bits
  const ghost14 = tl.channel('ghost14', 0);
  tl.tween(size, GB8 / GB16, { at: voice.on(5, 'Eight bits') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(ghost14, 1, { at: voice.on(5, 'Eight bits') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bar[1], 1, { at: voice.on(5, 'two hundred') - 0.05, dur: 0.9, ease: ease.move });
  const ghost7 = tl.channel('ghost7', 0);
  tl.tween(size, GB4 / GB16, { at: voice.on(5, 'Four bits') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(ghost7, 1, { at: voice.on(5, 'Four bits') - 0.05, dur: 0.5, ease: ease.enter });
  const scales = tl.channel('scales', 0);
  tl.tween(scales, 1, { at: voice.on(5, 'scale per block') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(bar[2], 1, { at: voice.on(5, 'five hundred') - 0.05, dur: 0.9, ease: ease.move });
  const x3 = tl.channel('x3', 0);
  tl.tween(x3, 1, { at: voice.on(5, 'More than') - 0.05, dur: 0.7, ease: ease.draw });

  // line 6–7: teacher and student
  const distil = tl.channel('distil', 0);
  tl.tween(distil, 1, { at: voice.on(6, 'shrinks the network') - 0.05, dur: 1.2, ease: ease.move });
  const teach = tl.channel('teach', 0);
  tl.tween(teach, 1, { at: voice.on(6, 'small student') - 0.05, dur: voice.end(6) - voice.on(6, 'small student'), ease: ease.linear });
  const bill = tl.channel('bill', 0);
  tl.tween(bill, 1, { at: voice.on(6, 'smaller bill') - 0.05, dur: 0.6, ease: ease.pop });
  const studentGB = tl.channel('studentGB', 0);
  tl.tween(studentGB, 1, { at: voice.on(7, 'one and a half') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(bar[3], 1, { at: voice.on(7, 'six hundred') - 0.05, dur: 1.0, ease: ease.move });
  const risk1 = tl.channel('risk1', 0);
  tl.tween(risk1, 1, { at: voice.on(7, 'quantization') - 0.05, dur: 0.5, ease: ease.enter });
  const risk2 = tl.channel('risk2', 0);
  tl.tween(risk2, 1, { at: voice.on(7, 'distillation') - 0.05, dur: 0.5, ease: ease.enter });
  const choose = tl.channel('choose', 0);
  tl.tween(choose, 1, { at: voice.on(7, 'You choose') - 0.05, dur: 0.6, ease: ease.pop });

  // line 8: the four attacks, around a small wall
  const recap = tl.channel('recap', 0);
  tl.tween(recap, 1, { at: voice.at(8) - 0.05, dur: 1.0, ease: ease.move });
  // the wall comes back at full size for the recap
  tl.tween(size, 1, { at: voice.at(8) - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(scales, 0, { at: voice.at(8) - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ghost14, 0, { at: voice.at(8) - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ghost7, 0, { at: voice.at(8) - 0.05, dur: 0.5, ease: ease.enter });
  const lit = ['the cache', 'batching packs', 'speculation banks', 'compression shrinks'].map((w, i) => {
    const c = tl.channel(`lit${i}`, 0);
    tl.tween(c, 1, { at: voice.on(8, w) - 0.05, dur: 0.6, ease: ease.pop });
    return c;
  });
  // a read sweep on each attack, and compression squeezes the wall for a moment
  ['bandwidth bill', 'batching packs', 'speculation banks'].forEach((w, i) => {
    tl.tween(sweep, 6 + i, { at: voice.on(8, w), dur: 1.0, ease: ease.linear });
  });
  tl.tween(size, GB4 / GB16, { at: voice.on(8, 'compression shrinks') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(sweep, 9, { at: voice.on(8, 'the sweep itself') - 0.05, dur: 0.5, ease: ease.linear });
  tl.tween(size, 1, { at: voice.at(9) - 0.2, dur: 1.2, ease: ease.move });
  // line 9: the last frame
  const final = tl.channel('final', 0);
  tl.tween(final, 1, { at: voice.at(9) - 0.2, dur: 1.4, ease: ease.move });
  const nums = tl.channel('nums', 0);
  tl.tween(nums, 1, { at: voice.on(9, 'Four attacks') + 0.2, dur: 1.2, ease: ease.linear });
  const ms7 = tl.channel('ms7', 0);
  tl.tween(ms7, 1, { at: voice.on(9, 'seven') - 0.05, dur: 0.6, ease: ease.pop });

  return {
    tl, life, wallIn, sweep, tags0, size, ghost, helps, place, wallOut, tile, curve, bits16, bits, levels, blocks,
    own, snap, plotOut, cloud, damage, err, forgive, notFree, cloudOut, x2, name16, bar, ghost14, ghost7, scales, x3,
    distil, teach, bill, studentGB, risk1, risk2, choose, recap, lit, final, nums, ms7,
  };
}
const scene = buildScene();

const barAt = (v: number) => {
  const fr = v - Math.floor(v);
  if (fr <= 0.0001) return null;
  return lerp(-0.04, 1.2, fr);
};

/** The 4,096 weights, one row per block of 64, each dot sliding to its level. */
function drawCloud(ctx: CanvasRenderingContext2D, s: SceneState) {
  const a = s.get(scene.cloud) * (1 - s.get(scene.cloudOut));
  if (a <= 0.01) return;
  const d = smooth(s.get(scene.damage));
  const n = Math.floor(NW * clamp(a * 1.2));
  ctx.globalAlpha = Math.min(1, a * 2);
  ctx.lineWidth = 1;
  ctx.strokeStyle = BAD;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / BLOCK);
    const y = CLOUD.y + row * CLOUD.rowH + jitter[i] * 2;
    const x0 = cloudX(WTS[i]);
    const x1 = cloudX(WTS_Q[i]);
    const x = lerp(x0, x1, d);
    if (d > 0.02) {
      ctx.globalAlpha = Math.min(1, a * 2) * 0.7;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.globalAlpha = Math.min(1, a * 2);
    ctx.fillStyle = d > 0.98 ? WEIGHT_HI : '#d6e2f0';
    ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
  }
  ctx.globalAlpha = 1;
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const nodes: ReactNode[] = [];
  const recap = smooth(s.get(scene.recap));
  const final = smooth(s.get(scene.final));

  // ───────── the wall: centre in line 0, left from line 4 ─────────
  const place = s.get(scene.place);
  const wallOut = smooth(s.get(scene.wallOut));
  const size = s.get(scene.size);
  const W0 = place < 0.5 ? { x: 363, base: 470, p: 40 } : WL;
  // in the recap and the last frame the wall moves to its place
  const RC = { x: 170, base: 380, p: 13 };
  const FN = { x: 640 - wallSize(28).w / 2, base: 390, p: 28 };
  let W = W0;
  if (recap > 0) W = { x: lerp(W0.x, RC.x, recap), base: lerp(W0.base, RC.base, recap), p: lerp(W0.p, RC.p, recap) };
  if (final > 0) W = { x: lerp(W.x, FN.x, final), base: lerp(W.base, FN.base, final), p: lerp(W.p, FN.p, final) };
  const full = wallSize(W.p);
  const k = Math.sqrt(size);
  const pk = W.p * k;
  const cur = wallSize(pk);
  const wy = W.base - full.h;
  const cy = W.base - cur.h;
  const wallVis = s.get(scene.wallIn) * (1 - wallOut);
  const scalesU = s.get(scene.scales);
  const distilVis = smooth(s.get(scene.distil)) * (1 - recap);
  if (wallVis * (1 - distilVis) > 0.01) {
    const g14 = Math.max(s.get(scene.ghost), s.get(scene.ghost14));
    const g7 = s.get(scene.ghost7);
    const w7 = wallSize(W.p * Math.sqrt(0.5));
    // the 4-bit wall: codes (3.5 GB), with a thin strip of scales (0.44 GB) on top
    const pc = pk;
    const stripH = cur.h * SCALE_FR * scalesU;
    nodes.push(
      <g key="wall" opacity={wallVis * (1 - distilVis)}>
        <Ghost x={W.x} y={wy} w={full.w} h={full.h} opacity={g14 * (1 - final)} />
        <Ghost x={W.x} y={W.base - w7.h} w={w7.w} h={w7.h} opacity={g7 * (1 - final)} color={DIM} />
        <g>
          <Wall id={ID} x={W.x} y={cy + stripH} pitch={pc * (1 - SCALE_FR * scalesU)} sweep={barAt(s.get(scene.sweep))} shimmer={life} />
          {stripH > 0.5 && <rect x={W.x - 4} y={cy - 4} width={cur.w * (1 - SCALE_FR * scalesU) + 8} height={stripH} rx={3} fill={VALUE} opacity={0.9} />}
        </g>
      </g>,
    );
    // names
    const wName = place < 0.5 ? '14 GB' : null;
    const helps = s.get(scene.helps);
    const x2 = s.get(scene.x2);
    const n16 = s.get(scene.name16);
    const sizeText = size > 0.99 ? '14 GB' : size > 0.45 && size < 0.55 ? '7 GB' : size < 0.3 ? '3.9 GB' : '';
    nodes.push(
      <g key="wallNames" opacity={wallVis * (1 - recap) * (1 - distilVis)}>
        {wName && (
          <Label x={W.x} y={wy - 28} size={32} anchor="start" weight={700}>
            weights <tspan fill={WEIGHT_HI}>{size < 0.99 ? '14 GB → smaller' : '14 GB'}</tspan>
          </Label>
        )}
        {place < 0.5 && <Label x={W.x + full.w / 2} y={W.base + 48} size={28} weight={600} color={READ} text="helps passes that wait on reading weights" opacity={helps} />}
        {place >= 0.5 && (
          <g>
            <Label x={W.x} y={W.base + 44} size={30} anchor="start" weight={700} opacity={Math.max(n16, s.get(scene.ghost14))}>
              {size > 0.99 ? '16 bits: ' : size > 0.45 && size < 0.55 ? (s.get(scene.ghost14) > 0.5 ? '8 bits: ' : 'half the bytes: ') : '4 bits + scales: '}
              <tspan fill={WEIGHT_HI}>{sizeText}</tspan>
            </Label>
            {s.get(scene.ghost) > 0.01 && s.get(scene.ghost14) < 0.01 && (
              <Label x={W.x} y={W.base + 44} size={30} anchor="start" weight={700} opacity={s.get(scene.ghost) * (1 - n16)}>
                half the bytes: <tspan fill={WEIGHT_HI}>7 GB</tspan>
              </Label>
            )}
            {x2 > 0.01 && <Label x={W.x + w7.w + 30} y={W.base - w7.h / 2 + 18} size={56} anchor="start" weight={800} color={READ} text="2× speed" opacity={x2} />}
            {n16 > 0.01 && (
              <g opacity={n16 * (1 - final) * clamp((size - 0.9) / 0.1)}>
                <ClockRing x={W.x + full.w - 92} y={wy - 36} r={14} fill={1} />
                <Label x={W.x + full.w} y={wy - 26} size={30} anchor="end" weight={700} color={READ} text="7 ms" />
              </g>
            )}
            {scalesU > 0.01 && <Label x={W.x} y={W.base + 80} size={22} anchor="start" weight={600} color={VALUE} text="a 32-bit scale per 64 weights adds 0.5 bit" opacity={scalesU * (1 - s.get(scene.x3))} />}
          </g>
        )}
      </g>,
    );
  }

  // line 0: the earlier tricks, docked to the right
  const tags0 = s.get(scene.tags0);
  if (tags0 > 0.01) {
    nodes.push(
      <g key="tags0" opacity={tags0}>
        {ATTACKS.slice(0, 3).map((a, i) => (
          <g key={a}>
            <AttackIcon kind={a} x={1100} y={190 + i * 110} s={1.2} />
            <Label x={1100} y={240 + i * 110} size={22} weight={600} color={DIM} text={['cache', 'batching', 'speculation'][i]} />
          </g>
        ))}
      </g>,
    );
  }

  // ───────── lines 1–2: a tile opens into the curve, the quantizer makes it a staircase ─────────
  const tile = s.get(scene.tile);
  const plotOut = s.get(scene.plotOut);
  if (tile > 0.01 && plotOut < 1) {
    const u = smooth(tile);
    // from one tile of the wall in the middle to the plot's frame
    const t0 = { x: 363 + 6 * 40, y: 470 - wallSize(40).h + 3 * 40, w: 34, h: 34 };
    const fx = lerp(t0.x, PLOT.x - 20, u);
    const fy = lerp(t0.y, PLOT.y - 20, u);
    const fw = lerp(t0.w, PLOT.w + 40, u);
    const fh = lerp(t0.h, PLOT.h + 40, u);
    const cv = s.get(scene.curve);
    const levels = s.get(scene.levels);
    const blocks = s.get(scene.blocks);
    const own = smooth(s.get(scene.own));
    const snap = smooth(s.get(scene.snap));
    const parts: ReactNode[] = [];
    parts.push(<rect key="frame" x={fx} y={fy} width={fw} height={fh} rx={12} fill={WEIGHT} fillOpacity={lerp(0.9, 0.08, u)} stroke={WEIGHT_HI} strokeOpacity={0.5} strokeWidth={2} />);
    // level lines: 16 per block, global spacing first, then each block's own
    if (levels > 0.01) {
      for (let b = 0; b < 4; b++) {
        const sc = lerp(GLOBAL_S, CURVE_S[b], own);
        const x0 = xOf(b * BLOCK);
        const x1 = xOf(b * BLOCK + BLOCK - 1);
        for (let q = -8; q <= 7; q++) {
          const y = yOf(q * sc);
          parts.push(<line key={`lv${b}${q}`} x1={x0} x2={lerp(x0, x1, levels)} y1={y} y2={y} stroke={WEIGHT_HI} strokeOpacity={q === 0 ? 0.45 : 0.22} strokeWidth={1.2} />);
        }
      }
    }
    if (blocks > 0.01) {
      for (let b = 1; b < 4; b++) {
        const x = (xOf(b * BLOCK - 1) + xOf(b * BLOCK)) / 2;
        parts.push(<line key={`bk${b}`} x1={x} x2={x} y1={PLOT.y - 10} y2={PLOT.y - 10 + (PLOT.h + 20) * blocks} stroke={INK} strokeWidth={2.5} strokeDasharray="7 6" />);
      }
    }
    // the curve: a line through the points, then the staircase
    if (cv > 0.01) {
      const n = Math.max(2, Math.floor(N * cv));
      let d = '';
      for (let i = 0; i < n; i++) {
        const v = lerp(CURVE[i], CURVE_Q[i], snap);
        d += `${i ? 'L' : 'M'} ${xOf(i).toFixed(1)} ${yOf(v).toFixed(1)} `;
      }
      parts.push(<path key="curve" d={d} fill="none" stroke={snap > 0.5 ? VALUE : READ} strokeWidth={3} strokeLinejoin="round" />);
      for (let i = 0; i < n; i += 2) parts.push(<circle key={`p${i}`} cx={xOf(i)} cy={yOf(lerp(CURVE[i], CURVE_Q[i], snap))} r={2.6} fill={INK} opacity={0.75} />);
    }
    const bitsV = s.get(scene.bits);
    nodes.push(
      <g key="plot" opacity={(1 - plotOut) * clamp(tile * 3)}>
        {parts}
        <Label x={PLOT.x + PLOT.w} y={PLOT.y - 40} size={44} anchor="end" weight={800} color={bitsV < 15.5 ? VALUE : INK} opacity={s.get(scene.bits16)}>
          {Math.round(bitsV)} <tspan fontSize={28} fontWeight={600} fill={DIM}>{levels > 0.05 ? 'bits = 16 levels' : 'bits per weight'}</tspan>
        </Label>
        <Label x={PLOT.x} y={PLOT.y - 40} size={22} anchor="start" weight={500} color={DIM} text="a made-up curve, not real weights" opacity={span(cv, 0.1, 0.3)} />
        <Label x={640} y={PLOT.y + PLOT.h + 62} size={28} weight={600} text="blocks of 64, each with its own scale" opacity={blocks} />
        <Label x={PLOT.x + PLOT.w} y={PLOT.y + PLOT.h + 62} size={26} anchor="end" weight={700} color={VALUE} text="" opacity={snap} />
      </g>,
    );
  }

  // ───────── line 3: 4,096 weights snap to their levels ─────────
  const cloudU = s.get(scene.cloud) * (1 - s.get(scene.cloudOut));
  if (cloudU > 0.01) {
    nodes.push(
      <g key="cloudFrame" opacity={clamp(cloudU * 4)}>
        <rect x={CLOUD.x - 20} y={CLOUD.y - 8} width={CLOUD.w + 40} height={(NW / BLOCK) * CLOUD.rowH + 16} rx={10} fill={WEIGHT} fillOpacity={0.08} stroke={WEIGHT_HI} strokeOpacity={0.35} strokeWidth={1.5} />
        <line x1={cloudX(0)} x2={cloudX(0)} y1={CLOUD.y - 8} y2={CLOUD.y + (NW / BLOCK) * CLOUD.rowH + 8} stroke={WEIGHT_HI} strokeOpacity={0.5} strokeWidth={1.5} />
        <Label x={cloudX(0)} y={CLOUD.y + (NW / BLOCK) * CLOUD.rowH + 40} size={22} weight={600} color={DIM} text="0" />
        <Label x={cloudX(-0.06)} y={CLOUD.y + (NW / BLOCK) * CLOUD.rowH + 40} size={22} weight={600} color={DIM} text="−0.06" />
        <Label x={cloudX(0.06)} y={CLOUD.y + (NW / BLOCK) * CLOUD.rowH + 40} size={22} weight={600} color={DIM} text="+0.06" />
      </g>,
    );
    nodes.push(<CanvasLayer key="cloud" state={s} draw={drawCloud} />);
    const errU = s.get(scene.err);
    nodes.push(
      <g key="cloudNames" opacity={1 - s.get(scene.cloudOut)}>
        <Label x={CLOUD.x} y={CLOUD.y - 22} size={28} anchor="start" weight={700} opacity={clamp(cloudU * 3)}>
          4,096 random weights <tspan fill={DIM} fontWeight={500} fontSize={22}>one row per block of 64</tspan>
        </Label>
        {errU > 0.01 && (
          <g opacity={errU}>
            <Label x={1040} y={250} size={110} weight={800} color={BAD} text="11%" />
            <Label x={1040} y={292} size={28} weight={600} text="error per weight" />
            <Label x={1040} y={324} size={22} weight={500} color={DIM} text={`measured: ${(REL_ERR * 100).toFixed(1)}%`} />
          </g>
        )}
        <Label x={1040} y={396} size={26} weight={700} color={GOOD} text="published, 3 or 4 bits:" opacity={s.get(scene.forgive)} />
        <Label x={1040} y={430} size={26} weight={700} color={GOOD} text="no significant loss" opacity={s.get(scene.forgive)} />
        <Label x={1040} y={472} size={26} weight={700} color={BAD} text="but not free" opacity={s.get(scene.notFree)} />
      </g>,
    );
  }

  // ───────── lines 4–7: speed bars on one scale ─────────
  const barsOut = final;
  const bars = scene.bar.map((c) => s.get(c));
  if (bars[0] > 0.01 && barsOut < 1) {
    const risk1 = s.get(scene.risk1);
    const risk2 = s.get(scene.risk2);
    const parts: ReactNode[] = [];
    bars.forEach((u, i) => {
      if (u <= 0.01) return;
      const y = BARS.ys[i];
      const w = TPS[i] * BARS.px * smooth(u);
      const col = i === 3 ? DRAFT : i === 0 ? WEIGHT_HI : READ;
      const inside = i === 3;
      parts.push(
        <g key={`b${i}`} opacity={clamp(u * 3)}>
          <Label x={BARS.x} y={y - 12} size={24} anchor="start" weight={600} color={DIM} text={BAR_NAMES[i]} />
          <rect x={BARS.x} y={y} width={w} height={BARS.h} rx={6} fill={col} />
          {inside ? (
            <Label x={BARS.x + w - 12} y={y + 24} size={26} anchor="end" weight={800} color="#0b1a10" halo={false} opacity={span(u, 0.6, 1)}>
              {Math.round(TPS[i])} tokens/s
            </Label>
          ) : (
            <Label x={BARS.x + w + 12} y={y + 25} size={30} anchor="start" weight={800} opacity={span(u, 0.6, 1)}>
              {Math.round(TPS[i])}{i === 0 && <tspan fontSize={22} fontWeight={500} fill={DIM}> tokens/s</tspan>}
            </Label>
          )}
        </g>,
      );
    });
    const x3 = s.get(scene.x3);
    if (x3 > 0.01) {
      const xa = BARS.x + TPS[0] * BARS.px;
      const xb = BARS.x + TPS[2] * BARS.px;
      // the 143 bar laid end to end along the 508 bar: three fit, with room to spare
      const step = xa - BARS.x;
      const y2 = BARS.ys[2];
      void xb;
      parts.push(
        <g key="x3" opacity={1 - smooth(s.get(scene.distil))}>
          {[1, 2, 3].map((m) => (
            <g key={m} opacity={span(x3, (m - 1) / 3, m / 3)}>
              <rect x={BARS.x + (m - 1) * step + 2} y={y2 + BARS.h + 8} width={step - 4} height={8} rx={3} fill={WEIGHT_HI} />
              <line x1={BARS.x + m * step} x2={BARS.x + m * step} y1={y2 - 4} y2={y2 + BARS.h + 4} stroke="#0b1a10" strokeWidth={3} />
            </g>
          ))}
          <Label x={BARS.x + 3 * step + 12} y={y2 + BARS.h + 44} size={28} anchor="start" weight={800} color={GOOD} text="more than 3×" opacity={span(x3, 0.8, 1)} />
        </g>,
      );
    }
    if (risk1 > 0.01) parts.push(<Label key="r1" x={850} y={BARS.ys[2] - 12} size={24} anchor="start" weight={700} color={VALUE} text="precision at risk" opacity={risk1 * (1 - recap)} />);
    if (risk2 > 0.01) parts.push(<Label key="r2" x={850} y={BARS.ys[3] - 12} size={24} anchor="start" weight={700} color={DRAFT} text="capability at risk" opacity={risk2 * (1 - recap)} />);
    const ch = s.get(scene.choose) * (1 - recap);
    if (ch > 0.01)
      parts.push(<Label key="choose" x={1200} y={BARS.ys[3] + BARS.h + 50} size={30} anchor="end" weight={800} text="you choose" opacity={ch} />);
    nodes.push(
      <g key="bars" opacity={1 - barsOut}>
        <Label x={BARS.x} y={BARS.ys[0] - 50} size={22} anchor="start" weight={500} color={DIM} text="best case: 2 TB/s ÷ bytes of weights" opacity={clamp(bars[0] * 3) * (1 - smooth(s.get(scene.distil)))} />
        {parts}
      </g>,
    );
  }

  // ───────── lines 6–7: teacher and student ─────────
  const distil = s.get(scene.distil) * (1 - recap);
  if (distil > 0.01) {
    const T = { x: 70, base: 470, p: 20 };
    const tw = wallSize(T.p);
    const sp = T.p * Math.sqrt(GBS / GB16);
    const sw = wallSize(sp);
    const sx = 400;
    const teach = s.get(scene.teach);
    const flow: ReactNode[] = [];
    if (teach > 0.01)
      for (let i = 0; i < 5; i++) {
        const fr = (life * 0.6 + i / 5) % 1;
        flow.push(<rect key={i} x={lerp(T.x + tw.w + 16, sx - 16, fr) - 7} y={T.base - tw.h / 2 - 7 - Math.sin(fr * Math.PI) * 24} width={14} height={14} rx={3} fill={WEIGHT_HI} opacity={teach * Math.sin(fr * Math.PI)} />);
      }
    const bill = s.get(scene.bill) * (1 - s.get(scene.choose));
    const sg = s.get(scene.studentGB);
    nodes.push(
      <g key="distil" opacity={smooth(distil)}>
        <Wall id={ID} x={T.x} y={T.base - tw.h} pitch={T.p} shimmer={life} />
        <Wall id={ID} x={sx} y={T.base - sw.h} pitch={sp} base="#5f9a6a" hi={DRAFT} shimmer={life} />
        {flow}
        <Label x={T.x} y={T.base - tw.h - 22} size={26} anchor="start" weight={700} text="teacher: big model" opacity={clamp(teach * 4)} />
        <Label x={sx + sw.w / 2} y={T.base - sw.h - 22} size={26} weight={700} color={DRAFT} text="student" opacity={clamp(teach * 4)} />
        {bill > 0.01 && (
          <g opacity={bill} transform={`rotate(${(1 - bill) * 15 + Math.sin(life * 1.5) * 2} ${sx + sw.w / 2} ${T.base})`}>
            <line x1={sx + sw.w / 2} y1={T.base} x2={sx + sw.w / 2} y2={T.base + 14} stroke={INK} strokeWidth={2} />
            <path d={`M ${sx + sw.w / 2 - 70} ${T.base + 14} h 122 l 18 18 l -18 18 h -122 z`} fill="#1a2a1c" stroke={DRAFT} strokeWidth={2} />
            <Label x={sx + sw.w / 2 - 6} y={T.base + 40} size={22} weight={700} halo={false} text="smaller bill" />
          </g>
        )}
        <Label x={T.x} y={T.base + 92} size={26} anchor="start" weight={700} opacity={sg * (1 - s.get(scene.risk1))}>
          1.5B × 2 bytes = <tspan fill={DRAFT}>3 GB</tspan>
        </Label>
      </g>,
    );
  }

  // ───────── line 8 and 9: the four attacks around the wall ─────────
  if (recap > 0.01) {
    const litU = scene.lit.map((c) => s.get(c));
    const nums = s.get(scene.nums);
    const RP = [
      { x: 96, y: 170 },
      { x: 466, y: 170 },
      { x: 96, y: 470 },
      { x: 466, y: 470 },
    ];
    const FP = [
      { x: 200, y: 190 },
      { x: 200, y: 390 },
      { x: 1080, y: 190 },
      { x: 1080, y: 390 },
    ];
    const NAMES = ['cache', 'batching', 'speculation', 'compression'];
    const NUMS = ['', 'scheduling 1.37×', '1.96×', '143 → 508 tokens/s'];
    nodes.push(
      <g key="recap">
        {ATTACKS.map((a, i) => {
          const u = litU[i];
          if (u < 0.01) return null;
          const x = lerp(RP[i].x, FP[i].x, final);
          const y = lerp(RP[i].y, FP[i].y, final);
          const sc = lerp(1.2, 1.8, final) * (0.6 + 0.4 * smooth(u));
          const numU = clamp(nums * 4 - i);
          return (
            <g key={a} opacity={clamp(u * 2)}>
              <AttackIcon kind={a} x={x} y={y - 30} s={sc} />
              <Label x={x} y={y + lerp(30, 44, final)} size={lerp(24, 30, final)} weight={700} text={NAMES[i]} />
              {NUMS[i] && <Label x={x} y={y + 82} size={i === 2 ? 32 : 26} weight={800} color={i === 3 ? READ : GOOD} text={NUMS[i]} opacity={numU} />}
              {(i === 1 || i === 2) && <Label x={x} y={y + 110} size={20} weight={500} color={DIM} text={i === 1 ? 'simulated, chapter 3' : 'simulated, chapter 4'} opacity={numU} />}
            </g>
          );
        })}
      </g>,
    );
    // the 7 ms clock under the wall at the end
    const ms7 = Math.max(final * 0.999, s.get(scene.ms7));
    if (final > 0.01) {
      const fw = wallSize(FN.p);
      nodes.push(
        <g key="ms7" opacity={final}>
          <ClockRing x={FN.x + fw.w / 2 - 215} y={FN.base + 92} r={28} fill={1} />
          <Label x={FN.x + fw.w / 2 + 20} y={FN.base + 116} size={72} weight={800} color={READ}>
            7 ms <tspan fontSize={30} fontWeight={600} fill={DIM}>per token</tspan>
          </Label>
          <circle cx={FN.x + fw.w / 2 - 215} cy={FN.base + 92} r={40 + 20 * s.get(scene.ms7)} fill={READ} opacity={0.15 * s.get(scene.ms7)} />
          <Label x={FN.x} y={FN.base - fw.h - 28} size={30} anchor="start" weight={700} opacity={ms7}>
            weights <tspan fill={WEIGHT_HI}>14 GB</tspan>
          </Label>
        </g>,
      );
    }
  }

  return (
    <g>
      <defs>
        <WallDefs id={ID} />
      </defs>
      {nodes}
    </g>
  );
}

export const vizScene = () => scene;

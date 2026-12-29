// Computer Vision, chapter 1: one big grid of pixel numbers is read by a sliding window through three hand-written
// kernels; each pass draws its own glowing map, and the three maps stack up as the layer's output.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import type { ReactNode } from 'react';
import recording from './chapter-1.voice.json';
import {
  CastDefs,
  CellGrid,
  CellNum,
  DIM,
  FIRE,
  IMG1,
  INK,
  K_CHECK,
  K_HORZ,
  K_VERT,
  NEG,
  POS,
  Plate,
  SOFT,
  StageGlow,
  Stamp,
  Stencil,
  TEAL_LIT,
  Txt,
  WIN,
  WindowBox,
  bump,
  clamp01,
  conv,
  fireColor,
  fmt,
  lerp,
  makeGrid,
  normAbs,
  pixColor,
  popIn,
  smooth,
  stag,
} from './cast';
import type { Grid } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-vision-1';

// ── geometry ───────────────────────────────────────────────────────────────
const GX = 56; // the image
const GY = 72;
const GC = 36;
const MX = 872; // the map
const MY = 100;
const MC = 36;
const KX = 672; // the kernel, at home
const KY = 196;
const KC = 58;
const LX = 672; // the loupe: the window's nine numbers copied big
const LY = 420;
const LC = 58;

// ── data ───────────────────────────────────────────────────────────────────
const KERNELS = [K_VERT, K_HORZ, K_CHECK];
const RAW = KERNELS.map((k) => conv(IMG1, k));
const MAPS = [normAbs(RAW[0], 3.84), normAbs(RAW[1], 3.84), normAbs(RAW[2], 4.43)];
const NAMES = ['vertical-edge', 'horizontal-edge', 'checker'];
const ZERO = makeGrid(10, () => 0);
/** the made-up starting weights from the plan, and five steps toward the vertical kernel */
const NOISE: Grid = [
  [0.8, -1.3, 0.2],
  [-0.5, 1.1, -0.9],
  [0.4, -0.1, 1.5],
];
const FLICKER: Grid[] = (() => {
  const rand = mulberry32(31);
  return Array.from({ length: 12 }, () => makeGrid(3, () => Math.round((rand() * 3.2 - 1.6) * 10) / 10));
})();
const window3 = (r: number, c: number): Grid => makeGrid(3, (a, b) => IMG1[r + a][c + b]);

// ── timeline ───────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: the picture, its numbers, the unanswered questions
  const img = tl.channel('img', 0);
  tl.tween(img, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const scan = tl.channel('scan', -1.2);
  tl.tween(scan, 12.6, { at: voice.on(0, 'grid') - 0.1, dur: 3.0, ease: ease.linear });
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(0, 'numbers') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(count, 0, { at: voice.on(1, 'tiny') - 0.5, dur: 0.5, ease: ease.move });
  const photo = tl.channel('photo', 0);
  tl.tween(photo, 1, { at: voice.on(0, 'Nothing') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(photo, 0, { at: voice.on(1, 'tiny') - 0.5, dur: 0.5, ease: ease.move });
  const q = [tl.channel('q0', 0), tl.channel('q1', 0), tl.channel('q2', 0)];
  ['edge', 'texture', 'shape'].forEach((w, i) => {
    tl.tween(q[i], 1, { at: voice.on(0, w) - 0.05, dur: 0.5, ease: ease.pop });
    tl.tween(q[i], 0, { at: voice.on(1, 'starts') + i * 0.1, dur: 0.5, ease: ease.move });
  });

  // line 1: the window hops between three tiny patterns
  const win = tl.channel('win', { r: 3, c: 0 });
  const winOn = tl.channel('winOn', 0);
  const loupe = tl.channel('loupe', 0);
  const dim = tl.channel('dim', 0);
  const tiny = tl.channel('tiny', 0);
  const tp = voice.on(1, 'tiny');
  tl.tween(winOn, 1, { at: tp - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(loupe, 1, { at: tp, dur: 0.5, ease: ease.enter });
  tl.tween(dim, 1, { at: tp, dur: 0.5, ease: ease.move });
  tl.tween(tiny, 1, { at: tp - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tiny, 0, { at: voice.on(2, 'weights'), dur: 0.5, ease: ease.move });
  tl.tween(win, { r: 2, c: 2 }, { at: voice.on(1, 'patterns') + 0.2, dur: 0.45, ease: ease.move });
  tl.tween(win, { r: 8, c: 8 }, { at: voice.on(1, 'this') + 0.1, dur: 0.55, ease: ease.move });
  tl.tween(win, { r: 3, c: 0 }, { at: voice.on(1, 'of') + 0.15, dur: 0.6, ease: ease.move });

  // line 2: the kernel lifts out of the window and shows its weights
  const kOn = tl.channel('kOn', 0);
  const kNums = tl.channel('kNums', 0);
  const kNeg = tl.channel('kNeg', 0);
  const kPos = tl.channel('kPos', 0);
  const kName = tl.channel('kName', 0);
  const kSize = tl.channel('kSize', 0);
  tl.tween(kOn, 1, { at: voice.on(2, 'kernel') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(kSize, 1, { at: voice.on(2, 'three') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(kNums, 1, { at: voice.on(2, 'three'), dur: 1.5, ease: ease.linear });
  tl.tween(kName, 1, { at: voice.on(2, 'vertical') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(kNeg, 1, { at: voice.on(2, 'negative') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(kPos, 1, { at: voice.on(2, 'positive') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(dim, 0, { at: voice.on(3, 'Slide'), dur: 0.5, ease: ease.move });

  // line 3: slide, multiply and add, draw the map
  const pass = tl.channel('pass', 0); // 0..1 first pass, 1..2 second, 2..3 third
  const follow = tl.channel('follow', 0);
  const s3 = voice.on(3, 'Slide');
  tl.set(follow, 1, s3 - 0.05);
  tl.tween(win, { r: 0, c: 0 }, { at: s3 - 0.4, dur: 0.3, ease: ease.move });
  tl.tween(pass, 0.3, { at: s3, dur: voice.on(3, 'multiply') - 0.15 - s3, ease: ease.linear });
  const mult = tl.channel('mult', 0);
  const prod = tl.channel('prod', 0);
  const eq = tl.channel('eq', 0);
  const fly = tl.channel('fly', 0);
  const m3 = voice.on(3, 'multiply');
  tl.tween(mult, 1, { at: m3 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(prod, 1, { at: voice.on(3, 'and') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(eq, 1, { at: voice.on(3, 'add') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(prod, 2, { at: voice.on(3, 'stop') - 0.1, dur: 0.6, ease: ease.move }); // collapse to one sum
  const draws = voice.on(3, 'draws');
  tl.tween(fly, 1, { at: draws - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(mult, 0, { at: draws, dur: 0.6, ease: ease.move });
  tl.set(prod, 0, draws + 0.62);
  tl.tween(pass, 1, { at: draws + 0.6, dur: voice.on(3, 'either') - draws - 0.9, ease: ease.linear });
  const legend = tl.channel('legend', 0);
  tl.tween(legend, 1, { at: voice.on(3, 'bright') - 0.05, dur: 0.5, ease: ease.enter });
  const either = tl.channel('either', 0);
  tl.tween(either, 1, { at: voice.on(3, 'either') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(eq, 0, { at: voice.on(4, 'Look'), dur: 0.6, ease: ease.move });

  // line 4: the walls fire, the inside stays dark
  const walls = tl.channel('walls', 0);
  const inside = tl.channel('inside', 0);
  tl.set(follow, 0, voice.end(3));
  tl.tween(win, { r: 3, c: 0 }, { at: voice.end(3), dur: 0.5, ease: ease.move });
  tl.tween(legend, 0, { at: voice.on(4, 'left') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(either, 0, { at: voice.on(4, 'left') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(walls, 1, { at: voice.on(4, 'left') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(win, { r: 3, c: 2 }, { at: voice.on(4, 'flat') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(inside, 1, { at: voice.on(4, 'flat') - 0.05, dur: 0.5, ease: ease.enter });

  // line 5: the stencil turns on its side; the horizontal pass
  const turn = tl.channel('turn', 0);
  const name = tl.channel('name', 0); // which kernel the labels name (0, 1, 2), stepping
  tl.tween(walls, 0, { at: voice.on(5, 'different'), dur: 0.5, ease: ease.move });
  tl.tween(inside, 0, { at: voice.on(5, 'different'), dur: 0.5, ease: ease.move });
  tl.tween(win, { r: 0, c: 0 }, { at: voice.on(5, 'question'), dur: 0.6, ease: ease.move });
  const h5 = voice.on(5, 'horizontal');
  tl.tween(turn, 90, { at: h5 - 0.1, dur: 0.9, ease: ease.move });
  tl.set(name, 1, h5 + 0.25);
  tl.set(follow, 1, h5 + 0.85);
  tl.tween(pass, 2, { at: h5 + 0.8, dur: 1.5, ease: ease.linear });
  const hwalls = tl.channel('hwalls', 0);
  tl.tween(hwalls, 1, { at: voice.on(5, 'top') - 0.05, dur: 0.5, ease: ease.enter });
  tl.set(follow, 0, voice.on(5, 'instead'));
  tl.tween(win, { r: 0, c: 3 }, { at: voice.on(5, 'instead'), dur: 0.4, ease: ease.move });

  // line 6: the checker stencil; the smooth square barely registers, the patch blazes
  const morphC = tl.channel('morphC', 0);
  const f6 = voice.on(6, 'fine');
  tl.tween(hwalls, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(win, { r: 0, c: 0 }, { at: voice.at(6) + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(morphC, 1, { at: f6 - 0.1, dur: 0.8, ease: ease.move });
  tl.set(name, 2, f6 + 0.2);
  tl.set(follow, 1, f6 + 0.6);
  tl.tween(pass, 3, { at: f6 + 0.6, dur: 1.4, ease: ease.linear });
  tl.set(follow, 0, f6 + 2.0);
  const smoothSq = tl.channel('smoothSq', 0);
  const blaze = tl.channel('blaze', 0);
  tl.tween(win, { r: 2, c: 2 }, { at: f6 + 2.05, dur: 0.4, ease: ease.move });
  tl.tween(smoothSq, 1, { at: voice.on(6, 'smooth') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(win, { r: 8, c: 8 }, { at: voice.on(6, 'patch') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(blaze, 1, { at: voice.on(6, 'patch') - 0.05, dur: 0.6, ease: ease.enter });

  // line 7: two maps side by side; inside the checker both read 0.00; the cancellation; the border
  const l7 = tl.channel('l7', 0);
  const t7 = voice.on(7, 'quiet');
  tl.tween(l7, 1, { at: t7 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(smoothSq, 0, { at: t7 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(blaze, 0, { at: t7 - 0.2, dur: 0.4, ease: ease.move });
  const box7 = tl.channel('box7', 0);
  const zero7 = tl.channel('zero7', 0);
  const cancel = tl.channel('cancel', 0);
  const border = tl.channel('border', 0);
  const hGone = tl.channel('hGone', 0);
  tl.tween(box7, 1, { at: voice.on(7, 'inside') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(zero7, 1, { at: voice.on(7, 'exactly') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(cancel, 1, { at: voice.on(7, 'alternation') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cancel, 2, { at: voice.on(7, 'cancels'), dur: 0.8, ease: ease.move });
  tl.tween(hGone, 1, { at: voice.on(7, 'Only') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(border, 1, { at: voice.on(7, 'border') - 0.1, dur: 0.6, ease: ease.enter });

  // line 8: nobody designs the weights; noise, nudged into a detector; these three written by hand
  const l8 = tl.channel('l8', 0); // clears line 7
  tl.tween(l8, 1, { at: voice.on(8, 'matters') - 0.3, dur: 0.7, ease: ease.move });
  const trio = tl.channel('trio', 0); // the three stencils, small, then into a question mark
  tl.tween(trio, 1, { at: voice.on(8, 'matters'), dur: 0.6, ease: ease.enter });
  tl.tween(trio, 2, { at: voice.on(8, 'nobody') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(trio, 3, { at: voice.on(8, 'random') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(trio, 4, { at: voice.on(8, 'These') - 0.1, dur: 0.6, ease: ease.move });
  const noise = tl.channel('noise', 0); // 0 hidden, 1 the stencil is there with flickering noise
  const nudge = tl.channel('nudge', 0); // 0..5 steps toward the detector
  const settle = tl.channel('settle', 0);
  const n8 = voice.on(8, 'random');
  tl.tween(noise, 1, { at: n8 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(nudge, 5, { at: voice.on(8, 'training') - 0.05, dur: voice.on(8, 'emerge') - voice.on(8, 'training'), ease: ease.linear });
  tl.tween(settle, 1, { at: voice.on(8, 'detectors') - 0.05, dur: 0.6, ease: ease.enter });
  const hand = tl.channel('hand', 0); // the three real stencils slide back in
  const stamp = tl.channel('stamp', 0);
  tl.tween(noise, 0, { at: voice.on(8, 'These') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(hand, 1, { at: voice.on(8, 'These') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(stamp, 1, { at: voice.on(8, 'wrote') - 0.05, dur: 0.5, ease: ease.enter });

  // line 9: a bank of detectors, each drawing its own map
  const bank = tl.channel('bank', 0);
  const fills = tl.channel('fills', 0);
  const lives = tl.channel('lives', 0);
  const real = tl.channel('real', 0);
  tl.tween(stamp, 0, { at: voice.at(9) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(bank, 1, { at: voice.on(9, 'bank') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(fills, 3, { at: voice.on(9, 'each') - 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(lives, 1, { at: voice.on(9, 'where') - 0.05, dur: 1.3, ease: ease.linear });
  tl.tween(real, 1, { at: voice.on(9, 'image') - 0.3, dur: 0.6, ease: ease.enter });

  // line 10: the pixels stay put; the maps flow into a stack and on to the next layer
  const thumb = tl.channel('thumb', 0);
  const stack = tl.channel('stack', 0);
  const toNext = tl.channel('toNext', 0);
  const reads = tl.channel('reads', 0);
  tl.tween(real, 0, { at: voice.at(10), dur: 0.5, ease: ease.move });
  tl.tween(thumb, 1, { at: voice.on(10, 'pixels') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(stack, 1, { at: voice.on(10, 'flows') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(toNext, 1, { at: voice.on(10, 'next') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(reads, 1, { at: voice.on(10, 'reading') - 0.05, dur: 0.8, ease: ease.draw });

  return {
    tl, cam, life, img, scan, count, photo, q, win, winOn, loupe, dim, tiny, kOn, kNums, kNeg, kPos, kName, kSize,
    pass, follow, mult, prod, eq, fly, legend, either, walls, inside, turn, name, hwalls, morphC, smoothSq, blaze,
    l7, box7, zero7, cancel, border, hGone, l8, trio, noise, nudge, settle, hand, stamp, bank, fills, lives, real,
    thumb, stack, toNext, reads,
  };
}
const scene = buildScene();

// ── per-frame helpers ──────────────────────────────────────────────────────
/** the map as it stands: pass k repaints cell idx once the window has gone past it */
function mapNow(pass: number): Grid {
  const k = Math.min(2, Math.floor(pass));
  const done = (pass - k) * 100;
  const before = k === 0 ? ZERO : MAPS[k - 1];
  if (pass >= 3) return MAPS[2];
  return makeGrid(10, (r, c) => (r * 10 + c + 1 <= done ? MAPS[k][r][c] : before[r][c]));
}
function windowAt(pass: number, follow: number, w: { r: number; c: number }) {
  if (follow < 0.5) return w;
  const k = Math.min(2, Math.floor(pass));
  const pos = clamp01(pass - k) * 100;
  const idx = Math.min(99, Math.floor(pos));
  const r = Math.floor(idx / 10);
  const c = Math.min(9, (idx % 10) + (pos - Math.floor(pos)) * (idx % 10 === 9 ? 0 : 1));
  return { r, c };
}

function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const camBase = s.get(scene.cam);
  const cam = {
    x: camBase.x + 7 * Math.sin(life * Math.PI * 2 * 3.1),
    y: camBase.y + 5 * Math.sin(life * Math.PI * 2 * 2.3 + 1),
    k: camBase.k * (1 + 0.012 * Math.sin(life * Math.PI * 2 * 1.7)),
  };
  const img = s.get(scene.img);
  const scan = s.get(scene.scan);
  const dim = s.get(scene.dim);
  const pass = s.get(scene.pass);
  const follow = s.get(scene.follow);
  const w = windowAt(pass, follow, s.get(scene.win));
  const winOn = s.get(scene.winOn);
  const l7 = s.get(scene.l7);
  const l8 = s.get(scene.l8);
  const bank = s.get(scene.bank);
  const stack = s.get(scene.stack);
  const thumb = s.get(scene.thumb);

  // the image, the kernel and the loupe leave together when line 7 lays out its two maps
  const mainOp = img * (1 - smooth(l7 * 1.6));
  const wr = Math.round(w.r);
  const wc = Math.round(w.c);
  const inWin = (r: number, c: number) => r >= w.r - 0.5 && r < w.r + 2.5 && c >= w.c - 0.5 && c < w.c + 2.5;

  const nodes: ReactNode[] = [];

  // ── the image ──
  if (mainOp > 0.01) {
    const col = Math.floor(scan);
    const eff = col + smooth(clamp01((scan - col - 0.62) / 0.38));
    const lift = (c: number) => Math.exp(-((c - eff) ** 2) / 0.35);
    const cells: ReactNode[] = [];
    const nums: ReactNode[] = [];
    for (let r = 0; r < 12; r++)
      for (let c = 0; c < 12; c++) {
        const v = IMG1[r][c];
        const L = lift(c);
        const k = 1 + 0.42 * L;
        const s0 = GC - 3;
        const cx = GX + (c + 0.5) * GC;
        const cy = GY + (r + 0.5) * GC;
        const a = winOn > 0 && !inWin(r, c) ? 1 - 0.5 * dim : 1;
        cells.push(
          <rect key={`${r}-${c}`} x={cx - (s0 * k) / 2} y={cy - (s0 * k) / 2} width={s0 * k} height={s0 * k} rx={3 * k} fill={pixColor(v)} opacity={a} stroke={L > 0.3 ? '#0b0f10' : undefined} strokeWidth={L > 0.3 ? 2 : undefined} />,
        );
        const nu = clamp01((0.42 - Math.abs(c - eff)) / 0.18);
        if (nu > 0.01)
          nums.push(
            <Txt key={`n${r}-${c}`} x={cx} y={cy} size={20} weight={800} fill={v > 0.5 ? '#0d1213' : '#f2f6f7'} opacity={nu} halo={false}>
              {fmt(v)}
            </Txt>,
          );
      }
    // lifted cells draw last so they sit on top
    nodes.push(
      <g key="img" opacity={mainOp}>
        <Plate uid={UID} x={GX} y={GY} w={12 * GC} h={12 * GC} />
        {cells.filter((_, i) => lift(i % 12) <= 0.3)}
        {cells.filter((_, i) => lift(i % 12) > 0.3)}
        {nums}
      </g>,
    );
    nodes.push(
      <Txt key="ex" x={GX + 6 * GC} y={GY + 12 * GC + 34} size={24} fill={DIM} weight={600} opacity={mainOp * (1 - s.get(scene.kOn))}>
        an example image
      </Txt>,
    );
  }

  // ── line 0's right side: 144 numbers, and a real photo's size ──
  const count = s.get(scene.count);
  if (count > 0.01) {
    nodes.push(
      <g key="count" opacity={count} transform={`translate(0 ${(1 - count) * 16})`}>
        <Txt x={960} y={130} size={36} fill={SOFT}>
          12 × 12 =
        </Txt>
        <Txt x={960} y={222} size={124} weight={800} fill={INK}>
          144
        </Txt>
        <Txt x={960} y={312} size={36} fill={SOFT}>
          numbers
        </Txt>
      </g>,
    );
  }
  const photo = s.get(scene.photo);
  if (photo > 0.01) {
    nodes.push(
      <g key="photo" opacity={photo}>
        {['#e2564f', '#4fbf6a', '#4f8de2'].map((col, i) => (
          <rect key={col} x={716 + i * 12} y={398 + i * 12} width={58} height={58} rx={6} fill={col} fillOpacity={0.3} stroke={col} strokeWidth={2.5} />
        ))}
        <Txt x={812} y={414} size={28} anchor="start" fill={SOFT}>
          a small photo: 32 × 32 × 3
        </Txt>
        <Txt x={812} y={456} size={28} anchor="start" fill={INK} weight={700}>
          = 3,072 numbers
        </Txt>
      </g>,
    );
  }
  // the three unanswered questions, each on the thing it asks about
  const qs: [string, number, number, number, number][] = [
    ['edge?', GX + 7 * GC + 4, GY + 2.5 * GC, GX + 7 * GC, GY + 2.5 * GC],
    ['texture?', GX + 12 * GC + 18, GY + 10 * GC, GX + 12 * GC, GY + 10 * GC],
    ['shape?', GX + 7 * GC + 4, GY + 6 * GC, GX + 7 * GC, GY + 6 * GC],
  ];
  qs.forEach(([t, x, y], i) => {
    const u = s.get(scene.q[i]);
    if (u <= 0.01) return;
    const k = popIn(u);
    nodes.push(
      <g key={`q${i}`} opacity={clamp01(u * 1.5) * mainOp} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * k}) translate(${-x} ${-y})`}>
        <rect x={x} y={y - 26} width={t.length * 19 + 28} height={52} rx={26} fill="#0d1415" stroke={WIN} strokeWidth={2.5} strokeDasharray="7 5" />
        <Txt x={x + 14} y={y} size={32} anchor="start" fill={WIN} weight={700} halo={false}>
          {t}
        </Txt>
      </g>,
    );
  });
  const tiny = s.get(scene.tiny);
  if (tiny > 0.01)
    nodes.push(
      <Txt key="tiny" x={MX + 5 * MC} y={250} size={40} weight={700} fill={WIN} opacity={tiny * mainOp}>
        what tiny patterns?
      </Txt>,
    );

  // ── the window and the loupe ──
  const loupe = s.get(scene.loupe) * mainOp;
  const mult = s.get(scene.mult);
  const prod = s.get(scene.prod);
  if (winOn * mainOp > 0.01) {
    const x = GX + w.c * GC;
    const y = GY + w.r * GC;
    if (loupe > 0.01) {
      const lx0 = LX - 1.5 * LC;
      const ly0 = LY - 1.5 * LC;
      nodes.push(
        <g key="beam" opacity={loupe * 0.9}>
          <polygon points={`${x + 3 * GC},${y} ${lx0},${ly0} ${lx0},${ly0 + 3 * LC} ${x + 3 * GC},${y + 3 * GC}`} fill={WIN} opacity={0.07} />
          <line x1={x + 3 * GC} y1={y} x2={lx0} y2={ly0} stroke={WIN} strokeOpacity={0.55} strokeWidth={2} />
          <line x1={x + 3 * GC} y1={y + 3 * GC} x2={lx0} y2={ly0 + 3 * LC} stroke={WIN} strokeOpacity={0.55} strokeWidth={2} />
        </g>,
      );
    }
    nodes.push(<WindowBox key="win" uid={UID} x={x} y={y} w={3 * GC} h={3 * GC} opacity={winOn * mainOp} />);
    if (loupe > 0.01) {
      const vals = window3(wr, wc);
      const lx0 = LX - 1.5 * LC;
      const ly0 = LY - 1.5 * LC;
      const showNums = (1 - clamp01(prod * 2.5)) * (1 - clamp01(s.get(scene.kNums) * 3));
      nodes.push(
        <g key="loupe" opacity={loupe}>
          <Plate uid={UID} x={lx0} y={ly0} w={3 * LC} h={3 * LC} pad={8} rim={WIN} />
          <CellGrid x={lx0} y={ly0} cell={LC} grid={vals} color={pixColor} gap={5} rx={5} />
          {vals.map((row, r) =>
            row.map((v, c) => <CellNum key={`${r}-${c}`} x={lx0} y={ly0} cell={LC} r={r} c={c} text={fmt(v)} bg={v} size={22} opacity={showNums} />),
          )}
        </g>,
      );
    }
  }

  // ── the kernel ──
  const kOn = s.get(scene.kOn);
  const l8Stencils = l8 > 0.01;
  if (kOn > 0.01 && mainOp > 0.01) {
    const morphC = s.get(scene.morphC);
    const turn = s.get(scene.turn);
    // turning the vertical stencil a quarter clockwise IS the horizontal one; then it morphs into the checker
    const base = turn >= 89.9 ? K_HORZ : K_VERT;
    const shownTurn = turn >= 89.9 ? 0 : turn;
    const weights = morphC > 0 ? makeGrid(3, (r, c) => lerp(K_HORZ[r][c], K_CHECK[r][c], morphC)) : base;
    // it lifts out of the window, then moves onto the loupe to multiply
    const fromX = GX + (w.c + 1.5) * GC;
    const fromY = GY + (w.r + 1.5) * GC;
    const u = smooth(kOn);
    const hx = lerp(fromX, KX, u);
    const hy = lerp(fromY, KY, u);
    const cx = lerp(hx, LX, mult);
    const cy = lerp(hy, LY, mult);
    const cell = lerp(GC, KC, u);
    const kNums = s.get(scene.kNums);
    const kNeg = s.get(scene.kNeg);
    const kPos = s.get(scene.kPos);
    const hideNums = 1 - clamp01(prod * 2.5);
    nodes.push(
      <g key="kernel" opacity={mainOp * clamp01(kOn * 3) * (1 - 0.55 * mult) * (1 - clamp01(prod * 2.5))}>
        <Stencil
          uid={UID}
          cx={cx}
          cy={cy}
          cell={cell}
          weights={weights}
          turn={shownTurn}
          numbers={(r, c) => clamp01(kNums * 9 - (r * 3 + c)) * hideNums}
          tint={(r, c) => {
            const v = K_VERT[r][c];
            if (turn > 0 || morphC > 0) return 1;
            return v < 0 ? kNeg : v > 0 ? kPos : 0;
          }}
          size={26}
          glow={0.4 * bump(clamp01((turn - 2) / 86)) + 0.5 * bump(morphC)}
        />
      </g>,
    );
    const nm = s.get(scene.name);
    const kName = s.get(scene.kName);
    nodes.push(
      <Txt key="kname" x={KX} y={64} size={30} fill={TEAL_LIT} weight={700} opacity={kName * mainOp}>
        {`${NAMES[nm]} kernel`}
      </Txt>,
    );
    nodes.push(
      <Txt key="k33" x={KX} y={312} size={24} fill={DIM} opacity={s.get(scene.kSize) * mainOp * (1 - clamp01(mult * 4))}>
        3 × 3 weights
      </Txt>,
    );
    // − and + beside the columns the moment they are named
    if (turn < 1 && morphC < 0.01) {
      nodes.push(
        <Txt key="minus" x={KX - 1.5 * KC - 34} y={KY} size={30} weight={800} fill={NEG} opacity={kNeg * mainOp * (1 - mult)}>
          −
        </Txt>,
        <Txt key="plus" x={KX + 1.5 * KC + 34} y={KY} size={30} weight={800} fill={POS} opacity={kPos * mainOp * (1 - mult)}>
          +
        </Txt>,
      );
    }
  }

  // ── multiply and add, on the loupe ──
  if (prod > 0.01 && mainOp > 0.01) {
    const vals = window3(3, 0);
    const lx0 = LX - 1.5 * LC;
    const ly0 = LY - 1.5 * LC;
    const collapse = clamp01(prod - 1);
    const show = clamp01(prod * 2.5) * (1 - collapse);
    const fly = s.get(scene.fly);
    const items: ReactNode[] = [];
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++) {
        const p = K_VERT[r][c] * vals[r][c];
        const t = p === 0 ? '0' : p < 0 ? `−${(-p).toFixed(2)}` : p.toFixed(2);
        const x = lerp(lx0 + (c + 0.5) * LC, LX, collapse);
        const y = lerp(ly0 + (r + 0.5) * LC, LY, collapse);
        items.push(
          <rect key={`b${r}-${c}`} x={lx0 + c * LC + 3} y={ly0 + r * LC + 3} width={LC - 6} height={LC - 6} rx={6} fill={p < 0 ? '#1d3f63' : p > 0 ? '#6b3d17' : '#283033'} opacity={show} />,
          <Txt key={`p${r}-${c}`} x={x} y={y} size={21} weight={800} fill="#f6fbfc" opacity={show} halo={false}>
            {t}
          </Txt>,
        );
      }
    const tx = lerp(LX, MX + 0.5 * MC, smooth(fly));
    const ty = lerp(LY, MY + 3.5 * MC, smooth(fly)) - 40 * bump(fly);
    nodes.push(
      <g key="prod">
        {items}
        <Txt x={tx} y={ty} size={lerp(46, 22, smooth(fly))} weight={800} fill="#ffffff" opacity={collapse * (1 - clamp01((fly - 0.8) * 5))}>
          3.84
        </Txt>
      </g>,
    );
  }
  const eqU = s.get(scene.eq);
  if (eqU > 0.01)
    nodes.push(
      <Txt key="eq" x={LX} y={LY + 1.5 * LC + 44} size={30} weight={700} fill={INK} opacity={eqU * mainOp}>
        0.96 × (1 + 2 + 1) = 3.84
      </Txt>,
    );

  // ── the map ──
  const map = mapNow(pass);
  const mapOn = pass > 0.001 || l7 > 0;
  if (mapOn && l8 < 0.999 && bank < 0.001) {
    // line 7 moves it left as the vertical map, a horizontal twin slides out beside it
    const u7 = smooth(l7);
    const shift7 = smooth(clamp01(s.get(scene.cancel)));
    const vx = lerp(MX, lerp(190, 70, shift7), u7);
    const vy = lerp(MY, 110, u7);
    const vc = MC;
    const shown = l7 > 0 ? makeGrid(10, (r, c) => lerp(map[r][c], MAPS[0][r][c], u7)) : map;
    const firstCell = clamp01(pass * 100 - 0.5);
    const op = (1 - l8) * (l7 > 0 ? 1 : firstCell);
    const flyArrive = s.get(scene.fly);
    // the cell the 3.84 is flying into waits for it
    const alpha = (r: number, c: number) => (r === 3 && c === 0 && pass < 0.32 && flyArrive < 0.95 ? 0 : 1);
    nodes.push(
      <g key="map" opacity={op}>
        <Plate uid={UID} x={vx} y={vy} w={10 * vc} h={10 * vc} />
        <CellGrid x={vx} y={vy} cell={vc} grid={shown} color={fireColor} glow={FIRE} alpha={alpha} />
      </g>,
    );
    const nm = s.get(scene.name);
    nodes.push(
      <Txt key="mname" x={vx + 5 * vc} y={vy - 32} size={30} fill={FIRE} weight={700} opacity={op * (l7 > 0 ? 1 : 1)}>
        {l7 > 0.5 ? 'vertical map' : `${NAMES[nm]} map`}
      </Txt>,
    );
    // legend under the map
    const legend = s.get(scene.legend);
    const either = s.get(scene.either);
    nodes.push(
      <Txt key="legend" x={MX + 5 * MC} y={MY + 10 * MC + 36} size={28} fill={SOFT} opacity={legend * mainOp}>
        bright = big sum
      </Txt>,
      <Txt key="either" x={MX + 5 * MC} y={MY + 10 * MC + 72} size={28} fill={SOFT} opacity={either * mainOp}>
        in either direction
      </Txt>,
    );
    // line 4: the wall columns, then the dark inside
    const walls = s.get(scene.walls);
    if (walls > 0.01) {
      const pulse = 0.75 + 0.25 * Math.sin(life * 220);
      nodes.push(
        <g key="walls" opacity={walls * mainOp}>
          <rect x={MX - 4} y={MY - 4} width={MC + 8} height={7 * MC + 8} rx={8} fill="none" stroke="#ffffff" strokeWidth={3.5} opacity={pulse} />
          <rect x={MX + 5 * MC - 4} y={MY - 4} width={2 * MC + 8} height={7 * MC + 8} rx={8} fill="none" stroke="#ffffff" strokeWidth={3.5} opacity={pulse} />
          <rect x={GX + GC - 3} y={GY + GC - 3} width={GC + 6} height={6 * GC + 6} rx={6} fill="none" stroke="#ffffff" strokeWidth={3} opacity={pulse} />
          <rect x={GX + 6 * GC - 3} y={GY + GC - 3} width={GC + 6} height={6 * GC + 6} rx={6} fill="none" stroke="#ffffff" strokeWidth={3} opacity={pulse} />
          <Txt x={MX + 5 * MC} y={MY + 10 * MC + 36} size={30} weight={700} fill={INK}>
            fires on the walls
          </Txt>
        </g>,
      );
    }
    const inside = s.get(scene.inside);
    if (inside > 0.01)
      nodes.push(
        <g key="inside" opacity={inside * mainOp}>
          <rect x={MX + MC - 3} y={MY + MC - 3} width={4 * MC + 6} height={4 * MC + 6} rx={6} fill="none" stroke={SOFT} strokeWidth={3} strokeDasharray="8 6" />
          <Stamp x={MX + 3 * MC} y={MY + 3 * MC} text="inside: 0.00" size={24} color={INK} rotate={0} opacity={inside} />
        </g>,
      );
    const hw = s.get(scene.hwalls);
    if (hw > 0.01)
      nodes.push(
        <g key="hw" opacity={hw * mainOp}>
          <rect x={MX - 4} y={MY - 4} width={7 * MC + 8} height={MC + 8} rx={8} fill="none" stroke="#ffffff" strokeWidth={3.5} />
          <rect x={MX - 4} y={MY + 5 * MC - 4} width={7 * MC + 8} height={2 * MC + 8} rx={8} fill="none" stroke="#ffffff" strokeWidth={3.5} />
          <Txt x={MX + 5 * MC} y={MY + 10 * MC + 36} size={30} weight={700} fill={INK}>
            top and bottom walls
          </Txt>
        </g>,
      );
    const sq = s.get(scene.smoothSq);
    if (sq > 0.01)
      nodes.push(
        <g key="sq" opacity={sq * mainOp}>
          <rect x={MX + MC - 3} y={MY + MC - 3} width={4 * MC + 6} height={4 * MC + 6} rx={6} fill="none" stroke={SOFT} strokeWidth={3} strokeDasharray="8 6" />
          <Txt x={MX + 3 * MC} y={MY + 3 * MC} size={28} weight={800} fill={INK}>
            1.00
          </Txt>
          <Txt x={MX + 5 * MC} y={MY + 10 * MC + 34} size={28} fill={SOFT}>
            the smooth square: 1.00
          </Txt>
        </g>,
      );
    const bl = s.get(scene.blaze);
    if (bl > 0.01) {
      const bx = MX + 8 * MC;
      const by = MY + 8 * MC;
      nodes.push(
        <g key="blaze" opacity={bl * mainOp}>
          <ellipse cx={bx + MC} cy={by + MC} rx={MC * 2.4} ry={MC * 2.4} fill={`url(#${UID}-whalo)`} opacity={0.9} />
          <rect x={bx - 4} y={by - 4} width={2 * MC + 8} height={2 * MC + 8} rx={8} fill="none" stroke="#ffffff" strokeWidth={4} />
          <Txt x={bx - 16} y={by + MC} size={34} weight={800} fill="#ffffff" anchor="end">
            4.43
          </Txt>
          <Txt x={1232} y={MY + 10 * MC + 78} size={28} fill={INK} weight={700} anchor="end">
            the patch: 5 × 0.95 − 4 × 0.08 = 4.43
          </Txt>
        </g>,
      );
    }

    // ── line 7 ──
    if (l7 > 0.01) {
      const hGone = s.get(scene.hGone);
      const hx = lerp(vx, lerp(690, 500, shift7), u7);
      const hop = smooth(clamp01(l7 * 2 - 0.4)) * (1 - hGone) * (1 - l8);
      const box7 = s.get(scene.box7);
      const zero7 = s.get(scene.zero7);
      nodes.push(
        <g key="hmap" opacity={hop}>
          <Plate uid={UID} x={hx} y={vy} w={10 * vc} h={10 * vc} />
          <CellGrid x={hx} y={vy} cell={vc} grid={MAPS[1]} color={fireColor} glow={FIRE} />
          <Txt x={hx + 5 * vc} y={vy - 32} size={30} fill={FIRE} weight={700}>
            horizontal map
          </Txt>
        </g>,
      );
      const blocks = [
        { x: vx, op: 1 - l8 },
        { x: hx, op: hop },
      ];
      blocks.forEach((b, i) => {
        if (box7 * b.op <= 0.01) return;
        const bx = b.x + 8 * vc;
        const by = vy + 8 * vc;
        nodes.push(
          <g key={`b7${i}`} opacity={box7 * b.op}>
            <rect x={bx - 4} y={by - 4} width={2 * vc + 8} height={2 * vc + 8} rx={7} fill="none" stroke={WIN} strokeWidth={4} />
            <Txt x={bx + vc} y={by + vc} size={22} weight={800} fill={INK} opacity={zero7}>
              0.00
            </Txt>
          </g>,
        );
      });
      nodes.push(
        <Txt key="z7" x={vx} y={vy + 10 * vc + 40} size={28} anchor="start" fill={INK} weight={700} opacity={zero7 * (1 - l8)}>
          inside the checker: 0.00
        </Txt>,
      );
      // the cancellation: the vertical kernel's outer columns laid over one checker window
      const cancel = s.get(scene.cancel);
      if (cancel > 0.01) {
        const cx0 = 968;
        const cy0 = 140;
        const cc = 62;
        const vals = window3(8, 8);
        const c2 = clamp01(cancel - 1);
        nodes.push(
          <g key="cancel" opacity={clamp01(cancel) * (1 - l8)}>
            <Plate uid={UID} x={cx0} y={cy0} w={3 * cc} h={3 * cc} pad={8} rim={TEAL_LIT} />
            <CellGrid x={cx0} y={cy0} cell={cc} grid={vals} color={pixColor} gap={5} rx={5} />
            <rect x={cx0 + 2} y={cy0 + 2} width={cc - 4} height={3 * cc - 4} rx={6} fill="none" stroke={NEG} strokeWidth={4} />
            <rect x={cx0 + 2 * cc + 2} y={cy0 + 2} width={cc - 4} height={3 * cc - 4} rx={6} fill="none" stroke={POS} strokeWidth={4} />
            <Txt x={cx0 + 0.5 * cc} y={cy0 - 26} size={30} weight={800} fill={NEG}>
              −
            </Txt>
            <Txt x={cx0 + 2.5 * cc} y={cy0 - 26} size={30} weight={800} fill={POS}>
              +
            </Txt>
            {[0, 1, 2].map((r) => (
              <g key={r}>
                <line x1={cx0 + 0.5 * cc + 18} x2={cx0 + 2.5 * cc - 18} y1={cy0 + (r + 0.5) * cc} y2={cy0 + (r + 0.5) * cc} stroke={WIN} strokeWidth={3} opacity={c2} strokeDasharray="5 5" />
              </g>
            ))}
            <Txt x={cx0 + 1.5 * cc} y={cy0 + 3 * cc + 46} size={30} weight={700} fill={INK} opacity={c2}>
              −0.95 + 0.95 = 0
            </Txt>
            <Txt x={cx0 + 1.5 * cc} y={cy0 + 3 * cc + 90} size={30} weight={700} fill={INK} opacity={c2}>
              −0.08 + 0.08 = 0
            </Txt>
          </g>,
        );
      }
      const border = s.get(scene.border);
      if (border > 0.01) {
        const bx = vx + 7 * vc;
        const by = vy + 8 * vc;
        const wx = vx;
        const wy = vy + 2 * vc;
        nodes.push(
          <g key="border" opacity={border * (1 - l8)}>
            <ellipse cx={bx + vc / 2} cy={by + vc / 2} rx={vc * 1.6} ry={vc * 1.6} fill={`url(#${UID}-whalo)`} />
            <rect x={bx - 4} y={by - 4} width={vc + 8} height={vc + 8} rx={6} fill="none" stroke="#ffffff" strokeWidth={4} />
            <rect x={wx - 4} y={wy - 4} width={vc + 8} height={vc + 8} rx={6} fill="none" stroke="#ffffff" strokeWidth={4} />
            <line x1={bx + vc + 6} y1={by + vc / 2} x2={490} y2={by + vc / 2} stroke={SOFT} strokeWidth={2} />
            <line x1={wx + vc + 6} y1={wy + vc / 2} x2={490} y2={wy + vc / 2} stroke={SOFT} strokeWidth={2} />
            <Txt x={502} y={wy + vc / 2} size={30} anchor="start" weight={700} fill={INK}>
              the square's wall: 3.84
            </Txt>
            <Txt x={502} y={by + vc / 2 - 22} size={30} anchor="start" weight={700} fill={INK}>
              its border: 1.90
            </Txt>
            <Txt x={502} y={by + vc / 2 + 20} size={26} anchor="start" fill={SOFT}>
              0.04 + 2 × 0.91 + 0.04 = 1.90
            </Txt>
          </g>,
        );
      }
    }
  }

  // ── line 8: nobody designs the weights ──
  if (l8Stencils) {
    const trio = s.get(scene.trio);
    const noise = s.get(scene.noise);
    const nudge = s.get(scene.nudge);
    const settle = s.get(scene.settle);
    const hand = s.get(scene.hand);
    const stamp = s.get(scene.stamp);
    const bankU = smooth(bank);
    const fills = s.get(scene.fills);
    const lives = s.get(scene.lives);
    const toNext = s.get(scene.toNext);
    // the three stencils, small in a row, slide together into one empty stencil with a question mark in it
    const merge = smooth(clamp01(trio - 1));
    if (trio > 0.01 && trio < 1.999) {
      KERNELS.forEach((k, i) => {
        const x = lerp(400 + i * 240, 640, merge);
        nodes.push(
          <g key={`t${i}`} opacity={clamp01(trio) * (1 - merge)}>
            <Stencil uid={UID} cx={x} cy={290} cell={lerp(56, 100, merge)} weights={k} numbers={0} />
          </g>,
        );
      });
    }
    // the big stencil: empty with a "?", then noise, then nudged five steps toward a detector
    const bigOp = clamp01((trio - 1.5) * 2) * (1 - clamp01(trio - 3));
    if (bigOp > 0.01) {
      const life2 = life * voice.duration;
      const flick = nudge < 0.01 ? FLICKER[Math.floor(life2 / 0.16) % FLICKER.length] : NOISE;
      const step = Math.min(5, Math.floor(nudge + 1e-6));
      const frac = smooth(clamp01((nudge - step) * 3));
      const at = (k: number) => makeGrid(3, (r, c) => NOISE[r][c] + ((K_VERT[r][c] - NOISE[r][c]) * k) / 5);
      const wts = nudge < 0.01 ? flick : step >= 5 ? K_VERT : makeGrid(3, (r, c) => lerp(at(step)[r][c], at(step + 1)[r][c], frac));
      const shown = makeGrid(3, (r, c) => Math.round(wts[r][c] * 10) / 10);
      const blank = makeGrid(3, () => 0);
      nodes.push(
        <g key="big" opacity={bigOp}>
          <Stencil uid={UID} cx={640} cy={290} cell={100} weights={noise > 0.01 ? shown : blank} digits={1} size={34} numbers={noise} tint={noise} glow={settle * 0.9} />
          <Txt x={640} y={290} size={150} weight={800} fill={TEAL_LIT} opacity={1 - clamp01(noise * 2)}>
            ?
          </Txt>
          <Txt x={640} y={500} size={30} fill={SOFT} opacity={1 - clamp01(noise * 2)}>
            nobody designs these
          </Txt>
          <Txt x={640} y={500} size={30} fill={SOFT} opacity={noise * (1 - clamp01(nudge * 4))}>
            random noise (made-up numbers)
          </Txt>
          <Txt x={640} y={500} size={30} fill={SOFT} opacity={noise * clamp01(nudge * 4 - 0.5)}>
            training nudges them (a sketch, not a real run)
          </Txt>
          {nudge > 0.01 && (
            <Txt x={850} y={150} size={28} anchor="start" fill={DIM} opacity={noise}>
              {`step ${Math.min(5, Math.floor(nudge) + 1)} of 5`}
            </Txt>
          )}
        </g>,
      );
    }
    // the three real stencils, side by side; then the bank of detectors with their maps
    if (hand > 0.01) {
      const names = ['vertical', 'horizontal', 'checker'];
      const xs = [300, 640, 980];
      const stackOp = 1 - smooth(clamp01(stack * 1.5));
      KERNELS.forEach((k, i) => {
        const fromX = 640 + (i - 1) * 900;
        const x = lerp(fromX, xs[i], smooth(hand));
        const y = lerp(290, 150, bankU);
        const cell = lerp(70, 40, bankU);
        nodes.push(
          <g key={`h${i}`} opacity={clamp01(hand * 2) * stackOp}>
            <Stencil uid={UID} cx={x} cy={y} cell={cell} weights={k} numbers={0} />
            <Txt x={x} y={y + 1.5 * cell + 36} size={28} fill={TEAL_LIT} weight={700}>
              {names[i]}
            </Txt>
          </g>,
        );
      });
      if (stamp > 0.01) nodes.push(<Stamp key="stamp" x={640} y={500} text="these three: written by hand" size={30} opacity={stamp} rotate={-3} />);
      // bank: a bracket over the three, and each one's own map underneath
      if (bank > 0.01) {
        nodes.push(
          <g key="bracket" opacity={bankU * stackOp}>
            <path d={`M190,90 V70 H1090 V90`} fill="none" stroke={TEAL_LIT} strokeWidth={3} />
            <Txt x={640} y={46} size={30} weight={700} fill={INK}>
              one layer = a bank of detectors
            </Txt>
          </g>,
        );
        const su = smooth(stack);
        const sx0 = lerp(400, 560, smooth(toNext));
        MAPS.forEach((m, i) => {
          // flat in a row, then folded into a thick stack that moves toward the next layer
          const fx = xs[i] - 130;
          const fy = 290;
          const sx = sx0 + i * 26;
          const sy = 190 + i * 26;
          const x = lerp(fx, sx, su);
          const y = lerp(fy, sy, su);
          const cell = lerp(26, 22, su);
          const skew = -18 * su;
          const fillP = clamp01(fills - i);
          if (fillP <= 0) return;
          const alpha = (r: number, c: number) => (r * 10 + c < fillP * 100 ? 1 : 0);
          const pulse = 0.6 * bump(clamp01(lives * 3 - i));
          nodes.push(
            <g key={`m${i}`} transform={`translate(${x} ${y}) skewY(${skew}) translate(${-x} ${-y})`} opacity={clamp01(fillP * 8)}>
              <Plate uid={UID} x={x} y={y} w={10 * cell} h={10 * cell} pad={6} />
              <CellGrid x={x} y={y} cell={cell} grid={m} color={fireColor} glow={FIRE} alpha={alpha} gap={2} rx={2} />
              {pulse > 0.02 && <CellGrid x={x} y={y} cell={cell} grid={m} color={() => '#ffffff'} alpha={(r, c) => (m[r][c] > 0.5 ? pulse : 0)} gap={2} rx={2} />}
            </g>,
          );
        });
        nodes.push(
          <Txt key="real" x={640} y={580} size={26} fill={SOFT} opacity={s.get(scene.real)}>
            a real layer: 12 filters → 12 maps
          </Txt>,
        );
        // line 10: the size of the stack, the next layer, and the arrow that reads it
        nodes.push(
          <Txt key="size" x={sx0 + 136} y={500} size={36} weight={800} fill={INK} opacity={su}>
            3 × 10 × 10
          </Txt>,
        );
        const nx = 1090;
        const reads = s.get(scene.reads);
        if (toNext > 0.01) {
          nodes.push(
            <g key="next" opacity={smooth(toNext)}>
              <rect x={nx - 80} y={190} width={160} height={220} rx={18} fill="#0f1b1c" stroke={TEAL_LIT} strokeWidth={3} />
              <rect x={nx - 80} y={190} width={160} height={220} rx={18} fill={`url(#${UID}-halo)`} opacity={reads * 0.8} />
              <Txt x={nx} y={282} size={30} weight={700} fill={TEAL_LIT}>
                next
              </Txt>
              <Txt x={nx} y={320} size={30} weight={700} fill={TEAL_LIT}>
                layer
              </Txt>
              <path d={`M${sx0 + 300},300 L${nx - 96},300`} stroke={WIN} strokeWidth={6} strokeLinecap="round" strokeDasharray="300" strokeDashoffset={300 * (1 - reads)} />
              <path d={`M${nx - 112},286 L${nx - 92},300 L${nx - 112},314`} fill="none" stroke={WIN} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={clamp01(reads * 3 - 2)} />
              <Txt x={nx} y={450} size={26} fill={INK} weight={700} opacity={reads}>
                next layer reads these
              </Txt>
            </g>,
          );
        }
      }
    }
    // the pixels stay put: the image comes back small on the left
    if (thumb > 0.01) {
      const tu = smooth(thumb);
      const tx = lerp(-200, 70, tu);
      nodes.push(
        <g key="thumb" opacity={clamp01(thumb * 2)}>
          <Plate uid={UID} x={tx} y={216} w={168} h={168} pad={6} />
          <CellGrid x={tx} y={216} cell={14} grid={IMG1} color={pixColor} gap={1.5} rx={1.5} />
          <Txt x={tx + 84} y={422} size={30} weight={700} fill={INK}>
            pixels
          </Txt>
        </g>,
      );
    }
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <StageGlow uid={UID} />
      <Camera {...cam}>{nodes}</Camera>
    </g>
  );
}

export { Render };
export const vizScene = () => scene;

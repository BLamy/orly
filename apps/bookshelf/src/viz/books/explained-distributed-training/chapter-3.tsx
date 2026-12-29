// Distributed Training, chapter 3: one real matrix multiply split across two devices, then the 32 layers cut by depth into a pipeline.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  Boxes,
  DIM,
  Device,
  INK,
  MOMENTS,
  MOMENTS_LIT,
  RIGHT,
  SLABS,
  SOFT,
  Txt,
  WEIGHTS,
  WEIGHTS_LIT,
  CEIL_LIT,
  bump,
  clamp01,
  gib,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  towerBoxes,
} from './cast';
import type { BoxSpec } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-distributed-training-3';

// ── the worked example ───────────────────────────────────────────────────
type M = number[][];
const X: M = [
  [1, 2, 0, 3],
  [2, 0, 1, 1],
];
const W: M = [
  [1, 0, 2, 1],
  [0, 1, 1, 2],
  [2, 1, 0, 1],
  [1, 2, 1, 0],
];
const V: M = [
  [1, 0],
  [0, 1],
  [1, 1],
  [2, 0],
];
const mul = (a: M, b: M): M => a.map((r) => b[0].map((_, j) => r.reduce((s, v, k) => s + v * b[k][j], 0)));
const cols = (m: M, from: number, to: number): M => m.map((r) => r.slice(from, to));
const rows = (m: M, from: number, to: number): M => m.slice(from, to);
const add = (a: M, b: M): M => a.map((r, i) => r.map((v, j) => v + b[i][j]));
const Y = mul(X, W);
const WA = cols(W, 0, 2);
const WB = cols(W, 2, 4);
const YA = mul(X, WA);
const YB = mul(X, WB);
const VA = rows(V, 0, 2);
const VB = rows(V, 2, 4);
const PA = mul(YA, VA);
const PB = mul(YB, VB);
const S = add(PA, PB);
{
  const joined = YA.map((r, i) => [...r, ...YB[i]]);
  if (JSON.stringify(joined) !== JSON.stringify(Y)) throw new Error('column split does not rebuild X·W');
  if (JSON.stringify(Y) !== '[[4,8,7,5],[5,3,5,3]]') throw new Error('product drifted');
  if (JSON.stringify(S) !== JSON.stringify(mul(Y, V))) throw new Error('row split partial sums do not add up');
  if (JSON.stringify(PB) !== '[[17,7],[11,5]]' || JSON.stringify(S) !== '[[21,15],[16,8]]') throw new Error('partials drifted');
}

// ── the pipeline ─────────────────────────────────────────────────────────
const P = 4; // stages
const bubble = (m: number) => (P - 1) / (m + P - 1);
if (Math.abs(bubble(1) - 0.75) > 1e-9 || Math.abs(bubble(8) - 3 / 11) > 1e-9 || Math.abs(bubble(32) - 3 / 35) > 1e-9) throw new Error('bubble drifted');

// ── layout ───────────────────────────────────────────────────────────────
const C0 = 64; // cell size before the split
const C1 = 50; // cell size on the devices
const FULL = { xX: 150, yX: 236, xW: 500, yW: 172 };
const PANEL = [
  { x: 345, y: 330 },
  { x: 935, y: 330 },
];
const PW = 540;
const PHh = 300;
/** origins inside a device panel */
const slot = (d: number) => {
  const ox = PANEL[d].x - PW / 2;
  return { xX: ox + 24, yX: 300, xW: ox + 290, yW: 250, xY: ox + 430, yY: 300 };
};
const JOIN = { x: 540, y: 58 };

// pipeline layout
const COL = { x: 480, w: 150, y0: 92, bar: 9, gap: 3, split: 24 };
const GRID = { x: 230, y: 172, w: 680, rowH: 54, rowGap: 10 };
const barY = (i: number, split: number) => COL.y0 + i * (COL.bar + COL.gap) + Math.floor(i / 8) * COL.split * split;
const STAGE_FILL = '#2c5d93';
const BUSY = RIGHT;
const IDLE = '#2a3242';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const turn = tl.channel('turn', 0);
  const tcam = tl.channel<CameraState>('tcam', CAMERA_HOME, cameraInterp);
  const tower = tl.channel('tower', 1);
  const merge = tl.channel('merge', 0);
  const wIn = tl.channel('wIn', 0);
  const xIn = tl.channel('xIn', 0);
  const dims = tl.channel('dims', 0);
  const worked = tl.channel('worked', 0);
  const split = tl.channel('split', 0);
  const tintA = tl.channel('tintA', 0);
  const tintB = tl.channel('tintB', 0);
  const panels = tl.channel('panels', 0);
  const ghost = tl.channel('ghost', 0);
  const colLbl = tl.channel('colLbl', 1);
  const xCopy = tl.channel('xCopy', 0);
  const fillY = tl.channel('fillY', 0);
  const join = tl.channel('join', 0);
  const check = tl.channel('check', 0);
  const second = tl.channel('second', 0);
  const vIn = tl.channel('vIn', 0);
  const partial = tl.channel('partial', 0);
  const reduce = tl.channel('reduce', 0);
  const twice = tl.channel('twice', 0);
  const arDef = tl.channel('arDef', 0);
  const vLbl = tl.channel('vLbl', 0);
  const mbDef = tl.channel('mbDef', 0);
  const linkGlow = tl.channel('linkGlow', 0);
  const partA = tl.channel('partA', 1);
  const column = tl.channel('column', 0);
  const stages = tl.channel('stages', 0);
  const batch = tl.channel('batch', 0);
  const wait = tl.channel('wait', 0);
  const grid = tl.channel('grid', 0);
  const m = tl.channel('m', 1);
  const sweep = tl.channel('sweep', 0);
  const pct = tl.channel('pct', 0);
  const bubbleLbl = tl.channel('bubbleLbl', 0);
  const micro = tl.channel('micro', 0);
  const formula = tl.channel('formula', 0);
  const curve = tl.channel('curve', 0);
  const ends = tl.channel('ends', 0);
  const finale = tl.channel('finale', 0);
  const servers = tl.channel('servers', 0);
  const shard = tl.channel('shard', 0);

  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: from the tower into one weight matrix
  tl.tween(merge, 1, { at: voice.on(0, 'Now we cut') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(tcam, { x: 640, y: 470, k: 3.2 }, { at: voice.on(0, 'model itself'), dur: 2.0, ease: ease.move });
  tl.tween(tower, 0, { at: voice.on(0, 'model itself') + 0.9, dur: 1.1, ease: ease.move });
  tl.tween(wIn, 1, { at: voice.on(0, 'model itself') + 1.1, dur: 1.1, ease: ease.move });
  tl.tween(xIn, 1, { at: voice.on(0, 'input'), dur: 0.7, ease: ease.enter });
  tl.tween(dims, 1, { at: voice.on(0, 'times a four'), dur: 0.6, ease: ease.enter });
  tl.tween(worked, 1, { at: voice.on(0, 'real one'), dur: 0.5, ease: ease.enter });

  // line 1: split by columns onto device A and device B
  tl.tween(dims, 0, { at: voice.on(1, 'by columns') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(1, 'by columns'), dur: 1.3, ease: ease.move });
  tl.tween(panels, 1, { at: voice.on(1, 'by columns') + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(tintA, 1, { at: voice.on(1, 'blue half'), dur: 0.5, ease: ease.enter });
  tl.tween(tintB, 1, { at: voice.on(1, 'violet half'), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(1, 'Neither'), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(xCopy, 1, { at: voice.on(1, 'Both receive') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(colLbl, 0, { at: voice.at(2) + 0.6, dur: 0.5, ease: ease.move });

  // line 2: each device computes its own columns; joined, they are X·W
  tl.tween(fillY, 1, { at: voice.on(2, 'computes'), dur: voice.after(2, 'land') - voice.on(2, 'computes'), ease: ease.linear });
  tl.tween(join, 1, { at: voice.on(2, 'Concatenate'), dur: 1.2, ease: ease.move });
  tl.tween(check, 1, { at: voice.on(2, 'last decimal') - 0.1, dur: 0.5, ease: ease.pop });

  // line 3: the second matrix, split by rows; partial sums; all-reduce
  tl.tween(join, 2, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(check, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(second, 1, { at: voice.on(3, 'second matrix'), dur: 1.0, ease: ease.move });
  tl.tween(vIn, 1, { at: voice.on(3, 'split by rows'), dur: 0.8, ease: ease.enter });
  tl.tween(vLbl, 1, { at: voice.on(3, 'split by rows'), dur: 0.8, ease: ease.enter });
  tl.tween(vLbl, 0, { at: voice.on(3, 'all-reduce') + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(partial, 1, { at: voice.on(3, 'partial sums') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(reduce, 1, { at: voice.on(3, 'all-reduce'), dur: 1.0, ease: ease.move });
  tl.tween(twice, 1, { at: voice.on(3, 'twice per layer'), dur: 0.5, ease: ease.pop });
  tl.tween(arDef, 1, { at: voice.on(3, 'all-reduce'), dur: 0.5, ease: ease.enter });
  tl.tween(arDef, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(linkGlow, 1, { at: voice.on(3, 'fast links'), dur: 0.6, ease: ease.enter });

  // line 4: pull back to the 32 layers; cut by depth; one batch flows through
  tl.tween(partA, 0, { at: voice.at(4), dur: 1.0, ease: ease.move });
  tl.tween(worked, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(column, 1, { at: voice.at(4) + 0.3, dur: 1.1, ease: ease.move });
  tl.tween(stages, 1, { at: voice.on(4, 'along depth'), dur: 0.9, ease: ease.move });
  tl.tween(batch, 1, { at: voice.on(4, 'batch flows') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(batch, 4.99, { at: voice.on(4, 'flows'), dur: voice.after(4, 'catastrophic') - voice.on(4, 'flows'), ease: ease.linear });
  tl.tween(wait, 1, { at: voice.on(4, 'naively') - 0.1, dur: 0.6, ease: ease.enter });

  // line 5: the column turns on its side into a schedule; 75% idle
  tl.tween(wait, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  tl.tween(batch, 6, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(grid, 1, { at: voice.at(5), dur: 1.4, ease: ease.move });
  tl.tween(sweep, 1, { at: voice.on(5, 'each of four'), dur: 2.4, ease: ease.linear });
  tl.tween(pct, 1, { at: voice.on(5, 'seventy five') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(bubbleLbl, 1, { at: voice.on(5, 'pipeline bubble') - 0.1, dur: 0.5, ease: ease.enter });

  // line 6: eight microbatches; 27%
  tl.tween(micro, 1, { at: voice.on(6, 'microbatches'), dur: 0.5, ease: ease.enter });
  tl.tween(bubbleLbl, 0, { at: voice.on(6, 'microbatches'), dur: 0.4, ease: ease.move });
  tl.tween(mbDef, 1, { at: voice.on(6, 'microbatches'), dur: 0.5, ease: ease.enter });
  tl.tween(mbDef, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(pct, 0, { at: voice.on(6, 'eight in flight') - 0.2, dur: 0.3, ease: ease.move });
  tl.set(m, 8, voice.on(6, 'eight in flight'));
  tl.set(sweep, 0, voice.on(6, 'eight in flight'));
  tl.tween(sweep, 1, { at: voice.on(6, 'eight in flight'), dur: 2.2, ease: ease.linear });
  tl.tween(pct, 1, { at: voice.on(6, 'twenty seven') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(formula, 1, { at: voice.on(6, 'pipeline depth'), dur: 0.7, ease: ease.enter });

  // line 7: thirty-two microbatches; under 9%; the corners stay
  tl.tween(pct, 0, { at: voice.on(7, 'thirty two') - 0.2, dur: 0.3, ease: ease.move });
  tl.set(m, 32, voice.on(7, 'thirty two'));
  tl.set(sweep, 0, voice.on(7, 'thirty two'));
  tl.tween(sweep, 1, { at: voice.on(7, 'thirty two'), dur: 2.0, ease: ease.linear });
  tl.tween(pct, 1, { at: voice.on(7, 'under nine') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(curve, 1, { at: voice.on(7, 'More slices'), dur: 1.2, ease: ease.draw });
  tl.tween(ends, 1, { at: voice.on(7, 'fill and drain') - 0.1, dur: 0.6, ease: ease.enter });

  // line 8: two cuts, two prices; real clusters use both
  tl.tween(formula, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(curve, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(micro, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(finale, 1, { at: voice.at(8) + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(servers, 1, { at: voice.on(8, 'Real clusters'), dur: 1.4, ease: ease.move });
  tl.tween(shard, 1, { at: voice.on(8, 'shards'), dur: 0.9, ease: ease.move });

  return {
    tl, turn, tcam, tower, merge, wIn, xIn, dims, worked, split, tintA, tintB, panels, ghost, colLbl, xCopy, fillY, join, check, second,
    vIn, partial, reduce, twice, arDef, vLbl, mbDef, linkGlow, partA, column, stages, batch, wait, grid, m, sweep, pct, bubbleLbl, micro,
    formula, curve, ends, finale, servers, shard,
  };
}
const scene = buildScene();

// ── drawing helpers ───────────────────────────────────────────────────────

/** a matrix of cells; one text per row keeps the numbers together */
function Grid({
  x,
  y,
  c,
  data,
  fill,
  opacity = 1,
  show,
  numColor = '#ffffff',
  outline,
}: {
  x: number;
  y: number;
  c: number;
  data: M;
  fill: (r: number, k: number) => string;
  opacity?: number;
  /** 0..1 per cell: how much of the number is in */
  show?: (r: number, k: number) => number;
  numColor?: string;
  outline?: (r: number, k: number) => number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {data.map((row, r) =>
        row.map((_, k) => (
          <rect
            key={`${r}-${k}`}
            x={x + k * c + 2}
            y={y + r * c + 2}
            width={c - 4}
            height={c - 4}
            rx={c * 0.14}
            fill={fill(r, k)}
            stroke={outline && outline(r, k) > 0.01 ? '#ffffff' : 'rgba(255,255,255,0.12)'}
            strokeWidth={outline && outline(r, k) > 0.01 ? 3 : 1}
            strokeOpacity={outline ? Math.max(0.12, outline(r, k)) : 1}
          />
        )),
      )}
      <text fontSize={c * 0.5} fontWeight={800} fontFamily={mono} textAnchor="middle" fill={numColor}>
        {data.flatMap((row, r) =>
          row.map((v, k) => (
            <tspan key={`${r}-${k}`} x={x + k * c + c / 2} y={y + r * c + c * 0.66} opacity={show ? show(r, k) : 1}>
              {v}
            </tspan>
          )),
        )}
      </text>
    </g>
  );
}

const lerpPt = (a: { x: number; y: number }, b: { x: number; y: number }, u: number) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });

export function Render({ s }: { s: SceneState }) {
  const turn = s.get(scene.turn);
  const theta = 0.56 + 0.12 * Math.sin(turn * Math.PI * 2 * 2);
  const tower = s.get(scene.tower);
  const wIn = s.get(scene.wIn);
  const xIn = s.get(scene.xIn);
  const split = smooth(s.get(scene.split));
  const tintA = s.get(scene.tintA);
  const tintB = s.get(scene.tintB);
  const panels = s.get(scene.panels);
  const ghost = s.get(scene.ghost);
  const xCopy = smooth(s.get(scene.xCopy));
  const fillY = s.get(scene.fillY);
  const join = s.get(scene.join);
  const check = s.get(scene.check);
  const second = smooth(s.get(scene.second));
  const vIn = s.get(scene.vIn);
  const partial = s.get(scene.partial);
  const reduce = s.get(scene.reduce);
  const twice = s.get(scene.twice);
  const linkGlow = s.get(scene.linkGlow);
  const partA = s.get(scene.partA);
  const column = s.get(scene.column);
  const stages = smooth(s.get(scene.stages));
  const batch = s.get(scene.batch);
  const wait = s.get(scene.wait);
  const gridU = smooth(s.get(scene.grid));
  const mNow = s.get(scene.m);
  const sweep = s.get(scene.sweep);
  const pct = s.get(scene.pct);
  const finale = smooth(s.get(scene.finale));
  const servers = smooth(s.get(scene.servers));
  const shard = s.get(scene.shard);

  // ── part A: the matrices ──
  const blue = mix('#33465f', WEIGHTS, 1);
  const wFill = (k: number) => {
    const base = '#2f4868';
    if (k < 2) return mix(base, WEIGHTS, tintA);
    return mix(base, MOMENTS, tintB);
  };
  // where the cells of W are: full layout → device panels
  const wCell = (r: number, k: number) => {
    const full = { x: FULL.xW + k * C0, y: FULL.yW + r * C0, c: C0 };
    const d = k < 2 ? 0 : 1;
    const sl = slot(d);
    const dev = { x: sl.xW + (k % 2) * C1, y: sl.yW + r * C1, c: C1 };
    return { x: lerp(full.x, dev.x, split), y: lerp(full.y, dev.y, split), c: lerp(full.c, dev.c, split) };
  };
  const xOrigin = (d: number) => {
    const sl = slot(d);
    if (d === 0) return { x: lerp(FULL.xX, sl.xX, split), y: lerp(FULL.yX, sl.yX, split), c: lerp(C0, C1, split) };
    const a = slot(0);
    return { x: lerp(a.xX, sl.xX, xCopy), y: lerp(a.yX, sl.yX, xCopy), c: C1 };
  };
  // in line 3 the outputs slide left into X's place
  const yOrigin = (d: number) => {
    const sl = slot(d);
    return { x: lerp(sl.xY, sl.xX + 50, second), y: sl.yY };
  };
  const cellShow = (r: number, k: number) => clamp01(fillY * 4.4 - (r * 2 + k) - 0.2);
  const computing = (r: number, k: number) => {
    const u = fillY * 4.4 - (r * 2 + k);
    return u > -0.1 && u < 1.1 ? 1 : 0;
  };
  const curCell = (() => {
    const i = Math.floor(fillY * 4.4);
    return fillY > 0 && fillY < 1 && i < 4 ? { r: Math.floor(i / 2), k: i % 2 } : null;
  })();
  const fadeFirst = 1 - second; // X and W leave as the second matrix arrives
  const partOp = partA;

  const camT = s.get(scene.tcam);

  // ── part B: the pipeline ──
  const mInt = Math.round(mNow);
  const slots = mInt + P - 1;
  const cellW = GRID.w / slots;
  const busy = (g: number, t: number) => t - g >= 0 && t - g < mInt;
  const sweepT = sweep * slots;
  const finaleShift = finale; // grid shrinks to the right half in line 8
  const gx = lerp(GRID.x, 700, finaleShift);
  const gw = lerp(GRID.w, 480, finaleShift);
  const gy = lerp(GRID.y, 190, finaleShift);
  const gScaleY = lerp(1, 0.7, finaleShift);
  const rowY = (g: number) => gy + g * (GRID.rowH + GRID.rowGap) * gScaleY;
  const rowH = GRID.rowH * gScaleY;
  const pctText = mInt === 1 ? '75%' : mInt === 8 ? '27%' : '8.6%';
  const pctSub = mInt === 1 ? '12 ÷ 16 = 3 ÷ 4' : mInt === 8 ? '3 ÷ (8 + 3)' : '3 ÷ (32 + 3)';
  const gridOp = gridU * (1 - servers);

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#2b5f9e" stopOpacity={0.26} />
          <stop offset="100%" stopColor="#2b5f9e" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={640} cy={320} rx={620} ry={330} fill={`url(#${ID}-glow)`} />

      {/* line 0: the tower we zoom into */}
      {tower > 0.01 && (
        <Camera {...camT}>
          <g opacity={tower}>
            {[-390, -195, 195, 390].map((dx, i) => (
              <g key={i} opacity={1 - smooth(s.get(scene.merge))}>
                <Boxes
                  v={{ cx: 640 + dx * (1 - smooth(s.get(scene.merge))), baseY: 470, theta }}
                  boxes={towerBoxes({ scale: 2.0, gibs: SLABS.map((q) => gib(q.bytes)), w: 90, d: 90, bands: false })}
                />
              </g>
            ))}
            <Boxes
              v={{ cx: 640, baseY: lerp(470, 500, smooth(s.get(scene.merge))), theta }}
              boxes={towerBoxes({ scale: lerp(2.0, 3.4, smooth(s.get(scene.merge))), gibs: SLABS.map((q) => gib(q.bytes)), w: lerp(90, 150, smooth(s.get(scene.merge))), d: lerp(90, 150, smooth(s.get(scene.merge))) })}
            />
            <Txt x={640} y={540} size={26} anchor="middle" color={SOFT} opacity={1 - smooth(s.get(scene.merge))}>
              the same model, copied
            </Txt>
          </g>
        </Camera>
      )}

      {/* ── part A ── */}
      {partOp > 0.01 && (
        <g opacity={partOp} transform={`translate(${640 * (1 - partOp) * 0.5 + 0},${0}) scale(${lerp(0.5, 1, partOp)}) translate(${(1 - lerp(0.5, 1, partOp)) * 0},0)`}>
          {/* device panels */}
          {PANEL.map((p, d) => (
            <Device key={d} x={p.x} y={p.y} w={PW} h={PHh} opacity={panels} stroke={d === 0 ? mix('#3a4660', WEIGHTS_LIT, 0.5) : mix('#3a4660', MOMENTS_LIT, 0.5)} />
          ))}
          {PANEL.map((p, d) => (
            <Txt key={d} x={p.x - PW / 2 + 22} y={p.y - PHh / 2 + 36} size={28} weight={700} color={d === 0 ? WEIGHTS_LIT : MOMENTS_LIT} opacity={d === 0 ? Math.min(panels, tintA) : Math.min(panels, tintB)}>
              {d === 0 ? 'device A' : 'device B'}
            </Txt>
          ))}
          {/* the fast link between them */}
          {panels > 0.01 && (
            <g opacity={panels}>
              <line x1={PANEL[0].x + PW / 2} x2={PANEL[1].x - PW / 2} y1={PANEL[0].y} y2={PANEL[1].y} stroke={mix('#3a4660', '#9cc3f0', linkGlow)} strokeWidth={6 + 6 * linkGlow} />
              {linkGlow > 0.01 && (
                <Txt x={640} y={PANEL[0].y - 24} size={22} anchor="middle" color={SOFT} opacity={linkGlow}>
                  fast link
                </Txt>
              )}
            </g>
          )}

          {/* W, whole then halves */}
          {wIn > 0.01 && (
            <g opacity={wIn * fadeFirst} transform={`translate(${(FULL.xW + 2 * C0) * (1 - lerp(0.6, 1, smooth(wIn)))},${(FULL.yW + 2 * C0) * (1 - lerp(0.6, 1, smooth(wIn)))}) scale(${lerp(0.6, 1, smooth(wIn))})`}>
              {W.map((row, r) =>
                row.map((v, k) => {
                  const p = wCell(r, k);
                  const lit = curCell && k % 2 === curCell.k && fillY > 0 ? 1 : 0;
                  return (
                    <g key={`${r}-${k}`}>
                      <rect x={p.x + 2} y={p.y + 2} width={p.c - 4} height={p.c - 4} rx={p.c * 0.14} fill={wFill(k)} stroke={lit ? '#ffffff' : 'rgba(255,255,255,0.14)'} strokeWidth={lit ? 3 : 1} />
                    </g>
                  );
                }),
              )}
              {[0, 1].map((h) => (
                <text key={h} fontWeight={800} fontFamily={mono} textAnchor="middle" fill="#ffffff" fontSize={wCell(0, 0).c * 0.5}>
                  {W.flatMap((row, r) =>
                    row.map((v, k) => {
                      if ((k < 2 ? 0 : 1) !== h) return null;
                      const p = wCell(r, k);
                      return (
                        <tspan key={`${r}-${k}`} x={p.x + p.c / 2} y={p.y + p.c * 0.66}>
                          {v}
                        </tspan>
                      );
                    }),
                  )}
                </text>
              ))}
            </g>
          )}
          <Txt x={FULL.xW + 2 * C0} y={FULL.yW - 18} size={28} anchor="middle" color={SOFT} opacity={wIn * (1 - split)}>
            weights W
          </Txt>
          <Txt x={FULL.xW + 2 * C0} y={FULL.yW + 4 * C0 + 40} size={28} anchor="middle" color={DIM} opacity={s.get(scene.dims)} family={mono}>
            4 × 4
          </Txt>
          {/* column labels on the devices */}
          {[0, 1].map((d) => (
            <Txt key={d} x={slot(d).xW + C1} y={slot(d).yW - 14} size={22} anchor="middle" color={DIM} opacity={Math.min(panels, d === 0 ? tintA : tintB) * fadeFirst * s.get(scene.colLbl)}>
              {d === 0 ? 'columns 0–1' : 'columns 2–3'}
            </Txt>
          ))}

          {/* X, on A and then copied to B */}
          {[0, 1].map((d) => {
            const o = xOrigin(d);
            const op = (d === 0 ? xIn : xCopy > 0.001 ? 1 : 0) * fadeFirst;
            return (
              <Grid
                key={d}
                x={o.x}
                y={o.y}
                c={o.c}
                data={X}
                opacity={op}
                fill={(r) => (curCell && r === curCell.r ? '#56657c' : '#3b4659')}
                outline={(r) => (curCell && r === curCell.r ? 1 : 0)}
              />
            );
          })}
          <Txt x={FULL.xX + 2 * C0} y={FULL.yX - 18} size={28} anchor="middle" color={SOFT} opacity={xIn * (1 - split)}>
            input X
          </Txt>
          <Txt x={FULL.xX + 2 * C0} y={FULL.yX + 2 * C0 + 40} size={28} anchor="middle" color={DIM} opacity={s.get(scene.dims)} family={mono}>
            2 × 4
          </Txt>
          {/* signs */}
          <Txt x={lerp(FULL.xX + 4 * C0 + 47, 0, 0)} y={FULL.yX + C0 + 14} size={44} anchor="middle" color={SOFT} opacity={Math.min(xIn, wIn) * (1 - split)}>
            ×
          </Txt>
          {[0, 1].map((d) => {
            const sl = slot(d);
            return (
              <g key={d} opacity={panels * fadeFirst}>
                <Txt x={sl.xX + 4 * C1 + 33} y={sl.yX + C1 + 14} size={36} anchor="middle" color={SOFT} opacity={d === 0 ? 1 : xCopy}>
                  ×
                </Txt>
                <Txt x={sl.xW + 2 * C1 + 20} y={sl.yX + C1 + 14} size={36} anchor="middle" color={SOFT} opacity={fillY > 0 ? 1 : 0}>
                  =
                </Txt>
              </g>
            );
          })}
          {/* the other half is not here */}
          {ghost > 0.01 &&
            [0, 1].map((d) => {
              const sl = slot(d);
              return (
                <g key={d} opacity={ghost}>
                  <rect x={sl.xY - 4} y={sl.yW} width={2 * C1} height={4 * C1} rx={8} fill="none" stroke={d === 0 ? MOMENTS_LIT : WEIGHTS_LIT} strokeWidth={2.5} strokeDasharray="8 6" />
                  <line x1={sl.xY + 8} y1={sl.yW + 14} x2={sl.xY + 2 * C1 - 16} y2={sl.yW + 4 * C1 - 14} stroke={CEIL_LIT} strokeWidth={4} />
                  <line x1={sl.xY + 2 * C1 - 16} y1={sl.yW + 14} x2={sl.xY + 8} y2={sl.yW + 4 * C1 - 14} stroke={CEIL_LIT} strokeWidth={4} />
                </g>
              );
            })}
          {/* outputs, filling cell by cell */}
          {fillY > 0.001 &&
            [0, 1].map((d) => {
              const o = yOrigin(d);
              const data = d === 0 ? YA : YB;
              const col = d === 0 ? WEIGHTS : MOMENTS;
              return (
                <Grid
                  key={d}
                  x={o.x}
                  y={o.y}
                  c={C1}
                  data={data}
                  fill={(r, k) => mix('#26303f', col, cellShow(r, k))}
                  show={cellShow}
                  outline={(r, k) => (computing(r, k) && fillY < 1 ? 1 : 0)}
                  opacity={1 - clamp01((reduce - 0.5) * 0)}
                />
              );
            })}
          {/* concatenate: copies of the halves join above */}
          {join > 0.01 &&
            join < 2 &&
            [0, 1].map((d) => {
              const from = yOrigin(d);
              const to = { x: JOIN.x + d * 2 * C1, y: JOIN.y };
              const p = lerpPt(from, to, smooth(Math.min(join, 1)));
              return <Grid key={d} x={p.x} y={p.y} c={C1} data={d === 0 ? YA : YB} fill={() => (d === 0 ? WEIGHTS : MOMENTS)} opacity={1 - clamp01(join - 1)} />;
            })}
          {check > 0.01 && (
            <g opacity={check}>
              <Txt x={JOIN.x - 20} y={JOIN.y + C1 + 12} size={30} weight={700} anchor="end" color={INK}>
                joined =
              </Txt>
              <Txt x={JOIN.x + 4 * C1 + 20} y={JOIN.y + C1 + 12} size={30} weight={800} color={RIGHT}>
                X · W ✓
              </Txt>
            </g>
          )}

          {/* line 3: the second matrix, by rows */}
          {vIn > 0.01 &&
            [0, 1].map((d) => {
              const sl = slot(d);
              const data = d === 0 ? VA : VB;
              return (
                <g key={d}>
                  <Txt x={sl.xW + C1} y={sl.yY - 16} size={22} anchor="middle" color={DIM} opacity={s.get(scene.vLbl)}>
                    {d === 0 ? 'V rows 0–1' : 'V rows 2–3'}
                  </Txt>
                  <Txt x={sl.xW - 22} y={sl.yY + C1 + 14} size={36} anchor="middle" color={SOFT} opacity={vIn}>
                    ×
                  </Txt>
                  <Grid x={sl.xW} y={sl.yY} c={C1} data={data} fill={() => (d === 0 ? '#2a5a8c' : '#5f3f9c')} opacity={vIn} />
                  <Txt x={sl.xW + 2 * C1 + 20} y={sl.yY + C1 + 14} size={36} anchor="middle" color={SOFT} opacity={partial}>
                    =
                  </Txt>
                </g>
              );
            })}
          {partial > 0.01 &&
            [0, 1].map((d) => {
              const sl = slot(d);
              const data = reduce >= 0.6 ? S : d === 0 ? PA : PB;
              const leave = reduce > 0 && reduce < 0.6 ? bump(reduce / 0.6) : 0;
              return (
                <g key={d}>
                  <Grid
                    x={sl.xY}
                    y={sl.yY}
                    c={C1}
                    data={data}
                    fill={() => (reduce >= 0.6 ? mix('#1f6b52', RIGHT, 0.55) : d === 0 ? '#2a5a8c' : '#5f3f9c')}
                    opacity={partial * (1 - 0.5 * leave)}
                  />
                  <Txt x={sl.xY + C1} y={sl.yY - 16} size={22} anchor="middle" color={reduce >= 0.6 ? RIGHT : DIM} opacity={partial}>
                    {reduce >= 0.6 ? (d === 0 ? 'the sum' : 'the same sum') : d === 0 ? 'partial A' : 'partial B'}
                  </Txt>
                </g>
              );
            })}
          {/* all-reduce packets meet in the middle and return */}
          {reduce > 0.01 &&
            reduce < 1 &&
            [0, 1].map((d) => {
              const sl = slot(d);
              const home = { x: sl.xY + C1, y: sl.yY + C1 };
              const mid = { x: 640, y: PANEL[0].y };
              const u = reduce < 0.5 ? smooth(reduce / 0.5) : 1 - smooth((reduce - 0.5) / 0.5);
              const p = lerpPt(home, mid, u);
              return <rect key={d} x={p.x - 16} y={p.y - 16} width={32} height={32} rx={7} fill={reduce < 0.5 ? (d === 0 ? WEIGHTS_LIT : MOMENTS_LIT) : RIGHT} stroke="#ffffff" strokeWidth={2} />;
            })}
          <Txt x={640} y={110} size={40} weight={800} anchor="middle" color={INK} opacity={twice}>
            2 all-reduces per layer, forward
          </Txt>
          <Txt x={640} y={146} size={22} anchor="middle" color={DIM} opacity={s.get(scene.arDef)}>
            all-reduce: add the partials, both keep the total
          </Txt>
          <Txt x={640} y={528} size={20} anchor="middle" color={DIM} opacity={s.get(scene.vLbl)}>
            GeLU left out of this example
          </Txt>
        </g>
      )}
      <Txt x={48} y={62} size={22} color={DIM} opacity={s.get(scene.worked)}>
        a worked example, small numbers
      </Txt>

      {/* ── part B: the column of 32 layers ── */}
      {column > 0.01 && gridU < 1 && (
        <g opacity={column}>
          {Array.from({ length: 32 }, (_, i) => {
            const g = Math.floor(i / 8);
            const j = i % 8;
            const from = { x: COL.x, y: barY(i, stages), w: COL.w, h: COL.bar };
            const to = { x: GRID.x + j * (GRID.w / 8) + 1, y: GRID.y + g * (GRID.rowH + GRID.rowGap), w: GRID.w / 8 - 2, h: GRID.rowH };
            const x = lerp(from.x, to.x, gridU);
            const y = lerp(from.y, to.y, gridU);
            const w = lerp(from.w, to.w, gridU);
            const h = lerp(from.h, to.h, gridU);
            const active = batch >= 1 && batch < 5 && Math.floor(batch - 1) === g;
            const dimOthers = batch >= 1 && batch < 5 && !active ? 1 : 0;
            const shimmer = 0.85 + 0.15 * Math.sin(turn * Math.PI * 2 * 40 - i * 0.45);
            const sc = smooth(clamp01(column * 1.4 - (i / 32) * 0.4));
            return (
              <rect
                key={i}
                x={x + (w * (1 - sc)) / 2}
                y={y}
                width={w * sc}
                height={h}
                rx={3}
                fill={active ? '#5aa3e8' : mix(STAGE_FILL, '#4a1f28', wait * dimOthers)}
                opacity={(dimOthers ? 0.45 : shimmer) * (1 - gridU * 0.6)}
              />
            );
          })}
          <Txt x={COL.x - 24} y={COL.y0 + 16 * 12} size={30} weight={700} anchor="end" color={INK} opacity={column * (1 - stages) * (1 - gridU)}>
            32 layers
          </Txt>
          {[0, 1, 2, 3].map((g) => (
            <Txt
              key={g}
              x={COL.x + COL.w + 26}
              y={barY(g * 8 + 4, 1) + 4}
              size={28}
              color={batch >= 1 && batch < 5 && Math.floor(batch - 1) === g ? INK : SOFT}
              opacity={stag(stages, g, 4, 1) * (1 - gridU)}
            >
              <tspan fontWeight={800}>{`stage ${g + 1}`}</tspan>
              {`: layers ${g * 8 + 1}–${g * 8 + 8}`}
            </Txt>
          ))}
          {/* one batch moving stage to stage */}
          {batch > 0.01 && batch < 6 && (
            <g opacity={Math.min(1, batch) * (1 - clamp01(batch - 5))}>
              {(() => {
                const g = clamp01((batch - 1) / 4) * 4 - 0.5;
                const gi = Math.max(-0.5, Math.min(3.5, g));
                const y = COL.y0 + (gi + 0.5) * (8 * (COL.bar + COL.gap) + COL.split) - 4 * (COL.bar + COL.gap) - 14;
                return [0, 1, 2].map((c) => (
                  <rect key={c} x={COL.x - 92 + c * 6} y={y - c * 6} width={56} height={40} rx={6} fill="#e9eef6" stroke="#0a0e1a" strokeWidth={1.5} />
                ));
              })()}
              <Txt x={COL.x - 64} y={COL.y0 - 14} size={24} anchor="middle" color={SOFT} opacity={clamp01(2 - batch)}>
                a batch
              </Txt>
            </g>
          )}
          <Txt x={COL.x + COL.w + 26} y={barY(31, 1) + 54} size={30} weight={700} color={CEIL_LIT} opacity={wait}>
            the rest wait
          </Txt>
        </g>
      )}

      {/* ── the schedule ── */}
      {gridOp > 0.01 && (
        <g opacity={gridOp}>
          {[0, 1, 2, 3].map((g) => (
            <Txt key={g} x={gx - 16} y={rowY(g) + rowH / 2 + 9} size={lerp(26, 22, finaleShift)} anchor="end" color={SOFT}>
              {`stage ${g + 1}`}
            </Txt>
          ))}
          {[0, 1, 2, 3].map((g) =>
            Array.from({ length: slots }, (_, t) => {
              const isBusy = busy(g, t);
              const passed = clamp01(sweepT - t);
              const cw = gw / slots;
              const lit = isBusy ? passed : 0;
              const cursor = ((turn * 26) % 1) * slots;
              const under = sweep >= 1 && isBusy && cursor >= t && cursor < t + 1 ? 1 : 0;
              const fillBusy = mix(mix(IDLE, BUSY, lit), '#c8ffe9', under * 0.6);
              const endsGlow = !isBusy ? s.get(scene.ends) : 0;
              return (
                <rect
                  key={`${g}-${t}`}
                  x={gx + t * cw + (slots > 20 ? 0.5 : 1.5)}
                  y={rowY(g)}
                  width={Math.max(1, cw - (slots > 20 ? 1 : 3))}
                  height={rowH}
                  rx={slots > 20 ? 1.5 : 5}
                  fill={isBusy ? fillBusy : mix(IDLE, '#5a6478', endsGlow * 0.6)}
                  opacity={gridU}
                />
              );
            }),
          )}
          <Txt x={gx + gw / 2} y={rowY(3) + rowH + 34} size={24} anchor="middle" color={DIM} opacity={1 - finaleShift}>
            time →
          </Txt>
          {sweep > 0 && finaleShift < 1 && (
            <line
              x1={gx + (sweep < 1 ? sweep : (turn * 26) % 1) * gw}
              x2={gx + (sweep < 1 ? sweep : (turn * 26) % 1) * gw}
              y1={rowY(0) - 6}
              y2={rowY(3) + rowH + 6}
              stroke="#ffffff"
              strokeWidth={2}
              opacity={0.55 * (1 - finaleShift)}
            />
          )}
          {/* the counter */}
          <g opacity={pct * (1 - finaleShift)}>
            <Txt x={1090} y={300} size={110} weight={800} anchor="middle" family={mono}>
              {pctText}
            </Txt>
            <Txt x={1090} y={344} size={30} anchor="middle" color={SOFT}>
              idle
            </Txt>
            <Txt x={1090} y={390} size={26} anchor="middle" color={SOFT} family={mono}>
              {pctSub}
            </Txt>
          </g>
          <Txt x={GRID.x + GRID.w / 2} y={rowY(0) - 22} size={26} anchor="middle" color={INK} opacity={(1 - s.get(scene.micro)) * (1 - finaleShift) * clamp01(gridU * 2 - 1)}>
            1 batch in flight
          </Txt>
          <Txt x={GRID.x + GRID.w / 2} y={rowY(0) - 22} size={26} anchor="middle" color={INK} opacity={s.get(scene.micro) * (1 - finaleShift)}>
            {`${mInt === 1 ? 8 : mInt} microbatches`}
            {s.get(scene.mbDef) > 0.01 && (
              <tspan fill={DIM} fontSize={22} opacity={s.get(scene.mbDef)}>
                {'  ·  a microbatch is a small piece of the batch'}
              </tspan>
            )}
          </Txt>
          <Txt x={GRID.x + GRID.w / 2} y={rowY(3) + rowH + 74} size={26} anchor="middle" color={SOFT} opacity={s.get(scene.bubbleLbl)}>
            grey cells: idle — the pipeline bubble
          </Txt>
          <Txt x={GRID.x + GRID.w / 2} y={rowY(3) + rowH + 74} size={26} anchor="middle" color={SOFT} opacity={s.get(scene.formula)} family={mono}>
            bubble = (stages − 1) ÷ (microbatches + stages − 1)
          </Txt>
          {/* fill and drain */}
          <Txt x={gx + 8} y={rowY(3) + rowH + 34} size={24} color={INK} opacity={s.get(scene.ends) * (1 - finaleShift)}>
            fill
          </Txt>
          <Txt x={gx + gw - 8} y={rowY(3) + rowH + 34} size={24} anchor="end" color={INK} opacity={s.get(scene.ends) * (1 - finaleShift)}>
            drain
          </Txt>
          {/* the falling share */}
          {s.get(scene.curve) > 0.01 && (
            <g opacity={Math.min(1, s.get(scene.curve) * 2)}>
              {(() => {
                const cx0 = 990;
                const cy0 = 520;
                const wC = 220;
                const hC = 90;
                const pt = (mm: number) => ({ x: cx0 + ((mm - 1) / 31) * wC, y: cy0 - bubble(mm) / 0.75 * hC });
                const n = Math.max(2, Math.round(40 * s.get(scene.curve)));
                const d = Array.from({ length: n }, (_, i) => {
                  const mm = 1 + (31 * i) / 39;
                  const p = pt(mm);
                  return `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
                }).join(' ');
                return (
                  <>
                    <line x1={cx0} x2={cx0 + wC} y1={cy0} y2={cy0} stroke={DIM} strokeWidth={1.5} />
                    <path d={d} fill="none" stroke={INK} strokeWidth={3} />
                    {[1, 8, 32].map((mm) => {
                      const p = pt(mm);
                      return <circle key={mm} cx={p.x} cy={p.y} r={6} fill={BUSY} />;
                    })}
                    <Txt x={pt(1).x + 12} y={pt(1).y + 6} size={20} color={SOFT}>
                      75%
                    </Txt>
                    <Txt x={pt(8).x + 10} y={pt(8).y - 10} size={20} color={SOFT}>
                      27%
                    </Txt>
                    <Txt x={pt(32).x} y={pt(32).y - 14} size={20} anchor="end" color={SOFT}>
                      8.6%, never 0
                    </Txt>
                  </>
                );
              })()}
            </g>
          )}
          <Txt x={gx + gw / 2} y={rowY(0) - 20} size={26} anchor="middle" color={SOFT} opacity={finaleShift * (1 - servers)}>
            pipeline: idle bubbles at the ends
          </Txt>
        </g>
      )}

      {/* line 8: the tensor pair on the left */}
      {finale > 0.01 && (
        <g opacity={finale * (1 - servers)}>
          {[0, 1].map((d) => (
            <g key={d}>
              <Device x={200 + d * 240} y={300} w={200} h={150} stroke={d === 0 ? WEIGHTS_LIT : MOMENTS_LIT} />
              <Txt x={200 + d * 240} y={308} size={28} weight={700} anchor="middle" color={d === 0 ? WEIGHTS_LIT : MOMENTS_LIT}>
                {d === 0 ? 'device A' : 'device B'}
              </Txt>
            </g>
          ))}
          <line x1={300} x2={340} y1={300} y2={300} stroke="#9cc3f0" strokeWidth={10} />
          {/* packets chattering across the link */}
          {Array.from({ length: 3 }, (_, i) => {
            const u = (turn * 60 + i / 3) % 1;
            return <circle key={i} cx={lerp(260, 380, u)} cy={300} r={6} fill={RIGHT} />;
          })}
          <Txt x={320} y={190} size={26} anchor="middle" color={SOFT}>
            tensor: all-reduce every layer
          </Txt>
        </g>
      )}

      {/* the cluster: servers of two devices, in a pipeline */}
      {servers > 0.01 && (
        <g opacity={servers}>
          <Txt x={560} y={150} size={34} weight={800} anchor="middle" color={INK}>
            real clusters: both
          </Txt>
          {[0, 1, 2, 3].map((g) => {
            const x = lerp(320, 150 + g * 225, servers);
            const y = 300;
            return (
              <g key={g} opacity={g === 0 ? 1 : clamp01(servers * 2 - 0.6)}>
                <rect x={x - 95} y={y - 80} width={190} height={160} rx={18} fill="none" stroke={SOFT} strokeWidth={2.5} />
                <rect x={x - 78} y={y - 46} width={66} height={66} rx={10} fill={WEIGHTS} />
                <rect x={x + 12} y={y - 46} width={66} height={66} rx={10} fill={MOMENTS} />
                <line x1={x - 12} x2={x + 12} y1={y - 13} y2={y - 13} stroke="#9cc3f0" strokeWidth={6} />
                <Txt x={x} y={y + 62} size={24} anchor="middle" color={SOFT}>
                  {`stage ${g + 1}`}
                </Txt>
                {g < 3 && (
                  <polygon points={`${x + 104},${y - 22} ${x + 126},${y - 13} ${x + 104},${y - 4}`} fill={SOFT} opacity={clamp01(servers * 2 - 1)} />
                )}
              </g>
            );
          })}
          <Txt x={150} y={430} size={24} anchor="middle" color={DIM}>
            one server
          </Txt>
        </g>
      )}
      {/* the next trick: one slab sharded eight ways */}
      {shard > 0.01 &&
        (() => {
          const gibs = SLABS.map((q) => gib(q.bytes));
          const base = towerBoxes({ scale: 1.7, gibs, w: 70, d: 70, bands: false });
          const boxes: BoxSpec[] = [];
          base.forEach((b, i) => {
            if (i !== 2) {
              boxes.push(b);
              return;
            }
            for (let j = 0; j < 8; j++) boxes.push({ ...b, w: b.w / 8 - 1, x: -b.w / 2 + (j + 0.5) * (b.w / 8) + (j - 3.5) * 8 * smooth(shard) });
          });
          return (
            <g opacity={clamp01(shard * 2)}>
              <Boxes v={{ cx: 1130, baseY: 420, theta }} boxes={boxes} />
              <Txt x={1130} y={466} size={24} anchor="middle" color={MOMENTS_LIT}>
                optimizer, sharded
              </Txt>
            </g>
          );
        })()}
      {blue === '' && null}
    </g>
  );
}

export const vizScene = () => scene;

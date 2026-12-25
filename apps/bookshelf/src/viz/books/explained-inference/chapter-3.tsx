// Inference, chapter 3: the seating problem. One read of the wall feeds 32 stream lanes; the lanes fold into an
// eight-slot board, and a real simulation of 24 requests (seeded lengths 21 to 157) is laid on it by static batching
// (441 steps, idle slots in red) and continuous batching (322 steps): 55% → 75% busy, 630 → 862 tokens/s, 1.37×.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  ClockRing,
  DIM,
  DRAFT,
  GOOD,
  INK,
  KEY,
  Label,
  READ,
  STREAM,
  Token,
  VALUE,
  WEIGHT_HI,
  Wall,
  WallDefs,
  clamp,
  lerp,
  mix,
  smooth,
  span,
  wallSize,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-inference-3';

// ── the simulation ──
const rand = mulberry32(7);
const LEN = Array.from({ length: 24 }, () => 20 + Math.floor(rand() * 141));
const TOTAL = LEN.reduce((a, b) => a + b, 0); // 1,944
const SLOTS = 8;
type Run = { k: number; slot: number; start: number };
// static: three groups of eight, each runs until its longest finishes
const groupStart: number[] = [];
const groupEnd: number[] = [];
const staticRuns: Run[] = [];
{
  let t = 0;
  for (let g = 0; g < 3; g++) {
    groupStart.push(t);
    const m = Math.max(...LEN.slice(g * 8, g * 8 + 8));
    for (let s = 0; s < 8; s++) staticRuns.push({ k: g * 8 + s, slot: s, start: t });
    t += m;
    groupEnd.push(t);
  }
}
const STATIC_STEPS = groupEnd[2]; // 441
// continuous: a finished request's slot refills from the queue on the next step
const contRuns: Run[] = [];
const slotFree: number[] = [];
{
  for (let s = 0; s < 8; s++) {
    contRuns.push({ k: s, slot: s, start: 0 });
    slotFree.push(LEN[s]);
  }
  for (let k = 8; k < 24; k++) {
    let j = 0;
    for (let s = 1; s < 8; s++) if (slotFree[s] < slotFree[j]) j = s;
    contRuns.push({ k, slot: j, start: slotFree[j] });
    slotFree[j] += LEN[k];
  }
}
const CONT_STEPS = Math.max(...slotFree); // 322
const UTIL_S = TOTAL / (STATIC_STEPS * SLOTS); // 0.551
const UTIL_C = TOTAL / (CONT_STEPS * SLOTS); // 0.755
const TPS_S = TOTAL / (STATIC_STEPS * 0.007); // 630
const TPS_C = TOTAL / (CONT_STEPS * 0.007); // 862
const SPEEDUP = STATIC_STEPS / CONT_STEPS; // 1.37

// ── the board ──
const BX = 190;
const BW = 990;
const SPX = BW / STATIC_STEPS;
const BY = 226;
const LP = 34;
const LH = 28;
const laneY = (s: number) => BY + s * LP;
const stepX = (t: number) => BX + t * SPX;
// the queue: a bar per request, its height its length
const QX = 232;
const QP = 38;
const QW = 28;
const QB = 156;
const QK = 0.52;
// compact board for lines 7–8
const COMPACT = { x: 60, y: 72, k: 0.36 };

// lanes of line 0
const NL = 32;
const LX0 = 440;
const LX1 = 1180;
const LY0 = 112;
const LLP = 11;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // line 0: one pass, 32 streams
  const wallIn = tl.channel('wallIn', 0);
  tl.tween(wallIn, 1, { at: 0.1, dur: 1.4, ease: ease.enter });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(0, 'one pass') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(sweep, 2, { at: voice.on(0, 'one fourteen') - 0.1, dur: voice.on(0, 'makes') - voice.on(0, 'one fourteen') + 0.1, ease: ease.linear });
  // the wall starts large in the middle, then makes room for the lanes
  const wallLay = tl.channel('wallLay', 0);
  tl.tween(wallLay, 1, { at: voice.on(0, 'Batch') - 0.1, dur: 1.0, ease: ease.move });
  const lanes = tl.channel('lanes', 0);
  tl.tween(lanes, 1, { at: voice.on(0, 'Batch') - 0.05, dur: 1.4, ease: ease.linear });
  const deal = tl.channel('deal', 0);
  tl.tween(deal, 1, { at: voice.on(0, 'makes') - 0.05, dur: 0.9, ease: ease.move });
  const cacheRead = tl.channel('cacheRead', 0);
  tl.tween(cacheRead, 1, { at: voice.on(0, 'every cache') - 0.05, dur: 0.5, ease: ease.enter });

  // line 1: lanes fold into eight slots; 24 requests
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: voice.on(1, 'seating') - 0.1, dur: 1.4, ease: ease.move });
  const slotsName = tl.channel('slotsName', 0);
  tl.tween(slotsName, 1, { at: voice.on(1, 'eight slots') - 0.05, dur: 0.5, ease: ease.enter });
  const queue = tl.channel('queue', 0);
  tl.tween(queue, 1, { at: voice.on(1, 'twenty four') - 0.05, dur: 1.0, ease: ease.linear });
  const simName = tl.channel('simName', 0);
  tl.tween(simName, 1, { at: voice.on(1, 'a simulation') - 0.05, dur: 0.5, ease: ease.enter });
  const differ = tl.channel('differ', 0);
  tl.tween(differ, 1, { at: voice.on(1, 'different') - 0.05, dur: 0.6, ease: ease.pop });

  // line 2–4: static batching
  const staticName = tl.channel('staticName', 0);
  tl.tween(staticName, 1, { at: voice.on(2, 'static') - 0.05, dur: 0.5, ease: ease.enter });
  const gDrop = tl.channel('gDrop', 0);
  tl.tween(gDrop, 1, { at: voice.on(2, 'load eight') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(gDrop, 2, { at: voice.on(2, 'next eight') - 0.1, dur: 0.6, ease: ease.move });
  const sCur = tl.channel('sCur', 0);
  const c0 = voice.on(2, 'run until');
  const c1 = voice.on(2, 'next eight') - 0.15;
  tl.tween(sCur, groupEnd[0], { at: c0, dur: c1 - c0, ease: ease.linear });
  const c2 = voice.on(2, 'short') - 0.3;
  tl.tween(sCur, groupEnd[1], { at: c1 + 0.55, dur: c2 - c1 - 0.55, ease: ease.linear });
  tl.tween(gDrop, 3, { at: c2, dur: 0.5, ease: ease.move });
  tl.tween(sCur, groupEnd[2], { at: c2 + 0.5, dur: voice.end(2) + 0.6 - c2 - 0.5, ease: ease.linear });
  const shortOutline = tl.channel('shortOutline', 0);
  tl.tween(shortOutline, 1, { at: voice.on(2, 'short') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(shortOutline, 0, { at: voice.end(2) + 0.6, dur: 0.4, ease: ease.enter });
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: voice.at(3) - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(focus, 0, { at: voice.at(4) - 0.05, dur: 0.6, ease: ease.move });
  const n21 = tl.channel('n21', 0);
  tl.tween(n21, 1, { at: voice.on(3, 'twenty one') - 0.05, dur: 0.5, ease: ease.enter });
  const idle = tl.channel('idle', 0);
  tl.tween(idle, 1, { at: voice.on(3, 'its slot') - 0.05, dur: 0.9, ease: ease.move });
  const n157 = tl.channel('n157', 0);
  tl.tween(n157, 1, { at: voice.on(3, 'one hundred fifty') - 0.05, dur: 0.5, ease: ease.enter });
  const slowest = tl.channel('slowest', 0);
  tl.tween(slowest, 1, { at: voice.on(3, 'speed') - 0.1, dur: 0.6, ease: ease.draw });
  const empty = tl.channel('empty', 0);
  tl.tween(empty, 1, { at: voice.on(4, 'Add up') - 0.05, dur: 1.2, ease: ease.linear });
  const util55 = tl.channel('util55', 0);
  tl.tween(util55, 1, { at: voice.on(4, 'fifty five') - 0.05, dur: 0.8, ease: ease.move });
  const end441 = tl.channel('end441', 0);
  tl.tween(end441, 1, { at: voice.on(4, 'Four hundred') - 0.05, dur: 0.6, ease: ease.draw });

  // line 5–6: continuous batching
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.at(5) - 0.1, dur: 0.8, ease: ease.move });
  const contName = tl.channel('contName', 0);
  tl.tween(contName, 1, { at: voice.at(5) - 0.05, dur: 0.5, ease: ease.enter });
  const cDrop0 = tl.channel('cDrop0', 0);
  tl.tween(cDrop0, 1, { at: voice.on(5, 'drops') - 0.05, dur: 0.6, ease: ease.move });
  const cCur = tl.channel('cCur', 0);
  const k0 = voice.on(5, 'ceremony');
  const k1 = voice.on(5, 'finishes');
  const k2 = voice.on(5, 'refills');
  const k3 = voice.on(6, 'pack') + 0.4;
  tl.tween(cCur, LEN[0], { at: k0, dur: k1 + 0.2 - k0, ease: ease.linear });
  tl.tween(cCur, LEN[1] + 1, { at: k2 - 0.25, dur: 1.4, ease: ease.linear });
  tl.tween(cCur, CONT_STEPS, { at: k2 + 1.3, dur: k3 - k2 - 1.3, ease: ease.linear });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(5, 'Same') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(same, 0, { at: voice.end(5) + 0.4, dur: 0.5, ease: ease.enter });
  const end322 = tl.channel('end322', 0);
  tl.tween(end322, 1, { at: voice.on(6, 'the timeline') - 0.05, dur: 1.2, ease: ease.move });
  const n322 = tl.channel('n322', 0);
  tl.tween(n322, 1, { at: voice.on(6, 'three hundred') - 0.05, dur: 0.5, ease: ease.enter });
  const n441 = tl.channel('n441', 0);
  tl.tween(n441, 1, { at: voice.on(6, 'four hundred') - 0.05, dur: 0.5, ease: ease.enter });

  // line 7: the result
  const compact = tl.channel('compact', 0);
  tl.tween(compact, 1, { at: voice.at(7) - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(compact, 0, { at: voice.end(8) + 0.2, dur: 1.1, ease: ease.move });
  const pair1 = tl.channel('pair1', 0);
  tl.tween(pair1, 1, { at: voice.on(7, 'busy time') - 0.05, dur: voice.after(7, 'seventy five') - voice.on(7, 'busy time'), ease: ease.move });
  const pair2 = tl.channel('pair2', 0);
  tl.tween(pair2, 1, { at: voice.on(7, 'six hundred') - 0.05, dur: 1.4, ease: ease.move });
  const x137 = tl.channel('x137', 0);
  tl.tween(x137, 1, { at: voice.on(7, 'One point') - 0.05, dur: 0.6, ease: ease.pop });
  const alone7 = tl.channel('alone7', 0);
  // the simulation's one assumption, on the words that state it
  tl.tween(alone7, 1, { at: voice.on(7, 'Simulated') - 0.05, dur: 0.5, ease: ease.enter });
  const out7 = tl.channel('out7', 0);
  tl.tween(out7, 1, { at: voice.at(8) + 0.3, dur: 0.8, ease: ease.move });

  // line 8: the trade
  const trade = tl.channel('trade', 0);
  tl.tween(trade, 1, { at: voice.on(8, 'Bigger') - 0.05, dur: 0.7, ease: ease.enter });
  const batch = tl.channel('batch', 0);
  tl.tween(batch, 1, { at: voice.on(8, 'each step') - 0.05, dur: 2.0, ease: ease.move });
  const tput = tl.channel('tput', 0);
  tl.tween(tput, 1, { at: voice.on(8, 'throughput,') - 0.05, dur: 0.5, ease: ease.enter });
  const bulk = tl.channel('bulk', 0);
  tl.tween(bulk, 1, { at: voice.on(8, 'Bigger') - 0.05, dur: voice.after(8, 'bulk') - voice.on(8, 'Bigger'), ease: ease.linear });
  const alone = tl.channel('alone', 0);
  tl.tween(alone, 1, { at: voice.on(8, 'latency') - 0.05, dur: 0.6, ease: ease.enter });
  const tradeOut = tl.channel('tradeOut', 0);
  tl.tween(tradeOut, 1, { at: voice.end(8) + 0.1, dur: 0.6, ease: ease.enter });

  // line 9: the other axis
  const axis = tl.channel('axis', 0);
  tl.tween(axis, 1, { at: voice.on(9, 'the other') - 0.05, dur: 0.9, ease: ease.draw });
  const stack = tl.channel('stack', 0);
  tl.tween(stack, 1, { at: voice.on(9, 'more than') - 0.05, dur: 1.2, ease: ease.move });
  const spec = tl.channel('spec', 0);
  tl.tween(spec, 1, { at: voice.on(9, 'speculative') - 0.05, dur: 0.5, ease: ease.enter });

  return {
    tl, life, wallIn, wallLay, simName, alone7, sweep, lanes, deal, cacheRead, fold, slotsName, queue, differ, staticName, gDrop, sCur,
    shortOutline, focus, n21, idle, n157, slowest, empty, util55, end441, swap, contName, cDrop0, cCur, same,
    end322, n322, n441, compact, pair1, pair2, x137, out7, trade, batch, tput, bulk, alone, tradeOut, axis, stack, spec,
  };
}
const scene = buildScene();

const barAt = (v: number) => {
  const f = v - Math.floor(v);
  if (f <= 0.0001) return null;
  return lerp(-0.04, 1.2, f);
};

/** a request's bar on the board */
function ReqBar({ k, x, y, w, h, opacity = 1, outline = 0 }: { k: number; x: number; y: number; w: number; h: number; opacity?: number; outline?: number }) {
  if (opacity < 0.01 || w <= 0) return null;
  const c = STREAM[k];
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(6, w / 2)} fill={c} />
      <rect x={x + 2} y={y + 2} width={Math.max(0, w - 4)} height={h * 0.25} rx={3} fill="#fff" opacity={0.2} />
      {outline > 0.01 && <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={7} fill="none" stroke={INK} strokeWidth={2.5} opacity={outline} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const fold = s.get(scene.fold);
  const lanes = s.get(scene.lanes);
  const queue = s.get(scene.queue);
  const gDrop = s.get(scene.gDrop);
  const sCur = s.get(scene.sCur);
  const swap = s.get(scene.swap);
  const cCur = s.get(scene.cCur);
  const cDrop0 = s.get(scene.cDrop0);
  const compact = smooth(s.get(scene.compact));
  const focus = s.get(scene.focus);
  const empty = s.get(scene.empty);

  const lay = smooth(s.get(scene.wallLay));
  const W = { x: lerp(432, 60, lay), y: lerp(186, 236, lay), p: lerp(30, 19, lay) };
  const ws = wallSize(W.p);
  const nodes: ReactNode[] = [];

  // ───────── line 0: the wall and 32 lanes ─────────
  const wallVis = s.get(scene.wallIn) * (1 - fold);
  if (wallVis > 0.01) {
    nodes.push(
      <g key="wall" opacity={wallVis}>
        <Wall id={ID} x={W.x} y={W.y} pitch={W.p} sweep={barAt(s.get(scene.sweep))} shimmer={life} />
        <Label x={W.x} y={W.y - 30} size={28} anchor="start" weight={600}>
          weights <tspan fill={WEIGHT_HI}>14 GB</tspan>
        </Label>
        <Label x={W.x} y={W.y + ws.h + 44} size={26} anchor="start" weight={600} color={READ} text="1 pass" opacity={clamp(s.get(scene.sweep))} />
      </g>,
    );
  }
  if (lanes > 0.01 && fold < 1) {
    const deal = s.get(scene.deal);
    const cacheRead = s.get(scene.cacheRead);
    const ls: ReactNode[] = [];
    for (let i = 0; i < NL; i++) {
      const a = clamp(lanes * 1.6 - (i / NL) * 0.6);
      if (a <= 0) continue;
      const slot = Math.floor(i / 4);
      const y0 = LY0 + i * LLP;
      const y = lerp(y0, laneY(slot) + (i % 4) * (LH / 4), smooth(fold));
      const x = lerp(LX0, BX, smooth(fold));
      const w = lerp((LX1 - LX0) * a, BW, smooth(fold));
      const h = lerp(7, LH / 4, smooth(fold));
      ls.push(<rect key={`l${i}`} x={x} y={y} width={w} height={h} rx={3} fill={STREAM[i]} opacity={(0.55 - 0.35 * fold) * (1 - fold)} />);
      // the cache block at the lane's start
      ls.push(
        <g key={`c${i}`} opacity={a * (1 - fold)}>
          <rect x={x - 34} y={y - 1} width={14} height={9} rx={2} fill={mix('#3a4658', KEY, cacheRead)} />
          <rect x={x - 20} y={y - 1} width={14} height={9} rx={2} fill={mix('#4a3a1e', VALUE, cacheRead)} />
        </g>,
      );
      if (deal > 0.01) {
        const tx = lerp(W.x + ws.w + 20, LX0 + 30 + (i % 4) * 6, smooth(deal));
        const ty = lerp(W.y + ws.h / 2, y0 + 3.5, smooth(deal));
        ls.push(<Token key={`t${i}`} x={tx} y={ty} s={10} color={STREAM[i]} opacity={clamp(deal * 4) * (1 - fold)} />);
      }
    }
    nodes.push(
      <g key="lanes">
        {ls}
        <Label x={LX1} y={LY0 - 22} size={28} anchor="end" weight={700} opacity={clamp(lanes * 2) * (1 - fold)}>
          32 streams<tspan fill={DIM} fontWeight={500}>, 1 pass over the weights</tspan>
        </Label>
        <Label x={LX1} y={LY0 + NL * LLP + 32} size={26} anchor="end" weight={600} opacity={cacheRead * (1 - fold)}>
          <tspan fill={KEY}>each stream's </tspan>
          <tspan fill={VALUE}>cache</tspan> is read too
        </Label>
      </g>,
    );
  }

  // ───────── the board ─────────
  const boardVis = clamp(fold * 2 - 1);
  if (boardVis > 0.01) {
    const board: ReactNode[] = [];
    // slot rails
    for (let sl = 0; sl < SLOTS; sl++) board.push(<rect key={`r${sl}`} x={BX} y={laneY(sl)} width={BW} height={LH} rx={5} fill="#182030" opacity={0.9} />);
    const flowU = clamp(fold * 2 - 1) * (1 - clamp(gDrop));
    if (flowU > 0.01)
      for (let sl = 0; sl < SLOTS; sl++)
        for (let j = 0; j < 3; j++) {
          const f = (life * 0.09 + j / 3 + sl * 0.137) % 1;
          board.push(<circle key={`fd${sl}-${j}`} cx={BX + 14 + f * (BW - 28)} cy={laneY(sl) + LH / 2} r={4} fill={INK} opacity={0.35 * flowU * Math.sin(Math.PI * f)} />);
        }

    // static runs, fading out when continuous takes over
    const stVis = 1 - swap;
    if (stVis > 0.01) {
      staticRuns.forEach((r, i) => {
        const g = Math.floor(i / 8);
        const d = clamp(gDrop - g);
        if (d <= 0) return;
        const len = LEN[r.k];
        const grown = clamp(sCur - r.start, 0, len);
        const qx = QX + r.k * QP;
        const qh = len * QK;
        const u = smooth(d);
        const x = lerp(qx, stepX(r.start), u);
        const y = lerp(QB - qh, laneY(r.slot), u);
        const w = lerp(QW, Math.max(10, grown * SPX), u);
        const h = lerp(qh, LH, u);
        const inFocus = g === 0;
        const dimF = focus * (inFocus ? (r.slot === 0 || r.slot === 2 ? 0 : 0.55) : 0.75);
        const isShort = len < 60;
        board.push(<ReqBar key={`s${i}`} k={r.k} x={x} y={y} w={w} h={h} opacity={stVis * (1 - dimF)} outline={isShort ? s.get(scene.shortOutline) : 0} />);
        // idle: the slot after its request ends, until the group's slowest finishes
        const gEnd = groupEnd[g];
        const idleFrom = r.start + len;
        const idleTo = Math.min(gEnd, Math.max(idleFrom, sCur));
        if ((idleTo - idleFrom) * SPX > 6 && d >= 1) {
          const strong = Math.max(empty, r.k === 0 ? s.get(scene.idle) : 0);
          board.push(
            <rect
              key={`i${i}`}
              x={stepX(idleFrom) + 2}
              y={laneY(r.slot) + 2}
              width={(idleTo - idleFrom) * SPX - 4}
              height={LH - 4}
              rx={4}
              fill={`url(#${ID}-hatch)`}
              stroke={BAD}
              strokeOpacity={0.4 + 0.5 * strong}
              opacity={stVis * (0.3 + 0.7 * strong) * (1 - dimF * (r.k === 0 ? 0 : 1))}
            />,
          );
        }
      });
      // the cursor
      if (sCur > 0 && sCur < STATIC_STEPS - 0.5)
        board.push(<rect key="scur" x={stepX(sCur) - 1.5} y={BY - 12} width={3} height={SLOTS * LP + 12} fill={INK} opacity={0.8 * stVis} />);
      // group boundaries
      for (let g = 0; g < 3; g++) {
        if (sCur < groupEnd[g]) continue;
        board.push(<line key={`gb${g}`} x1={stepX(groupEnd[g])} x2={stepX(groupEnd[g])} y1={BY - 8} y2={BY + SLOTS * LP} stroke={DIM} strokeOpacity={0.5 * stVis * (1 - focus * (g === 0 ? 0 : 1))} strokeWidth={1.5} strokeDasharray="4 4" />);
      }
    }

    // continuous runs
    if (swap > 0.01) {
      contRuns.forEach((r, i) => {
        const len = LEN[r.k];
        const d = i < 8 ? cDrop0 : clamp((cCur - r.start + 3) / 3);
        if (d <= 0) return;
        const grown = clamp(cCur - r.start, 0, len);
        const qx = QX + r.k * QP;
        const qh = len * QK;
        const u = smooth(d);
        const x = lerp(qx, stepX(r.start), u);
        const y = lerp(QB - qh, laneY(r.slot), u);
        const w = lerp(QW, Math.max(10, grown * SPX), u);
        const h = lerp(qh, LH, u);
        board.push(<ReqBar key={`c${i}`} k={r.k} x={x} y={y} w={w} h={h} opacity={swap} />);
      });
      // the tail: slots that finished before the last request did
      const endU = s.get(scene.end322);
      for (let sl = 0; sl < SLOTS; sl++) {
        if (cCur < slotFree[sl] || slotFree[sl] >= CONT_STEPS - 0.5) continue;
        const to = Math.min(cCur, CONT_STEPS);
        if ((to - slotFree[sl]) * SPX <= 6) continue;
        board.push(
          <rect key={`ct${sl}`} x={stepX(slotFree[sl]) + 2} y={laneY(sl) + 2} width={(to - slotFree[sl]) * SPX - 4} height={LH - 4} rx={4} fill={`url(#${ID}-hatch)`} stroke={BAD} strokeOpacity={0.5} opacity={0.35 + 0.3 * endU} />,
        );
      }
      if (cCur > 0 && cCur < CONT_STEPS - 0.5)
        board.push(<rect key="ccur" x={stepX(cCur) - 1.5} y={BY - 12} width={3} height={SLOTS * LP + 12} fill={INK} opacity={0.8} />);
    }

    // end lines: 441 (static, then its ghost) and 322
    const e441 = s.get(scene.end441);
    if (e441 > 0.01) {
      board.push(
        <line key="e441" x1={stepX(STATIC_STEPS)} x2={stepX(STATIC_STEPS)} y1={BY - 30} y2={BY - 30 + (SLOTS * LP + 40) * e441} stroke={swap > 0.5 ? DIM : BAD} strokeWidth={4} strokeDasharray={swap > 0.5 ? '8 7' : undefined} />,
      );
    }
    const e322 = s.get(scene.end322);
    if (e322 > 0.01) {
      const ex = lerp(stepX(STATIC_STEPS), stepX(CONT_STEPS), smooth(e322));
      board.push(<line key="e322" x1={ex} x2={ex} y1={BY - 30} y2={BY + SLOTS * LP + 10} stroke={GOOD} strokeWidth={4} opacity={clamp(e322 * 3)} />);
    }

    // where the board sits: full size, or compact in the corner for lines 7–8
    const k = lerp(1, COMPACT.k, compact);
    const tx = lerp(0, COMPACT.x - BX * COMPACT.k, compact);
    const ty = lerp(0, COMPACT.y - (BY - 30) * COMPACT.k, compact);
    nodes.push(
      <g key="board" opacity={boardVis} transform={`translate(${tx} ${ty}) scale(${k})`}>
        {board}
      </g>,
    );
    const px = (x: number) => tx + x * k;
    const py = (y: number) => ty + y * k;

    // names on the board, at fixed size
    const names: ReactNode[] = [];
    const left = 1 - compact;
    names.push(
      <g key="slots" opacity={s.get(scene.slotsName) * left}>
        <path d={`M ${BX - 16} ${BY} h -8 V ${BY + SLOTS * LP - LP + LH} h 8`} fill="none" stroke={INK} strokeWidth={2} />
        <Label x={BX - 34} y={BY + (SLOTS * LP) / 2 - 4} size={28} anchor="end" weight={700} text="8 slots" />
        <Label x={BX - 34} y={BY + (SLOTS * LP) / 2 + 26} size={20} anchor="end" weight={500} color={DIM} text="1 step = 7 ms" />
      </g>,
    );
    names.push(
      <Label key="static" x={BX} y={BY - 40} size={30} anchor="start" weight={700} text="static batching: groups of 8" opacity={s.get(scene.staticName) * (1 - swap) * left * (1 - s.get(scene.util55)) * (1 - focus)} />,
    );
    names.push(<Label key="cont" x={BX} y={BY - 40} size={30} anchor="start" weight={700} color={GOOD} text="continuous batching" opacity={s.get(scene.contName) * left * (1 - s.get(scene.n322))} />);
    names.push(<Label key="same" x={BX + 330} y={BY - 40} size={24} anchor="start" weight={500} color={DIM} text="same 24 requests, same 8 slots" opacity={s.get(scene.same) * left} />);
    // line 3's numbers
    const n21 = s.get(scene.n21) * (1 - empty);
    if (n21 > 0.01) names.push(<Label key="n21" x={BX} y={BY - 16} size={26} anchor="start" weight={800} color={STREAM[0]} text="21 tokens" opacity={n21 * left} />);
    const n157 = s.get(scene.n157) * (1 - empty);
    if (n157 > 0.01) names.push(<Label key="n157" x={stepX(LEN[2]) - 8} y={laneY(2) + LH / 2 + 8} size={22} anchor="end" weight={800} color="#0b0f16" halo={false} text="157 tokens" opacity={n157 * left} />);
    const idleU = s.get(scene.idle) * (1 - empty);
    if (idleU > 0.01) names.push(<Label key="idle" x={stepX(89)} y={BY - 16} size={26} anchor="middle" weight={800} color={BAD} text="slot idle" opacity={idleU * left} />);
    const slw = s.get(scene.slowest) * (1 - empty);
    if (slw > 0.01)
      names.push(
        <g key="slow" opacity={slw * left}>
          <line x1={stepX(groupEnd[0])} x2={stepX(groupEnd[0])} y1={BY - 60} y2={BY + SLOTS * LP} stroke={INK} strokeWidth={3} />
          <Label x={stepX(groupEnd[0]) + 12} y={BY - 40} size={26} anchor="start" weight={700} text="the group stops here" />
        </g>,
      );
    // line 4: 55% and 441
    const u55 = s.get(scene.util55);
    if (u55 > 0.01)
      names.push(
        <g key="u55" opacity={u55 * (1 - swap) * left}>
          <Label x={BX} y={BY - 40} size={30} anchor="start" weight={700}>
            <tspan fill={INK} fontSize={44} fontWeight={800}>{`${Math.round(UTIL_S * 100 * smooth(u55))}%`}</tspan>
            <tspan fill={DIM} fontWeight={500}> of slot-time busy</tspan>
          </Label>
        </g>,
      );
    const e441n = Math.max(s.get(scene.end441) * (1 - swap), s.get(scene.n441));
    if (e441n > 0.01)
      names.push(
        <Label key="n441" x={px(stepX(STATIC_STEPS)) + (compact > 0.5 ? 6 : 0)} y={compact > 0.5 ? py(BY - 30) - 10 : py(BY - 40)} size={lerp(swap > 0.5 ? 26 : 34, 22, compact)} anchor={compact > 0.5 ? 'start' : 'end'} weight={700} color={swap > 0.5 ? DIM : INK} opacity={e441n}>
          {compact > 0.5 ? 'static 441' : swap > 0.5 ? 'static: 441 steps' : '441 steps'}
        </Label>,
      );
    const n322 = s.get(scene.n322);
    if (n322 > 0.01)
      names.push(
        <Label key="n322" x={px(stepX(CONT_STEPS)) - (compact > 0.5 ? 6 : 0)} y={compact > 0.5 ? py(BY - 30) - 10 : py(BY - 40) - 36} size={lerp(34, 22, compact)} anchor={compact > 0.5 ? 'end' : 'middle'} weight={800} color={GOOD} opacity={n322}>
          {compact > 0.5 ? 'continuous 322' : 'continuous: 322 steps'}
        </Label>,
      );
    nodes.push(<g key="names">{names}</g>);
  }

  // the queue: a bar per request, its height its length
  if (queue > 0.01 || s.get(scene.simName) > 0.01) {
    const qs: ReactNode[] = [];
    for (let k = 0; k < 24; k++) {
      const a = clamp(queue * 2 - (k / 24) * 1);
      if (a <= 0) continue;
      // gone from the queue once it has been seated
      const g = Math.floor(k / 8);
      const seatedS = swap < 0.5 ? clamp(gDrop - g) : 0;
      const run = contRuns.find((r) => r.k === k)!;
      const seatedC = swap > 0.01 ? (k < 8 ? cDrop0 : clamp((cCur - run.start + 3) / 3)) : 0;
      const back = swap > 0.01 ? clamp(swap * 2 - 1) : 1;
      if (seatedS > 0 || seatedC > 0) continue;
      const h = LEN[k] * QK;
      const pulse = s.get(scene.differ) * (1 - s.get(scene.staticName));
      qs.push(
        <g key={`q${k}`} opacity={a * back * (1 - compact)}>
          <rect x={QX + k * QP} y={QB - h} width={QW} height={h} rx={4} fill={STREAM[k]} />
          {pulse > 0.01 && (LEN[k] === 21 || LEN[k] === 157) && <rect x={QX + k * QP - 3} y={QB - h - 3} width={QW + 6} height={h + 6} rx={6} fill="none" stroke={INK} strokeWidth={2} opacity={pulse} />}
        </g>,
      );
    }
    const qName = clamp(queue * 2) * (1 - s.get(scene.staticName)) * (1 - compact);
    nodes.push(
      <g key="queue">
        {qs}
        <Label x={QX - 18} y={QB - 58} size={26} anchor="end" weight={700} text="24 requests" opacity={qName} />
        <Label x={QX - 18} y={QB - 30} size={20} anchor="end" weight={500} color={DIM} text="made-up lengths" opacity={qName} />
        <Label x={QX - 18} y={QB - 6} size={20} anchor="end" weight={500} color={DIM} text="a simulation" opacity={s.get(scene.simName) * (1 - s.get(scene.staticName)) * (1 - compact)} />
      </g>,
    );
  }

  // ───────── line 7: the result ─────────
  const p1 = s.get(scene.pair1);
  const out7 = s.get(scene.out7);
  if ((p1 > 0.01 || s.get(scene.alone7) > 0.01) && out7 < 1) {
    const base = 470;
    const H = 200;
    const p2 = s.get(scene.pair2);
    const bars: ReactNode[] = [];
    const pair = (x: number, a: number, b: number, max: number, u: number, la: string, lb: string, title: string) => {
      const ha = (a / max) * H * smooth(u);
      const hb = (b / max) * H * smooth(u);
      bars.push(
        <g key={title} opacity={clamp(u * 3)}>
          <Label x={x + 105} y={base - H - 56} size={28} weight={700} text={title} />
          <rect x={x} y={base - ha} width={90} height={ha} rx={4} fill="#7d8aa0" />
          <rect x={x + 120} y={base - hb} width={90} height={hb} rx={4} fill={GOOD} />
          <line x1={x - 14} x2={x + 224} y1={base} y2={base} stroke={DIM} strokeOpacity={0.6} strokeWidth={2} />
          <Label x={x + 45} y={base - ha - 12} size={32} weight={800} text={la} opacity={span(u, 0.6, 1)} />
          <Label x={x + 165} y={base - hb - 12} size={32} weight={800} color={GOOD} text={lb} opacity={span(u, 0.6, 1)} />
          {title === 'slots busy' && <Label x={x + 45} y={base + 30} size={22} weight={600} color={DIM} text="static" />}
          {title === 'slots busy' && <Label x={x + 165} y={base + 30} size={22} weight={600} color={GOOD} text="continuous" />}
        </g>,
      );
    };
    pair(110, UTIL_S * 100, UTIL_C * 100, 100, p1, '55%', '75%', 'slots busy');
    if (p2 > 0.01) pair(470, TPS_S, TPS_C, 1000, p2, '630', '862', 'throughput, tokens/s');
    const x137 = s.get(scene.x137);
    nodes.push(
      <g key="result" opacity={1 - out7}>
        {bars}
      </g>,
    );
    nodes.push(
      <g key="note7" opacity={s.get(scene.alone7) * (1 - out7)}>
        <Label x={990} y={462} size={22} weight={500} color={DIM} text="simulated: every step 7 ms," opacity={clamp(x137 * 2 - 1)} />
        <Label x={990} y={490} size={22} weight={500} color={DIM} text="weights only, so short contexts" />
        <g opacity={1 - clamp(x137 * 2)}>
          <Label x={990} y={360} size={88} weight={800} color={READ} text="7 ms" />
          <Label x={990} y={408} size={30} weight={600} text="every step" />
        </g>
      </g>,
    );
    if (x137 > 0.01)
      nodes.push(
        <g key="x137" opacity={clamp(x137 * 2 - 1) * (1 - out7)}>
          <Label x={990} y={380} size={120} weight={800} color={GOOD} text="1.37×" />
          <Label x={990} y={426} size={30} weight={600} text="from scheduling alone" />
        </g>,
      );
  }
  // 1.37× stays small while the trade is talked about
  const x137b = s.get(scene.x137) * out7 * (1 - s.get(scene.tradeOut));
  if (x137b > 0.01) nodes.push(<Label key="x137b" x={1180} y={110} size={44} anchor="end" weight={800} color={GOOD} text="1.37×" opacity={x137b} />);

  // ───────── line 8: the trade ─────────
  const trade = s.get(scene.trade) * (1 - s.get(scene.tradeOut));
  if (trade > 0.01) {
    const batch = smooth(s.get(scene.batch));
    const bulk = s.get(scene.bulk);
    const alone = s.get(scene.alone);
    const ly = 300;
    const lx0 = 250;
    const lx1 = 900;
    const d = 46 * (1 + 0.9 * batch);
    const off = (life * 26) % d;
    const ticks: ReactNode[] = [];
    for (let x = lx0 + off; x < lx1 - 10; x += d) ticks.push(<Token key={x} x={x} y={ly} s={18} color={STREAM[3]} />);
    const pile: ReactNode[] = [];
    const np = Math.round(8 + 48 * bulk);
    for (let i = 0; i < np; i++) {
      const c = i % 6;
      const r = Math.floor(i / 6);
      pile.push(<rect key={i} x={1058 + c * 24} y={470 - 22 - r * 24} width={20} height={20} rx={5} fill={STREAM[i % 24]} />);
    }
    nodes.push(
      <g key="trade" opacity={trade}>
        <rect x={lx0 - 30} y={ly - 22} width={lx1 - lx0 + 40} height={44} rx={22} fill="#182030" stroke={INK} strokeOpacity={alone} strokeWidth={3} />
        {ticks}
        <Label x={lx0 - 30} y={ly - 40} size={26} anchor="start" weight={700} text="one stream: one token per step" opacity={1 - clamp(alone * 2)} />
        <Label x={lx0 - 30} y={ly - 40} size={26} anchor="start" weight={700} opacity={clamp(alone * 2 - 1)}>
          latency: <tspan fontWeight={500} fill={DIM}>the wait for each token</tspan>
        </Label>
        <Label x={lx0 - 30} y={ly + 64} size={26} anchor="start" weight={600} color={BAD} text="but each step takes longer" opacity={clamp(s.get(scene.batch) * 5)} />
        {/* batch slider */}
        <line x1={lx0} x2={lx0 + 400} y1={420} y2={420} stroke={DIM} strokeWidth={4} strokeLinecap="round" />
        <circle cx={lx0 + 400 * (0.08 + 0.92 * batch)} cy={420} r={13} fill={INK} />
        <Label x={lx0 + 420} y={429} size={24} anchor="start" weight={600} color={DIM} text="batch size" />
        {pile}
        <Label x={1130} y={470 - 24 - Math.ceil(np / 6) * 24 - 50} size={30} weight={800} color={GOOD} text="throughput" opacity={s.get(scene.tput)} />
        <Label x={1130} y={470 - 24 - Math.ceil(np / 6) * 24 - 14} size={22} weight={700} color={GOOD} text="total tokens per second" />
        <Label x={1130} y={500} size={22} weight={600} color={DIM} text="bigger batch" />
        <ClockRing x={lx0 - 70} y={ly} r={22} fill={(life * 0.8) % 1} opacity={alone} />
        <Label x={lx0 - 30} y={470} size={20} anchor="start" weight={500} color={DIM} text="schematic, not measured" />
      </g>,
    );
  }

  // ───────── line 9: the other axis ─────────
  const axis = s.get(scene.axis);
  if (axis > 0.01) {
    const cellStep = 60;
    const cx = stepX(cellStep);
    const cy = laneY(0);
    const st = s.get(scene.stack);
    const run = contRuns.find((r) => r.slot === 0 && r.start <= cellStep && r.start + LEN[r.k] > cellStep)!;
    const parts: ReactNode[] = [];
    parts.push(<rect key="cell" x={cx - 2} y={cy - 2} width={14} height={LH + 4} rx={3} fill="none" stroke={INK} strokeWidth={2.5} />);
    for (let i = 0; i < 4; i++) {
      const u = smooth(clamp(st * 1.6 - i * 0.2));
      if (u <= 0) continue;
      parts.push(<Token key={`k${i}`} x={cx + 5} y={cy - 16 - i * 26 * u} s={20} color={i === 0 ? STREAM[run.k] : DRAFT} opacity={u} />);
    }
    const ah = 120 * smooth(axis);
    parts.push(<line key="ax" x1={cx - 22} x2={cx - 22} y1={cy + LH} y2={cy + LH - ah} stroke={DRAFT} strokeWidth={4} strokeLinecap="round" />);
    parts.push(<polygon key="ah" points={`${cx - 32},${cy + LH - ah + 4} ${cx - 22},${cy + LH - ah - 12} ${cx - 12},${cy + LH - ah + 4}`} fill={DRAFT} opacity={clamp(axis * 2)} />);
    nodes.push(
      <g key="axis" opacity={1}>
        {parts}
        <Label x={cx + 34} y={cy - 70} size={32} anchor="start" weight={800} color={DRAFT} text="speculative decoding" opacity={s.get(scene.spec)} />
        <Label x={cx + 34} y={cy - 36} size={24} anchor="start" weight={600} text="next: more than one token per step" opacity={st} />
      </g>,
    );
  }

  return (
    <g>
      <defs>
        <WallDefs id={ID} />
        <pattern id={`${ID}-hatch`} width={10} height={10} patternUnits="userSpaceOnUse" patternTransform={`rotate(45) translate(${(life * 6) % 10} 0)`}>
          <rect width={10} height={10} fill={BAD} opacity={0.18} />
          <rect width={4} height={10} fill={BAD} opacity={0.55} />
        </pattern>
      </defs>
      {nodes}
    </g>
  );
}

export const vizScene = () => scene;

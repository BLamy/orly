// Distributed Training, chapter 2: four devices on a ring add up their gradients chunk by chunk, exactly, then the bill.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Boxes,
  CEIL,
  CEIL_GIB,
  CEIL_LIT,
  CHUNK,
  Chunk,
  DIM,
  Device,
  GRADS,
  GRADS_LIT,
  G_GIB,
  INK,
  RIGHT,
  SOFT,
  TOKEN,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  proj,
  smooth,
  stag,
  towerBoxes,
  SLABS,
  gib,
} from './cast';
import type { View } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-distributed-training-2';

// ── the exact ring all-reduce on the example numbers ─────────────────────
const N = 4;
const G0 = [
  [3, 1, 4, 2],
  [2, 5, 1, 3],
  [1, 2, 3, 5],
  [4, 1, 2, 1],
];
const SUM = [0, 1, 2, 3].map((c) => G0.reduce((a, row) => a + row[c], 0)); // [10, 9, 10, 11]
interface Send {
  from: number;
  to: number;
  chunk: number;
  value: number;
}
/** VALS[k] = every device's chunks after k steps; SENDS[k] = what moves in step k + 1 */
const VALS: number[][][] = [G0.map((r) => [...r])];
const SENDS: Send[][] = [];
for (let k = 0; k < 2 * (N - 1); k++) {
  const prev = VALS[k];
  const next = prev.map((r) => [...r]);
  const sends: Send[] = [];
  for (let i = 0; i < N; i++) {
    const chunk = (((i - k) % N) + N) % N;
    const to = (i + 1) % N;
    const value = prev[i][chunk];
    sends.push({ from: i, to, chunk, value });
    next[to][chunk] = k < N - 1 ? prev[to][chunk] + value : value; // reduce-scatter adds, all-gather delivers
  }
  SENDS.push(sends);
  VALS.push(next);
}
VALS[2 * (N - 1)].forEach((row) => row.forEach((v, c) => {
  if (v !== SUM[c]) throw new Error('ring all-reduce did not reach the sum');
}));
if (SUM.join() !== '10,9,10,11') throw new Error('example sums drifted');

// ── the bill ─────────────────────────────────────────────────────────────
const NAIVE = (N - 1) * G_GIB; // 36.7
const RING = ((2 * (N - 1)) / N) * G_GIB; // 18.4
const RING_GB = (RING * 2 ** 30) / 1e9; // 19.7
const MS = (RING_GB / 450) * 1000; // 43.8
if (Math.round(MS) !== 44) throw new Error('ring time drifted');

// ── the stage ─────────────────────────────────────────────────────────────
const RCX = 640;
const RCY = 295;
const DEV = [
  { x: 370, y: 170 },
  { x: 910, y: 170 },
  { x: 910, y: 420 },
  { x: 370, y: 420 },
];
const RX = 382;
const RY = 177;
const PW = 300;
const PH_TALL = 200;
const PH = 124;
const CS = 56; // chunk size
const CSTEP = 66;
const chunkPos = (i: number, c: number) => ({ x: DEV[i].x + (c - 1.5) * CSTEP, y: DEV[i].y + 18 });
const goalPos = (c: number) => ({ x: RCX + (c - 1.5) * CSTEP, y: RCY - 8 });
/** the point on the ring between device i and the next */
const MID_ANGLE = [-90, 0, 90, 180];
const ringPt = (deg: number) => ({ x: RCX + RX * Math.cos((deg * Math.PI) / 180), y: RCY + RY * Math.sin((deg * Math.PI) / 180) });
const TOWER_SCALE = 1.18;
const TFOOT = 64;
const GIBS = SLABS.map((s) => gib(s.bytes));

// bars
const BAR_BASE = 440;
const BAR_PX = 9; // per GiB
const BARS = [
  { x: 620, gib: G_GIB, name: 'gradient', value: '12.24 GiB', color: GRADS },
  { x: 790, gib: NAIVE, name: 'naive', value: '36.7 GiB', color: CEIL },
  { x: 960, gib: RING, name: 'ring', value: '18.4 GiB', color: RIGHT },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const turn = tl.channel('turn', 0);
  const ring = tl.channel('ring', 0);
  const fly = tl.channel('fly', 0);
  const panels = tl.channel('panels', 0);
  const panelH = tl.channel('panelH', PH_TALL);
  const towers = tl.channel('towers', 1);
  const lbl98 = tl.channel('lbl98', 0);
  const cards = tl.channel('cards', 0);
  const strips = tl.channel('strips', 0);
  const agree = tl.channel('agree', 0);
  const chunks = tl.channel('chunks', 0);
  const example = tl.channel('example', 0);
  const goal = tl.channel('goal', 0);
  const flow = tl.channel('flow', 0);
  const flowOn = tl.channel('flowOn', 0);
  const phase1 = tl.channel('phase1', 0);
  const phase2 = tl.channel('phase2', 0);
  const step = tl.channel('step', 0);
  const stepLbl = tl.channel('stepLbl', 0);
  const own = tl.channel('own', 0);
  const grey = tl.channel('grey', 0);
  const scattered = tl.channel('scattered', 0);
  const green = tl.channel('green', 0);
  const check = tl.channel('check', 0);
  const exact = tl.channel('exact', 0);
  const shrink = tl.channel('shrink', 0);
  const bars = tl.channel('bars', [0, 0, 0]);
  const barsOut = tl.channel('barsOut', [1, 1, 1]);
  const cap2 = tl.channel('cap2', 0);
  const link = tl.channel('link', 0);
  const lanes = tl.channel('lanes', 0);
  const pour = tl.channel('pour', 0);
  const ms = tl.channel('ms', 0);
  const gbLbl = tl.channel('gbLbl', 0);
  const hide = tl.channel('hide', 0);
  const linkOut = tl.channel('linkOut', 1);
  const back = tl.channel('back', 0);

  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });
  tl.tween(flow, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: one tower becomes four devices on a ring
  tl.tween(ring, 1, { at: 0.05, dur: 1.2, ease: ease.draw });
  tl.tween(fly, 1, { at: voice.on(0, 'Four devices') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(panels, 1, { at: voice.on(0, 'Four devices'), dur: 0.7, ease: ease.enter });
  tl.tween(lbl98, 1, { at: voice.on(0, 'entire model'), dur: 0.5, ease: ease.enter });
  tl.tween(cards, 1, { at: voice.on(0, 'different slice') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(strips, 1, { at: voice.on(0, 'four different gradients'), dur: 0.8, ease: ease.enter });
  tl.tween(agree, 1, { at: voice.on(0, 'agree') - 0.05, dur: 0.5, ease: ease.pop });

  // line 1: towers away, gradients as four chunks, the goal in the middle
  const l1 = voice.at(1);
  tl.tween(towers, 0, { at: l1, dur: 0.8, ease: ease.move });
  tl.tween(lbl98, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(cards, 2, { at: l1, dur: 0.6, ease: ease.move });
  tl.tween(agree, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(panelH, PH, { at: l1 + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(chunks, 1, { at: voice.on(1, 'four chunks') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(example, 1, { at: voice.on(1, 'example numbers'), dur: 0.5, ease: ease.enter });
  tl.tween(goal, 1, { at: voice.on(1, 'chunk-wise sum'), dur: 0.7, ease: ease.pop });

  // line 2: clockwise; reduce-scatter, steps 1 and 2
  tl.tween(flowOn, 1, { at: voice.on(2, 'clockwise') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(phase1, 1, { at: voice.on(2, 'reduce and scatter'), dur: 0.5, ease: ease.enter });
  tl.tween(stepLbl, 1, { at: voice.on(2, 'passes one chunk'), dur: 0.4, ease: ease.enter });
  tl.tween(stepLbl, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(step, 1, { at: voice.on(2, 'passes one chunk'), dur: voice.on(2, 'adds it') + 0.25 - voice.on(2, 'passes one chunk'), ease: ease.linear });
  tl.tween(step, 2, { at: voice.on(2, 'Watch the numbers'), dur: 1.5, ease: ease.linear });
  // line 3: step 3, one finished chunk each
  tl.tween(step, 3, { at: voice.at(3) - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(scattered, 1, { at: voice.on(3, 'scattered'), dur: 0.5, ease: ease.enter });
  tl.tween(own, 1, { at: voice.on(3, 'owns'), dur: 0.5, ease: ease.enter });
  tl.tween(grey, 1, { at: voice.on(3, 'completed'), dur: 0.6, ease: ease.move });
  // line 4: all-gather, steps 4 and 5
  tl.tween(phase1, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(scattered, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(phase2, 1, { at: voice.on(4, 'all-gather'), dur: 0.5, ease: ease.enter });
  tl.tween(step, 4, { at: voice.on(4, 'keep passing'), dur: 1.4, ease: ease.linear });
  tl.tween(step, 5, { at: voice.on(4, 'circulate'), dur: 1.4, ease: ease.linear });
  // line 5: step 6, the same everywhere
  tl.tween(step, 6, { at: voice.at(5) - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(phase2, 0, { at: voice.on(5, 'every device'), dur: 0.4, ease: ease.move });
  tl.tween(green, 1, { at: voice.on(5, 'every device'), dur: 0.7, ease: ease.move });
  tl.tween(check, 1, { at: voice.on(5, 'check any column') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(exact, 1, { at: voice.on(5, 'simulation'), dur: 0.5, ease: ease.enter });
  tl.tween(check, 0, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.move });

  // line 6: the ring moves aside; what it ships
  const l6 = voice.at(6);
  tl.tween(shrink, 1, { at: l6, dur: 1.2, ease: ease.move });
  tl.tween(exact, 0, { at: l6, dur: 0.4, ease: ease.move });
  tl.tween(example, 0, { at: l6, dur: 0.4, ease: ease.move });
  tl.tween(flowOn, 0.5, { at: l6, dur: 0.6, ease: ease.move });
  tl.tween(bars, [1, 0, 0], { at: l6 + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(bars, [1, 1, 0], { at: voice.on(6, 'thirty seven'), dur: 0.9, ease: ease.move });
  tl.tween(bars, [1, 1, 1], { at: voice.on(6, 'eighteen'), dur: 0.9, ease: ease.move });
  tl.tween(cap2, 1, { at: voice.on(6, 'never more than two'), dur: 0.8, ease: ease.draw });

  // line 7: the link and its time
  const l7 = voice.at(7);
  tl.tween(barsOut, [0, 0, 1], { at: l7 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(cap2, 0, { at: l7 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(link, 1, { at: voice.on(7, 'nine hundred'), dur: 0.8, ease: ease.move });
  tl.tween(lanes, 1, { at: voice.on(7, 'four fifty') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(gbLbl, 1, { at: voice.on(7, 'each way'), dur: 0.5, ease: ease.enter });
  tl.tween(pour, 1, { at: voice.on(7, 'about forty four'), dur: 1.6, ease: ease.linear });
  tl.tween(ms, 1, { at: voice.on(7, 'forty four'), dur: 0.5, ease: ease.pop });
  tl.tween(linkOut, 0, { at: voice.on(7, 'It can hide'), dur: 0.6, ease: ease.move });
  tl.tween(hide, 1, { at: voice.on(7, 'It can hide') + 0.2, dur: voice.on(7, 'sending starts') - voice.on(7, 'It can hide') + 1.2, ease: ease.linear });

  // line 8: the ring returns with four full towers
  const l8 = voice.at(8);
  tl.tween(ms, 0, { at: l8 + 1.2, dur: 0.5, ease: ease.move });
  tl.tween(hide, 2, { at: l8 + 1.2, dur: 0.5, ease: ease.move });
  tl.tween(shrink, 0, { at: l8 + 1.4, dur: 1.3, ease: ease.move });
  tl.tween(flowOn, 0.35, { at: l8 + 1.4, dur: 0.6, ease: ease.move });
  tl.tween(chunks, 2, { at: l8 + 1.4, dur: 0.6, ease: ease.move });
  tl.tween(goal, 0, { at: l8 + 1.4, dur: 0.5, ease: ease.move });
  tl.tween(green, 0, { at: l8 + 1.4, dur: 0.5, ease: ease.move });
  tl.tween(panelH, PH_TALL, { at: voice.on(8, 'every device') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(towers, 1, { at: voice.on(8, 'every device'), dur: 1.0, ease: ease.move });
  tl.tween(lbl98, 1, { at: voice.on(8, 'ninety eight') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(back, 1, { at: voice.on(8, 'splits the work'), dur: 0.6, ease: ease.enter });

  return {
    tl, turn, ring, fly, panels, panelH, towers, lbl98, cards, strips, agree, chunks, example, goal, flow, flowOn, phase1,
    phase2, step, stepLbl, own, grey, scattered, green, check, exact, shrink, bars, barsOut, cap2, link, lanes, pour, ms, gbLbl,
    hide, linkOut, back,
  };
}
const scene = buildScene();

// ── drawing ───────────────────────────────────────────────────────────────

function ringPath(): string {
  return `M ${RCX - RX} ${RCY} A ${RX} ${RY} 0 1 1 ${RCX + RX} ${RCY} A ${RX} ${RY} 0 1 1 ${RCX - RX} ${RCY}`;
}

/** The path a packet takes from device `from` to the next one, clockwise: over the top, down the right side,
 *  under the bottom, up the left side, always outside the rows of chunks. */
function packetAt(from: number, a: { x: number; y: number }, b: { x: number; y: number }, u: number) {
  const off = [
    { x: 0, y: -96 },
    { x: 70, y: 0 },
    { x: 0, y: 96 },
    { x: -70, y: 0 },
  ][from];
  const p1 = { x: a.x + off.x, y: a.y + off.y };
  const p2 = { x: b.x + off.x, y: b.y + off.y };
  const v = 1 - u;
  const w0 = v * v * v;
  const w1 = 3 * v * v * u;
  const w2 = 3 * v * u * u;
  const w3 = u * u * u;
  return { x: w0 * a.x + w1 * p1.x + w2 * p2.x + w3 * b.x, y: w0 * a.y + w1 * p1.y + w2 * p2.y + w3 * b.y };
}

function SmallTower({ x, y, theta, k, ceil, cut }: { x: number; y: number; theta: number; k: number; ceil: number; cut: number }) {
  if (k <= 0.01) return null;
  const v: View = { cx: x, baseY: y, theta };
  const boxes = towerBoxes({ scale: TOWER_SCALE * k, gibs: GIBS, w: TFOOT * k, d: TFOOT * k, bands: false });
  const out = cut > 0.001
    ? boxes.flatMap((b) => [
        { ...b, w: b.w / 2, x: -b.w / 4 - 5 * cut },
        { ...b, w: b.w / 2, x: b.w / 4 + 5 * cut },
      ])
    : boxes;
  const ch = CEIL_GIB * TOWER_SCALE * k;
  const w = 46 * k;
  const pl = [proj(v, -w, ch, -w), proj(v, w, ch, -w), proj(v, w, ch, w), proj(v, -w, ch, w)].map((p) => p.join(',')).join(' ');
  const total = GIBS.reduce((a, b) => a + b, 0) * TOWER_SCALE * k;
  return (
    <g>
      <Boxes v={v} boxes={out.map((b) => ({ ...b, y0: b.y0, h: b.y0 + b.h > ch && ceil > 0 ? b.h : b.h }))} />
      {ceil > 0.01 && (
        <g opacity={ceil}>
          <polygon points={pl} fill={CEIL} fillOpacity={0.22} stroke={CEIL_LIT} strokeWidth={2} strokeDasharray="6 5" />
          {/* the part above the ceiling, drawn again on top so it pokes through */}
          <Boxes
            v={v}
            boxes={out
              .filter((b) => b.y0 + b.h > ch)
              .map((b) => {
                const y0 = Math.max(b.y0, ch);
                return { ...b, y0, h: b.y0 + b.h - y0, edge: CEIL_LIT };
              })}
          />
        </g>
      )}
      {total > 0 && null}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const turn = s.get(scene.turn);
  const theta = 0.56 + 0.12 * Math.sin(turn * Math.PI * 2 * 2);
  const ringU = s.get(scene.ring);
  const fly = s.get(scene.fly);
  const panelsU = s.get(scene.panels);
  const panelH = s.get(scene.panelH);
  const towersU = s.get(scene.towers);
  const lbl98 = s.get(scene.lbl98);
  const cards = s.get(scene.cards);
  const strips = s.get(scene.strips);
  const chunksU = s.get(scene.chunks);
  const goalU = s.get(scene.goal);
  const flow = s.get(scene.flow);
  const flowOn = s.get(scene.flowOn);
  const step = s.get(scene.step);
  const own = s.get(scene.own);
  const grey = s.get(scene.grey);
  const green = s.get(scene.green);
  const check = s.get(scene.check);
  const shrink = smooth(s.get(scene.shrink));
  const bars = s.get(scene.bars);
  const barsOut = s.get(scene.barsOut);
  const cap2 = s.get(scene.cap2);
  const link = s.get(scene.link);
  const lanes = s.get(scene.lanes);
  const pour = s.get(scene.pour);
  const msU = s.get(scene.ms);
  const gbLbl = s.get(scene.gbLbl);
  const hide = s.get(scene.hide);
  const linkOut = s.get(scene.linkOut);

  // step state
  const k = Math.min(6, Math.floor(step + 1e-6));
  const frac = step - k;
  const inFlight = frac > 0.001 && k < 6;
  const landed = inFlight && frac >= 0.8;
  const vals = VALS[landed ? k + 1 : k];
  const landPulse = inFlight ? bump((frac - 0.8) / 0.2) : 0;
  const stepShown = inFlight ? k + 1 : k;

  // the ring group moves aside in lines 6 and 7
  const gx = lerp(RCX, 232, shrink);
  const gk = lerp(1, 0.45, shrink);
  const numbersOn = 1 - clamp01(shrink * 3);
  const chunkFade = chunksU <= 1 ? 1 : 1 - clamp01(chunksU - 1);

  const devLabel = 1 - clamp01(shrink * 3);

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#2b5f9e" stopOpacity={0.3} />
          <stop offset="100%" stopColor="#2b5f9e" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g transform={`translate(${gx},${RCY}) scale(${gk}) translate(${-RCX},${-RCY})`}>
        <ellipse cx={RCX} cy={RCY} rx={RX + 120} ry={RY + 110} fill={`url(#${ID}-glow)`} opacity={ringU} />
        {/* the ring */}
        <path
          d={ringPath()}
          fill="none"
          stroke="#5b7fb0"
          strokeOpacity={0.55}
          strokeWidth={6}
          pathLength={1}
          strokeDasharray={`${ringU} 1`}
        />
        <path d={ringPath()} fill="none" stroke="#9cc3f0" strokeOpacity={0.18 * ringU} strokeWidth={18} />
        {Array.from({ length: 9 }, (_, i) => {
          const p = ringPt(flow * 360 * 6 - i * 2.2);
          return <circle key={i} cx={p.x} cy={p.y} r={9 - i * 0.8} fill="#cfe4ff" opacity={ringU * 0.32 * (1 - i / 9) * (1 - flowOn)} />;
        })}
        {/* traffic flowing clockwise */}
        {flowOn > 0.01 &&
          Array.from({ length: 28 }, (_, i) => {
            const a = ((i / 28 + flow * 30) % 1) * 360;
            const p = ringPt(a);
            return <circle key={i} cx={p.x} cy={p.y} r={3.2} fill={TOKEN} opacity={flowOn * 0.7} />;
          })}
        {flowOn > 0.01 &&
          MID_ANGLE.map((a, i) => {
            const p = ringPt(a);
            const q = ringPt(a + 2);
            return (
              <polygon
                key={i}
                points="-13,-9 9,0 -13,9"
                transform={`translate(${p.x},${p.y}) rotate(${(Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI})`}
                fill={INK}
                opacity={Math.min(1, flowOn * 1.4) * devLabel}
              />
            );
          })}

        {/* one tower in the middle, flying out to the four devices */}
        {fly < 1 && (
          <SmallTower x={RCX} y={RCY + 70} theta={theta} k={1.25 * ringU} ceil={0} cut={0} />
        )}

        {DEV.map((d, i) => {
          const h = panelH;
          return (
            <g key={i}>
              <Device x={d.x} y={d.y} w={PW} h={h} opacity={panelsU} stroke={green > 0.01 ? mix('#3a4660', RIGHT, green) : '#3a4660'} />
              <Txt x={d.x - PW / 2 + 18} y={d.y - h / 2 + 32} size={24} color={SOFT} opacity={panelsU * devLabel}>
                {`device ${i}`}
              </Txt>
            </g>
          );
        })}

        {/* towers on the devices */}
        {fly > 0 &&
          DEV.map((d, i) => {
            const x = lerp(RCX, d.x - 80, smooth(fly));
            const y = lerp(RCY + 70, d.y + 74, smooth(fly));
            return <SmallTower key={i} x={x} y={y} theta={theta} k={lerp(1.25, 1, smooth(fly)) * towersU} ceil={0} cut={0} />;
          })}
        {DEV.map((d, i) => (
          <Txt key={i} x={d.x + 2} y={d.y + 8} size={38} weight={800} color={INK} opacity={lbl98 * towersU} family={mono}>
            98 GiB
          </Txt>
        ))}

        {/* example cards: a different slice of the batch flies to each device */}
        {cards > 0.01 &&
          cards < 2 &&
          DEV.map((d, i) => {
            const u = stag(Math.min(cards, 1), i, 4, 2);
            const out = clamp01(cards - 1);
            const tx = d.x + (d.x < RCX ? -PW / 2 - 60 : PW / 2 + 14);
            const ty = d.y - 30;
            const x = lerp(RCX - 20, tx, smooth(u));
            const y = lerp(RCY - 20, ty, smooth(u));
            return (
              <g key={i} opacity={(u > 0 ? 1 : 0) * (1 - out)}>
                {[0, 1, 2].map((c) => (
                  <rect key={c} x={x + c * 6} y={y - c * 6} width={44} height={34} rx={5} fill={mix('#e9eef6', CHUNK[(i + 1) % 4], 0.4)} stroke="#0a0e1a" strokeWidth={1.5} />
                ))}
              </g>
            );
          })}
        <Txt x={RCX} y={RCY + 6} size={26} anchor="middle" color={SOFT} opacity={cards > 0 && cards < 1.2 ? clamp01(cards * 2) * (1 - clamp01((cards - 1) * 5)) * (1 - s.get(scene.agree)) : 0}>
          a different slice each
        </Txt>

        {/* gradient strips, then four chunks per device; each device's numbers are one row */}
        {strips > 0.01 &&
          DEV.map((d, i) => {
            const u = smooth(Math.min(chunksU, 1));
            const cells = [0, 1, 2, 3].map((c) => {
              const sx = d.x + 14 + c * 34;
              const sy = d.y + 44;
              const target = chunkPos(i, c);
              const v = vals[i][c];
              const done = k >= 3 && v === SUM[c];
              const ownsNow = k >= 3 && c === (i + 1) % N;
              const receiving = landed && SENDS[k].some((q) => q.to === i && q.chunk === c);
              return {
                c,
                v,
                x: lerp(sx + 15, target.x, u),
                y: lerp(sy, target.y, u),
                sz: lerp(30, CS, u),
                ring: green > 0.01 ? green : Math.max(ownsNow ? own : 0, done && k > 3 ? 1 : 0),
                fade: done ? 0 : grey,
                pulse: receiving ? landPulse : 0,
                shadeU: (G0[i][c] - 1) / 4,
              };
            });
            if (u < 0.02)
              return (
                <g key={i} opacity={strips}>
                  {cells.map((q) => (
                    <rect key={q.c} x={q.x - 15} y={q.y - 12} width={30} height={24} rx={4} fill={mix('#8a4a12', GRADS_LIT, q.shadeU)} />
                  ))}
                </g>
              );
            const numOp = clamp01(u * 2 - 1) * numbersOn * chunkFade;
            return (
              <g key={i}>
                {cells.map((q) => (
                  <Chunk
                    key={q.c}
                    x={q.x}
                    y={q.y}
                    s={q.sz}
                    value=""
                    color={mix(GRADS, CHUNK[q.c], u)}
                    opacity={chunkFade}
                    ring={q.ring}
                    ringColor={green > 0.01 ? RIGHT : '#ffffff'}
                    pulse={q.pulse}
                    fade={q.fade}
                  />
                ))}
                {numOp > 0.01 && (
                  <text
                    y={cells[0].y + CS * 0.19}
                    fontSize={30}
                    fontWeight={800}
                    fontFamily={mono}
                    textAnchor="middle"
                    opacity={numOp}
                    stroke="rgba(0,0,0,0.35)"
                    strokeWidth={2}
                    paintOrder="stroke"
                  >
                    {cells.map((q) => (
                      <tspan key={q.c} x={q.x} fill={q.fade > 0.5 ? '#9aa4b4' : '#ffffff'}>
                        {q.v}
                      </tspan>
                    ))}
                  </text>
                )}
              </g>
            );
          })}
        <Txt x={DEV[0].x + 80} y={DEV[0].y + 86} size={22} anchor="middle" color={GRADS_LIT} opacity={strips * (1 - smooth(Math.min(chunksU, 1)))}>
          gradient
        </Txt>
        {/* the packets */}
        {inFlight &&
          SENDS[k].map((q, j) => {
            const u = smooth(Math.min(1, frac / 0.8));
            const a = chunkPos(q.from, q.chunk);
            const b = chunkPos(q.to, q.chunk);
            const p = packetAt(q.from, a, b, u);
            const op = frac < 0.8 ? 1 : 1 - (frac - 0.8) / 0.2;
            const gather = k >= 3;
            return (
              <g key={j} opacity={op}>
                <Chunk x={p.x} y={p.y} s={CS} value={q.value} color={CHUNK[q.chunk]} ring={gather ? 1 : 0} ringColor="#ffffff" />
                {!gather && u > 0.6 && (
                  <Txt x={p.x + 32} y={p.y - 26} size={30} weight={800} color={INK}>
                    +
                  </Txt>
                )}
              </g>
            );
          })}

        {/* the goal in the middle */}
        {goalU > 0.01 && (
          <g opacity={Math.min(1, goalU) * numbersOn}>
            {SUM.map((v, c) => (
              <Chunk
                key={c}
                x={goalPos(c).x}
                y={goalPos(c).y}
                s={CS}
                value=""
                color={CHUNK[c]}
                ring={check > 0.01 && c === 2 ? check : green * 0.9}
                ringColor={check > 0.01 && c === 2 ? '#ffffff' : RIGHT}
              />
            ))}
            <text y={goalPos(0).y + CS * 0.19} fontSize={30} fontWeight={800} fontFamily={mono} textAnchor="middle" fill="#ffffff">
              {SUM.map((v, c) => (
                <tspan key={c} x={goalPos(c).x}>
                  {v}
                </tspan>
              ))}
            </text>
            <Txt x={goalPos(0).x - 46} y={goalPos(0).y + 9} size={26} anchor="end" color={SOFT} opacity={1 - green}>
              goal: the sum
            </Txt>
            <Txt x={goalPos(0).x - 46} y={goalPos(0).y + 9} size={26} anchor="end" color={RIGHT} opacity={green}>
              same on all four
            </Txt>
          </g>
        )}
        {/* check a column: spokes from chunk 2 on every device to the goal */}
        {check > 0.01 &&
          DEV.map((_, i) => {
            const a = chunkPos(i, 2);
            const b = goalPos(2);
            const e = { x: lerp(a.x, b.x, check), y: lerp(a.y, b.y, check) };
            return <line key={i} x1={a.x} y1={a.y} x2={e.x} y2={e.y} stroke="#ffffff" strokeWidth={2.5} strokeDasharray="6 6" opacity={0.85} />;
          })}

        {/* step counter and phase */}
        <Txt x={RCX} y={RCY + 56} size={28} weight={700} anchor="middle" color={INK} opacity={s.get(scene.stepLbl)}>
          {`step ${stepShown} of 6`}
        </Txt>
        <Txt x={RCX} y={RCY - 233} size={28} anchor="middle" color={SOFT} opacity={s.get(scene.phase1) * (1 - s.get(scene.scattered))}>
          reduce-scatter: add on arrival
        </Txt>
        <Txt x={RCX} y={RCY - 233} size={28} anchor="middle" color={INK} opacity={s.get(scene.scattered)}>
          one finished sum per device
        </Txt>
        <Txt x={RCX} y={RCY - 233} size={28} anchor="middle" color={SOFT} opacity={s.get(scene.phase2)}>
          all-gather: no adding, just delivery
        </Txt>
        <Txt x={RCX} y={RCY - 233} size={28} anchor="middle" color={SOFT} opacity={s.get(scene.exact) * numbersOn}>
          worked out exactly
        </Txt>

        {/* must agree */}
        <Txt x={RCX} y={RCY + 24} size={64} weight={800} anchor="middle" color={INK} opacity={s.get(scene.agree)}>
          ?
        </Txt>
        <Txt x={RCX + 40} y={RCY + 8} size={28} color={SOFT} opacity={s.get(scene.agree)}>
          must agree
        </Txt>
        <Txt x={RCX} y={RCY + 6} size={30} weight={700} anchor="middle" color={INK} opacity={s.get(scene.back)}>
          splits the work, not the model
        </Txt>
      </g>

      <Txt x={48} y={62} size={22} color={DIM} opacity={s.get(scene.example)}>
        an example: made-up numbers
      </Txt>

      {/* line 6: what the ring ships */}
      {bars.map((u, i) => {
        const b = BARS[i];
        const op = clamp01(u * 3) * barsOut[i] * (i === 2 ? linkOut : 1);
        if (op <= 0.01) return null;
        // in line 7 the ring bar moves next to the link and is poured into it
        const move = i === 2 ? smooth(link) : 0;
        const x = lerp(b.x, 560, move);
        const hFull = b.gib * BAR_PX * smooth(u);
        const h = hFull * (1 - pour);
        const blocks = Math.floor(b.gib / G_GIB + 1e-6);
        return (
          <g key={i} opacity={op}>
            {h > 2 && <rect x={x - 46} y={BAR_BASE - h} width={92} height={h} rx={6} fill={b.color} fillOpacity={0.88} />}
            {i > 0 &&
              Array.from({ length: blocks }, (_, j) => (j + 1) * G_GIB * BAR_PX).map((yy, j) =>
                yy < h - 2 ? <line key={j} x1={x - 46} x2={x + 46} y1={BAR_BASE - yy} y2={BAR_BASE - yy} stroke="#0a0e1a" strokeWidth={3} /> : null,
              )}
            <Txt x={x} y={BAR_BASE - hFull - 16 - (i === 2 ? 38 * gbLbl : 0)} size={30} weight={800} anchor="middle" color={INK} opacity={clamp01(u * 2 - 1) * (1 - pour)}>
              {b.value}
            </Txt>
            {i === 2 && (
              <Txt x={x} y={BAR_BASE - hFull - 16} size={30} weight={800} anchor="middle" color={RIGHT} opacity={gbLbl * (1 - pour)}>
                = 19.7 GB
              </Txt>
            )}
            <Txt x={x} y={BAR_BASE + 34} size={28} anchor="middle" color={SOFT} opacity={1 - pour}>
              {b.name}
            </Txt>
            {i > 0 && hFull > 60 && (
              <Txt x={x} y={BAR_BASE - hFull / 2 + 10} size={28} weight={800} anchor="middle" color="#0a0e1a" opacity={clamp01(u * 2 - 1) * (1 - pour) * (1 - move)}>
                {i === 1 ? '3 ×' : '1.5 ×'}
              </Txt>
            )}
          </g>
        );
      })}
      {cap2 > 0.01 && (
        <g opacity={Math.min(1, cap2 * 2)}>
          <line x1={540} x2={lerp(540, 1030, cap2)} y1={BAR_BASE - 2 * G_GIB * BAR_PX} y2={BAR_BASE - 2 * G_GIB * BAR_PX} stroke={INK} strokeWidth={2.5} strokeDasharray="10 7" />
          <Txt x={1046} y={BAR_BASE - 2 * G_GIB * BAR_PX - 6} size={28} weight={700} color={INK}>
            2 ×
          </Txt>
          <Txt x={1046} y={BAR_BASE - 2 * G_GIB * BAR_PX + 26} size={22} color={SOFT}>
            the ring stays under
          </Txt>
        </g>
      )}

      {/* line 7: the link */}
      {link > 0.01 && linkOut > 0.01 && (
        <g opacity={Math.min(1, link * 2) * linkOut}>
          <Txt x={900} y={150} size={44} weight={800} anchor="middle" color={INK} family={mono}>
            900 GB/s
          </Txt>
          <Txt x={900} y={182} size={22} anchor="middle" color={DIM} opacity={1 - lanes}>
            both ways together
          </Txt>
          <rect x={640} y={200} width={520 * smooth(link)} height={84} rx={42} fill="#16202f" stroke="#5b7fb0" strokeWidth={2.5} />
          <line x1={668} x2={640 + 520 * smooth(link) - 28} y1={242} y2={242} stroke="#5b7fb0" strokeWidth={2} strokeDasharray="8 6" opacity={lanes} />
          <Txt x={900} y={232} size={24} weight={700} anchor="middle" color={INK} opacity={lanes}>
            450 GB/s →
          </Txt>
          <Txt x={900} y={272} size={24} weight={700} anchor="middle" color={SOFT} opacity={lanes}>
            ← 450 GB/s
          </Txt>
          {/* the 19.7 GB poured through the one-way lane */}
          {pour > 0 &&
            Array.from({ length: 16 }, (_, i) => {
              const u = pour * 1.6 - i * 0.04;
              if (u <= 0 || u >= 1) return null;
              const x = 660 + (1120 - 660) * u;
              return <rect key={i} x={x - 9} y={212} width={18} height={20} rx={4} fill={RIGHT} opacity={0.9} />;
            })}
          <Txt x={900} y={340} size={28} anchor="middle" color={SOFT} family={mono} opacity={msU}>
            19.7 GB ÷ 450 GB/s
          </Txt>
        </g>
      )}
      {(() => {
        const out = clamp01(hide - 1);
        const up = smooth(1 - linkOut);
        return (
          <g opacity={msU * (1 - out)}>
            <Txt x={lerp(900, 1060, up)} y={lerp(436, 150, up)} size={lerp(100, 64, up)} weight={800} anchor="middle" color={INK} family={mono}>
              44 ms
            </Txt>
            <Txt x={lerp(900, 1060, up)} y={lerp(474, 186, up)} size={24} anchor="middle" color={SOFT}>
              a step
            </Txt>
          </g>
        );
      })()}

      {/* the overlap: sending starts during the backward pass */}
      {hide > 0.01 && hide < 2 && (
        <g opacity={Math.min(1, hide * 4) * (1 - clamp01(hide - 1))}>
          <rect x={560} y={270} width={560 * clamp01(hide * 1.4)} height={52} rx={10} fill="#5b7fb0" opacity={0.85} />
          <Txt x={576} y={305} size={26} weight={700} color={INK}>
            backward pass
          </Txt>
          {Array.from({ length: 8 }, (_, i) => {
            // pieces of gradient leave as each finishes, in the middle of the backward pass
            const at = 0.42 + i * 0.07;
            const u = clamp01((hide - at) * 4);
            if (u <= 0) return null;
            const x0 = 560 + 560 * Math.min(1, at * 1.4) - 16;
            return <rect key={i} x={x0} y={lerp(300, 344, u)} width={22} height={22} rx={4} fill={GRADS} opacity={0.95} />;
          })}
          {(() => {
            const start = 560 + 560 * 0.42 * 1.4 - 16;
            const w = Math.max(0, (hide - 0.42) * 560);
            return (
              <>
                <rect x={start} y={344} width={Math.min(w, 1180 - start)} height={36} rx={8} fill={RIGHT} opacity={0.85} />
                <Txt x={start - 14} y={372} size={26} weight={700} anchor="end" color={RIGHT} opacity={clamp01((hide - 0.45) * 5)}>
                  sending
                </Txt>
              </>
            );
          })()}
          <Txt x={560} y={420} size={22} color={DIM}>
            a sketch, not to scale
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

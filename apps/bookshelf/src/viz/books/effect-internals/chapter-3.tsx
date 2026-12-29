// Effect Internals, chapter 3: one thread lane with one running slot. Fibers take turns in it, a budget meter counts
// to 2048, yielded work waits in priority buckets, parked fibers wait outside, and runSync flushes the queue at once.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import { CastDefs, Cues, DIM, INK, LANE, MONO, T, UI, base, bright, clamp, lerp, mix, smooth, wave } from './cast';
import type { Tone } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'effect-internals-3';

// ── layout
const LANE_Y = 290;
const LANE_X0 = 60;
const LANE_X1 = 1220;
const SLOT = { x: 505, y: 218, w: 270, h: 144 };
const SX = SLOT.x + SLOT.w / 2;
const CHIP_Y = 262; // a running fiber's chip, in the slot
const CARD_Y = 324; // its instructions, flowing through the slot
const STEP = 60; // spacing of the instruction cards
const BUDGET = 2048;

// the queue sits above the lane
const BQ = [
  { x: 70, w: 708, label: 'priority 0' },
  { x: 800, w: 200, label: 'priority 1' },
  { x: 1020, w: 190, label: 'priority 2' },
];
const BY = 74;
const BH = 88;
const CW = 220;
const CH = 60;
const b0 = (j: number): [number, number] => [BQ[0].x + 12 + CW / 2 + j * (CW + 12), BY + BH / 2];
const b1 = (j: number): [number, number] => [BQ[1].x + 52 + j * 96, BY + BH / 2];
const b2 = (j: number): [number, number] => [BQ[2].x + 52 + j * 96, BY + BH / 2];
// the budget meter sits below it
const MY = 470;
// notes, bottom left
const NX = 70;
const PARK: [number, number] = [890, 456];
const CLOUD: [number, number] = [1146, 458];
const RUN: [number, number] = [SX, CHIP_Y];

const rand = mulberry32(303);
const SWARM = Array.from({ length: 34 }, (_, i) => {
  const a = -1.2 + (i / 33) * 2.4 + (rand() - 0.5) * 0.12;
  const r = 230 + rand() * 260;
  return { a, r, d: rand() * 0.5 };
});

type XY = [number, number];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const after = (l: number, w: string) => voice.after(l, w);
  const D = voice.duration;
  const pos = (name: string, init: XY): ChannelRef<XY> => tl.channel<XY>(name, init);
  const go = (ch: ChannelRef<XY>, to: XY, at: number, dur = 0.8) => tl.tween(ch, to, { at, dur, ease: ease.move });

  c.to('life', D, 0, D, ease.linear);

  // the fibers' chips
  const f1 = pos('f1', [640, LANE_Y]);
  const f2 = pos('f2', [440, LANE_Y - 84]);
  const f3 = pos('f3', [440, LANE_Y + 84]);
  c.set('f1o', 1, 0);
  c.to('machine', 0, 0.1, 1.0, ease.move); // chapter two's machine shrinks into fiber 1
  c.set('machine', 1, 0);
  go(f1, [250, LANE_Y], 0.1, 1.0);
  c.in('f2o', on(0, 'many'), 0.5);
  c.in('f3o', on(0, 'many') + 0.15, 0.5);
  c.in('swarm', on(0, 'fibers'), 1.0, ease.enter);
  c.in('manyLbl', on(0, 'many'), 0.5);
  c.in('lane', on(0, 'owns'), 1.2, ease.draw);
  c.in('laneLbl', on(0, 'one thread'), 0.6);
  c.out('swarm', on(0, 'share') - 0.2, 0.8);
  c.out('manyLbl', on(0, 'share'), 0.5);
  go(f1, [425, LANE_Y], on(0, 'share'), 0.9);
  go(f2, [275, LANE_Y], on(0, 'share') + 0.1, 0.9);
  go(f3, [125, LANE_Y], on(0, 'share') + 0.2, 0.9);
  c.in('exLbl', on(0, 'share'), 0.6);

  // ── line 1: fiber 1 takes the lane; every instruction ticks
  const l1 = voice.at(1);
  c.out('laneLbl', l1, 0.5);
  go(f1, RUN, l1, 0.9);
  c.in('queue0', l1 + 0.2, 0.5);
  go(f2, b0(0), l1 + 0.2, 0.9);
  go(f3, b0(1), l1 + 0.35, 0.9);
  c.in('contract', on(1, 'run all'), 0.6);
  c.in('counter', on(1, 'every single') - 0.1, 0.5);
  c.in('stream', on(1, 'every single') - 0.1, 0.5);
  c.in('tickLbl', on(1, 'every single'), 0.6);
  const ops1 = tl.channel('ops1', 0);
  const accelAt = voice.at(2);
  tl.tween(ops1, 11, { at: on(1, 'every single'), dur: accelAt - on(1, 'every single'), ease: ease.linear });
  c.in('tickPulse', on(1, 'ticks'), 0.3);
  c.out('tickPulse', on(1, 'ticks') + 0.4, 0.6);

  // ── line 2: 2048
  tl.tween(ops1, BUDGET, { at: accelAt, dur: on(2, 'eight') + 0.25 - accelAt, ease: (u: number) => u * u * u });
  c.in('blur', accelAt + 0.2, 0.4);
  c.out('blur', on(2, 'eight') + 0.25, 0.3);
  c.in('budget', on(2, 'default'), 0.5);
  c.out('contract', on(2, 'scheduler'), 0.5);
  c.out('tickLbl', on(2, 'scheduler'), 0.5);
  c.in('ask', on(2, 'yes'), 0.5);
  c.in('askPulse', on(2, 'should'), 0.3);
  c.out('askPulse', on(2, 'should') + 0.4, 0.6);

  // ── line 3: wrap the next instruction in a yield; the rest becomes one task
  c.in('finish', on(3, 'freeze'), 0.8, ease.move);
  c.in('yieldWrap', on(3, 'wraps'), 0.7, ease.pop);
  c.out('ask', on(3, 'wraps'), 0.5);
  c.in('collapse', on(3, 'entire'), 1.2, ease.move);
  c.in('oneTask', on(3, 'entire'), 0.6);
  go(f1, [SLOT.x - 70, LANE_Y + 8], on(3, 'entire'), 1.2);
  go(f1, b0(2), on(3, 'queue') - 0.3, 0.9);
  c.out('counter', on(3, 'queue'), 0.5);
  c.out('budget', on(3, 'queue'), 0.5);
  c.out('stream', on(3, 'queue'), 0.3);

  // ── line 4: priority buckets
  const l4 = voice.at(4);
  c.out('oneTask', l4 + 0.6, 0.5);
  c.in('buckets', on(4, 'row'), 0.8, ease.move);
  c.in('bLabels', on(4, 'priority'), 0.5);
  c.in('exPrio', on(4, 'buckets'), 0.5);
  c.in('lower', on(4, 'Lower'), 0.8, ease.draw);
  c.in('fifo', on(4, 'inside'), 0.6);
  c.in('fifoArrow', on(4, 'first in'), 0.8, ease.draw);

  // ── line 5: one tick later, a different fiber takes the lane
  const l5 = voice.at(5);
  c.in('sweep', on(5, 'tick'), 1.3, ease.linear);
  c.in('tickGloss', on(5, 'tick'), 0.6);
  c.out('fifo', l5 + 1.5, 0.5);
  c.out('fifoArrow', l5 + 1.5, 0.5);
  go(f2, [b0(0)[0], BY + BH + 40], on(5, 'drains'), 0.7);
  go(f3, b0(0), on(5, 'buckets'), 0.8);
  go(f1, b0(1), on(5, 'buckets') + 0.15, 0.8);
  go(f2, RUN, on(5, 'different'), 0.9);
  c.in('counter', on(5, 'different') + 0.4, 0.5);
  c.in('stream', on(5, 'different') + 0.4, 0.5);
  c.in('budget', on(5, 'different') + 0.4, 0.5);
  const ops2 = tl.channel('ops2', 0);
  tl.tween(ops2, 6, { at: on(5, 'different') + 0.5, dur: voice.at(6) + 3.4 - on(5, 'different') - 0.5, ease: ease.linear });

  // ── line 6: budget, yield, queue, tick; one long step
  const l6 = voice.at(6);
  c.out('tickGloss', l6 - 0.4, 0.4);
  c.out('lower', l6, 0.5);
  c.in('w0', on(6, 'Budget'), 0.4);
  c.in('w1', on(6, 'yield'), 0.4);
  c.in('w2', on(6, 'queue'), 0.4);
  c.in('w3', on(6, 'tick'), 0.4);
  c.in('sweep2', on(6, 'tick'), 1.0, ease.linear);
  tl.tween(ops2, BUDGET, { at: on(6, 'fiber yields') - 0.3, dur: on(6, 'budget#2') + 0.2 - on(6, 'fiber yields') + 0.3, ease: (u: number) => u * u * u });
  c.in('blur2', on(6, 'fiber yields'), 0.3);
  c.out('blur2', on(6, 'budget#2') + 0.2, 0.3);
  const swap = on(6, 'budget#2') + 0.35;
  c.out('stream', swap, 0.25);
  go(f2, b0(2), swap, 0.9);
  go(f1, b0(1), swap + 0.1, 0.8);
  go(f3, RUN, swap + 0.1, 0.9);
  go(f1, b0(0), swap + 0.5, 0.8);
  c.in('stream', swap + 0.9, 0.3);
  const ops3 = tl.channel('ops3', 0);
  tl.tween(ops3, 1, { at: swap + 0.9, dur: on(6, 'One long') - swap - 0.9, ease: ease.linear });
  c.in('fair', on(6, 'fairness'), 0.6);
  c.in('long', on(6, 'One long'), 0.8, ease.pop);
  for (const k of ['w0', 'w1', 'w2', 'w3']) c.out(k, on(6, 'One long'), 0.5);
  c.out('fair', on(6, 'yield now') - 0.4, 0.4);
  c.out('stream', on(6, 'One long'), 0.3);
  c.in('waiting', on(6, 'never'), 0.6);
  c.in('slice', on(6, 'yield now'), 0.9, ease.move);
  c.in('yieldNowLbl', on(6, 'yield now'), 0.6);
  c.out('waiting', on(6, 'yield now') + 0.4, 0.4);
  c.in('headTurn', on(6, 'inside') , 0.4);
  c.out('headTurn', on(6, 'loops') + 0.6, 0.5);

  // ── line 7: waiting is cheaper: park
  const l7 = voice.at(7);
  for (const k of ['w0', 'w1', 'w2', 'w3', 'fair', 'yieldNowLbl']) c.out(k, l7, 0.5);
  c.out('long', l7, 0.5);
  c.in('async', on(7, 'cheaper'), 0.6, ease.move);
  c.in('asyncLbl', on(7, 'asynchronous'), 0.5);
  go(f3, PARK, on(7, 'parks'), 1.0);
  c.out('async', on(7, 'parks') + 0.6, 0.4);
  c.in('parked', on(7, 'no thread'), 0.6);
  c.out('counter', on(7, 'parks') - 0.1, 0.4);
  c.out('budget', on(7, 'parks') - 0.1, 0.4);
  c.in('cloud', on(7, 'resume'), 0.7);
  c.in('cord', on(7, 'resume') - 0.1, 0.8, ease.draw);

  // ── line 8: the callback fires; resume at once
  c.in('bolt', on(8, 'fires') - 0.1, 0.5, ease.enter);
  c.out('bolt', on(8, 'fiber') + 0.4, 0.4);
  go(f3, RUN, on(8, 'resumes'), 0.6);
  c.in('noQueue', on(8, 'resumes'), 0.5);
  c.out('parked', on(8, 'resumes'), 0.4);
  c.out('cord', on(8, 'resumes'), 0.4);
  c.out('cloud', on(8, 'loop'), 0.6);
  c.in('stream', on(8, 'picks'), 0.4);
  tl.tween(ops3, 9, { at: on(8, 'picks'), dur: voice.at(9) - on(8, 'picks'), ease: ease.linear });

  // ── line 9: runSync flushes the queue
  const l9 = voice.at(9);
  c.out('noQueue', l9, 0.5);
  c.out('stream', l9 + 0.1, 0.4);
  go(f3, [LANE_X1 + 160, CHIP_Y], l9 + 0.1, 1.2);
  c.in('runSync', on(9, 'synchronous'), 0.6);
  c.in('clockX', on(9, 'patience'), 0.6, ease.draw);
  c.in('flush', on(9, 'flushes'), after(9, 'returning') - on(9, 'flushes') + 0.1, ease.linear);
  c.in('strips', on(9, 'One scheduler'), 0.7);
  c.in('strip2', on(9, 'two tempos'), 0.6);

  return { tl, c, f1, f2, f3, ops1, ops2, ops3 };
}
const scene = buildScene();

function Chip({ x, y, name, o = 1, w = CW, tone = 'gray' as Tone, glow = 0, small = false }: { x: number; y: number; name: string; o?: number; w?: number; tone?: Tone; glow?: number; small?: boolean }) {
  if (o <= 0.002) return null;
  const h = CH;
  return (
    <g transform={`translate(${x},${y})`} opacity={o}>
      {glow > 0 && <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} rx={22} fill={base(tone)} opacity={0.3 * glow} />}
      <rect x={-w / 2} y={-h / 2 + 5} width={w} height={h} rx={14} fill="#05070c" opacity={0.6} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill={`url(#${ID}-steel)`} stroke={mix('#7a8aa6', bright(tone), 0.4 + 0.6 * glow)} strokeWidth={2.5} />
      {!small &&
        [0, 1, 2].map((k) => <rect key={k} x={w / 2 - 28} y={h / 2 - 15 - k * 11} width={16} height={7} rx={2} fill={bright(tone)} opacity={0.5} />)}
      <text x={small ? 0 : -w / 2 + 16} y={9} textAnchor={small ? 'middle' : 'start'} fontFamily={UI} fontWeight={750} fontSize={small ? 22 : name.length > 8 ? 24 : 27} fill={INK}>
        {name}
      </text>
    </g>
  );
}

const TONES: Tone[] = ['blue', 'amber', 'green', 'blue', 'violet', 'amber'];

/** A running fiber's instruction cards flowing through the slot. `s` is how many it has evaluated. */
function Stream({ s, o, blur, wrap = 0, finish = 0, collapse = 0, headX = SLOT.x - 70 }: { s: number; o: number; blur: number; wrap?: number; finish?: number; collapse?: number; headX?: number }) {
  if (o <= 0.002) return null;
  const k0 = Math.floor(s) - 6;
  const items = [];
  for (let k = k0; k < k0 + 16; k++) {
    if (k < 0) continue;
    let x = SX + (s - k - 0.5) * STEP;
    if (k === Math.floor(s) - 1) x += finish * STEP * 0.6;
    const past = k < s;
    if (collapse > 0 && !past) x = lerp(x, headX, smooth(collapse));
    const edge = Math.min(clamp((x - 290) / 120), clamp((1000 - x) / 160));
    let oo = edge * (past ? 0.55 + 0.45 * clamp(1 - (x - SX) / 220) : 1) * (1 - blur * 0.6);
    if (!past && collapse > 0) oo *= 1 - smooth(clamp((collapse - 0.5) / 0.5));
    if (oo <= 0.01) continue;
    const lit = clamp(1 - Math.abs(x - SX) / 34);
    const tone = TONES[k % TONES.length];
    items.push(
      <g key={k} opacity={oo}>
        {lit > 0 && <rect x={x - 30} y={CARD_Y - 23} width={60} height={46} rx={12} fill={base(tone)} opacity={0.45 * lit} />}
        <rect x={x - 22} y={CARD_Y - 16} width={44} height={32} rx={8} fill={mix(base(tone), '#0b0f17', 0.45 - 0.3 * lit)} stroke={bright(tone)} strokeWidth={1.8 + lit} />
      </g>,
    );
    if (k === Math.floor(s) && wrap > 0) {
      items.push(
        <g key="wrap" opacity={wrap * (1 - smooth(clamp((collapse - 0.3) / 0.4)))}>
          <rect x={x - 34 - 8 * (1 - wrap)} y={CARD_Y - 28} width={68 + 16 * (1 - wrap)} height={56} rx={14} fill="none" stroke="#f8cd72" strokeWidth={4} />
          <T x={x} y={CARD_Y + 60} size={26} weight={800} color="#f8cd72">
            yield
          </T>
        </g>,
      );
    }
  }
  return (
    <g opacity={o}>
      {blur > 0 && (
        <g opacity={blur}>
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1={300} x2={980} y1={CARD_Y - 14 + i * 9} y2={CARD_Y - 12 + i * 8} stroke={bright(TONES[i])} strokeWidth={3} strokeDasharray={`${30 + i * 8} 16`} strokeDashoffset={-s * 9} opacity={0.6} />
          ))}
        </g>
      )}
      {items}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = scene.c.reader(s);
  const t = v('life');
  const f1 = s.get(scene.f1);
  const f2 = s.get(scene.f2);
  const f3 = s.get(scene.f3);
  const ops1 = s.get(scene.ops1);
  const ops2 = s.get(scene.ops2);
  const ops3 = s.get(scene.ops3);
  const who = t >= voice.on(6, 'budget#2') + 0.95 ? 3 : t >= voice.on(5, 'different') ? 2 : 1;
  const ops = who === 1 ? ops1 : who === 2 ? ops2 : ops3;
  const lane = v('lane');
  const machine = v('machine');
  const collapse = v('collapse');
  const flush = v('flush');
  const qDim = v('noQueue');
  const L9 = t >= voice.at(9);
  const strips = v('strips');

  // flushing: tasks hop through the slot in order, lowest priority number first
  const flushOrder = ['b0-0', 'b0-1', 'b1-0', 'b1-1', 'b2-0'];
  const flushP = (key: string) => {
    const i = flushOrder.indexOf(key);
    return clamp(flush * (flushOrder.length + 1.2) - i);
  };
  const hop = (p: number, from: XY): XY | null => {
    if (p <= 0) return from;
    if (p >= 1) return null;
    if (p < 0.5) {
      const u = smooth(p / 0.5);
      return [lerp(from[0], SX, u), lerp(from[1], CHIP_Y, u)];
    }
    const u = smooth((p - 0.5) / 0.5);
    return [lerp(SX, LANE_X1 + 120, u), CHIP_Y];
  };

  const full = clamp(ops / BUDGET);
  const sweepX = (p: number) => lerp(20, 1260, p);
  const cycle = ['budget', 'yield', 'queue', 'tick'];

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
        <linearGradient id={`${ID}-lane`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a3342" />
          <stop offset="0.5" stopColor="#1a212d" />
          <stop offset="1" stopColor="#141922" />
        </linearGradient>
        <linearGradient id={`${ID}-sweep`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f8cd72" stopOpacity="0" />
          <stop offset="0.8" stopColor="#f8cd72" stopOpacity="0.22" />
          <stop offset="1" stopColor="#f8cd72" stopOpacity="0.75" />
        </linearGradient>
      </defs>

      {/* chapter two's machine, shrinking into fiber 1 */}
      {machine > 0.01 && (
        <g opacity={machine} transform={`translate(${f1[0]},${f1[1]}) scale(${lerp(0.25, 0.9, machine)})`}>
          <rect x={-420} y={-230} width={840} height={460} rx={30} fill={`url(#${ID}-steel)`} stroke="#74e8b4" strokeWidth={3} />
          <rect x={-386} y={-160} width={500} height={350} rx={22} fill="#090d15" stroke="#8da2be" strokeWidth={2.5} />
          <rect x={160} y={-160} width={220} height={350} rx={18} fill="#080b12" stroke="#5b6b85" strokeWidth={2} />
          <T x={-386} y={-186} size={32} weight={800} anchor="start">
            fiber
          </T>
        </g>
      )}

      {/* the thread lane */}
      {lane > 0 && (
        <g>
          <clipPath id={`${ID}-laneclip`}>
            <rect x={LANE_X0 - 4} y={LANE_Y - 70} width={(LANE_X1 - LANE_X0 + 8) * lane} height={140} />
          </clipPath>
          <g clipPath={`url(#${ID}-laneclip)`}>
            <rect x={LANE_X0} y={LANE_Y - 60} width={LANE_X1 - LANE_X0} height={120} rx={60} fill={`url(#${ID}-lane)`} stroke={LANE} strokeWidth={3} />
            <line x1={LANE_X0 + 50} x2={LANE_X1 - 50} y1={LANE_Y - 40} y2={LANE_Y - 40} stroke="#4b5563" strokeWidth={2} strokeDasharray="14 18" strokeDashoffset={-t * 30} opacity={0.5} />
            <line x1={LANE_X0 + 50} x2={LANE_X1 - 50} y1={LANE_Y + 44} y2={LANE_Y + 44} stroke="#4b5563" strokeWidth={2} strokeDasharray="14 18" strokeDashoffset={-t * 30} opacity={0.5} />
          </g>
          <g opacity={clamp(lane * 2 - 1)}>
            <rect x={SLOT.x - 8} y={SLOT.y - 8} width={SLOT.w + 16} height={SLOT.h + 16} rx={30} fill="#e6edf6" opacity={0.05 + 0.04 * wave(t, 2)} />
            <rect x={SLOT.x} y={SLOT.y} width={SLOT.w} height={SLOT.h} rx={24} fill="#0b1019" stroke="#c4cedc" strokeWidth={3} />
          </g>
        </g>
      )}
      <T x={1210} y={206} size={30} weight={750} anchor="end" o={v('laneLbl')}>
        1 thread = one fiber at a time
      </T>

      {/* the swarm of many fibers */}
      {v('swarm') > 0 && (
        <g opacity={v('swarm')}>
          {SWARM.map((m, i) => {
            const u = clamp(v('swarm') * 1.4 - m.d);
            const r = m.r * smooth(u);
            const x = 300 + Math.cos(m.a) * r + Math.sin(t * 0.7 + i) * 6;
            const y = LANE_Y + Math.sin(m.a) * r * 0.6 + Math.cos(t * 0.6 + i) * 5;
            return <rect key={i} x={x - 26} y={y - 12} width={52} height={24} rx={7} fill="#1a2130" stroke="#7a8aa6" strokeWidth={1.5} opacity={u} />;
          })}
        </g>
      )}
      <T x={800} y={120} size={36} weight={750} o={v('manyLbl')}>
        many fibers
      </T>
      <T x={1210} y={566} size={22} anchor="end" color={DIM} o={v('exLbl')}>
        fibers 1, 2, 3 are an example
      </T>

      {/* the queue: buckets */}
      {BQ.map((b, i) => {
        const o = (i === 0 ? v('queue0') : v('buckets')) * (1 - strips);
        if (o <= 0.002) return null;
        return (
          <g key={i} opacity={o * (1 - 0.6 * qDim)}>
            <rect x={b.x} y={BY} width={b.w} height={BH} rx={20} fill="#0b1019" stroke="#7a8aa6" strokeWidth={2.5} />
            <T x={b.x + 14} y={BY - 14} size={26} weight={700} anchor="start" color={DIM} o={i === 0 ? Math.max(v('bLabels'), 0) : v('bLabels')}>
              {i === 0 ? (v('bLabels') > 0 ? b.label : 'queue') : b.label}
            </T>
          </g>
        );
      })}
      <T x={BQ[0].x + BQ[0].w - 10} y={BY - 14} size={22} anchor="end" color={DIM} o={v('exPrio') * (1 - strips)}>
        example priorities
      </T>
      {v('lower') > 0 && (
        <g opacity={1 - strips}>
          <line x1={BQ[1].x + 10} x2={BQ[1].x + 10 + 380 * v('lower')} y1={BY + BH + 22} y2={BY + BH + 22} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          {v('lower') > 0.95 && <path d={`M${BQ[1].x + 384},${BY + BH + 14} l16,8 l-16,8 Z`} fill={INK} />}
          <T x={BQ[1].x + 200} y={BY + BH + 58} size={26} weight={700} o={clamp(v('lower') * 2)}>
            lower number first
          </T>
        </g>
      )}
      {v('fifo') > 0 && (
        <g opacity={v('fifo')}>
          <line x1={BQ[0].x + BQ[0].w - 30} x2={BQ[0].x + BQ[0].w - 30 - (BQ[0].w - 70) * v('fifoArrow')} y1={BY + BH + 22} y2={BY + BH + 22} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          {v('fifoArrow') > 0.95 && <path d={`M${BQ[0].x + 30},${BY + BH + 22} l16,-8 v16 Z`} fill={INK} />}
          <T x={BQ[0].x + BQ[0].w / 2} y={BY + BH + 58} size={26} weight={700}>
            inside a bucket: first in, first out
          </T>
        </g>
      )}
      {/* other tasks in buckets 1 and 2 */}
      {v('buckets') > 0 &&
        (
          [
            ['b1-0', b1(0)],
            ['b1-1', b1(1)],
            ['b2-0', b2(0)],
          ] as [string, XY][]
        ).map(([key, p]) => {
          const at = L9 ? hop(flushP(key), p) : p;
          if (!at) return null;
          return <Chip key={key} x={at[0]} y={at[1]} name="task" w={84} small o={v('buckets') * (1 - 0.6 * qDim)} glow={key === 'b1-0' ? v('headTurn') : 0} tone="teal" />;
        })}
      {v('waiting') > 0 && (
        <g opacity={v('waiting')}>
          <rect x={BQ[0].x + BQ[0].w - 170} y={BY + BH + 12} width={170} height={44} rx={22} fill="#3a0d12" stroke="#ff8086" strokeWidth={2} />
          <T x={BQ[0].x + BQ[0].w - 85} y={BY + BH + 43} size={26} weight={700} color="#ff8086">
            waiting…
          </T>
        </g>
      )}
      <T x={BQ[0].x + BQ[0].w / 2} y={BY + BH + 46} size={30} weight={750} color={bright('red')} o={qDim}>
        no queue here
      </T>

      {/* the running fiber's instructions */}
      {who === 1 && <Stream s={ops} o={v('stream')} blur={v('blur')} wrap={v('yieldWrap')} finish={v('finish')} collapse={collapse} headX={f1[0]} />}
      {who === 2 && <Stream s={ops} o={v('stream')} blur={v('blur2')} />}
      {who === 3 && <Stream s={ops} o={v('stream')} blur={0} />}

      {/* one long step, sliced by yieldNow */}
      {v('long') > 0 && (() => {
        const sl = v('slice');
        const w = 540;
        const pw = w / 3;
        return (
          <g opacity={v('long')}>
            {[0, 1, 2].map((i) => {
              const x0 = SX - w / 2 + i * pw + (i - 1) * 30 * sl;
              return <rect key={i} x={x0 + 4 * sl} y={CARD_Y - 24} width={pw - 8 * sl} height={48} rx={12} fill={mix(base('amber'), '#0b0f17', 0.35)} stroke={bright('amber')} strokeWidth={2.5} />;
            })}
            <T x={SX} y={CARD_Y + 9} size={24} weight={750} o={1 - sl}>
              one long step: no ticks inside
            </T>
            {sl > 0 &&
              [0, 1].map((i) => (
                <rect key={i} x={SX - w / 2 + (i + 1) * pw - 12 + (i - 0.5) * 30 * sl} y={CARD_Y - 36} width={24} height={72} rx={8} fill="#06403f" stroke="#4fe6e0" strokeWidth={2.5} opacity={sl} />
              ))}
          </g>
        );
      })()}

      {/* the async card */}
      {v('async') > 0 && (() => {
        const u = v('async');
        const x = lerp(SX - 260, SX, u);
        return (
          <g opacity={u}>
            <rect x={x - 80} y={CARD_Y - 24} width={160} height={48} rx={12} fill={mix(base('teal'), '#0b0f17', 0.5)} stroke={bright('teal')} strokeWidth={2.5} />
            <T x={x} y={CARD_Y + 9} size={26} weight={750}>
              Async
            </T>
          </g>
        );
      })()}

      {/* parking: outside world and its resume callback */}
      {v('cloud') > 0 && (
        <g opacity={v('cloud')}>
          {[
            [-40, 6, 30],
            [0, -12, 38],
            [40, 4, 32],
            [4, 14, 32],
          ].map(([dx, dy, r], i) => (
            <circle key={i} cx={CLOUD[0] + dx} cy={CLOUD[1] + dy} r={r} fill="#1a2130" stroke="#7a8aa6" strokeWidth={2} />
          ))}
          <ellipse cx={CLOUD[0]} cy={CLOUD[1] + 8} rx={66} ry={28} fill="#1a2130" />
          <T x={CLOUD[0]} y={CLOUD[1] + 14} size={22} weight={700}>
            outside world
          </T>
        </g>
      )}
      {v('cord') > 0 && (
        <g>
          <line x1={PARK[0] + 80} y1={PARK[1]} x2={PARK[0] + 80 + (CLOUD[0] - 76 - PARK[0] - 80) * v('cord')} y2={PARK[1]} stroke="#4fe6e0" strokeWidth={3} strokeDasharray="7 6" />
          <T x={PARK[0] - 75} y={PARK[1] + 64} size={24} weight={700} anchor="start" color="#4fe6e0" o={v('cord')}>
            resume callback
          </T>
        </g>
      )}
      {v('bolt') > 0 && (
        <path
          d={`M${CLOUD[0] - 30},${CLOUD[1] + 26} L${CLOUD[0] - 62},${CLOUD[1] - 10} L${CLOUD[0] - 72},${CLOUD[1] + 6} L${PARK[0] + 84},${PARK[1] - 8}`}
          fill="none"
          stroke="#f8cd72"
          strokeWidth={6}
          strokeLinejoin="round"
          opacity={v('bolt')}
        />
      )}
      <T x={800} y={404} size={28} weight={750} anchor="start" o={v('parked')}>
        parked: no thread, no budget
      </T>

      {/* fibers' chips */}
      {(() => {
        const out = [];
        const f1Name = t > voice.on(3, 'entire') + 0.5 ? 'fiber 1 (rest)' : 'fiber 1';
        const isRun = (n: number) => who === n && v('stream') > 0.5;
        let p1: XY | null = f1;
        let p2: XY | null = f2;
        if (L9) {
          p1 = hop(flushP('b0-0'), f1);
          p2 = hop(flushP('b0-1'), f2);
        }
        if (p1) out.push(<Chip key="f1" x={p1[0]} y={p1[1]} name={f1Name} o={v('f1o') * (1 - machine) * (1 - 0.6 * qDim)} glow={isRun(1) ? 1 : 0} tone="blue" w={f1Name.length > 8 ? CW : 150} />);
        if (p2) out.push(<Chip key="f2" x={p2[0]} y={p2[1]} name="fiber 2" o={v('f2o') * (1 - 0.6 * qDim)} glow={isRun(2) ? 1 : 0} tone="blue" w={150} />);
        out.push(<Chip key="f3" x={f3[0]} y={f3[1]} name="fiber 3" o={v('f3o')} glow={isRun(3) ? 1 : 0} tone="blue" w={150} />);
        return out;
      })()}

      {/* the budget meter */}
      {v('counter') > 0 && (
        <g opacity={v('counter')}>
          <T x={SX + 176} y={MY - 40} size={28} weight={800} anchor="start">
            {`fiber ${who}`}
          </T>
          <T x={SX + 176} y={MY - 8} size={24} anchor="start" color={DIM}>
            operations
          </T>
          <text x={SX} y={MY} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={84 * (1 + 0.1 * v('tickPulse'))} fill={full >= 1 ? '#f8cd72' : INK}>
            {String(Math.floor(ops))}
          </text>
          <rect x={SX - 160} y={MY + 14} width={320} height={14} rx={7} fill="#141b28" stroke="#5b6b85" />
          <rect x={SX - 160} y={MY + 14} width={320 * full} height={14} rx={7} fill={full >= 1 ? '#e0a030' : '#3b82c4'} />
        </g>
      )}
      {v('budget') > 0 && (
        <g opacity={v('budget') * v('counter')}>
          <line x1={SX + 160} x2={SX + 160} y1={MY + 4} y2={MY + 38} stroke="#f8cd72" strokeWidth={3} />
          <T x={SX + 176} y={MY + 30} size={26} weight={700} anchor="start" color="#f8cd72">
            budget: 2048 (default)
          </T>
        </g>
      )}

      {/* notes, bottom left */}
      <T x={NX} y={428} size={30} weight={750} anchor="start" o={v('contract')}>
        run all you want
      </T>
      <T x={NX} y={466} size={26} anchor="start" color={DIM} o={v('tickLbl')}>
        every instruction = one tick
      </T>
      {v('ask') > 0 && (
        <g opacity={v('ask')}>
          <T x={NX} y={428} size={30} weight={750} anchor="start">
            should this fiber yield?
          </T>
          <T x={NX} y={470} size={30 * (1 + 0.15 * v('askPulse'))} weight={800} anchor="start" color={bright('green')}>
            yes: 2048 ≥ 2048
          </T>
        </g>
      )}
      <T x={NX} y={440} size={28} weight={700} anchor="start" o={v('oneTask')}>
        rest of the program = one task
      </T>
      <T x={NX} y={440} size={28} weight={700} anchor="start" color="#f8cd72" o={v('tickGloss')}>
        tick = one turn of the event loop
      </T>
      {cycle.some((_, i) => v(`w${i}`) > 0) && (
        <text x={NX} y={428} fontFamily={UI} fontSize={30} fontWeight={800} fill={INK}>
          {cycle.map((w, i) => (
            <tspan key={w} opacity={v(`w${i}`)} fill={i === 3 ? '#f8cd72' : INK}>
              {w}
              {i < 3 ? ' → ' : ''}
            </tspan>
          ))}
        </text>
      )}
      <T x={NX} y={468} size={26} weight={700} anchor="start" color={DIM} o={v('fair')}>
        fair = counting to 2048
      </T>
      <T x={NX} y={428} size={28} weight={750} anchor="start" color="#4fe6e0" o={v('yieldNowLbl')}>
        yieldNow = hand the thread back
      </T>
      {v('async') > 0 && (
        <g opacity={v('async')}>
          <T x={NX} y={428} size={28} weight={750} anchor="start" o={v('asyncLbl')}>
            async: wait for a timer
          </T>
          <T x={NX} y={464} size={24} anchor="start" color={DIM} o={v('asyncLbl')}>
            example: a timer
          </T>
        </g>
      )}

      {/* tick: one turn of the event loop */}
      {v('sweep') > 0 && v('sweep') < 1 && <rect x={sweepX(v('sweep')) - 180} y={40} width={180} height={480} fill={`url(#${ID}-sweep)`} />}
      {v('sweep2') > 0 && v('sweep2') < 1 && <rect x={sweepX(v('sweep2')) - 180} y={40} width={180} height={480} fill={`url(#${ID}-sweep)`} />}

      {/* line 9: runSync */}
      {v('runSync') > 0 && (
        <g opacity={v('runSync')}>
          <rect x={LANE_X0 + 34} y={LANE_Y - 26} width={160} height={52} rx={26} fill="#3a2a14" stroke="#f8cd72" strokeWidth={2.5} />
          <T x={LANE_X0 + 114} y={LANE_Y + 10} size={28} weight={800} color="#f8cd72">
            runSync
          </T>
        </g>
      )}
      {v('runSync') > 0 && (
        <g opacity={v('runSync')} transform={`translate(${NX + 50},${448})`}>
          <circle r={40} fill="#141b28" stroke="#c4cedc" strokeWidth={3} />
          <line x1={0} y1={0} x2={0} y2={-26} stroke="#c4cedc" strokeWidth={4} strokeLinecap="round" />
          <line x1={0} y1={0} x2={18} y2={8} stroke="#c4cedc" strokeWidth={4} strokeLinecap="round" />
          <T x={64} y={10} size={28} weight={700} anchor="start" color={DIM}>
            next turn
          </T>
          {v('clockX') > 0 && <line x1={-52} y1={52} x2={-52 + 104 * v('clockX')} y2={52 - 104 * v('clockX')} stroke="#ff4d57" strokeWidth={6} strokeLinecap="round" />}
        </g>
      )}
      {strips > 0 && (
        <g>
          <g opacity={strips}>
            <rect x={110} y={BY} width={500} height={BH} rx={20} fill="#0b1019" stroke="#7a8aa6" strokeWidth={2.5} />
            <T x={360} y={BY + 54} size={32} weight={750}>
              normal: next turn
            </T>
          </g>
          <g opacity={v('strip2')}>
            <rect x={670} y={BY} width={500} height={BH} rx={20} fill="#3a2a14" stroke="#f8cd72" strokeWidth={2.5} />
            <T x={920} y={BY + 54} size={32} weight={750} color="#f8cd72">
              runSync: flush now
            </T>
          </g>
        </g>
      )}
          </g>
  );
}
export const vizScene = () => scene;

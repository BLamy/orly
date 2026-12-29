// Celld, chapter 4: a node full of resident cells; room-7 goes idle and sinks into the bucket as a cheap object, its
// alarm is filed in a wall of minute drawers, a sweep opens the due minutes and wakes it, and when its node dies a
// waker finds the orphaned entry and a healthy node adopts the cell.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import { CanvasLayer } from '../../core';
import {
  Bucket,
  C,
  CastDefs,
  CellBox,
  Check,
  ExampleTag,
  FONT,
  Gate,
  Label,
  NodeSlab,
  ReqDot,
  clamp01,
  lerp,
  mix,
  seg,
  smooth,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'celld-4';
const on = (l: number, p: string) => voice.on(l, p);

// --- layout ----------------------------------------------------------------------------------------------------
const BK = { x: 110, y: 300, w: 1060, h: 260 };
const SHELF_Y = 342;
const DRAWERS = Array.from({ length: 6 }, (_, i) => ({ x: 172 + i * 158, y: 390, w: 146, h: 108, t: `14:3${i}` }));
const D32 = 2;
const cardHome = (i: number) => ({ x: DRAWERS[i].x + DRAWERS[i].w / 2, y: DRAWERS[i].y + 76 });

// line 0: a slab with a 3 by 14 grid of resident cells; room-7 at the end of the middle row
const SLAB0 = { x: 110, y: 56, w: 1060, h: 150 };
const G0 = { x0: 330, y0: 76, s: 30, p: 42 };
const R7_SLAB = { x: G0.x0 + 13 * G0.p + G0.s / 2, y: G0.y0 + G0.p + G0.s / 2 };
const R7_SHELF = { x: R7_SLAB.x, y: SHELF_Y };
const R7_BIG = { x: 560, y: 440 };
const R7_HOME = { x: 236, y: SHELF_Y };

// line 1: the slab holds 1,000 cells, 50 by 20
const SLAB1 = { x: 60, y: 46, w: 590, h: 228 };
const G1 = { x0: 80, y0: 56, p: 10.6, s: 8 };
// line 2: the same slab, small, top left
const SLAB2 = { x: 60, y: 56, w: 300, h: 128 };

// line 5: time bar, the node keeps near alarms resident
const BAR = { x0: 140, x1: 1140, y: 246, mark: 640 };
const SLAB5 = { x: 140, y: 56, w: 560, h: 130 };

// line 7: three slabs
const SL7 = [60, 460, 860].map((x, i) => ({ x, y: 64, w: 360, h: 74, name: ['node-a', 'node-b', 'node-c'][i] }));

const rand = mulberry32(404);
const SHELF_ROW = Array.from({ length: 26 }, (_, i) => ({ x: 150 + i * 38, d: rand() }));
const GRID1 = Array.from({ length: 1000 }, (_, i) => ({ c: i % 50, r: Math.floor(i / 50), ph: rand() * 6.283 }));

// line 5's four alarms: two inside the hour stay resident, two beyond it sleep
const ALARMS = [
  { x: 270, within: true, cell: { x: 560, y: 112 } },
  { x: 470, within: true, cell: { x: 614, y: 112 } },
  { x: 820, within: false, drawer: 4 },
  { x: 1030, within: false, drawer: 5 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const n = (name: string, v = 0) => tl.channel<number>(name, v);
  const up = (c: ChannelRef<number>, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });
  const clock = n('clock');
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0
  const base = n('base');
  const idle = n('idle');
  const evictTag = n('evictTag');
  const sink = n('sink');
  const objLbl = n('objLbl');
  const price0 = n('price0');
  up(base, 0, 0.5);
  tl.tween(idle, 1, { at: on(0, 'idle') - 0.1, dur: 0.6, ease: ease.move });
  up(evictTag, on(0, 'hibernates') - 0.2, 0.5);
  tl.tween(sink, 1, { at: on(0, 'hibernates'), dur: 1.4, ease: ease.move });
  up(objLbl, on(0, 'only'), 0.5);
  up(price0, on(0, 'almost') - 0.1, 0.5, ease.pop);
  const end0 = voice.end(0) + 0.2;
  down(evictTag, end0, 0.5);

  // line 1
  const grow = n('grow');
  const gb = n('gb');
  const thousand = n('thousand');
  const fill = n('fill');
  const price1 = n('price1');
  tl.tween(grow, 1, { at: on(1, 'one') - 0.2, dur: 1.4, ease: ease.move });
  up(gb, on(1, 'gigabyte') - 0.2, 0.5);
  up(thousand, on(1, 'thousand') - 0.1, 0.6, ease.pop);
  tl.tween(fill, 1, { at: on(1, 'hibernation'), dur: 2.6, ease: ease.move });
  up(price1, on(1, 'affordable') - 0.3, 0.6);
  down(objLbl, on(1, 'one') - 0.2, 0.4);
  down(price0, on(1, 'one') - 0.2, 0.4);

  // line 2
  const shrink = n('shrink');
  const single = n('single');
  const clockIn = n('clockIn');
  const hands = n('hands');
  const nodeGone = n('nodeGone');
  tl.tween(shrink, 1, { at: voice.at(2) - 0.4, dur: 1.1, ease: ease.move });
  down(price1, voice.at(2) - 0.4, 0.4);
  tl.tween(single, 1, { at: voice.at(2) - 0.4, dur: 1.2, ease: ease.move });
  up(clockIn, on(2, 'appointment') - 0.2, 0.6);
  tl.tween(hands, 1, { at: on(2, 'later') - 0.2, dur: voice.end(2) - on(2, 'later') + 6, ease: ease.linear });
  tl.tween(nodeGone, 1, { at: on(2, 'node') - 0.1, dur: 0.7, ease: ease.move });

  // line 3
  const wall = n('wall');
  const toHome = n('toHome');
  const card = n('card');
  const file = n('file');
  const lit32 = n('lit32');
  const others = n('others');
  const end2 = voice.end(2) + 0.2;
  const slabOut = n('slabOut');
  up(slabOut, end2, 0.6);
  tl.tween(toHome, 1, { at: on(3, 'committed') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(wall, 1, { at: on(3, 'mirrored') - 0.2, dur: 1.4, ease: ease.move });
  up(others, on(3, 'bucket'), 0.6);
  up(card, on(3, 'wake') - 0.1, 0.5, ease.pop);
  tl.tween(file, 1, { at: on(3, 'filed'), dur: 1.3, ease: ease.move });
  up(lit32, on(3, 'due') - 0.2, 0.5);

  // line 4
  const scale = n('scale');
  const tilt = n('tilt');
  const staleLbl = n('staleLbl');
  const missLbl = n('missLbl');
  const rule = n('rule');
  const newer = n('newer');
  const ran = n('ran');
  const ranOut = n('ranOut');
  const clockOut = n('clockOut');
  up(clockOut, voice.end(3) + 0.2, 0.5);
  up(scale, on(4, 'rule') - 0.1, 0.8);
  up(staleLbl, on(4, 'stale') - 0.1, 0.5);
  up(missLbl, on(4, 'missing') - 0.1, 0.5);
  tl.tween(tilt, 1, { at: on(4, 'lost'), dur: 0.9, ease: ease.move });
  down(scale, on(4, 'so') - 0.1, 0.6);
  down(staleLbl, on(4, 'so') - 0.1, 0.6);
  down(missLbl, on(4, 'so') - 0.1, 0.6);
  up(rule, on(4, 'goes') - 0.1, 0.5);
  tl.tween(newer, 1, { at: on(4, 'newer') - 0.1, dur: 1.0, ease: ease.move });
  up(ran, on(4, 'alarm#2') - 0.2, 0.4, ease.pop);
  tl.tween(ranOut, 1, { at: voice.end(4) - 0.1, dur: 0.8, ease: ease.move });
  down(rule, voice.end(4) + 0.3, 0.5);

  // line 5
  const bar = n('bar');
  const drop = n('drop');
  const keep = n('keep');
  const keepLbl = n('keepLbl');
  const costLbl = n('costLbl');
  const sleep = n('sleep');
  const barOut = n('barOut');
  tl.tween(bar, 1, { at: on(5, 'alarms') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(drop, 1, { at: on(5, 'due'), dur: 1.0, ease: ease.move });
  tl.tween(keep, 1, { at: on(5, 'keep'), dur: 1.0, ease: ease.move });
  up(keepLbl, on(5, 'keep'), 0.5);
  up(costLbl, on(5, 'waking') - 0.1, 0.5);
  tl.tween(sleep, 1, { at: on(5, 'further'), dur: 1.2, ease: ease.move });
  up(barOut, voice.end(5) + 0.2, 0.6);

  // line 6
  const scan = n('scan');
  const armedLbl = n('armedLbl');
  const due = n('due');
  const dueLbl = n('dueLbl');
  const fan = n('fan');
  const lift = n('lift');
  const bell = n('bell');
  tl.tween(scan, 1, { at: on(6, 'lists') - 0.2, dur: 1.4, ease: ease.linear });
  up(armedLbl, on(6, 'armed') - 0.1, 0.5);
  up(due, on(6, 'keeps'), 0.6);
  up(dueLbl, on(6, 'due') - 0.1, 0.5);
  tl.tween(fan, 1, { at: on(6, 'reads') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(lift, 1, { at: on(6, 'revived') - 0.3, dur: 1.2, ease: ease.move });
  up(bell, on(6, 'fire') - 0.1, 0.4, ease.pop);
  const end6 = voice.end(6) + 0.2;
  down(armedLbl, end6, 0.5);
  down(dueLbl, end6, 0.5);
  down(fan, end6, 0.5);
  down(bell, end6, 0.5);

  // line 7
  const nodes7 = n('nodes7');
  const dies = n('dies');
  const stillLit = n('stillLit');
  const waker = n('waker');
  const beam = n('beam');
  const adopt = n('adopt');
  up(nodes7, end6, 0.7);
  tl.tween(dies, 1, { at: on(7, 'dies') - 0.1, dur: 0.7, ease: ease.move });
  up(stillLit, on(7, 'still') - 0.1, 0.5);
  up(waker, on(7, 'waker') - 0.2, 0.5, ease.pop);
  tl.tween(beam, 1, { at: on(7, 'finds') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(adopt, 1, { at: on(7, 'adopts') - 0.4, dur: 1.2, ease: ease.move });
  const wakerLbl = n('wakerLbl');
  const adoptLbl = n('adoptLbl');
  up(wakerLbl, on(7, 'waker') - 0.1, 0.5);
  up(adoptLbl, on(7, 'healthy') - 0.1, 0.5);

  // line 8
  const zero = n('zero');
  const resp = n('resp');
  const entry = n('entry');
  const gateOpen = n('gateOpen');
  const respOut = n('respOut');
  const glowAll = n('glowAll');
  const calendar = n('calendar');
  const bell8 = n('bell8');
  const l7out = n('l7out');
  up(l7out, voice.end(7) + 0.2, 0.5);
  up(zero, on(8, 'nearly') - 0.1, 0.5);
  tl.tween(resp, 1, { at: on(8, 'alarm'), dur: 0.8, ease: ease.move });
  tl.tween(entry, 1, { at: on(8, 'wake') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(gateOpen, 1, { at: on(8, 'bucket') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(respOut, 1, { at: on(8, 'bucket') + 0.3, dur: 0.9, ease: ease.move });
  up(glowAll, on(8, 'dead') - 0.1, 0.8);
  up(bell8, on(8, 'alarms') - 0.1, 0.4, ease.pop);
  up(calendar, on(8, 'still') - 0.2, 0.6);

  return {
    tl, clock, base, idle, evictTag, sink, objLbl, price0, grow, gb, thousand, fill, price1, shrink, single, clockIn, hands,
    nodeGone, wall, toHome, card, file, lit32, others, slabOut, scale, tilt, staleLbl, missLbl, rule, newer, ran, ranOut,
    clockOut, bar, drop, keep, keepLbl, costLbl, sleep, barOut, scan, armedLbl, due, dueLbl, fan, lift, bell, nodes7, dies,
    stillLit, waker, beam, adopt, wakerLbl, adoptLbl, zero, resp, entry, gateOpen, respOut, glowAll, calendar, bell8, l7out,
  };
}
const scene = buildScene();

// --- small parts ----------------------------------------------------------------------------------------------
function ClockFace({ x, y, r, minutes, o }: { x: number; y: number; r: number; minutes: number; o: number }) {
  if (o <= 0.01) return null;
  // minutes since 12:00; hour hand moves with them
  const mA = ((minutes % 60) / 60) * 360 - 90;
  const hA = (((minutes / 60) % 12) / 12) * 360 - 90;
  const rad = (a: number) => (a * Math.PI) / 180;
  return (
    <g opacity={clamp01(o)}>
      <circle cx={x} cy={y} r={r * 1.5} fill={`url(#${ID}-amber)`} opacity={0.5} />
      <circle cx={x} cy={y} r={r} fill="#f8fafc" stroke={C.req} strokeWidth={Math.max(3, r * 0.08)} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = rad(i * 30);
        return <line key={i} x1={x + Math.cos(a) * r * 0.8} y1={y + Math.sin(a) * r * 0.8} x2={x + Math.cos(a) * r * 0.92} y2={y + Math.sin(a) * r * 0.92} stroke="#334155" strokeWidth={i % 3 === 0 ? 4 : 2} />;
      })}
      <line x1={x} y1={y} x2={x + Math.cos(rad(hA)) * r * 0.5} y2={y + Math.sin(rad(hA)) * r * 0.5} stroke="#1e293b" strokeWidth={Math.max(3, r * 0.09)} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x + Math.cos(rad(mA)) * r * 0.78} y2={y + Math.sin(rad(mA)) * r * 0.78} stroke={C.req} strokeWidth={Math.max(2, r * 0.06)} strokeLinecap="round" />
      <circle cx={x} cy={y} r={Math.max(3, r * 0.07)} fill="#1e293b" />
    </g>
  );
}

function Bell({ x, y, s, o, ring }: { x: number; y: number; s: number; o: number; ring: number }) {
  if (o <= 0.01) return null;
  const sw = Math.sin(ring * 18) * 14;
  return (
    <g opacity={clamp01(o)} transform={`translate(${x},${y}) rotate(${sw}) scale(${s})`}>
      <path d="M-22,14 Q-22,-22 0,-24 Q22,-22 22,14 L28,22 L-28,22 Z" fill={C.req} />
      <circle cx={0} cy={28} r={6} fill={C.req} />
      <rect x={-4} y={-32} width={8} height={10} rx={3} fill={C.req} />
      {[1, -1].map((d) => (
        <path key={d} d={`M${d * 36},-14 q${d * 10},14 0,30`} fill="none" stroke={C.reqHi} strokeWidth={4} strokeLinecap="round" opacity={0.5 + 0.5 * Math.sin(ring * 9)} />
      ))}
    </g>
  );
}

function WakeCard({ x, y, w, h, text, o, color = '#ffffff', size = 22 }: { x: number; y: number; w: number; h: number; text?: string; o: number; color?: string; size?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={clamp01(o)}>
      <rect x={x - w / 2 + 3} y={y - h / 2 + 4} width={w} height={h} rx={6} fill="#000" opacity={0.3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill={color} />
      {text ? (
        <text x={x} y={y + size * 0.36} fontSize={size} textAnchor="middle" fill={C.ink} fontFamily={FONT.ui} fontWeight={800}>
          {text}
        </text>
      ) : (
        <>
          <rect x={x - w * 0.32} y={y - h * 0.18} width={w * 0.64} height={4} rx={2} fill="#94a3b8" />
          <rect x={x - w * 0.32} y={y + h * 0.08} width={w * 0.4} height={4} rx={2} fill="#94a3b8" />
        </>
      )}
    </g>
  );
}

const quad = (a: { x: number; y: number }, c: { x: number; y: number }, b: { x: number; y: number }, u: number) => ({
  x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x,
  y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.y + u * u * b.y,
});

// the 1,000-cell grid, drawn on a canvas
function drawGrid(ctx: CanvasRenderingContext2D, st: SceneState) {
  const k = scene;
  const grow = st.get(k.grow);
  const shrink = st.get(k.shrink);
  const slabOut = st.get(k.slabOut);
  const nodeGone = st.get(k.nodeGone);
  const t = st.get(k.clock);
  if (grow <= 0.01 || slabOut >= 0.99) return;
  const p = lerp(G1.p, 5.2, smooth(shrink));
  const sz = lerp(G1.s, 4, smooth(shrink));
  const x0 = lerp(G1.x0, SLAB2.x + 20, smooth(shrink));
  const y0 = lerp(G1.y0, SLAB2.y + 12, smooth(shrink));
  const a = smooth(grow) * (1 - slabOut);
  for (const cell of GRID1) {
    const appear = clamp01(grow * 1.6 - (cell.r * 50 + cell.c) / 1000 * 0.6);
    if (appear <= 0) continue;
    const tw = 0.82 + 0.18 * Math.sin(t * 1.3 + cell.ph);
    ctx.globalAlpha = a * appear * tw * (1 - nodeGone * 0.75);
    ctx.fillStyle = mix(C.cellHi, '#4b5563', nodeGone);
    ctx.fillRect(x0 + cell.c * p, y0 + cell.r * p, sz, sz);
  }
  ctx.globalAlpha = 1;
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const k = scene;
  const t = g(k.clock);
  const base = g(k.base);
  const grow = g(k.grow);
  const shrink = g(k.shrink);
  const slabOut = g(k.slabOut);
  const nodeGone = g(k.nodeGone);
  const wall = g(k.wall);
  const l7out = g(k.l7out);

  // --- the slab -------------------------------------------------------------------------------------------------
  const gU = smooth(grow);
  const sU = smooth(shrink);
  let slab = {
    x: lerp(SLAB0.x, SLAB1.x, gU),
    y: lerp(SLAB0.y, SLAB1.y, gU),
    w: lerp(SLAB0.w, SLAB1.w, gU),
    h: lerp(SLAB0.h, SLAB1.h, gU),
  };
  slab = { x: lerp(slab.x, SLAB2.x, sU), y: lerp(slab.y, SLAB2.y, sU), w: lerp(slab.w, SLAB2.w, sU), h: lerp(slab.h, SLAB2.h, sU) };
  const slabO = base * (1 - slabOut);

  // the small grid of line 0 (fades as the big grid comes in)
  const g0 = 1 - seg(grow, 0, 0.4);
  const idle = g(k.idle);
  const sink = g(k.sink);
  const g0Els: JSX.Element[] = [];
  if (g0 > 0.01) {
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 14; c++) {
        if (r === 1 && c === 13) continue;
        g0Els.push(
          <rect key={`${r}-${c}`} x={G0.x0 + c * G0.p} y={G0.y0 + r * G0.p} width={G0.s} height={G0.s} rx={6} fill={`url(#${ID}-cell)`} opacity={g0 * (0.85 + 0.15 * Math.sin(t * 1.5 + r * 1.3 + c * 0.7))} />,
        );
      }
  }

  // --- room-7 ---------------------------------------------------------------------------------------------------
  const single = g(k.single);
  const toHome = g(k.toHome);
  const lift = g(k.lift);
  const adopt = g(k.adopt);
  let r7 = { x: R7_SLAB.x, y: R7_SLAB.y, s: G0.s };
  const sk = smooth(sink);
  r7 = { x: R7_SLAB.x, y: lerp(R7_SLAB.y, R7_SHELF.y, sk), s: lerp(G0.s, 44, sk) };
  r7 = { x: lerp(r7.x, R7_BIG.x, single), y: lerp(r7.y, R7_BIG.y, single), s: lerp(r7.s, 120, single) };
  r7 = { x: lerp(r7.x, R7_HOME.x, toHome), y: lerp(r7.y, R7_HOME.y, toHome), s: lerp(r7.s, 52, toHome) };
  // line 6: lifted out of the bucket and revived on node-a's place; line 7: carried to node-c
  const R7_UP = { x: SL7[0].x + 270, y: SL7[0].y + SL7[0].h / 2 };
  const R7_C = { x: SL7[2].x + 270, y: SL7[2].y + SL7[2].h / 2 };
  const lu = smooth(lift);
  if (lift > 0) r7 = { x: lerp(r7.x, R7_UP.x, lu), y: lerp(r7.y, R7_UP.y, lu) - Math.sin(Math.PI * lu) * 30, s: lerp(r7.s, 52, lu) };
  const au = smooth(adopt);
  if (adopt > 0) r7 = { x: lerp(r7.x, R7_C.x, au), y: r7.y - Math.sin(Math.PI * au) * 50, s: r7.s };
  const asleep = Math.max(idle * (1 - seg(lift, 0.5, 1)), 0);
  const r7dim = asleep * (1 - seg(lift, 0.4, 0.9)) + g(k.dies) * (1 - seg(adopt, 0.6, 1)) * 0.8;

  // --- clock ----------------------------------------------------------------------------------------------------
  const clockO = g(k.clockIn) * (1 - g(k.clockOut));
  const minutes = 14 * 60 + 23 + 8 * g(k.hands);
  const clockPos = { x: lerp(760, 360, toHome), y: lerp(440, SHELF_Y - 2, toHome), r: lerp(72, 28, toHome) };

  // --- drawers --------------------------------------------------------------------------------------------------
  const others = g(k.others);
  const ranOut = g(k.ranOut);
  const due = g(k.due);
  const scan = g(k.scan);
  const glowAll = g(k.glowAll);
  const stillLit = g(k.stillLit) * (1 - l7out);
  const sleepU = g(k.sleep);
  // which drawers hold an entry, and how strongly
  const entries = [
    1 - smooth(ranOut), // 14:30: another cell's entry, its alarm runs in line 4
    1, // 14:31
    g(k.lit32) > 0 || g(k.file) >= 1 ? 1 : 0, // 14:32 room-7
    0,
    seg(sleepU, 0.6, 1), // 14:34 filled by line 5
    seg(sleepU, 0.75, 1), // 14:35
  ];
  const drawerEls: JSX.Element[] = [];
  if (wall > 0.01) {
    DRAWERS.forEach((d, i) => {
      const u = smooth(clamp01(wall * 1.5 - i * 0.1));
      if (u <= 0.01) return;
      const armedLit = scan > 0 ? seg(scan, i / 6, i / 6 + 0.1) * (entries[i] > 0.5 ? 1 : 0) : 0;
      const isDue = i <= D32;
      const dueDim = due * (isDue ? 0 : 1);
      const lit = Math.max(i === D32 ? g(k.lit32) : 0, armedLit * (1 - dueDim), (entries[i] > 0.5 ? stillLit : 0), entries[i] > 0.5 ? glowAll : 0);
      drawerEls.push(
        <g key={i} opacity={u}>
          {lit > 0.01 && <rect x={d.x - 6} y={d.y - 6} width={d.w + 12} height={d.h + 12} rx={14} fill="none" stroke={C.req} strokeWidth={4} opacity={lit} />}
          <rect x={d.x} y={d.y + (1 - u) * 30} width={d.w} height={d.h} rx={10} fill={mix('#163a3a', '#24504f', lit)} stroke={C.bucketHi} strokeOpacity={0.6} strokeWidth={2} />
          <text x={d.x + d.w / 2} y={d.y + 36} fontSize={30} textAnchor="middle" fill={mix('#bdeeea', '#ffffff', lit)} fontFamily={FONT.ui} fontWeight={700} opacity={1 - dueDim * 0.6}>
            {d.t}
          </text>
          <rect x={d.x + d.w / 2 - 22} y={d.y + d.h - 14} width={44} height={6} rx={3} fill={C.bucketHi} opacity={0.6} />
        </g>,
      );
    });
  }
  // other cells' entries (blank cards)
  const cardEls: JSX.Element[] = [];
  [0, 1].forEach((i) => {
    const o = others * entries[i] * (1 - due * (i <= D32 ? 0 : 1));
    const c = cardHome(i);
    cardEls.push(<WakeCard key={`o${i}`} x={c.x} y={c.y - smooth(ranOut) * (i === 0 ? 60 : 0)} w={120} h={38} o={o} />);
  });
  [4, 5].forEach((i) => {
    const c = cardHome(i);
    cardEls.push(<WakeCard key={`o${i}`} x={c.x} y={c.y} w={120} h={38} o={entries[i] * (1 - due * 0.6)} />);
  });

  // room-7's wake card: written above, filed into 14:32
  const cardU = g(k.card);
  const fileU = g(k.file);
  const newer = g(k.newer);
  const c32 = cardHome(D32);
  const cardStart = { x: 470, y: 250 };
  const cp = quad(cardStart, { x: (cardStart.x + c32.x) / 2, y: 200 }, c32, smooth(fileU));
  const cw = lerp(240, 124, smooth(fileU));
  const ch = lerp(64, 38, smooth(fileU));
  const cardText = fileU < 0.5 ? 'wake: room-7' : 'room-7';

  // --- line 5: the time bar --------------------------------------------------------------------------------------
  const barU = g(k.bar);
  const barO = barU * (1 - g(k.barOut));
  const drop = g(k.drop);
  const keep = g(k.keep);

  // --- line 7: nodes -----------------------------------------------------------------------------------------------
  const nodes7 = g(k.nodes7) * (1 - l7out * 0);
  const dies = g(k.dies);

  // --- line 8 ---------------------------------------------------------------------------------------------------
  const GATE8 = { x: 1060, y: 160, h: 120 };
  const resp = g(k.resp);
  const respOut = g(k.respOut);
  const entry = g(k.entry);

  return (
    <g>
      <CastDefs id={ID} />

      {/* the bucket */}
      <Bucket
        id={ID}
        x={BK.x}
        y={BK.y}
        w={BK.w}
        h={BK.h}
        o={base}
        glow={0.3 + glowAll * (0.4 + 0.15 * Math.sin(t * 1.6))}
        label={g(k.calendar) > 0.5 ? 'the bucket keeps the calendar' : 'bucket'}
        labelO={g(k.calendar) > 0 && g(k.calendar) < 1 ? Math.abs(g(k.calendar) - 0.5) * 2 : 1}
        labelSize={g(k.calendar) > 0.5 ? 28 : 26}
        inset={0.04}
      />

      {/* line 1: a long row of sleeping objects on the bucket's shelf */}
      {(() => {
        const f = g(k.fill);
        const out = 1 - smooth(g(k.single));
        if (f <= 0.01 || out <= 0.01) return null;
        return SHELF_ROW.map((o2, i) => {
          if (Math.abs(o2.x - R7_SHELF.x) < 30) return null;
          const u = smooth(clamp01(f * 1.5 - o2.d * 0.5));
          if (u <= 0.01) return null;
          return <CellBox key={i} id={ID} cx={o2.x} cy={SHELF_Y + (1 - u) * -40} s={28} o={u * out} dim={1} drum={false} />;
        });
      })()}

      {/* the node slab */}
      {slabO > 0.01 && (
        <NodeSlab
          id={ID}
          x={slab.x}
          y={slab.y}
          w={slab.w}
          h={slab.h}
          name={grow < 0.3 ? 'node-a' : undefined}
          nameSize={30}
          o={slabO}
          leds={t * 0.8}
          vents={false}
          dead={nodeGone}
        />
      )}
      {g0Els}
      <CanvasLayer state={s} draw={drawGrid} />

      {/* line 0 labels */}
      <Label x={R7_SLAB.x + 34} y={R7_SLAB.y + 10} text="room-7" size={28} anchor="start" o={base * (1 - seg(sink, 0, 0.3)) * (1 - grow)} />
      <Label x={140} y={SHELF_Y + 10} text="idle eviction: set CELLD_IDLE_EVICT_S" size={26} anchor="start" mono color={C.muted} o={g(k.evictTag)} />
      <Label x={R7_SHELF.x + 40} y={SHELF_Y + 10} text="just an object" size={28} anchor="start" o={g(k.objLbl)} />
      {g(k.price0) > 0.01 && (
        <g opacity={g(k.price0)} transform={`translate(${R7_SHELF.x + 40},${SHELF_Y + 40})`}>
          <path d="M0,0 L226,0 L246,22 L226,44 L0,44 Z" fill="#e2e8f0" />
          <circle cx={230} cy={22} r={5} fill="#0d1321" />
          <text x={14} y={31} fontSize={24} fill={C.ink} fontFamily={FONT.ui} fontWeight={800}>
            costs almost zero
          </text>
        </g>
      )}
      <ExampleTag x={R7_SLAB.x + 34} y={R7_SLAB.y + 50} text="an example" o={base * (1 - seg(sink, 0, 0.3)) * (1 - grow)} />

      {/* line 1 numbers */}
      <Label x={lerp(700, SLAB2.x + SLAB2.w + 24, sU)} y={lerp(96, 98, sU)} text="8 GB node" size={lerp(36, 30, sU)} anchor="start" weight={700} o={g(k.gb) * (1 - slabOut)} />
      <Label x={700} y={188} text="1,000" size={96} anchor="start" weight={800} color={C.cellRim} o={g(k.thousand) * (1 - sU) * (1 - slabOut)} />
      <Label x={700} y={228} text="resident cells" size={30} anchor="start" o={g(k.thousand) * (1 - sU) * (1 - slabOut)} />
      <Label x={700} y={270} text="about $0.05 / cell / month" size={30} anchor="start" color={C.reqHi} o={g(k.price1)} />
      {/* compact version once the slab shrinks */}
      <Label x={SLAB2.x + SLAB2.w + 24} y={140} text="1,000 resident cells" size={30} anchor="start" o={g(k.thousand) * sU * (1 - slabOut)} />
      <Label x={SLAB2.x + SLAB2.w + 24} y={186} text="node gone" size={30} anchor="start" color={C.stopHi} weight={700} o={nodeGone * (1 - slabOut)} />

      {/* line 3-8: the wall of drawers */}
      {drawerEls}
      {cardEls}
      {/* the newer entry for room-7 that replaces the old one in line 4 */}
      {newer > 0.01 && newer < 1 && <WakeCard x={c32.x} y={c32.y + (1 - smooth(newer)) * -110} w={124} h={38} text="room-7" o={seg(newer, 0, 0.2)} color="#fff7d6" />}
      {fileU >= 1 && newer > 0.01 && newer < 1 && <WakeCard x={c32.x + smooth(newer) * 0} y={c32.y + smooth(newer) * 70} w={124} h={38} text="room-7" o={1 - smooth(newer)} />}
      <WakeCard x={newer >= 1 ? c32.x : cp.x} y={newer >= 1 ? c32.y : cp.y} w={cw} h={ch} text={cardText} size={fileU < 0.5 ? 30 : 22} o={cardU * (newer > 0 && newer < 1 ? 0 : 1)} color={newer >= 1 ? '#fff7d6' : '#ffffff'} />
      {/* the run stamp on 14:30 */}
      {g(k.ran) > 0.01 && (
        <g opacity={g(k.ran) * (1 - smooth(ranOut))} transform={`translate(${cardHome(0).x},${cardHome(0).y - smooth(ranOut) * 60 + 2}) rotate(-6)`}>
          <rect x={-70} y={-18} width={140} height={34} rx={6} fill="#062418" stroke={C.ok} strokeWidth={3} />
          <text x={0} y={8} fontSize={22} textAnchor="middle" fill={C.okHi} fontFamily={FONT.ui} fontWeight={800}>
            alarm ran
          </text>
        </g>
      )}
      <Label x={640} y={274} text="removed once replaced or run" size={30} weight={700} o={g(k.rule)} />

      {/* line 7: three nodes, one dies, the waker */}
      {nodes7 > 0.01 &&
        SL7.map((sl, i) => (
          <NodeSlab
            key={i}
            id={ID}
            x={sl.x}
            y={sl.y}
            w={sl.w}
            h={sl.h}
            name={sl.name}
            nameSize={30}
            o={nodes7}
            leds={t + i * 0.3}
            vents={false}
            dead={i === 0 ? dies : 0}
            lit={i === 2 ? seg(adopt, 0.6, 1) * (1 - l7out) : 0}
          />
        ))}
      {/* room-7 itself */}
      <CellBox id={ID} cx={r7.x} cy={r7.y} s={r7.s} o={base} dim={r7dim} glow={(1 - r7dim) * 0.6} name={r7.s >= 60 ? 'room-7' : undefined} nameSize={26} drum={r7.s > 20} ring={0} />
      {asleep > 0.5 && sink > 0.5 && (
        <g opacity={(1 - seg(lift, 0, 0.3)) * 0.85}>
          {[0, 1, 2].map((j) => {
            const u = (t * 0.35 + j / 3) % 1;
            return (
              <text key={j} x={r7.x + r7.s * 0.4 + u * 26} y={r7.y - r7.s * 0.5 - u * 40} fontSize={20 + j * 3} fill="#cbd5e1" opacity={Math.sin(Math.PI * u)} fontFamily={FONT.ui} fontWeight={800}>
                z
              </text>
            );
          })}
        </g>
      )}
      <Label x={r7.x - r7.s / 2 - 12} y={r7.y + 9} text="room-7" size={26} anchor="end" o={(toHome > 0.5 ? 1 : 0) * (1 - seg(lift, 0, 0.3))} />

      {/* the clock */}
      <ClockFace x={clockPos.x} y={clockPos.y} r={clockPos.r} minutes={minutes} o={clockO} />
      <Label x={clockPos.x + clockPos.r + 18} y={clockPos.y + 12} text="alarm: 14:32" size={toHome > 0.5 ? 26 : 34} anchor="start" weight={700} color={C.reqHi} o={clockO} />
      <ExampleTag x={clockPos.x + clockPos.r + 18} y={clockPos.y + 52} text="times: an example" o={clockO * (1 - toHome)} />
      <ExampleTag x={DRAWERS[5].x + DRAWERS[5].w} y={DRAWERS[0].y + DRAWERS[0].h + 32} text="times: an example" anchor="end" o={wall} />

      {/* line 4: the balance */}
      {g(k.scale) > 0.01 && (
        (() => {
          const o = g(k.scale);
          const a = -9 * smooth(g(k.tilt)) + 0;
          const cx = 640;
          const cy = 64;
          const L = 260;
          const rad = (a * Math.PI) / 180;
          const lp = { x: cx - Math.cos(rad) * L, y: cy - Math.sin(rad) * L };
          const rp = { x: cx + Math.cos(rad) * L, y: cy + Math.sin(rad) * L };
          return (
            <g opacity={o}>
              <path d={`M${cx - 30},${cy + 170} L${cx + 30},${cy + 170} L${cx},${cy} Z`} fill="#475569" />
              <line x1={lp.x} y1={lp.y} x2={rp.x} y2={rp.y} stroke="#cbd5e1" strokeWidth={8} strokeLinecap="round" />
              <circle cx={cx} cy={cy} r={9} fill="#e2e8f0" />
              {[lp, rp].map((p, j) => (
                <g key={j}>
                  <line x1={p.x} y1={p.y} x2={p.x - 70} y2={p.y + 60} stroke="#94a3b8" strokeWidth={2} />
                  <line x1={p.x} y1={p.y} x2={p.x + 70} y2={p.y + 60} stroke="#94a3b8" strokeWidth={2} />
                  <path d={`M${p.x - 84},${p.y + 60} Q${p.x},${p.y + 92} ${p.x + 84},${p.y + 60} Z`} fill="#cbd5e1" />
                </g>
              ))}
              <WakeCard x={lp.x} y={lp.y + 46} w={96} h={30} o={1} />
              <rect x={rp.x - 46} y={rp.y + 30} width={92} height={32} rx={6} fill="none" stroke="#e2e8f0" strokeWidth={3} strokeDasharray="6 5" />
            </g>
          );
        })()
      )}
      {(() => {
        const a = (-9 * smooth(g(k.tilt)) * Math.PI) / 180;
        const ly = 64 - Math.sin(a) * 260;
        const ry = 64 + Math.sin(a) * 260;
        return (
          <g>
            <Label x={380} y={ly + 136} text="stale entry:" size={28} o={g(k.staleLbl)} />
            <Label x={380} y={ly + 170} text="one spurious wake" size={28} color={C.reqHi} o={g(k.staleLbl)} />
            <Label x={900} y={ry + 136} text="missing entry:" size={28} o={g(k.missLbl)} />
            <Label x={900} y={ry + 174} text="lost alarm" size={36} color={C.stopHi} weight={800} o={g(k.missLbl)} />
          </g>
        );
      })()}

      {/* line 5: the time bar, resident cells and sleepers */}
      {barO > 0.01 && (
        <g opacity={barO}>
          <NodeSlab id={ID} x={SLAB5.x} y={SLAB5.y} w={SLAB5.w} h={SLAB5.h} o={1} leds={t} vents={false} lit={g(k.keep)} />
          <Label x={SLAB5.x + 22} y={SLAB5.y + 42} text="within 1 hour: stay resident" size={28} anchor="start" o={g(k.keepLbl)} />
          <line x1={BAR.x0} y1={BAR.y} x2={lerp(BAR.x0, BAR.x1, barU)} y2={BAR.y} stroke="#e2e8f0" strokeWidth={5} strokeLinecap="round" />
          <line x1={BAR.mark} y1={BAR.y - 26} x2={BAR.mark} y2={BAR.y + 18} stroke={C.req} strokeWidth={5} opacity={seg(barU, 0.5, 0.6)} />
          <Label x={BAR.mark + 14} y={BAR.y - 12} text="1 hour" size={28} anchor="start" weight={700} color={C.reqHi} o={seg(barU, 0.5, 0.7)} />
          <Label x={BAR.x0} y={BAR.y - 14} text="now" size={24} anchor="start" color={C.muted} o={seg(barU, 0, 0.2)} />
          <Label x={1140} y={110} text="further out: sleep" size={30} anchor="end" o={seg(sleepU, 0, 0.3)} />
          <Label x={1140} y={152} text="one hour by default" size={24} anchor="end" color={C.muted} o={seg(sleepU, 0, 0.3)} />
          <Label x={SLAB5.x + 22} y={SLAB5.y + 84} text="waking costs more than staying" size={24} anchor="start" color="#cbd5e1" o={g(k.costLbl)} />
          {ALARMS.map((al, j) => {
            const du = smooth(clamp01(drop * 1.6 - j * 0.2));
            if (du <= 0.01) return null;
            const y = lerp(BAR.y - 70, BAR.y - 2, du);
            const out: JSX.Element[] = [];
            if (al.within) {
              const ku = smooth(clamp01(keep * 1.4 - j * 0.3));
              const from = { x: al.x, y: SHELF_Y };
              const to = al.cell!;
              out.push(<CellBox key={`c${j}`} id={ID} cx={lerp(from.x, to.x, ku)} cy={lerp(from.y, to.y + 20, ku)} s={44} glow={ku * 0.6} />);
              out.push(<ClockFace key={`k${j}`} x={al.x} y={y - 16} r={14} minutes={14 * 60 + 40 + j * 10} o={du} />);
            } else {
              const su = smooth(clamp01(sleepU * 1.4 - (j - 2) * 0.3));
              out.push(<CellBox key={`c${j}`} id={ID} cx={al.x} cy={SHELF_Y} s={44} dim={1} />);
              const c = cardHome(al.drawer!);
              const p = quad({ x: al.x, y: y - 16 }, { x: al.x, y: 300 }, c, su);
              out.push(<ClockFace key={`k${j}`} x={p.x} y={p.y} r={14} minutes={16 * 60 + j * 20} o={du * (1 - seg(su, 0.7, 1))} />);
            }
            return <g key={j}>{out}</g>;
          })}
        </g>
      )}

      {/* line 6: the sweep */}
      {scan > 0.01 && scan < 0.999 && (
        <rect x={lerp(DRAWERS[0].x - 30, DRAWERS[5].x + DRAWERS[5].w + 10, scan)} y={DRAWERS[0].y - 16} width={20} height={DRAWERS[0].h + 32} rx={10} fill={C.req} opacity={0.6} />
      )}
      <Label x={DRAWERS[5].x + DRAWERS[5].w} y={DRAWERS[0].y - 16} text="armed minutes" size={28} anchor="end" weight={700} color={C.reqHi} o={g(k.armedLbl)} />
      {due > 0.01 && (
        <g opacity={due * (1 - g(k.l7out))}>
          <line x1={DRAWERS[D32].x + DRAWERS[D32].w + 6} y1={DRAWERS[0].y - 40} x2={DRAWERS[D32].x + DRAWERS[D32].w + 6} y2={DRAWERS[0].y + DRAWERS[0].h + 10} stroke="#ffffff" strokeWidth={3} strokeDasharray="6 6" />
          <Label x={DRAWERS[D32].x + DRAWERS[D32].w + 18} y={DRAWERS[0].y - 18} text="now 14:32" size={26} anchor="start" o={1} />
        </g>
      )}
      <Label x={DRAWERS[0].x + 230} y={DRAWERS[0].y - 18} text="due ones only" size={28} anchor="start" color="#ffffff" weight={700} o={g(k.dueLbl) * 0} />
      {g(k.fan) > 0.01 &&
        (() => {
          const f = g(k.fan);
          const src = { x: 640, y: 210 };
          const lines: JSX.Element[] = [];
          for (let j = 0; j < 16; j++) {
            const target = DRAWERS[j % 3];
            const tx = target.x + 20 + ((j * 37) % 106);
            const ty = target.y + 4;
            lines.push(<line key={j} x1={src.x} y1={src.y} x2={lerp(src.x, tx, f)} y2={lerp(src.y, ty, f)} stroke={C.reqHi} strokeWidth={2} opacity={0.75} />);
          }
          return (
            <g>
              {lines}
              <circle cx={src.x} cy={src.y} r={12} fill={C.req} />
              <Label x={src.x + 24} y={src.y - 8} text="up to 16 at once" size={30} anchor="start" weight={700} color={C.reqHi} />
              <Label x={src.x - 24} y={src.y - 8} text="due ones only" size={28} anchor="end" weight={700} o={g(k.dueLbl)} />
            </g>
          );
        })()}
      <Bell x={r7.x + r7.s / 2 + 40} y={r7.y - 6} s={0.9} o={g(k.bell)} ring={t} />
      <Label x={r7.x + r7.s / 2 + 90} y={r7.y + 10} text="alarm fires" size={30} anchor="start" weight={700} color={C.reqHi} o={g(k.bell)} />

      <Label x={SL7[0].x + SL7[0].w / 2} y={SL7[0].y + SL7[0].h + 40} text="node dead" size={28} color={C.stopHi} weight={700} o={dies * (1 - l7out)} />
      <Label x={DRAWERS[3].x + 20} y={DRAWERS[0].y - 18} text="entries still in the bucket" size={26} anchor="start" color={C.reqHi} o={stillLit * 0} />
      {g(k.waker) > 0.01 && (
        <g opacity={g(k.waker) * (1 - l7out)}>
          <rect x={SL7[1].x + 220} y={SL7[1].y + 18} width={116} height={38} rx={19} fill={C.req} />
          <text x={SL7[1].x + 278} y={SL7[1].y + 45} fontSize={24} textAnchor="middle" fill="#2a1a00" fontFamily={FONT.ui} fontWeight={800}>
            waker
          </text>
          {g(k.beam) > 0.01 && (
            <path
              d={`M${SL7[1].x + 278},${SL7[1].y + 56} L${lerp(SL7[1].x + 278, c32.x - 40, g(k.beam))},${lerp(SL7[1].y + 56, c32.y - 22, g(k.beam))} L${lerp(SL7[1].x + 278, c32.x + 40, g(k.beam))},${lerp(SL7[1].y + 56, c32.y - 22, g(k.beam))} Z`}
              fill={C.req}
              opacity={0.28}
            />
          )}
          <Label x={SL7[1].x + 300} y={240} text="waker finds the orphans" size={28} anchor="start" weight={700} color={C.reqHi} o={g(k.wakerLbl)} />
        </g>
      )}
      <Label x={SL7[2].x + SL7[2].w / 2} y={SL7[2].y + SL7[2].h + 40} text="healthy node adopts" size={28} color={C.okHi} weight={700} o={g(k.adoptLbl) * (1 - l7out)} />

      {/* line 8: the answer waits for its entry */}
      {resp > 0.01 && (
        <g>
          <Gate x={GATE8.x} y={GATE8.y} h={GATE8.h} open={g(k.gateOpen)} thick={22} o={seg(resp, 0, 0.3)} />
          <ReqDot id={ID} x={respOut > 0 ? lerp(GATE8.x - 40, 1200, smooth(respOut)) : lerp(820, GATE8.x - 40, smooth(resp))} y={GATE8.y + GATE8.h - 24} r={18} o={1 - seg(respOut, 0.85, 1)} />
          <Check x={GATE8.x + 90} y={GATE8.y + 40} r={14} p={seg(respOut, 0.6, 1)} width={6} />
          <Label x={GATE8.x - 40} y={GATE8.y + 70} text="entry first, then the answer" size={28} anchor="end" weight={700} o={seg(resp, 0.2, 0.6)} />
        </g>
      )}
      {entry > 0.01 && entry < 1 && (
        <WakeCard x={cardHome(3).x} y={lerp(GATE8.y + 40, cardHome(3).y, smooth(entry))} w={120} h={38} o={1} color="#fff7d6" />
      )}
      {entry >= 1 && <WakeCard x={cardHome(3).x} y={cardHome(3).y} w={120} h={38} o={1} color="#fff7d6" />}
      {g(k.zero) > 0.01 && (
        <g opacity={g(k.zero)} transform={`translate(${R7_HOME.x - 80},${SHELF_Y - 100})`}>
          <path d="M0,0 L164,0 L184,22 L164,44 L0,44 Z" fill="#e2e8f0" />
          <circle cx={168} cy={22} r={5} fill="#0d1321" />
          <text x={14} y={31} fontSize={24} fill={C.ink} fontFamily={FONT.ui} fontWeight={800}>
            almost zero
          </text>
        </g>
      )}
      {g(k.zero) > 0.01 && <CellBox id={ID} cx={R7_HOME.x + 140} cy={SHELF_Y} s={40} dim={1} o={g(k.zero)} />}
      <Bell x={cardHome(D32).x} y={DRAWERS[0].y - 46} s={0.8} o={g(k.bell8)} ring={t} />
    </g>
  );
}
export const vizScene = () => scene;

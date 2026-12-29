// Koa.js, chapter 3: two middleware cut into in and out halves; await parks each out half as a floating pending card,
// the request turns at the floor, the cards snap back, and the tape reads 1, 2, 3, 4.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER_LOOK,
  ArcLabel,
  Backlight,
  Band,
  Clock,
  Dot,
  Floor,
  Hollow,
  K,
  MUTED,
  SLATE_LOOK,
  TEXT,
  Txt,
  arcD,
  clamp01,
  font,
  lerp,
  polar,
  qIn,
  qOut,
  seg,
  tripD,
  tripXY,
} from './cast';
import type { BandLook, Trip } from './cast';

const voice = voiceTrack(recording);
const on = (l: number, w: string) => voice.on(l, w);

// ------------------------------------------------------------------ layout

const CX = 640;
const CY = 400;
const R_HOLLOW = 95;
const SAND_LOOK: BandLook = { base: '#b49c72', light: '#e6d5b0', dark: '#5a4a30' };
const ONE = { r0: 190, r1: 288 };
const TWO = { r0: R_HOLLOW, r1: 190 };
const MID1 = (ONE.r0 + ONE.r1) / 2;
const MID2 = (TWO.r0 + TWO.r1) / 2;
const GAP = 5; // the seam between the in half and the out half
const LIFT = { x: 74, y: -38 }; // where a parked out half floats
const TRIP: Trip = { cx: CX, cy: CY, aIn: 150, aOut: 30, r0: 420 };
const A_IN_LBL = 133;
const A_OUT_LBL = 47;
const TAPE = { x: 432, y: 424, w: 92, gap: 12, h: 62 };
const slotX = (k: number) => TAPE.x + k * (TAPE.w + TAPE.gap) + TAPE.w / 2;
const RING_COLOR = ['#9bb3c4', '#e6d5b0'];
// which ring pushes each number: 1 and 4 by one, 2 and 3 by two
const PUSHES = [
  { v: 1, ring: 0, half: 'in' as const },
  { v: 2, ring: 1, half: 'in' as const },
  { v: 3, ring: 1, half: 'out' as const },
  { v: 4, ring: 0, half: 'out' as const },
];
const discXY = (ring: number, half: 'in' | 'out'): [number, number] =>
  polar(CX, CY, ring === 0 ? MID1 : MID2, half === 'in' ? A_IN_LBL : A_OUT_LBL);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the question
  const namesU = tl.channel('namesU', 0);
  const inSlots = tl.channel('inSlots', 0);
  const outSlots = tl.channel('outSlots', 0);
  const tapeU = tl.channel('tapeU', 0);
  const askU = tl.channel('askU', 0);
  tl.tween(namesU, 1, { at: on(0, 'two') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(inSlots, 1, { at: on(0, 'before') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(outSlots, 1, { at: on(0, 'after') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(tapeU, 1, { at: on(0, 'what') - 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(askU, 1, { at: on(0, 'order') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(askU, 0, { at: voice.at(1) + 0.4, dur: 0.4, ease: ease.enter });

  // line 1: the program from Koa's tests
  const testU = tl.channel('testU', 0);
  tl.tween(testU, 1, { at: on(1, 'test') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(testU, 0, { at: voice.at(2) + 0.6, dur: 0.4, ease: ease.enter });
  const digit = PUSHES.map((p) => tl.channel(`digit${p.v}`, 0));
  tl.tween(digit[0], 1, { at: on(1, 'pushes') - 0.1, dur: 0.45, ease: ease.pop });
  tl.tween(digit[3], 1, { at: on(1, 'pushes#2') - 0.1, dur: 0.45, ease: ease.pop });
  tl.tween(digit[1], 1, { at: on(1, 'pushes#3') - 0.1, dur: 0.45, ease: ease.pop });
  tl.tween(digit[2], 1, { at: on(1, 'pushes#4') - 0.1, dur: 0.45, ease: ease.pop });
  const code1 = tl.channel('code1', 0);
  const code2 = tl.channel('code2', 0);
  tl.tween(code1, 1, { at: on(1, 'Middleware') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(code2, 1, { at: on(1, 'Middleware#2') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(code1, 0, { at: voice.at(2) + 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(code2, 0, { at: voice.at(2) + 0.6, dur: 0.4, ease: ease.enter });

  // the request
  const trip = tl.channel('trip', 0);
  const dotU = tl.channel('dotU', 0);
  const lit1in = tl.channel('lit1in', 0);
  const lit1out = tl.channel('lit1out', 0);
  const lit2in = tl.channel('lit2in', 0);
  const lit2out = tl.channel('lit2out', 0);
  const drop = PUSHES.map((p) => tl.channel(`drop${p.v}`, 0)); // 0 on the ring, 1 on the tape

  // line 2: into one; push 1; await
  tl.tween(dotU, 1, { at: on(2, 'request') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(trip, qIn(TRIP, MID1), { at: on(2, 'enters') - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(lit1in, 1, { at: on(2, 'outer'), dur: 0.5, ease: ease.enter });
  tl.tween(drop[0], 1, { at: on(2, 'Push') - 0.05, dur: 0.9, ease: ease.move });
  const door1 = tl.channel('door1', 0);
  tl.tween(door1, 1, { at: on(2, 'hits') - 0.1, dur: 0.4, ease: ease.enter });

  // line 3: pause, park the rest
  const pause1 = tl.channel('pause1', 0);
  const park1 = tl.channel('park1', 0);
  tl.tween(pause1, 1, { at: on(3, 'pauses') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(park1, 1, { at: on(3, 'parks') - 0.1, dur: 1.1, ease: ease.move });
  const restU = tl.channel('restU', 0);
  tl.tween(restU, 1, { at: on(3, 'everything') - 0.1, dur: 0.5, ease: ease.enter });
  const promiseU = tl.channel('promiseU', 0);
  tl.tween(promiseU, 1, { at: on(3, 'pending') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: down a level; push 2; park two
  tl.tween(lit1in, 0.25, { at: on(4, 'drops'), dur: 0.5, ease: ease.enter });
  tl.tween(trip, qIn(TRIP, MID2), { at: on(4, 'Control') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(lit2in, 1, { at: on(4, 'drops'), dur: 0.5, ease: ease.enter });
  tl.tween(drop[1], 1, { at: on(4, 'push') - 0.05, dur: 0.9, ease: ease.move });
  const door2 = tl.channel('door2', 0);
  tl.tween(door2, 1, { at: on(4, 'awaits') - 0.2, dur: 0.4, ease: ease.enter });
  const park2 = tl.channel('park2', 0);
  tl.tween(park2, 1, { at: on(4, 'parks') - 0.1, dur: 1.0, ease: ease.move });

  // line 5: dispatch(2) is past the end; resolved floor; turnaround
  const dialU = tl.channel('dialU', 0);
  const needle = tl.channel('needle', 1);
  tl.tween(dialU, 1, { at: on(5, 'dispatch') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(needle, 2, { at: on(5, 'index') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(trip, qIn(TRIP, 52), { at: on(5, 'two') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lit2in, 0.25, { at: on(5, 'two'), dur: 0.5, ease: ease.enter });
  const endU = tl.channel('endU', 0);
  tl.tween(endU, 1, { at: on(5, 'exhausted') - 0.1, dur: 0.5, ease: ease.enter });
  const resolved = tl.channel('resolved', 0);
  tl.tween(resolved, 1, { at: on(5, 'already') - 0.1, dur: 0.7, ease: ease.enter });
  const floorLit = tl.channel('floorLit', 0);
  tl.tween(floorLit, 1, { at: on(5, 'floor') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(trip, qOut(TRIP, 52), { at: on(5, 'turnaround') - 0.1, dur: 1.0, ease: ease.move });
  const turnU = tl.channel('turnU', 0);
  tl.tween(turnU, 1, { at: on(5, 'turnaround') - 0.1, dur: 0.5, ease: ease.enter });

  // line 6: climb; two wakes; push 3
  const l5Out = tl.channel('l5Out', 0);
  tl.tween(l5Out, 1, { at: voice.at(6) + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(trip, qOut(TRIP, MID2), { at: on(6, 'climbs') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(park2, 0, { at: on(6, 'wakes') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(lit2out, 1, { at: on(6, 'wakes'), dur: 0.5, ease: ease.enter });
  tl.tween(drop[2], 1, { at: on(6, 'push') - 0.05, dur: 0.9, ease: ease.move });

  // line 7: one wakes; push 4; the tape reads; nested
  tl.tween(lit2out, 0.25, { at: on(7, 'Then'), dur: 0.5, ease: ease.enter });
  tl.tween(trip, qOut(TRIP, MID1), { at: on(7, 'Then') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(park1, 0, { at: on(7, 'wakes') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(lit1out, 1, { at: on(7, 'wakes'), dur: 0.5, ease: ease.enter });
  tl.tween(drop[3], 1, { at: on(7, 'push') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(restU, 0, { at: on(7, 'wakes'), dur: 0.5, ease: ease.enter });
  tl.tween(promiseU, 0, { at: on(7, 'wakes'), dur: 0.5, ease: ease.enter });
  tl.tween(pause1, 0, { at: on(7, 'wakes'), dur: 0.4, ease: ease.enter });
  tl.tween(door1, 0, { at: on(7, 'wakes'), dur: 0.4, ease: ease.enter });
  tl.tween(door2, 0, { at: on(6, 'wakes'), dur: 0.4, ease: ease.enter });
  const read = tl.channel('read', 0);
  tl.tween(read, 1, { at: on(7, 'one#2') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(read, 2, { at: on(7, 'two') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(read, 3, { at: on(7, 'three') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(read, 4, { at: on(7, 'four#2') - 0.05, dur: 0.3, ease: ease.enter });
  const nestU = tl.channel('nestU', 0);
  tl.tween(nestU, 1, { at: on(7, 'first') - 0.1, dur: 1.0, ease: ease.draw });

  // line 8: the logger
  const tapeOut = tl.channel('tapeOut', 0);
  tl.tween(tapeOut, 1, { at: on(8, 'pipeline'), dur: 0.6, ease: ease.enter });
  tl.tween(lit1out, 0, { at: on(8, 'pipeline'), dur: 0.5, ease: ease.enter });
  const amber = tl.channel('amber', 0);
  tl.tween(amber, 1, { at: on(8, 'logger') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(dotU, 0, { at: on(8, 'pipeline'), dur: 0.3, ease: ease.enter });
  tl.tween(trip, qIn(TRIP, MID1), { at: on(8, 'pipeline') + 0.35, dur: 0.01 });
  tl.tween(dotU, 1, { at: on(8, 'readme') - 0.1, dur: 0.3, ease: ease.enter });
  const clockU = tl.channel('clockU', 0);
  tl.tween(clockU, 1, { at: on(8, 'starts') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(trip, qOut(TRIP, MID1), { at: on(8, 'awaits') - 0.1, dur: 1.3, ease: ease.move });
  const msU = tl.channel('msU', 0);
  tl.tween(msU, 1, { at: on(8, 'measures') - 0.1, dur: 0.6, ease: ease.draw });

  // line 9: forget an await
  const l8Out = tl.channel('l8Out', 0);
  tl.tween(l8Out, 1, { at: voice.at(9) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(dotU, 0, { at: voice.at(9) - 0.2, dur: 0.3, ease: ease.enter });
  tl.tween(trip, qIn(TRIP, MID1), { at: voice.at(9) + 0.15, dur: 0.01 });
  tl.tween(dotU, 1, { at: voice.at(9) + 0.2, dur: 0.3, ease: ease.enter });
  const strike = tl.channel('strike', 0);
  tl.tween(strike, 1, { at: on(9, 'Forget') - 0.05, dur: 0.5, ease: ease.draw });
  const warnU = tl.channel('warnU', 0);
  tl.tween(warnU, 1, { at: on(9, 'warns') - 0.1, dur: 0.5, ease: ease.pop });
  const early = tl.channel('early', 0); // the response leaving
  tl.tween(early, 1, { at: on(9, 'response') - 0.1, dur: 1.2, ease: ease.move });
  const ghost = tl.channel('ghost', 0); // the rest of the chain, still running
  tl.tween(ghost, 1, { at: on(9, 'response') - 0.1, dur: 3.0, ease: ease.linear });
  const l9Out = tl.channel('l9Out', 0);
  tl.tween(l9Out, 1, { at: voice.at(10) - 0.2, dur: 0.5, ease: ease.enter });

  // line 10: downstream / upstream
  const downU = tl.channel('downU', 0);
  const upU = tl.channel('upU', 0);
  tl.tween(downU, 1, { at: on(10, 'Downstream') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(upU, 1, { at: on(10, 'upstream') - 0.1, dur: 1.0, ease: ease.draw });
  const firstU = tl.channel('firstU', 0);
  const secondU = tl.channel('secondU', 0);
  tl.tween(firstU, 1, { at: on(10, 'First') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(secondU, 1, { at: on(10, 'second') - 0.1, dur: 0.5, ease: ease.enter });
  const l10Out = tl.channel('l10Out', 0);
  tl.tween(l10Out, 1, { at: voice.at(11) - 0.1, dur: 0.5, ease: ease.enter });

  // line 11: whoever runs first has the last word
  const last = tl.channel('last', 0); // a fresh trip: 0 entering .. 2 out
  tl.tween(last, 2, { at: on(11, 'halves') - 0.1, dur: 2.4, ease: ease.move });
  const firstWord = tl.channel('firstWord', 0);
  tl.tween(firstWord, 1, { at: on(11, 'runs') - 0.1, dur: 0.5, ease: ease.enter });
  const lastWord = tl.channel('lastWord', 0);
  tl.tween(lastWord, 1, { at: on(11, 'last') - 0.1, dur: 0.5, ease: ease.pop });
  const errArrow = tl.channel('errArrow', 0);
  tl.tween(errArrow, 1, { at: on(11, 'exactly') - 0.1, dur: 0.9, ease: ease.draw });

  return {
    tl, cam, life, namesU, inSlots, outSlots, tapeU, askU, testU, digit, code1, code2, trip, dotU, lit1in, lit1out,
    lit2in, lit2out, drop, door1, pause1, park1, restU, promiseU, door2, park2, dialU, needle, endU, resolved,
    floorLit, turnU, l5Out, read, nestU, tapeOut, amber, clockU, msU, l8Out, strike, warnU, early, ghost, l9Out,
    downU, upU, firstU, secondU, l10Out, last, firstWord, lastWord, errArrow,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ render

function Disc({ x, y, v, u, empty, ring }: { x: number; y: number; v: number; u: number; empty: number; ring: number }) {
  if (empty <= 0.001) return null;
  const k = 0.6 + 0.4 * clamp01(empty);
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={clamp01(empty)}>
      <circle r={27} fill={u > 0.5 ? K.paper : '#0e1820'} stroke={ring === 0 ? '#dfe9f0' : K.paper} strokeWidth={3} strokeDasharray={u > 0.5 ? undefined : '6 5'} />
      {u > 0.001 && (
        <text y={12} fontSize={34} fontWeight={900} fill={K.ink} textAnchor="middle" fontFamily={font.ui} opacity={clamp01(u)}>
          {String(v)}
        </text>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const namesU = n(scene.namesU);
  const amber = n(scene.amber);
  const park1 = n(scene.park1);
  const park2 = n(scene.park2);
  const l9Out = n(scene.l9Out);
  const ghostP = n(scene.ghost);
  const stillRunning = ghostP > 0.001 && ghostP < 0.999 ? 1 : 0;
  const lit = {
    oneIn: n(scene.lit1in),
    oneOut: n(scene.lit1out),
    twoIn: n(scene.lit2in) + stillRunning * (0.6 + 0.4 * Math.sin(life * 6)) * (1 - l9Out),
    twoOut: n(scene.lit2out) + seg(ghostP, 0.62, 0.75) * (1 - l9Out),
  };
  const firstU = n(scene.firstU) * (1 - n(scene.l10Out));
  const secondU = n(scene.secondU) * (1 - n(scene.l10Out));
  const lastP = n(scene.last);
  if (lastP > 0.001) {
    lit.oneIn = Math.max(lit.oneIn, 1 - Math.abs(lastP - 0.45) * 4);
    lit.twoIn = Math.max(lit.twoIn, 1 - Math.abs(lastP - 0.75) * 5);
    lit.twoOut = Math.max(lit.twoOut, 1 - Math.abs(lastP - 1.25) * 5);
    lit.oneOut = Math.max(lit.oneOut, seg(lastP, 1.35, 1.6));
  }
  lit.oneIn = Math.max(lit.oneIn, firstU);
  lit.twoIn = Math.max(lit.twoIn, firstU);
  lit.oneOut = Math.max(lit.oneOut, secondU);
  lit.twoOut = Math.max(lit.twoOut, secondU);
  const oneLook = amber > 0.5 ? AMBER_LOOK : SLATE_LOOK;
  const tapeU = n(scene.tapeU) * (1 - n(scene.tapeOut));
  const sheen = 90 + 70 * Math.sin(life * 0.33);
  const bobCard = Math.sin(life * 1.6) * 4;
  const drops = scene.drop.map((c) => n(c));
  const digits = scene.digit.map((c) => n(c));
  const readN = n(scene.read);
  const digitsOut = n(scene.tapeOut);

  // the dot
  const lastTrip: Trip = TRIP;
  let [dx, dy] = tripXY(TRIP, n(scene.trip));
  let dotO = n(scene.dotU);
  if (lastP > 0.001) {
    const q = lerp(qIn(lastTrip, 360), qOut(lastTrip, 360), lastP / 2);
    [dx, dy] = tripXY(lastTrip, q);
    dotO = 1 - seg(lastP, 1.85, 2);
  }
  const early = n(scene.early);
  if (early > 0.001 && l9Out < 0.999) {
    const [sx, sy] = polar(CX, CY, MID1, TRIP.aIn);
    const ex = 1110;
    const ey = 300;
    const u = clamp01(early);
    // an arc over the top of the onion, out to the right
    dx = (1 - u) * (1 - u) * sx + 2 * u * (1 - u) * CX + u * u * ex;
    dy = (1 - u) * (1 - u) * sy + 2 * u * (1 - u) * 40 + u * u * ey;
    dotO *= 1 - l9Out;
  }
  dy += Math.sin(life * 2.1) * 2.5;

  const parkFor = (ring: number) => (ring === 0 ? park1 : park2);
  const outShift = (ring: number) => {
    const p = parkFor(ring);
    return { x: GAP + LIFT.x * p, y: LIFT.y * p + bobCard * p, ghost: p * 0.75 };
  };
  const o1 = outShift(0);
  const o2 = outShift(1);

  return (
    <Camera {...s.get(scene.cam)}>
      <Backlight id="koa-3-back" cx={CX} cy={CY - 120} r={560} color={amber > 0.5 ? K.amber : '#6f8da3'} />
      <Floor cx={CX} cy={CY} half={420} />
      {n(scene.floorLit) > 0.001 && (
        <line x1={CX - 360} y1={CY} x2={CX + 360} y2={CY} stroke={K.greenLight} strokeWidth={4} opacity={0.7 * n(scene.floorLit) * (1 - n(scene.l5Out))} />
      )}
      <Hollow id="koa-3-hollow" cx={CX} cy={CY} r={R_HOLLOW} lit={n(scene.resolved) * (1 - n(scene.l5Out))} />

      {/* ring two, then ring one: in halves at rest, out halves free to float */}
      <Band id="koa-3-two-in" cx={CX} cy={CY} r0={TWO.r0} r1={TWO.r1} a0={180} a1={90} look={SAND_LOOK} glow={clamp01(lit.twoIn)} dx={-GAP} />
      <Band id="koa-3-one-in" cx={CX} cy={CY} r0={ONE.r0} r1={ONE.r1} a0={180} a1={90} look={oneLook} glow={clamp01(lit.oneIn)} dx={-GAP} />
      <Band id="koa-3-one-out" cx={CX} cy={CY} r0={ONE.r0} r1={ONE.r1} a0={90} a1={0} look={oneLook} glow={clamp01(lit.oneOut)} dx={o1.x} dy={o1.y} ghost={o1.ghost} />
      <Band id="koa-3-two-out" cx={CX} cy={CY} r0={TWO.r0} r1={TWO.r1} a0={90} a1={0} look={SAND_LOOK} glow={clamp01(lit.twoOut)} dx={o2.x} dy={o2.y} ghost={o2.ghost} />
      <path d={arcD(CX, CY, ONE.r1 + 2, sheen + 8, sheen - 8)} fill="none" stroke="#fff8e6" strokeWidth={4} strokeLinecap="round" opacity={0.45 * (1 - park1)} />

      {/* names */}
      <g opacity={namesU}>
        <ArcLabel id="koa-3-name-one" cx={CX - GAP} cy={CY} r={MID1} at={107} span={28} text={amber > 0.5 ? 'logger' : 'one'} size={32} color={amber > 0.5 ? '#2b1700' : '#0d1a24'} opacity={amber > 0.5 ? seg(amber, 0.5, 1) : 1 - seg(amber, 0, 0.5)} />
        <ArcLabel id="koa-3-name-two" cx={CX - GAP} cy={CY} r={MID2} at={106} span={30} text="two" size={30} color="#2a2213" />
      </g>

      {/* the numbers each half pushes */}
      {PUSHES.map((p, k) => {
        const slots = p.half === 'in' ? n(scene.inSlots) : n(scene.outSlots);
        const [x, y] = discXY(p.ring, p.half);
        const sh = p.half === 'out' ? (p.ring === 0 ? o1 : o2) : { x: -GAP, y: 0, ghost: 0 };
        return <Disc key={p.v} x={x + sh.x} y={y + sh.y} v={p.v} u={digits[k]} empty={slots * (1 - digitsOut)} ring={p.ring} />;
      })}

      {/* the next doors on the in path: await */}
      {[
        { r: ONE.r0, u: n(scene.door1), pause: n(scene.pause1), strike: n(scene.strike) * (1 - l9Out) },
        { r: TWO.r0, u: n(scene.door2), pause: n(scene.door2), strike: 0 },
      ].map((d, k) => {
        if (d.u <= 0.001 && d.strike <= 0.001) return null;
        const [x, y] = polar(CX - GAP, CY, d.r, TRIP.aIn);
        return (
          <g key={k}>
            <path d={arcD(CX - GAP, CY, d.r, TRIP.aIn + 9, TRIP.aIn - 9)} fill="none" stroke={K.amberLight} strokeWidth={9} strokeLinecap="round" opacity={d.u} />
            {d.pause > 0.001 && (
              <g opacity={d.pause} transform={`translate(${x - 4},${y - 2})`}>
                <circle r={17} fill="#1a1206" stroke={K.amberLight} strokeWidth={3} />
                <rect x={-7} y={-8} width={5} height={16} fill={K.amberLight} />
                <rect x={2} y={-8} width={5} height={16} fill={K.amberLight} />
              </g>
            )}
            {d.strike > 0.001 && (
              <g opacity={Math.min(1, d.strike * 2)}>
                <path d={arcD(CX - GAP, CY, d.r, TRIP.aIn + 10, TRIP.aIn - 10)} fill="none" stroke={K.spark} strokeWidth={10} strokeLinecap="round" />
                <line x1={x - 24 * d.strike} y1={y - 24 * d.strike} x2={x + 24 * d.strike} y2={y + 24 * d.strike} stroke={K.spark} strokeWidth={7} strokeLinecap="round" />
                <line x1={x + 24 * d.strike} y1={y - 24 * d.strike} x2={x - 24 * d.strike} y2={y + 24 * d.strike} stroke={K.spark} strokeWidth={7} strokeLinecap="round" />
              </g>
            )}
          </g>
        );
      })}
      <Txt x={330} y={392} size={28} mono anchor="end" color={K.amberLight} opacity={Math.max(n(scene.door1), n(scene.door2)) * (1 - n(scene.strike))} halo>
        await next()
      </Txt>
      <Txt x={330} y={392} size={28} mono anchor="end" weight={800} color="#ff9b8f" opacity={n(scene.strike) * (1 - l9Out)} halo>
        no await
      </Txt>

      {/* line 3: what waits */}
      <Txt x={1010} y={150} size={28} anchor="start" weight={700} color={TEXT} opacity={n(scene.restU)}>
        the rest waits
      </Txt>
      <Txt x={1010} y={182} size={22} anchor="start" color={MUTED} opacity={n(scene.restU)}>
        everything after await
      </Txt>
      <Txt x={60} y={150} size={26} anchor="start" weight={700} color={TEXT} opacity={n(scene.promiseU)}>
        next()'s promise is pending:
      </Txt>
      <Txt x={60} y={182} size={22} anchor="start" color={MUTED} opacity={n(scene.promiseU)}>
        its result is still on its way
      </Txt>

      {/* the dial in the hollow: dispatch(2) */}
      {n(scene.dialU) > 0.001 && (
        <g opacity={clamp01(n(scene.dialU)) * (1 - n(scene.l5Out))}>
          {[0, 1, 2].map((k) => {
            const a = 180 - k * 90;
            const [x0, y0] = polar(CX, CY, R_HOLLOW - 6, a);
            const [x1, y1] = polar(CX, CY, R_HOLLOW - 18, a);
            return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={k === 2 ? K.greenLight : K.cream} strokeWidth={4} />;
          })}
          {(() => {
            const a = 180 - n(scene.needle) * 90;
            const [x, y] = polar(CX, CY, R_HOLLOW - 24, a);
            return <line x1={CX} y1={CY} x2={x} y2={y} stroke={K.tealRim} strokeWidth={5} strokeLinecap="round" />;
          })()}
          <Txt x={CX} y={CY - 42} size={24} mono weight={800} color={K.tealLight} opacity={1 - n(scene.resolved)} halo>
            dispatch(2)
          </Txt>
          <Txt x={CX} y={CY - 42} size={26} weight={800} color="#eafff2" opacity={n(scene.resolved) * (1 - n(scene.turnU))}>
            resolved
          </Txt>
          <Txt x={CX} y={CY - 42} size={24} weight={800} color="#eafff2" opacity={n(scene.turnU)}>
            turnaround
          </Txt>
        </g>
      )}
      <Txt x={60} y={262} size={28} mono anchor="start" weight={800} color={K.greenLight} opacity={n(scene.endU) * (1 - n(scene.l5Out))}>
        index 2
      </Txt>
      <Txt x={60} y={296} size={24} anchor="start" color={TEXT} opacity={n(scene.endU) * (1 - n(scene.l5Out))}>
        = end of the array
      </Txt>

      {/* the question and the test */}
      <Txt x={CX} y={78} size={38} weight={800} color={K.cream} opacity={n(scene.askU)}>
        What order?
      </Txt>
      <Txt x={CX} y={78} size={30} weight={700} color={K.cream} opacity={n(scene.testU)}>
        from Koa's own tests (there with .then)
      </Txt>
      <Txt x={60} y={226} size={24} mono anchor="start" color="#dfe9f0" opacity={n(scene.code1)}>
        one: push(1) … push(4)
      </Txt>
      <Txt x={60} y={262} size={24} mono anchor="start" color={K.paper} opacity={n(scene.code2)}>
        two: push(2) … push(3)
      </Txt>

      {/* the logger's clock */}
      {n(scene.clockU) > 0.001 && (
        <g opacity={clamp01(n(scene.clockU)) * (1 - l9Out * 0)}>
          {(() => {
            const t0 = on(8, 'starts');
            const t1 = on(8, 'measures');
            const hand = Math.max(0, (Math.min(life, t1) - t0) * 70);
            return <Clock x={CX} y={70} r={30} start={0} hand={hand} lit={life < t1 ? 1 : 0.4} />;
          })()}
          <Txt x={CX - 46} y={79} size={24} mono anchor="end" color={K.amberLight} opacity={1 - l9Out}>
            start = Date.now()
          </Txt>
          <Txt x={CX + 46} y={79} size={24} mono anchor="start" color={K.amberLight} opacity={n(scene.msU) * (1 - l9Out)}>
            ms = Date.now() - start
          </Txt>
          {n(scene.msU) > 0.001 && (
            <path
              d={arcD(CX, CY, ONE.r0 - 8, TRIP.aIn, TRIP.aOut)}
              fill="none"
              stroke={K.amberLight}
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray="700 700"
              strokeDashoffset={700 * (1 - n(scene.msU))}
              opacity={1 - l9Out}
            />
          )}
        </g>
      )}

      {/* line 9: the dev warning; the early response; the rest still running */}
      {n(scene.warnU) > 0.001 && (
        <g opacity={clamp01(n(scene.warnU)) * (1 - l9Out)}>
          <rect x={940} y={128} width={290} height={84} rx={14} fill="#2b2306" stroke={K.warn} strokeWidth={3} />
          <Txt x={1085} y={164} size={24} weight={800} color={K.warn}>
            ⚠ dev only warning
          </Txt>
          <Txt x={1085} y={196} size={20} color="#f4e2a8">
            missing an await or return
          </Txt>
        </g>
      )}
      {(() => {
        const e = n(scene.early) * (1 - l9Out);
        if (e <= 0.001) return null;
        return (
          <g opacity={seg(e, 0.6, 1)}>
            <Txt x={1110} y={356} size={26} weight={700} color={K.tealLight}>
              response
            </Txt>
            <Txt x={1110} y={388} size={26} weight={700} color={K.tealLight}>
              leaves early
            </Txt>
          </g>
        );
      })()}
      {ghostP > 0.001 && ghostP < 0.999 && l9Out < 0.999 && (() => {
        const q = lerp(qIn(TRIP, MID2), qOut(TRIP, MID2), ghostP);
        const [gx, gy] = tripXY(TRIP, q);
        return (
          <g opacity={0.55 * (1 - l9Out)}>
            <Dot x={gx} y={gy} r={12} />
            <Txt x={CX} y={CY + 76} size={24} color={K.paper} opacity={1}>
              still running
            </Txt>
          </g>
        );
      })()}

      {/* line 10: downstream / upstream */}
      {(() => {
        const out = 1 - n(scene.l10Out);
        const d = n(scene.downU) * out;
        const u = n(scene.upU) * out;
        const inPath = tripD(TRIP, qIn(TRIP, 380), lerp(qIn(TRIP, 380), 1, clamp01(n(scene.downU))));
        const outPath = tripD(TRIP, 1, lerp(1, qOut(TRIP, 380), clamp01(n(scene.upU))));
        const [ax, ay] = tripXY(TRIP, lerp(qIn(TRIP, 380), 1, clamp01(n(scene.downU))));
        const [bx, by] = tripXY(TRIP, lerp(1, qOut(TRIP, 380), clamp01(n(scene.upU))));
        return (
          <g>
            {d > 0.001 && (
              <g opacity={Math.min(1, d * 3)}>
                <path d={inPath} fill="none" stroke={K.tealRim} strokeWidth={16} strokeOpacity={0.25} strokeLinecap="round" />
                <path d={inPath} fill="none" stroke={K.tealRim} strokeWidth={6} strokeLinecap="round" />
                <polygon points="0,0 -22,-13 -15,0 -22,13" transform={`translate(${ax},${ay}) rotate(${-TRIP.aIn + 180})`} fill={K.tealRim} />
                <Txt x={200} y={150} size={34} weight={800} color={K.tealLight} opacity={seg(d, 0.3, 1)}>
                  downstream
                </Txt>
                <Txt x={200} y={186} size={26} color={TEXT} opacity={seg(d, 0.3, 1)}>
                  actions
                </Txt>
              </g>
            )}
            {u > 0.001 && (
              <g opacity={Math.min(1, u * 3)}>
                <path d={outPath} fill="none" stroke={K.amberLight} strokeWidth={16} strokeOpacity={0.25} strokeLinecap="round" />
                <path d={outPath} fill="none" stroke={K.amberLight} strokeWidth={6} strokeLinecap="round" />
                <polygon points="0,0 -22,-13 -15,0 -22,13" transform={`translate(${bx},${by}) rotate(${-TRIP.aOut})`} fill={K.amberLight} />
                <Txt x={1080} y={150} size={34} weight={800} color={K.amberLight} opacity={seg(u, 0.3, 1)}>
                  upstream
                </Txt>
                <Txt x={1080} y={186} size={26} color={TEXT} opacity={seg(u, 0.3, 1)}>
                  filter the response
                </Txt>
              </g>
            )}
            <Txt x={200} y={330} size={28} weight={700} color={TEXT} opacity={firstU}>
              first half: in
            </Txt>
            <Txt x={1080} y={330} size={28} weight={700} color={TEXT} opacity={secondU}>
              second half: out
            </Txt>
          </g>
        );
      })()}

      {/* line 11 */}
      <Txt x={250} y={250} size={28} weight={700} color={K.amberLight} opacity={n(scene.firstWord)}>
        runs first
      </Txt>
      {(() => {
        const l = n(scene.lastWord);
        if (l <= 0.001) return null;
        const [x, y] = polar(CX, CY, MID1, 50);
        return (
          <g opacity={clamp01(l)} transform={`translate(${x + 90},${y - 70})`}>
            <path d="M-98,-32 h196 a14,14 0 0 1 14,14 v40 a14,14 0 0 1 -14,14 h-150 l-30,26 l4,-26 h-20 a14,14 0 0 1 -14,-14 v-40 a14,14 0 0 1 14,-14 z" fill={K.paper} />
            <text y={10} fontSize={28} fontWeight={800} fill={K.ink} textAnchor="middle" fontFamily={font.ui}>
              last word
            </text>
          </g>
        );
      })()}
      {(() => {
        const a = n(scene.errArrow);
        if (a <= 0.001) return null;
        const [x0, y0] = polar(CX, CY, ONE.r1 + 14, 20);
        const x1 = lerp(x0, 1150, a);
        return (
          <g>
            <line x1={x0} y1={y0} x2={x1} y2={y0} stroke={K.spark} strokeWidth={6} strokeLinecap="round" />
            <polygon points={`${x1 + 16},${y0} ${x1 - 4},${y0 - 12} ${x1 - 4},${y0 + 12}`} fill={K.spark} />
            <Txt x={(x0 + 1150) / 2 + 10} y={y0 + 44} size={26} weight={700} color="#ff9b8f" opacity={seg(a, 0.5, 1)}>
              errors: chapter 5
            </Txt>
          </g>
        );
      })()}

      {/* the tape */}
      {tapeU > 0.001 && (
        <g opacity={tapeU}>
          <path
            d={`M${TAPE.x - 30},${TAPE.y - 6} L${TAPE.x + 4 * (TAPE.w + TAPE.gap) + 18},${TAPE.y - 6} l8,12 l-8,12 l8,12 l-8,12 l8,12 l-8,${TAPE.h - 48} L${TAPE.x - 30},${TAPE.y + TAPE.h + 6} l-8,-12 l8,-12 l-8,-12 l8,-12 l-8,-12 z`}
            fill={K.paper}
            opacity={0.95}
          />
          {[0, 1, 2, 3].map((k) => {
            const p = PUSHES[k];
            const x = slotX(k);
            const landed = drops[k] >= 0.999;
            const glow = clamp01(readN - k) * (1 - clamp01(readN - k - 1) * 0.6);
            return (
              <g key={k}>
                <rect x={x - TAPE.w / 2} y={TAPE.y + 4} width={TAPE.w} height={TAPE.h - 8} rx={8} fill={glow > 0.01 ? (p.ring === 0 ? '#c9d8e3' : '#efe2c3') : '#e9e4d8'} stroke={p.ring === 0 ? '#5d7486' : '#8a7550'} strokeWidth={landed ? 3 : 2} strokeDasharray={landed ? undefined : '6 5'} />
                {!landed && (
                  <text x={x} y={TAPE.y + 46} fontSize={36 + 4 * Math.sin(life * 3 + k)} fontWeight={800} fill="#8a8374" textAnchor="middle" fontFamily={font.ui}>
                    ?
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}
      {/* the numbers falling from the rings onto the tape */}
      {PUSHES.map((p, k) => {
        const u = drops[k];
        if (u <= 0.001 || tapeU <= 0.001) return null;
        const [x0, y0] = discXY(p.ring, p.half);
        const sh = p.half === 'out' ? (p.ring === 0 ? o1 : o2) : { x: -GAP, y: 0 };
        const x1 = slotX(k);
        const y1 = TAPE.y + 47;
        const x = lerp(x0 + sh.x, x1, u);
        const y = lerp(y0 + sh.y, y1, u) - Math.sin(Math.PI * u) * 60;
        const glow = clamp01(readN - k);
        return (
          <text key={p.v} x={x} y={y} fontSize={lerp(34, 46, u)} fontWeight={900} fill={K.ink} textAnchor="middle" fontFamily={font.ui} opacity={tapeU} style={u < 0.999 ? { paintOrder: 'stroke', stroke: K.paper, strokeWidth: 6 } : undefined}>
            {String(p.v)}
            {glow > 0 && null}
          </text>
        );
      })}
      {/* first in, last out: nested arcs under the tape */}
      {(() => {
        const nU = n(scene.nestU) * tapeU;
        if (nU <= 0.001) return null;
        const y = TAPE.y + TAPE.h + 4;
        const arc = (a: number, b: number, depth: number, col: string) => {
          const xa = slotX(a);
          const xb = slotX(b);
          return <path d={`M${xa},${y} C${xa},${y + depth} ${xb},${y + depth} ${xb},${y}`} fill="none" stroke={col} strokeWidth={5} strokeDasharray="600 600" strokeDashoffset={600 * (1 - nU)} />;
        };
        return (
          <g>
            {arc(0, 3, 52, RING_COLOR[0])}
            {arc(1, 2, 28, RING_COLOR[1])}
            <Txt x={TAPE.x + 4 * (TAPE.w + TAPE.gap) + 40} y={TAPE.y + 44} size={28} anchor="start" weight={800} color={K.cream} opacity={seg(nU, 0.4, 1)}>
              in first, out last
            </Txt>
          </g>
        );
      })()}

      <Dot x={dx} y={dy} r={16} opacity={dotO} />
    </Camera>
  );
}

export const vizScene = () => scene;

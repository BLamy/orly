// Koa.js, chapter 2: use pushes functions into a flat strip; compose curls the strip into the onion, and dispatch(i)
// walks it ring by ring through handmade next doors to the calm empty centre.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER_LOOK,
  Backlight,
  CREAM_LOOK,
  Chip,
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
  seg,
  tripXY,
} from './cast';
import type { BandLook, Trip } from './cast';

const voice = voiceTrack(recording);
const on = (l: number, w: string) => voice.on(l, w);

// ------------------------------------------------------------------ layout

const CX = 640;
const CY = 468;
const T = 70; // band thickness
const R_HOLLOW = 110;
const RINGS: { r0: number; r1: number; look: BandLook; name: string; ink: string }[] = [
  { r0: 250, r1: 320, look: AMBER_LOOK, name: 'logger', ink: '#2b1700' },
  { r0: 180, r1: 250, look: SLATE_LOOK, name: 'auth', ink: '#0d1a24' },
  { r0: 110, r1: 180, look: CREAM_LOOK, name: 'hello', ink: '#2a2416' },
];
const MID = RINGS.map((r) => (r.r0 + r.r1) / 2);
const SLOT_W = 250;
const STRIP_Y = 300;
const SLOT_X = [0, 1, 2].map((i) => 275 + SLOT_W / 2 + i * 266);
const GATE_X = 178;
const closeX = (n: number) => (n <= 0 ? 312 : 275 + n * 266 - 6);
const TRIP: Trip = { cx: CX, cy: CY, aIn: 150, aOut: 30, r0: 430 };
const DOOR_A = 150; // the next doors sit on the in-path

// ------------------------------------------------------------------ the strip that curls

const N = 28;
/** Points of one slot. b = 0 flat, b = 1 curled into its band. s from -1 to 1 along it, d across it. */
function slotPoint(i: number, b: number, s: number, d: number, ax: number, ay: number): [number, number] {
  const L = lerp(SLOT_W, Math.PI * MID[i], b);
  if (b < 0.002) return [ax + (s * L) / 2, ay - d];
  const rho = L / (Math.PI * b);
  const th = (s * Math.PI * b) / 2;
  return [ax + (rho + d) * Math.sin(th), ay + rho - (rho + d) * Math.cos(th)];
}
function slotGeom(i: number, b: number, split: number) {
  const bb = clamp01(b);
  const ax = lerp(SLOT_X[i], CX, bb);
  const ay = lerp(STRIP_Y, CY - MID[i], bb);
  const half = (from: number, to: number, shift: number) => {
    const out: string[] = [];
    const inner: string[] = [];
    for (let k = 0; k <= N; k++) {
      const s = lerp(from, to, k / N);
      const [x, y] = slotPoint(i, bb, s, T / 2, ax, ay);
      out.push(`${(x + shift).toFixed(1)},${y.toFixed(1)}`);
      const [x2, y2] = slotPoint(i, bb, s, -T / 2, ax, ay);
      inner.unshift(`${(x2 + shift).toFixed(1)},${y2.toFixed(1)}`);
    }
    return { poly: [...out, ...inner].join(' '), outer: 'M' + out.join(' L') };
  };
  const line = (d: number, from = -1, to = 1, shift = 0) => {
    const pts: string[] = [];
    for (let k = 0; k <= N; k++) {
      const s = lerp(from, to, k / N);
      const [x, y] = slotPoint(i, bb, s, d, ax, ay);
      pts.push(`${(x + (s < 0 ? -shift : s > 0 ? shift : 0)).toFixed(1)},${y.toFixed(1)}`);
    }
    return 'M' + pts.join(' L');
  };
  const gap = split * 9;
  const halves = split > 0.01 ? [half(-1, 0, -gap), half(0, 1, gap)] : [half(-1, 1, 0)];
  const at = (s: number, d: number) => slotPoint(i, bb, s, d, ax, ay);
  return { halves, line, at, gap };
}

function MorphBand({
  i,
  b,
  split = 0,
  glow = 0,
  opacity = 1,
  name,
  nameU = 1,
  index = 0,
  dx = 0,
  dy = 0,
  scale = 1,
}: {
  i: number;
  b: number;
  split?: number;
  glow?: number;
  opacity?: number;
  name: string;
  nameU?: number;
  index?: number;
  dx?: number;
  dy?: number;
  scale?: number;
}) {
  if (opacity <= 0.001) return null;
  const R = RINGS[i];
  const g = slotGeom(i, b, split);
  const size = 28;
  const [ix, iy] = g.at(lerp(-0.8, 0.88, clamp01(b)), 0);
  const cx0 = (g.at(0, 0)[0] + 0) as number;
  const cy0 = g.at(0, 0)[1];
  return (
    <g opacity={opacity} transform={dx || dy || scale !== 1 ? `translate(${cx0 + dx},${cy0 + dy}) scale(${scale}) translate(${-cx0},${-cy0})` : undefined}>
      {glow > 0.01 &&
        g.halves.map((h, k) => (
          <polygon key={`g${k}`} points={h.poly} fill={R.look.light} opacity={glow * 0.35} stroke={R.look.light} strokeWidth={18} strokeOpacity={glow * 0.25} strokeLinejoin="round" />
        ))}
      {g.halves.map((h, k) => (
        <g key={k}>
          <polygon points={h.poly} fill={R.look.base} />
          <path d={h.outer} fill="none" stroke={K.cream} strokeWidth={3} strokeOpacity={0.9} />
        </g>
      ))}
      {/* shading: darker towards the inside, fibres along it */}
      <path d={g.line(-T * 0.3, -1, 1, g.gap)} fill="none" stroke={R.look.dark} strokeWidth={T * 0.38} strokeOpacity={0.32} />
      {[0.32, 0.12, -0.08].map((u, k) => (
        <path key={k} d={g.line(T * u, -1, 1, g.gap)} fill="none" stroke={R.look.light} strokeWidth={1.3} strokeOpacity={0.3} />
      ))}
      <path d={g.line(T * 0.44, -1, 1, g.gap)} fill="none" stroke={R.look.light} strokeWidth={5} strokeOpacity={0.35} />
      {nameU > 0.001 && (
        <>
          <defs>
            <path id={`koa-2-name-${i}`} d={g.line(-size * 0.34)} />
          </defs>
          <text fontSize={size} fontWeight={800} fill={R.ink} fontFamily={font.ui} opacity={nameU} letterSpacing={1}>
            <textPath href={`#koa-2-name-${i}`} startOffset={`${50 - 18 * split}%`} textAnchor="middle">
              {name}
            </textPath>
          </text>
        </>
      )}
      {index > 0.001 && (
        <text x={ix + (split > 0.01 ? g.gap : 0)} y={iy + 10} fontSize={28} fontWeight={900} fill={R.ink} textAnchor="middle" fontFamily={font.mono} opacity={index}>
          {String(i)}
        </text>
      )}
    </g>
  );
}

// ------------------------------------------------------------------ timeline

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const bend = tl.channel('bend', 1); // 1 curled, 0 flat
  const fill = tl.channel('fill', 3); // how many slots hold a function (0..3, fractional while arriving)
  const names = tl.channel('names', 0); // 0 "function", 1 the example names
  const split = tl.channel('split', 0);

  // line 0: the onion unrolls (use collects) and curls back (compose folds)
  const useW = tl.channel('useW', 0);
  const compW = tl.channel('compW', 0);
  tl.tween(bend, 0, { at: on(0, 'use') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(useW, 1, { at: on(0, 'use') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bend, 1, { at: on(0, 'compose') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(compW, 1, { at: on(0, 'compose') - 0.1, dur: 0.5, ease: ease.enter });

  // line 1: back to an empty array; one function passes the gate and is pushed
  const reset = voice.end(0) + 0.15;
  tl.tween(useW, 0, { at: reset, dur: 0.4, ease: ease.enter });
  tl.tween(compW, 0, { at: reset, dur: 0.4, ease: ease.enter });
  tl.tween(bend, 0, { at: reset, dur: 0.9, ease: ease.move });
  tl.tween(fill, 0, { at: reset + 0.6, dur: 0.6, ease: ease.move });
  const arrU = tl.channel('arrU', 0); // the brackets and the name
  tl.tween(arrU, 1, { at: reset + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(cam, { x: 380, y: 300, k: 1.6 }, { at: reset + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(cam, { x: 640, y: 300, k: 1.15 }, { at: voice.at(3) - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: on(4, 'once') - 0.2, dur: 1.3, ease: ease.move });
  const gateU = tl.channel('gateU', 0);
  tl.tween(gateU, 1, { at: on(1, 'use'), dur: 0.6, ease: ease.pop });
  const tile0 = tl.channel('tile0', 0); // 0 offstage, 1 in the gate, 2 in its slot
  tl.tween(tile0, 0.55, { at: on(1, 'use'), dur: 0.9, ease: ease.move });
  tl.tween(tile0, 1, { at: on(1, 'checks') - 0.2, dur: 0.9, ease: ease.move });
  const checkU = tl.channel('checkU', 0);
  tl.tween(checkU, 1, { at: on(1, 'function') - 0.3, dur: 0.4, ease: ease.pop });
  tl.tween(checkU, 0, { at: on(1, 'pushes') + 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(tile0, 2, { at: on(1, 'pushes') - 0.1, dur: 0.9, ease: ease.move });
  const mwName = tl.channel('mwName', 0);
  tl.tween(mwName, 1, { at: on(1, 'array'), dur: 0.5, ease: ease.enter });
  const codeU = tl.channel('codeU', 0);
  tl.tween(codeU, 1, { at: on(1, "That's") - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(codeU, 0, { at: voice.at(2) - 0.2, dur: 0.4, ease: ease.enter });

  // line 2: a string bounces off
  const str = tl.channel('str', 0); // 0 offstage, 1 at the gate, 2 bounced away
  tl.tween(str, 1, { at: on(2, 'anything') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(str, 2, { at: on(2, 'throws'), dur: 1.2, ease: ease.enter });
  const useFn = tl.channel('useFn', 0);
  tl.tween(useFn, 1, { at: on(1, 'use') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(useFn, 0, { at: voice.at(2) - 0.4, dur: 0.3, ease: ease.enter });
  const useStr = tl.channel('useStr', 0);
  tl.tween(useStr, 1, { at: voice.at(2) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(useStr, 0, { at: voice.end(2) + 0.6, dur: 0.5, ease: ease.enter });
  const redGate = tl.channel('redGate', 0);
  tl.tween(redGate, 1, { at: on(2, 'throws') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(redGate, 0, { at: voice.end(2) + 0.6, dur: 0.5, ease: ease.enter });
  const errU = tl.channel('errU', 0);
  tl.tween(errU, 1, { at: on(2, 'middleware') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(errU, 0, { at: voice.end(2) + 0.6, dur: 0.5, ease: ease.enter });
  const cleanU = tl.channel('cleanU', 0);
  tl.tween(cleanU, 1, { at: on(2, 'array') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cleanU, 0, { at: voice.at(3) + 0.8, dur: 0.5, ease: ease.enter });

  // line 3: three calls; indexes and names
  const tile1 = tl.channel('tile1', 0);
  const tile2 = tl.channel('tile2', 0);
  tl.tween(tile1, 2, { at: on(3, 'three') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(tile2, 2, { at: on(3, 'calls'), dur: 1.0, ease: ease.move });
  const idx = [0, 1, 2].map((i) => tl.channel(`idx${i}`, 0));
  tl.tween(idx[0], 1, { at: on(3, 'zero') - 0.15, dur: 0.4, ease: ease.pop });
  tl.tween(idx[1], 1, { at: on(3, 'one') - 0.15, dur: 0.4, ease: ease.pop });
  tl.tween(idx[2], 1, { at: on(3, 'two') - 0.15, dur: 0.4, ease: ease.pop });
  tl.tween(names, 1, { at: on(3, 'function') - 0.1, dur: 0.6, ease: ease.enter });
  const exampleU = tl.channel('exampleU', 0);
  tl.tween(exampleU, 1, { at: on(3, 'function'), dur: 0.5, ease: ease.enter });
  const orderU = tl.channel('orderU', 0);
  tl.tween(orderU, 1, { at: on(3, 'Order') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(orderU, 0, { at: voice.at(4) + 1.2, dur: 0.5, ease: ease.enter });
  tl.tween(gateU, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });

  // line 4: callback hands the array to compose; it curls into rings
  const flash = tl.channel('flash', 0);
  tl.tween(flash, 1, { at: on(4, 'once'), dur: 1.2, ease: ease.move });
  const cbU = tl.channel('cbU', 0);
  tl.tween(cbU, 1, { at: on(4, 'callback') - 0.1, dur: 0.5, ease: ease.enter });
  const composeU = tl.channel('composeU', 0);
  tl.tween(composeU, 1, { at: on(4, 'compose') - 0.1, dur: 0.7, ease: ease.move });
  const oneFn = tl.channel('oneFn', 0);
  tl.tween(oneFn, 1, { at: on(4, 'single') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(bend, 1, { at: on(4, 'curls') - 0.15, dur: 1.3, ease: ease.move });
  tl.tween(composeU, 0, { at: on(4, 'curls'), dur: 0.6, ease: ease.enter });
  tl.tween(arrU, 0, { at: on(4, 'curls'), dur: 0.6, ease: ease.enter });
  tl.tween(cbU, 0, { at: on(4, 'single') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(oneFn, 0, { at: voice.at(5) + 1.0, dur: 0.5, ease: ease.enter });

  // line 5: the dial, dispatch(0), ctx and next
  const dialU = tl.channel('dialU', 0);
  const needle = tl.channel('needle', 1.5); // which index the needle points at
  tl.tween(dialU, 1, { at: on(5, 'dispatch') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(needle, 0, { at: on(5, 'Calling'), dur: 0.8, ease: ease.pop });
  const showI = tl.channel('showI', 0); // dial text shows "i" (0) or the number (1)
  tl.tween(showI, 1, { at: on(5, 'index'), dur: 0.3, ease: ease.enter });
  const lit = [0, 1, 2].map((i) => tl.channel(`lit${i}`, 0));
  const dialHide = tl.channel('dialHide', 0);
  tl.tween(dialHide, 1, { at: voice.at(6) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(dialHide, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(dialHide, 1, { at: on(9, 'Every') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(lit[0], 1, { at: on(5, 'runs') - 0.1, dur: 0.5, ease: ease.enter });
  const giftU = tl.channel('giftU', 0);
  tl.tween(giftU, 1, { at: on(5, 'hands') - 0.1, dur: 0.9, ease: ease.move });

  // line 6: the door: next = dispatch(1)
  const camDoor: CameraState = { x: 518, y: 318, k: 1.36 }; // the whole onion stays on the stage
  const nearIn = tl.channel('nearIn', 0); // up close, the corner note would be cut off
  tl.tween(nearIn, 1, { at: voice.at(6) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(nearIn, 0, { at: voice.end(7) + 1.1, dur: 0.6, ease: ease.enter });
  tl.tween(cam, camDoor, { at: voice.at(6) - 0.2, dur: 1.4, ease: ease.move });
  const doorPulse = tl.channel('doorPulse', 0);
  tl.tween(doorPulse, 1, { at: on(6, 'next') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(doorPulse, 0, { at: on(6, 'next') + 0.6, dur: 0.6, ease: ease.enter });
  const ctxPulse = tl.channel('ctxPulse', 0);
  tl.tween(ctxPulse, 1, { at: on(6, 'context') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(ctxPulse, 0, { at: on(6, 'context') + 0.7, dur: 0.5, ease: ease.enter });
  const boundU = tl.channel('boundU', 0); // the door's label: next -> dispatch(1)
  tl.tween(boundU, 1, { at: on(6, 'dispatch') - 0.1, dur: 0.8, ease: ease.move });
  const doorOpen = tl.channel('doorOpen', 0);
  tl.tween(doorOpen, 1, { at: on(6, 'doorway') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(lit[1], 1, { at: on(6, 'ring') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(needle, 1, { at: on(6, 'ring') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(lit[0], 0.35, { at: on(6, 'ring') - 0.1, dur: 0.5, ease: ease.enter });
  const doorWords = tl.channel('doorWords', 0);
  tl.tween(doorWords, 1, { at: on(6, 'doorway') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(doorWords, 0, { at: voice.at(7) + 0.4, dur: 0.4, ease: ease.enter });

  // line 7: the private counter and the double call
  const counterU = tl.channel('counterU', 0);
  const counter = tl.channel('counter', -1);
  tl.tween(counterU, 1, { at: on(7, 'private') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lit[0], 0, { at: on(7, 'private'), dur: 0.3, ease: ease.enter });
  tl.tween(lit[1], 0, { at: on(7, 'private'), dur: 0.3, ease: ease.enter });
  tl.tween(counter, 0, { at: on(7, 'last'), dur: 0.01 });
  tl.tween(needle, 0, { at: on(7, 'private'), dur: 0.4, ease: ease.move });
  tl.tween(needle, 1, { at: on(7, 'entered'), dur: 0.4, ease: ease.pop });
  tl.tween(lit[0], 1, { at: on(7, 'last'), dur: 0.3, ease: ease.enter });
  tl.tween(counter, 1, { at: on(7, 'entered'), dur: 0.01 });
  tl.tween(lit[1], 1, { at: on(7, 'entered'), dur: 0.3, ease: ease.enter });
  tl.tween(lit[0], 0.35, { at: on(7, 'entered'), dur: 0.3, ease: ease.enter });
  const again = tl.channel('again', 0);
  tl.tween(again, 1, { at: on(7, 'Call') - 0.1, dur: 0.5, ease: ease.enter });
  const rejectU = tl.channel('rejectU', 0);
  tl.tween(rejectU, 1, { at: on(7, 'rejects') - 0.1, dur: 0.4, ease: ease.pop });
  const msgU = tl.channel('msgU', 0);
  tl.tween(msgU, 1, { at: on(7, 'next') - 0.1, dur: 0.5, ease: ease.pop });
  const l7Out = tl.channel('l7Out', 0);
  tl.tween(l7Out, 1, { at: voice.end(7) + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(cam, CAMERA_HOME, { at: voice.end(7) + 0.4, dur: 1.3, ease: ease.move });

  // line 8: the index walks off the end; the resolved centre
  tl.tween(lit[1], 0, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  tl.tween(lit[0], 0, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  tl.tween(needle, 2, { at: on(8, 'index'), dur: 0.4, ease: ease.pop });
  tl.tween(lit[2], 1, { at: on(8, 'index'), dur: 0.3, ease: ease.enter });
  tl.tween(needle, 3, { at: on(8, 'walks'), dur: 0.8, ease: ease.pop });
  tl.tween(lit[2], 0, { at: on(8, 'walks') + 0.4, dur: 0.4, ease: ease.enter });
  const lenU = tl.channel('lenU', 0);
  tl.tween(lenU, 1, { at: on(8, 'end') - 0.1, dur: 0.5, ease: ease.enter });
  const noFn = tl.channel('noFn', 0);
  tl.tween(noFn, 1, { at: on(8, 'no') - 0.1, dur: 0.5, ease: ease.enter });
  const calm = tl.channel('calm', 0);
  tl.tween(calm, 1, { at: on(8, 'already') - 0.1, dur: 0.8, ease: ease.enter });
  const calmWords = tl.channel('calmWords', 0);
  tl.tween(calmWords, 1, { at: on(8, 'calm') - 0.1, dur: 0.6, ease: ease.enter });
  const l8Out = tl.channel('l8Out', 0);
  tl.tween(l8Out, 1, { at: voice.at(9) + 1.2, dur: 0.6, ease: ease.enter });
  tl.tween(calm, 0, { at: on(9, 'Every') - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(needle, 0, { at: on(9, 'Every') - 0.3, dur: 0.6, ease: ease.move });

  // line 9: folded once; every request starts at dispatch(0)
  const onceU = tl.channel('onceU', 0);
  tl.tween(onceU, 1, { at: on(9, 'once') - 0.1, dur: 0.5, ease: ease.enter });
  const trio = tl.channel('trio', 0);
  tl.tween(trio, 1, { at: on(9, 'Every') - 0.1, dur: 5.6, ease: ease.linear });
  const entryU = tl.channel('entryU', 0);
  tl.tween(entryU, 1, { at: on(9, 'request') - 0.1, dur: 0.6, ease: ease.enter });
  const zeroU = tl.channel('zeroU', 0);
  tl.tween(zeroU, 1, { at: on(9, 'dispatch') - 0.1, dur: 0.5, ease: ease.pop });
  const l9Out = tl.channel('l9Out', 0);
  tl.tween(l9Out, 1, { at: voice.at(10) - 0.2, dur: 0.5, ease: ease.enter });

  // line 10: one array, one fold, one entry; then two halves
  const w1 = tl.channel('w1', 0);
  const w2 = tl.channel('w2', 0);
  const w3 = tl.channel('w3', 0);
  tl.tween(bend, 0, { at: on(10, 'array') - 0.35, dur: 0.9, ease: ease.move });
  tl.tween(w1, 1, { at: on(10, 'One') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bend, 1, { at: on(10, 'fold') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(w2, 1, { at: on(10, 'one#2') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(w3, 1, { at: on(10, 'one#3') - 0.05, dur: 0.5, ease: ease.enter });
  const entry2 = tl.channel('entry2', 0);
  tl.tween(entry2, 1, { at: on(10, 'entry') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(split, 1, { at: on(10, 'two') - 0.15, dur: 0.75, ease: ease.move });
  const halvesU = tl.channel('halvesU', 0);
  tl.tween(halvesU, 1, { at: on(10, 'two') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, bend, fill, names, split, useW, compW, arrU, gateU, tile0, tile1, tile2, checkU, mwName, codeU, str,
    useFn, useStr, redGate, errU, cleanU, idx, exampleU, orderU, flash, cbU, composeU, oneFn, dialU, needle, showI, lit, dialHide, giftU,
    doorPulse, ctxPulse, boundU, doorOpen, doorWords, nearIn, counterU, counter, again, rejectU, msgU, l7Out, lenU, noFn, calm,
    calmWords, l8Out, onceU, trio, entryU, zeroU, l9Out, w1, w2, w3, entry2, halvesU,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ pieces

/** a function on its way to the array: shrunk outside, full size in its slot */
function tileXY(i: number, u: number): { x: number; y: number; k: number; o: number } {
  if (u <= 1) {
    return { x: lerp(-170, GATE_X, u), y: STRIP_Y, k: 0.8, o: seg(u, 0, 0.25) };
  }
  const v = u - 1;
  return { x: lerp(GATE_X, SLOT_X[i], v), y: STRIP_Y - Math.sin(Math.PI * v) * 40, k: lerp(0.8, 1, v), o: 1 };
}

function Gate({ u, red, check }: { u: number; red: number; check: number }) {
  if (u <= 0.001) return null;
  const col = red > 0.5 ? K.spark : K.cream;
  return (
    <g opacity={clamp01(u)}>
      <rect x={GATE_X - 22} y={STRIP_Y - 66} width={44} height={132} rx={12} fill="none" stroke={col} strokeWidth={5} />
      <rect x={GATE_X - 22} y={STRIP_Y - 66} width={44} height={132} rx={12} fill={col} opacity={0.08 + red * 0.2} />
      {check > 0.001 && (
        <g opacity={clamp01(check)} transform={`translate(${GATE_X},${STRIP_Y - 104}) scale(${0.6 + 0.4 * clamp01(check)})`}>
          <circle r={22} fill={K.green} />
          <path d="M-10,0 L-3,8 L11,-8" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {red > 0.001 && (
        <g opacity={red} transform={`translate(${GATE_X},${STRIP_Y - 104})`}>
          <circle r={22} fill={K.spark} />
          <path d="M-8,-8 L8,8 M8,-8 L-8,8" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const bend = n(scene.bend);
  const fill = n(scene.fill);
  const names = n(scene.names);
  const split = n(scene.split);
  const arrU = n(scene.arrU);
  const tiles = [n(scene.tile0), n(scene.tile1), n(scene.tile2)];
  const curled = bend > 0.5;
  const calm = n(scene.calm);
  const dialU = n(scene.dialU);
  const needle = n(scene.needle);
  const lits = scene.lit.map((c) => n(c));
  const trio = n(scene.trio);
  const l9Out = n(scene.l9Out);
  const sheen = 90 + 70 * Math.sin(life * 0.33);

  // where each ring/slot is: during the reset the old slots fall away; during filling the tiles fly in
  const slotState = (i: number) => {
    if (fill >= 3 - 0.001 && tiles[i] < 0.001) return { mode: 'band' as const, o: 1 };
    if (tiles[i] >= 2 - 0.001) return { mode: 'band' as const, o: 1 };
    if (tiles[i] > 0.001) return { mode: 'tile' as const, o: 1 };
    // emptied: fade with fill
    return { mode: 'band' as const, o: clamp01(fill - i) };
  };

  const bandBob = curled ? 0 : Math.sin(life * 1.3) * 2;

  return (
    <Camera {...s.get(scene.cam)}>
      <Backlight id="koa-2-back" cx={CX} cy={CY - 140} r={600} color={K.amber} opacity={0.4 + 0.6 * bend} />
      <Floor cx={CX} cy={CY} half={440} opacity={0.3 + 0.7 * bend} />
      <Hollow id="koa-2-hollow" cx={CX} cy={CY} r={R_HOLLOW} lit={calm} opacity={bend} />

      {/* the dial in the hollow */}
      {dialU > 0.001 && bend > 0.5 && (
        <g opacity={clamp01(dialU) * clamp01((bend - 0.5) * 2)}>
          {[0, 1, 2, 3].map((k) => {
            const a = 180 - k * 60;
            const [x0, y0] = polar(CX, CY, R_HOLLOW - 6, a);
            const [x1, y1] = polar(CX, CY, R_HOLLOW - 18, a);
            const on3 = k === 3;
            return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={on3 ? K.greenLight : K.cream} strokeWidth={4} />;
          })}
          {(() => {
            const a = 180 - needle * 60 + Math.sin(life * 2.4) * 1.5;
            const [x, y] = polar(CX, CY, R_HOLLOW - 22, a);
            return (
              <>
                <line x1={CX} y1={CY} x2={x} y2={y} stroke={K.tealRim} strokeWidth={5} strokeLinecap="round" />
                <circle cx={CX} cy={CY} r={7} fill={K.tealRim} />
              </>
            );
          })()}
        </g>
      )}

      {/* the bands / slots */}
      {[0, 1, 2].map((i) => {
        const st = slotState(i);
        if (st.mode === 'tile') return null;
        return (
          <MorphBand
            key={i}
            i={i}
            b={bend}
            split={split}
            glow={lits[i]}
            opacity={st.o}
            name={names > 0.5 ? RINGS[i].name : 'ƒ'}
            nameU={names > 0.5 ? seg(names, 0.5, 1) : 1 - seg(names, 0, 0.5)}
            index={n(scene.idx[i])}
            dy={bandBob}
          />
        );
      })}
      {/* sheen on the rim */}
      {bend > 0.98 && (
        <path d={arcD(CX, CY, RINGS[0].r1 + 2, sheen + 8, sheen - 8)} fill="none" stroke="#fff8e6" strokeWidth={4} strokeLinecap="round" opacity={0.5} />
      )}
      {/* the boot flash over the strip */}
      {(() => {
        const f = n(scene.flash);
        if (f <= 0.001 || f >= 0.999) return null;
        const x = lerp(200, 1180, f);
        return <rect x={x - 60} y={STRIP_Y - 70} width={120} height={140} rx={30} fill="#fff6dc" opacity={0.3 * Math.sin(Math.PI * f)} />;
      })()}

      {/* line 0 words */}
      <Txt x={340} y={112} size={36} weight={800} color={K.tealLight} opacity={n(scene.useW)}>
        use → collect
      </Txt>
      <Txt x={900} y={112} size={36} weight={800} color={K.amberLight} opacity={n(scene.compW)}>
        compose → fold into one
      </Txt>

      {/* the array: brackets and its name */}
      {arrU > 0.001 && bend < 0.5 && (
        <g opacity={arrU}>
          <text x={262} y={STRIP_Y + 30} fontSize={96} fontFamily={font.mono} fill={K.cream} textAnchor="middle" fontWeight={300}>
            [
          </text>
          <text x={closeX(Math.min(3, tiles.filter((u) => u >= 1.5).length)) + 14} y={STRIP_Y + 30} fontSize={96} fontFamily={font.mono} fill={K.cream} textAnchor="middle" fontWeight={300}>
            ]
          </text>
          <Txt x={286} y={STRIP_Y - 58} size={30} mono anchor="start" weight={700} color={K.cream} opacity={n(scene.mwName)}>
            middleware
          </Txt>
        </g>
      )}
      {/* compose( … ) around the array */}
      {(() => {
        const c = n(scene.composeU);
        if (c <= 0.001) return null;
        return (
          <g opacity={c}>
            <Txt x={236} y={STRIP_Y + 12} size={34} mono anchor="end" weight={800} color={K.amberLight}>
              compose(
            </Txt>
            <Txt x={closeX(3) + 40} y={STRIP_Y + 12} size={34} mono anchor="start" weight={800} color={K.amberLight}>
              )
            </Txt>
          </g>
        );
      })()}
      <Txt x={CX} y={128} size={34} mono weight={800} color={K.cream} opacity={n(scene.cbU)}>
        callback()
      </Txt>
      {(() => {
        const o = n(scene.oneFn);
        if (o <= 0.001) return null;
        return (
          <g opacity={o}>
            <path d={arcD(CX, CY, RINGS[0].r1 + 12, 176, 4)} fill="none" stroke={K.cream} strokeWidth={6} strokeOpacity={0.5 * seg(bend, 0.8, 1)} />
            <Txt x={CX} y={122} size={36} weight={800} color={K.cream}>
              a single function
            </Txt>
          </g>
        );
      })()}

      {/* the gate and the functions coming through it */}
      <Gate u={n(scene.gateU)} red={n(scene.redGate)} check={n(scene.checkU)} />
      {[0, 1, 2].map((i) => {
        const u = tiles[i];
        if (u <= 0.001 || u >= 2 - 0.001) return null;
        const p = tileXY(i, u);
        return <MorphBand key={i} i={i} b={0} opacity={p.o} name="ƒ" index={0} dx={p.x - SLOT_X[i]} dy={p.y - STRIP_Y} scale={p.k} />;
      })}
      <Txt x={GATE_X} y={STRIP_Y + 104} size={22} mono color={K.greenLight} opacity={n(scene.checkU)}>
        a function?
      </Txt>
      <Txt x={286} y={190} size={32} mono anchor="start" weight={800} color={K.cream} opacity={n(scene.useFn)}>
        app.use(fn)
      </Txt>
      <Txt x={286} y={190} size={32} mono anchor="start" weight={800} color={K.cream} opacity={n(scene.useStr)}>
        app.use('hello')
      </Txt>
      {/* the string that bounces */}
      {(() => {
        const u = n(scene.str);
        if (u <= 0.001 || u >= 1.999) return null;
        let x: number;
        let y: number;
        let r = 0;
        if (u <= 1) {
          x = lerp(-120, GATE_X - 70, u);
          y = STRIP_Y;
        } else {
          const v = u - 1;
          x = lerp(GATE_X - 70, 40, v);
          y = STRIP_Y + 230 * v * v - 150 * v;
          r = -200 * v;
        }
        const o = (u <= 1 ? seg(u, 0, 0.2) : 1 - seg(u, 1.6, 2)) * 1;
        return (
          <g opacity={o} transform={`translate(${x},${y}) rotate(${r})`}>
            <rect x={-64} y={-28} width={128} height={56} rx={10} fill="#4b555f" stroke="#a7b1bb" strokeWidth={2.5} />
            <text y={10} fontSize={28} fontFamily={font.mono} fontWeight={700} fill="#eef2f5" textAnchor="middle">
              'hello'
            </text>
          </g>
        );
      })()}
      {(() => {
        const e = n(scene.errU);
        if (e <= 0.001) return null;
        return (
          <g opacity={clamp01(e)}>
            <rect x={170} y={84} width={560} height={58} rx={12} fill="#2a0f0f" stroke={K.spark} strokeWidth={3} />
            <Txt x={450} y={122} size={26} mono weight={800} color="#ff9b8f">
              middleware must be a function!
            </Txt>
          </g>
        );
      })()}
      {(() => {
        const c = n(scene.cleanU);
        if (c <= 0.001) return null;
        return (
          <g opacity={c}>
            <rect x={268} y={STRIP_Y - 50} width={closeX(1) - 268 + 30} height={100} rx={16} fill="none" stroke={K.greenLight} strokeWidth={3} strokeDasharray="10 7" />
            <Txt x={(268 + closeX(1) + 30) / 2} y={STRIP_Y + 96} size={28} color={K.greenLight} weight={700}>
              array unchanged
            </Txt>
          </g>
        );
      })()}
      {/* use's whole body */}
      {(() => {
        const c = n(scene.codeU);
        if (c <= 0.001) return null;
        return (
          <g opacity={c}>
            <rect x={150} y={352} width={520} height={86} rx={12} fill="#0e171f" stroke="#33505e" strokeWidth={2} />
            <text x={170} y={386} fontSize={22} fontFamily={font.mono} fill="#d9e3ea" fontWeight={600} style={{ whiteSpace: 'pre' }}>
              if (typeof fn !== 'function') throw …
            </text>
            <text x={170} y={420} fontSize={22} fontFamily={font.mono} fill={K.tealLight} fontWeight={700} style={{ whiteSpace: 'pre' }}>
              this.middleware.push(fn)
            </text>
            <Txt x={590} y={292} size={26} anchor="start" color={TEXT} weight={700}>
              check,
            </Txt>
            <Txt x={590} y={324} size={26} anchor="start" color={TEXT} weight={700}>
              then push
            </Txt>
          </g>
        );
      })()}
      {/* order registered */}
      {(() => {
        const o = n(scene.orderU);
        if (o <= 0.001) return null;
        const x0 = 290;
        const x1 = lerp(x0, 1050, o);
        return (
          <g opacity={Math.min(1, o * 3)}>
            <line x1={x0} y1={STRIP_Y + 70} x2={x1} y2={STRIP_Y + 70} stroke={K.cream} strokeWidth={5} strokeLinecap="round" />
            <polygon points={`${x1 + 14},${STRIP_Y + 70} ${x1 - 6},${STRIP_Y + 58} ${x1 - 6},${STRIP_Y + 82}`} fill={K.cream} />
            <Txt x={670} y={STRIP_Y + 116} size={30} weight={700} color={K.cream} opacity={seg(o, 0.3, 1)}>
              order registered
            </Txt>
          </g>
        );
      })()}
      <Txt x={bend > 0.5 ? 1236 : 640} y={bend > 0.5 ? 72 : 456} size={22} anchor={bend > 0.5 ? 'end' : 'middle'} color={MUTED} opacity={n(scene.exampleU) * clamp01(Math.abs(bend - 0.5) * 4) * (1 - n(scene.nearIn))}>
        an example: made-up names
      </Txt>

      {/* line 5: ctx and next handed to ring 0; the door */}
      {(() => {
        const gU = n(scene.giftU);
        if (gU <= 0.001) return null;
        const out = 1 - n(scene.l7Out);
        const [dx0, dy0] = polar(CX, CY, RINGS[0].r0, DOOR_A);
        const open = n(scene.doorOpen);
        const pulse = n(scene.doorPulse) + n(scene.again) * (1 - n(scene.rejectU) * 0.3);
        const bound = n(scene.boundU);
        const cposEnd = polar(CX, CY, MID[0], 128);
        const cpos: [number, number] = [lerp(CX, cposEnd[0], gU), lerp(CY - 40, cposEnd[1], gU)];
        const ctxP = n(scene.ctxPulse);
        const rej = n(scene.rejectU);
        // the door: a bright gap on the boundary between ring 0 and ring 1, with a leaf that swings open
        const leafA = DOOR_A + 7 - open * 0;
        const [lx0, ly0] = polar(CX, CY, RINGS[0].r0, leafA);
        const tangent = -(DOOR_A - 90);
        return (
          <g opacity={out}>
            <path d={arcD(CX, CY, RINGS[0].r0, DOOR_A + 8, DOOR_A - 8)} fill="none" stroke={rej > 0.5 ? K.spark : K.tealRim} strokeWidth={10 + pulse * 6} strokeLinecap="round" opacity={seg(gU, 0.5, 1)} />
            {open > 0.001 && (
              <line
                x1={lx0}
                y1={ly0}
                x2={lx0 + 44 * Math.cos(((tangent + 180 - open * 70) * Math.PI) / 180)}
                y2={ly0 + 44 * Math.sin(((tangent + 180 - open * 70) * Math.PI) / 180)}
                stroke={K.tealLight}
                strokeWidth={6}
                strokeLinecap="round"
              />
            )}
            <g transform={`translate(${cpos[0]},${cpos[1]}) scale(${(0.5 + 0.5 * gU) * (1 + ctxP * 0.12)})`}>
              <Chip x={0} y={0} w={96} h={50} label="ctx" size={26} />
            </g>
            <Txt x={dx0 - 40} y={dy0 + 58} size={30} mono anchor="end" weight={800} color={K.tealLight} opacity={seg(gU, 0.5, 1) * (1 - bound)} halo>
              next
            </Txt>
            <Txt x={dx0 - 40} y={dy0 + 58} size={30} mono anchor="end" weight={800} color={rej > 0.5 ? '#ff9b8f' : K.tealLight} opacity={bound} halo>
              dispatch(1)
            </Txt>
            <Txt x={dx0 - 40} y={dy0 + 92} size={22} anchor="end" color={MUTED} opacity={bound * (1 - n(scene.counterU))} halo>
              next = dispatch(i + 1)
            </Txt>
            <Txt x={70} y={150} size={28} anchor="start" color={K.tealLight} opacity={n(scene.doorWords)} halo>
              a door to the ring inside
            </Txt>
          </g>
        );
      })()}
      {/* line 7: index counter and the rejection */}
      {(() => {
        const c = n(scene.counterU) * (1 - n(scene.l7Out));
        if (c <= 0.001) return null;
        const v = Math.round(n(scene.counter));
        const rej = n(scene.rejectU);
        const msg = n(scene.msgU);
        return (
          <g opacity={c}>
            <Txt x={70} y={232} size={34} mono anchor="start" weight={800} color={K.cream}>
              {`index = ${v}`}
            </Txt>
            <Txt x={70} y={266} size={22} anchor="start" color={MUTED}>
              last ring entered
            </Txt>
            {rej > 0.001 && (
              <g opacity={clamp01(rej)}>
                <rect x={60} y={292} width={180} height={50} rx={10} fill="#2a0f0f" stroke={K.spark} strokeWidth={3} />
                <Txt x={150} y={327} size={28} mono weight={800} color="#ff9b8f">
                  1 ≤ 1
                </Txt>
              </g>
            )}
            {msg > 0.001 && (
              <g opacity={clamp01(msg)}>
                <Txt x={70} y={140} size={28} mono anchor="start" weight={800} color="#ff9b8f">
                  next() called
                </Txt>
                <Txt x={70} y={174} size={28} mono anchor="start" weight={800} color="#ff9b8f">
                  multiple times
                </Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* the dial's words */}
      {(() => {
        const d = clamp01(dialU) * bend;
        if (d <= 0.001) return null;
        const showI = n(scene.showI);
        const i = Math.max(0, Math.round(needle));
        const label = showI > 0.5 ? `dispatch(${i})` : 'dispatch(i)';
        return (
          <g opacity={d * (1 - calm) * (1 - n(scene.dialHide))}>
            <Txt x={CX} y={CY - 44} size={26} mono weight={800} color={K.tealLight} halo>
              {label}
            </Txt>
          </g>
        );
      })()}
      {(() => {
        const c = calm;
        if (c <= 0.001) return null;
        return (
          <Txt x={CX} y={CY - 44} size={28} weight={800} color="#eafff2" opacity={c}>
            resolved
          </Txt>
        );
      })()}
      {(() => {
        const out = 1 - n(scene.l8Out);
        const l = n(scene.lenU) * out;
        const nf = n(scene.noFn) * out;
        const cw = n(scene.calmWords) * out;
        return (
          <g>
            <Txt x={1000} y={300} size={30} mono anchor="start" weight={800} color={K.greenLight} opacity={l}>
              i = 3
            </Txt>
            <Txt x={1000} y={334} size={24} anchor="start" color={TEXT} opacity={l}>
              = array length
            </Txt>
            <Txt x={1000} y={380} size={24} anchor="start" color={MUTED} opacity={nf}>
              nothing left to run
            </Txt>
            <Txt x={CX} y={CY + 2 - R_HOLLOW - 270} size={30} weight={700} color={K.greenLight} opacity={cw}>
              the calm, empty centre
            </Txt>
          </g>
        );
      })()}

      {/* line 9: folded once; three requests, each in at dispatch(0) */}
      <Txt x={CX} y={112} size={32} weight={800} color={K.cream} opacity={n(scene.onceU) * (1 - l9Out)}>
        folded once, in callback()
      </Txt>
      {trio > 0.001 &&
        [0, 1, 2].map((k) => {
          const p = clamp01(trio * 1.7 - k * 0.35);
          if (p <= 0.001 || p >= 0.999) return null;
          const q = p * 2;
          const [x, y] = tripXY(TRIP, q);
          const o = seg(p, 0, 0.06) * (1 - seg(p, 0.94, 1));
          return (
            <g key={k}>
              {[0.05, 0.1, 0.15].map((lag, j) => {
                const [tx, ty] = tripXY(TRIP, Math.max(0, q - lag * 2));
                return <circle key={j} cx={tx} cy={ty} r={10 - j * 2.5} fill={K.tealRim} opacity={o * (0.35 - j * 0.1)} />;
              })}
              <Dot x={x} y={y} r={16} opacity={o} />
            </g>
          );
        })}
      {(() => {
        const e = Math.max(n(scene.entryU) * (1 - l9Out), n(scene.entry2));
        if (e <= 0.001) return null;
        const [x1, y1] = polar(CX, CY, RINGS[0].r1 + 6, TRIP.aIn);
        const [x0, y0] = polar(CX, CY, RINGS[0].r1 + 120, TRIP.aIn);
        const z = Math.max(n(scene.zeroU) * (1 - l9Out), n(scene.entry2));
        const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
        return (
          <g opacity={clamp01(e)}>
            <line x1={x0} y1={y0} x2={lerp(x0, x1, clamp01(e))} y2={lerp(y0, y1, clamp01(e))} stroke={K.tealRim} strokeWidth={6} strokeLinecap="round" />
            <polygon points="0,0 -18,-11 -12,0 -18,11" transform={`translate(${lerp(x0, x1, clamp01(e))},${lerp(y0, y1, clamp01(e))}) rotate(${ang})`} fill={K.tealRim} />
            <Txt x={x0 - 10} y={y0 - 24} size={30} mono weight={800} color={K.tealLight} opacity={z} halo>
              dispatch(0)
            </Txt>
          </g>
        );
      })()}

      {/* line 10: the three words, and the two halves */}
      <Txt x={330} y={112} size={34} weight={800} color={K.cream} opacity={n(scene.w1)}>
        one array
      </Txt>
      <Txt x={620} y={112} size={34} weight={800} color={K.cream} opacity={n(scene.w2)}>
        one fold
      </Txt>
      <Txt x={950} y={112} size={34} weight={800} color={K.cream} opacity={n(scene.w3)}>
        one entry
      </Txt>
      {(() => {
        const h = n(scene.halvesU);
        if (h <= 0.001) return null;
        return (
          <g opacity={h}>
            <Txt x={CX - RINGS[0].r1 - 40} y={CY - 40} size={36} weight={800} anchor="end" color={K.tealLight}>
              in
            </Txt>
            <Txt x={CX + RINGS[0].r1 + 40} y={CY - 40} size={36} weight={800} anchor="start" color={K.amberLight}>
              out
            </Txt>
          </g>
        );
      })()}
    </Camera>
  );
}

export const vizScene = () => scene;

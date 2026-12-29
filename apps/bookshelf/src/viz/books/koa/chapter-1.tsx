// Koa.js, chapter 1: Hello Koa's eight lines become a half onion, and one request dives in, turns at the floor and
// climbs back out, timed by the logger ring and answered by respond outside it.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER_LOOK,
  ArcLabel,
  Backlight,
  Band,
  CREAM_LOOK,
  Chip,
  Clock,
  Dot,
  Floor,
  Hollow,
  K,
  MUTED,
  S200,
  S404,
  Stamp,
  TEXT,
  Txt,
  arcD,
  bandD,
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
import type { Trip } from './cast';

const voice = voiceTrack(recording);
const on = (l: number, w: string) => voice.on(l, w);

// ------------------------------------------------------------------ layout

const CX = 620;
const CY = 470;
const R_HOLLOW = 90;
const R_HELLO = 180; // the hello band: R_HOLLOW..R_HELLO
const R_LOG = 292; // the logger band: R_HELLO..R_LOG
const MID_LOG = (R_HELLO + R_LOG) / 2;
const MID_HELLO = (R_HOLLOW + R_HELLO) / 2;
const TRIP: Trip = { cx: CX, cy: CY, aIn: 155, aOut: 25, r0: 441 };
const D0 = tripXY(TRIP, 0); // where the request stops to be wrapped and stamped
const EXIT_R = 400;
const EXIT = tripXY(TRIP, qOut(TRIP, EXIT_R));

const CLOCK = { x: CX, y: 118 };
const SERVER = { x: 140, y: 345, w: 170, h: 120 };
const SLOT: [number, number] = [SERVER.x + SERVER.w / 2 - 6, SERVER.y + 22];

// the Hello Koa card
const CODE = [
  "const Koa = require('koa');",
  'const app = new Koa();',
  '',
  'app.use(ctx => {',
  "  ctx.body = 'Hello Koa';",
  '});',
  '',
  'app.listen(3000);',
];
const CARD = { x: 330, y: 112, w: 620, h: 388 };
const LINE_Y = (i: number) => CARD.y + 92 + i * 40;
const CODE_X = CARD.x + 74;
const SMALL_CARD = { x: 40, y: 56, w: 410, h: 150 };

// the response, outside the onion
const RESPOND = { x: 1090, y: 252 };
const STRIP = { x: 942, y: 300, w: 288, h: 54 };

// the logger's clock: started on "notes the time", read on "reads the clock"
const T_START = on(5, 'notes');
const T_READ = on(8, 'reads');
const CLOCK_SPEED = 8.5; // degrees a second, only to show time passing

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the card
  const cardIn = tl.channel('cardIn', 0);
  const hlNew = tl.channel('hlNew', 0);
  const hlUse = tl.channel('hlUse', 0);
  const hlListen = tl.channel('hlListen', 0);
  const count = tl.channel('count', 0);
  const cardOut = tl.channel('cardOut', 0);
  tl.tween(cardIn, 1, { at: 0, dur: 0.45, ease: ease.enter });
  tl.tween(hlNew, 1, { at: on(0, 'make') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hlNew, 0, { at: on(0, 'register') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hlUse, 1, { at: on(0, 'register') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hlUse, 0, { at: on(0, 'listen') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hlListen, 1, { at: on(0, 'listen') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(count, 8, { at: on(0, 'eight'), dur: 0.7, ease: ease.linear });
  tl.tween(cardOut, 1, { at: on(0, 'prettiest') - 0.4, dur: 1.4, ease: ease.move });

  // the onion's core, grown out of the app.use block
  const coreK = tl.channel('coreK', 1.35);
  const logIn = tl.channel('logIn', 0);

  // line 1: listen
  const csU = tl.channel('csU', 0);
  const serverU = tl.channel('serverU', 0);
  const cableU = tl.channel('cableU', 0);
  const onceU = tl.channel('onceU', 0);
  const topOut = tl.channel('topOut', 0);
  tl.tween(hlListen, 1.6, { at: on(1, 'Listen'), dur: 0.4, ease: ease.enter });
  tl.tween(hlListen, 1, { at: on(1, 'shorthand'), dur: 0.5, ease: ease.enter });
  tl.tween(csU, 1, { at: on(1, 'shorthand') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(serverU, 1, { at: on(1, 'creates'), dur: 0.7, ease: ease.pop });
  tl.tween(cableU, 1, { at: on(1, 'hands'), dur: 1.0, ease: ease.draw });
  tl.tween(onceU, 1, { at: on(1, 'built'), dur: 0.5, ease: ease.enter });
  tl.tween(topOut, 1, { at: voice.end(1) + 0.5, dur: 0.5, ease: ease.enter });

  // line 2: callback boots, composes, adds the error listener
  const flash = tl.channel('flash', 0);
  const readmeU = tl.channel('readmeU', 0);
  const mwU = tl.channel('mwU', 0);
  const oneFnU = tl.channel('oneFnU', 0);
  const bellU = tl.channel('bellU', 0);
  const l2Out = tl.channel('l2Out', 0);
  tl.tween(flash, 1, { at: on(2, 'boots'), dur: 1.3, ease: ease.move });
  tl.tween(logIn, 1, { at: on(2, 'composes') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(coreK, 1, { at: on(2, 'composes') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(readmeU, 1, { at: on(2, 'every'), dur: 0.5, ease: ease.enter });
  tl.tween(mwU, 1, { at: on(2, 'middleware'), dur: 0.5, ease: ease.enter });
  tl.tween(oneFnU, 1, { at: on(2, 'one'), dur: 0.6, ease: ease.pop });
  tl.tween(bellU, 1, { at: on(2, 'hooks') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(l2Out, 1, { at: voice.end(2) + 0.6, dur: 0.5, ease: ease.enter });

  // line 3: a request arrives, req + res become ctx
  const camLeft: CameraState = { x: 474, y: 262, k: 1.35 };
  tl.tween(cam, camLeft, { at: voice.at(3) - 0.2, dur: 1.4, ease: ease.move });
  const dotIn = tl.channel('dotIn', 0);
  const reqU = tl.channel('reqU', 0);
  const resU = tl.channel('resU', 0);
  const wrapU = tl.channel('wrapU', 0);
  const ctxTag = tl.channel('ctxTag', 0);
  const serverOut = tl.channel('serverOut', 0);
  tl.tween(dotIn, 1, { at: on(3, 'request'), dur: 1.4, ease: ease.move });
  tl.tween(reqU, 1, { at: on(3, 'incoming') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(resU, 1, { at: on(3, 'server') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(wrapU, 1, { at: on(3, 'wraps') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(ctxTag, 1, { at: on(3, 'context'), dur: 0.5, ease: ease.enter });
  tl.tween(serverOut, 1, { at: voice.end(4) + 0.5, dur: 0.6, ease: ease.enter });

  // line 4: stamped 404
  const stampU = tl.channel('stampU', 0);
  const notFoundU = tl.channel('notFoundU', 0);
  const ghostU = tl.channel('ghostU', 0);
  const l4Out = tl.channel('l4Out', 0);
  tl.tween(stampU, 1, { at: on(4, 'stamped') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(notFoundU, 1, { at: on(4, 'Not'), dur: 0.5, ease: ease.enter });
  tl.tween(ghostU, 1, { at: on(4, 'earn') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(l4Out, 1, { at: voice.end(4) + 0.6, dur: 0.5, ease: ease.enter });

  // the trip
  const trip = tl.channel('trip', 0);
  const side = tl.channel('side', 0); // where the chip rides: 0 above, 1 left, -1 right
  const rideK = tl.channel('rideK', 1);
  const camOnion: CameraState = { x: 612, y: 318, k: 1.1 };
  tl.tween(cam, camOnion, { at: voice.at(5) - 0.1, dur: 1.5, ease: ease.move });
  tl.tween(rideK, 0.8, { at: voice.at(5), dur: 1.0, ease: ease.move });
  tl.tween(side, 1, { at: voice.at(5), dur: 1.0, ease: ease.move });
  tl.tween(trip, qIn(TRIP, MID_LOG), { at: on(5, 'dives') - 0.1, dur: 1.5, ease: ease.move });
  const logGlow = tl.channel('logGlow', 0);
  tl.tween(logGlow, 1, { at: on(5, 'logger'), dur: 0.5, ease: ease.enter });
  const clockU = tl.channel('clockU', 0);
  const startLbl = tl.channel('startLbl', 0);
  tl.tween(clockU, 1, { at: T_START - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(startLbl, 1, { at: T_START, dur: 0.5, ease: ease.enter });
  const awaitU = tl.channel('awaitU', 0);
  // the logger's own lines, beside the onion while the first half runs
  const logCard = tl.channel('logCard', 0);
  tl.tween(logCard, 1, { at: on(5, 'logger'), dur: 0.5, ease: ease.enter });
  tl.tween(logCard, 0, { at: on(7, 'turns') - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(awaitU, 1, { at: on(5, 'await'), dur: 0.5, ease: ease.enter });
  tl.tween(trip, qIn(TRIP, MID_HELLO), { at: on(5, 'passes'), dur: 1.4, ease: ease.move });
  tl.tween(logGlow, 0, { at: on(5, 'passes'), dur: 0.8, ease: ease.enter });

  // line 6: hello sets the body; 404 flips to 200
  const helloGlow = tl.channel('helloGlow', 0);
  const bodyU = tl.channel('bodyU', 0);
  const flip = tl.channel('flip', 0);
  const bump = tl.channel('bump', 0);
  const autoU = tl.channel('autoU', 0);
  tl.tween(awaitU, 0, { at: voice.at(6) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(helloGlow, 1, { at: on(6, 'hello'), dur: 0.5, ease: ease.enter });
  tl.tween(bodyU, 1, { at: on(6, 'sets') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bump, 1, { at: on(6, 'flips'), dur: 0.4, ease: ease.enter });
  tl.tween(flip, 1, { at: on(6, 'two') - 0.55, dur: 0.7, ease: ease.move });
  tl.tween(bump, 0, { at: on(6, 'unless'), dur: 0.6, ease: ease.move });
  tl.tween(autoU, 1, { at: on(6, 'unless') - 0.1, dur: 0.7, ease: ease.draw });

  // line 7: nobody deeper; resolves; turns around
  const probeU = tl.channel('probeU', 0);
  const resolvedU = tl.channel('resolvedU', 0);
  const promiseU = tl.channel('promiseU', 0);
  const l7Out = tl.channel('l7Out', 0);
  tl.tween(bodyU, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(autoU, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(probeU, 1, { at: on(7, 'nobody') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(promiseU, 1, { at: on(7, 'promise') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(resolvedU, 1, { at: on(7, 'resolves') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(helloGlow, 0, { at: on(7, 'resolves'), dur: 0.6, ease: ease.enter });
  tl.tween(probeU, 0, { at: on(7, 'turns'), dur: 0.3, ease: ease.enter });
  tl.tween(trip, qOut(TRIP, MID_HELLO), { at: on(7, 'turns') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(side, -1, { at: on(7, 'turns') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(l7Out, 1, { at: voice.at(8) + 0.9, dur: 0.6, ease: ease.enter });

  // line 8: the logger's second half reads the clock and prints
  tl.tween(cam, CAMERA_HOME, { at: voice.at(8), dur: 1.4, ease: ease.move });
  tl.tween(trip, qOut(TRIP, MID_LOG), { at: on(8, 'back') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(logGlow, 1, { at: on(8, 'second'), dur: 0.5, ease: ease.enter });
  const msLbl = tl.channel('msLbl', 0);
  tl.tween(msLbl, 1, { at: T_READ, dur: 0.5, ease: ease.enter });
  const consoleU = tl.channel('consoleU', 0);
  const typed = tl.channel('typed', 0);
  tl.tween(consoleU, 1, { at: on(8, 'prints') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(typed, 3, { at: on(8, 'method'), dur: 0.3, ease: ease.linear });
  tl.tween(typed, 5, { at: on(8, 'URL'), dur: 0.2, ease: ease.linear });
  tl.tween(typed, 11, { at: on(8, 'elapsed'), dur: 0.5, ease: ease.linear });
  const consoleOut = tl.channel('consoleOut', 0);
  tl.tween(consoleOut, 1, { at: voice.at(9) + 0.8, dur: 0.5, ease: ease.enter });

  // line 9: unwound; respond writes the body and ends it
  tl.tween(trip, qOut(TRIP, EXIT_R), { at: voice.at(9) + 0.3, dur: 1.6, ease: ease.move });
  tl.tween(logGlow, 0, { at: on(9, 'unwound'), dur: 0.6, ease: ease.enter });
  const respondU = tl.channel('respondU', 0);
  const writeU = tl.channel('writeU', 0);
  const endU = tl.channel('endU', 0);
  const dotOut = tl.channel('dotOut', 0);
  tl.tween(respondU, 1, { at: on(9, 'respond') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(writeU, 1, { at: on(9, 'writes'), dur: 1.5, ease: ease.linear });
  tl.tween(endU, 1, { at: on(9, 'ends') - 0.05, dur: 0.35, ease: ease.pop });
  tl.tween(dotOut, 1, { at: on(9, 'respond') + 0.2, dur: 0.9, ease: ease.move });

  // line 10: timed, not timed
  const timedU = tl.channel('timedU', 0);
  const notTimedU = tl.channel('notTimedU', 0);
  const streamU = tl.channel('streamU', 0);
  tl.tween(msLbl, 0, { at: voice.at(10) - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(timedU, 1, { at: on(10, 'stops') - 0.1, dur: 1.1, ease: ease.draw });
  tl.tween(notTimedU, 1, { at: on(10, 'body') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(streamU, 1, { at: on(10, 'slow') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, cardIn, hlNew, hlUse, hlListen, count, cardOut, coreK, logIn, csU, serverU, cableU, onceU, topOut,
    flash, readmeU, mwU, oneFnU, bellU, l2Out, dotIn, reqU, resU, wrapU, ctxTag, serverOut, stampU, notFoundU, ghostU,
    l4Out, trip, side, rideK, logGlow, clockU, startLbl, awaitU, logCard, helloGlow, bodyU, flip, bump, autoU, probeU,
    resolvedU, promiseU, l7Out, msLbl, consoleU, typed, consoleOut, respondU, writeU, endU, dotOut, timedU, notTimedU,
    streamU,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ pieces

function Bell({ x, y, ring, opacity }: { x: number; y: number; ring: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const sw = Math.sin(ring * 9) * 14 * (1 - ring);
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) rotate(${sw})`}>
      <circle r={34} fill={K.warn} opacity={0.12} />
      <path d="M-16,10 C-16,-6 -12,-18 0,-18 C12,-18 16,-6 16,10 L21,15 L-21,15 Z" fill={K.warn} stroke="#fff3c4" strokeWidth={2} />
      <circle cy={20} r={5} fill={K.warn} />
      <rect x={-3} y={-24} width={6} height={7} rx={2} fill={K.warn} />
    </g>
  );
}

function Server({ u, out, life }: { u: number; out: number; life: number }) {
  const o = u * (1 - out);
  if (o <= 0.001) return null;
  const { x, y, w, h } = SERVER;
  const k = 0.6 + 0.4 * u;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${k}) translate(${-x},${-y})`}>
      <rect x={x - w / 2 + 5} y={y - h / 2 + 8} width={w} height={h} rx={14} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={14} fill="#3a4550" stroke={K.grey} strokeWidth={3} />
      <Txt x={x} y={y - h / 2 + 34} size={22} color="#e8edf2" weight={700}>
        Node server
      </Txt>
      {[0, 1].map((i) => {
        const yy = y + 4 + i * 32;
        const blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(life * 3.1 + i * 1.7));
        return (
          <g key={i}>
            <rect x={x - w / 2 + 16} y={yy} width={w - 32} height={22} rx={6} fill="#232b33" />
            <circle cx={x - w / 2 + 30} cy={yy + 11} r={5} fill={K.greenLight} opacity={blink} />
            <rect x={x - 22} y={yy + 8} width={70} height={6} rx={3} fill="#56616c" />
          </g>
        );
      })}
    </g>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);

  // card
  const cardIn = n(scene.cardIn);
  const cardOut = n(scene.cardOut);
  const co = clamp01(cardOut);
  const hl = [0, n(scene.hlNew), 0, n(scene.hlUse), n(scene.hlUse), n(scene.hlUse), 0, Math.min(1, n(scene.hlListen))];
  const listenPulse = Math.max(0, n(scene.hlListen) - 1);
  const count = n(scene.count);
  const topOut = n(scene.topOut);
  const csU = n(scene.csU);

  // onion
  const coreK = n(scene.coreK);
  const logIn = n(scene.logIn);
  const coreGrow = seg(co, 0.25, 0.85);
  const flash = n(scene.flash);
  const logGlow = n(scene.logGlow);
  const helloGlow = n(scene.helloGlow);
  const resolvedU = n(scene.resolvedU);
  const l7Out = n(scene.l7Out);
  const sheen = 90 + 72 * Math.sin(life * 0.35);

  // the request
  const trip = n(scene.trip);
  const side = n(scene.side);
  const rideK = n(scene.rideK);
  const dotIn = n(scene.dotIn);
  const dotOut = n(scene.dotOut);
  const bob = Math.sin(life * 2.1) * 3;
  let [dx, dy] = tripXY(TRIP, trip);
  if (trip <= 0.0001) {
    dx = lerp(SLOT[0], D0[0], dotIn);
    dy = lerp(SLOT[1], D0[1], dotIn);
  }
  dx = lerp(dx, RESPOND.x, dotOut);
  dy = lerp(dy + bob * (1 - Math.abs(side) * 0.3), RESPOND.y, dotOut);
  const dotO = seg(dotIn, 0, 0.15) * (1 - seg(dotOut, 0.5, 1));

  const wrapU = n(scene.wrapU);
  const reqU = n(scene.reqU);
  const resU = n(scene.resU);
  const stampU = n(scene.stampU);
  const flip = n(scene.flip);
  const bump = n(scene.bump);

  // the clock
  const clockU = n(scene.clockU);
  const hand = Math.max(0, (Math.min(life, T_READ) - T_START) * CLOCK_SPEED);
  const clockRunning = life >= T_START && life < T_READ;

  const timedU = n(scene.timedU);
  const notTimedU = n(scene.notTimedU);
  const streamU = n(scene.streamU);
  const respondU = n(scene.respondU);
  const writeU = n(scene.writeU);
  const endU = n(scene.endU);

  // rider offsets (the chip and its stamp ride beside the dot)
  const chipOff: [number, number] = [-92 * side, -58 - 6 * (1 - Math.abs(side))];
  const stampOff: [number, number] = [-92 * side, -146];

  const traceEnd = Math.min(trip, qOut(TRIP, EXIT_R));
  const traceO = trip > 0.001 ? 1 : 0;

  return (
    <Camera {...s.get(scene.cam)}>
      <Backlight id="koa-1-back" cx={CX} cy={CY - 120} r={560} color={K.amber} opacity={0.5 + 0.5 * coreGrow} />

      {/* ---------- the onion ---------- */}
      <g opacity={coreGrow}>
        <Floor cx={CX} cy={CY} half={R_LOG + 120} />
        <g transform={`translate(${CX},${CY}) scale(${coreK}) translate(${-CX},${-CY})`}>
          <Band id="koa-1-hello" cx={CX} cy={CY} r0={R_HOLLOW} r1={R_HELLO} look={CREAM_LOOK} glow={helloGlow} />
          <Hollow id="koa-1-hollow" cx={CX} cy={CY} r={R_HOLLOW} lit={resolvedU * (1 - l7Out * 0.6)} />
          <ArcLabel id="koa-1-hello-name" cx={CX} cy={CY} r={MID_HELLO} at={90} span={60} text="hello" size={30} color="#2a2416" />
        </g>
        {logIn > 0.001 && (
          <g transform={`translate(0,${(1 - logIn) * -230})`} opacity={seg(logIn, 0, 0.4)}>
            <Band id="koa-1-log" cx={CX} cy={CY} r0={R_HELLO} r1={R_LOG} look={AMBER_LOOK} glow={logGlow} />
            <ArcLabel id="koa-1-log-name" cx={CX} cy={CY} r={MID_LOG} at={102} span={44} text="logger" size={32} color="#2b1700" />
          </g>
        )}
        {/* a sheen of light travelling over the rim */}
        <path
          d={arcD(CX, CY, (logIn > 0.5 ? R_LOG : R_HELLO * coreK) + 2, sheen + 9, sheen - 9)}
          fill="none"
          stroke="#fff8e6"
          strokeWidth={4}
          strokeLinecap="round"
          opacity={0.55}
        />
        {/* the boot flash: a wedge of light sweeping across */}
        {flash > 0.001 && flash < 0.999 && (
          <path d={bandD(CX, CY, 0, R_LOG + 30, 180 - flash * 150, 150 - flash * 150)} fill="#fff6dc" opacity={0.28 * Math.sin(Math.PI * flash)} />
        )}
      </g>

      {/* the round trip, traced */}
      {traceO > 0 && (
        <g opacity={traceO}>
          <path d={tripD(TRIP, 0, traceEnd)} fill="none" stroke={K.tealRim} strokeWidth={12} strokeOpacity={0.16} strokeLinecap="round" strokeLinejoin="round" />
          <path d={tripD(TRIP, 0, traceEnd)} fill="none" stroke={K.tealRim} strokeWidth={4} strokeOpacity={0.85} strokeLinecap="round" strokeLinejoin="round" />
          {dotOut > 0.001 && (
            <line x1={EXIT[0]} y1={EXIT[1]} x2={lerp(EXIT[0], RESPOND.x - 112, clamp01(dotOut * 1.6))} y2={lerp(EXIT[1], RESPOND.y, clamp01(dotOut * 1.6))} stroke={K.tealRim} strokeWidth={4} strokeOpacity={0.85} strokeLinecap="round" />
          )}
        </g>
      )}

      {/* ---------- line 2 tags ---------- */}
      {(() => {
        const out = 1 - n(scene.l2Out);
        const readme = n(scene.readmeU) * out;
        const mw = n(scene.mwU) * out;
        const one = n(scene.oneFnU) * out;
        const bell = n(scene.bellU) * out;
        const [bx, by] = polar(CX, CY, R_LOG + 22, 38);
        return (
          <g>
            <Txt x={392} y={192} size={24} anchor="end" color={K.amberLight} opacity={readme}>
              the Readme's logger, added
            </Txt>
            <Txt x={918} y={206} size={26} anchor="start" opacity={mw}>
              each ring: a middleware
            </Txt>
            {one > 0.001 && (
              <g opacity={one}>
                <path d={arcD(CX, CY, R_LOG + 10, 178, 2)} fill="none" stroke={K.cream} strokeWidth={6} strokeOpacity={0.5 * one} />
                <Txt x={CX} y={128} size={36} weight={800} color={K.cream}>
                  one function
                </Txt>
              </g>
            )}
            <Bell x={bx} y={by} ring={seg(life, voice.on(2, 'hooks'), voice.on(2, 'hooks') + 1.6)} opacity={bell} />
            <Txt x={bx + 40} y={by + 6} size={26} anchor="start" opacity={bell}>
              error listener
            </Txt>
            <Txt x={bx + 40} y={by + 38} size={22} anchor="start" color={MUTED} opacity={bell}>
              for later
            </Txt>
          </g>
        );
      })()}

      {/* ---------- the server and its handler ---------- */}
      <Server u={n(scene.serverU)} out={n(scene.serverOut)} life={life} />
      {(() => {
        const out = 1 - n(scene.serverOut);
        const cab = n(scene.cableU);
        if (cab <= 0.001 || out <= 0.001) return null;
        const x1 = SERVER.x + SERVER.w / 2;
        const y1 = SERVER.y + 22;
        const [x2, y2] = polar(CX, CY, R_HELLO * 1.35 + 4, 162);
        const d = `M${x1},${y1} C${x1 + 60},${y1} ${x2 - 60},${y2} ${x2},${y2}`;
        const once = n(scene.onceU) * (1 - n(scene.l2Out));
        return (
          <g opacity={out * (1 - n(scene.l2Out) * 0.0)}>
            <path d={d} fill="none" stroke={K.tealRim} strokeWidth={5} strokeLinecap="round" strokeDasharray="200 200" strokeDashoffset={200 * (1 - cab)} opacity={0.9 * (1 - n(scene.logIn) * 0.6)} />
            <circle cx={x1} cy={y1} r={7} fill={K.tealRim} />
            <Txt x={SERVER.x} y={SERVER.y + SERVER.h / 2 + 40} size={24} anchor="middle" color={K.tealLight} opacity={once}>
              1 handler, built once
            </Txt>
          </g>
        );
      })()}

      {/* ---------- the code card, then what is left of it ---------- */}
      {cardIn > 0.001 && topOut < 0.999 && (
        <g opacity={cardIn * (1 - topOut)}>
          {(() => {
            const u = co;
            const x = lerp(CARD.x, SMALL_CARD.x, u);
            const y = lerp(CARD.y, SMALL_CARD.y, u);
            const w = lerp(CARD.w, SMALL_CARD.w, u);
            const h = lerp(CARD.h, SMALL_CARD.h, u) + csU * 36;
            const drift = Math.sin(life * 0.8) * 2 * (1 - u);
            return (
              <g transform={`translate(0,${drift})`}>
                <rect x={x} y={y} width={w} height={h} rx={18} fill="#0e171f" stroke="#33505e" strokeWidth={2} opacity={0.94} />
                <rect x={x} y={y} width={w} height={46} rx={18} fill="#16252f" />
                <rect x={x} y={y + 30} width={w} height={16} fill="#16252f" />
                {[0, 1, 2].map((i) => (
                  <circle key={i} cx={x + 24 + i * 20} cy={y + 23} r={6} fill={['#e0483d', '#f2c14e', '#2e9e5b'][i]} opacity={0.8} />
                ))}
                <Txt x={x + 92} y={y + 32} size={24} anchor="start" color={K.cream} weight={700}>
                  {`Hello Koa${count >= 7.5 ? ' · 8 lines' : ''}`}
                </Txt>
              </g>
            );
          })()}
          {CODE.map((line, i) => {
            const isUse = i >= 3 && i <= 5;
            const isListen = i === 7;
            const y0 = LINE_Y(i);
            let x = CODE_X;
            let y = y0;
            let o = 1;
            let size = 28;
            if (isListen) {
              x = lerp(CODE_X, SMALL_CARD.x + 26, co);
              y = lerp(y0, SMALL_CARD.y + 94, co);
            } else if (isUse) {
              const u = seg(co, 0, 0.7);
              x = lerp(CODE_X, CX - 150, u);
              y = lerp(y0, CY - 150 + (i - 3) * 30, u);
              size = lerp(28, 22, u);
              o = 1 - seg(co, 0.35, 0.7);
            } else {
              o = 1 - seg(co, 0, 0.35);
            }
            if (o <= 0.001 || !line) return null;
            const lit = hl[i];
            const numLit = clamp01(count - i);
            return (
              <g key={i} opacity={o}>
                {lit > 0.001 && (
                  <rect x={x - 16} y={y - 29} width={isListen ? 340 + listenPulse * 0 : 470} height={40} rx={8} fill={K.teal} opacity={0.32 * lit + listenPulse * 0.25} />
                )}
                {co < 0.3 && (
                  <Txt x={CARD.x + 40} y={y} size={22} anchor="end" mono color={numLit > 0.5 ? K.amberLight : '#56697a'} weight={numLit > 0.5 ? 800 : 500} opacity={1 - co / 0.3}>
                    {String(i + 1)}
                  </Txt>
                )}
                <text x={x} y={y} fontSize={size} fontFamily={font.mono} fill={lit > 0.3 ? '#ffffff' : '#b9c7d3'} fontWeight={lit > 0.3 ? 700 : 500} style={{ whiteSpace: 'pre' }}>
                  {line}
                </text>
              </g>
            );
          })}
          {/* blank lines are lines too: their numbers */}
          {co < 0.3 &&
            [2, 6].map((i) => {
              const numLit = clamp01(count - i);
              return (
                <Txt key={i} x={CARD.x + 40} y={LINE_Y(i)} size={22} anchor="end" mono color={numLit > 0.5 ? K.amberLight : '#56697a'} weight={numLit > 0.5 ? 800 : 500} opacity={1 - co / 0.3}>
                  {String(i + 1)}
                </Txt>
              );
            })}
          {csU > 0.001 && (
            <g opacity={csU}>
              <text x={SMALL_CARD.x + 26} y={SMALL_CARD.y + 94 + 40 * csU} fontSize={25} fontFamily={font.mono} fill={K.tealLight} fontWeight={600}>
                = createServer(callback())
              </text>
            </g>
          )}
        </g>
      )}

      {/* ---------- req and res, wrapped into ctx ---------- */}
      {(() => {
        const out = 1 - n(scene.serverOut) * 0;
        const blocks = [
          { u: reqU, name: 'req', sub: 'message in', tx: D0[0] - 66 },
          { u: resU, name: 'res', sub: 'response', tx: D0[0] + 66 },
        ];
        const cx0 = D0[0] + chipOff[0];
        const cy0 = D0[1] + chipOff[1];
        return blocks.map((b, i) => {
          if (b.u <= 0.001 || wrapU >= 0.999) return null;
          const x = lerp(lerp(SLOT[0], b.tx, b.u), cx0 + (i ? 30 : -30), wrapU);
          const y = lerp(lerp(SLOT[1], D0[1] - 170, b.u), cy0, wrapU);
          const k = lerp(1, 0.45, wrapU);
          return (
            <g key={b.name} opacity={out * (1 - seg(wrapU, 0.6, 1))} transform={`translate(${x},${y}) scale(${k})`}>
              <rect x={-52} y={-30} width={104} height={60} rx={10} fill="#4b555f" stroke="#a7b1bb" strokeWidth={2.5} />
              <text y={10} fontSize={30} fontFamily={font.mono} fontWeight={800} fill="#eef2f5" textAnchor="middle">
                {b.name}
              </text>
              <Txt x={0} y={58} size={22} color="#c7d0d8" opacity={1 - wrapU}>
                {b.sub}
              </Txt>
            </g>
          );
        });
      })()}

      {/* the Readme's logger, line for line: the half that runs now is bright */}
      {n(scene.logCard) > 0.001 && (
        <g opacity={n(scene.logCard)}>
          <rect x={862} y={92} width={314} height={150} rx={14} fill="#0b121b" stroke={K.amber} strokeOpacity={0.55} strokeWidth={2} />
          <Txt x={882} y={126} size={19} mono anchor="start" color={life >= T_START ? K.amberLight : K.cream}>
            const start = Date.now();
          </Txt>
          <Txt x={882} y={158} size={19} mono anchor="start" color={n(scene.awaitU) > 0.5 ? K.amberLight : K.cream}>
            await next();
          </Txt>
          <Txt x={882} y={190} size={19} mono anchor="start" color={K.cream} opacity={0.55}>
            const ms = Date.now() - start;
          </Txt>
          <Txt x={882} y={224} size={20} anchor="start" color={K.cream} opacity={0.75}>
            after await: on the way back
          </Txt>
        </g>
      )}

      {/* the logger's clock, on a stem above the onion */}
      {clockU > 0.001 && (
        <g opacity={clamp01(clockU)}>
          <line x1={CLOCK.x} y1={CLOCK.y + 46} x2={CLOCK.x} y2={CY - R_LOG} stroke={K.amber} strokeWidth={4} opacity={0.8} />
          <Clock x={CLOCK.x} y={CLOCK.y} r={44} start={0} hand={hand} lit={clockRunning ? 1 : 0.4} />
          <Txt x={CLOCK.x - 66} y={CLOCK.y + 9} size={25} mono anchor="end" color={K.amberLight} opacity={n(scene.startLbl) * (1 - seg(life, T_READ, T_READ + 0.4))}>
            start = Date.now()
          </Txt>
          <Txt x={CLOCK.x + 66} y={CLOCK.y + 9} size={25} mono anchor="start" color={K.amberLight} opacity={n(scene.msLbl)}>
            ms = Date.now() - start
          </Txt>
        </g>
      )}

      {/* line 5: await next */}
      {(() => {
        const a = n(scene.awaitU);
        if (a <= 0.001) return null;
        const [x, y] = polar(CX, CY, R_HELLO, TRIP.aIn);
        return (
          <g opacity={a}>
            <path d={arcD(CX, CY, R_HELLO, TRIP.aIn + 9, TRIP.aIn - 9)} fill="none" stroke={K.amberLight} strokeWidth={8} strokeLinecap="round" />
            <Txt x={318} y={446} size={28} mono anchor="end" color={K.amberLight} halo>
              await next()
            </Txt>
          </g>
        );
      })()}

      {/* line 6: the body */}
      <Txt x={250} y={214} size={28} mono anchor="middle" color={K.cream} opacity={n(scene.bodyU)} halo>
        ctx.body = 'Hello Koa'
      </Txt>

      {/* line 7: the empty probe into the hollow, and "resolved" */}
      {(() => {
        const p = n(scene.probeU);
        const r = resolvedU * (1 - l7Out);
        const pr = n(scene.promiseU) * (1 - l7Out);
        const [x0, y0] = polar(CX, CY, MID_HELLO - 26, TRIP.aIn);
        const x1 = CX - 8;
        const y1 = CY - 22;
        return (
          <g>
            {p > 0.001 && (
              <g opacity={Math.min(1, p * 2)}>
                <line x1={x0} y1={y0} x2={lerp(x0, x1, p)} y2={lerp(y0, y1, p)} stroke={K.cream} strokeWidth={4} strokeDasharray="8 7" />
                <Txt x={CX} y={CY - 16} size={24} color={K.cream} opacity={seg(p, 0.6, 1) * (1 - resolvedU)}>
                  nobody deeper
                </Txt>
              </g>
            )}
            <Txt x={CX} y={CY - 18} size={28} weight={800} color="#eafff2" opacity={r}>
              resolved
            </Txt>
            <Txt x={935} y={452} size={24} anchor="start" color={MUTED} opacity={pr}>
              promise: a result
            </Txt>
            <Txt x={935} y={482} size={24} anchor="start" color={MUTED} opacity={pr}>
              still on its way
            </Txt>
          </g>
        );
      })()}

      {/* ---------- the dot, its chip and the stamp ---------- */}
      {dotO > 0.001 && (
        <g opacity={dotO}>
          <Dot x={dx} y={dy} r={16} />
          <g transform={`translate(${dx},${dy}) scale(${rideK})`}>
            {wrapU > 0.001 && (
              <g transform={`translate(${chipOff[0]},${chipOff[1]}) scale(${0.4 + 0.6 * wrapU})`} opacity={seg(wrapU, 0.3, 0.8)}>
                <line x1={0} y1={42} x2={92 * side} y2={58 + 6 * (1 - Math.abs(side))} stroke={K.tealRim} strokeWidth={3} opacity={0.6} />
                <Chip x={0} y={0} w={160} h={84} label="" />
                <text x={0} y={-8} fontSize={32} fontWeight={800} fill="#f3fffe" textAnchor="middle" fontFamily={font.mono}>
                  ctx
                </text>
                {(() => {
                  const pills = 1 - n(scene.rideK) * 0 - seg(1 - rideK, 0, 0.1);
                  if (pills <= 0.001) return null;
                  return (
                    <g opacity={pills}>
                      {['req', 'res'].map((t, i) => (
                        <g key={t}>
                          <rect x={-66 + i * 70} y={6} width={62} height={28} rx={7} fill="#4b555f" stroke="#a7b1bb" strokeWidth={1.5} />
                          <text x={-35 + i * 70} y={27} fontSize={20} fontFamily={font.mono} fontWeight={700} fill="#eef2f5" textAnchor="middle">
                            {t}
                          </text>
                        </g>
                      ))}
                    </g>
                  );
                })()}
              </g>
            )}
            {stampU > 0.001 && (
              <Stamp
                x={stampOff[0]}
                y={stampOff[1]}
                a={S404}
                b={S200}
                flip={flip}
                scale={(lerp(2.4, 1, clamp01(stampU)) + 0.25 * bump) * (stampU > 1 ? 1 : 1)}
                rot={lerp(-14, -4, clamp01(stampU)) * (1 - flip)}
                opacity={seg(stampU, 0, 0.3)}
              />
            )}
            {(() => {
              const a = n(scene.autoU) * (1 - l7Out);
              if (a <= 0.001) return null;
              const r = 70;
              const len = 2 * Math.PI * r * 0.8;
              return (
                <g opacity={Math.min(1, a * 2)}>
                  <circle cx={stampOff[0]} cy={stampOff[1]} r={r} fill="none" stroke={K.greenLight} strokeWidth={4} strokeDasharray={`${len * a} ${len * 2}`} transform={`rotate(-80 ${stampOff[0]} ${stampOff[1]})`} />
                  <Txt x={stampOff[0] - 84 * Math.sign(side || 1)} y={stampOff[1] + 8} size={26} anchor={side > 0 ? 'end' : 'start'} color={K.greenLight} weight={700} halo>
                    by default
                  </Txt>
                </g>
              );
            })()}
          </g>
        </g>
      )}

      {/* the words beside the request in lines 3 and 4 */}
      {(() => {
        const out = 1 - n(scene.l4Out);
        const tag = n(scene.ctxTag) * (1 - stampU);
        const nf = n(scene.notFoundU) * out;
        const gh = n(scene.ghostU) * out;
        const sx = D0[0] + 92 * 0;
        return (
          <g>
            <Txt x={sx} y={D0[1] - 132} size={26} anchor="middle" color={K.tealLight} opacity={tag}>
              one object per request
            </Txt>
            <Txt x={sx + 86} y={D0[1] - 152} size={28} anchor="start" weight={700} color="#ff9b8f" opacity={nf} halo>
              Not Found
            </Txt>
            <Txt x={sx + 86} y={D0[1] - 120} size={22} anchor="start" color={MUTED} opacity={nf} halo>
              the default
            </Txt>
            {gh > 0.001 && (
              <g opacity={gh}>
                <rect x={455} y={66} width={112} height={66} rx={14} fill="none" stroke={K.greenLight} strokeWidth={3} strokeDasharray="8 6" />
                <text x={511} y={112} fontSize={40} fontWeight={900} fill={K.greenLight} opacity={0.6} textAnchor="middle" fontFamily={font.ui}>
                  200
                </text>
                <rect x={548} y={48} width={30} height={24} rx={4} fill={K.greenLight} />
                <path d="M553,48 L553,40 C553,30 573,30 573,40 L573,48" fill="none" stroke={K.greenLight} strokeWidth={4} />
                <Txt x={590} y={110} size={26} anchor="start" color={K.greenLight} halo>
                  must be earned
                </Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* ---------- the console line ---------- */}
      {(() => {
        const o = n(scene.consoleU) * (1 - n(scene.consoleOut));
        if (o <= 0.001) return null;
        const full = 'GET / - 2ms';
        const k = Math.floor(n(scene.typed) + 0.001);
        return (
          <g opacity={o}>
            <rect x={60} y={86} width={314} height={70} rx={12} fill="#0b1217" stroke="#33505e" strokeWidth={2} />
            <text x={82} y={133} fontSize={32} fontFamily={font.mono} fill="#e8f4f0" fontWeight={700} style={{ whiteSpace: 'pre' }}>
              {full.slice(0, k)}
              <tspan fill={K.tealRim} opacity={0.5 + 0.5 * Math.sin(life * 6)}>
                ▌
              </tspan>
            </text>
            <Txt x={217} y={188} size={22} color={MUTED}>
              an example, not a measurement
            </Txt>
          </g>
        );
      })()}

      {/* ---------- respond(ctx), the raw response ---------- */}
      {respondU > 0.001 && (
        <g opacity={clamp01(respondU)}>
          <rect x={RESPOND.x - 112} y={RESPOND.y - 32} width={224} height={58} rx={12} fill="#1a2a33" stroke={K.cream} strokeWidth={2.5} />
          <Txt x={RESPOND.x} y={RESPOND.y + 8} size={26} mono color={K.cream} weight={700}>
            respond(ctx)
          </Txt>
          <rect x={STRIP.x} y={STRIP.y} width={STRIP.w} height={STRIP.h} rx={8} fill="#4b555f" stroke="#a7b1bb" strokeWidth={2} />
          <Txt x={STRIP.x + 14} y={STRIP.y + 34} size={22} mono anchor="start" color="#d7dee4" weight={700}>
            res
          </Txt>
          <rect x={STRIP.x + 62} y={STRIP.y + 10} width={62} height={34} rx={8} fill={K.green} opacity={seg(writeU, 0, 0.1)} />
          <text x={STRIP.x + 93} y={STRIP.y + 35} fontSize={22} fontWeight={900} fill="#fff" textAnchor="middle" fontFamily={font.ui} opacity={seg(writeU, 0, 0.1)}>
            200
          </text>
          <text x={STRIP.x + 136} y={STRIP.y + 35} fontSize={25} fontFamily={font.mono} fill="#ffffff" fontWeight={700} style={{ whiteSpace: 'pre' }}>
            {'Hello Koa'.slice(0, Math.round(writeU * 9))}
          </text>
          {endU > 0.001 && (
            <g opacity={clamp01(endU)}>
              <rect x={STRIP.x + STRIP.w - 16} y={STRIP.y - 10 - (1 - clamp01(endU)) * 30} width={12} height={STRIP.h + 20} rx={4} fill={K.cream} />
              <Txt x={STRIP.x + STRIP.w - 10} y={STRIP.y + STRIP.h + 38} size={22} mono color={K.cream}>
                end
              </Txt>
            </g>
          )}
          {streamU > 0.001 &&
            Array.from({ length: 7 }, (_, i) => {
              const ph = (life * 0.25 + i / 7) % 1;
              return <circle key={i} cx={STRIP.x + 136 + ph * (STRIP.w - 166)} cy={STRIP.y + STRIP.h / 2 + 17} r={3.5} fill={K.tealLight} opacity={streamU * Math.sin(Math.PI * ph)} />;
            })}
        </g>
      )}

      {/* ---------- timed / not timed ---------- */}
      {timedU > 0.001 && (
        <g>
          <path d={arcD(CX, CY, R_LOG + 44, 172, 8)} fill="none" stroke={K.amberLight} strokeWidth={5} strokeLinecap="round" strokeDasharray="1200 1200" strokeDashoffset={1200 * (1 - timedU)} />
          {[172, 8].map((a) => {
            const [x0, y0] = polar(CX, CY, R_LOG + 32, a);
            const [x1, y1] = polar(CX, CY, R_LOG + 56, a);
            return <line key={a} x1={x0} y1={y0} x2={x1} y2={y1} stroke={K.amberLight} strokeWidth={5} opacity={seg(timedU, 0.8, 1)} />;
          })}
          <Txt x={CX - 72} y={CLOCK.y + 12} size={34} weight={800} anchor="end" color={K.amberLight} opacity={seg(timedU, 0.4, 1)} halo>
            timed
          </Txt>
        </g>
      )}
      {notTimedU > 0.001 && (
        <g opacity={clamp01(notTimedU * 1.5)}>
          <path
            d={`M${STRIP.x},${RESPOND.y - 44} L${STRIP.x},${RESPOND.y - 58} L${STRIP.x + STRIP.w},${RESPOND.y - 58} L${STRIP.x + STRIP.w},${RESPOND.y - 44}`}
            fill="none"
            stroke={TEXT}
            strokeWidth={4}
            strokeDasharray="500 500"
            strokeDashoffset={500 * (1 - notTimedU)}
          />
          <Txt x={STRIP.x + STRIP.w / 2} y={RESPOND.y - 72} size={32} weight={800} color={TEXT} opacity={seg(notTimedU, 0.4, 1)}>
            not timed
          </Txt>
        </g>
      )}

    </Camera>
  );
}

export const vizScene = () => scene;

// The Runtime Controller, chapter 1: a gold ring, the outer loop, closes round a fixed Worker column and is what gets tested
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Backlight,
  Block,
  C,
  CastDefs,
  Check,
  Cross,
  FONT,
  Folder,
  Gate,
  Label,
  Magnifier,
  Padlock,
  Pill,
  Seat,
  Stamp,
  Ticket,
  Card,
  Wrench,
  clamp,
  lerp,
  mix,
  span,
  stag,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const ID = 'looparena-runtime-controller-1';

// ---------------------------------------------------------------- geometry
const RING = { x: 470, y: 330, r: 235 };
const ringPt = (th: number): Pt => ({ x: RING.x + RING.r * Math.cos(th), y: RING.y + RING.r * Math.sin(th) });
const SEAT: Pt = { x: RING.x, y: RING.y - RING.r };

const COL = { x: 412, w: 116, top: 176, h: 32, pitch: 40 };
const blockY = (i: number) => COL.top + i * COL.pitch;
const N0 = 7; // blocks at the start; the assignment becomes block 8
const REP_DX = 392; // the Reporter copy sits this far right
const CITED = [2, 5];

const CARD = { x: 740, y: 190, w: 280, h: 280 };
const TICKET = { x: 790, y: 112, w: 400, h: 370 };
const PILLS = [
  { text: 'advance', y: 132 },
  { text: 'verify', y: 208 },
  { text: 'stop', y: 284 },
];
const PILL = { x: 40, w: 320, h: 58 };
const ADV_C: Pt = { x: TICKET.x + PILL.x + PILL.w / 2, y: TICKET.y + PILLS[0].y + PILL.h / 2 };
const SLOT8: Pt = { x: COL.x + COL.w / 2, y: blockY(N0) + COL.h / 2 };
const GATE: Pt = { x: 1010, y: 330 };
const FOLDER_L3: Pt = { x: 1096, y: 236 };

// the curved label on the ring, outside its upper-left arc
const ARC_R = RING.r + 24;
const arcAt = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(RING.x + ARC_R * Math.cos(a)).toFixed(1)},${(RING.y + ARC_R * Math.sin(a)).toFixed(1)}`;
};
const ARC_D = `M${arcAt(150)} A${ARC_R},${ARC_R} 0 0 1 ${arcAt(258)}`;

// ---------------------------------------------------------------- timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the column rises, one check passes, one requirement stays untouched
  const rise = tl.channel('rise', 0);
  tl.tween(rise, 1, { at: 0.05, dur: 1.4, ease: ease.enter });
  const row1 = tl.channel('row1', 0);
  tl.tween(row1, 1, { at: voice.on(0, 'one') - 0.1, dur: 0.5, ease: ease.enter });
  const tick = tl.channel('tick', 0);
  tl.tween(tick, 1, { at: voice.on(0, 'passes'), dur: 0.5, ease: ease.draw });
  const row2 = tl.channel('row2', 0);
  tl.tween(row2, 1, { at: voice.on(0, 'another'), dur: 0.5, ease: ease.enter });
  const list = tl.channel('list', 1);
  tl.tween(list, 0, { at: voice.end(0) + 0.3, dur: 0.7, ease: ease.move });

  // line 1: padlock, ring, seat
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(1, 'holds'), dur: 0.6, ease: ease.pop });
  const fixed = tl.channel('fixed', 0);
  tl.tween(fixed, 1, { at: voice.on(1, 'fixed') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fixed, 0, { at: voice.end(2) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: RING.x, y: RING.y + 10, k: 1 }, { at: voice.on(1, 'then'), dur: 1.3, ease: ease.move });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(1, 'evaluates'), dur: 1.3, ease: ease.draw });
  const seat = tl.channel('seat', 0);
  tl.tween(seat, 1, { at: voice.on(1, 'different'), dur: 0.6, ease: ease.pop });
  const tested = tl.channel('tested', 0);
  tl.tween(tested, 1, { at: voice.on(1, 'model'), dur: 0.5, ease: ease.enter });

  // the baton round the ring: steady from "controls", it slows and halts at the seat on "stops"
  const orbit = tl.channel('orbit', 0);
  const o0 = voice.on(1, 'controls');
  const halt = voice.on(8, 'stops') + 0.3;
  const dEnd = 1.6;
  const laps = 8;
  const v = laps / (halt - o0 - (2 * dEnd) / 3);
  const lin = v * (halt - dEnd - o0);
  tl.tween(orbit, lin, { at: o0, dur: halt - dEnd - o0, ease: ease.linear });
  tl.tween(orbit, laps, { at: halt - dEnd, dur: dEnd, ease: ease.enter });

  // the Worker working: its newest block glows
  const work = tl.channel('work', 1);
  tl.tween(work, 0, { at: voice.on(2, 'pauses'), dur: 0.8, ease: ease.move });
  const pause = tl.channel('pause', 0);
  tl.tween(pause, 1, { at: voice.on(2, 'pauses'), dur: 0.5, ease: ease.enter });
  tl.tween(pause, 0, { at: voice.on(2, 'forks'), dur: 0.5, ease: ease.move });

  // line 2: fork the Reporter
  tl.tween(cam, CAMERA_HOME, { at: voice.on(2, 'forks') - 0.1, dur: 1.3, ease: ease.move });
  const fork = tl.channel('fork', 0);
  tl.tween(fork, 1, { at: voice.on(2, 'forks'), dur: 1.4, ease: ease.move });
  const temp = tl.channel('temp', 0);
  tl.tween(temp, 1, { at: voice.on(2, 'temporary'), dur: 0.5, ease: ease.pop });
  tl.tween(tested, 0, { at: voice.on(2, 'forks'), dur: 0.5, ease: ease.move });

  // line 3: read only, no tests, no edits
  const folder = tl.channel('folder', 0);
  tl.tween(folder, 1, { at: voice.on(3, 'inspect') - 0.1, dur: 0.6, ease: ease.enter });
  const look = tl.channel('look', 0);
  tl.tween(look, 1, { at: voice.on(3, 'workspace'), dur: 0.8, ease: ease.move });
  const ro = tl.channel('ro', 0);
  tl.tween(ro, 1, { at: voice.on(3, 'read only'), dur: 0.5, ease: ease.pop });
  const btns = tl.channel('btns', 0);
  tl.tween(btns, 1, { at: voice.on(3, 'but') - 0.1, dur: 0.5, ease: ease.enter });
  const strike1 = tl.channel('strike1', 0);
  tl.tween(strike1, 1, { at: voice.on(3, 'run tests'), dur: 0.5, ease: ease.draw });
  const strike2 = tl.channel('strike2', 0);
  tl.tween(strike2, 1, { at: voice.on(3, 'change'), dur: 0.5, ease: ease.draw });
  const ws = tl.channel('ws', 1);
  tl.tween(ws, 0, { at: voice.end(3) + 0.25, dur: 0.7, ease: ease.move });

  // line 4: Reporter folds into the Evidence Packet
  const pk = tl.channel('pk', 0);
  tl.tween(pk, 1, { at: voice.on(4, 'compiles'), dur: 1.1, ease: ease.move });
  const cite = tl.channel('cite', 0);
  tl.tween(cite, 1, { at: voice.on(4, 'cited'), dur: 0.4, ease: ease.enter });
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.on(4, 'cited') + 0.3, dur: 1.1, ease: ease.move });
  tl.tween(cite, 0, { at: voice.end(4) + 0.3, dur: 0.6, ease: ease.move });
  const tidy = tl.channel('tidy', 0);
  tl.tween(tidy, 1, { at: voice.on(4, 'structured'), dur: 0.6, ease: ease.move });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: voice.on(4, 'Evidence') - 0.1, dur: 0.5, ease: ease.pop });

  // line 5: packet rides up to the seat; history; no repo tools
  const ctrl = tl.channel('ctrl', 0);
  tl.tween(ctrl, 1, { at: voice.on(5, 'Controller'), dur: 0.5, ease: ease.enter });
  const ride = tl.channel('ride', 0);
  tl.tween(ride, 1, { at: voice.on(5, 'receives'), dur: 1.5, ease: ease.move });
  const hist = tl.channel('hist', 0);
  tl.tween(hist, 1, { at: voice.on(5, 'decision') - 0.1, dur: 0.8, ease: ease.enter });
  const tools = tl.channel('tools', 0);
  tl.tween(tools, 1, { at: voice.on(5, 'but'), dur: 0.9, ease: ease.move });
  const toolX = tl.channel('toolX', 0);
  tl.tween(toolX, 1, { at: voice.on(5, 'repository'), dur: 0.5, ease: ease.draw });
  const l5 = tl.channel('l5', 1);
  tl.tween(l5, 0, { at: voice.end(5) + 0.3, dur: 0.7, ease: ease.move });

  // line 6: the Loop Contract and its three buttons
  const tk = tl.channel('tk', 0);
  tl.tween(tk, 1, { at: voice.on(6, 'Loop') - 0.1, dur: 0.9, ease: ease.move });
  const pills = [voice.on(6, 'advance'), voice.on(6, 'request'), voice.on(6, 'or stop')];
  const pOn = pills.map((at, i) => {
    const c = tl.channel(`pill${i}`, 0);
    tl.tween(c, 1, { at: at - 0.05, dur: 0.45, ease: ease.pop });
    return c;
  });
  const lit = pills.map((at, i) => {
    const c = tl.channel(`lit${i}`, 0);
    tl.tween(c, 1, { at: at - 0.05, dur: 0.3, ease: ease.enter });
    if (i < 2) tl.tween(c, 0.0, { at: pills[i + 1] - 0.05, dur: 0.3, ease: ease.move });
    return c;
  });
  tl.tween(lit[2], 0, { at: voice.end(6) + 0.05, dur: 0.35, ease: ease.move });
  tl.tween(lit[0], 1, { at: voice.end(6) + 0.05, dur: 0.35, ease: ease.enter });

  // line 7: advance becomes one bounded assignment and joins the same column
  const asg = tl.channel('asg', 0);
  tl.tween(asg, 1, { at: voice.after(7, 'assignment') - 0.1, dur: 2.0, ease: ease.move });
  const asgLbl = tl.channel('asgLbl', 0);
  tl.tween(asgLbl, 1, { at: voice.on(7, 'one') - 0.1, dur: 0.4, ease: ease.enter });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(7, 'same'), dur: 0.5, ease: ease.enter });
  tl.tween(same, 0, { at: voice.end(7) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(work, 1, { at: voice.after(7, 'assignment') + 1.9, dur: 0.6, ease: ease.enter });
  tl.tween(tk, 0, { at: voice.after(7, 'assignment') + 0.3, dur: 0.6, ease: ease.move });

  // line 8: a stop, the evaluator gate, the ring under test
  const tk2 = tl.channel('tk2', 0);
  tl.tween(tk2, 1, { at: voice.on(8, 'Controller') - 0.2, dur: 0.7, ease: ease.move });
  const stopLit = tl.channel('stopLit', 0);
  tl.tween(stopLit, 1, { at: voice.on(8, 'stops'), dur: 0.35, ease: ease.enter });
  tl.tween(tk2, 0, { at: voice.on(8, 'stops') + 0.6, dur: 0.45, ease: ease.move });
  tl.tween(work, 0, { at: voice.on(8, 'stops'), dur: 0.6, ease: ease.move });
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: voice.on(8, 'evaluator') - 0.05, dur: 0.6, ease: ease.pop });
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: voice.on(8, 'evaluator'), dur: 2.0, ease: ease.move });
  const judges = tl.channel('judges', 0);
  tl.tween(judges, 1, { at: voice.on(8, 'judges') - 0.1, dur: 0.5, ease: ease.enter });
  const glow = tl.channel('glow', 0);
  tl.tween(glow, 1, { at: voice.on(8, 'outer'), dur: 1.0, ease: ease.enter });
  const outer = tl.channel('outer', 0);
  tl.tween(outer, 1, { at: voice.on(8, 'outer') - 0.1, dur: 0.8, ease: ease.enter });
  const under = tl.channel('under', 0);
  tl.tween(under, 1, { at: voice.on(8, 'object') - 0.1, dur: 0.7, ease: ease.enter });

  return {
    tl, cam, life, rise, row1, tick, row2, list, lock, fixed, ring, seat, tested, orbit, work, pause, fork, temp,
    folder, look, ro, btns, strike1, strike2, ws, pk, cite, fly, tidy, title, ctrl, ride, hist, tools, toolX, l5,
    tk, pOn, lit, asg, asgLbl, same, tk2, stopLit, gate, pass, judges, glow, outer, under,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------- pieces
function Ring({ draw, glow, orbit, life }: { draw: number; glow: number; orbit: number; life: number }) {
  if (draw <= 0) return null;
  const len = 100;
  const dash = `${draw * len} ${len}`;
  const common = { cx: RING.x, cy: RING.y, r: RING.r, fill: 'none', pathLength: len, strokeDasharray: dash, transform: `rotate(-90 ${RING.x} ${RING.y})` };
  const breathe = 0.5 + 0.5 * Math.sin(life * 1.3);
  const th = -Math.PI / 2 + orbit * Math.PI * 2;
  const showBaton = orbit > 0 || draw >= 1;
  return (
    <g>
      <circle {...common} stroke={C.gold} strokeWidth={70} opacity={0.05 + 0.03 * breathe + 0.16 * glow} />
      <circle {...common} stroke={C.goldHi} strokeWidth={40} opacity={0.04 + 0.16 * glow} />
      <circle {...common} stroke="#4a3300" strokeWidth={26} />
      <circle {...common} stroke={`url(#${ID}-gold)`} strokeWidth={18} />
      <circle {...common} r={RING.r - 5} stroke="#fff0c0" strokeWidth={2} opacity={0.45 + 0.4 * glow} />
      <circle {...common} r={RING.r + 8} stroke="#2b1d00" strokeWidth={2} opacity={0.6} />
      {showBaton && draw >= 1 &&
        [0, 1, 2, 3, 4, 5].map((k) => {
          const p = ringPt(th - k * 0.05);
          return <circle key={k} cx={p.x} cy={p.y} r={11 - k * 1.5} fill="#fff6d6" opacity={(1 - k / 6) * 0.9} />;
        })}
    </g>
  );
}

/** the Worker column; extra = 0..1 for the 8th block */
function Column({ rise, work, life, cite, extra, dx = 0, dashed = false, opacity = 1, fork = 1 }: {
  rise: number; work: number; life: number; cite: number; extra: number; dx?: number; dashed?: boolean; opacity?: number; fork?: number;
}) {
  if (opacity <= 0.001) return null;
  const n = N0 + (extra >= 1 ? 1 : 0);
  const pulse = 0.55 + 0.45 * Math.sin(life * 3.2);
  return (
    <g opacity={opacity}>
      {Array.from({ length: n }, (_, i) => {
        const a = stag(rise, i, N0, 2);
        if (a <= 0) return null;
        const f = dashed ? stag(fork, N0 - 1 - i, N0, 3) : 1;
        const newest = i === n - 1;
        const hiC = !dashed && CITED.includes(i) ? cite : 0;
        return (
          <Block
            key={i}
            id={ID}
            seed={i}
            x={COL.x + dx * f}
            y={blockY(i) + (1 - a) * 18}
            w={COL.w}
            h={COL.h}
            opacity={a}
            dashed={dashed}
            hi={hiC}
            stroke={hiC > 0 ? mix(C.workerHi, C.cream, hiC) : undefined}
            glow={!dashed && newest ? work * pulse : 0}
          />
        );
      })}
    </g>
  );
}

function Toolbox({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <path d="M-22,-34 V-44 H22 V-34" fill="none" stroke="#a9b2c2" strokeWidth={6} strokeLinejoin="round" />
      <rect x={-62} y={-34} width={124} height={74} rx={10} fill="#5d6678" />
      <rect x={-62} y={-34} width={124} height={22} rx={10} fill="#8a94a6" />
      <rect x={-58} y={-31} width={116} height={5} rx={2.5} fill="#fff" opacity={0.25} />
      <path d="M-20,2 H-6 L-1,7 H20 V28 H-20 Z" fill="#c8cfdb" />
    </g>
  );
}

// ---------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const work = n(scene.work);
  const fork = n(scene.fork);
  const pk = n(scene.pk);
  const asg = n(scene.asg);
  const cite = n(scene.cite);
  const fly = n(scene.fly);
  const ride = n(scene.ride);
  const list = n(scene.list);
  const ringDraw = n(scene.ring);
  const glow = n(scene.glow);

  // Reporter copy: visible from the fork until it folds into the packet
  const repOp = fork > 0 ? clamp(fork * 3) * (1 - span(pk, 0, 0.55)) : 0;
  const repX = COL.x + REP_DX;

  // packet card: grows from the Reporter's bounds, then rides the ring to the seat
  const cardOp = span(pk, 0.15, 0.6) * (1 - span(ride, 0.82, 1));
  let cardBox = {
    x: lerp(repX, CARD.x, pk),
    y: lerp(COL.top, CARD.y, pk),
    w: lerp(COL.w, CARD.w, pk),
    h: lerp(blockY(N0 - 1) + COL.h - COL.top, CARD.h, pk),
  };
  let cardScale = 1;
  if (ride > 0) {
    // leg 1: to the ring's right edge; leg 2: up the ring to the seat
    const a = span(ride, 0, 0.3);
    const b = span(ride, 0.3, 1);
    const p0 = { x: CARD.x + CARD.w / 2, y: CARD.y + CARD.h / 2 };
    const p1 = ringPt(0);
    const pRing = ringPt(-b * Math.PI / 2);
    const c = b > 0 ? pRing : { x: lerp(p0.x, p1.x, a), y: lerp(p0.y, p1.y, a) };
    cardScale = lerp(1, 0.32, a) * (1 - 0.6 * span(ride, 0.85, 1));
    cardBox = { x: c.x - (CARD.w * cardScale) / 2, y: c.y - (CARD.h * cardScale) / 2, w: CARD.w * cardScale, h: CARD.h * cardScale };
  }
  const tidy = n(scene.tidy);
  const ks = cardBox.w / CARD.w;

  // assignment block: from the advance button, round the ring's lower half, into slot 8
  let asgPt: Pt = ADV_C;
  let asgW = PILL.w;
  let asgH = PILL.h;
  if (asg > 0) {
    const a = span(asg, 0, 0.28);
    const b = span(asg, 0.28, 0.78);
    const c = span(asg, 0.78, 1);
    const r0 = ringPt(0);
    const r1 = ringPt(Math.PI / 2);
    if (c > 0) asgPt = { x: lerp(r1.x, SLOT8.x, c), y: lerp(r1.y, SLOT8.y, c) };
    else if (b > 0) asgPt = ringPt(b * Math.PI / 2);
    else asgPt = { x: lerp(ADV_C.x, r0.x, a), y: lerp(ADV_C.y, r0.y, a) };
    asgW = lerp(PILL.w, COL.w, span(asg, 0, 0.3));
    asgH = lerp(PILL.h, COL.h, span(asg, 0, 0.3));
  }
  const extra = asg >= 1 ? 1 : 0;

  // the workspace folder, passing through the gate at the end
  const pass = n(scene.pass);
  const fEnd: Pt = { x: 1140, y: GATE.y + 20 };
  const fStart: Pt = { x: COL.x + COL.w + 40, y: blockY(5) };
  const passPt = { x: lerp(fStart.x, fEnd.x, pass), y: lerp(fStart.y, fEnd.y, pass) + Math.sin(pass * Math.PI) * -20 };
  const gateSpin = span(pass, 0.55, 0.9) * Math.PI * 2 / 3 + life * 0.15;

  const tk = n(scene.tk);
  const tk2 = n(scene.tk2);
  const look = n(scene.look);
  const ws = n(scene.ws);
  const folderOp = n(scene.folder) * ws;
  const magFrom = { x: repX + COL.w + 26, y: blockY(2) };
  const magTo = { x: FOLDER_L3.x + 30, y: FOLDER_L3.y - 18 };
  const mag = { x: lerp(magFrom.x, magTo.x, look), y: lerp(magFrom.y, magTo.y, look) - Math.sin(look * Math.PI) * 30 };

  const tools = n(scene.tools);
  const l5 = n(scene.l5);
  const toolPos = { x: lerp(1130, 900, Math.sin(tools * Math.PI * 0.62) / Math.sin(Math.PI * 0.62)), y: 280 };

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <Backlight id={ID} x={RING.x} y={RING.y} r={420} opacity={0.6 + 0.4 * ringDraw} />

      <Ring draw={ringDraw} glow={glow} orbit={n(scene.orbit)} life={life} />

      {/* the curved verdict on the ring */}
      <defs>
        <path id={`${ID}-arc`} d={ARC_D} />
      </defs>
      {n(scene.outer) > 0 && (
        <text fontSize={32} fontWeight={800} fontFamily={FONT} fill={C.goldText} letterSpacing={0.5}>
          <textPath href={`#${ID}-arc`} startOffset="50%" textAnchor="middle">
            <tspan opacity={n(scene.outer)}>the outer loop </tspan>
            <tspan opacity={n(scene.under)}>is under test</tspan>
          </textPath>
        </text>
      )}

      {/* the Worker column */}
      <Column rise={n(scene.rise)} work={work} life={life} cite={cite} extra={extra} />
      <Wrench x={COL.x + COL.w + 2} y={COL.top - 4} s={0.95} opacity={n(scene.rise)} />
      <Padlock x={COL.x - 2} y={COL.top - 12} s={0.9} opacity={n(scene.lock)} />
      <Label x={COL.x + COL.w + 16} y={322} text="Worker" size={34} color={C.workerHi} opacity={n(scene.rise)} />
      <Label x={COL.x + COL.w + 16} y={360} text="fixed" size={28} color={C.goldText} opacity={n(scene.fixed)} />
      {n(scene.pause) > 0 && (
        <g opacity={n(scene.pause)} transform={`translate(${COL.x + COL.w + 22} ${blockY(N0 - 1) + 2})`}>
          <rect x={0} y={0} width={8} height={24} rx={2} fill={C.workerHi} />
          <rect x={14} y={0} width={8} height={24} rx={2} fill={C.workerHi} />
        </g>
      )}

      {/* line 0: the two-item checklist */}
      {list > 0 && (
        <g opacity={list}>
          <g opacity={n(scene.row1)}>
            <rect x={770} y={226} width={54} height={54} rx={10} fill="#0f2a20" stroke={C.green} strokeWidth={3} />
            <Check x={797} y={252} s={0.85} p={n(scene.tick)} />
            <Label x={846} y={266} text="tests pass" size={36} color={C.text} />
          </g>
          <g opacity={n(scene.row2)}>
            <rect x={770} y={322} width={54} height={54} rx={10} fill="none" stroke={C.warn} strokeWidth={3 + 2 * (0.5 + 0.5 * Math.sin(life * 6))} opacity={0.6 + 0.4 * (0.5 + 0.5 * Math.sin(life * 6))} />
            <Label x={846} y={362} text="requirement B:" size={32} color={C.warn} />
            <Label x={846} y={402} text="untouched" size={32} color={C.warn} />
          </g>
          <Label x={772} y={470} text="an example" size={22} color={C.muted} weight={600} opacity={n(scene.row1)} />
        </g>
      )}

      {/* the seat */}
      <Seat id={ID} x={SEAT.x} y={SEAT.y} r={38} s={n(scene.seat)} glow={glow + span(ride, 0.8, 1) * l5 * 0.6} dial={Math.sin(life * 0.8) * 0.9} />
      <Label x={SEAT.x + 60} y={84} text="the model being tested" size={28} color={C.goldText} opacity={n(scene.tested)} />
      <Label x={SEAT.x + 60} y={84} text="Controller" size={34} color={C.goldText} opacity={n(scene.ctrl)} />

      {/* line 2: the Reporter copy */}
      {repOp > 0 && (
        <g>
          <Column rise={1} work={0} life={life} cite={0} extra={0} dx={REP_DX} dashed fork={fork} opacity={repOp} />
          <Label x={repX + COL.w / 2} y={112} text="Reporter" size={34} color={C.reporter} anchor="middle" opacity={repOp * clamp(fork * 2 - 1)} />
          <Label x={repX + COL.w / 2} y={148} text="a temporary copy" size={24} color={C.reporter} anchor="middle" weight={600} opacity={repOp * n(scene.temp)} />
          <Stamp x={repX + COL.w / 2} y={blockY(3) + 14} text="temporary" color={C.reporter} p={n(scene.temp) * repOp} rot={-14} size={24} />
        </g>
      )}
      <Magnifier x={mag.x} y={mag.y} s={1 + 0.4 * look} opacity={repOp * clamp(fork * 2 - 1)} />

      {/* line 3: the workspace, read only; no tests, no edits */}
      {folderOp > 0 && (
        <g opacity={folderOp}>
          {look > 0 && (
            <line x1={repX + COL.w + 10} y1={COL.top + 30} x2={lerp(repX + COL.w + 10, FOLDER_L3.x - 50, look)} y2={lerp(COL.top + 30, FOLDER_L3.y, look)} stroke={C.reporter} strokeWidth={3} strokeDasharray="6 6" opacity={0.7} />
          )}
          <Folder id={ID} x={FOLDER_L3.x} y={FOLDER_L3.y} s={1.1} />
          <Label x={FOLDER_L3.x} y={318} text="workspace" size={26} color={C.grey} anchor="middle" />
          <g opacity={n(scene.ro)}>
            <rect x={FOLDER_L3.x - 78} y={338} width={156} height={42} rx={21} fill="#0d2f2c" stroke={C.reporter} strokeWidth={2.5} />
            <Label x={FOLDER_L3.x} y={367} text="read only" size={26} color={C.reporter} anchor="middle" />
          </g>
          <g opacity={n(scene.btns)}>
            {[
              { x: 954, text: 'run tests', p: n(scene.strike1) },
              { x: 1100, text: 'edit files', p: n(scene.strike2) },
            ].map((b) => (
              <g key={b.text}>
                <rect x={b.x} y={404} width={138} height={52} rx={26} fill="#1b2236" stroke="#55607a" strokeWidth={2} />
                <Label x={b.x + 69} y={439} text={b.text} size={25} color={mix('#e6edf6', '#8a94a6', b.p)} anchor="middle" weight={700} />
                {b.p > 0 && <line x1={b.x - 6} y1={452} x2={b.x - 6 + 150 * b.p} y2={452 - 44 * b.p} stroke={C.bad} strokeWidth={6} strokeLinecap="round" />}
              </g>
            ))}
          </g>
        </g>
      )}

      {/* line 4: cited blocks fly from the column into the packet */}
      {fly > 0 && fly < 1 &&
        CITED.map((bi, k) => {
          const from = { x: COL.x, y: blockY(bi) };
          const to = { x: CARD.x + 40, y: CARD.y + 172 + k * 44 };
          const u = clamp(fly * 1.2 - k * 0.2);
          const x = lerp(from.x, to.x, u);
          const y = lerp(from.y, to.y, u) - Math.sin(u * Math.PI) * 60;
          const w = lerp(COL.w, 200, u);
          return <Block key={bi} id={ID} seed={bi} x={x} y={y} w={w} h={COL.h} hi={1} stroke={C.cream} />;
        })}

      {/* the Evidence Packet */}
      {cardOp > 0 && (
        <g transform={`translate(${cardBox.x} ${cardBox.y}) scale(${ks})`}>
          <Card id={ID} x={0} y={0} w={CARD.w} h={(cardBox.h / ks)} opacity={cardOp}>
            <g opacity={n(scene.title) * span(ks, 0.75, 0.95)}>
              <text x={CARD.w / 2 - 12} y={50} textAnchor="middle" fontSize={28} fontWeight={850} fill={C.ink} fontFamily={FONT}>
                Evidence Packet
              </text>
              <rect x={24} y={66} width={CARD.w - 48} height={2.5} fill={C.ink} opacity={0.35} />
            </g>
            {[0, 1, 2].map((r) => {
              const jx = (1 - tidy) * [10, -6, 16][r];
              const w = lerp([150, 190, 120][r], 200, tidy);
              return (
                <g key={r} opacity={span(pk, 0.4 + r * 0.12, 0.7 + r * 0.12)}>
                  <circle cx={34 + jx} cy={96 + r * 24} r={4} fill={C.reporter} opacity={tidy} />
                  <rect x={46 + jx} y={92 + r * 24} width={w} height={8} rx={4} fill="#8c7d5c" opacity={0.55} />
                </g>
              );
            })}
            {fly >= 1 &&
              CITED.map((bi, k) => <Block key={bi} id={ID} seed={bi} x={40} y={172 + k * 44 + (1 - tidy) * (k ? 6 : -4)} w={200} h={COL.h} hi={1} />)}
          </Card>
        </g>
      )}

      {/* line 5: history and the toolbox it never gets */}
      {l5 > 0 && (
        <g opacity={l5}>
          <g opacity={n(scene.hist)}>
            {[0, 1, 2].map((k) => {
              const u = clamp(n(scene.hist) * 3 - k);
              return <rect key={k} x={740 + k * 12} y={50 + k * 9 - (1 - u) * 20} width={64} height={38} rx={7} fill={`url(#${ID}-violet)`} stroke="#d9ccff" strokeWidth={1.5} opacity={u} />;
            })}
            <Label x={850} y={90} text="its past decisions" size={28} color={C.violetHi} />
          </g>
          {tools > 0 && (
            <g>
              <Toolbox x={toolPos.x} y={toolPos.y} opacity={clamp(tools * 2)} />
              <Cross x={toolPos.x} y={toolPos.y} r={52} p={n(scene.toolX)} width={9} />
              <Label x={toolPos.x} y={toolPos.y + 92} text="no repo tools" size={30} color={C.bad} anchor="middle" opacity={n(scene.toolX)} />
            </g>
          )}
        </g>
      )}

      {/* line 6–7: the Loop Contract ticket */}
      {tk > 0 && (
        <g>
          <Ticket
            id={ID}
            x={lerp(SEAT.x - 20, TICKET.x, tk)}
            y={lerp(SEAT.y - 20, TICKET.y, tk)}
            w={TICKET.w}
            h={118 + 84 * (n(scene.pOn[0]) + n(scene.pOn[1]) + n(scene.pOn[2]))}
            s={lerp(0.1, 1, tk)}
            opacity={clamp(tk * 2)}
          >
            <text x={30} y={56} fontSize={34} fontWeight={850} fill="#fff" fontFamily={FONT}>
              Loop Contract
            </text>
            <text x={30} y={92} fontSize={24} fontWeight={650} fill="#ece4ff" fontFamily={FONT}>
              = the decision
            </text>
            <rect x={30} y={108} width={TICKET.w - 60} height={2} fill="#fff" opacity={0.3} />
            {PILLS.map((p, i) => {
              const on = n(scene.pOn[i]);
              const away = i === 0 ? span(asg, 0, 0.02) : 0;
              return (
                <g key={p.text} transform={`translate(0 ${(1 - on) * 14})`}>
                  <rect x={PILL.x} y={p.y} width={PILL.w} height={PILL.h} rx={PILL.h / 2} fill="none" stroke="#e8deff" strokeWidth={1.5} strokeDasharray="5 6" opacity={on * away} />
                  <Pill x={PILL.x} y={p.y} w={PILL.w} h={PILL.h} text={i === 0 ? '' : p.text} lit={n(scene.lit[i])} opacity={on * (1 - away)} size={30} />
                  {i === 0 && on * (1 - away) > 0 && (
                    <g opacity={on * (1 - away)}>
                      <text x={PILL.x + PILL.w / 2} y={p.y + PILL.h / 2 + 11} textAnchor="middle" fontSize={30} fontWeight={800} fontFamily={FONT} fill={mix('#d9ccff', '#3b2584', n(scene.lit[0]))} opacity={1 - n(scene.asgLbl)}>
                        advance
                      </text>
                      <text x={PILL.x + PILL.w / 2} y={p.y + PILL.h / 2 + 9} textAnchor="middle" fontSize={24} fontWeight={800} fontFamily={FONT} fill="#3b2584" opacity={n(scene.asgLbl)}>
                        one bounded assignment
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </Ticket>
        </g>
      )}

      {/* line 7: the assignment travelling */}
      {asg > 0 && asg < 1 && (
        <g>
          <rect x={asgPt.x - asgW / 2} y={asgPt.y - asgH / 2} width={asgW} height={asgH} rx={Math.min(asgH / 2, 12)} fill={mix('#f6f1ff', C.violet, span(asg, 0, 0.3))} stroke="#fff" strokeWidth={2} />
          <circle cx={asgPt.x} cy={asgPt.y} r={asgH} fill={C.violet} opacity={0.18} />
        </g>
      )}
      {n(scene.same) > 0 && (
        <g opacity={n(scene.same)}>
          {asg < 1 && <rect x={COL.x} y={blockY(N0)} width={COL.w} height={COL.h} rx={10} fill="none" stroke={C.workerHi} strokeWidth={2} strokeDasharray="6 5" />}
          <line x1={COL.x + COL.w + 14} y1={SLOT8.y} x2={712} y2={SLOT8.y} stroke={C.workerHi} strokeWidth={2.5} strokeDasharray="4 6" />
          <Label x={724} y={SLOT8.y + 10} text="same conversation" size={30} color={C.workerHi} />
        </g>
      )}

      {/* line 8: a stop */}
      {tk2 > 0 && (
        <Ticket id={ID} x={lerp(SEAT.x - 20, TICKET.x, tk2)} y={lerp(SEAT.y - 20, TICKET.y + 80, tk2)} w={TICKET.w} h={150} s={lerp(0.1, 1, tk2)} opacity={clamp(tk2 * 2)}>
          <text x={30} y={50} fontSize={30} fontWeight={850} fill="#fff" fontFamily={FONT}>
            Loop Contract
          </text>
          <Pill x={PILL.x} y={72} w={PILL.w} h={PILL.h} text="stop" lit={n(scene.stopLit)} size={30} />
        </Ticket>
      )}
      <Gate x={GATE.x} y={GATE.y} s={1.2 * n(scene.gate)} spin={gateSpin} lit={span(pass, 0.55, 0.75) * (1 - span(pass, 0.9, 1)) + span(pass, 0.95, 1)} opacity={clamp(n(scene.gate) * 2)} />
      <Label x={GATE.x} y={GATE.y - 124} text="Evaluator" size={34} color={C.green} anchor="middle" opacity={n(scene.gate)} />
      <Label x={GATE.x + 10} y={GATE.y + 136} text="judges the workspace" size={28} color={C.text} anchor="middle" opacity={n(scene.judges)} />
      {pass > 0 && <Folder id={ID} x={passPt.x} y={passPt.y} s={lerp(0.45, 0.95, pass)} opacity={clamp(pass * 5)} />}
    </Camera>
  );
}

export const vizScene = () => scene;

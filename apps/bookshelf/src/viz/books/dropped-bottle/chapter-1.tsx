// The Dropped Bottle, chapter 1: the arm carries the bottle to the bowl, drops it on the way, and lowers an empty hand
// over the bowl without noticing; its policy only plays moves forward, and the success rate is 10%.
import type { ReactNode } from 'react';
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  Arm,
  BENCH_Y,
  Bench,
  Bottle,
  BowlBack,
  BowlFront,
  Brain,
  CastDefs,
  DIM,
  EmptyRing,
  FONT,
  ICE,
  INK,
  Label,
  Rail,
  SIGNAL,
  Shadow,
  TEAL,
  armJoints,
  cableCurve,
  clamp,
  lerp,
  pathD,
  quadAt,
  quadD,
  rot,
  smooth,
  span,
  stag,
} from './cast';
import type { ArmPose, Pt } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'dropped-bottle-1';

// ── the carry: the arm slows to a steady crawl as the bottle slips, never reacting, and keeps going right ──
const CX0 = -90;
/** where the carriage is at the moment of the slip */
const CX_STOP = 426;
const CX_END = 960;
const HX_OFF = 30;
const T_SLIP = voice.on(0, 'slips') - 0.05;
const DECEL = 0.7;
/** the crawl after the slip, px/s: the arm keeps moving right, unaware */
const V2 = 40;
const V = (CX_STOP - CX0 - (V2 * DECEL) / 2) / (T_SLIP - DECEL / 2);
/** the carriage x during the carry (also drives the faint replays) */
function carryX(t: number) {
  if (t <= 0) return CX0;
  const t1 = T_SLIP - DECEL;
  if (t < t1) return CX0 + V * t;
  if (t < T_SLIP) {
    const d = t - t1;
    return CX0 + V * t1 + V * d - ((V - V2) * d * d) / (2 * DECEL);
  }
  return CX_STOP + V2 * (t - T_SLIP);
}
const HY = 250;
const HY_LOW = 352;
const BOWL_X = CX_END + HX_OFF;
const BOWL_Y = 405;
// ── the slip, seen whole over about two and a half seconds: the fingers part, the bottle slides slowly down through
// them (a little lower every half second, leaning as the hand moves on), drops the last few centimetres onto its
// front corner, tips over onto its side and settles ──
/** seconds of the slow slide through the parted fingers */
const SLIDE = 1.6;
const SLIDE_DY = 70;
const SLIDE_A = 10;
/** the short drop from the fingers to the bench */
const DROP = 0.3;
/** the tip over the front corner onto its side */
const TIP = 0.62;
const X_RELEASE = carryX(T_SLIP + SLIDE) + HX_OFF;
const A_HIT = 22;
const CORNER = rot([27, 112], A_HIT);
const Y_HIT = BENCH_Y - CORNER[1];
function fallenAt(r: number, hx: number, hy: number) {
  if (r <= 0) return { x: hx, y: hy, angle: 0 };
  if (r < SLIDE) {
    const u = r / SLIDE;
    const e = 0.6 * u + 0.4 * u * u;
    return { x: hx, y: hy + SLIDE_DY * e, angle: SLIDE_A * e };
  }
  const yr = HY + SLIDE_DY;
  const dt = r - SLIDE;
  if (dt < DROP) {
    const q = dt / DROP;
    return { x: X_RELEASE + V2 * dt, y: yr + (Y_HIT - yr) * q * q, angle: lerp(SLIDE_A, A_HIT, q) };
  }
  const C: Pt = [X_RELEASE + V2 * DROP + CORNER[0], BENCH_Y];
  const k = dt - DROP;
  if (k < TIP) {
    const q = k / TIP;
    const a = lerp(A_HIT, 90, q * q);
    const o = rot([-27, -112], a);
    return { x: C[0] + o[0], y: C[1] + o[1], angle: a };
  }
  const q = clamp((k - TIP) / 0.6);
  const o = rot([-27, -112], 90);
  return { x: C[0] + o[0] + 16 * (1 - (1 - q) * (1 - q)), y: C[1] + o[1] - 7 * Math.sin(Math.PI * q) * (1 - q), angle: 90 };
}
/** the fingers part a little as the bottle starts to slide, then close on nothing once it has left them */
const gapAfter = (r: number) => (r < SLIDE + 0.25 ? 56 + 12 * span(r, 0, 0.3) : lerp(68, 14, span(r, SLIDE + 0.25, SLIDE + 0.6)));

// ── the empty hand's slow cycle over the bowl, lines 2 to 8: lift, glide left, lower, come back ──
const CYC_LIFT = 30;
const CYC_LEFT = 62;
/** offset of the hand from its rest point over the bowl, for a cycle position c (integers are the low rest point) */
function cycleOffset(c: number): [number, number] {
  const f = c - Math.floor(c);
  const q = f * 4;
  const k = Math.floor(q);
  const u = smooth(q - k);
  if (k === 0) return [0, -CYC_LIFT * u];
  if (k === 1) return [-CYC_LEFT * u, -CYC_LIFT];
  if (k === 2) return [-CYC_LEFT, -CYC_LIFT * (1 - u)];
  return [-CYC_LEFT * (1 - u), 0];
}

// ── the faint replays of the same carry and slip, behind lines 2 to 7: kept to the upper left, well clear of the 10%,
// and gone as the bottle starts to tip ──
const LOOP_P = 7.4;
const REPLAY_DX = -170;
const REPLAY_FADE = T_SLIP + SLIDE - 0.3;

// ── the scene frame (what the policy looks at) ──
const FRAME = { x: 535, y: 140, w: 210, h: 130 };
const MINI = { x0: 300, y0: 40, k: FRAME.w / 950 };

// ── the number ──
const NUM_A = { x: 630, y: 300, s: 1 };
const NUM_B = { x: 772, y: 404, s: 0.6 };
const DOTS = Array.from({ length: 20 }, (_, i) => ({ x: -133 + i * 14, ok: i < 2 }));

// ── the robot data: a thin stack, half empty, beside the policy box ──
const STACK = { x: 802, y: 158, w: 44, n: 6, filled: 3 };

// ── the ticks along the rail ──
const TICKS = Array.from({ length: 40 }, (_, i) => 70 + i * 29.2);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 680, y: 350, k: 1.1 }, cameraInterp);
  const life = tl.channel('life', 0);
  const glide = tl.channel('glide', 0);
  const hy = tl.channel('hy', HY);
  const open = tl.channel('open', 0);
  const drop = tl.channel('drop', 0);
  const example = tl.channel('example', 1);
  const dots = tl.channel('dots', 0);
  const dotsOut = tl.channel('dotsOut', 1);
  const loopOn = tl.channel('loopOn', 0);
  const brainGlow = tl.channel('brainGlow', 0);
  const brainLabel = tl.channel('brainLabel', 0);
  const frame = tl.channel('frame', 0);
  const sight = tl.channel('sight', 0);
  const pulses = tl.channel('pulses', 0);
  const arrows = tl.channel('arrows', 0);
  const back = tl.channel('back', 0);
  const backOut = tl.channel('backOut', 1);
  const tag = tl.channel('tag', 0);
  const num = tl.channel('num', 0);
  const bar = tl.channel('bar', 0);
  const numMove = tl.channel('numMove', 0);
  const bubble = tl.channel('bubble', 0);
  const bubbleOn = tl.channel('bubbleOn', 0);
  const ticks = tl.channel('ticks', 0);
  const replay = tl.channel('replay', 0);
  const head = tl.channel('head', 0);
  const data = tl.channel('data', 0);
  const dataLbl = tl.channel('dataLbl', 0);
  const crack = tl.channel('crack', 0);
  const shift = tl.channel('shift', 0);
  const question = tl.channel('question', 0);
  const frozenWord = tl.channel('frozenWord', 0);
  const ice = tl.channel('ice', 0);
  const dim = tl.channel('dim', 0);
  const ring = tl.channel('ring', 0);
  const cyc = tl.channel('cyc', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const lastLine = voice.at(9);
  tl.tween(cam, { x: 690, y: 346, k: 1.13 }, { at: 0, dur: lastLine, ease: ease.linear });
  tl.tween(cam, { x: 800, y: 332, k: 1.2 }, { at: lastLine, dur: 2.6, ease: ease.move });

  // 0–1: carry, come to rest as the bottle slides out and falls, glide on, lower an empty hand, let go of nothing
  tl.tween(drop, 8, { at: T_SLIP, dur: 8, ease: ease.linear });
  tl.tween(glide, 1, { at: voice.on(1, 'arm') - 0.1, dur: voice.on(1, 'lowers') - voice.on(1, 'arm'), ease: ease.move });
  tl.tween(hy, HY_LOW, { at: voice.on(1, 'lowers') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(open, 1, { at: voice.on(1, 'lets go') - 0.05, dur: 0.55, ease: ease.enter });
  // 2–8: the empty hand cycles slowly over the bowl, resting at its low point on "policy", "can't check" and "frozen"
  {
    let t = voice.at(2);
    let c = 0;
    for (const stop of [voice.on(2, 'policy'), voice.on(3, "can't"), voice.on(8, 'frozen')]) {
      const n = Math.max(1, Math.round((stop - t) / 4));
      tl.tween(cyc, c + n, { at: t, dur: stop - t, ease: ease.linear });
      c += n;
      t = stop + 1.0;
    }
  }
  tl.tween(example, 0, { at: voice.on(4, 'ten') - 0.1, dur: 0.5, ease: ease.enter });

  // 2–7: the same carry and slip replays faintly behind the lines about the policy, the replay and the data
  tl.tween(loopOn, 1, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(loopOn, 0, { at: voice.at(8) - 0.3, dur: 0.6, ease: ease.enter });

  // 2: the brain, the camera it looks through, the next motion, "policy"
  tl.tween(brainGlow, 1, { at: voice.on(2, 'brain'), dur: 0.4, ease: ease.enter });
  tl.tween(brainGlow, 0, { at: voice.on(2, 'brain') + 1.4, dur: 1.0, ease: ease.enter });
  tl.tween(frame, 1, { at: voice.on(2, 'looks'), dur: 0.6, ease: ease.enter });
  tl.tween(sight, 1, { at: voice.on(2, 'scene'), dur: 0.8, ease: ease.draw });
  tl.tween(pulses, 1, { at: voice.on(2, 'picks'), dur: 0.3, ease: ease.enter });
  tl.tween(brainLabel, 1, { at: voice.on(2, 'policy'), dur: 0.5, ease: ease.enter });

  // 3: one way only; a check tries to run back and dies out
  tl.tween(arrows, 1, { at: voice.on(3, 'forward'), dur: 0.6, ease: ease.enter });
  tl.tween(back, 0.62, { at: voice.on(3, "can't"), dur: 1.5, ease: ease.enter });
  tl.tween(backOut, 0, { at: voice.on(3, "can't") + 1.3, dur: 0.8, ease: ease.enter });

  // 4: the frame goes; a new target; 10%
  tl.tween(frame, 0, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(sight, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(tag, 1, { at: voice.on(4, 'redirected'), dur: 0.5, ease: ease.enter });
  tl.tween(num, 1, { at: voice.on(4, 'ten'), dur: 0.55, ease: ease.pop });
  tl.tween(bar, 0.1, { at: voice.on(4, 'ten') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(dots, 1, { at: voice.on(4, 'twenty') - 0.05, dur: 0.8, ease: ease.linear });

  // 5: a big model tries to answer; the hand's clock ticks far faster
  tl.tween(bubbleOn, 1, { at: voice.on(5, 'big'), dur: 0.5, ease: ease.enter });
  tl.tween(bubble, 1, { at: voice.on(5, 'big'), dur: 8.2, ease: ease.linear });
  tl.tween(ticks, 1, { at: voice.on(5, 'milliseconds') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(bubbleOn, 0, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(ticks, 0, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.enter });

  // 6: looking back only once it is over
  tl.tween(replay, 1, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(head, 1, { at: voice.on(6, 'over'), dur: 2.6, ease: ease.linear });
  tl.tween(replay, 0, { at: voice.at(7), dur: 0.6, ease: ease.enter });

  // 7: a thin, half-empty stack of robot data beside the policy; the brain cracks as the world shifts
  tl.tween(dataLbl, 1, { at: voice.on(7, 'Robot data'), dur: 0.5, ease: ease.enter });
  tl.tween(data, 1, { at: voice.on(7, 'Robot data'), dur: 1.4, ease: ease.linear });
  tl.tween(crack, 1, { at: voice.on(7, 'break'), dur: 0.45, ease: ease.enter });
  tl.tween(shift, 1, { at: voice.on(7, 'conditions'), dur: 1.0, ease: ease.move });
  tl.tween(dataLbl, 0, { at: voice.at(8) - 0.2, dur: 0.6, ease: ease.enter });

  // 8: the question; the brain ices over
  tl.tween(dotsOut, 0, { at: voice.at(8) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(numMove, 1, { at: voice.at(8) - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(question, 1, { at: voice.on(8, 'question'), dur: 0.7, ease: ease.enter });
  tl.tween(ice, 1, { at: voice.on(8, 'frozen'), dur: 0.8, ease: ease.enter });
  tl.tween(frozenWord, 1, { at: voice.on(8, 'frozen'), dur: 0.6, ease: ease.enter });
  tl.tween(question, 0, { at: voice.at(9), dur: 0.6, ease: ease.enter });

  // 9: everything but the hand dims; an empty ring waits around it
  tl.tween(dim, 1, { at: voice.at(9), dur: 1.4, ease: ease.enter });
  tl.tween(ring, 1, { at: voice.on(9, 'watch') - 0.05, dur: 1.1, ease: ease.draw });

  return {
    tl, cam, life, glide, hy, open, drop, example, dots, dotsOut, loopOn, brainGlow, brainLabel, frame, sight, pulses, arrows, back, backOut, tag, num, bar,
    numMove, bubble, bubbleOn, ticks, replay, head, data, dataLbl, crack, shift, question, frozenWord, ice, dim, ring, cyc,
  };
}
const scene = buildScene();
/** where the carriage is when the glide to the bowl takes over from the crawl */
const G0 = carryX(voice.on(1, 'arm') - 0.1);

interface World {
  pose: ArmPose;
  bottle: { x: number; y: number; angle: number };
  bowlX: number;
  brain: { x: number; label: number; glow: number; crack: number; ice: number };
}

/** The bench, bowl, bottle, arm and policy box — drawn on the stage and again, small, inside the scene frame.
 *  `behind` is drawn on the bench, behind the bowl, the bottle and the arm. */
function WorldView({ w, mini = false, behind }: { w: World; mini?: boolean; behind?: ReactNode }) {
  return (
    <g>
      <Bench id={ID} />
      <Rail />
      {behind}
      <Shadow x={w.bowlX} w={150} />
      <Shadow x={w.bottle.x - 2} w={115} opacity={clamp((w.bottle.y - 300) / 140)} />
      <BowlBack id={ID} x={w.bowlX} y={BOWL_Y} />
      <BowlFront id={ID} x={w.bowlX} y={BOWL_Y} />
      <Bottle id={ID} x={w.bottle.x} y={w.bottle.y} angle={w.bottle.angle} />
      <Arm pose={w.pose} />
      <Brain x={w.brain.x} label={mini ? 0 : w.brain.label} glow={w.brain.glow} crack={w.brain.crack} ice={w.brain.ice} />
    </g>
  );
}

/** One faint replay of the carry and the slip, `tau` seconds into its loop. */
function Replay({ tau, opacity }: { tau: number; opacity: number }) {
  if (opacity < 0.01) return null;
  const cx = carryX(tau);
  const hx = cx + HX_OFF;
  const r = tau - T_SLIP;
  const pose: ArmPose = { cx, hx, hy: HY, gap: gapAfter(r) };
  const b = fallenAt(r, hx, HY);
  const { W } = armJoints(pose);
  return (
    <g opacity={opacity} transform={`translate(${REPLAY_DX},0)`}>
      <path d={quadD(cableCurve(cx, 110, W))} fill="none" stroke="#4b5462" strokeWidth={5} strokeLinecap="round" />
      <Bottle id={ID} x={b.x} y={b.y} angle={b.angle} />
      <Arm pose={pose} />
      <Brain x={cx} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const glide = s.get(scene.glide);
  const cx = glide > 0 ? lerp(G0, CX_END, glide) : carryX(life);
  const swayX = 2 * Math.sin(life * 1.7);
  const swayY = 2 * Math.sin(life * 1.1 + 1);
  const [cyX, cyY] = cycleOffset(s.get(scene.cyc));
  const hx = cx + HX_OFF + swayX + cyX;
  const hy = s.get(scene.hy) + swayY + cyY;
  const drop = s.get(scene.drop);
  const pose: ArmPose = { cx, hx, hy, gap: lerp(gapAfter(drop), 92, s.get(scene.open)) };
  const bottle = fallenAt(drop, hx, hy);
  const loopOn = s.get(scene.loopOn);
  const loopT0 = voice.at(2);
  const tau = life >= loopT0 ? (life - loopT0) % LOOP_P : 0;
  const replayOp = 0.42 * loopOn * (1 - span(tau, REPLAY_FADE, REPLAY_FADE + 0.5));
  const example = s.get(scene.example);
  const dots = s.get(scene.dots);
  const dotsOut = s.get(scene.dotsOut);
  const shift = s.get(scene.shift);
  const bowlX = BOWL_X + 32 * shift;
  const ice = s.get(scene.ice);
  const w: World = {
    pose,
    bottle,
    bowlX,
    brain: { x: cx, label: s.get(scene.brainLabel), glow: s.get(scene.brainGlow), crack: s.get(scene.crack), ice },
  };
  const { W } = armJoints(pose);
  const cable = cableCurve(cx, 110, W);

  // pulses run down the cable, once per motion
  const pulsesOn = s.get(scene.pulses);
  const pulseT = voice.on(2, 'picks');
  const pulseDots: Pt[] = [];
  if (pulsesOn > 0.01 && life >= pulseT) {
    const ph = ((life - pulseT) / 0.9) % 1;
    pulseDots.push(quadAt(cable, ph));
  }
  const arrows = s.get(scene.arrows);
  const back = s.get(scene.back);
  const backOut = s.get(scene.backOut);
  const backCurve: [Pt, Pt, Pt] = [
    [hx + 40, hy + 18],
    [Math.max(cx, hx) + 150, (hy + 110) / 2 + 30],
    [cx + 76, 110 + 4],
  ];
  const frame = s.get(scene.frame);
  const sight = s.get(scene.sight);
  const tag = s.get(scene.tag);
  const num = s.get(scene.num);
  const bar = s.get(scene.bar);
  const nm = s.get(scene.numMove);
  const nx = lerp(NUM_A.x, NUM_B.x, nm);
  const ny = lerp(NUM_A.y, NUM_B.y, nm);
  const ns = lerp(NUM_A.s, NUM_B.s, nm);
  const bubble = s.get(scene.bubble);
  const bubbleOn = s.get(scene.bubbleOn);
  const ticks = s.get(scene.ticks);
  const replay = s.get(scene.replay);
  const head = s.get(scene.head);
  const data = s.get(scene.data);
  const dataLbl = s.get(scene.dataLbl);
  const question = s.get(scene.question);
  const frozenWord = s.get(scene.frozenWord);
  const dim = s.get(scene.dim);
  const ring = s.get(scene.ring);
  const sweep = ((life * 2.4) % 1) * 1.4 - 0.2;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <defs>
        <clipPath id={`${ID}-frame`}>
          <rect x={FRAME.x} y={FRAME.y} width={FRAME.w} height={FRAME.h} rx={8} />
        </clipPath>
        <radialGradient id={`${ID}-dim`} gradientUnits="userSpaceOnUse" cx={hx} cy={hy - 10} r={820}>
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="0.14" stopColor="#000" stopOpacity="0" />
          <stop offset="0.5" stopColor="#000" stopOpacity="0.42" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </radialGradient>
      </defs>

      {/* the hand's clock along the rail */}
      {ticks > 0.01 && (
        <g opacity={ticks}>
          {TICKS.map((x) => {
            const f = (x - 70) / 1140;
            const b = Math.exp(-(((f - sweep) / 0.05) ** 2));
            return <line key={x} x1={x} x2={x} y1={92 - 10 * b} y2={128 + 10 * b} stroke={INK} strokeOpacity={0.25 + 0.75 * b} strokeWidth={2 + 2 * b} strokeLinecap="round" />;
          })}
          <Label x={560} y={172} text="milliseconds" size={28} color={INK} anchor="start" />
        </g>
      )}

      <Label x={160} y={68} text="an example" size={22} color={DIM} anchor="start" weight={500} opacity={example} />

      <WorldView w={w} behind={<Replay tau={tau} opacity={replayOp} />} />

      {/* the cable from the policy to the wrist, and what runs along it */}
      <path d={quadD(cable)} fill="none" stroke="#4b5462" strokeWidth={5} strokeLinecap="round" />
      <path d={quadD(cable)} fill="none" stroke={SIGNAL} strokeOpacity={0.35} strokeWidth={1.5} strokeLinecap="round" />
      {pulseDots.map((p, i) => (
        <g key={i} opacity={pulsesOn}>
          <circle cx={p[0]} cy={p[1]} r={11} fill={INK} opacity={0.18} />
          <circle cx={p[0]} cy={p[1]} r={5} fill={INK} />
        </g>
      ))}
      {arrows > 0.01 &&
        [0.3, 0.55, 0.8].map((u) => {
          const p = quadAt(cable, u);
          const q = quadAt(cable, u + 0.02);
          const a = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
          return (
            <path key={u} d="M-9,-8 L3,0 L-9,8" transform={`translate(${p[0]},${p[1]}) rotate(${a})`} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={arrows} />
          );
        })}
      {back > 0.01 && backOut > 0.01 && (
        <g opacity={backOut}>
          {Array.from({ length: 16 }, (_, i) => i / 15).map((u) => {
            if (u > back) return null;
            const p = quadAt(backCurve, u);
            const fade = 1 - span(u, back - 0.25, back);
            return <circle key={u} cx={p[0]} cy={p[1]} r={4} fill={AMBER} opacity={0.35 + 0.65 * fade} />;
          })}
          <Label x={quadAt(backCurve, 0.15)[0] + 18} y={quadAt(backCurve, 0.15)[1] + 8} text="no feedback" size={24} color={AMBER} anchor="start" opacity={span(back, 0.1, 0.3)} />
        </g>
      )}

      {/* the camera frame, showing the scene itself */}
      {frame > 0.01 && (
        <g opacity={frame}>
          <rect x={FRAME.x - 4} y={FRAME.y - 4} width={FRAME.w + 8} height={FRAME.h + 8} rx={11} fill="#0c1016" stroke={DIM} strokeWidth={2.5} />
          <g clipPath={`url(#${ID}-frame)`}>
            <g transform={`translate(${FRAME.x},${FRAME.y}) scale(${MINI.k}) translate(${-MINI.x0},${-MINI.y0})`}>
              <WorldView w={w} mini />
            </g>
          </g>
          {[
            [FRAME.x - 10, FRAME.y - 10, 1, 1],
            [FRAME.x + FRAME.w + 10, FRAME.y - 10, -1, 1],
            [FRAME.x - 10, FRAME.y + FRAME.h + 10, 1, -1],
            [FRAME.x + FRAME.w + 10, FRAME.y + FRAME.h + 10, -1, -1],
          ].map(([x, y, sx, sy], i) => (
            <path key={i} d={`M${x},${y + 18 * sy} V${y} H${x + 18 * sx}`} fill="none" stroke={INK} strokeWidth={3} />
          ))}
          <Label x={FRAME.x + FRAME.w / 2} y={FRAME.y + FRAME.h + 42} text="scene" size={28} color={INK} />
        </g>
      )}
      {sight > 0.01 && (
        <path
          d={`M${FRAME.x + FRAME.w + 12},${FRAME.y + 40} Q${(FRAME.x + FRAME.w + cx) / 2 + 20},${FRAME.y + 36} ${cx - 82},${118}`}
          fill="none"
          stroke={INK}
          strokeOpacity={0.7 * frame}
          strokeWidth={2.5}
          pathLength={1}
          strokeDasharray={`${sight} 1`}
        />
      )}

      {/* new target, and the test it is from */}
      {tag > 0.01 && (
        <g opacity={tag}>
          <path d={`M${bowlX},${485} l-9,12 h18 Z`} fill={INK} />
          <Label x={bowlX} y={526} text="new target" size={26} color={INK} />
          <Label x={bowlX - 92} y={526} text="LIBERO-Pro · brain: pi-0.5 model" size={24} color={DIM} anchor="end" weight={500} />
        </g>
      )}

      {/* 10%: the success rate, and the twenty tries it comes from */}
      {num > 0.01 && (
        <g transform={`translate(${nx},${ny}) scale(${ns * (0.85 + 0.15 * num)})`} opacity={clamp(num)}>
          <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontSize={116} fontWeight={700} fill={INK}>
            10%
          </text>
          <rect x={-90} y={28} width={180} height={10} rx={5} fill="#2a313c" />
          <rect x={-90} y={28} width={180 * bar} height={10} rx={5} fill={INK} />
          {dotsOut > 0.01 &&
            DOTS.map((d, i) => {
              const u = stag(dots, i, DOTS.length, 0.35);
              if (u < 0.01) return null;
              return <circle key={i} cx={d.x} cy={98} r={5 * (0.6 + 0.4 * u)} fill={d.ok ? TEAL : '#5d6676'} opacity={u * dotsOut} />;
            })}
        </g>
      )}
      {num > 0.01 && (
        <Label x={nx} y={ny + 70 * ns} text="success rate" size={Math.max(20, 24 * ns)} color={DIM} weight={500} opacity={clamp(num)} />
      )}

      {/* the big model's bubble, slow to form, empty */}
      {bubbleOn > 0.01 && (
        <g opacity={bubbleOn}>
          <path
            d="M1080,226 C1066,176 1104,156 1140,156 C1180,156 1204,176 1204,204 C1204,236 1180,254 1140,254 C1124,254 1112,251 1102,246 L1070,266 L1084,240 C1082,236 1081,231 1080,226 Z"
            fill="none"
            stroke={DIM}
            strokeWidth={3}
            pathLength={1}
            strokeDasharray={`${bubble} 1`}
          />
          <Label x={1140} y={298} text="AI model" size={28} color={DIM} />
        </g>
      )}

      {/* the replay bar: it only moves once the attempt is over */}
      {replay > 0.01 && (
        <g opacity={replay}>
          <Label x={548} y={168} text="replay" size={28} color={DIM} anchor="end" />
          <line x1={566} x2={790} y1={159} y2={159} stroke="#3a4250" strokeWidth={6} strokeLinecap="round" />
          <line x1={566} x2={566 + 224 * head} y1={159} y2={159} stroke={DIM} strokeWidth={6} strokeLinecap="round" />
          <circle cx={566 + 224 * head} cy={159} r={11} fill={INK} />
        </g>
      )}

      {/* scarce robot data: a thin stack beside the policy, half of it empty */}
      {dataLbl > 0.01 && (
        <g opacity={dataLbl}>
          <Label x={STACK.x - 10} y={STACK.y - 12} text="robot data" size={26} color={SIGNAL} />
          {Array.from({ length: STACK.n }, (_, i) => {
            const k = STACK.n - 1 - i; // 0 at the bottom
            const y = STACK.y + i * 17;
            const full = k < STACK.filled;
            const u = full ? stag(data, k, STACK.filled, 0.5) : 1;
            return full ? (
              <rect key={i} x={STACK.x - STACK.w / 2} y={y - 4 * (1 - u)} width={STACK.w} height={12} rx={4} fill={SIGNAL} opacity={u} />
            ) : (
              <rect key={i} x={STACK.x - STACK.w / 2} y={y} width={STACK.w} height={12} rx={4} fill="none" stroke={SIGNAL} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="5 4" />
            );
          })}
        </g>
      )}

      {/* the question */}
      {question > 0.01 && (
        <g opacity={question}>
          <Label x={560} y={238} text="Learn from mistakes" size={48} weight={650} />
          <text x={560} y={300} textAnchor="middle" fontSize={48} fontWeight={650} fill={INK} fontFamily={FONT}>
            with a <tspan fill={frozenWord > 0.5 ? ICE : INK}>frozen</tspan> brain?
          </text>
        </g>
      )}

      {dim > 0.01 && <rect x={-300} y={-200} width={1880} height={1120} fill={`url(#${ID}-dim)`} opacity={dim} pointerEvents="none" />}
      <EmptyRing x={hx} y={hy - 8} r={68} draw={ring} spin={life * 12} />
    </Camera>
  );
}
export const vizScene = () => scene;

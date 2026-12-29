// Teach Without the Robot, chapter 1: the rig gains six camera cones, one trigger pulse snaps six sample strips onto
// one time axis, the device warns while recording, and one gesture leaves as one clean package.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BAD,
  Bracket,
  CAM,
  CAM_LIT,
  Check,
  Cone,
  DIM,
  GOOD,
  INK,
  Label,
  PULSE,
  RIG,
  Rig,
  RigDefs,
  SLATE_LIT,
  SOFT,
  Strike,
  VIOLET,
  VIOLET_LIT,
  bump,
  clamp01,
  lerp,
  rigPoints,
  steps,
  vis,
} from './cast';
import type { Pose, Pt } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'hifi-umi-1';

const RIG_Y = 140;
const RIG_S = 0.95;

// the six sample strips
const SX0 = 730;
const SX1 = 1190;
const SW = SX1 - SX0;
const ROW_Y = (i: number) => 280 + 40 * i;
const TICK = 46;
const INSTANT = 1010;
const OFFS = [0, 24, -17, 32, -27, 12]; // a sketch of the misalignment, not data

// stage → screen through the camera
const scr = (p: Pt, c: CameraState): Pt => [(p[0] - c.x) * c.k + 640, (p[1] - c.y) * c.k + 360];

const CAM_HAND: CameraState = { x: 420, y: 440, k: 1.9 };
const CAM_ARC: CameraState = { x: 585, y: 405, k: 1.45 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const end = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, end, { at: 0, dur: end, ease: ease.linear });

  // ── line 0: a person in an ordinary room, and what isn't needed ──
  const rigIn = vis(tl, 'rigIn', 0, undefined, 0.6);
  const room = vis(tl, 'room', 0.1, voice.at(2) - 0.2, 1.2, 0.8);
  const roomLbl = vis(tl, 'roomLbl', voice.on(0, 'ordinary'), voice.end(0) + 0.3);
  const no1 = vis(tl, 'no1', voice.on(0, 'No') - 0.1, voice.end(0) + 0.3);
  const st1 = vis(tl, 'st1', voice.on(0, 'robot'), undefined, 0.45);
  const no2 = vis(tl, 'no2', voice.on(0, 'teleoperation') - 0.1, voice.end(0) + 0.3);
  const st2 = vis(tl, 'st2', voice.on(0, 'rig'), undefined, 0.45);
  const no3 = vis(tl, 'no3', voice.on(0, 'instrumented') - 0.1, voice.end(0) + 0.3);
  const st3 = vis(tl, 'st3', voice.on(0, 'workspace'), undefined, 0.45);

  // the rig's place on the stage
  const rigX = steps(tl, 'rigX', 560, [
    [voice.at(4) - 0.1, 360, 1.1],
    [voice.at(7) - 0.6, 400, 1.0],
    [voice.at(8) - 0.3, 330, 1.0],
  ]);

  // ── line 1: one wrist camera and its blind spot ──
  tl.tween(cam, CAM_HAND, { at: voice.at(1) - 0.15, dur: 1.3, ease: ease.move });
  const one = vis(tl, 'one', voice.on(1, 'One'), voice.end(1) + 0.2);
  const blind = vis(tl, 'blind', voice.on(1, 'lose'), voice.end(1) + 0.2, 0.9);
  const blindLbl = vis(tl, 'blindLbl', voice.on(1, 'blind'), voice.end(1) + 0.2);
  const depth = vis(tl, 'depth', voice.on(1, 'weak'), voice.end(1) + 0.2);
  const swing = steps(tl, 'swing', 0, [
    [voice.on(1, 'lose'), 1, 1.2],
    [voice.at(2) - 0.4, 0, 1.0],
  ]);

  // ── line 2: two head views, two per hand, six views ──
  tl.tween(cam, CAMERA_HOME, { at: voice.end(1) + 0.3, dur: 1.2, ease: ease.move });
  const head = vis(tl, 'head', voice.on(2, 'two head') - 0.1, voice.at(4) - 0.6, 0.7);
  tl.tween(head, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(head, 0, { at: voice.end(7) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(head, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  const handR = vis(tl, 'handR', voice.on(2, 'nonparallel') - 0.1, voice.at(4) - 0.6, 0.7);
  const handL = vis(tl, 'handL', voice.on(2, 'each hand') - 0.1, voice.at(4) - 0.6, 0.7);
  tl.tween(handR, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(handL, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  const count = steps(tl, 'count', 2, [
    [voice.on(2, 'nonparallel') - 0.1, 4, 0.6],
    [voice.on(2, 'each hand') - 0.1, 6, 0.6],
  ]);
  const counter = vis(tl, 'counter', voice.on(2, 'two head') - 0.1, voice.end(2) + 0.3);
  const six = vis(tl, 'six', voice.on(2, 'six'), voice.end(2) + 0.3, 0.4);

  // ── line 3: two fisheyes wrap ≈200° around the gripper ──
  tl.tween(cam, CAM_ARC, { at: voice.at(3) - 0.2, dur: 1.2, ease: ease.move });
  const swell = vis(tl, 'swell', voice.on(3, 'cover'), voice.end(3) + 0.3, 1.0);
  const oldBlind = vis(tl, 'oldBlind', voice.at(3), undefined, 0.5);
  tl.tween(oldBlind, 0, { at: voice.on(3, 'two hundred'), dur: 1.0, ease: ease.move });
  const arc = vis(tl, 'arc', voice.on(3, 'roughly'), voice.end(3) + 0.3, 1.3);
  const deg = vis(tl, 'deg', voice.on(3, 'two hundred') - 0.05, voice.end(3) + 0.3);
  const turnObj = steps(tl, 'turnObj', 0, [
    [voice.on(3, 'contact'), 1, 1.4],
    [voice.on(3, 'more'), 0, 1.0],
  ]);
  const contact = vis(tl, 'contact', voice.on(3, 'contact'), voice.end(3) + 0.3);
  tl.tween(cam, CAMERA_HOME, { at: voice.end(3) + 0.3, dur: 1.1, ease: ease.move });

  // ── line 4: six strips, each a different instant ──
  const strips = vis(tl, 'strips', voice.on(4, 'six') - 0.1, voice.end(6) + 0.4, 0.8);
  const stripLbl = vis(tl, 'stripLbl', voice.on(4, 'six') - 0.1, voice.on(4, 'Software') - 0.3);
  const skew = steps(tl, 'skew', 0, [
    [voice.on(4, 'different'), 1, 1.0],
    [voice.on(6, 'snap') - 0.05, 0, 0.45],
  ]);
  const swLbl = vis(tl, 'swLbl', voice.on(4, 'Software'), voice.end(4) + 0.4);
  const gap = vis(tl, 'gap', voice.on(4, 'out of step') - 0.1, voice.end(6) + 0.4);
  const gapLbl = vis(tl, 'gapLbl', voice.on(4, 'out of step') - 0.1, voice.on(6, 'snap'));

  // ── line 5: one trigger, one pulse to every sensor ──
  const chip = vis(tl, 'chip', voice.on(5, 'single') - 0.1, voice.end(5) + 0.5);
  const chipLbl = vis(tl, 'chipLbl', voice.on(5, 'single') - 0.1, voice.end(5) + 0.5);
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(5, 'pulse') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(pulse, 0.55, { at: voice.on(5, 'pulse') + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(pulse, 0, { at: voice.end(6) + 0.2, dur: 0.6, ease: ease.move });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(5, 'pulse') - 0.05, dur: 1.0, ease: ease.linear });
  const gCam = vis(tl, 'gCam', voice.on(5, 'camera'), voice.end(5) + 0.5, 0.4);
  const gImu = vis(tl, 'gImu', voice.on(5, 'inertial'), voice.end(5) + 0.5, 0.4);
  const gEnc = vis(tl, 'gEnc', voice.on(5, 'gripper'), voice.end(5) + 0.5, 0.4);

  // ── line 6: snap onto one time axis, under 40 µs ──
  const axis = vis(tl, 'axis', voice.on(6, 'one time') - 0.1, voice.end(6) + 0.4);
  const us = vis(tl, 'us', voice.on(6, 'below') - 0.1, voice.end(6) + 0.6);
  const ms = vis(tl, 'ms', voice.on(6, 'below') + 0.4, voice.end(6) + 0.6);

  // ── line 7: warnings while recording ──
  const bubble = vis(tl, 'bubble', voice.on(7, 'warns') - 0.1, voice.end(7) + 0.4);
  const w1 = vis(tl, 'w1', voice.on(7, 'underexposure') - 0.05, voice.end(7) + 0.4);
  const w2 = vis(tl, 'w2', voice.on(7, 'motion') - 0.05, voice.end(7) + 0.4);
  const w3 = vis(tl, 'w3', voice.on(7, 'excessive') - 0.05, voice.end(7) + 0.4);
  const w4 = vis(tl, 'w4', voice.on(7, 'hands') - 0.05, voice.end(7) + 0.4);
  const dark = tl.channel('dark', 0);
  tl.tween(dark, 1, { at: voice.on(7, 'underexposure'), dur: 1.5, ease: ease.linear });
  const blur = tl.channel('blur', 0);
  tl.tween(blur, 1, { at: voice.on(7, 'motion'), dur: 1.4, ease: ease.linear });
  const fast = tl.channel('fast', 0);
  tl.tween(fast, 1, { at: voice.on(7, 'excessive'), dur: 1.4, ease: ease.linear });
  const leave = steps(tl, 'leave', 0, [
    [voice.on(7, 'hands') - 0.05, 1, 0.9],
    [voice.end(7) + 0.4, 0, 0.9],
  ]);

  // ── line 8: one clean package ──
  const pk1 = vis(tl, 'pk1', voice.on(8, 'six') - 0.1, undefined, 0.8);
  const pk2 = vis(tl, 'pk2', voice.on(8, 'measured') - 0.05, undefined, 0.6);
  const pk3 = vis(tl, 'pk3', voice.on(8, 'explicit') - 0.05, undefined, 0.6);
  const pk4 = vis(tl, 'pk4', voice.on(8, 'ready') - 0.05, undefined, 0.8);
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: voice.at(8), dur: 2.2, ease: ease.move });

  return {
    tl, cam, life, rigIn, room, roomLbl, no1, no2, no3, st1, st2, st3, rigX, one, blind, blindLbl, depth, swing,
    head, handR, handL, count, counter, six, swell, oldBlind, arc, deg, turnObj, contact, strips, stripLbl, skew, swLbl,
    gap, gapLbl, chip, chipLbl, pulse, ring, gCam, gImu, gEnc, axis, us, ms, bubble, w1, w2, w3, w4, dark, blur, fast,
    leave, pk1, pk2, pk3, pk4, flow,
  };
}
const scene = buildScene();

// hand-camera cones (relative angles): outer and inner fisheye on each gripper
function handCones(P: ReturnType<typeof rigPoints>, side: 'R' | 'L', spread: number, len: number, opacity: number, lit: number) {
  const g = side === 'R' ? P.gR : P.gL;
  const angles = side === 'R' ? [140, 40] : [40, 140];
  return g.map((p, i) => <Cone key={side + i} x={p[0]} y={p[1]} angle={angles[i]} spread={spread} len={len} opacity={opacity} dot={6} lit={lit} />);
}

/** The cup held in a gripper, with the contact point. */
function Cup({ x, y, s, turn = 0, opacity = 1 }: { x: number; y: number; s: number; turn?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const w = 30 * s;
  const h = 40 * s;
  return (
    <g opacity={opacity} transform={`rotate(${turn * 18},${x},${y})`}>
      <path d={`M${x - w / 2},${y - h / 2} L${x + w / 2},${y - h / 2} L${x + w * 0.42},${y + h / 2} L${x - w * 0.42},${y + h / 2} Z`} fill="#c9a36a" stroke="#f3dcb1" strokeWidth={1.6} />
      <ellipse cx={x} cy={y - h / 2} rx={w / 2} ry={4 * s} fill="#7a5a32" stroke="#f3dcb1" strokeWidth={1.2} />
      <path d={`M${x + w / 2},${y - h * 0.25} q${10 * s},${4 * s} 0,${h * 0.4}`} fill="none" stroke="#f3dcb1" strokeWidth={2.2 * s} />
    </g>
  );
}

function BulbIcon({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g fill="none" stroke={c} strokeWidth={3} strokeLinecap="round">
      <circle cx={x} cy={y - 5} r={11} />
      <path d={`M${x - 6},${y + 10} L${x + 6},${y + 10} M${x - 4},${y + 15} L${x + 4},${y + 15}`} />
    </g>
  );
}
function BlurIcon({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g fill={c}>
      <circle cx={x + 6} cy={y} r={9} />
      <circle cx={x - 2} cy={y} r={9} opacity={0.5} />
      <circle cx={x - 10} cy={y} r={9} opacity={0.25} />
    </g>
  );
}
function SpeedIcon({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g stroke={c} strokeWidth={3} strokeLinecap="round">
      <path d={`M${x - 16},${y - 8} L${x - 2},${y - 8} M${x - 20},${y} L${x - 4},${y} M${x - 16},${y + 8} L${x - 2},${y + 8}`} />
      <circle cx={x + 9} cy={y} r={7} fill={c} />
    </g>
  );
}
function EdgeIcon({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g fill="none" stroke={c} strokeWidth={3}>
      <rect x={x - 16} y={y - 12} width={22} height={24} rx={3} strokeDasharray="4 3" />
      <circle cx={x + 12} cy={y} r={6} fill={c} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const c = s.get(S.cam);
  const t = s.get(S.life);
  const rigX = s.get(S.rigX);
  const swing = s.get(S.swing);
  const fast = s.get(S.fast);
  const leave = s.get(S.leave);
  const speedK = 1 + 2.2 * bump(fast);
  const ph = t * 0.9 + 2.6 * bump(fast) * Math.sin(t * 7);
  const zoomed = clamp01((c.k - 1) / 0.6);
  const amp = 1 - 0.75 * zoomed;
  const pose: Pose = {
    rx: -125 + amp * 20 * Math.sin(ph) * speedK - 16 * swing - 150 * leave,
    ry: 282 + amp * 16 * Math.sin(ph + 1.1) + 12 * swing - 40 * leave,
    lx: 125 + 10 * Math.sin(t * 0.7 + 2),
    ly: 288 + 8 * Math.sin(t * 0.6),
    rOpen: 0.15,
    lOpen: 0.45 + 0.2 * Math.sin(t * 0.8),
  };
  const P = rigPoints(rigX, RIG_Y, RIG_S, pose);
  const rigIn = s.get(S.rigIn);

  // line 1 geometry: the inner wrist camera and the cup in front of it
  const cupC: Pt = [P.handR[0], P.handR[1] + 66 * RIG_S];
  const wcam = P.gR[1];
  const blindWedge = (len: number) => {
    const dx = cupC[0] - wcam[0];
    const dy = cupC[1] - wcam[1];
    const d = Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx);
    const half = Math.atan((17 * RIG_S) / d) + 0.04;
    const r0 = d + 10;
    const p = (r: number, k: number): Pt => [wcam[0] + r * Math.cos(a + k * half), wcam[1] + r * Math.sin(a + k * half)];
    const A = p(r0, -1);
    const B = p(len, -1);
    const C = p(len, 1);
    const D = p(r0, 1);
    return { d: `M${A[0]},${A[1]} L${B[0]},${B[1]} A${len},${len} 0 0 1 ${C[0]},${C[1]} L${D[0]},${D[1]} Z`, mid: p(len * 0.78, 0) };
  };
  const blind = s.get(S.blind);
  const oldBlind = s.get(S.oldBlind);
  const wedgeLen = 150;
  const bw = blindWedge(wedgeLen * Math.max(blind, oldBlind));
  const one = s.get(S.one);

  // cones
  const head = s.get(S.head);
  const handR = s.get(S.handR);
  const handL = s.get(S.handL);
  const swell = s.get(S.swell);
  const pulse = s.get(S.pulse);
  const lit = pulse;
  const gCam = s.get(S.gCam);
  const gImu = s.get(S.gImu);
  const gEnc = s.get(S.gEnc);

  // line 3: the 200° arc around the right gripper
  const arcU = s.get(S.arc);
  const gc: Pt = [P.handR[0], P.handR[1] + 30 * RIG_S];
  const arcR = 118;
  const a0 = (-10 * Math.PI) / 180;
  const aSpan = ((200 * Math.PI) / 180) * arcU;
  const arcPath = `M${gc[0] + arcR * Math.cos(a0)},${gc[1] + arcR * Math.sin(a0)} A${arcR},${arcR} 0 ${aSpan > Math.PI ? 1 : 0} 1 ${gc[0] + arcR * Math.cos(a0 + aSpan)},${gc[1] + arcR * Math.sin(a0 + aSpan)}`;

  // strips
  const strips = s.get(S.strips);
  const skew = s.get(S.skew);
  const scroll = (t * 34) % TICK;
  const stripOff = (1 - strips) * 60;
  const offs = OFFS.map((o) => o * skew);
  const lo = Math.min(...offs);
  const hi = Math.max(...offs);
  const gap = s.get(S.gap);
  const camPts: Pt[] = [P.camR, P.camL, P.gR[0], P.gR[1], P.gL[0], P.gL[1]];

  // warnings
  const dark = s.get(S.dark);
  const blur = s.get(S.blur);
  const ws = [s.get(S.w1), s.get(S.w2), s.get(S.w3), s.get(S.w4)];
  const wText = ['underexposure', 'motion blur', 'too fast', 'hands leaving view'];
  const wIcons = [BulbIcon, BlurIcon, SpeedIcon, EdgeIcon];
  const outside = leave > 0.6;

  // package
  const pk = [s.get(S.pk1), s.get(S.pk2), s.get(S.pk3), s.get(S.pk4)];
  const flow = s.get(S.flow);
  const pkx = 640 + 14 * pk[3];

  // count
  const count = s.get(S.count);
  const counter = s.get(S.counter);

  return (
    <g>
      <RigDefs uid={UID} />
      <Camera {...c}>
        {/* the room */}
        {s.get(S.room) > 0.01 && (
          <g opacity={s.get(S.room) * 0.55} stroke="#6f6886" strokeWidth={2} fill="none">
            <rect x={240} y={70} width={800} height={380} rx={2} />
            <path d="M240,450 L60,640 M1040,450 L1220,640 M240,70 L60,-20 M1040,70 L1220,-20" />
          </g>
        )}
        {/* head cones sit behind the figure */}
        {head > 0.01 && (
          <g>
            <Cone x={P.camR[0]} y={P.camR[1]} angle={100} spread={64} len={430} opacity={head} lit={lit * gCam} />
            <Cone x={P.camL[0]} y={P.camL[1]} angle={80} spread={64} len={430} opacity={head} lit={lit * gCam} />
          </g>
        )}
        <Rig uid={UID} x={rigX} y={RIG_Y} s={RIG_S} pose={pose} opacity={rigIn * (1 - 0.55 * bump(dark))} handTint={[outside ? BAD : RIG, RIG]} />
        {/* motion blur: ghosts of the right gripper */}
        {blur > 0.001 && blur < 1 &&
          [1, 2, 3].map((k) => (
            <circle key={k} cx={P.handR[0] + k * 16} cy={P.handR[1] + 30} r={30} fill={RIG} opacity={0.18 * bump(blur) / k} />
          ))}
        {fast > 0.001 && fast < 1 && (
          <g stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={bump(fast)}>
            {[-20, 0, 20].map((d) => (
              <line key={d} x1={P.handR[0] + 50} y1={P.handR[1] + d + 20} x2={P.handR[0] + 100} y2={P.handR[1] + d + 20} />
            ))}
          </g>
        )}
        <Cup x={cupC[0]} y={cupC[1]} s={RIG_S} turn={s.get(S.turnObj)} opacity={rigIn} />

        {/* line 1: one wrist camera, and the wedge it can't see */}
        {one > 0.01 && <Cone x={wcam[0]} y={wcam[1]} angle={120} spread={78} len={wedgeLen} opacity={one} dot={6} />}
        {(blind > 0.01 || oldBlind > 0.01) && (
          <g opacity={Math.max(blind, oldBlind)}>
            <path d={bw.d} fill="#05060a" opacity={0.92} />
            <path d={bw.d} fill="none" stroke="#5b6070" strokeWidth={1.5} strokeDasharray="4 3" />
          </g>
        )}
        {/* hand cones */}
        {handR > 0.01 && handCones(P, 'R', 70, 160, handR, lit * gCam)}
        {handL > 0.01 && handCones(P, 'L', 70, 160, handL, lit * gCam)}
        {swell > 0.01 &&
          P.gR.map((p, i) => (
            <Cone key={i} x={p[0]} y={p[1]} angle={i === 0 ? 140 : 40} spread={lerp(70, 112, swell)} len={lerp(110, 120, swell)} opacity={swell} dot={5} />
          ))}
        {arcU > 0.001 && (
          <g fill="none" strokeLinecap="round" opacity={s.get(S.deg) > 0 || arcU > 0 ? 1 : 0}>
            <path d={arcPath} stroke={CAM_LIT} strokeWidth={10} opacity={0.25} />
            <path d={arcPath} stroke={CAM_LIT} strokeWidth={3.5} />
          </g>
        )}
        {s.get(S.contact) > 0.01 && (
          <g opacity={s.get(S.contact)}>
            <circle cx={cupC[0] + 16} cy={cupC[1] - 4} r={9} fill={GOOD} opacity={0.35} />
            <circle cx={cupC[0] + 16} cy={cupC[1] - 4} r={4.5} fill={GOOD} />
          </g>
        )}
      </Camera>
      {dark > 0 && dark < 1 && <rect x={0} y={0} width={1280} height={720} fill="#000" opacity={0.5 * bump(dark)} />}

      {/* ── labels outside the camera, so they stay large ── */}
      {(() => {
        const items = [
          { o: s.get(S.no1), st: s.get(S.st1), y: 250, txt: 'no robot', w: 150 },
          { o: s.get(S.no2), st: s.get(S.st2), y: 330, txt: 'no teleop rig', w: 210 },
          { o: s.get(S.no3), st: s.get(S.st3), y: 410, txt: 'no tracking studio', w: 290 },
        ];
        return items.map((it, i) =>
          it.o > 0.01 ? (
            <g key={i} transform={`translate(${(1 - it.o) * 30},0)`}>
              <Label x={860} y={it.y} size={36} anchor="start" opacity={it.o} color={SOFT}>
                {it.txt}
              </Label>
              <Strike x1={852} x2={868 + it.w} y={it.y - 12} u={it.st} opacity={it.o} />
            </g>
          ) : null,
        );
      })()}
      <Label x={640} y={58} size={30} color={SOFT} opacity={s.get(S.roomLbl)}>
        a person in an ordinary room
      </Label>

      {/* line 1 labels */}
      {one > 0.01 &&
        (() => {
          const w = scr(wcam, c);
          return (
            <g>
              <line x1={w[0] + 10} y1={w[1] + 8} x2={w[0] + 80} y2={w[1] + 86} stroke={CAM} strokeWidth={2} opacity={one} />
              <Label x={w[0] + 88} y={w[1] + 104} size={32} anchor="start" color={CAM_LIT} opacity={one}>
                one wrist camera
              </Label>
            </g>
          );
        })()}
      {s.get(S.blindLbl) > 0.01 &&
        (() => {
          const m = scr(bw.mid, c);
          const o = s.get(S.blindLbl);
          return (
            <g opacity={o}>
              <Label x={m[0]} y={m[1] + 16} size={52} weight={700} color={DIM} opacity={0.6 + 0.4 * Math.abs(Math.sin(t * 3))}>
                ?
              </Label>
              <Label x={m[0] - 70} y={m[1] + 20} size={32} anchor="end" color={SOFT}>
                blind spot
              </Label>
            </g>
          );
        })()}
      {s.get(S.depth) > 0.01 && (
        <g opacity={s.get(S.depth)}>
          <rect x={884} y={236} width={34} height={160} rx={8} fill="none" stroke="#5b6070" strokeWidth={2} />
          <rect x={888} y={374 - 8 * Math.abs(Math.sin(t * 2.5))} width={26} height={18 + 8 * Math.abs(Math.sin(t * 2.5))} rx={5} fill="#7b8090" />
          <Label x={901} y={218} size={30} anchor="middle" color={SOFT}>
            weak depth
          </Label>
        </g>
      )}

      {/* line 2: counter */}
      {counter > 0.01 && (
        <g opacity={counter}>
          {[2, 4, 6].map((n) => {
            const o = clamp01(1 - Math.abs(count - n) * 1.6);
            return o > 0.01 ? (
              <Label key={n} x={1060} y={300 + (count - n) * 50} size={130} weight={700} color={CAM_LIT} opacity={o}>
                {n}
              </Label>
            ) : null;
          })}
          <Label x={1060} y={360} size={36} color={INK}>
            views
          </Label>
          <Label x={1240} y={84} size={22} anchor="end" color={SOFT}>
            UMI = universal manipulation interface,
          </Label>
          <Label x={1240} y={112} size={22} anchor="end" color={SOFT}>
            a handheld gripper with sensors
          </Label>
          <Label x={1060} y={420} size={28} color={SOFT} opacity={clamp01(3 - count)}>
            2 head views
          </Label>
          <Label x={1060} y={420} size={28} color={SOFT} opacity={clamp01(count - 2) * clamp01(5 - count)}>
            + 2 on one hand
          </Label>
          <Label x={1060} y={420} size={28} color={SOFT} opacity={clamp01(count - 4)}>
            2 head + 2 per hand
          </Label>
          {s.get(S.six) > 0.01 && <circle cx={1060} cy={255} r={95} fill="none" stroke={CAM_LIT} strokeWidth={3} opacity={s.get(S.six) * 0.6} />}
        </g>
      )}

      {/* line 3: 200° */}
      {s.get(S.deg) > 0.01 &&
        (() => {
          const o = s.get(S.deg);
          return (
            <g opacity={o}>
              <Label x={1225} y={300} size={104} weight={700} color={CAM_LIT} anchor="end">
                ≈ 200°
              </Label>
              <Label x={1220} y={350} size={30} color={SOFT} anchor="end">
                around each gripper
              </Label>
            </g>
          );
        })()}
      {s.get(S.contact) > 0.01 &&
        (() => {
          const p = scr([cupC[0] + 16, cupC[1] - 4], c);
          return (
            <Label x={p[0] - 10} y={p[1] + 150} size={30} color={GOOD} anchor="middle" opacity={s.get(S.contact)}>
              contact stays in view
            </Label>
          );
        })()}

      {/* lines 4 to 6: the strips */}
      {strips > 0.01 && (
        <g opacity={strips} transform={`translate(${stripOff},0)`}>
          {camPts.map((p, i) => (
            <path key={i} d={`M${p[0]},${p[1]} C${p[0] + 120},${p[1]} ${SX0 - 120},${ROW_Y(i)} ${SX0 - 8},${ROW_Y(i)}`} fill="none" stroke={CAM} strokeWidth={1.6} opacity={0.4} />
          ))}
          {OFFS.map((_, i) => {
            const y = ROW_Y(i);
            const xs: number[] = [];
            for (let k = -1; k <= SW / TICK + 1; k++) {
              const x = SX0 + k * TICK - scroll + offs[i] + (INSTANT - SX0) % TICK;
              if (x > SX0 + 4 && x < SX1 - 4) xs.push(x);
            }
            return (
              <g key={i}>
                <rect x={SX0} y={y - 14} width={SW} height={28} rx={6} fill="#141826" stroke="#39415a" strokeWidth={1.5} />
                <circle cx={SX0 - 8} cy={y} r={6} fill={CAM} />
                {xs.map((x, k) => (
                  <rect key={k} x={x - 2} y={y - 9} width={4} height={18} rx={1.5} fill={mixLit(lit, Math.abs(x - INSTANT) < 6)} />
                ))}
              </g>
            );
          })}
          {/* the instant: where the pulse lands */}
          {lit > 0.01 && (
            <g opacity={lit}>
              <rect x={INSTANT - 7} y={ROW_Y(0) - 26} width={14} height={ROW_Y(5) - ROW_Y(0) + 52} fill={PULSE} opacity={0.18} />
              <line x1={INSTANT} y1={ROW_Y(0) - 26} x2={INSTANT} y2={ROW_Y(5) + 26} stroke={PULSE} strokeWidth={3} />
            </g>
          )}
          {gap > 0.01 && (
            <Bracket x1={INSTANT + lo - 3} x2={INSTANT + hi + 3} y={ROW_Y(0) - 22} color={skew > 0.15 ? BAD : GOOD} opacity={gap} down tick={10} width={3.5} />
          )}
          <Label x={SX0} y={ROW_Y(0) - 36} size={28} anchor="start" color={CAM_LIT} opacity={s.get(S.stripLbl)}>
            one strip per camera
          </Label>
          <Label x={SX0} y={ROW_Y(0) - 36} size={28} anchor="start" color={SLATE_LIT} opacity={s.get(S.swLbl)}>
            software timestamps
          </Label>
          <Label x={SX1} y={ROW_Y(0) - 36} size={28} anchor="end" color={BAD} opacity={s.get(S.gapLbl)}>
            out of step
          </Label>
          {s.get(S.axis) > 0.01 && (
            <g opacity={s.get(S.axis)}>
              <line x1={SX0} y1={ROW_Y(0) - 34} x2={SX1} y2={ROW_Y(0) - 34} stroke={INK} strokeWidth={2.5} />
              <path d={`M${SX1 + 4},${ROW_Y(0) - 34} l-14,-8 l0,16 Z`} fill={INK} />
              <Label x={SX0 - 16} y={ROW_Y(0) - 25} size={28} anchor="end" color={INK}>
                one time axis
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 5: the trigger chip and its pulse */}
      {s.get(S.chip) > 0.01 &&
        (() => {
          const o = s.get(S.chip);
          const ch = P.chest;
          const ring = s.get(S.ring);
          const imu: Pt[] = [[P.head[0], P.head[1] - 52], P.cubeR, P.cubeL];
          const enc: Pt[] = [P.jawR, P.jawL];
          const all = [...camPts, ...imu, ...enc];
          return (
            <g opacity={o}>
              {lit > 0.01 &&
                all.map((p, i) => <line key={i} x1={ch[0]} y1={ch[1]} x2={p[0]} y2={p[1]} stroke={PULSE} strokeWidth={2} opacity={lit * 0.8} />)}
              {ring > 0.01 && ring < 1 && <circle cx={ch[0]} cy={ch[1]} r={30 + ring * 300} fill="none" stroke={PULSE} strokeWidth={3} opacity={1 - ring} />}
              <rect x={ch[0] - 24} y={ch[1] - 18} width={48} height={36} rx={5} fill="#2a2410" stroke={PULSE} strokeWidth={2.5} />
              <path d={`M${ch[0] - 12},${ch[1] + 6} l8,-12 l8,12 l8,-12`} fill="none" stroke={PULSE} strokeWidth={2.5} />
              {imu.map((p, i) => (
                <rect key={i} x={p[0] - 8} y={p[1] - 8} width={16} height={16} rx={3} fill={lit > 0.3 ? PULSE : '#3a3420'} stroke={PULSE} strokeWidth={1.5} opacity={0.4 + 0.6 * Math.max(gImu, lit)} />
              ))}
              {enc.map((p, i) => (
                <circle key={i} cx={p[0]} cy={p[1] - 36} r={7} fill={lit > 0.3 ? PULSE : '#3a3420'} stroke={PULSE} strokeWidth={1.5} opacity={0.4 + 0.6 * Math.max(gEnc, lit)} />
              ))}
              {[...(gCam > 0.01 ? camPts : []), ...(gImu > 0.01 ? imu : []), ...(gEnc > 0.01 ? enc.map((p): Pt => [p[0], p[1] - 36]) : [])].map((p, i) => (
                <circle key={'h' + i} cx={p[0]} cy={p[1]} r={16} fill="none" stroke={PULSE} strokeWidth={2.5} opacity={0.9} />
              ))}
            </g>
          );
        })()}
      <Label x={552} y={350} size={30} anchor="start" color={PULSE} opacity={s.get(S.chipLbl)}>
        one trigger
      </Label>
      {(() => {
        const parts = [
          { o: gCam, txt: 'cameras', x: 735 },
          { o: gImu, txt: 'inertial sensors', x: 868 },
          { o: gEnc, txt: 'encoders', x: 1090 },
        ];
        return parts.map((p) => (
          <Label key={p.txt} x={p.x} y={200} size={26} anchor="start" color={PULSE} opacity={p.o}>
            {p.txt}
          </Label>
        ));
      })()}

      {/* line 6: under 40 µs, against milliseconds */}
      <Label x={1062} y={196} size={84} weight={700} color={GOOD} opacity={s.get(S.us)}>
        {'< 40 µs'}
      </Label>
      <Label x={735} y={186} size={28} color={INK} anchor="start" opacity={s.get(S.us)}>
        offset
      </Label>
      <Label x={962} y={98} size={28} color={SLATE_LIT} opacity={s.get(S.ms)}>
        software timestamps: milliseconds
      </Label>

      {/* line 7: warnings */}
      {s.get(S.bubble) > 0.01 &&
        (() => {
          const o = s.get(S.bubble);
          const x = P.head[0] + 80;
          const y = P.head[1] - 70;
          return (
            <g opacity={o}>
              <path d={`M${x},${y} h96 a14,14 0 0 1 14,14 v34 a14,14 0 0 1 -14,14 h-66 l-22,18 l4,-18 h-12 a14,14 0 0 1 -14,-14 v-34 a14,14 0 0 1 14,-14 Z`} fill="#2b1d24" stroke={BAD} strokeWidth={2.5} />
              {[0, 1, 2].map((k) => (
                <path key={k} d={`M${x + 34 + k * 16},${y + 18} q8,13 0,26`} fill="none" stroke={BAD} strokeWidth={3} strokeLinecap="round" opacity={0.4 + 0.6 * Math.abs(Math.sin(t * 4 - k))} />
              ))}
              <path d={`M${x + 12},${y + 22} h10 l10,-8 v32 l-10,-8 h-10 Z`} fill={BAD} />
            </g>
          );
        })()}
      {ws.map((o, i) => {
        if (o <= 0.01) return null;
        const y = 170 + i * 92;
        const Icon = wIcons[i];
        return (
          <g key={i} opacity={o} transform={`translate(${(1 - o) * 30},0)`}>
            <rect x={760} y={y - 36} width={430} height={72} rx={36} fill="#2a1820" stroke={BAD} strokeWidth={2.5} />
            <circle cx={800} cy={y} r={26} fill="#3a1f29" />
            <Icon x={800} y={y} c={BAD} />
            <Label x={845} y={y + 11} size={32} anchor="start" color={INK}>
              {wText[i]}
            </Label>
          </g>
        );
      })}

      {/* line 8: the package */}
      {pk[0] > 0.01 && (
        <g>
          {flow > 0.01 &&
            camPts.map((p, i) => {
              const q: Pt = [pkx + 40, 200 + i * 14];
              return <path key={i} d={`M${p[0]},${p[1]} C${p[0] + 140},${p[1]} ${q[0] - 140},${q[1]} ${q[0]},${q[1]}`} fill="none" stroke={CAM} strokeWidth={1.6} opacity={0.35 * flow * pk[0]} pathLength={1} strokeDasharray={`${flow} 1`} />;
            })}
          <g opacity={pk[0]}>
            <rect x={pkx} y={140} width={360} height={150 + 95 * pk[1] + 85 * pk[2]} rx={22} fill="#1c1430" stroke={VIOLET_LIT} strokeWidth={3} />
            <rect x={pkx} y={140} width={360} height={150 + 95 * pk[1] + 85 * pk[2]} rx={22} fill={VIOLET} opacity={0.18} />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <g key={i}>
                <rect x={pkx + 40} y={194 + i * 14 - 5} width={280 * clamp01(pk[0] * 1.4 - i * 0.07)} height={10} rx={4} fill="#2a3346" />
                {[0, 1, 2, 3, 4, 5, 6].map((k) => (
                  <rect key={k} x={pkx + 52 + k * 38} y={194 + i * 14 - 4} width={3} height={8} fill={k === 4 ? PULSE : SOFT} opacity={clamp01(pk[0] * 1.4 - i * 0.07)} />
                ))}
              </g>
            ))}
            <Label x={pkx + 180} y={178} size={28} color={INK}>
              6 views · 1 time axis
            </Label>
          </g>
          {pk[1] > 0.01 && (
            <g opacity={pk[1]}>
              <circle cx={pkx + 70} cy={335} r={30} fill="none" stroke={SOFT} strokeWidth={3} />
              <line x1={pkx + 70} y1={335} x2={pkx + 70 + 24 * Math.cos(-0.9 + 0.3 * Math.sin(t))} y2={335 + 24 * Math.sin(-0.9 + 0.3 * Math.sin(t))} stroke={RIG} strokeWidth={4} strokeLinecap="round" />
              <Label x={pkx + 120} y={346} size={30} anchor="start" color={INK}>
                gripper state
              </Label>
            </g>
          )}
          {pk[2] > 0.01 && (
            <g opacity={pk[2]}>
              <circle cx={pkx + 70} cy={415} r={28} fill={GOOD} opacity={0.18} />
              <Check x={pkx + 68} y={418} s={34} u={pk[2]} />
              <Label x={pkx + 120} y={426} size={30} anchor="start" color={INK}>
                quality signals
              </Label>
            </g>
          )}
          {pk[3] > 0.01 && (
            <g opacity={pk[3]}>
              <line x1={pkx + 372} y1={305} x2={pkx + 372 + 150 * pk[3]} y2={305} stroke={INK} strokeWidth={4} strokeLinecap="round" />
              <path d={`M${pkx + 372 + 150 * pk[3] + 6},305 l-16,-10 l0,20 Z`} fill={INK} />
              <Label x={1192} y={282} size={28} anchor="end" color={INK}>
                reconstruction
              </Label>
            </g>
          )}
        </g>
      )}
    </g>
  );
}

function mixLit(lit: number, onInstant: boolean): string {
  return onInstant && lit > 0.3 ? PULSE : '#d6dbe6';
}

export const vizScene = () => scene;

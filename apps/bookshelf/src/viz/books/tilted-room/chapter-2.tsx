// The Tilted Room, chapter 2: two maps peel off the room ball — an upright teacher and a tilted, half-hidden student.
import { interpolateRgb } from 'd3';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  Blocks,
  DIM,
  FeatureStrip,
  I3,
  INK,
  Label,
  MAPC,
  MATCH_DIRS,
  PatchGrid,
  RoomBall,
  RoomMap,
  STUD,
  TEACH,
  TILT,
  Thread,
  Unroll,
  apply,
  ballPin,
  clamp,
  isHidden,
  lerp,
  mapDir,
  mapPin,
  patchXY,
  qAxis,
  qMat,
  quatInterp,
  span,
  transpose,
  unrollView,
  viewQuat,
} from './cast';
import type { P2, Quat, V3 } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);

const BALL0 = { cx: 640, cy: 315, r: 205 };
const BALL = { cx: 640, cy: 330, r: 118 };
const TMAP = { cx: 272, cy: 330, w: 460 };
const SMAP = { cx: 1008, cy: 330, w: 460 };
const TILTM = qMat(TILT);
const teachEdge = interpolateRgb(MAPC, TEACH);
const studEdge = interpolateRgb(MAPC, STUD);

// the spot that the arithmetic carries from the tilted map to the upright one
const SPOT_PATCH: [number, number] = [11, 5];
const spotS: P2 = patchXY(SPOT_PATCH[0], SPOT_PATCH[1], SMAP.cx, SMAP.cy, SMAP.w);
const spotDir: V3 = apply(transpose(TILTM), mapDir(spotS[0], spotS[1], SMAP.cx, SMAP.cy, SMAP.w));
const spotT: P2 = mapPin(I3, TMAP.cx, TMAP.cy, TMAP.w, spotDir);

// features (made-up values: the bar lengths mean nothing)
const TEACH_F = [0.86, 0.42, 0.7, 0.26, 0.95, 0.55, 0.32, 0.66];
const STUD_F = [0.38, 0.8, 0.3, 0.62, 0.46, 0.9, 0.72, 0.2];
// the momentum teacher: the student jumps about at every step; on "average" and on "lags" the teacher steps a quarter
// of the way toward the student's current bars (an exaggerated step), so it visibly lags
const STEPS = 13;
const rand = mulberry32(2612);
// line 4: the student's bars close in on the teacher's but stop short, so the shaded gap (the error) stays readable:
// it shrinks from its first width to GAP_END of a bar's length (about 27 px), never to a hairline
const GAP_END = 0.19;
const GAP_SIDE = STUD_F.map((v, i) => (v >= TEACH_F[i] ? 1 : -1));
const STUD_END = TEACH_F.map((v, i) => v + GAP_SIDE[i] * GAP_END);
/** The student's bars during line 4, `match` 0 → 1: a damped wobble that keeps to its own side of the teacher. */
function studMatch(match: number): number[] {
  return STUD_F.map((v, i) => {
    const d0 = Math.abs(v - TEACH_F[i]);
    const w = (1 - match) * (1 + 0.3 * Math.sin(match * Math.PI * 3 + i * 0.6) - 0.3 * Math.sin(i * 0.6));
    return TEACH_F[i] + GAP_SIDE[i] * (GAP_END + (d0 - GAP_END) * w);
  });
}
const studSteps: number[][] = [STUD_END];
for (let k = 1; k <= STEPS; k++) {
  const s = TEACH_F.map((v) => clamp(v + (rand() - 0.5) * 0.85, 0.08, 1));
  studSteps.push(s);
}
const MOM_AT = voice.at(5) + 0.2;
const MOM_DUR = voice.end(5) - voice.at(5) - 0.2;
/** The student's bars at time t of line 5, as drawn. */
function studAt(t: number): number[] {
  const mom = clamp((t - MOM_AT) / MOM_DUR) * STEPS;
  const k = Math.min(STEPS - 1, Math.floor(mom));
  const fs = clamp((mom - k) / 0.3);
  const fe = fs * fs * (3 - 2 * fs);
  return studSteps[k].map((v, i) => lerp(v, studSteps[k + 1][i], fe));
}
// line 5's chart: rotated mIoU after ten passes on DINOv3-L, teacher momentum 0.99 → 0.9999 (the paper's Table 80)
const DRIFT = [27.07, 32.52, 46.35, 52.95];
const DRIFT_SHOWN = ['27', '33', '46', '53'];
const DRIFT_MOM = ['0.99', '0.996', '0.999', '0.9999'];
const DC = { x0: 96, step: 94, base: 570, per: 1.25, w: 46, title: 470 };
const TEACH_BEATS = [voice.on(5, 'average'), voice.on(5, 'past versions'), voice.on(5, 'momentum')];
const BEAT = 1.5; // how long the outline of the previous length stays after each step
const teachSteps: number[][] = [TEACH_F];
for (const b of TEACH_BEATS) {
  const prev = teachSteps[teachSteps.length - 1];
  const s = studAt(b);
  teachSteps.push(prev.map((v, i) => v + (s[i] - v) * 0.3));
}

// random tilts: any axis, up to a quarter turn
const TILT_TIMES = [
  voice.on(6, 'random'),
  voice.on(6, 'time'),
  voice.on(6, 'any'),
  voice.on(6, 'axis'),
  voice.on(6, 'anywhere'),
  voice.on(6, 'quarter'),
  voice.on(6, 'student'),
  voice.on(6, 'learn'),
  voice.on(6, 'fixed'),
];
const randTilts: Quat[] = TILT_TIMES.map((_, i) => {
  if (i === TILT_TIMES.length - 1) return TILT;
  const th = rand() * Math.PI * 2;
  const ph = Math.acos(rand() * 2 - 1);
  const axis: V3 = [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)];
  return qAxis(axis, 30 + rand() * 58);
});

// unlabelled panoramas on a conveyor: it starts on "starts" with a few, and is full by "pass"
const BELT_Y = 518;
const BELT_N = 9; // how many sweeps of the scan over the maps during the pass
const BELT_GAP = 150;
const BELT_V = 55; // px per second
const BELT_K = 8; // thumbnails that drop onto the belt between "starts" and "pass"
const BELT_ALL = 16;
// the three match points, named in turn: the window pin, then the lamp, then the door corner
const MATCH_ORDER = [MATCH_DIRS[2], MATCH_DIRS[1], MATCH_DIRS[0]];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const phase = tl.channel('phase', 0);
  tl.tween(phase, D / 4.2, { at: 0, dur: D, ease: ease.linear });

  // line 0: the ball; two maps peel off; matching dots
  const ballIn = tl.channel('ballIn', 0);
  tl.tween(ballIn, 1, { at: 0, dur: 0.8, ease: ease.enter });
  const pin = tl.channel('pin', 0);
  tl.tween(pin, 1, { at: 0.3, dur: 0.5, ease: ease.pop });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(example, 0, { at: 4.0, dur: 0.5, ease: ease.enter });
  const peel = tl.channel('peel', 0);
  tl.tween(peel, 1, { at: voice.on(0, 'sees'), dur: 1.5, ease: ease.move });
  // one arc at a time; each earlier one fades to a faint pair of dots as the next is drawn
  const arcT = [voice.on(0, 'match'), voice.on(0, 'and'), voice.on(0, 'where')];
  const arcs = arcT.map((t, k) => {
    const c = tl.channel(`arc${k}`, 0);
    tl.tween(c, 1, { at: t, dur: 0.6, ease: ease.draw });
    return c;
  });
  const arcFades = arcT.map((_, k) => {
    const c = tl.channel(`arcFade${k}`, 0);
    if (k < arcT.length - 1) tl.tween(c, 1, { at: arcT[k + 1], dur: 0.35, ease: ease.enter });
    return c;
  });
  const dotsOut = tl.channel('dotsOut', 0);
  tl.tween(dotsOut, 1, { at: voice.at(1), dur: 0.5, ease: ease.enter });

  // line 1: one spot, carried by a rotation
  const spot = tl.channel('spot', 0);
  tl.tween(spot, 1, { at: voice.on(1, 'arithmetic'), dur: 0.5, ease: ease.pop });
  const carry = tl.channel('carry', 0);
  tl.tween(carry, 1, { at: voice.on(1, 'lands'), dur: 1.1, ease: ease.move });
  const noDepth = tl.channel('noDepth', 0);
  tl.tween(noDepth, 1, { at: voice.on(1, 'No depth'), dur: 0.5, ease: ease.enter });
  tl.tween(noDepth, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(spot, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });

  // line 2: teacher and student
  const teacher = tl.channel('teacher', 0);
  tl.tween(teacher, 1, { at: voice.on(2, 'teacher'), dur: 0.6, ease: ease.enter });
  const student = tl.channel('student', 0);
  tl.tween(student, 1, { at: voice.on(2, 'student'), dur: 0.6, ease: ease.enter });
  const blocks = tl.channel('blocks', 0);
  tl.tween(blocks, 1, { at: voice.on(2, 'hidden'), dur: 1.0, ease: ease.linear });

  // line 3: each window patch becomes a list of numbers
  const ballAway = tl.channel('ballAway', 0);
  tl.tween(ballAway, 1, { at: voice.at(3), dur: 0.8, ease: ease.move });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(3, 'patches'), dur: 0.9, ease: ease.move });
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, { at: voice.on(3, 'lists of numbers'), dur: 0.9, ease: ease.enter });
  const madeUp = tl.channel('madeUp', 0);
  tl.tween(madeUp, 1, { at: voice.on(3, 'lists of numbers') + 0.5, dur: 0.5, ease: ease.enter });
  const featLabel = tl.channel('featLabel', 0);
  tl.tween(featLabel, 1, { at: voice.on(3, 'features'), dur: 0.5, ease: ease.enter });
  tl.tween(featLabel, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  const whose = tl.channel('whose', 0); // "teacher's features", "student's features"
  tl.tween(whose, 1, { at: voice.on(4, "teacher's features"), dur: 0.5, ease: ease.enter });

  // line 4: the student's bars grow to match the teacher's
  const matchLabel = tl.channel('matchLabel', 0);
  tl.tween(matchLabel, 1, { at: voice.on(4, 'guess'), dur: 0.5, ease: ease.enter });
  tl.tween(matchLabel, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  const match = tl.channel('match', 0); // the coral bars settle onto the teal ones, overshooting a little each time
  tl.tween(match, 1, { at: voice.on(4, 'same direction'), dur: voice.on(4, 'describe') - voice.on(4, 'same direction'), ease: ease.linear });
  const gap = tl.channel('gap', 0); // the gap between the strips, bracketed: the training error
  tl.tween(gap, 1, { at: voice.on(4, 'same direction'), dur: 0.5, ease: ease.enter });
  tl.tween(gap, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  const area = tl.channel('area', 0);
  tl.tween(area, 1, { at: voice.on(4, 'never'), dur: 0.5, ease: ease.enter });
  tl.tween(area, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });

  // line 5: the momentum teacher, a slow average of the student
  const mom = tl.channel('mom', 0);
  tl.tween(mom, STEPS, { at: MOM_AT, dur: MOM_DUR, ease: ease.linear });
  const tstep = tl.channel('tstep', 0); // the teacher's steps: j = after the j-th step
  TEACH_BEATS.forEach((b, j) => tl.tween(tstep, j + 1, { at: b, dur: 0.45, ease: ease.move }));
  const tghost = tl.channel('tghost', 0); // the outline left at the teacher's previous length, for one beat after each step
  TEACH_BEATS.forEach((b, j) => {
    tl.tween(tghost, 1, { at: b, dur: 0.15, ease: ease.enter });
    // the steps on "average" and "past versions" are close: each outline is gone just before the next step
    const next = TEACH_BEATS[j + 1] ?? Infinity;
    tl.tween(tghost, 0, { at: Math.min(b + BEAT, next - 0.4), dur: 0.35, ease: ease.enter });
  });
  const avgLabel = tl.channel('avgLabel', 0);
  tl.tween(avgLabel, 1, { at: voice.on(5, 'average'), dur: 0.5, ease: ease.enter });
  tl.tween(avgLabel, 0, { at: voice.on(5, 'quicker'), dur: 0.4, ease: ease.enter }); // makes room for the chart
  const momLabel = tl.channel('momLabel', 0);
  tl.tween(momLabel, 1, { at: voice.on(5, 'momentum'), dur: 0.5, ease: ease.enter });
  tl.tween(momLabel, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  // "the quicker it moves, the more the model drifts": a small chart of real scores (Table 80, DINOv3-L) under the
  // teacher map. It opens on "quicker"; its bars rise from the right, so the shortest lands on "drifts"
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: voice.on(5, 'quicker'), dur: 0.5, ease: ease.enter });
  tl.tween(drift, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  const driftRise = tl.channel('driftRise', 0);
  const tRise = voice.on(5, 'quicker') + 0.2;
  tl.tween(driftRise, DRIFT.length, { at: tRise, dur: voice.on(5, 'drifts') - tRise, ease: ease.linear });
  const driftLost = tl.channel('driftLost', 0);
  tl.tween(driftLost, 1, { at: voice.on(5, 'drifts'), dur: 0.4, ease: ease.enter });

  // line 6: random tilts
  const stripsOut = tl.channel('stripsOut', 0);
  tl.tween(stripsOut, 1, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(ballAway, 0, { at: voice.at(6), dur: 0.8, ease: ease.move });
  const rot = tl.channel<Quat>('rot', TILT, quatInterp);
  TILT_TIMES.forEach((t, i) => {
    const next = TILT_TIMES[i + 1] ?? t + 0.9;
    tl.tween(rot, randTilts[i], { at: t, dur: Math.min(0.62, next - t - 0.04), ease: ease.move });
  });

  // line 7: one pass of unlabelled panoramas
  const belt = tl.channel('belt', 0);
  tl.tween(belt, 1, { at: voice.on(7, 'starts'), dur: 0.4, ease: ease.enter });
  tl.tween(belt, 0, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  const beltT = tl.channel('beltT', 0); // seconds the belt has run
  tl.tween(beltT, voice.at(8) + 0.6 - voice.on(7, 'starts'), { at: voice.on(7, 'starts'), dur: voice.at(8) + 0.6 - voice.on(7, 'starts'), ease: ease.linear });
  const fill = tl.channel('fill', 0); // thumbnails drop on, one after another, until the belt is full on "pass"
  tl.tween(fill, 1, { at: voice.on(7, 'starts'), dur: voice.on(7, 'pass') - voice.on(7, 'starts'), ease: ease.linear });
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: voice.on(7, 'one pass') - 0.6, dur: voice.end(7) - voice.on(7, 'one pass') + 1.2, ease: ease.linear });
  const noLabels = tl.channel('noLabels', 0);
  tl.tween(noLabels, 1, { at: voice.on(7, 'None'), dur: 0.5, ease: ease.enter });
  tl.tween(noLabels, 0, { at: voice.at(8), dur: 0.4, ease: ease.enter });

  // line 8: the thread through the pin; which half to grade?
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: voice.on(8, 'describe'), dur: 1.2, ease: ease.draw });
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: voice.on(8, 'which directions'), dur: 0.5, ease: ease.enter });
  const hid = tl.channel('hid', 0);
  tl.tween(hid, 1, { at: voice.on(8, 'hidden'), dur: 0.5, ease: ease.enter });
  const vis = tl.channel('vis', 0);
  tl.tween(vis, 1, { at: voice.on(8, 'can see'), dur: 0.5, ease: ease.enter });

  return {
    tl, phase, ballIn, pin, example, peel, arcs, arcFades, dotsOut, spot, carry, noDepth, teacher, student, blocks, ballAway, lift, bars, madeUp, featLabel, whose, matchLabel, match,
    gap, area, mom, tstep, tghost, avgLabel, momLabel, drift, driftRise, driftLost, stripsOut, rot, belt, beltT, fill, pass, noLabels, thread, ask, hid, vis,
  };
}
const scene = buildScene();

const STRIP_Y = 236;
const ROW = 30;

export function Render({ s }: { s: SceneState }) {
  const phase = s.get(scene.phase);
  const peel = s.get(scene.peel);
  const ballAway = s.get(scene.ballAway);
  const rotQ = s.get(scene.rot);
  const rot = qMat(rotQ);
  const viewQ = viewQuat(-30 + Math.sin(phase * Math.PI * 2 * 0.5) * 8, 16);
  const view = qMat(viewQ);
  const ball = {
    cx: lerp(BALL0.cx, BALL.cx, peel),
    cy: lerp(BALL0.cy, BALL.cy, peel),
    r: lerp(BALL0.r, BALL.r, peel) * (1 - ballAway),
  };
  const teacher = s.get(scene.teacher);
  const student = s.get(scene.student);
  const blocks = s.get(scene.blocks);
  const dotsOut = s.get(scene.dotsOut);
  const spot = s.get(scene.spot);
  const carry = s.get(scene.carry);
  const lift = s.get(scene.lift);
  const bars = s.get(scene.bars);
  const match = s.get(scene.match);
  const mom = s.get(scene.mom);
  const stripsOut = s.get(scene.stripsOut);
  const belt = s.get(scene.belt);
  const pass = s.get(scene.pass);
  const beltT = s.get(scene.beltT);
  const fill = s.get(scene.fill);
  const thread = s.get(scene.thread);
  const hid = s.get(scene.hid);
  const vis = s.get(scene.vis);
  const breath = phase;

  const mapsIn = peel >= 0.999;
  const tPin = mapPin(I3, TMAP.cx, TMAP.cy, TMAP.w);
  const sPin = mapPin(rot, SMAP.cx, SMAP.cy, SMAP.w);
  const bp3 = ballPin(rot, view, ball.cx, ball.cy, ball.r);
  const bPin: P2 = [bp3[0], bp3[1]];

  // strips: the student's bars settle onto the teacher's, then the momentum steps
  let sv = studMatch(match);
  let tv = TEACH_F;
  let tPrev: number[] | null = null;
  const trail: number[][] = [];
  if (mom > 0) {
    const k = Math.min(STEPS - 1, Math.floor(mom));
    const f = mom - k;
    const fs = clamp(f / 0.3);
    const fe = fs * fs * (3 - 2 * fs);
    sv = studSteps[k].map((v, i) => lerp(v, studSteps[k + 1][i], fe));
    for (let j = 0; j < 3; j++) if (k - j >= 1) trail.push(studSteps[k - j]);
  }
  const tstep = s.get(scene.tstep);
  if (tstep > 0) {
    const j = Math.min(teachSteps.length - 2, Math.floor(tstep));
    tv = teachSteps[j].map((v, i) => lerp(v, teachSteps[j + 1][i], tstep - j));
    tPrev = teachSteps[Math.ceil(tstep - 1e-6) - 1];
  }
  const tghost = s.get(scene.tghost);
  const gapO = s.get(scene.gap);
  const stripO = clamp(lift * 3) * (1 - stripsOut);

  // the scan that sweeps the maps while panoramas pass
  const scanX = (pass * BELT_N * 0.9) % 1;
  const scanO = pass > 0 && pass < 1 ? Math.sin(scanX * Math.PI) * 0.4 : 0;

  // the room in the student map: upright copy while peeling, then the tilt
  return (
    <g>
      {/* the two maps */}
      {mapsIn ? (
        <>
          <RoomMap id="tilted-room-2-teach" cx={TMAP.cx} cy={TMAP.cy} w={TMAP.w} room={I3} breath={breath} edge={teachEdge(teacher)} edgeWidth={lerp(2, 3, teacher)}>
            {scanO > 0 && <rect x={TMAP.cx - TMAP.w / 2 + scanX * TMAP.w - 2} y={TMAP.cy - TMAP.w / 4} width={4} height={TMAP.w / 2} fill={TEACH} opacity={scanO} />}
          </RoomMap>
          <RoomMap id="tilted-room-2-stud" cx={SMAP.cx} cy={SMAP.cy} w={SMAP.w} room={rot} breath={breath} edge={studEdge(student)} edgeWidth={lerp(2, 3, student)}>
            <PatchGrid cx={SMAP.cx} cy={SMAP.cy} w={SMAP.w} opacity={blocks * 0.6} />
            {vis > 0 && <VisibleGlow o={vis} />}
            <Blocks cx={SMAP.cx} cy={SMAP.cy} w={SMAP.w} p={blocks} glow={hid * (0.6 + 0.4 * Math.sin(phase * Math.PI * 2 * 2.2))} />
            {scanO > 0 && <rect x={SMAP.cx - SMAP.w / 2 + scanX * SMAP.w - 2} y={SMAP.cy - SMAP.w / 4} width={4} height={SMAP.w / 2} fill={STUD} opacity={scanO} />}
          </RoomMap>
        </>
      ) : (
        <>
          <Unroll id="tilted-room-2-peelT" u={peel} ball={ball} map={TMAP} room={I3} view={unrollView(viewQ, peel)} opacity={clamp(peel * 3)} breath={breath} />
          <Unroll id="tilted-room-2-peelS" u={peel} ball={ball} map={SMAP} room={TILTM} view={unrollView(viewQ, peel)} opacity={clamp(peel * 3 - 0.3)} breath={breath} />
        </>
      )}

      {/* the ball, with its pin */}
      {ball.r > 1 && (
        <RoomBall id="tilted-room-2-ball" cx={ball.cx} cy={ball.cy} r={ball.r} room={rot} view={view} opacity={s.get(scene.ballIn)} pin={s.get(scene.pin)} breath={breath} />
      )}
      <Label x={640} y={552} size={22} color={DIM} weight={500} opacity={s.get(scene.example)}>
        A drawn room, not a photo
      </Label>

      {/* line 0: one matching pair at a time: window, lamp, door corner; earlier pairs fade to faint dots */}
      {dotsOut < 1 &&
        MATCH_ORDER.map((d, k) => {
          const draw = s.get(scene.arcs[k]);
          if (draw <= 0) return null;
          const fade = s.get(scene.arcFades[k]);
          const a = mapPin(I3, TMAP.cx, TMAP.cy, TMAP.w, d);
          const b = mapPin(TILTM, SMAP.cx, SMAP.cy, SMAP.w, d);
          const col = k === 0 ? AMBER : INK;
          const dotO = clamp(draw * 3) * lerp(1, 0.35, fade) * (1 - dotsOut);
          return (
            <g key={k}>
              <Thread from={a} to={b} bend={-70} progress={draw} color={col} width={2.6} opacity={(1 - fade) * (1 - dotsOut)} />
              <circle cx={a[0]} cy={a[1]} r={7} fill={col} opacity={dotO} />
              <circle cx={b[0]} cy={b[1]} r={7} fill={col} opacity={dotO} />
            </g>
          );
        })}

      {/* line 1: one spot carried back by a rotation */}
      {spot > 0 && (
        <g opacity={spot}>
          <rect x={spotS[0] - 14} y={spotS[1] - 14} width={28} height={28} rx={4} fill="none" stroke={INK} strokeWidth={3} />
          <circle cx={spotS[0]} cy={spotS[1]} r={14 + 10 * ((phase * 2.5) % 1)} fill="none" stroke={INK} strokeOpacity={1 - ((phase * 2.5) % 1)} strokeWidth={2} />
          <Thread from={spotS} to={spotT} bend={-120} progress={carry} color={INK} width={2} />
          {(() => {
            const along = carry;
            const mid = threadPoint(spotS, spotT, -120, along);
            return <RotateMark x={mid[0]} y={mid[1] - 34} turn={carry * 1.25 + phase * 0.3} />;
          })()}
          {carry > 0.95 && (
            <>
              <rect x={spotT[0] - 14} y={spotT[1] - 14} width={28} height={28} rx={4} fill="none" stroke={TEACH} strokeWidth={3} opacity={span(carry, 0.95, 1)} />
              <circle cx={spotT[0]} cy={spotT[1]} r={14 + 10 * ((phase * 2.5) % 1)} fill="none" stroke={TEACH} strokeOpacity={1 - ((phase * 2.5) % 1)} strokeWidth={2} />
            </>
          )}
        </g>
      )}
      <Label x={640} y={140} size={32} opacity={s.get(scene.noDepth)}>
        rotation, no depth
      </Label>

      {/* labels over the maps */}
      <Label x={TMAP.cx} y={190} size={34} color={TEACH} opacity={teacher}>
        teacher
      </Label>
      <Label x={SMAP.cx} y={190} size={34} color={STUD} opacity={student}>
        student
      </Label>

      {/* lines 3–5: the features of the window patch, as two strips of bars */}
      {stripO > 0 && (
        <g opacity={stripO}>
          {(() => {
            const tFrom: P2 = tPin;
            const sFrom: P2 = sPin;
            const tTo: P2 = [630, STRIP_Y + ROW * 4];
            const sTo: P2 = [650, STRIP_Y + ROW * 4];
            const tq = [lerp(tFrom[0], tTo[0], lift), lerp(tFrom[1], tTo[1], lift)];
            const sq = [lerp(sFrom[0], sTo[0], lift), lerp(sFrom[1], sTo[1], lift)];
            return (
              <>
                <Thread from={tFrom} to={tTo} bend={30} progress={lift} width={2} opacity={0.9} />
                <Thread from={sFrom} to={sTo} bend={-30} progress={lift} width={2} opacity={0.9} />
                {bars < 0.6 && (
                  <>
                    <rect x={tq[0] - 12} y={tq[1] - 12} width={24} height={24} rx={4} fill={TEACH} opacity={1 - bars} />
                    <rect x={sq[0] - 12} y={sq[1] - 12} width={24} height={24} rx={4} fill={STUD} opacity={1 - bars} />
                  </>
                )}
              </>
            );
          })()}
          {trail.map((v, j) => (
            <GhostStrip key={j} x={650} y={STRIP_Y} values={v} rowH={ROW} maxLen={140} o={[0.5, 0.3, 0.15][j]} />
          ))}
          <FeatureStrip x={630} y={STRIP_Y} values={tv} dir={-1} color={TEACH} rowH={ROW} maxLen={140} grow={bars} />
          {tPrev && tghost > 0.001 && (
            // light ink, so the outline shows both past a bar that shrank and inside one that grew
            <g opacity={tghost}>
              {tPrev.map((v, i) => (
                <rect key={i} x={630 - v * 140} y={STRIP_Y + i * ROW - 1} width={v * 140} height={ROW * 0.62 + 2} rx={4} fill="none" stroke={INK} strokeWidth={3.6} strokeDasharray="9 5" />
              ))}
            </g>
          )}
          <FeatureStrip x={650} y={STRIP_Y} values={sv} dir={1} color={STUD} rowH={ROW} maxLen={140} grow={bars} />
          {gapO > 0.001 && <GapMarks sv={sv} tv={tv} o={gapO} />}
          <line x1={640} x2={640} y1={STRIP_Y - 10} y2={STRIP_Y + ROW * 8} stroke={INK} strokeOpacity={0.35} strokeWidth={1.5} />
        </g>
      )}
      <Label x={640} y={196} size={34} opacity={s.get(scene.featLabel)}>
        features
      </Label>
      <Label x={640} y={STRIP_Y + ROW * 8 + 66} size={22} color={DIM} weight={500} opacity={s.get(scene.madeUp) * stripO}>
        made-up values
      </Label>
      <Label x={630} y={STRIP_Y + ROW * 8 + 32} size={24} color={TEACH} anchor="end" opacity={s.get(scene.whose) * stripO}>
        teacher’s features
      </Label>
      <Label x={650} y={STRIP_Y + ROW * 8 + 32} size={24} color={STUD} anchor="start" opacity={s.get(scene.whose) * stripO}>
        student’s features
      </Label>
      <Label x={640} y={150} size={34} opacity={s.get(scene.matchLabel)}>
        match the teacher
      </Label>
      <Label x={GAP_CAP.x} y={GAP_CAP.y} size={24} weight={600} opacity={gapO}>
        the gap is the error that training shrinks
      </Label>
      <Label x={640} y={STRIP_Y + ROW * 8 + 96} size={20} color={DIM} weight={500} opacity={s.get(scene.area) * stripO}>
        weighted by area on the sphere
      </Label>
      <Label x={640} y={150} size={34} color={TEACH} opacity={s.get(scene.momLabel)}>
        momentum teacher
      </Label>
      <Label x={640} y={192} size={24} color={TEACH} weight={500} opacity={s.get(scene.avgLabel)}>
        slow average of the student
      </Label>

      {/* line 5: what a quicker teacher costs, on another model */}
      {s.get(scene.drift) > 0.001 && <DriftChart o={s.get(scene.drift)} rise={s.get(scene.driftRise)} lost={s.get(scene.driftLost)} />}

      {/* line 7: the conveyor of unlabelled panoramas */}
      {belt > 0 && (
        <g opacity={belt}>
          <line x1={60} x2={1220} y1={BELT_Y + 30} y2={BELT_Y + 30} stroke={MAPC} strokeOpacity={0.35} strokeWidth={2} />
          {Array.from({ length: BELT_ALL }, (_, k) => {
            const x = 1150 - k * BELT_GAP + BELT_V * beltT;
            if (x < -60 || x > 1340) return null;
            const edgeFade = clamp((x - 40) / 60) * clamp((1240 - x) / 60);
            const drop = k < BELT_K ? clamp(fill * (BELT_K + 0.5) - k) : 1;
            if (drop <= 0.001) return null;
            const e = 1 - Math.pow(1 - drop, 3);
            return <Pano key={k} x={x} y={BELT_Y - (1 - e) * 46} o={edgeFade * e} />;
          })}
        </g>
      )}
      <Label x={640} y={150} size={34} opacity={s.get(scene.noLabels)}>
        no labels used
      </Label>

      {/* line 8: one thread from the teacher's window, through the pin, to the student's */}
      {thread > 0 && (
        <>
          <Thread from={tPin} to={bPin} bend={-30} progress={clamp(thread * 2)} width={2.6} />
          <Thread from={bPin} to={sPin} bend={-12} progress={clamp(thread * 2 - 1)} width={2.6} />
        </>
      )}
      <Label x={640} y={150} size={34} opacity={s.get(scene.ask)}>
        hidden or visible?
      </Label>
      {hid > 0 && <GradeMark x={patchXY(11.5, 1.5, SMAP.cx, SMAP.cy, SMAP.w)[0]} y={patchXY(11.5, 1.5, SMAP.cx, SMAP.cy, SMAP.w)[1]} o={hid} color={STUD} />}
      {vis > 0 && <GradeMark x={patchXY(7, 2.5, SMAP.cx, SMAP.cy, SMAP.w)[0]} y={patchXY(7, 2.5, SMAP.cx, SMAP.cy, SMAP.w)[1]} o={vis} color={INK} />}
    </g>
  );
}

// the gap marks: on each row, the teacher's length mirrored onto the student's side (a teal tick), the space between
// it and the student's bar shaded, and a bracket over the top row's gap; its caption sits just above the strips
const GAP_CAP = { x: 640, y: STRIP_Y - 42 };
function GapMarks({ sv, tv, o }: { sv: number[]; tv: number[]; o: number }) {
  const x0 = 650;
  const L = 140;
  const y0 = STRIP_Y - 6;
  const y1 = STRIP_Y + ROW * 7 + ROW * 0.62 + 6;
  return (
    <g opacity={o}>
      {sv.map((v, i) => {
        const lo = x0 + Math.min(v, tv[i]) * L;
        const hi = x0 + Math.max(v, tv[i]) * L;
        const y = STRIP_Y + i * ROW;
        return (
          <g key={i}>
            {hi - lo > 1 && <rect x={lo} y={y} width={hi - lo} height={ROW * 0.62} fill={INK} fillOpacity={0.45} />}
            <line x1={x0 + tv[i] * L} x2={x0 + tv[i] * L} y1={y - 3} y2={y + ROW * 0.62 + 3} stroke={TEACH} strokeWidth={3} />
          </g>
        );
      })}
      {/* the bracket between the two strips */}
      <path d={`M${x0 - 3} ${y0}H${x0 - 10}V${y1}H${x0 - 3}M${630 + 3} ${y0}H${630 + 10}V${y1}H${630 + 3}`} fill="none" stroke={INK} strokeWidth={2.4} />
      <line x1={640} x2={640} y1={GAP_CAP.y + 8} y2={y0} stroke={INK} strokeWidth={2} />
    </g>
  );
}

/** Line 5: four real scores drawn to one scale from zero, quicker teacher at the left, slower at the right. The bars
 *  rise right to left; the shortest gets a dashed coral outline up to the tallest, with its number inside it. */
function DriftChart({ o, rise, lost }: { o: number; rise: number; lost: number }) {
  const n = DRIFT.length;
  const xs = DRIFT.map((_, i) => DC.x0 + i * DC.step);
  const hi = DRIFT[n - 1] * DC.per;
  return (
    <g opacity={o}>
      <Label x={xs[0] - DC.w / 2 - 6} y={DC.title} size={20} color={DIM} weight={600} anchor="start">
        DINOv3-L: rotated score after ten passes
      </Label>
      {xs.map((x, i) => {
        const p = clamp(rise - (n - 1 - i)); // the rightmost bar first
        const e = 1 - Math.pow(1 - p, 3);
        const h = DRIFT[i] * DC.per * e;
        return (
          <g key={i}>
            {i === 0 && lost > 0.001 && (
              <rect x={x - DC.w / 2} y={DC.base - hi} width={DC.w} height={hi - DRIFT[0] * DC.per} rx={6} fill={STUD} fillOpacity={0.1 * lost} stroke={STUD} strokeOpacity={lost} strokeWidth={2} strokeDasharray="6 5" />
            )}
            {h > 0.5 && <rect x={x - DC.w / 2} y={DC.base - h} width={DC.w} height={h} rx={6} fill="#dfe7f1" />}
            <Label x={x} y={i === 0 ? DC.base - ((DRIFT[0] + DRIFT[n - 1]) / 2) * DC.per + 8 : DC.base - DRIFT[i] * DC.per - 8} size={22} weight={700} opacity={clamp(p * 3 - 2)}>
              {DRIFT_SHOWN[i]}
            </Label>
          </g>
        );
      })}
      <line x1={xs[0] - DC.w / 2 - 8} x2={xs[n - 1] + DC.w / 2 + 8} y1={DC.base} y2={DC.base} stroke={DIM} strokeWidth={1.6} />
      {/* each bar's teacher momentum under it, then which way is slower */}
      {xs.map((x, i) => (
        <Label key={i} x={x} y={DC.base + 24} size={20} color={INK} weight={600}>
          {DRIFT_MOM[i]}
        </Label>
      ))}
      <Label x={(xs[0] + xs[n - 1]) / 2} y={DC.base + 50} size={20} color={DIM} weight={600}>
        momentum: slower teacher →
      </Label>
    </g>
  );
}

function threadPoint(a: P2, b: P2, bend: number, t: number): P2 {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const c: P2 = [mx + (-dy / l) * bend, my + (dx / l) * bend];
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}

/** A turning arrow: the rotation that carries a direction from one frame to the other. */
function RotateMark({ x, y, turn }: { x: number; y: number; turn: number }) {
  const r = 20;
  const a0 = turn * Math.PI * 2;
  const a1 = a0 + Math.PI * 1.5;
  const p0: P2 = [x + r * Math.cos(a0), y + r * Math.sin(a0)];
  const p1: P2 = [x + r * Math.cos(a1), y + r * Math.sin(a1)];
  const tang = a1 + Math.PI / 2;
  const h1: P2 = [p1[0] + 9 * Math.cos(tang + 2.5), p1[1] + 9 * Math.sin(tang + 2.5)];
  const h2: P2 = [p1[0] + 9 * Math.cos(tang - 2.5), p1[1] + 9 * Math.sin(tang - 2.5)];
  return (
    <g>
      <circle cx={x} cy={y} r={30} fill="#0b1018" fillOpacity={0.85} />
      <path d={`M${p0[0]} ${p0[1]} A ${r} ${r} 0 1 1 ${p1[0]} ${p1[1]}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d={`M${h1[0]} ${h1[1]} L${p1[0]} ${p1[1]} L${h2[0]} ${h2[1]}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** An earlier pattern of the student's bars: outlines only, fading with age. */
function GhostStrip({ x, y, values, rowH, maxLen, o }: { x: number; y: number; values: number[]; rowH: number; maxLen: number; o: number }) {
  return (
    <g opacity={o}>
      {values.map((v, i) => (
        <rect key={i} x={x} y={y + i * rowH} width={v * maxLen} height={rowH * 0.62} rx={4} fill="none" stroke={STUD} strokeWidth={1.5} />
      ))}
    </g>
  );
}

/** A small unlabelled panorama with an empty label slot. */
function Pano({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.001) return null;
  return (
    <g opacity={o} transform={`translate(${x} ${y})`}>
      <rect x={-60} y={-30} width={120} height={60} rx={5} fill="#121a26" stroke={MAPC} strokeOpacity={0.85} strokeWidth={1.6} />
      <path d="M-56 -8 Q-38 -18 -20 -8 T16 -8 T52 -8 M-56 12 Q-38 22 -20 12 T16 12 T52 12" fill="none" stroke={INK} strokeOpacity={0.55} strokeWidth={1.4} />
      <rect x={34} y={-50} width={32} height={22} rx={4} fill="#0b1018" stroke={INK} strokeOpacity={0.8} strokeWidth={1.8} strokeDasharray="4 3" />
    </g>
  );
}

/** The visible patches of the student map, lit. */
function VisibleGlow({ o }: { o: number }) {
  const cw = SMAP.w / 16;
  const out = [];
  for (let c = 0; c < 16; c++)
    for (let r = 0; r < 8; r++) {
      if (isHidden(c, r)) continue;
      out.push(<rect key={`${c}-${r}`} x={SMAP.cx - SMAP.w / 2 + c * cw + 2} y={SMAP.cy - SMAP.w / 4 + r * cw + 2} width={cw - 4} height={cw - 4} rx={2} fill={INK} fillOpacity={0.14} />);
    }
  return <g opacity={o}>{out}</g>;
}

/** A waiting grade mark: an empty check circle. */
function GradeMark({ x, y, o, color }: { x: number; y: number; o: number; color: string }) {
  return (
    <g opacity={o} transform={`translate(${x} ${y})`}>
      <circle r={22} fill="#06090e" fillOpacity={0.85} stroke={color} strokeWidth={2.5} strokeDasharray="5 5" />
      <text y={9} textAnchor="middle" fontSize={26} fontWeight={700} fill={color}>
        ?
      </text>
    </g>
  );
}

export const vizScene = () => scene;

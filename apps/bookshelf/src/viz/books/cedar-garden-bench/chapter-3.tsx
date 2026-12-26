// The Cedar Bench, chapter 3: the bench as one stack of 1½ in courses, growing from the base frame, with a big
// cut-away gauge that shows why a 2 in screw bites only ½ in, and the finished, clamped stack with its screw holes.
import type { ReactElement } from 'react';
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BAD,
  Clamp,
  DIMINK,
  Dial,
  Dim,
  GLUE,
  GOOD,
  INK,
  LEN_COLOR,
  Label,
  Level,
  Motes,
  Screw,
  Slab,
  Spotlight,
  WoodDefs,
  clamp,
  lerp,
  smooth,
} from './cast';
import type { Len } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'cedar-garden-bench-3';

// ---------------------------------------------------------------------------------------------------------------
// The stack, 15 px to the inch. Every course is a 2×4 lying flat: 1½ in thick.
// ---------------------------------------------------------------------------------------------------------------
const PPI = 15;
const TH = 1.5 * PPI;
const X0 = 640 - 24 * PPI;
const Y1 = 330; // bottom of course 1, top of the legs
const LEG_W = 3.5 * PPI;
const LEG_H = 18 * PPI;
const DX = 24;
const DY = -20;
const ix = (inch: number) => X0 + inch * PPI;
const courseTop = (k: number) => Y1 - k * TH;

interface Course {
  from: number;
  len: Len;
  screws: number[]; // inches along the bench
  screwLen: number; // inches
}
const COURSES: Course[] = [
  { from: 0, len: 48, screws: [], screwLen: 0 },
  { from: 22.25, len: 3.5, screws: [23.2, 24.8], screwLen: 2 },
  { from: 0, len: 48, screws: [1.75, 46.25], screwLen: 2 },
  { from: 0, len: 14.5, screws: [1.75, 12.75], screwLen: 2.5 },
  { from: 5.5, len: 3.5, screws: [6.45, 8.05], screwLen: 2.5 },
  { from: 0, len: 48, screws: [1.75, 46.25], screwLen: 3 },
  { from: 0, len: 48, screws: [], screwLen: 0 },
  { from: 33.5, len: 14.5, screws: [35.25, 46.25], screwLen: 3 },
];
// the glue face between course k and k+1: where they overlap
const glueFace = (k: number): [number, number] => {
  const a = COURSES[k];
  const b = COURSES[k + 1];
  return [Math.max(a.from, b.from), Math.min(a.from + a.len, b.from + b.len)];
};

// ---------------------------------------------------------------------------------------------------------------
// The gauge: two 1½ in layers, cut open, 100 px to the inch.
// ---------------------------------------------------------------------------------------------------------------
const GPI = 100;
const GX = 800;
const GW = 320;
const GTOP = 186;
const GMID = GTOP + 1.5 * GPI;
const GBOT = GMID + 1.5 * GPI;
const SCREW_X = GX + GW / 2 + 20;

const CAM0: CameraState = { x: 640, y: 300, k: 1.5 };
const CAM_THICK: CameraState = { x: 640, y: 284, k: 1.45 };
const CAM_GAUGE: CameraState = { x: 1150, y: 380, k: 0.62 };
const CAM_BUILD: CameraState = { x: 640, y: 262, k: 1.4 };
const CAM_WIDE: CameraState = { x: 652, y: 262, k: 1.32 };
const HOLE: [number, number] = [ix(1.75), courseTop(4) + TH / 2];
// the last push: the whole stack still on the stage, the hole ringed
const CAM_HOLE: CameraState = { x: 652, y: 232, k: 1.5 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const cam = tl.channel<CameraState>('cam', CAM0, cameraInterp);
  const life = ch('life');
  const courses = ch('courses', 1);
  const glue1 = ch('glue1');
  const legClamps = ch('legClamps');
  const level = ch('level');
  const bubble = ch('bubble', 0.8);
  const lab0 = ch('lab0');
  const screwT = ch('screwT', 1); // course i's screws are in when this passes i + 1
  const blockLab = ch('blockLab');
  const bow = ch('bow');
  const bowLab = ch('bowLab');
  const ghost = ch('ghost'); // the next 48, ghosted over the legs
  const gap = ch('gap'); // the even gap, measured
  const spClamps = ch('spClamps');
  const lab0b = ch('lab0b');
  const glowO = ch('glowO', 1);
  const strike = ch('strike'); // 0..3 words struck out
  const joint = ch('joint');
  const thick = ch('thick');
  const shortScrew = ch('shortScrew');
  const gauge = ch('gauge');
  const gTop = ch('gTop');
  const gBite = ch('gBite');
  const gThick = ch('gThick');
  const sDrive = ch('sDrive');
  const sLen = ch('sLen', 2);
  const sTurn = ch('sTurn');
  const biteLab = ch('biteLab');
  const ruleLab = ch('ruleLab');
  const deep = ch('deep');
  const stackClamps = ch('stackClamps');
  const outsideLab = ch('outsideLab');
  const glow = ch('glow'); // glue faces lit, 0..7
  const strongLab = ch('strongLab');
  const joinery = ch('joinery');
  const dial = ch('dial');
  const hours = ch('hours');
  const holes = ch('holes');
  const xray = ch('xray', 1);
  const question = ch('question');

  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // 0 — course 1: 48 with an 18 at each end, glued, clamped, levelled.
  tl.tween(lab0, 1, { at: 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lab0b, 1, { at: voice.on(0, 'whole') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(glue1, 1, { at: voice.on(0, 'glued') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(legClamps, 1, { at: voice.on(0, 'clamped') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(level, 1, { at: voice.on(0, 'level') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(bubble, 0, { at: voice.on(0, 'checked'), dur: 1.0, ease: ease.move });
  const end0 = voice.end(0) + 0.15;
  tl.tween(level, 0, { at: end0, dur: 0.4, ease: ease.move });
  tl.tween(legClamps, 0, { at: end0, dur: 0.5, ease: ease.move });
  tl.tween(lab0, 0, { at: end0, dur: 0.4, ease: ease.move });

  // 1 — the 3½ in block, two 2 in screws: a spacer that keeps the next 48 the same distance away all along.
  tl.tween(courses, 2, { at: voice.on(1, 'three') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(blockLab, 1, { at: voice.on(1, 'spacer') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(screwT, 2, { at: voice.on(1, 'two') - 0.1, dur: 1.3, ease: ease.linear });
  tl.tween(ghost, 1, { at: voice.on(1, 'long') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(gap, 1, { at: voice.on(1, 'same') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(spClamps, 1, { at: voice.on(1, 'clamps') - 0.1, dur: 0.5, ease: ease.pop });
  // what the clamps would do with no block between: the block lifts out and the 48 bows in
  tl.tween(courses, 1.3, { at: voice.on(1, 'clamps') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(gap, 0, { at: voice.on(1, 'clamps') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(bow, 1, { at: voice.on(1, 'bow') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(bowLab, 1, { at: voice.on(1, 'bow') - 0.1, dur: 0.3, ease: ease.enter });
  const end1 = voice.end(1) + 0.1;
  tl.tween(courses, 2, { at: end1, dur: 0.5, ease: ease.move });
  tl.tween(bow, 0, { at: end1, dur: 0.5, ease: ease.move });
  tl.tween(bowLab, 0, { at: end1, dur: 0.3, ease: ease.move });
  tl.tween(spClamps, 0, { at: end1 + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(blockLab, 0, { at: voice.on(1, 'clamps') - 0.15, dur: 0.3, ease: ease.move });
  tl.tween(ghost, 0, { at: voice.on(2, 'second') - 0.1, dur: 0.5, ease: ease.move });

  // 2 — the second 48; no mortise, no tenon, no dovetail; the layering is the joint.
  tl.tween(courses, 3, { at: voice.on(2, 'second') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(screwT, 3, { at: voice.on(2, 'screwed') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(strike, 1, { at: voice.on(2, 'mortise') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(strike, 2, { at: voice.on(2, 'tenon') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(strike, 3, { at: voice.on(2, 'dovetail') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(joint, 1, { at: voice.on(2, 'layering') - 0.1, dur: 0.5, ease: ease.enter });
  const end2 = voice.end(2) + 0.15;
  tl.tween(strike, 4, { at: end2, dur: 0.4, ease: ease.move });
  tl.tween(joint, 0, { at: end2, dur: 0.4, ease: ease.move });

  // 3 — a 14½ on the leg, another block; the stack is getting thick.
  tl.tween(courses, 4, { at: voice.on(3, 'fourteen') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(courses, 5, { at: voice.on(3, 'another') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(cam, CAM_THICK, { at: voice.on(3, 'starting') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(thick, 1, { at: voice.on(3, 'thick') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(shortScrew, 1, { at: voice.on(3, 'changes') - 0.1, dur: 0.5, ease: ease.enter });
  const end3 = voice.end(3) + 0.1;
  tl.tween(thick, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(shortScrew, 0, { at: end3, dur: 0.4, ease: ease.move });

  // 4 — the gauge: cross the top piece, bite into the one below. 2 in bites ½; 2½ bites 1.
  tl.tween(cam, CAM_GAUGE, { at: voice.at(4) - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(gauge, 1, { at: voice.at(4) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gTop, 1, { at: voice.on(4, 'cross') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gBite, 1, { at: voice.on(4, 'bite') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gThick, 1, { at: voice.on(4, 'inch-and-a-half') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sDrive, 1, { at: voice.on(4, 'two') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(sTurn, 6, { at: voice.on(4, 'two') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(biteLab, 1, { at: voice.on(4, 'bites') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(sLen, 2.5, { at: voice.on(4, 'Two#2') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(sTurn, 9, { at: voice.on(4, 'Two#2') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(biteLab, 2, { at: voice.on(4, 'full') - 0.1, dur: 0.4, ease: ease.enter });

  // 5 — 2½ or 3 in for every layer after; the stack grows behind; deeper bite.
  tl.tween(ruleLab, 1, { at: voice.on(5, 'two') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(sLen, 3, { at: voice.on(5, 'three') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(sTurn, 12, { at: voice.on(5, 'three') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(biteLab, 3, { at: voice.on(5, 'three') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(ruleLab, 2, { at: voice.on(5, 'every') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(screwT, 5, { at: voice.on(5, 'every') - 0.1, dur: 2.0, ease: ease.linear });
  tl.tween(deep, 1, { at: voice.on(5, 'deeper') - 0.1, dur: 0.5, ease: ease.enter });
  const end5 = voice.end(5) + 0.15;
  tl.tween(gauge, 0, { at: end5, dur: 0.5, ease: ease.move });
  tl.tween(ruleLab, 0, { at: end5, dur: 0.4, ease: ease.move });

  // 6 — the interior pieces, then the outside 48 clamped over the face, then the last 14½.
  tl.tween(cam, CAM_BUILD, { at: end5, dur: 1.2, ease: ease.move });
  tl.tween(courses, 6, { at: voice.on(6, 'interior') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(screwT, 6, { at: voice.on(6, 'screwed') - 0.2, dur: 0.8, ease: ease.linear });
  tl.tween(courses, 7, { at: voice.on(6, 'outside') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(outsideLab, 1, { at: voice.on(6, 'outside'), dur: 0.4, ease: ease.enter });
  tl.tween(stackClamps, 1, { at: voice.on(6, 'clamped') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(courses, 8, { at: voice.on(6, 'final') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(screwT, 8, { at: voice.on(6, 'fourteen') + 0.3, dur: 0.8, ease: ease.linear });
  const end6 = voice.end(6) + 0.15;
  tl.tween(outsideLab, 0, { at: end6, dur: 0.4, ease: ease.move });
  tl.tween(stackClamps, 0, { at: end6, dur: 0.5, ease: ease.move });

  // 7 — every layer adds a whole glue face; that is the joinery.
  tl.tween(cam, CAM_WIDE, { at: voice.at(7) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(strongLab, 1, { at: voice.on(7, 'strong') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(glow, 7, { at: voice.on(7, 'every') - 0.1, dur: voice.after(7, 'face') - voice.on(7, 'every'), ease: ease.linear });
  tl.tween(joinery, 1, { at: voice.on(7, 'That') - 0.05, dur: 0.5, ease: ease.pop });
  const end7 = voice.end(7) + 0.15;
  tl.tween(strongLab, 0, { at: end7, dur: 0.4, ease: ease.move });
  tl.tween(joinery, 0, { at: end7, dur: 0.4, ease: ease.move });
  tl.tween(glowO, 0, { at: end7, dur: 0.6, ease: ease.move });

  // 8 — clamps for a day; off come the clamps; a row of screw holes.
  tl.tween(stackClamps, 1, { at: voice.on(8, 'Clamps') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(dial, 1, { at: voice.on(8, 'stay') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(hours, 24, { at: voice.on(8, 'stay') - 0.1, dur: voice.after(8, 'day') - voice.on(8, 'stay') + 0.6, ease: ease.linear });
  tl.tween(stackClamps, 0, { at: voice.on(8, 'comes') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(xray, 0, { at: voice.on(8, 'row') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(holes, 1, { at: voice.on(8, 'row') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(dial, 0, { at: voice.end(8) + 0.15, dur: 0.4, ease: ease.move });

  // 9 — the one problem left: push in on a hole.
  tl.tween(cam, CAM_HOLE, { at: voice.on(9, 'problem') - 0.2, dur: 1.6, ease: ease.move });
  tl.tween(question, 1, { at: voice.on(9, 'what') - 0.1, dur: 0.5, ease: ease.pop });

  return { tl, cam, life, courses, glue1, legClamps, level, bubble, lab0, screwT, blockLab, bow, bowLab, ghost, gap, spClamps, lab0b, glowO, strike, joint, thick, shortScrew, gauge, gTop, gBite, gThick, sDrive, sLen, sTurn, biteLab, ruleLab, deep, stackClamps, outsideLab, glow, strongLab, joinery, dial, hours, holes, xray, question };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const life = s.get(scene.life);
  const courses = s.get(scene.courses);
  const screwT = s.get(scene.screwT);
  const bow = s.get(scene.bow);
  const glowO = s.get(scene.glowO);
  const glow = s.get(scene.glow) * (glowO > 0.001 ? 1 : 0);
  const holes = s.get(scene.holes);
  const xray = s.get(scene.xray);
  const k = cam.k;
  const sz = (px: number) => px / k; // world size that reads as px on screen

  // --- the stack ------------------------------------------------------------------------------------------------
  const stack: ReactElement[] = [];
  const glueEls: ReactElement[] = [];
  const screwEls: ReactElement[] = [];
  const holeEls: ReactElement[] = [];
  // legs first, behind everything
  for (const side of [0, 1]) {
    stack.push(<Slab key={`leg${side}`} id={ID} x={side ? ix(48) - LEG_W : ix(0)} y={Y1} w={LEG_W} h={LEG_H} dx={DX} dy={DY} ppi={PPI} vertical seed={7 + side} outline={LEN_COLOR[18]} hideSide={!side} />);
  }
  COURSES.forEach((c, i) => {
    const u = i === 0 ? 1 : clamp(courses - i);
    if (u <= 0) return;
    const drop = (1 - smooth(u)) * -110;
    const y = courseTop(i + 1) + drop;
    stack.push(<Slab key={`c${i}`} id={ID} x={ix(c.from)} y={y} w={c.len * PPI} h={TH} dx={DX} dy={DY} ppi={PPI} seed={20 + i} outline={LEN_COLOR[c.len]} outlineW={3} opacity={clamp(u * 3)} />);
    // the glue face under it
    if (i > 0 && u > 0.6) {
      const [a, b] = glueFace(i - 1);
      const lit = clamp(glow - (i - 1));
      const gy = courseTop(i);
      glueEls.push(
        <g key={`g${i}`}>
          <rect x={ix(a)} y={gy - 2} width={Math.max(0, b - a) * PPI} height={4} rx={2} fill={GLUE} opacity={0.85} />
          {lit > 0 && b > a && <rect x={ix(a) - 6} y={gy - 9} width={(b - a) * PPI + 12} height={18} rx={9} fill={GLUE} opacity={0.35 * lit * glowO} />}
        </g>,
      );
    }
    // its screws, driven down through it into the course below
    if (c.screws.length) {
      const d = clamp(screwT - i);
      c.screws.forEach((sx, j) => {
        const p = clamp(d * 2 - j * 0.6);
        if (p <= 0) return;
        const len = c.screwLen * PPI;
        const top = courseTop(i + 1) - (1 - smooth(p)) * 50;
        if (xray > 0.001) screwEls.push(<Screw key={`s${i}${j}`} id={ID} x={ix(sx)} y={top - 3} len={len + 3} d={5} turn={p * 4} opacity={xray * clamp(p * 3)} />);
        if (holes > 0) {
          const h = clamp(holes * 8 - i);
          if (h > 0) holeEls.push(<circle key={`h${i}${j}`} cx={ix(sx)} cy={courseTop(i + 1) + TH / 2} r={4.2 * h} fill="#24140a" stroke="#5a3418" strokeWidth={1.2} />);
        }
      });
    }
  });
  // glue at the legs in course 1
  const glue1 = s.get(scene.glue1);

  // clamps
  const legClamps = s.get(scene.legClamps);
  const stackClamps = s.get(scene.stackClamps);
  const clampEls: ReactElement[] = [];
  if (legClamps > 0.001)
    [0, 1].forEach((side) =>
      clampEls.push(<Clamp key={`lc${side}`} id={ID} x={side ? ix(48) - LEG_W / 2 : ix(0) + LEG_W / 2} yTop={courseTop(1) + DY / 2} yBot={Y1 + LEG_H} side={side ? 1 : -1} reach={46} open={(1 - legClamps) * 30} opacity={clamp(legClamps * 2)} />),
    );
  if (stackClamps > 0.001)
    [10, 24, 38].forEach((inch, j) =>
      clampEls.push(<Clamp key={`sc${j}`} id={ID} x={ix(inch)} yTop={courseTop(7) + DY / 2} yBot={Y1} side={-1} reach={30} scale={0.8} open={(1 - stackClamps) * 30} opacity={clamp(stackClamps * 2)} />),
    );

  // --- world-space words ----------------------------------------------------------------------------------------
  const blockLab = s.get(scene.blockLab);
  const bowLab = s.get(scene.bowLab);
  const thick = s.get(scene.thick);
  const shortScrew = s.get(scene.shortScrew);
  const outsideLab = s.get(scene.outsideLab);
  const holesLab = clamp(holes * 2 - 0.5);
  const stackTop5 = courseTop(5);

  // --- the gauge (screen space) -------------------------------------------------------------------------------------
  const gauge = s.get(scene.gauge);
  const sLen = s.get(scene.sLen);
  const sDrive = s.get(scene.sDrive);
  const biteLab = s.get(scene.biteLab);
  const deep = s.get(scene.deep);
  const tip = GTOP + sLen * GPI;
  const bite = (sLen - 1.5) * GPI;
  const screwTop = GTOP - 9 - (1 - smooth(sDrive)) * (sLen * GPI + 40);
  const biteName = biteLab < 1.5 ? '½ in' : biteLab < 2.5 ? '1 in' : '1½ in';
  const biteColor = biteLab < 1.5 ? BAD : GOOD;
  const faces = Math.max(1, Math.min(7, Math.ceil(glow - 0.3)));
  const screwName = sLen < 2.25 ? '2 in screw' : sLen < 2.75 ? '2½ in screw' : '3 in screw';

  return (
    <g>
      <WoodDefs id={ID} />
      <Spotlight id={ID} cx={640 + Math.sin(life * 0.13) * 40} cy={320} />
      <Motes t={life} />
      <Camera x={cam.x} y={cam.y} k={k}>
        {stack}
        {glue1 > 0.001 && (
          <g opacity={glue1}>
            {[0, 1].map((side) => (
              <rect key={side} x={side ? ix(48) - LEG_W : ix(0)} y={Y1 - 2} width={LEG_W * smooth(glue1)} height={4} rx={2} fill={GLUE} />
            ))}
          </g>
        )}
        {s.get(scene.ghost) > 0.001 && (
          <Slab id={ID} x={ix(0)} y={courseTop(3)} w={48 * PPI} h={TH} dx={DX} dy={DY} ppi={PPI} seed={22} outline={bow > 0.01 ? BAD : LEN_COLOR[48]} outlineW={3} opacity={0.55 * s.get(scene.ghost)} bendV={bow * 17} />
        )}
        {s.get(scene.gap) > 0.001 && (
          <g opacity={s.get(scene.gap)}>
            {[2.5, 20.5, 45.5].map((inch) => (
              <Dim key={inch} x1={ix(inch)} y1={courseTop(2) + 2} x2={ix(inch)} y2={courseTop(1) - 2} color={GOOD} w={2.5} tick={7} />
            ))}
          </g>
        )}
        {s.get(scene.spClamps) > 0.001 &&
          [12, 36].map((inch) => <Clamp key={inch} id={ID} x={ix(inch)} yTop={courseTop(3) + DY / 2} yBot={Y1} side={-1} reach={26} scale={0.7} open={(1 - s.get(scene.spClamps)) * 24} opacity={clamp(s.get(scene.spClamps) * 2)} />)}
        {glueEls}
        {screwEls}
        {holeEls}
        {clampEls}
        {s.get(scene.level) > 0.001 && <Level x={640} y={courseTop(1) + DY / 2} w={300} bubble={s.get(scene.bubble)} opacity={s.get(scene.level)} />}
        {/* words that belong to the stack */}
        <Label x={640} y={courseTop(1) - 84} size={sz(32)} weight={750} opacity={s.get(scene.lab0)}>
          {s.get(scene.lab0b) > 0.5 ? 'course 1: the whole bench in miniature' : 'course 1 = the first layer'}
        </Label>
        {blockLab > 0.001 && (
          <Label x={640} y={courseTop(3) - 46} size={sz(30)} weight={800} color={LEN_COLOR[3.5]} opacity={blockLab}>
            3½ in block: a spacer
          </Label>
        )}
        {bowLab > 0.001 && (
          <Label x={640} y={Y1 + 44} size={sz(30)} weight={800} color={BAD} opacity={bowLab}>
            without the block
          </Label>
        )}
        {s.get(scene.gap) > 0.001 && (
          <Label x={640} y={Y1 + 44} size={sz(28)} weight={750} color={GOOD} opacity={s.get(scene.gap)}>
            same gap at the middle as at the legs
          </Label>
        )}
        {thick > 0.001 && (
          <g opacity={thick}>
            <Dim x1={ix(0) - 22} y1={Y1} x2={ix(0) - 22} y2={stackTop5} color={INK} w={2} tick={6} />
          </g>
        )}
        {shortScrew > 0.001 && (
          <g opacity={shortScrew}>
            <Screw id={ID} x={ix(0) - 58} y={stackTop5} len={2 * PPI} d={6} />
            <Label x={ix(0) - 58} y={stackTop5 + 2 * PPI + 22} size={sz(26)} weight={750}>
              2 in
            </Label>
          </g>
        )}
        {outsideLab > 0.001 && (
          <Label x={640} y={courseTop(7) - 50} size={sz(30)} weight={800} color={LEN_COLOR[48]} opacity={outsideLab}>
            the outside 48 closes the stack
          </Label>
        )}
        {s.get(scene.question) > 0.001 && (
          <g opacity={clamp(s.get(scene.question))}>
            <circle cx={HOLE[0]} cy={HOLE[1]} r={14} fill="none" stroke={GLUE} strokeWidth={2.5} opacity={0.8 + 0.2 * Math.sin(life * 4)} />
            <circle cx={HOLE[0]} cy={HOLE[1]} r={20} fill={GLUE} opacity={0.12} />
            <Label x={HOLE[0] + 6} y={courseTop(8) + DY - 16} size={sz(110)} weight={800} color={GLUE}>
              ?
            </Label>
          </g>
        )}
      </Camera>

      {/* the joint names that aren't here */}
      {s.get(scene.strike) > 0.001 &&
        ['mortise', 'tenon', 'dovetail'].map((w, i) => {
          const u = clamp(s.get(scene.strike) - i);
          const out = clamp(s.get(scene.strike) - 3);
          if (u <= 0) return null;
          const x = 640 + (i - 1) * 260;
          return (
            <g key={w} opacity={u * (1 - out)}>
              <Label x={x} y={110} size={36} weight={750} color={DIMINK}>
                {w}
              </Label>
              <line x1={x - 80} y1={98} x2={x - 80 + 160 * smooth(clamp(u * 1.6 - 0.4))} y2={98} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
            </g>
          );
        })}
      <Label x={640} y={166} size={36} weight={800} color={GLUE} opacity={s.get(scene.joint)}>
        the layering is the joint
      </Label>
      <Label x={640} y={118} size={34} weight={800} opacity={thick}>
        the stack gets thick
      </Label>
      <Label x={70} y={120} size={32} weight={750} anchor="start" opacity={holesLab * (1 - clamp(s.get(scene.question) * 2))}>
        a row of screw holes
      </Label>

      {/* the gauge */}
      {gauge > 0.001 && (
        <g opacity={gauge}>
          <Slab id={ID} x={GX} y={GTOP} w={GW} h={1.5 * GPI} dx={0} dy={0} ppi={GPI / 4} seed={41} hideSide frontGlow={INK} frontGlowO={0.12 * s.get(scene.gTop)} />
          <Slab id={ID} x={GX} y={GMID} w={GW} h={1.5 * GPI} dx={0} dy={0} ppi={GPI / 4} seed={42} hideSide />
          <rect x={GX} y={GMID - 3} width={GW} height={6} fill={GLUE} />
          {/* bite zone: how far the tip reaches into the lower piece */}
          {s.get(scene.gBite) > 0.001 && tip > GMID && sDrive > 0.5 && (
            <rect x={GX} y={GMID + 3} width={GW} height={Math.max(0, tip - GMID - 3)} fill={biteColor} opacity={(0.28 + 0.15 * deep) * s.get(scene.gBite)} />
          )}
          <Screw id={ID} x={SCREW_X} y={screwTop} len={sLen * GPI + 9} d={20} turn={s.get(scene.sTurn)} opacity={clamp(sDrive * 4)} />
          <Label x={GX - 24} y={GTOP + 0.75 * GPI + 10} size={30} weight={750} anchor="end" opacity={s.get(scene.gTop)}>
            top piece
          </Label>
          <Label x={GX - 24} y={GMID + 0.75 * GPI + 10} size={30} weight={750} anchor="end" opacity={s.get(scene.gBite)}>
            piece below
          </Label>
          {s.get(scene.gThick) > 0.001 && (
            <g opacity={s.get(scene.gThick)}>
              <Dim x1={GX + 34} y1={GTOP + 6} x2={GX + 34} y2={GMID - 6} />
              <Label x={GX + 50} y={GTOP + 0.75 * GPI + 10} size={30} weight={800} anchor="start">
                1½ in
              </Label>
            </g>
          )}
          {sDrive > 0.95 && (
            <Label x={SCREW_X} y={GTOP - 30} size={32} weight={800}>
              {screwName}
            </Label>
          )}
          {biteLab > 0.001 && tip > GMID && (
            <g opacity={clamp(biteLab)}>
              <Dim x1={GX + GW - 30} y1={GMID + 4} x2={GX + GW - 30} y2={tip} color={biteColor} />
              <Label x={GX + GW - 46} y={GMID + bite / 2 + 12} size={34} weight={800} color={biteColor} anchor="end">
                {biteName}
              </Label>
              <Label x={GX + GW + 18} y={GMID + bite / 2 + 12} size={28} weight={750} color={biteColor} anchor="start">
                bite
              </Label>
            </g>
          )}
        </g>
      )}
      {/* the rule, over the shrunken stack */}
      {s.get(scene.ruleLab) > 0.001 && (
        <g opacity={clamp(s.get(scene.ruleLab))}>
          <Label x={330} y={128} size={30} weight={750} color={BAD}>
            first layers: 2 in
          </Label>
          <Label x={330} y={172} size={30} weight={800} color={GOOD} opacity={clamp(s.get(scene.ruleLab) - 1)}>
            after that: 2½ or 3 in
          </Label>
        </g>
      )}
      {/* the joinery */}
      {s.get(scene.strongLab) > 0.001 && (
        <Label x={930} y={116} size={32} weight={800} color={GLUE} opacity={s.get(scene.strongLab)}>
          can be as strong as the wood
        </Label>
      )}
      {glow > 0.001 && (
        <g opacity={clamp(glow * 2) * glowO}>
          <Label x={300} y={130} size={84} weight={800} color={GLUE} anchor="end">
            {String(faces)}
          </Label>
          <Label x={318} y={118} size={30} weight={750} color={GLUE} anchor="start">
            {faces === 1 ? 'glue face' : 'glue faces'}
          </Label>
          <Label x={318} y={152} size={26} weight={700} color={DIMINK} anchor="start" opacity={clamp((glow - 6.5) * 2)}>
            between 8 courses
          </Label>
        </g>
      )}
      <Label x={640} y={350} size={64} weight={800} opacity={s.get(scene.joinery)}>
        that is the joinery
      </Label>
      {s.get(scene.dial) > 0.001 && (
        <g opacity={s.get(scene.dial)}>
          <Dial x={1150} y={118} r={68} value={s.get(scene.hours)} of={24} ticks={24} />
          <Label x={1062} y={130} size={34} weight={800} anchor="end">
            24 hours
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

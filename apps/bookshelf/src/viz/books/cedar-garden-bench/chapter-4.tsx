// The Cedar Bench, chapter 4: one screw hole, huge — marked, bored, screwed, plugged, sawn flush and sanded — and
// then the camera pulls back until that hole is one dot in the grid of dowels on the bench's outer face.
import type { ReactElement } from 'react';
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BAD,
  Board,
  CUT,
  DIMINK,
  DOWEL,
  Dim,
  DowelEnd,
  GLUE,
  GOOD,
  INK,
  LEN_COLOR,
  Label,
  Motes,
  Sander,
  Screw,
  ScrewHead,
  Spotlight,
  WoodDefs,
  clamp,
  hash,
  lerp,
  smooth,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'cedar-garden-bench-4';

// ---------------------------------------------------------------------------------------------------------------
// The outer face of the bench, 13 px to the inch: a 48 in top length on two 18 in legs, 2×4s on their 3½ in face.
// ---------------------------------------------------------------------------------------------------------------
const BPPI = 16;
const RAIL_W = 48 * BPPI;
const W35 = 3.5 * BPPI;
const LEG_H = 18 * BPPI;
const BX = 640 - RAIL_W / 2;
const BY = 150;
const LEG_Y = BY + W35;
const LEGS_X = [BX, BX + RAIL_W - W35];
const DOT_R = 6.5;
// Dowels on the top length sit on its centre line, 1¾ in down. Their spacing along the 48 is an example.
const RAIL_DOTS = [0.15, 0.38, 0.62, 0.85].map((f) => [BX + f * RAIL_W, BY + 1.75 * BPPI] as [number, number]);
const LEG_DOTS: [number, number][] = LEGS_X.flatMap((x) => [
  [x + W35 / 2, LEG_Y + 3 * BPPI] as [number, number],
  [x + W35 / 2, LEG_Y + LEG_H - 3 * BPPI] as [number, number],
]);
const HERO = RAIL_DOTS[1];
const ZOOM = 7.2;
const SCREEN_HOLE: [number, number] = [640, 300];
const CAM_ZOOM: CameraState = { x: HERO[0], y: HERO[1] + (360 - SCREEN_HOLE[1]) / ZOOM, k: ZOOM };
const CAM_PREVIEW: CameraState = { x: 640, y: BY + 172, k: 1.15 }; // the whole face, so the pattern reads
const CAM_FACE: CameraState = { x: 640, y: 330, k: 1.0 };
const CAM_RAIL: CameraState = { x: 580, y: BY + 150, k: 1.2 }; // the whole top length and both legs stay on the stage

// ---------------------------------------------------------------------------------------------------------------
// The cut-away of one hole, 280 px to the inch: the outer board (1½ in) over the next one.
// ---------------------------------------------------------------------------------------------------------------
const SPI = 280;
const SURF = SCREEN_HOLE[1];
const HOLE_W = 0.375 * SPI;
const HOLE_D = 0.5 * SPI;
const HX = 640 - HOLE_W / 2;
const FLOOR = SURF + HOLE_D;
const BAND = 46; // the top face, seen at a slant
const BAND_DX = 34;
const SHANK = 0.16 * SPI;
const HEAD_H = 0.1 * SPI;
const DOWEL_LEN = 0.4 + 0.25; // in: from the screw head up past the surface
const PROUD = 0.25 * SPI;
const GHOST_X = 640 - 1.1 * SPI; // where the face-driven screw stands, beside the real one

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const cam = tl.channel<CameraState>('cam', CAM_ZOOM, cameraInterp);
  const life = ch('life');
  const headIn = ch('headIn');
  const headLab = ch('headLab');
  const plug = ch('plug');
  const plugLab = ch('plugLab');
  const pattern = ch('pattern');
  const early = ch('early', 1); // what line 0 put on the face
  const mark = ch('mark');
  const markIn = ch('markIn');
  const edge = ch('edge');
  const drillO = ch('drillO');
  const crack = ch('crack');
  const farLab = ch('farLab');
  const turn = ch('turn');
  const bitY = ch('bitY');
  const bore = ch('bore');
  const bitOut = ch('bitOut');
  const wLab = ch('wLab');
  const dLab = ch('dLab');
  const socket = ch('socket');
  const screwDrop = ch('screwDrop');
  const screwDrive = ch('screwDrive');
  const deeper = ch('deeper');
  const secScale = ch('secScale', 1);
  const longer = ch('longer'); // the bracket between the two tips
  const ghostS = ch('ghostS'); // the same screw, driven from the face
  const screwO = ch('screwO', 1);
  const dowel = ch('dowel');
  const dowelLab = ch('dowelLab');
  const sameLab = ch('sameLab');
  const proudLab = ch('proudLab');
  const saw = ch('saw');
  const stroke = ch('stroke');
  const flex = ch('flex');
  const cut = ch('cut');
  const sawLab = ch('sawLab');
  const stubFall = ch('stubFall');
  const belt = ch('belt');
  const beltLab = ch('beltLab');
  const scratch = ch('scratch');
  const orbital = ch('orbital');
  const orbLab = ch('orbLab');
  const plane = ch('plane'); // plug and surface, one plane
  const detail = ch('detail');
  const legTop = ch('legTop');
  const legBot = ch('legBot');
  const centre = ch('centre');
  const lab175 = ch('lab175');
  const lab35 = ch('lab35');
  const half = ch('half');
  const dead = ch('dead');
  const railDots = ch('railDots');
  const pulse = ch('pulse');
  const modern = ch('modern');
  const rustic = ch('rustic');
  const example = ch('example');
  const sum = ch('sum');
  const warm = ch('warm');
  const legLab = ch('legLab', 1);

  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // 0 — a screw head in the face; covered with a plug of the same wood; then a pattern of plugs.
  tl.tween(headIn, 1, { at: 0.1, dur: voice.on(0, 'screws') + 0.4, ease: ease.move });
  tl.tween(headLab, 1, { at: voice.on(0, 'screws') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(plug, 1, { at: voice.on(0, 'plug') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(plugLab, 1, { at: voice.on(0, 'plug'), dur: 0.4, ease: ease.enter });
  tl.tween(headLab, 0, { at: voice.on(0, 'plug'), dur: 0.3, ease: ease.move });
  tl.tween(cam, CAM_PREVIEW, { at: voice.on(0, 'makes') - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(pattern, 1, { at: voice.on(0, 'pattern') - 0.1, dur: 0.9, ease: ease.linear });
  const end0 = voice.end(0) + 0.1;
  tl.tween(plugLab, 0, { at: end0, dur: 0.3, ease: ease.move });
  tl.tween(early, 0, { at: voice.at(1) - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(cam, CAM_ZOOM, { at: voice.at(1) - 0.1, dur: 1.0, ease: ease.move });

  // 1 — a mark, in from the edge; too close and it splits; far enough in.
  tl.tween(mark, 1, { at: voice.on(1, 'mark') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(edge, 1, { at: voice.on(1, 'edge') - 0.4, dur: 0.6, ease: ease.draw });
  tl.tween(drillO, 1, { at: voice.on(1, 'drill') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(crack, 1, { at: voice.on(1, 'split') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(crack, 0, { at: voice.after(1, 'board') + 0.05, dur: 0.4, ease: ease.move });
  tl.tween(markIn, 1, { at: voice.after(1, 'board') + 0.05, dur: 0.6, ease: ease.move });
  tl.tween(farLab, 1, { at: voice.after(1, 'board') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(farLab, 0, { at: voice.at(2) - 0.15, dur: 0.3, ease: ease.move });
  tl.tween(drillO, 0, { at: voice.at(2) - 0.15, dur: 0.3, ease: ease.move });
  tl.tween(edge, 0, { at: voice.at(2) - 0.15, dur: 0.3, ease: ease.move });

  // 2 — turn to the cut-away; bore ⅜ in wide, ½ in deep; a clean socket.
  tl.tween(turn, 1, { at: voice.at(2) - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(bitY, 1, { at: voice.on(2, 'three-eighths') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(wLab, 1, { at: voice.on(2, 'three-eighths'), dur: 0.4, ease: ease.enter });
  tl.tween(bore, 1, { at: voice.on(2, 'hole') - 0.2, dur: voice.on(2, 'deep') - voice.on(2, 'hole') + 0.4, ease: ease.linear });
  tl.tween(dLab, 1, { at: voice.on(2, 'half') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(bitOut, 1, { at: voice.on(2, 'Not') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(socket, 1, { at: voice.on(2, 'clean') - 0.1, dur: 0.5, ease: ease.enter });

  // 3 — the screw goes in from the socket floor: it starts ½ in deeper, and the same screw ends ½ in deeper.
  tl.tween(socket, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(screwDrop, 1, { at: voice.on(3, 'screw') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(screwDrive, 1, { at: voice.on(3, 'driven') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(secScale, 0.32, { at: voice.on(3, 'half') - 0.5, dur: 1.0, ease: ease.move });
  tl.tween(deeper, 1, { at: voice.on(3, 'half') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ghostS, 1, { at: voice.on(3, 'tip') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(longer, 1, { at: voice.on(3, 'half#2') - 0.1, dur: 0.6, ease: ease.move });
  const end3 = voice.end(3) + 0.15;
  tl.tween(deeper, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(ghostS, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(longer, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(wLab, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(secScale, 1, { at: end3, dur: 0.9, ease: ease.move });

  // 4 — a ⅜ in dowel, glued in, the same diameter, standing proud.
  tl.tween(dowel, 1, { at: voice.on(4, 'three-eighths') - 0.1, dur: voice.on(4, 'socket') - voice.on(4, 'three-eighths') + 0.3, ease: ease.move });
  tl.tween(dowelLab, 1, { at: voice.on(4, 'three-eighths'), dur: 0.4, ease: ease.enter });
  tl.tween(sameLab, 1, { at: voice.on(4, 'diameter') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(proudLab, 1, { at: voice.on(4, 'standing') - 0.05, dur: 0.4, ease: ease.enter });
  const end4 = voice.end(4) + 0.15;
  tl.tween(dowelLab, 0, { at: end4, dur: 0.4, ease: ease.move });
  tl.tween(sameLab, 0, { at: end4, dur: 0.4, ease: ease.move });
  tl.tween(dLab, 0, { at: end4, dur: 0.4, ease: ease.move });

  // 5 — the Japanese saw lies flat, cuts on the pull, and trims the dowel flush.
  tl.tween(saw, 1, { at: voice.on(5, 'Japanese') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(sawLab, 1, { at: voice.on(5, 'Japanese'), dur: 0.4, ease: ease.enter });
  tl.tween(stroke, 7, { at: voice.on(5, 'pull') - 0.2, dur: voice.on(5, 'trims') - voice.on(5, 'pull') + 0.6, ease: ease.linear });
  tl.tween(cut, 1, { at: voice.on(5, 'pull') - 0.2, dur: voice.on(5, 'trims') - voice.on(5, 'pull'), ease: ease.linear });
  tl.tween(flex, 1, { at: voice.on(5, 'flexes') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(stubFall, 1, { at: voice.on(5, 'trims') - 0.2, dur: 1.0, ease: ease.linear });
  tl.tween(proudLab, 0, { at: voice.on(5, 'trims') - 0.2, dur: 0.3, ease: ease.move });
  const end5 = voice.end(5) + 0.15;
  tl.tween(saw, 2, { at: end5, dur: 0.7, ease: ease.move });
  tl.tween(sawLab, 0, { at: end5, dur: 0.4, ease: ease.move });

  // 6 — the belt levels everything into one plane, the orbital takes its marks out.
  tl.tween(belt, 1, { at: voice.on(6, 'belt') - 0.2, dur: voice.on(6, 'plane') - voice.on(6, 'belt') + 0.6, ease: ease.linear });
  tl.tween(beltLab, 1, { at: voice.on(6, 'belt'), dur: 0.4, ease: ease.enter });
  tl.tween(scratch, 1, { at: voice.on(6, 'belt'), dur: 1.4, ease: ease.linear });
  tl.tween(orbital, 1, { at: voice.on(6, 'orbital') - 0.2, dur: voice.end(6) - voice.on(6, 'orbital') + 0.2, ease: ease.linear });
  tl.tween(orbLab, 1, { at: voice.on(6, 'orbital'), dur: 0.4, ease: ease.enter });
  tl.tween(scratch, 0, { at: voice.on(6, 'orbital'), dur: voice.end(6) - voice.on(6, 'orbital'), ease: ease.linear });
  const end6 = voice.end(6) + 0.15;
  tl.tween(beltLab, 0, { at: end6, dur: 0.4, ease: ease.move });
  tl.tween(orbLab, 0, { at: end6, dur: 0.4, ease: ease.move });
  tl.tween(plane, 1, { at: voice.on(6, 'one') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(plane, 0, { at: end6, dur: 0.4, ease: ease.move });

  // 7 — turn back to the face and pull back; the legs' holes, 3 in from top and bottom.
  tl.tween(turn, 0, { at: voice.at(7) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(cam, CAM_FACE, { at: voice.on(7, 'pull') + 0.2, dur: 2.4, ease: ease.move });
  tl.tween(detail, 1, { at: voice.on(7, 'single') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(detail, 0, { at: voice.on(7, 'legs') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(legTop, 1, { at: voice.on(7, 'three') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(legBot, 1, { at: voice.on(7, 'three#2') - 0.1, dur: 0.6, ease: ease.pop });

  // 8 — along the top length: 1¾ in in, which is half of 3½ in — dead centre.
  tl.tween(cam, CAM_RAIL, { at: voice.at(8) - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(lab175, 1, { at: voice.on(8, 'one') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lab35, 1, { at: voice.on(8, 'three#2') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(centre, 1, { at: voice.on(8, 'quarters') - 0.6, dur: 1.0, ease: ease.draw });
  tl.tween(half, 1, { at: voice.on(8, 'half of') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dead, 1, { at: voice.on(8, 'dead') - 0.1, dur: 0.4, ease: ease.pop });
  const end8 = voice.end(8) + 0.1;
  tl.tween(cam, CAM_FACE, { at: end8, dur: 1.2, ease: ease.move });
  tl.tween(railDots, 1, { at: end8 + 0.3, dur: 1.0, ease: ease.linear });
  for (const c of [lab175, lab35, half, dead, legLab, centre]) tl.tween(c, 0, { at: end8, dur: 0.4, ease: ease.move });

  // 9 — evenly spaced dots: contemporary, not rustic.
  tl.tween(pulse, 1, { at: voice.on(9, 'evenly') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(example, 1, { at: voice.on(9, 'evenly'), dur: 0.4, ease: ease.enter });
  tl.tween(modern, 1, { at: voice.on(9, 'contemporary') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(rustic, 1, { at: voice.on(9, 'rustic') - 0.4, dur: 0.6, ease: ease.move });
  const end9 = voice.end(9) + 0.15;
  tl.tween(modern, 0, { at: end9, dur: 0.4, ease: ease.move });
  tl.tween(rustic, 0, { at: end9, dur: 0.4, ease: ease.move });

  // 10 — seven boards, four lengths, eight courses, a grid of dowels.
  tl.tween(sum, 1, { at: voice.on(10, 'Seven') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sum, 2, { at: voice.on(10, 'four') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(sum, 3, { at: voice.on(10, 'eight') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sum, 4, { at: voice.on(10, 'grid') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 2, { at: voice.on(10, 'grid') - 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(warm, 1, { at: voice.on(10, 'wood') - 0.2, dur: 2.0, ease: ease.move });

  return { tl, cam, life, headIn, headLab, plug, plugLab, pattern, early, mark, markIn, edge, drillO, crack, farLab, turn, bitY, bore, bitOut, wLab, dLab, socket, screwDrop, screwDrive, deeper, secScale, longer, ghostS, screwO, dowel, dowelLab, sameLab, proudLab, saw, stroke, flex, cut, sawLab, stubFall, belt, beltLab, scratch, orbital, orbLab, plane, detail, legTop, legBot, centre, lab175, lab35, half, dead, railDots, pulse, modern, rustic, example, sum, warm, legLab };
}
const scene = buildScene();

// a few long-grain lines for the cut-away, fixed
const SECTION_GRAIN = Array.from({ length: 14 }, (_, i) => ({ y: 0.04 + i * 0.07 + hash(i) * 0.03, a: 2 + hash(i + 9) * 4, k: 0.004 + hash(i + 3) * 0.006, o: 0.18 + hash(i + 5) * 0.2 }));

export function Render({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const life = s.get(scene.life);
  const k = cam.k;
  const toScreen = (x: number, y: number): [number, number] => [(x - cam.x) * k + 640, (y - cam.y) * k + 360];
  const turn = s.get(scene.turn);
  const faceU = smooth(clamp(turn * 2)); // face folding away
  const secU = smooth(clamp(turn * 2 - 1)); // cut-away unfolding

  // --- the bench face (world) ----------------------------------------------------------------------------------
  const early = s.get(scene.early);
  const headIn = s.get(scene.headIn);
  const plug = s.get(scene.plug);
  const pattern = s.get(scene.pattern);
  const mark = s.get(scene.mark);
  const markIn = smooth(s.get(scene.markIn));
  const legTop = s.get(scene.legTop);
  const legBot = s.get(scene.legBot);
  const railDots = s.get(scene.railDots);
  const pulseP = s.get(scene.pulse);
  // has the hero hole been made yet? from the end of line 6 it is a plugged, flush dowel on the face
  const made = turn < 0.5 && s.get(scene.orbital) > 0.99;
  const dots: ReactElement[] = [];
  const allDots: { p: [number, number]; o: number; i: number }[] = [];
  RAIL_DOTS.forEach((p, i) => {
    const isHero = i === 1;
    const o = isHero ? (made ? 1 : 0) : Math.max(clamp(railDots * 3 - (i > 1 ? i - 1 : i) * 0.8), i === 0 && turn < 0.5 ? s.get(scene.dead) : 0);
    allDots.push({ p, o, i });
  });
  LEG_DOTS.forEach((p, i) => allDots.push({ p, o: i % 2 === 0 ? legTop : legBot, i: 4 + i }));
  allDots.forEach(({ p, o, i }) => {
    if (o <= 0.001) return;
    const pu = Math.max(0, 1 - Math.abs((pulseP % 1) * 10 - i - 0.5) * 0.7) * (pulseP > 0 && pulseP < 2 ? 1 : 0);
    dots.push(
      <g key={`d${i}`}>
        {pu > 0 && <circle cx={p[0]} cy={p[1]} r={DOT_R * 2.6} fill={GLUE} opacity={0.3 * pu} />}
        <DowelEnd id={ID} x={p[0]} y={p[1]} r={DOT_R * (0.6 + 0.4 * clamp(o)) * (1 + 0.25 * pu)} rings opacity={clamp(o * 2)} />
      </g>,
    );
  });
  // line 0's preview: the screw head, its plug, and a row of plugs
  const preview: ReactElement[] = [];
  if (early > 0.001) {
    preview.push(<ScrewHead key="sh" id={ID} x={HERO[0]} y={HERO[1]} r={lerp(7, 3.6, smooth(headIn))} turn={headIn * 3} opacity={clamp(headIn * 4) * early} />);
    if (plug > 0) preview.push(<DowelEnd key="pl" id={ID} x={HERO[0]} y={HERO[1]} r={DOT_R * smooth(clamp(plug))} rings opacity={early} />);
    RAIL_DOTS.forEach((p, i) => {
      if (i === 1) return;
      const u = clamp(pattern * 3 - (i === 0 ? 0 : i - 1) * 0.9);
      if (u > 0) preview.push(<DowelEnd key={`pp${i}`} id={ID} x={p[0]} y={p[1]} r={DOT_R * smooth(u)} rings opacity={early} />);
    });
    LEG_DOTS.forEach((p, i) => {
      const u = clamp(pattern * 3 - 1.2 - i * 0.3);
      if (u > 0) preview.push(<DowelEnd key={`pl${i}`} id={ID} x={p[0]} y={p[1]} r={DOT_R * smooth(u)} rings opacity={early} />);
    });
  }
  // the mark, sliding in from near the edge to the centre line
  const markY = lerp(BY + 0.5 * BPPI, HERO[1], markIn);
  const crack = s.get(scene.crack);
  const faceWorld = (
    <g>
      {[0, 1].map((side) => (
        <g key={side} transform={`rotate(90 ${LEGS_X[side] + W35 / 2} ${LEG_Y + LEG_H / 2})`}>
          <Board id={ID} x={LEGS_X[side] + W35 / 2 - LEG_H / 2} y={LEG_Y + LEG_H / 2 - W35 / 2} w={LEG_H} h={W35} ppi={BPPI} seed={11 + side} outline={LEN_COLOR[18]} outlineW={3 / k} />
        </g>
      ))}
      <Board id={ID} x={BX} y={BY} w={RAIL_W} h={W35} ppi={BPPI} seed={5} outline={LEN_COLOR[48]} outlineW={3 / k} />
      {preview}
      {dots}
      {mark > 0.001 && !made && (
        <g opacity={mark * (1 - faceU)} stroke={INK} strokeWidth={3.5 / k} strokeLinecap="round">
          <line x1={HERO[0] - 2.2} y1={markY - 2.2} x2={HERO[0] + 2.2} y2={markY + 2.2} />
          <line x1={HERO[0] + 2.2} y1={markY - 2.2} x2={HERO[0] - 2.2} y2={markY + 2.2} />
        </g>
      )}
      {crack > 0.001 && (
        <path d={`M${HERO[0]},${markY - 1}l-1.2,-1.6l1.4,-1.2l-1,-1.4l0.8,-1.2`} fill="none" stroke={BAD} strokeWidth={4 / k} opacity={crack} strokeLinejoin="round" />
      )}
      {s.get(scene.drillO) > 0.001 && (
        <circle cx={HERO[0]} cy={markY} r={0.1875 * BPPI} fill="none" stroke={INK} strokeWidth={2.5 / k} strokeDasharray={`${6 / k} ${4 / k}`} opacity={s.get(scene.drillO) * 0.9} />
      )}
      {/* line 8: the centre line, the 3½ in width, the two halves */}
      {s.get(scene.half) > 0.001 && (
        <g opacity={s.get(scene.half)}>
          <rect x={BX} y={BY} width={RAIL_W} height={W35 / 2} fill={GOOD} opacity={0.16} />
          <rect x={BX} y={BY + W35 / 2} width={RAIL_W} height={W35 / 2} fill={GOOD} opacity={0.08} />
        </g>
      )}
      {s.get(scene.centre) > 0.001 && (
        <line x1={BX} y1={BY + W35 / 2} x2={BX + RAIL_W * smooth(s.get(scene.centre))} y2={BY + W35 / 2} stroke={GOOD} strokeWidth={2.5 / k} strokeDasharray={`${8 / k} ${5 / k}`} />
      )}
    </g>
  );

  // --- the cut-away (screen) -----------------------------------------------------------------------------------
  const bitY = s.get(scene.bitY);
  const bore = s.get(scene.bore);
  const bitOut = s.get(scene.bitOut);
  const depth = bore * HOLE_D;
  const screwDrop = s.get(scene.screwDrop);
  const screwDrive = s.get(scene.screwDrive);
  const longer = s.get(scene.longer);
  const dowel = s.get(scene.dowel);
  const cut = s.get(scene.cut);
  const stubFall = s.get(scene.stubFall);
  const scratch = s.get(scene.scratch);
  const secScale = s.get(scene.secScale);
  const lift = ((1 - secScale) / (1 - 0.32)) * 120;
  const screwLen = 2.5 * SPI; // it never changes length
  const screwTop = lerp(FLOOR - screwLen - 260, FLOOR - HEAD_H, smooth(screwDrop) * 0.15 + smooth(screwDrive) * 0.85);
  const dowelBottom = FLOOR - HEAD_H;
  const dowelTopRest = SURF - PROUD;
  const dowelLenPx = DOWEL_LEN * SPI;
  const dowelY = lerp(dowelTopRest - 420, dowelTopRest, smooth(dowel));
  const flush = cut >= 1 ? 1 : 0;
  const stubDrop = stubFall;
  const holeFloorY = SURF + depth;
  const drilled = bore > 0;

  const section =
    secU > 0.001 ? (
      <g opacity={clamp(secU * 1.5)} transform={`translate(0 ${SURF}) scale(1 ${secU}) translate(0 ${-SURF}) translate(640 ${SURF - lift}) scale(${secScale}) translate(-640 ${-SURF})`}>
        {/* the boards further down, and the glue between */}
        <rect x={-1400} y={SURF + 3 * SPI} width={4080} height={1.5 * SPI} fill={`url(#${ID}-face)`} />
        <rect x={-1400} y={SURF + 3 * SPI - 4} width={4080} height={8} fill={GLUE} opacity={0.9} />
        <rect x={-1400} y={SURF + 1.5 * SPI} width={4080} height={1.5 * SPI} fill={`url(#${ID}-face)`} />
        <rect x={-1400} y={SURF + 1.5 * SPI - 4} width={4080} height={8} fill={GLUE} opacity={0.9} />
        {/* the outer board, cut open */}
        <rect x={-1400} y={SURF} width={4080} height={1.5 * SPI} fill={`url(#${ID}-face)`} />
        {SECTION_GRAIN.map((g, i) => {
          const y0 = SURF + g.y * 3 * SPI;
          let d = '';
          for (let x = -1400; x <= 2680; x += 40) d += `${x === -1400 ? 'M' : 'L'}${x},${(y0 + Math.sin(x * g.k + i) * g.a).toFixed(1)}`;
          return <path key={i} d={d} fill="none" stroke="#5e3218" strokeWidth={1.6} opacity={g.o} vectorEffect="non-scaling-stroke" />;
        })}
        {/* the top face, at a slant */}
        <path d={`M-1400,${SURF}L2680,${SURF}L${2680 + BAND_DX},${SURF - BAND}L${-1400 + BAND_DX},${SURF - BAND}Z`} fill={`url(#${ID}-top)`} />
        {scratch > 0.001 &&
          Array.from({ length: 46 }, (_, i) => {
            const x = 20 + i * 28 + hash(i) * 10;
            return <line key={i} x1={x} y1={SURF - 4} x2={x + BAND_DX * 0.8 + 14} y2={SURF - BAND + 6} stroke="#6b3a1c" strokeWidth={1.6} opacity={0.6 * scratch} />;
          })}
        {/* the hole */}
        {drilled && (
          <>
            <rect x={HX} y={SURF} width={HOLE_W} height={depth} fill="#2a170b" />
            <rect x={HX} y={SURF} width={HOLE_W} height={depth} fill="none" stroke={s.get(scene.socket) > 0 ? GOOD : '#1a0d05'} strokeWidth={s.get(scene.socket) > 0 ? 4 : 1.5} opacity={Math.max(0.6, s.get(scene.socket))} />
            <path d={`M${HX},${SURF}A${HOLE_W / 2},${BAND * 0.42} 0 0 1 ${HX + HOLE_W},${SURF}Z`} transform={`translate(${BAND_DX * 0.5} 0)`} fill="#1c0e05" stroke="#e0a872" strokeWidth={2} />
          </>
        )}
        {/* the screw, driven from the floor of the socket */}
        {screwDrop > 0.001 && <Screw id={ID} x={640} y={screwTop} len={screwLen} d={SHANK} turn={screwDrive * 6} opacity={clamp(screwDrop * 3) * s.get(scene.screwO)} />}
        {/* the same screw, driven from the face instead, for comparison */}
        {s.get(scene.ghostS) > 0.001 && (
          <g opacity={0.5 * s.get(scene.ghostS)}>
            <Screw id={ID} x={GHOST_X} y={SURF - HEAD_H} len={screwLen} d={SHANK} />
            <line x1={GHOST_X} y1={SURF - HEAD_H + screwLen} x2={640} y2={SURF - HEAD_H + screwLen} stroke={INK} strokeWidth={3} strokeDasharray="14 10" vectorEffect="non-scaling-stroke" />
            <line x1={GHOST_X} y1={FLOOR - HEAD_H + screwLen} x2={640} y2={FLOOR - HEAD_H + screwLen} stroke={GLUE} strokeWidth={3} strokeDasharray="14 10" vectorEffect="non-scaling-stroke" />
          </g>
        )}
        {/* the dowel, glued in, then trimmed */}
        {dowel > 0.001 && (
          <g>
            <rect x={HX + 1} y={dowelY} width={HOLE_W - 2} height={Math.min(dowelLenPx, dowelBottom - dowelY) - (flush ? PROUD : 0)} transform={flush ? `translate(0 ${PROUD})` : undefined} fill={DOWEL} />
            {[0.2, 0.45, 0.7].map((f, i) => (
              <line key={i} x1={HX + HOLE_W * f} y1={dowelY + (flush ? PROUD : 0)} x2={HX + HOLE_W * f + 3} y2={Math.min(dowelY + dowelLenPx, dowelBottom)} stroke="#b38556" strokeWidth={1.5} opacity={0.6} />
            ))}
            <rect x={HX - 2} y={Math.max(SURF, dowelY)} width={4} height={Math.max(0, dowelBottom - Math.max(SURF, dowelY))} fill={GLUE} opacity={smooth(dowel)} />
            <rect x={HX + HOLE_W - 2} y={Math.max(SURF, dowelY)} width={4} height={Math.max(0, dowelBottom - Math.max(SURF, dowelY))} fill={GLUE} opacity={smooth(dowel)} />
            {/* its end on the top face */}
            {!flush && <ellipse cx={640 + BAND_DX * 0.5} cy={dowelY} rx={HOLE_W / 2} ry={BAND * 0.42} fill={`url(#${ID}-dowelEnd)`} />}
            {flush > 0 && <path d={`M${HX},${SURF}A${HOLE_W / 2},${BAND * 0.42} 0 0 1 ${HX + HOLE_W},${SURF}Z`} transform={`translate(${BAND_DX * 0.5} 0)`} fill={`url(#${ID}-dowelEnd)`} />}
          </g>
        )}
        {/* the trimmed-off end, tumbling away */}
        {flush > 0 && stubDrop < 1 && (
          <g transform={`translate(${-stubDrop * 260} ${stubDrop * stubDrop * 180}) rotate(${-stubDrop * 70} ${640} ${SURF - PROUD / 2})`} opacity={1 - clamp(stubDrop * 1.4 - 0.4)}>
            <rect x={HX + 1} y={SURF - PROUD} width={HOLE_W - 2} height={PROUD} fill={DOWEL} />
            <ellipse cx={640 + BAND_DX * 0.5} cy={SURF - PROUD} rx={HOLE_W / 2} ry={BAND * 0.42} fill={`url(#${ID}-dowelEnd)`} />
          </g>
        )}
        {/* the kerf, working through the proud end */}
        {cut > 0 && cut < 1 && <line x1={HX + HOLE_W} y1={SURF - 2} x2={HX + HOLE_W - HOLE_W * cut} y2={SURF - 2} stroke="#3a2410" strokeWidth={3} />}
        {/* the drill bit */}
        {bitY > 0.001 && bitOut < 1 && (
          <g transform={`translate(0 ${lerp(-260, 0, smooth(bitY)) + depth - bitOut * 520})`} opacity={1 - clamp(bitOut * 1.5 - 0.5)}>
            <rect x={HX + 2} y={SURF - 400} width={HOLE_W - 4} height={400} fill={`url(#${ID}-steel)`} />
            {Array.from({ length: 12 }, (_, i) => {
              const y = SURF - 400 + ((i * 36 + bore * 220) % 400);
              return <path key={i} d={`M${HX + 2},${y}L${HX + HOLE_W - 2},${y + 22}`} stroke="#5d636a" strokeWidth={6} />;
            })}
            <path d={`M${HX + 2},${SURF}L${HX + HOLE_W - 2},${SURF}L${640},${SURF + 8}Z`} fill="#8e959c" />
          </g>
        )}
        {/* chips while boring */}
        {bore > 0 && bore < 1 &&
          Array.from({ length: 10 }, (_, i) => {
            const ph = (life * 2.2 + hash(i)) % 1;
            const side = i % 2 ? 1 : -1;
            return <rect key={i} x={640 + side * (HOLE_W / 2 + ph * 120)} y={SURF - 10 - Math.sin(ph * Math.PI) * 70} width={7} height={4} fill={CUT} opacity={1 - ph} transform={`rotate(${ph * 300} ${640 + side * (HOLE_W / 2 + ph * 120)} ${SURF - 10})`} />;
          })}
      </g>
    ) : null;

  // the saw and sanders ride on the surface, outside the cut-away's scaling
  const sawV = s.get(scene.saw);
  const stroke = s.get(scene.stroke);
  const flex = s.get(scene.flex);
  const sawX = lerp(1500, 0, smooth(clamp(sawV))) + smooth(clamp(sawV - 1)) * 1500 + Math.sin(stroke * Math.PI * 2) * 60;
  const pullingNow = Math.cos(stroke * Math.PI * 2) > 0 && stroke > 0 && stroke < 7;
  const sawEl =
    sawV > 0.001 && sawV < 2 && secU > 0.5 ? (
      <g transform={`translate(${sawX} 0)`}>
        {/* blade, lying flat on the surface, teeth at the dowel */}
        <path d={`M${HX - 40},${SURF - 2}L${HX + 520},${SURF - 2}Q${HX + 600},${SURF - 2 - flex * 10} ${HX + 640},${SURF - 14 - flex * 30}L${HX + 640},${SURF - 24 - flex * 30}Q${HX + 600},${SURF - 12 - flex * 10} ${HX + 520},${SURF - 12}L${HX - 40},${SURF - 12}Z`} fill={`url(#${ID}-steelH)`} stroke="#5d636a" strokeWidth={1} />
        <path d={Array.from({ length: 30 }, (_, i) => `${i ? 'L' : 'M'}${HX - 40 + i * 18},${SURF - 2}l9,3`).join('')} fill="none" stroke="#5d636a" strokeWidth={1.5} />
        {/* handle, wrapped */}
        <g transform={`rotate(${-flex * 4 - 6} ${HX + 640} ${SURF - 20 - flex * 30})`}>
          <rect x={HX + 640} y={SURF - 34 - flex * 30} width={260} height={28} rx={8} fill="#6d4a2a" />
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={HX + 650 + i * 24} y={SURF - 34 - flex * 30} width={8} height={28} fill="#3d2814" opacity={0.6} />
          ))}
        </g>
      </g>
    ) : null;
  const belt = s.get(scene.belt);
  const orbital = s.get(scene.orbital);
  const beltX = lerp(-200, 1480, belt);
  const orbX = lerp(-200, 1480, orbital);
  const sanderY = SURF - BAND + 8; // on the back half of the top face, clear of the plug's end

  // --- words --------------------------------------------------------------------------------------------------
  const [hx, hy] = toScreen(HERO[0], HERO[1]);
  const [mx, my] = toScreen(HERO[0], markY);
  const [, ey] = toScreen(HERO[0], BY);
  const faceO = 1 - faceU;
  const deeper = s.get(scene.deeper);
  const sc = (y: number) => SURF - lift + (y - SURF) * secScale; // a cut-away y after its scaling
  const scX = (x: number) => 640 + (x - 640) * secScale;
  const sum = s.get(scene.sum);
  const legLab = s.get(scene.legLab);
  const [lx0, ly0] = toScreen(LEG_DOTS[0][0], LEG_DOTS[0][1]);
  const [, ly1] = toScreen(LEG_DOTS[1][0], LEG_DOTS[1][1]);
  const [, legTopY] = toScreen(0, LEG_Y);
  const [, legBotY] = toScreen(0, LEG_Y + LEG_H);
  const [rx0, ryTop] = toScreen(BX, BY);
  const [, ryBot] = toScreen(BX, BY + W35);
  const [, ryMid] = toScreen(BX, BY + W35 / 2);
  const [dcx, dcy] = toScreen(RAIL_DOTS[0][0], RAIL_DOTS[0][1]);

  return (
    <g>
      <WoodDefs id={ID} />
      <Spotlight id={ID} cx={640 + Math.sin(life * 0.12) * 40} cy={320} opacity={1 + s.get(scene.warm) * 1.2} />
      <Motes t={life} />
      {faceO > 0.001 && (
        <g opacity={clamp(faceO * 1.5)} transform={`translate(0 ${SCREEN_HOLE[1]}) scale(1 ${faceO}) translate(0 ${-SCREEN_HOLE[1]})`}>
          <Camera x={cam.x} y={cam.y} k={k}>
            {faceWorld}
          </Camera>
        </g>
      )}
      {section}
      {sawEl}
      {belt > 0 && belt < 1 && <Sander x={beltX} y={sanderY} w={220} belt run={life} />}
      {orbital > 0 && orbital < 1 && <Sander x={orbX} y={sanderY} w={150} run={life} />}
      {s.get(scene.plane) > 0.001 && secU > 0.5 && (
        <line x1={640 - 560 * smooth(clamp(s.get(scene.plane)))} y1={SURF} x2={640 + 560 * smooth(clamp(s.get(scene.plane)))} y2={SURF} stroke={GOOD} strokeWidth={4} strokeLinecap="round" opacity={0.9 * clamp(s.get(scene.plane) * 2)} />
      )}

      {/* line 0 */}
      {faceO > 0.5 && (
        <>
          <Label x={hx + 70} y={hy + 12} size={34} weight={800} anchor="start" opacity={s.get(scene.headLab) * early}>
            screw
          </Label>
          <Label x={hx + 70} y={hy + 12} size={34} weight={800} anchor="start" color={DOWEL} opacity={s.get(scene.plugLab) * early}>
            plug, same wood
          </Label>
          {pattern > 0.3 && (
            <Label x={640} y={toScreen(0, BY + W35)[1] + 54} size={34} weight={800} opacity={clamp(pattern * 2 - 0.6) * early}>
              a pattern
            </Label>
          )}
          {s.get(scene.edge) > 0.001 && (
            <g opacity={s.get(scene.edge)}>
              <line x1={mx - 70} y1={ey} x2={mx - 70} y2={my} stroke={INK} strokeWidth={3} />
              <path d={`M${mx - 70},${ey}l-8,12h16Z M${mx - 70},${my}l-8,-12h16Z`} fill={INK} />
              <Label x={mx - 90} y={(ey + my) / 2 + 10} size={28} weight={750} anchor="end">
                in from the edge
              </Label>
            </g>
          )}
          <Label x={mx + 60} y={my + 12} size={30} weight={800} color={BAD} anchor="start" opacity={crack}>
            too close: it splits
          </Label>
          <Label x={mx + 70} y={my + 12} size={30} weight={800} color={GOOD} anchor="start" opacity={s.get(scene.farLab)}>
            far enough in that it won't split
          </Label>
        </>
      )}
      {/* line 2 to 6: the cut-away */}
      {secU > 0.5 && (
        <>
          {s.get(scene.wLab) > 0.001 && (
            <g opacity={s.get(scene.wLab)}>
              <Dim x1={scX(HX)} y1={sc(SURF) - BAND - 28} x2={scX(HX + HOLE_W)} y2={sc(SURF) - BAND - 28} />
              <Label x={scX(HX) - 20} y={sc(SURF) - BAND - 18} size={32} weight={800} anchor="end">
                ⅜ in wide
              </Label>
            </g>
          )}
          {s.get(scene.dLab) > 0.001 && (
            <g opacity={s.get(scene.dLab)}>
              <Dim x1={scX(HX + HOLE_W) + 40} y1={sc(SURF)} x2={scX(HX + HOLE_W) + 40} y2={sc(SURF + HOLE_D)} color={deeper > 0 ? GLUE : INK} />
              <Label x={scX(HX + HOLE_W) + 62} y={sc(SURF + HOLE_D / 2) + 12} size={32} weight={800} anchor="start" color={deeper > 0 ? GLUE : INK}>
                ½ in deep
              </Label>
            </g>
          )}
          <Label x={scX(HX + HOLE_W) + 62} y={sc(SURF + HOLE_D / 2) + 52} size={30} weight={800} anchor="start" color={GLUE} opacity={deeper}>
            starts ½ in deeper
          </Label>
          {s.get(scene.ghostS) > 0.001 && (
            <Label x={scX(GHOST_X) - 30} y={sc(SURF + 1.2 * SPI)} size={26} weight={750} anchor="end" color={DIMINK} opacity={s.get(scene.ghostS)}>
              from the face
            </Label>
          )}
          {longer > 0.001 && (
            <g opacity={longer}>
              <Dim x1={scX(640) + 50} y1={sc(SURF - HEAD_H + 2.5 * SPI)} x2={scX(640) + 50} y2={sc(FLOOR - HEAD_H + 2.5 * SPI)} color={GLUE} tick={8} />
              <Label x={scX(640) + 70} y={sc(SURF - HEAD_H + 2.75 * SPI) + 10} size={30} weight={800} anchor="start" color={GLUE}>
                ends ½ in deeper
              </Label>
            </g>
          )}
          <Label x={HX - 30} y={SURF - PROUD - 20} size={32} weight={800} anchor="end" color={DOWEL} opacity={s.get(scene.dowelLab)}>
            ⅜ in dowel
          </Label>
          <Label x={HX - 30} y={SURF + 70} size={28} weight={750} anchor="end" color={DIMINK} opacity={s.get(scene.sameLab)}>
            same width as the hole
          </Label>
          {s.get(scene.proudLab) > 0.001 && (
            <g opacity={s.get(scene.proudLab)}>
              <Dim x1={HX + HOLE_W + 120} y1={SURF - PROUD} x2={HX + HOLE_W + 120} y2={SURF} color={DOWEL} tick={8} />
              <Label x={HX + HOLE_W + 140} y={SURF - PROUD + 8} size={30} weight={800} anchor="start" color={DOWEL}>
                left standing proud
              </Label>
            </g>
          )}
          {s.get(scene.sawLab) > 0.001 && (
            <g opacity={s.get(scene.sawLab)}>
              <Label x={640} y={SURF + 120} size={34} weight={800}>
                Japanese saw: cuts on the pull
              </Label>
              {stroke > 0 && (
                <g opacity={pullingNow ? 1 : 0.0}>
                  <line x1={760} y1={SURF - 120} x2={980} y2={SURF - 120} stroke={GOOD} strokeWidth={6} strokeLinecap="round" />
                  <path d={`M1000,${SURF - 120}l-26,-14v28Z`} fill={GOOD} />
                  <Label x={870} y={SURF - 140} size={28} weight={800} color={GOOD}>
                    pull
                  </Label>
                </g>
              )}
            </g>
          )}
          <Label x={300} y={SURF + 120} size={34} weight={800} opacity={s.get(scene.beltLab)}>
            1. belt: level
          </Label>
          <Label x={980} y={SURF + 120} size={34} weight={800} color={GOOD} opacity={s.get(scene.orbLab)}>
            2. orbital: smooth
          </Label>
        </>
      )}
      {/* line 7 to 10: the whole face */}
      {turn < 0.5 && (
        <>
          {s.get(scene.detail) > 0.001 && (
            <g opacity={s.get(scene.detail)}>
              <circle cx={hx} cy={hy} r={22} fill="none" stroke={GLUE} strokeWidth={3} />
              <Label x={hx} y={hy - 34} size={30} weight={800} color={GLUE}>
                that single detail
              </Label>
            </g>
          )}
          {legTop * legLab > 0.001 && (
            <g opacity={legTop * legLab}>
              <Dim x1={lx0 + 40} y1={legTopY} x2={lx0 + 40} y2={ly0} tick={7} w={2} />
              <Label x={lx0 + 56} y={(legTopY + ly0) / 2 + 10} size={28} weight={800} anchor="start">
                3 in from the top
              </Label>
            </g>
          )}
          {legBot * legLab > 0.001 && (
            <g opacity={legBot * legLab}>
              <Dim x1={lx0 + 40} y1={ly1} x2={lx0 + 40} y2={legBotY} tick={7} w={2} />
              <Label x={lx0 + 56} y={(ly1 + legBotY) / 2 + 10} size={28} weight={800} anchor="start">
                3 in from the bottom
              </Label>
            </g>
          )}
          {s.get(scene.lab35) > 0.001 && (
            <g opacity={s.get(scene.lab35)}>
              <Dim x1={rx0 - 40} y1={ryTop} x2={rx0 - 40} y2={ryBot} />
              <Label x={rx0 - 60} y={(ryTop + ryBot) / 2 - 4} size={34} weight={800} anchor="end">
                3½ in
              </Label>
              <Label x={rx0 - 60} y={(ryTop + ryBot) / 2 + 32} size={30} weight={750} anchor="end">
                wide
              </Label>
            </g>
          )}
          {s.get(scene.lab175) > 0.001 && (
            <g opacity={s.get(scene.lab175)}>
              <Dim x1={dcx + 60} y1={ryTop} x2={dcx + 60} y2={ryMid} color={GOOD} />
              <Label x={dcx + 76} y={ryTop - 16} size={34} weight={800} anchor="start" color={GOOD}>
                {s.get(scene.half) > 0.3 ? '1¾ in = half' : '1¾ in'}
              </Label>
            </g>
          )}
          {s.get(scene.dead) > 0.001 && (
            <g opacity={clamp(s.get(scene.dead))}>
              <circle cx={dcx} cy={dcy} r={26} fill="none" stroke={GLUE} strokeWidth={3} />
              <Label x={dcx - 34} y={ryTop - 16} size={34} weight={800} color={GLUE} anchor="end">
                dead centre
              </Label>
            </g>
          )}
          <Label x={640} y={toScreen(0, LEG_Y + 16 * BPPI)[1]} size={24} weight={650} color={DIMINK} opacity={s.get(scene.example) * (1 - clamp(sum))}>
            dot spacing: an example
          </Label>
          {s.get(scene.modern) > 0.001 && (
            <Label x={lerp(760, 640, s.get(scene.modern))} y={300} size={40} weight={800} color={GOOD} opacity={s.get(scene.modern)}>
              contemporary
            </Label>
          )}
          {s.get(scene.rustic) > 0.001 && (
            <g opacity={s.get(scene.rustic)}>
              <Label x={640} y={366} size={34} weight={750} color={DIMINK}>
                rustic
              </Label>
              <line x1={585} y1={354} x2={585 + 110 * smooth(s.get(scene.rustic))} y2={354} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
            </g>
          )}
          {sum > 0.001 &&
            [
              ['7', 'boards', 140, 250],
              ['4', 'lengths', 140, 430],
              ['8', 'glued courses', 1138, 250],
              ['', 'a grid of dowels', 1138, 430],
            ].map(([n, w, x, y], i) => {
              const u = clamp(sum - i);
              if (u <= 0) return null;
              return (
                <g key={i} opacity={u} transform={`translate(0 ${(1 - u) * 16})`}>
                  {n ? (
                    <Label x={Number(x)} y={Number(y)} size={96} weight={800} color={INK}>
                      {n}
                    </Label>
                  ) : (
                    <g>
                      {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <DowelEnd key={`${r}${c}`} id={ID} x={Number(x) - 40 + c * 40} y={Number(y) - 70 + r * 32} r={11} rings />))}
                    </g>
                  )}
                  <Label x={Number(x)} y={Number(y) + 42} size={26} weight={750} color={DIMINK}>
                    {w}
                  </Label>
                </g>
              );
            })}
        </>
      )}
    </g>
  );
}
export const vizScene = () => scene;

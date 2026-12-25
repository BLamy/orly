// The World Compiler, chapter 1: a painted platform room is replaced by one built from a plan,
// swept by the engine, caught with two faults, repaired, and stamped "this world runs".
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BLUEPRINT,
  BOOTH_H,
  BOOTH_W,
  Booth,
  CABINET,
  CAB_H,
  CAB_W,
  CAB_X,
  CANOPY,
  CheckDot,
  Chip,
  Cabinet,
  DIM,
  FAIL,
  FLOOR_L,
  FLOOR_R,
  FLOOR_Y,
  INK,
  PASS,
  PILLAR,
  PLANTER_H,
  PLANTER_W,
  POLE,
  Planter,
  Room,
  RoomDefs,
  Stamp,
  TEAL_SOFT,
  Txt,
  WALL_Y,
  Walker,
  BOOTH,
  PLANTER,
  clamp,
  dropOffset,
  hash,
  lerp,
  smooth,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-world-compiler-1';

// The example scene, in stage units. Booth 476..552 collides with the cabinet 523..609; the
// planter 1008..1124 hangs 20 past the slab edge at 1104 (plan data).
const BOOTH_PLAN = 410;
const BOOTH_BAD = 476;
const BOOTH_FIXED = 400;
const PLANTER_PLAN = 960;
const PLANTER_BAD = 1008;
const PLANTER_FIXED = 950;

const CHECKS = [
  { word: 'collision', x: 300 },
  { word: 'physics', x: 525 },
  { word: 'path', x: 755 },
  { word: 'short playtest', x: 1000 },
];

const STROKES = Array.from({ length: 70 }, (_, i) => ({
  x: FLOOR_L + 10 + hash(i, 7) * (FLOOR_R - FLOOR_L - 60),
  y: WALL_Y + 10 + hash(i, 8) * 370,
  len: 30 + hash(i, 9) * 60,
  a: -0.5 + hash(i, 10) * 0.4,
  w: 3 + hash(i, 11) * 6,
  c: hash(i, 12) > 0.5 ? '#ffffff' : '#0b1020',
}));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  // line 0: the painted picture
  const paint = tl.channel('paint', 0);
  const peel = tl.channel('peel', 0);
  const fuzzy = tl.channel('fuzzy', 0);
  const walk = tl.channel('walk', 0);
  const wallRed = tl.channel('wallRed', 0);
  const wallTag = tl.channel('wallTag', 0);
  tl.tween(paint, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(fuzzy, 0.92, { at: voice.on(0, 'earn'), dur: 1.9, ease: ease.move });
  tl.tween(walk, 1, { at: voice.on(0, 'hiding'), dur: 1.9, ease: ease.linear });
  const through = voice.on(0, 'through') - 0.1;
  tl.tween(wallRed, 1, { at: through, dur: 0.2, ease: ease.enter });
  tl.tween(wallRed, 0.35, { at: through + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(wallTag, 1, { at: voice.on(0, 'wall'), dur: 0.5, ease: ease.enter });

  // line 1: the plan
  const samples = voice.on(1, 'samples');
  tl.tween(peel, 1, { at: samples, dur: 1.2, ease: ease.move });
  const outl = tl.channel('outl', 0);
  const planTag = tl.channel('planTag', 0);
  tl.tween(outl, 1, { at: voice.on(1, 'fresh'), dur: 1.6, ease: ease.linear });
  tl.tween(planTag, 1, { at: voice.on(1, 'fresh'), dur: 0.5, ease: ease.enter });
  const frame = tl.channel('frame', 0);
  const solid = tl.channel('solid', 0);
  const unityTag = tl.channel('unityTag', 0);
  // "and Unity runs it": the Unity frame closes round the plan; "exits with code 0": only such a plan is kept
  tl.tween(frame, 1, { at: voice.on(1, 'Unity'), dur: 1.1, ease: ease.move });
  const exitTag = tl.channel('exitTag', 0);
  const code0 = voice.on(1, 'code');
  tl.tween(solid, 1, { at: code0, dur: 0.8, ease: ease.move });
  tl.tween(exitTag, 1, { at: code0, dur: 0.5, ease: ease.pop });
  tl.tween(planTag, 0, { at: voice.on(1, 'engine') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(unityTag, 1, { at: voice.on(1, 'engine'), dur: 0.5, ease: ease.enter });

  // line 2: pieces drop and the room lights
  const drop = tl.channel('drop', 0);
  const imports = voice.on(2, 'imports');
  tl.tween(unityTag, 0, { at: imports - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(exitTag, 0, { at: imports - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(drop, 2.05, { at: imports, dur: 2.05, ease: ease.linear });
  const importTag = tl.channel('importTag', 0);
  const placeTag = tl.channel('placeTag', 0);
  const snap = tl.channel('snap', 0);
  tl.tween(importTag, 1, { at: imports, dur: 0.4, ease: ease.enter });
  const places = voice.on(2, 'places');
  tl.tween(importTag, 0, { at: places, dur: 0.3, ease: ease.move });
  tl.tween(placeTag, 1, { at: places, dur: 0.4, ease: ease.enter });
  tl.tween(snap, 1, { at: places, dur: 0.35, ease: ease.enter });
  tl.tween(snap, 0, { at: places + 0.9, dur: 0.6, ease: ease.move });
  const lit = tl.channel('lit', 0);
  const assembles = voice.on(2, 'assembles');
  tl.tween(lit, 1, { at: assembles, dur: 1.6, ease: ease.move });
  tl.tween(outl, 0, { at: assembles, dur: 1.0, ease: ease.move });
  tl.tween(frame, 0, { at: assembles + 0.6, dur: 1.0, ease: ease.move });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: imports, dur: 0.5, ease: ease.enter });
  tl.tween(placeTag, 0, { at: voice.end(2) + 0.2, dur: 0.4, ease: ease.move });

  // line 3: screenshot + snapshot
  tl.tween(cam, { x: 500, y: 345, k: 0.8 }, { at: voice.on(3, 'captures'), dur: 0.8, ease: ease.move });
  const flash = tl.channel('flash', 0);
  const shot = voice.on(3, 'screenshot');
  tl.tween(flash, 1, { at: shot - 0.05, dur: 0.08, ease: ease.linear });
  tl.tween(flash, 0, { at: shot + 0.05, dur: 0.5, ease: ease.enter });
  const photo = tl.channel('photo', 0);
  const card = tl.channel('card', 0);
  const cord = tl.channel('cord', 0);
  tl.tween(photo, 1, { at: shot, dur: 0.8, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(3, 'snapshot'), dur: 0.6, ease: ease.pop });
  tl.tween(cord, 1, { at: voice.on(3, 'tying'), dur: 0.9, ease: ease.draw });
  const out3 = voice.end(3) + 0.25;
  tl.tween(photo, 0, { at: out3, dur: 0.6, ease: ease.move });
  tl.tween(card, 0, { at: out3, dur: 0.6, ease: ease.move });
  tl.tween(cord, 0, { at: out3, dur: 0.4, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: out3, dur: 0.9, ease: ease.move });

  // line 4: the sweep
  const scan = tl.channel('scan', 160);
  const scanOp = tl.channel('scanOp', 0);
  const words = tl.channel('words', 0);
  const wordsIn = tl.channel('wordsIn', 0);
  const engineW = voice.on(4, 'engine');
  tl.tween(words, 1, { at: engineW, dur: 0.6, ease: ease.enter });
  tl.tween(scanOp, 1, { at: engineW, dur: 0.4, ease: ease.enter });
  const hits = [voice.on(4, 'collision'), voice.on(4, 'physics'), voice.on(4, 'path'), voice.on(4, 'short')];
  // each check's name arrives on its own word, as the bar reaches it
  hits.forEach((h, i) => tl.tween(wordsIn, i + 1, { at: h - 0.05, dur: 0.35, ease: ease.enter }));
  let from = voice.on(4, 'runs');
  CHECKS.forEach((c, i) => {
    tl.tween(scan, c.x + 20, { at: from, dur: hits[i] - from, ease: ease.linear });
    from = hits[i];
  });
  tl.tween(scan, FLOOR_R + 20, { at: from, dur: 0.6, ease: ease.linear });
  tl.tween(scanOp, 0, { at: from + 0.5, dur: 0.4, ease: ease.move });
  const bbox = tl.channel('bbox', 0);
  tl.tween(bbox, 1, { at: hits[0], dur: 0.3, ease: ease.enter });
  tl.tween(bbox, 0, { at: hits[0] + 0.9, dur: 0.4, ease: ease.move });
  const hop = tl.channel('hop', 0);
  tl.tween(hop, 1, { at: hits[1], dur: 0.8, ease: ease.linear });
  const path = tl.channel('path', 0);
  tl.tween(path, 1, { at: hits[2] - 0.05, dur: 0.8, ease: ease.draw });
  const run = tl.channel('run', 0);
  tl.tween(run, 1, { at: voice.on(4, 'short'), dur: 1.5, ease: ease.linear });
  tl.tween(path, 0, { at: voice.end(4) + 0.6, dur: 0.4, ease: ease.move });

  // line 5: the faults
  tl.tween(cam, { x: 790, y: 380, k: 1.25 }, { at: voice.at(5), dur: 1.0, ease: ease.move });
  tl.tween(words, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  const booth = tl.channel('booth', BOOTH_PLAN);
  const planter = tl.channel('planter', PLANTER_PLAN);
  const fail = tl.channel('fail', 0);
  const edge = tl.channel('edge', 0);
  tl.tween(booth, BOOTH_BAD, { at: voice.on(5, 'collides') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(fail, 1, { at: voice.on(5, 'collides') + 0.4, dur: 0.3, ease: ease.enter });
  tl.tween(planter, PLANTER_BAD, { at: voice.on(5, 'slips'), dur: 0.9, ease: ease.move });
  tl.tween(edge, 1, { at: voice.on(5, 'slips') + 0.5, dur: 0.3, ease: ease.enter });

  // line 6: repair and rerun
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: voice.on(6, 'failure'), dur: 0.6, ease: ease.move });
  const arrows = tl.channel('arrows', 0);
  tl.tween(arrows, 1, { at: voice.on(6, 'repair'), dur: 0.4, ease: ease.draw });
  const faultTags = tl.channel('faultTags', 1);
  tl.tween(faultTags, 0, { at: voice.on(6, 'repair') - 0.1, dur: 0.3, ease: ease.move });
  const movedTag = tl.channel('movedTag', 0);
  const boothMove = tl.channel('boothMove', 0);
  const planterMove = tl.channel('planterMove', 0);
  tl.tween(boothMove, 1, { at: voice.on(6, 'moves'), dur: 1.0, ease: ease.move });
  tl.tween(planterMove, 1, { at: voice.on(6, 'moves') + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(movedTag, 1, { at: voice.on(6, 'moves'), dur: 0.4, ease: ease.enter });
  tl.tween(arrows, 0, { at: voice.on(6, 'moves') + 1.3, dur: 0.4, ease: ease.move });
  const rerun = voice.on(6, 'engine');
  tl.tween(dim, 0, { at: rerun - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: rerun - 0.5, dur: 0.9, ease: ease.move });
  tl.set(fail, 0, rerun);
  tl.set(edge, 0, rerun);
  tl.set(scan, 160, rerun);
  tl.tween(words, 1, { at: rerun - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(scanOp, 1, { at: rerun, dur: 0.3, ease: ease.enter });
  tl.tween(scan, FLOOR_R + 20, { at: rerun, dur: 1.9, ease: ease.linear });
  tl.tween(scanOp, 0, { at: rerun + 1.9, dur: 0.4, ease: ease.move });
  const againTag = tl.channel('againTag', 0);
  tl.tween(movedTag, 0, { at: voice.on(6, 'reruns'), dur: 0.3, ease: ease.move });
  tl.tween(againTag, 1, { at: voice.on(6, 'reruns'), dur: 0.4, ease: ease.enter });

  // line 7: the world runs
  const l7 = voice.at(7);
  tl.tween(againTag, 0, { at: l7 - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(words, 0, { at: l7 - 0.4, dur: 0.4, ease: ease.move });
  const media = tl.channel('media', 0);
  tl.tween(media, 1, { at: voice.on(7, 'accepted'), dur: 1.4, ease: ease.move });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(7, 'executable'), dur: 0.45, ease: ease.enter });
  const rib = tl.channel('rib', 0);
  tl.tween(rib, 1, { at: voice.on(7, 'failed'), dur: 0.4, ease: ease.enter });
  tl.tween(rib, 2, { at: voice.on(7, 'what#2'), dur: 0.4, ease: ease.draw });
  tl.tween(rib, 3, { at: voice.on(7, 'fixed'), dur: 0.4, ease: ease.enter });

  return {
    tl, life, cam, wordsIn, exitTag, paint, peel, fuzzy, walk, wallRed, wallTag, outl, planTag, frame, solid, unityTag, drop, importTag,
    placeTag, snap, lit, example, flash, photo, card, cord, scan, scanOp, words, bbox, hop, path, run, booth, planter,
    fail, edge, dim, arrows, faultTags, movedTag, boothMove, planterMove, againTag, media, stamp, rib,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------

/** A still copy of the finished room, for the screenshot and the photo. */
function RoomStill({ boothX, planterX, painted = false }: { boothX: number; planterX: number; painted?: boolean }) {
  return (
    <g>
      <Room id={ID} lit={1} life={0}>
        <Booth id={ID} x={boothX} />
        <Cabinet id={ID} />
        <Planter id={ID} x={planterX} />
      </Room>
      {painted &&
        STROKES.map((s, i) => (
          <line
            key={i}
            x1={s.x}
            y1={s.y}
            x2={s.x + Math.cos(s.a) * s.len}
            y2={s.y + Math.sin(s.a) * s.len}
            stroke={s.c}
            strokeWidth={s.w}
            strokeLinecap="round"
            opacity={0.09}
          />
        ))}
    </g>
  );
}

function Outline({ x, y, w, h, op, solid, glow }: { x: number; y: number; w: number; h: number; op: number; solid: number; glow: number }) {
  if (op <= 0.01) return null;
  const dash = solid >= 0.99 ? undefined : `${8 + solid * 60} ${Math.max(0.01, 7 * (1 - solid))}`;
  return (
    <g opacity={op}>
      {glow > 0.02 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={6} fill="none" stroke={BLUEPRINT} strokeWidth={8} opacity={0.35 * glow} />}
      <rect x={x} y={y} width={w} height={h} rx={3} fill={BLUEPRINT} fillOpacity={0.06} stroke={BLUEPRINT} strokeWidth={2.5} strokeDasharray={dash} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const paint = s.get(scene.paint);
  const peel = s.get(scene.peel);
  const lit = s.get(scene.lit);
  const drop = s.get(scene.drop);
  const outl = s.get(scene.outl);
  const solid = s.get(scene.solid);
  const frame = s.get(scene.frame);
  const snap = s.get(scene.snap);
  const dim = s.get(scene.dim);
  const scan = s.get(scene.scan);
  const scanOp = s.get(scene.scanOp);
  const words = s.get(scene.words);
  const wordsIn = s.get(scene.wordsIn);
  const fail = s.get(scene.fail);
  const edge = s.get(scene.edge);
  const boothMove = s.get(scene.boothMove);
  const planterMove = s.get(scene.planterMove);
  const media = s.get(scene.media);
  const rib = s.get(scene.rib);

  // piece arrival: canopy, pillar, pole, booth, cabinet, planter
  const arrive = (i: number) => clamp((drop - 0.3 * i) / 0.55);
  const fallDy = (i: number) => -dropOffset(arrive(i)) * 560;
  const pieceOp = (i: number) => clamp(arrive(i) * 4);

  // where the booth and planter are
  const boothBase = s.get(scene.booth);
  const boothX = boothMove > 0 ? lerp(BOOTH_BAD, BOOTH_FIXED, boothMove) : boothBase;
  const boothLift = -Math.sin(Math.PI * boothMove) * 46;
  const planterBase = s.get(scene.planter);
  const planterX = planterMove > 0 ? lerp(PLANTER_BAD, PLANTER_FIXED, planterMove) : planterBase;
  const planterLift = -Math.sin(Math.PI * planterMove) * 40;
  const hopU = s.get(scene.hop);
  const hopDy = hopU > 0 && hopU < 1 ? -Math.sin(Math.PI * hopU) * 44 * (hopU < 0.5 ? 1 : 1) : 0;

  const overlap = Math.max(0, boothX + BOOTH_W - CAB_X);
  const overhang = Math.max(0, planterX + PLANTER_W - FLOOR_R);
  const collide = fail * clamp(overlap / 12);
  const offEdge = edge * clamp(overhang / 8);

  // check lights follow the scan bar; a caught fault overrides the collision light
  const checkState = (i: number) => {
    const passed = clamp((scan - CHECKS[i].x) / 30);
    if (i === 0 && fail > 0) return lerp(passed, -1, fail);
    return passed;
  };

  const painted = paint * (1 - peel);
  const peelX = lerp(150, 1135, smooth(peel));
  const runU = s.get(scene.run);
  const pathU = s.get(scene.path);
  const bbox = s.get(scene.bbox);

  // the photo that lifts off in line 7 (stage coords: from the room to the top-left corner)
  const mk = lerp(1, 0.16, media);
  const mx = lerp(0, 66 - (FLOOR_L - 24) * 0.16, media);
  const my = lerp(0, 44 - (WALL_Y - 24) * 0.16, media);

  const solidDim = 1 - 0.55 * dim;

  return (
    <g>
      <RoomDefs id={ID} />
      <defs>
        <clipPath id={`${ID}-peel`}>
          <rect x={peelX} y={60} width={1200} height={520} />
        </clipPath>
        <linearGradient id={`${ID}-scan`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={AMBER} stopOpacity="0" />
          <stop offset="0.8" stopColor={AMBER} stopOpacity="0.32" />
          <stop offset="1" stopColor={AMBER_LIT} stopOpacity="0.9" />
        </linearGradient>
      </defs>

      <Camera {...s.get(scene.cam)}>
        {/* the real room, built from the plan */}
        <Room id={ID} lit={lit} canopy={arrive(0)} pillar={arrive(1)} pole={arrive(2)} fall={560} life={life} dim={dim}>
          <g opacity={solidDim}>
            <Cabinet id={ID} y={FLOOR_Y + fallDy(4)} opacity={pieceOp(4)} glow={collide} />
          </g>
          <g transform={`translate(0,${fallDy(3) + boothLift})`}>
            <Booth id={ID} x={boothX} opacity={pieceOp(3)} glow={collide} />
          </g>
          <g transform={`translate(0,${fallDy(5) + planterLift + hopDy})`}>
            <Planter id={ID} x={planterX} opacity={pieceOp(5)} glow={offEdge} />
          </g>
          {/* the clash, bright where the booth and cabinet overlap */}
          {collide > 0.02 && (
            <rect x={CAB_X} y={FLOOR_Y - CAB_H} width={overlap} height={CAB_H} fill={FAIL} opacity={0.75 * collide} />
          )}
        </Room>

        {/* blueprint outlines of the plan */}
        {(() => {
          const boxes = [
            { x: CANOPY.x, y: CANOPY.y, w: CANOPY.w, h: CANOPY.h },
            { x: PILLAR.x, y: CANOPY.y + CANOPY.h, w: PILLAR.w, h: FLOOR_Y - CANOPY.y - CANOPY.h },
            { x: POLE.x, y: CANOPY.y + CANOPY.h, w: POLE.w, h: FLOOR_Y - CANOPY.y - CANOPY.h },
            { x: BOOTH_PLAN, y: FLOOR_Y - BOOTH_H, w: BOOTH_W, h: BOOTH_H },
            { x: CAB_X, y: FLOOR_Y - CAB_H, w: CAB_W, h: CAB_H },
            { x: PLANTER_PLAN, y: FLOOR_Y - PLANTER_H, w: PLANTER_W, h: PLANTER_H },
          ];
          return boxes.map((b, i) => <Outline key={i} {...b} op={stag(outl, i, 6, 3) * (peel > 0.5 ? 1 : 0)} solid={solid} glow={snap} />);
        })()}

        {/* the Unity frame closing round the room */}
        {frame > 0.01 && (() => {
          const k = lerp(1.25, 1, frame);
          return (
            <g transform={`translate(640,312) scale(${k}) translate(-640,-312)`} opacity={frame}>
              <rect x={150} y={100} width={980} height={424} rx={18} fill="none" stroke={PASS} strokeWidth={4} />
              <rect x={150} y={100} width={980} height={424} rx={18} fill="none" stroke={PASS} strokeWidth={14} opacity={0.15} />
            </g>
          );
        })()}

        {/* line 4 demos */}
        {bbox > 0.02 && (
          <g opacity={bbox} fill="none" stroke={AMBER} strokeWidth={3} strokeDasharray="6 5">
            <rect x={boothX - 5} y={FLOOR_Y - BOOTH_H - 5} width={BOOTH_W + 10} height={BOOTH_H + 5} />
            <rect x={CAB_X - 5} y={FLOOR_Y - CAB_H - 11} width={CAB_W + 10} height={CAB_H + 11} />
          </g>
        )}
        {pathU > 0.01 && (
          <g>
            <path
              d={`M${FLOOR_L + 20},${FLOOR_Y - 6} L${lerp(FLOOR_L + 20, FLOOR_R - 20, pathU)},${FLOOR_Y - 6}`}
              stroke={AMBER}
              strokeWidth={6}
              strokeDasharray="2 14"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx={lerp(FLOOR_L + 20, FLOOR_R - 20, pathU)} cy={FLOOR_Y - 6} r={8} fill={AMBER_LIT} opacity={pathU < 1 ? 1 : 0} />
          </g>
        )}
        <Walker x={lerp(660, 800, runU)} y={FLOOR_Y - 2} phase={runU * 22} color={AMBER_LIT} opacity={runU > 0 && runU < 1 ? clamp(runU * 8) * clamp((1 - runU) * 8) : 0} scale={0.9} />

        {/* the engine scan bar */}
        {scanOp > 0.01 && (
          <g opacity={scanOp}>
            <rect x={scan - 120} y={WALL_Y - 4} width={120} height={FLOOR_Y - WALL_Y + 38} fill={`url(#${ID}-scan)`} />
            <rect x={scan - 2} y={WALL_Y - 10} width={5} height={FLOOR_Y - WALL_Y + 50} rx={2} fill={AMBER_LIT} />
          </g>
        )}

        <Txt x={FLOOR_R} y={556} size={26} color={DIM} anchor="end" weight={500} opacity={s.get(scene.example) * (1 - media)}>an example scene</Txt>
        {/* labels inside the camera */}
        <Txt x={lerp(CAB_X, boothX + BOOTH_W, 0.5)} y={FLOOR_Y - BOOTH_H - 26} size={32} color={FAIL} weight={700} opacity={collide * s.get(scene.faultTags)}>collision</Txt>
        <Txt x={FLOOR_R - 20} y={FLOOR_Y - 116} size={32} color={FAIL} weight={700} opacity={offEdge * s.get(scene.faultTags)}>off the edge</Txt>
        {/* repair arrows */}
        {s.get(scene.arrows) > 0.01 && (
          <g opacity={s.get(scene.arrows)} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round">
            <path d={`M${BOOTH_BAD + 38},${FLOOR_Y - BOOTH_H - 16} Q ${(BOOTH_BAD + BOOTH_FIXED) / 2 + 38},${FLOOR_Y - BOOTH_H - 80} ${BOOTH_FIXED + 38},${FLOOR_Y - BOOTH_H - 16}`} />
            <path d={`M${BOOTH_FIXED + 50},${FLOOR_Y - BOOTH_H - 28} L${BOOTH_FIXED + 38},${FLOOR_Y - BOOTH_H - 14} L${BOOTH_FIXED + 26},${FLOOR_Y - BOOTH_H - 30}`} />
            <path d={`M${PLANTER_BAD + 58},${FLOOR_Y - 120} Q ${(PLANTER_BAD + PLANTER_FIXED) / 2 + 58},${FLOOR_Y - 170} ${PLANTER_FIXED + 58},${FLOOR_Y - 120}`} />
            <path d={`M${PLANTER_FIXED + 70},${FLOOR_Y - 132} L${PLANTER_FIXED + 58},${FLOOR_Y - 118} L${PLANTER_FIXED + 46},${FLOOR_Y - 134}`} />
          </g>
        )}

        {/* the painted picture, peeling away */}
        {painted > 0.01 && (
          <g opacity={paint} clipPath={`url(#${ID}-peel)`}>
            <rect x={FLOOR_L - 22} y={WALL_Y - 22} width={FLOOR_R - FLOOR_L + 44} height={FLOOR_Y - WALL_Y + 80} rx={6} fill="#3b2f25" stroke="#8a6d4e" strokeWidth={6} />
            <RoomStill boothX={BOOTH_PLAN} planterX={PLANTER_PLAN} painted />
            {/* the wall you can walk through */}
            {(() => {
              const wr = s.get(scene.wallRed);
              const c = wr > 0 ? FAIL : INK;
              return (
                <g>
                  <rect x={1030} y={WALL_Y + 140} width={16} height={FLOOR_Y - WALL_Y - 140} fill={c} opacity={0.12 + 0.3 * wr} />
                  <rect x={1030} y={WALL_Y + 140} width={16} height={FLOOR_Y - WALL_Y - 140} fill="none" stroke={c} strokeWidth={3} strokeDasharray="10 7" opacity={0.6 + 0.4 * wr} />
                </g>
              );
            })()}
            <Walker x={lerp(880, 1085, s.get(scene.walk))} y={FLOOR_Y - 2} phase={s.get(scene.walk) * 26} opacity={clamp(s.get(scene.walk) * 10)} scale={1.4} />
          </g>
        )}
        {peel > 0.01 && peel < 0.99 && (
          <path d={`M${peelX},${WALL_Y - 22} l${44 * (1 - peel)},18 l0,${FLOOR_Y - WALL_Y + 50} l${-44 * (1 - peel)},18 Z`} fill="#d9cbb5" opacity={0.85} />
        )}
      </Camera>

      {/* ---------- overlays in stage coordinates ---------- */}
      {/* line 0: the fuzzy score */}
      {painted > 0.01 && (
        <g opacity={painted}>
          <Txt x={420} y={82} size={30} color={PASS} anchor="end" weight={700}>looks right</Txt>
          <rect x={440} y={60} width={440} height={28} rx={14} fill="#1c2436" stroke="#3a4761" strokeWidth={2} />
          <rect x={440} y={60} width={440 * s.get(scene.fuzzy)} height={28} rx={14} fill={PASS} />
          <Txt x={900} y={82} size={22} color={DIM} anchor="start" weight={500}>not a real score</Txt>
          <Txt x={890} y={WALL_Y + 118} size={28} color={FAIL} weight={700} opacity={s.get(scene.wallTag)}>a wall you can walk through</Txt>
        </g>
      )}

      {/* top labels: one slot, one phrase at a time */}
      <Txt x={640} y={80} size={34} color={BLUEPRINT} weight={700} opacity={s.get(scene.planTag)}>a fresh plan</Txt>
      <Txt x={640} y={80} size={34} color={PASS} weight={700} opacity={s.get(scene.unityTag)}>Unity can run it</Txt>
      <Chip x={1010} y={524} text="exit code 0" color={PASS} size={28} opacity={s.get(scene.exitTag)} scale={lerp(0.6, 1, clamp(s.get(scene.exitTag)))} />
      <Txt x={640} y={80} size={34} color={INK} weight={700} opacity={s.get(scene.importTag)}>imported</Txt>
      <Txt x={640} y={80} size={34} color={INK} weight={700} opacity={s.get(scene.placeTag)}>placed from the plan</Txt>

      {/* line 4..6: the four checks */}
      {words > 0.01 && (
        <g opacity={words}>
          {CHECKS.map((c, i) => {
            const st = checkState(i);
            const tx = c.x + 22;
            return (
              <g key={c.word} opacity={clamp(wordsIn - i)}>
                <CheckDot x={c.x} y={70} state={st} r={12} />
                <Txt x={tx} y={81} size={30} anchor="start" color={st < -0.3 ? FAIL : st > 0.3 ? INK : DIM} weight={700}>{c.word}</Txt>
              </g>
            );
          })}
        </g>
      )}
      <Txt x={760} y={258} size={32} color={INK} weight={700} opacity={s.get(scene.movedTag)}>moved two things</Txt>
      <Txt x={760} y={258} size={32} color={AMBER} weight={700} opacity={s.get(scene.againTag)}>same checks again</Txt>


      {/* line 3: screenshot and snapshot */}
      {(() => {
        const p = s.get(scene.photo);
        const c = s.get(scene.card);
        const cd = s.get(scene.cord);
        if (p <= 0.01 && c <= 0.01) return null;
        // photo flies from the room's centre to the top-left
        const px = lerp(640, 70, smooth(p));
        const py = lerp(330, 132, smooth(p));
        const pk = lerp(0.5, 0.28, smooth(p));
        const rows = [
          { name: 'booth', color: BOOTH, x: boothX + BOOTH_W / 2 },
          { name: 'cabinet', color: CABINET, x: CAB_X + CAB_W / 2 },
          { name: 'planter', color: PLANTER, x: planterX + PLANTER_W / 2 },
        ];
        return (
          <g>
            {p > 0.01 && (
              <g opacity={clamp(p * 2)}>
                <g transform={`translate(${px},${py}) scale(${pk}) translate(${-FLOOR_L},${-WALL_Y})`}>
                  <rect x={FLOOR_L - 24} y={WALL_Y - 24} width={FLOOR_R - FLOOR_L + 48} height={FLOOR_Y - WALL_Y + 82} rx={8} fill="#e6edf6" />
                  <RoomStill boothX={BOOTH_PLAN} planterX={PLANTER_PLAN} />
                </g>
                <Txt x={70} y={116} size={28} anchor="start" weight={700} opacity={clamp(p * 3 - 2)}>screenshot</Txt>
              </g>
            )}
            {c > 0.01 && (
              <g transform={`translate(${70},${340}) scale(${clamp(c, 0, 1.2)})`} opacity={clamp(c * 2)}>
                <rect x={0} y={0} width={268} height={156} rx={12} fill="#0f2a2c" stroke={TEAL_SOFT} strokeWidth={3} />
                <Txt x={16} y={36} size={26} anchor="start" color={TEAL_SOFT} weight={700} halo={false}>snapshot</Txt>
                {rows.map((r, i) => (
                  <g key={r.name}>
                    <rect x={16} y={54 + i * 32} width={14} height={14} rx={3} fill={r.color} />
                    <Txt x={40} y={68 + i * 32} size={20} anchor="start" mono halo={false} weight={500}>{r.name}</Txt>
                    <line x1={140} x2={252} y1={61 + i * 32} y2={61 + i * 32} stroke="#3a5a5c" strokeWidth={2} />
                    <circle cx={140 + ((r.x - FLOOR_L) / (FLOOR_R - FLOOR_L)) * 112} cy={61 + i * 32} r={5} fill={r.color} />
                  </g>
                ))}
              </g>
            )}
            {cd > 0.01 && (
              <g>
                <line x1={110} y1={252} x2={110} y2={252 + 88 * cd} stroke={AMBER_LIT} strokeWidth={5} strokeLinecap="round" />
                <circle cx={110} cy={296} r={8 * clamp(cd * 2 - 1)} fill={AMBER_LIT} />
                <Txt x={128} y={304} size={24} anchor="start" color={AMBER_LIT} weight={700} opacity={clamp(cd * 2 - 1)}>same moment</Txt>
              </g>
            )}
          </g>
        );
      })()}
      {/* the flash of the capture */}
      {s.get(scene.flash) > 0.01 && <rect x={0} y={0} width={1280} height={720} fill="#ffffff" opacity={0.35 * s.get(scene.flash)} />}

      {/* line 7: the screenshot lifts off as mere media */}
      {media > 0.01 && (
        <g>
          <g transform={`translate(${mx},${my}) scale(${mk})`} opacity={clamp(media * 3)}>
            <rect x={FLOOR_L - 24} y={WALL_Y - 24} width={FLOOR_R - FLOOR_L + 48} height={FLOOR_Y - WALL_Y + 82} rx={8} fill="#e6edf6" />
            <RoomStill boothX={BOOTH_FIXED} planterX={PLANTER_FIXED} />
          </g>
          <Txt x={236} y={88} size={24} anchor="start" color={DIM} weight={600} opacity={clamp(media * 3 - 2)}>just media</Txt>
        </g>
      )}
      <Stamp x={770} y={250} text="THIS WORLD RUNS" color={PASS} press={s.get(scene.stamp)} size={50} />
      {/* the trace ribbon */}
      {rib > 0.01 && (
        <g>
          <CheckDot x={550} y={80} state={-clamp(rib)} r={14} />
          <Txt x={530} y={91} size={30} anchor="end" color={FAIL} weight={700} opacity={clamp(rib)}>failed</Txt>
          {rib > 1 && (
            <g opacity={clamp(rib - 1) > 0 ? 1 : 0}>
              <line x1={576} y1={80} x2={576 + 300 * clamp(rib - 1)} y2={80} stroke={INK} strokeWidth={4} />
              {rib > 1.95 && <path d="M866,70 L882,80 L866,90" stroke={INK} strokeWidth={4} fill="none" />}
              <Txt x={726} y={66} size={28} color={INK} weight={700} opacity={clamp((rib - 1) * 2)}>moved</Txt>
            </g>
          )}
          {rib > 2 && (
            <g>
              <CheckDot x={908} y={80} state={clamp(rib - 2)} r={14} />
              <Txt x={932} y={91} size={30} anchor="start" color={PASS} weight={700} opacity={clamp(rib - 2)}>passed</Txt>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

// The Tilted Room, chapter 3: grading the visible half of the student's map against an upright teacher does most of the work.
import { interpolateRgb } from 'd3';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  BLOCKS,
  Blocks,
  DIM,
  FONT,
  FeatureStrip,
  INK,
  Label,
  MAPC,
  PatchGrid,
  RoomMap,
  STUD,
  ScoreBar,
  TEACH,
  TILT,
  Thread,
  WIN_RING,
  apply,
  clamp,
  isHidden,
  lerp,
  mapDir,
  mapPin,
  mapXY,
  pathOf,
  patchXY,
  qAxis,
  qIdent,
  qMat,
  qMul,
  quatInterp,
  transpose,
} from './cast';
import type { P2, Quat } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);

const SMAP = { cx: 330, cy: 340, w: 560 };
const TMAP = { cx: 770, cy: 150, w: 300 };
// line 7: two equal panels, the spin on the left and the tilt on the right
const SPIN = { cx: 350, cy: 222, w: 440 };
const TILTP = { cx: 930, cy: 222, w: 440 };
const GAIN = { y: 392, h: 28, per: 12.5 };
// the ladder: four short bars on one fixed 0–100 scale
const LAD = { base: 540, per: 2.4, xs: [810, 935, 1060, 1185], w: 30 };
const yOf = (v: number) => LAD.base - v * LAD.per;
const UNTOUCHED = 28.88; // chapter one's untouched model
const TILTM = qMat(TILT);
const INV = transpose(TILTM);
const YAW_DEG = 215; // line 7: the spin carries the window right, over the wrap-around seam, and back in from the left, intact
const teachEdge = interpolateRgb(MAPC, TEACH);
const studEdge = interpolateRgb(MAPC, STUD);
const HID_DASH = '9 7';

// grading threads: from the student's patches to the same direction on the teacher's map
const hiddenSrc: [number, number][] = [BLOCKS[0], BLOCKS[3]].map(([c, r, w, h]) => [c + w / 2 - 0.5, r + h / 2 - 0.5]);
const visibleSrc: [number, number][] = [
  [7, 0],
  [10, 5.5],
];
const WIN_PATCH: [number, number] = [7, 0];

function teacherSpot(c: number, r: number, teacherRot: number[], map = TMAP, smap = SMAP): P2 {
  const p = patchXY(c, r, smap.cx, smap.cy, smap.w);
  const d = apply(INV, mapDir(p[0], p[1], smap.cx, smap.cy, smap.w));
  return mapPin(teacherRot, map.cx, map.cy, map.w, d);
}

// the block whose contents are guessed from around it (line 0)
const GUESS_BLOCK = BLOCKS[2];
const guessAt: P2 = patchXY(GUESS_BLOCK[0] + 1.5, GUESS_BLOCK[1] + 1.5, SMAP.cx, SMAP.cy, SMAP.w);
const guessFrom: P2[] = [
  [3, 5],
  [10, 5.5],
  [7, 2],
  [9, 3],
].map(([c, r]) => patchXY(c, r, SMAP.cx, SMAP.cy, SMAP.w));

// features (made-up values: lengths mean nothing)
const STUD_F = [0.3, 0.85, 0.42, 0.18, 0.74, 0.95, 0.25, 0.6];
const TEACH_F = [0.88, 0.35, 0.7, 0.62, 0.22, 0.5, 0.82, 0.4];
const STRIP_Y = 300;
const ROW = 22;

// the four rungs of the ladder: score, printed value, name, colour
const RUNGS = [
  { v: 33.04, n: '33', name: 'baseline', color: '#9aa6b6' },
  { v: 42.03, n: '42', name: 'hidden half', color: TEACH },
  { v: 46.1, n: '46', name: 'visible half', color: AMBER },
  { v: 46.69, n: '47', name: 'both halves', color: INK },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const phase = tl.channel('phase', 0);
  tl.tween(phase, D / 4.2, { at: 0, dur: D, ease: ease.linear });
  const intro = tl.channel('intro', 0);
  tl.tween(intro, 1, { at: 0, dur: 0.8, ease: ease.enter });

  // line 0: guessing the hidden half from the context around it
  const hidGlow = tl.channel('hidGlow', 0);
  tl.tween(hidGlow, 1, { at: voice.on(0, 'hidden'), dur: 0.5, ease: ease.enter });
  tl.tween(hidGlow, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  const qmark = tl.channel('qmark', 0);
  tl.tween(qmark, 1, { at: voice.on(0, 'behind'), dur: 0.5, ease: ease.pop });
  const ctx = tl.channel('ctx', 0);
  tl.tween(ctx, 1, { at: voice.on(0, 'filling'), dur: 1.1, ease: ease.draw });
  tl.tween(qmark, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  tl.tween(ctx, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });

  // line 1: a visible, smeared patch; two different descriptions
  const look = tl.channel('look', 0);
  tl.tween(look, 1, { at: voice.on(1, 'patch'), dur: 0.5, ease: ease.pop });
  const sStrip = tl.channel('sStrip', 0);
  tl.tween(sStrip, 1, { at: voice.on(1, 'describes'), dur: 0.9, ease: ease.enter });
  const tThread = tl.channel('tThread', 0);
  tl.tween(tThread, 1, { at: voice.on(1, 'teacher'), dur: 1.0, ease: ease.draw });
  const tStrip = tl.channel('tStrip', 0);
  tl.tween(tStrip, 1, { at: voice.on(1, 'describes#2'), dur: 0.9, ease: ease.enter });

  // line 2: feature drift, pushed away
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: voice.on(2, 'feature drift'), dur: 0.5, ease: ease.enter });
  const push = tl.channel('push', 0);
  tl.tween(push, 1, { at: voice.on(2, 'push'), dur: 1.1, ease: ease.move });

  // line 3: each half gets a tilted or an upright teacher; with both tilted (the baseline), 33, a new run, not chapter one's 29
  const stripsOut = tl.channel('stripsOut', 0);
  tl.tween(stripsOut, 1, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  const toggle = tl.channel('toggle', 0);
  tl.tween(toggle, 1, { at: voice.on(3, 'each half'), dur: 1.0, ease: ease.linear });
  const barIn = tl.channel('barIn', 0);
  tl.tween(barIn, 1, { at: voice.on(3, 'both tilted'), dur: 0.6, ease: ease.enter });
  const teachRot = tl.channel<Quat>('teachRot', qIdent, quatInterp);
  const baseLabel = tl.channel('baseLabel', 0);
  tl.tween(teachRot, TILT, { at: voice.on(3, 'both tilted'), dur: 1.0, ease: ease.enter });
  tl.tween(baseLabel, 1, { at: voice.on(3, 'both tilted'), dur: 0.5, ease: ease.enter });
  // each rung rises (0 → 1) and its number appears (nX) on its own beat
  const rBase = tl.channel('rBase', 0);
  tl.tween(rBase, 1, { at: voice.on(3, '33'), dur: 0.6, ease: ease.move });
  const nBase = tl.channel('nBase', 0);
  tl.tween(nBase, 1, { at: voice.on(3, '33'), dur: 0.4, ease: ease.enter });
  const untouched = tl.channel('untouched', 0);
  tl.tween(untouched, 1, { at: voice.on(3, 'new run'), dur: 0.6, ease: ease.enter });
  tl.tween(untouched, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter }); // its point is made; line 6 needs the room

  // line 4: grade only the hidden half against the upright teacher
  const hidThreads = tl.channel('hidThreads', 0);
  tl.tween(hidThreads, 1, { at: voice.on(4, 'hidden'), dur: 1.0, ease: ease.draw });
  const key = tl.channel('key', 0);
  tl.tween(key, 1, { at: voice.on(4, 'visible'), dur: 0.5, ease: ease.enter });
  tl.tween(teachRot, qIdent, { at: voice.on(4, 'upright'), dur: 1.0, ease: ease.move });
  tl.tween(baseLabel, 0, { at: voice.on(4, 'upright'), dur: 0.5, ease: ease.enter });
  // each of the three new rungs: its name and its climb start on the words that name it
  const rHid = tl.channel('rHid', 0); // the hidden-half rung rises unnumbered, from "hidden half" to "climbs"
  const tHid = voice.on(4, 'hidden half');
  tl.tween(rHid, 1, { at: tHid, dur: voice.after(4, 'climbs') - tHid, ease: ease.move });
  const nameHid = tl.channel('nameHid', 0);
  tl.tween(nameHid, 1, { at: tHid, dur: 0.4, ease: ease.enter });

  // line 5: grade only the visible half: 46, against 42
  tl.tween(hidThreads, 0, { at: voice.on(5, 'other way'), dur: 0.5, ease: ease.enter });
  const visThreads = tl.channel('visThreads', 0);
  tl.tween(visThreads, 1, { at: voice.on(5, 'visible'), dur: 1.0, ease: ease.draw });
  const rVis = tl.channel('rVis', 0); // climbs from "visible half" and tops out on "46"
  const tVis = voice.on(5, 'visible half');
  tl.tween(rVis, 1, { at: tVis, dur: voice.on(5, '46') - tVis, ease: ease.move });
  const nameVis = tl.channel('nameVis', 0);
  tl.tween(nameVis, 1, { at: tVis, dur: 0.4, ease: ease.enter });
  const nVis = tl.channel('nVis', 0);
  tl.tween(nVis, 1, { at: voice.on(5, '46'), dur: 0.3, ease: ease.enter });
  const nHid = tl.channel('nHid', 0);
  tl.tween(nHid, 1, { at: voice.on(5, '42'), dur: 0.3, ease: ease.enter });

  // line 6: both halves: 47; the hidden half adds only about 0.6 points
  tl.tween(hidThreads, 1, { at: voice.on(6, 'both'), dur: 0.9, ease: ease.draw });
  const rBoth = tl.channel('rBoth', 0); // climbs from "both halves" and tops out on "47"
  const tBoth = voice.on(6, 'both halves');
  tl.tween(rBoth, 1, { at: tBoth, dur: voice.on(6, '47') - tBoth, ease: ease.move });
  const nameBoth = tl.channel('nameBoth', 0);
  tl.tween(nameBoth, 1, { at: tBoth, dur: 0.4, ease: ease.enter });
  const nBoth = tl.channel('nBoth', 0);
  tl.tween(nBoth, 1, { at: voice.on(6, '47'), dur: 0.3, ease: ease.enter });
  // the half-point step is under 2 px at this scale: a lens over the bar tops shows it ×30, beside the +4 at true scale
  const plus4 = tl.channel('plus4', 0);
  tl.tween(plus4, 1, { at: voice.on(6, 'visible'), dur: 0.5, ease: ease.enter });
  const lens = tl.channel('lens', 0);
  tl.tween(lens, 1, { at: voice.on(6, 'adds'), dur: 0.5, ease: ease.enter });
  const half = tl.channel('half', 0);
  tl.tween(half, 1, { at: voice.on(6, '0.6'), dur: 0.5, ease: ease.enter });
  const axisNums = tl.channel('axisNums', 1); // the 0 and 100 make room for the lens (the tracks still show the scale)
  tl.tween(axisNums, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  // the map names, the legend and "average of 3 runs" step back for line 6, so the lens has a quiet stage
  const quiet = tl.channel('quiet', 0);
  tl.tween(quiet, 1, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(quiet, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  const titleX = tl.channel('titleX', 1110); // the chart title moves left, out of the lens's way
  tl.tween(titleX, 880, { at: voice.at(6), dur: 0.7, ease: ease.move });

  // line 7: spin against tilt, each with its gain
  const L7 = voice.at(7);
  tl.tween(hidThreads, 0, { at: L7, dur: 0.5, ease: ease.enter });
  tl.tween(visThreads, 0, { at: L7, dur: 0.5, ease: ease.enter });
  const clearMarks = tl.channel('clearMarks', 0); // the whole ladder leaves for good
  tl.tween(clearMarks, 1, { at: L7, dur: 0.5, ease: ease.enter });
  const kinds = tl.channel('kinds', 0); // 0 = grading layout, 1 = two panels
  tl.tween(kinds, 1, { at: L7, dur: 1.1, ease: ease.move });
  const studRot = tl.channel<Quat>('studRot', TILT, quatInterp);
  tl.tween(studRot, qIdent, { at: L7, dur: 1.1, ease: ease.move });
  const target = tl.channel('target', 0); // the upright target, its frame lit
  tl.tween(target, 1, { at: voice.on(7, 'target'), dur: 0.4, ease: ease.enter });
  tl.tween(target, 0, { at: voice.on(7, 'quarter-turn'), dur: 0.6, ease: ease.enter });
  const outlines = tl.channel('outlines', 0); // each map's starting place, dashed, and its gain bar at zero
  tl.tween(outlines, 1, { at: L7 + 0.6, dur: 0.5, ease: ease.enter });
  const spinName = tl.channel('spinName', 0);
  tl.tween(spinName, 1, { at: voice.on(7, 'sideways spin'), dur: 0.5, ease: ease.enter });
  const tiltName = tl.channel('tiltName', 0);
  tl.tween(tiltName, 1, { at: voice.on(7, 'quarter-turn tilt'), dur: 0.5, ease: ease.enter });
  // the spin: the whole map turns right from "sideways spin"; the window reaches the wrap-around edge, crosses it on
  // "seam" (lit as a bright line on both edges) and comes back in from the left, intact
  const yaw = tl.channel('yaw', 0);
  tl.tween(yaw, YAW_DEG, { at: voice.on(7, 'sideways spin'), dur: 4.2, ease: ease.move });
  const seam = tl.channel('seam', 0);
  tl.tween(seam, 1, { at: voice.on(7, 'seam') - 0.1, dur: 0.4, ease: ease.enter }); // and stays lit through "wraps"
  const spinGain = tl.channel('spinGain', 0);
  tl.tween(spinGain, 1, { at: voice.on(7, 'helps little'), dur: 0.8, ease: ease.move });
  const tiltGain = tl.channel('tiltGain', 0);
  tl.tween(tiltGain, 1, { at: voice.on(7, 'far more'), dur: 1.4, ease: ease.move });
  // the tilt: on "quarter-turn tilt" the room turns; the window warps up into the top strip by "polar strips"
  const tQ = voice.on(7, 'quarter-turn');
  tl.tween(teachRot, TILT, { at: tQ, dur: voice.on(7, 'polar') + 0.3 - tQ, ease: ease.move });

  // line 8: back to the student; the visible half glows brightest; the bar with only "both halves 47"
  const L8 = voice.at(8) + 0.4;
  tl.tween(kinds, 0, { at: L8, dur: 1.1, ease: ease.move });
  tl.tween(studRot, TILT, { at: L8, dur: 1.1, ease: ease.move });
  tl.tween(yaw, 360, { at: L8, dur: 1.1, ease: ease.move }); // on round to a full turn: the room as it began
  tl.tween(teachRot, qIdent, { at: L8, dur: 1.1, ease: ease.move });
  const visGlow = tl.channel('visGlow', 0);
  tl.tween(visGlow, 1, { at: voice.on(8, 'half the student'), dur: 0.8, ease: ease.enter });
  const thick = tl.channel('thick', 0);
  tl.tween(thick, 1, { at: voice.on(8, 'upright teacher'), dur: 1.2, ease: ease.draw });

  return {
    tl, phase, intro, hidGlow, qmark, ctx, look, sStrip, tThread, tStrip, drift, push, stripsOut, toggle, barIn, teachRot, baseLabel, rBase, nBase, untouched,
    hidThreads, key, visThreads, rHid, nameHid, rVis, nameVis, nVis, nHid, rBoth, nameBoth, nBoth, plus4, lens, half, axisNums, quiet, titleX, target, clearMarks, kinds, studRot, outlines, spinName, tiltName, yaw, seam, spinGain, tiltGain, visGlow, thick,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const phase = s.get(scene.phase);
  const kinds = s.get(scene.kinds);
  const teachRot = qMat(s.get(scene.teachRot));
  const studRot = qMat(qMul(qAxis([0, 0, 1], s.get(scene.yaw)), s.get(scene.studRot)));
  const toggle = s.get(scene.toggle);
  const hidGlowBase = s.get(scene.hidGlow);
  const tog = toggle > 0 && toggle < 1 ? Math.sin(toggle * Math.PI * 4) : 0;
  const hidGlow = Math.max(hidGlowBase, tog > 0 ? tog : 0);
  const visGlow = Math.max(s.get(scene.visGlow), tog < 0 ? -tog : 0);

  // the student map moves to the spin panel and back; the teacher map to the tilt panel and back
  const sm = { cx: lerp(SMAP.cx, SPIN.cx, kinds), cy: lerp(SMAP.cy, SPIN.cy, kinds), w: lerp(SMAP.w, SPIN.w, kinds) };
  const tm = { cx: lerp(TMAP.cx, TILTP.cx, kinds), cy: lerp(TMAP.cy, TILTP.cy, kinds), w: lerp(TMAP.w, TILTP.w, kinds) };
  const grading = 1 - clamp(kinds * 2);
  const blocksP = 1 - clamp(kinds * 1.6);
  const panels = clamp(kinds * 2 - 1);

  const look = s.get(scene.look);
  const sStrip = s.get(scene.sStrip);
  const tStrip = s.get(scene.tStrip);
  const tThread = s.get(scene.tThread);
  const drift = s.get(scene.drift);
  const push = s.get(scene.push);
  const stripsOut = s.get(scene.stripsOut);
  const hidThreads = s.get(scene.hidThreads);
  const visThreads = s.get(scene.visThreads);
  const thick = s.get(scene.thick);
  const barIn = s.get(scene.barIn) * grading;
  const clearMarks = s.get(scene.clearMarks);
  const quiet = 1 - s.get(scene.quiet);
  const keyO = s.get(scene.key) * grading * quiet;

  const winS: P2 = patchXY(WIN_PATCH[0], WIN_PATCH[1], SMAP.cx, SMAP.cy, SMAP.w);
  const winT: P2 = mapPin(teachRot, TMAP.cx, TMAP.cy, TMAP.w);

  // strips: coral column on the right slides onto the teal column on "push"
  const coralX = lerp(875, 680, push);
  const coralV = STUD_F.map((v, i) => lerp(v, TEACH_F[i], push));
  const stripO = 1 - stripsOut;
  const gapO = drift * (1 - push);

  const old = 1 - clearMarks; // marks that leave for good at line 7

  return (
    <g opacity={s.get(scene.intro)}>
      {/* the teacher map */}
      <RoomMap id="tilted-room-3-teach" cx={tm.cx} cy={tm.cy} w={tm.w} room={teachRot} breath={phase} edge={teachEdge(Math.max(grading, s.get(scene.target)))} edgeWidth={lerp(2, 3, Math.max(grading, s.get(scene.target)))} />
      <Label x={TMAP.cx} y={TMAP.cy - TMAP.w / 4 - 18} size={30} color={TEACH} opacity={grading * quiet}>
        teacher
      </Label>

      {/* the student map */}
      <RoomMap id="tilted-room-3-stud" cx={sm.cx} cy={sm.cy} w={sm.w} room={studRot} breath={phase} edge={studEdge(grading)} edgeWidth={lerp(2, 3, grading)}>
        <PatchGrid cx={sm.cx} cy={sm.cy} w={sm.w} opacity={0.55 * blocksP} />
        {visGlow > 0 && blocksP > 0 && <VisibleGlow o={visGlow * blocksP} m={sm} />}
        <Blocks cx={sm.cx} cy={sm.cy} w={sm.w} p={blocksP} glow={hidGlow} edge={hidThreads > 0.5 || visGlow > 0.5 ? TEACH : STUD} />
      </RoomMap>
      <Label x={SMAP.cx} y={SMAP.cy - SMAP.w / 4 - 22} size={30} color={STUD} opacity={grading * quiet}>
        student
      </Label>

      {/* the two halves, named under the student map */}
      {keyO > 0.001 && <HalvesKey x={SMAP.cx - SMAP.w / 2 + 6} y={SMAP.cy + SMAP.w / 4 + 40} o={keyO} />}

      {/* line 0: context arrows into one block, and a question mark */}
      {s.get(scene.ctx) > 0 && guessFrom.map((p, i) => <Arrow key={i} from={p} to={guessAt} bend={i % 2 ? 40 : -40} progress={s.get(scene.ctx)} />)}
      {s.get(scene.qmark) > 0 && (
        <Label x={guessAt[0]} y={guessAt[1] + 20} size={60} weight={700} color={INK} opacity={s.get(scene.qmark) * (0.75 + 0.25 * Math.sin(phase * Math.PI * 2 * 3))}>
          ?
        </Label>
      )}

      {/* lines 1–2: one visible, smeared patch and its two descriptions */}
      {look > 0 && stripO > 0 && (
        <g opacity={look * stripO}>
          <rect x={winS[0] - SMAP.w / 32 - 2} y={winS[1] - SMAP.w / 32 - 2} width={SMAP.w / 16 + 4} height={SMAP.w / 16 + 4} rx={4} fill="none" stroke={INK} strokeWidth={3} />
        </g>
      )}
      {stripO > 0 && sStrip > 0 && (
        <g opacity={stripO}>
          <Thread from={winS} to={[coralX + 6, STRIP_Y - 14]} bend={-50} progress={sStrip} color={STUD} width={2} opacity={0.8} />
          <FeatureStrip x={coralX} y={STRIP_Y} values={coralV} dir={1} color={STUD} rowH={ROW} maxLen={120} grow={sStrip} opacity={lerp(1, 0.9, push)} />
        </g>
      )}
      {stripO > 0 && tThread > 0 && <Thread from={winS} to={winT} bend={-70} progress={tThread} width={2.4} opacity={stripO} />}
      {stripO > 0 && tStrip > 0 && (
        <g opacity={stripO}>
          <Thread from={winT} to={[686, STRIP_Y - 14]} bend={30} progress={tStrip} color={TEACH} width={2} opacity={0.8} />
          <FeatureStrip x={680} y={STRIP_Y} values={TEACH_F} dir={1} color={TEACH} rowH={ROW} maxLen={120} grow={tStrip} opacity={push > 0 ? 1 - push * 0.5 : 1} />
        </g>
      )}
      {gapO > 0 && stripO > 0 && (
        <g opacity={gapO * stripO}>
          <path d={`M812 ${STRIP_Y - 6} h10 V${STRIP_Y + ROW * 8 - 6} h-10 M822 ${STRIP_Y + ROW * 4 - 6} h22`} fill="none" stroke={INK} strokeWidth={2.5} />
          <path d={`M${coralX - 8} ${STRIP_Y - 6} h-10 V${STRIP_Y + ROW * 8 - 6} h10`} fill="none" stroke={INK} strokeWidth={2.5} />
        </g>
      )}
      <Label x={842} y={STRIP_Y + ROW * 8 + 34} size={30} opacity={drift * stripO}>
        feature drift
      </Label>

      {/* line 3: the baseline's teacher, tilted too */}
      <Label x={TMAP.cx} y={TMAP.cy + TMAP.w / 4 + 40} size={26} color={INK} weight={600} opacity={s.get(scene.baseLabel)}>
        baseline: both tilted
      </Label>

      {/* lines 4–6: grading threads to the teacher; hidden dashed teal, visible solid amber */}
      {hidThreads > 0 &&
        grading > 0 &&
        hiddenSrc.map(([c, r], i) => (
          <Thread
            key={`h${i}`}
            from={patchXY(c, r, SMAP.cx, SMAP.cy, SMAP.w)}
            to={teacherSpot(c, r, teachRot)}
            bend={-40 - i * 8}
            progress={clamp(hidThreads * 1.4 - i * 0.12)}
            color={TEACH}
            width={2.4}
            dash={HID_DASH}
            opacity={grading}
          />
        ))}
      {visThreads > 0 &&
        grading > 0 &&
        visibleSrc.map(([c, r], i) => (
          <Thread
            key={`v${i}`}
            from={patchXY(c, r, SMAP.cx, SMAP.cy, SMAP.w)}
            to={teacherSpot(c, r, teachRot)}
            bend={-40 - i * 8}
            progress={clamp(visThreads * 1.4 - i * 0.12)}
            color={AMBER}
            width={2.4}
            opacity={grading}
          />
        ))}

      {/* lines 3–6: the ladder, four short bars on one 0–100 scale */}
      {barIn * old > 0.001 && (
        <g opacity={barIn * old}>
          {/* the title sits right of the ladder's middle, clear of "baseline: both tilted" under the teacher map */}
          <Label x={s.get(scene.titleX)} y={258} size={24} weight={600}>
            match score
          </Label>
          <Label x={s.get(scene.titleX)} y={282} size={20} color={DIM} weight={500} opacity={quiet}>
            average of 3 runs
          </Label>
          <Label x={LAD.xs[0] - 30} y={yOf(100) + 7} size={20} color={DIM} weight={500} anchor="end" opacity={s.get(scene.axisNums)}>
            100
          </Label>
          <Label x={LAD.xs[0] - 30} y={LAD.base + 7} size={20} color={DIM} weight={500} anchor="end" opacity={s.get(scene.axisNums)}>
            0
          </Label>
          {RUNGS.map((r, i) => {
            const rise = s.get([scene.rBase, scene.rHid, scene.rVis, scene.rBoth][i]);
            const num = s.get([scene.nBase, scene.nHid, scene.nVis, scene.nBoth][i]);
            const named = i === 0 ? clamp(rise * 3) : s.get([scene.nameHid, scene.nameVis, scene.nameBoth][i - 1]);
            const x = LAD.xs[i];
            return (
              <g key={r.name}>
                <ScoreBar x={x} base={LAD.base} perPoint={LAD.per} value={r.v * rise} color={r.color} width={LAD.w} />
                <Label x={x} y={LAD.base + 30} size={20} weight={600} color={r.color} opacity={named}>
                  {r.name}
                </Label>
                <Label x={x} y={yOf(r.v * rise) - 14} size={36} weight={700} opacity={num}>
                  {r.n}
                </Label>
              </g>
            );
          })}
          {/* a new run: the baseline starts from its own point, not from chapter one's untouched model */}
          {s.get(scene.untouched) > 0.001 && (
            <g opacity={s.get(scene.untouched)}>
              <line x1={LAD.xs[0] - 22} x2={LAD.xs[3] + 22} y1={yOf(UNTOUCHED)} y2={yOf(UNTOUCHED)} stroke={INK} strokeOpacity={0.75} strokeWidth={2} strokeDasharray="7 6" />
              <Label x={LAD.xs[0] - 30} y={yOf(UNTOUCHED) - 4} size={20} color={DIM} weight={500} anchor="end">
                untouched
              </Label>
              <Label x={LAD.xs[0] - 30} y={yOf(UNTOUCHED) + 20} size={20} color={DIM} weight={500} anchor="end">
                model: 29
              </Label>
            </g>
          )}
          {/* hidden to visible, at true scale: a small bracket between the tops of the 42 and 46 bars */}
          {s.get(scene.plus4) > 0.001 && <TrueStep o={s.get(scene.plus4)} />}
          {/* the half-point step, ×30, in a lens over the tops of the 46 and 47 bars */}
          {s.get(scene.lens) > 0.001 && <Lens o={s.get(scene.lens)} label={s.get(scene.half)} />}
        </g>
      )}

      {/* line 7: spin against tilt, each with its gain over the baseline */}
      {panels > 0.001 && (
        <g opacity={panels}>
          <Label x={SPIN.cx} y={SPIN.cy - SPIN.w / 4 - 22} size={24} weight={600} opacity={s.get(scene.spinName)}>
            sideways spin (yaw): across the seam
          </Label>
          <Label x={TILTP.cx} y={TILTP.cy - TILTP.w / 4 - 22} size={24} weight={600} opacity={s.get(scene.tiltName)}>
            quarter-turn tilt: into the polar strips
          </Label>
          {/* the seam: the map's left and right edges are one line on the sphere */}
          {s.get(scene.seam) > 0.001 && (
            <g opacity={s.get(scene.seam)}>
              {[SPIN.cx - SPIN.w / 2, SPIN.cx + SPIN.w / 2].map((x) => (
                <g key={x}>
                  <line x1={x} x2={x} y1={SPIN.cy - SPIN.w / 4} y2={SPIN.cy + SPIN.w / 4} stroke={INK} strokeOpacity={0.25} strokeWidth={12} />
                  <line x1={x} x2={x} y1={SPIN.cy - SPIN.w / 4} y2={SPIN.cy + SPIN.w / 4} stroke={INK} strokeWidth={4} />
                </g>
              ))}
            </g>
          )}
          {/* where each window started, dashed */}
          <g opacity={s.get(scene.outlines)}>
            <path d={pathOf(WIN_RING.map((p) => mapXY(p, sm.cx, sm.cy, sm.w))) + 'Z'} fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="6 5" />
            <path d={pathOf(WIN_RING.map((p) => mapXY(p, tm.cx, tm.cy, tm.w))) + 'Z'} fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="6 5" />
          </g>
          <Gain m={SPIN} v={3.49} p={s.get(scene.spinGain)} n="+3.5" o={s.get(scene.outlines)} />
          <Gain m={TILTP} v={34.26} p={s.get(scene.tiltGain)} n="+34" o={s.get(scene.outlines)} />
        </g>
      )}

      {/* line 8: one thick thread from the visible window patch to the upright teacher */}
      {thick > 0 && <Thread from={winS} to={winT} bend={-70} progress={thick} width={5} />}
    </g>
  );
}

// the lens: ×30 the ladder's scale, centred on 46.4 points
const LENS = { cx: 1128, cy: 340, r: 54, zoom: 30, at: 46.4 };
function Lens({ o, label }: { o: number; label: number }) {
  const per = LAD.per * LENS.zoom;
  const yv = (v: number) => LENS.cy + (LENS.at - v) * per;
  const y46 = yv(RUNGS[2].v);
  const y47 = yv(RUNGS[3].v);
  const bottom = LENS.cy + LENS.r + 2;
  return (
    <g opacity={o}>
      <defs>
        <clipPath id="tilted-room-3-lens">
          <circle cx={LENS.cx} cy={LENS.cy} r={LENS.r} />
        </clipPath>
      </defs>
      <line x1={LENS.cx} x2={(LAD.xs[2] + LAD.xs[3]) / 2} y1={LENS.cy + LENS.r} y2={yOf(46.69) - 4} stroke={INK} strokeOpacity={0.6} strokeWidth={1.6} />
      <circle cx={LENS.cx} cy={LENS.cy} r={LENS.r} fill="#0b1018" />
      <g clipPath="url(#tilted-room-3-lens)">
        <rect x={LENS.cx - 38} y={y46} width={28} height={bottom - y46} rx={4} fill={AMBER} />
        <rect x={LENS.cx + 10} y={y47} width={28} height={bottom - y47} rx={4} fill={INK} />
        <line x1={LENS.cx - 42} x2={LENS.cx + 42} y1={y46} y2={y46} stroke={AMBER} strokeOpacity={0.6} strokeWidth={1.2} strokeDasharray="4 3" />
        <path d={`M${LENS.cx - 4} ${y46}h8M${LENS.cx} ${y46}V${y47}M${LENS.cx - 4} ${y47}h8`} fill="none" stroke={INK} strokeWidth={2.4} />
      </g>
      <circle cx={LENS.cx} cy={LENS.cy} r={LENS.r} fill="none" stroke={INK} strokeWidth={3} />
      <circle cx={LENS.cx} cy={LENS.cy} r={LENS.r + 5} fill="none" stroke={INK} strokeOpacity={0.15} strokeWidth={6} />
      <Label x={LENS.cx} y={LENS.cy - LENS.r - 52} size={20} weight={600} color={DIM}>
        magnified 30 times
      </Label>
      <Label x={LENS.cx} y={LENS.cy - LENS.r - 16} size={24} weight={700} opacity={label}>
        +0.59 points (±0.38)
      </Label>
    </g>
  );
}

/** The hidden-to-visible step at the ladder's own scale. */
function TrueStep({ o }: { o: number }) {
  const y42 = yOf(RUNGS[1].v);
  const y46 = yOf(RUNGS[2].v);
  const x = (LAD.xs[1] + LAD.xs[2]) / 2;
  return (
    <g opacity={o}>
      <line x1={LAD.xs[1] + LAD.w / 2 + 2} x2={x + 6} y1={y42} y2={y42} stroke={TEACH} strokeWidth={1.6} strokeDasharray="4 3" />
      <line x1={x - 6} x2={LAD.xs[2] - LAD.w / 2 - 2} y1={y46} y2={y46} stroke={AMBER} strokeWidth={1.6} strokeDasharray="4 3" />
      <path d={`M${x - 6} ${y42}h12M${x} ${y42}V${y46}M${x - 6} ${y46}h12`} fill="none" stroke={INK} strokeWidth={2.4} />
      <line x1={x} x2={x} y1={y46 - 4} y2={y46 - 40} stroke={INK} strokeOpacity={0.6} strokeWidth={1.4} />
      <Label x={x - 40} y={y46 - 48} size={20} weight={600}>
        hidden to visible: +4
      </Label>
    </g>
  );
}

/** A panel's gain bar under it, from the panel's left edge, with its number and what it is. */
function Gain({ m, v, p, n, o }: { m: { cx: number; cy: number; w: number }; v: number; p: number; n: string; o: number }) {
  const x0 = m.cx - m.w / 2;
  const len = v * GAIN.per * p;
  return (
    <g opacity={o}>
      <line x1={x0} x2={x0} y1={GAIN.y - 8} y2={GAIN.y + GAIN.h + 8} stroke={MAPC} strokeOpacity={0.7} strokeWidth={2} />
      {len > 0.5 && (
        <>
          <rect x={x0 - 4} y={GAIN.y - 4} width={len + 8} height={GAIN.h + 8} rx={GAIN.h / 2 + 4} fill={TEACH} opacity={0.12} />
          <rect x={x0} y={GAIN.y} width={len} height={GAIN.h} rx={Math.min(GAIN.h / 2, len / 2)} fill={TEACH} />
        </>
      )}
      <g opacity={clamp(p * 2 - 0.4)}>
        <text x={x0} y={GAIN.y + GAIN.h + 50} fontSize={40} fontFamily={FONT} fill={INK} style={{ fontVariantNumeric: 'tabular-nums' }}>
          <tspan fontSize={40} fontWeight={700} fill={TEACH}>
            {n}
          </tspan>
          <tspan fontSize={26} fontWeight={600}>
            {' '}points over baseline
          </tspan>
        </text>
      </g>
    </g>
  );
}

/** The two halves of the student's map, named: hidden blocks (dashed teal threads) and visible patches (amber). */
function HalvesKey({ x, y, o }: { x: number; y: number; o: number }) {
  return (
    <g opacity={o}>
      <rect x={x} y={y - 22} width={30} height={30} rx={3} fill="#06090e" stroke={TEACH} strokeOpacity={0.7} strokeWidth={1.5} />
      <line x1={x + 38} x2={x + 78} y1={y - 7} y2={y - 7} stroke={TEACH} strokeWidth={2.4} strokeDasharray={HID_DASH} />
      <Label x={x + 88} y={y} size={26} weight={600} anchor="start" color={TEACH}>
        hidden
      </Label>
      <rect x={x + 220} y={y - 22} width={30} height={30} rx={3} fill={INK} fillOpacity={0.14} stroke={INK} strokeOpacity={0.4} strokeWidth={1.2} />
      <line x1={x + 258} x2={x + 298} y1={y - 7} y2={y - 7} stroke={AMBER} strokeWidth={2.4} />
      <Label x={x + 308} y={y} size={26} weight={600} anchor="start" color={AMBER}>
        visible
      </Label>
    </g>
  );
}

function Arrow({ from, to, bend, progress }: { from: P2; to: P2; bend: number; progress: number }) {
  const mx = (from[0] + to[0]) / 2;
  const my = (from[1] + to[1]) / 2;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const l = Math.hypot(dx, dy) || 1;
  const c: P2 = [mx + (-dy / l) * bend, my + (dx / l) * bend];
  const stop = 0.82;
  const pts: P2[] = [];
  const n = 30;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * stop * progress;
    const u = 1 - t;
    pts.push([u * u * from[0] + 2 * u * t * c[0] + t * t * to[0], u * u * from[1] + 2 * u * t * c[1] + t * t * to[1]]);
  }
  const a = pts[pts.length - 1];
  const b = pts[pts.length - 2];
  const ang = Math.atan2(a[1] - b[1], a[0] - b[0]);
  const h1: P2 = [a[0] - 12 * Math.cos(ang - 0.5), a[1] - 12 * Math.sin(ang - 0.5)];
  const h2: P2 = [a[0] - 12 * Math.cos(ang + 0.5), a[1] - 12 * Math.sin(ang + 0.5)];
  return (
    <g>
      <circle cx={from[0]} cy={from[1]} r={5} fill={INK} />
      <path d={pathOf(pts)} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      {progress > 0.3 && <path d={pathOf([h1, a, h2])} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

function VisibleGlow({ o, m }: { o: number; m: { cx: number; cy: number; w: number } }) {
  const cw = m.w / 16;
  const out = [];
  for (let c = 0; c < 16; c++)
    for (let r = 0; r < 8; r++) {
      if (isHidden(c, r)) continue;
      out.push(<rect key={`${c}-${r}`} x={m.cx - m.w / 2 + c * cw + 2} y={m.cy - m.w / 4 + r * cw + 2} width={cw - 4} height={cw - 4} rx={2} fill={AMBER} fillOpacity={0.18} />);
    }
  return <g opacity={o}>{out}</g>;
}

export const vizScene = () => scene;

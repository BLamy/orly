// The Tilted Room, chapter 4: after one unlabelled pass the tilted map scores nearly what the upright one does; then the limits.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  DIM,
  FONT,
  I3,
  INK,
  Label,
  MAPC,
  Pin,
  RoomBall,
  RoomMap,
  STUD,
  ScoreBar,
  TEACH,
  TILT,
  Thread,
  WIN_DIR,
  apply,
  ballXY,
  clamp,
  lerp,
  mMul,
  mapPin,
  qAxis,
  qMat,
  span,
  viewMat,
} from './cast';
import type { V3 } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);

type Box = { cx: number; cy: number; w: number };

// lines 0–3 and 9: the two maps on the left, a column of score bars on the right
const UP: Box = { cx: 255, cy: 262, w: 420 };
const TL: Box = { cx: 715, cy: 262, w: 420 };
// line 10: the closing frame
const UP9: Box = { cx: 235, cy: 262, w: 380 };
const TL9: Box = { cx: 650, cy: 262, w: 380 };
const UPF: Box = { cx: 330, cy: 372, w: 480 };
const TLF: Box = { cx: 950, cy: 372, w: 480 };
const BASE = 470;
const PER = 3.0; // one fixed 0–100 scale: 100 sits at y 170
const BX = { up: 985, tl: 1085, pol: 1185 };
const TILTM = qMat(TILT);
const PALE = '#c9d4e2';

// line 4: before and after training, two frames of the same size
const FR = { before: 400, after: 860, y: 300, s: 190 };

// lines 5–6: sixteen models, one tile each: tilted score before → after (Table 10), drawn to one 0–100 scale. No numbers
// are printed: Table 10 is a different run from chapter 3 (V-JEPA 2.1-L reads 46 here, 47 there). The last one fell.
const MODELS: { name: string; a: number; b: number }[] = [
  { name: 'V-JEPA 2.1-B', a: 25.1, b: 39.1 },
  { name: 'V-JEPA 2.1-L', a: 28.9, b: 46.1 },
  { name: 'DINOv3-B', a: 38.9, b: 46.6 },
  { name: 'DINOv3-L', a: 46.1, b: 50.1 },
  { name: 'DINOv2-B', a: 31.1, b: 42.1 },
  { name: 'DINOv2-L', a: 36.3, b: 43.8 },
  { name: 'MAE-B', a: 18.4, b: 24.6 },
  { name: 'MAE-L', a: 19.7, b: 27.7 },
  { name: 'DINO-B', a: 21.7, b: 26.2 },
  { name: 'iBOT-B', a: 23.2, b: 30.5 },
  { name: 'I-JEPA-H/14', a: 15.1, b: 28.3 },
  { name: 'DA3-Base', a: 17.5, b: 22.1 },
  { name: 'ResNeXt-101', a: 17.2, b: 23.7 },
  { name: 'VGGT-Omega 416', a: 32.7, b: 49.7 },
  { name: 'SAM 3.1', a: 38.8, b: 48.1 },
  { name: 'DA3-Large 1.1', a: 17.6, b: 16.0 },
];
const TILES = Array.from({ length: 16 }, (_, i) => ({ x: 143 + (i % 8) * 142, y: i < 8 ? 250 : 382 }));
const FOCUS = { x: 250, y: 300, s: 180 };
// Depth Anything 3 Large (DA3-Large 1.1), Table 10: before → after
const DA3 = [
  { name: 'tilted score', a: 17.55, b: 15.96, sa: '17.6', sb: '16.0', word: 'slipped' },
  { name: 'upright score', a: 31.73, b: 21.4, sa: '31.7', sb: '21.4', word: 'upright score' },
  { name: 'depth accuracy', a: 44.48, b: 26.95, sa: '44.5', sb: '27.0', word: 'depth accuracy' },
];
const CH = { x0: 560, per: 6.3, rows: [196, 300, 424] };

// line 8: the street-scene test on another model (DINOv3-L, DensePASS), before and after ten indoor passes
const ST = { base: 450, per: 5.5, xs: [760, 930, 1100] };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const phase = tl.channel('phase', 0);
  tl.tween(phase, D / 4.2, { at: 0, dur: D, ease: ease.linear });

  // the two maps
  const mapsO = tl.channel('mapsO', 0);
  tl.tween(mapsO, 1, { at: 0, dur: 0.8, ease: ease.enter });
  const up = tl.channel<Box>('up', UP);
  const tlm = tl.channel<Box>('tlm', TL);
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: 0.3, dur: 0.6, ease: ease.enter });

  // line 0: two bars; the gap closes
  const barsO = tl.channel('barsO', 0);
  tl.tween(barsO, 1, { at: 0.3, dur: 0.7, ease: ease.enter });
  const upV = tl.channel('upV', 0);
  const tlV = tl.channel('tlV', 0);
  tl.tween(upV, 43.26, { at: voice.on(0, 'model'), dur: 1.0, ease: ease.move });
  tl.tween(tlV, 28.88, { at: voice.on(0, 'model'), dur: 1.0, ease: ease.move });
  const gap = tl.channel('gap', 0);
  tl.tween(gap, 1, { at: voice.on(0, 'gap'), dur: 0.6, ease: ease.enter });
  tl.tween(upV, 48.18, { at: voice.on(0, 'nearly'), dur: 1.2, ease: ease.move });
  tl.tween(tlV, 46.69, { at: voice.on(0, 'nearly'), dur: 1.2, ease: ease.move });
  const closes = tl.channel('closes', 0);
  tl.tween(closes, 1, { at: voice.on(0, 'nearly'), dur: 0.5, ease: ease.enter });
  const n48 = tl.channel('n48', 0); // the upright bar's number
  tl.tween(n48, 1, { at: voice.on(0, 'nearly closes'), dur: 0.4, ease: ease.enter });
  tl.tween(closes, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  tl.tween(gap, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });

  // line 1: 29 → 47, both halves graded; the smear stays as it was, only the bar moved
  const n29 = tl.channel('n29', 0);
  tl.tween(n29, 1, { at: voice.on(1, '29'), dur: 0.4, ease: ease.enter });
  const n47 = tl.channel('n47', 0);
  tl.tween(n47, 1, { at: voice.on(1, '47'), dur: 0.4, ease: ease.pop });
  const bump = tl.channel('bump', 0); // the bar is what changed
  tl.tween(bump, 1, { at: voice.on(1, 'model'), dur: 0.35, ease: ease.enter });
  tl.tween(bump, 0, { at: voice.on(1, 'model') + 0.5, dur: 0.8, ease: ease.enter });

  // line 2: the top and bottom edges, 4 → 39
  const poles = tl.channel('poles', 0);
  tl.tween(poles, 1, { at: voice.on(2, 'top and bottom'), dur: 0.6, ease: ease.enter });
  const polV = tl.channel('polV', 0);
  tl.tween(polV, 3.66, { at: voice.on(2, '4'), dur: 0.5, ease: ease.move });
  const n4 = tl.channel('n4', 0);
  tl.tween(n4, 1, { at: voice.on(2, '4'), dur: 0.4, ease: ease.enter });
  tl.tween(polV, 38.65, { at: voice.on(2, '39'), dur: 0.9, ease: ease.move });
  const n39 = tl.channel('n39', 0);
  tl.tween(n39, 1, { at: voice.on(2, '39') + 0.1, dur: 0.4, ease: ease.enter });

  // line 3: one pass, 85k panoramas, under half an hour
  const L3 = voice.at(3);
  tl.tween(n29, 0, { at: L3, dur: 0.4, ease: ease.enter });
  tl.tween(n4, 0, { at: L3, dur: 0.4, ease: ease.enter });
  tl.tween(names, 0, { at: L3, dur: 0.4, ease: ease.enter });
  const belt = tl.channel('belt', 0);
  tl.tween(belt, 1, { at: L3, dur: 0.5, ease: ease.enter });
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: voice.on(3, 'one pass'), dur: voice.end(3) - voice.on(3, 'one pass') + 0.6, ease: ease.linear });
  const n85 = tl.channel('n85', 0);
  tl.tween(n85, 1, { at: voice.on(3, '85 thousand'), dur: 0.5, ease: ease.enter });
  const clock = tl.channel('clock', 0);
  tl.tween(clock, 1, { at: voice.on(3, 'single'), dur: 0.5, ease: ease.enter });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 24.6 / 60, { at: voice.on(3, 'single') + 0.3, dur: voice.after(3, 'half an hour') - voice.on(3, 'single') - 0.3, ease: ease.move });

  // line 4: nothing extra — before and after training, the same size; the teacher and predictor fall away
  // (the pass is over before the line begins, so the scene changes in the pause between them)
  const out3 = voice.end(3) + 0.15;
  tl.tween(mapsO, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(barsO, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(belt, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(poles, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(n47, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(n39, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(n48, 0, { at: out3, dur: 0.45, ease: ease.enter });
  const frames = tl.channel('frames', 0);
  tl.tween(frames, 1, { at: out3 + 0.45, dur: 0.6, ease: ease.enter });
  const fall = tl.channel('fall', 0);
  tl.tween(fall, 1, { at: voice.on(4, 'use') + 0.25, dur: 1.1, ease: ease.move });
  const sameSize = tl.channel('sameSize', 0);
  tl.tween(sameSize, 1, { at: voice.on(4, 'same size'), dur: 0.9, ease: ease.move });

  // line 5: sixteen models, fifteen raised. The frames stay until "16"; then the grid fills a tile at a time over
  // "16 different models"; on "raised" an up mark lands on each tile that rose, and the last one turns coral
  const t16 = voice.on(5, '16');
  tl.tween(frames, 0, { at: t16, dur: 0.25, ease: ease.enter });
  const tiles = tl.channel('tiles', 0);
  tl.tween(tiles, 1, { at: t16 + 0.25, dur: voice.after(5, '16 different models') - t16 - 0.25, ease: ease.linear });
  const raised = tl.channel('raised', 0);
  tl.tween(raised, 1, { at: voice.on(5, 'raised'), dur: 1.4, ease: ease.linear });
  const n15 = tl.channel('n15', 0);
  tl.tween(n15, 1, { at: voice.on(5, '15'), dur: 0.5, ease: ease.enter });

  // line 6: the one that got worse, Depth Anything 3 Large: three pairs of bars on one scale
  const worse = tl.channel('worse', 0);
  tl.tween(worse, 1, { at: voice.on(6, 'worse'), dur: 0.5, ease: ease.enter });
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: voice.on(6, 'large'), dur: 1.0, ease: ease.move });
  const daName = tl.channel('daName', 0);
  tl.tween(daName, 1, { at: voice.on(6, 'Depth Anything'), dur: 0.5, ease: ease.enter });
  const chart = tl.channel('chart', 0);
  tl.tween(chart, 1, { at: voice.on(6, 'large') + 1.05, dur: 0.6, ease: ease.enter });
  const depthNote = tl.channel('depthNote', 0); // what depth accuracy is
  tl.tween(depthNote, 1, { at: voice.on(6, 'depth accuracy'), dur: 0.5, ease: ease.enter });
  const drops = DA3.map((m, i) => {
    const c = tl.channel(`drop${i}`, 0);
    tl.tween(c, 1, { at: voice.on(6, m.word), dur: 0.9, ease: ease.move });
    return c;
  });

  // line 7: built for a camera that turns in place; walking is left for later work
  const L7 = voice.at(7);
  const out6 = tl.channel('out6', 0);
  tl.tween(out6, 1, { at: L7, dur: 0.6, ease: ease.enter });
  const ball7 = tl.channel('ball7', 0);
  tl.tween(ball7, 1, { at: L7 + 0.4, dur: 0.9, ease: ease.enter });
  const stay = tl.channel('stay', 0);
  tl.tween(stay, 1, { at: voice.on(7, 'turns in place'), dur: 0.5, ease: ease.enter });
  const walk = tl.channel('walk', 0);
  tl.tween(walk, 1, { at: voice.on(7, 'Walk'), dur: 1.4, ease: ease.move });
  const gone = tl.channel('gone', 0);
  tl.tween(gone, 1, { at: voice.on(7, 'no longer'), dur: 0.6, ease: ease.pop });
  const later = tl.channel('later', 0);
  tl.tween(later, 1, { at: voice.on(7, 'leaves'), dur: 0.5, ease: ease.enter });

  // line 8: repeated indoor passes cost a street-scene test about ten points, unless updates are gentle
  const L8 = voice.at(8);
  const out7 = tl.channel('out7', 0);
  tl.tween(out7, 1, { at: L8, dur: 0.5, ease: ease.enter });
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: L8 + 0.25, dur: 0.6, ease: ease.enter });
  const feed = tl.channel('feed', 0);
  tl.tween(feed, 1, { at: L8, dur: voice.end(8) - L8 + 1, ease: ease.linear });
  const indoorName = tl.channel('indoorName', 0);
  tl.tween(indoorName, 1, { at: voice.on(8, 'mostly indoor'), dur: 0.5, ease: ease.enter });
  const stBefore = tl.channel('stBefore', 0);
  tl.tween(stBefore, 1, { at: voice.on(8, 'repeated'), dur: 0.8, ease: ease.move });
  const stAfter = tl.channel('stAfter', 0);
  tl.tween(stAfter, 1, { at: voice.on(8, 'cost'), dur: 0.9, ease: ease.move });
  const ten = tl.channel('ten', 0);
  tl.tween(ten, 1, { at: voice.on(8, 'about ten'), dur: 0.5, ease: ease.enter });
  const stGentle = tl.channel('stGentle', 0);
  tl.tween(stGentle, 1, { at: voice.on(8, 'unless'), dur: 0.9, ease: ease.move });

  // line 9: yes — the maps come back, one thread; ghosts of chapter 1's bars beside the new ones
  const L9 = voice.at(9);
  const out8 = tl.channel('out8', 0);
  tl.tween(out8, 1, { at: L9, dur: 0.5, ease: ease.enter });
  tl.set(up, UP9, L9);
  tl.set(tlm, TL9, L9);
  tl.tween(mapsO, 1, { at: L9 + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(names, 1, { at: L9 + 0.5, dur: 0.6, ease: ease.enter });
  const yes = tl.channel('yes', 0);
  tl.tween(yes, 1, { at: voice.on(9, 'yes'), dur: 0.5, ease: ease.pop });
  const pins = tl.channel('pins', 0);
  tl.tween(pins, 1, { at: voice.on(9, 'turning in place'), dur: 0.5, ease: ease.pop });
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: voice.on(9, 'upright teacher'), dur: 1.0, ease: ease.draw });
  const ghosts = tl.channel('ghosts', 0);
  tl.tween(ghosts, 1, { at: voice.on(9, 'cut'), dur: 0.6, ease: ease.enter });
  const third = tl.channel('third', 0);
  tl.tween(third, 1, { at: voice.on(9, 'third'), dur: 0.5, ease: ease.enter });
  const solid = tl.channel('solid', 0);
  tl.tween(solid, 1, { at: voice.on(9, 'score'), dur: 0.7, ease: ease.move });
  const few = tl.channel('few', 0);
  tl.tween(few, 1, { at: voice.on(9, 'few percent'), dur: 0.4, ease: ease.enter });
  // every bar and track is gone before the last line begins
  const L10 = voice.at(10);
  const out9 = tl.channel('out9', 0);
  tl.tween(out9, 1, { at: L10 - 0.42, dur: 0.4, ease: ease.enter });

  // line 10: the camera turned, the room didn't; the model agrees
  tl.tween(yes, 0, { at: L10, dur: 0.4, ease: ease.enter });
  tl.tween(names, 0, { at: L10, dur: 0.4, ease: ease.enter });
  tl.tween(up, UPF, { at: L10, dur: 1.1, ease: ease.move });
  tl.tween(tlm, TLF, { at: L10, dur: 1.1, ease: ease.move });
  const ballEnd = tl.channel('ballEnd', 0);
  tl.tween(ballEnd, 1, { at: L10 + 0.3, dur: 0.6, ease: ease.enter });
  const turned = tl.channel('turned', 0);
  tl.tween(turned, 1, { at: voice.on(10, 'turned'), dur: 2.6, ease: ease.move });
  const didnt = tl.channel('didnt', 0);
  tl.tween(didnt, 1, { at: voice.on(10, "didn't"), dur: 0.5, ease: ease.enter });
  const agree = tl.channel('agree', 0);
  tl.tween(agree, 1, { at: voice.on(10, 'agrees'), dur: 0.6, ease: ease.linear });
  const cite = tl.channel('cite', 0); // the paper, named once, quietly
  tl.tween(cite, 1, { at: voice.on(10, 'agrees'), dur: 0.6, ease: ease.enter });

  return {
    tl, phase, mapsO, up, tlm, names, barsO, upV, tlV, gap, closes, n48, n29, n47, bump, poles, polV, n4, n39, belt, pass, n85, clock, sweep, frames, fall,
    sameSize, tiles, raised, n15, worse, focus, daName, chart, depthNote, drops, out6, ball7, stay, walk, gone, later, out7, drift, feed, indoorName,
    stBefore, stAfter, ten, stGentle, out8, yes, pins, thread, ghosts, third, solid, few, out9, ballEnd, turned, didnt, agree, cite,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const phase = n(scene.phase);
  const up = s.get(scene.up);
  const tlm = s.get(scene.tlm);
  const mapsO = n(scene.mapsO);
  const namesO = n(scene.names);
  const agree = n(scene.agree);
  const pulse = agree > 0 && agree < 1 ? Math.sin(agree * Math.PI) : 0;
  const pinsO = n(scene.pins);
  const upPin = mapPin(I3, up.cx, up.cy, up.w);
  const tlPin = mapPin(TILTM, tlm.cx, tlm.cy, tlm.w);

  // the score bars (lines 0–3)
  const barsO = n(scene.barsO);
  const upV = n(scene.upV);
  const tlV = n(scene.tlV);
  const polV = n(scene.polV);
  const upTop = BASE - upV * PER;
  const tlTop = BASE - tlV * PER;
  const gap = n(scene.gap);
  const poles = n(scene.poles);
  const bump = n(scene.bump);

  return (
    <g>
      {/* ── the pair of maps (lines 0–3, 9–10) */}
      {mapsO > 0.001 && (
        <>
          <RoomMap id="tilted-room-4-up" cx={up.cx} cy={up.cy} w={up.w} room={I3} breath={phase} opacity={mapsO} pin={pinsO} />
          <RoomMap id="tilted-room-4-tl" cx={tlm.cx} cy={tlm.cy} w={tlm.w} room={TILTM} breath={phase} opacity={mapsO} pin={pinsO}>
            {poles > 0.001 && (
              <g opacity={poles}>
                <rect x={tlm.cx - tlm.w / 2 + 2} y={tlm.cy - tlm.w / 4 + 2} width={tlm.w - 4} height={tlm.w / 12 - 2} fill={STUD} fillOpacity={0.14} stroke={STUD} strokeWidth={2.5} />
                <rect x={tlm.cx - tlm.w / 2 + 2} y={tlm.cy + tlm.w / 4 - tlm.w / 12} width={tlm.w - 4} height={tlm.w / 12 - 2} fill={STUD} fillOpacity={0.14} stroke={STUD} strokeWidth={2.5} />
              </g>
            )}
          </RoomMap>
          <Label x={up.cx - up.w / 2} y={up.cy - up.w / 4 - 16} size={26} color={MAPC} anchor="start" weight={600} opacity={namesO * mapsO}>
            upright
          </Label>
          <Label x={tlm.cx - tlm.w / 2} y={tlm.cy - tlm.w / 4 - 16} size={26} color={MAPC} anchor="start" weight={600} opacity={namesO * mapsO}>
            tilted
          </Label>
        </>
      )}
      {pulse > 0 && (
        <>
          <Pin x={upPin[0]} y={upPin[1]} s={1 + pulse * 0.8} opacity={pulse} />
          <Pin x={tlPin[0]} y={tlPin[1]} s={1 + pulse * 0.8} opacity={pulse} />
        </>
      )}

      {/* ── lines 0–3: the score bars, in their own column */}
      {barsO > 0.001 && (
        <g opacity={barsO}>
          <Label x={BX.tl} y={128} size={26} color={MAPC} weight={600}>
            match score
          </Label>
          <line x1={BX.up - 30} x2={BX.pol + 30} y1={BASE} y2={BASE} stroke={MAPC} strokeOpacity={0.6} strokeWidth={2} />
          {/* the 0–100 scale, as in chapter 1 (written right of the bars, clear of the tilted map) */}
          <Label x={BX.pol + 30} y={BASE - 100 * PER + 7} size={20} color={DIM} weight={500} anchor="start">
            100
          </Label>
          <Label x={BX.pol + 30} y={BASE + 7} size={20} color={DIM} weight={500} anchor="start">
            0
          </Label>
          <ScoreBar x={BX.up} base={BASE} perPoint={PER} value={upV} color={PALE} width={32} />
          <ScoreBar x={BX.tl} base={BASE} perPoint={PER} value={tlV} width={32 + bump * 6} />
          <Label x={BX.up} y={upTop - 16} size={60} weight={700} color={PALE} opacity={n(scene.n48)}>
            48
          </Label>
          <Label x={BX.up} y={BASE + 34} size={24} weight={600} color={PALE}>
            upright
          </Label>
          <Label x={BX.tl} y={BASE + 34} size={24} weight={600}>
            tilted
          </Label>
          {gap > 0.001 && (
            <g opacity={gap}>
              <line x1={BX.up + 16} x2={BX.tl + 30} y1={upTop} y2={upTop} stroke={INK} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="7 7" />
              <path d={`M${BX.tl + 22} ${upTop} h12 V${tlTop} h-12`} fill="none" stroke={STUD} strokeWidth={3} />
            </g>
          )}
          {/* 29 where the tilted bar started, 47 on top of it */}
          <g opacity={n(scene.n29)}>
            <line x1={BX.tl - 20} x2={BX.tl + 20} y1={BASE - 28.88 * PER} y2={BASE - 28.88 * PER} stroke={STUD} strokeWidth={2.5} strokeDasharray="5 4" />
            <Label x={BX.tl - 24} y={BASE - 28.88 * PER + 13} size={36} weight={700} color={STUD} anchor="end">
              29
            </Label>
          </g>
          <Label x={BX.tl} y={tlTop - 16} size={60} weight={700} opacity={n(scene.n47)}>
            47
          </Label>
          {poles > 0.001 && (
            <g opacity={poles}>
              <ScoreBar x={BX.pol} base={BASE} perPoint={PER} value={polV} color={STUD} width={32} />
              <Label x={BX.pol} y={BASE + 34} size={24} weight={600} color={STUD}>
                polar
              </Label>
              <Label x={1236} y={BASE + 60} size={20} weight={500} color={STUD} anchor="end">
                top and bottom edges
              </Label>
              <g opacity={n(scene.n4)}>
                <line x1={BX.pol - 20} x2={BX.pol + 20} y1={BASE - 3.66 * PER} y2={BASE - 3.66 * PER} stroke={STUD} strokeWidth={2.5} strokeDasharray="5 4" />
                <Label x={BX.pol - 24} y={BASE - 3.66 * PER - 6} size={36} weight={700} color={STUD} anchor="end">
                  4
                </Label>
              </g>
              <Label x={BX.pol} y={BASE - polV * PER - 16} size={60} weight={700} color={STUD} opacity={n(scene.n39)}>
                39
              </Label>
            </g>
          )}
        </g>
      )}
      <Label x={640} y={86} size={34} opacity={n(scene.closes)}>
        the gap nearly closes
      </Label>

      {/* ── line 3: one pass of unlabelled panoramas, a counter and a clock */}
      {n(scene.belt) > 0.001 && (
        <g opacity={n(scene.belt)}>
          {Array.from({ length: 9 }, (_, i) => {
            const x = lerp(-100, 1260, n(scene.pass)) - i * 150;
            if (x < -80 || x > 1000) return null;
            const fade = clamp((x - 70) / 60) * clamp((900 - x) / 60);
            return <Pano key={i} x={x} y={438} o={fade} />;
          })}
          <Label x={UP.cx - UP.w / 2} y={108} size={64} weight={700} anchor="start" opacity={n(scene.n85)}>
            85k
          </Label>
          <Label x={UP.cx - UP.w / 2 + 128} y={106} size={28} weight={500} anchor="start" opacity={n(scene.n85)}>
            panoramas
          </Label>
          {n(scene.clock) > 0 && <Clock x={TL.cx - TL.w / 2 + 30} y={92} r={30} sweep={n(scene.sweep)} o={n(scene.clock)} />}
          <Label x={TL.cx - TL.w / 2 + 74} y={104} size={34} weight={600} anchor="start" opacity={n(scene.clock)}>
            24.6 minutes
          </Label>
        </g>
      )}

      {/* ── line 4: the same model before and after training */}
      {n(scene.frames) > 0.001 && <SameCost s={s} />}

      {/* ── lines 5–6: sixteen models; then the one that got worse */}
      {n(scene.tiles) > 0.001 && n(scene.out6) < 1 && <Sixteen s={s} />}

      {/* ── line 7: the camera must stay put */}
      {n(scene.ball7) > 0.001 && n(scene.out7) < 1 && <WalkScene s={s} />}

      {/* ── line 8: the street-scene test */}
      {n(scene.drift) > 0.001 && n(scene.out8) < 1 && <DriftScene s={s} />}

      {/* ── line 9: yes; the old bars as ghosts beside the new ones */}
      <Label x={640} y={98} size={72} weight={700} opacity={n(scene.yes)}>
        Yes.
      </Label>
      {n(scene.thread) > 0 && <Thread from={upPin} to={tlPin} bend={-55} progress={n(scene.thread)} width={2.8} />}
      {n(scene.ghosts) > 0.001 && n(scene.out9) < 1 && <Verdict s={s} />}

      {/* ── line 10: the ball turns; the room on it doesn't change */}
      {n(scene.ballEnd) > 0.001 && (
        <>
          <RoomBall
            id="tilted-room-4-end"
            cx={640}
            cy={128}
            r={80}
            room={qMat(qAxis([0, 0, 1], 360 * n(scene.turned)))}
            view={viewMat(-30, 18)}
            opacity={n(scene.ballEnd)}
            pin={1}
            breath={phase}
            grid={0.6}
          />
          <Label x={740} y={138} size={28} weight={500} anchor="start" opacity={n(scene.didnt)}>
            the room didn’t move
          </Label>
          <Label x={640} y={TLF.cy + TLF.w / 4 + 50} size={18} color={DIM} weight={500} opacity={n(scene.cite)}>
            360°-JEPA: Latent Prediction Is All You Need · arXiv 2612.22573 · github.com/DeepCybo-PhysAI/360-JEPA
          </Label>
        </>
      )}
    </g>
  );
}

/** Line 4: two frames of the same size; the teacher and the predictor fall away from the second. */
function SameCost({ s }: { s: SceneState }) {
  const o = s.get(scene.frames);
  const fall = s.get(scene.fall);
  const same = s.get(scene.sameSize);
  const phase = s.get(scene.phase);
  const { before, after, y, s: size } = FR;
  const dx = lerp(before, after, same);
  return (
    <g opacity={o}>
      <Chip x={before} y={y} size={size} edge={MAPC} />
      <Chip x={after} y={y} size={size} edge={MAPC} />
      <Label x={before} y={y + size / 2 + 44} size={28} weight={600}>
        before training
      </Label>
      <Label x={after} y={y + size / 2 + 44} size={28} weight={600}>
        after training
      </Label>
      {/* the training parts, attached to the trained model until it is used */}
      {fall < 1 && (
        <g opacity={1 - fall} transform={`translate(0 ${fall * fall * 160})`}>
          <path d={`M${after + size / 2} ${y - 50} H${after + size / 2 + 40} M${after + size / 2} ${y + 50} H${after + size / 2 + 40}`} stroke={MAPC} strokeOpacity={0.7} strokeWidth={2} />
          <rect x={after + size / 2 + 40} y={y - 90} width={140} height={74} rx={10} fill="#0f1a1c" stroke={TEACH} strokeWidth={2.2} />
          <Label x={after + size / 2 + 110} y={y - 44} size={26} weight={600} color={TEACH}>
            teacher
          </Label>
          <rect x={after + size / 2 + 40} y={y + 16} width={140} height={74} rx={10} fill="#111823" stroke={MAPC} strokeWidth={2.2} />
          <Label x={after + size / 2 + 110} y={y + 62} size={26} weight={600}>
            predictor
          </Label>
        </g>
      )}
      {/* the old frame's outline slides across and fits the new one exactly */}
      {same > 0.001 && (
        <g opacity={clamp(same * 3)}>
          <rect x={dx - size / 2 - 6} y={y - size / 2 - 6} width={size + 12} height={size + 12} rx={size * 0.12 + 6} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="10 8" strokeDashoffset={-phase * 40} />
          <Label x={(before + after) / 2} y={y - size / 2 - 52} size={34} weight={600}>
            same size, same speed
          </Label>
        </g>
      )}
    </g>
  );
}

/** Lines 5–6: a tile per model, each a pair of bars (before, after) for the tilted score. */
function Sixteen({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const tiles = n(scene.tiles);
  const focus = n(scene.focus);
  const raised = n(scene.raised);
  const worse = n(scene.worse);
  const out = 1 - n(scene.out6);
  const others = 1 - clamp(focus * 1.7);
  const t15 = n(scene.n15);
  const chart = n(scene.chart);
  const gridO = clamp(tiles * 5);
  return (
    <g opacity={out}>
      {TILES.map((t, i) => {
        // one tile at a time: tile i starts at i/19 of the fill and takes 3/19 of it
        const p = clamp((tiles * 19 - i) / 3);
        if (p <= 0) return null;
        const last = i === 15;
        const o = last ? 1 : others;
        if (o <= 0.001) return null;
        const x = last ? lerp(t.x, FOCUS.x, focus) : t.x;
        const y = last ? lerp(t.y, FOCUS.y, focus) : t.y;
        const sz = last ? lerp(96, FOCUS.s, focus) : 96;
        // on "raised" the marks land in turn; the last tile, which fell, turns coral as its turn comes
        const mark = clamp((raised * 17 - i) / 2);
        const m = MODELS[i];
        return (
          <g key={i} opacity={p * o} transform={`translate(${x} ${y}) scale(${lerp(0.6, 1, p)})`}>
            <Tile size={sz} before={m.a} after={m.b} up={last ? 0 : mark} bad={last ? Math.max(worse, mark) : 0} name={m.name} nameO={last ? 1 - clamp(focus * 3) : 1} />
          </g>
        );
      })}
      <g opacity={others}>
        <Label x={640} y={146} size={40} weight={700} opacity={gridO * (1 - clamp(t15 * 2))}>
          16 models
        </Label>
        <Label x={640} y={146} size={40} weight={700} opacity={clamp(t15 * 2 - 1)}>
          15 of 16 models
        </Label>
        <Label x={640} y={178} size={22} color={DIM} weight={500} opacity={gridO}>
          tilted score, to scale
        </Label>
        <TileKey x={640} y={492} o={gridO} />
      </g>
      <Label x={FOCUS.x} y={FOCUS.y + FOCUS.s / 2 + 46} size={28} weight={700} color={STUD} opacity={n(scene.daName)}>
        Depth Anything 3 Large 1.1
      </Label>
      {chart > 0.001 && (
        <g opacity={chart}>
          <rect x={CH.x0} y={136} width={24} height={16} rx={4} fill={PALE} />
          <Label x={CH.x0 + 32} y={151} size={22} weight={500} anchor="start">
            before
          </Label>
          <rect x={CH.x0 + 130} y={136} width={24} height={16} rx={4} fill={STUD} />
          <Label x={CH.x0 + 162} y={151} size={22} weight={500} anchor="start">
            after
          </Label>
          {DA3.map((m, i) => {
            const y = CH.rows[i];
            const d = n(scene.drops[i]);
            const after = lerp(m.a, m.b, d);
            return (
              <g key={m.name}>
                {/* the last row's name sits higher, to leave room for what depth accuracy means */}
                <Label x={CH.x0} y={y - (i === 2 ? 38 : 14)} size={26} weight={600} anchor="start">
                  {m.name}
                </Label>
                {i === 2 && (
                  <Label x={CH.x0} y={y - 12} size={18} color={DIM} weight={500} anchor="start" opacity={n(scene.depthNote)}>
                    the share of distances it gets close to right
                  </Label>
                )}
                <rect x={CH.x0} y={y} width={m.a * CH.per} height={20} rx={5} fill={PALE} />
                <Label x={CH.x0 + m.a * CH.per + 10} y={y + 18} size={22} weight={600} anchor="start" color={PALE}>
                  {m.sa}
                </Label>
                {d > 0.001 && (
                  <>
                    <rect x={CH.x0} y={y + 26} width={after * CH.per} height={20} rx={5} fill={STUD} />
                    <Label x={CH.x0 + after * CH.per + 10} y={y + 44} size={22} weight={700} anchor="start" color={STUD} opacity={clamp(d * 2 - 0.6)}>
                      {m.sb}
                    </Label>
                  </>
                )}
              </g>
            );
          })}
          <line x1={CH.x0} x2={CH.x0 + 100 * CH.per} y1={CH.rows[2] + 64} y2={CH.rows[2] + 64} stroke={MAPC} strokeOpacity={0.5} strokeWidth={1.5} />
          <line x1={CH.x0} x2={CH.x0} y1={CH.rows[0] - 6} y2={CH.rows[2] + 64} stroke={MAPC} strokeOpacity={0.5} strokeWidth={1.5} />
          <Label x={CH.x0} y={CH.rows[2] + 90} size={20} weight={500} color={DIM}>
            0
          </Label>
          <Label x={CH.x0 + 100 * CH.per} y={CH.rows[2] + 90} size={20} weight={500} color={DIM}>
            100
          </Label>
        </g>
      )}
    </g>
  );
}

/** A model tile: two bars on one 0–100 scale, the tilted score before (pale) and after (teal; coral if it fell), the
 *  model's short name under it, and a small mark: teal up for a rise, coral down for a fall. */
function Tile({ size, before, after, up, bad, name, nameO }: { size: number; before: number; after: number; up: number; bad: number; name: string; nameO: number }) {
  const h = size / 2;
  const k = size / 96;
  const base = h - 14 * k;
  const top = -h + 12 * k; // where 100 would reach
  const per = (base - top) / 100;
  const bw = 16 * k;
  const mx = h - 15 * k;
  const my = -h + 16 * k;
  return (
    <g>
      <rect x={-h} y={-h} width={size} height={size} rx={size * 0.12} fill="#111823" stroke={bad > 0 ? STUD : MAPC} strokeOpacity={bad > 0 ? 0.4 + 0.6 * bad : 0.6} strokeWidth={2} />
      <line x1={-h + 12 * k} x2={h - 12 * k} y1={top} y2={top} stroke={MAPC} strokeOpacity={0.3} strokeWidth={1} strokeDasharray="3 3" />
      <line x1={-h + 12 * k} x2={h - 12 * k} y1={base} y2={base} stroke={MAPC} strokeOpacity={0.5} strokeWidth={1.5} />
      <rect x={-bw - 3 * k} y={base - before * per} width={bw} height={before * per} rx={3 * k} fill={PALE} />
      <rect x={3 * k} y={base - after * per} width={bw} height={after * per} rx={3 * k} fill={TEACH} />
      {bad > 0.001 && <rect x={3 * k} y={base - after * per} width={bw} height={after * per} rx={3 * k} fill={STUD} opacity={bad} />}
      {up > 0.001 && (
        <path
          d={`M${mx - 7 * k} ${my + 4 * k} L${mx} ${my - 4 * k} L${mx + 7 * k} ${my + 4 * k}`}
          transform={`translate(0 ${(1 - up) * -8 * k})`}
          opacity={up}
          fill="none"
          stroke={TEACH}
          strokeWidth={3 * k}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {bad > 0.001 && (
        <path
          d={`M${mx - 7 * k} ${my - 4 * k} L${mx} ${my + 4 * k} L${mx + 7 * k} ${my - 4 * k}`}
          transform={`translate(0 ${(1 - bad) * -8 * k})`}
          opacity={bad}
          fill="none"
          stroke={STUD}
          strokeWidth={3 * k}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <Label x={0} y={h + 21} size={18} color={INK} weight={500} opacity={nameO}>
        {name}
      </Label>
    </g>
  );
}

function TileKey({ x, y, o }: { x: number; y: number; o: number }) {
  return (
    <g opacity={o}>
      <Label x={x - 100} y={y} size={24} weight={600} anchor="end">
        tilted score:
      </Label>
      <rect x={x - 84} y={y - 16} width={22} height={18} rx={4} fill={PALE} />
      <Label x={x - 54} y={y} size={24} weight={500} anchor="start">
        before
      </Label>
      <rect x={x + 44} y={y - 16} width={22} height={18} rx={4} fill={TEACH} />
      <Label x={x + 74} y={y} size={24} weight={500} anchor="start">
        after
      </Label>
    </g>
  );
}

/** A model, drawn as a chip with a patch grid. */
function Chip({ x, y, size, edge }: { x: number; y: number; size: number; edge: string }) {
  const h = size / 2;
  let grid = '';
  for (let i = 1; i < 4; i++) grid += `M${x - h + (i * size) / 4} ${y - h}v${size}M${x - h} ${y - h + (i * size) / 4}h${size}`;
  return (
    <g>
      <rect x={x - h - 8} y={y - h - 8} width={size + 16} height={size + 16} rx={size * 0.12 + 8} fill="none" stroke={edge} strokeOpacity={0.08} strokeWidth={10} />
      <rect x={x - h} y={y - h} width={size} height={size} rx={size * 0.12} fill="#111823" stroke={edge} strokeWidth={2.2} />
      <path d={grid} stroke={MAPC} strokeOpacity={0.25} strokeWidth={1.2} />
      <circle cx={x} cy={y} r={size * 0.08} fill={INK} opacity={0.5} />
    </g>
  );
}

function WalkScene({ s }: { s: SceneState }) {
  const o = s.get(scene.ball7) * (1 - s.get(scene.out7));
  const walk = s.get(scene.walk);
  const gone = s.get(scene.gone);
  const phase = s.get(scene.phase);
  const later = s.get(scene.later);
  const stay = s.get(scene.stay);
  const cx = 640;
  const cy = 320;
  const r = 185;
  const view = viewMat(-30 + Math.sin(phase * Math.PI * 2 * 0.4) * 6, 16);
  const d = apply(view, WIN_DIR);
  const cam: V3 = [0, 0.5 * walk, -0.08 * walk];
  const dot = cam[0] * d[0] + cam[1] * d[1] + cam[2] * d[2];
  const cc = cam[0] * cam[0] + cam[1] * cam[1] + cam[2] * cam[2];
  const t = -dot + Math.sqrt(dot * dot - cc + 1);
  const hit: V3 = [cam[0] + t * d[0], cam[1] + t * d[1], cam[2] + t * d[2]];
  const pin = ballXY(apply(mMul(view, I3), WIN_DIR), cx, cy, r);
  const hp = ballXY(hit, cx, cy, r);
  const cp = ballXY(cam, cx, cy, r);
  return (
    <g opacity={o}>
      <RoomBall id="tilted-room-4-walk" cx={cx} cy={cy} r={r} room={I3} view={view} pin={1} breath={phase} />
      {/* the ray from where the camera stood */}
      <line x1={cx} y1={cy} x2={pin[0]} y2={pin[1]} stroke={AMBER} strokeWidth={2.6} opacity={1 - walk * 0.55} />
      <circle cx={cx} cy={cy} r={6} fill={INK} opacity={walk > 0 ? 0.35 : 1} />
      {walk > 0 && (
        <>
          <line x1={cp[0]} y1={cp[1]} x2={hp[0]} y2={hp[1]} stroke={STUD} strokeWidth={2.6} strokeDasharray={gone > 0 ? `${lerp(40, 6, gone)} ${lerp(0, 8, gone)}` : undefined} />
          <Walker x={cp[0]} y={cp[1]} step={walk} />
        </>
      )}
      {gone > 0 && (
        <g opacity={gone} transform={`translate(${hp[0]} ${hp[1]}) scale(${lerp(0.5, 1, gone)})`}>
          <path d="M-11 -11 L11 11 M11 -11 L-11 11" stroke={STUD} strokeWidth={4.5} strokeLinecap="round" />
        </g>
      )}
      <Label x={640} y={88} size={34} opacity={stay}>
        camera must stay put
      </Label>
      {later > 0.001 && (
        <g opacity={later}>
          <path d={`M${cp[0] + 18} ${cp[1] + 6} L${cx + r + 14} ${cy + 40}`} stroke={INK} strokeOpacity={0.6} strokeWidth={1.6} />
          <Label x={cx + r + 22} y={cy + 48} size={28} weight={600} anchor="start">
            left for later work
          </Label>
        </g>
      )}
    </g>
  );
}

/** A small walking camera: a dot with a lens ring and two stepping legs. */
function Walker({ x, y, step }: { x: number; y: number; step: number }) {
  const sw = Math.sin(step * Math.PI * 4) * 6;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 6 L${-5 + sw} 20 M0 6 L${5 - sw} 20`} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <circle r={8} fill={INK} />
      <circle r={13} fill="none" stroke={INK} strokeOpacity={0.6} strokeWidth={1.5} />
    </g>
  );
}

/** Line 8: mostly indoor rooms feed another model; its street-scene score before, after ten passes, and with gentle updates. */
function DriftScene({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const o = n(scene.drift) * (1 - n(scene.out8));
  const feed = n(scene.feed);
  const before = n(scene.stBefore);
  const after = n(scene.stAfter);
  const gentle = n(scene.stGentle);
  const ten = n(scene.ten);
  const top = (v: number) => ST.base - v * ST.per;
  const bars = [
    { v: 38.75 * before, shown: '38.8', o: before, color: PALE, name: ['before'] },
    { v: lerp(38.75, 28.99, after), shown: '29.0', o: after, color: STUD, name: ['after', 'ten passes'] },
    { v: 38.12 * gentle, shown: '38.1', o: gentle, color: TEACH, name: ['after,', 'gentle updates:', 'lower learning rate'] },
  ];
  return (
    <g opacity={o}>
      {/* the row of indoor rooms, feeding in on the left */}
      <line x1={70} x2={500} y1={340} y2={340} stroke={MAPC} strokeOpacity={0.35} strokeWidth={2} />
      {Array.from({ length: 4 }, (_, i) => {
        const f = (feed * 2.2 + i / 4) % 1;
        const x = lerp(90, 470, f);
        const fade = span(f, 0, 0.1) * (1 - span(f, 0.8, 1));
        return <IndoorCard key={i} x={x} y={292} o={fade} s={lerp(1, 0.7, f)} />;
      })}
      <Label x={285} y={226} size={28} weight={600} opacity={n(scene.indoorName)}>
        mostly indoor rooms
      </Label>
      <Chip x={560} y={292} size={92} edge={MAPC} />

      {/* the street-scene test */}
      <Label x={ST.xs[1]} y={128} size={28} weight={600}>
        DINOv3-L, street scenes (100 images)
      </Label>
      <line x1={ST.xs[0] - 60} x2={ST.xs[2] + 60} y1={ST.base} y2={ST.base} stroke={MAPC} strokeOpacity={0.6} strokeWidth={2} />
      {bars.map((b, i) => (
        <g key={i} opacity={clamp(b.o * 3)}>
          <ScoreBar x={ST.xs[i]} base={ST.base} perPoint={ST.per} value={b.v} full={0} track={false} color={b.color} width={56} />
          <Label x={ST.xs[i]} y={top(b.v) - 14} size={34} weight={700} color={b.color} opacity={clamp(b.o * 2 - 0.8)}>
            {b.shown}
          </Label>
          {b.name.map((line, k) => (
            <Label key={k} x={ST.xs[i]} y={ST.base + 32 + k * 25} size={22} weight={k === 0 ? 600 : 500} color={b.color}>
              {line}
            </Label>
          ))}
        </g>
      ))}
      {ten > 0.001 && (
        <g opacity={ten}>
          <line x1={ST.xs[0] + 30} x2={ST.xs[1] - 36} y1={top(38.75)} y2={top(38.75)} stroke={INK} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="7 6" />
          <path d={`M${ST.xs[1] - 46} ${top(38.75)} h10 V${top(28.99)} h-10`} fill="none" stroke={STUD} strokeWidth={2.5} />
          <Label x={ST.xs[1] + 8} y={top(38.75) - 14} size={22} weight={600} color={STUD}>
            about 10 points
          </Label>
        </g>
      )}
    </g>
  );
}

function IndoorCard({ x, y, o, s }: { x: number; y: number; o: number; s: number }) {
  if (o <= 0.001) return null;
  return (
    <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-56} y={-40} width={112} height={80} rx={6} fill="#121a26" stroke={MAPC} strokeOpacity={0.85} strokeWidth={1.6} />
      <path d="M-34 -24 L-18 -12 L-18 16 L-34 28 M34 -24 L18 -12 L18 16 L34 28 M-18 -12 H18 M-18 16 H18" fill="none" stroke={INK} strokeOpacity={0.75} strokeWidth={1.6} />
      <rect x={-8} y={-6} width={16} height={12} fill="none" stroke={AMBER} strokeWidth={1.6} />
    </g>
  );
}

/** Line 9: chapter 1's bars as ghosts (43 and 29, a third lost) beside the new ones (48 and 47, a few percent lost). */
function Verdict({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const o = n(scene.ghosts) * (1 - n(scene.out9));
  const solid = n(scene.solid);
  const third = n(scene.third);
  const few = n(scene.few);
  const xs = [890, 965, 1090, 1165];
  const top = (v: number) => BASE - v * PER;
  return (
    <g opacity={o}>
      <line x1={xs[0] - 30} x2={xs[3] + 30} y1={BASE} y2={BASE} stroke={MAPC} strokeOpacity={0.6} strokeWidth={2} />
      {/* ghosts of chapter 1 */}
      {[43.26, 28.88].map((v, i) => (
        <g key={`g${i}`}>
          <rect x={xs[i] - 16} y={top(v)} width={32} height={v * PER} rx={10} fill={i === 0 ? PALE : STUD} fillOpacity={0.16} stroke={i === 0 ? PALE : STUD} strokeOpacity={0.7} strokeWidth={1.8} strokeDasharray="6 5" />
          <Label x={xs[i]} y={top(v) - 12} size={24} weight={600} color={i === 0 ? PALE : STUD}>
            {i === 0 ? '43' : '29'}
          </Label>
        </g>
      ))}
      {/* after training */}
      {[48.18, 46.69].map((v, i) => (
        <g key={`s${i}`} opacity={clamp(solid * 3)}>
          <ScoreBar x={xs[i + 2]} base={BASE} perPoint={PER} value={v * solid} full={0} track={false} color={i === 0 ? PALE : INK} width={32} />
          <Label x={xs[i + 2]} y={top(v * solid) - 12} size={24} weight={600} opacity={clamp(solid * 2 - 1)}>
            {i === 0 ? '48' : '47'}
          </Label>
        </g>
      ))}
      {/* each bar named under it: the ghost pair, then the solid pair */}
      {xs.map((x, i) => (
        <Label key={`n${i}`} x={x} y={BASE + 26} size={18} weight={600} color={i % 2 ? STUD : PALE} opacity={i < 2 ? 1 : clamp(solid * 3)}>
          {i % 2 ? 'tilted' : 'upright'}
        </Label>
      ))}
      <text x={(xs[0] + xs[1]) / 2} y={BASE + 52} textAnchor="middle" fontSize={22} fontFamily={FONT} fontWeight={600} fill={DIM}>
        before
      </text>
      <text x={(xs[2] + xs[3]) / 2} y={BASE + 52} textAnchor="middle" fontSize={22} fontFamily={FONT} fontWeight={600} fill={INK} opacity={clamp(solid * 3)}>
        after
      </text>
      <g opacity={third}>
        <path d={`M${xs[1] + 22} ${top(43.26)} h10 V${top(28.88)} h-10`} fill="none" stroke={STUD} strokeWidth={2.5} />
        <Label x={(xs[0] + xs[1]) / 2} y={BASE + 80} size={22} weight={600} color={STUD}>
          a third lost
        </Label>
      </g>
      <g opacity={few}>
        <path d={`M${xs[3] + 22} ${top(48.18)} h10 V${top(46.69)} h-10`} fill="none" stroke={TEACH} strokeWidth={2.5} />
        <Label x={(xs[2] + xs[3]) / 2 + 4} y={BASE + 80} size={22} weight={600} color={TEACH}>
          a few percent lost
        </Label>
      </g>
    </g>
  );
}

function Clock({ x, y, r, sweep, o }: { x: number; y: number; r: number; sweep: number; o: number }) {
  const a0 = -Math.PI / 2;
  const a1 = a0 + sweep * Math.PI * 2;
  const large = sweep > 0.5 ? 1 : 0;
  const p1 = [x + r * Math.cos(a1), y + r * Math.sin(a1)];
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill="#0b1018" stroke={INK} strokeWidth={2.5} />
      {sweep > 0.002 && <path d={`M${x} ${y} L${x} ${y - r} A ${r} ${r} 0 ${large} 1 ${p1[0]} ${p1[1]} Z`} fill={TEACH} fillOpacity={0.55} />}
      <line x1={x} y1={y} x2={p1[0]} y2={p1[1]} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <circle cx={x} cy={y} r={3.5} fill={INK} />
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

export const vizScene = () => scene;

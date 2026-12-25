// Code Plays, Video Paints, chapter 2: a sentence becomes code, the code becomes flat engine blocks, and a charcoal
// wash paints over the blocks slice by slice, from one style picture, until only a thin bare strip is left.
import { Timeline, colors, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BLOCK,
  Brush,
  CAM0,
  CODE,
  CameraGlyph,
  CourtDefs,
  CodeColumn,
  DIMTXT,
  FRAME,
  Gear,
  Glow,
  INK,
  Label,
  Lamp,
  PAINT,
  STEP,
  StyleCard,
  WH,
  WW,
  Window,
  clamp,
  courtFaces,
  placeAt,
  project,
  winH,
  winXY,
} from './cast';
import type { Cam, Place, V3 } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'code-plays-video-paints-2';

const FULL = placeAt(640, 282, 820);
const RIGHT = placeAt(752, 290, 790);
const HIGH: Cam = { x: 0, y: 10.5, z: -7.5, pitch: 0.66, yaw: 0 };
const NEAR_WALL: Cam = { x: -2.6, y: 2.3, z: 8.2, pitch: 0.02, yaw: 0 };
const POOL: V3 = [-1.6, 0, 4.4];
const SENTENCE = 'a quiet courtyard, a stranger arrives';
const LEFT = -Math.PI / 2;

const COL_X = 66; // the left column, beside the window
const CARD = { x: 78, y: 104, s: 1.05 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const place = tl.channel<Place>('place', FULL);
  const rim = tl.channel('rim', 0.3);
  const glow = tl.channel('glow', 0);
  const content = tl.channel('content', 0);
  const build = tl.channel('build', 0);
  const solid = tl.channel('solid', 1); // the engine's blocks are always solid: no wireframe stage
  const cam = tl.channel<Cam>('cam', HIGH);
  const paint = tl.channel('paint', 0);
  const pool = tl.channel('pool', 0);
  const edge = tl.channel('edge', 1);
  const peek = tl.channel('peek', 0);

  const px = tl.channel('px', 0);
  const pz = tl.channel('pz', 1.6);
  const pphase = tl.channel('pphase', 0);
  const pstride = tl.channel('pstride', 0);
  const pshow = tl.channel('pshow', 0);
  const sx = tl.channel('sx', 8.4);
  const sz = tl.channel('sz', 5.6);
  const sh = tl.channel('sh', LEFT);
  const sphase = tl.channel('sphase', 0);
  const sstride = tl.channel('sstride', 0);
  const sshow = tl.channel('sshow', 0);

  let walked = 0;
  const walk = (dist: number, to: { x?: number; z?: number }, at: number, dur: number, e = ease.move) => {
    if (to.x !== undefined) tl.tween(px, to.x, { at, dur, ease: e });
    if (to.z !== undefined) tl.tween(pz, to.z, { at, dur, ease: e });
    walked += dist;
    tl.tween(pphase, walked * STEP, { at, dur, ease: e });
    tl.tween(pstride, 1, { at, dur: Math.min(0.25, dur / 3), ease: ease.enter });
    tl.tween(pstride, 0, { at: at + dur - Math.min(0.3, dur / 3), dur: Math.min(0.3, dur / 3), ease: ease.enter });
  };

  // ── 0: a sentence, written into the empty window
  const write = tl.channel('write', 0);
  tl.tween(write, 1, { at: voice.on(0, 'Someone'), dur: voice.on(0, 'plain') - voice.on(0, 'Someone'), ease: ease.linear });
  const settle = tl.channel('settle', 0);
  tl.tween(settle, 1, { at: voice.on(0, 'plain words'), dur: 0.7, ease: ease.move });
  tl.tween(rim, 1, { at: voice.on(0, 'plain words'), dur: 0.5, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.on(0, 'plain words'), dur: 0.5, ease: ease.enter });
  tl.tween(glow, 0, { at: voice.on(0, 'plain words') + 0.6, dur: 1.0, ease: ease.enter });
  const ill = tl.channel('ill', 0);
  tl.tween(ill, 1, { at: voice.on(0, 'Someone'), dur: 0.5, ease: ease.enter });

  // ── 1: a coding agent writes the scene and its core rules
  const agentAt = voice.on(1, 'coding agent');
  tl.tween(place, RIGHT, { at: agentAt, dur: 1.2, ease: ease.move });
  const sentenceOut = tl.channel('sentenceOut', 0);
  tl.tween(sentenceOut, 1, { at: agentAt, dur: 1.0, ease: ease.move });
  const code = tl.channel('code', 0);
  const typed = tl.channel('typed', 0);
  tl.tween(code, 1, { at: agentAt + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(typed, 1, { at: agentAt + 0.4, dur: voice.on(1, 'core rules') - agentAt - 0.4, ease: ease.linear });
  tl.tween(content, 1, { at: voice.on(1, 'the scene') - 0.3, dur: 0.4, ease: ease.enter });
  // the scene: solid walls rise; on "core rules" the back wall and its door
  tl.tween(build, 0.33, { at: voice.on(1, 'turns that'), dur: 1.8, ease: ease.linear });
  const hi = tl.channel('hi', 0);
  tl.tween(hi, 1, { at: voice.on(1, 'core rules'), dur: 0.4, ease: ease.enter });
  tl.tween(build, 0.6, { at: voice.on(1, 'core rules'), dur: 0.7, ease: ease.linear });
  tl.tween(ill, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });

  // ── 2: the engine runs it: flat blocks from the player's camera
  const engineAt = voice.on(2, 'engine');
  const engine = tl.channel('engine', 0);
  tl.tween(engine, 1, { at: engineAt, dur: 1.0, ease: ease.move });
  tl.tween(hi, 0, { at: engineAt, dur: 0.5, ease: ease.enter });
  // the code goes into the engine, and the whole solid courtyard is there
  tl.tween(build, 1, { at: engineAt + 0.5, dur: 0.6, ease: ease.linear });
  tl.tween(pshow, 1, { at: voice.on(2, 'draws each frame'), dur: 0.4, ease: ease.enter });
  // basic colors: each block one plain color; the rim flashes as it is said
  tl.tween(glow, 1, { at: voice.on(2, 'basic colors'), dur: 0.3, ease: ease.enter });
  tl.tween(glow, 0, { at: voice.on(2, 'basic colors') + 0.5, dur: 0.8, ease: ease.enter });
  const basic = tl.channel('basic', 0);
  tl.tween(basic, 1, { at: voice.on(2, 'basic colors'), dur: 0.4, ease: ease.enter });
  tl.tween(basic, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(cam, CAM0, { at: voice.on(2, 'seen'), dur: 1.4, ease: ease.move });

  // ── 3: where, how it moves, where the camera looks; and up close, nothing
  const where = tl.channel('where', 0);
  tl.tween(where, 1, { at: voice.on(3, 'where everything'), dur: 0.5, ease: ease.enter });
  const moves = tl.channel('moves', 0);
  tl.tween(moves, 1, { at: voice.on(3, 'how it moves'), dur: 0.5, ease: ease.enter });
  walk(1.2, { z: 2.8 }, voice.on(3, 'how it moves'), 1.1);
  const camL = tl.channel('camL', 0);
  tl.tween(camL, 1, { at: voice.on(3, 'camera'), dur: 0.5, ease: ease.enter });
  tl.tween(cam, { ...CAM0, z: -2.0, yaw: -0.07 }, { at: voice.on(3, 'camera'), dur: 0.9, ease: ease.move });
  tl.tween(cam, { ...CAM0, z: -2.0, yaw: 0 }, { at: voice.on(3, 'camera') + 0.9, dur: 0.7, ease: ease.move });
  tl.tween(engine, 2, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  for (const c of [where, moves, camL]) tl.tween(c, 0, { at: voice.on(3, 'They say'), dur: 0.5, ease: ease.enter });
  tl.tween(cam, NEAR_WALL, { at: voice.on(3, 'up close') - 0.6, dur: 1.2, ease: ease.move });
  const noTex = tl.channel('noTex', 0);
  tl.tween(noTex, 1, { at: voice.on(3, 'up close') + 0.4, dur: 0.5, ease: ease.enter });

  // ── 4: a video model paints over the blocks; textures, then light
  tl.tween(noTex, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(cam, { ...CAM0, z: -2.0 }, { at: voice.at(4), dur: 1.3, ease: ease.move });
  const brush = tl.channel('brush', 0);
  tl.tween(brush, 1, { at: voice.on(4, 'video model'), dur: 0.5, ease: ease.enter });
  tl.tween(paint, 1, { at: voice.on(4, 'paints'), dur: 0.5, ease: ease.move });
  tl.tween(paint, 2, { at: voice.on(4, 'over'), dur: 0.5, ease: ease.move });
  tl.tween(paint, 3, { at: voice.on(4, 'textures'), dur: 0.6, ease: ease.move });
  tl.tween(paint, 4, { at: voice.on(4, 'lighting'), dur: 0.6, ease: ease.move });
  tl.tween(pool, 1, { at: voice.on(4, 'lighting'), dur: 0.9, ease: ease.enter });

  // ── 5: one style picture, of a different scene
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(5, 'style picture'), dur: 0.6, ease: ease.pop });
  const cardGlow = tl.channel('cardGlow', 0);
  tl.tween(cardGlow, 1, { at: voice.on(5, 'charcoal'), dur: 0.4, ease: ease.enter });
  tl.tween(cardGlow, 0, { at: voice.on(5, 'knitted'), dur: 0.5, ease: ease.enter });
  // knitted textile is only an example: a small chip beside the one card, then gone
  const knit = tl.channel('knit', 0);
  tl.tween(knit, 1, { at: voice.on(5, 'knitted'), dur: 0.45, ease: ease.pop });
  tl.tween(knit, 0, { at: voice.on(5, 'That picture'), dur: 0.5, ease: ease.enter });
  const feed = tl.channel('feed', 0);
  tl.tween(feed, 1, { at: voice.on(5, 'charcoal') + 0.3, dur: 1.0, ease: ease.draw });
  const cardBig = tl.channel('cardBig', 0);
  tl.tween(cardBig, 1, { at: voice.on(5, 'completely different'), dur: 0.6, ease: ease.move });
  tl.tween(cardBig, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });

  // ── 6: code decides how it works; the video model decides how it looks
  tl.tween(feed, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(6, 'split'), dur: 0.8, ease: ease.draw });
  tl.tween(edge, 0, { at: voice.on(6, 'split'), dur: 0.5, ease: ease.enter });
  const works = tl.channel('works', 0);
  tl.tween(works, 1, { at: voice.on(6, 'how the game works'), dur: 0.5, ease: ease.enter });
  const looks = tl.channel('looks', 0);
  tl.tween(looks, 1, { at: voice.on(6, 'how it looks'), dur: 0.5, ease: ease.enter });

  // ── 7: a stream, one chunk at a time, keeping up with the player; "the painter" is the same brush, glowing
  const brushGlow = tl.channel('brushGlow', 0);
  for (const at of [voice.on(7, 'painter'), voice.on(9, 'painter')]) {
    tl.tween(brushGlow, 1, { at, dur: 0.3, ease: ease.enter });
    tl.tween(brushGlow, 0, { at: at + 1.1, dur: 0.8, ease: ease.enter });
  }
  const seam = tl.channel('seam', 0);
  tl.tween(seam, 1, { at: voice.on(7, 'one chunk'), dur: 0.4, ease: ease.enter });
  tl.tween(seam, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  for (const c of [split, works, looks]) tl.tween(c, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(edge, 1, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 1, { at: voice.on(7, 'one chunk'), dur: 0.5, ease: ease.enter });
  tl.tween(paint, 5, { at: voice.on(7, 'one chunk'), dur: 0.5, ease: ease.move });
  tl.tween(paint, 6, { at: voice.on(7, 'engine'), dur: 0.5, ease: ease.move });
  tl.tween(paint, 6.75, { at: voice.on(7, 'new blocks'), dur: 0.5, ease: ease.move });
  walk(1.0, { z: 3.8 }, voice.on(7, 'keeps up'), 0.8);

  // ── 8: the same style picture for every chunk; matched frame to frame
  tl.tween(stream, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  const threads = tl.channel('threads', 0);
  tl.tween(threads, 1, { at: voice.on(8, 'same style'), dur: 1.2, ease: ease.draw });
  const sameStyle = tl.channel('sameStyle', 0);
  tl.tween(sameStyle, 1, { at: voice.on(8, 'same style'), dur: 0.5, ease: ease.enter });
  tl.tween(peek, 1, { at: voice.on(8, 'matched'), dur: 0.7, ease: ease.move });
  walk(0.9, { x: 0.15, z: 4.7 }, voice.on(8, 'same moment') - 0.3, 0.9);
  const sameMoment = tl.channel('sameMoment', 0);
  tl.tween(sameMoment, 1, { at: voice.on(8, 'same moment'), dur: 0.5, ease: ease.enter });

  // ── 9: the blocks carry shape, motion and clothes; texture and light come from the picture
  for (const c of [threads, sameStyle, sameMoment, peek]) tl.tween(c, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: voice.on(9, 'blocks'), dur: 0.5, ease: ease.enter });
  // the stranger is already standing in the bare strip when "shapes" is said
  const sIn = voice.at(9) - 0.7;
  tl.set(sx, 6.2, sIn - 0.1);
  tl.set(sshow, 1, sIn - 0.05);
  const sTo = 4.35;
  tl.tween(sx, sTo, { at: sIn, dur: 1.5, ease: ease.enter });
  tl.tween(sphase, (6.2 - sTo) * STEP, { at: sIn, dur: 1.5, ease: ease.enter });
  tl.tween(sstride, 1, { at: sIn, dur: 0.15, ease: ease.enter });
  tl.tween(sstride, 0, { at: sIn + 1.2, dur: 0.3, ease: ease.enter });
  const blocksL = tl.channel('blocksL', 0);
  tl.tween(blocksL, 1, { at: voice.on(9, 'shapes'), dur: 0.5, ease: ease.enter });
  // shapes: the stranger's outlines glow; motion: an arrow; clothing colors: only the coat
  const outline = tl.channel('outline', 0);
  tl.tween(outline, 1, { at: voice.on(9, 'shapes'), dur: 0.4, ease: ease.enter });
  tl.tween(outline, 0, { at: voice.on(9, 'clothing'), dur: 0.4, ease: ease.enter });
  const arrow = tl.channel('arrow', 0);
  tl.tween(arrow, 1, { at: voice.on(9, 'motion'), dur: 0.5, ease: ease.draw });
  tl.tween(arrow, 0, { at: voice.on(9, 'clothing'), dur: 0.4, ease: ease.enter });
  // it turns toward the courtyard and takes a step, so the arrow points into the picture, not off its edge
  tl.tween(sh, -Math.PI * 0.62, { at: voice.on(9, 'motion'), dur: 0.8, ease: ease.move });
  tl.tween(sx, sTo - 0.25, { at: voice.on(9, 'motion'), dur: 0.8, ease: ease.move });
  tl.tween(sphase, (6.2 - sTo + 0.4) * STEP, { at: voice.on(9, 'motion'), dur: 0.8, ease: ease.move });
  tl.tween(sstride, 1, { at: voice.on(9, 'motion'), dur: 0.2, ease: ease.enter });
  tl.tween(sstride, 0, { at: voice.on(9, 'motion') + 0.6, dur: 0.2, ease: ease.enter });
  const coat = tl.channel('coat', 0);
  tl.tween(coat, 1, { at: voice.on(9, 'clothing colors'), dur: 0.5, ease: ease.enter });
  tl.tween(cardGlow, 1, { at: voice.on(9, 'Textures'), dur: 0.5, ease: ease.enter });
  const texL = tl.channel('texL', 0);
  tl.tween(texL, 1, { at: voice.on(9, 'Textures'), dur: 0.5, ease: ease.enter });

  return {
    tl,
    clock,
    place,
    rim,
    glow,
    content,
    build,
    solid,
    cam,
    paint,
    pool,
    edge,
    peek,
    px,
    pz,
    pphase,
    pstride,
    pshow,
    sx,
    sz,
    sh,
    sphase,
    sstride,
    sshow,
    write,
    settle,
    ill,
    sentenceOut,
    code,
    typed,
    hi,
    engine,
    where,
    moves,
    camL,
    noTex,
    brush,
    card,
    cardGlow,
    knit,
    feed,
    cardBig,
    split,
    works,
    looks,
    stream,
    threads,
    sameStyle,
    sameMoment,
    strip,
    blocksL,
    coat,
    texL,
    basic,
    brushGlow,
    seam,
    outline,
    arrow,
  };
}
const scene = buildScene();

/** A small pill label, readable over any picture. */
// the brush's name: the book calls the video model "the painter" from here on
const PAINTER = 'video model = the painter';
const PAINTER_W = PAINTER.length * 26 * 0.56 + 34;

function Pill({ x, y, text, color, o, size = 28, glow = 0 }: { x: number; y: number; text: string; color: string; o: number; size?: number; glow?: number }) {
  if (o <= 0) return null;
  const w = text.length * size * 0.56 + 34;
  return (
    <g opacity={o}>
      {glow > 0 ? <rect x={x - w / 2 - 8} y={y - size * 0.95 - 8} width={w + 16} height={size * 1.45 + 16} rx={size * 0.72 + 8} fill={color} opacity={0.25 * glow} /> : null}
      <rect x={x - w / 2} y={y - size * 0.95} width={w} height={size * 1.45} rx={size * 0.72} fill="#11141b" fillOpacity={0.9} stroke={color} strokeWidth={2} />
      <Label x={x} y={y} size={size} color={color}>
        {text}
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const pl = s.get(scene.place);
  const h = winH(pl.w);
  const sc = pl.w / WW;
  const camBase = s.get(scene.cam);
  const cam: Cam = { ...camBase, x: camBase.x + Math.sin(t * 0.31) * 0.28, yaw: camBase.yaw + Math.sin(t * 0.19) * 0.015 };
  const player = { x: s.get(scene.px), z: s.get(scene.pz), heading: 0, phase: s.get(scene.pphase), stride: s.get(scene.pstride), show: s.get(scene.pshow), wire: 0 };
  const stranger = { x: s.get(scene.sx), z: s.get(scene.sz), heading: s.get(scene.sh), phase: s.get(scene.sphase), stride: s.get(scene.sstride), show: s.get(scene.sshow) };
  const view = { cam, player, stranger, build: s.get(scene.build) };

  const paint = s.get(scene.paint);
  const write = s.get(scene.write);
  const settle = s.get(scene.settle);
  const sentenceOut = s.get(scene.sentenceOut);
  const shown = SENTENCE.slice(0, Math.round(write * SENTENCE.length));

  // engine: the code column folds into a gear
  const engine = s.get(scene.engine);
  const eu = clamp(engine);
  const engineO = engine <= 1 ? 1 : clamp(2 - engine);
  const codeO = s.get(scene.code) * (1 - eu);
  const gearO = clamp(eu * 2 - 0.6) * engineO;

  const card = s.get(scene.card);
  const cardS = CARD.s * (1 + s.get(scene.cardBig) * 0.22) * (0.6 + 0.4 * card);
  const cardW = 160 * cardS;
  const cardR: [number, number] = [CARD.x + cardW, CARD.y + cardW / 2];

  // the brush (the video model) rides the front of the wash, near the top of the window
  const brush = s.get(scene.brush);
  const brushGlow = s.get(scene.brushGlow);
  const [ex, ey] = winXY(pl, (paint / 8) * WW, 118);
  const seam = s.get(scene.seam);
  // the stranger's own faces, for its outline on "shapes"
  const outline = s.get(scene.outline);
  const arrow = s.get(scene.arrow);
  const sFaces = outline > 0 ? courtFaces(view).filter((f) => f.owner === 'stranger') : [];
  const sDir: [number, number] = [Math.sin(stranger.heading), Math.cos(stranger.heading)];
  const sA = project(cam, [stranger.x + sDir[0] * 0.45, 0.02, stranger.z + sDir[1] * 0.45]);
  const sB = project(cam, [stranger.x + sDir[0] * 1.9, 0.02, stranger.z + sDir[1] * 1.9]);
  const sAng = Math.atan2(sB.y - sA.y, sB.x - sA.x);

  const where = s.get(scene.where);
  const moves = s.get(scene.moves);
  const camL = s.get(scene.camL);
  const playerFoot = project(cam, [player.x, 0, player.z]);
  const arrowA = project(cam, [player.x, 0.02, player.z + 0.55]);
  const arrowB = project(cam, [player.x, 0.02, player.z + 2.3]);
  const marks: V3[] = [
    [-3.75, 0, 6.85],
    [-4.35, 0, 8.55],
    [4.15, 0, 9.55],
    [0, 0, 11.1],
  ];

  const threads = s.get(scene.threads);
  const peek = s.get(scene.peek);
  const pHead = project(cam, [player.x, 1.0, player.z]);
  const strip = s.get(scene.strip);
  const coat = s.get(scene.coat);
  const sHead = project(cam, [stranger.x, 1.1, stranger.z]);

  return (
    <g>
      <CourtDefs id={ID} />
      <Lamp id={ID} x={pl.x + pl.w / 2} y={pl.y + h / 2} w={pl.w} />
      <Window
        id={`${ID}-w`}
        defs={ID}
        x={pl.x}
        y={pl.y}
        w={pl.w}
        view={view}
        content={s.get(scene.content)}
        rim={s.get(scene.rim)}
        glow={s.get(scene.glow)}
        solid={s.get(scene.solid)}
        paint={paint}
        pool={s.get(scene.pool)}
        poolAt={POOL}
        edge={s.get(scene.edge)}
        wob={t * 1.7}
        peek={{ x: pHead.x, w: 150, o: peek }}
      >
        {/* the sentence */}
        {sentenceOut < 1 && write > 0 ? (
          <g opacity={1 - sentenceOut} transform={`translate(${WW / 2},${WH / 2 - settle * 10}) scale(${1 - sentenceOut * 0.4})`}>
            <text x={0} y={0} textAnchor="middle" fontFamily={colors.font.math} fontStyle="italic" fontSize={38} fill={INK}>
              {shown}
              {settle < 0.5 && write < 1 ? '|' : ''}
            </text>
          </g>
        ) : null}
        {/* where everything is: a tick at the foot of each block */}
        {where > 0
          ? marks.map((m, i) => {
              const q = project(cam, m);
              return (
                <g key={i} opacity={where} stroke={FRAME} strokeWidth={2.4} fill="none">
                  <circle cx={q.x} cy={q.y} r={9} />
                  <path d={`M${q.x - 16},${q.y}h8M${q.x + 8},${q.y}h8M${q.x},${q.y - 16}v8M${q.x},${q.y + 8}v8`} />
                </g>
              );
            })
          : null}
        {where > 0 ? (
          <g opacity={where} stroke={FRAME} strokeWidth={2.4} fill="none">
            <circle cx={playerFoot.x} cy={playerFoot.y} r={11} />
          </g>
        ) : null}
        {/* how it moves: an arrow on the floor ahead of the player */}
        {moves > 0 ? (
          <g opacity={moves}>
            <line x1={arrowA.x} y1={arrowA.y} x2={arrowB.x} y2={arrowB.y + 10} stroke={FRAME} strokeWidth={4} strokeLinecap="round" />
            <path d={`M${arrowB.x - 13},${arrowB.y + 14}L${arrowB.x},${arrowB.y - 6}L${arrowB.x + 13},${arrowB.y + 14}Z`} fill={FRAME} />
          </g>
        ) : null}
        {/* the stranger's bare strip */}
        {strip > 0 ? (
          <rect x={(6.75 / 8) * WW + 8} y={3} width={(1.25 / 8) * WW - 11} height={WH - 6} rx={12} fill="none" stroke={BLOCK} strokeWidth={3} opacity={strip} />
        ) : null}
        {/* each painted chunk ends in a thin bright seam, while the next slice of blocks is still bare */}
        {seam > 0
          ? Array.from({ length: Math.min(7, Math.floor(paint + 0.02)) }, (_, i) => (
              <g key={`seam${i}`} opacity={seam}>
                <rect x={((i + 1) * WW) / 8 - 9} y={0} width={18} height={WH} fill={FRAME} opacity={0.1} />
                <line x1={((i + 1) * WW) / 8} x2={((i + 1) * WW) / 8} y1={0} y2={WH} stroke={FRAME} strokeWidth={2} opacity={0.75} />
              </g>
            ))
          : null}
        {/* shapes: the stranger's block outlines */}
        {outline > 0 ? (
          <g fill="none" stroke={FRAME} strokeLinejoin="round" opacity={outline}>
            {sFaces.map((f, i) => (
              <path key={i} d={f.d} strokeWidth={2.4} />
            ))}
          </g>
        ) : null}
        {/* motion: an arrow on the floor, the way it walks */}
        {arrow > 0 ? (
          <g opacity={clamp(arrow * 1.5)} stroke={FRAME} fill={FRAME}>
            <line x1={sA.x} y1={sA.y} x2={sA.x + (sB.x - sA.x) * arrow} y2={sA.y + (sB.y - sA.y) * arrow} strokeWidth={4} strokeLinecap="round" />
            <path
              d="M0,-10L18,0L0,10Z"
              transform={`translate(${sA.x + (sB.x - sA.x) * arrow},${sA.y + (sB.y - sA.y) * arrow}) rotate(${(sAng * 180) / Math.PI})`}
              stroke="none"
            />
          </g>
        ) : null}
        {coat > 0 ? (
          <g fill="none" stroke="#5fbf6a">
            <ellipse cx={sHead.x} cy={sHead.y - 4} rx={34 + coat * 4} ry={52 + coat * 4} strokeWidth={3} opacity={0.9 * coat} />
            <ellipse cx={sHead.x} cy={sHead.y - 4} rx={44} ry={62} strokeWidth={6} opacity={0.2 * coat} />
          </g>
        ) : null}
      </Window>

      {/* split: works / looks */}
      {s.get(scene.split) > 0 ? (
        <line
          x1={pl.x + pl.w / 2}
          x2={pl.x + pl.w / 2}
          y1={pl.y}
          y2={pl.y + h * s.get(scene.split)}
          stroke={FRAME}
          strokeWidth={2.5}
        />
      ) : null}
      <Pill x={pl.x + pl.w * 0.75} y={pl.y + h - 34} text="works" color={CODE} o={s.get(scene.works)} />
      <Pill x={pl.x + pl.w * 0.25} y={pl.y + h - 34} text="looks" color={PAINT} o={s.get(scene.looks)} />
      {s.get(scene.works) > 0 ? (
        <rect x={pl.x + pl.w / 2 + 4} y={pl.y + 4} width={pl.w / 2 - 8} height={h - 8} rx={14} fill="none" stroke={CODE} strokeWidth={3} opacity={s.get(scene.works) * (1 - s.get(scene.looks) * 0.6)} />
      ) : null}
      {s.get(scene.looks) > 0 ? (
        <rect x={pl.x + 4} y={pl.y + 4} width={pl.w / 2 - 8} height={h - 8} rx={14} fill="none" stroke={PAINT} strokeWidth={3} opacity={s.get(scene.looks)} />
      ) : null}

      {/* the code column, typed by the coding agent, then folded into the engine */}
      <Label x={COL_X + 4} y={150} size={28} color={CODE} anchor="start" o={codeO}>
        coding agent
      </Label>
      <g transform={`translate(${COL_X + 100},300) scale(${1 - 0.8 * eu}) translate(${-(COL_X + 100)},-334)`}>
      <CodeColumn
        x={COL_X}
        y={190}
        w={200}
        lines={16}
        gap={18}
        typed={s.get(scene.typed)}
        hi={{ a: 9, b: 14, u: s.get(scene.hi) }}
        glow={s.get(scene.hi)}
        o={codeO}
      />
      </g>
      <Gear x={COL_X + 100} y={300} r={52} turn={t * 40} o={gearO} />
      <Label x={COL_X + 100} y={392} size={30} o={gearO}>
        engine
      </Label>
      <Label x={COL_X + 100} y={430} size={26} color={DIMTXT} o={gearO * s.get(scene.basic)}>
        basic colors
      </Label>

      {/* where / how it moves / camera labels */}
      <Label x={COL_X + 100} y={210} size={30} o={where}>
        where
      </Label>
      <Label x={COL_X + 100} y={300} size={30} o={moves}>
        how it moves
      </Label>
      <CameraGlyph x={COL_X + 100} y={372} s={1.4} o={camL} />
      <Label x={pl.x + pl.w / 2} y={pl.y + h / 2 + 12} size={40} o={s.get(scene.noTex)} color="#1a1e29" weight={700}>
        no texture
      </Label>

      {/* the style picture */}
      <StyleCard x={CARD.x} y={CARD.y} s={cardS} o={card} glow={s.get(scene.cardGlow)} />
      {/* knitted textile: only an example of another style, a small chip beside the one card */}
      {s.get(scene.knit) > 0 ? (
        <g opacity={clamp(s.get(scene.knit))} transform={`translate(${CARD.x + cardW + 18},${CARD.y + cardW / 2 + 18}) scale(${0.45 * (0.7 + 0.3 * s.get(scene.knit))})`}>
          <StyleCard x={0} y={0} knit={1} />
        </g>
      ) : null}
      <Label x={CARD.x + cardW + 18 + 36} y={CARD.y + cardW / 2 + 18 + 98} size={22} color={DIMTXT} o={clamp(s.get(scene.knit))}>
        e.g.
      </Label>
      <Label x={CARD.x + cardW / 2} y={CARD.y + cardW + 40} size={28} o={card}>
        style picture
      </Label>
      <Label x={CARD.x + cardW / 2} y={CARD.y + cardW + 76} size={26} color={DIMTXT} o={s.get(scene.texL)}>
        texture, light
      </Label>
      {/* its strokes feed the wash */}
      {s.get(scene.feed) > 0 ? (
        <path
          d={`M${cardR[0] + 6},${cardR[1]}C${cardR[0] + 120},${cardR[1]} ${ex - 80},${ey + 20} ${ex - 6},${ey + 20}`}
          fill="none"
          stroke={PAINT}
          strokeWidth={2.5}
          strokeDasharray="1 0"
          pathLength={1}
          strokeDashoffset={0}
          opacity={0.85}
          style={{ strokeDasharray: `${s.get(scene.feed)} 1` }}
        />
      ) : null}
      {/* the same picture threads to every painted slice */}
      {threads > 0
        ? Array.from({ length: 6 }, (_, i) => {
            const [tx, ty] = winXY(pl, (i + 0.5) * 100, 6);
            const u = clamp(threads * 1.6 - i * 0.09);
            return (
              <path
                key={i}
                d={`M${cardR[0] + 4},${CARD.y + 40}C${cardR[0] + 80},${CARD.y + 10} ${tx},${ty - 30} ${tx},${ty}`}
                fill="none"
                stroke={PAINT}
                strokeWidth={1.5}
                pathLength={1}
                style={{ strokeDasharray: `${u} 1` }}
                opacity={0.6}
              />
            );
          })
        : null}
      <Label x={CARD.x + cardW / 2} y={CARD.y + cardW + 112} size={26} color={PAINT} o={s.get(scene.sameStyle)}>
        same style
      </Label>
      <Pill x={pl.x + pHead.x * sc} y={pl.y + h - 40} text="same moment" color={INK} o={s.get(scene.sameMoment)} size={26} />

      {/* the brush at the front of the wash: the video model, also called the painter; it glows on "painter" */}
      <Glow x={ex} y={ey} r={70} color={PAINT} o={brush * brushGlow * 2.2} />
      <Brush x={ex + 4} y={ey + 6} s={0.9 + 0.1 * brushGlow} o={brush} rot={-25 + Math.sin(t * 2.2) * 6} />
      <Pill x={clamp(ex - 120, 40 + PAINTER_W / 2, 1240 - PAINTER_W / 2)} y={pl.y + 50} text={PAINTER} color={PAINT} o={brush} size={26} glow={brushGlow} />
      <Pill x={ex} y={pl.y + h - 36} text="chunk by chunk" color={PAINT} o={s.get(scene.stream)} size={26} />

      {/* blocks carry shape, motion, clothes */}
      <Pill x={pl.x + pl.w - 250} y={pl.y + h - 34} text="blocks: shape, motion, clothes" color={INK} o={s.get(scene.blocksL)} size={26} />

      <Label x={pl.x + pl.w} y={pl.y + h + 30} size={20} color={DIMTXT} anchor="end" weight={500} o={s.get(scene.ill)}>
        an example
      </Label>
    </g>
  );
}
export const vizScene = () => scene;

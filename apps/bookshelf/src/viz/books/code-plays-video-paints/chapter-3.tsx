// Code Plays, Video Paints, chapter 3: a stranger in a green coat is written, built and patched into the running game;
// the courtyard is seen through a depth map, a label map and flat blocks, and only the blocks keep the coat green.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BLOCK,
  CAM0,
  CHAR,
  CODE,
  COAT,
  CodeColumn,
  CourtDefs,
  DIMTXT,
  FRAME,
  INK,
  Label,
  Lamp,
  PAINT,
  PERSON_TAG,
  STATE,
  STEP,
  StyleCard,
  TAG_LEGEND,
  TickBox,
  UNTESTED,
  WH,
  WW,
  Window,
  clamp,
  placeAt,
  project,
  winH,
} from './cast';
import type { Actor, Cam, Mode, Place } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const NO = '#fb7185'; // trouble: what is not allowed
const ID = 'code-plays-video-paints-3';

const MAIN = placeAt(770, 290, 760);
const TOP = placeAt(770, 168, 400);
const BOT = placeAt(770, 413, 400);
const P8 = placeAt(850, 290, 660); // the window steps right to make room for the redraw
const CARD = { x: 64, y: 70, s: 1.0 };
const SLOT_Y = 210; // the slot of the left column: note card, character sheet, patch
const COLX = 190; // centre of the left column
// the stranger, standing at the courtyard's right edge
const STRANGER: Actor = { x: 3.2, z: 5.6, heading: -Math.PI * 0.8, phase: 0, stride: 0 };
// line 8: where the lifted frame lands as a thumbnail, is redrawn, and stays as the style picture
const STYLE = { x: 64, y: 54, w: 180 }; // the thumbnail, then the style picture: still more than a quarter of the window's width
const STYLE_TW = (STYLE.w * WW) / WH; // a window this wide is exactly as tall as the thumbnail
const THUMB = { x: 50, y: 352, w: 236 };

// The player keeps walking a small loop the whole chapter: the game is running.
const pathAt = (t: number): [number, number] => {
  const u = t * 0.22;
  return [1.25 * Math.sin(u), 3.1 + 0.85 * Math.sin(2 * u)];
};
const DT = 0.05;
const ARC: number[] = (() => {
  const out = [0];
  let [x0, z0] = pathAt(0);
  for (let t = DT; t <= 80; t += DT) {
    const [x, z] = pathAt(t);
    out.push(out[out.length - 1] + Math.hypot(x - x0, z - z0));
    x0 = x;
    z0 = z;
  }
  return out;
})();
function playerAt(t: number): Actor {
  const [x, z] = pathAt(t);
  const [x2, z2] = pathAt(t + 0.1);
  const i = Math.min(ARC.length - 1, Math.max(0, Math.floor(t / DT)));
  return { x, z, heading: Math.atan2(x2 - x, z2 - z), phase: ARC[i] * STEP, stride: 0.8 };
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const place = tl.channel<Place>('place', MAIN);
  const content = tl.channel('content', 0);
  tl.tween(content, 1, { at: 0, dur: 0.8, ease: ease.enter });
  const lens1 = tl.channel('lens1', 0);
  const lens2 = tl.channel('lens2', 0);
  const lens3 = tl.channel('lens3', 0);
  const paint = tl.channel('paint', 0);
  const pair = tl.channel('pair', 0);

  // the stranger stands at the right edge all chapter: first only called for (a dashed outline), then a wireframe,
  // then, when the patch lands, a solid block figure
  const sshow = tl.channel('sshow', 0);
  const swire = tl.channel('swire', 0);
  const ghost = tl.channel('ghost', 0);

  // ── 0: the story calls for a stranger; the style picture never showed one
  tl.tween(ghost, 1, { at: voice.on(0, 'stranger'), dur: 0.6, ease: ease.enter });
  const ill = tl.channel('ill', 0);
  tl.tween(ill, 1, { at: voice.on(0, 'stranger') + 0.3, dur: 0.5, ease: ease.enter });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(0, 'The style picture'), dur: 0.5, ease: ease.enter });
  const cardGlow = tl.channel('cardGlow', 0);
  tl.tween(cardGlow, 1, { at: voice.on(0, 'never'), dur: 0.35, ease: ease.enter });
  tl.tween(cardGlow, 0, { at: voice.on(0, 'never') + 0.9, dur: 0.6, ease: ease.enter });
  const noOne = tl.channel('noOne', 0);
  tl.tween(noOne, 1, { at: voice.on(0, 'never'), dur: 0.5, ease: ease.enter });
  // the card was only being talked about in this line
  tl.tween(card, 0, { at: voice.at(1) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(noOne, 0, { at: voice.at(1) + 0.2, dur: 0.5, ease: ease.enter });

  // ── 1: an agent reads how the player played, and writes the next stage of the plot
  tl.tween(ill, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  const note = tl.channel('note', 0);
  tl.tween(note, 1, { at: voice.on(1, 'One reads'), dur: 0.5, ease: ease.pop });
  const steps = tl.channel('steps', 0);
  tl.tween(steps, 1, { at: voice.on(1, 'how the player'), dur: 1.3, ease: ease.linear });
  const plot = tl.channel('plot', 0);
  tl.tween(plot, 1, { at: voice.on(1, 'next stage'), dur: 0.8, ease: ease.draw });

  // ── 2: a character sheet: simple 3D shapes, and the outfit's colours; the wireframe draws inside the outline
  tl.tween(steps, 2, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: voice.on(2, 'character sheet'), dur: 0.7, ease: ease.move });
  const shapes = tl.channel('shapes', 0);
  tl.tween(shapes, 1, { at: voice.on(2, 'simple shapes'), dur: 1.3, ease: ease.draw });
  tl.tween(swire, 1, { at: voice.on(2, 'simple shapes'), dur: 1.3, ease: ease.draw });
  const outfit = tl.channel('outfit', 0);
  tl.tween(outfit, 1, { at: voice.on(2, 'outfit colors'), dur: 0.6, ease: ease.enter });
  tl.tween(sshow, 0.4, { at: voice.on(2, 'outfit colors'), dur: 0.6, ease: ease.enter });

  // ── 3: the patch lands first; then the outline becomes the solid figure; then the box nobody ticked
  tl.tween(flip, 2, { at: voice.at(3), dur: 0.7, ease: ease.move });
  const patch = tl.channel('patch', 0);
  tl.tween(patch, 1, { at: voice.at(3) + 0.15, dur: 0.6, ease: ease.move });
  const patchHi = tl.channel('patchHi', 0);
  tl.tween(patchHi, 1, { at: voice.on(3, 'patches'), dur: 0.4, ease: ease.enter });
  const patchLine = tl.channel('patchLine', 0);
  tl.tween(patchLine, 1, { at: voice.on(3, 'patches'), dur: 0.6, ease: ease.draw });
  tl.tween(patchLine, 0, { at: voice.on(3, 'patches') + 1.3, dur: 0.5, ease: ease.enter });
  tl.tween(sshow, 1, { at: voice.on(3, 'patches') + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(ghost, 0, { at: voice.on(3, 'patches') + 0.4, dur: 0.8, ease: ease.enter });
  const noRestart = tl.channel('noRestart', 0);
  tl.tween(noRestart, 1, { at: voice.on(3, 'no restart'), dur: 0.5, ease: ease.enter });
  const untested = tl.channel('untested', 0);
  tl.tween(untested, 1, { at: voice.on(3, 'never checked'), dur: 0.5, ease: ease.pop });

  // ── 4: a depth map: distance only, no colour
  for (const c of [patch, noRestart, untested]) tl.tween(c, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(lens1, 1, { at: voice.on(4, 'depth map'), dur: 1.2, ease: ease.move });
  const depthL = tl.channel('depthL', 0);
  tl.tween(depthL, 1, { at: voice.on(4, 'depth map'), dur: 0.5, ease: ease.enter });
  const noColor = tl.channel('noColor', 0);
  tl.tween(noColor, 1, { at: voice.on(4, 'nothing about'), dur: 0.5, ease: ease.enter });

  // ── 5: a label map, with its legend: two people, one tag
  tl.tween(noColor, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  tl.tween(depthL, 0, { at: voice.on(5, 'label map'), dur: 0.4, ease: ease.enter });
  tl.tween(lens2, 1, { at: voice.on(5, 'label map'), dur: 1.2, ease: ease.move });
  const labelL = tl.channel('labelL', 0);
  tl.tween(labelL, 1, { at: voice.on(5, 'label map'), dur: 0.5, ease: ease.enter });
  const legend = tl.channel('legend', 0);
  tl.tween(legend, 1, { at: voice.on(5, 'tags'), dur: 1.3, ease: ease.linear });
  const person = tl.channel('person', 0);
  tl.tween(person, 1, { at: voice.on(5, 'same tag'), dur: 0.5, ease: ease.pop });

  // ── 6: the blocks keep the coat green, by design; the paint aims to keep it green
  for (const c of [person, labelL, legend]) tl.tween(c, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(lens3, 1, { at: voice.at(6) + 0.1, dur: 1.2, ease: ease.move });
  const keepL = tl.channel('keepL', 0);
  tl.tween(keepL, 1, { at: voice.on(6, 'keep'), dur: 0.5, ease: ease.enter });
  const design = tl.channel('design', 0);
  tl.tween(design, 1, { at: voice.on(6, 'design'), dur: 0.5, ease: ease.pop });
  const coat = tl.channel('coat', 0);
  tl.tween(coat, 1, { at: voice.on(6, 'green coat'), dur: 0.5, ease: ease.enter });
  const paintAt = voice.on(6, 'come out green');
  for (let i = 0; i < 8; i++) tl.tween(paint, i + 1, { at: paintAt + i * 0.3, dur: 0.28, ease: ease.move });
  tl.tween(coat, 0, { at: paintAt + 2.6, dur: 0.6, ease: ease.enter });

  // ── 7: it learned from pairs: rough blocks above, the polished clip below; both named, at full strength, until "become"
  tl.tween(keepL, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(design, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(pair, 1, { at: voice.at(7), dur: 1.0, ease: ease.move });
  const bracket = tl.channel('bracket', 0);
  tl.tween(bracket, 1, { at: voice.on(7, 'pairs'), dur: 0.6, ease: ease.draw });
  const pairL = tl.channel('pairL', 0);
  tl.tween(pairL, 1, { at: voice.at(7) + 0.2, dur: 0.4, ease: ease.enter });
  const pairEnd = voice.after(7, 'become');
  for (const c of [bracket, pairL]) tl.tween(c, 0, { at: pairEnd, dur: 0.4, ease: ease.enter });
  tl.tween(pair, 0, { at: pairEnd, dur: 0.9, ease: ease.move });

  // ── 8: a frame lifts out of the painted window as a thumbnail and may not be copied back; the window is the polished
  // clip, the thumbnail its style picture; the thumbnail's courtyard is redrawn, stroke by stroke, as the sailboat
  const LEAD = 0.3; // every cue starts just ahead of its word
  tl.tween(place, P8, { at: voice.at(8), dur: 1.2, ease: ease.move });
  const lift = tl.channel('lift', 0);
  const liftAt = voice.on(8, 'stops the painter copying') - LEAD;
  tl.tween(lift, 1, { at: liftAt, dur: 1.1, ease: ease.move });
  const copy = tl.channel('copy', 0);
  tl.tween(copy, 1, { at: liftAt + 0.7, dur: 0.6, ease: ease.draw });
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: voice.on(8, 'copying') - LEAD + 0.4, dur: 0.4, ease: ease.pop });
  const clipL = tl.channel('clipL', 0);
  tl.tween(clipL, 1, { at: voice.on(8, 'polished clip') - LEAD, dur: 0.45, ease: ease.enter });
  const styleL = tl.channel('styleL', 0);
  tl.tween(styleL, 1, { at: voice.on(8, 'style picture') - LEAD, dur: 0.45, ease: ease.enter });
  const frameL = tl.channel('frameL', 0);
  tl.tween(frameL, 1, { at: voice.on(8, 'a frame of that clip') - LEAD, dur: 0.45, ease: ease.enter });
  const redrawAt = voice.on(8, 'redrawn as a different scene') - LEAD;
  const redraw = tl.channel('redraw', 0);
  tl.tween(redraw, 1, { at: redrawAt, dur: voice.after(8, 'different scene') - redrawAt, ease: ease.move });
  for (const c of [copy, cross]) tl.tween(c, 0, { at: redrawAt, dur: 0.4, ease: ease.enter });
  const harborL = tl.channel('harborL', 0);
  tl.tween(frameL, 0, { at: voice.after(8, 'different scene') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(harborL, 1, { at: voice.after(8, 'different scene') - 0.1, dur: 0.4, ease: ease.enter });
  const pinAt = voice.on(8, 'So shape');
  tl.tween(clipL, 0, { at: pinAt, dur: 0.5, ease: ease.enter });
  const thumb = tl.channel('thumb', 0);
  tl.tween(thumb, 1, { at: pinAt + 0.3, dur: 0.5, ease: ease.enter });
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: voice.on(8, 'shape and clothing') + 0.2, dur: 0.8, ease: ease.draw });

  return {
    tl,
    clock,
    place,
    content,
    lens1,
    lens2,
    lens3,
    paint,
    pair,
    sshow,
    swire,
    ghost,
    ill,
    card,
    cardGlow,
    noOne,
    note,
    steps,
    plot,
    flip,
    shapes,
    outfit,
    patch,
    patchHi,
    patchLine,
    noRestart,
    untested,
    depthL,
    noColor,
    labelL,
    legend,
    person,
    keepL,
    design,
    coat,
    bracket,
    pairL,
    copy,
    cross,
    lift,
    clipL,
    styleL,
    frameL,
    redraw,
    harborL,
    thumb,
    thread,
  };
}
const scene = buildScene();

function Pill({ x, y, text, color, o, size = 26 }: { x: number; y: number; text: string; color: string; o: number; size?: number }) {
  if (o <= 0) return null;
  const w = text.length * size * 0.56 + 32;
  return (
    <g opacity={clamp(o)}>
      <rect x={x - w / 2} y={y - size * 0.95} width={w} height={size * 1.45} rx={size * 0.72} fill="#11141b" fillOpacity={0.92} stroke={color} strokeWidth={2} />
      <Label x={x} y={y} size={size} color={color}>
        {text}
      </Label>
    </g>
  );
}

/** a dark card in the left column */
function SlotCard({ x, y, w, h, o, sx = 1, children, color = STATE }: { x: number; y: number; w: number; h: number; o: number; sx?: number; children?: ReactNode; color?: string }) {
  if (o <= 0 || sx <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${x + w / 2},${y}) scale(${sx},1) translate(${-w / 2},0)`}>
      <rect width={w} height={h} rx={14} fill="#171b25" stroke={color} strokeWidth={2.5} />
      {children}
    </g>
  );
}

/** the stranger, front view, as the character sheet draws it */
function SheetFigure({ p, fill }: { p: number; fill: number }) {
  const boxes: [number, number, number, number, string][] = [
    [62, 20, 36, 34, '#c9ccd1'],
    [48, 58, 64, 70, COAT],
    [30, 62, 16, 60, COAT],
    [114, 62, 16, 60, COAT],
    [52, 130, 24, 64, '#8d929b'],
    [84, 130, 24, 64, '#8d929b'],
  ];
  return (
    <g>
      {boxes.map(([x, y, w, h, c], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={h} fill={c} opacity={fill * (c === COAT ? 1 : 0.85)} />
          <rect x={x} y={y} width={w} height={h} fill="none" stroke={FRAME} strokeWidth={2} pathLength={1} style={{ strokeDasharray: `${clamp(p * 1.6 - i * 0.1)} 1` }} />
        </g>
      ))}
    </g>
  );
}

/** The stranger as the story first calls for it: a dashed outline of head, body and legs, in window units. */
function GhostFigure({ cam, a, o }: { cam: Cam; a: Actor; o: number }) {
  if (o <= 0) return null;
  const parts: [number, number, number, number][] = [
    [-0.21, 0.21, 1.5, 1.92],
    [-0.5, 0.5, 0.7, 1.46],
    [-0.28, 0.28, 0, 0.7],
  ];
  return (
    <g opacity={o} fill={COAT} fillOpacity={0.08} stroke={COAT} strokeWidth={2.6} strokeDasharray="7 5">
      {parts.map(([x0, x1, y0, y1], i) => {
        const p = project(cam, [a.x + x0, y1, a.z]);
        const q = project(cam, [a.x + x1, y0, a.z]);
        return <rect key={i} x={p.x} y={p.y} width={q.x - p.x} height={q.y - p.y} rx={3} />;
      })}
    </g>
  );
}

/** a point on a cubic Bézier */
function bez(p: number[][], u: number): [number, number] {
  const v = 1 - u;
  const w = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
  return [w.reduce((a, k, i) => a + k * p[i][0], 0), w.reduce((a, k, i) => a + k * p[i][1], 0)];
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const cam: Cam = { ...CAM0, x: CAM0.x + Math.sin(t * 0.3) * 0.25, yaw: Math.sin(t * 0.2) * 0.014 };
  const player = playerAt(t);
  const stranger: Actor = { ...STRANGER, show: s.get(scene.sshow), wire: s.get(scene.swire) };
  const view = { cam, player, stranger };

  // which way of seeing is under, and which is sliding in
  const l1 = s.get(scene.lens1);
  const l2 = s.get(scene.lens2);
  const l3 = s.get(scene.lens3);
  let base: Mode = 'flat';
  let lens: { mode: Mode; p: number } | undefined;
  if (l3 > 0) {
    base = l3 >= 1 ? 'flat' : 'label';
    lens = l3 < 1 ? { mode: 'flat', p: l3 } : undefined;
  } else if (l2 > 0) {
    base = l2 >= 1 ? 'label' : 'depth';
    lens = l2 < 1 ? { mode: 'label', p: l2 } : undefined;
  } else if (l1 > 0) {
    base = l1 >= 1 ? 'depth' : 'flat';
    lens = l1 < 1 ? { mode: 'depth', p: l1 } : undefined;
  }

  const pair = s.get(scene.pair);
  const lerpP = (a: Place, b: Place, u: number): Place => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, w: a.w + (b.w - a.w) * u });
  const pl = s.get(scene.place);
  const topP = lerpP(pl, TOP, pair);
  const botP = lerpP(pl, BOT, pair);
  const h = winH(pl.w);
  const toStage = (p: { x: number; y: number }, at: Place = pl): [number, number] => [at.x + (p.x * at.w) / WW, at.y + (p.y * at.w) / WW];

  const sHead = project(cam, [stranger.x, 2.15, stranger.z]);
  const pHead = project(cam, [player.x, 2.15, player.z]);
  const sMid = project(cam, [stranger.x, 1.1, stranger.z]);
  const [shx, shy] = toStage(sHead);
  const [phx, phy] = toStage(pHead);

  // footprints: where the player has been, replayed
  const steps = s.get(scene.steps);
  const stepsO = steps <= 1 ? 1 : clamp(2 - steps);
  const prints = [] as { x: number; y: number; rx: number; ry: number; o: number }[];
  if (steps > 0) {
    for (let k = 1; k <= 12; k++) {
      const tt = t - k * 0.55;
      const [x, z] = pathAt(tt);
      const [x2, z2] = pathAt(tt + 0.1);
      const hd = Math.atan2(x2 - x, z2 - z);
      const side = k % 2 ? 0.14 : -0.14;
      const fx = x + Math.cos(hd) * side;
      const fz = z - Math.sin(hd) * side;
      const q = project(cam, [fx, 0.01, fz]);
      const u = clamp(steps * 13 - (13 - k));
      prints.push({ x: q.x, y: q.y, rx: 60 / q.z, ry: 26 / q.z, o: u * (1 - k / 14) });
    }
  }

  // the left column
  const flip = s.get(scene.flip);
  const noteSX = flip <= 0.5 ? 1 - flip * 2 : 0;
  const sheetSX = flip > 0.5 && flip <= 1.5 ? (flip <= 1 ? (flip - 0.5) * 2 : 1 - (flip - 1) * 2) : 0;
  const sheetO = flip > 0.5 && flip < 1.5 ? 1 : 0;
  const card = s.get(scene.card);
  const cardW = 160 * CARD.s;
  const mainPaint = s.get(scene.paint);
  const legend = s.get(scene.legend);

  // line 8
  const copy = s.get(scene.copy);
  const cross = s.get(scene.cross);
  const lift = s.get(scene.lift);
  const redraw = s.get(scene.redraw);
  const thumb = s.get(scene.thumb);
  const thread = s.get(scene.thread);
  // the lifted frame: a copy of the painted window that shrinks into a square thumbnail, where the style picture sits
  const liftW = pl.w + (STYLE_TW - pl.w) * lift;
  const liftH = winH(liftW);
  const liftCX = pl.x + pl.w / 2 + (STYLE.x + STYLE.w / 2 - pl.x - pl.w / 2) * lift;
  const liftCY = pl.y + h / 2 + (STYLE.y + STYLE.w / 2 - pl.y - h / 2) * lift;
  const cropW = liftW + (liftH - liftW) * lift; // the crop narrows from the whole frame to a square
  // the copy arrow: from the thumbnail back into the window, struck out
  const copyP = [
    [STYLE.x + STYLE.w + 10, STYLE.y + 74],
    [STYLE.x + STYLE.w + 120, STYLE.y + 44],
    [pl.x - 90, pl.y + 30],
    [pl.x + 70, pl.y + 72],
  ];
  const XC = bez(copyP, 0.42);
  const copyEnd = bez(copyP, 1);
  const copyPre = bez(copyP, 0.96);
  const copyAng = (Math.atan2(copyEnd[1] - copyPre[1], copyEnd[0] - copyPre[0]) * 180) / Math.PI;
  // the redraw: charcoal strokes sweep left to right across the thumbnail; behind them is the sailboat
  const sweepX = STYLE.x - 16 + redraw * (STYLE.w + 32);
  const sweepMarks: string[] = [];
  if (redraw > 0 && redraw < 1)
    for (let k = 0; k < 9; k++) {
      const y0 = STYLE.y + 4 + k * 20;
      sweepMarks.push(`M${(sweepX + 6 + Math.sin(k * 2.1 + redraw * 9) * 5).toFixed(1)},${y0}l-16,24`);
      sweepMarks.push(`M${(sweepX - 6 + Math.sin(k * 1.3 + redraw * 7) * 4).toFixed(1)},${y0 + 6}l-12,18`);
    }
  const [tx1, ty1] = [THUMB.x + THUMB.w, THUMB.y + winH(THUMB.w) / 2];
  const [tx2, ty2] = toStage(sMid);

  return (
    <g>
      <CourtDefs id={ID} />
      <Lamp id={ID} x={pl.x + pl.w / 2} y={pl.y + h / 2} w={pl.w} />
      {/* the rough half of a training pair rises out of the window */}
      {pair > 0 ? <Window id={`${ID}-top`} defs={ID} x={topP.x} y={topP.y} w={topP.w} view={view} base="flat" wob={t} /> : null}
      <Window
        id={`${ID}-w`}
        defs={ID}
        x={botP.x}
        y={botP.y}
        w={botP.w}
        view={view}
        content={s.get(scene.content)}
        base={base}
        lens={lens}
        paint={mainPaint}
        edge={mainPaint < 8 ? 1 : 0}
        wob={t * 1.7}
      >
        {prints.map((p, i) => (
          <ellipse key={i} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={STATE} opacity={p.o * stepsO * 0.85} />
        ))}
        <GhostFigure cam={cam} a={stranger} o={s.get(scene.ghost)} />
      </Window>
      <Label x={pl.x + pl.w} y={pl.y + h + 32} size={22} color={DIMTXT} anchor="end" weight={500} o={s.get(scene.ill)}>
        an example
      </Label>

      {/* the style picture: only a boat. Nothing joins it to the stranger */}
      <StyleCard x={CARD.x} y={CARD.y} s={CARD.s} o={card} glow={s.get(scene.cardGlow)} />
      <Label x={CARD.x + cardW / 2} y={CARD.y + cardW + 34} size={26} o={card}>
        style picture
      </Label>
      <Label x={CARD.x + cardW / 2} y={CARD.y + cardW + 66} size={24} color={DIMTXT} o={s.get(scene.noOne)}>
        no stranger in it
      </Label>

      {/* the narrative agent's note card */}
      <Label x={COLX} y={SLOT_Y - 22} size={28} color={STATE} o={s.get(scene.note) * noteSX}>
        narrative agent
      </Label>
      <SlotCard x={COLX - 110} y={SLOT_Y} w={220} h={170} o={s.get(scene.note)} sx={noteSX}>
        {[150, 120, 170, 90].map((w, i) => (
          <rect key={i} x={22} y={28 + i * 24} width={w} height={8} rx={4} fill={INK} opacity={0.35} />
        ))}
        <rect x={22} y={28 + 4 * 24} width={150 * s.get(scene.plot)} height={10} rx={5} fill={STATE} />
      </SlotCard>
      {/* the character sheet */}
      <SlotCard x={COLX - 90} y={SLOT_Y - 10} w={180} h={220} o={sheetO} sx={sheetSX} color={COAT}>
        <g transform="translate(10,12)">
          <SheetFigure p={s.get(scene.shapes)} fill={s.get(scene.outfit)} />
        </g>
      </SlotCard>
      <Label x={COLX} y={SLOT_Y + 250} size={26} o={sheetO * sheetSX * s.get(scene.shapes)}>
        shape + outfit colors
      </Label>
      {/* the patch, which lands in the running game, and the box nobody ticked */}
      <Label x={COLX} y={SLOT_Y - 22} size={26} color={CODE} o={s.get(scene.noRestart)}>
        patch, no restart
      </Label>
      <CodeColumn
        x={COLX - 100 - (1 - s.get(scene.patch)) * 60}
        y={SLOT_Y + 14}
        w={170}
        lines={7}
        gap={20}
        typed={s.get(scene.patch)}
        hi={{ a: 2, b: 5, u: s.get(scene.patchHi) }}
        glow={s.get(scene.patchHi)}
        o={s.get(scene.patch)}
      />
      {s.get(scene.patchLine) > 0 ? (
        <path
          d={`M${COLX + 80},${SLOT_Y + 70}C${COLX + 200},${SLOT_Y + 40} ${shx - 140},${shy + 10} ${shx - 34},${shy + 40}`}
          fill="none"
          stroke={CODE}
          strokeWidth={3}
          pathLength={1}
          style={{ strokeDasharray: `${s.get(scene.patchLine)} 1` }}
          opacity={clamp(s.get(scene.patch))}
        />
      ) : null}
      <TickBox x={COLX - 84} y={SLOT_Y + 190} s={34} o={s.get(scene.untested)} />
      <Label x={COLX - 56} y={SLOT_Y + 199} size={26} color={UNTESTED} anchor="start" o={s.get(scene.untested)}>
        not tested
      </Label>

      {/* the three ways of seeing */}
      <Label x={COLX} y={160} size={36} o={s.get(scene.depthL)}>
        depth map
      </Label>
      <Pill x={shx} y={shy - 14} text="no color" color={INK} o={s.get(scene.noColor)} />
      <Label x={COLX} y={160} size={36} o={s.get(scene.labelL)}>
        label map
      </Label>
      {/* its legend: the tag colours on the stage, named */}
      {TAG_LEGEND.map(([name, color], i) => {
        const u = clamp(legend * (TAG_LEGEND.length + 1) - i);
        return u > 0 ? (
          <g key={name} opacity={u} transform={`translate(${COLX - 70},${214 + i * 50})`}>
            <rect x={0} y={-24} width={34} height={34} rx={6} fill={color} stroke={FRAME} strokeOpacity={0.4} strokeWidth={1.5} />
            <Label x={50} y={2} size={28} anchor="start" color={INK}>
              {name}
            </Label>
          </g>
        ) : null;
      })}
      <Pill x={shx} y={shy - 14} text="person" color={PERSON_TAG} o={s.get(scene.person)} />
      <Pill x={phx} y={phy - 14} text="person" color={PERSON_TAG} o={s.get(scene.person)} />
      <Label x={COLX} y={190} size={32} o={s.get(scene.keepL)}>
        blocks keep
      </Label>
      <Label x={COLX} y={230} size={32} o={s.get(scene.keepL)}>
        the color
      </Label>
      <Pill x={COLX} y={292} text="by design" color={UNTESTED} o={s.get(scene.design)} />
      {s.get(scene.coat) > 0 ? (
        <g fill="none" stroke={COAT} opacity={s.get(scene.coat)}>
          <ellipse cx={toStage(sMid)[0]} cy={toStage(sMid)[1] - 6} rx={34} ry={54} strokeWidth={3} />
          <ellipse cx={toStage(sMid)[0]} cy={toStage(sMid)[1] - 6} rx={44} ry={64} strokeWidth={7} opacity={0.2} />
        </g>
      ) : null}

      {/* a training pair, each half named beside it */}
      {s.get(scene.bracket) > 0 ? (
        <path
          d={`M${TOP.x - 14},${TOP.y + 10}h-18V${BOT.y + winH(BOT.w) - 10}h18`}
          fill="none"
          stroke={FRAME}
          strokeWidth={3}
          pathLength={1}
          style={{ strokeDasharray: `${s.get(scene.bracket)} 1` }}
        />
      ) : null}
      <Label x={TOP.x - 56} y={TOP.y + winH(TOP.w) / 2 + 10} size={32} anchor="end" color={INK} o={s.get(scene.pairL)}>
        blocks
      </Label>
      <Label x={TOP.x - 56} y={BOT.y + winH(BOT.w) / 2 + 10} size={32} anchor="end" color={INK} o={s.get(scene.pairL)}>
        polished
      </Label>

      {/* line 8: the large window is the polished clip */}
      <Label x={pl.x} y={pl.y - 16} size={26} anchor="start" o={s.get(scene.clipL)}>
        polished clip
      </Label>
      {/* a frame lifts out of it as a thumbnail */}
      {lift > 0 && redraw < 1 ? (
        <g>
          <defs>
            <clipPath id={`${ID}-crop`}>
              <rect x={liftCX - cropW / 2} y={liftCY - liftH / 2} width={cropW} height={liftH} rx={6 + 12 * (1 - lift)} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${ID}-crop)`}>
            <Window id={`${ID}-lift`} defs={ID} x={liftCX - liftW / 2} y={liftCY - liftH / 2} w={liftW} view={view} paint={8} edge={0} opacity={clamp(lift * 5)} />
          </g>
          <rect x={liftCX - cropW / 2} y={liftCY - liftH / 2} width={cropW} height={liftH} rx={6} fill="none" stroke="#8a7f70" strokeWidth={2} opacity={clamp(lift * 2 - 1)} />
        </g>
      ) : null}
      {/* the painter may not copy it back into the window */}
      {copy > 0 ? (
        <g>
          <path
            d={`M${copyP[0][0]},${copyP[0][1]}C${copyP[1][0]},${copyP[1][1]} ${copyP[2][0]},${copyP[2][1]} ${copyP[3][0]},${copyP[3][1]}`}
            fill="none"
            stroke={INK}
            strokeWidth={3}
            pathLength={1}
            style={{ strokeDasharray: `${copy} 1` }}
          />
          <path d="M-16,-9L0,0L-16,9" fill="none" stroke={INK} strokeWidth={3} transform={`translate(${copyEnd[0]},${copyEnd[1]}) rotate(${copyAng})`} opacity={clamp(copy * 2 - 1)} />
        </g>
      ) : null}
      {cross > 0 ? (
        <g stroke={NO} strokeWidth={5} strokeLinecap="round" opacity={cross}>
          <path d={`M${XC[0] - 18},${XC[1] - 18}l36,36M${XC[0] + 18},${XC[1] - 18}l-36,36`} />
        </g>
      ) : null}
      <Label x={XC[0]} y={XC[1] - 32} size={24} color={NO} o={cross}>
        no copying
      </Label>
      {/* redrawn as a different scene: the sailboat appears only behind the sweeping charcoal strokes */}
      {redraw > 0 ? (
        <g>
          <defs>
            <clipPath id={`${ID}-sweep`}>
              <rect x={STYLE.x - 20} y={STYLE.y - 20} width={Math.max(0, sweepX - STYLE.x + 20)} height={STYLE.w + 40} />
            </clipPath>
          </defs>
          <g clipPath={redraw < 1 ? `url(#${ID}-sweep)` : undefined}>
            <StyleCard x={STYLE.x} y={STYLE.y} s={STYLE.w / 160} glow={0} />
          </g>
          {redraw < 1 ? (
            <g>
              <rect x={sweepX - 3} y={STYLE.y} width={6} height={STYLE.w} fill={PAINT} opacity={0.75} />
              <path d={sweepMarks.join('')} stroke={CHAR} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
            </g>
          ) : null}
        </g>
      ) : null}
      <Label x={STYLE.x + STYLE.w / 2} y={STYLE.y + STYLE.w + 34} size={28} o={s.get(scene.styleL)}>
        style picture
      </Label>
      <Label x={STYLE.x + STYLE.w / 2} y={STYLE.y + STYLE.w + 64} size={22} color={DIMTXT} weight={500} o={s.get(scene.frameL)}>
        a frame of that clip
      </Label>
      <Label x={STYLE.x + STYLE.w / 2} y={STYLE.y + STYLE.w + 64} size={22} color={DIMTXT} weight={500} o={s.get(scene.harborL)}>
        an example
      </Label>

      {/* the blocks give the window its shape and clothing colour */}
      {thumb > 0 ? <Window id={`${ID}-thumb`} defs={ID} x={THUMB.x} y={THUMB.y} w={THUMB.w} view={view} opacity={thumb} glow={thread} glowColor={BLOCK} /> : null}
      <Label x={THUMB.x + THUMB.w / 2} y={THUMB.y - 14} size={26} color="#c3cad8" o={thumb}>
        blocks
      </Label>
      {thread > 0 ? (
        <g>
          <path d={`M${tx1 + 6},${ty1}C${tx1 + 120},${ty1} ${tx2 - 160},${ty2 + 40} ${tx2 - 34},${ty2}`} fill="none" stroke={COAT} strokeWidth={9} opacity={0.16 * thread} />
          <path
            d={`M${tx1 + 6},${ty1}C${tx1 + 120},${ty1} ${tx2 - 160},${ty2 + 40} ${tx2 - 34},${ty2}`}
            fill="none"
            stroke={COAT}
            strokeWidth={3}
            pathLength={1}
            style={{ strokeDasharray: `${thread} 1` }}
          />
        </g>
      ) : null}
    </g>
  );
}
export const vizScene = () => scene;

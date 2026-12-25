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
// the stranger, standing on open floor at the courtyard's right, level with the player and clear of the bench
const STRANGER: Actor = { x: 3.25, z: 2.4, heading: -Math.PI * 0.8, phase: 0, stride: 0 };
// line 8: the lifted courtyard frame lands on the left and stays; the style slot beside it, where that frame is redrawn
// as a lighthouse on a rock
const FR = { x: 48, y: 122, w: 150 };
const FR_TW = (FR.w * WW) / WH; // a window this wide is exactly as tall as the square
const STYLE = { x: 300, y: 116, w: 160 };
const THUMB = { x: 50, y: 372, w: 236 };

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
  const notBuilt = tl.channel('notBuilt', 0);
  tl.tween(notBuilt, 1, { at: voice.on(0, 'stranger') + 0.3, dur: 0.5, ease: ease.enter });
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
  tl.tween(card, 0, { at: voice.end(0) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(noOne, 0, { at: voice.end(0) + 0.3, dur: 0.5, ease: ease.enter });

  // ── 1: an agent reads how the player played, and writes the next stage of the plot
  tl.tween(ill, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  const note = tl.channel('note', 0);
  tl.tween(note, 1, { at: voice.on(1, 'A narrative agent'), dur: 0.5, ease: ease.pop });
  // the player's track replays at the feet, named, and a thin line runs from it to the agent's card, which reads it
  const readsAt = voice.on(1, 'reads');
  const steps = tl.channel('steps', 0);
  tl.tween(steps, 1, { at: readsAt, dur: 1.3, ease: ease.linear });
  const trackL = tl.channel('trackL', 0);
  tl.tween(trackL, 1, { at: readsAt + 0.5, dur: 0.45, ease: ease.enter });
  const readLine = tl.channel('readLine', 0);
  tl.tween(readLine, 1, { at: readsAt + 0.3, dur: 0.8, ease: ease.draw });
  const plot = tl.channel('plot', 0);
  tl.tween(plot, 1, { at: voice.on(1, 'next stage'), dur: 0.8, ease: ease.draw });

  // ── 2: a character sheet: simple 3D shapes, and the outfit's colours; the wireframe draws inside the outline
  tl.tween(steps, 2, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: voice.on(2, 'character sheet'), dur: 0.7, ease: ease.move });
  const shapes = tl.channel('shapes', 0);
  // the wireframe and the coat's green are drawn on the card only; in the window the stranger stays a dashed outline
  tl.tween(shapes, 1, { at: voice.on(2, 'simple shapes'), dur: 1.3, ease: ease.draw });
  const outfit = tl.channel('outfit', 0);
  tl.tween(outfit, 1, { at: voice.on(2, 'outfit colors'), dur: 0.6, ease: ease.enter });

  // ── 3: the patch lands first; then the outline becomes the solid figure; then the box nobody ticked
  // the sheet turns away as the patch slides in on "patches the running game"; its arc reaches the dashed outline, and
  // only on "add them" does the outline fill as the solid green-coated figure
  const patchAt = voice.on(3, 'patches the running game');
  tl.tween(flip, 2, { at: patchAt - 0.35, dur: 0.7, ease: ease.move });
  const patch = tl.channel('patch', 0);
  tl.tween(patch, 1, { at: patchAt, dur: 0.6, ease: ease.move });
  const patchHi = tl.channel('patchHi', 0);
  tl.tween(patchHi, 1, { at: patchAt, dur: 0.4, ease: ease.enter });
  const patchLine = tl.channel('patchLine', 0);
  tl.tween(patchLine, 1, { at: patchAt + 0.2, dur: 0.7, ease: ease.draw });
  const addAt = voice.on(3, 'add them');
  tl.tween(patchLine, 0, { at: addAt + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(swire, 1, { at: addAt, dur: 0.5, ease: ease.draw });
  tl.tween(sshow, 1, { at: addAt + 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 0, { at: addAt + 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(notBuilt, 0, { at: addAt, dur: 0.4, ease: ease.enter });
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
  // "by design" over the stranger in the frame, and the paint comes in under it; on "doesn't test that" the empty
  // dotted box of line 3 comes up beside it, and both stay to the end of the line
  const design = tl.channel('design', 0);
  tl.tween(design, 1, { at: voice.on(6, 'By design'), dur: 0.5, ease: ease.pop });
  const notTest6 = tl.channel('notTest6', 0);
  tl.tween(notTest6, 1, { at: voice.on(6, "doesn't test that"), dur: 0.5, ease: ease.pop });
  const coat = tl.channel('coat', 0);
  tl.tween(coat, 1, { at: voice.on(6, 'green coat'), dur: 0.5, ease: ease.enter });
  const paintAt = voice.on(6, 'come out green');
  for (let i = 0; i < 8; i++) tl.tween(paint, i + 1, { at: paintAt + i * 0.3, dur: 0.28, ease: ease.move });
  tl.tween(coat, 0, { at: paintAt + 2.6, dur: 0.6, ease: ease.enter });

  // ── 7: it learned from pairs: rough blocks above, the polished clip below; both named, at full strength, until "become"
  tl.tween(keepL, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(design, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(notTest6, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(pair, 1, { at: voice.at(7), dur: 1.0, ease: ease.move });
  const bracket = tl.channel('bracket', 0);
  tl.tween(bracket, 1, { at: voice.on(7, 'pairs'), dur: 0.6, ease: ease.draw });
  const pairL = tl.channel('pairL', 0);
  tl.tween(pairL, 1, { at: voice.at(7) + 0.2, dur: 0.4, ease: ease.enter });
  const pairEnd = voice.after(7, 'become');
  for (const c of [bracket, pairL]) tl.tween(c, 0, { at: pairEnd, dur: 0.4, ease: ease.enter });
  tl.tween(pair, 0, { at: pairEnd, dur: 0.9, ease: ease.move });

  // ── 8: the big window is the polished clip. On "style picture" an empty square slot comes up, labelled on the word.
  // On "a frame" a frame lifts out of the big window and lands as a small square beside the slot, a frame of that clip,
  // which stays unchanged. On "redrawn" a lighthouse on a rock is drawn into the slot stroke by stroke, until "different
  // scene" has been said; only then does the arrow "that frame, redrawn" come up between them. Then, on "stops the
  // painter copying", the copy arrow into the window is struck out; on "shape and clothing color" the blocks' green
  // thread glows.
  const a8 = voice.at(8);
  tl.tween(place, P8, { at: a8, dur: 1.2, ease: ease.move });
  tl.tween(ill, 1, { at: a8 + 1.0, dur: 0.5, ease: ease.enter });
  const slot = tl.channel('slot', 0);
  const styleL = tl.channel('styleL', 0);
  const slotAt = voice.on(8, 'style picture');
  tl.tween(slot, 1, { at: slotAt, dur: 0.4, ease: ease.pop });
  tl.tween(styleL, 1, { at: slotAt, dur: 0.35, ease: ease.enter });
  const lift = tl.channel('lift', 0);
  const liftAt = voice.on(8, 'a frame');
  tl.tween(lift, 1, { at: liftAt, dur: 0.9, ease: ease.move });
  const frameL = tl.channel('frameL', 0);
  tl.tween(frameL, 1, { at: liftAt + 0.8, dur: 0.35, ease: ease.enter });
  const clipL = tl.channel('clipL', 0);
  tl.tween(clipL, 1, { at: voice.on(8, 'polished clip'), dur: 0.45, ease: ease.enter });
  // redrawn as a different scene: in the slot beside the courtyard frame, which stays, a lighthouse on a rock is drawn
  // in the same charcoal, stroke by stroke, until "different scene" has been said; the arrow comes only then
  const redrawAt = voice.on(8, 'redrawn');
  const drawnAt = voice.after(8, 'different scene');
  const redraw = tl.channel('redraw', 0);
  tl.tween(redraw, 1, { at: redrawAt, dur: drawnAt - redrawAt, ease: ease.linear });
  const arrowR = tl.channel('arrowR', 0);
  tl.tween(arrowR, 1, { at: drawnAt, dur: 0.5, ease: ease.draw });
  const copy = tl.channel('copy', 0);
  tl.tween(copy, 1, { at: voice.on(8, 'stops the painter'), dur: 0.7, ease: ease.draw });
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: voice.on(8, 'copying'), dur: 0.4, ease: ease.pop });
  const copyOut = voice.after(8, 'people') + 0.15;
  for (const c of [copy, cross]) tl.tween(c, 0, { at: copyOut, dur: 0.4, ease: ease.enter });
  const thumb = tl.channel('thumb', 0);
  tl.tween(thumb, 1, { at: copyOut + 0.1, dur: 0.5, ease: ease.enter });
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: voice.on(8, 'shape and clothing color'), dur: 0.8, ease: ease.draw });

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
    notBuilt,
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
    liftAt,
    slot,
    clipL,
    styleL,
    frameL,
    redraw,
    arrowR,
    trackL,
    readLine,
    notTest6,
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

// the outline of a standing person, front on, in the block figure's own measures: head, shoulders, arms hanging, legs
const SILHOUETTE: [number, number][] = [
  [0.28, 0], [0.28, 0.7], [0.33, 0.7], [0.33, 1.34], [0.37, 1.34], [0.37, 0.8], [0.5, 0.8], [0.5, 1.46], [0.12, 1.46],
  [0.12, 1.5], [0.21, 1.5], [0.21, 1.92], [-0.21, 1.92], [-0.21, 1.5], [-0.12, 1.5], [-0.12, 1.46], [-0.5, 1.46],
  [-0.5, 0.8], [-0.37, 0.8], [-0.37, 1.34], [-0.33, 1.34], [-0.33, 0.7], [-0.28, 0.7], [-0.28, 0], [-0.04, 0],
  [-0.04, 0.66], [0.04, 0.66], [0.04, 0],
];

/** The stranger as the story first calls for it: a dashed person-shaped outline, as tall as the player, in window
 * units; under it, what it is. */
function GhostFigure({ cam, a, o, label }: { cam: Cam; a: Actor; o: number; label: number }) {
  if (o <= 0) return null;
  const pts = SILHOUETTE.map(([x, y]) => project(cam, [a.x + x, y, a.z]));
  const foot = project(cam, [a.x, 0, a.z]);
  const lx = Math.min(foot.x, WW - 84);
  return (
    <g opacity={o}>
      <path
        d={`M${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}Z`}
        fill={COAT}
        fillOpacity={0.1}
        stroke={COAT}
        strokeWidth={2.8}
        strokeDasharray="8 5"
        strokeLinejoin="round"
      />
      {label > 0 ? (
        <g opacity={label}>
          <rect x={lx - 76} y={foot.y + 8} width={152} height={56} rx={14} fill="#11141b" fillOpacity={0.88} />
          <Label x={lx} y={foot.y + 31} size={21} color={COAT}>
            a stranger,
          </Label>
          <Label x={lx} y={foot.y + 55} size={21} color={COAT}>
            not built yet
          </Label>
        </g>
      ) : null}
    </g>
  );
}

/** A square crop of the painted courtyard, centred at (cx, cy): a frame of the polished clip. */
function CourtSquare({ id, cx, cy, size, view, o = 1 }: { id: string; cx: number; cy: number; size: number; view: { cam: Cam; player: Actor; stranger: Actor }; o?: number }) {
  if (o <= 0 || size <= 1) return null;
  const w = (size * WW) / WH;
  return (
    <g opacity={o}>
      <defs>
        <clipPath id={`${id}-sq`}>
          <rect x={cx - size / 2} y={cy - size / 2} width={size} height={size} rx={6} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-sq)`}>
        <Window id={id} defs={ID} x={cx - w / 2} y={cy - size / 2} w={w} view={view} paint={8} edge={0} />
      </g>
      <rect x={cx - size / 2} y={cy - size / 2} width={size} height={size} rx={6} fill="none" stroke="#8a7f70" strokeWidth={2} />
    </g>
  );
}

// the lighthouse on a rock, in charcoal, as strokes drawn one after another in a 160-unit square
const LIGHTHOUSE: { d: string; w: number; o: number }[] = [
  { d: 'M8,114C40,112 120,113 152,114', w: 1.6, o: 0.6 }, // the horizon
  { d: 'M14,146C24,124 42,112 62,114C78,106 104,108 118,120C130,128 140,138 148,146', w: 2.6, o: 0.95 }, // the rock
  { d: 'M66,112L71,44', w: 2.6, o: 0.95 }, // the tower's left side
  { d: 'M94,112L89,44', w: 2.6, o: 0.95 }, // its right side
  { d: 'M70,44H90V28H70Z', w: 2.2, o: 0.95 }, // the lantern room
  { d: 'M66,28L80,14L94,28', w: 2.4, o: 0.95 }, // the roof
  { d: 'M69,64H91M68,88H92', w: 1.8, o: 0.8 }, // its bands
  { d: 'M77,112V99H83V112', w: 1.6, o: 0.8 }, // the door
  { d: 'M92,33L150,18M92,39L150,52', w: 1.3, o: 0.55 }, // the beam
  { d: 'M68,33L12,20M68,39L12,50', w: 1.1, o: 0.4 }, // and its other side
  { d: 'M36,136l10,-14M50,138l12,-18M66,138l12,-20M84,138l12,-18M100,140l12,-16M116,142l10,-12', w: 1.2, o: 0.6 }, // hatching on the rock
  { d: 'M8,126q8,-5 16,0t16,0M120,128q8,-5 16,0t16,0M24,104q6,-4 12,0M124,104q6,-4 12,0', w: 1.1, o: 0.5 }, // waves
];

/** The style picture of line 8: the courtyard frame redrawn as a lighthouse on a rock, stroke by stroke as `p` runs. */
function Lighthouse({ x, y, s, p }: { x: number; y: number; s: number; p: number }) {
  if (p <= 0) return null;
  const n = LIGHTHOUSE.length;
  const u = (i: number) => clamp(p * (n + 0.5) - i);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect width={160} height={160} rx={6} fill="#ece4d3" opacity={clamp(p * 8)} />
      {/* the rock and the tower take a wash once their outlines are down */}
      <path d="M14,146C24,124 42,112 62,114C78,106 104,108 118,120C130,128 140,138 148,146Z" fill="#8f8474" opacity={0.55 * u(2)} />
      <path d="M66,112L71,44H89L94,112Z" fill="#e3d8c4" opacity={u(4)} />
      <path d="M70,44H90V28H70Z" fill="#f3e3a6" opacity={0.9 * u(5)} />
      <g fill="none" stroke={CHAR} strokeLinecap="round" strokeLinejoin="round">
        {LIGHTHOUSE.map((k, i) =>
          u(i) > 0 ? <path key={i} d={k.d} strokeWidth={k.w} strokeOpacity={k.o} pathLength={1} style={{ strokeDasharray: `${u(i)} 1` }} /> : null,
        )}
      </g>
      <rect width={160} height={160} rx={6} fill="none" stroke="#8a7f70" strokeWidth={2} opacity={clamp(p * 8)} />
    </g>
  );
}

/** a point on a cubic Bézier */
function bez(p: number[][], u: number): [number, number] {
  const v = 1 - u;
  const w = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
  return [w.reduce((a, k, i) => a + k * p[i][0], 0), w.reduce((a, k, i) => a + k * p[i][1], 0)];
}

const camAt = (t: number): Cam => ({ ...CAM0, x: CAM0.x + Math.sin(t * 0.3) * 0.25, yaw: Math.sin(t * 0.2) * 0.014 });

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const cam = camAt(t);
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

  // the track's middle, on the stage, for its name and the line that runs from it to the agent's card
  const wSum = prints.reduce((a, p) => a + p.o, 0);
  const [tcx, tcy] = wSum > 0 ? toStage({ x: prints.reduce((a, p) => a + p.x * p.o, 0) / wSum, y: prints.reduce((a, p) => a + p.y * p.o, 0) / wSum }) : [0, 0];
  const trackO = s.get(scene.trackL) * stepsO;
  const readLine = s.get(scene.readLine) * (wSum > 0 ? 1 : 0);
  const cardEdge: [number, number] = [COLX + 112, SLOT_Y + 85];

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
  const arrowR = s.get(scene.arrowR);
  const thumb = s.get(scene.thumb);
  const thread = s.get(scene.thread);
  // the lifted frame: a copy of the painted window that shrinks into a square on the left, where it stays
  const liftW = pl.w + (FR_TW - pl.w) * lift;
  const liftH = winH(liftW);
  const liftCX = pl.x + pl.w / 2 + (FR.x + FR.w / 2 - pl.x - pl.w / 2) * lift;
  const liftCY = pl.y + h / 2 + (FR.y + FR.w / 2 - pl.y - h / 2) * lift;
  const cropW = liftW + (liftH - liftW) * lift; // the crop narrows from the whole frame to a square
  // the frame is the clip as it was on "a frame": held still from then on, while the big window plays on
  const still = { cam: camAt(scene.liftAt), player: playerAt(scene.liftAt), stranger };
  const slot = s.get(scene.slot);
  // the copy arrow: from the style picture back into the window, struck out
  const copyP = [
    [STYLE.x + STYLE.w + 8, STYLE.y + 50],
    [STYLE.x + STYLE.w + 60, STYLE.y + 40],
    [pl.x - 20, pl.y + 40],
    [pl.x + 70, pl.y + 80],
  ];
  const XC = bez(copyP, 0.45);
  const copyEnd = bez(copyP, 1);
  const copyPre = bez(copyP, 0.96);
  const copyAng = (Math.atan2(copyEnd[1] - copyPre[1], copyEnd[0] - copyPre[0]) * 180) / Math.PI;
  const [tx1, ty1] = [THUMB.x + THUMB.w, THUMB.y + winH(THUMB.w) / 2];
  const [tx2, ty2] = toStage(sMid);
  // the arrow from the frame to its redrawing: an arc over the gap between them
  const arcP = [
    [FR.x + FR.w - 18, FR.y - 8],
    [FR.x + FR.w + 20, FR.y - 46],
    [STYLE.x - 20, STYLE.y - 46],
    [STYLE.x + 18, STYLE.y - 10],
  ];
  const arcEnd = bez(arcP, 1);
  const arcPre = bez(arcP, 0.94);
  const arcAng = (Math.atan2(arcEnd[1] - arcPre[1], arcEnd[0] - arcPre[0]) * 180) / Math.PI;
  const arcTop = bez(arcP, 0.5);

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
        <GhostFigure cam={cam} a={stranger} o={s.get(scene.ghost)} label={s.get(scene.notBuilt)} />
      </Window>
      <Label x={pl.x + pl.w} y={pl.y + h + 32} size={22} color={DIMTXT} anchor="end" weight={500} o={s.get(scene.ill)}>
        an example
      </Label>
      {/* the player's track, and the thin line the narrative agent reads it by */}
      {readLine > 0 && stepsO > 0 ? (
        <path
          d={`M${cardEdge[0]},${cardEdge[1]}C${cardEdge[0] + 120},${cardEdge[1]} ${tcx - 160},${tcy} ${tcx - 40},${tcy}`}
          fill="none"
          stroke={STATE}
          strokeWidth={2}
          pathLength={1}
          style={{ strokeDasharray: `${readLine} 1` }}
          opacity={0.9 * stepsO}
        />
      ) : null}
      <Pill x={Math.min(tcx, 832)} y={Math.min(tcy + 52, pl.y + h - 12)} text="the player's track" color={STATE} o={trackO} size={22} />

      {/* the style picture: only a boat. Nothing joins it to the stranger */}
      <StyleCard x={CARD.x} y={CARD.y} s={CARD.s} o={card} glow={s.get(scene.cardGlow)} />
      <Label x={CARD.x + cardW / 2} y={CARD.y + cardW + 34} size={26} o={card}>
        style picture
      </Label>
      <Label x={CARD.x + cardW / 2} y={CARD.y + cardW + 66} size={24} color={DIMTXT} o={s.get(scene.noOne)}>
        no stranger in it
      </Label>

      {/* the narrative agent's note card */}
      <Label x={COLX} y={SLOT_Y - 48} size={28} color={STATE} o={s.get(scene.note) * noteSX}>
        narrative agent
      </Label>
      <Label x={COLX} y={SLOT_Y - 16} size={21} color={DIMTXT} weight={500} o={s.get(scene.note) * noteSX}>
        one of the agents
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
      <Label x={COLX} y={414} size={20} color={DIMTXT} weight={500} o={clamp(legend * (TAG_LEGEND.length + 1) - TAG_LEGEND.length)}>
        an example
      </Label>
      <Pill x={shx} y={shy - 14} text="person" color={PERSON_TAG} o={s.get(scene.person)} />
      <Pill x={phx} y={phy - 14} text="person" color={PERSON_TAG} o={s.get(scene.person)} />
      <Label x={COLX} y={190} size={32} o={s.get(scene.keepL)}>
        blocks keep
      </Label>
      <Label x={COLX} y={230} size={32} o={s.get(scene.keepL)}>
        the color
      </Label>
      {/* over the painted frame: by design, and beside it the box nobody ticked */}
      <Pill x={shx} y={shy - 14} text="by design" color={UNTESTED} o={s.get(scene.design)} />
      {s.get(scene.notTest6) > 0 ? (
        <g opacity={clamp(s.get(scene.notTest6))}>
          <rect x={shx - 82 - 12 - 204} y={shy - 14 - 24.7} width={204} height={37.7} rx={18.8} fill="#11141b" fillOpacity={0.92} stroke={UNTESTED} strokeWidth={2} />
          <TickBox x={shx - 82 - 12 - 204 + 30} y={shy - 20} s={24} />
          <Label x={shx - 82 - 12 - 204 + 52} y={shy - 12} size={26} color={UNTESTED} anchor="start">
            not tested
          </Label>
        </g>
      ) : null}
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

      {/* line 8: the large window, and only it, is the polished clip */}
      <Label x={pl.x + pl.w} y={pl.y - 16} size={26} anchor="end" o={s.get(scene.clipL)}>
        polished clip
      </Label>
      {/* a frame lifts out of it and shrinks into the style slot as a square */}
      {lift > 0 && lift < 1 ? (
        <g>
          <defs>
            <clipPath id={`${ID}-crop`}>
              <rect x={liftCX - cropW / 2} y={liftCY - liftH / 2} width={cropW} height={liftH} rx={6 + 12 * (1 - lift)} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${ID}-crop)`}>
            <Window id={`${ID}-lift`} defs={ID} x={liftCX - liftW / 2} y={liftCY - liftH / 2} w={liftW} view={still} paint={8} edge={0} opacity={clamp(lift * 5)} />
          </g>
        </g>
      ) : null}
      {/* landed: the courtyard frame stays on the left to the end */}
      {lift >= 1 ? <CourtSquare id={`${ID}-slot`} cx={FR.x + FR.w / 2} cy={FR.y + FR.w / 2} size={FR.w} view={still} /> : null}
      {/* the style picture's slot, empty until the redrawing fills it */}
      {slot > 0 ? (
        <g opacity={clamp(slot)} transform={`translate(${STYLE.x + STYLE.w / 2},${STYLE.y + STYLE.w / 2}) scale(${0.85 + 0.15 * slot})`}>
          <rect x={-STYLE.w / 2} y={-STYLE.w / 2} width={STYLE.w} height={STYLE.w} rx={6} fill="#1a1d25" stroke="#b9ad99" strokeWidth={2} strokeDasharray="8 6" />
        </g>
      ) : null}
      {/* redrawn as a different scene: a lighthouse on a rock, drawn stroke by stroke into the slot */}
      <Lighthouse x={STYLE.x} y={STYLE.y} s={STYLE.w / 160} p={redraw} />
      {arrowR > 0 ? (
        <g stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path
            d={`M${arcP[0][0]},${arcP[0][1]}C${arcP[1][0]},${arcP[1][1]} ${arcP[2][0]},${arcP[2][1]} ${arcP[3][0]},${arcP[3][1]}`}
            pathLength={1}
            style={{ strokeDasharray: `${arrowR} 1` }}
          />
          <path d="M-13,-9L0,0L-13,9" transform={`translate(${arcEnd[0]},${arcEnd[1]}) rotate(${arcAng})`} opacity={clamp(arrowR * 3 - 2)} />
        </g>
      ) : null}
      <Label x={arcTop[0]} y={arcTop[1] - 14} size={22} o={arrowR}>
        that frame, redrawn
      </Label>
      {/* the painter may not copy it into the window */}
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
          <path d={`M${XC[0] - 16},${XC[1] - 16}l32,32M${XC[0] + 16},${XC[1] - 16}l-32,32`} />
        </g>
      ) : null}
      <Label x={pl.x + 110} y={pl.y - 22} size={24} color={NO} o={cross}>
        no copying
      </Label>
      {/* under each square, what it is: a frame of that clip, and the style picture made from it */}
      <Label x={FR.x + FR.w / 2} y={FR.y + FR.w + 32} size={21} color={DIMTXT} weight={500} o={s.get(scene.frameL)}>
        frame of that clip
      </Label>
      <Label x={STYLE.x + STYLE.w / 2} y={STYLE.y + STYLE.w + 34} size={26} o={s.get(scene.styleL)}>
        style picture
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

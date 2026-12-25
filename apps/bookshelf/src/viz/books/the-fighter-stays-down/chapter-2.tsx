// The Fighter Stays Down, chapter 2: the engine holds the duel as two tagged gray boxes, draws them into a picture
// for every frame, and the video model paints over them.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  BLUE,
  BOOK,
  Check,
  Cross,
  FH,
  FRAME_HOME,
  FW,
  Fighter,
  GrayBox,
  INK,
  Label,
  MONO,
  MUTED,
  ModelOrb,
  RED,
  Scrubber,
  Shot,
  FlipTag,
  Tag,
  World,
  boxTop,
  clamp,
  lerp,
  orbitYaw,
  smooth,
  toStage,
  view,
} from './cast';
import type { Frame, View } from './cast';

const voice = voiceTrack(recording);
const ID = `${BOOK}-2`;
const RX = -0.9;
const BX = 1.1;
const EDIT = -0.55;

const frameInterp = (a: Frame, b: Frame) => (u: number) => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  k: lerp(a.k, b.k, u),
});
const TOP: Frame = { x: 300, y: 26, k: 0.6 };
const WEST: Frame = { x: 56, y: 40, k: 0.9 };
const EAST: Frame = { x: 350, y: 64, k: 0.89 };
const ORB = { x: 1100, y: 146 };
const RUNGS = ['words', 'portraits', 'clips', 'built scene'];
const RUNG_Y = [418, 326, 234, 142];

// the proxy: one small picture of the boxes for every frame of the shot
const CELL_T = [0.4, 1.7, 3.0, 4.3, 5.6, 6.9];
const CELL_K = 0.158;
const CELL_PITCH = 174;
const STRIP = { x: 60, y: 350, w: 1072, h: 112 };
const cellFrame = (i: number): Frame => ({ x: STRIP.x + 22 + i * CELL_PITCH, y: STRIP.y + 19, k: CELL_K });
const STRIP_C = { x: STRIP.x + STRIP.w / 2, y: STRIP.y + STRIP.h / 2 };
const SHOT_RATE = 3.1; // shot seconds per real second while the strip prints

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const fade = tl.channel('fade', 0);
  const frame = tl.channel<Frame>('frame', FRAME_HOME, frameInterp);
  const clock = tl.channel('clock', 0);
  const mark = tl.channel('mark', 0);
  const tab = tl.channel('tab', 0);
  const tagA = tl.channel('tagA', 0);
  const tagB = tl.channel('tagB', 0);
  const tagHit = tl.channel('tagHit', 0);
  const named = tl.channel('named', 0);
  const tagsOn = tl.channel('tagsOn', 1);
  const price = tl.channel('price', 0);
  const priceOp = tl.channel('priceOp', 0);
  const boxes = tl.channel('boxes', 0);
  const tip = tl.channel('tip', 0);
  const down = tl.channel('down', 0);
  const shot = tl.channel('shot', -2);
  const strip = tl.channel('strip', 0);
  const cellTags = tl.channel('cellTags', 0);
  const perFrame = tl.channel('perFrame', 0);
  const proxy = tl.channel('proxy', 0);
  const glide = tl.channel('glide', 0);
  const orb = tl.channel('orb', 0);
  const genTag = tl.channel('genTag', 0);
  const sweep = tl.channel('sweep', 0);
  const surface = tl.channel('surface', 0.5);
  const light = tl.channel('light', 0);
  const redFall = tl.channel('redFall', 0);
  const fling = tl.channel('fling', 0);
  const whatLbl = tl.channel('whatLbl', 0);
  const howLbl = tl.channel('howLbl', 0);
  const ladder = tl.channel('ladder', 0);
  const rungs = tl.channel('rungs', 0);
  const top = tl.channel('top', 0);
  const glow = tl.channel('glow', 0);
  const built = tl.channel('built', 0);
  const footage = tl.channel('footage', 0);
  const cross = tl.channel('cross', 0);
  const startOp = tl.channel('startOp', 0);
  const edit = tl.channel('edit', 0);
  const editArrow = tl.channel('editArrow', 0);
  const sameLbl = tl.channel('sameLbl', 0);
  const changeLbl = tl.channel('changeLbl', 0);
  const dice = tl.channel('dice', 0);
  const diceX = tl.channel('diceX', 0);
  const edgeA = tl.channel('edgeA', 0);
  const edgeB = tl.channel('edgeB', 0);
  const diceFall = tl.channel('diceFall', 0);
  const pulse = tl.channel('pulse', 0);
  const lock = tl.channel('lock', 0);
  const followLbl = tl.channel('followLbl', 0);
  const copyLbl = tl.channel('copyLbl', 0);
  const lift = tl.channel('lift', 0);
  const liftX = tl.channel('liftX', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(fade, 1, { at: 0, dur: 1.2, ease: ease.enter });
  tl.tween(mark, 1, { at: 0.4, dur: 0.8, ease: ease.enter });

  // 0 — the engine holds plain facts; looking real is the expensive part
  tl.tween(tab, 1, { at: voice.on(0, 'game'), dur: 0.5, ease: ease.enter });
  tl.tween(tagA, 1, { at: voice.on(0, 'where') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(tagB, 1, { at: voice.on(0, 'where') + 0.15, dur: 0.5, ease: ease.pop });
  tl.tween(tagHit, 1, { at: voice.on(0, 'hit'), dur: 0.5, ease: ease.pop });
  tl.tween(priceOp, 1, { at: voice.on(0, 'expensive') - 0.15, dur: 0.2, ease: ease.linear });
  tl.tween(price, 1, { at: voice.on(0, 'expensive') - 0.15, dur: 0.7, ease: ease.pop });

  // 1 — one gray box per fighter, each tagged; at the fall, A's tag says down
  tl.tween(priceOp, 0, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(tagHit, 0, { at: voice.on(1, 'plain') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(boxes, 1, { at: voice.on(1, 'plain') - 0.05, dur: 0.8, ease: ease.pop });
  // A is red's, B is blue's: each tag takes its fighter's color as its edge, and keeps it
  tl.tween(edgeA, 1, { at: voice.on(1, 'a for red') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(edgeB, 1, { at: voice.on(1, 'b for blue') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(named, 1, { at: voice.on(1, 'name'), dur: 0.5, ease: ease.move });
  tl.tween(clock, 4, { at: voice.on(1, 'tag'), dur: voice.on(1, 'fall') - voice.on(1, 'tag'), ease: ease.linear });
  tl.tween(tip, 1, { at: voice.on(1, 'fall'), dur: 0.6, ease: ease.move });
  tl.tween(down, 1, { at: voice.on(1, 'down') - 0.1, dur: 0.3, ease: ease.linear });
  tl.tween(clock, 4.6, { at: voice.after(1, 'fall'), dur: 2.5, ease: ease.linear });

  // 2 — a picture of the boxes for every frame of the shot, each box tagged: the proxy. The model reads it and paints.
  const t2 = voice.at(2);
  tl.tween(frame, TOP, { at: t2 - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(tagsOn, 0, { at: t2 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(clock, 0, { at: t2, dur: 0.9, ease: ease.move });
  tl.tween(tip, 0, { at: t2 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(down, 0, { at: t2 + 0.2, dur: 0.3, ease: ease.move });
  const tp = voice.on(2, 'picture') - 0.05;
  tl.tween(strip, 1, { at: tp - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(clock, 7.2, { at: tp, dur: 7.2 / SHOT_RATE, ease: ease.linear });
  tl.tween(shot, 8.4, { at: tp, dur: 8.4 / SHOT_RATE, ease: ease.linear });
  tl.tween(tip, 1, { at: tp + 4 / SHOT_RATE, dur: 0.3, ease: ease.move });
  tl.tween(down, 1, { at: tp + 4 / SHOT_RATE + 0.1, dur: 0.2, ease: ease.move });
  tl.tween(perFrame, 1, { at: voice.on(2, 'every') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cellTags, 1, { at: voice.on(2, 'marked') - 0.1, dur: voice.after(2, 'fighter') - voice.on(2, 'marked'), ease: ease.linear });
  tl.tween(proxy, 1, { at: voice.on(2, 'proxy') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(orb, 1, { at: voice.on(2, 'model') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(glide, 1, { at: voice.on(2, 'reads') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(perFrame, 0, { at: voice.on(2, 'reads') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(proxy, 0, { at: voice.on(2, 'reads') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(frame, WEST, { at: voice.on(2, 'reads') + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(clock, 0, { at: voice.on(2, 'reads') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(tip, 0, { at: voice.on(2, 'reads') + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(down, 0, { at: voice.on(2, 'reads') + 0.4, dur: 0.3, ease: ease.move });
  tl.tween(tagsOn, 1, { at: voice.on(2, 'reads') + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(tab, 0, { at: voice.on(2, 'paints'), dur: 0.5, ease: ease.move });
  // one wipe of paint, from the model's side, across the whole frame in a single pass
  tl.tween(sweep, 1, { at: voice.on(2, 'paints') - 0.05, dur: 3.0, ease: ease.move });

  // 3 — a generative renderer: surfaces, cloth and light
  tl.tween(genTag, 1, { at: voice.on(3, 'generative') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(surface, 1, { at: voice.on(3, 'surfaces'), dur: 1.2, ease: ease.move });
  tl.tween(light, 1, { at: voice.on(3, 'light'), dur: 0.9, ease: ease.enter });
  tl.tween(clock, 2.5, { at: voice.on(3, 'handed'), dur: 4.5, ease: ease.linear });

  // 4 — boxes: that red falls, when, where. The model: how the fall looks
  tl.tween(genTag, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(whatLbl, 1, { at: voice.on(4, 'boxes'), dur: 0.5, ease: ease.enter });
  tl.tween(clock, 4, { at: voice.on(4, 'decide'), dur: voice.on(4, 'red') - voice.on(4, 'decide'), ease: ease.linear });
  tl.tween(tip, 1, { at: voice.on(4, 'red'), dur: 0.6, ease: ease.move });
  tl.tween(redFall, 1, { at: voice.on(4, 'red'), dur: 0.6, ease: ease.move });
  tl.tween(down, 1, { at: voice.on(4, 'red') + 0.35, dur: 0.3, ease: ease.linear });
  tl.tween(clock, 5, { at: voice.after(4, 'falls'), dur: 3, ease: ease.linear });
  tl.tween(howLbl, 1, { at: voice.on(4, 'model'), dur: 0.5, ease: ease.enter });
  tl.tween(fling, 1, { at: voice.on(4, 'how'), dur: 1.1, ease: ease.pop });

  // 5 — the paper's ladder; each rung lights on its word, and only the top one takes the decision from the model
  const t5 = voice.at(5);
  tl.tween(whatLbl, 0, { at: t5 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(howLbl, 0, { at: t5 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(orb, 0, { at: t5 - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(frame, EAST, { at: t5, dur: 1.2, ease: ease.move });
  tl.tween(ladder, 1, { at: voice.on(5, 'ladder') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(rungs, 1, { at: voice.on(5, 'words') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(rungs, 2, { at: voice.on(5, 'portraits') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(rungs, 3, { at: voice.on(5, 'clips') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(rungs, 4, { at: voice.on(5, 'scene#2') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(top, 1, { at: voice.on(5, 'takes'), dur: 0.5, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.on(5, 'takes'), dur: 0.4, ease: ease.enter });
  tl.tween(glow, 0, { at: voice.on(5, 'model') + 0.2, dur: 0.8, ease: ease.move });

  // 6 — built, not copied from footage, so it can be edited and run again
  tl.tween(ladder, 0, { at: voice.on(6, 'structure') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(built, 1, { at: voice.on(6, 'built'), dur: 0.6, ease: ease.enter });
  tl.tween(footage, 1, { at: voice.on(6, 'not') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(cross, 1, { at: voice.on(6, 'copied'), dur: 0.5, ease: ease.draw });
  // what you edit is the boxes: the paint lifts off, A stays where it fell, and its start shows as an outline
  tl.tween(sweep, 0, { at: voice.on(6, 'edit') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(startOp, 1, { at: voice.on(6, 'edit') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(clock, 4.6, { at: voice.on(6, 'run') - 0.1, dur: 1.2, ease: ease.move });

  // 7 — same fight, one change: A and its start move one step left, and the renderer draws it again; no dice
  tl.tween(built, 0, { at: voice.at(7) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(footage, 0, { at: voice.at(7) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(sameLbl, 1, { at: voice.on(7, 'same'), dur: 0.5, ease: ease.enter });
  tl.tween(changeLbl, 1, { at: voice.on(7, 'one') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(editArrow, 1, { at: voice.on(7, 'one') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(edit, 1, { at: voice.on(7, 'one') + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(editArrow, 0, { at: voice.on(7, 'draws') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(startOp, 0.45, { at: voice.on(7, 'draws'), dur: 0.6, ease: ease.move });
  tl.tween(sweep, 1, { at: voice.on(7, 'draws') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(clock, 6, { at: voice.on(7, 'draws'), dur: 4, ease: ease.linear });
  tl.tween(dice, 1, { at: voice.on(7, 'instead') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(diceX, 1, { at: voice.on(7, 'dice') - 0.1, dur: 0.4, ease: ease.draw });
  tl.tween(diceFall, 1, { at: Number(recording.lines[7].end) - 0.05, dur: 0.8, ease: (u) => u * u });

  // 8 — rough on purpose: follow where it stands and when it falls, but not its flat gray shading
  tl.tween(sameLbl, 0, { at: voice.at(8) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(changeLbl, 0, { at: voice.at(8) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(startOp, 0, { at: voice.at(8) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(pulse, 1, { at: voice.on(8, 'rough'), dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(8, 'rough') + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(followLbl, 1, { at: voice.on(8, 'follow') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lock, 1, { at: voice.on(8, 'follow'), dur: 0.4, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.on(8, 'falls') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(glow, 0, { at: voice.on(8, 'falls') + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(lock, 0, { at: voice.on(8, 'falls') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(copyLbl, 1, { at: voice.on(8, 'copy') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(8, 'flat') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(liftX, 1, { at: voice.on(8, 'shading') - 0.05, dur: 0.45, ease: ease.draw });

  return {
    tl, life, fade, frame, clock, mark, tab, tagA, tagB, tagHit, named, tagsOn, price, priceOp, boxes, tip, down, shot,
    strip, cellTags, perFrame, proxy, glide, orb, genTag, sweep, surface, light, redFall, fling, whatLbl, howLbl,
    ladder, rungs, top, glow, built, footage, cross, startOp, edit, editArrow, sameLbl, changeLbl, dice, diceFall, diceX, edgeA, edgeB,
    pulse, lock, followLbl, copyLbl, lift, liftX,
  };
}
const scene = buildScene();

/** A price tag on a string, swinging a little. */
function PriceTag({ x, y, opacity, swing }: { x: number; y: number; opacity: number; swing: number }) {
  if (opacity <= 0.001) return null;
  const w = 196;
  const h = 76;
  return (
    <g opacity={opacity} transform={`rotate(${swing}, ${x}, ${y - 110})`}>
      <line x1={x} y1={y - 110} x2={x - w / 2 + 22} y2={y} stroke="#c9b48f" strokeWidth={2} />
      <path
        d={`M${x - w / 2},${y} L${x - w / 2 + 30},${y - h / 2} L${x + w / 2},${y - h / 2} L${x + w / 2},${y + h / 2} L${x - w / 2 + 30},${y + h / 2} Z`}
        fill="#e9d6ad"
        stroke="#8a6f45"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <circle cx={x - w / 2 + 22} cy={y} r={6} fill="#0d0a09" stroke="#8a6f45" strokeWidth={2} />
      <text x={x + 14} y={y + 9} textAnchor="middle" fontFamily={MONO} fontSize={26} fontWeight={700} fill="#2a2116">
        expensive
      </text>
    </g>
  );
}

function Footage({ x, y, w, opacity, phase }: { x: number; y: number; w: number; opacity: number; phase: number }) {
  if (opacity <= 0.001) return null;
  const h = w * 0.64;
  const cx = x + w / 2;
  const sway = Math.sin(phase) * 3;
  const J = {
    head: [cx + sway, y + h * 0.22],
    neck: [cx + sway * 0.8, y + h * 0.34],
    hip: [cx + sway * 0.4, y + h * 0.6],
    kL: [cx - 14, y + h * 0.76],
    kR: [cx + 16, y + h * 0.75],
    fL: [cx - 20, y + h * 0.92],
    fR: [cx + 24, y + h * 0.92],
    eL: [cx - 22 + sway, y + h * 0.44],
    eR: [cx + 24 + sway, y + h * 0.42],
    hL: [cx - 8 + sway, y + h * 0.3],
    hR: [cx + 30 + sway, y + h * 0.28],
  };
  const L = (a: number[], b: number[]) => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="#3b3128" stroke="#7d6a55" strokeWidth={2} />
      <ellipse cx={cx} cy={y + h * 0.55} rx={w * 0.2} ry={h * 0.42} fill="#6d5a47" opacity={0.8} />
      <circle cx={J.head[0]} cy={J.head[1]} r={13} fill="#8f7559" />
      <g stroke="#7fe7ff" strokeWidth={3.5} strokeLinecap="round">
        {L(J.neck, J.hip)}
        {L(J.hip, J.kL)}
        {L(J.kL, J.fL)}
        {L(J.hip, J.kR)}
        {L(J.kR, J.fR)}
        {L(J.neck, J.eL)}
        {L(J.eL, J.hL)}
        {L(J.neck, J.eR)}
        {L(J.eR, J.hR)}
        {L(J.neck, J.head)}
      </g>
      {Object.values(J).map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r={4} fill="#d8f8ff" />
      ))}
    </g>
  );
}

function Die({ x, y, size, rot, pips, opacity }: { x: number; y: number; size: number; rot: number; pips: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const spots: Record<number, [number, number][]> = {
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
    3: [[-1, -1], [0, 0], [1, 1]],
  };
  return (
    <g opacity={opacity} transform={`translate(${x}, ${y}) rotate(${rot})`}>
      <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={size * 0.18} fill="#f2ede4" stroke="#b9b1a3" strokeWidth={2} />
      {(spots[pips] ?? []).map(([a, b], i) => (
        <circle key={i} cx={a * size * 0.26} cy={b * size * 0.26} r={size * 0.08} fill="#1c1a18" />
      ))}
    </g>
  );
}

/** One picture of the proxy: the engine's boxes as they stand at shot time `t`, each with its fighter's letter. */
function Cell({ f, t, i, v, tags }: { f: Frame; t: number; i: number; v: View; tags: number }) {
  const tipA = clamp((t - 4) / 0.6);
  const a = toStage(f, boxTop(v, RX, 1, tipA));
  const b = toStage(f, boxTop(v, BX, -1, 0));
  return (
    <g>
      <Shot frame={f} id={`${ID}-cell${i}`} border={0.4} borderColor="#c9ccd2">
        <World v={v} paint={0} id={`${ID}-cw${i}`} />
        <GrayBox v={v} x={BX} facing={-1} tip={0} />
        <GrayBox v={v} x={RX} facing={1} tip={tipA} />
      </Shot>
      <Tag x={a.x} y={a.y - 15} text="A" size={20} opacity={clamp(tags * 2)} />
      <Tag x={b.x} y={b.y - 15} text="B" size={20} opacity={clamp(tags * 2 - 0.6)} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const yaw = orbitYaw(life * 0.1, 0.13);
  const v = view({ yaw, zoom: 1.1 });
  const phase = life * 2.4;
  const frame = s.get(scene.frame);
  const sweep = s.get(scene.sweep);
  const boxes = s.get(scene.boxes);
  const tip = s.get(scene.tip);
  const down = s.get(scene.down);
  const edit = s.get(scene.edit) * EDIT;
  const ax = RX + edit;
  const surface = s.get(scene.surface);
  const pulse = s.get(scene.pulse);
  const lockP = s.get(scene.lock);
  const named = s.get(scene.named);
  const tagsOn = s.get(scene.tagsOn);
  const boxLift = (1 - boxes) * 2.2;
  const boxOp = clamp(boxes * 3);
  const red = { fall: s.get(scene.redFall), fling: s.get(scene.fling) * 0.9, stiff: 0 };
  const blue = { fall: 0, fling: 0, stiff: 0 };
  const cut = FW * (1 - sweep);
  const glow = s.get(scene.glow);

  // tags: where the facts live. Before the boxes they sit on the empty floor.
  const topA = boxTop(v, ax, 1, tip, boxes > 0 ? boxLift : 0);
  const topB = boxTop(v, BX, -1, 0, boxes > 0 ? boxLift : 0);
  const floorA = { x: topA.x, y: lerp(boxTop(v, ax, 1, 0, 0).y + 150, topA.y, boxes) };
  const floorB = { x: topB.x, y: lerp(boxTop(v, BX, -1, 0, 0).y + 150, topB.y, boxes) };
  const tA = toStage(frame, { x: floorA.x, y: floorA.y - 52 });
  const tB = toStage(frame, { x: floorB.x, y: floorB.y - 52 });
  const mid = toStage(frame, { x: (floorA.x + floorB.x) / 2, y: (floorA.y + floorB.y) / 2 - 10 });
  const tagSize = 24;

  const priceP = s.get(scene.price);
  const pPos = toStage(frame, { x: FW / 2 + 300, y: lerp(-140, 300, priceP) });
  const swing = 9 * Math.sin(life * 2.2) * Math.exp(-Math.max(0, life - 8) * 0.25);

  const orbOp = s.get(scene.orb);
  const genTag = s.get(scene.genTag);
  const how = s.get(scene.howLbl);

  // the strip of proxy pictures, and its glide into the model
  const stripOp = s.get(scene.strip);
  const shotT = s.get(scene.shot);
  const glide = s.get(scene.glide);
  const cellTags = s.get(scene.cellTags);
  const g = smooth(glide);
  const gScale = lerp(1, 0.06, g);
  const gx = lerp(0, ORB.x - STRIP_C.x, g);
  const gy = lerp(0, ORB.y - STRIP_C.y, g);
  const stripShown = stripOp * (1 - clamp(glide * 1.4 - 0.4));

  const ladder = s.get(scene.ladder);
  const rungs = s.get(scene.rungs);
  const top = s.get(scene.top);

  const lockTop = toStage(frame, boxTop(v, ax, 1, tip));
  const diceFall = s.get(scene.diceFall);
  const diceOp = s.get(scene.dice) * (1 - clamp(diceFall * 1.4 - 0.4));
  const diceX = s.get(scene.diceX);
  const startOp = s.get(scene.startOp);

  // the gray copy of box A that lifts out to be crossed
  const lift = s.get(scene.lift);
  const liftFrom = toStage(frame, boxTop(v, ax, 1, 1));
  const liftTo = { x: 196, y: 362 };
  const ldx = lerp(0, liftTo.x - liftFrom.x, smooth(lift));
  const ldy = lerp(0, liftTo.y - liftFrom.y, smooth(lift));

  return (
    <g opacity={s.get(scene.fade)}>
      <Shot frame={frame} id={`${ID}-f`}>
        <World v={v} paint={0} id={`${ID}-gw`} />
        {boxes > 0.001 && (
          <g>
            <GrayBox v={v} x={BX} facing={-1} tip={0} lift={boxLift} opacity={boxOp} />
            <GrayBox v={v} x={ax} facing={1} tip={tip} lift={boxLift} opacity={boxOp} glow={glow} />
          </g>
        )}
        {startOp > 0.01 && <GrayBox v={v} x={ax} facing={1} tip={0} trace={1} opacity={startOp * 0.75} />}
        {sweep > 0.001 && (
          <g>
            <defs>
              <clipPath id={`${ID}-paint`}>
                <rect x={cut} y={-20} width={FW - cut + 20} height={FH + 40} />
              </clipPath>
              <linearGradient id={`${ID}-edge`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={AMBER} stopOpacity={0} />
                <stop offset="0.5" stopColor="#ffe2a8" stopOpacity={0.85} />
                <stop offset="1" stopColor={AMBER} stopOpacity={0} />
              </linearGradient>
            </defs>
            <g clipPath={`url(#${ID}-paint)`}>
              <World v={v} paint={1} light={s.get(scene.light)} id={`${ID}-pw`} />
              <Fighter v={v} x={BX} facing={-1} pose={blue} jacket={BLUE} size={1.08} paint={surface} phase={phase + 2} id={`${ID}-blue`} />
              <Fighter v={v} x={ax} facing={1} pose={red} jacket={RED} paint={surface} phase={phase} id={`${ID}-red`} />
              <GrayBox v={v} x={BX} facing={-1} tip={0} trace={1} opacity={0.55} />
              <GrayBox v={v} x={ax} facing={1} tip={tip} trace={1 - pulse * 0.8} opacity={0.6 + 0.4 * Math.max(pulse, lockP)} glow={Math.max(glow, lockP)} />
              {startOp > 0.01 && <GrayBox v={v} x={ax} facing={1} tip={0} trace={1} opacity={startOp * 0.75} />}
            </g>
            {sweep > 0.002 && sweep < 0.998 && <rect x={cut - 30} y={-20} width={60} height={FH + 40} fill={`url(#${ID}-edge)`} />}
          </g>
        )}
      </Shot>
      <Scrubber frame={frame} t={s.get(scene.clock)} mark={s.get(scene.mark)} glow={glow * (lockP > 0.01 || pulse > 0 ? 1 : 0)} />

      {/* the engine's tab, and its facts */}
      <Tag x={frame.x + 22 * frame.k} y={frame.y + 34 * frame.k} text="game engine" size={22} anchor="start" opacity={s.get(scene.tab)} />
      <g opacity={tagsOn}>
        <Tag x={tA.x} y={tA.y} text="A: left" size={tagSize} opacity={s.get(scene.tagA) * (1 - named)} edge={RED} edgeOp={s.get(scene.edgeA)} />
        <Tag x={tB.x} y={tB.y} text="B: right" size={tagSize} opacity={s.get(scene.tagB) * (1 - named)} edge={BLUE} edgeOp={s.get(scene.edgeB)} />
        <Tag x={mid.x} y={mid.y} text="hit?" size={tagSize} opacity={s.get(scene.tagHit)} />
        <FlipTag x={tA.x} y={tA.y} from="A: standing" to="A: down" u={down} size={tagSize} opacity={named} edge={RED} edgeOp={s.get(scene.edgeA)} />
        <Tag x={tB.x} y={tB.y} text="B: standing" size={tagSize} opacity={named} edge={BLUE} edgeOp={s.get(scene.edgeB)} />
      </g>
      <PriceTag x={pPos.x} y={pPos.y} opacity={s.get(scene.priceOp)} swing={swing} />

      {/* 2: the proxy, one picture per frame */}
      {stripShown > 0.01 && (
        <g opacity={stripShown} transform={`translate(${STRIP_C.x + gx}, ${STRIP_C.y + gy}) scale(${gScale}) translate(${-STRIP_C.x}, ${-STRIP_C.y})`}>
          <rect x={STRIP.x} y={STRIP.y} width={STRIP.w} height={STRIP.h} rx={8} fill="#141518" stroke="#6c7078" strokeWidth={2} />
          {Array.from({ length: 30 }, (_, i) => (
            <g key={i}>
              <rect x={STRIP.x + 14 + i * 35.4} y={STRIP.y + 5} width={14} height={9} rx={2} fill="#3a3d44" />
              <rect x={STRIP.x + 14 + i * 35.4} y={STRIP.y + STRIP.h - 14} width={14} height={9} rx={2} fill="#3a3d44" />
            </g>
          ))}
          {CELL_T.map((t, i) => {
            const p = clamp((shotT - t) / 1.1);
            if (p <= 0.001) return null;
            const e = smooth(p);
            const slot = cellFrame(i);
            const f: Frame = { x: lerp(frame.x, slot.x, e), y: lerp(frame.y, slot.y, e), k: lerp(frame.k, slot.k, e) };
            return (
              <g key={i} opacity={clamp(p * 3)}>
                <Cell f={f} t={t} i={i} v={v} tags={e > 0.98 ? clamp(cellTags * 7 - i) * (1 - clamp(glide * 5)) : 0} />
              </g>
            );
          })}
        </g>
      )}
      <Label x={STRIP.x} y={STRIP.y - 18} text="one picture per frame" size={30} anchor="start" opacity={s.get(scene.perFrame)} />
      <Label x={STRIP.x + STRIP.w} y={STRIP.y - 16} text="proxy" size={40} color="#d6d8dd" anchor="end" weight={700} opacity={s.get(scene.proxy)} />

      {/* the video model */}
      {orbOp > 0.01 && (
        <g opacity={orbOp}>
          <ModelOrb x={ORB.x} y={ORB.y} r={52} phase={life * 0.8} id={`${ID}-orb`} heat={clamp(sweep * 3) * (1 - sweep) + clamp(glide * 2 - 1)} />
          <Label x={ORB.x} y={ORB.y + 104} text="video" size={30} color={AMBER} />
          <Label x={ORB.x} y={ORB.y + 140} text="model" size={30} color={AMBER} />
          <Tag x={ORB.x} y={ORB.y + 196} text="generative renderer" size={22} tone="amber" opacity={genTag} />
          <Label x={ORB.x} y={ORB.y + 196} text="how it looks" size={30} color={INK} opacity={how} />
        </g>
      )}

      {/* what the boxes decide */}
      <Label x={frame.x + 28 * frame.k} y={frame.y + 62 * frame.k} text="boxes: what happens" size={30} color="#d6d8dd" anchor="start" opacity={s.get(scene.whatLbl)} />

      {/* the paper's ladder */}
      {ladder > 0.01 && (
        <g opacity={ladder}>
          <defs>
            <linearGradient id={`${ID}-rail`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#5d5148" />
              <stop offset="0.5" stopColor="#a08a74" />
              <stop offset="1" stopColor="#4a4038" />
            </linearGradient>
          </defs>
          <Label x={48} y={74} text="the paper's ladder" size={26} color={MUTED} anchor="start" />
          <rect x={52} y={104} width={12} height={352} rx={5} fill={`url(#${ID}-rail)`} />
          <rect x={112} y={104} width={12} height={352} rx={5} fill={`url(#${ID}-rail)`} />
          {RUNGS.map((name, i) => {
            const shown = clamp(ladder * 5 - i);
            const on = clamp(rungs - i);
            const lit = i === 3 ? top : 0;
            const c = lit > 0.5 ? AMBER : INK;
            return (
              <g key={name} opacity={shown}>
                {lit > 0.01 && <rect x={50} y={RUNG_Y[i] - 14} width={76} height={28} rx={10} fill={AMBER} opacity={0.3 * lit} />}
                {on > 0.01 && lit < 0.01 && <rect x={50} y={RUNG_Y[i] - 12} width={76} height={24} rx={10} fill={INK} opacity={0.12 * on} />}
                <rect x={58} y={RUNG_Y[i] - 5} width={60} height={10} rx={4} fill={lit > 0.5 ? AMBER : on > 0.5 ? '#e8d6bf' : '#6b5d50'} />
                <Label x={140} y={RUNG_Y[i] + 10} text={name} size={30} color={c} anchor="start" opacity={0.4 + 0.6 * on} />
              </g>
            );
          })}
        </g>
      )}

      {/* built, not extracted */}
      {s.get(scene.built) > 0.01 && (
        <g opacity={s.get(scene.built)}>
          <Check x={frame.x + 790 * frame.k} y={frame.y + 250 * frame.k} size={40} p={clamp(s.get(scene.built) * 1.5)} />
          <Label x={frame.x + 830 * frame.k} y={frame.y + 264 * frame.k} text="built" size={36} color={INK} anchor="start" />
        </g>
      )}
      <Footage x={60} y={170} w={230} opacity={s.get(scene.footage)} phase={life * 2} />
      <Cross x={175} y={244} size={110} p={s.get(scene.cross)} opacity={s.get(scene.footage)} />
      <Label x={175} y={358} text="extracted" size={32} color={INK} opacity={s.get(scene.footage) * clamp(s.get(scene.cross) * 2)} />
      {(() => {
        const st = toStage(frame, boxTop(v, ax, 1, 0));
        return <Label x={st.x + 20} y={st.y - 18} text="start" size={24} color="#d6d8dd" anchor="start" opacity={clamp(startOp * 2 - 0.9)} />;
      })()}

      {/* same fight, one change */}
      <Label x={180} y={150} text="same fight," size={36} color={INK} opacity={s.get(scene.sameLbl)} />
      <Label x={180} y={198} text="one change" size={36} color={INK} opacity={s.get(scene.changeLbl)} />
      {s.get(scene.editArrow) > 0.01 && (() => {
        const from = toStage(frame, boxTop(v, RX, 1, 1));
        const to = toStage(frame, boxTop(v, RX + EDIT, 1, 1));
        const y = from.y + 82;
        return (
          <g opacity={s.get(scene.editArrow)} stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none">
            <line x1={from.x + 10} y1={y} x2={to.x - 10} y2={y} />
            <path d={`M${to.x - 10},${y} l14,-10 M${to.x - 10},${y} l14,10`} />
          </g>
        );
      })()}
      {/* no second roll: two dice at the stage edge, crossed out and greyed on "dice", falling away once the line ends */}
      {diceOp > 0.01 && (
        <g opacity={diceOp}>
          <g opacity={1 - 0.5 * diceX}>
            <Die x={122 - diceFall * 30} y={326 + diceFall * 200} size={84} rot={-12 + diceFall * 160} pips={5} opacity={1} />
            <Die x={232 + diceFall * 20} y={356 + diceFall * 180} size={76} rot={18 - diceFall * 140} pips={3} opacity={1} />
          </g>
          <Cross x={177} y={342 + diceFall * 190} size={120} p={diceX} opacity={0.85} />
          <Tag x={177} y={452 + diceFall * 120} text="re-roll" size={26} />
        </g>
      )}

      {/* follow the box, don't copy its shading */}
      {lockP > 0.01 && (
        <g opacity={lockP} stroke={AMBER} strokeWidth={4} fill="none" strokeLinecap="round">
          <path d={`M${lockTop.x - 90},${lockTop.y - 6} l0,-18 l18,0`} />
          <path d={`M${lockTop.x + 50},${lockTop.y - 6} l0,-18 l-18,0`} />
        </g>
      )}
      <Label x={180} y={150} text="follow the box," size={36} color={INK} opacity={s.get(scene.followLbl)} />
      <Label x={180} y={204} text="don't copy" size={36} color={AMBER} opacity={s.get(scene.copyLbl)} />
      <Label x={180} y={250} text="its shading" size={36} color={AMBER} opacity={s.get(scene.copyLbl)} />
      {lift > 0.01 && (
        <g opacity={clamp(lift * 3)}>
          <g transform={`translate(${ldx}, ${ldy}) translate(${frame.x}, ${frame.y}) scale(${frame.k})`}>
            <GrayBox v={v} x={ax} facing={1} tip={1} />
          </g>
          <Cross x={liftTo.x - 6} y={liftTo.y + 26} size={78} p={s.get(scene.liftX)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

// The Fighter Stays Down, chapter 1: one courtyard duel, retaken with each fix, and each take goes wrong at 0:04.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  BAD,
  BLUE,
  BOOK,
  EngineIcon,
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
  Portrait,
  RED,
  Scrubber,
  Shot,
  Tag,
  World,
  boxTop,
  clamp,
  flicker,
  headPoint,
  lerp,
  mix,
  orbitYaw,
  project,
  tagWidth,
  toStage,
  view,
} from './cast';
import type { Frame, Pose } from './cast';

const voice = voiceTrack(recording);
const ID = `${BOOK}-1`;
const RX = -0.9;
const BX = 1.1;
const LEAK_X = 3.1;
const LEAK_Z = -2.6;
const PROMPT = 'red and blue fight; red falls';

const frameInterp = (a: Frame, b: Frame) => (u: number) => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  k: lerp(a.k, b.k, u),
});
const RIGHT: Frame = { x: 682, y: 172, k: 0.54 };
const LEFT: Frame = { x: 80, y: 172, k: 0.54 };
const MIDDLE: Frame = { x: 381, y: 172, k: 0.54 };
const ASIDE: Frame = { x: 56, y: 40, k: 0.76 };
// the three inputs the video model may override, and where it sits
const ORB = { x: 1150, y: 214 };
const INPUTS = ['text prompt', 'portraits', 'clip'];
const INPUT_X = 924;
const INPUT_Y = [128, 214, 300];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const fade = tl.channel('fade', 0);
  const orbit = tl.channel('orbit', 0);
  const clock = tl.channel('clock', 0);
  const mark = tl.channel('mark', 0);
  const glow = tl.channel('glow', 0);
  const dim = tl.channel('dim', 0);
  const redFall = tl.channel('redFall', 0);
  const redFling = tl.channel('redFling', 0);
  const blueFall = tl.channel('blueFall', 0);
  const solid = tl.channel('solid', 1);
  const prompt = tl.channel('prompt', 0);
  const promptOp = tl.channel('promptOp', 0);
  const wrongLbl = tl.channel('wrongLbl', 0);
  const try1 = tl.channel('try1', 0);
  const try2 = tl.channel('try2', 0);
  const standLbl = tl.channel('standLbl', 0);
  const downLbl = tl.channel('downLbl', 0);
  const cards = tl.channel('cards', 0);
  const faceLink = tl.channel('faceLink', 0);
  const stiff = tl.channel('stiff', 0);
  const studio = tl.channel('studio', 0);
  const copyBg = tl.channel('copyBg', 0);
  const copyPose = tl.channel('copyPose', 0);
  const clip = tl.channel('clip', 0);
  const note = tl.channel('note', 0);
  const swap = tl.channel('swap', 0);
  const swapArrows = tl.channel('swapArrows', 0);
  const leak = tl.channel('leak', 0);
  const leakLbl = tl.channel('leakLbl', 0);
  const orb = tl.channel('orb', 0);
  const qmark = tl.channel('qmark', 0);
  const ghost = tl.channel('ghost', 0);
  const who = tl.channel('who', 0);
  const main = tl.channel<Frame>('main', FRAME_HOME, frameInterp);
  const side = tl.channel<Frame>('side', LEFT, frameInterp);
  const build = tl.channel('build', 0);
  const construct = tl.channel('construct', 0);
  const sideOp = tl.channel('sideOp', 0);
  const beam = tl.channel('beam', 0);
  const pairLbl = tl.channel('pairLbl', 0);
  const block = tl.channel('block', 0);
  const decideLbl = tl.channel('decideLbl', 0);
  const drawLbl = tl.channel('drawLbl', 0);
  const crack = tl.channel('crack', 0);
  const hand = tl.channel('hand', 0);
  const guess = tl.channel('guess', 0);
  const afterImg = tl.channel('afterImg', 0);
  const override = tl.channel('override', 0);
  const inputs = tl.channel('inputs', 0);
  const engine = tl.channel('engine', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(fade, 1, { at: 0, dur: 1.4, ease: ease.enter });

  /** a new take: the frame blinks dark, and comes back reset */
  const cut = (at: number, reset: () => void) => {
    tl.tween(dim, 1, { at, dur: 0.2, ease: ease.linear });
    reset();
    tl.tween(dim, 0, { at: at + 0.24, dur: 0.36, ease: ease.enter });
  };
  const S = (at: number) => at + 0.22;

  // 0 — the duel: 0:04, red goes down, the camera circles
  tl.tween(clock, 4, { at: 1.2, dur: voice.on(0, 'four') - 1.2, ease: ease.linear });
  tl.tween(mark, 1, { at: voice.on(0, 'four'), dur: 0.5, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.on(0, 'four'), dur: 0.3, ease: ease.enter });
  tl.tween(glow, 0, { at: voice.on(0, 'four') + 0.6, dur: 0.8, ease: ease.move });
  tl.tween(clock, 4.2, { at: voice.on(0, 'four') + 0.2, dur: 1.4, ease: ease.linear });
  tl.tween(redFall, 1, { at: voice.on(0, 'knocked'), dur: 0.6, ease: ease.move });
  tl.tween(redFling, 0.7, { at: voice.on(0, 'knocked') + 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(clock, 6.5, { at: voice.on(0, 'stay'), dur: 2.6, ease: ease.linear });
  tl.tween(orbit, 1, { at: voice.on(0, 'circles') - 0.1, dur: 2.4, ease: ease.move });

  // 1 — a text prompt; the model invents the rest
  cut(voice.at(1) - 0.3, () => {
    const t = S(voice.at(1) - 0.3);
    tl.set(redFall, 0, t);
    tl.set(redFling, 0, t);
    tl.set(clock, 0, t);
  });
  tl.tween(promptOp, 1, { at: voice.on(1, 'text') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(prompt, 1, { at: voice.on(1, 'text'), dur: 1.4, ease: ease.linear });
  tl.tween(clock, 3, { at: voice.on(1, 'names'), dur: 7.5, ease: ease.linear });
  tl.tween(solid, 0, { at: voice.on(1, 'invent'), dur: 0.9, ease: ease.move });
  tl.tween(guess, 1, { at: voice.on(1, 'invent') + 0.3, dur: 0.5, ease: ease.enter });

  // 2 — the wrong fighter falls; or red falls and stands back up
  tl.tween(solid, 1, { at: voice.at(2), dur: 0.7, ease: ease.move });
  tl.tween(guess, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(promptOp, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(clock, 4, { at: voice.at(2), dur: voice.on(2, 'wrong#2') - voice.at(2), ease: ease.linear });
  tl.tween(blueFall, 1, { at: voice.on(2, 'wrong#2'), dur: 0.6, ease: ease.move });
  tl.tween(wrongLbl, 1, { at: voice.on(2, 'wrong#2'), dur: 0.4, ease: ease.enter });
  // the second take: cut just before "the right one", so red's fall begins as the blue take's label goes
  const fall2 = voice.on(2, 'the right one');
  const cut2 = fall2 - 0.42;
  tl.tween(wrongLbl, 0, { at: cut2 - 0.05, dur: 0.3, ease: ease.move });
  tl.tween(try1, 1, { at: voice.at(2) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(try1, 0, { at: cut2 - 0.05, dur: 0.25, ease: ease.move });
  tl.tween(try2, 1, { at: cut2 + 0.24, dur: 0.36, ease: ease.enter });
  tl.tween(try2, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.move });
  cut(cut2, () => {
    const t = S(cut2);
    tl.set(blueFall, 0, t);
    tl.set(clock, 3.7, t);
  });
  // red goes flat on "the right one falls" as the marker reaches 0:04, "down at 0:04" comes up with him,
  // and he lies there until "stands back up", the longest the line allows
  tl.tween(clock, 4, { at: S(cut2), dur: fall2 + 0.3 - S(cut2), ease: ease.linear });
  tl.tween(redFall, 1, { at: fall2, dur: 0.32, ease: ease.move });
  tl.tween(redFling, 0.7, { at: fall2 + 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(downLbl, 1, { at: fall2 + 0.05, dur: 0.3, ease: ease.enter });
  // flat from "the right one" to "up": about two seconds
  const rise = voice.on(2, 'up') - 0.04;
  tl.tween(clock, 6, { at: fall2 + 0.3, dur: rise + 0.6 - fall2 - 0.3, ease: ease.linear });
  // he rises across "stands back up", and the label lands as he does; a ghost keeps the fall in view
  tl.tween(afterImg, 1, { at: rise, dur: 0.4, ease: ease.enter });
  tl.tween(redFall, 0, { at: rise, dur: 0.5, ease: ease.move });
  tl.tween(redFling, 0, { at: rise, dur: 0.4, ease: ease.move });
  tl.tween(standLbl, 1, { at: rise - 0.07, dur: 0.12, ease: ease.enter });
  tl.tween(standLbl, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(downLbl, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(afterImg, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.move });

  // 3 — portraits: the faces hold, but pose and backdrop are copied
  cut(voice.at(3), () => {
    tl.set(clock, 0, S(voice.at(3)));
  });
  tl.tween(clock, 3, { at: voice.at(3) + 0.6, dur: 9, ease: ease.linear });
  tl.tween(cards, 1, { at: voice.on(3, 'portrait') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(faceLink, 1, { at: voice.on(3, 'faces'), dur: 0.6, ease: ease.enter });
  tl.tween(faceLink, 0, { at: voice.on(3, 'pose') - 0.3, dur: 0.5, ease: ease.move });
  // on "pose and background" a flat copy of each card stands up behind its fighter, and both snap into its stance
  tl.tween(stiff, 1, { at: voice.on(3, 'pose') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(studio, 1, { at: voice.on(3, 'pose') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(copyPose, 1, { at: voice.on(3, 'pose'), dur: 0.4, ease: ease.enter });
  tl.tween(copyBg, 1, { at: voice.on(3, 'background') - 0.05, dur: 0.4, ease: ease.enter });

  // 4 — a fight clip and a timed note: outfits swap, an actor leaks in
  tl.tween(clip, 1, { at: voice.on(4, 'clip') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(stiff, 0, { at: voice.on(4, 'clip') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(studio, 0, { at: voice.on(4, 'clip') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(copyPose, 0, { at: voice.on(4, 'clip') + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(copyBg, 0, { at: voice.on(4, 'clip') + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(note, 1, { at: voice.on(4, 'note') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(clock, 4, { at: voice.on(4, 'note'), dur: voice.on(4, 'four') - voice.on(4, 'note'), ease: ease.linear });
  tl.tween(glow, 1, { at: voice.on(4, 'four'), dur: 0.3, ease: ease.enter });
  tl.tween(glow, 0, { at: voice.on(4, 'four') + 0.5, dur: 0.8, ease: ease.move });
  tl.tween(redFall, 1, { at: voice.on(4, 'four'), dur: 0.6, ease: ease.move });
  tl.tween(redFling, 0.7, { at: voice.on(4, 'four') + 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(clock, 5.5, { at: voice.after(4, 'seconds'), dur: 5, ease: ease.linear });
  tl.tween(swap, 1, { at: voice.on(4, 'outfits'), dur: 0.8, ease: ease.move });
  tl.tween(swapArrows, 1, { at: voice.on(4, 'outfits'), dur: 0.5, ease: ease.enter });
  tl.tween(swapArrows, 0, { at: voice.on(4, 'outfits') + 2.0, dur: 0.6, ease: ease.move });
  // the label lands on "the clip", the stranger is fully in on "leak"
  tl.tween(leakLbl, 1, { at: voice.on(4, 'clip#2') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(leak, 1, { at: voice.on(4, 'clip#2') + 0.1, dur: voice.after(4, 'leak') - voice.on(4, 'clip#2') - 0.1, ease: ease.enter });

  // 5 — every take, flipped through; the model may override all three inputs
  const t5 = voice.at(5);
  tl.tween(cards, 0, { at: t5 - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(clip, 0, { at: t5 - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(note, 0, { at: t5 - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(leakLbl, 0, { at: t5 - 0.3, dur: 0.4, ease: ease.move });
  const takes: [number, () => void][] = [
    [voice.on(5, 'each'), () => {
      const t = S(voice.on(5, 'each'));
      tl.set(swap, 0, t); tl.set(leak, 0, t); tl.set(redFall, 0, t); tl.set(redFling, 0, t);
      tl.set(blueFall, 1, t); tl.set(clock, 4, t);
    }],
    [voice.on(5, 'one'), () => {
      const t = S(voice.on(5, 'one'));
      tl.set(blueFall, 0, t); tl.set(redFall, 1, t);
      tl.tween(redFall, 0.3, { at: t + 0.2, dur: 0.7, ease: ease.move });
    }],
    [voice.on(5, 'another'), () => {
      const t = S(voice.on(5, 'another'));
      tl.set(redFall, 0, t); tl.set(stiff, 1, t); tl.set(studio, 1, t);
    }],
    [voice.on(5, 'three'), () => {
      const t = S(voice.on(5, 'three'));
      tl.set(stiff, 0, t); tl.set(studio, 0, t); tl.set(swap, 1, t); tl.set(leak, 1, t);
      tl.set(redFall, 1, t); tl.set(redFling, 0.7, t);
    }],
    [voice.on(5, 'video') - 0.25, () => {
      const t = S(voice.on(5, 'video') - 0.25);
      tl.set(swap, 0, t); tl.set(leak, 0, t); tl.set(redFall, 0, t); tl.set(redFling, 0, t);
      tl.set(clock, 3.6, t);
    }],
  ];
  takes.forEach(([at, reset]) => cut(at, reset));
  tl.tween(clock, 4, { at: voice.on(5, 'video'), dur: 0.8, ease: ease.linear });
  tl.tween(main, ASIDE, { at: voice.on(5, 'video') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(orb, 1, { at: voice.on(5, 'video'), dur: 0.7, ease: ease.enter });
  tl.tween(override, 1, { at: voice.on(5, 'override') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(inputs, 1, { at: voice.on(5, 'prompt') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(inputs, 2, { at: voice.on(5, 'portraits') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(inputs, 3, { at: voice.on(5, 'clip') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(redFall, 0.5, { at: voice.on(5, 'settles') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(qmark, 1, { at: voice.on(5, 'settles'), dur: 0.5, ease: ease.pop });

  // 6 — who should decide?
  tl.tween(orb, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });
  tl.tween(override, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(inputs, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });
  tl.tween(main, FRAME_HOME, { at: voice.at(6) + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(qmark, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(redFall, 1, { at: voice.at(6), dur: 0.7, ease: ease.move });
  tl.tween(redFling, 0.7, { at: voice.at(6) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(6, 'who'), dur: 0.6, ease: ease.enter });
  tl.tween(who, 1, { at: voice.on(6, 'something') - 0.05, dur: 0.7, ease: ease.enter });

  // 7 — traditional graphics: an artist or an engine builds the scene, a renderer paints it
  tl.tween(who, 0, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(ghost, 0, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(main, RIGHT, { at: voice.at(7), dur: 1.3, ease: ease.move });
  // the construction draws itself: floor lines on "An artist", then the walls, then the two boxes, whole on "builds the scene"
  tl.tween(sideOp, 1, { at: voice.on(7, 'An') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(construct, 1, { at: voice.on(7, 'An'), dur: voice.on(7, 'engine') + 0.2 - voice.on(7, 'An'), ease: ease.linear });
  tl.tween(engine, 1, { at: voice.on(7, 'engine') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(build, 1, { at: voice.on(7, 'engine') + 0.1, dur: voice.on(7, 'scene') - voice.on(7, 'engine') - 0.1, ease: ease.move });
  tl.tween(pairLbl, 1, { at: voice.on(7, 'scene'), dur: 0.5, ease: ease.enter });
  tl.tween(beam, 1, { at: voice.on(7, 'turns'), dur: 1.0, ease: ease.draw });

  // 8 — one model did both; the jobs pull apart again
  tl.tween(pairLbl, 0, { at: voice.at(8) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(beam, 0, { at: voice.at(8) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(engine, 0, { at: voice.at(8) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(main, MIDDLE, { at: voice.on(8, 'both') - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(side, MIDDLE, { at: voice.on(8, 'both') - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(sideOp, 0, { at: voice.on(8, 'both') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(block, 1, { at: voice.on(8, 'one') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(decideLbl, 1, { at: voice.on(8, 'deciding'), dur: 0.5, ease: ease.enter });
  tl.tween(drawLbl, 1, { at: voice.on(8, 'drawing'), dur: 0.5, ease: ease.enter });
  tl.tween(crack, 1, { at: voice.on(8, 'pulling'), dur: 0.7, ease: ease.draw });
  tl.tween(sideOp, 1, { at: voice.on(8, 'apart') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(side, LEFT, { at: voice.on(8, 'apart') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(main, RIGHT, { at: voice.on(8, 'apart') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(block, 0, { at: voice.on(8, 'apart') + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(hand, 1, { at: voice.on(8, 'handing'), dur: 0.9, ease: ease.draw });

  return {
    tl, life, fade, orbit, clock, mark, glow, dim, redFall, redFling, blueFall, solid, prompt, promptOp,
    wrongLbl, try1, try2, standLbl, downLbl, cards, faceLink, stiff, studio, copyBg, copyPose, construct, clip, note, swap, swapArrows, leak, leakLbl, orb,
    qmark, ghost, who, main, side, build, sideOp, beam, pairLbl, block, decideLbl, drawLbl, crack, hand,
    guess, afterImg, override, inputs, engine,
  };
}
const scene = buildScene();

function FilmStrip({ x, y, w, opacity }: { x: number; y: number; w: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const h = w * 0.62;
  const holes = Array.from({ length: 7 }, (_, i) => x + 8 + (i * (w - 16)) / 6);
  const cell = (w - 24) / 3;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="#1b1714" stroke="#6b5a48" strokeWidth={2} />
      {holes.map((hx, i) => (
        <g key={i}>
          <rect x={hx - 4} y={y + 5} width={8} height={7} rx={1.5} fill="#5b4c3d" />
          <rect x={hx - 4} y={y + h - 12} width={8} height={7} rx={1.5} fill="#5b4c3d" />
        </g>
      ))}
      {[0, 1, 2].map((i) => {
        const cx = x + 12 + i * (cell + 0) + cell / 2;
        const top = y + 18;
        const ch = h - 36;
        return (
          <g key={i}>
            <rect x={cx - cell / 2 + 2} y={top} width={cell - 4} height={ch} fill="#5e5140" />
            <circle cx={cx - 9 + i * 2} cy={top + ch * 0.3} r={4} fill="#d9b48c" />
            <line x1={cx - 9 + i * 2} y1={top + ch * 0.42} x2={cx - 10 + i * 2} y2={top + ch * 0.85} stroke="#8a7a4a" strokeWidth={6} strokeLinecap="round" />
            <circle cx={cx + 9} cy={top + ch * 0.3} r={4} fill="#d9b48c" />
            <line x1={cx + 9} y1={top + ch * 0.42} x2={cx + 9 - i * 3} y2={top + ch * 0.85} stroke="#4c5a6a" strokeWidth={6} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}

/** where the flat copy of a portrait card stands, behind a fighter, in frame units */
function backdropBox(v: ReturnType<typeof view>, x: number) {
  const foot = project(v, x, 0, -0.6);
  const w = foot.s * 1.7;
  const h = w * 1.25;
  // lifted a little, so the head sits inside the backdrop the way it does on the card
  const bottom = foot.y - foot.s * 0.32;
  return { cx: foot.x, w, h, bottom, top: bottom - h, left: foot.x - w / 2 };
}

/** The portrait card's own backdrop, blown up and stood behind its fighter: same gray-blue, same rounded corners, same frame. */
function Backdrop({ v, x, jacket, up, id }: { v: ReturnType<typeof view>; x: number; jacket: string; up: number; id: string }) {
  if (up <= 0.001) return null;
  const b = backdropBox(v, x);
  const k = b.w / 130; // the card at the side is 130 wide
  const rise = clamp(up);
  return (
    <g opacity={clamp(up * 3)} transform={`translate(0, ${b.bottom}) scale(1, ${rise}) translate(0, ${-b.bottom})`}>
      <defs>
        <clipPath id={`${id}-c`}>
          <rect x={b.left} y={b.top} width={b.w} height={b.h} rx={8 * k} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-c)`}>
        <rect x={b.left} y={b.top} width={b.w} height={b.h} fill="#6a7486" />
        <ellipse cx={b.cx} cy={b.top + b.h * 0.35} rx={b.w * 0.55} ry={b.h * 0.4} fill="#8d97a8" opacity={0.6} />
      </g>
      <rect x={b.left} y={b.top} width={b.w} height={b.h} rx={8 * k} fill="none" stroke={jacket} strokeWidth={5 * k * 0.8} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const yaw = orbitYaw(life * 0.11, 0.17) * s.get(scene.orbit);
  const v = view({ yaw, zoom: 1.1 });
  const phase = life * 2.4;
  const fade = s.get(scene.fade);
  const main = s.get(scene.main);
  const side = s.get(scene.side);
  const swap = s.get(scene.swap);
  const solid = s.get(scene.solid);
  const red: Pose = { fall: s.get(scene.redFall), fling: s.get(scene.redFling), stiff: s.get(scene.stiff) };
  const blue: Pose = { fall: s.get(scene.blueFall), fling: s.get(scene.blueFall) * 0.6, stiff: s.get(scene.stiff) };
  const redJacket = mix(RED, BLUE, swap);
  const blueJacket = mix(BLUE, RED, swap);
  const leak = s.get(scene.leak);
  const ghost = s.get(scene.ghost);
  const cards = s.get(scene.cards);
  const faceLink = s.get(scene.faceLink);
  const clipP = s.get(scene.clip);
  const noteP = s.get(scene.note);
  const prompt = s.get(scene.prompt);
  const promptOp = s.get(scene.promptOp);
  const orb = s.get(scene.orb);
  const qmark = s.get(scene.qmark);
  const who = s.get(scene.who);
  const build = s.get(scene.build);
  const sideOp = s.get(scene.sideOp);
  const beam = s.get(scene.beam);
  const pairLbl = s.get(scene.pairLbl);
  const block = s.get(scene.block);
  const crack = s.get(scene.crack);
  const hand = s.get(scene.hand);
  const decideLbl = s.get(scene.decideLbl);
  const drawLbl = s.get(scene.drawLbl);
  const afterImg = s.get(scene.afterImg);
  const guess = s.get(scene.guess);
  const override = s.get(scene.override);
  const inputs = s.get(scene.inputs);
  const engine = s.get(scene.engine);
  const studio = s.get(scene.studio);
  const redCard = backdropBox(v, RX);

  const redHead = toStage(main, headPoint(v, RX, 1, red));
  const blueHead = toStage(main, headPoint(v, BX, -1, blue, 1.08));
  const redStandHead = toStage(main, headPoint(v, RX, 1, { fall: 0, fling: 0, stiff: 0 }));

  // the construction: the same courtyard as the engine holds it
  const vs = view({ yaw: yaw * 0.6, zoom: 1.1 });
  const boxIn = clamp(build * 1.6 - 0.4);
  const boxA = boxTop(vs, RX, 1, 1);
  const boxB = boxTop(vs, BX, -1, 0);

  const typed = PROMPT.slice(0, Math.round(prompt * PROMPT.length));
  const cardSlide = (1 - cards) * 260;

  // block around the merged frame, and the crack through it
  const bx0 = MIDDLE.x - 22;
  const by0 = MIDDLE.y - 22;
  const bw = FW * MIDDLE.k + 44;
  const bh = FH * MIDDLE.k + 44;
  const crackPts = Array.from({ length: 9 }, (_, i) => {
    const y = by0 + (i / 8) * bh;
    const x = 640 + (i % 2 ? 10 : -10) * (i > 0 && i < 8 ? 1 : 0);
    return `${x},${y}`;
  });

  const rightEdge = toStage(side, { x: FW, y: FH / 2 });
  const leftEdge = toStage(main, { x: 0, y: FH / 2 });

  return (
    <g opacity={fade}>
      {/* the construction, built by someone */}
      <Shot frame={side} id={`${ID}-side`} opacity={sideOp} borderColor="#c9ccd2" border={0.5}>
        <World v={vs} paint={0} id={`${ID}-sw`} reveal={s.get(scene.construct)} />
        <g opacity={clamp(build * 2)}>
          <GrayBox v={vs} x={RX} facing={1} tip={1} lift={(1 - boxIn) * 1.2} opacity={boxIn} />
          <GrayBox v={vs} x={BX} facing={-1} tip={0} lift={(1 - clamp(boxIn * 1.2)) * 1.2} opacity={boxIn} />
        </g>
      </Shot>
      {sideOp > 0.01 && (
        <g opacity={sideOp * clamp(build * 2 - 1)}>
          <Tag {...toStage(side, { x: boxA.x, y: boxA.y - 26 })} text="A" size={22} />
          <Tag {...toStage(side, { x: boxB.x, y: boxB.y - 26 })} text="B" size={22} />
        </g>
      )}

      {/* the painted frame */}
      <Shot frame={main} id={`${ID}-main`}>
        <World v={v} paint={1} id={`${ID}-w`} />
        <Backdrop v={v} x={RX} jacket={RED} up={studio} id={`${ID}-bdr`} />
        <Backdrop v={v} x={BX} jacket={BLUE} up={studio} id={`${ID}-bdb`} />
        <g opacity={lerp(0.55, 1, solid)}>
          {leak > 0.01 && (
            <Fighter v={v} x={LEAK_X} z={LEAK_Z} facing={-1} pose={{ fall: 0, fling: 0, stiff: 0.3 }} jacket="#9a8a52" phase={phase + 1} opacity={leak} solid={0.7} id={`${ID}-leak`} />
          )}
          {ghost > 0.01 && (
            <Fighter v={v} x={RX} facing={1} pose={{ fall: 0, fling: 0, stiff: 0 }} jacket={RED} ghost={ghost * (0.35 + 0.65 * flicker(life, 1))} id={`${ID}-ghost`} />
          )}
          {afterImg > 0.01 && (
            <Fighter v={v} x={RX} facing={1} pose={{ fall: 1, fling: 0.7, stiff: 0 }} jacket={RED} ghost={afterImg * 0.9} id={`${ID}-after`} />
          )}
          <Fighter v={v} x={BX} facing={-1} pose={blue} jacket={blueJacket} size={1.08} solid={solid} phase={phase + 2} id={`${ID}-blue`} />
          <Fighter v={v} x={RX} facing={1} pose={red} jacket={redJacket} solid={solid} phase={phase} id={`${ID}-red`} />
        </g>
        <rect x={-10} y={-10} width={FW + 20} height={FH + 20} fill="#000" opacity={s.get(scene.dim) * 0.92} />
      </Shot>
      <Scrubber frame={main} t={s.get(scene.clock)} mark={s.get(scene.mark)} glow={s.get(scene.glow)} />

      {/* 1: the text prompt */}
      {promptOp > 0.01 && (
        <g opacity={promptOp}>
          <rect x={196} y={46} width={790} height={56} rx={12} fill="#0d0a09" opacity={0.84} stroke="#ffffff" strokeOpacity={0.18} />
          <text x={218} y={82} fontFamily={MONO} fontSize={22} fill={MUTED} fontWeight={600}>
            text prompt
          </text>
          <text x={392} y={84} fontFamily={MONO} fontSize={28} fill={INK}>
            {typed}
            <tspan fill={AMBER} opacity={prompt < 1 || Math.sin(life * 6) > 0 ? 1 : 0}>
              ▍
            </tspan>
          </text>
        </g>
      )}

      {/* 2: what goes wrong, in two tries */}
      {([['try 1', scene.try1], ['try 2', scene.try2]] as const).map(([name, ch]) => {
        const at = toStage(main, { x: 28, y: 48 });
        return <Label key={name} x={at.x} y={at.y} text={name} size={28} color={INK} anchor="start" opacity={s.get(ch)} />;
      })}
      <Label x={blueHead.x - 90} y={blueHead.y - 74} text="wrong fighter falls" size={30} color={BAD} opacity={s.get(scene.wrongLbl)} />
      <Label x={redStandHead.x} y={redStandHead.y - 50} text="stands back up" size={30} color={BAD} opacity={s.get(scene.standLbl)} />
      {(() => {
        const lying = toStage(main, headPoint(v, RX, 1, { fall: 1, fling: 0.7, stiff: 0 }));
        return <Label x={lying.x - 34} y={lying.y + 62} text="down at 0:04" size={24} color={INK} anchor="start" opacity={s.get(scene.downLbl)} />;
      })()}
      {/* the model's guess: the half-made fighters, and later the standing red it keeps drawing */}
      <Label x={blueHead.x + 70} y={blueHead.y + 70} text="the model's guess" size={30} color={AMBER} anchor="start" opacity={guess} />
      <Label x={redStandHead.x - 46} y={redStandHead.y + 14} text="the model's guess" size={28} color={AMBER} anchor="end" opacity={ghost} />

      {/* 3: portraits */}
      {cards > 0.01 && (
        <g>
          <g transform={`rotate(-4, ${105 - cardSlide}, 140)`}>
            <Portrait x={40 - cardSlide} y={58} w={130} jacket={RED} opacity={cards} id={`${ID}-pr`} />
          </g>
          <g transform={`rotate(4, ${1175 + cardSlide}, 140)`}>
            <Portrait x={1110 + cardSlide} y={58} w={130} jacket={BLUE} opacity={cards} id={`${ID}-pb`} />
          </g>
          <Label x={105 - cardSlide} y={256} text="portrait" size={24} opacity={cards} />
          <Label x={1175 + cardSlide} y={256} text="portrait" size={24} opacity={cards} />
        </g>
      )}
      {faceLink > 0.01 && (
        <g opacity={faceLink} stroke={INK} strokeWidth={2.5} strokeDasharray="6 7" fill="none">
          <path d={`M170,150 Q${(170 + redHead.x) / 2},${redHead.y - 70} ${redHead.x - 22},${redHead.y - 10}`} />
          <path d={`M1110,150 Q${(1110 + blueHead.x) / 2},${blueHead.y - 70} ${blueHead.x + 22},${blueHead.y - 10}`} />
          <circle cx={redHead.x} cy={redHead.y} r={24} strokeDasharray="none" />
          <circle cx={blueHead.x} cy={blueHead.y} r={26} strokeDasharray="none" />
        </g>
      )}

      {/* what got copied: the cards' backdrop, and their stance */}
      <Label x={640} y={main.y + redCard.top - 20} text="copied background" size={28} opacity={s.get(scene.copyBg)} />
      <Label x={main.x + redCard.left - 16} y={main.y + redCard.bottom - 110} text="copied pose" size={28} anchor="end" opacity={s.get(scene.copyPose)} />

      {/* 4: the clip and the note */}
      <FilmStrip x={40 - (1 - clipP) * 260} y={286} w={130} opacity={clipP} />
      <Label x={105 - (1 - clipP) * 260} y={400} text="fight clip" size={24} opacity={clipP} />
      {noteP > 0.01 && (
        <g opacity={noteP} transform={`translate(${(1 - noteP) * 260}, 0) rotate(3, 1175, 330)`}>
          <rect x={1110} y={284} width={130} height={100} rx={4} fill="#f3e3b5" />
          <text x={1175} y={324} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={700} fill="#2a2116">
            red falls
          </text>
          <text x={1175} y={364} textAnchor="middle" fontFamily={MONO} fontSize={28} fontWeight={700} fill="#b4232a">
            0:04
          </text>
        </g>
      )}
      {s.get(scene.swapArrows) > 0.01 && (() => {
        const r = toStage(main, headPoint(v, RX, 1, red));
        const b = toStage(main, headPoint(v, BX, -1, blue, 1.08));
        const a0 = { x: r.x + 30, y: r.y + 20 };
        const a1 = { x: b.x - 34, y: b.y + 50 };
        const mx = (a0.x + a1.x) / 2;
        const my = Math.min(a0.y, a1.y) - 60;
        const head = (p: { x: number; y: number }, dx: number) => `M${p.x},${p.y} l${dx * 16},-12 M${p.x},${p.y} l${dx * 4},-20`;
        return (
          <g opacity={s.get(scene.swapArrows)} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round">
            <path d={`M${a0.x},${a0.y} Q${mx},${my - 40} ${a1.x},${a1.y}`} />
            <path d={head(a0, 1)} />
            <path d={head(a1, -1)} />
            <Label x={mx} y={my - 30} text="outfits swap" size={30} color={BAD} />
          </g>
        );
      })()}
      {(() => {
        const lp = toStage(main, headPoint(v, LEAK_X, -1, { fall: 0, fling: 0, stiff: 0.3 }, 1, LEAK_Z));
        return <Label x={lp.x - 10} y={lp.y - 34} text="from the clip" size={26} color={BAD} opacity={s.get(scene.leakLbl)} />;
      })()}

      {/* 5: three inputs, each one the video model may override */}
      {orb > 0.01 && (
        <g opacity={orb}>
          <ModelOrb x={ORB.x} y={ORB.y} r={46} phase={life} id={`${ID}-orb`} heat={override} />
          <Label x={ORB.x} y={ORB.y + 94} text="video" size={28} color={AMBER} />
          <Label x={ORB.x} y={ORB.y + 128} text="model" size={28} color={AMBER} />
          <Label x={ORB.x} y={ORB.y + 176} text="may override" size={26} color={INK} opacity={override} />
        </g>
      )}
      {inputs > 0.01 &&
        INPUTS.map((name, i) => {
          const p = clamp(inputs - i);
          if (p <= 0.01) return null;
          const y = INPUT_Y[i];
          const x0 = INPUT_X + tagWidth(name, 24) / 2 + 8;
          const x1 = ORB.x - 52;
          const y1 = ORB.y + (i - 1) * 24;
          // the dotted line runs out to the orb, and a spark rides it in
          const draw = clamp(p * 1.4);
          const run = (life * 0.7 + i * 0.33) % 1;
          const bez = (u: number) => {
            const a = 1 - u;
            return {
              x: a * a * a * x0 + 3 * a * a * u * (x0 + 60) + 3 * a * u * u * (x1 - 50) + u * u * u * x1,
              y: a * a * a * y + 3 * a * a * u * y + 3 * a * u * u * y1 + u * u * u * y1,
            };
          };
          const spark = bez(run);
          return (
            <g key={name} opacity={clamp(p * 1.6) * orb}>
              <path
                d={`M${x0},${y} C${x0 + 60},${y} ${x1 - 50},${y1} ${x1},${y1}`}
                fill="none"
                stroke={AMBER}
                strokeWidth={2.5}
                strokeDasharray={`3 7`}
                strokeLinecap="round"
                opacity={0.9 * draw}
              />
              {draw > 0.99 && <circle cx={spark.x} cy={spark.y} r={4} fill="#fff1d0" opacity={0.85} />}
              <Tag x={INPUT_X} y={y} text={name} size={24} />
            </g>
          );
        })}
      <Label x={redHead.x + 30} y={redHead.y - 40} text="?" size={84} color={AMBER} weight={800} opacity={qmark} />

      {/* 6: who decides? */}
      <Label x={640} y={128} text="Who decides?" size={92} color={INK} weight={800} opacity={who} />

      {/* 7: scene → pixels */}
      {beam > 0.01 && (
        <g>
          <line x1={rightEdge.x + 6} y1={rightEdge.y} x2={lerp(rightEdge.x + 6, leftEdge.x - 10, beam)} y2={leftEdge.y} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
          <circle cx={lerp(rightEdge.x + 6, leftEdge.x - 10, beam)} cy={leftEdge.y} r={9} fill="#fff1d0" />
          <circle cx={lerp(rightEdge.x + 6, leftEdge.x - 10, beam)} cy={leftEdge.y} r={20} fill={AMBER} opacity={0.3} />
        </g>
      )}
      {/* the engine that builds it */}
      <EngineIcon x={LEFT.x + 26} y={side.y - 46} size={34} opacity={engine * sideOp} lit={engine * clamp(build * 2)} />
      <Label x={LEFT.x + 68} y={side.y - 34} text="engine" size={30} color="#d6d8dd" anchor="start" opacity={engine * sideOp} />
      <Label x={LEFT.x + (FW * LEFT.k) / 2} y={470} text="scene" size={34} color="#c9ccd2" opacity={pairLbl} />
      <Label x={RIGHT.x + (FW * RIGHT.k) / 2} y={470} text="pixels" size={34} color={AMBER} opacity={pairLbl * clamp(beam * 2)} />

      {/* 8: one model, cracked in two */}
      {block > 0.01 && (
        <g opacity={block}>
          <rect x={bx0} y={by0} width={bw} height={bh} rx={22} fill="none" stroke={AMBER} strokeWidth={4} />
          <Label x={640} y={by0 - 22} text="one model" size={34} color={AMBER} />
        </g>
      )}
      {crack > 0.01 && block > 0.01 && (
        <polyline
          points={crackPts.join(' ')}
          fill="none"
          stroke={INK}
          strokeWidth={4}
          strokeDasharray={900}
          strokeDashoffset={900 * (1 - crack)}
          opacity={block}
        />
      )}
      {(() => {
        const l = toStage(side, { x: FW / 2, y: 0 });
        const r = toStage(main, { x: FW / 2, y: 0 });
        const merged = block > 0.01 && sideOp < 0.5;
        const lx = merged ? 640 - 130 : l.x;
        const rx = merged ? 640 + 130 : r.x;
        return (
          <g>
            <Label x={lx} y={by0 + 64} text="decide" size={34} color="#d6d8dd" opacity={decideLbl * (merged ? 1 : 0)} />
            <Label x={rx} y={by0 + 64} text="draw" size={34} color={AMBER} opacity={drawLbl * (merged ? 1 : 0)} />
            <Label x={l.x} y={l.y - 22} text="decide" size={34} color="#d6d8dd" opacity={decideLbl * (merged ? 0 : sideOp)} />
            <Label x={r.x} y={r.y - 22} text="draw" size={34} color={AMBER} opacity={drawLbl * (merged ? 0 : sideOp)} />
          </g>
        );
      })()}
      {hand > 0.01 && (
        <g>
          <line x1={rightEdge.x + 8} y1={rightEdge.y} x2={lerp(rightEdge.x + 8, leftEdge.x - 14, hand)} y2={leftEdge.y} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
          {hand > 0.95 && <path d={`M${leftEdge.x - 14},${leftEdge.y} l-16,-10 l0,20 z`} fill={AMBER} />}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

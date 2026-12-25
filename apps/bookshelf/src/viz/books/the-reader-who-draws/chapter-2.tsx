// The Reader Who Draws, chapter 2: the same reader (its eyes and language model tinted, both kept) gets a small gold
// head; it looks at a canvas of static, guesses the picture, steps toward it again and again until a street clears,
// drawn patch by patch as raw pixels, with no VAE in between. Reading leaves the head idle; seven named pairs of
// scores show what moved. Then one dial in the head lights up, and an orange shortcut pipe plugs straight into it.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  Beam,
  DETAIL,
  Dial,
  DIM,
  FONT,
  HEAD,
  HEAD_H,
  Head,
  INK,
  Label,
  OCR7,
  OTHER,
  PATCH,
  PIX,
  PixelCanvas,
  READER,
  ReadingRows,
  Reader,
  STREET,
  T7,
  clamp,
  frac,
  lerp,
  mix,
  rowX,
  rowY,
  smooth,
  span,
  stackTop,
} from './cast';
import type { P2 } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-reader-who-draws-2';

// layout
const SX = 330;
const SB = 505;
const TOP = stackTop(SB);
const HEAD_BASE = TOP - 6;
const CV = { x: 760, y: 130, size: 330 };
const GAPX = 618;
const GUESS = { x: 533, y: 120, size: 170 };
// the patch that is lifted out: the one holding the sign's first letters
const TP = { px: 5, py: 2 };
const tileRect = { x: CV.x + ((TP.px * PATCH) / PIX) * CV.size, y: CV.y + ((TP.py * PATCH) / PIX) * CV.size, size: (PATCH / PIX) * CV.size };
const BIGP = { x: GAPX - 96, y: 196, size: 192 };
const LAYER = (k: number) => ({ x: GAPX - 40, y: 118 + k * 124, size: 104 });
const LAYER_C = ['#ff6b6b', '#5ee28a', '#6aa8ff'];
const LAYER_N = ['R', 'G', 'B'];
// the VAE hourglass and its code
const NECK = { x: GAPX, y: 300 };
const CODE = 48;
const codeCells: string[] = [];
for (let cy = 0; cy < 4; cy++)
  for (let cx = 0; cx < 4; cx++) {
    let r = 0;
    let g = 0;
    let b = 0;
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const k = ((cy * 16 + y) * PIX + cx * 16 + x) * 3;
        r += STREET[k];
        g += STREET[k + 1];
        b += STREET[k + 2];
      }
    const n = 256;
    codeCells.push(`rgb(${Math.round((r / n) * 255)},${Math.round((g / n) * 255)},${Math.round((b / n) * 255)})`);
  }
// one dial on the head's front face, and the shortcut pipe that ends in it
const HDIAL = { x: SX - 58, y: HEAD_BASE - HEAD_H / 2, r: 17 };
const PIPE_A: P2 = [CV.x, CV.y + 60];
// seven reading tests, one row each: the original reader (outline) against Beers (filled)
const ROWS = { x: 830, y: 240, width: 380 };
const RWQ7 = 2; // RealWorldQA, the second-biggest fall
// the lens that pops out of the head and shows its one dial large
const LENS = { x: 300, y: 84, r: 38, dial: 28 };
const PIPE_L: P2 = [LENS.x + LENS.r + 2, LENS.y];
const PIPE_LC: P2 = [560, 92];
// the reader's two parts: its eyes (the lowest plates) and its language model (the rest)
const EYES = '#8cc4ff';
const LM = '#c4fff4';
const EYE_PLATES = 3;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const V = voice;
  const ch = (name: string, v = 0) => tl.channel(name, v);

  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the reader it starts from: its eyes and its language model light in two tints, and both stay
  const eyesT = ch('eyesT');
  const lmT = ch('lmT');
  const eyesL = ch('eyesL');
  const lmL = ch('lmL');
  const sameL = ch('sameL');
  tl.tween(eyesT, 1, { at: V.on(0, 'part'), dur: 0.7, ease: ease.move });
  tl.tween(eyesL, 1, { at: V.on(0, 'looks'), dur: 0.5, ease: ease.enter });
  tl.tween(lmT, 1, { at: V.on(0, 'language'), dur: 0.7, ease: ease.move });
  tl.tween(lmL, 1, { at: V.on(0, 'language'), dur: 0.5, ease: ease.enter });
  tl.tween(sameL, 1, { at: V.on(0, 'neither'), dur: 0.5, ease: ease.enter });

  // 1 — a canvas of static
  const frame = ch('frame');
  const stat = ch('stat');
  const statL = ch('statL');
  tl.tween(eyesL, 0, { at: V.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(lmL, 0, { at: V.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(sameL, 0, { at: V.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(frame, 1, { at: V.on(1, 'canvas') - 0.15, dur: 0.6, ease: ease.draw });
  tl.tween(stat, 1, { at: V.on(1, 'canvas') - 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(statL, 1, { at: V.on(1, 'static'), dur: 0.5, ease: ease.enter });

  // 2 — the reader takes in the static, the step and the request
  const look = ch('look');
  const pulse = ch('pulse', -9);
  const steps = ch('steps');
  const tag = ch('tag');
  const req = ch('req');
  const reqBeam = ch('reqBeam');
  tl.tween(statL, 0, { at: V.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(look, 1, { at: V.on(2, 'take') - 0.1, dur: Math.max(0.5, V.on(2, 'static') - V.on(2, 'take') + 0.1), ease: ease.draw });
  tl.set(pulse, -0.1, V.on(2, 'static'));
  tl.tween(pulse, 1.15, { at: V.on(2, 'static'), dur: 1.2, ease: ease.linear });
  tl.tween(tag, 1, { at: V.on(2, 'which'), dur: 0.5, ease: ease.pop });
  tl.tween(steps, 1, { at: V.on(2, 'step'), dur: 0.3, ease: ease.enter });
  tl.tween(req, 1, { at: V.on(2, 'written'), dur: 0.6, ease: ease.linear });
  tl.tween(reqBeam, 1, { at: V.on(2, 'request'), dur: 0.6, ease: ease.draw });

  // 3 — the head, and its first guess
  const head = ch('head');
  const headL = ch('headL');
  const guess = ch('guess');
  const gSharp = ch('gSharp');
  const headBeam = ch('headBeam');
  const reqDone = V.on(2, 'written') + 0.6;
  tl.tween(req, 0, { at: Math.max(V.at(3), reqDone + 2.0), dur: 0.5, ease: ease.enter });
  tl.tween(reqBeam, 0, { at: Math.max(V.at(3), reqDone + 2.0), dur: 0.5, ease: ease.enter });
  tl.tween(look, 0, { at: V.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(tag, 0, { at: V.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(eyesT, 0, { at: V.on(3, 'small') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(lmT, 0, { at: V.on(3, 'small') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(head, 1, { at: V.on(3, 'small') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(headL, 1, { at: V.on(3, 'head'), dur: 0.5, ease: ease.enter });
  tl.tween(headBeam, 1, { at: V.on(3, 'guesses'), dur: 0.5, ease: ease.draw });
  tl.tween(guess, 1, { at: V.on(3, 'guesses') + 0.15, dur: 0.6, ease: ease.enter });

  // 4 — half a billion against four billion
  const lift = ch('lift');
  const halfL = ch('halfL');
  const fourL = ch('fourL');
  tl.tween(guess, 0, { at: V.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(headBeam, 0, { at: V.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(headL, 0, { at: V.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(lift, 1, { at: V.on(4, 'half'), dur: 0.6, ease: ease.move });
  tl.tween(halfL, 1, { at: V.on(4, 'half'), dur: 0.5, ease: ease.enter });
  tl.tween(fourL, 1, { at: V.on(4, 'four'), dur: 0.7, ease: ease.draw });

  // 5 — step, look, guess again: denoising
  const fly = ch('fly');
  const clear = ch('clear');
  const cSharp = ch('cSharp');
  const denL = ch('denL');
  tl.tween(halfL, 0, { at: V.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(fourL, 0, { at: V.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(lift, 0, { at: V.at(5), dur: 0.6, ease: ease.move });
  tl.tween(guess, 1, { at: V.on(5, 'guesses'), dur: 0.5, ease: ease.enter });
  tl.tween(headBeam, 1, { at: V.on(5, 'guesses'), dur: 0.5, ease: ease.draw });
  tl.tween(tag, 1, { at: V.on(5, 'guesses'), dur: 0.5, ease: ease.enter });
  // a step: the guess flies onto the canvas and the canvas clears toward it
  const step = (at: number, toClear: number, sharpNow: number, n: number, dur = 0.8) => {
    tl.set(fly, 0, at);
    tl.set(cSharp, sharpNow, at);
    tl.tween(fly, 1, { at, dur, ease: ease.move });
    tl.tween(clear, toClear, { at: at + dur * 0.55, dur: dur * 0.7, ease: ease.move });
    tl.tween(steps, n, { at: at + dur * 0.5, dur: 0.3, ease: ease.enter });
  };
  const lookAgain = (at: number, dur = 0.9) => {
    tl.set(look, 0, at);
    tl.tween(look, 1, { at, dur: dur * 0.6, ease: ease.draw });
    tl.set(pulse, -0.1, at + dur * 0.3);
    tl.tween(pulse, 1.15, { at: at + dur * 0.3, dur: dur * 0.9, ease: ease.linear });
  };
  // the head's guesses stay rough and schematic (never the finished picture): they only get a little less blurred
  const sharpen = (at: number, to: number, dur = 0.6) => tl.tween(gSharp, Math.min(to, 1.5) * 0.9, { at, dur, ease: ease.move });
  step(V.on(5, 'small'), 0.2, 0, 2);
  lookAgain(V.on(5, 'looks'));
  sharpen(V.on(5, 'guesses#2'), 1.3);
  step(V.on(5, 'clearing'), 0.45, 1.3, 3, 0.7);
  lookAgain(V.on(5, 'clearing') + 0.7, 0.6);
  sharpen(V.on(5, 'clearing') + 1.1, 2.2, 0.4);
  step(V.on(5, 'time'), 0.7, 2.2, 4, 0.6);
  lookAgain(V.on(5, 'time') + 0.5, 0.5);
  sharpen(V.on(5, 'time') + 0.8, 3, 0.4);
  step(V.on(5, 'denoising'), 1, 3, 5, 0.6);
  tl.tween(look, 0, { at: V.on(5, 'denoising') + 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(denL, 1, { at: V.on(5, 'denoising'), dur: 0.5, ease: ease.enter });

  // 6 — patches, and the RGB of each pixel
  const grid = ch('grid');
  const lift2 = ch('lift2');
  const split = ch('split');
  const rgbL = ch('rgbL');
  const patchL = ch('patchL');
  tl.tween(denL, 0, { at: V.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(guess, 0, { at: V.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(headBeam, 0, { at: V.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(tag, 0, { at: V.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(grid, 1, { at: V.on(6, 'small') - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(lift2, 1, { at: V.on(6, 'called'), dur: 1.0, ease: ease.move });
  tl.tween(patchL, 1, { at: V.on(6, 'patches'), dur: 0.5, ease: ease.enter });
  tl.tween(split, 1, { at: V.on(6, 'red'), dur: 1.1, ease: ease.move });
  tl.tween(patchL, 0, { at: V.on(6, 'red'), dur: 0.4, ease: ease.enter });
  tl.tween(rgbL, 1, { at: V.on(6, 'red') + 0.4, dur: 0.6, ease: ease.enter });

  // 7 — the VAE detour, and skipping it
  const vae = ch('vae');
  const squeeze = ch('squeeze');
  const decode = ch('decode');
  const vaeDrop = ch('vaeDrop');
  const direct = ch('direct');
  tl.tween(rgbL, 0, { at: V.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(split, 0, { at: V.at(7), dur: 0.8, ease: ease.move });
  tl.tween(lift2, 0, { at: V.at(7) + 0.7, dur: 0.9, ease: ease.move });
  tl.tween(grid, 0, { at: V.at(7) + 1.5, dur: 0.6, ease: ease.enter });
  tl.tween(vae, 1, { at: V.on(7, 'variational autoencoder') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(squeeze, 1, { at: V.on(7, 'squeezes'), dur: 1.0, ease: ease.move });
  tl.tween(decode, 1, { at: V.on(7, 'decode'), dur: 1.0, ease: ease.move });
  tl.tween(vaeDrop, 1, { at: V.on(7, 'skips'), dur: 1.0, ease: ease.move });
  tl.tween(direct, 1, { at: V.on(7, 'skips') + 0.3, dur: 0.8, ease: ease.draw });
  const directL = ch('directL');
  const vaeTags = ch('vaeTags');
  // the three tags come up together, on "skips that", and stay through the quiet after the line
  tl.tween(directL, 1, { at: V.on(7, 'skips that') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(vaeTags, 1, { at: V.on(7, 'skips that') - 0.05, dur: 0.5, ease: ease.enter });

  // 8 — reading: the head stays out of it
  const ask = ch('ask');
  const aside = ch('aside');
  const answer = ch('answer');
  const scores = ch('scores');
  const fell = ch('fell');
  const cvHide = ch('cvHide');
  tl.tween(direct, 0, { at: V.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(directL, 0, { at: V.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(vaeTags, 0, { at: V.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(ask, 1, { at: V.on(8, 'question'), dur: 0.6, ease: ease.draw });
  tl.tween(aside, 1, { at: V.on(8, 'head'), dur: 1.0, ease: ease.move });
  tl.set(pulse, -0.1, V.on(8, 'question') + 0.4);
  tl.tween(pulse, 1.15, { at: V.on(8, 'question') + 0.4, dur: 1.2, ease: ease.linear });
  tl.tween(answer, 1, { at: V.on(8, 'still'), dur: 0.6, ease: ease.enter });
  tl.tween(ask, 0, { at: V.on(8, 'still'), dur: 0.5, ease: ease.enter });
  tl.tween(cvHide, 1, { at: V.on(8, 'still'), dur: 0.5, ease: ease.enter });
  tl.tween(scores, 1, { at: V.on(8, 'still') + 0.2, dur: 1.0, ease: ease.linear });
  tl.tween(fell, 1, { at: V.on(8, 'scores'), dur: 0.5, ease: ease.pop });

  // 9 — the head back on; a shortcut
  const pipe = ch('pipe');
  const pipeL = ch('pipeL');
  const dialOn = ch('dialOn');
  const scoresOut = ch('scoresOut');
  tl.tween(answer, 2, { at: V.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(scoresOut, 1, { at: V.on(9, 'but'), dur: 0.5, ease: ease.enter });
  tl.tween(cvHide, 0, { at: V.on(9, 'but') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(aside, 0, { at: V.on(9, 'design'), dur: 1.0, ease: ease.move });
  tl.tween(dialOn, 1, { at: V.on(9, 'one dial'), dur: 0.5, ease: ease.pop });
  const lens = ch('lens');
  tl.tween(lens, 1, { at: V.on(9, 'one dial') + 0.2, dur: 0.6, ease: ease.pop });
  tl.tween(pipe, 1, { at: V.on(9, 'cheat') - 0.05, dur: 1.2, ease: ease.draw });
  tl.tween(pipeL, 1, { at: V.on(9, 'cheat'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, eyesT, lmT, eyesL, lmL, sameL, cvHide, dialOn, scoresOut, frame, stat, statL, look, pulse, steps, tag, req, reqBeam, head, headL, guess, gSharp,
    headBeam, lift, halfL, fourL, fly, clear, cSharp, denL, grid, lift2, split, rgbL, patchL, vae, squeeze, decode,
    vaeDrop, direct, ask, aside, answer, scores, fell, pipe, pipeL, directL, vaeTags, lens,
  };
}
const scene = buildScene();

/** the lifted patch as 8×8 pixels; `only` shows one channel of each */
function PatchPixels({ x, y, size, only, opacity = 1 }: { x: number; y: number; size: number; only?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const c = size / PATCH;
  const cells: ReactNode[] = [];
  for (let j = 0; j < PATCH; j++)
    for (let i = 0; i < PATCH; i++) {
      const k = ((TP.py * PATCH + j) * PIX + TP.px * PATCH + i) * 3;
      const v = [STREET[k], STREET[k + 1], STREET[k + 2]].map((u) => Math.round(u * 255));
      const fill = only === undefined ? `rgb(${v[0]},${v[1]},${v[2]})` : `rgb(${only === 0 ? v[0] : 0},${only === 1 ? v[1] : 0},${only === 2 ? v[2] : 0})`;
      cells.push(<rect key={j * PATCH + i} x={x + i * c} y={y + j * c} width={c - (size > 60 ? 1.5 : 0)} height={c - (size > 60 ? 1.5 : 0)} fill={fill} />);
    }
  return (
    <g opacity={opacity}>
      <rect x={x - 3} y={y - 3} width={size + 3} height={size + 3} rx={3} fill="#05080d" />
      {cells}
      <rect x={x - 3} y={y - 3} width={size + 3} height={size + 3} rx={3} fill="none" stroke={only === undefined ? '#dfe7f2' : LAYER_C[only]} strokeWidth={2} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const flow = life * 0.35;
  const shimmer = life * 9;

  // head placement: on the stack, lifted to be measured, or set aside while reading
  const headIn = g(scene.head);
  const lift = g(scene.lift);
  const aside = smooth(g(scene.aside));
  const hx = lerp(SX, GAPX - 23, aside);
  const hb = HEAD_BASE - 90 * (1 - headIn) - 26 * smooth(lift) - 18 * aside;
  const headGlow = 1 - 0.85 * aside;

  // canvas
  const frame = g(scene.frame);
  const stat = g(scene.stat);
  const clearV = g(scene.clear);
  const cSharp = g(scene.cSharp);

  // guesses
  const guess = g(scene.guess);
  const gSharp = g(scene.gSharp);
  const flick = 0.78 + 0.22 * Math.sin(life * 13) * Math.sin(life * 4.7);
  const fly = g(scene.fly);
  const flyOn = fly > 0.001 && fly < 0.999;
  const fr = {
    x: lerp(GUESS.x, CV.x, smooth(fly)),
    y: lerp(GUESS.y, CV.y, smooth(fly)),
    size: lerp(GUESS.size, CV.size, smooth(fly)),
  };

  // patches
  const grid = g(scene.grid);
  const lift2 = smooth(g(scene.lift2));
  const split = smooth(g(scene.split));
  const pr = {
    x: lerp(tileRect.x, BIGP.x, lift2),
    y: lerp(tileRect.y, BIGP.y, lift2),
    size: lerp(tileRect.size, BIGP.size, lift2),
  };

  // VAE
  const vae = g(scene.vae);
  const squeeze = g(scene.squeeze);
  const decode = g(scene.decode);
  const vaeDrop = g(scene.vaeDrop);
  const vaeO = vae * (1 - span(vaeDrop, 0.4, 1));
  const vy = 300 * vaeDrop * vaeDrop;
  const codeO = span(squeeze, 0.6, 1) * (1 - span(decode, 0, 0.35)) * (1 - vaeDrop);
  const sq = smooth(squeeze);
  const de = smooth(decode);
  const steps = g(scene.steps);

  const answer = g(scene.answer);
  const scores = g(scene.scores);
  const fell = g(scene.fell);
  const pipe = g(scene.pipe);

  const eyesT = g(scene.eyesT);
  const lmT = g(scene.lmT);
  const sameL = g(scene.sameL);
  const cvO = 1 - g(scene.cvHide);
  const scoresOut = g(scene.scoresOut);
  const dialOn = g(scene.dialOn);
  const lens = g(scene.lens);
  const pipeTop: P2 = [0.25 * PIPE_A[0] + 0.5 * PIPE_LC[0] + 0.25 * PIPE_L[0], 0.25 * PIPE_A[1] + 0.5 * PIPE_LC[1] + 0.25 * PIPE_L[1]];

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-vae`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={OTHER} stopOpacity={0.45} />
          <stop offset="0.5" stopColor={OTHER} stopOpacity={0.15} />
          <stop offset="1" stopColor={OTHER} stopOpacity={0.45} />
        </linearGradient>
      </defs>

      {/* the reader */}
      <Reader id={`${ID}-r`} x={SX} base={SB} pulse={g(scene.pulse)} flow={flow} tint={(i) => (i < EYE_PLATES ? [EYES, 0.6 * eyesT] : [LM, 0.55 * lmT])} />
      {/* eyes and language model: named, then "same" once the line says neither is swapped */}
      <g opacity={g(scene.eyesL)}>
        <line x1={SX + 160} x2={SX + 160} y1={SB - 2} y2={SB - 74} stroke={EYES} strokeWidth={3} strokeLinecap="round" />
        <Label x={SX + 180} y={SB - 26} size={30} anchor="start" color={EYES} opacity={1 - sameL}>
          eyes
        </Label>
        <Label x={SX + 180} y={SB - 26} size={30} anchor="start" color={EYES} opacity={sameL}>
          same eyes
        </Label>
      </g>
      <g opacity={g(scene.lmL)}>
        <line x1={SX + 160} x2={SX + 160} y1={SB - 88} y2={TOP - 22} stroke={LM} strokeWidth={3} strokeLinecap="round" />
        <Label x={SX + 180} y={SB - 200} size={30} anchor="start" color={LM} opacity={1 - sameL}>
          language model
        </Label>
        <Label x={SX + 180} y={SB - 200} size={30} anchor="start" color={LM} opacity={sameL}>
          same language model
        </Label>
      </g>

      {/* the head */}
      <Head id={`${ID}-h`} x={hx} base={hb} glow={headGlow} opacity={clamp(headIn * 2)} flow={life * 0.5} />
      <Label x={SX - 118} y={HEAD_BASE - 8} size={30} anchor="end" color={HEAD} opacity={g(scene.headL)}>
        The head
      </Label>
      {/* half a billion against four billion */}
      <g opacity={g(scene.halfL)}>
        <path d={`M${SX - 112},${hb} L${SX - 120},${hb} L${SX - 120},${hb - HEAD_H} L${SX - 112},${hb - HEAD_H}`} fill="none" stroke={HEAD} strokeWidth={3} />
        <Label x={SX - 136} y={hb - 2} size={56} anchor="end" weight={800} color={HEAD}>
          0.5B
        </Label>
      </g>
      {g(scene.fourL) > 0 && (
        <g>
          <path
            d={`M${SX - 112},${SB} L${SX - 120},${SB} L${SX - 120},${TOP} L${SX - 112},${TOP}`}
            fill="none"
            stroke={READER}
            strokeWidth={3}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - g(scene.fourL)}
          />
          <Label x={SX - 136} y={SB - 120} size={80} anchor="end" weight={800} color={READER} opacity={span(g(scene.fourL), 0.3, 1)}>
            4B
          </Label>
        </g>
      )}

      {/* the canvas */}
      {frame > 0.001 && cvO > 0.001 && (
        <g opacity={cvO}>
          <rect x={CV.x} y={CV.y} width={CV.size} height={CV.size} fill="#0b111b" opacity={0.7 * frame} />
          <PixelCanvas s={s} id={`${ID}-cv`} x={CV.x} y={CV.y} size={CV.size} clear={clearV} sharp={cSharp} shimmer={shimmer} grid={grid} opacity={stat} frame={0} />
          {lift2 > 0.001 && <rect x={tileRect.x - 1} y={tileRect.y - 1} width={tileRect.size + 2} height={tileRect.size + 2} fill="none" stroke="#f4f7fb" strokeWidth={2} opacity={Math.min(1, lift2 * 3)} />}
          <rect x={CV.x - 1.5} y={CV.y - 1.5} width={CV.size + 3} height={CV.size + 3} rx={3} fill="none" stroke="#c4ccd9" strokeWidth={2.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - frame} />
        </g>
      )}
      <Label x={CV.x + CV.size / 2} y={CV.y - 22} size={30} color={INK} opacity={g(scene.statL)}>
        pure static
      </Label>
      <Label x={CV.x + CV.size / 2} y={CV.y - 22} size={34} color={INK} opacity={g(scene.denL)}>
        denoising
      </Label>

      {/* the reader looks at the canvas */}
      <Beam from={[CV.x - 6, CV.y + 250]} to={[SX + 110, SB - 50]} bend={-30} draw={g(scene.look)} flow={life * 0.8} color={mix('#8a93a6', '#ffffff', 0.55)} width={5} marks={14} mark={8} grain />
      {g(scene.look) > 0.001 && <rect x={CV.x - 1.5} y={CV.y - 1.5} width={CV.size + 3} height={CV.size + 3} rx={3} fill="none" stroke="#eef3f8" strokeWidth={3} opacity={0.6 * span(g(scene.look), 0, 0.3) * cvO} />}
      {g(scene.tag) > 0.001 && (
        <g transform={`translate(${GAPX - 10},${SB - 20})`} opacity={g(scene.tag)}>
          <rect x={-82} y={-24} width={164} height={44} rx={22} fill="#141c28" stroke={DIM} strokeWidth={2} />
          <text x={-60} y={8} fontFamily={FONT} fontSize={22} fontWeight={600} fill={INK}>
            step
          </text>
          {[0, 1, 2, 3, 4].map((k) => (
            <circle key={k} cx={4 + k * 15} cy={-2} r={5} fill={steps > k + 0.5 ? INK : 'none'} stroke={INK} strokeWidth={1.5} opacity={steps > k + 0.5 ? 1 : 0.5} />
          ))}
        </g>
      )}
      {/* the written request (an example) */}
      <g opacity={Math.min(1, g(scene.req) * 3)}>
        <Label x={GAPX - 28} y={118} size={24} italic weight={500} color={INK} typed={g(scene.req)}>
          “a street with a shop sign”
        </Label>
        <Label x={GAPX - 28} y={148} size={22} weight={500} color={DIM}>
          an example
        </Label>
      </g>
      <Beam from={[GAPX - 40, 176]} to={[SX + 90, TOP + 30]} bend={20} draw={g(scene.reqBeam)} flow={life * 0.8} color={INK} width={2} marks={5} mark={2.5} opacity={Math.min(1, g(scene.req) * 3)} />

      {/* the head's guess */}
      <Beam from={[SX + 120, HEAD_BASE - 40]} to={[GUESS.x - 8, GUESS.y + 70]} bend={-20} draw={g(scene.headBeam)} flow={life * 0.9} color={HEAD} width={2.5} marks={5} />
      {guess > 0.001 && (
        <g>
          <PixelCanvas s={s} id={`${ID}-g`} x={GUESS.x} y={GUESS.y} size={GUESS.size} clear={1} sharp={gSharp} opacity={guess * flick * 0.9} frame={0} glowColor={HEAD} glow={0.8} />
          <rect x={GUESS.x - 2} y={GUESS.y - 2} width={GUESS.size + 4} height={GUESS.size + 4} rx={3} fill="none" stroke={HEAD} strokeWidth={2} strokeDasharray="6 5" opacity={guess * 0.8} />
          <Label x={GUESS.x + GUESS.size / 2} y={GUESS.y - 14} size={24} weight={600} color={HEAD} opacity={guess}>
            guess
          </Label>
        </g>
      )}
      {flyOn && <PixelCanvas s={s} id={`${ID}-fly`} x={fr.x} y={fr.y} size={fr.size} clear={1} sharp={cSharp} opacity={0.75 * (1 - smooth(span(fly, 0.55, 1)))} frame={0} glow={0} />}

      {/* the lifted patch, then its three colour layers */}
      {lift2 > 0.001 && split < 0.999 && <PatchPixels x={pr.x} y={pr.y} size={pr.size} opacity={1 - split} />}
      {split > 0.001 &&
        [0, 1, 2].map((k) => {
          const L = LAYER(k);
          return (
            <g key={k}>
              <PatchPixels x={lerp(BIGP.x, L.x, split)} y={lerp(BIGP.y, L.y, split)} size={lerp(BIGP.size, L.size, split)} only={k} opacity={split} />
              <Label x={L.x - 26} y={L.y + L.size / 2 + 12} size={36} weight={800} anchor="end" color={LAYER_C[k]} opacity={g(scene.rgbL)}>
                {LAYER_N[k]}
              </Label>
            </g>
          );
        })}
      <Label x={GAPX} y={BIGP.y - 24} size={32} color={INK} opacity={g(scene.patchL)}>
        patch
      </Label>

      {/* the VAE hourglass */}
      {vaeO > 0.001 && (
        <g opacity={vaeO} transform={`translate(0,${vy}) rotate(${vaeDrop * 10},${NECK.x},${NECK.y})`}>
          <path
            d={`M${NECK.x - 110},${NECK.y - 110} L${NECK.x - 18},${NECK.y - 20} L${NECK.x + 18},${NECK.y - 20} L${NECK.x + 110},${NECK.y - 110} L${NECK.x + 110},${NECK.y + 110} L${NECK.x + 18},${NECK.y + 20} L${NECK.x - 18},${NECK.y + 20} L${NECK.x - 110},${NECK.y + 110} Z`}
            fill={`url(#${ID}-vae)`}
            stroke={OTHER}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          <Label x={NECK.x} y={NECK.y - 132} size={34} weight={800} color={OTHER}>
            VAE
          </Label>
        </g>
      )}
      {/* the picture squeezed into a code, and decoded back */}
      {squeeze > 0.001 && squeeze < 0.999 && (
        <PixelCanvas
          s={s}
          id={`${ID}-sq`}
          x={lerp(CV.x, NECK.x - CODE / 2, sq)}
          y={lerp(CV.y, NECK.y - CODE / 2, sq)}
          size={lerp(CV.size, CODE, sq)}
          clear={1}
          opacity={0.85 * (1 - span(squeeze, 0.65, 1))}
          frame={0}
          glow={0}
        />
      )}
      {codeO > 0.001 && (
        <g opacity={codeO}>
          {codeCells.map((c, i) => (
            <rect key={i} x={NECK.x - CODE / 2 + (i % 4) * (CODE / 4)} y={NECK.y - CODE / 2 + Math.floor(i / 4) * (CODE / 4)} width={CODE / 4 - 1} height={CODE / 4 - 1} fill={c} />
          ))}
          <rect x={NECK.x - CODE / 2 - 3} y={NECK.y - CODE / 2 - 3} width={CODE + 5} height={CODE + 5} fill="none" stroke={OTHER} strokeWidth={2} />
        </g>
      )}
      {decode > 0.001 && decode < 0.999 && (
        <PixelCanvas
          s={s}
          id={`${ID}-de`}
          x={lerp(NECK.x - CODE / 2, CV.x, de)}
          y={lerp(NECK.y - CODE / 2, CV.y, de)}
          size={lerp(CODE, CV.size, de)}
          clear={1}
          sharp={lerp(0.6, 3, de)}
          opacity={0.85 * (1 - span(decode, 0.75, 1)) * span(decode, 0, 0.2)}
          frame={0}
          glow={0}
        />
      )}
      {/* straight from the head to the canvas */}
      <Beam from={[SX + 125, HEAD_BASE - 46]} to={[CV.x - 8, CV.y + 40]} bend={-60} draw={g(scene.direct)} flow={life * 1.0} color={HEAD} width={4} marks={9} />
      <Label x={710} y={112} size={26} color={HEAD} opacity={g(scene.directL)}>
        no VAE, pixels directly
      </Label>
      {/* the paper also tried a VAE version (Section 4.5, Table 6): no numbers, just which side won what */}
      <g opacity={g(scene.vaeTags)}>
        <Label x={60} y={62} size={24} anchor="start" weight={500} color={INK}>
          a VAE version was tested (Section 4.5)
        </Label>
        <Label x={60} y={98} size={24} anchor="start" weight={600} color={INK}>
          VAE: better match · pixels: better text
        </Label>
      </g>

      {/* reading: a question about the photo */}
      <Beam from={[CV.x - 6, CV.y + 250]} to={[SX + 110, SB - 50]} bend={-30} draw={g(scene.ask)} flow={life * 0.8} color="#dfe8f5" width={2.5} marks={8} />
      {g(scene.ask) > 0.001 && (
        <g transform={`translate(${CV.x + 40},${CV.y + 40})`} opacity={g(scene.ask)}>
          <circle r={28} fill="#f4f7fb" />
          <text y={12} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={800} fill="#141a26">
            ?
          </text>
        </g>
      )}
      <Label x={GAPX - 2} y={HEAD_BASE + 20 - 18} size={24} weight={500} color={DIM} opacity={span(aside, 0.7, 1) * (1 - g(scene.pipe))}>
        not used
      </Label>
      {answer > 0.001 && answer < 1.999 && (
        <g transform={`translate(${SX + 30},${TOP - 40 - 40 * smooth(Math.min(1, answer))}) scale(${0.6 + 0.4 * Math.min(1, answer)})`} opacity={answer <= 1 ? clamp(answer * 2) : 2 - answer}>
          <path d="M-14,26 L-4,46 L12,26 Z" fill="#f4f7fb" />
          <rect x={-72} y={-30} width={144} height={58} rx={18} fill="#f4f7fb" />
          <text x={0} y={12} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={700} fill="#141a26">
            Open
          </text>
        </g>
      )}
      {/* seven reading tests: the original reader as an outline, Beers filled; the four that fell get a red tick */}
      <ReadingRows {...ROWS} up={scores} ticks={fell} head={span(scores, 0, 0.3)} opacity={1 - scoresOut} />
      {/* the two biggest falls, by how much: RealWorldQA beside its row, OCRBench (the last row) under it */}
      {fell > 0.001 && (
        <g opacity={clamp(fell) * (1 - scoresOut)}>
          <Label x={rowX(ROWS, T7[RWQ7][0]) + 10} y={rowY(ROWS, RWQ7) + 8} size={20} anchor="start" weight={700} color={BAD}>
            {`${T7[RWQ7][0]} → ${T7[RWQ7][1]}`}
          </Label>
          <Label x={rowX(ROWS, T7[OCR7][0])} y={rowY(ROWS, OCR7) + 36} size={20} anchor="end" weight={700} color={BAD}>
            {`${T7[OCR7][0]} → ${T7[OCR7][1]}`}
          </Label>
        </g>
      )}

      {/* one dial inside the head */}
      <Dial x={HDIAL.x + (hx - SX)} y={hb - HEAD_H / 2} r={HDIAL.r} value={0.45 + 0.5 * pipe} scale={dialOn} glow={dialOn * (0.5 + 0.5 * pipe)} ticks={5} />
      {/* the same dial, enlarged in a round lens that pops out of the head */}
      {lens > 0.001 && (
        <g opacity={clamp(lens * 1.5)}>
          {[-1, 1].map((sgn) => {
            const dx = LENS.x - HDIAL.x;
            const dy = LENS.y - HDIAL.y;
            const l = Math.hypot(dx, dy);
            const nx = (-dy / l) * sgn;
            const ny = (dx / l) * sgn;
            return (
              <line key={sgn} x1={HDIAL.x + nx * (HDIAL.r + 3)} y1={HDIAL.y + ny * (HDIAL.r + 3)} x2={lerp(HDIAL.x, LENS.x, lens) + nx * LENS.r * lens} y2={lerp(HDIAL.y, LENS.y, lens) + ny * LENS.r * lens} stroke="#dfe7f2" strokeOpacity={0.45} strokeWidth={1.5} />
            );
          })}
          <circle cx={lerp(HDIAL.x, LENS.x, lens)} cy={lerp(HDIAL.y, LENS.y, lens)} r={LENS.r * lens} fill="#0b121b" stroke="#eef3f8" strokeWidth={3} />
          <Dial x={lerp(HDIAL.x, LENS.x, lens)} y={lerp(HDIAL.y, LENS.y, lens)} r={LENS.dial} value={0.45 + 0.5 * pipe} scale={Math.max(0.001, lens)} glow={0.5 + 0.5 * pipe} ticks={5} />
          <Label x={LENS.x - LENS.r - 14} y={LENS.y + 10} size={28} anchor="end" color={INK} opacity={span(lens, 0.6, 1)}>
            one dial
          </Label>
        </g>
      )}

      {/* the shortcut: from the canvas straight into that dial, skipping the reader */}
      {pipe > 0.001 && (
        <g>
          <path d={`M${PIPE_A[0]},${PIPE_A[1]} Q${PIPE_LC[0]},${PIPE_LC[1]} ${PIPE_L[0]},${PIPE_L[1]}`} fill="none" stroke={DETAIL} strokeOpacity={0.2} strokeWidth={18} strokeLinecap="round" pathLength={1} strokeDasharray={`${pipe} 2`} />
          <path d={`M${PIPE_A[0]},${PIPE_A[1]} Q${PIPE_LC[0]},${PIPE_LC[1]} ${PIPE_L[0]},${PIPE_L[1]}`} fill="none" stroke={DETAIL} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray={`${pipe} 2`} />
          {Array.from({ length: 16 }, (_, k) => {
            const u = frac(k / 16 + life * 0.5);
            if (u > pipe) return null;
            const [ax, ay] = PIPE_A;
            const [bx, by] = PIPE_L;
            const [cx, cy] = PIPE_LC;
            const x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * cx + u * u * bx;
            const y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * cy + u * u * by;
            return <rect key={k} x={x - 2.5} y={y - 2.5} width={5} height={5} fill={k % 3 === 0 ? '#ffe2d4' : '#c8cdd8'} opacity={0.9} />;
          })}
          <Label x={pipeTop[0] + 30} y={pipeTop[1] - 22} size={32} color={DETAIL} opacity={g(scene.pipeL)}>
            a shortcut
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

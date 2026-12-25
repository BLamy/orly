// Code Plays, Video Paints, chapter 1: the window answers a key, then waits, plays by itself, clears from noise, streams
// in slices, meets a locked door, asks who keeps the rules, and lets a stranger in a green coat walk in.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AgentDots,
  Brush,
  CAM0,
  CHAR,
  CODE,
  COAT,
  CodeColumn,
  CourtDefs,
  DIMTXT,
  DOOR_FACE,
  FONT,
  FRAME,
  INK,
  KeyCap,
  Label,
  Lamp,
  PAINT,
  Padlock,
  Ring,
  STATE,
  STEP,
  WH,
  WW,
  Window,
  clamp,
  placeAt,
  project,
  winH,
} from './cast';
import type { Cam, Place } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'code-plays-video-paints-1';

const FULL = placeAt(640, 282, 820);
const SMALL = placeAt(640, 356, 580);

// grain for the noisy, half-made clip: four frames of it, swapped as it boils
const NX = 100;
const NY = 57;
const NOISE = Array.from({ length: 4 }, (_, k) => {
  const r = mulberry32(100 + k);
  return Float32Array.from({ length: NX * NY }, () => r());
});

const LEFT = -Math.PI / 2;
const LOCKC = '#f0d9a0'; // the lock, and the door's remembered glow

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;

  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const place = tl.channel<Place>('place', FULL);
  const content = tl.channel('content', 0);
  const dim = tl.channel('dim', 0);
  const shift = tl.channel('shift', 0);
  const reveal = tl.channel('reveal', 8);
  const sliceLines = tl.channel('sliceLines', 0);
  const glow = tl.channel('glow', 0);
  const cam = tl.channel<Cam>('cam', CAM0);

  const px = tl.channel('px', 0);
  const pz = tl.channel('pz', 1.4);
  const ph = tl.channel('ph', 0);
  const pphase = tl.channel('pphase', 0);
  const pstride = tl.channel('pstride', 0);
  const sx = tl.channel('sx', 8.2);
  const sz = tl.channel('sz', 6.1);
  const sh = tl.channel('sh', LEFT);
  const sphase = tl.channel('sphase', 0);
  const sstride = tl.channel('sstride', 0);
  const sshow = tl.channel('sshow', 0);

  /** walk the player in a straight line, legs and all */
  let walked = 0;
  const walk = (dist: number, to: { x?: number; z?: number }, at: number, dur: number, e = ease.move) => {
    if (to.x !== undefined) tl.tween(px, to.x, { at, dur, ease: e });
    if (to.z !== undefined) tl.tween(pz, to.z, { at, dur, ease: e });
    walked += dist;
    tl.tween(pphase, walked * STEP, { at, dur, ease: e });
    tl.tween(pstride, 1, { at, dur: Math.min(0.25, dur / 3), ease: ease.enter });
    tl.tween(pstride, 0, { at: at + dur - Math.min(0.3, dur / 3), dur: Math.min(0.3, dur / 3), ease: ease.enter });
  };
  const camTo = (c: Partial<Cam>, at: number, dur: number) => tl.tween(cam, { ...CAM0, ...c }, { at, dur, ease: ease.move });

  // ── 0: the window comes up; a key press, and the player steps at once
  // the courtyard is there at once, so the first key press is seen to move it
  tl.tween(content, 1, { at: 0, dur: 0.22, ease: ease.enter });
  const keyO = tl.channel('keyO', 0);
  const keyLit = tl.channel('keyLit', 0);
  const keyPress = tl.channel('keyPress', 0);
  const pressAt = (t: number) => {
    tl.tween(keyLit, 1, { at: t, dur: 0.1, ease: ease.enter });
    tl.tween(keyPress, 1, { at: t, dur: 0.08, ease: ease.enter });
    tl.tween(keyPress, 0, { at: t + 0.18, dur: 0.2, ease: ease.enter });
    tl.tween(keyLit, 0, { at: t + 0.45, dur: 0.5, ease: ease.enter });
  };
  tl.tween(keyO, 1, { at: 0, dur: 0.15, ease: ease.enter });
  // each press: the player steps forward at once, and the camera behind it follows, so the room's perspective shifts
  const press1 = voice.on(0, 'press');
  pressAt(press1);
  walk(1.3, { z: 2.7 }, press1 + 0.04, 0.55);
  camTo({ z: -1.9 }, press1 + 0.06, 0.65);
  const press2 = voice.on(0, 'answers');
  pressAt(press2);
  walk(1.1, { z: 3.8 }, press2 + 0.02, 0.5);
  camTo({ z: -0.8 }, press2 + 0.04, 0.6);
  pressAt(voice.on(0, "That's"));
  walk(0.8, { z: 4.6 }, voice.on(0, "That's") + 0.04, 0.55);
  camTo({ z: 0 }, voice.on(0, "That's") + 0.06, 0.65);
  const ill = tl.channel('ill', 0);
  tl.tween(ill, 1, { at: 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(ill, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });

  // ── 1: type a request, wait, and a finished clip arrives
  tl.tween(keyO, 0, { at: voice.at(1), dur: 0.45, ease: ease.enter });
  tl.tween(content, 0, { at: voice.on(1, 'video generators'), dur: 1.1, ease: ease.move });
  const bar = tl.channel('bar', 0);
  const typed = tl.channel('typed', 0);
  const barY = tl.channel('barY', 0);
  tl.tween(bar, 1, { at: voice.on(1, 'type') - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(typed, 1, { at: voice.on(1, 'type'), dur: 0.9, ease: ease.linear });
  const ring = tl.channel('ring', 0);
  const ringP = tl.channel('ringP', 0);
  const waitAt = voice.on(1, 'wait');
  tl.tween(barY, 1, { at: waitAt, dur: 0.6, ease: ease.move });
  tl.tween(ring, 1, { at: waitAt, dur: 0.4, ease: ease.enter });
  const doneAt = voice.on(1, 'finished');
  tl.tween(ringP, 1, { at: waitAt + 0.1, dur: doneAt - waitAt - 0.15, ease: ease.linear });
  tl.tween(ring, 0, { at: doneAt + 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(bar, 0, { at: doneAt + 0.05, dur: 0.35, ease: ease.enter });
  // the clip slides in, already made
  tl.set(px, 1.7, doneAt - 0.1);
  tl.set(pz, 4.2, doneAt - 0.1);
  tl.set(ph, LEFT, doneAt - 0.1);
  tl.set(cam, { ...CAM0, z: -1.6 }, doneAt - 0.1);
  tl.set(shift, WW, doneAt - 0.05);
  tl.set(content, 1, doneAt - 0.05);
  tl.tween(shift, 0, { at: doneAt, dur: 0.6, ease: ease.move });
  const clipBar = tl.channel('clipBar', 0);
  const clipP = tl.channel('clipP', 0);
  tl.tween(clipBar, 1, { at: doneAt + 0.4, dur: 0.4, ease: ease.enter });

  // ── 2: it plays on its own; the key does nothing
  const playFrom = voice.at(2) - 0.4;
  const playTo = voice.end(2);
  tl.tween(clipP, 1, { at: playFrom, dur: playTo - playFrom, ease: ease.linear });
  walk(4.6, { x: -2.9 }, playFrom, playTo - playFrom, ease.linear);
  tl.tween(keyO, 1, { at: voice.on(2, 'steer') - 0.3, dur: 0.3, ease: ease.enter });
  pressAt(voice.on(2, 'steer'));
  pressAt(voice.on(2, 'join'));
  const noSteer = tl.channel('noSteer', 0);
  tl.tween(noSteer, 1, { at: voice.on(2, 'steer'), dur: 0.45, ease: ease.enter });

  // ── 3: noise over the whole frame, cleared a little each round, done only at the end
  tl.tween(keyO, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(noSteer, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(clipBar, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  const noise = tl.channel('noise', 0);
  const drawAt = voice.on(3, 'how they draw');
  tl.tween(noise, 1, { at: drawAt, dur: 0.7, ease: ease.enter });
  // under the noise, the courtyard is put back as it was
  tl.set(px, 0, drawAt + 0.8);
  tl.set(pz, 3.4, drawAt + 0.8);
  tl.set(ph, 0, drawAt + 0.8);
  tl.set(cam, { ...CAM0, z: -1.2 }, drawAt + 0.8);
  const whole = tl.channel('whole', 0);
  tl.tween(whole, 1, { at: voice.on(3, 'whole clip'), dur: 0.45, ease: ease.enter });
  const rounds = tl.channel('rounds', 0);
  const r0 = voice.on(3, 'many');
  const ROUNDS = 7;
  for (let i = 0; i < ROUNDS; i++) {
    const at = r0 + i * 0.27;
    tl.tween(noise, 1 - (i + 1) * 0.075, { at, dur: 0.16, ease: ease.enter });
    tl.tween(rounds, i + 1, { at, dur: 0.12, ease: ease.enter });
  }
  const endAt = voice.on(3, 'at the end');
  tl.tween(noise, 0, { at: endAt, dur: 0.3, ease: ease.enter });
  tl.tween(glow, 1, { at: endAt, dur: 0.25, ease: ease.enter });
  tl.tween(glow, 0, { at: endAt + 0.5, dur: 0.8, ease: ease.enter });
  const done = tl.channel('done', 0);
  tl.tween(done, 1, { at: endAt, dur: 0.4, ease: ease.enter });

  // ── 4: one chunk at a time. The clean courtyard holds until "built a model", then folds into slices, the first one
  // still lit by "chunk"
  tl.tween(whole, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(done, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(rounds, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  const foldAt = voice.on(4, 'built a model') - 0.1;
  tl.tween(sliceLines, 1, { at: foldAt, dur: 0.6, ease: ease.enter });
  tl.tween(reveal, 1, { at: foldAt + 0.2, dur: 1.0, ease: ease.move });
  const steps = [
    voice.on(4, 'one chunk'),
    voice.on(4, 'time'),
    voice.on(4, 'short slice'),
    voice.on(4, 'video'),
    voice.on(4, 'shown'),
    voice.on(4, 'exists'),
  ];
  steps.forEach((at, i) => tl.tween(reveal, i + 1, { at, dur: 0.32, ease: ease.enter }));
  const chunk = tl.channel('chunk', 0);
  tl.tween(chunk, 1, { at: voice.on(4, 'chunk'), dur: 0.4, ease: ease.enter });
  walk(1.6, { z: 5.0 }, steps[0], voice.end(4) - steps[0], ease.linear);
  camTo({ z: 0.4 }, steps[0], voice.end(4) - steps[0]);

  // ── 5: the waiting is fixed; but a locked door has to be remembered
  tl.tween(chunk, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  tl.tween(reveal, 8, { at: voice.on(5, 'fixes'), dur: 0.9, ease: ease.move });
  tl.tween(sliceLines, 0, { at: voice.on(5, 'fixes'), dur: 0.9, ease: ease.enter });
  const rules = tl.channel('rules', 0);
  tl.tween(rules, 1, { at: voice.on(5, 'rules') - 0.1, dur: 0.45, ease: ease.enter });
  // 0: "rules" in the margin; 1: on the padlock that has just stopped the player
  const rulesOn = tl.channel('rulesOn', 0);
  // the padlock sits on the door's own face; the player walks right up to the door beside it, is stopped, and is
  // pushed back one step
  const lock = tl.channel('lock', 0);
  const lockHit = tl.channel('lockHit', 0);
  const ghost = tl.channel('ghost', 0);
  const memL = tl.channel('memL', 0);
  tl.tween(lock, 1, { at: voice.on(5, 'locked door') - 0.1, dur: 0.45, ease: ease.pop });
  const DOOR_X = -0.45;
  const DOOR_Z = 10.5; // chest against the door
  const BACK_Z = 9.65; // one step back
  const DOOR_CAM: Partial<Cam> = { x: -0.25, z: 3.2, pitch: 0.13 };
  /** the lock refuses: it flares, and the player is pushed back one step */
  const bumpDoor = (at: number) => {
    tl.tween(lockHit, 1, { at, dur: 0.08, ease: ease.enter });
    tl.tween(lockHit, 0, { at: at + 0.25, dur: 0.6, ease: ease.enter });
    tl.tween(pz, BACK_Z, { at: at + 0.04, dur: 0.42, ease: ease.move });
    walked -= DOOR_Z - BACK_Z;
    tl.tween(pphase, walked * STEP, { at: at + 0.04, dur: 0.42, ease: ease.move });
    tl.tween(pstride, 0.8, { at: at + 0.04, dur: 0.1, ease: ease.enter });
    tl.tween(pstride, 0, { at: at + 0.3, dur: 0.16, ease: ease.enter });
  };
  const walkAt = voice.on(5, 'walk') - 0.1;
  tl.tween(ph, -0.08, { at: walkAt, dur: 0.4, ease: ease.move });
  walk(5.5, { x: DOOR_X, z: DOOR_Z }, walkAt, 1.4, ease.move);
  camTo(DOOR_CAM, walkAt + 0.05, 1.5);
  const bumpAt = walkAt + 1.4;
  bumpDoor(bumpAt);
  tl.tween(ph, 0, { at: bumpAt, dur: 0.4, ease: ease.move });
  tl.tween(rulesOn, 1, { at: bumpAt - 0.1, dur: 0.6, ease: ease.move });
  // remembered: after the step back the lock keeps a glow, on the door
  tl.tween(ghost, 1, { at: voice.on(5, 'remember') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(memL, 1, { at: voice.on(5, 'remember') - 0.1, dur: 0.5, ease: ease.enter });

  // ── 6: the question; the window steps back between two tags
  const q6 = voice.at(6);
  tl.tween(rules, 0, { at: q6, dur: 0.5, ease: ease.enter });
  tl.tween(lock, 0, { at: q6 + 1.6, dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 0, { at: q6 + 1.6, dur: 0.5, ease: ease.enter });
  tl.tween(memL, 0, { at: q6 + 1.6, dur: 0.5, ease: ease.enter });
  tl.tween(place, SMALL, { at: q6, dur: 1.3, ease: ease.move });
  tl.tween(dim, 0.45, { at: q6 + 0.2, dur: 1.0, ease: ease.enter });
  // the player turns and walks back to the middle while it is asked
  tl.tween(ph, Math.PI, { at: q6 + 0.3, dur: 0.6, ease: ease.move });
  walk(6.5, { x: 0, z: 3.4 }, q6 + 0.8, 3.4, ease.move);
  camTo({ z: -1.4 }, q6 + 0.9, 3.4);
  tl.tween(ph, 0, { at: q6 + 4.3, dur: 0.7, ease: ease.move });
  const question = tl.channel('question', 0);
  tl.tween(question, 1, { at: voice.on(6, 'Could'), dur: 0.5, ease: ease.enter });
  const tagV = tl.channel('tagV', 0);
  const tagC = tl.channel('tagC', 0);
  tl.tween(tagV, 1, { at: voice.on(6, 'video model'), dur: 0.45, ease: ease.pop });
  tl.tween(tagC, 1, { at: voice.on(6, 'outside it'), dur: 0.45, ease: ease.pop });

  // ── 7: outside, played out on the locked door. Code lights the padlock and it stops the player; the AI programs
  // keep it locked when the player comes back, and play the characters; the video model only paints the door.
  tl.tween(question, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  const codeBig = tl.channel('codeBig', 0);
  tl.tween(codeBig, 1, { at: voice.on(7, 'outside'), dur: 0.6, ease: ease.pop });
  const codeAt = voice.on(7, 'Code sets up') - 0.1;
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: codeAt, dur: 0.8, ease: ease.move });
  const codeRules = tl.channel('codeRules', 0);
  tl.tween(codeRules, 1, { at: codeAt, dur: 0.5, ease: ease.enter });
  tl.tween(dim, 0.1, { at: codeAt, dur: 0.6, ease: ease.enter });
  tl.tween(lock, 1, { at: codeAt, dur: 0.45, ease: ease.pop });
  tl.tween(ghost, 1, { at: codeAt, dur: 0.5, ease: ease.enter });
  walk(7.1, { x: DOOR_X, z: DOOR_Z }, codeAt + 0.1, 1.5, ease.move);
  tl.tween(ph, -0.06, { at: codeAt + 0.1, dur: 0.4, ease: ease.move });
  camTo(DOOR_CAM, codeAt + 0.15, 1.6);
  bumpDoor(codeAt + 1.6);
  tl.tween(ph, 0, { at: codeAt + 1.6, dur: 0.4, ease: ease.move });
  const aiAt = voice.on(7, 'AI programs') - 0.1;
  const agents = tl.channel('agents', 0);
  tl.tween(agents, 1, { at: aiAt, dur: 0.5, ease: ease.enter });
  const stateL = tl.channel('stateL', 0);
  tl.tween(stateL, 1, { at: aiAt, dur: 0.5, ease: ease.enter });
  // the player steps away, comes back, and the lock still holds
  walk(0.8, { z: BACK_Z - 0.8 }, aiAt + 0.5, 0.6, ease.move);
  walk(1.65, { z: DOOR_Z }, aiAt + 1.2, 0.7, ease.move);
  bumpDoor(aiAt + 1.9);
  const chars = tl.channel('chars', 0);
  tl.tween(chars, 1, { at: voice.on(7, 'play the characters') - 0.1, dur: 0.5, ease: ease.pop });
  const brush = tl.channel('brush', 0);
  tl.tween(brush, 1, { at: voice.on(7, 'the video model') - 0.1, dur: 0.9, ease: ease.move });
  // one charcoal stroke across the door only, laid by a small brush
  const doorStroke = tl.channel('doorStroke', 0);
  tl.tween(doorStroke, 1, { at: voice.on(7, 'draws') - 0.15, dur: 1.0, ease: ease.draw });

  // ── 8: back to the courtyard; a stranger in a green coat walks in
  const a8 = voice.at(8);
  for (const c of [tagV, tagC, codeBig, split, codeRules, agents, stateL, chars, lock, ghost, doorStroke])
    tl.tween(c, 0, { at: a8, dur: 0.5, ease: ease.enter });
  tl.tween(brush, 2, { at: a8, dur: 0.6, ease: ease.enter });
  tl.tween(place, FULL, { at: a8 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(dim, 0, { at: a8 + 0.2, dur: 1.0, ease: ease.enter });
  // the player turns from the door and walks back to the middle
  tl.tween(ph, Math.PI, { at: a8, dur: 0.5, ease: ease.move });
  walk(7.1, { x: 0, z: 3.4 }, a8 + 0.35, 1.9, ease.move);
  camTo({ z: -1.4 }, a8 + 0.35, 1.9);
  tl.tween(ph, 0, { at: a8 + 2.1, dur: 0.5, ease: ease.move });
  const stepsAt = voice.on(8, 'steps');
  walk(1.1, { z: 4.5 }, stepsAt, 0.9, ease.move);
  camTo({ z: -0.4 }, stepsAt + 0.05, 1.0);
  // it crosses the window's right edge as "walks in" starts
  const inAt = voice.on(8, 'walks in') - 0.25;
  const sFrom = 5.4;
  tl.set(sx, sFrom, inAt - 0.1);
  tl.set(sshow, 1, inAt - 0.05);
  const sTo = 3.4;
  tl.tween(sx, sTo, { at: inAt, dur: 1.7, ease: ease.enter });
  tl.tween(sphase, (sFrom - sTo) * STEP, { at: inAt, dur: 1.7, ease: ease.enter });
  tl.tween(sstride, 1, { at: inAt, dur: 0.15, ease: ease.enter });
  tl.tween(sstride, 0, { at: inAt + 1.4, dur: 0.3, ease: ease.enter });
  tl.tween(sh, -Math.PI * 0.78, { at: inAt + 1.4, dur: 0.6, ease: ease.move });
  const coatGlow = tl.channel('coatGlow', 0);
  tl.tween(coatGlow, 1, { at: voice.on(8, 'draw that stranger'), dur: 0.6, ease: ease.enter });
  tl.tween(ill, 1, { at: inAt + 0.4, dur: 0.5, ease: ease.enter });

  return {
    tl,
    clock,
    place,
    content,
    dim,
    shift,
    reveal,
    sliceLines,
    glow,
    cam,
    px,
    pz,
    ph,
    pphase,
    pstride,
    sx,
    sz,
    sh,
    sphase,
    sstride,
    sshow,
    keyO,
    keyLit,
    keyPress,
    ill,
    bar,
    typed,
    barY,
    ring,
    ringP,
    clipBar,
    clipP,
    noSteer,
    noise,
    whole,
    rounds,
    done,
    chunk,
    rules,
    rulesOn,
    lock,
    lockHit,
    ghost,
    memL,
    chars,
    doorStroke,
    split,
    question,
    tagV,
    tagC,
    codeBig,
    codeRules,
    agents,
    stateL,
    brush,
    coatGlow,
  };
}
const scene = buildScene();

function drawNoise(ctx: CanvasRenderingContext2D, s: SceneState) {
  const a = s.get(scene.noise);
  if (a <= 0) return;
  const pl = s.get(scene.place);
  const w = pl.w;
  const h = winH(w);
  const frame = NOISE[Math.floor(s.get(scene.clock) * 14) % NOISE.length];
  const cw = w / NX;
  const ch = h / NY;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, (18 * w) / WW);
  ctx.clip();
  ctx.globalAlpha = a;
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < NX; i++) {
      const v = frame[j * NX + i];
      const g = Math.round(30 + v * 190);
      ctx.fillStyle = `rgb(${g},${Math.round(g * 0.97)},${Math.round(g * 0.93)})`;
      ctx.fillRect(i * cw, j * ch, cw + 0.6, ch + 0.6);
    }
  ctx.restore();
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const pl = s.get(scene.place);
  const camBase = s.get(scene.cam);
  const cam: Cam = { ...camBase, x: camBase.x + Math.sin(t * 0.33) * 0.32, yaw: camBase.yaw + Math.sin(t * 0.21) * 0.018 };
  const view = {
    cam,
    player: { x: s.get(scene.px), z: s.get(scene.pz), heading: s.get(scene.ph), phase: s.get(scene.pphase), stride: s.get(scene.pstride) },
    stranger: {
      x: s.get(scene.sx),
      z: s.get(scene.sz),
      heading: s.get(scene.sh),
      phase: s.get(scene.sphase),
      stride: s.get(scene.sstride),
      show: s.get(scene.sshow),
    },
  };
  const h = winH(pl.w);
  const sc = pl.w / WW;
  const midY = pl.y + h / 2;

  // inside the window
  const bar = s.get(scene.bar);
  const barY = s.get(scene.barY);
  const typed = s.get(scene.typed);
  const ring = s.get(scene.ring);
  const clipBar = s.get(scene.clipBar);
  const rounds = s.get(scene.rounds);
  const reveal = s.get(scene.reveal);
  const chunk = s.get(scene.chunk);
  const lock = s.get(scene.lock);
  const coatGlow = s.get(scene.coatGlow);

  const sHead = project(cam, [view.stranger.x, 1.1, view.stranger.z]);

  // the padlock on the door's own face, at handle height on its right half, beside where the player stops
  const ghost = s.get(scene.ghost);
  const lockAt = project(cam, [DOOR_FACE[0] + 0.5, 1.3, DOOR_FACE[2]]);
  const doorPts = ([
    [-1.05, 0, DOOR_FACE[2]],
    [1.05, 0, DOOR_FACE[2]],
    [1.05, 2.6, DOOR_FACE[2]],
    [-1.05, 2.6, DOOR_FACE[2]],
  ] as [number, number, number][]).map((p) => project(cam, p));
  const doorD = `M${doorPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}Z`;
  const lockS = clamp(13 / lockAt.z, 0.8, 2.4);
  const lockHit = s.get(scene.lockHit);
  // "rules" travels from the margin onto the padlock, above it
  const rulesOn = s.get(scene.rulesOn);
  const rulesX = 130 + (pl.x + lockAt.x * sc - 130) * rulesOn;
  const rulesY = midY + rulesOn * (pl.y + (lockAt.y - 30 * lockS) * sc - 26 - midY);
  // the charcoal stroke: three passes across the upper door, above the player's head, clipped to the door
  const ds = s.get(scene.doorStroke);
  const strokePts = (dy: number) =>
    Array.from({ length: 9 }, (_, i) => project(cam, [-1.1 + i * 0.275, 2.02 + dy + Math.sin(i * 1.7 + dy * 9) * 0.04, DOOR_FACE[2]]));
  const strokeD = (dy: number) => `M${strokePts(dy).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}`;
  const tipPts = strokePts(0);
  const tipF = clamp(ds) * (tipPts.length - 1);
  const tipI = Math.min(tipPts.length - 2, Math.floor(tipF));
  const tipX = tipPts[tipI].x + (tipPts[tipI + 1].x - tipPts[tipI].x) * (tipF - tipI);
  const tipY = tipPts[tipI].y + (tipPts[tipI + 1].y - tipPts[tipI].y) * (tipF - tipI);
  const chars = s.get(scene.chars);

  // tags beside the small window
  const tagV = s.get(scene.tagV);
  const tagC = s.get(scene.tagC);
  const codeBig = s.get(scene.codeBig);
  const split = s.get(scene.split);
  const brush = s.get(scene.brush);
  const bu = clamp(brush);
  const brushO = brush <= 1 ? clamp(brush * 2) : clamp(2 - brush);
  const vx = 190;
  const cx = 1088;
  const tagY = midY - 40;
  const agents = s.get(scene.agents);
  const stateL = s.get(scene.stateL);
  const codeRules = s.get(scene.codeRules);
  const dotY = tagY + 76;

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
        dim={s.get(scene.dim)}
        shift={s.get(scene.shift)}
        reveal={reveal < 8 ? reveal : undefined}
        sliceLines={s.get(scene.sliceLines)}
        glow={s.get(scene.glow) + coatGlow * 0}
        wob={t * 2}
      >
        {/* the request bar and the waiting ring */}
        {bar > 0 ? (
          <g opacity={bar} transform={`translate(0,${barY * 120})`}>
            <rect x={210} y={200} width={380} height={50} rx={25} fill="#1b1f2a" stroke="#4a5163" strokeWidth={2} />
            {[38, 64, 22, 52, 30, 46].map((wd, i, arr) => {
              const x0 = 236 + arr.slice(0, i).reduce((a, b) => a + b + 10, 0);
              const u = clamp(typed * arr.length - i);
              return u > 0 ? <rect key={i} x={x0} y={221} width={wd * u} height={8} rx={4} fill="#8d96aa" /> : null;
            })}
          </g>
        ) : null}
        <Ring x={WW / 2} y={170} r={62} p={s.get(scene.ringP)} o={ring} />
        <Label x={WW / 2} y={181} size={30} o={ring} color={INK}>
          wait…
        </Label>
        {/* the clip's own progress line: it plays by itself */}
        {clipBar > 0 ? (
          <g opacity={clipBar}>
            <rect x={40} y={WH - 30} width={WW - 80} height={6} rx={3} fill="#ffffff" opacity={0.22} />
            <rect x={40} y={WH - 30} width={(WW - 80) * s.get(scene.clipP)} height={6} rx={3} fill={FRAME} opacity={0.9} />
            <path d={`M${40 + (WW - 80) * s.get(scene.clipP) - 7},${WH - 38}l14,11l-14,11z`} fill={FRAME} />
          </g>
        ) : null}
        {/* one mark per round of cleaning */}
        {rounds > 0.01 && s.get(scene.noise) >= 0 ? (
          <g opacity={clamp(rounds)}>
            {Array.from({ length: 7 }, (_, i) => (
              <circle key={i} cx={WW / 2 - 90 + i * 30} cy={WH - 34} r={8} fill={i < Math.floor(rounds + 0.5) ? FRAME : 'none'} stroke={FRAME} strokeWidth={2} />
            ))}
          </g>
        ) : null}
        {/* the newest chunk, and the bright edge moving right */}
        {reveal < 8 && reveal > 0.02 ? (
          <g>
            <rect x={(reveal / 8) * WW - 2} y={0} width={4} height={WH} fill={FRAME} />
            <rect x={(reveal / 8) * WW - 18} y={0} width={36} height={WH} fill={FRAME} opacity={0.12} />
          </g>
        ) : null}
        {chunk > 0 && reveal > 0.5 ? (
          <g opacity={chunk}>
            <path
              d={`M${(Math.ceil(reveal - 0.02) - 1) * 100 + 10},${36}V${24}H${Math.ceil(reveal - 0.02) * 100 - 10}V${36}`}
              fill="none"
              stroke={FRAME}
              strokeWidth={3}
            />
          </g>
        ) : null}
        {/* the locked door: its face outlined, the padlock on it, and on "remember" a glow that stays on the door */}
        {lock > 0 ? (
          <g opacity={clamp(lock)}>
            <path d={doorD} fill={LOCKC} fillOpacity={0.1 + 0.16 * ghost} stroke={LOCKC} strokeWidth={3} strokeOpacity={0.55 + 0.45 * ghost} strokeLinejoin="round" />
            {ds > 0 ? (
              <g>
                <defs>
                  <clipPath id={`${ID}-door`}>
                    <path d={doorD} />
                  </clipPath>
                </defs>
                <g clipPath={`url(#${ID}-door)`} fill="none" stroke={CHAR} strokeLinecap="round" strokeLinejoin="round">
                  {[
                    [0, 9, 0.9],
                    [0.09, 5, 0.7],
                    [-0.08, 4, 0.6],
                  ].map(([dy, w, op], k) => (
                    <path
                      key={k}
                      d={strokeD(dy)}
                      pathLength={1}
                      strokeDasharray={`${clamp(ds * 1.08 - k * 0.04).toFixed(3)} 2`}
                      strokeWidth={w * lockS}
                      strokeOpacity={op}
                    />
                  ))}
                </g>
                <Brush x={tipX} y={tipY} s={0.55 * lockS} o={clamp(ds * 6) * clamp((1 - ds) * 8)} rot={-30} />
              </g>
            ) : null}
            <Padlock
              x={lockAt.x}
              y={lockAt.y}
              s={lockS * (0.6 + 0.4 * clamp(lock * 1.2)) * (1 + 0.18 * lockHit)}
              color={LOCKC}
              glow={Math.max(ghost, lockHit)}
            />
            <g opacity={s.get(scene.memL)}>
              <rect x={lockAt.x + 34 * lockS} y={lockAt.y - 25} width={136} height={44} rx={22} fill="#15120c" fillOpacity={0.92} stroke={LOCKC} strokeWidth={2} />
              <Label x={lockAt.x + 34 * lockS + 68} y={lockAt.y + 6} size={28} color={LOCKC}>
                memory
              </Label>
            </g>
          </g>
        ) : null}
        {coatGlow > 0 ? <circle cx={sHead.x} cy={sHead.y} r={110 / Math.max(1, sHead.z / 4)} fill={COAT} opacity={0.1 * coatGlow} /> : null}
      </Window>
      <CanvasLayer state={s} draw={drawNoise} x={pl.x} y={pl.y} width={pl.w} height={h} />

      {/* the key, beside the window */}
      <KeyCap x={130} y={midY - 20} o={s.get(scene.keyO)} lit={s.get(scene.keyLit)} press={s.get(scene.keyPress)} />
      <Label x={130} y={midY + 62} size={26} o={s.get(scene.keyO) * (1 - s.get(scene.noSteer))}>
        Press a key
      </Label>
      <Label x={130} y={midY + 62} size={26} color="#ff9d8a" o={s.get(scene.noSteer) * s.get(scene.keyO)}>
        no steering
      </Label>
      {/* chunk name, beside the newest slice */}
      <Label x={pl.x + (Math.max(1, Math.ceil(reveal - 0.02)) - 0.5) * 100 * sc} y={pl.y + 78 * sc} size={28} o={chunk * (reveal > 0.5 ? 1 : 0)}>
        chunk
      </Label>
      {/* whole clip, then done */}
      <Label x={1150} y={midY - 10} size={28} o={s.get(scene.whole)}>
        whole clip
      </Label>
      <Label x={1150} y={midY + 30} size={28} color={DIMTXT} o={s.get(scene.done)}>
        then done
      </Label>
      {/* rules: in the margin, then onto the padlock as it stops the player */}
      {s.get(scene.rules) > 0 ? (
        <g opacity={s.get(scene.rules)}>
          <rect x={rulesX - 58} y={rulesY - 24} width={116} height={46} rx={23} fill="#10131b" fillOpacity={0.92 * rulesOn} stroke={CODE} strokeWidth={2} strokeOpacity={rulesOn} />
          <Label x={rulesX} y={rulesY + 10} size={34 - 4 * rulesOn} color={CODE}>
            rules
          </Label>
        </g>
      ) : null}

      {/* the question, and the two tags */}
      <Label x={640} y={122} size={44} o={s.get(scene.question)} weight={650}>
        Who keeps the rules?
      </Label>
      {tagV > 0 && bu < 0.4 ? (
        <g opacity={tagV * clamp(1 - bu * 2.5)} transform={`translate(${vx},${tagY}) scale(${1 - bu * 0.5})`}>
          <rect x={-102} y={-30} width={204} height={60} rx={30} fill="#2a1a15" stroke={PAINT} strokeWidth={2.5} />
          <Label x={0} y={10} size={28} color={PAINT}>
            video model
          </Label>
        </g>
      ) : null}
      {/* the right tag: outside it. On "outside" it brightens; then it rises over code and the AI programs */}
      {tagC > 0 ? (
        <g opacity={tagC} transform={`translate(${cx},${tagY - split * 146}) scale(${1 + codeBig * 0.12 * (1 - split)})`}>
          {codeBig > 0 ? <rect x={-100} y={-40} width={200} height={80} rx={40} fill={FRAME} opacity={0.12 * codeBig} /> : null}
          <rect x={-84} y={-30} width={168} height={60} rx={30} fill="#1b1d24" stroke={FRAME} strokeWidth={2.5 + codeBig * 1.5} />
          <Label x={0} y={10} size={30} color={INK}>
            outside it
          </Label>
        </g>
      ) : null}
      <g opacity={tagC} transform={`translate(0,${(1 - split) * -40})`}>
        <CodeColumn x={cx - 60} y={tagY - 92} w={120} lines={5} gap={12} o={codeRules * split} glow={codeRules} />
        <Label x={cx} y={tagY - 2} size={24} color={CODE} o={codeRules * split}>
          code =
        </Label>
        <Label x={cx} y={tagY + 26} size={24} color={CODE} o={codeRules * split}>
          scene + core rules
        </Label>
      </g>
      <g opacity={tagC}>
        {/* the AI programs, a tiny lock kept among them; one dot plays a character */}
        <AgentDots x={cx - 22} y={dotY} r={28} turn={t * 1.4} o={agents} />
        <Padlock x={cx - 22} y={dotY - 2} s={0.42} color={LOCKC} o={agents} />
        {chars > 0 ? (
          <g opacity={clamp(chars)}>
            <line x1={cx + 8} y1={dotY} x2={cx + 38} y2={dotY} stroke={STATE} strokeWidth={2} />
            <circle cx={cx + 8} cy={dotY} r={8.5} fill="#e4dcff" />
            <circle cx={cx + 8} cy={dotY} r={15} fill={STATE} opacity={0.3} />
            <g transform={`translate(${cx + 54},${dotY}) scale(${0.7 + 0.3 * chars})`} fill={STATE}>
              <circle cx={0} cy={-13} r={6.5} />
              <path d="M-10,13V0A6,6 0 0 1 -4,-6H4A6,6 0 0 1 10,0V13Z" />
            </g>
          </g>
        ) : null}
        <Label x={cx} y={dotY + 52} size={24} color={STATE} o={stateL}>
          AI programs =
        </Label>
        <text x={cx} y={dotY + 80} fontSize={24} fontFamily={FONT} fontWeight={600} textAnchor="middle" opacity={stateL}>
          <tspan fill={STATE}>state</tspan>
          <tspan fill={STATE} opacity={chars}>
            {' + characters'}
          </tspan>
        </text>
      </g>
      {/* the video model tag becomes a brush */}
      <Brush x={vx + 10} y={tagY + 40 - bu * 10} s={0.85} o={brushO * clamp(bu * 3)} rot={-35 + bu * 10} />
      <Label x={vx} y={tagY + 96} size={24} color={PAINT} o={brushO * clamp(bu * 2 - 1)}>
        video model = paint
      </Label>

      {/* example mark */}
      <Label x={pl.x + pl.w} y={pl.y + h + 32} size={22} color={DIMTXT} anchor="end" weight={500} o={s.get(scene.ill)}>
        an example
      </Label>
    </g>
  );
}
export const vizScene = () => scene;

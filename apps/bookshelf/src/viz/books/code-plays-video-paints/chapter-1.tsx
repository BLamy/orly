// Code Plays, Video Paints, chapter 1: the window answers a key, then waits, plays by itself, clears from noise, streams
// in slices, meets a locked door, asks who keeps the rules, and lets a stranger in a green coat walk in.
import type { ReactNode } from 'react';
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Brush,
  CAM0,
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
  mix,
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

// line 7: "outside it" in the big window's right margin, the "door: locked" card in its left margin, and the three
// actors as one row of chips under it
const TAG7 = { x: 1150, y: 150 };
const CARD7 = { x: 122, y: 260 };
const CHIP_Y = FULL.y + winH(FULL.w) + 34;
const CHIP_H = 44;
const CHIP_GAP = 18;
const CHIP_W = [452, 376, 290];
const CHIP_X = (() => {
  const total = CHIP_W.reduce((a, b) => a + b, 0) + CHIP_GAP * 2;
  let x = 640 - total / 2;
  return CHIP_W.map((w) => {
    const x0 = x;
    x += w + CHIP_GAP;
    return x0;
  });
})();

/** One actor's chip under the window: always readable once it is there; lit while its sentence is spoken. */
function Chip({ i, o, lit, color, children }: { i: number; o: number; lit: number; color: string; children: ReactNode }) {
  if (o <= 0) return null;
  const x = CHIP_X[i];
  const w = CHIP_W[i];
  return (
    <g opacity={o}>
      {lit > 0 ? <rect x={x - 6} y={CHIP_Y - CHIP_H / 2 - 6} width={w + 12} height={CHIP_H + 12} rx={(CHIP_H + 12) / 2} fill={color} opacity={0.14 * lit} /> : null}
      <rect
        x={x}
        y={CHIP_Y - CHIP_H / 2}
        width={w}
        height={CHIP_H}
        rx={CHIP_H / 2}
        fill={mix('#12151d', color, 0.1 + 0.12 * lit)}
        stroke={color}
        strokeOpacity={0.4 + 0.6 * lit}
        strokeWidth={1.8 + 1.4 * lit}
      />
      {children}
    </g>
  );
}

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
  /** the cap lights and stays down for half a second */
  const pressAt = (t: number) => {
    tl.tween(keyLit, 1, { at: t, dur: 0.1, ease: ease.enter });
    tl.tween(keyPress, 1, { at: t, dur: 0.08, ease: ease.enter });
    tl.tween(keyPress, 0, { at: t + 0.5, dur: 0.15, ease: ease.enter });
    tl.tween(keyLit, 0, { at: t + 0.55, dur: 0.35, ease: ease.enter });
  };
  tl.tween(keyO, 1, { at: 0, dur: 0.15, ease: ease.enter });
  const pressL = tl.channel('pressL', 0);
  tl.tween(pressL, 1, { at: 0, dur: 0.15, ease: ease.enter });
  // the key goes down on "press a key" and is held; the figure takes its first step within half a second of the press,
  // so it is already walking when "answers at once" is said. The view holds still, so it keeps what it gains: about a
  // third of the way to the door by the end of the line
  const holdAt = voice.on(0, 'press');
  tl.tween(keyLit, 1, { at: holdAt, dur: 0.1, ease: ease.enter });
  tl.tween(keyPress, 1, { at: holdAt, dur: 0.08, ease: ease.enter });
  const step1 = holdAt + 0.3;
  tl.tween(pressL, 0, { at: voice.on(0, 'answers'), dur: 0.4, ease: ease.enter });
  const walkEnd = voice.end(0) - 0.35;
  walk(3.0, { z: 4.4 }, step1, walkEnd - step1, ease.linear);
  tl.tween(keyPress, 0, { at: walkEnd, dur: 0.15, ease: ease.enter });
  tl.tween(keyLit, 0, { at: walkEnd + 0.05, dur: 0.3, ease: ease.enter });
  const ill = tl.channel('ill', 0);
  tl.tween(ill, 1, { at: 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(ill, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });

  // ── 1: type a request, wait, and a finished clip arrives
  tl.tween(keyO, 0, { at: voice.at(1), dur: 0.45, ease: ease.enter });
  tl.tween(pressL, 0, { at: voice.at(1), dur: 0.45, ease: ease.enter });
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
  // the paper this book follows, named once, under the window
  const paper = tl.channel('paper', 0);
  tl.tween(paper, 1, { at: voice.on(4, 'Vidu'), dur: 0.45, ease: ease.enter });
  tl.tween(paper, 0, { at: voice.end(4), dur: 0.4, ease: ease.enter });
  walk(1.6, { z: 5.0 }, steps[0], voice.end(4) - steps[0], ease.linear);
  camTo({ z: 0.4 }, steps[0], voice.end(4) - steps[0]);

  // ── 5: the waiting is fixed; but a locked door has to be remembered
  tl.tween(chunk, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  tl.tween(reveal, 8, { at: voice.on(5, 'fixes'), dur: 0.9, ease: ease.move });
  tl.tween(sliceLines, 0, { at: voice.on(5, 'fixes'), dur: 0.9, ease: ease.enter });
  const rules = tl.channel('rules', 0);
  tl.tween(rules, 1, { at: voice.on(5, 'rules') - 0.1, dur: 0.45, ease: ease.enter });
  // "rules" comes in on the door itself, where the padlock will be, and stays pinned to it
  const rulesOn = tl.channel('rulesOn', 1);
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

  // ── 7: outside, played out on the locked door, with the window back at its door-beat size. The three actors are
  // chips in one row under the window, each lit on its own sentence: the agent writes the rules as code and the lock
  // stops the player; the other agents keep it locked when the player comes back, and play the characters; the
  // painter only draws the door.
  const a7 = voice.at(7);
  tl.tween(question, 0, { at: a7, dur: 0.5, ease: ease.enter });
  tl.tween(tagV, 0, { at: a7, dur: 0.4, ease: ease.enter });
  tl.tween(place, FULL, { at: a7, dur: 1.2, ease: ease.move });
  tl.tween(dim, 0.06, { at: a7, dur: 0.9, ease: ease.enter });
  const tagMove = tl.channel('tagMove', 0);
  tl.tween(tagMove, 1, { at: a7, dur: 1.2, ease: ease.move });
  const codeBig = tl.channel('codeBig', 0);
  tl.tween(codeBig, 1, { at: voice.on(7, 'keeps them outside'), dur: 0.6, ease: ease.pop });
  // the player sets off for the door as the window opens up again
  tl.tween(ph, -0.06, { at: a7 + 0.1, dur: 0.4, ease: ease.move });
  walk(5.2, { x: DOOR_X, z: 8.6 }, a7 + 0.1, 1.9, ease.move);
  camTo({ ...DOOR_CAM, z: 2.6 }, a7 + 0.15, 2.0);
  const DOOR_CAM7: Partial<Cam> = { ...DOOR_CAM, z: 5.0, pitch: 0.12 };
  // chip 1: on "A coding agent" its chip lights and code types in; on "writes the scene and core rules" the padlock
  // lights and the player is stopped at the door
  const agentAt = voice.on(7, 'A coding agent');
  const chip1 = tl.channel('chip1', 0);
  const lit1 = tl.channel('lit1', 0);
  const codeT = tl.channel('codeT', 0);
  tl.tween(chip1, 1, { at: agentAt, dur: 0.4, ease: ease.enter });
  tl.tween(lit1, 1, { at: agentAt, dur: 0.4, ease: ease.enter });
  tl.tween(codeT, 1, { at: agentAt + 0.1, dur: voice.after(7, 'writes code') - agentAt, ease: ease.linear });
  const writesAt = voice.on(7, 'writes the scene');
  tl.tween(lock, 1, { at: writesAt, dur: 0.45, ease: ease.pop });
  tl.tween(ghost, 1, { at: writesAt, dur: 0.5, ease: ease.enter });
  walk(1.9, { z: DOOR_Z }, writesAt + 0.15, 0.6, ease.move);
  camTo(DOOR_CAM7, writesAt + 0.2, 1.1);
  bumpDoor(writesAt + 0.75);
  tl.tween(ph, 0, { at: writesAt + 0.75, dur: 0.4, ease: ease.move });
  // chip 2: the other agents keep the world's state; the card says the door is locked and that the runtime keeps a
  // record, a record line typing in as it comes and another at the next bump; it still says so when the player steps
  // away and comes back
  const otherAt = voice.on(7, 'Other agents');
  const chip2 = tl.channel('chip2', 0);
  const lit2 = tl.channel('lit2', 0);
  tl.tween(chip2, 1, { at: otherAt, dur: 0.4, ease: ease.enter });
  tl.tween(lit2, 1, { at: otherAt, dur: 0.4, ease: ease.enter });
  tl.tween(lit1, 0, { at: otherAt, dur: 0.4, ease: ease.enter });
  walk(0.8, { z: BACK_Z - 0.8 }, otherAt + 0.25, 0.6, ease.move);
  const card = tl.channel('card', 0);
  const cardExample = tl.channel('cardExample', 0);
  const rec = tl.channel('rec', 0);
  const stateAt = voice.on(7, "world's state");
  const cardPop = tl.channel('cardPop', 0);
  tl.tween(card, 1, { at: stateAt, dur: 0.45, ease: ease.enter });
  tl.tween(cardPop, 1, { at: stateAt, dur: 0.45, ease: ease.pop });
  tl.tween(cardExample, 1, { at: stateAt, dur: 0.45, ease: ease.enter });
  tl.tween(rec, 1, { at: stateAt + 0.15, dur: 0.4, ease: ease.linear });
  const backAt = stateAt - 0.05;
  walk(1.65, { z: DOOR_Z }, backAt, 0.6, ease.move);
  bumpDoor(backAt + 0.6);
  tl.tween(rec, 2, { at: backAt + 0.6, dur: 0.4, ease: ease.linear });
  const chars = tl.channel('chars', 0);
  const charIcon = tl.channel('charIcon', 1);
  tl.tween(chars, 1, { at: voice.on(7, 'play the characters'), dur: 0.5, ease: ease.pop });
  // chip 3: the painter, lit on "The video model"; the card and the characters icon go, to make room. A brush then
  // sweeps charcoal over the whole window, left to right, and the door stays locked
  const painterAt = voice.on(7, 'The video model');
  const chip3 = tl.channel('chip3', 0);
  const lit3 = tl.channel('lit3', 0);
  tl.tween(chip3, 1, { at: painterAt, dur: 0.4, ease: ease.enter });
  tl.tween(lit3, 1, { at: painterAt, dur: 0.4, ease: ease.enter });
  tl.tween(lit2, 0, { at: painterAt, dur: 0.4, ease: ease.enter });
  tl.tween(card, 0, { at: painterAt, dur: 0.4, ease: ease.enter });
  tl.tween(charIcon, 0, { at: painterAt, dur: 0.4, ease: ease.enter });
  const wash = tl.channel('wash', 0);
  tl.tween(wash, 8, { at: voice.on(7, 'draws'), dur: 1.1, ease: ease.linear });

  // ── 8: back to the courtyard; a stranger in a green coat walks in
  const a8 = voice.at(8);
  for (const c of [tagC, codeBig, chip1, chip2, chip3, lit3, codeT, cardExample, chars, lock, ghost])
    tl.tween(c, 0, { at: a8, dur: 0.5, ease: ease.enter });
  tl.tween(wash, 0, { at: a8, dur: 0.9, ease: ease.move });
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
    pressL,
    chars,
    wash,
    paper,
    question,
    tagV,
    tagC,
    tagMove,
    codeBig,
    chip1,
    chip2,
    chip3,
    lit1,
    lit2,
    lit3,
    codeT,
    card,
    cardExample,
    cardPop,
    rec,
    charIcon,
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
  // the charcoal wash over the whole window, and the brush riding its edge
  const wash = s.get(scene.wash);
  const washX = (wash / 8) * WW;
  const brushO = clamp(wash * 4) * clamp((8 - wash) * 3);
  const chars = s.get(scene.chars);

  // tags beside the small window; in line 7 the right one moves into the margin of the big window
  const tagV = s.get(scene.tagV);
  const tagC = s.get(scene.tagC);
  const codeBig = s.get(scene.codeBig);
  const tagMove = s.get(scene.tagMove);
  const vx = 190;
  const tagY = midY - 40;
  const tagX = 1088 + (TAG7.x - 1088) * tagMove;
  const tagCY = tagY + (TAG7.y - tagY) * tagMove;
  const tagS = 1 - 0.12 * tagMove;
  const chipO = [s.get(scene.chip1), s.get(scene.chip2), s.get(scene.chip3)];
  const chipLit = [s.get(scene.lit1), s.get(scene.lit2), s.get(scene.lit3)];
  const card = s.get(scene.card);
  const rec = s.get(scene.rec);
  const charIcon = s.get(scene.charIcon);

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
        paint={wash}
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
        {brushO > 0 ? <Brush x={washX + 6} y={WH * 0.5} s={1.25} o={brushO} rot={-30} /> : null}
        {coatGlow > 0 ? <circle cx={sHead.x}cy={sHead.y} r={110 / Math.max(1, sHead.z / 4)} fill={COAT} opacity={0.1 * coatGlow} /> : null}
      </Window>
      <CanvasLayer state={s} draw={drawNoise} x={pl.x} y={pl.y} width={pl.w} height={h} />

      {/* the key, beside the window */}
      <KeyCap x={130} y={midY - 20} o={s.get(scene.keyO)} lit={s.get(scene.keyLit)} press={s.get(scene.keyPress)} />
      <Label x={130} y={midY + 62} size={26} o={s.get(scene.pressL)}>
        Press a key
      </Label>
      <Label x={130} y={midY + 62} size={26} color="#ff9d8a" o={s.get(scene.noSteer) * s.get(scene.keyO)}>
        no steering
      </Label>
      {/* chunk name, beside the newest slice */}
      <Label x={pl.x + (Math.max(1, Math.ceil(reveal - 0.02)) - 0.5) * 100 * sc} y={pl.y + 78 * sc} size={28} o={chunk * (reveal > 0.5 ? 1 : 0)}>
        chunk
      </Label>
      {/* line 4: the model's name, and the paper it comes from */}
      <Label x={640} y={pl.y + h + 42} size={30} color={PAINT} weight={700} o={s.get(scene.paper)}>
        Vidu
      </Label>
      <Label x={640} y={pl.y + h + 74} size={22} color={DIMTXT} weight={500} o={s.get(scene.paper)}>
        Vidu S3 paper, arXiv 2612.05429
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
      {tagV > 0 ? (
        <g opacity={tagV} transform={`translate(${vx},${tagY})`}>
          <rect x={-102} y={-30} width={204} height={60} rx={30} fill="#2a1a15" stroke={PAINT} strokeWidth={2.5} />
          <Label x={0} y={10} size={28} color={PAINT}>
            video model
          </Label>
        </g>
      ) : null}
      {/* the right tag: outside it. In line 7 it moves into the big window's margin and brightens on "outside" */}
      {tagC > 0 ? (
        <g opacity={tagC} transform={`translate(${tagX},${tagCY}) scale(${tagS * (1 + 0.06 * codeBig)})`}>
          {codeBig > 0 ? <rect x={-92} y={-38} width={184} height={76} rx={38} fill={FRAME} opacity={0.12 * codeBig} /> : null}
          <rect x={-84} y={-30} width={168} height={60} rx={30} fill="#1b1d24" stroke={FRAME} strokeWidth={2.5 + codeBig * 1.5} />
          <Label x={0} y={10} size={30} color={INK}>
            outside it
          </Label>
        </g>
      ) : null}

      {/* line 7: the card that keeps the door locked, an example */}
      {card > 0 ? (
        <g opacity={clamp(card)} transform={`translate(${CARD7.x},${CARD7.y}) scale(${(0.8 + 0.2 * s.get(scene.cardPop)) * (1 + 0.04 * lockHit)})`}>
          {lockHit > 0 ? <rect x={-100} y={-90} width={200} height={180} rx={22} fill={LOCKC} opacity={0.12 * lockHit} /> : null}
          <rect x={-92} y={-82} width={184} height={164} rx={14} fill="#15120c" stroke={LOCKC} strokeWidth={2 + 1.5 * lockHit} />
          <text x={0} y={-48} fontFamily={FONT} fontSize={26} fontWeight={700} textAnchor="middle">
            <tspan fill={DIMTXT}>door: </tspan>
            <tspan fill={LOCKC}>locked</tspan>
          </text>
          <line x1={-74} y1={-34} x2={74} y2={-34} stroke={LOCKC} strokeOpacity={0.35} strokeWidth={1.5} />
          {/* the record: one line types in as the card comes, another at the next bump */}
          {[0, 1].map((k) => {
            const u = clamp(rec - k);
            if (u <= 0) return null;
            const y = -18 + k * 16;
            return (
              <g key={k} opacity={0.5 + 0.5 * u}>
                <circle cx={-68} cy={y} r={3.5} fill={LOCKC} />
                <rect x={-58} y={y - 3.5} width={(k === 0 ? 120 : 96) * u} height={7} rx={3.5} fill={LOCKC} opacity={0.75} />
              </g>
            );
          })}
          <Label x={0} y={36} size={20} color={INK} weight={500}>
            the runtime
          </Label>
          <Label x={0} y={62} size={20} color={INK} weight={500}>
            keeps a record
          </Label>
        </g>
      ) : null}
      <Label x={CARD7.x} y={CARD7.y + 116} size={20} color={DIMTXT} weight={500} o={s.get(scene.cardExample) * clamp(card)}>
        an example
      </Label>

      {/* line 7: the three actors, one chip each, in one row under the window */}
      <Chip i={0} o={chipO[0]} lit={chipLit[0]} color={CODE}>
        <CodeColumn x={CHIP_X[0] + 20} y={CHIP_Y - 13} w={40} lines={3} gap={10} typed={s.get(scene.codeT)} glow={chipLit[0]} />
        <Label x={CHIP_X[0] + 74} y={CHIP_Y + 8} size={21} color={CODE} anchor="start">
          coding agent = scene + core rules
        </Label>
      </Chip>
      <Chip i={1} o={chipO[1]} lit={chipLit[1]} color={STATE}>
        {Array.from({ length: 4 }, (_, k) => {
          const a = t * 1.4 + (k / 4) * Math.PI * 2;
          const lead = k === 0 ? chars * charIcon : 0;
          return (
            <circle
              key={k}
              cx={CHIP_X[1] + 30 + Math.cos(a) * 13 * (1 - lead)}
              cy={CHIP_Y + Math.sin(a) * 7 * (1 - lead)}
              r={3.6 + 1.6 * lead}
              fill={lead > 0 ? mix(STATE, '#ffffff', 0.6 * lead) : STATE}
            />
          );
        })}
        {chars * charIcon > 0 ? (
          <g opacity={clamp(chars) * charIcon} transform={`translate(${CHIP_X[1] + 58},${CHIP_Y + 2}) scale(${0.75 + 0.25 * clamp(chars)})`} fill={mix(STATE, '#ffffff', 0.35)}>
            <circle cx={0} cy={-10} r={5} />
            <path d="M-8,11V0A5,5 0 0 1 -3,-5H3A5,5 0 0 1 8,0V11Z" />
          </g>
        ) : null}
        <text x={CHIP_X[1] + 76} y={CHIP_Y + 8} fontSize={21} fontFamily={FONT} fontWeight={600} textAnchor="start">
          <tspan fill={STATE}>agents = state</tspan>
          <tspan fill={STATE} opacity={clamp(chars)}>
            {' + characters'}
          </tspan>
        </text>
      </Chip>
      <Chip i={2} o={chipO[2]} lit={chipLit[2]} color={PAINT}>
        <Label x={CHIP_X[2] + CHIP_W[2] / 2} y={CHIP_Y + 8} size={21} color={PAINT}>
          video model = the painter
        </Label>
      </Chip>

      {/* example mark */}
      <Label x={pl.x + pl.w} y={pl.y + h + 32} size={22} color={DIMTXT} anchor="end" weight={500} o={s.get(scene.ill)}>
        an example
      </Label>
    </g>
  );
}
export const vizScene = () => scene;

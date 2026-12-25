// Script First, chapter 1: one machine of four meshing gears is a practice job; it lights part by part, jams when two
// parts disagree, is redrawn slowly by hand, rebuilt in one go by a chat model, drifts apart, and grows long.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  BLUE,
  CHECK,
  Crack,
  DIM,
  FONT,
  FileCard,
  GREEN,
  Gear,
  GearDefs,
  KINDS,
  Label,
  MONO,
  PASS,
  RED,
  Solver,
  StageLight,
  TXT,
  Tape,
  VIOLET,
  Wrench,
  bump,
  clamp,
  lerp,
  meshPoint,
  mix,
  ringAngle,
  ringCentres,
  smooth,
  stag,
  tapeCeil,
} from './cast';
import type { Ring } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'script-first-tasks-1';
const W = 0.42; // turn speed, rad/s
const STEP_T = 0.72; // seconds per step of the terminal agent's walk

const HOME: Ring = { cx: 440, cy: 296, r: 104 };
const LAST: Ring = { cx: 250, cy: 380, r: 66 };

/** copies of the job, receding to the right, each longer than the last */
const COPIES = (() => {
  const out: { cx: number; cy: number; r: number; rows: number; i: number }[] = [];
  let x = LAST.cx;
  let y = LAST.cy;
  let r = LAST.r;
  for (let i = 1; i <= 4; i++) {
    const r2 = r * 0.8;
    x += 2.45 * r + 2.45 * r2;
    y -= 1.1 * r2;
    r = r2;
    out.push({ cx: x, cy: y, r, rows: 40 + 16 * i * i, i });
  }
  return out;
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const theta = tl.channel('theta', 0);
  const ring = tl.channel<Ring>('ring', HOME);
  const lit = tl.channel<number[]>('lit', [0, 0, 0, 0]);
  const json = tl.channel('json', 0);
  const reports = tl.channel('reports', 0);
  const saved = tl.channel('saved', 0);
  const propsOut = tl.channel('propsOut', 0);
  const jsonGloss = tl.channel('jsonGloss', 0);
  const shellGloss = tl.channel('shellGloss', 0);
  const jsonOut = tl.channel('jsonOut', 0);
  const rounds = tl.channel('rounds', 0);
  const rows = tl.channel('rows', 0);
  const ten = tl.channel('ten', 0);
  const solver = tl.channel('solver', 0);
  const typed = tl.channel('typed', 0);
  const output = tl.channel('output', 0);
  const walk = tl.channel('walk', 0);
  const ahead = tl.channel('ahead', 0);
  const bundle = tl.channel('bundle', 0);
  const names = tl.channel<number[]>('names', [0, 0, 0, 0]);
  const hidden = tl.channel('hidden', 0);
  const hum = tl.channel('hum', 0);
  const agree = tl.channel('agree', 0);
  const twistI = tl.channel('twistI', 0);
  const twistV = tl.channel('twistV', 0);
  const jam = tl.channel('jam', 0);
  const crack = tl.channel('crack', 0);
  const broken = tl.channel('broken', 0);
  const erase = tl.channel('erase', 0);
  const redraw = tl.channel('redraw', 0);
  const tag = tl.channel('tag', 0);
  const price = tl.channel('price', 0);
  const tagUp = tl.channel('tagUp', 0);
  const bubble = tl.channel('bubble', 0);
  const pop = tl.channel('pop', 0);
  const bad = tl.channel('bad', 0);
  const badLbl = tl.channel('badLbl', 0);
  const spread = tl.channel('spread', 0);
  const drift = tl.channel('drift', 0);
  const file = tl.channel('file', 0);
  const wrench = tl.channel('wrench', 0);
  const example = tl.channel('example', 0);
  const page = tl.channel('page', 0);
  const scroll = tl.channel('scroll', 0);
  const fine = tl.channel('fine', 0);
  const stop = tl.channel('stop', 0);
  const reading = tl.channel('reading', 0);
  const cmd = tl.channel('cmd', 0);
  const cmdN = tl.channel('cmdN', 40);
  const six = tl.channel('six', 0);
  const ticks = tl.channel('ticks', 0);
  const copies = tl.channel('copies', 0);
  const ask = tl.channel('ask', 0);
  const cam = tl.channel('cam', CAMERA_HOME);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // the turn: steady, stopped by the jam, held while redrawn by hand, steady again, stalled at "impossible to
  // finish", running again as the job grows long, stilled at the end
  const tJam = voice.on(3, 'broken');
  const tPop = voice.on(5, 'whole');
  const tStop = voice.on(7, 'impossible') - 0.05;
  const tLong = voice.on(8, 'long') - 0.05;
  const t9 = voice.at(9);
  const th1 = W * tJam;
  tl.tween(theta, th1, { at: 0, dur: tJam, ease: ease.linear });
  const th2 = th1 + W * (tStop - tPop);
  tl.tween(theta, th2, { at: tPop, dur: tStop - tPop, ease: ease.linear });
  const th3 = th2 + W * (t9 - tLong);
  tl.tween(theta, th3, { at: tLong, dur: t9 - tLong, ease: ease.linear });
  tl.tween(theta, th3 + 0.5, { at: t9, dur: 2.4, ease: ease.enter });

  // 0 — a small job: JSON pairs, three reports, ten lines of shell
  tl.tween(json, 1, { at: voice.on(0, 'Compare') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(reports, 1, { at: voice.on(0, 'three'), dur: 0.8, ease: ease.enter });
  tl.tween(saved, 1, { at: voice.on(0, 'save'), dur: 0.7, ease: ease.pop });
  tl.tween(jsonGloss, 1, { at: voice.on(0, 'JSON') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(shellGloss, 1, { at: voice.on(0, 'script') + 0.4, dur: 0.4, ease: ease.enter });
  // the data files and both glosses hold through the end of the line and its half second of quiet, then leave
  // before the agent arrives
  tl.tween(jsonOut, 1, { at: voice.end(0) + 0.55, dur: 0.5, ease: ease.enter });
  tl.tween(lit, [0, 1, 0, 0], { at: voice.on(0, 'script'), dur: 0.8, ease: ease.enter });
  tl.tween(names, [0, 1, 0, 0], { at: voice.on(0, 'script'), dur: 0.6, ease: ease.enter });
  tl.tween(rows, 10, { at: voice.on(0, 'ten') - 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(ten, 1, { at: voice.on(0, 'ten') - 0.05, dur: 0.5, ease: ease.enter });

  // 1 — the terminal agent types a command, reads what comes back, and steps on, command after command
  tl.tween(solver, 1, { at: voice.on(1, 'AI') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(typed, 1, { at: voice.on(1, 'types'), dur: 0.9, ease: ease.linear });
  tl.tween(output, 1, { at: voice.on(1, 'reads'), dur: 1.0, ease: ease.move });
  const tWalk = voice.on(1, 'one') - 0.05;
  tl.tween(walk, (voice.at(2) - tWalk) / STEP_T, { at: tWalk, dur: voice.at(2) - tWalk, ease: ease.linear });
  tl.tween(ahead, 1, { at: voice.on(1, 'long') - 0.1, dur: 1.3, ease: ease.linear });

  // 2 — a bundle of four; each lights and is named
  const t2 = voice.at(2);
  tl.tween(solver, 0, { at: t2 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(propsOut, 1, { at: t2 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(ten, 0, { at: t2 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(bundle, 1, { at: voice.on(2, 'practice'), dur: 0.7, ease: ease.enter });
  tl.tween(lit, [1, 1, 0, 0], { at: voice.on(2, 'instruction'), dur: 0.6, ease: ease.enter });
  tl.tween(names, [1, 1, 0, 0], { at: voice.on(2, 'instruction'), dur: 0.5, ease: ease.enter });
  tl.tween(lit, [1, 1, 0, 1], { at: voice.on(2, 'starting'), dur: 0.6, ease: ease.enter });
  tl.tween(names, [1, 1, 0, 1], { at: voice.on(2, 'starting'), dur: 0.5, ease: ease.enter });
  tl.tween(lit, [1, 1, 1, 1], { at: voice.on(2, 'hidden'), dur: 0.6, ease: ease.enter });
  tl.tween(hidden, 1, { at: voice.on(2, 'hidden'), dur: 0.5, ease: ease.enter });
  tl.tween(hidden, 2, { at: voice.on(2, 'verifier') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(bundle, 0, { at: voice.end(2), dur: 0.6, ease: ease.enter });

  // 3 — they must agree; two parts pull apart and jam
  tl.tween(hum, 1, { at: voice.on(3, 'agree') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(agree, 1, { at: voice.on(3, 'agree') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(twistI, 1, { at: voice.on(3, 'asks'), dur: 0.6, ease: ease.pop });
  tl.tween(twistV, 1, { at: voice.on(3, 'tests'), dur: 0.6, ease: ease.pop });
  tl.tween(hum, 0, { at: tJam, dur: 0.3, ease: ease.enter });
  tl.set(jam, 1, tJam);
  tl.tween(jam, 0, { at: tJam, dur: 0.9, ease: ease.enter });
  tl.tween(crack, 1, { at: tJam, dur: 0.5, ease: ease.enter });
  tl.tween(broken, 1, { at: tJam, dur: 0.4, ease: ease.enter });

  // 4 — redrawn slowly by hand; a price tag
  const t4 = voice.at(4);
  tl.tween(agree, 0, { at: t4 - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(broken, 0, { at: t4 - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(crack, 0, { at: voice.on(4, 'hand') - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(erase, 1, { at: voice.on(4, 'hand') - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(twistI, 0, { at: voice.on(4, 'hand'), dur: 0.1, ease: ease.linear });
  tl.tween(twistV, 0, { at: voice.on(4, 'hand'), dur: 0.1, ease: ease.linear });
  tl.tween(redraw, 1, { at: voice.on(4, 'hand') + 0.1, dur: voice.end(4) - voice.on(4, 'hand') + 0.6, ease: ease.linear });
  tl.tween(tag, 1, { at: voice.on(4, 'costly') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(price, 1, { at: voice.on(4, 'hundreds') - 0.05, dur: 0.6, ease: ease.enter });

  // 5 — a chat model writes all four directly; they come out meshing badly
  tl.tween(tagUp, 1, { at: voice.at(5) - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(bubble, 1, { at: voice.on(5, 'ask') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(pop, 1, { at: tPop - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(bad, 1, { at: voice.on(5, 'inconsistent') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(badLbl, 1, { at: voice.on(5, 'inconsistent') - 0.05, dur: 0.5, ease: ease.enter });

  // 6 — the parts drift apart; a file the instruction never mentions; a tool the folder lacks
  const t6 = voice.at(6);
  tl.tween(bubble, 0, { at: t6 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(badLbl, 0, { at: t6 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(tag, 0, { at: t6 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(spread, 16, { at: voice.on(6, 'drift'), dur: 1.4, ease: ease.move });
  tl.tween(drift, 1, { at: voice.on(6, 'drift'), dur: voice.end(6) - voice.on(6, 'drift') + 1, ease: ease.linear });
  tl.tween(file, 1, { at: voice.on(6, 'wants') - 0.1, dur: 0.9, ease: ease.draw });
  // the whole case is invented: said from the line's first word to its last
  tl.tween(example, 1, { at: t6 - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(wrench, 1, { at: voice.on(6, 'needs') - 0.1, dur: 0.9, ease: ease.draw });

  // 7 — it reads fine, and the script stalls: a stop sign on the link from the folder to the script
  const t7 = voice.at(7);
  tl.tween(file, 0, { at: t7 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(wrench, 0, { at: t7 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(example, 0, { at: t7 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(spread, 0, { at: t7 - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(bad, 0, { at: t7 - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(drift, 0, { at: t7 - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(rows, 14, { at: t7, dur: tStop - t7, ease: ease.linear });
  tl.tween(page, 1, { at: voice.on(7, 'reading') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(scroll, 1, { at: voice.on(7, 'reading') - 0.2, dur: voice.end(7) - voice.on(7, 'reading') + 0.6, ease: ease.linear });
  tl.tween(fine, 1, { at: voice.on(7, 'look'), dur: 0.5, ease: ease.enter });
  tl.tween(stop, 1, { at: tStop, dur: 0.35, ease: ease.pop });

  // 8 — make it long: the tape unrolls past the top; 40 → 244 commands; red ticks on every new step
  const t8 = voice.at(8);
  tl.tween(page, 0, { at: t8 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(fine, 0, { at: t8 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(stop, 0, { at: t8 - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 22, { at: tLong, dur: 1.6, ease: ease.move });
  tl.tween(cam, { x: 683, y: 339, k: 0.7 }, { at: tLong, dur: 2.0, ease: ease.move });
  // the counter arrives on "last round", at the first round's 40, and steps straight to 244 on "six"
  tl.tween(cmd, 1, { at: voice.on(8, 'last round') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rounds, 1, { at: voice.on(8, 'last round') - 0.05, dur: 0.5, ease: ease.enter });
  tl.set(cmdN, 244, voice.on(8, 'six'));
  tl.tween(rows, 46, { at: voice.on(8, 'six'), dur: voice.after(8, 'commands') - voice.on(8, 'six') + 0.3, ease: ease.move });
  tl.tween(six, 1, { at: voice.on(8, 'six'), dur: 0.5, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(8, 'extra') - 0.1, dur: voice.after(8, 'drift') - voice.on(8, 'extra') + 0.2, ease: ease.linear });
  tl.tween(reading, 1, { at: voice.on(8, 'Think') - 0.05, dur: 0.5, ease: ease.enter });

  // 9 — many jobs, each longer than the last; the question
  tl.tween(cmd, 0, { at: t9 - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(six, 0, { at: t9 - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(rounds, 0, { at: t9 - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(reading, 0, { at: t9 - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(ring, LAST, { at: t9 - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: t9 - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(names, [0, 0, 0, 0], { at: t9 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(hidden, 3, { at: t9 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(copies, 1, { at: voice.on(9, 'thousands') - 0.1, dur: 2.2, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(9, 'thousands') + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(ask, 2, { at: voice.on(9, 'none') - 0.1, dur: 0.6, ease: ease.enter });

  return { tl, life, theta, ring, lit, json, reports, saved, propsOut, jsonGloss, shellGloss, jsonOut, rounds, rows, ten, solver, typed, output, walk, ahead, bundle, names, hidden, hum, agree, twistI, twistV, jam, crack, broken, erase, redraw, tag, price, tagUp, bubble, pop, bad, badLbl, spread, drift, file, wrench, example, page, scroll, fine, stop, reading, cmd, cmdN, six, ticks, copies, ask, cam };
}

const BUBBLE = { x: 1030, y: 400 };
/** how a gear sits when the parts come out inconsistent (pitch-radius units): instruction–script and verifier–folder
 *  meet with a gap, script–verifier and folder–instruction overlap */
const BAD: [number, number][] = [
  [-0.2, 0.14],
  [0.15, 0],
  [0.15, -0.3],
  [-0.2, -0.14],
];
/** the terminal agent's walk: one command tile per step */
const PATH = { y: 474, x0: 860, pitch: 66, hold: 2 };
/** where the 40 and the 244 of line 8's counter stand */
const C40 = 900;
const C244 = 1090;
const scene = buildScene();

/** a little machine, for the copies in the distance */
function MiniMachine({ c, theta, opacity }: { c: { cx: number; cy: number; r: number; rows: number; i: number }; theta: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const centres = ringCentres(c);
  const tx = c.cx + 2 * c.r + 4;
  return (
    <g opacity={opacity}>
      <Tape id={ID} x={tx} base={c.cy - c.r} rows={c.rows} pitch={13 * (c.r / 96)} width={112 * (c.r / 96)} lit={0.6} />
      {KINDS.map((k, i) => (
        <Gear key={k} id={ID} kind={k} x={centres[i][0]} y={centres[i][1]} r={c.r} angle={ringAngle(i, theta)} lit={0.75} rough={1} glow={0} />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const theta = s.get(scene.theta);
  const ring = s.get(scene.ring);
  const lit = s.get(scene.lit);
  const names = s.get(scene.names);
  const hidden = s.get(scene.hidden);
  const twistI = s.get(scene.twistI);
  const twistV = s.get(scene.twistV);
  const jam = s.get(scene.jam);
  const erase = s.get(scene.erase);
  const redraw = s.get(scene.redraw);
  const pop = s.get(scene.pop);
  const bad = s.get(scene.bad);
  const spread = s.get(scene.spread);
  const drift = s.get(scene.drift);
  const rows = s.get(scene.rows);
  const ticks = s.get(scene.ticks);
  const copies = s.get(scene.copies);
  const hum = s.get(scene.hum);

  const k = ring.r / 96;
  const centres = ringCentres(ring, spread).map(([x, y], i) => [x + BAD[i][0] * ring.r * bad, y + BAD[i][1] * ring.r * bad] as [number, number]);
  const shake = jam * Math.sin(life * 70) * 0.05;
  const extras = [twistI * 0.16 + drift * 0.5 + shake, drift * -0.35 - shake, -twistV * 0.16 + drift * 0.8 + shake, drift * -0.2 - shake];
  const tapeX = centres[1][0] + ring.r + 6 * k;
  const tapeBase = centres[1][1] - 4 * k;

  // hand-drawn: each gear erased, then redrawn in turn; after the pop they are the model's rough gears
  const rough = pop > 0.5 ? 1 : 0;
  const gearState = KINDS.map((kind, i) => {
    let drawn = 1;
    let opacity = 1;
    let x = centres[i][0];
    let y = centres[i][1];
    let r = ring.r;
    if (erase > 0 && pop <= 0) {
      if (erase < 1) opacity = 1 - erase;
      else drawn = stag(redraw, i, 4, 0.34);
    }
    if (pop > 0) {
      // the old ones shrink away, the new burst out of the bubble
      const u = clamp(pop * 1.15 - i * 0.05);
      x = lerp(BUBBLE.x, centres[i][0], u);
      y = lerp(BUBBLE.y, centres[i][1], u);
      r = ring.r * lerp(0.15, 1, u);
      opacity = clamp(pop * 4);
      drawn = 1;
    }
    return { kind, i, x, y, r, drawn, opacity, pulse: 0 };
  });
  const penGear = erase >= 1 && pop <= 0 && redraw > 0 && redraw < 1 ? Math.min(3, Math.floor(redraw * 4 * 0.999)) : -1;
  const penDrawn = penGear >= 0 ? gearState[penGear].drawn : 0;

  // labels beside each gear
  const lab = [
    { x: centres[0][0] - ring.r - 26 * k, y: centres[0][1], a: 'end' as const, t: 'instruction', c: BLUE },
    { x: tapeX + 112 * k + 20, y: centres[1][1] + 6, a: 'start' as const, t: 'script', c: AMBER },
    { x: centres[2][0] + ring.r + 26 * k, y: centres[2][1], a: 'start' as const, t: 'verifier', c: VIOLET },
    { x: centres[3][0] - ring.r - 26 * k, y: centres[3][1], a: 'end' as const, t: 'folder', c: '#7bd3a0' },
  ];

  const json = s.get(scene.json);
  const reports = s.get(scene.reports);
  const saved = s.get(scene.saved);
  const propsOut = s.get(scene.propsOut);
  const jsonOut = s.get(scene.jsonOut);
  // the reports sit at the top right; the data files they come from sit below them, until line 0 ends
  const repY = 150;
  const repA = reports * (1 - propsOut);
  const jsonA = json * (1 - jsonOut);
  const JSON_Y = 320;

  const solver = s.get(scene.solver);
  const walk = s.get(scene.walk);
  const ahead = s.get(scene.ahead);
  // each step: hop to the next tile, type a command, read what comes back
  const stepN = Math.floor(walk);
  const stepF = walk - stepN;
  const walking = walk > 0.0001;
  const hop = walking ? smooth(clamp(stepF / 0.32)) : 0;
  const pos = walking ? stepN + hop : 0;
  const typed = walking ? clamp((stepF - 0.34) / 0.24) : s.get(scene.typed);
  const output = walking ? clamp((stepF - 0.6) / 0.34) : s.get(scene.output);
  const pathScroll = Math.max(0, pos - PATH.hold) * PATH.pitch;
  const agentX = PATH.x0 + pos * PATH.pitch - pathScroll;
  const agentY = PATH.y - (walking ? Math.sin(Math.PI * clamp(stepF / 0.32)) * 16 : 0);

  const crack = s.get(scene.crack);
  const tag = s.get(scene.tag);
  const price = s.get(scene.price);
  const tagUp = s.get(scene.tagUp);
  const bubble = s.get(scene.bubble);
  const file = s.get(scene.file);
  const wrench = s.get(scene.wrench);
  const page = s.get(scene.page);
  const scroll = s.get(scene.scroll);
  const fine = s.get(scene.fine);
  const stop = s.get(scene.stop);
  const cmd = s.get(scene.cmd);
  const cmdN = s.get(scene.cmdN);
  const six = s.get(scene.six);
  const ask = s.get(scene.ask);

  const camNow = s.get(scene.cam);
  const mid = [0, 1, 2, 3].map((i) => meshPoint(ring, i, spread));
  // where each pair of gears meets once the gears have moved
  const meet = [0, 1, 2, 3].map((i) => {
    const a = centres[i];
    const b = centres[(i + 1) % 4];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as [number, number];
  });

  return (
    <>
    <Camera {...camNow}>
      <GearDefs id={ID} />
      <StageLight id={ID} x={ring.cx + 80} y={ring.cy} />
      <ellipse cx={ring.cx} cy={ring.cy + 2.35 * ring.r} rx={2.6 * ring.r} ry={0.22 * ring.r} fill="#000" opacity={0.35} />

      {/* copies in the distance; each strip fades out under a "…" inside the top of the stage */}
      {copies > 0 && (
        <g>
          {COPIES.slice()
            .reverse()
            .map((c) => (
              <MiniMachine key={c.i} c={c} theta={theta * (1 + c.i * 0.07)} opacity={clamp(copies * 6 - c.i) * (1 - (c.i - 1) * 0.24)} />
            ))}
        </g>
      )}

      {/* the script's tape */}
      <Tape
        id={ID}
        x={tapeX}
        base={tapeBase}
        rows={rows}
        pitch={13 * k}
        width={112 * k}
        lit={lit[1]}
        mark={ticks > 0 ? { from: 10, p: ticks } : undefined}
        clipTop={tapeCeil(camNow)}
        scale={1 / camNow.k}
      />

      {/* every new step: one more place to drift, where the script meets the others */}
      {ticks > 0.01 &&
        [0, 1].map((m) => {
          const [x, y] = mid[m];
          return (
            <g key={m} opacity={clamp(ticks * 3) * (1 - copies)}>
              {[0, 1, 2].map((j) => {
                const u = clamp(ticks * 3 - j);
                const a = -0.9 + j * 0.9 + m * 1.5;
                return <path key={j} d={`M${x + 18 * Math.cos(a)},${y + 18 * Math.sin(a)} l${14 * u * Math.cos(a)},${14 * u * Math.sin(a)}`} stroke={RED} strokeWidth={4} strokeLinecap="round" />;
              })}
            </g>
          );
        })}

      {/* the soft hum where teeth meet */}
      {hum > 0.01 &&
        mid.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={22 + 6 * Math.sin(life * 6 + i)} fill="#fff2d8" opacity={hum * 0.16} />)}

      {gearState.map((gs) => (
        <Gear
          key={gs.kind}
          id={ID}
          kind={gs.kind}
          x={gs.x}
          y={gs.y}
          r={gs.r * (1 + 0.05 * gs.pulse)}
          angle={ringAngle(gs.i, theta, extras[gs.i])}
          lit={Math.max(lit[gs.i], 0) * (0.85 + 0.15 * fine) + gs.pulse * 0.2}
          drawn={gs.drawn}
          rough={rough}
          opacity={gs.opacity}
          tint={RED}
          tintAmt={jam * 0.6}
        />
      ))}

      {/* the pen that redraws them by hand */}
      {penGear >= 0 && (
        (() => {
          const gs = gearState[penGear];
          const a = ringAngle(penGear, theta) + penDrawn * Math.PI * 2;
          const px = gs.x + (gs.r + 10) * Math.cos(a);
          const py = gs.y + (gs.r + 10) * Math.sin(a);
          return (
            <g transform={`translate(${px},${py}) rotate(-35)`}>
              <path d="M0,0 L-7,-18 L-7,-70 L7,-70 L7,-18 Z" fill="#232a38" stroke={TXT} strokeWidth={2.5} strokeLinejoin="round" />
              <path d="M0,0 L-3.5,-9 L3.5,-9 Z" fill={TXT} />
            </g>
          );
        })()
      )}

      {/* jam and cracks */}
      <Crack x1={centres[0][0] - 20} y1={centres[0][1] - 30} x2={centres[2][0] + 30} y2={centres[2][1] + 20} p={crack} seed={7} width={6} />

      {/* 5 — written directly, the gears meet badly: a gap or an overlap at every pair */}
      {bad > 0.01 &&
        meet.map(([x, y], i) => {
          const gap = i % 2 === 0;
          const pulse = 0.75 + 0.25 * Math.sin(life * 5 + i);
          return (
            <g key={i} opacity={clamp(bad * 1.5 - 0.3) * pulse}>
              <circle cx={x} cy={y} r={26} fill={gap ? 'none' : RED} fillOpacity={0.22} stroke={RED} strokeWidth={3} strokeDasharray={gap ? '5 5' : undefined} />
            </g>
          );
        })}

      {/* 7 — the script stalls: a stop sign on the link from the folder to the script */}
      {stop > 0.01 &&
        (() => {
          const [fx, fy] = centres[3];
          const [sx, sy] = centres[1];
          const cx = (fx + sx) / 2;
          const cy = (fy + sy) / 2;
          // it grows in from three quarters size, so the word is never small
          const sc = lerp(0.8, 1, Math.min(stop, 1.15)) * (1 + 0.03 * Math.sin(life * 6));
          const oct = Array.from({ length: 8 }, (_, j) => {
            const a = Math.PI / 8 + (j * Math.PI) / 4;
            return `${(72 * Math.cos(a)).toFixed(1)},${(72 * Math.sin(a)).toFixed(1)}`;
          }).join(' ');
          return (
            <g opacity={clamp(stop * 2)}>
              <path d={`M${fx},${fy} L${sx},${sy}`} stroke={RED} strokeWidth={5} strokeDasharray="10 8" strokeLinecap="round" opacity={0.85} />
              <g transform={`translate(${cx},${cy}) scale(${sc.toFixed(3)})`}>
                <circle r={106} fill={RED} opacity={0.16} />
                <polygon points={oct} fill="#d93448" stroke="#fff4f4" strokeWidth={5} strokeLinejoin="round" />
                <text y={2} fontSize={40} fontWeight={900} textAnchor="middle" dominantBaseline="middle" fill="#fff4f4" fontFamily={FONT} letterSpacing={1}>
                  STOP
                </text>
              </g>
            </g>
          );
        })()}

      {/* gear names */}
      {lab.map((l, i) => {
        const a = i === 2 ? Math.min(1, hidden) * (hidden > 2 ? 3 - hidden : 1) : names[i];
        if (i === 2) {
          const swap = clamp(hidden - 1);
          return (
            <g key={i}>
              <Label x={l.x} y={l.y - 26 * swap} text="hidden test" size={30} color={TXT} anchor="start" opacity={a * clamp(1 - swap * 2)} />
              <Label x={l.x} y={l.y + 26 * (1 - swap)} text="verifier" size={32} color={VIOLET} anchor="start" opacity={a * clamp(swap * 2 - 1)} />
            </g>
          );
        }
        return <Label key={i} x={l.x} y={l.y} text={l.t} size={i === 1 ? 32 : 30} color={l.c} anchor={l.a} opacity={a} />;
      })}
      <Label x={1040} y={300} text="one practice job" size={40} color={TXT} opacity={s.get(scene.bundle)} weight={700} />
      <Label x={1040} y={350} text="= a bundle of four" size={28} color={DIM} opacity={s.get(scene.bundle)} weight={500} />

      {/* 0 — the job's files */}
      {jsonA > 0.01 && (
        <g opacity={jsonA}>
          {[985, 1125].map((x, j) => (
            <g key={j}>
              {[-1, 1].map((side) => (
                <g key={side} transform={`translate(${x + side * 26},${JSON_Y + side * 6})`}>
                  <rect x={-28} y={-36} width={56} height={72} rx={6} fill="#141a26" stroke={TXT} strokeWidth={3} />
                  <text x={0} y={2} fontSize={26} textAnchor="middle" dominantBaseline="middle" fontFamily={MONO} fill={TXT} fontWeight={700}>
                    {'{}'}
                  </text>
                </g>
              ))}
            </g>
          ))}
          {/* what JSON is, on its word */}
          <Label x={1055} y={JSON_Y + 74} text="JSON: plain-text data files" size={24} color={DIM} weight={500} opacity={s.get(scene.jsonGloss)} />
          {/* from the data files up to the reports */}
          <g opacity={reports} fill="none" stroke={DIM} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path d={`M1196,${JSON_Y - 24} C1228,${JSON_Y - 70} 1228,${repY + 50} 1180,${repY + 14}`} />
            <path d={`M1182,${repY + 27} L1180,${repY + 14} L1193,${repY + 12}`} />
          </g>
        </g>
      )}
      {/* what shell is, under the script's strip */}
      <Label x={tapeX} y={246} text="shell: a terminal's command language" size={22} color={DIM} anchor="start" weight={500} opacity={s.get(scene.shellGloss) * (1 - jsonOut)} />
      {repA > 0.01 && (
        <g opacity={repA}>
          {[0, 1, 2].map((j) => {
            const u = clamp(reports * 3 - j);
            const x = 985 + j * 72;
            return (
              <g key={j} opacity={u} transform={`translate(0,${(1 - u) * -30})`}>
                <FileCard x={x} y={repY} s={1} color={'#e6edf6'} lines={j + 2} />
                {saved > 0.01 && (
                  <g transform={`translate(${x + 20},${repY + 24}) scale(${0.7 * saved})`}>
                    <circle r={15} fill={PASS} />
                    <path d={CHECK} transform="scale(0.6)" stroke="#06261a" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
              </g>
            );
          })}
          <Label x={1057} y={repY + 56} text="3 formats" size={28} color={TXT} />
        </g>
      )}
      <g opacity={s.get(scene.ten)}>
        <text x={tapeX + 112 * k + 22} y={110} fontSize={96} fontFamily={FONT} fill={AMBER} fontWeight={700}>
          <tspan fontSize={96}>10</tspan>
          <tspan fontSize={32} fill={TXT} fontWeight={600} dx={10}>
            lines
          </tspan>
        </text>
      </g>

      {/* 1 — the terminal agent, walking a strip of commands that runs on past the edge */}
      {solver > 0.01 && (
        <g opacity={solver}>
          {/* the strip of commands: one tile per step, done ones lit, the rest running on ahead */}
          {Array.from({ length: 14 }, (_, j) => {
            const x = PATH.x0 + j * PATH.pitch - pathScroll;
            if (x < 700 || x > 1340) return null;
            const done = pos >= j - 0.02 ? 1 : 0;
            const wave = ahead > 0 ? bump(clamp((ahead * 9 - (j - pos)) / 2.2)) : 0;
            const fadeL = clamp((x - 720) / 100);
            return (
              <g key={j} opacity={fadeL}>
                <rect x={x - 27} y={PATH.y + 2} width={54} height={18} rx={4} fill={mix('#2a2016', '#5a3c1c', done)} stroke={AMBER} strokeOpacity={0.35 + 0.5 * done + 0.5 * wave} strokeWidth={2} />
                <path d={`M${x - 17},${PATH.y + 11}h${14 + (j % 3) * 6}`} stroke={AMBER} strokeOpacity={0.4 + 0.5 * done + 0.5 * wave} strokeWidth={3} strokeLinecap="round" />
                {wave > 0.02 && <rect x={x - 27} y={PATH.y + 2} width={54} height={18} rx={4} fill={AMBER} opacity={0.35 * wave} />}
              </g>
            );
          })}
          <Label x={790} y={PATH.y + 50} text="commands" size={24} color={DIM} anchor="start" weight={500} />
          <Solver id={ID} x={agentX} y={agentY} s={1.15} lamp={0.8} cursor={0.5 + 0.5 * Math.round((Math.sin(life * 7) + 1) / 2)} />
          <Label x={agentX} y={PATH.y - 196} text="terminal agent" size={30} color={TXT} />
          {/* what it types */}
          <g opacity={clamp(typed * 3)}>
            <text x={agentX + 52} y={PATH.y - 138} fontFamily={MONO} fontSize={26} fill={TXT}>
              $
            </text>
            {[0, 1, 2].map((j) => {
              const u = clamp(typed * 3 - j);
              const w = [44, 62, 34][j];
              const x0 = agentX + 76 + [0, 52, 122][j];
              return <rect key={j} x={x0} y={PATH.y - 150} width={w * u} height={15} rx={3} fill={TXT} opacity={0.85} />;
            })}
          </g>
          {/* what comes back */}
          {[0, 1].map((j) => {
            const u = clamp(output * 2.2 - j * 0.5);
            const y = PATH.y - 112 + j * 22;
            const x0 = lerp(agentX + 280, agentX + 54, u);
            return <rect key={j} x={x0} y={y} width={[140, 100][j] * clamp(u * 1.5)} height={9} rx={3} fill="#9fb0c8" opacity={u > 0 ? 0.75 : 0} />;
          })}
        </g>
      )}

      {/* 3 — must agree / broken */}
      <Label x={1010} y={290} text="must agree" size={44} color={TXT} opacity={s.get(scene.agree)} weight={700} />
      <Label x={1010} y={350} text="broken" size={44} color={RED} opacity={s.get(scene.broken)} weight={700} />

      {/* 4 — the price of writing them by hand */}
      {tag > 0.01 && (
        <g opacity={clamp(tag)} transform={`translate(${lerp(1010, 1050, tagUp)},${lerp(300, 116, tagUp)}) scale(${(0.6 + 0.4 * Math.min(tag, 1)) * lerp(1, 0.82, tagUp)})`}>
          <path d="M-206,-58 h380 l40,58 l-40,58 h-380 a12,12 0 0 1 -12,-12 v-92 a12,12 0 0 1 12,-12 Z" fill="#1d1710" stroke="#f3d7a6" strokeWidth={3} />
          <circle cx={186} cy={0} r={8} fill="none" stroke="#f3d7a6" strokeWidth={3} />
          <Label x={-34} y={-14} text="$100s to $1,000s" size={42} color="#ffe2b0" opacity={price} weight={700} />
          <Label x={-34} y={32} text="per job, by hand" size={26} color={DIM} opacity={price} weight={500} />
          <Label x={-34} y={0} text="$" size={60} color="#ffe2b0" opacity={1 - price} weight={700} />
        </g>
      )}

      {/* 5 — the chat model */}
      {bubble > 0.01 && (
        <g opacity={clamp(bubble)} transform={`translate(${BUBBLE.x},${BUBBLE.y}) scale(${bubble})`}>
          <path d="M-110,-58 h220 a18,18 0 0 1 18,18 v80 a18,18 0 0 1 -18,18 h-150 l-34,30 l6,-30 h-42 a18,18 0 0 1 -18,-18 v-80 a18,18 0 0 1 18,-18 Z" fill="#141a26" stroke={TXT} strokeWidth={3} />
          {pop < 0.2 ? (
            [0, 1, 2].map((j) => <circle key={j} cx={-30 + j * 30} cy={0} r={8} fill={TXT} opacity={0.4 + 0.6 * bump(((life * 1.6 + j * 0.3) % 1))} />)
          ) : (
            <Label x={0} y={0} text="written directly" size={30} color={TXT} opacity={clamp((pop - 0.2) * 3)} weight={700} />
          )}
        </g>
      )}

      <Label x={BUBBLE.x} y={BUBBLE.y - 92} text="language model" size={28} color={DIM} weight={500} opacity={clamp(bubble * 2 - 1) * (1 - s.get(scene.badLbl))} />
      <Label x={BUBBLE.x} y={BUBBLE.y - 92} text="often inconsistent" size={34} color={RED} weight={700} opacity={s.get(scene.badLbl)} />

      {/* 6 — what drifts (made-up names): the verifier wants rates.csv, which the instruction never mentions; the
          script reaches for the tool jq, and the folder has only an empty socket where it should sit */}
      {file > 0.01 &&
        (() => {
          const vx = centres[2][0] + ring.r * 0.95 * Math.cos(0.75);
          const vy = centres[2][1] + ring.r * 0.95 * Math.sin(0.75);
          const cx = 960;
          const cy = 330;
          const p = clamp(file * 1.4);
          const card = clamp(file * 2 - 0.8);
          return (
            <g>
              {/* the card hangs on the verifier's thread alone: nothing on the instruction's side holds it */}
              <path d={`M${vx},${vy} C ${vx + 90},${vy + 70} ${cx - 120},${cy + 90} ${cx - 30},${cy + 34}`} stroke={RED} strokeWidth={3.5} fill="none" pathLength={1} strokeDasharray={`${p} 1`} strokeLinecap="round" />
              <g opacity={card}>
                <FileCard x={cx} y={cy} s={1.5} color={TXT} lines={3} />
                <Label x={cx + 46} y={cy - 6} text="rates.csv" size={30} color={TXT} anchor="start" mono weight={600} />
                <Label x={cx + 46} y={cy + 28} text="made-up" size={20} color={DIM} anchor="start" weight={500} />
              </g>
            </g>
          );
        })()}
      {wrench > 0.01 &&
        (() => {
          const sx = centres[1][0] - ring.r * 0.55;
          const sy = centres[1][1] + ring.r * 0.55;
          const a = (135 * Math.PI) / 180;
          const kx = centres[3][0] + 0.6 * ring.r * Math.cos(a);
          const ky = centres[3][1] + 0.6 * ring.r * Math.sin(a);
          const wx = 150;
          const wy = 488;
          const p = clamp(wrench * 1.4);
          const w = clamp(wrench * 2 - 0.8);
          return (
            <g>
              {/* the folder's empty socket */}
              <circle cx={kx} cy={ky} r={26 * k} fill="#0b120e" stroke={GREEN} strokeWidth={3} strokeDasharray="6 5" opacity={clamp(wrench * 3)} />
              <path
                d={`M${sx},${sy} L${lerp(sx, kx, clamp(p * 1.6))},${lerp(sy, ky, clamp(p * 1.6))}${p > 0.625 ? ` L${lerp(kx, wx + 14, clamp((p - 0.625) / 0.375))},${lerp(ky, wy - 24, clamp((p - 0.625) / 0.375))}` : ''}`}
                stroke={RED}
                strokeWidth={3.5}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <g opacity={w}>
                <Wrench x={wx} y={wy} s={1.3} rot={-35} color={TXT} />
                <Label x={wx - 34} y={wy + 4} text="jq" size={32} color={TXT} anchor="end" mono weight={700} />
                <Label x={wx + 50} y={wy + 34} text="made-up" size={20} color={DIM} anchor="start" weight={500} />
              </g>
            </g>
          );
        })()}
      <Label x={1030} y={96} text="an invented case, not from the paper" size={22} color={DIM} weight={500} opacity={s.get(scene.example)} />

      {/* 7 — a page that reads fine */}
      {page > 0.01 && (
        <g opacity={page}>
          <defs>
            <clipPath id={`${ID}-page`}>
              <rect x={900} y={190} width={220} height={200} rx={8} />
            </clipPath>
          </defs>
          <rect x={900} y={190} width={220} height={200} rx={8} fill="#121826" stroke={BLUE} strokeWidth={2.5} />
          <g clipPath={`url(#${ID}-page)`}>
            {Array.from({ length: 16 }, (_, j) => {
              const y = 214 + j * 22 - scroll * 160;
              return <rect key={j} x={922} y={y} width={[160, 140, 176, 120, 168, 150, 90][j % 7]} height={7} rx={3} fill={BLUE} opacity={0.6} />;
            })}
          </g>
          <Label x={1010} y={432} text="looks fine" size={34} color={TXT} opacity={fine} weight={700} />
        </g>
      )}

    </Camera>
      {/* 8 — commands per job */}
      {cmd > 0.01 && (
        <g opacity={cmd}>
          <text x={C40} y={276} fontSize={48} textAnchor="middle" fontFamily={FONT} fontWeight={700} fill={DIM} style={{ fontVariantNumeric: 'tabular-nums' }}>
            40
          </text>
          <text x={C40 + 62} y={276} fontSize={44} textAnchor="middle" fontFamily={FONT} fontWeight={700} fill={DIM}>
            →
          </text>
          <text x={C244} y={276} fontSize={104} textAnchor="middle" fontFamily={FONT} fontWeight={700} fill={AMBER} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {Math.round(cmdN)}
          </text>
          {/* which round each number belongs to, and what a round is */}
          <g opacity={s.get(scene.rounds)}>
            <Label x={C40} y={318} text="round 1" size={22} color={DIM} weight={600} />
            <Label x={C244} y={318} text="round 15" size={22} color={AMBER} weight={600} />
            <Label x={(C40 + C244) / 2} y={356} text="round = a batch grown from the last one" size={22} color={DIM} weight={500} />
          </g>
          {/* "commands per job" is left out: the voice says commands, and the stage is full here */}
          <Label x={(C40 + C244) / 2} y={406} text="about 6×" size={34} color={AMBER} opacity={six} weight={700} />
        </g>
      )}
      {/* the red ticks are the book's reading, not a measurement */}
      <Label x={572} y={120} text="our reading" size={26} color={RED} anchor="end" opacity={s.get(scene.reading)} weight={600} />

      {/* 9 — the question */}
      {ask > 0.01 && (
        <g>
          <Label x={1220} y={420} text="Thousands of long jobs." size={40} color={TXT} anchor="end" opacity={clamp(ask)} weight={600} />
          <Label x={1220} y={482} text="None broken?" size={56} color={TXT} anchor="end" opacity={clamp(ask - 1)} weight={700} />
        </g>
      )}
    </>
  );
}
export const vizScene = () => scene;

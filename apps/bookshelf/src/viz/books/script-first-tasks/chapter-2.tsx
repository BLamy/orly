// Script First, chapter 2: the same machine is rebuilt in order. The script's tape grows first, the folder, verifier and
// instruction are re-cut one at a time to mesh with it, a glass sandbox runs it, and what passes becomes the next seed.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  BLUE,
  CHECK,
  DIM,
  Dial,
  FileCard,
  GLASS,
  GREEN,
  Gear,
  GearDefs,
  KINDS,
  Label,
  NameTag,
  PASS,
  RED,
  Sandbox,
  StageLight,
  TEETH,
  TXT,
  Tape,
  VIOLET,
  Wrench,
  bump,
  clamp,
  lerp,
  meshPoint,
  ringAngle,
  ringCentres,
  smooth,
} from './cast';
import type { Ring } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'script-first-tasks-2';
const W = 0.42;
const PITCH = (2 * Math.PI) / TEETH;

const HOME: Ring = { cx: 470, cy: 316, r: 94 };
const BOXED: Ring = { cx: 470, cy: 356, r: 70 };
const SIDE: Ring = { cx: 250, cy: 330, r: 62 };
/** which way each gear backs off when it falls out of mesh */
const AWAY: [number, number][] = [
  [-1, -0.3],
  [0, 0],
  [0.3, 1],
  [-0.7, 0.7],
];
/** threads from the verifier's tests: 0 → instruction, 1 → folder, -1 none */
const THREAD = Array.from({ length: TEETH }, (_, t) => (t === 9 ? -1 : t % 2 === 0 ? 0 : 1));
/** seed outline: a soft almond around the machine */
function seedPath(r: Ring, grow: number) {
  const w = r.r * 2.9 + grow;
  const h = r.r * 2.75 + grow;
  const { cx, cy } = r;
  return `M${cx},${cy - h} C${cx + w * 1.15},${cy - h * 0.7} ${cx + w * 1.1},${cy + h * 0.75} ${cx},${cy + h} C${cx - w * 1.1},${cy + h * 0.75} ${cx - w * 1.15},${cy - h * 0.7} ${cx},${cy - h}Z`;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const theta = tl.channel('theta', 0);
  const ring = tl.channel<Ring>('ring', HOME);
  const lag = tl.channel<number[]>('lag', [0, 0, 0, 0]);
  const off = tl.channel<number[]>('off', [0, 0, 0, 0]);
  const dim = tl.channel<number[]>('dim', [0, 0, 0, 0]);
  const drawnI = tl.channel('drawnI', 1);
  const rows = tl.channel('rows', 10);
  const seed = tl.channel('seed', 0);
  const works = tl.channel('works', 0);
  const seedLbl = tl.channel('seedLbl', 0);
  const ten = tl.channel('ten', 0);
  const orderLbl = tl.channel('orderLbl', 0);
  const report = tl.channel('report', 0);
  const match = tl.channel('match', 0);
  const bin = tl.channel('bin', 0);
  const chunks = tl.channel('chunks', 0);
  const chunkLbl = tl.channel('chunkLbl', 0);
  const nums = tl.channel<number[]>('nums', [0, 0, 0, 0]);
  const attach = tl.channel('attach', 0);
  const recut = tl.channel('recut', 0);
  const blank = tl.channel('blank', 0);
  const note = tl.channel('note', 0);
  const hum = tl.channel('hum', 0);
  const box = tl.channel('box', 0);
  const boxLbl = tl.channel('boxLbl', 0);
  const run = tl.channel('run', 0);
  const grade = tl.channel('grade', 0);
  const lamp = tl.channel('lamp', 0);
  const lift = tl.channel('lift', 0);
  const side = tl.channel('side', 0);
  const passLbl = tl.channel('passLbl', 0);
  const second = tl.channel('second', 0);
  const fail = tl.channel('fail', 0);
  const wrench = tl.channel('wrench', 0);
  const drop = tl.channel('drop', 0);
  const threads = tl.channel('threads', 0);
  const threadsF = tl.channel('threadsF', 0);
  const orphan = tl.channel('orphan', 0);
  const rule = tl.channel('rule', 0);
  const again = tl.channel('again', 0);
  const newSeed = tl.channel('newSeed', 0);
  const order = tl.channel('order', 0);
  const firstLbl = tl.channel('firstLbl', 0);
  const scriptFirst = tl.channel('scriptFirst', 0);
  const cam = tl.channel('cam', CAMERA_HOME);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(theta, W * D, { at: 0, dur: D, ease: ease.linear });

  // 0 — a job that works: the seed, ten lines
  tl.tween(works, 1, { at: voice.on(0, 'a') - 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(seed, 1, { at: voice.on(0, 'seed') - 0.15, dur: 1.0, ease: ease.draw });
  tl.tween(seedLbl, 1, { at: voice.on(0, 'seed') - 0.15, dur: 0.5, ease: ease.pop });
  tl.tween(ten, 1, { at: voice.on(0, 'ten') - 0.05, dur: 0.5, ease: ease.enter });

  // 1 — step one: the script grows; the other three stop and fall out of mesh
  const tHold = voice.on(1, 'longer');
  const holdUntil = [voice.on(4, 'exists'), 0, voice.after(3, 'rewritten') + 0.6, voice.after(2, 'settings') + 0.1];
  const snapTo = (i: number) => {
    const held = W * (holdUntil[i] - tHold);
    return Math.round(held / PITCH) * PITCH;
  };
  tl.tween(seed, 0, { at: voice.at(1) - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(works, 0, { at: voice.at(1) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(seedLbl, 0, { at: voice.at(1) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ten, 0, { at: voice.at(1) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(nums, [0, 1, 0, 0], { at: voice.on(1, 'Step') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(orderLbl, 1, { at: voice.on(1, 'Step') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(orderLbl, 0, { at: voice.on(1, 'Read') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(off, [1, 0, 1, 1], { at: tHold, dur: 0.8, ease: ease.move });
  tl.tween(dim, [1, 0, 1, 1], { at: tHold, dur: 0.8, ease: ease.move });
  tl.tween(rows, 13, { at: tHold, dur: 1.0, ease: ease.move });
  tl.tween(chunks, 1, { at: voice.on(1, 'Read') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(rows, 19, { at: voice.on(1, 'Read') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(chunks, 2, { at: voice.on(1, 'run') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(rows, 25, { at: voice.on(1, 'run') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(chunks, 3, { at: voice.on(1, 'write') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(rows, 31, { at: voice.on(1, 'write') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(chunkLbl, 1, { at: voice.on(1, 'Read') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(chunkLbl, 0, { at: voice.at(2) - 0.3, dur: 0.6, ease: ease.enter });

  // 2 — step two: the folder gets files, tools, settings, and meshes again
  tl.tween(nums, [0, 1, 0, 1], { at: voice.on(2, 'two') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(dim, [1, 0, 1, 0], { at: voice.on(2, 'folder'), dur: 0.6, ease: ease.enter });
  tl.tween(attach, 1, { at: voice.on(2, 'files') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(attach, 2, { at: voice.on(2, 'tools') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(attach, 3, { at: voice.on(2, 'settings') - 0.1, dur: 0.5, ease: ease.pop });
  // 3 — step three: the verifier is re-cut test by test; fakes bounce off
  tl.tween(nums, [0, 1, 1, 1], { at: voice.on(3, 'three') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(dim, [1, 0, 0, 0], { at: voice.on(3, 'verifier'), dur: 0.6, ease: ease.enter });
  tl.tween(recut, 1, { at: voice.on(3, 'rewritten') - 0.05, dur: holdUntil[2] - voice.on(3, 'rewritten') - 0.3, ease: ease.linear });
  // a finished script's output is held to the teeth, and the tests it satisfies light; then it is taken away
  tl.tween(report, 1, { at: voice.on(3, 'grade') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(match, 1, { at: voice.on(3, 'grade') + 0.55, dur: 0.8, ease: ease.linear });
  tl.tween(report, 2, { at: voice.on(3, 'It') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(match, 0, { at: voice.on(3, 'It') - 0.1, dur: 0.4, ease: ease.enter });
  // fakes bounce off teeth that stay dark
  tl.tween(blank, 1, { at: voice.on(3, 'placeholders') - 0.35, dur: 1.4, ease: ease.linear });
  tl.tween(note, 1, { at: voice.on(3, 'typed') - 0.4, dur: 1.4, ease: ease.linear });
  // 4 — last: the instruction is traced from the other three and snaps in; the whole machine hums
  tl.tween(nums, [1, 1, 1, 1], { at: voice.on(4, 'Last') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(drawnI, 0, { at: voice.on(4, 'Last'), dur: 0.5, ease: ease.enter });
  tl.tween(dim, [0, 0, 0, 0], { at: voice.on(4, 'instruction'), dur: 0.6, ease: ease.enter });
  tl.tween(drawnI, 1, { at: voice.on(4, 'rewritten'), dur: holdUntil[0] - voice.on(4, 'rewritten') - 0.3, ease: ease.draw });

  // held gears stand still while the turn goes on (their lag grows with it); each snaps back into mesh in build order
  {
    const L = (t: number) => W * (t - tHold);
    const [tI, , tV, tF] = holdUntil;
    tl.tween(lag, [L(tF), 0, L(tF), L(tF)], { at: tHold, dur: tF - tHold, ease: ease.linear });
    tl.tween(lag, [L(tF + 0.35), 0, L(tF + 0.35), snapTo(3)], { at: tF, dur: 0.35, ease: ease.move });
    tl.tween(off, [1, 0, 1, 0], { at: tF - 0.1, dur: 0.5, ease: ease.pop });
    tl.tween(lag, [L(tV), 0, L(tV), snapTo(3)], { at: tF + 0.35, dur: tV - tF - 0.35, ease: ease.linear });
    tl.tween(lag, [L(tV + 0.35), 0, snapTo(2), snapTo(3)], { at: tV, dur: 0.35, ease: ease.move });
    tl.tween(off, [1, 0, 0, 0], { at: tV - 0.1, dur: 0.5, ease: ease.pop });
    tl.tween(lag, [L(tI), 0, snapTo(2), snapTo(3)], { at: tV + 0.35, dur: tI - tV - 0.35, ease: ease.linear });
    tl.tween(lag, [snapTo(0), 0, snapTo(2), snapTo(3)], { at: tI, dur: 0.35, ease: ease.move });
    tl.tween(off, [0, 0, 0, 0], { at: tI - 0.1, dur: 0.5, ease: ease.pop });
  }
  tl.tween(hum, 1, { at: voice.on(4, 'exists') - 0.05, dur: 0.6, ease: ease.enter });

  // 5 — the sandbox lowers over the whole machine and runs it
  const t5 = voice.at(5);
  tl.tween(hum, 0, { at: t5, dur: 0.6, ease: ease.enter });
  tl.tween(ring, BOXED, { at: t5 - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(box, 1, { at: voice.on(5, 'fresh') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(boxLbl, 1, { at: voice.on(5, 'sandbox'), dur: 0.5, ease: ease.enter });
  tl.tween(run, 1, { at: voice.on(5, 'runs') - 0.05, dur: voice.on(5, 'grades') - voice.on(5, 'runs'), ease: ease.linear });
  tl.tween(rows, 37, { at: voice.on(5, 'runs') - 0.05, dur: voice.on(5, 'grades') - voice.on(5, 'runs'), ease: ease.linear });
  tl.tween(grade, 1, { at: voice.on(5, 'grades') - 0.05, dur: 0.9, ease: ease.linear });

  // 6 — pass: green lamp, lifted out. A second one fails, gets two repairs, is thrown away.
  tl.tween(lamp, 1, { at: voice.on(6, 'passes') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(boxLbl, 0, { at: voice.on(6, 'passes'), dur: 0.5, ease: ease.enter });
  tl.tween(passLbl, 1, { at: voice.on(6, 'passes'), dur: 0.5, ease: ease.pop });
  tl.tween(lift, 1, { at: voice.on(6, 'solvable'), dur: 1.1, ease: ease.move });
  tl.tween(ring, SIDE, { at: voice.on(6, 'solvable'), dur: 1.1, ease: ease.move });
  tl.tween(side, 1, { at: voice.on(6, 'solvable'), dur: 0.6, ease: ease.enter });
  tl.tween(side, 0, { at: voice.at(7) - 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(second, 1, { at: voice.on(6, 'If#2') - 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(fail, 1, { at: voice.on(6, 'fails'), dur: 0.3, ease: ease.enter });
  tl.tween(wrench, 1, { at: voice.on(6, 'up') - 0.1, dur: 0.55, ease: ease.move });
  tl.tween(wrench, 2, { at: voice.on(6, 'tries') - 0.1, dur: 0.55, ease: ease.move });
  // still failing: the machine tips out of its cube into a bin and is gone; the empty cube stays to the line's end
  tl.tween(bin, 1, { at: voice.on(6, 'Still') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(drop, 1, { at: voice.on(6, 'thrown') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(second, 0, { at: voice.end(6) + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(bin, 0, { at: voice.end(6) + 0.2, dur: 0.6, ease: ease.enter });

  // 7 — no hidden requirements: every test threads back to the instruction or the folder
  const t7 = voice.at(7);
  tl.tween(passLbl, 0, { at: t7 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(lamp, 0, { at: t7 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(ring, HOME, { at: t7 - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(rule, 1, { at: voice.on(7, 'requirement') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(threads, 1, { at: voice.on(7, 'instruction') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(threadsF, 1, { at: voice.on(7, 'folder') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(orphan, 1, { at: voice.after(7, 'folder') + 0.1, dur: 1.0, ease: ease.linear });

  // 8 — what passes is the next seed; the whole process runs again
  const t8 = voice.at(8);
  tl.tween(threads, 0, { at: t8 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(threadsF, 0, { at: t8 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(rule, 0, { at: t8 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(seed, 1, { at: voice.on(8, 'seeds') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(newSeed, 1, { at: voice.on(8, 'seeds') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(again, 1, { at: voice.on(8, 'runs') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(rows, 43, { at: voice.on(8, 'runs') - 0.1, dur: 1.4, ease: ease.move });

  // 9 — notice the order: instruction first is what the paper tests; script first is its method
  const t9 = voice.at(9);
  tl.tween(newSeed, 0, { at: t9 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(seed, 0, { at: t9 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(orderLbl, 1, { at: voice.on(9, 'Notice') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(order, 1, { at: voice.on(9, 'instruction') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(firstLbl, 1, { at: voice.on(9, 'instruction') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(order, 0, { at: voice.on(9, 'opposite') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(firstLbl, 0, { at: voice.on(9, 'opposite') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(scriptFirst, 1, { at: voice.on(9, 'opposite'), dur: 0.7, ease: ease.enter });

  return { tl, life, theta, ring, lag, off, dim, drawnI, rows, seed, works, seedLbl, orderLbl, report, match, bin, ten, chunks, chunkLbl, nums, attach, recut, blank, note, hum, box, boxLbl, run, grade, lamp, lift, side, passLbl, second, fail, wrench, drop, threads, threadsF, orphan, rule, again, newSeed, order, firstLbl, scriptFirst, cam };
}
const scene = buildScene();

const CHUNK_NAMES = ['read settings', 'run them all', 'write a report'];
const SECOND: Ring = { cx: 790, cy: 350, r: 46 };

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const theta = s.get(scene.theta);
  const ring = s.get(scene.ring);
  const lag = s.get(scene.lag);
  const off = s.get(scene.off);
  const dim = s.get(scene.dim);
  const drawnI = s.get(scene.drawnI);
  const rows = s.get(scene.rows);
  const seed = s.get(scene.seed);
  const chunks = s.get(scene.chunks);
  const chunkLbl = s.get(scene.chunkLbl);
  const nums = s.get(scene.nums);
  const attach = s.get(scene.attach);
  const recut = s.get(scene.recut);
  const blank = s.get(scene.blank);
  const note = s.get(scene.note);
  const hum = s.get(scene.hum);
  const box = s.get(scene.box);
  const run = s.get(scene.run);
  const grade = s.get(scene.grade);
  const lamp = s.get(scene.lamp);
  const lift = s.get(scene.lift);
  const second = s.get(scene.second);
  const fail = s.get(scene.fail);
  const wrench = s.get(scene.wrench);
  const drop = s.get(scene.drop);
  const threads = s.get(scene.threads);
  const threadsF = s.get(scene.threadsF);
  const orphan = s.get(scene.orphan);
  const again = s.get(scene.again);
  const order = s.get(scene.order);
  const sideA = s.get(scene.side);

  const k = ring.r / 94;
  const base = ringCentres(ring);
  const centres = base.map(([x, y], i) => [x + AWAY[i][0] * 16 * off[i], y + AWAY[i][1] * 16 * off[i]] as [number, number]);
  const angles = KINDS.map((_, i) => ringAngle(i, theta - lag[i] - (i === 1 ? 0 : 0)));
  const pitch = 8 * k;
  const tapeX = centres[1][0] + ring.r + 6 * k;
  const tapeBase = centres[1][1] - 4 * k;
  const tapeW = 96 * k;
  const tapeTop = tapeBase - (rows * pitch + 10);

  // verifier tests: dark once re-cut; lit one by one by a real report held to them; flash while grading; one goes
  // red when it has no thread. Fakes held to them light nothing.
  const match = s.get(scene.match);
  const tests = Array.from({ length: TEETH }, (_, t) => {
    let v = match * TEETH > t + 0.3 || grade >= 1 ? 1 : 0;
    if (grade > 0 && grade < 1) v = Math.abs(grade * TEETH - t) < 1.5 || grade * TEETH > t ? 1 : 0;
    if (t === 9 && threadsF > 0.5) v = orphan < 0.6 ? -1 : 0;
    return v;
  });
  const flash = recut > 0 && recut < 1 ? 0.25 : 0;

  // step numbers: script 1, folder 2, verifier 3, instruction 4; in the ghost order the instruction is first
  const lit = (i: number) => 1 - 0.55 * dim[i];

  // tag positions
  const tags = [
    { x: centres[0][0] - ring.r - 24, y: centres[0][1], side: 'left' as const, t: 'instruction', c: BLUE, n: '4' },
    { x: centres[1][0] - 50, y: centres[1][1] - ring.r - 42, side: 'right' as const, t: 'script', c: AMBER, n: '1' },
    { x: centres[2][0] + ring.r + 24, y: centres[2][1], side: 'right' as const, t: 'verifier', c: VIOLET, n: '3' },
    { x: centres[3][0] - ring.r - 24, y: centres[3][1], side: 'left' as const, t: 'folder', c: GREEN, n: '2' },
  ];

  // the second candidate, which fails
  const sCentres = ringCentres(SECOND);
  const wrenchY = (() => {
    if (wrench <= 0) return -1;
    const u = wrench % 1 || (wrench >= 1 ? 1 : 0);
    return bump(wrench >= 2 ? 1 : u);
  })();

  const mid = [0, 1, 2, 3].map((i) => meshPoint(ring, i));
  const vC = centres[2];

  return (
    <>
      <Camera {...s.get(scene.cam)}>
        <GearDefs id={ID} />
        <StageLight id={ID} x={ring.cx + 80} y={ring.cy} />
        <ellipse cx={ring.cx + 30} cy={ring.cy + 2.35 * ring.r} rx={2.8 * ring.r} ry={0.22 * ring.r} fill="#000" opacity={0.35} />

        {/* the seed outline */}
        {seed > 0.01 && (
          <g>
            <path d={seedPath(ring, 10 + 6 * Math.sin(life * 2))} fill={PASS} fillOpacity={0.04 * seed} stroke={PASS} strokeOpacity={0.7} strokeWidth={3} pathLength={1} strokeDasharray={`${seed} 1`} />
          </g>
        )}

        {/* the tape, with its new chunks bracketed */}
        <Tape id={ID} x={tapeX} base={tapeBase} rows={rows} pitch={pitch} width={tapeW} clipTop={-60} />
        {run > 0 && run < 1 && <rect x={tapeX - 4} y={lerp(tapeBase - 14, Math.max(tapeTop, 60), (run * 3) % 1)} width={tapeW + 8} height={8} rx={3} fill="#fff2d8" opacity={0.55} />}
        {chunks > 0.01 &&
          [0, 1, 2].map((c) => {
            const u = clamp(chunks - c);
            if (u <= 0) return null;
            const r0 = 10 + 3 + c * 6;
            const y0 = tapeTop + 5 + r0 * pitch;
            const y1 = y0 + 6 * pitch;
            return (
              <g key={c} opacity={u}>
                <rect x={tapeX - 3} y={y0} width={tapeW + 6} height={y1 - y0} rx={3} fill={AMBER} opacity={0.14 + 0.2 * bump(u)} stroke={AMBER} strokeWidth={2} strokeOpacity={0.8} />
                <path d={`M${tapeX + tapeW + 10},${y0 + 3}h8v${y1 - y0 - 6}h-8`} stroke={AMBER} strokeWidth={2.5} fill="none" opacity={chunkLbl} />
                <Label x={tapeX + tapeW + 30} y={(y0 + y1) / 2} text={CHUNK_NAMES[c]} size={26} color={TXT} anchor="start" opacity={chunkLbl} weight={600} />
              </g>
            );
          })}

        {/* hum */}
        {hum > 0.01 && mid.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={20 + 6 * Math.sin(life * 6 + i)} fill="#fff2d8" opacity={hum * 0.18} />)}

        {/* the four gears */}
        {KINDS.map((kind, i) => (
          <Gear
            key={kind}
            id={ID}
            kind={kind}
            x={centres[i][0]}
            y={centres[i][1] - (i === 1 ? 0 : 0)}
            r={ring.r}
            angle={angles[i]}
            lit={lit(i) + (i === 2 ? flash : 0) + (again > 0 ? 0.3 * bump(clamp(again * 4 - [3, 0, 2, 1][i])) : 0)}
            drawn={i === 0 ? drawnI : 1}
            tests={i === 2 ? tests : undefined}
          />
        ))}

        {/* threads from each test to where the agent could learn it */}
        {threads + threadsF > 0.01 &&
          THREAD.map((dest, t) => {
            if (dest < 0) return null;
            const p = dest === 0 ? threads : threadsF;
            if (p <= 0.01) return null;
            const a = angles[2] + (t * 2 * Math.PI) / TEETH;
            const x0 = vC[0] + 0.92 * ring.r * Math.cos(a);
            const y0 = vC[1] + 0.92 * ring.r * Math.sin(a);
            const [x1, y1] = centres[dest === 0 ? 0 : 3];
            const xe = lerp(x0, x1, p);
            const ye = lerp(y0, y1, p);
            return <path key={t} d={`M${x0},${y0} Q${(x0 + x1) / 2 + 20},${(y0 + y1) / 2 - 20} ${xe},${ye}`} stroke={dest === 0 ? BLUE : GREEN} strokeWidth={3.5} strokeOpacity={0.95} fill="none" strokeLinecap="round" />;
          })}

        {/* the folder's new parts, on its face */}
        {attach > 0.01 &&
          [0, 1, 2].map((j) => {
            const u = clamp(attach - j);
            if (u <= 0) return null;
            const a = (-150 + j * 62) * (Math.PI / 180) + Math.PI;
            const x = centres[3][0] + 0.6 * ring.r * Math.cos(a);
            const y = centres[3][1] + 0.6 * ring.r * Math.sin(a);
            const sc2 = (0.55 + 0.45 * u) * k * 1.35;
            return (
              <g key={j} opacity={clamp(u * 2)}>
                <circle cx={x} cy={y} r={27 * k * (0.55 + 0.45 * u)} fill="#0f1a14" stroke={GREEN} strokeWidth={2.5} />
                {j === 0 && <FileCard x={x} y={y} s={0.55 * sc2} color={TXT} />}
                {j === 1 && <Wrench x={x} y={y} s={0.5 * sc2} color={TXT} rot={40} />}
                {j === 2 && <Dial x={x} y={y} s={0.75 * sc2} color={TXT} needle={0.7} />}
              </g>
            );
          })}

        {/* the test nobody could know about glows red and is filed off */}
        {threadsF > 0.5 && orphan < 1 &&
          (() => {
            const a = angles[2] + (9 * 2 * Math.PI) / TEETH;
            const x = vC[0] + 0.92 * ring.r * Math.cos(a);
            const y = vC[1] + 0.92 * ring.r * Math.sin(a);
            const spark = clamp((orphan - 0.55) * 3);
            return (
              <g>
                <circle cx={x} cy={y} r={16 + 6 * Math.sin(life * 9)} fill="none" stroke={RED} strokeWidth={3} opacity={(1 - spark) * 0.9} />
                {spark > 0 &&
                  [0, 1, 2, 3, 4].map((j) => {
                    const b = a + (j - 2) * 0.5;
                    return <path key={j} d={`M${x + 10 * spark * Math.cos(b)},${y + 10 * spark * Math.sin(b)} l${16 * Math.cos(b)},${16 * Math.sin(b)}`} stroke={RED} strokeWidth={3} strokeLinecap="round" opacity={1 - spark} />;
                  })}
              </g>
            );
          })()}

        {/* names, with build-order numbers */}
        {tags.map((g, i) => {
          let num = g.n;
          let numA = nums[i];
          if (order > 0.01) {
            // ghost order: instruction takes the 1, the others step back
            if (i === 0) num = order > 0.5 ? '1' : '4';
            else if (i === 1) num = order > 0.5 ? '?' : '1';
            numA = nums[i] * (i <= 1 ? 1 - bump(order) * 0.0 : 1 - order);
          }
          return <NameTag key={i} x={g.x} y={g.y} side={g.side} text={g.t} color={g.c} num={num} numA={numA} opacity={1 - Math.max(sideA, i === 0 || i === 3 ? box * (1 - lift) : 0)} />;
        })}

        {/* what the numbers on the badges are */}
        <Label x={tags[1].x - 2} y={tags[1].y - 40} text="order built" size={24} color={DIM} anchor="start" opacity={s.get(scene.orderLbl) * (1 - box * (1 - lift)) * (1 - sideA)} weight={600} />

        {/* 0 — ten lines */}
        <Label x={tapeX + tapeW + 24} y={tapeTop + 30} text="10 lines" size={34} color={AMBER} anchor="start" opacity={s.get(scene.ten)} weight={700} />

        {/* 3 — the re-cut: a spark runs round the verifier tooth by tooth */}
        {recut > 0 && recut < 1 &&
          (() => {
            const a = angles[2] + recut * 2 * Math.PI;
            const x = vC[0] + 1.02 * ring.r * Math.cos(a);
            const y = vC[1] + 1.02 * ring.r * Math.sin(a);
            return (
              <g>
                <circle cx={x} cy={y} r={18} fill={VIOLET} opacity={0.35} />
                <circle cx={x} cy={y} r={6} fill="#fbf6ff" />
              </g>
            );
          })()}

        {/* 3 — what is held to the verifier's teeth, below and to its right: first a real report, which lights the
            tests; then a blank page and a typed-in answer, which bounce off teeth that stay dark */}
        {(() => {
          const ca = 0.95;
          const cpx = vC[0] + 1.12 * ring.r * Math.cos(ca);
          const cpy = vC[1] + 1.12 * ring.r * Math.sin(ca);
          const rep = s.get(scene.report);
          const items: ReactNode[] = [];
          if (rep > 0.01 && rep < 2) {
            const hx = cpx + 40;
            const hy = cpy + 34;
            const x = rep <= 1 ? lerp(tapeX + tapeW + 120, hx, rep) : lerp(hx, hx + 160, rep - 1);
            const y = rep <= 1 ? lerp(tapeBase - 40, hy, rep) : lerp(hy, hy + 30, rep - 1);
            items.push(
              <g key="rep" opacity={rep <= 1 ? clamp(rep * 3) : 2 - rep}>
                <FileCard x={x} y={y} s={1.25} color="#e6edf6" lines={3} rot={-8} />
                {match > 0.6 && (
                  <g transform={`translate(${x + 24},${y + 30}) scale(${clamp((match - 0.6) * 4)})`}>
                    <circle r={15} fill={PASS} />
                    <path d={CHECK} transform="scale(0.6)" stroke="#06261a" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
              </g>,
            );
          }
          [blank, note].forEach((p, j) => {
            if (p <= 0.01 || p >= 1) return;
            const hit = 0.45;
            const u = p < hit ? p / hit : (p - hit) / (1 - hit);
            const hw = j === 0 ? 42 : 96;
            const tx = cpx + hw * 0.9;
            const ty = cpy + 36;
            const x = p < hit ? lerp(1060, tx, u * u) : lerp(tx, tx + 190, u);
            const y = p < hit ? lerp(430, ty, u) : ty - 50 * Math.sin(u * Math.PI * 0.8) + u * 70;
            const rot = p < hit ? -6 : -6 + 50 * u;
            const op = p < hit ? clamp(u * 4) : 1 - u;
            items.push(
              <g key={j} opacity={op} transform={`translate(${x},${y}) rotate(${rot})`}>
                {j === 0 ? (
                  <g>
                    <rect x={-42} y={-54} width={84} height={108} rx={6} fill="#f4f6fb" stroke="#cfd6e4" strokeWidth={2} />
                    <Label x={0} y={0} text="blank" size={22} color="#5a6478" weight={700} />
                  </g>
                ) : (
                  <g>
                    <rect x={-96} y={-38} width={192} height={76} rx={4} fill="#ffe27a" />
                    <Label x={0} y={0} text="typed-in answer" size={22} color="#3b3000" weight={700} />
                  </g>
                )}
                {p > hit && (
                  <path d="M-16,-16 L16,16 M16,-16 L-16,16" stroke={RED} strokeWidth={7} strokeLinecap="round" opacity={clamp(u * 5)} transform={`translate(${hw + 30},0)`} />
                )}
              </g>,
            );
          });
          return items;
        })()}

        {/* 5 — the glass sandbox */}
        {box > 0.01 && (
          <g transform={`translate(0,${-560 * (1 - box) - 560 * lift})`} opacity={clamp(box * 3) * (1 - clamp(lift * 1.4 - 0.4))}>
            <Sandbox id={ID} cx={556} cy={296} w={500} h={448} lamp={lamp} lampColor={PASS} />
          </g>
        )}

        {/* 6 — the second candidate, in its own box, failing; at "thrown away" it tips out into a bin and is gone,
            and the empty box stays until the line ends */}
        {second > 0.01 &&
          (() => {
            const binA = s.get(scene.bin);
            const BIN = { x: SECOND.cx + 16, top: 492, w: 150, h: 70 };
            // tip over the box's right lip, then fall into the bin
            const tip = clamp(drop / 0.35);
            const fall = clamp((drop - 0.25) / 0.75);
            const mx = lerp(SECOND.cx, BIN.x, fall) + 30 * Math.sin(tip * Math.PI * 0.5) * (1 - fall);
            const my = SECOND.cy - 20 * Math.sin(tip * Math.PI) + (BIN.top + 34 - SECOND.cy) * fall * fall;
            const rot = 70 * tip + 40 * fall;
            const ms = lerp(1, 0.6, fall);
            const gone = drop >= 0.98;
            return (
              <g opacity={second}>
                {/* the bin's back */}
                {binA > 0.01 && (
                  <g opacity={binA}>
                    <path d={`M${BIN.x - BIN.w / 2 - 8},${BIN.top} h${BIN.w + 16}`} stroke="#8a94a6" strokeWidth={5} strokeLinecap="round" />
                  </g>
                )}
                {!gone && (
                  <g transform={`translate(${mx},${my}) rotate(${rot}) scale(${ms}) translate(${-SECOND.cx},${-SECOND.cy})`}>
                    <Tape id={ID} x={SECOND.cx + 2 * SECOND.r + 4} base={SECOND.cy - SECOND.r} rows={22} pitch={4} width={46} lit={0.6} />
                    {KINDS.map((kd, i) => (
                      <Gear key={kd} id={ID} kind={kd} x={sCentres[i][0]} y={sCentres[i][1]} r={SECOND.r} angle={ringAngle(i, theta * 0.5)} lit={0.8} rough={1} glow={0} tint={RED} tintAmt={fail * 0.35} />
                    ))}
                  </g>
                )}
                {/* the bin's front hides what has fallen in */}
                {binA > 0.01 && (
                  <g opacity={binA}>
                    <path d={`M${BIN.x - BIN.w / 2},${BIN.top} L${BIN.x - BIN.w / 2 + 14},${BIN.top + BIN.h} H${BIN.x + BIN.w / 2 - 14} L${BIN.x + BIN.w / 2},${BIN.top} Z`} fill="#1a1f2b" stroke="#8a94a6" strokeWidth={3} strokeLinejoin="round" />
                    {[0, 1, 2].map((j) => (
                      <path key={j} d={`M${BIN.x - 34 + j * 34},${BIN.top + 14} v${BIN.h - 28}`} stroke="#8a94a6" strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
                    ))}
                  </g>
                )}
                {/* the box is lifted a little so the machine can tip out beneath it */}
                <Sandbox id={`${ID}-b`} cx={SECOND.cx + 16} cy={SECOND.cy - 18 - 70 * smooth(tip)} w={260} h={250} lamp={fail} lampColor={RED} />
                {wrenchY >= 0 && wrench < 1.999 && (
                  <g opacity={clamp(wrench * 4) * clamp((2 - wrench) * 4)} transform={`translate(${SECOND.cx - 40},${SECOND.cy - 250 + 110 * wrenchY}) rotate(${-30 + 30 * wrenchY})`}>
                    <Wrench x={0} y={0} s={1.3} color={TXT} />
                  </g>
                )}
              </g>
            );
          })()}
      </Camera>

      {/* screen-space words */}
      <Label x={1000} y={300} text="seed" size={64} color={PASS} opacity={s.get(scene.seedLbl)} weight={700} />
      <Label x={1000} y={372} text="a job that already works" size={30} color={TXT} opacity={s.get(scene.works)} weight={600} />
      <Label x={1040} y={250} text="fresh sandbox" size={36} color={GLASS} opacity={s.get(scene.boxLbl)} weight={700} />
      <Label x={1040} y={298} text="a clean copy of the computer" size={26} color={DIM} opacity={s.get(scene.boxLbl)} weight={500} />
      {/* pass */}
      {s.get(scene.passLbl) > 0.01 && (
        <g opacity={s.get(scene.passLbl)}>
          <g transform={`translate(${ring.cx - ring.r},${ring.cy + 2.75 * ring.r})`}>
            <circle r={26} fill={PASS} />
            <path d={CHECK} stroke="#06261a" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <Label x={ring.cx - ring.r + 40} y={ring.cy + 2.75 * ring.r} text="pass" size={36} color={PASS} anchor="start" weight={700} />
        </g>
      )}
      {second > 0.01 && (
        <g opacity={second}>
          <Label x={1000} y={250} text="fails" size={32} color={RED} anchor="start" opacity={fail} weight={700} />
          <Label x={1000} y={296} text="up to 2 repair tries" size={26} color={TXT} anchor="start" opacity={clamp(wrench * 3)} weight={600} />
          <Label x={1000} y={344} text="thrown away" size={32} color={RED} anchor="start" opacity={clamp(drop * 4)} weight={700} />
        </g>
      )}
      <Label x={1010} y={300} text="no hidden" size={44} color={TXT} opacity={s.get(scene.rule)} weight={700} />
      <Label x={1010} y={354} text="requirements" size={44} color={TXT} opacity={s.get(scene.rule)} weight={700} />
      <Label x={1000} y={300} text="pass → new seed" size={44} color={PASS} opacity={s.get(scene.newSeed)} weight={700} />
      <Label x={1000} y={354} text="and round again" size={28} color={DIM} opacity={s.get(scene.newSeed) * clamp(again * 3)} weight={500} />
      <Label x={1010} y={300} text="instruction first" size={40} color={BLUE} opacity={s.get(scene.firstLbl)} weight={700} />
      <Label x={1010} y={350} text="what the paper tests" size={26} color={DIM} opacity={s.get(scene.firstLbl)} weight={500} />
      <Label x={1010} y={300} text="script first" size={64} color={AMBER} opacity={s.get(scene.scriptFirst)} weight={800} />
      <Label x={1010} y={366} text="the paper's method" size={28} color={DIM} opacity={s.get(scene.scriptFirst)} weight={500} />
    </>
  );
}
export const vizScene = () => scene;

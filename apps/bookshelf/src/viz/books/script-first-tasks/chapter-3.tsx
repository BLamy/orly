// Script First, chapter 3: why the script comes first. The machine beside four glass pass-rate tubes (instruction
// first or script first, seeded from originals or from passed jobs); a plan that can be rejected; one real job followed
// to round fifteen, its script's tape pulled from 10 lines to 347; and, for all jobs, how much script and instruction grew.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  BLUE,
  DIM,
  Dial,
  FONT,
  FileCard,
  GREEN,
  Gear,
  GearDefs,
  KINDS,
  Label,
  NameTag,
  PASS,
  RED,
  StageLight,
  TEETH,
  TXT,
  Tape,
  VIOLET,
  Wrench,
  clamp,
  lerp,
  mix,
  ringAngle,
  ringCentres,
} from './cast';
import type { Ring } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'script-first-tasks-3';
const W = 0.42;

const SMALL: Ring = { cx: 300, cy: 262, r: 62 };
const HOME: Ring = { cx: 470, cy: 316, r: 94 };
const LOW: Ring = { cx: 300, cy: 430, r: 58 };
/** the last line: the one job's tower, small, at the left */
const END: Ring = { cx: 190, cy: 470, r: 44 };
/** the line pitch that makes 347 lines reach up to `top` */
const towerPitch = (r: Ring, top: number) => (r.cy - r.r - 4 - 10 - top) / 347;
const TOWER_PITCH = towerPitch(LOW, 96);
const END_PITCH = towerPitch(END, 150);

const TUBE = { bottom: 430, h: 260, w: 58 };
const TUBES = [
  { x: 680, v: 41.8, c: BLUE, seed: 'originals', say: 'about 2 in 5' },
  { x: 820, v: 55.0, c: BLUE, seed: 'passed', say: '' },
  { x: 1000, v: 65.9, c: AMBER, seed: 'originals', say: 'about 2 in 3' },
  { x: 1160, v: 74.1, c: AMBER, seed: 'passed', say: 'about 3 in 4' },
];
const lvl = (v: number) => TUBE.bottom - (v / 100) * TUBE.h;

/** all jobs, round 1 to round 15, median growth: two bars on one baseline, each on its own axis, to scale from zero.
 *  The script (amber) stands on a lines axis at the left that shares the one job's tower's scale (END_PITCH px a line),
 *  so a level line can run from 347 to 374. The instruction (pale blue) stands on a words axis at the right, scaled so
 *  that both bars start level in round 1: what the eye compares is how far each grew, not lines against words. */
const END_BASE = END.cy - END.r - 4 * (END.r / 94) - 5;
const BARS = { base: END_BASE, unit: END_PITCH, w: 84, sx: 760, ix: 940, s0: 67, s1: 374, i0: 85, i1: 122 };
const WORD_UNIT = (END_PITCH * BARS.s0) / BARS.i0;
const AX_L = BARS.sx - BARS.w / 2 - 60;
const AX_R = BARS.ix + BARS.w / 2 + 80;
const AX_L_MAX = 400; // lines
const AX_R_MAX = 150; // words

const REASONS = ['only looks', 'unrelated checks', 'only in hidden tests'];
/** the plan sheet, and the reasons beside it */
const PLAN = { x: 830, y: 250 };
const R15 = ['settings', 'data', 'counts'];
const R5_STEPS = ['run a checker', 'read what failed', 'fix the file'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const theta = tl.channel('theta', 0);
  const ring = tl.channel<Ring>('ring', SMALL);
  const tags = tl.channel('tags', 1);
  const first = tl.channel('first', 0); // 0: script holds the 1, 1: instruction does
  const title = tl.channel('title', 0);
  const groups = tl.channel<number[]>('groups', [0, 0]);
  const seeds = tl.channel<number[]>('seeds', [0, 0]);
  const tubes = tl.channel('tubes', 0);
  const fill = tl.channel<number[]>('fill', [0, 0, 0, 0]);
  const says = tl.channel<number[]>('says', [0, 0, 0]);
  const cam = tl.channel('cam', CAMERA_HOME);
  const promise = tl.channel('promise', 0);
  const bent = tl.channel('bent', 0);
  const proof = tl.channel('proof', 0);
  const promiseLbl = tl.channel('promiseLbl', 0);
  const proofLbl = tl.channel('proofLbl', 0);
  const title2 = tl.channel('title2', 0);
  const pilot = tl.channel('pilot', 0);
  const loop = tl.channel('loop', 0);
  const plus = tl.channel('plus', 0);
  const plan = tl.channel('plan', 0);
  const stamp = tl.channel('stamp', 0);
  const reasons = tl.channel('reasons', 0);
  const reason3 = tl.channel('reason3', 0);
  const jobLbl = tl.channel('jobLbl', 0);
  const level = tl.channel('level', 0);
  const rows = tl.channel('rows', 14);
  const pitch = tl.channel('pitch', 5.2);
  const round = tl.channel('round', 0);
  const r5 = tl.channel('r5', 0); // 1 row, 2 "may be invalid", 3 run a checker, 4 read what failed, 5 fix the file
  const r15 = tl.channel('r15', 0); // 1 rows, 2 settings ≠ data, 3 counts on the scales
  const fixed = tl.channel('fixed', 0); // 0–2: settings and data get their boxes, 3: counts does
  const newWork = tl.channel('newWork', 0);
  const reports = tl.channel('reports', 0);
  const tests = tl.channel('tests', 0);
  const lines = tl.channel('lines', 0);
  const goal = tl.channel('goal', 0);
  const shrink = tl.channel('shrink', 0);
  const header = tl.channel('header', 0);
  const barS = tl.channel('barS', 0);
  const barI = tl.channel('barI', 0);
  const ask = tl.channel('ask', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(theta, W * D, { at: 0, dur: D, ease: ease.linear });

  // 0 — two choices: which part first, and where the seeds come from. The tubes and their names are drawn here, once,
  // and stay untouched until the plan in line 5.
  tl.tween(title, 1, { at: voice.on(0, 'two') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tubes, 1, { at: voice.on(0, 'two') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(first, 1, { at: voice.on(0, 'instruction'), dur: 0.5, ease: ease.move });
  tl.tween(groups, [1, 0], { at: voice.on(0, 'instruction') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(first, 0, { at: voice.on(0, 'script'), dur: 0.5, ease: ease.move });
  tl.tween(groups, [1, 1], { at: voice.on(0, 'script') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(seeds, [1, 0], { at: voice.on(0, 'original') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(seeds, [1, 1], { at: voice.on(0, 'passed') - 0.1, dur: 0.5, ease: ease.enter });

  // 1 — promise vs proof, on the machine beside the tubes
  tl.tween(first, 1, { at: voice.on(1, 'Written'), dur: 0.5, ease: ease.move });
  tl.tween(promise, 1, { at: voice.on(1, 'instruction'), dur: 0.7, ease: ease.move });
  tl.tween(promiseLbl, 1, { at: voice.on(1, 'promise') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bent, 1, { at: voice.on(1, 'parts') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(first, 0, { at: voice.on(1, 'Written#2'), dur: 0.5, ease: ease.move });
  tl.tween(promiseLbl, 0, { at: voice.on(1, 'Written#2'), dur: 0.4, ease: ease.enter });
  tl.tween(proof, 1, { at: voice.on(1, 'Written#2') + 0.1, dur: voice.after(1, 'run') - voice.on(1, 'Written#2'), ease: ease.move });
  tl.tween(proofLbl, 1, { at: voice.on(1, 'already run') - 0.1, dur: 0.3, ease: ease.enter });

  // 2 — pass rate; in a small pilot, from the original seeds: about 2 in 5, about 2 in 3. Only the gauges move.
  const t2 = voice.at(2);
  tl.tween(proofLbl, 0, { at: t2 + 0.7, dur: 0.5, ease: ease.enter });
  tl.tween(tags, 0, { at: t2 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(title2, 1, { at: voice.on(2, 'Pass') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pilot, 1, { at: voice.on(2, 'small') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fill, [1, 0, 0, 0], { at: voice.on(2, 'about') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(says, [1, 0, 0], { at: voice.on(2, 'about') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fill, [1, 0, 1, 0], { at: voice.on(2, 'about#2') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(says, [1, 1, 0], { at: voice.on(2, 'about#2') - 0.05, dur: 0.5, ease: ease.enter });

  // 3 — feed the process its own output; the script-first rate rises further
  tl.tween(loop, 1, { at: voice.on(3, 'feeds') - 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(fill, [1, 1, 1, 0], { at: voice.on(3, 'passed') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fill, [1, 1, 1, 1], { at: voice.on(3, 'raised') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(plus, 1, { at: voice.on(3, 'raised') - 0.05, dur: 0.6, ease: ease.enter });

  // 4 — both together: about three in four, the tallest; a small pilot
  tl.tween(says, [1, 1, 1], { at: voice.on(4, 'about') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 — the model records a plan; it is rejected if it only changes the looks, adds unrelated checks, or puts
  // requirements only in hidden tests
  const t5 = voice.at(5);
  for (const ch of [tubes, title, title2, loop, plus, pilot]) tl.tween(ch, 0, { at: t5 - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(groups, [0, 0], { at: t5 - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(seeds, [0, 0], { at: t5 - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(says, [0, 0, 0], { at: t5 - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(ring, HOME, { at: t5 - 0.3, dur: 1.3, ease: ease.move });
  tl.tween(pitch, 8, { at: t5 - 0.3, dur: 1.3, ease: ease.move });
  tl.tween(tags, 1, { at: t5 + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(plan, 1, { at: voice.on(5, 'records') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(stamp, 1, { at: voice.on(5, 'rejected') - 0.05, dur: 0.35, ease: ease.pop });
  tl.tween(reasons, 1, { at: voice.on(5, 'only') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(reasons, 2, { at: voice.on(5, 'adds') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(reasons, 3, { at: voice.on(5, 'puts') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(reason3, 1, { at: voice.on(5, 'only in hidden tests') - 0.05, dur: 0.5, ease: ease.enter });

  // 6 — round 5: the settings file may be invalid; run a checker, read what failed, fix the file
  const t6 = voice.at(6);
  tl.tween(plan, 2, { at: t6 - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(reasons, 0, { at: t6 - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(reason3, 0, { at: t6 - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 26, { at: voice.on(6, 'comparison'), dur: 1.4, ease: ease.move });
  tl.tween(round, 1, { at: voice.on(6, 'round') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(r5, 1, { at: voice.on(6, 'settings') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(r5, 2, { at: voice.on(6, 'may') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(r5, 3, { at: voice.on(6, 'run') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(r5, 4, { at: voice.on(6, 'read') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(r5, 5, { at: voice.on(6, 'fix') - 0.05, dur: 0.4, ease: ease.enter });

  // 7 — round 15: inconsistent settings and data; what the job asks: fix them, reconcile the counts, redo every
  // report, pass the tests. Open boxes and an unlit lamp: nothing is shown done.
  tl.tween(round, 2, { at: voice.on(7, 'fifteen') - 0.15, dur: 0.5, ease: ease.move });
  tl.tween(rows, 46, { at: voice.on(7, 'round') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(r15, 1, { at: voice.on(7, 'hands') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(r15, 2, { at: voice.on(7, 'inconsistent') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fixed, 2, { at: voice.on(7, 'fix') - 0.05, dur: voice.after(7, 'them') - voice.on(7, 'fix') + 0.3, ease: ease.linear });
  tl.tween(r15, 3, { at: voice.on(7, 'reconcile') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fixed, 3, { at: voice.on(7, 'reconcile') + 0.1, dur: 0.5, ease: ease.linear });
  tl.tween(newWork, 1, { at: voice.on(7, 'reconcile') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(reports, 1, { at: voice.on(7, 'regenerate') - 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(tests, 1, { at: voice.on(7, 'pass') - 0.05, dur: 0.5, ease: ease.enter });

  // 8 — the script grew from 10 lines to 347, to scale; the goal stayed the same
  const t8 = voice.at(8);
  tl.tween(round, 3, { at: t8 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(newWork, 0, { at: t8 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(ring, LOW, { at: t8 - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(rows, 10, { at: t8 - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(pitch, TOWER_PITCH, { at: t8 - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(lines, 1, { at: voice.on(8, '10') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(rows, 347, { at: voice.on(8, 'to') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lines, 2, { at: voice.on(8, '347') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(jobLbl, 1, { at: voice.on(8, '347') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(goal, 1, { at: voice.on(8, 'goal') - 0.1, dur: 0.6, ease: ease.enter });

  // 9 — across all jobs: the script ×5.6, the instruction ×1.4; the one job's tower stays small at the left, apart
  const t9 = voice.at(9);
  tl.tween(goal, 0, { at: t9 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(tags, 0, { at: t9 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(shrink, 1, { at: t9 - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(ring, END, { at: t9 - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(pitch, END_PITCH, { at: t9 - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(header, 1, { at: voice.on(9, 'typical') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(barS, 1, { at: voice.on(9, 'five') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(barI, 1, { at: voice.on(9, 'under') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(level, 1, { at: voice.after(9, 'times') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(ask, 1, { at: voice.on(9, 'does longer') - 0.05, dur: 0.6, ease: ease.enter });

  return { tl, life, theta, ring, tags, first, title, groups, seeds, tubes, fill, says, cam, promise, bent, proof, promiseLbl, proofLbl, title2, pilot, loop, plus, plan, stamp, reasons, reason3, jobLbl, level, rows, pitch, round, r5, r15, fixed, newWork, reports, tests, lines, goal, shrink, header, barS, barI, ask };
}
const scene = buildScene();

/** a status disc: idle, or an amber question */
function StateDisc({ x, y, st, s = 1 }: { x: number; y: number; st: 'idle' | 'q'; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {st === 'idle' && <circle r={13} fill="none" stroke={DIM} strokeWidth={2.5} />}
      {st === 'q' && (
        <g>
          <circle r={15} fill={AMBER} />
          <text y={1.5} fontSize={22} fontWeight={900} textAnchor="middle" dominantBaseline="middle" fill="#2a1600" fontFamily={FONT}>
            ?
          </text>
        </g>
      )}
    </g>
  );
}

/** a task still to do: an open box */
function OpenBox({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <rect x={x - 11} y={y - 11} width={22} height={22} rx={4} fill="none" stroke={TXT} strokeWidth={2.5} opacity={opacity} />;
}

/** a test lamp, outlined and unlit */
function TestLamp({ x, y }: { x: number; y: number }) {
  return (
    <g fill="none" stroke={TXT} strokeWidth={2.5} strokeLinejoin="round">
      <circle cx={x} cy={y - 3} r={11} />
      <path d={`M${x - 6},${y + 9} h12 v5 h-12 Z`} />
    </g>
  );
}

/** one step the job asks for */
function AskRow({ x, y, text, opacity }: { x: number; y: number; text: string; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${(1 - opacity) * 16},0)`}>
      <OpenBox x={x} y={y} />
      <Label x={x + 26} y={y} text={text} size={26} color={TXT} anchor="start" weight={600} />
    </g>
  );
}

function Cross({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={14} fill={RED} />
      <path d="M-5.5,-5.5 L5.5,5.5 M5.5,-5.5 L-5.5,5.5" stroke="#2a0a10" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

/** a pair of scales, tilted by `tilt` (−1..1) */
function Scales({ x, y, tilt, color }: { x: number; y: number; tilt: number; color: string }) {
  const a = tilt * 0.35;
  const dx = 22 * Math.cos(a);
  const dy = 22 * Math.sin(a);
  return (
    <g stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${x},${y + 16} V${y - 12} M${x - 10},${y + 16} h20`} />
      <path d={`M${x - dx},${y - 12 - dy} L${x + dx},${y - 12 + dy}`} />
      <path d={`M${x - dx - 9},${y - 12 - dy + 12} a9,6 0 0 0 18,0 Z M${x + dx - 9},${y - 12 + dy + 12} a9,6 0 0 0 18,0 Z`} fill={color} fillOpacity={0.25} />
      <path d={`M${x - dx},${y - 12 - dy} l-9,12 M${x - dx},${y - 12 - dy} l9,12 M${x + dx},${y - 12 + dy} l-9,12 M${x + dx},${y - 12 + dy} l9,12`} strokeWidth={1.5} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const theta = s.get(scene.theta);
  const ring = s.get(scene.ring);
  const tags = s.get(scene.tags);
  const first = s.get(scene.first);
  const promise = s.get(scene.promise);
  const bent = s.get(scene.bent);
  const proof = s.get(scene.proof);
  const tubes = s.get(scene.tubes);
  const fill = s.get(scene.fill);
  const says = s.get(scene.says);
  const groups = s.get(scene.groups);
  const seeds = s.get(scene.seeds);
  const rows = s.get(scene.rows);
  const pitch = s.get(scene.pitch);
  const r5 = s.get(scene.r5);
  const r15 = s.get(scene.r15);
  const fixed = s.get(scene.fixed);
  const tests = s.get(scene.tests);
  const round = s.get(scene.round);
  const loop = s.get(scene.loop);
  const shrink = s.get(scene.shrink);

  const k = ring.r / 94;
  const LR = 2.45 * ring.r;
  // promise: the instruction is only a dotted outline; the other three are cut toward it and don't fit
  const misfit = promise * (1 - proof);
  const spread = 10 * misfit;
  const centres = ringCentres(ring, spread);
  const wob = misfit * (0.08 + 0.12 * bent) * Math.sin(life * 5);
  const extra = [0, misfit * 0.2 + wob, -misfit * 0.25 - wob, misfit * 0.15 + wob];
  const angles = KINDS.map((_, i) => ringAngle(i, theta, extra[i]));
  const tapeW = Math.max(60, 96 * k);
  const tapeX = centres[1][0] + ring.r + 6 * k;
  const tapeBase = centres[1][1] - 4 * k;
  const tapeTop = tapeBase - (rows * pitch + 10);

  const testLamps = Array.from({ length: TEETH }, () => 1);
  const tagSize = ring.r < 70 ? 24 : 30;
  const topY = centres[0][1] - ring.r - (ring.r < 70 ? 30 : 40);
  const machineTags = [
    { x: centres[0][0] + 24, y: topY, side: 'left' as const, t: 'instruction', c: BLUE, n: first > 0.5 ? '1' : '4' },
    { x: centres[1][0] - 24, y: topY, side: 'right' as const, t: 'script', c: AMBER, n: first > 0.5 ? '?' : '1' },
    { x: centres[2][0] + ring.r + 20, y: centres[2][1], side: 'right' as const, t: 'verifier', c: VIOLET, n: '' },
    { x: centres[3][0] - ring.r - 20, y: centres[3][1], side: 'left' as const, t: 'folder', c: GREEN, n: '' },
  ];
  // badge visibility: the order matters in lines 0–1
  const badge = clamp(1 - s.get(scene.title2) * 2) * (s.get(scene.title) > 0 || s.get(scene.promiseLbl) > 0 || s.get(scene.proofLbl) > 0 || first > 0 ? 1 : 0);

  // the folder's tabs: settings (dial), data (file), tools (wrench), counts (#)
  const faceState = (j: number): 'idle' | 'q' => {
    if (round > 0 && round < 1.5 && j === 0) return r5 >= 1 ? 'q' : 'idle';
    if (round >= 1.5 && round < 2.9) {
      if (j === 0 || j === 1) return r15 >= 2 ? 'q' : 'idle';
      if (j === 3) return r15 >= 3 ? 'q' : 'idle';
    }
    return 'idle';
  };

  // the verifier, for the note pinned to it in line 5
  const vC = centres[2];

  return (
    <>
      <Camera {...s.get(scene.cam)}>
        <GearDefs id={ID} />
        <StageLight id={ID} x={ring.cx + 60} y={ring.cy} />
        <ellipse cx={ring.cx + 20} cy={ring.cy + 2.35 * ring.r} rx={2.7 * ring.r} ry={0.22 * ring.r} fill="#000" opacity={0.35} />

        {/* the loop: what passes feeds the next round */}
        {loop > 0.01 && (
          <g opacity={Math.min(1, loop * 2)}>
            <path
              d={`M ${ring.cx + LR * Math.cos(0.5)} ${ring.cy + LR * Math.sin(0.5)} A ${LR} ${LR} 0 1 1 ${ring.cx + LR * Math.cos(0.1)} ${ring.cy + LR * Math.sin(0.1)}`}
              stroke={PASS}
              strokeWidth={4}
              fill="none"
              pathLength={1}
              strokeDasharray={`${loop} 1`}
              strokeLinecap="round"
            />
            {loop > 0.95 && (
              <path d={`M ${ring.cx + LR * Math.cos(0.1)} ${ring.cy + LR * Math.sin(0.1)} l -12 -10 m 12 10 l 6 -15`} stroke={PASS} strokeWidth={4} strokeLinecap="round" fill="none" />
            )}
            <Label x={ring.cx} y={ring.cy + LR + 26} text="passed jobs become seeds" size={22} color={PASS} opacity={clamp(loop * 2 - 1) * (1 - says[2])} weight={600} />
          </g>
        )}

        <Tape id={ID} x={tapeX} base={tapeBase} rows={rows} pitch={pitch} width={tapeW} lit={1} />

        {KINDS.map((kind, i) => (
          <Gear
            key={kind}
            id={ID}
            kind={kind}
            x={centres[i][0]}
            y={centres[i][1]}
            r={ring.r}
            angle={angles[i]}
            lit={1}
            drawn={i === 0 ? 1 - misfit : 1}
            rough={i > 0 && misfit > 0.5 ? 1 : 0}
            tests={i === 2 ? testLamps : undefined}
          />
        ))}

        {/* what grew on the folder in chapter 2: its tabs */}
        {[0, 1, 2, 3].map((j) => {
          const a = (-150 + j * 50) * (Math.PI / 180) + Math.PI;
          const fx = centres[3][0] + 0.6 * ring.r * Math.cos(a);
          const fy = centres[3][1] + 0.6 * ring.r * Math.sin(a);
          const st = faceState(j);
          const col = st === 'q' ? AMBER : TXT;
          const rr = 25 * k;
          if (j === 3 && round < 1.5) return null;
          return (
            <g key={j}>
              <circle cx={fx} cy={fy} r={rr + (st !== 'idle' ? 4 : 0)} fill={st === 'q' ? '#2a1d0c' : '#0f1a14'} stroke={st === 'q' ? AMBER : GREEN} strokeWidth={st !== 'idle' ? 3.5 : 2} />
              {j === 0 && <Dial x={fx} y={fy} s={0.95 * k} color={col} needle={0.7} />}
              {j === 1 && <FileCard x={fx} y={fy} s={0.68 * k} color={col} />}
              {j === 2 && <Wrench x={fx} y={fy} s={0.62 * k} color={col} rot={40} />}
              {j === 3 && (
                <text x={fx} y={fy + 1} fontSize={Math.max(20, 26 * k)} fontWeight={800} textAnchor="middle" dominantBaseline="middle" fill={col} fontFamily={FONT}>
                  #
                </text>
              )}
              {st === 'q' && <StateDisc x={fx - rr * 0.8} y={fy - rr * 0.9} st="q" s={0.85} />}
            </g>
          );
        })}

        {/* gear names */}
        {machineTags.map((t, i) => (
          <NameTag key={i} x={t.x} y={t.y} side={t.side} text={t.t} color={t.c} size={tagSize} num={t.n} numA={t.n ? badge : 0} badgeR={18} opacity={tags} />
        ))}
      </Camera>

      {/* — screen-space — */}
      {/* the 2×2 test: four glass tubes */}
      {tubes > 0.01 && (
        <g opacity={tubes}>
          <Label x={920} y={78} text="2 × 2 test" size={32} color={TXT} opacity={s.get(scene.title) * (1 - s.get(scene.title2))} weight={700} />
          <Label x={920} y={78} text="share that pass" size={32} color={TXT} opacity={s.get(scene.title2)} weight={700} />
          <Label x={900} y={112} text="small pilot, 3-round average" size={24} color={DIM} opacity={s.get(scene.pilot)} weight={500} />
          {TUBES.map((t, i) => {
            const top = lvl(100);
            const y = lerp(TUBE.bottom, lvl(t.v), fill[i]);
            const x0 = t.x - TUBE.w / 2;
            return (
              <g key={i}>
                {fill[i] > 0.001 && (
                  <g>
                    <rect x={x0 + 4} y={y} width={TUBE.w - 8} height={Math.max(0, TUBE.bottom - y - 4)} rx={4} fill={t.c} opacity={0.85} />
                    <rect x={x0 + 4} y={y} width={TUBE.w - 8} height={Math.min(5, Math.max(0, TUBE.bottom - y - 4))} rx={2} fill="#ffffff" opacity={0.35} />
                    <rect x={x0 + 9} y={y + 8} width={6} height={Math.max(0, TUBE.bottom - y - 20)} rx={3} fill="#ffffff" opacity={0.18} />
                  </g>
                )}
                <rect x={x0} y={top} width={TUBE.w} height={TUBE.h} rx={10} fill="#cfe8ff" fillOpacity={0.04} stroke="#cfe8ff" strokeOpacity={0.55} strokeWidth={2} />
                {Array.from({ length: 9 }, (_, j) => {
                  const ty = lvl((j + 1) * 10);
                  return <path key={j} d={`M${x0 + TUBE.w},${ty} h${j === 4 ? -14 : -8}`} stroke="#cfe8ff" strokeOpacity={0.5} strokeWidth={1.5} />;
                })}
                <Label x={t.x} y={TUBE.bottom + 26} text={t.seed} size={22} color={DIM} opacity={i % 2 === 0 ? seeds[0] : seeds[1]} weight={500} />
              </g>
            );
          })}
          <Label x={750} y={TUBE.bottom + 64} text="instruction first" size={28} color={BLUE} opacity={groups[0]} weight={700} />
          <Label x={1080} y={TUBE.bottom + 64} text="script first" size={28} color={AMBER} opacity={groups[1]} weight={700} />
          {[0, 2, 3].map((i, j) => (
            <Label key={i} x={TUBES[i].x} y={lvl(100) - 22} text={TUBES[i].say} size={24} color={mix(TXT, TUBES[i].c, 0.3)} opacity={says[j]} weight={700} />
          ))}
          {/* +8.2 points: a square bracket from the top of the script-first 'originals' bar to the top of the 'passed'
              bar, an arrowhead at each end, the gain written above it in the gap between the two tubes */}
          {s.get(scene.plus) > 0.01 &&
            (() => {
              const pl = s.get(scene.plus);
              const ya = lvl(65.9);
              const yb = lvl(74.1);
              const xa = TUBES[2].x + TUBE.w / 2 - 6;
              const xb = TUBES[3].x - TUBE.w / 2 + 6;
              const xm = (TUBES[2].x + TUBES[3].x) / 2;
              return (
                <g opacity={pl} stroke={TXT} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <path d={`M${xa + 8},${ya} H${xm} V${yb} H${xb - 8}`} pathLength={1} strokeDasharray={`${clamp(pl * 1.4)} 1`} />
                  {/* arrowheads: back into the first bar's top, on into the second bar's top */}
                  <path d={`M${xa + 15},${ya - 6} L${xa + 7},${ya} L${xa + 15},${ya + 6}`} />
                  <path d={`M${xb - 15},${yb - 6} L${xb - 7},${yb} L${xb - 15},${yb + 6}`} opacity={clamp(pl * 3 - 2)} />
                  <g stroke="none">
                    <Label x={xm} y={yb - 50} text="+8.2" size={28} color={TXT} weight={800} />
                    <Label x={xm} y={yb - 22} text="points" size={22} color={TXT} weight={600} />
                  </g>
                </g>
              );
            })()}
        </g>
      )}

      {/* promise vs proof, under the machine */}
      <Label x={SMALL.cx} y={452} text="a promise" size={48} color={BLUE} opacity={s.get(scene.promiseLbl)} weight={700} />
      <Label x={SMALL.cx} y={494} text="the parts can disagree" size={26} color={DIM} opacity={s.get(scene.promiseLbl) * clamp(bent * 3)} weight={500} />
      <Label x={SMALL.cx} y={452} text="a proof" size={48} color={AMBER} opacity={s.get(scene.proofLbl)} weight={700} />
      <Label x={SMALL.cx} y={494} text="written after it ran" size={26} color={TXT} opacity={s.get(scene.proofLbl)} weight={500} />

      {/* the plan: slides in from the left, a red stamp falls on it; the reasons it can be rejected */}
      {(() => {
        const p = s.get(scene.plan);
        if (p <= 0.01 || p >= 1.99) return null;
        // it slides in from the right, beside the machine, and leaves the same way
        const x = p <= 1 ? lerp(1420, PLAN.x, p) : lerp(PLAN.x, 1420, p - 1);
        const stamp = s.get(scene.stamp);
        return (
          <g transform={`translate(${x},${PLAN.y}) rotate(-4)`}>
            <rect x={-66} y={-90} width={132} height={180} rx={8} fill="#eef2f8" />
            <Label x={0} y={-58} text="plan" size={30} color="#1b2230" weight={800} />
            {[0, 1, 2, 3, 4].map((j) => (
              <rect key={j} x={-46} y={-30 + j * 20} width={[92, 74, 86, 58, 80][j]} height={8} rx={3} fill="#9aa6b8" />
            ))}
            {stamp > 0.01 && (
              <g transform={`rotate(-14) scale(${1.6 - 0.6 * stamp})`} opacity={clamp(stamp * 2)}>
                <rect x={-78} y={-26} width={156} height={52} rx={6} fill="none" stroke={RED} strokeWidth={5} />
                <Label x={0} y={2} text="REJECTED" size={26} color={RED} weight={900} spacing={1} />
              </g>
            )}
          </g>
        );
      })()}
      {(() => {
        const reasons = s.get(scene.reasons);
        if (reasons <= 0.01 && s.get(scene.reason3) <= 0.01) return null;
        const pa = 0.7;
        const px = vC[0] + 1.1 * ring.r * Math.cos(pa);
        const py = vC[1] + 1.1 * ring.r * Math.sin(pa);
        const note = clamp(reasons - 2);
        const r3 = s.get(scene.reason3);
        return (
          <g>
            {/* the three reasons, stacked beside the plan, each as it is said; none leaves before the line is over */}
            {REASONS.map((r, j) => {
              const u = j < 2 ? clamp(reasons - j) : r3;
              if (u <= 0.01) return null;
              const y = PLAN.y - 50 + j * 50;
              return (
                <g key={j} opacity={u} transform={`translate(${(1 - u) * 30},0)`}>
                  <Cross x={PLAN.x + 96} y={y} />
                  <Label x={PLAN.x + 120} y={y} text={r} size={26} color={TXT} anchor="start" weight={600} />
                </g>
              );
            })}
            {/* the third: a note pinned to the verifier, the hidden tests */}
            {note > 0.01 && (
              <g opacity={note} transform={`translate(${(1 - note) * 20},${(1 - note) * 10})`}>
                <path d={`M${px},${py} L${px + 22},${py + 6}`} stroke="#cfd6e4" strokeWidth={2} />
                <g transform={`translate(${px + 22},${py + 6}) rotate(-3)`}>
                  <rect x={0} y={-22} width={262} height={44} rx={4} fill="#efe4ff" />
                  <Label x={131} y={1} text="only in hidden tests" size={24} color="#2b1a45" weight={700} />
                  <circle cx={6} cy={-14} r={5} fill={RED} />
                  <Cross x={290} y={0} s={0.9} />
                </g>
              </g>
            )}
          </g>
        );
      })()}

      {/* round 5 and round 15 */}
      {round > 0.01 && round < 3 && (
        <g opacity={Math.min(1, round, 3 - round)}>
          <Label x={1030} y={150} text={round < 1.5 ? 'round 5' : 'round 15'} size={56} color={TXT} weight={800} opacity={round < 1.5 ? 1 : clamp((round - 1.5) * 2)} />
          {round < 1.5 && (
            <g>
              <g opacity={clamp(r5)}>
                <StateDisc x={900} y={236} st="q" />
                <Label x={926} y={236} text="settings file" size={30} color={TXT} anchor="start" weight={600} />
              </g>
              <Label x={926} y={276} text="may be invalid" size={26} color={AMBER} anchor="start" opacity={clamp(r5 - 1)} weight={600} />
              {/* what the job asks: three open boxes, one on each step as it is said */}
              <Label x={888} y={330} text="what the job asks" size={22} color={DIM} anchor="start" opacity={clamp(r5 - 2)} weight={600} />
              {R5_STEPS.map((t, j) => (
                <AskRow key={j} x={900} y={372 + j * 44} text={t} opacity={clamp(r5 - 2 - j)} />
              ))}
            </g>
          )}
          {round >= 1.5 && (
            <g opacity={clamp((round - 1.5) * 2)}>
              <Label x={888} y={200} text="what the job asks" size={22} color={DIM} anchor="start" opacity={clamp(fixed * 3)} weight={600} />
              {R15.map((t, j) => {
                // an amber question until "fix them" (or "reconcile"), then an open box: asked, not done
                const box = j === 0 ? clamp(fixed * 2) : j === 1 ? clamp(fixed * 2 - 1.6) : clamp(fixed - 2);
                const st = faceState([0, 1, 3][j]);
                return (
                  <g key={j} opacity={clamp(r15 * 3 - j)}>
                    <g opacity={1 - box}>
                      <StateDisc x={900} y={236 + j * 50} st={j === 2 ? 'idle' : st} />
                    </g>
                    <OpenBox x={900} y={236 + j * 50} opacity={box} />
                    <Label x={926} y={236 + j * 50} text={t} size={30} color={TXT} anchor="start" weight={600} />
                  </g>
                );
              })}
              {/* settings and data don't agree: the mark stays, nothing here is shown mended */}
              <g opacity={clamp(r15 - 1)}>
                <path d="M876,230 h-10 v62 h10" stroke={AMBER} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <Label x={846} y={261} text="≠" size={34} color={AMBER} weight={800} />
              </g>
              {/* the counts must be reconciled */}
              <g opacity={clamp(r15 - 2)}>
                <Scales x={840} y={336} tilt={1} color={AMBER} />
              </g>
              <g opacity={clamp(s.get(scene.reports) * 2)}>
                <OpenBox x={900} y={390} />
                {[0, 1, 2].map((j) => (
                  <FileCard key={j} x={930 + j * 7} y={392 - j * 4} s={0.42} color={TXT} />
                ))}
                <Label x={968} y={390} text="redo every report" size={26} color={TXT} anchor="start" weight={600} />
              </g>
              <g opacity={clamp(tests * 2)}>
                <TestLamp x={900} y={440} />
                <Label x={926} y={440} text="pass the tests" size={26} color={TXT} anchor="start" weight={600} />
              </g>
            </g>
          )}
        </g>
      )}
      <Label x={1010} y={488} text="this job: new work, not a longer instruction" size={20} color={DIM} weight={500} opacity={s.get(scene.newWork)} />

      {/* the one job's script: 10 lines → 347 lines, to scale */}
      {(() => {
        const l = s.get(scene.lines);
        if (l <= 0.01) return null;
        const tx = tapeX + tapeW + 20;
        const stubY = tapeBase - 10 * pitch - 10;
        const big = 104;
        // in line 9 the two counters fold into the tower's own label as it shrinks to the left
        const keep = 1 - clamp(shrink * 2);
        const jl = s.get(scene.jobLbl);
        return (
          <g>
            <g opacity={clamp(l) * keep}>
              <path d={`M${tx - 14},${stubY} h10`} stroke={AMBER} strokeWidth={3} />
              <Label x={tx} y={stubY} text="10 lines" size={34} color={AMBER} anchor="start" weight={700} />
            </g>
            <g opacity={clamp(l - 1) * keep}>
              <path d={`M${tx - 14},${tapeTop} h10`} stroke={AMBER} strokeWidth={3} />
              <text x={tx} y={tapeTop + big * 0.3} fontSize={big} fontFamily={FONT} fontWeight={800} fill={AMBER}>
                347
                <tspan fontSize={34} fill={TXT} fontWeight={600} dx={8}>
                  lines
                </tspan>
              </text>
            </g>
            {/* over the tower: whose count this is */}
            <Label x={tapeX + tapeW} y={tapeTop - 24} text="one job, from its seed" size={24} color={DIM} anchor="end" opacity={jl * keep} weight={600} />
            {/* it gives way to the question at the very end, so the stage never holds more than it can */}
            <Label x={tapeX + tapeW / 2} y={tapeTop - 24} text="one job, from its seed: 10 → 347" size={22} color={TXT} opacity={jl * clamp(shrink * 2 - 1) * (1 - s.get(scene.ask))} weight={600} />
          </g>
        );
      })()}
      {s.get(scene.goal) > 0.01 && (
        <g opacity={s.get(scene.goal)}>
          {[0, 1, 2].map((j) => (
            <FileCard key={j} x={930 + j * 70} y={330} s={1.15} color={TXT} lines={j + 2} />
          ))}
          <Label x={1000} y={410} text="same goal: the reports" size={30} color={TXT} weight={600} />
        </g>
      )}

      {/* all jobs, round 1 to 15, median: the script ×5.6 on a lines axis, the instruction ×1.4 on a words axis */}
      {s.get(scene.header) > 0.01 &&
        (() => {
          const h = s.get(scene.header);
          const bs = s.get(scene.barS);
          const bi = s.get(scene.barI);
          // each bar stands at its round-1 height from the start, then rises to round 15's
          const hs0 = BARS.unit * BARS.s0;
          const hi0 = WORD_UNIT * BARS.i0;
          const hs = BARS.unit * lerp(BARS.s0, BARS.s1, bs);
          const hi = WORD_UNIT * lerp(BARS.i0, BARS.i1, bi);
          const sTop = BARS.base - BARS.unit * BARS.s1;
          const iTop = BARS.base - WORD_UNIT * BARS.i1;
          const lTop = BARS.base - BARS.unit * AX_L_MAX;
          const rTop = BARS.base - WORD_UNIT * AX_R_MAX;
          const lv = s.get(scene.level);
          // the one job's tower top (347 lines, same scale), and a level line from it to the amber bar
          const towerTop = tapeTop;
          const lx0 = tapeX + tapeW + 4;
          const lx1 = BARS.sx - BARS.w / 2 - 4;
          const markL = (x: number, y: number) => <path d={`M${x - BARS.w / 2 - 8},${y} h${BARS.w + 16}`} stroke={TXT} strokeWidth={2.5} strokeLinecap="round" />;
          return (
            <g>
              <g opacity={h}>
                <path d={`M${AX_L},${BARS.base} H${AX_R}`} stroke="#cfd8e8" strokeOpacity={0.6} strokeWidth={2} />
                {/* the lines axis, at the left, ticks every 100 lines */}
                <g stroke={AMBER} strokeWidth={2} strokeLinecap="round">
                  <path d={`M${AX_L},${BARS.base} V${lTop}`} strokeOpacity={0.8} />
                  {[100, 200, 300, 400].map((v) => (
                    <path key={v} d={`M${AX_L},${BARS.base - BARS.unit * v} h-8`} />
                  ))}
                </g>
                <Label x={AX_L - 12} y={lTop} text="lines" size={22} color={AMBER} anchor="end" weight={700} />
                {/* the words axis, at the right, ticks every 50 words */}
                <g stroke={BLUE} strokeWidth={2} strokeLinecap="round">
                  <path d={`M${AX_R},${BARS.base} V${rTop}`} strokeOpacity={0.8} />
                  {[50, 100, 150].map((v) => (
                    <path key={v} d={`M${AX_R},${BARS.base - WORD_UNIT * v} h8`} />
                  ))}
                </g>
                <Label x={AX_R + 12} y={rTop} text="words" size={22} color={BLUE} anchor="start" weight={700} />
                <Label x={(AX_L + AX_R) / 2} y={BARS.base + 28} text="typical (median) job, round 1 to 15" size={24} color={DIM} weight={600} />
                <rect x={BARS.sx - BARS.w / 2} y={BARS.base - hs} width={BARS.w} height={hs} rx={4} fill={AMBER} opacity={0.9} />
                <rect x={BARS.sx - BARS.w / 2 + 8} y={BARS.base - hs + 8} width={8} height={Math.max(0, hs - 16)} rx={3} fill="#fff" opacity={0.18} />
                <rect x={BARS.ix - BARS.w / 2} y={BARS.base - hi} width={BARS.w} height={hi} rx={4} fill={BLUE} opacity={0.9} />
                {/* where each started, in round 1 */}
                {markL(BARS.sx, BARS.base - hs0)}
                {markL(BARS.ix, BARS.base - hi0)}
                <Label x={AX_L - 14} y={BARS.base - hs0} text="67 lines, round 1" size={18} color={TXT} anchor="end" weight={600} />
                <Label x={AX_R + 16} y={BARS.base - hi0} text="85 words, round 1" size={18} color={TXT} anchor="start" weight={600} />
              </g>
              <g opacity={clamp(bs * 2 - 0.6)}>
                <Label x={BARS.sx} y={sTop - 22} text="374 lines, round 15" size={20} color={TXT} weight={700} />
                <Label x={BARS.sx} y={sTop - 52} text="script ×5.6" size={30} color={AMBER} weight={800} />
              </g>
              <g opacity={clamp(bi * 2 - 0.6)}>
                <Label x={BARS.ix} y={iTop - 22} text="122 words, round 15" size={20} color={TXT} weight={700} />
                <Label x={BARS.ix} y={iTop - 52} text="instruction ×1.4" size={28} color={BLUE} weight={800} />
              </g>
              {lv > 0.01 && (
                <g>
                  <path d={`M${lx0},${towerTop} H${lerp(lx0, lx1, lv)}`} stroke={TXT} strokeWidth={2} strokeDasharray="6 6" strokeOpacity={0.85} />
                  <Label x={lx0 + 8} y={towerTop + 20} text="347 non-empty lines," size={20} color={TXT} anchor="start" opacity={clamp(lv * 2 - 0.8)} weight={500} />
                  <Label x={lx0 + 8} y={towerTop + 45} text="near the median" size={20} color={TXT} anchor="start" opacity={clamp(lv * 2 - 0.8)} weight={500} />
                </g>
              )}
            </g>
          );
        })()}
      <Label x={1230} y={200} text="longer = harder?" size={38} color={TXT} anchor="end" opacity={s.get(scene.ask)} weight={700} />
    </>
  );
}
export const vizScene = () => scene;

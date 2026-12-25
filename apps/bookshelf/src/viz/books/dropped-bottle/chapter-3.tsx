// The Dropped Bottle, chapter 3: a tall glass success gauge. Failed rollouts are sorted, a patch to the approach
// lifts it from 10% to 15% but the bottle is still dropped mid-carry, a probe walks down the layers and stops on the
// critics (the bottleneck: is the bottle still held?), a fresh try is watched before and during the carry, the level
// jumps to 95%, and the repair is kept only after three tests, as a folder of plain files.
import { Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  Arm,
  Bench,
  Bottle,
  BowlBack,
  BowlFront,
  Brain,
  CastDefs,
  CriticRing,
  DIM,
  FONT,
  INK,
  Label,
  Rail,
  SIGNAL,
  SLIDE_T,
  Shadow,
  SkillFolder,
  TEAL,
  Tag,
  armJoints,
  clamp,
  lerp,
  mix,
  pathD,
  slipPose,
  smooth,
  span,
  stag,
} from './cast';
import type { ArmPose, Pt } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'dropped-bottle-3';

// ── the gauge ──
const G = { x: 320, top: 128, bot: 478, w: 96 };
const READ = { x: 158, big: 88 };

// ── the ladder of layers, top down ──
const RUNGS = ['success rules', 'critics', 'object positions', 'planning', 'recovery', 'fine-tuned numbers'];
const RUNG_WORDS = ['success rules', 'critics', 'object positions', 'planning', 'recovery', 'fine-tuned numbers'];
const RUNG_Y = (i: number) => 166 + i * 56;
/** what each layer checks: one line under the ladder, changing as the probe touches each rung */
const GLOSS: [string, string][] = [
  ['success rules:', 'is a win judged correctly?'],
  ['critics:', 'do the checks catch the failure?'],
  ['object positions:', 'were poses read right?'],
  ['planning:', 'are the steps in the right order?'],
  ['recovery:', 'does the repair do its job?'],
  ['fine-tuned numbers:', 'control gains, thresholds'],
];
const GLOSS_AT = { x: 380, y: 528 };
/** the blank patch of line 2, and the word written on it */
const PATCH_W = 'approach'.length * 24 * 0.56 + 30;
const LAD = { x: 404 };

// ── the bench, drawn smaller on the right ──
const WX = 690;
const WY = 112;
const WK = 0.8;
const toStage = (p: Pt): Pt => [WX + WK * p[0], WY + WK * p[1]];
const HY = 290;
const BOWL = { x: 560, y: 405, w: 104 };
const B0 = { x: 120, y: 358 }; // the bottle standing, before it is picked up
const HX_OFF = 30;
/** line 3: on "targeted the approach" the hand comes down along the guide and grips well, lifts and carries; on
 *  "still lost" the bottle slides out of the fingers and falls onto its side */
const T_APP = voice.on(3, 'targeted the approach');
const T_LIFT = T_APP + 1.05;
const T_CARRY = T_LIFT + 0.6;
const CARRY_V = 52;
const T_SLIP = voice.on(3, 'still lost') - 0.05;
const SLOW = 0.45;
const slipTau = (r: number) => (r <= 0 ? 0 : r < SLOW ? SLIDE_T * (r / SLOW) ** 2 : SLIDE_T + (r - SLOW));
const CARRY_DUR = 6.5;
const handXAt = (t: number) => B0.x + CARRY_V * clamp(t - T_CARRY, 0, CARRY_DUR);
const X_REL = handXAt(T_SLIP + SLOW);
const LANDED = slipPose(slipTau(8), X_REL, X_REL, HY, CARRY_V);
/** the middle of the fallen bottle (it lies with its base to the left) */
const LAID: Pt = [LANDED.x - 4, LANDED.y];
/** line 6: the watched path of the fresh try, from the bottle to the bowl */
const WATCH_PATH: Pt[] = [
  [B0.x, B0.y],
  [B0.x, HY],
  [BOWL.x, HY],
  [BOWL.x, 366],
];

// ── rollouts: grey ones stay on the healthy path, amber ones drift off it ──
const RX0 = 700;
const RX1 = 1200;
const bandY = (u: number) => 300 + 24 * Math.sin(u * Math.PI * 2);
const rand = mulberry32(316);
const ROLLS = Array.from({ length: 22 }, (_, i) => {
  const failed = i % 2 === 1 || i > 17;
  const group = i % 3;
  return {
    failed,
    group,
    jitter: (rand() - 0.5) * 0.18,
    lane: (rand() - 0.5) * 16,
    side: group === 1 ? 1 : -1,
    amp: group === 2 ? 50 + rand() * 40 : 80 + rand() * 70,
    order: rand(),
  };
});
const DEPART = [0.28, 0.54, 0.8];
function rollPts(r: (typeof ROLLS)[number], sort: number, upTo: number): Pt[] {
  const n = 36;
  const out: Pt[] = [];
  const d = DEPART[r.group] + r.jitter * (1 - 0.85 * sort);
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    if (u > upTo) break;
    let y = bandY(u) + r.lane;
    if (r.failed && u > d) y += r.side * r.amp * ((u - d) / (1 - d)) ** 1.4 * (1 - 0.35 * sort);
    out.push([lerp(RX0, RX1, u), y]);
  }
  return out;
}

// ── the three tests a repair must pass, and their tiles ──
const STATIONS = [
  { x: 790, name: 'fresh run', n: 1 },
  { x: 960, name: 'its group', n: 4 },
  { x: 1130, name: 'unseen runs', n: 4 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 350, k: 1.02 }, cameraInterp);
  const life = tl.channel('life', 0);
  const gauge = tl.channel('gauge', 0);
  const level = tl.channel('level', 10);
  const spark = tl.channel('spark', 0);
  const readA = tl.channel('readA', 0); // 10%
  const readB = tl.channel('readB', 0); // 15%
  const readC = tl.channel('readC', 0); // 95% (15% moves up)
  const rolls = tl.channel('rolls', 0);
  const failTint = tl.channel('failTint', 0);
  const rollLbl = tl.channel('rollLbl', 0);
  const rollOut = tl.channel('rollOut', 1);
  const sort = tl.channel('sort', 0);
  const notch = tl.channel('notch', 0);
  const healthy = tl.channel('healthy', 0);
  const world = tl.channel('world', 0);
  const patch = tl.channel('patch', 0);
  const guide = tl.channel('guide', 0);
  const hx = tl.channel('hx', B0.x);
  const hy = tl.channel('hy', 250);
  const gap = tl.channel('gap', 92);
  const drop = tl.channel('drop', 0);
  const held = tl.channel('held', 0); // 1: carried in the first try; 2: carried in the last
  const ladder = tl.channel('ladder', 0);
  const rungs = tl.channel('rungs', 0);
  const probe = tl.channel('probe', -1);
  const probeOn = tl.channel('probeOn', 0);
  const lit = tl.channel('lit', 0);
  const dial = tl.channel('dial', 0);
  const dialOn = tl.channel('dialOn', 0);
  const caseRing = tl.channel('caseRing', 0);
  const caseOk = tl.channel('caseOk', 0);
  const crack = tl.channel('crack', 0);
  const cases = tl.channel('cases', 0);
  const casesBad = tl.channel('casesBad', 0);
  const critic = tl.channel('critic', 0);
  const ring = tl.channel('ring', 0);
  const ringAmber = tl.channel('ringAmber', 0);
  const slide = tl.channel('slide', 0);
  const g2 = tl.channel('g2', 0);
  const g2level = tl.channel('g2level', 5);
  const p1 = tl.channel('p1', 0);
  const p2 = tl.channel('p2', 0);
  const r90 = tl.channel('r90', 0);
  const tests = tl.channel('tests', 0);
  const st0 = tl.channel('st0', 0);
  const st1 = tl.channel('st1', 0);
  const st1Lbl = tl.channel('st1Lbl', 0);
  const st2 = tl.channel('st2', 0);
  const st2Lbl = tl.channel('st2Lbl', 0);
  const rep = tl.channel('rep', 0);
  const repX = tl.channel('repX', 640);
  const pass = tl.channel('pass', 0);
  const folder = tl.channel('folder', 0);
  const files = tl.channel('files', 0);
  const fresh = tl.channel('fresh', 0);
  const watch = tl.channel('watch', 0);
  const tick = tl.channel('tick', 0);
  const rounds = tl.channel('rounds', 0);
  const patchWord = tl.channel('patchWord', 0);
  const glIdx = tl.channel('glIdx', 0);
  const glOp = tl.channel('glOp', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 348, k: 1.05 }, { at: 0, dur: D - 1, ease: ease.linear });

  // 0: runs, again and again; failed ones kept; one full try is a rollout
  tl.tween(gauge, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(rolls, 1, { at: 0.4, dur: 4.4, ease: ease.linear });
  tl.tween(failTint, 1, { at: voice.on(0, 'failed'), dur: 0.6, ease: ease.enter });
  tl.tween(rollLbl, 1, { at: voice.on(0, 'rollout'), dur: 0.5, ease: ease.enter });

  // 1: sorted into groups by where each first left the healthy path
  tl.tween(rollLbl, 0, { at: voice.on(1, 'groups') - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(sort, 1, { at: voice.on(1, 'groups'), dur: 1.2, ease: ease.move });
  tl.tween(notch, 1, { at: voice.on(1, 'first drifted'), dur: 0.6, ease: ease.enter });
  tl.tween(healthy, 1, { at: voice.on(1, 'successful'), dur: 0.5, ease: ease.enter });
  tl.tween(rollOut, 0, { at: voice.at(2) - 0.4, dur: 0.6, ease: ease.enter });

  // 2: a blank patch slides toward the arm on "first patch"; "approach" is written on it only when it is said
  tl.tween(world, 1, { at: voice.at(2), dur: 0.8, ease: ease.enter });
  tl.tween(patch, 1, { at: voice.on(2, 'first patch'), dur: 1.0, ease: ease.move });
  tl.tween(patchWord, 1, { at: voice.on(2, 'approach'), dur: 0.5, ease: ease.linear });
  tl.tween(rounds, 1, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  tl.tween(guide, 1, { at: voice.on(2, 'approach'), dur: 0.6, ease: ease.draw });
  tl.tween(readA, 1, { at: voice.on(2, 'ten'), dur: 0.5, ease: ease.enter });
  tl.tween(level, 15, { at: voice.on(2, 'fifteen'), dur: 0.7, ease: ease.move });
  tl.tween(readB, 1, { at: voice.on(2, 'fifteen'), dur: 0.5, ease: ease.enter });

  // 3: a neat approach down the guide and a good grip; the bottle is carried, then slips out mid-carry and falls
  tl.tween(hy, B0.y, { at: T_APP, dur: 0.8, ease: ease.move });
  tl.tween(gap, 56, { at: T_APP + 0.75, dur: 0.25, ease: ease.enter });
  tl.set(held, 1, T_APP + 1.0);
  tl.tween(guide, 0, { at: T_APP + 0.8, dur: 0.4, ease: ease.enter });
  tl.tween(hy, HY, { at: T_LIFT, dur: 0.6, ease: ease.move });
  tl.tween(hx, B0.x + CARRY_V * CARRY_DUR, { at: T_CARRY, dur: CARRY_DUR, ease: ease.linear });
  tl.tween(drop, 8, { at: T_SLIP, dur: 8, ease: ease.linear });
  tl.tween(gap, 68, { at: T_SLIP, dur: 0.22, ease: ease.enter });
  tl.tween(gap, 16, { at: T_SLIP + SLOW + 0.1, dur: 0.3, ease: ease.enter });

  // 4: top down through the layers: the ladder is empty, and each rung appears on its word as the probe reaches it
  tl.tween(patch, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(ladder, 1, { at: voice.on(4, 'top down') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(probeOn, 1, { at: voice.on(4, 'top down'), dur: 0.4, ease: ease.enter });
  RUNG_WORDS.forEach((w, i) => {
    const t = voice.on(4, w);
    tl.tween(probe, i, { at: t - 0.35, dur: 0.35, ease: ease.move });
    tl.tween(rungs, i + 1, { at: t, dur: 0.3, ease: ease.enter });
    // the gloss: the old line goes before the new one comes, so only one is ever up
    if (i > 0) tl.tween(glOp, 0, { at: t - 0.18, dur: 0.16, ease: ease.enter });
    tl.set(glIdx, i, t - 0.01);
    tl.tween(glOp, 1, { at: t, dur: 0.3, ease: ease.enter });
  });
  tl.tween(glOp, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.enter });

  // 5: nudging the numbers fixes one case and hurts the rest
  tl.tween(dialOn, 1, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  tl.tween(caseRing, 1, { at: voice.at(5) + 0.2, dur: 0.7, ease: ease.draw });
  tl.tween(dial, 1, { at: voice.on(5, 'Nudging') + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(caseOk, 1, { at: voice.on(5, 'one failure'), dur: 0.4, ease: ease.pop });
  tl.tween(cases, 1, { at: voice.on(5, 'may'), dur: 0.6, ease: ease.enter });
  tl.tween(crack, 1, { at: voice.on(5, 'hurt'), dur: 0.45, ease: ease.enter });
  tl.tween(casesBad, 1, { at: voice.on(5, 'hurt'), dur: 0.9, ease: ease.linear });

  // 6: the probe stops on the critics rung, which lights on "bottleneck"; a fresh try: the fallen bottle goes, a new one
  //    stands at the start; on "wrote a critic" the ring and its question arrive on the gripper; the hand grips; on
  //    "before the carry" a tick lights on the grip at the start of the path to the bowl; on "during" it rides along
  tl.tween(dial, 0, { at: voice.at(6), dur: 0.7, ease: ease.move });
  tl.tween(dialOn, 0, { at: voice.at(6) + 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(crack, 0, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(cases, 0, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(caseRing, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(caseOk, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(probe, 1, { at: voice.on(6, 'bottleneck') - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(lit, 1, { at: voice.on(6, 'bottleneck'), dur: 0.4, ease: ease.enter });
  tl.tween(hx, B0.x, { at: voice.at(6) + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(hy, 250, { at: voice.at(6) + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(gap, 92, { at: voice.at(6) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(fresh, 1, { at: voice.at(6) + 0.6, dur: 0.8, ease: ease.enter });
  const tWrote = voice.on(6, 'wrote a critic');
  tl.tween(ring, 1, { at: tWrote, dur: 0.6, ease: ease.enter });
  tl.tween(critic, 1, { at: tWrote, dur: 0.5, ease: ease.enter });
  tl.tween(hy, B0.y, { at: tWrote + 0.4, dur: 0.8, ease: ease.move });
  const tGrip = voice.on(6, 'grip') - 0.15;
  tl.tween(gap, 56, { at: tGrip, dur: 0.2, ease: ease.enter });
  tl.set(held, 2, tGrip + 0.2);
  tl.tween(watch, 1, { at: voice.on(6, 'before the carry'), dur: 0.9, ease: ease.draw });
  tl.tween(tick, 1, { at: voice.on(6, 'before the carry'), dur: 0.4, ease: ease.pop });
  const tDuring = voice.on(6, 'during');
  tl.tween(hy, HY, { at: tDuring, dur: 0.6, ease: ease.move });

  // 7: the carry goes on, watched, to the bowl; the level rises from "fifteen" and the figure reads 95% on "ninety-five"
  const tJump = voice.on(7, 'jumped');
  const tOver = tJump - 0.2;
  tl.tween(hx, BOWL.x, { at: tDuring + 0.6, dur: tOver - (tDuring + 0.6), ease: ease.move });
  tl.tween(hy, 366, { at: tOver, dur: 1.3, ease: ease.move });
  const t95 = voice.on(7, 'ninety-five');
  tl.tween(readC, 1, { at: t95, dur: 0.25, ease: ease.enter });
  tl.tween(level, 95, { at: t95 - 0.45, dur: 0.8, ease: ease.move });
  tl.tween(spark, 1, { at: t95 + 0.35, dur: 1.0, ease: ease.linear });
  tl.tween(rounds, 0, { at: voice.end(7) + 0.1, dur: 0.5, ease: ease.enter });

  // 8: another task: a late fix does nothing, fixing the approach lifts it
  tl.tween(world, 0, { at: voice.at(8) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(ladder, 0, { at: voice.at(8) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(g2, 1, { at: voice.on(8, 'cream-cheese'), dur: 0.6, ease: ease.enter });
  tl.tween(p1, 1, { at: voice.on(8, 'late symptom'), dur: 0.8, ease: ease.move });
  tl.tween(p2, 1, { at: voice.on(8, 'approach'), dur: 0.6, ease: ease.move });
  tl.tween(g2level, 90, { at: voice.on(8, 'rose'), dur: 0.8, ease: ease.move });
  tl.tween(r90, 1, { at: voice.on(8, 'rose'), dur: 0.5, ease: ease.enter });

  // 9: a repair must pass a fresh run, its whole group, and runs it never saw — each test appears on its own words
  tl.tween(g2, 0, { at: voice.at(9) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(tests, 1, { at: voice.at(9), dur: 0.7, ease: ease.enter });
  tl.tween(rep, 1, { at: voice.at(9) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(st0, 1, { at: voice.on(9, 'fresh run'), dur: 0.4, ease: ease.enter });
  tl.tween(repX, STATIONS[0].x, { at: voice.on(9, 'fresh run') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(pass, 1, { at: voice.on(9, 'fresh run') + 0.35, dur: 0.4, ease: ease.enter });
  tl.tween(st1, 1, { at: voice.on(9, 'every failure'), dur: 0.4, ease: ease.enter });
  tl.tween(repX, STATIONS[1].x, { at: voice.on(9, 'every failure') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(st1Lbl, 1, { at: voice.on(9, 'its group'), dur: 0.4, ease: ease.enter });
  tl.tween(pass, 2, { at: voice.on(9, 'its group'), dur: 0.6, ease: ease.enter });
  tl.tween(st2, 1, { at: voice.on(9, 'new runs'), dur: 0.4, ease: ease.enter });
  tl.tween(repX, STATIONS[2].x, { at: voice.on(9, 'new runs') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(st2Lbl, 1, { at: voice.on(9, 'never saw'), dur: 0.4, ease: ease.enter });
  tl.tween(pass, 3, { at: voice.on(9, 'never saw') + 0.3, dur: 0.6, ease: ease.enter });

  // 10: kept, as a skill folder of plain files
  tl.tween(tests, 0, { at: voice.at(10) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(folder, 1, { at: voice.at(10), dur: 0.6, ease: ease.enter });
  tl.tween(repX, 780, { at: voice.at(10), dur: 0.6, ease: ease.move });
  tl.tween(rep, 2, { at: voice.on(10, 'kept as a skill') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(files, 1, { at: voice.on(10, 'files'), dur: 1.4, ease: ease.linear });

  return {
    tl, cam, life, gauge, level, spark, readA, readB, readC, rolls, failTint, rollLbl, rollOut, sort, notch, healthy,
    world, patch, guide, hx, hy, gap, drop, held, ladder, rungs, probe, probeOn, lit, dial, dialOn, caseRing, caseOk, crack,
    cases, casesBad, critic, ring, ringAmber, slide, g2, g2level, p1, p2, r90, tests, st0, st1, st1Lbl, st2, st2Lbl, rep,
    repX, pass, folder, files, fresh, watch, tick, rounds, patchWord, glIdx, glOp,
  };
}
const scene = buildScene();

function Gauge({ x, top, bot, w, level, life, id, spark = 0, marks = [] }: { x: number; top: number; bot: number; w: number; level: number; life: number; id: string; spark?: number; marks?: number[] }) {
  const lv = (pct: number) => bot - 8 - ((bot - top - 16) * pct) / 100;
  const y = lv(level);
  const r = w / 2;
  const tube = `M${x - r},${top + r} A${r},${r} 0 0 1 ${x + r},${top + r} L${x + r},${bot - r} A${r},${r} 0 0 1 ${x - r},${bot - r} Z`;
  const bubbles = [0.15, 0.4, 0.62, 0.85].map((k, i) => {
    const ph = (life * (0.22 + 0.05 * i) + k) % 1;
    return { bx: x + (k - 0.5) * w * 0.6, by: lerp(bot - 14, y + 8, ph), o: ph < 0.9 ? 0.5 : (1 - ph) * 5 };
  });
  return (
    <g>
      <defs>
        <clipPath id={`${id}-tube`}>
          <path d={tube} />
        </clipPath>
        <linearGradient id={`${id}-liq`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#1f8f86" />
          <stop offset="0.45" stopColor={TEAL} />
          <stop offset="1" stopColor="#1a6f69" />
        </linearGradient>
      </defs>
      <path d={tube} fill="#0e141b" stroke="#53606f" strokeWidth={3} />
      <g clipPath={`url(#${id}-tube)`}>
        <rect x={x - r} y={y} width={w} height={bot - y + 4} fill={`url(#${id}-liq)`} />
        <ellipse cx={x} cy={y} rx={r} ry={6} fill="#9ff3ea" opacity={0.85} />
        {bubbles.map((b, i) => (b.by > y + 6 ? <circle key={i} cx={b.bx} cy={b.by} r={3} fill="#e6fffb" opacity={b.o * 0.6} /> : null))}
      </g>
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1={x - r + 4} x2={x - r + (i % 5 === 0 ? 22 : 13)} y1={lv(i * 10)} y2={lv(i * 10)} stroke={INK} strokeOpacity={0.45} strokeWidth={2} />
      ))}
      {marks.map((m, i) => (
        <line key={`m${i}`} x1={x - r - 14} x2={x - r + 2} y1={lv(m)} y2={lv(m)} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
      ))}
      <path d={`M${x - r + 12},${top + r} L${x - r + 12},${bot - r}`} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={6} strokeLinecap="round" />
      {spark > 0.01 && spark < 0.999 && (
        <g opacity={1 - spark}>
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            const r0 = 10 + 30 * spark;
            const r1 = 22 + 60 * spark;
            return <line key={i} x1={x + r0 * Math.cos(a)} y1={y + r0 * Math.sin(a)} x2={x + r1 * Math.cos(a)} y2={y + r1 * Math.sin(a)} stroke="#bff8f1" strokeWidth={3} strokeLinecap="round" />;
          })}
        </g>
      )}
    </g>
  );
}

function Tile({ x, y, s = 44, color, mark, lock = false, opacity = 1 }: { x: number; y: number; s?: number; color: string; mark: number; lock?: boolean; opacity?: number }) {
  if (opacity < 0.01) return null;
  const pts: Pt[] = Array.from({ length: 9 }, (_, k) => [x - s / 2 + 6 + (k / 8) * (s - 12), y + 6 * Math.sin(k * 0.9 + mark) ]);
  return (
    <g opacity={opacity}>
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={8} fill="#121821" stroke={color} strokeWidth={2.5} />
      <path d={pathD(pts)} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      {lock && (
        <g transform={`translate(${x + s / 2 - 4},${y - s / 2 + 2})`}>
          <path d="M-5,-2 v-4 a5,5 0 0 1 10,0 v4" fill="none" stroke={INK} strokeWidth={2} />
          <rect x={-7} y={-2} width={14} height={11} rx={2} fill={INK} />
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const level = s.get(scene.level);
  const gauge = s.get(scene.gauge);
  const readA = s.get(scene.readA);
  const readB = s.get(scene.readB);
  const readC = s.get(scene.readC);
  const rolls = s.get(scene.rolls);
  const failTint = s.get(scene.failTint);
  const rollLbl = s.get(scene.rollLbl);
  const rollOut = s.get(scene.rollOut);
  const sort = s.get(scene.sort);
  const notch = s.get(scene.notch);
  const healthy = s.get(scene.healthy);
  const world = s.get(scene.world);
  const patch = s.get(scene.patch);
  const guide = s.get(scene.guide);
  const held = s.get(scene.held);
  const drop = s.get(scene.drop);
  const ladder = s.get(scene.ladder);
  const probe = s.get(scene.probe);
  const probeOn = s.get(scene.probeOn);
  const lit = s.get(scene.lit);
  const dial = s.get(scene.dial);
  const dialOn = s.get(scene.dialOn);
  const caseRing = s.get(scene.caseRing);
  const caseOk = s.get(scene.caseOk);
  const crack = s.get(scene.crack);
  const cases = s.get(scene.cases);
  const casesBad = s.get(scene.casesBad);
  const critic = s.get(scene.critic);
  const ring = s.get(scene.ring);
  const ringAmber = s.get(scene.ringAmber);
  const slide = s.get(scene.slide);
  const g2 = s.get(scene.g2);
  const g2level = s.get(scene.g2level);
  const p1 = s.get(scene.p1);
  const p2 = s.get(scene.p2);
  const r90 = s.get(scene.r90);
  const tests = s.get(scene.tests);
  const rep = s.get(scene.rep);
  const repX = s.get(scene.repX);
  const pass = s.get(scene.pass);
  const folder = s.get(scene.folder);
  const files = s.get(scene.files);
  const fresh = s.get(scene.fresh);
  const watch = s.get(scene.watch);
  const tick = s.get(scene.tick);
  const rounds = s.get(scene.rounds);

  // the arm, in bench units
  const hxW = s.get(scene.hx) + 1.5 * Math.sin(life * 1.3);
  const hyW = s.get(scene.hy) + 1.5 * Math.sin(life * 1.1 + 1);
  const pose: ArmPose = { cx: hxW - HX_OFF, hx: hxW, hy: hyW, gap: s.get(scene.gap) };
  const { W } = armJoints(pose);
  let bottle = { x: B0.x, y: B0.y, angle: 0 };
  let bottleOp = 1;
  if (held > 1.5) bottle = { x: hxW, y: hyW + 22 * slide, angle: 0 };
  else if (fresh > 0.01) bottleOp = fresh; // a fresh try: a new bottle stands at the start
  else if (drop > 0) bottle = slipPose(slipTau(drop), hxW, X_REL, HY, CARRY_V);
  else if (held > 0.5) bottle = { x: hxW, y: hyW, angle: 0 };
  const oldOp = fresh > 0.01 && held < 1.5 ? 1 - fresh : 0;
  const wristS = toStage(W);
  const ringS = toStage([hxW, hyW - 8]);

  // the readout: old above, current below
  const pctTop = readC > 0.01 ? '15%' : '10%';
  const pctBig = readC > 0.5 ? '95%' : '15%';
  const topOp = readC > 0.01 ? Math.max(readC, 0) : readA * readB;
  const bigOp = readC > 0.01 ? 1 : readB;
  const aloneA = readA * (1 - readB);

  const rungs = s.get(scene.rungs);
  const rungState = (i: number) => {
    const touched = probe >= i - 0.05 && probeOn > 0.5;
    const near = Math.max(0, 1 - Math.abs(probe - i) * 3) * probeOn;
    return { touched, near, shown: clamp(rungs - i) };
  };
  const probeY = RUNG_Y(clamp(probe, 0, 5));

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />

      {/* the gauge, and what it reads */}
      <g opacity={gauge}>
        <Label x={G.x} y={G.top - 48} text="success" size={30} color={INK} weight={700} />
        <Label x={G.x} y={G.top - 20} text="during the evolution rounds" size={22} color={DIM} weight={500} opacity={rounds} />
        <Gauge id={ID} x={G.x} top={G.top} bot={G.bot} w={G.w} level={level} life={life} spark={s.get(scene.spark)} marks={readB > 0.5 ? (readC > 0.5 ? [10, 15] : [10]) : []} />
      </g>
      {aloneA > 0.01 && <Label x={READ.x} y={372} text="10%" size={READ.big} weight={750} opacity={aloneA} />}
      {topOp > 0.01 && (
        <g opacity={topOp}>
          <Label x={READ.x} y={236} text={pctTop} size={54} weight={650} color={DIM} />
          <path d={`M${READ.x},252 v26 m-9,-10 l9,10 l9,-10`} fill="none" stroke={DIM} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {bigOp > 0.01 && <Label x={READ.x} y={372} text={pctBig} size={READ.big} weight={750} color={readC > 0.5 ? TEAL : INK} opacity={bigOp} />}

      {/* rollouts */}
      {rolls > 0.01 && rollOut > 0.01 && (
        <g opacity={rollOut}>
          <path
            d={pathD(Array.from({ length: 41 }, (_, k): Pt => [lerp(RX0, RX1, k / 40), bandY(k / 40)]))}
            fill="none"
            stroke={SIGNAL}
            strokeOpacity={0.1 + 0.1 * healthy}
            strokeWidth={34}
            strokeLinecap="round"
          />
          {ROLLS.map((r, i) => {
            const u = stag(rolls, i, ROLLS.length, 0.18);
            if (u <= 0) return null;
            const pts = rollPts(r, sort, u);
            if (pts.length < 2) return null;
            const col = r.failed ? mix(SIGNAL, AMBER, failTint) : SIGNAL;
            const hi = i === 4 ? rollLbl : 0;
            return (
              <path
                key={i}
                d={pathD(pts)}
                fill="none"
                stroke={hi > 0.01 ? mix(col, '#ffffff', hi) : col}
                strokeOpacity={r.failed ? 0.85 : 0.45 + 0.55 * hi}
                strokeWidth={r.failed ? 2.5 : 2 + 2 * hi}
                strokeLinecap="round"
              />
            );
          })}
          {notch > 0.01 &&
            DEPART.map((d, k) => (
              <g key={k} opacity={notch}>
                <circle cx={lerp(RX0, RX1, d)} cy={bandY(d)} r={20} fill={AMBER} opacity={0.14} />
                <circle cx={lerp(RX0, RX1, d)} cy={bandY(d)} r={20} fill="none" stroke={AMBER} strokeWidth={3} />
              </g>
            ))}
          <Label x={RX0} y={bandY(0) - 40} text="rollout" size={30} color={INK} anchor="start" opacity={rollLbl} />
          <Label x={RX0} y={bandY(0) + 84} text="healthy path" size={28} color={SIGNAL} anchor="start" opacity={healthy} />
        </g>
      )}

      {/* the bench, smaller, on the right */}
      {world > 0.01 && (
        <g opacity={world}>
          <g transform={`translate(${WX},${WY}) scale(${WK})`}>
            <Bench id={ID} x0={0} x1={680} />
            <Rail x0={0} x1={680} />
            <Shadow x={BOWL.x} w={130} />
            <BowlBack id={ID} x={BOWL.x} y={BOWL.y} w={BOWL.w} />
            <Bottle id={ID} x={LANDED.x} y={LANDED.y} angle={LANDED.angle} opacity={oldOp} />
            <Bottle id={ID} x={bottle.x} y={bottle.y} angle={bottle.angle} opacity={bottleOp} />
            <BowlFront id={ID} x={BOWL.x} y={BOWL.y} w={BOWL.w} />
            {guide > 0.01 && (
              <path d={`M${B0.x},${250} V${B0.y}`} stroke={INK} strokeWidth={3} strokeDasharray="4 8" opacity={guide} pathLength={1} />
            )}
            <Arm pose={pose} />
            <Brain x={pose.cx} label={1} crack={crack} />
            {caseRing > 0.01 && (
              <ellipse cx={LAID[0]} cy={LAID[1] - 4} rx={136} ry={62} fill="none" stroke={INK} strokeWidth={3} pathLength={1} strokeDasharray={`${caseRing} 1`} />
            )}
            {caseOk > 0.01 && (
              <path d={`M${LAID[0] - 118},${LAID[1] - 112} l18,18 l36,-38`} fill="none" stroke={TEAL} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" opacity={caseOk} />
            )}
            {dialOn > 0.01 && (
              <g opacity={dialOn} transform={`translate(${W[0] + 46},${W[1] - 6})`}>
                <circle r={17} fill="#1b2029" stroke={AMBER} strokeWidth={3} />
                <line x1={0} y1={0} x2={13 * Math.sin(dial * 5)} y2={-13 * Math.cos(dial * 5)} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
              </g>
            )}
          </g>
          <CriticRing x={ringS[0]} y={ringS[1]} r={54} opacity={ring} amber={ringAmber} />
          {/* the watched path of the fresh try, and the tick on the grip that rides along it */}
          {watch > 0.01 && (
            <path d={pathD(WATCH_PATH.map((p) => toStage([p[0], p[1] + 50])))} fill="none" stroke={TEAL} strokeOpacity={0.75} strokeWidth={3} strokeLinejoin="round" pathLength={1} strokeDasharray={`${watch} 1`} />
          )}
          {critic > 0.01 && (
            <g opacity={critic}>
              <Tag x={clamp(ringS[0], 820, 1041)} y={140} text="Is the bottle still held?" color={TEAL} edge={TEAL} size={22} />
            </g>
          )}
          {tick > 0.01 && (
            <g opacity={clamp(tick)} transform={`translate(${ringS[0] + 40},${ringS[1] - 40}) scale(${0.6 + 0.4 * tick})`}>
              <circle r={16} fill="#0f2a28" stroke={TEAL} strokeWidth={3} />
              <path d="M-7,0 l5,6 l10,-12" fill="none" stroke={TEAL} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {caseOk > 0.01 && <Label x={WX + WK * (LAID[0] - 48)} y={WY + WK * (LAID[1] - 96)} text="one case" size={24} color={TEAL} anchor="start" opacity={caseOk} />}
          {patch > 0.01 &&
            (() => {
              const px = lerp(560, wristS[0] + 104, smooth(patch));
              const py = wristS[1] - 6;
              const pw = s.get(scene.patchWord);
              return (
                <g opacity={clamp(patch * 2)}>
                  <rect x={px - PATCH_W / 2} y={py - 22} width={PATCH_W} height={44} rx={10} fill="#141922" stroke={INK} strokeWidth={2.5} />
                  {pw > 0.01 && (
                    <>
                      <clipPath id={`${ID}-patchword`}>
                        <rect x={px - PATCH_W / 2} y={py - 22} width={PATCH_W * pw} height={44} />
                      </clipPath>
                      <text x={px} y={py + 8.6} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={600} fill={INK} clipPath={`url(#${ID}-patchword)`}>
                        approach
                      </text>
                    </>
                  )}
                </g>
              );
            })()}
        </g>
      )}

      {/* the layers, top down */}
      {ladder > 0.01 && (
        <g opacity={ladder}>
          <line x1={LAD.x} x2={LAD.x} y1={RUNG_Y(0) - 26} y2={RUNG_Y(5) + 26} stroke="#4b5462" strokeWidth={4} strokeLinecap="round" />
          {RUNGS.map((name, i) => {
            const st = rungState(i);
            if (st.shown < 0.01) return null;
            const isCritic = i === 1;
            const col = isCritic && lit > 0.01 ? mix(INK, TEAL, lit) : st.touched ? INK : DIM;
            const op = (i === 5 ? 0.7 : 1) * st.shown;
            return (
              <g key={name} opacity={op} transform={`translate(${-10 * (1 - st.shown)},0)`}>
                <line x1={LAD.x - 14} x2={LAD.x + 14} y1={RUNG_Y(i)} y2={RUNG_Y(i)} stroke={col} strokeWidth={st.touched ? 5 : 3} strokeLinecap="round" />
                <Label x={LAD.x + 26} y={RUNG_Y(i) + 9} text={name} size={26} color={col} anchor="start" weight={isCritic && lit > 0.5 ? 700 : 550} />
              </g>
            );
          })}
          {(() => {
            const op = s.get(scene.glOp);
            if (op < 0.01) return null;
            const [name, what] = GLOSS[Math.round(s.get(scene.glIdx))];
            return (
              <text x={GLOSS_AT.x} y={GLOSS_AT.y} textAnchor="middle" fontFamily={FONT} fontSize={24} opacity={op}>
                <tspan fill={INK} fontWeight={700}>
                  {name}
                </tspan>{' '}
                <tspan fill="#c9d3df" fontWeight={500}>
                  {what}
                </tspan>
              </text>
            );
          })()}
          {probeOn > 0.01 && probe >= -0.5 && (
            <g opacity={probeOn}>
              <circle cx={LAD.x} cy={probeY} r={16} fill={TEAL} opacity={0.2} />
              <circle cx={LAD.x} cy={probeY} r={8} fill={lit > 0.5 ? TEAL : INK} />
            </g>
          )}
        </g>
      )}

      {/* unseen cases the nudge breaks */}
      {cases > 0.01 && (
        <g opacity={cases}>
          <text x={760} y={112} textAnchor="end" fontFamily={FONT} fontSize={26} fontWeight={600} fill={INK}>
            unseen cases
            <tspan fill={AMBER} opacity={clamp(casesBad * 2)}>: fail</tspan>
          </text>
          {[0, 1, 2, 3, 4].map((i) => (
            <Tile key={i} x={808 + i * 92} y={102} s={50} color={mix(SIGNAL, AMBER, stag(casesBad, i, 5, 0.5))} mark={i * 1.7} />
          ))}
        </g>
      )}

      {/* another task's gauge */}
      {g2 > 0.01 && (
        <g opacity={g2}>
          <Label x={930} y={176} text="cream cheese" size={28} color={INK} />
          <Gauge id={`${ID}-b`} x={930} top={200} bot={450} w={64} level={g2level} life={life + 3} marks={r90 > 0.5 ? [5] : []} />
          {r90 < 0.99 && <Label x={1090} y={360} text="5%" size={72} weight={750} opacity={1 - r90} />}
          {r90 > 0.01 && (
            <g opacity={r90}>
              <Label x={1090} y={258} text="5%" size={44} weight={650} color={DIM} />
              <path d="M1090,272 v22 m-8,-9 l8,9 l8,-9" fill="none" stroke={DIM} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              <Label x={1090} y={364} text="90%" size={80} weight={750} color={TEAL} />
            </g>
          )}
          <g opacity={clamp(p1 * 2) * (1 - 0.6 * p2)}>
            <Tag x={lerp(580, 700, smooth(p1))} y={290} text="release gate" size={24} color={AMBER} edge={AMBER} w={290} />
            <Label x={lerp(580, 700, smooth(p1))} y={336} text="when to let go" size={22} color={AMBER} weight={500} />
          </g>
          {/* the cause that was really wrong here, so this approach fix reads apart from the bottle's patch */}
          <g opacity={clamp(p2 * 2)} transform={`translate(${lerp(580, 700, smooth(p2))},398)`}>
            <rect x={-170} y={-40} width={340} height={80} rx={12} fill="#141922" stroke={TEAL} strokeWidth={2.5} />
            <text x={0} y={-8} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={700} fill={TEAL}>
              real cause:
            </text>
            <text x={0} y={24} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={500} fill={TEAL}>
              no progress before contact
            </text>
          </g>
        </g>
      )}

      {/* three tests */}
      {tests > 0.01 && (
        <g opacity={tests}>
          {STATIONS.map((st, k) => {
            const ok = clamp(pass - k);
            const base = k === 1 ? AMBER : SIGNAL;
            const col = mix(base, TEAL, ok);
            const shown = [s.get(scene.st0), s.get(scene.st1), s.get(scene.st2)][k];
            const named = [s.get(scene.st0), s.get(scene.st1Lbl), s.get(scene.st2Lbl)][k];
            if (shown < 0.01) return null;
            const tiles: Pt[] = st.n === 1 ? [[st.x, 330]] : [[st.x - 28, 302], [st.x + 28, 302], [st.x - 28, 358], [st.x + 28, 358]];
            return (
              <g key={st.name} opacity={shown}>
                {tiles.map((p, i) => (
                  <Tile key={i} x={p[0]} y={p[1]} s={48} color={col} mark={i + k * 2} lock={k === 2 && named > 0.5} />
                ))}
                <Label x={st.x} y={430} text={st.name} size={26} color={ok > 0.5 ? TEAL : INK} opacity={named} />
              </g>
            );
          })}
        </g>
      )}
      {rep > 0.01 && (
        <g opacity={clamp(rep * 2) * (1 - span(rep, 1.6, 2))}>
          <Tag x={repX} y={lerp(218, 300, clamp(rep - 1))} text="repair" size={24} color={TEAL} edge={TEAL} w={120} />
        </g>
      )}
      <SkillFolder x={780} y={318} s={1.3} files={files} opacity={folder} glow={span(rep, 1.6, 2) * (1 - files)} />
    </Camera>
  );
}
export const vizScene = () => scene;

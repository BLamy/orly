// The Dropped Bottle, chapter 2: a teal ring of code watches the hand; when the bottle slips it flashes amber, the
// orchestrator lets a recovery take over while the policy is paused, the arm regrips at a new angle, control returns
// only once the failure is cleared and the force on the bottle has settled, and at the end the bottle goes into the bowl.
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  ARM,
  Arm,
  Bench,
  Bottle,
  BOWL,
  BowlBack,
  BowlFront,
  Brain,
  CastDefs,
  CriticRing,
  DIM,
  INK,
  Label,
  MONO,
  Rail,
  SIGNAL,
  SLIDE_T,
  Shadow,
  TEAL,
  Tag,
  GripperGhost,
  armJoints,
  cableCurve,
  clamp,
  lerp,
  mix,
  pathD,
  quadAt,
  slipPose,
  smooth,
  span,
  stag,
} from './cast';
import type { ArmPose, Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'dropped-bottle-2';

// ── the stepped carry: one small move per check ──
const STEP_DUR = 0.6;
const STEP0 = (voice.on(0, 'every') % STEP_DUR) / STEP_DUR; // a step starts on "every"
const STEP = 9.5;
const CX0 = 200;
const HX_OFF = 30;
const HY = 290;
const T_CUT = voice.on(3, 'evidence holds up');
const T_HALT = T_CUT + 0.25;
const U_HALT = STEP0 + T_HALT / STEP_DUR;
const stepX = (u: number) => CX0 + STEP * (Math.floor(u) + smooth(u - Math.floor(u)));
const uAt = (t: number) => STEP0 + Math.min(t, T_HALT) / STEP_DUR;
/** the policy decides far less often than the critic checks: one pulse per four steps */
const BRAIN_PERIOD = 4 * STEP_DUR;

// ── the slip: the bottle slides out of the fingers for most of a second, then drops ──
const T_SLIP = voice.on(2, 'slips') - 0.05;
const SLOW = 0.9;
const slipTau = (r: number) => (r <= 0 ? 0 : r < SLOW ? SLIDE_T * (r / SLOW) ** 2 : SLIDE_T + (r - SLOW));
const X_RELEASE = stepX(uAt(T_SLIP + SLOW)) + HX_OFF;
const SLIP_SPEED = STEP / STEP_DUR;
const LANDED = slipPose(6, X_RELEASE, X_RELEASE, HY, SLIP_SPEED, { upright: true });
const BX = LANDED.x;
const BY = LANDED.y;
const CX_HALT = stepX(U_HALT);
const CX_BACK = BX - HX_OFF;
const GRIP_DROP = 30; // the new grip is lower on the bottle
const TILT = 12;
const BOWL_X = 990;
const BOWL_Y = 405;
const CX_BOWL = BOWL_X - HX_OFF;

// ── where the ring sits during the recovery, and what stands beside it ──
const RING_R: Pt = [CX_BACK + HX_OFF, HY - 8];
const SIDE_X = RING_R[0] - 236; // the budget, then the two chips, to the left of the ring
const SLOT_Y = 506;

// ── the gate ──
const GATE = { x: 1085, y: 222 };

// ── the simulated kitchen run with three repairs ──
const FLAG_T = [voice.on(9, 'lost grip'), voice.on(9, 'regrip'), voice.on(9, 'final placement')];
const RUN_T0 = voice.at(9) - 0.1;
const RUN_T1 = FLAG_T[2] + 1.0;
const RUN_FLAG_X = [600, 800, 1070];
const RUN = (() => {
  const pts: Pt[] = [];
  const base = (x: number) => 318 + 26 * Math.sin(((x - 150) / 1000) * Math.PI * 3);
  let x = 150;
  const loops = RUN_FLAG_X.slice(0, 2);
  const flagAt: number[] = [];
  while (x <= 1150) {
    pts.push([x, base(x) + (x > 1040 ? 40 * smooth((x - 1040) / 110) : 0)]);
    for (const lx of loops) {
      if (x < lx && x + 6 >= lx) {
        flagAt.push(pts.length);
        const cy = base(lx) - 30;
        for (let k = 0; k <= 24; k++) {
          const a = Math.PI / 2 - (k / 24) * Math.PI * 2;
          pts.push([lx + 30 * Math.cos(a), cy + 30 * Math.sin(a)]);
        }
      }
    }
    if (x < RUN_FLAG_X[2] && x + 6 >= RUN_FLAG_X[2]) flagAt.push(pts.length);
    x += 6;
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1];
  return { pts, cum, len, flagF: flagAt.map((i) => cum[i] / len), flagP: flagAt.map((i) => pts[i]) };
})();
const runAt = (f: number): { i: number; p: Pt } => {
  const L = clamp(f) * RUN.len;
  let i = 1;
  while (i < RUN.pts.length - 1 && RUN.cum[i] < L) i++;
  const a = RUN.pts[i - 1];
  const b = RUN.pts[i];
  const u = (L - RUN.cum[i - 1]) / Math.max(1e-6, RUN.cum[i] - RUN.cum[i - 1]);
  return { i, p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)] };
};
/** the run split into policy (grey) and repair (teal) stretches */
const RUN_PARTS = (() => {
  const marks = RUN.flagF.flatMap((f, k) => (k < 2 ? [f - 0.035, f + 0.06] : [f - 0.035, 1]));
  const edges = [0, ...marks, 1];
  const out: { a: number; b: number; repair: boolean }[] = [];
  for (let i = 0; i < edges.length - 1; i++) if (edges[i + 1] > edges[i]) out.push({ a: edges[i], b: edges[i + 1], repair: i % 2 === 1 });
  return out;
})();
const runSlice = (a: number, b: number): Pt[] => {
  if (b <= a) return [];
  const s = runAt(a);
  const e = runAt(b);
  return [s.p, ...RUN.pts.slice(s.i, e.i), e.p];
};
/** the regrip flag's two poses: the invalid one, then its replacement */
const REGRIP = { x: RUN.flagP[1][0], y: RUN.flagP[1][1] + 112 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 680, y: 350, k: 1.1 }, cameraInterp);
  const life = tl.channel('life', 0);
  const step = tl.channel('step', STEP0);
  const cxOv = tl.channel('cxOv', 0); // 0: stepping carriage; 1: the recovery's own x
  const cxR = tl.channel('cxR', CX_HALT);
  const hy = tl.channel('hy', HY);
  const gap = tl.channel('gap', 56);
  const tilt = tl.channel('tilt', 0);
  const drop = tl.channel('drop', 0);
  const held = tl.channel('held', 0); // the bottle is in the new grip
  const world = tl.channel('world', 1);
  const ring = tl.channel('ring', 0);
  const amber = tl.channel('amber', 0);
  const flash = tl.channel('flash', 0);
  const code = tl.channel('code', 0);
  const brainPulse = tl.channel('brainPulse', 0);
  const chk1 = tl.channel('chk1', 0);
  const chk2 = tl.channel('chk2', 0);
  const contact = tl.channel('contact', 0);
  const drift = tl.channel('drift', 0);
  const driftLbl = tl.channel('driftLbl', 0);
  const criticLbl = tl.channel('criticLbl', 0);
  const note = tl.channel('note', 0);
  const noteIn = tl.channel('noteIn', 0);
  const gate = tl.channel('gate', 0);
  const gateOpen = tl.channel('gateOpen', 0);
  const cut = tl.channel('cut', 0);
  const cutLbl = tl.channel('cutLbl', 0);
  const paused = tl.channel('paused', 0);
  const recLbl = tl.channel('recLbl', 0);
  const brake = tl.channel('brake', 0);
  const ghost = tl.channel('ghost', 0);
  const budgetOn = tl.channel('budgetOn', 0);
  const budget = tl.channel('budget', 1);
  const freeze = tl.channel('freeze', 0);
  const record = tl.channel('record', 0);
  const chips = tl.channel('chips', 0);
  const cleared = tl.channel('cleared', 0);
  const steady = tl.channel('steady', 0);
  const trem = tl.channel('trem', 0);
  const what = tl.channel('what', 0);
  const whatFall = tl.channel('whatFall', 0);
  const force = tl.channel('force', 0);
  const flat = tl.channel('flat', 0);
  const run = tl.channel('run', 0);
  const runName = tl.channel('runName', 0);
  const head = tl.channel('head', 0);
  const flags = tl.channel('flags', 0);
  const runLbl = tl.channel('runLbl', 0);
  const invalid = tl.channel('invalid', 0);
  const replaced = tl.channel('replaced', 0);
  const brainLit = tl.channel('brainLit', 0);
  const armDim = tl.channel('armDim', 0);
  const agent = tl.channel('agent', 0);
  const people = tl.channel('people', 0);
  const checkpoints = tl.channel('checkpoints', 0);
  const grasp = tl.channel('grasp', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 670, y: 346, k: 1.12 }, { at: 0, dur: voice.at(9), ease: ease.linear });

  // 0: the carry, one small move per step; a piece of code arrives beside the brain; the brain pulses slowly while
  //    the ring checks on every step
  tl.tween(step, U_HALT, { at: 0, dur: T_HALT, ease: ease.linear });
  tl.tween(ring, 1, { at: voice.on(0, 'piece of code') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(code, 1, { at: voice.on(0, 'code'), dur: 0.6, ease: ease.enter });
  tl.tween(brainPulse, 1, { at: voice.on(0, 'faster') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(brainPulse, 0, { at: voice.at(1) + 0.4, dur: 0.8, ease: ease.enter });

  // 1: are the fingers touching; is the bottle drifting; "critic" — each check written on its own word
  tl.tween(chk1, 1, { at: voice.on(1, 'fingers touching'), dur: 0.4, ease: ease.enter });
  tl.tween(contact, 1, { at: voice.on(1, 'fingers touching'), dur: 0.4, ease: ease.enter });
  tl.tween(chk2, 1, { at: voice.on(1, 'drifting'), dur: 0.4, ease: ease.enter });
  tl.tween(driftLbl, 1, { at: voice.on(1, 'drifting'), dur: 0.4, ease: ease.enter });
  tl.tween(drift, 1, { at: voice.on(1, 'drifting'), dur: 0.45, ease: ease.move });
  tl.tween(drift, 0, { at: voice.on(1, 'drifting') + 1.1, dur: 0.6, ease: ease.move });
  tl.tween(driftLbl, 0, { at: voice.on(1, 'critic') - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(criticLbl, 1, { at: voice.on(1, 'critic'), dur: 0.5, ease: ease.enter });

  // 2: the bottle slides out of the fingers; only then does the ring flash; a note with its evidence goes up
  tl.tween(drop, 9, { at: T_SLIP, dur: 9, ease: ease.linear });
  tl.tween(contact, 0, { at: T_SLIP + SLOW * 0.6, dur: 0.3, ease: ease.enter });
  tl.tween(gap, 16, { at: T_SLIP + SLOW, dur: 0.3, ease: ease.enter });
  const tSees = Math.max(voice.on(2, 'sees'), T_SLIP + SLOW);
  tl.tween(amber, 1, { at: tSees, dur: 0.15, ease: ease.enter });
  tl.tween(flash, 1, { at: tSees, dur: 1.6, ease: ease.linear });
  tl.tween(code, 0, { at: voice.on(2, 'note') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(note, 1, { at: voice.on(2, 'note') - 0.1, dur: 1.4, ease: ease.move });

  // 3: the orchestrator, an AI model, reads the note; the evidence holds; the policy is cut off and paused
  tl.tween(gate, 1, { at: voice.on(3, 'orchestrator') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(noteIn, 1, { at: voice.on(3, 'reads'), dur: 0.9, ease: ease.move });
  tl.tween(gateOpen, 1, { at: T_CUT, dur: 0.6, ease: ease.move });
  tl.tween(cut, 1, { at: T_CUT + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cutLbl, 1, { at: T_CUT + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(paused, 1, { at: T_CUT + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(cutLbl, 0, { at: voice.at(4) + 0.8, dur: 0.5, ease: ease.enter });

  // 4: the recovery: stop, let go, back up, reach for the bottle
  tl.tween(gate, 0, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(criticLbl, 0, { at: voice.on(4, 'recovery') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(recLbl, 1, { at: voice.on(4, 'recovery'), dur: 0.5, ease: ease.enter });
  tl.tween(brake, 1, { at: voice.on(4, 'stops'), dur: 0.6, ease: ease.linear });
  tl.tween(gap, 92, { at: voice.on(4, 'lets go'), dur: 0.45, ease: ease.enter });
  tl.set(cxOv, 1, voice.on(4, 'backs up') - 0.01);
  tl.tween(cxR, CX_BACK, { at: voice.on(4, 'backs up'), dur: 1.1, ease: ease.move });
  tl.tween(hy, BY - 40, { at: voice.on(4, 'picks the bottle up'), dur: 0.9, ease: ease.move });

  // 5: a different grip, not the one that slipped
  tl.tween(ghost, 1, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  const tGrip = voice.on(5, 'different grip');
  tl.tween(hy, BY + GRIP_DROP, { at: tGrip, dur: 0.6, ease: ease.move });
  tl.tween(tilt, TILT, { at: tGrip, dur: 0.6, ease: ease.move });
  tl.tween(gap, 56, { at: tGrip + 0.55, dur: 0.3, ease: ease.enter });
  tl.set(held, 1, tGrip + 0.85);
  tl.tween(contact, 1, { at: tGrip + 0.85, dur: 0.3, ease: ease.enter });
  tl.tween(hy, HY, { at: voice.on(5, 'once') - 0.3, dur: 1.1, ease: ease.move });
  tl.tween(ghost, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.enter });

  // 6: a retry budget that drains as tries fail; when it is empty the arm freezes and a failure record is filed
  tl.tween(budgetOn, 1, { at: voice.on(6, 'retries'), dur: 0.5, ease: ease.enter });
  const tFail = voice.on(6, 'failed tries');
  const tGive = voice.on(6, 'gives up');
  tl.tween(budget, 2 / 3, { at: tFail, dur: 0.3, ease: ease.enter });
  tl.tween(budget, 1 / 3, { at: lerp(tFail, tGive, 0.5), dur: 0.3, ease: ease.enter });
  tl.tween(budget, 0, { at: tGive, dur: 0.3, ease: ease.enter });
  tl.tween(freeze, 1, { at: tGive, dur: 0.3, ease: ease.enter });
  tl.tween(record, 1, { at: voice.on(6, 'records') - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(budgetOn, 0, { at: voice.at(7) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(freeze, 0, { at: voice.at(7) - 0.1, dur: 0.5, ease: ease.enter });

  // 7: control comes back only when the failure is cleared and the grip is steady: two chips, one at a time
  tl.tween(chips, 1, { at: voice.at(7) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(trem, 1, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(cleared, 1, { at: voice.on(7, 'cleared'), dur: 0.5, ease: ease.enter });
  tl.tween(amber, 0, { at: voice.on(7, 'cleared'), dur: 0.5, ease: ease.enter });

  // 8: handed back shaky, it would fail again; the recovery keeps control until the force on the bottle settles;
  //    then the grip is steady, the policy wakes and the arm carries on
  tl.tween(what, 1, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(whatFall, 3, { at: voice.on(8, 'shaky') + 0.3, dur: 3, ease: ease.linear });
  tl.tween(what, 0, { at: voice.on(8, 'second failure'), dur: 0.7, ease: ease.enter });
  tl.tween(force, 1, { at: voice.on(8, 'So') - 0.1, dur: 0.5, ease: ease.enter });
  const tSettle = voice.on(8, 'settle');
  tl.tween(flat, 1, { at: voice.on(8, 'control stays'), dur: tSettle - voice.on(8, 'control stays'), ease: ease.linear });
  tl.tween(trem, 0, { at: tSettle - 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(steady, 1, { at: tSettle, dur: 0.4, ease: ease.enter });
  tl.tween(paused, 0, { at: tSettle + 0.25, dur: 0.4, ease: ease.enter });
  tl.tween(cut, 0, { at: tSettle + 0.25, dur: 0.5, ease: ease.move });
  tl.tween(recLbl, 0, { at: tSettle + 0.25, dur: 0.4, ease: ease.enter });
  tl.tween(force, 0, { at: tSettle + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(cxR, CX_BACK + 70, { at: tSettle + 0.45, dur: 1.4, ease: ease.linear });

  // 9: one simulated run, three repairs, the policy driving in between
  tl.tween(world, 0, { at: voice.at(9) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(chips, 0, { at: voice.at(9) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(run, 1, { at: voice.at(9), dur: 0.4, ease: ease.enter });
  tl.tween(runName, 1, { at: voice.on(9, 'simulated'), dur: 0.5, ease: ease.enter });
  tl.tween(head, RUN.flagF[0], { at: RUN_T0, dur: FLAG_T[0] - RUN_T0, ease: ease.linear });
  tl.tween(head, RUN.flagF[1], { at: FLAG_T[0], dur: FLAG_T[1] - FLAG_T[0], ease: ease.linear });
  tl.tween(head, RUN.flagF[2], { at: FLAG_T[1], dur: FLAG_T[2] - FLAG_T[1], ease: ease.linear });
  tl.tween(head, 1, { at: FLAG_T[2], dur: RUN_T1 - FLAG_T[2], ease: ease.linear });
  tl.tween(runLbl, 1, { at: voice.on(9, 'three times'), dur: 0.5, ease: ease.enter });
  tl.tween(flags, 1, { at: FLAG_T[0], dur: 0.4, ease: ease.enter });
  tl.tween(flags, 2, { at: FLAG_T[1], dur: 0.4, ease: ease.enter });
  tl.tween(invalid, 1, { at: voice.on(9, 'invalid'), dur: 0.5, ease: ease.enter });
  tl.tween(replaced, 1, { at: voice.on(9, 'replaced'), dur: 0.5, ease: ease.enter });
  tl.tween(flags, 3, { at: FLAG_T[2], dur: 0.4, ease: ease.enter });
  tl.tween(brainLit, 1, { at: voice.on(9, 'brain'), dur: 0.5, ease: ease.enter });

  // 10: back to the bench; between runs an AI agent writes the code from failures (the arm waits); people set the
  //     checkpoints; repairs can call GraspGen; the bottle goes into the bowl
  tl.tween(run, 0, { at: voice.at(10) - 0.3, dur: 0.7, ease: ease.enter });
  tl.set(cxR, CX_BOWL, voice.at(10) - 0.3);
  tl.set(hy, HY, voice.at(10) - 0.3);
  tl.set(armDim, 1, voice.at(10) - 0.3);
  tl.tween(world, 1, { at: voice.at(10) - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(agent, 1, { at: voice.on(10, 'AI agent'), dur: 0.6, ease: ease.enter });
  tl.tween(people, 1, { at: voice.on(10, 'People'), dur: 0.5, ease: ease.enter });
  tl.tween(checkpoints, 1, { at: voice.on(10, 'checkpoints'), dur: 0.7, ease: ease.move });
  tl.tween(armDim, 0, { at: voice.on(10, 'Repairs'), dur: 0.6, ease: ease.enter });
  tl.tween(grasp, 1, { at: voice.on(10, 'GraspGen'), dur: 0.6, ease: ease.enter });
  tl.tween(hy, 372, { at: voice.on(10, 'Repairs') + 0.3, dur: 1.8, ease: ease.move });
  tl.tween(gap, 70, { at: voice.on(10, 'which'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, step, cxOv, cxR, hy, gap, tilt, drop, held, world, ring, amber, flash, code, brainPulse, chk1, chk2,
    contact, drift, driftLbl, criticLbl, note, noteIn, gate, gateOpen, cut, cutLbl, paused, recLbl, brake, ghost,
    budgetOn, budget, freeze, record, chips, cleared, steady, trem, what, whatFall, force, flat, run, runName, head,
    flags, runLbl, invalid, replaced, brainLit, armDim, agent, people, checkpoints, grasp,
  };
}
const scene = buildScene();

function Cable({ cx, W, cut, pulse }: { cx: number; W: Pt; cut: number; pulse: number | null }) {
  const c = cableCurve(cx, 110, W);
  const N = 40;
  const pts = Array.from({ length: N + 1 }, (_, i) => quadAt(c, i / N));
  const gapHalf = 0.2 * cut;
  const upper = pts.filter((_, i) => i / N <= 0.5 - gapHalf);
  const lower = pts.filter((_, i) => i / N >= 0.5 + gapHalf);
  const dash = cut > 0.05 ? '3 7' : undefined;
  const stroke = cut > 0.05 ? DIM : '#4b5462';
  return (
    <g>
      <path d={pathD(upper)} fill="none" stroke={stroke} strokeWidth={cut > 0.05 ? 3 : 5} strokeLinecap="round" strokeDasharray={dash} />
      <path d={pathD(lower)} fill="none" stroke={stroke} strokeWidth={cut > 0.05 ? 3 : 5} strokeLinecap="round" strokeDasharray={dash} />
      {cut > 0.05 && upper.length > 0 && lower.length > 0 && (
        <g opacity={cut}>
          <circle cx={upper[upper.length - 1][0]} cy={upper[upper.length - 1][1]} r={5} fill="none" stroke={AMBER} strokeWidth={2.5} />
          <circle cx={lower[0][0]} cy={lower[0][1]} r={5} fill="none" stroke={AMBER} strokeWidth={2.5} />
        </g>
      )}
      {pulse !== null && cut < 0.05 && (() => {
        const p = quadAt(c, pulse);
        return (
          <g>
            <circle cx={p[0]} cy={p[1]} r={10} fill={INK} opacity={0.16} />
            <circle cx={p[0]} cy={p[1]} r={4.5} fill={INK} />
          </g>
        );
      })()}
    </g>
  );
}

/** The critic's note: what it saw, and what it suggests. */
function NoteCard({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <rect x={-142} y={-40} width={284} height={80} rx={12} fill="#1a1508" stroke={AMBER} strokeWidth={2.5} />
      <text x={-124} y={-8} fontFamily={MONO} fontSize={22} fontWeight={600} fill={AMBER}>
        evidence: grip lost
      </text>
      <text x={-124} y={25} fontFamily={MONO} fontSize={22} fill={INK}>
        suggests: recovery
      </text>
    </g>
  );
}

/** A tiny AI-model mark: three nodes, wired. */
function ModelIcon({ x, y, color = INK }: { x: number; y: number; color?: string }) {
  const n: Pt[] = [
    [-8, -8],
    [-8, 8],
    [9, 0],
  ];
  return (
    <g transform={`translate(${x},${y})`}>
      <circle r={19} fill="#121820" stroke={color} strokeWidth={2} />
      <path d={`M${n[0]}L${n[2]}M${n[1]}L${n[2]}M${n[0]}L${n[1]}`} stroke={color} strokeWidth={1.8} />
      {n.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r={3.6} fill={color} />
      ))}
    </g>
  );
}

/** A grasp pose, drawn small: a wrist, a palm and two fingers around (x, y). */
function MiniGrip({ x, y, tilt = 0, color, dashed = false }: { x: number; y: number; tilt?: number; color: string; dashed?: boolean }) {
  const st = dashed
    ? { fill: 'none', stroke: color, strokeWidth: 3, strokeDasharray: '5 4' }
    : { fill: color, fillOpacity: 0.25, stroke: color, strokeWidth: 3 };
  return (
    <g transform={`translate(${x},${y}) rotate(${tilt})`}>
      <line x1={0} x2={0} y1={-44} y2={-26} stroke={color} strokeWidth={4} strokeLinecap="round" strokeDasharray={dashed ? '5 4' : undefined} />
      <rect x={-28} y={-26} width={56} height={10} rx={3} {...st} />
      <rect x={-28} y={-16} width={9} height={38} rx={3} {...st} />
      <rect x={19} y={-16} width={9} height={38} rx={3} {...st} />
    </g>
  );
}

/** A small item in a small gripper: what the simulated run carries. */
function Item({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <circle r={24} fill={TEAL} opacity={0.12} />
      <rect x={-13} y={-14} width={26} height={5} rx={2} fill={ARM} />
      <line x1={0} x2={0} y1={-26} y2={-14} stroke={ARM} strokeWidth={3} />
      <rect x={-13} y={-11} width={4} height={18} rx={2} fill={ARM} />
      <rect x={9} y={-11} width={4} height={18} rx={2} fill={ARM} />
      <rect x={-8} y={-6} width={16} height={16} rx={3} fill="#d59b5a" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const u = s.get(scene.step);
  const cxOv = s.get(scene.cxOv);
  const cx = cxOv > 0.5 ? s.get(scene.cxR) : stepX(u);
  const freeze = s.get(scene.freeze);
  const trem = s.get(scene.trem);
  const shake = trem * 2.4 * Math.sin(life * 41) * (1 - freeze);
  const brake = s.get(scene.brake);
  const jolt = brake > 0 && brake < 1 ? 4 * Math.sin(brake * Math.PI * 3) * (1 - brake) : 0;
  const armDim = s.get(scene.armDim);
  const swayY = 1.6 * Math.sin(life * 1.1 + 1) * (1 - freeze) * (1 - armDim);
  const hx = cx + HX_OFF + jolt;
  const hy = s.get(scene.hy) + swayY;
  const tilt = s.get(scene.tilt);
  const pose: ArmPose = { cx, hx, hy, gap: s.get(scene.gap), tilt };
  const { W } = armJoints(pose);
  const drop = s.get(scene.drop);
  const held = s.get(scene.held);
  const driftU = s.get(scene.drift);
  let bottle = { x: hx, y: hy + 16 * driftU, angle: 0 };
  if (held > 0.5) bottle = { x: hx, y: hy - GRIP_DROP, angle: trem * 1.6 * Math.sin(life * 37) * (1 - freeze) };
  else if (drop > 0) bottle = slipPose(slipTau(drop), hx, X_RELEASE, HY, SLIP_SPEED, { upright: true });
  const world = s.get(scene.world);
  const stepping = u < U_HALT - 0.001 && life < T_HALT;
  const beat = stepping ? Math.exp(-(u - Math.floor(u)) * 5) : 0;
  const ring = s.get(scene.ring);
  const flash = s.get(scene.flash);
  const blink = flash > 0 && flash < 1 ? 0.5 + 0.5 * Math.cos(flash * Math.PI * 6) : 1;
  const amber = s.get(scene.amber);
  const ringX = hx;
  const ringY = hy - 8;
  const cut = s.get(scene.cut);
  const paused = s.get(scene.paused);
  // the policy's own, slower rhythm: a pulse down the cable and a glow on the box, once per four checks
  const brainPhase = (life / BRAIN_PERIOD) % 1;
  const pulse = life > 0.3 && cut < 0.05 && paused < 0.05 && (stepping || life > T_CUT + 1) ? brainPhase : null;
  const brainPulse = s.get(scene.brainPulse);
  const brainGlow = brainPulse * Math.exp(-brainPhase * 3.2);

  const code = s.get(scene.code);
  const chk1 = s.get(scene.chk1);
  const chk2 = s.get(scene.chk2);
  const contact = s.get(scene.contact);
  const driftLbl = s.get(scene.driftLbl);
  const criticLbl = s.get(scene.criticLbl);
  const note = s.get(scene.note);
  const noteIn = s.get(scene.noteIn);
  const gate = s.get(scene.gate);
  const gateOpen = s.get(scene.gateOpen);
  const cutLbl = s.get(scene.cutLbl);
  const recLbl = s.get(scene.recLbl);
  const ghost = s.get(scene.ghost);
  const budgetOn = s.get(scene.budgetOn);
  const budget = s.get(scene.budget);
  const record = s.get(scene.record);
  const chips = s.get(scene.chips);
  const cleared = s.get(scene.cleared);
  const steady = s.get(scene.steady);
  const what = s.get(scene.what);
  const whatFall = s.get(scene.whatFall);
  const force = s.get(scene.force);
  const flat = s.get(scene.flat);
  const run = s.get(scene.run);
  const head = s.get(scene.head);
  const flags = s.get(scene.flags);
  const runLbl = s.get(scene.runLbl);
  const runName = s.get(scene.runName);
  const invalid = s.get(scene.invalid);
  const replaced = s.get(scene.replaced);
  const brainLit = s.get(scene.brainLit);
  const agent = s.get(scene.agent);
  const people = s.get(scene.people);
  const checkpoints = s.get(scene.checkpoints);
  const grasp = s.get(scene.grasp);
  const slipped = drop > SLOW * 0.8 && held < 0.5;

  // the code card beside the ring: the critic's two checks, each written on its own word
  const card = { x: ringX + 88, y: ringY - 78 };
  // the note's path: up out of the ring, then into the gate
  const noteStart: Pt = [ringX + 40, ringY - 70];
  const noteUp: Pt = [ringX + 190, 176];
  const noteP: Pt = noteIn > 0 ? [lerp(noteUp[0], GATE.x, noteIn), lerp(noteUp[1], GATE.y, noteIn)] : [lerp(noteStart[0], noteUp[0], note), lerp(noteStart[1], noteUp[1], note)];
  const noteOp = note > 0 ? Math.min(1, note * 4) * (1 - span(noteIn, 0.7, 1)) : 0;
  const noteScale = lerp(1, 0.45, span(noteIn, 0.3, 1));

  // the what-if arm, handed back shaky
  const wOff = 235;
  const wPose: ArmPose = { cx: cx + wOff, hx: hx + wOff + 2.6 * Math.sin(life * 39), hy, gap: 56 + 3 * Math.sin(life * 45), tilt };
  const wBottle =
    whatFall > 0
      ? slipPose(whatFall, wPose.hx, hx + wOff, hy - GRIP_DROP, 30)
      : { x: wPose.hx, y: hy - GRIP_DROP, angle: 3 * Math.sin(life * 33) };

  const cable = cableCurve(cx, 110, W);
  const cutMid = quadAt(cable, 0.5);
  const ringGrey = freeze * (budget < 0.05 ? 1 : 0);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <defs>
        <clipPath id={`${ID}-slot`}>
          <rect x={SIDE_X - 140} y={0} width={280} height={SLOT_Y} />
        </clipPath>
      </defs>

      {world > 0.01 && (
        <g opacity={world}>
          <Bench id={ID} />
          <Rail />
          <Shadow x={BOWL_X} w={150} />
          <Shadow x={bottle.x} w={70} opacity={clamp((bottle.y - 300) / 60) * (held > 0.5 ? 0 : 1)} />
          <BowlBack id={ID} x={BOWL_X} y={BOWL_Y} />
          <g opacity={1 - 0.55 * armDim}>
            <Bottle id={ID} x={bottle.x} y={bottle.y} angle={bottle.angle} />
          </g>
          <BowlFront id={ID} x={BOWL_X} y={BOWL_Y} />

          {/* the first grip, crossed out */}
          {ghost > 0.01 && (
            <g opacity={ghost}>
              <Bottle id={ID} x={BX - 150} y={BY} ghost tint={DIM} />
              <GripperGhost x={BX - 150} y={BY} gap={56} color={INK} />
              <path d={`M${BX - 182},${BY - 60} l64,64 M${BX - 118},${BY - 60} l-64,64`} stroke={AMBER} strokeWidth={6} strokeLinecap="round" />
            </g>
          )}

          {/* the what-if: handed back while shaking */}
          {what > 0.01 && (
            <g opacity={what * 0.85}>
              <Arm pose={wPose} ghost />
              <Bottle id={ID} x={wBottle.x} y={wBottle.y} angle={wBottle.angle} ghost tint={AMBER} />
              <Label x={hx + wOff + 64} y={hy + 6} text="too early" size={28} color={AMBER} anchor="start" />
            </g>
          )}

          <g opacity={1 - 0.55 * armDim}>
            <Cable cx={cx} W={W} cut={cut} pulse={pulse} />
            {cut > 0.05 && cut < 0.95 && life < T_CUT + 1.5 && <circle cx={cutMid[0]} cy={cutMid[1]} r={14 * (1 - cut) + 4} fill={AMBER} opacity={0.8 * (1 - cut)} />}
            <Arm pose={pose} shake={shake} />
            <Brain x={cx} label={1} glow={brainGlow} dim={paused} />
          </g>
          <Label x={cx + 84} y={97} text="paused" size={24} color={DIM} anchor="start" weight={600} opacity={paused} />
          <Label x={cutMid[0] + 20} y={cutMid[1] + 6} text="brain's control" size={24} color={DIM} anchor="start" weight={600} opacity={cutLbl} />

          {/* contact marks on the fingers, and the drift line */}
          {contact > 0.01 &&
            ([-1, 1] as const).map((side) => {
              const fx = hx + side * (pose.gap / 2 + 2);
              return <circle key={side} cx={fx} cy={hy + 4} r={6} fill={TEAL} opacity={contact} />;
            })}
          {driftLbl > 0.01 && (
            <g opacity={driftLbl}>
              <line x1={hx + 52} x2={hx + 52} y1={hy - 30} y2={bottle.y - 14} stroke={TEAL} strokeWidth={3} strokeDasharray={driftU > 0.2 ? '4 4' : undefined} />
              <line x1={hx + 44} x2={hx + 60} y1={hy - 30} y2={hy - 30} stroke={TEAL} strokeWidth={3} strokeLinecap="round" />
              <line x1={hx + 30} x2={hx + 60} y1={bottle.y - 14} y2={bottle.y - 14} stroke={TEAL} strokeWidth={3} strokeLinecap="round" />
            </g>
          )}

          <g opacity={1 - 0.55 * armDim}>
            <CriticRing x={ringX} y={ringY} amber={amber * (flash > 0 && flash < 1 ? blink : 1)} opacity={ring * (1 - 0.6 * ringGrey)} beat={beat} />
          </g>
          <Label x={ringX + 84} y={ringY + 58} text="critic" size={32} color={TEAL} anchor="start" opacity={criticLbl} weight={700} />
          <Label x={ringX + 84} y={ringY + 58} text="recovery" size={32} color={TEAL} anchor="start" opacity={recLbl} weight={700} />

          {/* the code card: grey lines of code, each becoming a check on its word */}
          {code > 0.01 && (
            <g opacity={code} transform={`translate(${card.x},${card.y})`}>
              <rect x={0} y={0} width={200} height={84} rx={10} fill="#10161d" stroke={TEAL} strokeOpacity={0.6} strokeWidth={2} />
              {[
                { t: 'touching?', on: chk1, bad: slipped, w: 120 },
                { t: 'drifting?', on: chk2, bad: false, w: 96 },
              ].map((r, i) => (
                <g key={r.t} transform={`translate(16,${30 + i * 34})`}>
                  <rect x={0} y={-12} width={r.w + 40} height={9} rx={4} fill={SIGNAL} opacity={0.35 * (1 - r.on)} />
                  <g opacity={r.on}>
                    <circle cx={6} cy={-7} r={6} fill={r.bad ? AMBER : TEAL} opacity={0.25 + 0.75 * Math.max(0.4 + 0.6 * beat, r.bad ? 1 : 0)} />
                    <text x={22} y={0} fontFamily={MONO} fontSize={22} fill={r.bad ? AMBER : INK}>
                      {r.t}
                    </text>
                  </g>
                </g>
              ))}
            </g>
          )}

          {/* the note */}
          {noteOp > 0.01 && (
            <g transform={`translate(${noteP[0]},${noteP[1]}) scale(${noteScale}) translate(${-noteP[0]},${-noteP[1]})`}>
              <NoteCard x={noteP[0]} y={noteP[1]} opacity={noteOp} />
            </g>
          )}

          {/* the gate: an AI model that reads the note */}
          {gate > 0.01 && (
            <g opacity={gate} transform={`translate(${GATE.x},${GATE.y})`}>
              <rect x={-62} y={-50} width={124} height={100} rx={14} fill="#121820" stroke={mix(DIM, TEAL, gateOpen)} strokeWidth={3} />
              <rect x={-52 - 22 * gateOpen} y={-38} width={50} height={76} rx={6} fill={mix('#2a313c', '#16413f', gateOpen)} stroke={mix(DIM, TEAL, gateOpen)} strokeWidth={2} />
              <rect x={2 + 22 * gateOpen} y={-38} width={50} height={76} rx={6} fill={mix('#2a313c', '#16413f', gateOpen)} stroke={mix(DIM, TEAL, gateOpen)} strokeWidth={2} />
              {gateOpen > 0.3 && <path d="M-14,2 l10,10 l20,-22" fill="none" stroke={TEAL} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={span(gateOpen, 0.3, 1)} />}
              <ModelIcon x={-110} y={-77} />
              <Label x={8} y={-68} text="orchestrator" size={28} color={INK} />
            </g>
          )}

          {/* the retry budget: a bar that drains as tries fail */}
          {budgetOn > 0.01 && (
            <g opacity={budgetOn}>
              <Label x={SIDE_X} y={RING_R[1] - 46} text="retry budget" size={26} color={INK} />
              <rect x={SIDE_X - 90} y={RING_R[1] - 26} width={180} height={18} rx={9} fill="#1b2029" stroke={DIM} strokeOpacity={0.6} strokeWidth={1.5} />
              {budget > 0.005 && <rect x={SIDE_X - 90} y={RING_R[1] - 26} width={180 * budget} height={18} rx={9} fill={budget > 0.4 ? TEAL : AMBER} />}
              <rect x={SIDE_X - 110} y={SLOT_Y - 4} width={220} height={8} rx={4} fill="#05070a" stroke="#5d6676" strokeWidth={1.5} />
            </g>
          )}
          {record > 0.01 && record < 0.999 && (
            <g clipPath={`url(#${ID}-slot)`}>
              <Tag x={SIDE_X} y={lerp(RING_R[1] + 30, SLOT_Y + 40, smooth(record))} text="failure record" color={AMBER} edge={AMBER} size={24} />
            </g>
          )}

          {/* the two conditions for handing control back */}
          {chips > 0.01 && (
            <g opacity={chips}>
              <g opacity={1 - cleared}>
                <Tag x={SIDE_X} y={RING_R[1] - 34} text="failure" color={AMBER} edge={AMBER} size={26} w={190} />
              </g>
              <g opacity={cleared}>
                <Tag x={SIDE_X} y={RING_R[1] - 34} text="cleared" color={TEAL} edge={TEAL} size={26} w={190} />
              </g>
              <Tag x={SIDE_X} y={RING_R[1] + 32} text="grip steady" color={mix('#6b7585', TEAL, steady)} edge={mix('#4b5462', TEAL, steady)} size={26} w={190} />
            </g>
          )}

          {/* the force on the bottle, settling */}
          {force > 0.01 && (
            <g opacity={force} transform={`translate(${RING_R[0] + 96},${RING_R[1] - 10})`}>
              <Label x={86} y={-34} text="force on the bottle" size={26} color={INK} />
              <rect x={0} y={-20} width={172} height={44} rx={8} fill="#10161d" stroke={DIM} strokeOpacity={0.5} strokeWidth={1.5} />
              <path
                d={pathD(
                  Array.from({ length: 70 }, (_, i): Pt => {
                    const x = 6 + i * 2.3;
                    const decay = (1 - flat) * Math.exp(-i / 90);
                    return [x, 2 + 15 * decay * Math.sin(i * 0.55 - life * 9)];
                  }),
                )}
                fill="none"
                stroke={flat > 0.98 ? TEAL : INK}
                strokeWidth={2.5}
              />
            </g>
          )}

          {/* between runs, an AI agent writes the code from failed attempts */}
          {agent > 0.01 && (
            <g opacity={agent}>
              <Label x={250} y={272} text="AI agent" size={30} color={INK} weight={700} />
              <g transform="translate(250,365)">
                {[0, 1, 2, 3].map((i) => (
                  <rect key={i} x={30 + i * 5} y={-8 - i * 9} width={70} height={46} rx={5} fill="#1a1410" stroke={AMBER} strokeWidth={2} opacity={0.9} />
                ))}
                <rect x={-95} y={-50} width={96} height={120} rx={8} fill="#161c25" stroke={INK} strokeWidth={2.5} />
                {[0, 1, 2, 3, 4].map((i) => (
                  <line key={i} x1={-80} x2={-80 + 64 * clamp(agent * 1.4 - i * 0.12)} y1={-28 + i * 20} y2={-28 + i * 20} stroke={DIM} strokeWidth={2.5} />
                ))}
                <g transform={`translate(${62 + 6 * Math.sin(life * 1.3)},${-6 + 4 * Math.cos(life * 1.1)})`}>
                  <circle cx={0} cy={0} r={26} fill="#ffffff" fillOpacity={0.06} stroke={INK} strokeWidth={4} />
                  <line x1={18} y1={18} x2={40} y2={40} stroke={INK} strokeWidth={7} strokeLinecap="round" />
                </g>
              </g>
            </g>
          )}
          {people > 0.01 && (
            <g opacity={people}>
              <Label x={560} y={272} text="people" size={30} color={INK} weight={700} />
              <g opacity={clamp(checkpoints * 1.5)}>
                <Tag x={lerp(500, 560, checkpoints)} y={332} text="checkpoints" size={26} edge={INK} w={210} />
              </g>
            </g>
          )}
          {grasp > 0.01 && (
            <g opacity={grasp}>
              <path d={`M${680 + 170},${180} Q${900},${190} ${hx - 64},${hy - 30}`} fill="none" stroke={TEAL} strokeWidth={2} strokeDasharray="4 6" />
              <Tag x={lerp(640, 680, grasp)} y={180} text="GraspGen · makes grasps" size={24} color={INK} edge={TEAL} w={340} />
            </g>
          )}
        </g>
      )}

      {/* the simulated run: grey where the policy drives, teal where a repair stepped in */}
      {run > 0.01 && (
        <g opacity={run}>
          <path d={pathD(RUN.pts)} fill="none" stroke={SIGNAL} strokeOpacity={0.22} strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" />
          {(() => {
            const e = RUN.pts[RUN.pts.length - 1];
            return (
              <g transform={`translate(${e[0]},${e[1] + 22})`} opacity={0.9}>
                <ellipse cx={0} cy={0} rx={38} ry={6} fill="#a99d84" />
                <path d="M-38,0 C-38,18 -20,26 -10,26 L10,26 C20,26 38,18 38,0 A38,6 0 0 1 -38,0 Z" fill={BOWL} />
              </g>
            );
          })()}
          {RUN_PARTS.map((part, i) => {
            const pts = runSlice(part.a, Math.min(part.b, head));
            if (pts.length < 2) return null;
            return (
              <g key={i}>
                <path d={pathD(pts)} fill="none" stroke={part.repair ? TEAL : SIGNAL} strokeOpacity={part.repair ? 0.2 : 0.07} strokeWidth={part.repair ? 22 : 18} strokeLinecap="round" strokeLinejoin="round" />
                <path
                  d={pathD(pts)}
                  fill="none"
                  stroke={part.repair ? TEAL : mix('#6b7585', SIGNAL, brainLit)}
                  strokeWidth={part.repair ? 8 : 6 + 1.5 * brainLit}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
          {RUN.flagP.map((p, k) => {
            const f = clamp(flags - k);
            if (f < 0.01) return null;
            const names = ['lost grip', 'regrip', 'placement'];
            const top = k < 2 ? p[1] - 66 : p[1] - 6;
            return (
              <g key={k} opacity={f}>
                <line x1={p[0]} x2={p[0]} y1={top} y2={top - 44 * f} stroke={INK} strokeWidth={3} strokeLinecap="round" />
                <path d={`M${p[0]},${top - 44 * f} l32,10 l-32,10 Z`} fill={AMBER} />
                <Label x={p[0]} y={k < 2 ? p[1] + 50 : top - 62} text={names[k]} size={26} color={AMBER} />
              </g>
            );
          })}
          {/* the regrip: an invalid pose, crossed out, and the pose that replaced it */}
          {invalid > 0.01 && (
            <g opacity={invalid}>
              <MiniGrip x={REGRIP.x - 58} y={REGRIP.y} tilt={-30} color={AMBER} dashed />
              <path d={`M${REGRIP.x - 86},${REGRIP.y - 44} l56,56 M${REGRIP.x - 30},${REGRIP.y - 44} l-56,56`} stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
              <Label x={REGRIP.x - 58} y={REGRIP.y + 56} text="invalid" size={24} color={AMBER} />
            </g>
          )}
          {replaced > 0.01 && (
            <g opacity={replaced}>
              <MiniGrip x={REGRIP.x + 58} y={REGRIP.y} tilt={0} color={TEAL} />
              <Label x={REGRIP.x + 58} y={REGRIP.y + 56} text="new pose" size={24} color={TEAL} />
            </g>
          )}
          {head > 0.001 && (() => {
            const h = runAt(head).p;
            return (
              <g transform={`translate(${h[0]},${h[1]}) scale(1.35)`}>
                <Item x={0} y={0} />
              </g>
            );
          })()}
          <Label x={640} y={122} text="3 interventions" size={42} color={INK} weight={700} opacity={runLbl} />
          <Label x={330} y={276} text="policy" size={28} color={SIGNAL} opacity={brainLit} weight={700} />
          <Label x={150} y={420} text="simulated kitchen run" size={24} color={DIM} anchor="start" weight={500} opacity={runName} />
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;

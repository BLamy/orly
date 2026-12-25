// The Work Map, chapter 3: the map's empty tags fill in as steps really happen. In PatchBoard a patch waits at a gate
// as a proposal until the checker ticks three checks, then drops into the record. Checking gets its own dot. When
// the test fails, light walks back along the threads to the three branches and the other jobs drop out of the search,
// though an arrow nobody recorded would be a blind spot. The record only grows: of two writers aiming at the same
// slot, one is held at a gate until the other's slip is in, so neither overwrites the other.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  BAD,
  CHECKER,
  CHECK_AT,
  Defs,
  EDGES,
  Example,
  JOBS,
  KNOT_R,
  Knot,
  Label,
  MONO,
  MUTE,
  NAME,
  ON_WEB,
  OTHER,
  OTHER_EX,
  OTHER_LBL,
  OTHER_R,
  OtherJobs,
  PAPER,
  Room,
  SILK,
  SILK_HI,
  SUSPECT,
  Shard,
  Silk,
  Spark,
  SuspectRing,
  TXT,
  Tag,
  at,
  bump,
  clamp,
  curve,
  lerp,
  lerpP,
  mix,
  stag,
  tagAt,
  webLabel,
} from './cast';
import type { Job, P } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-work-map-3';

const LEFT: Job[] = ['logs', 'repro', 'code'];
const CHECK_R = KNOT_R * 0.8;
const SLOT = tagAt(ON_WEB.repair);
/** where a proposal waits, outside the gate */
const OUT: P = [850, SLOT[1] + 12];
const GATE_X = SLOT[0] + 40;
const HOME: CameraState = { x: 640, y: 360, k: 1 };
const NEAR: CameraState = { x: 740, y: 345, k: 1.4 };
const PILE: CameraState = { x: 800, y: 330, k: 1.25 };
/** where the writer's and the checker's marks sit */
const markAt = (p: P): P => [p[0] + 34, p[1] - 30];
/** the writer judging its own work, and the one agent playing two roles */
const GH: P = [860, 175];
const AG: P = [905, 425];
/** PatchBoard's three checks, listed beside the waiting proposal */
const CHECKS = ['format', 'permissions', 'rules'];
const checkRow = (i: number): P => [OUT[0] + 46, OUT[1] - 9 + i * 22];

/** the record's slips hang from a line level with the repair tag's own string */
const LINE_Y = SLOT[1] + 8;
const slipAt = (k: number): P => [SLOT[0] + 42 * k, LINE_Y];
/**
 * Two writers face the same empty slot at the end of the pile (slot 4), one from each side. The first one's tag fills
 * it; the second is held under a thick gate bar the whole time, then moves into the next slot (slot 5).
 */
const W_FROM: [P, P] = [
  [700, 600],
  [1120, 600],
];
/** each writer's knot once it has arrived, and where it holds its tag (the tag's hanging point) */
const W_AT: [P, P] = [
  [846, 466],
  [962, 466],
];
const W_TAG: [P, P] = [
  [846, 400],
  [962, 400],
];
/** the gate bar: as wide as a slot, thick, right above the second writer's tag */
const W_GATE: P = [962, 390];
const W_GATE_W = 40;
/** where the evidence is held up to each marker, in the order it visits them: reproduce, code, logs */
const SHARD_STOP: P[] = [
  [474, 258],
  [466, 476],
  [474, 124],
];
const SHARD_LBL: P[] = [
  [22, 8],
  [-46, 40],
  [22, 8],
];
const EVID = '#eafcff';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const c = (name: string, v = 0) => tl.channel(name, v);
  const cam = tl.channel<CameraState>('cam', HOME);
  const life = c('life');
  const tagLit = c('tagLit');
  const fillL = c('fillL');
  const recLbl = c('recLbl');
  const gate = c('gate');
  const pbName = c('pbName');
  const prop = c('prop');
  const propLbl = c('propLbl');
  const touch1 = c('touch1');
  const touch2 = c('touch2');
  const touch3 = c('touch3');
  const solid = c('solid');
  const drop = c('drop');
  const recdLbl = c('recdLbl');
  const listOut = c('listOut');
  const writer = c('writer');
  const checker = c('checker');
  const moveOff = c('moveOff');
  const ghost = c('ghost');
  const ghostBreak = c('ghostBreak');
  const marksOut = c('marksOut');
  const agent = c('agent');
  const agentQ = c('agentQ');
  const agentOut = c('agentOut');
  const ownDot = c('ownDot');
  const ownLbl = c('ownLbl');
  const sideLbls = c('sideLbls', 1);
  const fail = c('fail');
  const traceA = c('traceA');
  const traceB = c('traceB');
  const narrow = c('narrow');
  const oDim = c('oDim');
  const oCross = c('oCross');
  const oLbl = c('oLbl');
  const oEx = c('oEx');
  const rings = c('rings');
  const clue = c('clue');
  const missing = c('missing');
  const back = c('back');
  const blindLbl = c('blindLbl');
  const blindRing = c('blindRing');
  const blindOut = c('blindOut');
  const hyp = c('hyp');
  const shardOn = c('shardOn');
  const tug = c('tug');
  const evLbl = c('evLbl');
  const slips = c('slips');
  const addLbl = c('addLbl');
  const replay = c('replay');
  const writers = c('writers');
  const wGate = c('wGate');
  const waitLbl = c('waitLbl');
  const landA = c('landA');
  const landB = c('landB');
  const wOut = c('wOut');
  const qOff = c('qOff');
  const exLbl = c('exLbl');
  const shardK = c('shardK');
  const crossR = c('crossR');
  const crossC = c('crossC');
  const tickL = c('tickL');
  const fitLbl = c('fitLbl');
  const blame = c('blame');

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — a record: the tags light, and the three reading steps fill in
  tl.tween(tagLit, 1, { at: voice.on(0, 'record'), dur: 0.6, ease: ease.enter });
  tl.tween(recLbl, 1, { at: voice.on(0, 'record'), dur: 0.5, ease: ease.enter });
  tl.tween(fillL, 1, { at: voice.on(0, 'really happened'), dur: 1.2, ease: ease.move });

  // 1 — PatchBoard: the patch arrives at the gate as a proposal; the checker ticks format, role permissions and rules
  tl.tween(recLbl, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(cam, NEAR, { at: voice.at(1), dur: 1.8, ease: ease.move });
  tl.tween(sideLbls, 0, { at: voice.at(1), dur: 0.6, ease: ease.enter });
  tl.tween(pbName, 1, { at: voice.on(1, 'PatchBoard'), dur: 0.5, ease: ease.enter });
  // the gate comes with the patch that stops at it
  tl.tween(gate, 1, { at: voice.on(1, "agent's"), dur: 0.5, ease: ease.enter });
  tl.tween(prop, 1, { at: voice.on(1, "agent's"), dur: 0.9, ease: ease.move });
  tl.tween(propLbl, 1, { at: voice.on(1, 'proposal'), dur: 0.5, ease: ease.enter });
  // each tick lands on its words: the checker's light leaves just before and the tick shows on the word
  tl.tween(touch1, 1, { at: voice.on(1, 'format') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(touch2, 1, { at: voice.on(1, 'role permissions') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(touch3, 1, { at: voice.on(1, 'rules that must always hold') - 0.3, dur: 0.4, ease: ease.move });
  // only after the third tick does it fill in and drop into the empty slot, which is then labelled "recorded"
  tl.tween(propLbl, 0, { at: voice.on(1, 'that must'), dur: 0.3, ease: ease.enter });
  tl.tween(solid, 1, { at: voice.on(1, 'that must'), dur: 0.35, ease: ease.enter });
  const landed = voice.on(1, 'always') + 0.55;
  tl.tween(drop, 1, { at: voice.on(1, 'always'), dur: 0.55, ease: ease.move });
  tl.tween(recdLbl, 1, { at: landed, dur: 0.3, ease: ease.enter });
  // the ticks and "recorded" stay until the line is over
  tl.tween(listOut, 1, { at: voice.end(1) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(recdLbl, 0, { at: voice.end(1) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pbName, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(gate, 0, { at: voice.end(1) + 0.1, dur: 0.4, ease: ease.enter });

  // 2 — the checker shouldn't be the writer; a self-check breaks apart
  tl.tween(writer, 1, { at: voice.at(2), dur: 0.5, ease: ease.pop });
  tl.tween(checker, 1, { at: voice.on(2, 'checker'), dur: 0.4, ease: ease.pop });
  tl.tween(moveOff, 1, { at: voice.on(2, "shouldn't"), dur: 1.2, ease: ease.move });
  tl.tween(ghost, 1, { at: voice.on(2, 'judges'), dur: 0.6, ease: ease.enter });
  tl.tween(ghostBreak, 1, { at: voice.on(2, 'own judgment'), dur: 1.1, ease: ease.move });

  // 3 — one agent wearing both badges, stuck together, with a question on the join; then checking gets its own dot
  tl.tween(marksOut, 1, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(agent, 1, { at: voice.on(3, 'one agent'), dur: 0.6, ease: ease.pop });
  tl.tween(agentQ, 1, { at: voice.on(3, 'different roles'), dur: 0.5, ease: ease.pop });
  tl.tween(agentOut, 1, { at: voice.on(3, 'So'), dur: 0.5, ease: ease.enter });
  tl.tween(ownLbl, 1, { at: voice.on(3, 'checking'), dur: 0.5, ease: ease.enter });
  tl.tween(ownDot, 1, { at: voice.on(3, 'its own dot'), dur: 1.0, ease: ease.linear });

  // 4 — the record only grows: slips land on top, and the history can be replayed
  tl.tween(ownLbl, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(cam, PILE, { at: voice.at(4), dur: 1.8, ease: ease.move });
  tl.tween(addLbl, 1, { at: voice.on(4, 'never'), dur: 0.5, ease: ease.enter });
  tl.tween(slips, 3, { at: voice.on(4, 'only add'), dur: 1.4, ease: ease.linear });
  tl.tween(replay, 1, { at: voice.on(4, 'replay'), dur: 1.4, ease: ease.linear });

  // 5 — two writers face one empty slot; one is held at a gate bar while the other's tag fills it, then takes the next
  tl.tween(addLbl, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(cam, HOME, { at: voice.at(5), dur: 1.2, ease: ease.move });
  tl.tween(sideLbls, 1, { at: voice.at(5) + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(writers, 1, { at: voice.on(5, 'write at once') - 0.1, dur: 0.9, ease: ease.move });
  // the gate arrives with the writer it holds, and "waits" stays readable until that writer moves
  tl.tween(wGate, 1, { at: voice.on(5, 'write at once') + 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(waitLbl, 1, { at: voice.on(5, 'write at once') + 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(landA, 1, { at: voice.on(5, 'rules'), dur: 0.5, ease: ease.move });
  const ow = voice.on(5, 'overwriting each other');
  tl.tween(wGate, 0, { at: ow, dur: 0.3, ease: ease.enter });
  tl.tween(waitLbl, 0, { at: ow, dur: 0.3, ease: ease.enter });
  tl.tween(landB, 1, { at: ow, dur: 0.5, ease: ease.move });
  // everything for this line, and the record's extra slips, clear before the next line
  tl.tween(wOut, 1, { at: voice.end(5) + 0.15, dur: 0.6, ease: ease.enter });

  // 6 — back to the night: the test fails; it leaned on repair, and behind repair the three branches; the jobs it
  //     never touched drop out of the search
  tl.tween(cam, HOME, { at: voice.at(6), dur: 1.0, ease: ease.move });
  tl.tween(fail, 1, { at: voice.on(6, 'test fails'), dur: 0.5, ease: ease.enter });
  tl.tween(traceA, 1, { at: voice.on(6, 'leaned'), dur: 1.3, ease: ease.move });
  tl.tween(traceB, 1, { at: voice.on(6, 'behind'), dur: 1.4, ease: ease.move });
  tl.tween(narrow, 1, { at: voice.on(6, 'three branches'), dur: 0.8, ease: ease.move });
  tl.tween(oLbl, 1, { at: voice.on(6, 'Jobs'), dur: 0.5, ease: ease.enter });
  tl.tween(oEx, 1, { at: voice.on(6, 'Jobs'), dur: 0.5, ease: ease.enter });
  tl.tween(oDim, 1, { at: voice.on(6, 'never touched'), dur: 0.8, ease: ease.move });
  tl.tween(oCross, 1, { at: voice.on(6, 'drop out'), dur: 0.6, ease: ease.draw });

  // 7 — a clue, not a proof; a missing arrow is a blind spot: one dropped job flickers back into the search
  tl.tween(rings, 1, { at: voice.on(7, "doesn't prove"), dur: 0.6, ease: ease.enter });
  tl.tween(clue, 1, { at: voice.on(7, "doesn't prove"), dur: 0.5, ease: ease.enter });
  tl.tween(clue, 0, { at: voice.on(7, 'And'), dur: 0.35, ease: ease.enter });
  tl.tween(oLbl, 0, { at: voice.on(7, 'And'), dur: 0.35, ease: ease.enter });
  tl.tween(missing, 1, { at: voice.on(7, 'missing arrow'), dur: 1.0, ease: ease.draw });
  tl.tween(back, 1, { at: voice.on(7, 'arrow'), dur: 0.9, ease: ease.linear });
  tl.tween(blindLbl, 1, { at: voice.on(7, 'blind spot'), dur: 0.5, ease: ease.enter });
  tl.tween(blindRing, 1, { at: voice.on(7, 'real cause'), dur: 0.6, ease: ease.enter });
  // the made-up blind spot leaves before the next line
  tl.tween(blindOut, 1, { at: voice.at(8), dur: 0.7, ease: ease.enter });
  tl.tween(oEx, 0, { at: voice.at(8), dur: 0.6, ease: ease.enter });

  // 8 — the cause is a guess to test. The rings settle into hollow markers; the evidence visits reproduce, code,
  //     then logs: two crosses, one tick; the logs marker fills in solid only on "blames". The chapter holds here.
  const g = voice.on(8, 'guess');
  tl.tween(qOff, 1, { at: g, dur: 0.4, ease: ease.enter });
  tl.tween(hyp, 1, { at: g + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(exLbl, 1, { at: g + 0.2, dur: 0.5, ease: ease.enter });
  const ck = voice.on(8, 'checks');
  tl.tween(shardOn, 1, { at: ck, dur: 0.4, ease: ease.enter });
  tl.tween(evLbl, 1, { at: ck, dur: 0.4, ease: ease.enter });
  tl.tween(hyp, 0, { at: ck + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(crossR, 1, { at: ck + 0.45, dur: 0.35, ease: ease.draw });
  tl.tween(shardK, 1, { at: ck + 0.9, dur: 0.55, ease: ease.move });
  tl.tween(crossC, 1, { at: ck + 1.5, dur: 0.35, ease: ease.draw });
  tl.tween(shardK, 2, { at: ck + 1.95, dur: 0.6, ease: ease.move });
  tl.tween(tickL, 1, { at: ck + 2.6, dur: 0.35, ease: ease.draw });
  tl.tween(fitLbl, 1, { at: ck + 2.65, dur: 0.4, ease: ease.enter });
  tl.tween(tug, 1, { at: voice.on(8, 'blames'), dur: 0.6, ease: ease.linear });
  tl.tween(blame, 1, { at: voice.on(8, 'blames'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, tagLit, fillL, recLbl, gate, pbName, prop, propLbl, touch1, touch2, touch3, solid, drop, recdLbl,
    listOut, writer, checker, moveOff, ghost, ghostBreak, marksOut, agent, agentQ, agentOut, ownDot,
    ownLbl, sideLbls, fail, traceA, traceB, narrow, oDim, oCross, oLbl, oEx, rings, clue, missing, back, blindLbl,
    blindRing, blindOut, hyp, shardOn, tug, evLbl, slips, addLbl, replay, writers, wGate, waitLbl, landA,
    landB, wOut, qOff, exLbl, shardK, crossR, crossC, tickL, fitLbl, blame,
  };
}
const scene = buildScene();

/** a small tick beside a check */
function Mark({ x, y, op, s }: { x: number; y: number; op: number; s: number }) {
  if (op <= 0.003) return null;
  const k = s * (0.6 + 0.4 * Math.min(1, op * 1.4));
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(3)})`}>
      <path d="M-7,0 L-2,6 L8,-7" fill="none" stroke={CHECKER} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const camS = s.get(scene.cam);
  const ks = camS.k;
  const life = s.get(scene.life);
  const fillL = s.get(scene.fillL);
  const tagLit = s.get(scene.tagLit);
  const solidV = s.get(scene.solid);
  const drop = s.get(scene.drop);
  const fail = s.get(scene.fail);
  const narrow = s.get(scene.narrow);
  const ownDot = bump(s.get(scene.ownDot));
  const sideLbls = s.get(scene.sideLbls);
  const traceA = s.get(scene.traceA);
  const traceB = s.get(scene.traceB);
  const landA = s.get(scene.landA);
  const landB = s.get(scene.landB);
  const slips = s.get(scene.slips) + landA + landB;

  const pos = ON_WEB;
  /** label size that reads the same on screen at any zoom */
  const sz = (px: number) => px / Math.max(1, ks * 0.9);

  // how solid each knot is (solid = it really happened)
  const solid: Record<Job, number> = {
    logs: stag(fillL, 0, 3, 0.5),
    repro: stag(fillL, 1, 3, 0.5),
    code: stag(fillL, 2, 3, 0.5),
    repair: drop,
    test: fail,
  };

  // light walking back
  const sparks: { p: P; op: number; color?: string; r?: number }[] = [];
  const back = (a: P, b: P, u: number, color = SUSPECT) => {
    if (u <= 0 || u >= 1) return;
    sparks.push({ p: at(curve(a, b, 10), 1 - u), op: Math.min(1, Math.sin(Math.PI * u) * 2.5), color });
  };
  back(pos.repair, pos.test, traceA);
  for (const j of LEFT) back(pos[j], pos.repair, traceB);

  // the proposal, waiting outside the gate, and the checker's three touches
  const prop = s.get(scene.prop);
  const propFrom: P = [pos.repair[0] + 10, pos.repair[1]];
  const propNow = lerpP(lerpP(propFrom, OUT, prop), SLOT, drop);
  const touches = [s.get(scene.touch1), s.get(scene.touch2), s.get(scene.touch3)];
  const touchSpark = (u: number, to: P) => {
    if (u > 0 && u < 1) sparks.push({ p: lerpP(CHECK_AT, to, u), op: 1, color: CHECKER, r: 6 });
  };
  touches.forEach((u, i) => touchSpark(u, [checkRow(i)[0] - 18, checkRow(i)[1]]));
  const tickOf = (u: number) => clamp((u - 0.8) * 5);
  const gate = s.get(scene.gate);
  const gateOpen = bump(drop);
  const listOp = clamp(touches[0] * 3) * (1 - s.get(scene.listOut));

  // the checker's light on "its own dot"
  const od = s.get(scene.ownDot);
  if (od > 0 && od < 1) sparks.push({ p: at(curve(pos.repair, CHECK_AT, -8), od), op: Math.sin(Math.PI * od) * 1.5, color: CHECKER });

  // how far back the trace has lit each thread
  const traced = (a: Job, b: Job) => (b === 'test' ? clamp(traceA * 1.2) : a !== 'repair' ? clamp(traceB * 1.2) : 0);

  // the marks: writer on repair, checker moving to the check knot
  const marksOut = s.get(scene.marksOut);
  const writer = s.get(scene.writer) * (1 - marksOut);
  const checker = s.get(scene.checker) * (1 - marksOut);
  const moveOff = s.get(scene.moveOff);
  const wM = markAt(pos.repair);
  const cM0: P = [wM[0] + 22, wM[1] + 8];
  const cM1 = markAt(CHECK_AT);
  const cM = at(curve(cM0, cM1, 30), moveOff);

  // the self-check ghost; the one agent in two roles
  const ghost = s.get(scene.ghost);
  const ghostBreak = s.get(scene.ghostBreak);
  const agent = s.get(scene.agent) * (1 - s.get(scene.agentOut));
  const agentQ = s.get(scene.agentQ);

  // the other jobs, the blind spot
  const blindOut = s.get(scene.blindOut);
  const backV = s.get(scene.back) * (1 - blindOut);
  const flicker = backV > 0 && backV < 1 ? backV * (0.55 + 0.45 * Math.sin(life * 38)) : backV;
  const missing = s.get(scene.missing) * (1 - blindOut);

  // suspects
  const rings = s.get(scene.rings);
  const tug = bump(s.get(scene.tug));
  const shardK = s.get(scene.shardK);
  const shardP: P = shardK <= 1 ? lerpP(SHARD_STOP[0], SHARD_STOP[1], shardK) : lerpP(SHARD_STOP[1], SHARD_STOP[2], shardK - 1);
  // the word rides beside the shard; at code it sits under it, clear of the checker
  const shardLbl: P = shardK <= 1 ? lerpP(SHARD_LBL[0], SHARD_LBL[1], shardK) : lerpP(SHARD_LBL[1], SHARD_LBL[2], shardK - 1);
  const qOff = s.get(scene.qOff);
  const blame = s.get(scene.blame);
  const verdict: Record<'logs' | 'repro' | 'code', { v: number; ok: boolean }> = {
    repro: { v: s.get(scene.crossR), ok: false },
    code: { v: s.get(scene.crossC), ok: false },
    logs: { v: s.get(scene.tickL), ok: true },
  };

  // two writers
  const wIn = s.get(scene.writers);
  const wOut = s.get(scene.wOut);
  const writers = wIn * (1 - wOut);
  const wGate = s.get(scene.wGate);
  const replayV = s.get(scene.replay);
  const wLand = [landA, landB];
  const wPos = [0, 1].map((i): P => lerpP(W_FROM[i], W_AT[i], wIn));
  /** where each writer's tag is: held by its writer, then hung in its slot (4 for the first, 5 for the second) */
  const wSlip = [0, 1].map((i): P => {
    const held: P = [W_TAG[i][0] + (wPos[i][0] - W_AT[i][0]), W_TAG[i][1] + (wPos[i][1] - W_AT[i][1])];
    return lerpP(held, slipAt(4 + i), wLand[i]);
  });
  /** the record's extra slips leave with the writers, before the next line */
  const pileOp = 1 - wOut;

  return (
    <g>
      <Camera {...camS}>
        <Defs id={ID} />
        <Room id={ID} y={290} />

        {/* threads */}
        {EDGES.map(([a, b]) => {
          const cv = curve(pos[a], pos[b], 10);
          const tr = traced(a, b);
          return (
            <g key={`${a}-${b}`}>
              <Silk cv={cv} op={0.9} w={2.2} life={life} arrow />
              {tr > 0.003 && <Silk cv={cv} from={1 - tr} to={1} color={SUSPECT} op={0.75} w={1.8} life={life} dew={false} />}
            </g>
          );
        })}
        <Silk cv={curve(pos.repair, CHECK_AT, -8)} color={CHECKER} op={0.8 + ownDot * 0.3} w={2 + ownDot * 1.5} life={life} arrow endR={CHECK_R} />

        {/* the arrow nobody recorded: a dashed thread from a dropped job to repair */}
        {missing > 0.003 && (() => {
          const a = OTHER[0];
          const b: P = [pos.repair[0] + 22, pos.repair[1] - 26];
          const e = lerpP(a, b, missing);
          const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
          return (
            <g opacity={0.85}>
              <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke={PAPER} strokeWidth={2.4} strokeDasharray="7 8" strokeLinecap="round" />
              {missing > 0.97 && (
                <path d="M-11,-8 L1,0 L-11,8" transform={`translate(${b[0]},${b[1]}) rotate(${ang.toFixed(1)})`} fill="none" stroke={PAPER} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          );
        })()}

        {sparks.map((sp, k) => (
          <Spark key={`s${k}`} x={sp.p[0]} y={sp.p[1]} r={sp.r ?? 7} color={sp.color ?? SILK_HI} op={sp.op} />
        ))}

        {/* the other jobs: made up, never joined to repair or test */}
        <OtherJobs id={ID} faint={0.6} dim={s.get(scene.oDim)} cross={s.get(scene.oCross)} back={[flicker, 0]} life={life} />
        <SuspectRing x={OTHER[0][0]} y={OTHER[0][1]} r={OTHER_R + 12} op={s.get(scene.blindRing) * (1 - blindOut)} spin={life * 25} q={0} />
        <Label x={OTHER_LBL[0]} y={OTHER_LBL[1]} text="other jobs" size={28} color={MUTE} op={s.get(scene.oLbl)} />
        <Example x={OTHER_EX[0]} y={OTHER_EX[1]} anchor="start" color={MUTE} op={s.get(scene.oEx)} />

        {/* knots, names, tags */}
        {JOBS.map((j, i) => {
          const p = pos[j];
          const isLeft = i < 3;
          const color = j === 'test' ? mix(SILK, BAD, fail) : SILK;
          const L = webLabel(j, p);
          const tp = tagAt(p);
          const tagFill = j === 'repair' ? 0 : j === 'test' ? fail : solid[j];
          return (
            <g key={j}>
              <Knot
                id={ID}
                tag={j}
                x={p[0]}
                y={p[1]}
                color={color}
                fill={0.1 + 0.9 * solid[j]}
                glow={1 + 0.8 * bump(solid[j]) + (isLeft ? 0.5 * narrow : 0)}
              />
              {j !== 'test' && <Label x={L.x} y={L.y} text={NAME[j]} size={sz(30)} anchor={L.anchor} op={isLeft ? sideLbls : 1} />}
              {j === 'test' && (
                <>
                  {/* the old name is gone before the new one comes in */}
                  <Label x={L.x} y={L.y} text="test" size={sz(30)} anchor={L.anchor} op={Math.max(1 - clamp(fail * 3), qOff) * sideLbls} color={TXT} />
                  <Label x={L.x} y={L.y} text="test fails" size={sz(32)} anchor={L.anchor} op={clamp(fail * 2 - 0.8) * sideLbls * (1 - qOff)} color={BAD} weight={600} />
                </>
              )}
              {/* the repair's own tag is the slot the proposal must reach */}
              <Tag x={tp[0]} y={tp[1]} fill={tagFill} lit={tagLit * (1 - tagFill)} swing={3.5 * Math.sin(life * 1.3 + i)} op={j === 'repair' ? 1 - drop : 1} />
            </g>
          );
        })}
        <Label x={ON_WEB.logs[0] - 36} y={tagAt(ON_WEB.logs)[1] + 46} text="record" size={28} anchor="end" color={PAPER} op={s.get(scene.recLbl)} />

        {/* the checker */}
        <Knot id={ID} tag="check" x={CHECK_AT[0]} y={CHECK_AT[1]} r={CHECK_R} color={CHECKER} fill={1} glow={1 + ownDot * 1.2 + 0.8 * bump(touches[0]) + 0.8 * bump(touches[1]) + 0.8 * bump(touches[2])} />
        <Label x={CHECK_AT[0] + 40} y={CHECK_AT[1] + 10} text="checker" size={sz(30)} anchor="start" color={CHECKER} op={(1 - checker) * (1 - agent)} />

        {/* the gate in front of the record */}
        {gate > 0.003 && (
          <g opacity={gate * (1 - gateOpen)} transform={`translate(0,${-40 * gateOpen})`}>
            <line x1={GATE_X} y1={SLOT[1] + 8} x2={GATE_X} y2={SLOT[1] + 66} stroke={PAPER} strokeWidth={10} strokeOpacity={0.12} strokeLinecap="round" />
            <line x1={GATE_X} y1={SLOT[1] + 8} x2={GATE_X} y2={SLOT[1] + 66} stroke={PAPER} strokeWidth={3.5} strokeLinecap="round" />
            <circle cx={GATE_X} cy={SLOT[1] + 8} r={4.5} fill={PAPER} />
            <circle cx={GATE_X} cy={SLOT[1] + 66} r={4.5} fill={PAPER} />
          </g>
        )}

        {/* the proposal: an empty outline until all three checks pass, then solid, then into the record */}
        {prop > 0.003 && (
          <Tag x={propNow[0]} y={propNow[1] - 18 * (1 - drop)} string={18 * drop} fill={solidV} lit={1} op={clamp(prop * 2)} swing={2.5 * Math.sin(life * 1.7) * (1 - drop)} />
        )}
        <Label x={OUT[0]} y={OUT[1] + 72} text="proposal" size={sz(28)} color={PAPER} op={s.get(scene.propLbl)} />
        {/* the slot the tag dropped into carries the word, not the gate */}
        <Label x={SLOT[0]} y={SLOT[1] + 16 + 40 + 30} text="recorded" size={sz(28)} color={PAPER} op={s.get(scene.recdLbl)} />

        {/* PatchBoard's three checks */}
        {listOp > 0.003 && (
          <g>
            {CHECKS.map((name, i) => {
              const [x, y] = checkRow(i);
              const t = tickOf(touches[i]);
              return (
                <g key={name}>
                  <Label x={x} y={y + 6} text={name} size={sz(24)} anchor="start" color={mix(MUTE, TXT, t)} op={listOp} />
                  <Mark x={x - 16} y={y} op={t * listOp} s={1 / Math.max(1, ks * 0.9)} />
                </g>
              );
            })}
          </g>
        )}

        {/* the repair's record: a line of slips that is only ever added to */}
        {slips > 0.003 && pileOp > 0.003 && (
          <line x1={SLOT[0]} y1={LINE_Y} x2={slipAt(Math.min(5, slips))[0]} y2={LINE_Y} stroke={PAPER} strokeWidth={1.4} opacity={0.75 * pileOp} />
        )}
        {[1, 2, 3].map((k) => {
          const u = clamp(slips - (k - 1));
          if (u <= 0.003) return null;
          const [x] = slipAt(k);
          const hi = replayV > 0 && replayV < 1 ? clamp(1 - Math.abs(replayV * 4.6 - k) * 1.3) : 0;
          return (
            <g key={k} opacity={clamp(u * 2) * pileOp} transform={`translate(0,${(1 - u) * -60})`}>
              <Tag x={x} y={LINE_Y} string={8} fill={1} lit={hi * 1.5} swing={2 * Math.sin(life * 1.3 + k)} />
            </g>
          );
        })}
        {replayV > 0 && replayV < 1 && (() => {
          const x = lerp(SLOT[0], slipAt(3.6)[0], replayV);
          return <Spark x={x} y={LINE_Y} r={6} op={Math.min(1, Math.sin(Math.PI * replayV) * 2)} />;
        })()}

        {/* two writers face the same empty slot; the first fills it, the second is held at a gate bar, then takes the next */}
        {wIn > 0.003 && wOut < 0.997 && (
          <g>
            <g opacity={writers}>
              {/* the empty slot both are aiming at, until the first tag fills it */}
              <rect x={slipAt(4)[0] - 16} y={LINE_Y + 9} width={32} height={39} rx={3} fill="none" stroke={PAPER} strokeWidth={1.8} strokeDasharray="4 4" opacity={0.85 * (1 - landA)} />
              {/* both aim lines point at that one slot */}
              {[0, 1].map((i) => {
                const from = wSlip[i];
                const op = clamp(wIn * 2 - 1) * (1 - clamp(wLand[i] * 3)) * (i === 1 ? 1 - landA : 1);
                if (op <= 0.003) return null;
                const to: P = [slipAt(4)[0] + (i === 0 ? -10 : 10), LINE_Y + 30];
                return <line key={i} x1={from[0]} y1={from[1] + 26} x2={to[0]} y2={to[1]} stroke={AGENT} strokeWidth={1.8} strokeDasharray="3 6" opacity={0.75 * op} />;
              })}
              {/* the gate: a thick bar, as wide as a slot, holding the second writer's tag out of the record */}
              {wGate > 0.003 && (
                <g opacity={wGate} transform={`translate(${W_GATE[0]},${W_GATE[1]})`}>
                  <line x1={-W_GATE_W / 2} y1={0} x2={W_GATE_W / 2} y2={0} stroke={PAPER} strokeWidth={22} strokeOpacity={0.12} strokeLinecap="round" />
                  <line x1={-W_GATE_W / 2} y1={0} x2={W_GATE_W / 2} y2={0} stroke={PAPER} strokeWidth={9} strokeLinecap="round" />
                </g>
              )}
              <Label x={W_GATE[0] + 40} y={W_TAG[1][1] + 36} text="waits" size={30} color={PAPER} anchor="start" op={s.get(scene.waitLbl)} />
              {wPos.map((p, i) => (
                <Knot key={i} id={ID} tag={`writer${i}`} x={p[0]} y={p[1] + 2 * Math.sin(life * 2 + i)} r={13} color={AGENT} glow={1} />
              ))}
              <Label x={(wPos[0][0] + wPos[1][0]) / 2} y={Math.max(wPos[0][1], wPos[1][1]) + 40} text="two writers" size={28} color={AGENT} op={clamp(wIn * 2 - 1)} />
            </g>
            {/* the tags: held, then hung in the record side by side, where they stay until the line is over */}
            {wSlip.map((p, i) => (
              <Tag key={i} x={p[0]} y={p[1]} string={8} fill={1} lit={bump(wLand[i])} op={writers} swing={2 * Math.sin(life * 1.3 + 4 + i)} />
            ))}
          </g>
        )}

        {/* writer and checker marks */}
        {writer > 0.003 && (
          <g opacity={writer}>
            <circle cx={wM[0]} cy={wM[1]} r={15} fill={AGENT} opacity={0.15} />
            <circle cx={wM[0]} cy={wM[1]} r={8} fill={AGENT} />
            <Label x={wM[0] + 18} y={wM[1] + 4} text="writer" size={sz(30)} anchor="start" color={AGENT} />
          </g>
        )}
        {checker > 0.003 && (
          <g opacity={checker}>
            <circle cx={cM[0]} cy={cM[1]} r={15} fill={CHECKER} opacity={0.2} />
            <circle cx={cM[0]} cy={cM[1]} r={8} fill={CHECKER} />
            <Label x={cM[0] + 18} y={cM[1] + 22} text="checker" size={sz(30)} anchor="start" color={CHECKER} op={clamp(moveOff * 3 - 2)} />
          </g>
        )}

        {/* the writer judging its own work: a mirror with a tick that breaks */}
        {ghost > 0.003 && ghostBreak < 1 && (
          <g opacity={ghost * (1 - ghostBreak)}>
            {[-1, 1].map((side) => (
              <g key={side} transform={`translate(${GH[0] + side * 26 * ghostBreak},${GH[1] + 30 * ghostBreak * ghostBreak}) rotate(${side * 25 * ghostBreak})`}>
                <clipPath id={`${ID}-half-${side}`}>
                  <rect x={side < 0 ? -40 : 0} y={-40} width={40} height={80} />
                </clipPath>
                <g clipPath={`url(#${ID}-half-${side})`}>
                  <circle r={KNOT_R} fill={SILK} opacity={0.25} stroke={SILK} strokeWidth={2} strokeDasharray="4 4" />
                  <path d="M-12,1 L-4,10 L13,-10" fill="none" stroke={TXT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </g>
            ))}
            <line x1={GH[0] - 20} y1={GH[1] + 30} x2={pos.repair[0] + 18} y2={pos.repair[1] - 26} stroke={SILK} strokeWidth={1.5} strokeDasharray="3 5" opacity={1 - ghostBreak} />
          </g>
        )}

        {/* one agent told to play two roles: both badges on one knot, stuck together, a question on the join */}
        {agent > 0.003 && (
          <g opacity={agent}>
            <Knot id={ID} tag="agent" x={AG[0]} y={AG[1]} r={28 * Math.min(1.08, agent)} color={SILK} glow={0.9} />
            {(
              [
                { dx: -13, color: AGENT, name: 'writer', anchor: 'end' as const },
                { dx: 13, color: CHECKER, name: 'checker', anchor: 'start' as const },
              ]
            ).map((b) => (
              <g key={b.name}>
                <circle cx={AG[0] + b.dx} cy={AG[1] - 36} r={13} fill={b.color} stroke="#0c1110" strokeWidth={1.5} />
                <circle cx={AG[0] + b.dx - 4} cy={AG[1] - 40} r={3.5} fill="#ffffff" opacity={0.5} />
                <Label x={AG[0] + b.dx * 2.6} y={AG[1] - 30} text={b.name} size={sz(28)} anchor={b.anchor} color={b.color} />
              </g>
            ))}
            <Label x={AG[0]} y={AG[1] - 58} text="?" size={sz(34)} weight={700} color={SUSPECT} op={agentQ} />
          </g>
        )}

        {/* suspects: question rings that settle into hollow markers; the evidence visits each; a cross or a tick */}
        {LEFT.map((j, i) => (
          <SuspectRing
            key={j}
            x={pos[j][0]}
            y={pos[j][1]}
            op={rings}
            fill={j === 'logs' ? blame : 0}
            spin={life * 25 + i * 40}
            q={sideLbls * (1 - qOff)}
            r={KNOT_R + 14 + (j === 'logs' ? 6 * tug : 0)}
          />
        ))}
        {LEFT.map((j) => {
          const vd = verdict[j as 'logs' | 'repro' | 'code'];
          if (vd.v <= 0.003) return null;
          const [x, y] = [pos[j][0] + 44, pos[j][1] - 42];
          return vd.ok ? (
            <path key={`v${j}`} d={`M${x - 13},${y} L${x - 4},${y + 10} L${x + 14},${y - 12}`} fill="none" stroke={EVID} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${vd.v} 2`} />
          ) : (
            <path key={`v${j}`} d={`M${x - 10},${y - 10} L${x + 10},${y + 10} M${x + 10},${y - 10} L${x - 10},${y + 10}`} fill="none" stroke={MUTE} strokeWidth={4.5} strokeLinecap="round" opacity={vd.v} />
          );
        })}
        <Example x={ON_WEB.code[0] - 58} y={ON_WEB.code[1] + 52} anchor="end" color={MUTE} op={s.get(scene.exLbl)} />
        <Shard x={shardP[0]} y={shardP[1]} op={s.get(scene.shardOn)} s={1 + 0.25 * tug} />
        <Label x={shardP[0] + shardLbl[0]} y={shardP[1] + shardLbl[1]} text="evidence" size={26} anchor="start" color={EVID} op={s.get(scene.evLbl)} />
        <Label x={SHARD_STOP[2][0] + 22} y={SHARD_STOP[2][1] - 32} text="fits the evidence" size={28} anchor="start" color={EVID} op={s.get(scene.fitLbl)} />
      </Camera>

      {/* words for the whole picture, on the screen */}
      <Label x={640} y={84} text="PatchBoard" size={40} weight={400} family={MONO} op={s.get(scene.pbName)} />
      <Label x={640} y={78} text="one agent, two roles" size={34} weight={400} op={agent} />
      <Label x={640} y={78} text="separate dot for checking" size={34} weight={400} color={CHECKER} op={s.get(scene.ownLbl)} />
      <Label x={640} y={78} text="a clue, not a proof" size={36} weight={400} color={SUSPECT} op={s.get(scene.clue)} />
      <Label x={620} y={68} text="a missing arrow = a blind spot" size={32} weight={400} color={PAPER} op={s.get(scene.blindLbl) * (1 - blindOut)} />
      <Label x={770} y={78} text="a guess to test" size={40} weight={400} color={SUSPECT} op={s.get(scene.hyp)} />
      <Label x={560} y={78} text="add, never overwrite" size={36} weight={400} color={PAPER} op={s.get(scene.addLbl)} />
    </g>
  );
}
export const vizScene = () => scene;

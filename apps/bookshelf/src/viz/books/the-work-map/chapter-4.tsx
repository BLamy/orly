// The Work Map, chapter 4: the check lands on the logs knot, which turns red; what leaned on it goes grey and only
// that region is redone, while the other two keep their work. An email can't be pulled back, only corrected. Then
// the limits: a survey, untested, and other causes. The web ends calm: the search narrowed to three suspects, and the
// evidence settles on the logs alone.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  BAD,
  CHECKER,
  CHECK_AT,
  Defs,
  EDGES,
  GREY,
  Example,
  OtherJobs,
  JOBS,
  KNOT_R,
  Knot,
  Label,
  MUTE,
  NAME,
  ON_WEB,
  PAPER,
  Room,
  SHARD_AT,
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
  span,
  tagAt,
  webLabel,
} from './cast';
import type { Curve, Job, P } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-work-map-4';

const LEFT: Job[] = ['logs', 'repro', 'code'];
const CHECK_R = KNOT_R * 0.8;
const HOME: CameraState = { x: 640, y: 360, k: 1 };
const ASIDE: CameraState = { x: 900, y: 330, k: 0.8 };
const SLOT = tagAt(ON_WEB.repair);
const LINE_Y = SLOT[1] + 8;
const EMAIL: P = [966, 406];
const CORR: P = [966, 484];
const INBOX: P = [1196, 444];
/** the check's thread from the checker to the logs knot */
const CHECK_CV = curve(CHECK_AT, ON_WEB.logs, -40);
/** the checkpoint flag stands on the repair-to-test thread, halfway along */
const FLAG_AT: P = at(curve(ON_WEB.repair, ON_WEB.test, 10), 0.5);
const FLAG_H = 54;
/** "a marked point to return to": from the sent email back up to the foot of the flag */
const RET_CV: Curve = { a: [EMAIL[0] - 8, EMAIL[1] - 26], c: [EMAIL[0] + 34, FLAG_AT[1] + 40], b: [FLAG_AT[0] + 12, FLAG_AT[1] + 12], len: 1 };
/** the part of a thread from its start to u, as a polyline (so a dashed line can grow) */
function partial(cv: Curve, u: number): string {
  const n = 24;
  const pts: string[] = [];
  for (let k = 0; k <= n; k++) {
    const p = at(cv, (u * k) / n);
    pts.push(`${p[0].toFixed(1)},${p[1].toFixed(1)}`);
  }
  return 'M' + pts.join('L');
}
/** the last line: where the evidence is held to each marker (reproduce, code, logs), the rings, the logs tick */
const END_STOP: P[] = [
  [474, 258],
  [466, 476],
  [482, 136],
];
const RING_R = KNOT_R + 14;
const MARK_A = (-40 * Math.PI) / 180;
const TICK_AT: P = [ON_WEB.logs[0] + 62, ON_WEB.logs[1] - 46];
const EVID = '#eafcff';
/** the order the evidence visits the suspects at the end */
const RECAP_PATH: P[] = [SHARD_AT.repro, SHARD_AT.code, SHARD_AT.logs];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const c = (name: string, v = 0) => tl.channel(name, v);
  const cam = tl.channel<CameraState>('cam', HOME);
  const life = c('life');
  const clothes = c('clothes', 1);
  const narrowRT = c('narrowRT', 0);
  const narrowC = c('narrowC', 0);
  const checkRun = c('checkRun');
  const checkOut = c('checkOut');
  const tmo = c('tmo');
  const strike = c('strike');
  const oBack = c('oBack');
  const oDimEnd = c('oDimEnd');
  const inbox = c('inbox');
  const undo = c('undo');
  const ringFill = c('ringFill');
  const bad = c('bad');
  const othersOut = c('othersOut');
  const illus = c('illus');
  const wave = c('wave');
  const depLbl = c('depLbl');
  const dissolve = c('dissolve');
  const regrow = c('regrow');
  const redoR = c('redoR');
  const redoT = c('redoT');
  const redoLbl = c('redoLbl');
  const keep = c('keep');
  const pulseR = c('pulseR');
  const pulseC = c('pulseC');
  const asWas = c('asWas');
  const email = c('email');
  const send = c('send');
  const tug = c('tug');
  const emailLbl = c('emailLbl');
  const flag = c('flag');
  const ret = c('ret');
  const corr = c('corr');
  const corrSend = c('corrSend');
  const compLbl = c('compLbl');
  const emailOut = c('emailOut');
  const soften = c('soften');
  const checkLbl = c('checkLbl', 1);
  const survey = c('survey');
  const slots = c('slots');
  const model = c('model');
  const compute = c('compute');
  const graphQ = c('graphQ');
  const recap = c('recap');
  const testRed = c('testRed', 1);
  const w1 = c('w1');
  const w2 = c('w2');
  const w3 = c('w3');
  const w4 = c('w4');
  const wordsOut = c('wordsOut');
  const tagsPulse = c('tagsPulse');
  const traceA = c('traceA');
  const traceB = c('traceB');
  const rings2 = c('rings2');
  const shard2On = c('shard2On');
  const shard2 = c('shard2');
  const logsFill = c('logsFill');
  const narrowEnd = c('narrowEnd');
  const narrowLbl = c('narrowLbl');
  const shard3On = c('shard3On');
  const shard3 = c('shard3');
  const endFill = c('endFill');
  const othersEnd = c('othersEnd');
  const part1 = c('part1');
  const part2 = c('part2');
  const neutral = c('neutral');
  const stillLbl = c('stillLbl');
  const tickEnd = c('tickEnd');
  const fitEnd = c('fitEnd');
  const overhead = c('overhead');

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(clothes, 0, { at: 0.1, dur: 0.8, ease: ease.enter });

  // 0 — the check's thread runs from the checker to the logs knot and lands; the suspect ring fills and the knot turns
  //     red; the made-up "timeout?" from chapter 1 is back beside it
  tl.tween(checkRun, 1, { at: voice.on(0, 'check'), dur: 0.9, ease: ease.move });
  tl.tween(ringFill, 1, { at: voice.on(0, 'logs'), dur: 0.6, ease: ease.move });
  tl.tween(bad, 1, { at: voice.on(0, 'misread') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(othersOut, 1, { at: voice.on(0, 'misread'), dur: 0.7, ease: ease.enter });
  tl.tween(tmo, 1, { at: voice.on(0, 'timeout'), dur: 0.5, ease: ease.enter });
  tl.tween(illus, 1, { at: voice.on(0, 'timeout') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(checkOut, 1, { at: voice.at(1), dur: 0.6, ease: ease.enter });

  // 1 — what depended on that reading goes grey, in a wave along the arrows that lead out
  tl.tween(depLbl, 1, { at: voice.on(1, 'depended'), dur: 0.5, ease: ease.enter });
  tl.tween(wave, 1, { at: voice.on(1, 'arrows lead out'), dur: 1.3, ease: ease.linear });

  // 2 — throw out the bad reading, regrow it, redo repair and test; keep the rest
  tl.tween(strike, 1, { at: voice.on(2, 'Throw'), dur: 0.35, ease: ease.draw });
  tl.tween(ringFill, 0, { at: voice.on(2, 'Throw') + 0.35, dur: 0.5, ease: ease.enter });
  tl.tween(dissolve, 1, { at: voice.on(2, 'Throw') + 0.4, dur: 0.7, ease: ease.enter });
  tl.tween(illus, 0, { at: voice.on(2, 'Throw') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(tmo, 0, { at: voice.on(2, 'Throw') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(regrow, 1, { at: voice.after(2, 'reading') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(depLbl, 0, { at: voice.on(2, 'Throw'), dur: 0.4, ease: ease.enter });
  tl.tween(redoLbl, 1, { at: voice.on(2, 'redo'), dur: 0.5, ease: ease.enter });
  tl.tween(redoR, 1, { at: voice.on(2, 'redo'), dur: 1.1, ease: ease.linear });
  tl.tween(redoT, 1, { at: voice.on(2, 'test'), dur: 0.9, ease: ease.linear });
  tl.tween(testRed, 0, { at: voice.on(2, 'test') + 0.75, dur: 0.3, ease: ease.enter });
  tl.tween(keep, 1, { at: voice.on(2, 'keep'), dur: 1.0, ease: ease.linear });

  // 3 — the reproduction and the code reading stay exactly as they were
  tl.tween(redoLbl, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(pulseR, 1, { at: voice.on(3, 'reproduction'), dur: 0.9, ease: ease.linear });
  tl.tween(pulseC, 1, { at: voice.on(3, 'code reading'), dur: 0.9, ease: ease.linear });
  tl.tween(asWas, 1, { at: voice.on(3, 'can be kept'), dur: 0.7, ease: ease.enter });

  // 4 — an email can't be pulled back: a checkpoint, then a correction sent after it
  tl.tween(asWas, 0, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(email, 1, { at: voice.on(4, 'effects'), dur: 0.5, ease: ease.pop });
  tl.tween(undo, 1, { at: voice.on(4, "can't"), dur: 0.5, ease: ease.enter });
  tl.tween(send, 1, { at: voice.on(4, "can't"), dur: 1.1, ease: ease.move });
  tl.tween(tug, 1, { at: voice.on(4, 'undone'), dur: 1.0, ease: ease.linear });
  tl.tween(emailLbl, 1, { at: voice.on(4, 'email'), dur: 0.5, ease: ease.enter });
  tl.tween(inbox, 1, { at: voice.on(4, 'sent'), dur: 0.5, ease: ease.enter });
  tl.tween(flag, 1, { at: voice.on(4, 'checkpoint'), dur: 0.6, ease: ease.pop });
  tl.tween(ret, 1, { at: voice.on(4, 'return to') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(corr, 1, { at: voice.on(4, 'correction'), dur: 0.5, ease: ease.pop });
  tl.tween(compLbl, 1, { at: voice.on(4, 'correction'), dur: 0.5, ease: ease.enter });
  tl.tween(corrSend, 1, { at: voice.on(4, 'correction') + 0.3, dur: 1.0, ease: ease.move });

  // 5 — the limits: a survey of others' work; the comparison that would tell is still empty
  tl.tween(emailOut, 1, { at: voice.on(5, 'limits'), dur: 0.7, ease: ease.enter });
  tl.tween(compLbl, 0, { at: voice.on(5, 'limits'), dur: 0.5, ease: ease.enter });
  tl.tween(undo, 0, { at: voice.on(5, 'limits'), dur: 0.5, ease: ease.enter });
  tl.tween(soften, 1, { at: voice.on(5, 'limits'), dur: 1.0, ease: ease.move });
  tl.tween(checkLbl, 0, { at: voice.on(5, 'limits'), dur: 0.5, ease: ease.enter });
  tl.tween(cam, ASIDE, { at: voice.on(5, 'limits'), dur: 1.6, ease: ease.move });
  tl.tween(survey, 1, { at: voice.on(5, 'survey'), dur: 0.5, ease: ease.enter });
  // two untested comparisons: one part alone, and the same part inside the map
  tl.tween(slots, 1, { at: voice.on(5, 'future tests'), dur: 0.8, ease: ease.enter });
  tl.tween(part1, 1, { at: voice.on(5, 'alone'), dur: 0.5, ease: ease.pop });
  tl.tween(part2, 1, { at: voice.on(5, 'organization adds'), dur: 0.9, ease: ease.move });
  // the cost beside the gain: the paper lists runtime overhead among what future tests should assess (no figure)
  tl.tween(overhead, 1, { at: voice.on(5, "what the system's organization adds"), dur: 0.5, ease: ease.enter });
  // the heading said its piece; it makes room for the cost so the stage stays calm
  tl.tween(survey, 0, { at: voice.on(5, "what the system's organization adds"), dur: 0.5, ease: ease.enter });

  // 6 — or a stronger model, or more computing, not the graph
  tl.tween(slots, 0, { at: voice.on(6, 'little'), dur: 0.6, ease: ease.enter });
  tl.tween(model, 1, { at: voice.on(6, 'stronger model'), dur: 0.6, ease: ease.pop });
  tl.tween(compute, 1, { at: voice.on(6, 'more computing'), dur: 0.6, ease: ease.pop });
  tl.tween(graphQ, 1, { at: voice.on(6, 'graph'), dur: 0.4, ease: ease.enter });

  // 7 — the answer: draw it, record it, trace it, test each suspect
  tl.tween(recap, 1, { at: voice.at(7), dur: 0.7, ease: ease.enter });
  tl.tween(oBack, 1, { at: voice.at(7), dur: 1.0, ease: ease.move });
  tl.tween(cam, HOME, { at: voice.at(7), dur: 1.6, ease: ease.move });
  tl.tween(soften, 0, { at: voice.at(7), dur: 1.2, ease: ease.move });
  tl.tween(checkLbl, 1, { at: voice.at(7) + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(testRed, 1, { at: voice.on(7, 'broke'), dur: 0.6, ease: ease.enter });
  tl.tween(w1, 1, { at: voice.on(7, 'Draw'), dur: 0.4, ease: ease.enter });
  tl.tween(w2, 1, { at: voice.on(7, 'record'), dur: 0.4, ease: ease.enter });
  tl.tween(tagsPulse, 1, { at: voice.on(7, 'record'), dur: 0.9, ease: ease.linear });
  tl.tween(w3, 1, { at: voice.on(7, 'trace'), dur: 0.4, ease: ease.enter });
  tl.tween(traceA, 1, { at: voice.on(7, 'trace'), dur: 0.6, ease: ease.linear });
  tl.tween(traceB, 1, { at: voice.on(7, 'trace') + 0.55, dur: 0.6, ease: ease.linear });
  tl.tween(rings2, 1, { at: voice.on(7, 'trace') + 1.0, dur: 0.4, ease: ease.enter });
  tl.tween(w4, 1, { at: voice.on(7, 'test each suspect'), dur: 0.4, ease: ease.enter });
  tl.tween(shard2On, 1, { at: voice.on(7, 'test each suspect'), dur: 0.3, ease: ease.enter });
  tl.tween(shard2, 1, { at: voice.on(7, 'each') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(shard2, 2, { at: voice.on(7, 'suspect') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(logsFill, 1, { at: voice.on(7, 'suspect') + 0.4, dur: 0.4, ease: ease.move });

  // 8 — the map won't name it: the logs marker empties; it narrows where to look (the other jobs drop out again);
  //     then the evidence says which: a shard touches the logs marker and only that one fills. Held, no fade.
  // the gold rings of the recap give way to one neutral ring and a hollow marker on each of the three: no suspect
  // is named yet. The failed test stays red the whole line.
  tl.tween(wordsOut, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(shard2On, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(neutral, 1, { at: voice.at(8), dur: 0.7, ease: ease.move });
  tl.tween(stillLbl, 1, { at: voice.at(8) + 0.2, dur: 0.5, ease: ease.enter });
  const nar = voice.on(8, 'narrows where to look');
  tl.tween(oDimEnd, 1, { at: nar, dur: 0.8, ease: ease.move });
  tl.tween(narrowEnd, 1, { at: nar, dur: 1.0, ease: ease.move });
  tl.tween(narrowLbl, 1, { at: nar, dur: 0.6, ease: ease.enter });
  // the evidence visits each marker in turn: reproduce, code, then logs, which alone gets a tick
  const ev = voice.on(8, 'evidence has to say');
  tl.tween(shard3On, 1, { at: ev - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(shard3, 1, { at: ev + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(shard3, 2, { at: ev + 0.8, dur: 0.45, ease: ease.move });
  tl.tween(tickEnd, 1, { at: ev + 1.3, dur: 0.35, ease: ease.draw });
  tl.tween(fitEnd, 1, { at: ev + 1.35, dur: 0.4, ease: ease.enter });
  // only then, on "which one it was", logs gets the gold ring and a solid marker, and the other two rings go
  const which = voice.on(8, 'which one it was');
  tl.tween(endFill, 1, { at: which, dur: 0.5, ease: ease.move });
  tl.tween(othersEnd, 1, { at: which, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, clothes, narrowRT, narrowC, checkRun, checkOut, tmo, strike, oBack, oDimEnd, inbox, undo,
    shard3On, shard3, endFill, ringFill, bad, othersOut, illus, wave, depLbl, dissolve, regrow,
    redoR, redoT, redoLbl, keep, pulseR, pulseC, asWas, email, send, tug, emailLbl, flag, ret, corr, corrSend, compLbl,
    emailOut, soften, checkLbl, survey, slots, model, compute, graphQ, recap, testRed, w1, w2, w3, w4, wordsOut,
    tagsPulse, traceA, traceB, rings2, shard2On, shard2, logsFill, narrowEnd, narrowLbl, othersEnd, part1, part2, overhead, neutral, stillLbl, tickEnd, fitEnd,
  };
}
const scene = buildScene();

/** pieces of the thrown-out knot */
const SHARDS = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 9) * Math.PI * 2 + 0.4;
  return { dx: Math.cos(a), dy: Math.sin(a), r: 3 + (i % 3) * 1.5, d: 40 + (i % 4) * 14 };
});

/** the two untested comparisons (on the screen): one part alone, and the same part wired into a small map */
const BOX_X = [920, 1150];
const BOX_Y = 300;
const BOX_W = 200;
const BOX_H = 170;
/** the part alone: a large knot on the left of the box and a short run of its own steps */
const ALONE_R = 16;
const ALONE_X = BOX_X[0] - 58;
const ALONE_STEPS = [BOX_X[0] - 8, BOX_X[0] + 28, BOX_X[0] + 64];
const ALONE_RUN = curve([ALONE_X, BOX_Y], [ALONE_STEPS[2], BOX_Y], 0);
/** the small three-to-one web in the right box; node 0 is the logs dot */
const MINI_WEB: P[] = [
  [-56, -44],
  [-56, 0],
  [-56, 44],
  [52, 0],
];

export function Render({ s }: { s: SceneState }) {
  const camS = s.get(scene.cam);
  const ks = camS.k;
  const sz = (px: number) => px / Math.max(1, ks * 0.9);
  const life = s.get(scene.life);
  const pos = ON_WEB;

  const bad = s.get(scene.bad);
  const dissolve = s.get(scene.dissolve);
  const regrow = s.get(scene.regrow);
  const wave = s.get(scene.wave);
  const redoR = s.get(scene.redoR);
  const redoT = s.get(scene.redoT);
  const narrowRT = s.get(scene.narrowRT);
  const narrowEnd = s.get(scene.narrowEnd);
  const soften = s.get(scene.soften);
  const testRed = s.get(scene.testRed);
  const keep = bump(s.get(scene.keep));
  const asWas = s.get(scene.asWas);
  const tagsPulse = bump(s.get(scene.tagsPulse));

  // greyness from the wave, undone by the redo
  const gEdgeL = clamp(wave / 0.35) * (1 - clamp(redoR * 1.4));
  const gRepair = span(wave, 0.3, 0.45) * (1 - clamp((redoR - 0.85) * 7));
  const gEdgeT = span(wave, 0.45, 0.8) * (1 - clamp(redoT * 1.4));
  const gTest = span(wave, 0.8, 0.95) * (1 - clamp((redoT - 0.85) * 7));

  const repairColor = mix(SILK, GREY, Math.max(gRepair * 0.9, narrowRT * 0.7, narrowEnd * 0.6));
  const testBase = mix(SILK, BAD, testRed);
  // the failed test is never greyed by the narrowing at the end: it is still failing
  const testColor = mix(testBase, GREY, Math.max(gTest * 0.9, narrowRT * 0.5));
  const dimOf = (isRepair: boolean) => Math.max(isRepair ? gRepair : gTest, isRepair ? narrowEnd : 0);

  // sparks
  const sparks: { p: P; color: string; op: number }[] = [];
  const along = (a: P, b: P, u: number, color: string, back = false) => {
    if (u <= 0 || u >= 1) return;
    sparks.push({ p: at(curve(a, b, 10), back ? 1 - u : u), color, op: Math.min(1, Math.sin(Math.PI * u) * 2.5) });
  };
  along(pos.logs, pos.repair, redoR, SILK_HI);
  along(pos.repair, pos.test, redoT, SILK_HI);
  along(pos.repair, pos.test, s.get(scene.traceA), SUSPECT, true);
  for (const j of LEFT) along(pos[j], pos.repair, s.get(scene.traceB), SUSPECT, true);

  // the logs knot: red, thrown out, regrown
  const oldR = KNOT_R * (1 - dissolve);
  const logsName = bad * (1 - regrow);

  // suspects at the start (from chapter 3) and at the end
  const othersOut = s.get(scene.othersOut);
  const rings2 = s.get(scene.rings2);
  const recap = s.get(scene.recap);
  const othersEnd = s.get(scene.othersEnd);
  const ringOp = (j: Job) => (j === 'logs' ? 1 - clamp(dissolve * 2) + rings2 : (1 - othersOut + rings2) * (1 - othersEnd));
  const ringFill = (j: Job) => (j === 'logs' ? s.get(scene.ringFill) + s.get(scene.logsFill) : 0);
  // the last line: one neutral ring and a hollow marker each; logs alone turns gold and solid on "which one it was"
  const neutral = s.get(scene.neutral);
  const endFill = s.get(scene.endFill);

  // evidence
  const shard3 = s.get(scene.shard3);
  const shard3P = shard3 <= 1 ? lerpP(END_STOP[0], END_STOP[1], shard3) : lerpP(END_STOP[1], END_STOP[2], shard3 - 1);
  // the other jobs: dimmed out of the search all chapter, back with the whole web in the recap, out again at the end
  const oDim = Math.max(1 - s.get(scene.oBack), s.get(scene.oDimEnd));
  const checkRun = s.get(scene.checkRun);
  const checkOut = s.get(scene.checkOut);
  const strike = s.get(scene.strike);
  const shard2 = s.get(scene.shard2);
  const si = Math.min(1, Math.floor(shard2));
  const shard2P = lerpP(RECAP_PATH[si], RECAP_PATH[si + 1], shard2 - si);

  // email
  const emailOut = s.get(scene.emailOut);
  const emailOp = s.get(scene.email) * (1 - emailOut);
  const send = s.get(scene.send);
  const tug = bump(s.get(scene.tug));
  const corr = s.get(scene.corr) * (1 - emailOut);
  const corrSend = s.get(scene.corrSend);

  // the limits
  const slots = s.get(scene.slots);
  const model = s.get(scene.model) * (1 - recap);
  const compute = s.get(scene.compute) * (1 - recap);
  const graphQ = s.get(scene.graphQ) * (1 - recap);

  const wordsOut = s.get(scene.wordsOut);
  const words = [
    { t: 'draw it', v: s.get(scene.w1) },
    { t: 'record it', v: s.get(scene.w2) },
    { t: 'trace it', v: s.get(scene.w3) },
    { t: 'test each suspect', v: s.get(scene.w4) },
  ];
  const wordX = [420, 575, 735, 950];

  const webOp = 1 - 0.45 * soften;

  return (
    <g>
      <Camera {...camS}>
        <Defs id={ID} />
        <Room id={ID} y={290} />

        <g opacity={webOp}>
          {/* threads */}
          {EDGES.map(([a, b]) => {
            const cv = curve(pos[a], pos[b], 10);
            const grey = a === 'logs' ? gEdgeL : b === 'test' ? gEdgeT : 0;
            const greyFrom = a === 'logs' ? clamp(wave / 0.35) : b === 'test' ? span(wave, 0.45, 0.8) : 0;
            const tr = b === 'test' ? clamp(s.get(scene.traceA) * 1.2) : clamp(s.get(scene.traceB) * 1.2);
            return (
              <g key={`${a}-${b}`}>
                <Silk cv={cv} op={0.9} w={2.2} life={life} arrow color={mix(SILK, GREY, b === 'test' ? Math.max(narrowRT, narrowEnd) * 0.5 : 0)} />
                {grey > 0.003 && <Silk cv={cv} to={greyFrom} color={GREY} op={grey} w={2.6} life={life} dew={false} />}
                {tr > 0.003 && recap > 0 && <Silk cv={cv} from={1 - tr} to={1} color={SUSPECT} op={0.75 * (1 - wordsOut * 0.4)} w={1.8} life={life} dew={false} />}
              </g>
            );
          })}
          <Silk cv={curve(pos.repair, CHECK_AT, -8)} color={mix(CHECKER, GREY, Math.max(s.get(scene.narrowC) * (1 - recap), narrowEnd) * 0.8)} op={0.6} w={2} life={life} arrow endR={CHECK_R} />

          {/* the check's thread runs to the logs knot and lands there */}
          {checkRun > 0.003 && checkOut < 0.997 && (
            <g opacity={1 - checkOut}>
              <Silk cv={CHECK_CV} to={checkRun} color={CHECKER} op={0.95} w={2.2} life={life} dew={false} arrow endR={KNOT_R + 14} />
              {checkRun < 1 && <Spark x={at(CHECK_CV, checkRun)[0]} y={at(CHECK_CV, checkRun)[1]} r={7} color={CHECKER} />}
            </g>
          )}

          {/* the other jobs: made up, never joined to repair or test */}
          <OtherJobs id={ID} faint={0.6} dim={oDim} cross={oDim} life={life} />

          {sparks.map((sp, k) => (
            <Spark key={`s${k}`} x={sp.p[0]} y={sp.p[1]} r={7} color={sp.color} op={sp.op} />
          ))}

          {/* the record line left from chapter 3 */}
          {s.get(scene.clothes) > 0.003 && (
            <g opacity={s.get(scene.clothes)}>
              <line x1={SLOT[0]} y1={LINE_Y} x2={SLOT[0] + 42 * 5} y2={LINE_Y} stroke={PAPER} strokeWidth={1.4} opacity={0.75} />
              {[1, 2, 3, 4, 5].map((k) => (
                <Tag key={k} x={SLOT[0] + 42 * k} y={LINE_Y} string={8} fill={1} swing={2 * Math.sin(life * 1.3 + k)} />
              ))}
            </g>
          )}

          {/* knots */}
          {JOBS.map((j, i) => {
            const p = pos[j];
            const L = webLabel(j, p);
            const tp = tagAt(p);
            const isLeft = i < 3;
            if (j === 'logs') {
              return (
                <g key={j}>
                  {oldR > 1 && <Knot id={ID} tag="logs-old" x={p[0]} y={p[1]} r={oldR} color={mix(SILK, BAD, bad)} glow={1 + bad * 0.8} />}
                  {strike > 0.003 && dissolve < 1 && (
                    <g opacity={1 - dissolve} stroke={TXT} strokeWidth={5} strokeLinecap="round">
                      <path d={`M${p[0] - 30},${p[1] - 30} L${p[0] + 30},${p[1] + 30}`} pathLength={1} strokeDasharray={`${clamp(strike * 2)} 2`} />
                      <path d={`M${p[0] + 30},${p[1] - 30} L${p[0] - 30},${p[1] + 30}`} pathLength={1} strokeDasharray={`${clamp(strike * 2 - 1)} 2`} />
                    </g>
                  )}
                  {dissolve > 0 && dissolve < 1 &&
                    SHARDS.map((sh, k) => (
                      <circle key={k} cx={p[0] + sh.dx * sh.d * dissolve} cy={p[1] + sh.dy * sh.d * dissolve + 30 * dissolve * dissolve} r={sh.r} fill={BAD} opacity={1 - dissolve} />
                    ))}
                  {regrow > 0.003 && <Knot id={ID} tag="logs-new" x={p[0]} y={p[1]} r={KNOT_R * Math.min(1.15, regrow)} glow={1 + 0.8 * bump(regrow) + tagsPulse * 0.6} />}
                  <Label x={L.x} y={L.y} text="logs" size={sz(30)} anchor={L.anchor} op={1 - logsName} />
                  <Label x={L.x} y={L.y} text="misread logs" size={sz(30)} anchor={L.anchor} color={BAD} weight={600} op={logsName} />
                  {/* the old record falls away; a fresh one fills once it's redone */}
                  <g opacity={1 - dissolve} transform={`translate(0,${50 * dissolve * dissolve})`}>
                    <Tag x={tp[0]} y={tp[1]} fill={1} swing={3.5 * Math.sin(life * 1.3) + 30 * dissolve} />
                  </g>
                  {regrow > 0.003 && <Tag x={tp[0]} y={tp[1]} fill={clamp(regrow * 2 - 1)} lit={tagsPulse} op={regrow} swing={3.5 * Math.sin(life * 1.3)} />}
                </g>
              );
            }
            const isRepair = j === 'repair';
            const isTest = j === 'test';
            const color = isRepair ? repairColor : isTest ? testColor : SILK;
            const ring = isRepair ? (redoR > 0 && redoR < 1 ? redoR : 0) : isTest ? (redoT > 0 && redoT < 1 ? redoT : 0) : 0;
            const glow = isLeft
              ? 1 + 0.9 * (j === 'repro' ? bump(s.get(scene.pulseR)) : bump(s.get(scene.pulseC))) + 0.6 * keep + 0.7 * asWas
              : (1 - 0.6 * dimOf(isRepair)) + (isRepair ? bump(clamp((redoR - 0.9) * 10)) : bump(clamp((redoT - 0.9) * 10)));
            const nameColor = isLeft ? TXT : mix(isTest && testRed > 0.5 ? BAD : TXT, MUTE, Math.max(isRepair ? gRepair : gTest, isRepair ? narrowEnd * 0.7 : 0));
            return (
              <g key={j}>
                {isLeft && asWas > 0.003 && <circle cx={p[0]} cy={p[1]} r={KNOT_R + 22} fill="none" stroke={SILK_HI} strokeWidth={2} opacity={0.6 * asWas} />}
                <Knot id={ID} tag={j} x={p[0]} y={p[1]} color={color} glow={glow + tagsPulse * 0.5} ring={ring} />
                <Label x={L.x} y={L.y} text={NAME[j]} size={sz(30)} anchor={L.anchor} color={nameColor} />
                <Tag x={tp[0]} y={tp[1]} fill={1} lit={(isLeft ? asWas : 0) + tagsPulse} swing={3.5 * Math.sin(life * 1.3 + i)} op={1 - 0.4 * (isLeft ? 0 : dimOf(isRepair))} />
              </g>
            );
          })}

          {/* the checker */}
          <Knot id={ID} tag="check" x={CHECK_AT[0]} y={CHECK_AT[1]} r={CHECK_R} color={mix(CHECKER, GREY, Math.max(s.get(scene.narrowC) * (1 - recap), narrowEnd) * 0.8)} glow={0.7} />
          <Label x={CHECK_AT[0] + 40} y={CHECK_AT[1] + 10} text="checker" size={sz(30)} anchor="start" color={mix(CHECKER, GREY, Math.max(s.get(scene.narrowC) * (1 - recap), narrowEnd) * 0.7)} op={s.get(scene.checkLbl)} />

          {/* suspects */}
          {LEFT.map((j, i) => (
            <SuspectRing key={j} x={pos[j][0]} y={pos[j][1]} op={clamp(ringOp(j)) * (1 - neutral)} fill={clamp(ringFill(j))} spin={life * 25 + i * 40} q={1 - clamp(ringFill(j) * 2)} />
          ))}
          {/* the last line: a neutral ring and a hollow marker on each of the three */}
          {neutral > 0.003 &&
            LEFT.map((j) => {
              const isLogs = j === 'logs';
              const op = neutral * (isLogs ? 1 : 1 - othersEnd);
              if (op <= 0.003) return null;
              const [x, y] = pos[j];
              const m: P = [x + RING_R * Math.cos(MARK_A), y + RING_R * Math.sin(MARK_A)];
              const gold = isLogs ? endFill : 0;
              return (
                <g key={`n${j}`} opacity={op}>
                  <circle cx={x} cy={y} r={RING_R} fill="none" stroke={MUTE} strokeWidth={2.5} opacity={0.85 * (1 - gold)} />
                  {gold > 0.003 && <SuspectRing x={x} y={y} r={RING_R} fill={1} q={0} op={gold} />}
                  <circle cx={m[0]} cy={m[1]} r={11} fill={mix('#0c1110', SUSPECT, gold)} stroke={mix(TXT, SUSPECT, gold)} strokeWidth={2.5} />
                </g>
              );
            })}
          {s.get(scene.tickEnd) > 0.003 && (
            <path d={`M${TICK_AT[0] - 13},${TICK_AT[1]} L${TICK_AT[0] - 4},${TICK_AT[1] + 10} L${TICK_AT[0] + 14},${TICK_AT[1] - 12}`} fill="none" stroke={EVID} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${s.get(scene.tickEnd)} 2`} />
          )}
          <Label x={END_STOP[2][0] + 22} y={END_STOP[2][1] + 8} text="fits the evidence" size={28} anchor="start" color={EVID} op={s.get(scene.fitEnd)} />
          <Label x={ON_WEB.test[0] + 46} y={ON_WEB.test[1] + 8} text="still failing" size={26} anchor="start" color={BAD} op={s.get(scene.stillLbl)} />
          <Shard x={shard3P[0]} y={shard3P[1]} op={s.get(scene.shard3On)} s={1 + 0.3 * bump(endFill)} />
          <Shard x={shard2P[0]} y={shard2P[1]} op={s.get(scene.shard2On)} />
        </g>

        {/* the made-up misreading from chapter 1, back beside the logs */}
        {s.get(scene.tmo) > 0.003 && (
          <g opacity={s.get(scene.tmo)} transform={`translate(${ON_WEB.logs[0] - 120},${ON_WEB.logs[1] - 62})`}>
            <rect x={-70} y={-26} width={140} height={38} rx={6} fill="#1a0f10" stroke={BAD} strokeWidth={2} />
            <Label x={0} y={2} text="timeout?" size={26} weight={600} color={BAD} />
          </g>
        )}
        <Example x={ON_WEB.logs[0] - 58} y={ON_WEB.logs[1] + 40} op={s.get(scene.illus)} />

        {/* the email that can't be pulled back, sent to an inbox, and the correction sent after it */}
        {emailOp > 0.003 && (
          <g opacity={emailOp}>
            {(() => {
              const ex = EMAIL[0] - 12 * tug;
              const cv = curve([ex, EMAIL[1]], INBOX, 10 * (1 - tug));
              return (
                <g>
                  <Silk cv={cv} to={send} op={0.85} w={2} life={life} dew={false} arrow={send > 0.98} endR={20} />
                  {send > 0 && send < 1 && <Spark x={at(cv, send)[0]} y={at(cv, send)[1]} r={6} color={PAPER} />}
                  <Knot id={ID} tag="email" x={ex} y={EMAIL[1]} r={22} color={SILK} glow={0.8} />
                </g>
              );
            })()}
            <Knot id={ID} tag="inbox" x={INBOX[0]} y={INBOX[1]} r={18} color={PAPER} glow={0.4 + 0.8 * bump(clamp(send * 1.05 - 0.05))} op={clamp(send * 3)} />
            <Label x={INBOX[0]} y={INBOX[1] + 50} text="inbox" size={26} color={PAPER} op={s.get(scene.inbox)} />
            <Label x={EMAIL[0] - 36} y={EMAIL[1] + 9} text="email" size={28} anchor="end" op={s.get(scene.emailLbl)} />
            {/* the checkpoint: a flag planted on the repair-to-test thread, a marked point to return to */}
            {s.get(scene.flag) > 0.003 && (
              <g opacity={clamp(s.get(scene.flag))} transform={`translate(${FLAG_AT[0].toFixed(1)},${FLAG_AT[1].toFixed(1)})`}>
                <circle r={5} fill={PAPER} />
                <line x1={0} y1={0} x2={0} y2={-FLAG_H * Math.min(1, s.get(scene.flag))} stroke={PAPER} strokeWidth={2.5} strokeLinecap="round" />
                <path d={`M0,${-FLAG_H} L30,${-FLAG_H + 10} L0,${-FLAG_H + 20} Z`} fill={PAPER} opacity={clamp(s.get(scene.flag) * 1.5 - 0.5)} />
              </g>
            )}
            <Label x={FLAG_AT[0]} y={FLAG_AT[1] - FLAG_H - 14} text="checkpoint" size={26} color={PAPER} op={clamp(s.get(scene.flag))} />
            {/* "return to": a dashed arrow curves back from the sent email to the flag */}
            {s.get(scene.ret) > 0.003 && (() => {
              const u = s.get(scene.ret);
              const head = at(RET_CV, u);
              const tan = at(RET_CV, Math.max(0, u - 0.04));
              const ang = (Math.atan2(head[1] - tan[1], head[0] - tan[0]) * 180) / Math.PI;
              return (
                <g>
                  <path d={partial(RET_CV, u)} fill="none" stroke={PAPER} strokeWidth={2.4} strokeDasharray="7 7" strokeLinecap="round" opacity={0.9} />
                  <path d={`M-11,-8 L1,0 L-11,8`} transform={`translate(${head[0].toFixed(1)},${head[1].toFixed(1)}) rotate(${ang.toFixed(1)})`} fill="none" stroke={PAPER} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" opacity={u > 0.97 ? 1 : 0} />
                </g>
              );
            })()}
          </g>
        )}
        {corr > 0.003 && (
          <g opacity={corr}>
            {(() => {
              const cv = curve(CORR, INBOX, -10);
              return (
                <g>
                  <Silk cv={cv} to={corrSend} op={0.85} w={2} life={life} dew={false} arrow={corrSend > 0.98} endR={20} />
                  {corrSend > 0 && corrSend < 1 && <Spark x={at(cv, corrSend)[0]} y={at(cv, corrSend)[1]} r={6} color={SILK_HI} />}
                  <Knot id={ID} tag="corr" x={CORR[0]} y={CORR[1]} r={20 * Math.min(1.1, corr)} color={SILK} glow={1} />
                </g>
              );
            })()}
            <Label x={CORR[0] - 34} y={CORR[1] + 9} text="correction" size={28} anchor="end" />
          </g>
        )}
      </Camera>

      {/* words on the screen */}
      <Label x={640} y={80} text="depended on that reading" size={32} weight={400} color={MUTE} op={s.get(scene.depLbl)} />
      <Label x={640} y={80} text="redo only this" size={32} weight={400} color={SILK_HI} op={s.get(scene.redoLbl)} />
      <Label x={630} y={80} text="can't undo" size={34} weight={400} anchor="end" op={s.get(scene.undo)} />
      <Label x={646} y={80} text="→ correct it" size={34} weight={400} anchor="start" color={SILK_HI} op={s.get(scene.compLbl)} />
      <Label x={640} y={80} text="a survey of others' work" size={36} weight={400} op={s.get(scene.survey)} />

      {/* the comparisons that haven't been run: one part alone, and the same part inside the map */}
      {slots > 0.003 && (() => {
        const p1 = s.get(scene.part1);
        const p2 = s.get(scene.part2);
        const dot1: P = [ALONE_X, BOX_Y];
        const dot2: P = [BOX_X[1] + MINI_WEB[0][0], BOX_Y + MINI_WEB[0][1]];
        // the same dot slides over from the left box into its place in the web
        const moving = lerpP(dot1, dot2, p2);
        const wire = span(p2, 0.45, 1);
        return (
          <g opacity={slots}>
            {BOX_X.map((x) => (
              <g key={x}>
                <rect x={x - BOX_W / 2} y={BOX_Y - BOX_H / 2} width={BOX_W} height={BOX_H} rx={18} fill="none" stroke={PAPER} strokeWidth={2} strokeDasharray="8 8" opacity={0.7} />
                <Label x={x} y={BOX_Y + BOX_H / 2 + 34} text="not yet tested" size={26} color={MUTE} />
              </g>
            ))}
            {/* one part alone, drawn large: a knot about 30 px across with a short run of its own steps */}
            {p1 > 0.003 && (
              <g opacity={clamp(p1 * 2)}>
                <Silk cv={ALONE_RUN} to={clamp(p1 * 1.4 - 0.2)} op={0.9} w={1.8} life={life} dew={false} />
                {ALONE_STEPS.map((x, k) => (
                  <circle key={k} cx={x} cy={BOX_Y} r={6} fill={SILK} opacity={clamp(p1 * 3 - 1 - k * 0.4)} />
                ))}
              </g>
            )}
            <Knot id={ID} tag="part-alone" x={dot1[0]} y={dot1[1]} r={ALONE_R * Math.min(1.1, p1)} color={SILK} glow={0.9} op={clamp(p1 * 2)} />
            <Label x={BOX_X[0]} y={BOX_Y - BOX_H / 2 - 16} text="one part alone" size={26} op={p1} />
            {/* the same part in the map */}
            {wire > 0.003 && (
              <g opacity={wire}>
                {MINI_WEB.slice(0, 3).map(([x, y], i) => {
                  const a: P = [BOX_X[1] + x, BOX_Y + y];
                  const b: P = [BOX_X[1] + MINI_WEB[3][0], BOX_Y + MINI_WEB[3][1]];
                  const cv = curve(a, b, 0);
                  return <Silk key={i} cv={cv} to={wire} op={0.9} w={1.6} life={life} dew={false} arrow endR={14} />;
                })}
                {MINI_WEB.slice(1).map(([x, y], i) => (
                  <circle key={i} cx={BOX_X[1] + x} cy={BOX_Y + y} r={11} fill="#0c1110" stroke={SILK} strokeWidth={1.8} />
                ))}
              </g>
            )}
            {p2 > 0.003 && <Knot id={ID} tag="part-in-map" x={moving[0]} y={moving[1]} r={lerp(ALONE_R, 13, p2)} color={SILK} glow={0.9} op={clamp(p2 * 3)} />}
            <Label x={(BOX_X[0] + BOX_X[1]) / 2 - 15} y={BOX_Y + BOX_H / 2 + 80} text="runtime overhead: also to be assessed" size={24} color={PAPER} op={s.get(scene.overhead)} />
            <Label x={BOX_X[1]} y={BOX_Y - BOX_H / 2 - 46} text="the same part" size={26} op={wire} />
            <Label x={BOX_X[1]} y={BOX_Y - BOX_H / 2 - 16} text="in the map" size={26} op={wire} />
          </g>
        );
      })()}

      {/* other causes: a stronger model, more computing */}
      {model > 0.003 && (
        <g opacity={model} transform={`translate(950,250) rotate(${-10 * model}) scale(${Math.min(1.1, model)})`}>
          <circle r={70} fill={AGENT} opacity={0.08} />
          <circle r={46} fill={AGENT} opacity={0.9} />
          <circle r={46} fill={`url(#${ID}-shade)`} />
        </g>
      )}
      <Label x={950} y={350} text="model?" size={32} color={AGENT} op={model} />
      {compute > 0.003 && (
        <g opacity={compute} transform={`translate(1135,300) rotate(${-8 * compute})`}>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <g key={k} transform={`translate(0,${-k * 13 * Math.min(1, compute * 1.2)})`}>
              <ellipse cx={0} cy={8} rx={44} ry={13} fill="#a8843a" />
              <ellipse cx={0} cy={0} rx={44} ry={13} fill="#e8c46a" stroke="#fff1c2" strokeWidth={1} />
            </g>
          ))}
        </g>
      )}
      <Label x={1135} y={350} text="compute?" size={32} color="#e8c46a" op={compute} />
      <Label x={490} y={80} text="graph?" size={34} color={SILK} op={graphQ} />

      {/* the answer, word by word */}
      {words.map((w, i) => (
        <Label key={w.t} x={wordX[i]} y={78} text={w.t} size={30} weight={i === 3 ? 600 : 400} color={i === 3 ? SUSPECT : TXT} op={w.v * (1 - wordsOut)} />
      ))}
      <Label x={700} y={80} text="where to look, not which" size={36} weight={400} color={SUSPECT} op={s.get(scene.narrowLbl)} />
    </g>
  );
}
export const vizScene = () => scene;

// Practice That Pushes Back, chapter 4: two whole walls, frozen beside evolving, compared inside one paper (the
// evolving trail climbs higher, then runs along a plateau: a sketch, not data); the bolted gear holds the climbers in
// place, then lets go; the rule turns system and log into the next system, and a second gear rewrites the rule's
// own teeth; the limits; and at the end everything turning, practice that pushes back.
import { Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  CYAN,
  CastDefs,
  Climber,
  GRID,
  Gauge,
  Gear,
  Glow,
  Hold,
  ICE,
  Label,
  MUTED,
  Motes,
  V0,
  V1,
  WALL,
  WH,
  WHITE,
  WW,
  Wall,
  braidPts,
  clamp,
  glowUrl,
  hangAt,
  holdX,
  holdY,
  lerp,
  mix,
  pulse,
  smooth,
  stag,
  strandX,
  toStage,
  trailD,
} from './cast';
import type { Box, Pt, Shape } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'practice-that-pushes-back-4';

const MID = WALL.x + WW / 2; // 560
const GAUGE_X = WALL.x + WW + 52;
const G_Y0 = WALL.y + 50;
const G_Y1 = WALL.y + WH - 30;
const GEAR_R = 100;
const GEAR_CORNER: Pt = [WALL.x + 38, WALL.y + WH - 44];
const GEAR_SMALL = 0.58;
const GEAR_BIG: Pt = [200, 330];
const INNER_R = 38;

// ---- the evidence: two whole walls side by side, with a clear gap
const L_BOX: Box = { x: 150, y: WALL.y };
const R_BOX: Box = { x: 554, y: WALL.y };
const PAIR_CX = (L_BOX.x + R_BOX.x + WW + 16) / 2; // 520
/** the frame of one paper, around the pair */
const PAPER = { x: L_BOX.x - 22, y: WALL.y - 58, w: R_BOX.x + WW + 16 + 22 - (L_BOX.x - 22), h: WH + 72 };
/** another paper, off to the right, for "doesn't pool" */
const OTHER = { x: PAPER.x + PAPER.w + 40, y: WALL.y + 40, w: 290, h: 330 };

// the two climbers' trails, drawn in WALL coordinates and moved with each wall (a shape from the survey's sentence)
const BOTTOM = holdY(1.2);
const curve = (h: number, flat: number): Pt[] => {
  const pts: Pt[] = [];
  const x0 = WALL.x + 30;
  const w = WW - 60;
  for (let i = 0; i <= 30; i++) {
    const s = i / 30;
    const rise = s < flat ? (1 - Math.exp((-4 * s) / flat)) / (1 - Math.exp(-4)) : 1;
    pts.push([x0 + s * w, BOTTOM - h * rise]);
  }
  return pts;
};
const FROZEN_PTS = curve(140, 0.5);
const EVOLVE_PTS = curve(270, 0.66);
const FROZEN_D = trailD(FROZEN_PTS);
const EVOLVE_D = trailD(EVOLVE_PTS);
const PLATEAU_Y = BOTTOM - 270;
const along = (pts: Pt[], u: number): Pt => {
  const f = clamp(u) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  const k = f - i;
  return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)];
};
const FROST = (() => {
  const rand = mulberry32(77);
  return Array.from({ length: 46 }, () => [WALL.x + 6 + rand() * (WW - 12), WALL.y + 6 + rand() * (WH - 12), 0.8 + rand() * 1.6]);
})();
/** where each wall's opponent hangs: the same spot, one frozen stiff and one moving */
const C_SPOT = hangAt(WALL.x + 60, 6.2);

// ---- the rule's five decisions, on teeth 7..3 (left side of the gear when it rests at a whole turn)
const DECISIONS: { tooth: number; word: string; tip: number; w: number; lean: number }[] = [
  { tooth: 7, word: 'what', tip: 1.12, w: 0.12, lean: -0.08 },
  { tooth: 6, word: 'when', tip: 1.06, w: 0.3, lean: 0.1 },
  { tooth: 5, word: 'how', tip: 1.14, w: 0.18, lean: 0 },
  { tooth: 4, word: 'where', tip: 1.07, w: 0.32, lean: -0.12 },
  { tooth: 3, word: 'how to judge', tip: 1.11, w: 0.15, lean: 0.12 },
];
/** line 6: the lone system re-cuts one of its own teeth (tooth k = 2, the one left lit), a new shape each time */
const RECUTS: { tip: number; w: number; lean: number }[] = [
  { tip: 1.24, w: 0.1, lean: -0.18 },
  { tip: 1.04, w: 0.34, lean: 0.14 },
  { tip: 1.2, w: 0.2, lean: 0.24 },
  { tip: 1.12, w: 0.28, lean: -0.08 },
];
/** where the log rests, above the gear, while "log" is being explained */
const LOG_PARK: Pt = [GEAR_BIG[0] + 10, 138];
const GHOSTS: { x: number; y: number; r: number; sp: number }[] = [
  { x: 1150, y: 150, r: 42, sp: 50 },
  { x: 1190, y: 470, r: 34, sp: -70 },
  { x: 1010, y: 500, r: 26, sp: 90 },
];
/** the new wall's holds after the rule turns: same grid, new shapes */
const RENEW: Shape[] = (() => {
  const rand = mulberry32(4242);
  const kinds: Shape[] = ['square', 'hex', 'blob', 'diamond', 'square', 'tri', 'square'];
  return GRID.map(() => kinds[Math.floor(rand() * kinds.length)]);
})();

// ---- line 3: the braid as far as the climbers have got when the rule holds them
const B_HELD = 3.0;
const A_TOP: Pt = [holdX(2), WALL.y - 40];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const cam = tl.channel<CameraState>('cam', { x: 572, y: 344, k: 1.08 }, cameraInterp);
  // evidence
  const split = tl.channel('split', 0);
  const ice = tl.channel('ice', 0);
  const frozenLbl = tl.channel('frozenLbl', 0);
  const cFrozen = tl.channel('cFrozen', 0);
  const evolveLbl = tl.channel('evolveLbl', 0);
  const cEvolve = tl.channel('cEvolve', 0);
  const twins = tl.channel('twins', 0);
  const papers = tl.channel('papers', 0);
  const paperFrame = tl.channel('paperFrame', 0);
  const other = tl.channel('other', 0);
  const reachOver = tl.channel('reachOver', 0);
  const pL = tl.channel('pL', 0);
  const pR = tl.channel('pR', 0);
  const plateau = tl.channel('plateau', 0);
  const sketchLbl = tl.channel('sketchLbl', 0);
  const shrinkLbl = tl.channel('shrinkLbl', 0);
  const evidenceOut = tl.channel('evidenceOut', 1);
  // the rule, holding the climbers
  const gear = tl.channel('gear', 0);
  const bolt = tl.channel('bolt', 1);
  const gearGlow = tl.channel('gearGlow', 0);
  const hand = tl.channel('hand', 0);
  const handLbl = tl.channel('handLbl', 0);
  const rods = tl.channel('rods', 0);
  const slack = tl.channel('slack', 0);
  const rot = tl.channel('rot', 0);
  const big = tl.channel('big', 0);
  const braid = tl.channel('braid', 0);
  const bp = tl.channel('bp', V0);
  const climbers = tl.channel('climbers', 0);
  // the mechanism
  const metaLbl = tl.channel('metaLbl', 0);
  const f1 = tl.channel('f1', 0);
  const f2 = tl.channel('f2', 0);
  const sysIn = tl.channel('sysIn', 0);
  const logIn = tl.channel('logIn', 0);
  const logLbl = tl.channel('logLbl', 0);
  const logPark = tl.channel('logPark', 0);
  const lone = tl.channel('lone', 0);
  const recut = tl.channel('recut', 0);
  const idle = tl.channel('idle', 0);
  const sysOut = tl.channel('sysOut', 0);
  const renew = tl.channel('renew', 0);
  const inner = tl.channel('inner', 0);
  const sysIn2 = tl.channel('sysIn2', 0);
  const logIn2 = tl.channel('logIn2', 0);
  const teethIn = tl.channel('teethIn', 0);
  const reshape = tl.channel('reshape', 0);
  // RQGM
  const rqgm = tl.channel('rqgm', 0);
  const toAgent = tl.channel('toAgent', 0);
  const toEval = tl.channel('toEval', 0);
  const gauge = tl.channel('gauge', 0);
  const meta = tl.channel('meta', 0);
  const flow = tl.channel('flow', 0);
  const flowOn = tl.channel('flowOn', 0);
  // limits
  const oneTooth = tl.channel('oneTooth', 0);
  const limitedLbl = tl.channel('limitedLbl', 0);
  const ghosts = tl.channel('ghosts', 0);
  const blur = tl.channel('blur', 0);
  const slots = tl.channel('slots', 0);
  // the answer
  const ghostWall = tl.channel('ghostWall', 0);
  const cLit = tl.channel('cLit', 1);
  const regrow = tl.channel('regrow', 0);
  const gaugeLit = tl.channel('gaugeLit', 1);
  const gearLit = tl.channel('gearLit', 1);
  const orbit = tl.channel('orbit', 0);
  const tile = tl.channel('tile', 0);
  const finalLbl = tl.channel('finalLbl', 0);
  const aTop = tl.channel('aTop', 0);
  const lean = tl.channel('lean', 0);
  const flatOn = tl.channel('flatOn', 0);
  const flatLbl = tl.channel('flatLbl', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the wall becomes two whole walls with a gap: frozen on the left, evolving on the right, the same model on both
  const ev = voice.on(0, 'evidence');
  tl.tween(split, 1, { at: ev - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(cam, { x: PAIR_CX, y: 350, k: 1.0 }, { at: ev - 0.1, dur: 1.4, ease: ease.move });
  const frozen = voice.on(0, 'frozen');
  tl.tween(ice, 1, { at: frozen - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(cFrozen, 1, { at: frozen - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(frozenLbl, 1, { at: frozen, dur: 0.5, ease: ease.enter });
  const evolving = voice.on(0, 'evolving');
  tl.tween(cEvolve, 1, { at: evolving - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(evolveLbl, 1, { at: evolving, dur: 0.5, ease: ease.enter });
  tl.tween(twins, 1, { at: voice.on(0, 'same model') - 0.1, dur: 0.6, ease: ease.enter });

  // 1 — other people's experiments; compared inside each paper (a frame closes round the pair); never pooled across
  // papers (two trails reach across the gap between papers and bounce back)
  tl.tween(papers, 1, { at: voice.on(1, "other people's"), dur: 0.5, ease: ease.enter });
  tl.tween(pL, 0.4, { at: voice.on(1, 'survey'), dur: 1.6, ease: ease.move });
  tl.tween(pR, 0.4, { at: voice.on(1, 'survey'), dur: 1.6, ease: ease.move });
  tl.tween(paperFrame, 1, { at: voice.on(1, 'within') - 0.05, dur: 1.0, ease: ease.draw });
  const pool = voice.on(1, "doesn't pool");
  tl.tween(cam, { x: 700, y: 350, k: 0.8 }, { at: pool - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(other, 1, { at: pool - 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(reachOver, 1, { at: voice.on(1, 'raw') - 0.1, dur: voice.after(1, 'papers') - voice.on(1, 'raw') + 0.5, ease: ease.linear });

  // 2 — the evolving wall's trail climbs higher, the gains shrink, and it runs along a plateau: a sketch, not data
  const n2 = voice.at(2);
  tl.tween(other, 0, { at: n2 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(papers, 0, { at: n2 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: PAIR_CX + 60, y: 350, k: 1.0 }, { at: n2 - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(sketchLbl, 1, { at: voice.on(2, 'reports') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pR, 0.62, { at: voice.on(2, 'most settings') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(pL, 0.75, { at: voice.on(2, 'most settings') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(pR, 0.8, { at: voice.on(2, 'gains shrank'), dur: 1.8, ease: ease.linear });
  tl.tween(shrinkLbl, 1, { at: voice.on(2, 'gains shrank'), dur: 0.6, ease: ease.enter });
  tl.tween(plateau, 1, { at: voice.on(2, 'plateau') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(pR, 1, { at: voice.on(2, 'plateau'), dur: 1.8, ease: ease.linear });

  // 3 — whole again; the climbers back on it, held by rods from the bolted, hand-written rule; it lets go
  const n3 = voice.at(3);
  for (const ch of [shrinkLbl, frozenLbl, evolveLbl, sketchLbl, paperFrame]) tl.tween(ch, 0, { at: n3 - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(evidenceOut, 0, { at: n3 - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(split, 0, { at: n3, dur: 1.2, ease: ease.move });
  tl.tween(ice, 0, { at: n3, dur: 1.0, ease: ease.move });
  tl.tween(cam, { x: 560, y: 372, k: 1.08 }, { at: n3, dur: 1.4, ease: ease.move });
  tl.tween(gear, 1, { at: n3 + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(braid, 1, { at: n3 + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(climbers, 1, { at: n3 + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(bp, B_HELD, { at: n3 + 0.6, dur: 1.0, ease: ease.move });
  tl.tween(rods, 1, { at: voice.on(3, 'hand-written') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(hand, 1, { at: voice.on(3, 'hand-written') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(handLbl, 1, { at: voice.on(3, 'hand-written'), dur: 0.5, ease: ease.enter });
  tl.tween(hand, 0, { at: voice.on(3, 'adapt'), dur: 0.8, ease: ease.enter });
  tl.tween(gearGlow, 1, { at: voice.on(3, 'holds them back') - 0.1, dur: 0.6, ease: ease.enter });
  const over = voice.on(3, 'hands that decision');
  tl.tween(bolt, 0, { at: over - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(slack, 1, { at: over - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(rods, 0, { at: over + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(gearGlow, 0.3, { at: over + 0.6, dur: 0.8, ease: ease.enter });
  tl.tween(rot, 360, { at: over, dur: voice.at(4) + 1.4 - over, ease: ease.move });
  tl.tween(handLbl, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.enter });

  // 4 — meta co-evolution. The rule takes in the system and the log and puts out the next system; then a second,
  // smaller gear takes in the system, the log and the rule's own teeth, and the teeth change shape
  const n4 = voice.at(4);
  tl.tween(cam, { x: 556, y: 344, k: 1.0 }, { at: n4, dur: 1.4, ease: ease.move });
  tl.tween(big, 1, { at: n4, dur: 1.4, ease: ease.move });
  tl.tween(bp, V1, { at: n4 + 0.6, dur: 10, ease: ease.linear });
  tl.tween(metaLbl, 1, { at: voice.on(4, 'meta') - 0.05, dur: 0.6, ease: ease.enter });
  // the log peels off the braid on "log" and rests, named, above the gear while it is explained ("the record of its
  // agents' work"); then it goes into the gear with the system, and the formula comes on "next system"
  tl.tween(sysIn, 1, { at: voice.on(4, 'the system') - 0.1, dur: 1.1, ease: ease.move });
  const logW = voice.on(4, 'log');
  tl.tween(logPark, 1, { at: logW - 0.15, dur: 0.7, ease: ease.move });
  tl.tween(logLbl, 1, { at: logW, dur: 0.4, ease: ease.enter });
  const work = voice.after(4, 'work');
  tl.tween(logLbl, 0, { at: work, dur: 0.3, ease: ease.enter });
  tl.tween(logIn, 1, { at: work, dur: 0.6, ease: ease.move });
  const nextSys = voice.on(4, 'next system');
  tl.tween(f1, 1, { at: nextSys - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rot, 540, { at: nextSys - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(sysOut, 1, { at: nextSys, dur: 1.0, ease: ease.move });
  tl.tween(renew, 1, { at: nextSys + 0.5, dur: 1.0, ease: ease.linear });
  const second = voice.on(4, 'A second');
  tl.tween(f1, 0, { at: second - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(f2, 1, { at: voice.on(4, 'new rule') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(inner, 1, { at: voice.on(4, 'second') - 0.05, dur: 0.7, ease: ease.pop });
  tl.tween(rot, 720, { at: second + 0.3, dur: voice.on(4, 'new rule') - second - 0.3, ease: ease.linear });
  tl.tween(sysIn2, 1, { at: voice.on(4, 'system#3') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(logIn2, 1, { at: voice.on(4, 'log#2') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(teethIn, 1, { at: voice.on(4, 'rule#2') - 0.1, dur: 0.7, ease: ease.move });
  const newRule = voice.on(4, 'new rule');
  tl.tween(reshape, 1, { at: newRule - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(metaLbl, 0, { at: voice.at(5) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(f2, 0, { at: voice.on(5, 'RQGM') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(inner, 0, { at: voice.on(5, 'RQGM'), dur: 0.6, ease: ease.enter });

  // 5 — RQGM, named on its word: task agents and their judges evolve together; a meta-agent steers from both
  const rq = voice.on(5, 'RQGM');
  tl.tween(rqgm, 1, { at: rq - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(rot, 800, { at: rq + 0.2, dur: voice.on(5, 'feedback') - rq - 0.2, ease: ease.linear });
  tl.tween(toAgent, 1, { at: voice.on(5, 'task agents') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(gauge, 1, { at: voice.on(5, 'judges') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(toEval, 1, { at: voice.on(5, 'judges') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(meta, 1, { at: voice.on(5, 'meta-agent') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(flowOn, 1, { at: voice.on(5, 'feedback') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(flow, 4, { at: voice.on(5, 'feedback') - 0.1, dur: 3.0, ease: ease.linear });
  tl.tween(rot, 900, { at: voice.on(5, 'feedback'), dur: 1.4, ease: ease.move });
  const n6 = voice.at(6);
  for (const ch of [toAgent, toEval, flowOn, rqgm, meta]) tl.tween(ch, 0, { at: n6 - 0.2, dur: 0.5, ease: ease.enter });

  // 6 — early: one tooth of five stays lit; precursors are lone gears with no wall and no rival
  tl.tween(rot, 1010, { at: n6, dur: voice.at(7) - n6, ease: ease.linear });
  tl.tween(oneTooth, 1, { at: voice.on(6, 'early') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(limitedLbl, 1, { at: voice.on(6, 'Only limited'), dur: 0.5, ease: ease.enter });
  tl.tween(ghosts, 1, { at: voice.on(6, 'precursor') - 0.1, dur: 0.9, ease: ease.enter });
  // the climbers keep a small sway through the line; then a lone system: rival, judge and wall step back, leaving the
  // amber climber and the gear, which re-cuts one of its own teeth, a new shape about every second, to the line's end
  tl.tween(idle, 1, { at: n6 - 0.4, dur: 1.0, ease: ease.move });
  const loneW = voice.on(6, 'a lone system');
  tl.tween(lone, 1, { at: loneW - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(recut, RECUTS.length - 1, { at: loneW + 0.2, dur: voice.end(6) + 0.3 - loneW - 0.2, ease: ease.linear });
  tl.tween(lone, 0, { at: voice.at(7), dur: 0.7, ease: ease.move });
  tl.tween(idle, 0, { at: voice.at(8), dur: 0.8, ease: ease.move });
  tl.tween(limitedLbl, 0, { at: voice.at(7) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(ghosts, 0, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.enter });

  // 7 — safety: beyond what people can follow the gear races and everything blurs, the camera held wide; four empty
  // slots, the safeguards the paper lists but does not build
  const n7 = voice.at(7);
  const ways = voice.on(7, "ways people");
  tl.tween(rot, 1100, { at: n7, dur: ways - n7, ease: ease.linear });
  tl.tween(rot, 1900, { at: ways, dur: voice.at(8) - ways, ease: ease.linear });
  tl.tween(cam, { x: 600, y: 344, k: 0.96 }, { at: n7, dur: 1.4, ease: ease.move });
  tl.tween(blur, 1, { at: ways - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(slots, 1, { at: voice.on(7, 'lists safeguards') - 0.05, dur: 0.8, ease: ease.linear });

  // 8 — back to the chatbot, whose list ran dry; then the opponent, the tasks, the judge and the rules change
  const n8 = voice.at(8);
  tl.tween(slots, 0, { at: n8, dur: 0.5, ease: ease.enter });
  tl.tween(blur, 0, { at: n8, dur: 1.0, ease: ease.move });
  tl.tween(cam, { x: 600, y: 344, k: 1.0 }, { at: n8, dur: 1.4, ease: ease.move });
  tl.tween(braid, 0, { at: n8, dur: 0.8, ease: ease.enter });
  tl.tween(ghostWall, 1, { at: n8 + 0.2, dur: 1.0, ease: ease.enter });
  tl.tween(cLit, 0, { at: n8, dur: 0.6, ease: ease.enter });
  tl.tween(gaugeLit, 0.15, { at: n8, dur: 0.6, ease: ease.enter });
  tl.tween(gearLit, 0.15, { at: n8, dur: 0.6, ease: ease.enter });
  tl.tween(aTop, 1, { at: n8, dur: 1.2, ease: ease.move });
  tl.tween(rot, 1920, { at: n8, dur: 1.4, ease: ease.enter });
  tl.tween(cLit, 1, { at: voice.on(8, 'opponent') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(regrow, 1, { at: voice.on(8, 'tasks') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(ghostWall, 0, { at: voice.on(8, 'tasks') - 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(gaugeLit, 1, { at: voice.on(8, 'judge') - 0.05, dur: 0.5, ease: ease.enter });
  const rules = voice.on(8, 'rules');
  tl.tween(gearLit, 1, { at: rules - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rot, 1920 + 40 * (D - rules), { at: rules, dur: D - rules, ease: ease.linear });
  tl.tween(orbit, 1, { at: rules, dur: 1.4, ease: ease.move });
  tl.tween(aTop, 0, { at: rules, dur: 1.2, ease: ease.move });

  // 9 — a fixed list runs dry (the list fades); practice that pushes back: the opponent leans in, the climber answers,
  // the trails braid; until scores level off, along a plateau (a sketch, not data)
  tl.tween(tile, 1, { at: voice.on(9, 'fixed list') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(tile, 0, { at: voice.after(9, 'dry') + 0.1, dur: 0.6, ease: ease.enter });
  const push = voice.on(9, 'pushes back');
  tl.tween(finalLbl, 1, { at: voice.on(9, 'practice') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(orbit, 0, { at: voice.on(9, 'practice') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(braid, 1, { at: voice.on(9, 'practice') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(lean, 1, { at: push - 0.05, dur: 0.35, ease: ease.move });
  tl.tween(lean, -1, { at: push + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(lean, 0.6, { at: push + 0.9, dur: 0.4, ease: ease.move });
  tl.tween(lean, 0, { at: push + 1.4, dur: 0.6, ease: ease.move });
  const flat = voice.on(9, 'leveled off');
  tl.tween(flatOn, 1, { at: flat - 0.4, dur: 0.9, ease: ease.draw });
  tl.tween(flatLbl, 1, { at: flat - 0.1, dur: 0.5, ease: ease.enter });

  return { tl, logPark, lone, recut, idle, life, cam, split, ice, frozenLbl, cFrozen, evolveLbl, cEvolve, twins, papers, paperFrame, other, reachOver, pL, pR, plateau, sketchLbl, shrinkLbl, evidenceOut, gear, bolt, gearGlow, hand, handLbl, rods, slack, rot, big, braid, bp, climbers, metaLbl, f1, f2, sysIn, logIn, logLbl, sysOut, renew, inner, sysIn2, logIn2, teethIn, reshape, rqgm, toAgent, toEval, gauge, meta, flow, flowOn, oneTooth, limitedLbl, ghosts, blur, slots, ghostWall, cLit, regrow, gaugeLit, gearLit, orbit, tile, finalLbl, aTop, lean, flatOn, flatLbl };
}
const scene = buildScene();

/** a quadratic arc with an arrowhead */
const arcPt = (a: Pt, c: Pt, b: Pt, u: number): Pt => [
  (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0],
  (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1],
];
function Arc({ a, c, b, p, color, opacity = 1, width = 2.4 }: { a: Pt; c: Pt; b: Pt; p: number; color: string; opacity?: number; width?: number }) {
  if (p <= 0.01 || opacity <= 0.01) return null;
  const end = arcPt(a, c, b, p);
  const pre = arcPt(a, c, b, Math.max(0, p - 0.04));
  const ang = Math.atan2(end[1] - pre[1], end[0] - pre[0]);
  const h = 13;
  return (
    <g opacity={opacity}>
      <path d={`M${a[0]},${a[1]}Q${c[0]},${c[1]} ${b[0]},${b[1]}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 2`} />
      <polygon
        points={`${end[0]},${end[1]} ${end[0] - Math.cos(ang - 0.45) * h},${end[1] - Math.sin(ang - 0.45) * h} ${end[0] - Math.cos(ang + 0.45) * h},${end[1] - Math.sin(ang + 0.45) * h}`}
        fill={color}
      />
    </g>
  );
}

/** a small picture of the wall (the system), for flying into and out of the gear */
function MiniWall({ x, y, k, opacity }: { x: number; y: number; k: number; opacity: number }) {
  if (opacity <= 0.01 || k <= 0.01) return null;
  const w = WW * 0.42;
  const h = WH * 0.42;
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(3)})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill="#1a1f2a" stroke="#e3e7ee" strokeWidth={2.4} />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={-w / 2 + 14 + (i % 3) * 38} y={-h / 2 + 16 + Math.floor(i / 3) * 42} width={18} height={18} rx={5} fill="none" stroke="#8a93a6" strokeWidth={2} />
      ))}
      <path d={`M${-w / 2 + 22},${h / 2 - 16} Q0,${-h / 6} ${w / 2 - 24},${-h / 2 + 22}`} fill="none" stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
      <path d={`M${w / 2 - 22},${h / 2 - 16} Q0,${-h / 8} ${-w / 2 + 24},${-h / 2 + 30}`} fill="none" stroke={CYAN} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

/** a short braided ribbon of the two trails: the log of what the agents did */
const RIBBON = (() => {
  const strand = (ph: number) =>
    Array.from({ length: 25 }, (_, i) => {
      const u = i / 24;
      return `${i ? 'L' : 'M'}${(-46 + u * 92).toFixed(1)},${(Math.sin(u * Math.PI * 3 + ph) * 8).toFixed(1)}`;
    }).join('');
  return { a: strand(0), c: strand(Math.PI) };
})();
function Ribbon({ x, y, k, opacity, angle = 0 }: { x: number; y: number; k: number; opacity: number; angle?: number }) {
  if (opacity <= 0.01 || k <= 0.01) return null;
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${k.toFixed(3)})`} opacity={opacity} fill="none" strokeLinecap="round">
      <path d={RIBBON.a} stroke="#050608" strokeWidth={9} />
      <path d={RIBBON.c} stroke="#050608" strokeWidth={9} />
      <path d={RIBBON.a} stroke={AMBER} strokeWidth={4} />
      <path d={RIBBON.c} stroke={CYAN} strokeWidth={4} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const cam = s.get(scene.cam);
  const split = smooth(s.get(scene.split));
  const ice = s.get(scene.ice);
  const evidenceOut = s.get(scene.evidenceOut);
  const blur = s.get(scene.blur);
  const orbit = s.get(scene.orbit);
  const regrow = s.get(scene.regrow);
  const ghostWall = s.get(scene.ghostWall);
  const renew = s.get(scene.renew);

  // ---- the two walls: the single wall moves left as its twin slides out to the right (and back again)
  const lBox: Box = { x: lerp(WALL.x, L_BOX.x, split), y: WALL.y };
  const rBox: Box = { x: lerp(WALL.x, R_BOX.x, split), y: WALL.y };
  const dl = lBox.x - WALL.x;
  const dr = rBox.x - WALL.x;
  const rOpacity = clamp(split * 3);

  // ---- the gear: from the corner, small and bolted, to big beside the wall
  const big = smooth(s.get(scene.big));
  const gx = lerp(GEAR_CORNER[0], GEAR_BIG[0], big);
  const gy = lerp(GEAR_CORNER[1], GEAR_BIG[1], big);
  const gk = lerp(GEAR_SMALL, 1, big);
  const rot = s.get(scene.rot);
  const reshape = s.get(scene.reshape);
  const oneTooth = s.get(scene.oneTooth);
  const recut = s.get(scene.recut);
  const toothLit = (k: number) => reshape * (k === 2 ? 1 : 1 - oneTooth);

  // ---- climbers and their braid
  const bp = s.get(scene.bp);
  const braid = s.get(scene.braid);
  const ang = t * 0.75;
  const orbA: Pt = [MID + Math.cos(ang) * 76, 352 + Math.sin(ang) * 118];
  const orbC: Pt = [MID + Math.cos(ang + Math.PI) * 76, 352 + Math.sin(ang + Math.PI) * 118];
  const rods = s.get(scene.rods);
  const slack = s.get(scene.slack);
  const held = rods * (1 - slack);
  const strain = held * Math.sin(t * 9) * 2.5;
  const lean = s.get(scene.lean);
  const bA: Pt = [strandX(1, bp) + strain - lean * 8, holdY(bp) + 66];
  const bC: Pt = [strandX(-1, bp) - strain + lean * 14, holdY(bp) + 66];
  const aTop = s.get(scene.aTop);
  const ax = lerp(lerp(bA[0], A_TOP[0], aTop), orbA[0], orbit);
  const ay = lerp(lerp(bA[1], A_TOP[1], aTop), orbA[1], orbit);
  const cx = lerp(bC[0], orbC[0], orbit);
  const cy = lerp(bC[1], orbC[1], orbit);
  const climbers = s.get(scene.climbers);
  const cLit = s.get(scene.cLit);
  const lone = s.get(scene.lone);
  const idle = s.get(scene.idle);
  const swayA = idle * Math.sin(t * 1.3) * 5;
  const swayC = idle * Math.sin(t * 1.1 + 2) * 6;

  // ---- evidence climbers, each on its own wall
  const pL = s.get(scene.pL);
  const pR = s.get(scene.pR);
  const tipL = along(FROZEN_PTS, pL);
  const tipR = along(EVOLVE_PTS, pR);
  const twins = s.get(scene.twins);
  const aL: Pt = [tipL[0] + dl, tipL[1] + 66];
  const aR: Pt = [tipR[0] + dr, tipR[1] + 66];

  // ---- holds of one wall
  const wallHolds = (box: Box, side: number) =>
    GRID.map(({ c, r, j }, i) => {
      const x = holdX(c, box);
      const y = holdY(r, box);
      const near = side <= 0 && Math.hypot(gx - x, gy - y) < GEAR_R * gk + 16 && big < 0.5 && s.get(scene.gear) > 0.01;
      const w = pulse((regrow * 9 - r - j) / 1.5);
      const rw = side <= 0 ? pulse((renew * 10 - c * 1.4 - (6 - r) * 0.5) / 1.4) : 0;
      const shape: Shape = side <= 0 && renew > 0.01 && renew * 10 - c * 1.4 - (6 - r) * 0.5 > 1.4 ? RENEW[i] : 'square';
      return (
        <Hold
          key={i}
          id={ID}
          x={x}
          y={y}
          shape={shape}
          lit={side <= 0 ? ghostWall * 0.38 * (1 - regrow) : 0}
          color={AMBER}
          flash={w * 0.8 + rw * 0.9}
          line={side < 0 && ice > 0.01 ? mix('#8a93a6', ICE, ice) : undefined}
          opacity={near ? 1 - s.get(scene.gear) : 1}
        />
      );
    });

  // ---- RQGM arrows
  const gauge = s.get(scene.gauge);
  const gaugeLit = s.get(scene.gaugeLit);
  const gearLit = s.get(scene.gearLit);
  const flow = s.get(scene.flow);
  const flowOn = s.get(scene.flowOn);
  const agentPt: Pt = [ax - 18, ay - 40];
  const fromAgent: Pt = [gx + 92, gy - 10];
  const evalPt: Pt = [GAUGE_X - 4, G_Y0 - 14];
  const fromEval: Pt = [gx + 30, gy - 100];
  const value = clamp((G_Y1 - (ay - 66)) / (G_Y1 - G_Y0)) * 0.7 + 0.15 + 0.08 * Math.sin(t * 1.3) * orbit;

  // ---- the mechanism: things flying into and out of the gear
  const sysIn = s.get(scene.sysIn);
  const logIn = s.get(scene.logIn);
  const logPark = s.get(scene.logPark);
  const sysOut = s.get(scene.sysOut);
  const sysIn2 = s.get(scene.sysIn2);
  const logIn2 = s.get(scene.logIn2);
  const teethIn = s.get(scene.teethIn);
  const inner = s.get(scene.inner);
  const wallC: Pt = [MID, WALL.y + WH / 2];
  const logFrom: Pt = [WALL.x + 40, holdY(3.2)];
  const fly = (from: Pt, to: Pt, u: number, lift = 60): Pt => {
    const e = smooth(u);
    return [lerp(from[0], to[0], e), lerp(from[1], to[1], e) - Math.sin(e * Math.PI) * lift];
  };

  // ---- words
  const leftTop = toStage(cam, lBox.x + WW / 2, WALL.y - 18);
  const rightTop = toStage(cam, rBox.x + WW / 2, WALL.y - 18);
  const paperTop = toStage(cam, PAPER.x + PAPER.w / 2, PAPER.y - 14);
  const otherTop = toStage(cam, OTHER.x + OTHER.w / 2, OTHER.y - 14);
  const plateauEnd = toStage(cam, rBox.x + WW + 54, PLATEAU_Y + 8);
  const gearStage = toStage(cam, gx, gy);
  const gR = GEAR_R * gk * cam.k;
  const agentAt = toStage(cam, MID, WALL.y - 14);
  const agentHead = toStage(cam, ax, ay - 60);
  const evalAt = toStage(cam, GAUGE_X + 34, G_Y0 - 30);
  const handAt = toStage(cam, gx - GEAR_R * gk - 24, gy - 20);

  const jitter = blur > 0.01 ? [0, 1, 2].map((k) => [Math.sin(t * 13 + k * 2) * 6 * blur, Math.cos(t * 11 + k * 3) * 6 * blur]) : [];
  const strands = (dx = 0, dy = 0, op = 1) =>
    [1, -1].map((side) => {
      const d = trailD(braidPts(side, 1, Math.max(V0 + 0.01, bp)).map(([x, y]) => [x + dx, y + dy] as Pt));
      const col = side > 0 ? AMBER : CYAN;
      return (
        <g key={`${side}${dx}`} opacity={op * braid}>
          <path d={d} fill="none" stroke="#050608" strokeWidth={11} strokeOpacity={0.85} strokeLinecap="round" />
          <path d={d} fill="none" stroke={col} strokeWidth={3.6 + blur * 6} strokeOpacity={1 - blur * 0.5} strokeLinecap="round" />
          <path d={d} fill="none" stroke={col} strokeWidth={13} strokeOpacity={0.2} strokeLinecap="round" />
        </g>
      );
    });

  const wallOpacity = (1 - blur * 0.6) * (1 - 0.7 * lone);
  const slots = s.get(scene.slots);
  const tile = s.get(scene.tile);
  const reachOver = s.get(scene.reachOver);
  const bounce = Math.sin(clamp(reachOver) * Math.PI);
  const gapX = (PAPER.x + PAPER.w + OTHER.x) / 2;
  const flatOn = s.get(scene.flatOn);
  const topY = holdY(V1);
  const flatY = topY - 26;

  return (
    <g>
      <CastDefs id={ID} />
      <Camera {...cam}>
        <Motes t={t} x={140} y={-80} w={900} h={680} opacity={0.7} />

        {/* one paper: a frame round the pair; another paper beside it */}
        {s.get(scene.paperFrame) > 0.01 && (
          <rect x={PAPER.x} y={PAPER.y} width={PAPER.w} height={PAPER.h} rx={22} fill="none" stroke={WHITE} strokeOpacity={0.55} strokeWidth={2} pathLength={1} strokeDasharray={`${s.get(scene.paperFrame)} 2`} />
        )}
        {s.get(scene.other) > 0.01 && (
          <g opacity={s.get(scene.other)} transform={`translate(${(1 - s.get(scene.other)) * 60},0)`}>
            <rect x={OTHER.x} y={OTHER.y} width={OTHER.w} height={OTHER.h} rx={18} fill="#0d1016" stroke={WHITE} strokeOpacity={0.55} strokeWidth={2} />
            {[0, 1].map((k) => (
              <g key={k}>
                <rect x={OTHER.x + 22 + k * 136} y={OTHER.y + 50} width={110} height={250} rx={6} fill="#1a1f2a" stroke="#c9d0db" strokeOpacity={0.7} strokeWidth={1.5} />
                {Array.from({ length: 12 }, (_, i) => (
                  <rect key={i} x={OTHER.x + 36 + k * 136 + (i % 3) * 30} y={OTHER.y + 72 + Math.floor(i / 3) * 58} width={20} height={20} rx={5} fill="none" stroke="#8a93a6" strokeWidth={1.5} />
                ))}
              </g>
            ))}
            <path d={`M${OTHER.x + 36},${OTHER.y + 280} Q${OTHER.x + 60},${OTHER.y + 230} ${OTHER.x + 120},${OTHER.y + 225}`} fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
            <path d={`M${OTHER.x + 172},${OTHER.y + 280} Q${OTHER.x + 190},${OTHER.y + 150} ${OTHER.x + 256},${OTHER.y + 140}`} fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
            {/* the two papers' trails reach for each other across the gap, and bounce apart */}
            {reachOver > 0.01 && (
              <g fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 8">
                <path d={`M${OTHER.x + 256},${OTHER.y + 140} Q${OTHER.x + 200},${OTHER.y - 20} ${lerp(OTHER.x + 150, gapX + 8, bounce)},${OTHER.y + 70}`} />
                <path d={`M${tipR[0] + R_BOX.x - WALL.x},${tipR[1]} Q${PAPER.x + PAPER.w - 20},${OTHER.y - 40} ${lerp(PAPER.x + PAPER.w - 70, gapX - 8, bounce)},${OTHER.y + 70}`} />
              </g>
            )}
            {reachOver > 0.4 && reachOver < 0.75 && (
              <circle cx={gapX} cy={OTHER.y + 70} r={10 + 30 * (reachOver - 0.4) / 0.35} fill="none" stroke={WHITE} strokeWidth={2} opacity={1 - (reachOver - 0.4) / 0.35} />
            )}
          </g>
        )}

        {/* the walls: one, or two side by side */}
        <g opacity={wallOpacity}>
          <Wall id={ID} box={lBox} ice={ice} t={t} frameGlow={ghostWall * 0.3} shake={blur * 3} />
          {wallHolds(lBox, split > 0.001 ? -1 : 0)}
          {ice > 0.01 && FROST.map(([x, y, r], i) => <circle key={i} cx={x + dl} cy={y} r={r} fill={ICE} opacity={ice * 0.5} />)}
        </g>
        {rOpacity > 0.01 && (
          <g opacity={rOpacity}>
            <Wall id={ID} box={rBox} t={t} />
            {wallHolds(rBox, 1)}
          </g>
        )}

        {/* the evidence trails, each on its own wall */}
        {evidenceOut > 0.01 && (
          <g opacity={evidenceOut}>
            <g transform={`translate(${dl},0)`}>
              <path d={FROZEN_D} fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={`${pL} 2`} />
            </g>
            <g transform={`translate(${dr},0)`} opacity={rOpacity}>
              <path d={EVOLVE_D} fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={`${pR} 2`} />
              <path d={EVOLVE_D} fill="none" stroke={AMBER} strokeWidth={12} strokeOpacity={0.18} strokeLinecap="round" pathLength={1} strokeDasharray={`${pR} 2`} />
              <line x1={WALL.x + 150} y1={PLATEAU_Y} x2={WALL.x + 150 + (WW - 164) * s.get(scene.plateau)} y2={PLATEAU_Y} stroke={WHITE} strokeWidth={1.6} strokeDasharray="6 5" opacity={0.85} />
            </g>
            <Climber id={ID} x={C_SPOT[0] + dl} y={C_SPOT[1]} color={ICE} pose={0.15} opacity={s.get(scene.cFrozen)} />
            <Climber id={ID} x={C_SPOT[0] + dr + Math.sin(t * 1.4) * 14} y={C_SPOT[1] + Math.cos(t * 1.1) * 8} color={CYAN} pose={0} phase={t * 2.4} opacity={s.get(scene.cEvolve) * rOpacity} />
            <Climber id={ID} x={aL[0]} y={aL[1]} color={AMBER} pose={0} phase={pL * 18} opacity={twins} />
            <Climber id={ID} x={aR[0]} y={aR[1]} color={AMBER} pose={0} phase={pR * 26} opacity={twins * rOpacity} />
          </g>
        )}

        {/* the braid of the two climbers, and their blurred copies when nobody can follow */}
        {braid > 0.01 && (
          <g opacity={wallOpacity + blur * 0.4}>
            {jitter.map(([dx, dy], k) => (
              <g key={k}>{strands(dx * 3, dy * 3, 0.3)}</g>
            ))}
            {strands()}
          </g>
        )}
        {/* at the end: the amber trail levels off along a plateau */}
        {flatOn > 0.01 && (
          <g>
            <line x1={WALL.x + 30} y1={flatY} x2={WALL.x + 30 + (WW - 60) * flatOn} y2={flatY} stroke={WHITE} strokeWidth={1.6} strokeDasharray="6 5" opacity={0.85} />
            <path
              d={`M${strandX(1, V1)},${topY} Q${strandX(1, V1) + 8},${flatY} ${strandX(1, V1) + 40},${flatY} L${WALL.x + WW - 40},${flatY}`}
              fill="none"
              stroke={AMBER}
              strokeWidth={4}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${flatOn} 2`}
            />
          </g>
        )}

        {/* the judge */}
        <Gauge
          id={ID}
          x={GAUGE_X}
          y0={G_Y0}
          y1={G_Y1}
          value={value}
          ticks={Array.from({ length: 9 }, (_, i) => ({ u: i / 8 + orbit * 0.04 * Math.sin(t + i) }))}
          tickLit={0.6 * gaugeLit}
          opacity={gauge * (0.25 + 0.75 * gaugeLit) * (1 - blur) * (1 - lone)}
          glow={gaugeLit * orbit * 0.4}
        />

        {/* the rule, holding the climbers in place with rods until it lets go */}
        {rods > 0.01 &&
          [bA, bC].map((p, k) => {
            const hx = p[0] + (k ? 13 : -13);
            const hy = p[1] - 66;
            const mx = (gx + hx) / 2;
            const my = (gy + hy) / 2 + slack * 70;
            return (
              <g key={k} opacity={rods * climbers}>
                <path d={`M${gx},${gy} Q${mx},${my} ${hx},${hy}`} fill="none" stroke={WHITE} strokeWidth={3} strokeOpacity={0.95} pathLength={1} strokeDasharray={`${clamp(rods * 1.2)} 2`} />
                <circle cx={hx} cy={hy} r={4.5} fill="none" stroke={WHITE} strokeWidth={1.6} opacity={1 - slack} />
              </g>
            );
          })}
        {s.get(scene.gear) > 0.01 && (
          <g transform={`translate(${gx},${gy}) scale(${gk}) translate(${-gx},${-gy})`} opacity={s.get(scene.gear) * (0.25 + 0.75 * gearLit)}>
            <Gear id={ID} x={gx} y={gy} r={GEAR_R} rot={rot} bolt={s.get(scene.bolt)} glow={s.get(scene.gearGlow) + blur * 0.5 + gearLit * orbit * 0.4 + pulse(teethIn * 2) * 0.6} />
            {/* the five teeth that change shape when the rule is rewritten */}
            <g transform={`translate(${gx},${gy}) rotate(${rot.toFixed(2)})`}>
              {DECISIONS.map((d, k) => {
                const u = reshape;
                const a = (d.tooth / 10) * Math.PI * 2;
                const w = (Math.PI * 2) / 10;
                let tipK = lerp(1, d.tip, u);
                let tw = lerp(0.22, d.w, u);
                let tlean = d.lean * u;
                let spark = 0;
                if (k === 2 && recut > 0.001) {
                  // each step is a new cut: a quick morph from the last shape to the next, with a spark, then it holds
                  const seq = [{ tip: d.tip, w: d.w, lean: d.lean }, ...RECUTS];
                  const i = Math.min(seq.length - 2, Math.floor(recut));
                  const f = smooth(clamp((recut - i) / 0.35));
                  tipK = lerp(seq[i].tip, seq[i + 1].tip, f);
                  tw = lerp(seq[i].w, seq[i + 1].w, f);
                  tlean = lerp(seq[i].lean, seq[i + 1].lean, f);
                  spark = pulse(((recut - i) / 0.2) * 2) * (recut - i < 0.999 ? 1 : 0);
                }
                const tipR = GEAR_R * tipK;
                const P = (aa: number, rr: number) => `${(Math.cos(aa) * rr).toFixed(1)},${(Math.sin(aa) * rr).toFixed(1)}`;
                const pts = [P(a - w * 0.3, GEAR_R * 0.8), P(a - w * tw + tlean * w, tipR), P(a + w * tw + tlean * w, tipR), P(a + w * 0.3, GEAR_R * 0.8)].join(' ');
                const lit = toothLit(k);
                return (
                  <g key={d.word} opacity={u > 0.01 ? 1 : 0}>
                    <polygon points={pts} fill={mix('#171a21', '#cfd5df', clamp(lit * 0.85 + spark * 0.3))} stroke={WHITE} strokeWidth={2} strokeLinejoin="round" />
                    {spark > 0.01 && <circle cx={Math.cos(a + tlean * w) * tipR} cy={Math.sin(a + tlean * w) * tipR} r={10 + 14 * spark} fill={glowUrl(ID, WHITE)} opacity={spark} />}
                  </g>
                );
              })}
            </g>
            {/* the second, smaller gear inside the first: it rewrites the rule */}
            {inner > 0.01 && (
              <g opacity={clamp(inner)}>
                <Gear id={ID} x={gx} y={gy} r={INNER_R * clamp(inner)} teeth={8} rot={-rot * 2.2} glow={0.4} fill="#0f1218" />
              </g>
            )}
            <Glow id={ID} x={gx} y={gy} r={34} color={WHITE} opacity={s.get(scene.meta)} />
            {s.get(scene.meta) > 0.01 && <circle cx={gx} cy={gy} r={9} fill={WHITE} opacity={s.get(scene.meta)} />}
            {/* the teeth feeding the inner gear */}
            {teethIn > 0.01 &&
              teethIn < 0.99 &&
              DECISIONS.map((d) => {
                const a = ((d.tooth * 36 + rot) * Math.PI) / 180;
                const e = smooth(teethIn);
                const rr = lerp(GEAR_R * 1.02, INNER_R * 0.6, e);
                return <circle key={d.word} cx={gx + Math.cos(a) * rr} cy={gy + Math.sin(a) * rr} r={6} fill={WHITE} opacity={pulse(teethIn * 2)} />;
              })}
          </g>
        )}
        {/* a person's hand over the rule */}
        {s.get(scene.hand) > 0.01 && (
          <g
            opacity={s.get(scene.hand) * (0.65 + 0.35 * Math.sin(t * 22))}
            transform={`translate(${gx - 6},${gy - 14}) scale(1.25)`}
            fill="none"
            stroke={WHITE}
            strokeWidth={1.6}
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d="M-14,30 L-16,6 Q-17,-1 -12,-1 Q-8,-1 -8,6 L-8,-18 Q-8,-24 -3,-24 Q2,-24 2,-18 L2,-26 Q2,-32 7,-32 Q12,-32 12,-26 L12,-20 Q12,-26 17,-26 Q22,-26 22,-20 L22,-12 Q22,-17 26,-17 Q31,-17 31,-11 L31,10 Q31,26 18,32 L-10,32 Z" />
          </g>
        )}

        {/* the mechanism: system and log go in, the next system comes out; then system, log and teeth into the inner gear */}
        {sysIn > 0.01 && sysIn < 0.999 && (() => {
          const p = fly(wallC, [gx, gy], sysIn, 70);
          return <MiniWall x={p[0]} y={p[1]} k={lerp(0.9, 0.12, smooth(sysIn))} opacity={clamp(sysIn * 4) * (1 - clamp((sysIn - 0.85) / 0.15))} />;
        })()}
        {logPark > 0.01 && logIn < 0.999 && (() => {
          const p0 = fly(logFrom, LOG_PARK, logPark, 40);
          const p = logIn > 0 ? fly(LOG_PARK, [gx + 10, gy], logIn, 0) : p0;
          return <Ribbon x={p[0]} y={p[1]} k={lerp(lerp(1.0, 1.5, smooth(logPark)), 0.3, smooth(logIn))} opacity={clamp(logPark * 4) * (1 - clamp((logIn - 0.85) / 0.15))} />;
        })()}
        {sysOut > 0.01 && sysOut < 0.999 && (() => {
          const p = fly([gx, gy], wallC, sysOut, 90);
          return <MiniWall x={p[0]} y={p[1]} k={lerp(0.12, 2.0, smooth(sysOut))} opacity={clamp(sysOut * 4) * (1 - clamp((sysOut - 0.6) / 0.4))} />;
        })()}
        {sysIn2 > 0.01 && sysIn2 < 0.999 && (() => {
          const p = fly(wallC, [gx, gy], sysIn2, 70);
          return <MiniWall x={p[0]} y={p[1]} k={lerp(0.9, 0.08, smooth(sysIn2))} opacity={clamp(sysIn2 * 4) * (1 - clamp((sysIn2 - 0.85) / 0.15))} />;
        })()}
        {logIn2 > 0.01 && logIn2 < 0.999 && (() => {
          const p = fly(logFrom, [gx, gy], logIn2, -50);
          return <Ribbon x={p[0]} y={p[1]} k={lerp(1.4, 0.2, smooth(logIn2))} opacity={clamp(logIn2 * 4) * (1 - clamp((logIn2 - 0.85) / 0.15))} />;
        })()}

        {/* the meta-agent's lines: to the task agents and their judges, and feedback back from both */}
        <Arc a={fromAgent} c={[gx + 190, gy - 60]} b={agentPt} p={s.get(scene.toAgent)} color={AMBER} />
        <Arc a={fromEval} c={[480, -20]} b={evalPt} p={s.get(scene.toEval)} color={WHITE} />
        {flowOn > 0.01 &&
          [0, 1, 2, 3, 4, 5].map((k) => {
            const u1 = 1 - ((((flow + k / 6) % 1) + 1) % 1);
            const p1 = arcPt(fromAgent, [gx + 190, gy - 60], agentPt, u1);
            const p2 = arcPt(fromEval, [480, -20], evalPt, u1);
            return (
              <g key={k} opacity={flowOn}>
                <circle cx={p1[0]} cy={p1[1]} r={4} fill={AMBER} />
                <circle cx={p2[0]} cy={p2[1]} r={4} fill={WHITE} />
              </g>
            );
          })}

        <Climber id={ID} x={cx + swayC} y={cy} color={CYAN} pose={0} phase={bp * Math.PI + 1 + orbit * ang * 3 + swayC * 0.08} tilt={lean * 16 + swayC * 0.6} opacity={(climbers * (0.15 + 0.85 * cLit) * wallOpacity + blur * 0.2) * (1 - lone)} glow={cLit * orbit * 0.4 + Math.abs(lean) * 0.5} />
        <Climber id={ID} x={ax + swayA} y={ay} color={AMBER} pose={aTop} phase={bp * Math.PI + orbit * ang * 3 + swayA * 0.08} tilt={-lean * 10 + swayA * 0.5} opacity={climbers * (1 - blur * 0.6) + blur * 0.2} glow={Math.max(0, -lean) * 0.6 + lone * 0.5} />
      </Camera>

      {/* precursors: lone gears, no wall, no rival */}
      {s.get(scene.ghosts) > 0.01 &&
        GHOSTS.map((g, i) => (
          <g key={i} opacity={stag(s.get(scene.ghosts), i, 3, 1) * 0.6}>
            <Gear id={ID} x={g.x} y={g.y} r={g.r} rot={t * g.sp} />
          </g>
        ))}
      <Label x={GHOSTS[0].x} y={GHOSTS[0].y + 76} text="precursors" size={26} color={MUTED} opacity={s.get(scene.ghosts)} />

      {/* four empty slots: the safeguards the paper lists but does not build */}
      {slots > 0.01 && (
        <g>
          {[0, 1, 2, 3].map((k) => {
            const g = stag(slots, k, 4, 1.2);
            return <rect key={k} x={922 + (k % 2) * 108} y={176 + Math.floor(k / 2) * 108} width={84} height={84} rx={14} fill="#0b0d12" fillOpacity={0.85} stroke={WHITE} strokeWidth={2} strokeDasharray="7 6" opacity={g} />;
          })}
          <Label x={1018} y={112} text="this paper:" size={28} weight={500} color="#c3c9d4" opacity={clamp(slots * 2 - 0.2)} />
          <Label x={1018} y={150} text="safeguards not built" size={30} opacity={clamp(slots * 2 - 0.2)} />
        </g>
      )}

      {/* a fixed list, small, from chapter one */}
      {tile > 0.01 && (
        <g opacity={tile} transform="translate(1056,150)">
          <rect x={0} y={0} width={86} height={104} rx={8} fill="#161a22" stroke={WHITE} strokeOpacity={0.7} strokeWidth={1.5} />
          {[22, 40, 58, 76].map((y) => (
            <line key={y} x1={16} y1={y} x2={70} y2={y} stroke={WHITE} strokeOpacity={0.4} strokeWidth={3} strokeLinecap="round" />
          ))}
          <Label x={43} y={142} text="fixed list" size={26} />
        </g>
      )}

      {/* words */}
      <Label x={leftTop[0]} y={leftTop[1]} text="frozen" size={32} color={ICE} opacity={s.get(scene.frozenLbl)} />
      <Label x={rightTop[0]} y={rightTop[1]} text="evolving" size={32} color={CYAN} opacity={s.get(scene.evolveLbl)} />
      <Label x={paperTop[0]} y={paperTop[1]} text="from earlier papers" size={26} color="#c3c9d4" weight={500} opacity={s.get(scene.papers)} />
      <Label x={otherTop[0]} y={otherTop[1] - 30} text="another paper" size={24} color="#c3c9d4" weight={500} opacity={s.get(scene.other)} />
      <Label x={otherTop[0]} y={otherTop[1] - 2} text="a sketch, not data" size={22} color={MUTED} weight={500} opacity={s.get(scene.other)} />
      <Label x={plateauEnd[0]} y={plateauEnd[1]} text="a sketch, not data" size={22} anchor="start" color={MUTED} weight={500} opacity={s.get(scene.sketchLbl)} />
      <Label x={1120} y={392} text="Gains shrink" size={34} opacity={s.get(scene.shrinkLbl)} />
      <Label x={1120} y={434} text="near a plateau" size={34} opacity={s.get(scene.shrinkLbl)} />
      <Label x={handAt[0]} y={handAt[1]} text="rule written" size={30} anchor="end" opacity={s.get(scene.handLbl)} />
      <Label x={handAt[0]} y={handAt[1] + 36} text="by hand" size={30} anchor="end" opacity={s.get(scene.handLbl)} />
      <Label x={1072} y={180} text="meta co-evolution" size={36} opacity={s.get(scene.metaLbl)} />
      <Label x={1072} y={290} text="system + log" size={32} opacity={s.get(scene.f1)} />
      <Label x={1072} y={332} text="→ next system" size={32} opacity={s.get(scene.f1)} />
      <Label x={1072} y={290} text="system + log + rule" size={32} opacity={s.get(scene.f2)} />
      <Label x={1072} y={332} text="→ new rule" size={32} opacity={s.get(scene.f2)} />
      {s.get(scene.logLbl) > 0.01 && (() => {
        const p = fly(logFrom, LOG_PARK, logPark, 40);
        const at = toStage(cam, p[0], p[1] - 30);
        return <Label x={at[0] + 40} y={at[1]} text="log: what the agents did" size={26} opacity={s.get(scene.logLbl)} />;
      })()}
      <Label x={1112} y={180} text="RQGM" size={48} weight={700} opacity={s.get(scene.rqgm)} />
      <Label x={1112} y={216} text="survey section 5.2" size={22} color={MUTED} weight={500} opacity={s.get(scene.rqgm)} />
      <Label x={gearStage[0]} y={gearStage[1] + gR + 44} text="meta-agent" size={30} opacity={s.get(scene.meta)} />
      {s.get(scene.toAgent) * s.get(scene.rqgm) > 0.01 && (
        <line x1={agentAt[0]} y1={agentAt[1] + 8} x2={agentHead[0]} y2={agentHead[1] - 14} stroke={AMBER} strokeWidth={1.6} strokeOpacity={0.7} opacity={s.get(scene.toAgent) * s.get(scene.rqgm)} />
      )}
      <Label x={agentAt[0]} y={agentAt[1]} text="task agent" size={28} color={AMBER} opacity={s.get(scene.toAgent) * s.get(scene.rqgm)} />
      <Label x={evalAt[0]} y={evalAt[1]} text="judge" size={28} anchor="start" opacity={s.get(scene.toEval) * s.get(scene.rqgm)} />
      <Label x={1078} y={320} text="Only limited work" size={34} opacity={s.get(scene.limitedLbl)} />
      <Label x={1078} y={362} text="meets it" size={34} opacity={s.get(scene.limitedLbl)} />
      {s.get(scene.flatLbl) > 0.01 && (() => {
        const at = toStage(cam, GAUGE_X + 44, flatY + 7);
        return <Label x={at[0]} y={at[1]} text="a sketch, not data" size={22} anchor="start" color={MUTED} weight={500} opacity={s.get(scene.flatLbl)} />;
      })()}
      <Label x={1090} y={350} text="Practice that" size={40} opacity={s.get(scene.finalLbl)} />
      <Label x={1090} y={400} text="pushes back" size={40} opacity={s.get(scene.finalLbl)} />
    </g>
  );
}

export const vizScene = () => scene;

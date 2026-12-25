// Ran Clean, chapter 2: the sheet is the tool at the left, the agent at the right, and the program runs straight
// between them into the sheet's edge. It lies across the sheet in three bands (touch, compute, if it fails), snags
// on a broken formula, is rewritten with a detour and runs clean. GPT-4o's test: 10.6% strict success with one try,
// 13.5% with error messages. A clean run still says nothing about the N/A cells.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  Agent,
  DIM,
  FAIL,
  FAIL_TEXT,
  FONT,
  INK,
  LAMP_NAMES,
  Label,
  Lamp,
  MONO,
  NACell,
  NA_CELLS,
  PASS,
  PROGRAM,
  Ribbon,
  SH,
  SHEET_H,
  SHEET_W,
  Sheet,
  bump,
  cellAt,
  clamp,
  fracNear,
  lerp,
  pathD,
  pointAt,
  rounded,
  slice,
  smooth,
  stag,
  trace,
  typed,
} from './cast';
import type { Cell, CellLook, Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'ran-clean-2';

// ── the sheet, a little smaller and to the left: the tool ──
const K = 0.84;
const OX = 60;
const OY = 124;
const P = (x: number, y: number): Pt => [OX + (x - SH.x0) * K, OY + (y - SH.y0) * K];
const SHEET_T = `translate(${(OX - SH.x0 * K).toFixed(2)},${(OY - SH.y0 * K).toFixed(2)}) scale(${K})`;
const SEAM_X = P(SH.x0 + SHEET_W, 0)[0];
const SEAM_Y0 = OY;
const SEAM_Y1 = OY + SHEET_H * K;

// ── the program: out of the agent, straight into the sheet's edge, then three bands ──
const bandY = (r: number) => SH.y0 + (r + 1) * SH.rh + SH.rh / 2;
const B = [bandY(2), bandY(6), bandY(10)];
const XL = 84;
const XR = 872;
const XEND = 96;
/** the cell with the broken formula (column D), on the second band */
const BAD = cellAt(3, 6);
/** where the snag shows red on the first program, along the second band */
const SNA = BAD.x - 12;
const SNB = BAD.x + SH.cw + 12;
/** where the rewrite starts and ends: a wide detour, about a fifth of the sheet, arching over the broken cell */
const DA = BAD.cx - 82;
const DB = BAD.cx + 86;
const DETOUR_UP = 52;
const AY = P(0, B[0])[1];
const AG = { x: 1110, y: AY };
const A_LEFT = AG.x - AGENT.w / 2 + 6;
const progCtrl = (detour: boolean): Pt[] => [
  [A_LEFT, AY],
  [SEAM_X, AY],
  P(XL, B[0]),
  P(XL, B[1]),
  P(DA, B[1]),
  ...(detour ? [P(DA + 26, B[1] - DETOUR_UP), P(DB - 26, B[1] - DETOUR_UP)] : [P(BAD.cx, B[1])]),
  P(DB, B[1]),
  P(XR, B[1]),
  P(XR, B[2]),
  P(XEND, B[2]),
];
const PROG = trace(rounded(progCtrl(false), 30, 10));
const PROG2 = trace(rounded(progCtrl(true), 30, 10));
const U_SEAM = fracNear(PROG, [SEAM_X, AY]);
const U1 = fracNear(PROG, P(XL, (B[0] + B[1]) / 2));
const U2 = fracNear(PROG, P(XR, (B[1] + B[2]) / 2));
const U_BAD = fracNear(PROG, P(BAD.cx, B[1]));
const SA = fracNear(PROG, P(DA, B[1]));
const SB = fracNear(PROG, P(DB, B[1]));
const SNAG_A = fracNear(PROG, P(SNA, B[1]));
const SNAG_B = fracNear(PROG, P(SNB, B[1]));
const DA2 = fracNear(PROG2, P(DA, B[1]));
const DB2 = fracNear(PROG2, P(DB, B[1]));
const U2_BAD = (DA2 + DB2) / 2;
const FORK = trace(rounded([P(800, B[2]), P(744, B[2]), P(696, B[2] - 40), P(500, B[2] - 40)], 24, 8));
const FORK_AT = fracNear(PROG, P(XR, B[2])) + 0.004;
const LIGHT = '#b9f5da';

/** cells that already could change, pulsing, in the order the program will visit them */
const ABLE: Cell[] = [cellAt(17, 2), cellAt(11, 2), cellAt(4, 2), cellAt(3, 6), cellAt(7, 6), cellAt(14, 6), cellAt(16, 10), cellAt(9, 10)];
const ABLE_SET = new Set(ABLE.map((c) => c.i));
const ORDER_PATH: Pt[] = ABLE.map((c) => [c.cx, c.cy]);
/** cells the first band marks */
const MARKED = new Set([cellAt(20, 2), cellAt(17, 2), cellAt(14, 2), cellAt(11, 2), cellAt(7, 2), cellAt(4, 2)].map((c) => c.i));
const NA_RANK = new Map(NA_CELLS.slice().sort((a, b) => a.i - b.i).map((c, k) => [c.i, k]));
const MSG = 'error: bad formula, cell D14';
const BADS = P(BAD.cx, BAD.y + SH.rh);

// ── GPT-4o's test: 200 task tiles (an example), then two tanks of the same 200 tasks ──
const TT = 14;
const TG = 4;
const TX0 = 1000 - (20 * (TT + TG) - TG) / 2;
const TY0 = 302;
const TANK_TOP = 302;
const BASE = 476;
const TANK_H = BASE - TANK_TOP;
const TANKS = [
  { x: 907, v: 10.63, text: '10.6%', name: 'one try' },
  { x: 1093, v: 13.5, text: '13.5%', name: 'error messages' },
];
const TANK_W = 170;

// ── the counter of rounds, above the program between the seam and the agent ──
const ROUND_X = (k: number) => 812 + k * 40;
const ROUND_Y = 176;

// ── the lamps, as a list, where the tanks were ──
const LX = 858;
const LYS = [312, 394, 476];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const agent = tl.channel('agent', 0);
  const agentPulse = tl.channel('agentPulse', 0);
  const tool = tl.channel('tool', 0);
  const able = tl.channel('able', 0);
  const order = tl.channel('order', 0);
  const head = tl.channel('head', 0);
  const fork = tl.channel('fork', 0);
  const mark = tl.channel('mark', 0);
  const fx = tl.channel('fx', 0);
  const labels = tl.channel('labels', 0);
  const bandsDim = tl.channel('bandsDim', 0);
  const seam = tl.channel('seam', 0);
  const iface = tl.channel('iface', 0);
  const push = tl.channel('push', 0);
  const carry = tl.channel('carry', 0);
  const run = tl.channel('run', 0);
  const runOn = tl.channel('runOn', 0);
  const fixed = tl.channel('fixed', 0); // which program the run follows: 0 the first, 1 the rewritten one
  const notch = tl.channel('notch', 0);
  const notchOk = tl.channel('notchOk', 0); // the notch turns green for a beat as the fixed program runs past
  const msg = tl.channel('msg', 0);
  const fix = tl.channel('fix', 0);
  const gpt = tl.channel('gpt', 0);
  const tiles = tl.channel('tiles', 0);
  const rounds = tl.channel('rounds', 0);
  const roundsOn = tl.channel('roundsOn', 0);
  const tanks = tl.channel('tanks', 0);
  const bar1 = tl.channel('bar1', 0);
  const bar2 = tl.channel('bar2', 0);
  const name1 = tl.channel('name1', 0);
  const name2 = tl.channel('name2', 0);
  const avg4 = tl.channel('avg4', 0);
  const testOut = tl.channel('testOut', 0);
  const copies = tl.channel('copies', 0);
  const strict = tl.channel('strict', 0);
  const flash = tl.channel('flash', 0);
  const flagP = tl.channel('flagP', 0);
  const lamps = tl.channel('lamps', 0);
  const ran = tl.channel('ran', 0);
  const bracket = tl.channel('bracket', 0);
  const ribbonOut = tl.channel('ribbonOut', 0);
  const naDim = tl.channel('naDim', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 646, y: 356, k: 1.016 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — the spreadsheet tool, its cells that could already change; the agent; then the order
  tl.tween(tool, 1, { at: voice.on(0, 'spreadsheet app'), dur: 0.6, ease: ease.enter });
  tl.tween(agent, 1, { at: 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(able, 1, { at: voice.on(0, 'may already offer'), dur: 1.0, ease: ease.enter });
  tl.tween(order, 1, { at: voice.on(0, 'which edits') - 0.1, dur: 1.4, ease: ease.draw });

  // 1 — the program leaves the agent and lays itself down in three bands
  tl.tween(agentPulse, 1, { at: voice.on(1, 'which') - 0.05, dur: 0.8, ease: ease.linear });
  tl.tween(head, U1, { at: voice.on(1, 'which'), dur: 1.3, ease: ease.move });
  tl.tween(mark, 1, { at: voice.on(1, 'which') + 0.4, dur: 1.0, ease: ease.linear });
  tl.tween(labels, 1, { at: voice.on(1, 'touch') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(head, U2, { at: voice.on(1, 'what'), dur: 1.3, ease: ease.move });
  tl.tween(fx, 1, { at: voice.on(1, 'compute'), dur: 0.5, ease: ease.enter });
  tl.tween(labels, 2, { at: voice.on(1, 'compute'), dur: 0.5, ease: ease.enter });
  tl.tween(head, 1, { at: voice.on(1, 'goes'), dur: 0.9, ease: ease.move });
  tl.tween(fork, 1, { at: voice.on(1, 'goes') + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(labels, 3, { at: voice.on(1, 'goes'), dur: 0.5, ease: ease.enter });
  tl.tween(able, 0, { at: voice.on(1, 'which'), dur: 1.0, ease: ease.move });
  tl.tween(order, 2, { at: voice.on(1, 'which'), dur: 0.8, ease: ease.move });

  // 2 — code as an interface: the seam where the program meets the tool; the agent decides, the tool carries it out
  tl.tween(labels, 4, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(bandsDim, 1, { at: voice.at(2), dur: 0.8, ease: ease.move });
  // the bright seam and its name come up together on "names this", so they are there as the phrase is said
  tl.tween(seam, 1, { at: voice.on(2, 'names this') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(iface, 1, { at: voice.on(2, 'names this') - 0.05, dur: 0.5, ease: ease.enter });
  tl.set(agentPulse, 0, voice.on(2, 'agent decides') - 0.06);
  tl.tween(agentPulse, 1, { at: voice.on(2, 'agent decides') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(push, 1, { at: voice.on(2, 'agent decides'), dur: voice.on(2, 'spreadsheet tool') - voice.on(2, 'agent decides'), ease: ease.move });
  tl.tween(carry, 1, { at: voice.on(2, 'spreadsheet tool'), dur: 1.7, ease: ease.linear });
  tl.tween(bandsDim, 0, { at: voice.at(3) - 0.5, dur: 0.6, ease: ease.move });
  tl.tween(seam, 0, { at: voice.at(3) - 0.5, dur: 0.6, ease: ease.move });
  tl.tween(iface, 0, { at: voice.at(3) - 0.5, dur: 0.5, ease: ease.move });

  // 3 — a run snags on the broken formula, and the tool says where
  tl.set(run, 0, voice.on(3, 'If') - 0.01);
  tl.tween(runOn, 1, { at: voice.on(3, 'If'), dur: 0.2, ease: ease.enter });
  tl.tween(run, U_BAD, { at: voice.on(3, 'If'), dur: voice.on(3, 'stops') - voice.on(3, 'If'), ease: ease.move });
  tl.tween(notch, 1, { at: voice.on(3, 'stops'), dur: 0.35, ease: ease.pop });
  tl.tween(msg, 1, { at: voice.on(3, 'error'), dur: 0.8, ease: ease.enter });

  // 4 — the snagged piece is rewritten as a detour, and the new program runs again, cleanly past the cell
  tl.tween(fix, 1, { at: voice.on(4, 'fixes its program'), dur: 1.6, ease: ease.linear });
  tl.tween(msg, 0, { at: voice.on(4, 'fixes'), dur: 0.5, ease: ease.move });
  tl.tween(runOn, 0, { at: voice.on(4, 'fixes'), dur: 0.3, ease: ease.move });
  tl.set(fixed, 1, voice.on(4, 'runs it again') - 0.02);
  const again = voice.on(4, 'runs it again');
  const runDur = 2.6;
  tl.set(run, 0, again - 0.01);
  tl.tween(runOn, 1, { at: again, dur: 0.2, ease: ease.enter });
  tl.tween(run, 1, { at: again, dur: runDur, ease: ease.linear });
  const past = again + runDur * U2_BAD;
  tl.tween(notchOk, 1, { at: past - 0.1, dur: 0.25, ease: ease.enter });
  tl.tween(notch, 0, { at: past + 0.6, dur: 0.4, ease: ease.move });
  tl.set(notchOk, 0, past + 1.1);
  tl.tween(runOn, 0, { at: again + runDur, dur: 0.4, ease: ease.move });

  // 5 — the test: GPT-4o, 200 tasks, one clean pass, then up to five rounds of error messages
  tl.tween(gpt, 1, { at: voice.on(5, 'GPT-4o'), dur: 0.5, ease: ease.enter });
  tl.tween(tiles, 1, { at: voice.on(5, '200-task subset'), dur: 1.2, ease: ease.linear });
  const once = voice.on(5, 'once');
  tl.set(run, 0, once - 0.01);
  tl.tween(runOn, 1, { at: once, dur: 0.15, ease: ease.enter });
  tl.tween(run, 1, { at: once, dur: 0.95, ease: ease.linear });
  tl.tween(runOn, 0, { at: once + 0.95, dur: 0.25, ease: ease.move });
  tl.tween(roundsOn, 1, { at: voice.on(5, 'again') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(rounds, 5, { at: voice.on(5, 'again'), dur: voice.at(6) - voice.on(5, 'again') - 0.1, ease: ease.linear });

  // 6 — strict success, to scale in two tanks of the same 200 tasks; then every test workbook
  tl.tween(roundsOn, 0, { at: voice.at(6) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(tanks, 1, { at: voice.at(6) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(bar1, 1, { at: voice.on(6, '10.6'), dur: 0.8, ease: ease.move });
  tl.tween(name1, 1, { at: voice.on(6, 'one try') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(avg4, 1, { at: voice.on(6, 'one try') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(bar2, 1, { at: voice.on(6, '13.5'), dur: 0.8, ease: ease.move });
  tl.tween(name2, 1, { at: voice.on(6, 'error messages') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(copies, 1, { at: voice.on(6, 'every test') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(strict, 1, { at: voice.on(6, 'every test'), dur: 0.5, ease: ease.enter });
  const all = voice.on(6, 'workbook');
  tl.set(run, 0, all - 0.01);
  tl.tween(runOn, 1, { at: all, dur: 0.2, ease: ease.enter });
  tl.tween(run, 1, { at: all, dur: 1.5, ease: ease.move });
  tl.tween(runOn, 0, { at: all + 1.5, dur: 0.3, ease: ease.move });

  // 7 — what an error message can tell you: the broken formula, yes; the N/A cells, nothing
  tl.tween(copies, 0, { at: voice.at(7) - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(strict, 0, { at: voice.at(7) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(testOut, 1, { at: voice.at(7) - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(gpt, 0, { at: voice.at(7) - 0.3, dur: 0.5, ease: ease.move });
  tl.set(run, 0, voice.at(7) + 0.2);
  tl.tween(runOn, 1, { at: voice.at(7) + 0.2, dur: 0.2, ease: ease.enter });
  tl.tween(run, 1, { at: voice.at(7) + 0.2, dur: 2.6, ease: ease.linear });
  tl.tween(runOn, 0, { at: voice.at(7) + 2.8, dur: 0.3, ease: ease.move });
  // the notch flashes and clears on "broken formula gets caught"; then the whole program fades off the sheet, and
  // only on "blank cells it filled in" do the 24 N/A cells appear, each in its own cell on the bare sheet
  tl.tween(flash, 1, { at: voice.on(7, 'broken'), dur: 1.3, ease: ease.linear });
  tl.tween(ribbonOut, 1, { at: voice.on(7, 'caught') + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(flagP, 1, { at: voice.on(7, 'blank cells') - 0.1, dur: 1.0, ease: ease.linear });

  // 8 — the first check on a longer list
  tl.tween(lamps, 1, { at: voice.at(8) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(ran, 1, { at: voice.on(8, 'first'), dur: 0.5, ease: ease.enter });
  tl.tween(bracket, 1, { at: voice.on(8, 'first check'), dur: 0.6, ease: ease.move });
  tl.tween(naDim, 1, { at: voice.on(8, 'first check'), dur: 0.6, ease: ease.move });

  return { tl, cam, life, agent, agentPulse, tool, able, order, head, fork, mark, fx, labels, bandsDim, seam, iface, push, carry, run, runOn, fixed, notch, notchOk, msg, fix, gpt, tiles, rounds, roundsOn, tanks, bar1, bar2, name1, name2, avg4, testOut, copies, strict, flash, flagP, lamps, ran, bracket, ribbonOut, naDim };
}
const scene = buildScene();

function Copies({ u }: { u: number }) {
  if (u <= 0.001) return null;
  return (
    <g>
      {[4, 3, 2, 1].map((k) => {
        const e = smooth(clamp(u * 1.4 - (k - 1) * 0.12));
        return (
          <rect key={k} x={SH.x0 + 16 * k * e} y={SH.y0 - 10 * k * e} width={SHEET_W} height={SHEET_H} rx={6} fill="#232c37" stroke="#8fb3d9" strokeOpacity={0.5} opacity={e * (1 - k * 0.12)} />
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const able = s.get(scene.able);
  const order = s.get(scene.order);
  const head = s.get(scene.head);
  const fork = s.get(scene.fork);
  const mark = s.get(scene.mark);
  const labels = s.get(scene.labels);
  const bandsDim = s.get(scene.bandsDim);
  const seam = s.get(scene.seam);
  const push = s.get(scene.push);
  const carry = s.get(scene.carry);
  const run = s.get(scene.run);
  const runOn = s.get(scene.runOn);
  const fixed = s.get(scene.fixed);
  const notch = s.get(scene.notch);
  const msg = s.get(scene.msg);
  const fix = s.get(scene.fix);
  const flash = s.get(scene.flash);
  const flagP = s.get(scene.flagP);
  const copies = s.get(scene.copies);
  const testOut = s.get(scene.testOut);
  const tiles = s.get(scene.tiles);
  const tanks = s.get(scene.tanks);
  const rounds = s.get(scene.rounds);
  const roundsOn = s.get(scene.roundsOn);

  // one round of error messages: a red notch opens and closes on the broken cell each time the counter ticks
  const roundBump = roundsOn > 0.01 && rounds > 0 && rounds < 5 ? bump(rounds % 1) : 0;

  const look = (c: Cell): CellLook => {
    const L: CellLook = {};
    // the tool carries it out: the written cells change value, starting at the seam
    if (c.order >= 0) L.fill = stag(carry, SH.cols - 1 - c.col + c.row * 0.15, 24, 0.25);
    let lit = 0;
    if (ABLE_SET.has(c.i)) lit = able * (0.6 + 0.4 * Math.sin(life * 3.2 + c.col));
    // ...and a wave of light runs along the seam
    const wave = c.col >= SH.cols - 2 ? bump(clamp(carry * 2.2 - c.row / 14)) : 0;
    lit = Math.max(lit, wave);
    L.lit = lit;
    if (wave > 0.01) L.ring = wave;
    if (MARKED.has(c.i)) L.ring = Math.max(L.ring ?? 0, stag(mark, (20 - c.col) / 2.7, 6, 0.4) * (1 - smooth(clamp(labels - 3))));
    return L;
  };

  // the program, drawn in pieces so the snagged piece can be swapped for its detour
  const progOp = 1 - smooth(s.get(scene.ribbonOut));
  const bandOp = (1 - 0.75 * smooth(bandsDim)) * progOp;
  const naDim = smooth(s.get(scene.naDim));
  const snagRed = Math.min(clamp(notch * 3), 1 - fix);
  // the rewrite: first the snagged piece is erased, then the detour is drawn
  const erase = smooth(clamp(fix / 0.35));
  const draw = clamp((fix - 0.3) / 0.7);
  const notchOk = s.get(scene.notchOk);
  const tr = fixed > 0.5 ? PROG2 : PROG;
  const runPt = pointAt(tr, Math.max(0.001, run));
  const flashA = Math.max(bump(flash), roundBump);
  const notchA = Math.max(notch, flashA);
  const pushPt = pointAt(PROG, U_SEAM * smooth(push));

  const lab = (k: number) => clamp(labels - k) * (1 - clamp(labels - 3));
  const sheen = ((life % 16) / 16) * 1.7 - 0.35;
  const testOp = 1 - smooth(testOut);
  const tileOp = smooth(clamp(tiles * 3)) * (1 - smooth(clamp(tanks * 1.4))) * testOp;
  const tankOp = smooth(tanks) * testOp;
  const gptOp = s.get(scene.gpt);

  return (
    <Camera {...s.get(scene.cam)}>
      {/* the sheet, the tool, with what happens on it */}
      <g transform={SHEET_T}>
        <Copies u={copies} />
        <Sheet id={ID} look={look} sheen={sheen}>
          {order > 0.01 && order < 1.99 && (
            <path d={pathD(slice(trace(ORDER_PATH), 0, Math.min(1, order)))} fill="none" stroke={INK} strokeOpacity={0.6 * (1 - clamp(order - 1))} strokeWidth={2.4} strokeDasharray="2 8" strokeLinecap="round" />
          )}
        </Sheet>
        {flagP > 0.001 && (
          <g opacity={1 - 0.55 * naDim}>
            {NA_CELLS.map((c) => <NACell key={c.i} c={c} u={stag(flagP, NA_RANK.get(c.i) ?? 0, 24, 0.3)} tone={1 - naDim} />)}
          </g>
        )}
      </g>
      <Label x={296} y={116} size={22} color={DIM} weight={600} opacity={s.get(scene.tool)}>
        spreadsheet tool
      </Label>

      {/* the seam, where code meets the tool */}
      {seam > 0.01 && (
        <g opacity={seam}>
          <rect x={SEAM_X - 9} y={SEAM_Y0} width={18} height={SEAM_Y1 - SEAM_Y0} rx={9} fill={PROGRAM} opacity={0.12} />
          <line x1={SEAM_X} x2={SEAM_X} y1={SEAM_Y0 + 4} y2={SEAM_Y1 - 4} stroke="#e9fff5" strokeWidth={3} strokeLinecap="round" opacity={0.9} />
        </g>
      )}

      {/* the program: before the rewrite, its pieces either side of the snag; the snag; the detour */}
      <g opacity={bandOp}>
        <Ribbon tr={PROG} head={Math.min(head, SA)} tail={U_SEAM} bead={0} flow={life * 9} />
        {erase < 0.999 && <Ribbon tr={PROG} head={Math.min(head, SB)} tail={SA} bead={0} flow={life * 9} opacity={1 - erase} />}
        {head > SB && <Ribbon tr={PROG} head={head} tail={SB} bead={head < 0.999 ? 1 : 0} flow={life * 9} />}
        {draw > 0.001 && <Ribbon tr={PROG2} head={lerp(DA2, DB2, draw)} tail={DA2} bead={draw < 0.99 ? 1 : 0} flow={life * 9} color={LIGHT} />}
        <Ribbon tr={FORK} head={fork} tail={0} bead={fork > 0.01 && fork < 0.999 ? 1 : 0} flow={life * 9} opacity={head > FORK_AT ? 1 : 0} />
        {fork > 0.98 && <circle cx={P(500, B[2] - 40)[0]} cy={P(500, B[2] - 40)[1]} r={6} fill={PROGRAM} />}
        {head > 0.999 && <circle cx={P(XEND, B[2])[0]} cy={P(XEND, B[2])[1]} r={6} fill={PROGRAM} />}
      </g>
      {/* the straight piece between the agent and the seam is never dimmed: it is the interface */}
      <Ribbon tr={PROG} head={Math.min(head, U_SEAM)} tail={0} bead={0} flow={life * 9 + push * 160} opacity={progOp} />
      {push > 0.01 && push < 0.999 && (
        <g>
          <circle cx={pushPt[0]} cy={pushPt[1]} r={18} fill={PROGRAM} opacity={0.22} />
          <circle cx={pushPt[0]} cy={pushPt[1]} r={7} fill="#f2fffa" />
        </g>
      )}
      {/* compute: a small formula chip on the second band */}
      {s.get(scene.fx) > 0.01 && (
        <g opacity={s.get(scene.fx) * (1 - clamp(labels - 3))} transform={`translate(${P(520, B[1])[0]},${P(520, B[1])[1]})`}>
          <rect x={-30} y={-17} width={60} height={34} rx={17} fill="#0f1a17" stroke={PROGRAM} strokeWidth={2} />
          <text y={8} textAnchor="middle" fontFamily={MONO} fontSize={22} fontStyle="italic" fill="#dffbef">
            ƒx
          </text>
        </g>
      )}
      {snagRed > 0.01 && (
        <path d={pathD(slice(PROG, SNAG_A, SNAG_B))} fill="none" stroke={FAIL} strokeWidth={6} strokeOpacity={snagRed} strokeLinecap="round" />
      )}

      {/* a run of the program */}
      {runOn > 0.01 && (
        <g opacity={runOn}>
          <path d={pathD(slice(tr, run - 0.05, run))} fill="none" stroke="#e9fff5" strokeOpacity={0.75} strokeWidth={5} strokeLinecap="round" />
          <circle cx={runPt[0]} cy={runPt[1]} r={18} fill={PROGRAM} opacity={0.18} />
          <circle cx={runPt[0]} cy={runPt[1]} r={7} fill="#f2fffa" />
        </g>
      )}

      {/* the notch in the broken cell */}
      {notchA > 0.01 && (
        <g opacity={clamp(notchA)} transform={SHEET_T}>
          {[
            { k: 'bad', c: FAIL, bg: '#3a1714', o: 1 - notchOk },
            { k: 'ok', c: PASS, bg: '#123524', o: notchOk },
          ].map((n) =>
            n.o > 0.001 ? (
              <g key={n.k} opacity={n.o}>
                <rect x={BAD.x + 2} y={BAD.y + 2} width={SH.cw - 4} height={SH.rh - 4} rx={3} fill={n.bg} stroke={n.c} strokeWidth={3} />
                <path d={`M${BAD.x + SH.cw - 2},${BAD.y + 2} l-13,0 l13,13 Z`} fill={n.c} />
                <circle cx={BAD.cx} cy={BAD.cy} r={24 + 10 * notchA} fill="none" stroke={n.c} strokeOpacity={0.4 * notchA} strokeWidth={2.4} />
              </g>
            ) : null,
          )}
        </g>
      )}
      {/* the message, pointing at its cell */}
      {msg > 0.01 && (
        <g opacity={clamp(msg * 2)}>
          <path d={`M${BADS[0]},${BADS[1]} V${BADS[1] + 22}`} stroke={FAIL} strokeWidth={2} />
          <clipPath id={`${ID}-msg`}>
            <rect x={BADS[0] - 20} y={BADS[1] + 18} width={30 + 420 * smooth(msg)} height={60} />
          </clipPath>
          <g clipPath={`url(#${ID}-msg)`}>
            <rect x={BADS[0] - 16} y={BADS[1] + 22} width={412} height={44} rx={8} fill="#1a0d0c" stroke={FAIL} strokeWidth={2} />
            <text x={BADS[0]} y={BADS[1] + 52} fontFamily={MONO} fontSize={22} fill={FAIL_TEXT}>
              {typed(MSG, clamp(msg * 1.3))}
            </text>
          </g>
          <g opacity={clamp(msg * 2 - 1)}>
            <rect x={BADS[0] + 404} y={BADS[1] + 30} width={116} height={28} rx={14} fill="#0d1218" opacity={0.92} />
            <Label x={BADS[0] + 462} y={BADS[1] + 51} size={20} color={DIM} weight={500} anchor="middle">
              an example
            </Label>
          </g>
        </g>
      )}

      {/* the agent, at the other end of the program */}
      <Agent id={ID} x={AG.x} y={AG.y} opacity={s.get(scene.agent)} pulse={s.get(scene.agentPulse)} life={life} />
      <Label x={AG.x} y={AG.y - 56} size={26} anchor="middle" weight={700} opacity={gptOp}>
        GPT-4o
      </Label>

      {/* the bands' names, beside the sheet */}
      <Label x={786} y={AY - 22} size={28} opacity={lab(0)}>
        touch
      </Label>
      <Label x={786} y={P(0, B[1])[1] + 10} size={28} opacity={lab(1)}>
        compute
      </Label>
      <Label x={786} y={P(0, B[2])[1] + 10} size={28} opacity={lab(2)}>
        if it fails
      </Label>
      {/* the interface, named on the seam */}
      <Label x={SEAM_X + 22} y={AY + 86} size={30} weight={600} opacity={s.get(scene.iface)}>
        code as an interface
      </Label>

      {/* the rounds of error messages, counted */}
      {roundsOn > 0.01 && (
        <g opacity={roundsOn}>
          <Label x={ROUND_X(0) - 22} y={ROUND_Y - 30} size={22} color={DIM} weight={600}>
            rounds
          </Label>
          {[0, 1, 2, 3, 4].map((k) => {
            const on = clamp(rounds - k);
            return (
              <g key={k}>
                <circle cx={ROUND_X(k)} cy={ROUND_Y} r={15} fill={on > 0.01 ? '#3a1714' : '#0f141b'} stroke={on > 0.01 ? FAIL : INK} strokeOpacity={on > 0.01 ? 1 : 0.4} strokeWidth={2} />
                <text x={ROUND_X(k)} y={ROUND_Y + 7} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={20} fill={on > 0.01 ? FAIL_TEXT : INK} opacity={0.5 + 0.5 * on}>
                  {k + 1}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* 200 tasks: tiles (an example), then two tanks of the same 200 */}
      <Label x={TX0} y={TY0 - 14} size={26} weight={600} opacity={smooth(clamp(tiles * 3)) * testOp}>
        200-task subset
      </Label>
      <Label x={TX0 + 20 * (TT + TG) - TG} y={TY0 - 14} size={20} color={DIM} weight={500} anchor="end" opacity={tileOp}>
        an example
      </Label>
      {tileOp > 0.01 && (
        <g opacity={tileOp}>
          {Array.from({ length: 200 }, (_, i) => {
            const u = stag(tiles, (i % 20) + Math.floor(i / 20) * 2, 38, 0.2);
            if (u <= 0.01) return null;
            return <rect key={i} x={TX0 + (i % 20) * (TT + TG)} y={TY0 + Math.floor(i / 20) * (TT + TG) + 6 * (1 - u)} width={TT} height={TT} rx={3} fill="#cfd9e4" opacity={0.55 * u} />;
          })}
        </g>
      )}
      {tankOp > 0.01 && (
        <g opacity={tankOp}>
          {TANKS.map((b, k) => {
            const u = s.get(k === 0 ? scene.bar1 : scene.bar2);
            const nm = s.get(k === 0 ? scene.name1 : scene.name2);
            const h = (b.v / 100) * TANK_H * u;
            const x0 = b.x - TANK_W / 2;
            return (
              <g key={b.name}>
                <rect x={x0} y={TANK_TOP} width={TANK_W} height={TANK_H} rx={6} fill="#141a22" stroke="#8fb3d9" strokeOpacity={0.45} strokeWidth={1.5} />
                {h > 0.1 && <rect x={x0 + 3} y={BASE - h} width={TANK_W - 6} height={h} rx={2} fill={k === 0 ? '#c9d6e4' : PROGRAM} opacity={0.9} />}
                {h > 0.1 && <rect x={x0 + 3} y={BASE - h} width={TANK_W - 6} height={Math.min(h, 2)} fill="#fff" opacity={0.7} />}
                <Label x={b.x} y={BASE - h - 14} size={40} anchor="middle" weight={700} opacity={clamp(u * 2.5)}>
                  {b.text}
                </Label>
                <Label x={b.x} y={TANK_TOP + 34} size={22} anchor="middle" opacity={nm}>
                  {b.name}
                </Label>
              </g>
            );
          })}
          <line x1={TX0 - 8} x2={TX0 + 20 * (TT + TG) + 4} y1={BASE} y2={BASE} stroke={INK} strokeOpacity={0.6} strokeWidth={1.5} />
          <Label x={(TANKS[0].x + TANKS[1].x) / 2} y={BASE + 32} size={21} color={DIM} weight={500} anchor="middle" opacity={s.get(scene.avg4)}>
            average of 4 runs
          </Label>
        </g>
      )}
      <Label x={P(SH.x0 + SHEET_W / 2, 0)[0]} y={68} size={30} anchor="middle" opacity={s.get(scene.strict)}>
        strict: every workbook
      </Label>

      {/* the lamps, as a list: only the first check is lit */}
      {LAMP_NAMES.map((name, k) => (
        <Lamp key={name} id={`${ID}-lamp${k}`} opacity={s.get(scene.lamps)} s={{ on: k === 0 ? s.get(scene.ran) : 0, color: PASS, x: LX, y: LYS[k], text: name }} />
      ))}
      {s.get(scene.bracket) > 0.01 && (
        <path
          d={`M${LX - 32},${LYS[0] - 30} h-9 v60 h9`}
          fill="none"
          stroke={INK}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={s.get(scene.bracket)}
          transform={`translate(${-12 * (1 - s.get(scene.bracket))},0)`}
        />
      )}
    </Camera>
  );
}
export const vizScene = () => scene;

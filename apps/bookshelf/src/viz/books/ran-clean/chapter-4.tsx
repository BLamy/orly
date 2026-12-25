// Ran Clean, chapter 4: what code buys. One test sketch: the mouse leaves a wrong, partial copy, the program draws it
// exactly; then 100 sketches each, 0 by mouse and 33 by Python. 100 lessons rendered 31% then 82% with a feedback
// loop while their looks stay at 3.0. The survey's limits. Back at the sheet: three questions, answered against
// allowed changes not written by the agent.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  Cursor,
  DIM,
  FAIL,
  FONT,
  INK,
  LAMP_NAMES,
  LAMP_X,
  Label,
  Lamp,
  NACell,
  NA_CELLS,
  PASS,
  PROGRAM,
  PointerTag,
  Ribbon,
  SH,
  SHEET_H,
  SHEET_W,
  Sheet,
  Stencil,
  bump,
  cellAt,
  clamp,
  lerp,
  pathD,
  pointAt,
  rounded,
  slice,
  smooth,
  stag,
  trace,
} from './cast';
import type { Cell, CellLook, Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'ran-clean-4';
const FAIL_LABEL = '#ffb0a8';

// ── one test sketch: a plate with two holes and a slot (an example) ──
const PLATE: Pt[] = rounded([[-120, -78], [120, -78], [120, 78], [-120, 78], [-120, -78], [-60, -78]], 22, 6);
const PLATE_TR = trace(PLATE);
const HOLES: { x: number; y: number; r: number }[] = [
  { x: -74, y: -32, r: 17 },
  { x: 74, y: 32, r: 17 },
];
const SLOT = { x: -34, y: 18, w: 76, h: 26 };
/** the mouse's attempt: wobbly, off, and it stops part way round */
const MOUSE_TR = (() => {
  const rand = mulberry32(5);
  const pts: Pt[] = [];
  const n = 70;
  for (let k = 0; k <= n; k++) {
    const p = pointAt(PLATE_TR, (k / n) * 0.62);
    const wob = Math.sin(k * 0.9) * 5 + (rand() - 0.5) * 7;
    pts.push([p[0] * 0.9 + 10 + wob, p[1] * 0.84 + 8 + (rand() - 0.5) * 6 + k * 0.25]);
  }
  return trace(pts);
})();
const SK_Y = 352;
const SK_L = 250; // the target, once it has moved aside
const SK_R = 1010; // the program's exact copy
const SK_MID = 640; // the mouse's copy
const SK_K = 0.78; // the three boards side by side

// ── the walls of 100 sketches ──
const T = 28;
const G = 6;
const WALL = 10 * T + 9 * G; // 334
const WY = 186;
const W_LEFT = 360;
const W_RIGHT = 920;
const tileXY = (cx: number, i: number): Pt => [cx - WALL / 2 + (i % 10) * (T + G), WY + Math.floor(i / 10) * (T + G)];
const rand = mulberry32(33);
const perm = (n: number) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const PY_RANK = (() => {
  const p = perm(100);
  const r = new Array<number>(100).fill(-1);
  p.slice(0, 33).forEach((t, k) => (r[t] = k));
  return r;
})();
/** a tile's sketch: the same plate, small */
const MINI = 'M-8,-6 H8 V6 H-8 Z';

// ── 100 animated lessons (the Python wall, reshaped), lit in reading order so the share reads at a glance ──
const CW = 44;
const CH = 26;
const CG = 6;
const CLIPS = { x: 357 - (10 * CW + 9 * CG) / 2, y: 152 };
const clipXY = (i: number): Pt => [CLIPS.x + (i % 10) * (CW + CG), CLIPS.y + Math.floor(i / 10) * (CH + CG)];
const CLIPS_R = CLIPS.x + 10 * CW + 9 * CG;
const CLIPS_B = CLIPS.y + 10 * CH + 9 * CG;
const RING = { x: 905, y: 318, r: 112 };
const RING_TR = trace(
  Array.from({ length: 97 }, (_, k): Pt => {
    const a = -Math.PI / 2 + (k / 96) * Math.PI * 2;
    return [RING.x + RING.r * Math.cos(a), RING.y + RING.r * Math.sin(a)];
  }),
);
const STATION = (deg: number): Pt => [RING.x + (RING.r + 30) * Math.cos((deg * Math.PI) / 180), RING.y + (RING.r + 30) * Math.sin((deg * Math.PI) / 180)];
/** what the run reported: carried along the bottom of the ring from the run node (30°) to the revise node (150°) */
const REPORT_TR = trace(
  Array.from({ length: 41 }, (_, k): Pt => {
    const a = ((30 + (k / 40) * 120) * Math.PI) / 180;
    return [RING.x + RING.r * Math.cos(a), RING.y + RING.r * Math.sin(a)];
  }),
);

// ── looks, 1 to 5: two boxes of tiles, the 31 that rendered before the loop and the 82 after, each with its scale ──
const SCALE = { y1: 420, y5: 180 };
const gy = (v: number) => SCALE.y1 - ((v - 1) / 4) * (SCALE.y1 - SCALE.y5);
const BT = 16; // tile
const BP = 20; // pitch
const BOXES = [
  { n: 31, cols: 6, x: 688, sx: 828, lx: 752, head: '3.01 out of 5: ', sub: 'the 31 that rendered', v: 3.01, dir: -1 },
  { n: 82, cols: 10, x: 904, sx: 1124, lx: 1012, head: '3.00 out of 5: ', sub: 'the 82 that rendered', v: 3.0, dir: 1 },
].map((b) => {
  const rows = Math.ceil(b.n / b.cols);
  const w = b.cols * BP - (BP - BT);
  const h = rows * BP - (BP - BT);
  return { ...b, w, h, y: gy(3) - h / 2 };
});
const LOOKS_X = 906;

// ── whole setups: switches that differ ──
const STACK = { x: 340, y: 326 };
const SW_ROWS = ['model', 'tools', 'step limit'];
const SW_A = [1, 0, 1];
const SW_B = [0, 0, 0];
const SW_X = [818, 1098];
const SW_Y = (i: number) => 246 + i * 76;
const SW_MID = 958;

// ── the sheet and its three big lamps ──
const LY = [158, 252, 346];
const LR = 28;
/** the held-back tests: six cells along the bottom row, outside the agent's plan, so one bracket under the sheet joins them */
const HELD: Cell[] = [1, 3, 10, 12, 14, 21].map((col) => cellAt(col, SH.rows - 1)).filter((c) => c.kind !== 'na' && !c.inPlan);
const HELD_Y = SH.y0 + SHEET_H + 22; // the bracket's bar
const NA_RANK = new Map(NA_CELLS.slice().sort((a, b) => a.i - b.i).map((c, k) => [c.i, k]));
/** one N/A cell carries the tag: in the bottom row, nearest the middle, so the tag sits just under the sheet */
const TAGGED: Cell = NA_CELLS.slice().sort((a, b) => b.row - a.row || Math.abs(a.col - 10.5) - Math.abs(b.col - 10.5))[0];
const TAG_TEXT = 'N/A typed into a blank: not on the list';
const TAG_W = 452;
const TAG_X = clamp(TAGGED.cx, SH.x0 + TAG_W / 2, SH.x0 + SHEET_W - TAG_W / 2);
const TAG_Y = SH.y0 + SHEET_H + 66;
/** where the lifted report page ends up: a small sheet, then the sheet itself */
const PAGE_UP = { x: 340, y: 300, w: 300, h: 168 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const target = tl.channel('target', 0);
  const toLeft = tl.channel('toLeft', 0);
  const gpt = tl.channel('gpt', 0);
  const mouse = tl.channel('mouse', 0);
  const mouseDraw = tl.channel('mouseDraw', 0);
  const n0 = tl.channel('n0', 0);
  const pyT = tl.channel('pyT', 0);
  const pyDraw = tl.channel('pyDraw', 0);
  const pyName = tl.channel('pyName', 0);
  const sk = tl.channel('sk', 0); // 1: the two sketches have gone into their walls
  const wall = tl.channel('wall', 0);
  const py = tl.channel('py', 0);
  const n33 = tl.channel('n33', 0);
  const steps = tl.channel('steps', 0);
  const walls = tl.channel('walls', 0); // 1: the walls give way to the lessons
  const ring = tl.channel('ring', 0);
  const spin = tl.channel('spin', 0);
  const st = tl.channel('st', 0); // stations: look up, run, revise
  const rewrite = tl.channel('rewrite', 0);
  const lessons = tl.channel('lessons', 0);
  const lit31 = tl.channel('lit31', 0);
  const lit82 = tl.channel('lit82', 0);
  const n31 = tl.channel('n31', 0);
  const cut82 = tl.channel('cut82', 0);
  const report = tl.channel('report', 0); // the token travelling from run to revise
  const reportOn = tl.channel('reportOn', 0);
  const reportLit = tl.channel('reportLit', 0);
  const setupLab = tl.channel('setupLab', 0);
  const pulseAsk = tl.channel('pulseAsk', 0);
  const pulseLeft = tl.channel('pulseLeft', 0);
  const ringFade = tl.channel('ringFade', 0);
  const gauge = tl.channel('gauge', 0);
  const level = tl.channel('level', 0);
  const m301 = tl.channel('m301', 0);
  const m300 = tl.channel('m300', 0);
  const looks = tl.channel('looks', 0);
  const pages = tl.channel('pages', 0);
  const review = tl.channel('review', 0);
  const setups = tl.channel('setups', 0);
  const differ = tl.channel('differ', 0);
  const lift = tl.channel('lift', 0);
  const act3Out = tl.channel('act3Out', 0);
  const sheet = tl.channel('sheet', 0);
  const lamps = tl.channel('lamps', 0);
  const q = [tl.channel('q0', 0), tl.channel('q1', 0), tl.channel('q2', 0)];
  const stencil = tl.channel('stencil', 1);
  const stLab = tl.channel('stLab', 0);
  const held = tl.channel('held', 0);
  const ran = tl.channel('ran', 0);
  const asked = tl.channel('asked', 0);
  const glow = tl.channel('glow', 0);
  const flag = tl.channel('flag', 0);
  const notList = tl.channel('notList', 0);
  const left = tl.channel('left', 0);
  const last = tl.channel('last', 0);
  const stepLab = tl.channel('stepLab', 0);
  const revTag = tl.channel('revTag', 0);
  const gridOut = tl.channel('gridOut', 0);
  const burst = tl.channel('burst', 0);
  const apart = tl.channel('apart', 0);
  const checksLab = tl.channel('checksLab', 0);
  const naPulse = tl.channel('naPulse', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 646, y: 356, k: 1.014 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — one test sketch; the mouse leaves a wrong, partial copy; Python code draws it exactly; then the walls
  tl.tween(target, 1, { at: 0.3, dur: 1.4, ease: ease.draw });
  tl.tween(gpt, 1, { at: voice.on(0, 'model') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(toLeft, 1, { at: voice.on(0, 'model'), dur: 0.9, ease: ease.move });
  tl.tween(mouse, 1, { at: voice.on(0, 'mouse') - 0.15, dur: 0.3, ease: ease.enter });
  tl.tween(mouseDraw, 1, { at: voice.on(0, 'mouse'), dur: 1.5, ease: ease.linear });
  tl.tween(n0, 1, { at: voice.on(0, 'none'), dur: 0.45, ease: ease.enter });
  // the two runs had different step limits: said with the first count, so 0 against 33 never reads as a flat result
  tl.tween(stepLab, 1, { at: voice.on(0, 'none'), dur: 0.45, ease: ease.enter });
  tl.tween(pyT, 1, { at: voice.on(0, 'Writing') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(pyName, 1, { at: voice.on(0, 'Python'), dur: 0.45, ease: ease.enter });
  // the exact copy is drawn on [Writing Python code] and held beside the wobbly one until the walls come in on [33]
  tl.tween(pyDraw, 1, { at: voice.on(0, 'Writing Python code'), dur: 1.0, ease: ease.linear });
  const at33 = voice.on(0, '33');
  tl.tween(sk, 1, { at: at33 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(wall, 1, { at: at33, dur: 0.8, ease: ease.linear });
  tl.tween(mouse, 0.85, { at: at33, dur: 0.3, ease: ease.move });
  tl.tween(py, 1, { at: at33, dur: 0.6, ease: ease.linear });
  tl.tween(n33, 1, { at: at33, dur: 0.4, ease: ease.enter });

  // 0, 1 — the step limits come in with the counts, and stay through line 1
  tl.tween(steps, 1, { at: at33, dur: 1.2, ease: ease.move });

  // 2 — the walls give way to 100 lessons and a loop of three steps
  tl.tween(mouse, 0, { at: voice.at(2) - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(gpt, 0, { at: voice.at(2) - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(walls, 1, { at: voice.at(2), dur: 1.4, ease: ease.move });
  tl.tween(lessons, 1, { at: voice.at(2) + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(ring, 1, { at: voice.on(2, 'loop'), dur: 1.0, ease: ease.draw });
  tl.tween(spin, 30, { at: voice.on(2, 'loop'), dur: voice.at(5) - voice.on(2, 'loop'), ease: ease.linear });
  tl.tween(st, 3, { at: voice.on(2, 'loop'), dur: 0.6, ease: ease.enter });
  // what the run reported travels from run to revise on "feedback from the run"; as it lands, the paper's own words
  // for what the revision reads replace the model's name under the lessons
  const leave = voice.on(2, 'feedback from the run');
  const land = leave + 0.7;
  tl.tween(reportOn, 1, { at: leave - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(report, 1, { at: leave, dur: land - leave, ease: ease.move });
  tl.tween(reportLit, 1, { at: land - 0.2, dur: 0.9, ease: ease.linear });
  tl.tween(rewrite, 1, { at: land, dur: 0.8, ease: ease.move });
  tl.tween(revTag, 1, { at: land, dur: 0.35, ease: ease.enter });
  tl.tween(reportOn, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });

  // 3 — the 31 that rendered light on "animated lessons that rendered"; "before the loop: 31% rendered" on 31; on 82
  //     the loop spins, 51 more light, and the label becomes "with the loop: 82% rendered"
  tl.tween(st, 4, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(lit31, 1, { at: voice.on(3, 'animated lessons that rendered'), dur: 1.0, ease: ease.linear });
  tl.tween(n31, 1, { at: voice.on(3, 'finished video'), dur: 0.35, ease: ease.enter });
  tl.tween(burst, 1, { at: voice.on(3, '82 percent') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(lit82, 1, { at: voice.on(3, '82 percent'), dur: 0.8, ease: ease.linear });
  tl.set(cut82, 1, voice.on(3, '82 percent'));

  // 4 — looks, 1 to 5, scored only on what rendered: a box of the 31 and a box of the 82, each with its own scale;
  //     3.01 on the first, 3.00 on the second at the same height; on "groups differ" the boxes are outlined apart
  tl.tween(ringFade, 1, { at: voice.at(4) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(gridOut, 1, { at: voice.at(4) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(gauge, 1, { at: voice.at(4) + 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(level, 1, { at: voice.on(4, 'looks score') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(m301, 1, { at: voice.on(4, '3.01'), dur: 0.5, ease: ease.pop });
  tl.tween(m300, 1, { at: voice.on(4, '3.00'), dur: 0.5, ease: ease.pop });
  tl.tween(apart, 1, { at: voice.on(4, 'groups differ'), dur: 0.8, ease: ease.move });
  tl.tween(looks, 1, { at: voice.on(4, 'measures looks'), dur: 0.8, ease: ease.linear });

  // 5 — the survey's limits: a review of released work; whole setups; one reported run
  tl.tween(pages, 1, { at: voice.on(5, 'reviews') - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(review, 1, { at: voice.on(5, 'reviews'), dur: 0.5, ease: ease.enter });
  tl.tween(setups, 1, { at: voice.on(5, 'comparisons'), dur: 0.6, ease: ease.enter });
  tl.tween(differ, 1, { at: voice.on(5, 'whole setups'), dur: 0.8, ease: ease.move });
  tl.set(setupLab, 1, voice.on(5, 'whole setups'));
  tl.tween(lift, 1, { at: voice.on(5, 'one reported run'), dur: 1.1, ease: ease.move });

  // 6 — the page becomes the sheet, with its three lamps; three questions
  tl.tween(act3Out, 1, { at: voice.at(6) - 0.4, dur: 0.7, ease: ease.move });
  tl.tween(sheet, 1, { at: voice.at(6) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(lamps, 1, { at: voice.at(6) + 0.6, dur: 0.7, ease: ease.enter });
  tl.tween(q[0], 1, { at: voice.on(6, 'ran'), dur: 0.5, ease: ease.enter });
  tl.tween(q[1], 1, { at: voice.on(6, 'changes'), dur: 0.5, ease: ease.enter });
  tl.tween(q[2], 1, { at: voice.on(6, 'left'), dur: 0.5, ease: ease.enter });

  // 7 — allowed changes, not written by the agent, laid on from outside; some tests held back
  tl.tween(pulseAsk, 1, { at: voice.on(7, 'changes you asked for'), dur: 0.8, ease: ease.linear });
  tl.tween(pulseLeft, 1, { at: voice.on(7, 'what to leave alone'), dur: 0.8, ease: ease.linear });
  tl.tween(stencil, 0.014, { at: voice.on(7, 'write the checks yourself'), dur: 1.4, ease: ease.move });
  // the stencil's name says "checks" only here, where the voice does; it lays on "write the checks yourself"
  tl.tween(checksLab, 1, { at: voice.on(7, 'write the checks yourself') + 0.2, dur: 0.5, ease: ease.enter });
  // all the held-back cells are covered at once, and one bracket joins them under one label, to the end of the line
  tl.tween(held, 1, { at: voice.on(7, 'tests back'), dur: 0.8, ease: ease.move });

  // 8 — ran, 64 of 64; the stencil lowers and the 24 show solid red through it
  tl.tween(held, 0, { at: voice.at(8) + 0.1, dur: 0.6, ease: ease.move });
  // line 8 does not say "checks": the stencil goes back to its one name, allowed changes
  tl.tween(checksLab, 0, { at: voice.at(8) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(stLab, 1, { at: voice.at(8) + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(ran, 1, { at: voice.on(8, 'ran'), dur: 0.5, ease: ease.enter });
  tl.tween(asked, 1, { at: voice.on(8, '64'), dur: 0.5, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.on(8, '64'), dur: 0.9, ease: ease.linear });
  tl.tween(stencil, 0, { at: voice.on(8, 'written') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(flag, 1, { at: voice.on(8, 'catch'), dur: voice.on(8, '24') - voice.on(8, 'catch') + 0.4, ease: ease.linear });
  tl.tween(left, 1, { at: voice.on(8, 'the 24 cells'), dur: 0.5, ease: ease.enter });
  // one tag, one pointer to one red cell, on "filled with N/A"; the other 23 pulse once
  tl.tween(notList, 1, { at: voice.on(8, 'filled with N/A'), dur: 0.5, ease: ease.enter });
  tl.tween(naPulse, 1, { at: voice.on(8, 'filled with N/A'), dur: 1.0, ease: ease.linear });

  // 9 — ran ≠ done, the book's own phrase, over the sheet on "clean run"; complete on "first check", then quiet
  tl.tween(notList, 0, { at: voice.at(9) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(stLab, 0, { at: voice.at(9) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(last, 1, { at: voice.on(9, 'clean run'), dur: 0.7, ease: ease.enter });

  return { tl, cam, life, target, toLeft, gpt, mouse, mouseDraw, n0, pyT, pyDraw, pyName, sk, wall, py, n33, steps, walls, ring, spin, st, rewrite, lessons, lit31, lit82, n31, cut82, report, reportOn, reportLit, setupLab, pulseAsk, pulseLeft, ringFade, gauge, level, m301, m300, looks, pages, review, setups, differ, lift, act3Out, sheet, lamps, q, stencil, stLab, held, ran, asked, glow, flag, notList, left, last, stepLab, revTag, gridOut, burst, apart, checksLab, naPulse };
}
const scene = buildScene();

/** the sketch: plate, holes and slot, drawn up to `u` (0..1) */
function Sketch({ x, y, k, u, stroke = INK, width = 3, opacity = 1 }: { x: number; y: number; k: number; u: number; stroke?: string; width?: number; opacity?: number }) {
  if (opacity <= 0.001 || u <= 0.001) return null;
  const plate = clamp(u / 0.7);
  const rest = clamp((u - 0.7) / 0.3);
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(3)})`} opacity={opacity} fill="none" stroke={stroke} strokeWidth={width / k} strokeLinecap="round" strokeLinejoin="round">
      <path d={pathD(slice(PLATE_TR, 0, plate))} />
      {rest > 0.001 &&
        HOLES.map((h, j) => {
          const c = 2 * Math.PI * h.r;
          return <circle key={j} cx={h.x} cy={h.y} r={h.r} strokeDasharray={`${c * rest} ${c}`} />;
        })}
      {rest > 0.001 && <rect x={SLOT.x} y={SLOT.y} width={SLOT.w} height={SLOT.h} rx={SLOT.h / 2} opacity={rest} />}
    </g>
  );
}

/** the drawing program's sheet behind a sketch: a dotted board, with a crosshair drifting over it */
function Board({ x, y, k, opacity, cross = 0, life = 0 }: { x: number; y: number; k: number; opacity: number; cross?: number; life?: number }) {
  if (opacity <= 0.001) return null;
  const w = 380 * k;
  const h = 260 * k;
  const cx = x + Math.sin(life * 0.7) * 120 * k;
  const cy = y + Math.sin(life * 0.53 + 1.2) * 80 * k;
  return (
    <g opacity={opacity}>
      <defs>
        <pattern id={`${ID}-dots`} width={20} height={20} patternUnits="userSpaceOnUse">
          <circle cx={10} cy={10} r={1.3} fill="#8fb3d9" opacity={0.35} />
        </pattern>
        <clipPath id={`${ID}-board-${Math.round(x)}`}>
          <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12} />
        </clipPath>
      </defs>
      <rect x={x - w / 2 + 6} y={y - h / 2 + 12} width={w} height={h} rx={12} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12} fill="#18202a" stroke="#8fb3d9" strokeOpacity={0.35} strokeWidth={1.5} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12} fill={`url(#${ID}-dots)`} />
      <path d={`M${x - w / 2 + 12},${y - h / 2 + 1} H${x + w / 2 - 12}`} stroke="#dfeaff" strokeOpacity={0.4} strokeWidth={1.4} />
      {cross > 0.01 && (
        <g clipPath={`url(#${ID}-board-${Math.round(x)})`} opacity={cross}>
          <line x1={x - w / 2} x2={x + w / 2} y1={cy} y2={cy} stroke={INK} strokeOpacity={0.28} strokeWidth={1.2} />
          <line x1={cx} x2={cx} y1={y - h / 2} y2={y + h / 2} stroke={INK} strokeOpacity={0.28} strokeWidth={1.2} />
          <rect x={cx - 7} y={cy - 7} width={14} height={14} fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={1.5} />
        </g>
      )}
    </g>
  );
}

function Tile({ x, y, w, h, lit, play, op = 1, shine = 0 }: { x: number; y: number; w: number; h: number; lit: number; play: number; op?: number; shine?: number }) {
  const fill = lit > 0.01 ? PASS : '#354152';
  return (
    <g transform={`translate(${(x + w / 2).toFixed(1)},${(y + h / 2).toFixed(1)})`} opacity={op}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill={fill} opacity={lit > 0.01 ? 0.25 + 0.6 * lit : 1} stroke="#8fb3d9" strokeOpacity={0.4} />
      {shine > 0.01 && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill="#dfeaff" opacity={0.16 * shine} />}
      {play < 0.99 && (
        <g opacity={(0.35 + 0.6 * lit) * (1 - play)} fill="none" stroke="#e8f0f8" strokeWidth={1.6}>
          <path d={MINI} />
          <circle cx={-4} cy={-1.5} r={1.8} />
          <circle cx={4} cy={1.5} r={1.8} />
        </g>
      )}
      {play > 0.01 && <path d="M-4,-6 L6,0 L-4,6 Z" fill="#e8f0f8" opacity={(0.35 + 0.6 * lit) * play} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const target = s.get(scene.target);
  const toLeft = smooth(s.get(scene.toLeft));
  const mouse = s.get(scene.mouse);
  const mouseDraw = s.get(scene.mouseDraw);
  const pyT = s.get(scene.pyT);
  const pyDraw = s.get(scene.pyDraw);
  const sk = smooth(s.get(scene.sk));
  const wall = s.get(scene.wall);
  const py = s.get(scene.py);
  const steps = s.get(scene.steps);
  const walls = s.get(scene.walls);
  const ring = s.get(scene.ring);
  const spin = s.get(scene.spin);
  const st = s.get(scene.st);
  const rewrite = s.get(scene.rewrite);
  const lit31 = s.get(scene.lit31);
  const lit82 = s.get(scene.lit82);
  const ringFade = s.get(scene.ringFade);
  const pages = s.get(scene.pages);
  const lift = s.get(scene.lift);
  const act3Out = s.get(scene.act3Out);
  const sheetIn = s.get(scene.sheet);
  const stencil = s.get(scene.stencil);
  const glow = s.get(scene.glow);
  const flag = s.get(scene.flag);
  const held = s.get(scene.held);
  const lampsIn = s.get(scene.lamps);
  const lessons = s.get(scene.lessons);

  const phase = ((life / 6) % 1) * 1.6 - 0.3;
  const shineAt = (i: number) => bump(clamp((phase - ((i % 10) + Math.floor(i / 10)) / 18) / 0.3 + 0.5));
  const wallsE = smooth(walls);
  const act1 = 1 - smooth(clamp(walls * 1.5)); // names, numbers, meters, mouse wall
  const act2 = 1 - smooth(pages); // lessons
  const act3 = 1 - smooth(act3Out);

  // ── act one: the sketch ──
  const tx = lerp(SK_MID, SK_L, toLeft);
  const tk = lerp(1.25, SK_K, toLeft) * (1 + 0.015 * Math.sin(life * 0.8));
  const skOp = 1 - smooth(clamp(sk * 2.2));
  const skK = 1 - 0.6 * sk;
  const mHead = pointAt(MOUSE_TR, Math.max(0.002, mouseDraw));
  const pHead = pointAt(PLATE_TR, Math.max(0.002, clamp(pyDraw / 0.7)));
  // the cursor: drawing the wrong copy, then drifting over the mouse wall lighting nothing
  const drift: Pt = [W_LEFT - 120 + 230 * (0.5 + 0.5 * Math.sin(life * 0.9)), WY + 60 + 220 * (0.5 + 0.5 * Math.sin(life * 0.63 + 1))];
  const onSketch: Pt = [SK_MID + mHead[0] * SK_K, SK_Y + mHead[1] * SK_K];
  const cur: Pt = [lerp(onSketch[0], drift[0], sk), lerp(onSketch[1], drift[1], sk)];

  // ── the walls ──
  const tiles: ReactNode[] = [];
  if (pages < 0.99) {
    for (let i = 0; i < 100; i++) {
      const appear = stag(wall, (i % 10) + Math.floor(i / 10), 19, 0.3);
      if (appear <= 0.01) continue;
      const [lx, ly] = tileXY(W_LEFT, i);
      if (act1 > 0.01) tiles.push(<Tile key={`m${i}`} x={lx} y={ly + 50 * (1 - act1)} w={T} h={T} lit={0} play={0} op={appear * act1} shine={shineAt(i) * (1 - wallsE)} />);
      const [rx, ry] = tileXY(W_RIGHT, i);
      const [cx2, cy2] = clipXY(i);
      const pyLit = PY_RANK[i] >= 0 ? stag(py, PY_RANK[i], 33, 0.3) : 0;
      const lessonLit = i < 31 ? stag(lit31, i, 31, 0.3) : i < 82 ? stag(lit82, i - 31, 51, 0.25) : 0;
      const pe = smooth(clamp(pages * 1.3 - (i % 10) * 0.02));
      tiles.push(
        <Tile
          key={`p${i}`}
          x={lerp(lerp(rx, cx2, wallsE), STACK.x - CW / 2, pe)}
          y={lerp(lerp(ry, cy2, wallsE), STACK.y - CH / 2, pe)}
          w={lerp(T, CW, wallsE)}
          h={lerp(T, CH, wallsE)}
          lit={wallsE > 0.5 ? lessonLit : pyLit * (1 - wallsE * 2)}
          play={wallsE}
          op={appear * (1 - smooth(clamp(pages * 1.6)))}
        />,
      );
    }
  }

  // ── the loop ──
  const ringOp = smooth(clamp(ring * 2)) * (1 - smooth(ringFade));
  const burst = smooth(s.get(scene.burst));
  const bead = pointAt(RING_TR, (((spin + burst) % 1) + 1) % 1);
  const revTag = s.get(scene.revTag);
  const gridLab = 1 - smooth(s.get(scene.gridOut));
  // the three steps are lit together, with the ring
  const stOp = (_k: number) => smooth(clamp(st / 3)) * (1 - clamp(st - 3));
  const n31 = s.get(scene.n31);
  const cut82 = s.get(scene.cut82);
  const reportOn = s.get(scene.reportOn);
  const reportPt = pointAt(REPORT_TR, Math.max(0.001, s.get(scene.report)));
  const reportLit = bump(s.get(scene.reportLit));

  // ── the sheet ──
  const look = (c: Cell): CellLook => {
    const L: CellLook = { fill: 1 };
    if (c.ask >= 0) L.glow = stag(glow, c.ask, 64, 0.15) * 0.85;
    return L;
  };
  const sheen = ((life % 16) / 16) * 1.7 - 0.35;
  const qv = scene.q.map((c) => s.get(c));
  const lampOn = [s.get(scene.ran), s.get(scene.asked), s.get(scene.left)];
  const lampColor = [PASS, PASS, FAIL];
  const pulse = 0.5 + 0.5 * Math.sin(life * 2.2);
  const stLab = s.get(scene.stLab);
  const notList = s.get(scene.notList);
  const naPulseU = s.get(scene.naPulse);

  // the lifted report page, which becomes the sheet
  const le = smooth(lift);
  const me = smooth(sheetIn);
  const page = {
    x: lerp(lerp(STACK.x - 118, PAGE_UP.x - PAGE_UP.w / 2 + 120, le), SH.x0, me),
    y: lerp(lerp(STACK.y - 155, PAGE_UP.y - PAGE_UP.h / 2 - 40, le), SH.y0, me),
    w: lerp(lerp(237, PAGE_UP.w, le), SHEET_W, me),
    h: lerp(lerp(310, PAGE_UP.h, le), SHEET_H, me),
  };
  const pageOp = lift > 0.001 ? clamp(lift * 4) * (1 - smooth(clamp((sheetIn - 0.5) * 2))) : 0;

  return (
    <Camera {...s.get(scene.cam)}>
      {/* act one: one sketch, by mouse and by Python */}
      {skOp > 0.01 && (
        <g opacity={skOp}>
          <Board x={tx} y={SK_Y} k={tk * skK} opacity={smooth(clamp(target * 2))} cross={clamp(target * 2) * (1 - mouse)} life={life} />
          <Board x={SK_MID} y={SK_Y} k={SK_K * skK} opacity={smooth(clamp(mouse * 1.5)) * smooth(toLeft)} />
          <Board x={SK_R} y={SK_Y} k={SK_K * skK} opacity={smooth(pyT)} />
          <Sketch x={tx} y={SK_Y} k={tk * skK} u={target} stroke={INK} width={2.4} opacity={0.5} />
          <Label x={tx + 180 * tk} y={SK_Y + 154 * tk} size={20} color={DIM} weight={500} anchor="end" opacity={clamp(target * 2) * (1 - toLeft)}>
            an example
          </Label>
          {/* the mouse's copy, in the middle: wrong and partial */}
          {mouseDraw > 0.001 && (
            <g transform={`translate(${SK_MID},${SK_Y}) scale(${(SK_K * skK).toFixed(3)})`}>
              <path d={pathD(slice(MOUSE_TR, 0, mouseDraw))} fill="none" stroke={INK} strokeWidth={3 / SK_K} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
            </g>
          )}
          {/* the same target at the right, and the program's ribbon drawing it exactly */}
          <Sketch x={SK_R} y={SK_Y} k={SK_K * skK} u={1} stroke={INK} width={2.4} opacity={0.35 * pyT} />
          {pyDraw > 0.001 && (
            <g>
              <Sketch x={SK_R} y={SK_Y} k={SK_K * skK} u={pyDraw} stroke="#f2f7fc" width={3} />
              {pyDraw < 0.7 && (
                <g transform={`translate(${SK_R},${SK_Y}) scale(${(SK_K * skK).toFixed(3)})`}>
                  <Ribbon tr={PLATE_TR} head={clamp(pyDraw / 0.7)} tail={Math.max(0, clamp(pyDraw / 0.7) - 0.25)} width={12 / SK_K} />
                </g>
              )}
              {pyDraw >= 0.7 && pyDraw < 0.999 && <circle cx={SK_R + pHead[0] * SK_K * skK} cy={SK_Y + pHead[1] * SK_K * skK} r={7} fill="#effff8" />}
            </g>
          )}
        </g>
      )}

      {tiles}

      {/* act one: names, numbers, the cursor, the step limits */}
      {act1 > 0.01 && (
        <g opacity={act1}>
          <g opacity={s.get(scene.gpt)}>
            <line x1={W_LEFT - WALL / 2} x2={SK_MID - 50} y1={54} y2={54} stroke={INK} strokeOpacity={0.35} strokeWidth={1.5} />
            <line x1={SK_MID + 50} x2={W_RIGHT + WALL / 2} y1={54} y2={54} stroke={INK} strokeOpacity={0.35} strokeWidth={1.5} />
            <Label x={SK_MID} y={62} size={24} anchor="middle" color={DIM} weight={600}>
              GPT-5
            </Label>
          </g>
          <Label x={lerp(SK_MID, W_LEFT, sk)} y={100} size={28} anchor="middle" opacity={s.get(scene.n0)}>
            mouse
          </Label>
          <g opacity={s.get(scene.n0)}>
            <text x={lerp(SK_MID, W_LEFT, sk)} y={164} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={60} fill={INK}>
              <tspan fontSize={60}>0</tspan>
              <tspan fontSize={30} fill={DIM} dx={8}>
                / 100
              </tspan>
            </text>
          </g>
          <Label x={lerp(SK_R, W_RIGHT, sk)} y={100} size={28} anchor="middle" opacity={s.get(scene.pyName)}>
            Python
          </Label>
          <g opacity={s.get(scene.n33)}>
            <text x={W_RIGHT} y={164} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={60} fill={PASS}>
              <tspan fontSize={60}>33</tspan>
              <tspan fontSize={30} fill={DIM} dx={8}>
                / 100
              </tspan>
            </text>
          </g>
          <Cursor x={cur[0]} y={cur[1]} opacity={mouse} />
          {steps > 0.01 && (
            <g>
              {[
                { x: W_LEFT + WALL / 2 + 34, n: 16, name: 'mouse' },
                { x: W_RIGHT - WALL / 2 - 34, n: 7, name: 'Python' },
              ].map((m, j) => (
                <g key={j}>
                  {Array.from({ length: m.n }, (_, k) => {
                    const u = stag(steps, k, m.n, 0.3);
                    return <rect key={k} x={m.x - 9} y={WY + WALL - 14 - k * 20} width={18} height={14} rx={3} fill={INK} opacity={0.75 * u} />;
                  })}
                  <Label x={m.x} y={WY + WALL + 26} size={20} anchor="middle" weight={600} opacity={smooth(clamp(steps * 2))}>
                    {m.name}
                  </Label>
                </g>
              ))}
            </g>
          )}
          {/* different step limits: up with the first count, under it; it moves down between the walls on 33 */}
          <Label x={SK_MID} y={lerp(206, 300, sk)} size={26} anchor="middle" opacity={s.get(scene.stepLab)}>
            different
          </Label>
          <Label x={SK_MID} y={lerp(236, 332, sk)} size={26} anchor="middle" opacity={s.get(scene.stepLab)}>
            step limits
          </Label>
        </g>
      )}

      {/* act two: the lessons, the loop around the program, their looks */}
      {act2 > 0.01 && (
        <g opacity={act2}>
          <g opacity={lessons}>
            <Label x={CLIPS.x} y={CLIPS.y - 18} size={24} weight={600}>
              ManimBench, 100 lessons
            </Label>
            <Label x={CLIPS_R} y={CLIPS_B + 32} size={20} color={DIM} weight={500} anchor="end" opacity={1 - revTag}>
              Qwen3.5-4B
            </Label>
          </g>
          {/* what the revision reads, in the paper's words: up as the report lands on revise */}
          <Label x={CLIPS_R} y={CLIPS_B + 34} size={22} weight={600} anchor="end" opacity={revTag * gridLab}>
            its revision examples: failure → correction
          </Label>
          <Label x={CLIPS_R + 18} y={CLIPS.y + 20} size={24} color={PASS} weight={600} opacity={clamp(lit31 * 3) * gridLab}>
            rendered
          </Label>
          <Label x={CLIPS_R + 18} y={CLIPS_B - 6} size={24} color={DIM} weight={600} opacity={clamp(lit31 * 3) * gridLab}>
            not rendered
          </Label>
          {ringOp > 0.01 && (
            <g opacity={ringOp}>
              <Ribbon tr={RING_TR} head={clamp(ring)} tail={0} bead={0} flow={spin * 140 + rewrite * 60 + burst * 700} width={14} color={(rewrite > 0.01 && rewrite < 0.99) || bump(burst) > 0.3 ? '#9ff0cc' : PROGRAM} />
              <circle cx={bead[0]} cy={bead[1]} r={16} fill={PROGRAM} opacity={0.2} />
              <circle cx={bead[0]} cy={bead[1]} r={6} fill="#f2fffa" />
              <Label x={STATION(-90)[0]} y={STATION(-90)[1] - 4} size={26} anchor="middle" opacity={stOp(0)}>
                look up
              </Label>
              <Label x={STATION(30)[0] - 6} y={STATION(30)[1] + 18} size={26} opacity={stOp(1)}>
                run
              </Label>
              <Label x={STATION(150)[0] + 6} y={STATION(150)[1] + 18} size={26} anchor="end" opacity={stOp(2)}>
                revise
              </Label>
              {/* the share that rendered, inside the loop: before it, then with it */}
              {n31 > 0.01 && (
                <text x={RING.x} y={RING.y - 4} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={600} fill={INK} opacity={n31}>
                  <tspan>{cut82 > 0.5 ? 'with the loop: ' : 'before the loop: '}</tspan>
                  <tspan x={RING.x} dy={32} fontSize={25} fontWeight={700} fill={PASS}>
                    {cut82 > 0.5 ? '82% rendered' : '31% rendered'}
                  </tspan>
                </text>
              )}
            </g>
          )}
          {/* what the run reported, carried from run to revise */}
          {reportOn > 0.01 && (
            <g opacity={reportOn * act2}>
              <circle cx={reportPt[0]} cy={reportPt[1]} r={15 + 5 * reportLit} fill="#ffffff" opacity={0.16 + 0.14 * reportLit} />
              <circle cx={reportPt[0]} cy={reportPt[1]} r={8} fill="#ffffff" />
              <rect x={reportPt[0] - 124} y={reportPt[1] + 72} width={248} height={34} rx={17} fill="#0d1218" stroke={INK} strokeOpacity={0.55 + 0.45 * reportLit} strokeWidth={1.4} />
              <line x1={reportPt[0]} x2={reportPt[0]} y1={reportPt[1] + 9} y2={reportPt[1] + 72} stroke={INK} strokeOpacity={0.6} strokeWidth={1.4} />
              <Label x={reportPt[0]} y={reportPt[1] + 96} size={20} anchor="middle" weight={600}>
                the render error
              </Label>
            </g>
          )}
          {/* looks, 1 to 5: the 31 that rendered before the loop and the 82 after, each a box with its own scale */}
          {s.get(scene.gauge) > 0.01 && (
            <g opacity={s.get(scene.gauge)}>
              <Label x={LOOKS_X} y={140} size={28} anchor="middle" opacity={0.85 + 0.15 * bump(s.get(scene.looks))}>
                looks, 1 to 5
              </Label>
              {s.get(scene.looks) > 0.01 && (
                <line x1={LOOKS_X - 92} x2={LOOKS_X - 92 + 184 * smooth(s.get(scene.looks))} y1={152} y2={152} stroke={INK} strokeWidth={2.5} />
              )}
              {BOXES.map((b, j) => {
                const ap = smooth(s.get(scene.apart));
                const dx = b.dir * 10 * ap;
                const mk = s.get(j === 0 ? scene.m301 : scene.m300);
                const sc = smooth(s.get(scene.level));
                const enter = smooth(clamp(s.get(scene.gauge) * 1.4 - j * 0.3));
                return (
                  <g key={b.n} transform={`translate(${dx.toFixed(1)},0)`}>
                    {/* the tiles */}
                    {Array.from({ length: b.n }, (_, i) => (
                      <rect
                        key={i}
                        x={b.x + (i % b.cols) * BP}
                        y={b.y + Math.floor(i / b.cols) * BP + 8 * (1 - enter)}
                        width={BT}
                        height={BT}
                        rx={3}
                        fill={PASS}
                        opacity={0.75 * enter}
                      />
                    ))}
                    {/* outlined apart on "groups differ" */}
                    {ap > 0.01 && (
                      <rect x={b.x - 10} y={b.y - 10} width={b.w + 20} height={b.h + 20} rx={10} fill="none" stroke={INK} strokeWidth={2} opacity={0.8 * ap} />
                    )}
                    {/* its scale */}
                    <line x1={b.sx} x2={b.sx} y1={gy(1)} y2={lerp(gy(1), gy(5), sc)} stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
                    {[1, 2, 3, 4, 5].map((v) => (
                      <line key={v} x1={b.sx - 7} x2={b.sx + 7} y1={gy(v)} y2={gy(v)} stroke={INK} strokeOpacity={0.6 * clamp(sc * 5 - (v - 1))} strokeWidth={2} />
                    ))}
                    {j === 1 && (
                      <>
                        <Label x={b.sx + 14} y={gy(5) + 8} size={20} color={DIM} opacity={sc}>
                          5
                        </Label>
                        <Label x={b.sx + 14} y={gy(1) + 8} size={20} color={DIM} opacity={sc}>
                          1
                        </Label>
                      </>
                    )}
                    {/* its mark, and what the mark reads */}
                    {mk > 0.01 && (
                      <g opacity={clamp(mk * 2)}>
                        <line x1={b.sx - 16} x2={b.sx + 16} y1={gy(b.v)} y2={gy(b.v)} stroke={INK} strokeWidth={3} />
                        <circle cx={b.sx} cy={gy(b.v)} r={8 * mk} fill={INK} />
                        <text x={b.lx} y={468} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={500} fill={INK}>
                          <tspan fontWeight={700}>{b.head}</tspan>
                          <tspan x={b.lx} dy={27}>
                            {b.sub}
                          </tspan>
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          )}
        </g>
      )}

      {/* act three: a review of released work; whole setups; one reported run */}
      {pages > 0.01 && act3 > 0.01 && (
        <g opacity={act3}>
          {[0, 1, 2, 3, 4].map((k) => {
            const e = smooth(clamp(pages * 1.4 - k * 0.1));
            const rot = (k - 2) * 6 * e + Math.sin(life * 0.7 + k) * 0.8;
            return (
              <g key={k} transform={`translate(${STACK.x + (k - 2) * 16 * e},${STACK.y + 30 * (1 - e)}) rotate(${rot.toFixed(2)}) scale(1.25)`} opacity={e * (k === 4 ? 1 - clamp(lift * 4) : 1)}>
                <rect x={-95} y={-125} width={190} height={250} rx={6} fill="#dfe6ee" opacity={0.92 - k * 0.08} stroke="#0b0f14" strokeOpacity={0.4} />
                {k >= 3 &&
                  Array.from({ length: 9 }, (_, j) => (
                    <rect key={j} x={-70} y={-96 + j * 22} width={j === 0 ? 90 : 140 - ((j * 37) % 50)} height={j === 0 ? 10 : 6} rx={3} fill="#38414e" opacity={j === 0 ? 0.8 : 0.45} />
                  ))}
              </g>
            );
          })}
          <Label x={STACK.x} y={124} size={30} anchor="middle" opacity={s.get(scene.review)}>
            a review of released work
          </Label>
          {s.get(scene.setups) > 0.01 && (
            <g opacity={s.get(scene.setups)} transform={`translate(0,${20 * (1 - smooth(s.get(scene.setups)))})`}>
              {SW_X.map((cx) => (
                <rect key={cx} x={cx - 62} y={SW_Y(0) - 44} width={124} height={SW_Y(2) - SW_Y(0) + 88} rx={16} fill="#161c24" stroke="#8fb3d9" strokeOpacity={0.35} strokeWidth={1.5} />
              ))}
              {s.get(scene.setupLab) > 0.5 &&
                ['setup A', 'setup B'].map((name, p) => (
                  <Label key={name} x={SW_X[p]} y={SW_Y(0) - 58} size={26} anchor="middle" weight={700}>
                    {name}
                  </Label>
                ))}
              {SW_ROWS.map((name, i) => {
                const d = s.get(scene.differ);
                const diff = SW_A[i] !== SW_B[i];
                const y = SW_Y(i);
                return (
                  <g key={name}>
                    <Label x={SW_MID} y={y + 9} size={24} anchor="middle" weight={600}>
                      {name}
                    </Label>
                    {SW_X.map((cx, p) => {
                      const pos = p === 0 ? SW_A[i] : diff ? lerp(SW_A[i], SW_B[i], smooth(d)) : SW_A[i];
                      return (
                        <g key={cx}>
                          {diff && p === 1 && d > 0.01 && (
                            <Label x={cx + 46} y={y + 7} size={20} weight={600} opacity={smooth(d)}>
                              different
                            </Label>
                          )}
                          <rect x={cx - 34} y={y - 13} width={68} height={26} rx={13} fill={pos > 0.5 ? '#8da2be' : '#2a3340'} stroke="#8fb3d9" strokeOpacity={0.4} />
                          <circle cx={cx - 21 + 42 * pos} cy={y} r={10} fill={INK} />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          )}
        </g>
      )}
      {/* the one reported run: a page lifted out of the stack, which becomes the sheet */}
      {pageOp > 0.01 && (
        <g opacity={pageOp}>
          <rect x={page.x + 6} y={page.y + 12} width={page.w} height={page.h} rx={8} fill="#000" opacity={0.35} />
          <rect x={page.x} y={page.y} width={page.w} height={page.h} rx={8} fill="#2c3744" stroke="#cfe0f2" strokeOpacity={0.6} strokeWidth={1.5} />
          {Array.from({ length: 7 }, (_, j) => (
            <line key={`h${j}`} x1={page.x} x2={page.x + page.w} y1={page.y + ((j + 1) * page.h) / 8} y2={page.y + ((j + 1) * page.h) / 8} stroke="#8fb3d9" strokeOpacity={0.3} />
          ))}
          {Array.from({ length: 9 }, (_, j) => (
            <line key={`v${j}`} x1={page.x + ((j + 1) * page.w) / 10} x2={page.x + ((j + 1) * page.w) / 10} y1={page.y} y2={page.y + page.h} stroke="#8fb3d9" strokeOpacity={0.3} />
          ))}
          <g opacity={1 - me}>
            <path d={`M${page.x + 6},${page.y} L${page.x + 14},${page.y - 32} H${page.x + 210} L${page.x + 218},${page.y} Z`} fill="#2f3a48" stroke="#8fb3d9" strokeOpacity={0.45} />
            <Label x={page.x + 112} y={page.y - 9} size={22} weight={600} anchor="middle">
              SegmentRevenue
            </Label>
          </g>
        </g>
      )}

      {/* the sheet, the stencil from outside, the held-back tests */}
      {sheetIn > 0.01 && (
        <g opacity={smooth(clamp(sheetIn * 2 - 0.6))}>
          <Sheet id={ID} look={look} sheen={sheen} />
          {stencil < 0.999 && <Stencil id={ID} lift={stencil} />}
          {held > 0.01 &&
            HELD.map((c, j) => {
              const u = stag(held, j, HELD.length, 0.4);
              return (
                <g key={c.i} opacity={u} transform={`translate(0,${-14 * (1 - smooth(u))})`}>
                  <rect x={c.x - 3} y={c.y - 3} width={SH.cw + 6} height={SH.rh + 6} rx={4} fill="#000" opacity={0.35} transform="translate(3,5)" />
                  <rect x={c.x - 3} y={c.y - 3} width={SH.cw + 6} height={SH.rh + 6} rx={4} fill="#0c1016" stroke={INK} strokeOpacity={0.6} strokeWidth={1.5} />
                  <path d={`M${c.x + 4},${c.y + SH.rh - 2} L${c.x + 16},${c.y + 2} M${c.x + 16},${c.y + SH.rh - 2} L${c.x + 28},${c.y + 2} M${c.x + 28},${c.y + SH.rh - 2} L${c.x + 37},${c.y + 6}`} stroke={INK} strokeOpacity={0.3} strokeWidth={2} />
                </g>
              );
            })}
          {/* one bracket joins them under the sheet, with one label */}
          {held > 0.01 && (
            <g opacity={smooth(clamp(held * 2 - 0.6))}>
              <path
                d={
                  HELD.map((c) => `M${c.cx},${SH.y0 + SHEET_H + 8}V${HELD_Y}`).join('') +
                  `M${HELD[0].cx},${HELD_Y}H${HELD[HELD.length - 1].cx}M${(HELD[0].cx + HELD[HELD.length - 1].cx) / 2},${HELD_Y}v10`
                }
                fill="none"
                stroke={INK}
                strokeOpacity={0.8}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
              <Label x={(HELD[0].cx + HELD[HELD.length - 1].cx) / 2} y={HELD_Y + 40} size={24} anchor="middle" weight={600}>
                held back from the agent
              </Label>
            </g>
          )}
          {flag > 0.001 &&
            NA_CELLS.map((c) => {
              const u = stag(flag, NA_RANK.get(c.i) ?? 0, 24, 0.3);
              const naPulse = c.i === TAGGED.i ? 0 : bump(clamp(naPulseU * 1.5 - (NA_RANK.get(c.i) ?? 0) / 48));
              return (
                <g key={c.i}>
                  {u > 0.01 && <circle cx={c.cx} cy={c.cy} r={28} fill={FAIL} opacity={0.14 * u + 0.18 * bump(u)} />}
                  <NACell c={c} u={u} solid={u} scale={1 + 0.25 * naPulse} />
                </g>
              );
            })}
          {/* one tag, under the sheet, pointing up at one red cell (the other 23 pulse once) */}
          <PointerTag x={TAG_X} y={TAG_Y} w={TAG_W} text={TAG_TEXT} to={[TAGGED.cx, TAGGED.y + SH.rh - 4]} opacity={notList} />
        </g>
      )}

      {/* the three lamps, large */}
      {LAMP_NAMES.map((name, k) => {
        const qk = qv[k];
        const on = lampOn[k];
        const asking = qk * (1 - on);
        const sub = k === 1 ? '64 of 64' : k === 2 ? '24 failed: N/A in 24 cells' : '';
        return (
          <g key={name}>
            {asking > 0.01 && <circle cx={LAMP_X} cy={LY[k]} r={LR * (1.5 + 0.2 * pulse)} fill={INK} opacity={0.1 * asking} />}
            <Lamp
              id={`${ID}-lamp${k}`}
              opacity={lampsIn}
              s={{ on: Math.max(on, 0.55 * asking), color: on > 0.01 ? lampColor[k] : '#e8edf2', y: LY[k], r: LR, size: 28, text: qk > 0.5 && on < 0.5 ? `${name}?` : name, pulse: k === 1 ? s.get(scene.pulseAsk) : k === 2 ? s.get(scene.pulseLeft) : 0 }}
            />
            {sub && on > 0.01 && (
              <Label x={k === 2 ? LAMP_X - LR : LAMP_X + LR + 18} y={LY[k] + (k === 2 ? 58 : 42)} size={k === 2 ? 22 : 24} weight={700} color={k === 2 ? FAIL_LABEL : '#b6f5d2'} opacity={on}>
                {sub}
              </Label>
            )}
          </g>
        );
      })}

      {/* the stencil's name, beside the sheet: "the checks" only on line 7, where the voice says it; then allowed changes */}
      {s.get(scene.checksLab) > 0.01 && (
        <text x={LAMP_X - LR} y={452} fontFamily={FONT} fontSize={22} fontWeight={500} fill={INK} opacity={s.get(scene.checksLab)}>
          <tspan fontSize={28} fontWeight={700}>
            {'the checks: '}
          </tspan>
          <tspan x={LAMP_X - LR} dy={30}>
            a list the agent didn't write
          </tspan>
        </text>
      )}
      <Label x={LAMP_X - LR} y={462} size={28} weight={600} opacity={stLab}>
        allowed changes
      </Label>
      {/* ran ≠ done, over the sheet */}
      {s.get(scene.last) > 0.01 && (
        <g opacity={s.get(scene.last)} transform={`translate(${SH.x0 + SHEET_W / 2 + 90},${70 - 8 * (1 - s.get(scene.last))})`}>
          <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={48}>
            <tspan fill={PASS}>ran</tspan>
            <tspan fill={INK} dx={12}>
              ≠
            </tspan>
            <tspan fill={FAIL} dx={12}>
              done
            </tspan>
          </text>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;

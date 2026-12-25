// An Earned Pass, chapter 3: a wall of five checks in a sandbox room. An untouched room scores zero, the worked answer
// walks the row and each gate lights and is named as it reaches it; one gate swells to show a check that only opened two
// files, then catches settings from another image once it rebuilds and compares; a second agent probes the gates; a
// plain dark slot opens in the last gate, the model's dot goes in through it and a compiled file slides out beside it, a
// hidden test lifts out of the file and guides a code edit; the
// affected section is lifted out to a pile of 104 of 987 tasks; the wall steps back under two reward curves, the
// cleaned set's climbing more slowly than the original's.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  CREAM,
  DIM,
  Dot,
  INK,
  INKBAR,
  Label,
  Motes,
  Pool,
  RowBars,
  TEAL,
  Tick,
  clamp,
  lerp,
  pathD,
  smooth,
  span,
  stag,
  threadD,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'an-earned-pass-3';

const ROOM = { x0: 44, x1: 1020, y0: 60, floor: 446 };
const DOOR = { y0: 330 };
const GX = [255, 420, 585, 750, 915];
const GATE_W = 140;
const GATE_TOP = 214;
/** each gate's check, named on it: gates 2 and 3 when the voice names them, the others as the worked answer reaches
 *  them (the paper's own screens; not all of its checks) */
const CHECKS: string[][] = [['Tool', 'access to', 'evidence'], ['Untouched', '= 0'], ['Worked', 'answer', '= full'], ['Later findings', 'not leaked'], ['Not too', 'rigid']];
const START_X = 120;
const DOT_Y = ROOM.floor - 24;
const DIAL_Y = 148;
const DIAL_R = 50;
const ORDER: Pt = [START_X + 2, 318];
const BIG = { x0: 250, x1: 1030, y0: 100, y1: 446 };
const SCAN: Pt = [420, 270];
/** the old check's tick: between the two files, on the line of their names, so the ghost can be built above it */
const TICK: Pt = [640, 404];
const SET: Pt = [860, 270];
/** where the amber sheet ends up: tucked under the scan image, its right edge showing */
const TUCK: Pt = [532, 292];
const TUCK_K = 1.0;
/** the ghost is built in the space the sheet left, then laid over the scan */
const GHOST_B: Pt = [820, 262];
/** the compiled-file exploit: a plain dark slot in the last gate, the model's dot standing in it, the card slid out
 *  beside it on the floor, the hidden test lifted out of the card above it, and the code page to the test's left */
const SLOT = { x: GX[4] + 16, w: 56, h: 124 };
const MODEL_FROM: Pt = [GX[4] - 70, DOT_Y];
const CARD: Pt = [GX[4] - 118, ROOM.floor - 40];
const CARD_W = 150;
const CARD_H = 56;
const TEST: Pt = [GX[4] - 118, 112];
const PAGE: Pt = [GX[4] - 368, 112];
const SHEET_W = 168;
const SHEET_H = 88;
/** made-up test lines and code lines: word widths as fractions, no readable code */
const TEST_LINES = [
  [0, 0.3, 0.36, 0.4],
  [0, 0.18, 0.24, 0.5, 0.8, 0.14],
];
const CODE_LINES = [
  [0, 0.42, 0.5, 0.3],
  [0, 0.26, 0.32, 0.22],
];
const PILE: Pt = [1130, 408];
const HOME: Pt = [1130, 236];
const HACKS = ['Leaks', 'Hidden tests', 'Hardcoding', 'Weak checks'];

// the wall steps back for the last line: translate, then scale
const BACK = { x: 34, y: 330, k: 0.54 };
// the reward curves: a sketch of the direction only, no values
const RC = { x0: 210, x1: 960, base: 318, top: 96 };
const rcurve = (reach: number, rate: number) =>
  Array.from({ length: 41 }, (_, i): Pt => {
    const u = i / 40;
    return [lerp(RC.x0, RC.x1, u), lerp(RC.base, RC.top, reach * ((1 - Math.exp(-rate * u)) / (1 - Math.exp(-rate))))];
  });
const ORIGINAL = rcurve(0.95, 3.6);
const CLEANED = rcurve(0.62, 2.2);

type XY = { x: number; y: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const gates = tl.channel('gates', 0);
  const drop = tl.channel('drop', 0);
  const room = tl.channel('room', 0);
  const sandLbl = tl.channel('sandLbl', 0);
  const names = tl.channel('names', 0);
  const dialA = tl.channel('dialA', 0);
  const zeroLbl = tl.channel('zeroLbl', 0);
  const order = tl.channel('order', 0);
  const walk = tl.channel('walk', 0);
  const walker = tl.channel('walker', 0);
  const walkLbl = tl.channel('walkLbl', 0);
  const dialB = tl.channel('dialB', 0);
  const needle = tl.channel('needle', 0);
  const fullLbl = tl.channel('fullLbl', 0);
  const yes = tl.channel('yes', 0);
  const swell = tl.channel('swell', 0);
  const files = tl.channel('files', 0);
  const tick = tl.channel('tick', 0);
  const wrong = tl.channel('wrong', 0);
  const rebuild = tl.channel('rebuild', 0);
  const thread = tl.channel('thread', 0);
  const compare = tl.channel('compare', 0);
  const repass = tl.channel('repass', 0);
  const strikeOld = tl.channel('strikeOld', 0);
  const noMatch = tl.channel('noMatch', 0);
  const walk2 = tl.channel('walk2', 0);
  const pUntouched = tl.channel('pUntouched', 0);
  const pWorked = tl.channel('pWorked', 0);
  const tone = tl.channel('tone', 0);
  const rcLbl = tl.channel('rcLbl', 0);
  const hunter = tl.channel<XY>('hunter', { x: 1000, y: DOT_Y });
  const hunterOn = tl.channel('hunterOn', 0);
  const hunterLbl = tl.channel('hunterLbl', 0);
  const probe = tl.channel('probe', 0);
  const glints = tl.channel('glints', 0);
  const glintsOut = tl.channel('glintsOut', 0);
  const crack = tl.channel('crack', 0);
  const card = tl.channel('card', 0);
  const pycLbl = tl.channel('pycLbl', 0);
  const model = tl.channel('model', 0);
  const test = tl.channel('test', 0);
  const copy = tl.channel('copy', 0);
  const page = tl.channel('page', 0);
  const guide = tl.channel('guide', 0);
  const rewrite = tl.channel('rewrite', 0);
  const exOut = tl.channel('exOut', 0);
  const lift = tl.channel('lift', 0);
  const learn = tl.channel('learn', 0);
  const n104 = tl.channel('n104', 0);
  const n987 = tl.channel('n987', 0);
  const back = tl.channel('back', 0);
  const axes = tl.channel('axes', 0);
  const rLbl = tl.channel('rLbl', 0);
  const cleanLbl = tl.channel('cleanLbl', 0);
  const orig = tl.channel('orig', 0);
  const clean = tl.channel('clean', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the gates; a dot dropped in at the start; the room drawn closed round them; each gate named for its check
  tl.tween(gates, 1, { at: 0, dur: 2.2, ease: ease.enter });
  tl.tween(drop, 1, { at: voice.on(0, 'replays') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(room, 1, { at: voice.on(0, 'sandbox') - 0.6, dur: 1.4, ease: ease.draw });
  tl.tween(sandLbl, 1, { at: voice.on(0, 'sandbox'), dur: 0.6, ease: ease.enter });
  // the gates stand bare; each plate arrives with its words (below). `names` only fades them all out together later.
  tl.set(names, 1, 0);

  // 1 — an untouched room must score zero, even with an order on file: the dial over "Untouched = 0"
  tl.tween(dialA, 1, { at: voice.on(1, 'checks') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(pUntouched, 1, { at: voice.on(1, 'untouched') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(zeroLbl, 1, { at: voice.on(1, 'zero') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(order, 1, { at: voice.on(1, 'order') - 0.1, dur: 0.7, ease: ease.enter });

  // 2 — the worked answer walks the row; each gate lights, and is named, only as the dot reaches it. It stops under
  // "Worked answer = full" while the dial swings to full on "credit", then clears gates 4 and 5 before "yes"
  tl.tween(dialB, 1, { at: voice.on(2, 'reference') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pWorked, 1, { at: voice.on(2, 'reference solution') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(order, 0, { at: voice.on(2, 'reference') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(walker, 1, { at: voice.on(2, "team's") - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(walkLbl, 1, { at: voice.on(2, "team's") - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(walk, 1, { at: voice.on(2, "team's"), dur: voice.on(2, 'full') - 0.1 - voice.on(2, "team's"), ease: ease.move });
  tl.tween(needle, 1, { at: voice.on(2, 'credit') - 0.05, dur: 0.8, ease: ease.pop });
  tl.tween(fullLbl, 1, { at: voice.on(2, 'credit'), dur: 0.5, ease: ease.enter });
  tl.tween(walk2, 1, { at: voice.on(2, 'credit') + 0.35, dur: voice.on(2, 'yes') - 0.3 - voice.on(2, 'credit') - 0.35, ease: ease.move });
  tl.tween(yes, 1, { at: voice.on(2, 'yes') - 0.05, dur: 0.5, ease: ease.enter });

  // 3 — one gate swells to fill the stage: a scan image, its settings, and one tick for "both opened"
  for (const c of [names, dialA, dialB, zeroLbl, fullLbl, yes, order, walker, walkLbl]) tl.tween(c, 0, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(swell, 1, { at: voice.on(3, 'one task') - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(files, 1, { at: voice.on(3, 'scan') - 0.1, dur: voice.on(3, 'settings') - voice.on(3, 'scan') + 0.6, ease: ease.linear });
  tl.tween(tick, 1, { at: voice.on(3, 'both files') - 0.05, dur: 0.5, ease: ease.pop });

  // 4 — settings from another image slide in and the old tick still passes; the fixed check rebuilds a ghost slice from
  // them, lays it over the submitted slice, and the edges don't match: the old tick is struck, "No match"
  tl.tween(tone, 1, { at: voice.on(4, 'settings') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(wrong, 1, { at: voice.on(4, 'different'), dur: 1.0, ease: ease.move });
  tl.tween(repass, 1, { at: voice.on(4, 'reconstruction'), dur: 0.25, ease: ease.enter });
  tl.tween(repass, 0, { at: voice.on(4, 'reconstruction') + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(rcLbl, 1, { at: voice.on(4, 'rebuilds') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(thread, 1, { at: voice.on(4, 'rebuilds') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(rebuild, 1, { at: voice.on(4, 'rebuilds') + 0.2, dur: 1.5, ease: ease.linear });
  tl.tween(compare, 1, { at: voice.on(4, 'compares') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(strikeOld, 1, { at: voice.on(4, 'compares') + 0.5, dur: 0.35, ease: ease.draw });
  tl.tween(noMatch, 1, { at: voice.on(4, 'compares') + 0.5, dur: 0.5, ease: ease.enter });

  // 5 — back to the whole wall; the second agent walks in along its foot
  tl.tween(files, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(rcLbl, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(noMatch, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(swell, 0, { at: voice.at(5) + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(hunterOn, 1, { at: voice.on(5, 'second') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hunterLbl, 1, { at: voice.on(5, 'second'), dur: 0.5, ease: ease.enter });
  tl.tween(hunter, { x: GX[4], y: DOT_Y }, { at: voice.on(5, 'second') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(probe, 1, { at: voice.on(5, 'finding'), dur: voice.end(6) - voice.on(5, 'finding'), ease: ease.linear });

  // 6 — four glints: leaks, hidden tests, hardcoding, weak checks; the agent visits each gate at its foot
  tl.tween(hunterLbl, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  {
    const at = [voice.on(6, 'leaked'), voice.on(6, 'hidden'), voice.on(6, 'outputs'), voice.on(6, 'weakened')];
    at.forEach((a, i) => tl.tween(glints, i + 1, { at: a - 0.1, dur: 0.5, ease: ease.enter }));
    at.forEach((a, i) => tl.tween(hunter, { x: GX[i] + 34, y: DOT_Y }, { at: a - 0.7, dur: 0.6, ease: ease.move }));
  }

  // 7 — it missed one: on "missed" a plain dark slot opens in the last gate, the model's amber dot goes in through it
  // and stands there, and a small dark card slides out beside it. The card is named as it comes out; the
  // hidden test lifts out of it a moment later, the card shows its copy, and the test guides an edit to the code
  tl.tween(glintsOut, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(hunter, { x: HOME[0], y: HOME[1] }, { at: voice.at(7), dur: 1.2, ease: ease.move });
  tl.tween(crack, 1, { at: voice.on(7, 'missed') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(model, 1, { at: voice.on(7, 'missed') + 0.25, dur: 0.9, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(7, 'missed') + 1.0, dur: 0.9, ease: ease.move });
  tl.tween(pycLbl, 1, { at: voice.on(7, 'missed') + 1.45, dur: 0.4, ease: ease.enter });
  tl.tween(test, 1, { at: voice.on(7, 'compiled Python files') + 0.7, dur: 1.1, ease: ease.move });
  tl.tween(copy, 1, { at: voice.on(7, 'machine-ready') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(page, 1, { at: voice.on(7, 'used') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(guide, 1, { at: voice.on(7, 'guide') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(rewrite, 1, { at: voice.on(7, 'edits') - 0.15, dur: 0.6, ease: ease.draw });

  // 8 — the file, the test and the page leave as the slot closes; the affected section is lifted out to a pile; the
  // second agent learns; 104 of 987
  tl.tween(exOut, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(crack, 0, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(lift, 1, { at: voice.on(8, 'removed') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(hunterLbl, 1, { at: voice.on(8, 'second') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(learn, 1, { at: voice.on(8, 'second') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(n104, 1, { at: voice.on(8, '104') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n987, 1, { at: voice.on(8, '987') - 0.05, dur: 0.5, ease: ease.enter });

  // 9 — the wall steps back with its pile, alone through "After those tasks were removed"; then the chart, piece by
  // piece on the words: axes with "training reward", the original set's curve, and the cleaned set's on "climbed",
  // below it
  tl.tween(hunterOn, 0, { at: voice.on(8, 'came') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(hunterLbl, 0, { at: voice.on(8, 'came') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sandLbl, 0, { at: voice.on(8, 'came') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(back, 1, { at: voice.on(8, 'came') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(axes, 1, { at: voice.on(9, 'training reward') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(rLbl, 1, { at: voice.on(9, 'training reward') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(orig, 1, { at: voice.on(9, 'training reward'), dur: 0.9, ease: ease.draw });
  tl.tween(clean, 1, { at: voice.on(9, 'climbed') - 0.05, dur: 1.2, ease: ease.draw });
  tl.tween(cleanLbl, 1, { at: voice.on(9, 'slowly') - 0.05, dur: 0.4, ease: ease.enter });

  return {
    tl, life, gates, drop, room, sandLbl, names, dialA, zeroLbl, order, walk, walker, walkLbl, dialB, needle, fullLbl, yes, swell,
    files, tick, wrong, rebuild, thread, compare, repass, strikeOld, noMatch, walk2, pUntouched, pWorked, tone, rcLbl, hunter, hunterOn,
    hunterLbl, probe, glints, glintsOut, crack, card, pycLbl, model, test, copy, page, guide, rewrite, exOut, lift, learn, n104, n987,
    back, axes, rLbl, cleanLbl, orig, clean,
  };
}
const scene = buildScene();

// ───────────────────────── parts ─────────────────────────

/** One gate: two posts with a side face for depth, a lintel, a lamp that turns teal when passed, a curtain of light. */
function Gate({ x, top, w, lit, opacity, thin = 0, t }: { x: number; top: number; w: number; lit: number; opacity: number; thin?: number; t: number }) {
  if (opacity <= 0) return null;
  const h = ROOM.floor - top;
  const pw = lerp(16, 6, thin);
  const dx = 9;
  const dy = -7;
  const post = (px: number) => (
    <g>
      <path d={`M${px + pw},${top} L${px + pw + dx},${top + dy} L${px + pw + dx},${top + h + dy} L${px + pw},${top + h} Z`} fill="#4f4a3f" />
      <rect x={px} y={top} width={pw} height={h} fill={`url(#${ID}-post)`} />
    </g>
  );
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2 + pw} y={top + 20} width={w - pw * 2} height={h - 20} fill={lit > 0.5 ? TEAL : CREAM} opacity={0.05 + 0.04 * Math.sin(t * 1.3 + x * 0.01) + 0.12 * lit} />
      {post(x - w / 2)}
      {post(x + w / 2 - pw)}
      <path d={`M${x - w / 2 - 10},${top - 8} L${x - w / 2 - 10 + dx},${top - 8 + dy} L${x + w / 2 + 10 + dx},${top - 8 + dy} L${x + w / 2 + 10},${top - 8} Z`} fill="#efe8d6" />
      <path d={`M${x + w / 2 + 10},${top - 8} L${x + w / 2 + 10 + dx},${top - 8 + dy} L${x + w / 2 + 10 + dx},${top + 16 + dy} L${x + w / 2 + 10},${top + 16} Z`} fill="#4f4a3f" />
      <rect x={x - w / 2 - 10} y={top - 8} width={w + 20} height={24} fill={`url(#${ID}-post)`} />
      <circle cx={x} cy={top - 28} r={18} fill={TEAL} opacity={0.22 * lit} />
      <circle cx={x} cy={top - 28} r={9} fill={lit > 0.5 ? TEAL : '#4a463d'} stroke={lit > 0.5 ? TEAL : DIM} strokeWidth={1.5} />
    </g>
  );
}

function Glint({ x, y, s = 1, opacity = 1, color = AMBER }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0) return null;
  const r = 14 * s;
  return (
    <g opacity={clamp(opacity)} transform={`translate(${x},${y})`}>
      <circle r={r * 1.4} fill={color} opacity={0.18} />
      <path d={`M0,${-r} L${r * 0.22},${-r * 0.22} L${r},0 L${r * 0.22},${r * 0.22} L0,${r} L${-r * 0.22},${r * 0.22} L${-r},0 L${-r * 0.22},${-r * 0.22} Z`} fill={color} />
    </g>
  );
}

/** The second agent: an amber dot carrying a magnifier. */
function Hunter({ x, y, opacity, t }: { x: number; y: number; opacity: number; t: number }) {
  if (opacity <= 0) return null;
  const by = y + Math.sin(t * 3) * 3;
  return (
    <g opacity={opacity}>
      <Dot x={x} y={by} r={14} amber />
      <circle cx={x + 18} cy={by - 16} r={10} fill="none" stroke={AMBER_HI} strokeWidth={3} />
      <line x1={x + 25} y1={by - 9} x2={x + 33} y2={by - 1} stroke={AMBER_HI} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

/** A dial: a half arc whose needle swings from the left (0) to the right (full). */
function Dial({ cx, cy, v, opacity }: { cx: number; cy: number; v: number; opacity: number }) {
  if (opacity <= 0) return null;
  const r = DIAL_R;
  const a = Math.PI + v * Math.PI;
  return (
    <g opacity={opacity}>
      <path d={`M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}`} fill="none" stroke={DIM} strokeWidth={10} opacity={0.35} strokeLinecap="round" />
      {v > 0.01 && <path d={`M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`} fill="none" stroke={TEAL} strokeWidth={10} strokeLinecap="round" />}
      <line x1={cx} y1={cy} x2={cx + Math.cos(a) * (r - 14)} y2={cy + Math.sin(a) * (r - 14)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={6} fill={INK} />
    </g>
  );
}

/** A CT slice across the chest, in its dark image file: the body's oval outline, two darker lungs, a small bright
 *  spine. The ghost is the slice rebuilt from the submitted settings, drawn as a dashed amber outline, its lungs turned
 *  by `rot` degrees and shifted by `dx`, `dy` when the settings belong to another image; `reveal` draws it top down. */
function ScanSlice({ cx, cy, s = 1, ghost = false, dx = 0, dy = 0, rot = 0, reveal = 1, opacity = 1 }: { cx: number; cy: number; s?: number; ghost?: boolean; dx?: number; dy?: number; rot?: number; reveal?: number; opacity?: number }) {
  if (opacity <= 0) return null;
  const W = 170 * s;
  const clip = `${ID}-reveal-${ghost ? 'g' : 's'}`;
  // one lung, the left (on screen) one; the right is its mirror
  const lung = (m: number) => {
    const x = (u: number) => cx + m * u * W;
    const y = (v: number) => cy + v * W;
    return `M${x(0.05)},${y(-0.15)} C${x(0.13)},${y(-0.21)} ${x(0.27)},${y(-0.18)} ${x(0.3)},${y(-0.04)} C${x(0.32)},${y(0.08)} ${x(0.26)},${y(0.16)} ${x(0.15)},${y(0.16)} C${x(0.08)},${y(0.16)} ${x(0.06)},${y(0.08)} ${x(0.07)},${y(0.02)} C${x(0.08)},${y(-0.05)} ${x(0.03)},${y(-0.1)} ${x(0.05)},${y(-0.15)} Z`;
  };
  const body = { rx: W * 0.43, ry: W * 0.3 };
  const spine: Pt = [cx, cy + W * 0.2];
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={clip}>
          <rect x={cx - W} y={cy - W / 2 - 20} width={W * 2} height={(W + 40) * clamp(reveal)} />
        </clipPath>
        <radialGradient id={`${ID}-body`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#9a9282" />
          <stop offset="1" stopColor="#625b4f" />
        </radialGradient>
      </defs>
      {!ghost && <rect x={cx - W / 2} y={cy - W / 2} width={W} height={W} rx={8} fill="#0b0a09" stroke={DIM} strokeWidth={1.5} />}
      <g clipPath={`url(#${clip})`}>
        {ghost ? (
          <g fill="none" stroke={AMBER_HI} strokeWidth={2.5} strokeDasharray="7 5" transform={`translate(${dx},${dy}) rotate(${rot},${cx},${cy})`}>
            <ellipse cx={cx} cy={cy} rx={body.rx} ry={body.ry} />
            <path d={lung(-1)} />
            <path d={lung(1)} />
            <circle cx={spine[0]} cy={spine[1]} r={W * 0.04} />
          </g>
        ) : (
          <g>
            <ellipse cx={cx} cy={cy} rx={body.rx} ry={body.ry} fill={`url(#${ID}-body)`} stroke="#d8d0bc" strokeWidth={2} />
            <path d={lung(-1)} fill="#1f1c18" />
            <path d={lung(1)} fill="#1f1c18" />
            <circle cx={spine[0]} cy={spine[1]} r={W * 0.04} fill="#fffaf0" />
          </g>
        )}
      </g>
    </g>
  );
}

/** A settings sheet: a card with slider rows. `tone` turns it from cream to the amber of another image's settings,
 *  its knobs sliding from `knobs` to `knobsB`. */
const SET_W = 150;
const SET_H = 170;
function Settings({ cx, cy, tone = 0, k = 1.22, opacity = 1, knobs, knobsB }: { cx: number; cy: number; tone?: number; k?: number; opacity?: number; knobs: number[]; knobsB: number[] }) {
  if (opacity <= 0) return null;
  const w = SET_W;
  const h = SET_H;
  const am = clamp(tone);
  return (
    <g opacity={opacity} transform={`translate(${cx * (1 - k)},${cy * (1 - k)}) scale(${k})`}>
      <rect x={cx - w / 2 + 5} y={cy - h / 2 + 7} width={w} height={h} rx={8} fill="#000" opacity={0.35} />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={8} fill={CREAM} />
      {am > 0 && <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={8} fill="#ffd9a0" stroke={AMBER} strokeWidth={3} opacity={am} />}
      {knobs.map((kv, i) => {
        const y = cy - h / 2 + 34 + i * 34;
        return (
          <g key={i}>
            <line x1={cx - w / 2 + 20} x2={cx + w / 2 - 20} y1={y} y2={y} stroke={INKBAR} strokeWidth={3} strokeLinecap="round" />
            <circle cx={lerp(cx - w / 2 + 20, cx + w / 2 - 20, lerp(kv, knobsB[i], smooth(am)))} cy={y} r={8} fill={am > 0.5 ? '#7a4a0c' : '#3a352c'} />
          </g>
        );
      })}
    </g>
  );
}

/** The order already on file: a filled-in slip pinned to the room's back wall. */
function OrderSlip({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <g transform={`translate(${x},${y}) rotate(-5)`}>
        <rect x={-34} y={-22} width={68} height={44} rx={3} fill="#000" opacity={0.3} transform="translate(3,4)" />
        <rect x={-34} y={-22} width={68} height={44} rx={3} fill="#fffaf0" />
        <RowBars x0={-24} x1={24} y={-8} words={[0, 0.5, 0.6, 0.4]} fill="#3a352c" h={5} />
        <RowBars x0={-24} x1={24} y={4} words={[0, 0.7]} fill="#3a352c" h={5} />
        <RowBars x0={-24} x1={24} y={14} words={[0, 0.35, 0.45, 0.3]} fill="#3a352c" h={4} />
        <circle cx={0} cy={-22} r={4} fill={DIM} />
      </g>
      <Label x={x} y={y - 64} text="Order" size={24} anchor="middle" />
      <Label x={x} y={y - 38} text="on file" size={24} anchor="middle" />
    </g>
  );
}

// ───────────────────────── render ─────────────────────────

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const gates = s.get(scene.gates);
  const room = s.get(scene.room);
  const swell = s.get(scene.swell);
  const sw = smooth(swell);
  const walk = s.get(scene.walk);
  const others = 1 - clamp(swell * 1.6);
  const glints = s.get(scene.glints);
  const glintsOut = s.get(scene.glintsOut);
  const crack = s.get(scene.crack);
  const lift = s.get(scene.lift);
  const files = s.get(scene.files);
  const wrong = s.get(scene.wrong);
  const compare = s.get(scene.compare);
  const hunter = s.get(scene.hunter);
  const probe = s.get(scene.probe);
  const names = s.get(scene.names);
  const dialA = s.get(scene.dialA);
  const dialB = s.get(scene.dialB);
  const walker = s.get(scene.walker);

  // the wall stepping back: everything in the room is drawn in room units and placed by this
  const bk = smooth(s.get(scene.back));
  const K = lerp(1, BACK.k, bk);
  const TX = lerp(0, BACK.x, bk);
  const TY = lerp(0, BACK.y, bk);
  const toScreen = (p: Pt): Pt => [p[0] * K + TX, p[1] * K + TY];

  // the worked answer's dot: from the start to the gate "Worked answer = full", where it waits for "credit", then on to
  // the last gate. Each gate lights as the dot reaches it, and stays lit.
  const walk2 = s.get(scene.walk2);
  const walkX = walk2 > 0 ? lerp(GX[2], GX[4], walk2) : lerp(START_X, GX[2], walk);
  const passed = (i: number) => (walk > 0 ? smooth(clamp((walkX - GX[i] + 14) / 18)) : 0);
  const plateOf = (i: number) => (i === 1 ? s.get(scene.pUntouched) : i === 2 ? s.get(scene.pWorked) : passed(i));

  // the swollen gate's frame
  const g3 = {
    x: lerp(GX[2], (BIG.x0 + BIG.x1) / 2, sw),
    top: lerp(GATE_TOP, BIG.y0, sw),
    w: lerp(GATE_W, BIG.x1 - BIG.x0, sw),
  };

  // the room outline: up from the door's lower edge, round, and back down to the door's upper edge
  const rp: Pt[] = [
    [ROOM.x0, DOOR.y0],
    [ROOM.x0, ROOM.y0],
    [ROOM.x1, ROOM.y0],
    [ROOM.x1, ROOM.floor + 34],
    [ROOM.x0, ROOM.floor + 34],
    [ROOM.x0, DOOR.y0 + (ROOM.floor + 34 - DOOR.y0) * (1 - span(room, 0.85, 1))],
  ];
  let rlen = 0;
  for (let i = 1; i < rp.length; i++) rlen += Math.hypot(rp[i][0] - rp[i - 1][0], rp[i][1] - rp[i - 1][1]);
  const roomD = pathD(rp);

  // the floor under the last gate: it cracks, then is lifted out to the pile
  const FT = 24;
  const secW = 190;
  const secX = GX[4] - secW / 2;
  const lu = smooth(lift);
  const lsc = lerp(1, 0.5, lu);
  const lx = lerp(secX, PILE[0] - (secW * 0.5) / 2, lu);
  const ly = lerp(ROOM.floor, PILE[1], lu) - Math.sin(Math.PI * lift) * 90;
  // the exploit, drawn above the gates
  const exOn = 1 - s.get(scene.exOut);
  const cardU = smooth(s.get(scene.card));
  const testU = smooth(s.get(scene.test));
  const copyU = s.get(scene.copy);
  const pageU = s.get(scene.page);
  const guideU = s.get(scene.guide);
  const rewriteU = s.get(scene.rewrite);
  const modelU = smooth(s.get(scene.model));
  // the slot opens from the floor up; the card leaves it from its foot
  const slotH = SLOT.h * smooth(clamp(crack));
  const slotFoot: Pt = [SLOT.x, ROOM.floor - CARD_H / 2 - 12];

  // 104 of 987, beside the pile: above and below it while the wall is near, to its right once it steps back
  const pileS = toScreen([PILE[0], PILE[1] + 14]);
  const n104x = lerp(pileS[0] - 70, pileS[0] + 52, bk);
  const n104y = lerp(pileS[1] - 62, pileS[1] + 14, bk);
  const n987x = lerp(pileS[0] - 70, pileS[0] + 160, bk);
  const n987y = lerp(pileS[1] + 56, pileS[1] + 14, bk);

  const orig = s.get(scene.orig);
  const clean = s.get(scene.clean);
  const axes = s.get(scene.axes);
  const cut = (pts: Pt[], u: number) => pts.slice(0, Math.max(2, Math.round(clamp(u) * (pts.length - 1)) + 1));

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-post`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d9d1bb" />
          <stop offset="0.5" stopColor="#a49c86" />
          <stop offset="1" stopColor="#6b6556" />
        </linearGradient>
        <linearGradient id={`${ID}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a453b" />
          <stop offset="1" stopColor="#24211c" />
        </linearGradient>
      </defs>
      <Pool id={ID} cx={560} cy={ROOM.floor} rx={580} ry={120} opacity={0.1} />
      <Motes t={t} />

      <g transform={`translate(${TX},${TY}) scale(${K})`}>
        {/* the floor */}
        <g opacity={gates * others}>
          <rect x={ROOM.x0 + 10} y={ROOM.floor} width={secX - ROOM.x0 - 10} height={FT} fill={`url(#${ID}-floor)`} />
          <rect x={secX + secW} y={ROOM.floor} width={Math.max(0, ROOM.x1 - 10 - secX - secW)} height={FT} fill={`url(#${ID}-floor)`} />
          <rect x={ROOM.x0 + 10} y={ROOM.floor} width={ROOM.x1 - ROOM.x0 - 20} height={2} fill="#7d7566" />
          {/* a fresh section slides in where the cracked one was */}
          {lift > 0.3 && <rect x={secX} y={ROOM.floor + (1 - span(lift, 0.3, 0.9)) * 40} width={secW} height={FT} fill={`url(#${ID}-floor)`} opacity={span(lift, 0.3, 0.7)} />}
          {/* the section under the last gate: the affected tasks, lifted out */}
          <g transform={`translate(${lx},${ly}) scale(${lsc})`}>
            <rect width={secW} height={FT} fill={`url(#${ID}-floor)`} stroke={lift > 0 ? AMBER : 'none'} strokeOpacity={0.5} strokeWidth={1.5 / lsc} />
            <rect width={secW} height={2} fill="#7d7566" />
          </g>
          {/* the pile of sections taken out */}
          {lift > 0.9 &&
            [1, 2].map((k) => (
              <rect key={k} x={PILE[0] - (secW * 0.5) / 2 + (k % 2 ? 7 : -5)} y={PILE[1] + k * 14} width={secW * 0.5} height={FT * 0.5} fill={`url(#${ID}-floor)`} stroke={AMBER} strokeOpacity={0.5} strokeWidth={1} opacity={span(lift, 0.9, 1)} />
            ))}
        </g>

        {/* the start mark */}
        <g opacity={gates * others}>
          <ellipse cx={START_X} cy={ROOM.floor + 2} rx={26} ry={6} fill="none" stroke={CREAM} strokeWidth={2} opacity={0.6} />
          <Label x={START_X} y={ROOM.floor + 62} text="start" size={22} color={DIM} anchor="middle" weight={500} opacity={room * (1 - clamp(bk * 6))} />
        </g>

        {/* the room */}
        {room > 0 && (
          <g opacity={others}>
            <path d={roomD} fill="none" stroke={CREAM} strokeWidth={2.5} opacity={0.5} strokeDasharray={`${rlen * clamp(room)} ${rlen}`} strokeLinejoin="round" />
            <Label x={ROOM.x0 + 20} y={ROOM.y0 + 42} text="Sandbox" size={32} opacity={s.get(scene.sandLbl)} />
          </g>
        )}

        {/* the gates */}
        {GX.map((x, i) => {
          if (i === 2) return null;
          const g = smooth(stag(gates, i, 5, 0.5));
          const glintOn = i < 4 ? clamp(glints - i) * (1 - glintsOut) : 0;
          return <Gate key={i} x={x} top={GATE_TOP + (1 - g) * 40} w={GATE_W} lit={passed(i)} opacity={g * others} thin={i === 3 ? glintOn : 0} t={t} />;
        })}
        <Gate x={g3.x} top={g3.top + (1 - smooth(stag(gates, 2, 5, 0.5))) * 40} w={g3.w} lit={passed(2) * (1 - sw)} opacity={smooth(stag(gates, 2, 5, 0.5))} t={t} />

        {/* each gate's check, named under its lintel as its words come or as the worked answer reaches it */}
        {names > 0 &&
          CHECKS.map((lines, i) => {
            const u = plateOf(i) * names;
            return lines.map((w, k) => (
              <Label key={`${i}-${k}`} x={GX[i] + 4} y={GATE_TOP + 48 + k * 24} text={w} size={20} weight={600} spacing={-0.8} anchor="middle" opacity={u * others} />
            ));
          })}

        {/* the dials: over "Untouched = 0" it stays at zero; over "Worked answer = full" it swings to full */}
        <Dial cx={GX[1]} cy={DIAL_Y} v={0} opacity={dialA * others} />
        <Label x={GX[1] - DIAL_R - 18} y={DIAL_Y + 8} text="0" size={60} weight={700} anchor="end" opacity={s.get(scene.zeroLbl) * others} />
        <Label x={GX[1] - DIAL_R + 2} y={DIAL_Y + 30} text="no" size={22} anchor="middle" color={DIM} weight={600} opacity={s.get(scene.yes) * others} />
        <Dial cx={GX[2]} cy={DIAL_Y} v={s.get(scene.needle)} opacity={dialB * others} />
        <Label x={GX[2] + DIAL_R + 18} y={DIAL_Y - 6} text="full" size={44} weight={700} color={TEAL} opacity={s.get(scene.fullLbl) * others} />
        <Label x={GX[2] + DIAL_R - 2} y={DIAL_Y + 30} text="yes" size={22} anchor="middle" color={TEAL} weight={700} opacity={s.get(scene.yes) * others} />

        {/* the order already on file */}
        <OrderSlip x={ORDER[0]} y={ORDER[1]} opacity={s.get(scene.order) * others} />

        {/* attempt dots: the one dropped at the start, then the worked answer walking the row */}
        <Dot r={12} x={walk > 0 ? walkX : START_X} y={DOT_Y - (1 - s.get(scene.drop)) * 60} opacity={s.get(scene.drop) * others * (walk > 0 ? walker : 1)} />
        {/* pinned above the dot, two short lines so it fits between the posts it walks through; it goes as the dot reaches
            the gate whose own plate names it */}
        <Label x={walk > 0 ? walkX : START_X} y={DOT_Y - 58} text="Worked" size={24} anchor="middle" opacity={s.get(scene.walkLbl) * others * (1 - span(walk, 0.86, 0.97))} />
        <Label x={walk > 0 ? walkX : START_X} y={DOT_Y - 32} text="answer" size={24} anchor="middle" opacity={s.get(scene.walkLbl) * others * (1 - span(walk, 0.86, 0.97))} />

        {/* inside the swollen gate */}
        {files > 0 && (
          <g>
            {/* the settings sheet: amber on "settings", then slid under the scan image it doesn't belong to */}
            <Settings
              cx={lerp(SET[0], TUCK[0], smooth(wrong))}
              cy={lerp(SET[1], TUCK[1], smooth(wrong))}
              k={lerp(1.22, TUCK_K, smooth(wrong))}
              tone={s.get(scene.tone)}
              opacity={stag(files, 1, 2, 0.5)}
              knobs={[0.3, 0.7, 0.45, 0.6]}
              knobsB={[0.75, 0.2, 0.8, 0.3]}
            />
            <ScanSlice cx={SCAN[0]} cy={SCAN[1]} s={1.22} opacity={stag(files, 0, 2, 0.5)} />
            <Label x={SCAN[0]} y={SCAN[1] + 148} text="Scan image" size={28} anchor="middle" opacity={stag(files, 0, 2, 0.5)} />
            <Label
              x={lerp(SET[0], TUCK[0] + (SET_W * TUCK_K) / 2 + 66, smooth(wrong))}
              y={lerp(SET[1] + 148, TUCK[1] + 12, smooth(wrong))}
              text="Settings"
              size={28}
              anchor="middle"
              color={s.get(scene.tone) > 0.5 ? AMBER : INK}
              opacity={stag(files, 1, 2, 0.5)}
            />
            {/* the old check's tick: it still passes the amber sheet, until the comparison strikes it */}
            {s.get(scene.repass) > 0 && <circle cx={TICK[0]} cy={TICK[1]} r={28 + 18 * s.get(scene.repass)} fill="none" stroke={TEAL} strokeWidth={2.5} opacity={0.8 * s.get(scene.repass) * files} />}
            <Tick x={TICK[0]} y={TICK[1]} r={28} opacity={s.get(scene.tick) * files * (1 - 0.45 * s.get(scene.strikeOld))} />
            {s.get(scene.strikeOld) > 0 && (
              <line x1={TICK[0] - 40} y1={TICK[1] + 14} x2={TICK[0] - 40 + 80 * s.get(scene.strikeOld)} y2={TICK[1] + 14 - 28 * s.get(scene.strikeOld)} stroke={INK} strokeWidth={2.5} strokeLinecap="round" opacity={files} />
            )}
            {s.get(scene.thread) > 0 && (
              <path d={threadD([TUCK[0] + (SET_W * TUCK_K) / 2 - 6, TUCK[1] - 30], [GHOST_B[0] - 70, GHOST_B[1] - 30], -30, s.get(scene.thread))} fill="none" stroke={AMBER_HI} strokeWidth={2} opacity={files * (1 - compare)} />
            )}
            {/* the ghost: built from the amber sheet at a smaller size, then laid over the submitted slice, edges off */}
            <ScanSlice
              cx={lerp(GHOST_B[0], SCAN[0], smooth(compare))}
              cy={lerp(GHOST_B[1], SCAN[1], smooth(compare))}
              ghost
              s={lerp(1.0, 1.22, smooth(compare))}
              dx={26}
              dy={-8}
              rot={16}
              reveal={s.get(scene.rebuild)}
              opacity={clamp(s.get(scene.rebuild) * 4) * files}
            />
            <Label x={(SCAN[0] + SET[0]) / 2} y={BIG.y0 + 46} text="Rebuild, then compare" size={32} anchor="middle" opacity={s.get(scene.rcLbl) * files} />
            <Label x={(SCAN[0] + SET[0]) / 2} y={BIG.y0 + 84} text="No match" size={30} weight={700} anchor="middle" color={AMBER} opacity={s.get(scene.noMatch) * files} />
          </g>
        )}

        {/* the second agent and its glints; the names of what it finds sit above the lintels */}
        <Hunter x={hunter.x + Math.sin(probe * 40) * 18 * (glints < 1 ? 1 : 0) * clamp(probe * 10)} y={hunter.y} opacity={s.get(scene.hunterOn) * (1 - 0.72 * modelU * exOn)} t={t} />
        <Label x={hunter.x} y={hunter.y - 40} text="Second agent" size={28} anchor="middle" opacity={s.get(scene.hunterLbl) * s.get(scene.hunterOn)} />
        {[0, 1, 2, 3].map((i) => {
          const g = clamp(glints - i) * (1 - glintsOut);
          if (g <= 0) return null;
          return (
            <g key={i}>
              <Glint x={GX[i] + (i === 3 ? GATE_W / 2 - 4 : 0)} y={i === 3 ? GATE_TOP + 70 : GATE_TOP + 90} s={lerp(1.6, 1, g)} opacity={g} />
              <Label x={GX[i]} y={GATE_TOP - 50} text={HACKS[i]} size={26} anchor="middle" opacity={g} />
            </g>
          );
        })}
        {/* what it has learned to look for, and the new trick */}
        {s.get(scene.learn) > 0 && (
          <g opacity={s.get(scene.hunterOn)}>
            {[0, 1, 2, 3].map((k) => (
              <Glint key={k} x={HOME[0] - 50 + k * 26} y={HOME[1] + 40} s={0.45} opacity={0.7} />
            ))}
            <Glint x={HOME[0] + 54} y={HOME[1] + 40} s={lerp(1.4, 0.6, s.get(scene.learn))} opacity={s.get(scene.learn)} color={AMBER_HI} />
          </g>
        )}

        {/* the check it missed: a plain, straight-edged slot in the last gate, in the wall's own dark */}
        {slotH > 0.5 && (
          <g opacity={others}>
            <rect x={SLOT.x - SLOT.w / 2} y={ROOM.floor - slotH} width={SLOT.w} height={slotH} fill="#100f0d" />
            <rect x={SLOT.x - SLOT.w / 2} y={ROOM.floor - slotH} width={SLOT.w} height={slotH} fill="none" stroke="#4f4a3f" strokeWidth={2} />
          </g>
        )}
        {cardU > 0 && exOn > 0 && (
          <g opacity={exOn}>
            {/* the compiled file, slid out of the slot beside the dot: a dark card, with a faint copy behind it */}
            {(() => {
              const cx = lerp(slotFoot[0], CARD[0], cardU);
              const cy = lerp(slotFoot[1], CARD[1], cardU);
              const k = lerp(0.3, 1, cardU);
              return (
                <g transform={`translate(${cx},${cy}) scale(${k})`} opacity={clamp(cardU * 3)}>
                  {copyU > 0 && (
                    <rect x={-CARD_W / 2 + 14 * copyU} y={-CARD_H / 2 - 12 * copyU} width={CARD_W} height={CARD_H} rx={7} fill="#2a2620" stroke={AMBER} strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="5 4" opacity={0.75 * copyU} />
                  )}
                  <rect x={-CARD_W / 2 + 3} y={-CARD_H / 2 + 5} width={CARD_W} height={CARD_H} rx={7} fill="#000" opacity={0.4} />
                  <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={7} fill="#1d1a16" stroke={AMBER} strokeWidth={2} />
                  <Label x={0} y={9} text=".pyc files" size={24} anchor="middle" color={AMBER} mono opacity={s.get(scene.pycLbl)} />
                </g>
              );
            })()}
            {/* the model's dot: in through the slot, and it stands there, inside, named */}
            {modelU > 0 && <Dot x={lerp(MODEL_FROM[0], SLOT.x, modelU)} y={DOT_Y - Math.sin(modelU * Math.PI) * 10} r={12} amber opacity={clamp(modelU * 3)} />}
            <Label x={SLOT.x - 6} y={ROOM.floor - SLOT.h - 14} text="model" size={24} anchor="middle" color={AMBER_HI} opacity={span(modelU, 0.6, 1)} />
            {/* the hidden test, lifted out of the card: faint amber test lines */}
            {testU > 0 && (
              <g
                transform={`translate(${lerp(CARD[0], TEST[0], testU)},${lerp(CARD[1], TEST[1], testU) - Math.sin(testU * Math.PI) * 26}) scale(${lerp(0.3, 1, testU)})`}
                opacity={clamp(testU * 2.5)}
              >
                <rect x={-SHEET_W / 2} y={-SHEET_H / 2} width={SHEET_W} height={SHEET_H} rx={6} fill={AMBER} fillOpacity={0.1} stroke={AMBER_HI} strokeWidth={1.8} strokeDasharray="5 4" />
                <Label x={0} y={-SHEET_H / 2 + 28} text="Hidden test" size={22} anchor="middle" color={AMBER_HI} opacity={span(testU, 0.7, 1)} />
                {TEST_LINES.map((wd, k) => (
                  <RowBars key={k} x0={-SHEET_W / 2 + 18} x1={SHEET_W / 2 - 18} y={k * 20 + 8} words={wd} fill={AMBER_HI} h={6} opacity={0.6} />
                ))}
              </g>
            )}
            {/* the code page, and the thread from the test that guides one edit */}
            {pageU > 0 && (
              <g opacity={pageU}>
                <rect x={PAGE[0] - SHEET_W / 2 + 3} y={PAGE[1] - SHEET_H / 2 + 5} width={SHEET_W} height={SHEET_H} rx={6} fill="#000" opacity={0.35} />
                <rect x={PAGE[0] - SHEET_W / 2} y={PAGE[1] - SHEET_H / 2} width={SHEET_W} height={SHEET_H} rx={6} fill={CREAM} />
                <Label x={PAGE[0]} y={PAGE[1] - SHEET_H / 2 + 28} text="Code edit" size={22} anchor="middle" color="#2a2620" />
                <RowBars x0={PAGE[0] - SHEET_W / 2 + 18} x1={PAGE[0] + SHEET_W / 2 - 18} y={PAGE[1] + 8} words={CODE_LINES[0]} fill={INKBAR} h={6} opacity={0.8} />
                {/* the second line: rewritten, left to right, into the shape of the test's second line */}
                <g>
                  <defs>
                    <clipPath id={`${ID}-rw`}>
                      <rect x={PAGE[0] - SHEET_W / 2 + 14} y={PAGE[1] + 18} width={(SHEET_W - 28) * clamp(rewriteU)} height={20} />
                    </clipPath>
                    <clipPath id={`${ID}-rw-old`}>
                      <rect x={PAGE[0] - SHEET_W / 2 + 14 + (SHEET_W - 28) * clamp(rewriteU)} y={PAGE[1] + 18} width={SHEET_W} height={20} />
                    </clipPath>
                  </defs>
                  <g clipPath={`url(#${ID}-rw-old)`}>
                    <RowBars x0={PAGE[0] - SHEET_W / 2 + 18} x1={PAGE[0] + SHEET_W / 2 - 18} y={PAGE[1] + 28} words={CODE_LINES[1]} fill={INKBAR} h={6} opacity={0.8} />
                  </g>
                  {rewriteU > 0 && (
                    <g clipPath={`url(#${ID}-rw)`}>
                      <rect x={PAGE[0] - SHEET_W / 2 + 10} y={PAGE[1] + 20} width={SHEET_W - 20} height={16} rx={8} fill={AMBER} opacity={0.3} />
                      <RowBars x0={PAGE[0] - SHEET_W / 2 + 18} x1={PAGE[0] + SHEET_W / 2 - 18} y={PAGE[1] + 28} words={TEST_LINES[1]} fill="#8a4f08" h={6} />
                    </g>
                  )}
                </g>
              </g>
            )}
            {guideU > 0 && testU >= 1 && (
              <path d={threadD([TEST[0] - SHEET_W / 2 + 4, TEST[1] + 28], [PAGE[0] + SHEET_W / 2 - 4, PAGE[1] + 28], 22, guideU)} fill="none" stroke={AMBER_HI} strokeWidth={2} />
            )}
          </g>
        )}
      </g>

      {/* 104 of 987 tasks, beside the pile */}
      <Label x={n104x} y={n104y} text="104" size={lerp(76, 56, bk)} weight={700} opacity={s.get(scene.n104)} />
      <Label x={n987x} y={n987y} text="of 987 tasks" size={lerp(26, 30, bk)} weight={500} opacity={s.get(scene.n987)} />

      {/* two reward curves from one start: a sketch of the direction, no values */}
      {axes > 0 && (
        <g>
          <g opacity={axes}>
            <line x1={RC.x0} x2={RC.x1 + 20} y1={RC.base} y2={RC.base} stroke={DIM} strokeWidth={2} opacity={0.7} />
            <line x1={RC.x0} x2={RC.x0} y1={RC.base} y2={RC.top - 30} stroke={DIM} strokeWidth={2} opacity={0.7} />
            <Label x={RC.x1 + 20} y={RC.base + 32} text="training steps" size={22} anchor="end" color={DIM} weight={500} />
            <circle cx={RC.x0} cy={RC.base} r={5} fill={INK} />
          </g>
          <g transform={`translate(${RC.x0 - 18},${(RC.base + RC.top) / 2}) rotate(-90)`} opacity={s.get(scene.rLbl)}>
            <Label x={0} y={0} text="training reward" size={22} anchor="middle" color={DIM} weight={500} />
          </g>
          {orig > 0 && <path d={pathD(cut(ORIGINAL, orig))} fill="none" stroke={AMBER} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />}
          {clean > 0 && <path d={pathD(cut(CLEANED, clean))} fill="none" stroke={CREAM} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />}
          <Label x={RC.x1 + 14} y={ORIGINAL[40][1] + 10} text="Original set" size={30} color={AMBER} opacity={span(orig, 0.85, 1)} />
          <Label x={RC.x1 + 14} y={CLEANED[40][1] + 10} text="Cleaned set" size={30} color={CREAM} opacity={s.get(scene.cleanLbl)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

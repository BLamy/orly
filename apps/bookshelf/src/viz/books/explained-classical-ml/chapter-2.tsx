// Classical ML, chapter 2: a square of ninety dots is cut, greedily, where a live sweep finds the biggest entropy drop;
// the tree beside it is its meter, and the rooms end as an axis-aligned staircase.
import { Timeline, ease, mulberry32, voiceTrack, MathLabel } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AMBER_DEEP,
  BLUE,
  BLUE_DEEP,
  CastDefs,
  DIM,
  Dot,
  EDGE,
  Fade,
  GREY,
  INK,
  Label,
  Mark,
  Note,
  RIGHT,
  SCORE,
  SOFT,
  Scoreboard,
  WRONG,
  bump,
  clamp,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-classical-ml-2';

// ── ninety points; the rule behind them: amber if x > 0.45 or y > 0.62, 5% flipped (the old scene's data) ──
interface Pt {
  x: number;
  y: number;
  c: 0 | 1;
}
const POINTS: Pt[] = (() => {
  const rand = mulberry32(21);
  const pts: Pt[] = [];
  for (let i = 0; i < 90; i++) {
    const x = rand();
    const y = rand();
    let c: 0 | 1 = x > 0.45 || y > 0.62 ? 1 : 0;
    if (rand() < 0.05) c = c === 1 ? 0 : 1;
    pts.push({ x, y, c });
  }
  return pts;
})();
const N = POINTS.length;

function entropy(s: Pt[]): number {
  if (!s.length) return 0;
  const p = s.filter((q) => q.c === 1).length / s.length;
  if (p === 0 || p === 1) return 0;
  return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
}
function split(s: Pt[], ax: 'x' | 'y', t: number) {
  const L = s.filter((p) => p[ax] <= t);
  const R = s.filter((p) => p[ax] > t);
  const hL = entropy(L);
  const hR = entropy(R);
  const after = (L.length / s.length) * hL + (R.length / s.length) * hR;
  return { L, R, hL, hR, after, gain: entropy(s) - after };
}
function bestSplit(s: Pt[], ax: 'x' | 'y') {
  const vals = [...new Set(s.map((p) => p[ax]))].sort((a, b) => a - b);
  let best = { t: 0, gain: -1 };
  for (let i = 1; i < vals.length; i++) {
    const t = (vals[i - 1] + vals[i]) / 2;
    const g = split(s, ax, t).gain;
    if (g > best.gain) best = { t, gain: g };
  }
  return best;
}
const H_ROOT = entropy(POINTS); // 0.929
const ROOT = bestSplit(POINTS, 'x'); // x 0.469, gain 0.379
const LEFT = POINTS.filter((p) => p.x <= ROOT.t);
const RIGHTS = POINTS.filter((p) => p.x > ROOT.t);
const H_LEFT = entropy(LEFT); // 0.893
const H_RIGHT = entropy(RIGHTS); // 0.250
const LSPLIT = bestSplit(LEFT, 'y'); // y 0.589, gain 0.622
const LD = LEFT.filter((p) => p.y <= LSPLIT.t);
const LU = LEFT.filter((p) => p.y > LSPLIT.t);
const majority = (s: Pt[]): 0 | 1 => (s.filter((p) => p.c === 1).length * 2 >= s.length ? 1 : 0);
const M_R = majority(RIGHTS);
const M_LU = majority(LU);
const M_LD = majority(LD);
const leafOf = (p: Pt) => (p.x > ROOT.t ? M_R : p.y > LSPLIT.t ? M_LU : M_LD);
const WRONG_IDX = POINTS.map((p, i) => (leafOf(p) !== p.c ? i : -1)).filter((i) => i >= 0);
const CORRECT = N - WRONG_IDX.length; // 86
const TRIAL_T = 0.25;

// gain curves (120 stops, as the old scene measured them)
const SWEEP_N = 120;
const sweepT = (i: number) => 0.02 + (0.96 * i) / (SWEEP_N - 1);
const GAIN_X = Array.from({ length: SWEEP_N }, (_, i) => split(POINTS, 'x', sweepT(i)).gain);
const GAIN_Y = Array.from({ length: SWEEP_N }, (_, i) => split(LEFT, 'y', sweepT(i)).gain);

// ── layout ─────────────────────────────────────────────────────────────────
const SQ = { x: 160, y: 36, s: 440 };
const X = (x: number) => SQ.x + x * SQ.s;
const Y = (y: number) => SQ.y + SQ.s - y * SQ.s;
const CURVE_BASE = 568; // the x-sweep's gain curve, under the square
const CURVE_LEFT = SQ.x - 12; // the y-sweep's gain curve, left of the square
const GSCALE = 150; // px per bit of gain
const f2 = (v: number) => v.toFixed(2);

// tree nodes (centre, size)
interface NodeBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
const N_ROOT_BIG: NodeBox = { x: 945, y: 330, w: 440, h: 130 };
const N_ROOT: NodeBox = { x: 960, y: 262, w: 250, h: 88 };
const N_L: NodeBox = { x: 815, y: 380, w: 260, h: 88 };
const N_R: NodeBox = { x: 1100, y: 380, w: 240, h: 88 };
const N_LD: NodeBox = { x: 735, y: 494, w: 190, h: 80 };
const N_LU: NodeBox = { x: 935, y: 494, w: 190, h: 80 };
const lerpBox = (a: NodeBox, b: NodeBox, u: number): NodeBox => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
});

// the four points still wrong get their own tiny rooms (a sketch of overfitting)
const TINY = WRONG_IDX.map((i) => {
  const p = POINTS[i];
  const h = 0.035;
  return { i, x0: clamp(p.x - h, 0, 1), x1: clamp(p.x + h, 0, 1), y0: clamp(p.y - h, 0, 1), y1: clamp(p.y + h, 0, 1), c: p.c };
});
// made-up new points: three land in tiny rooms, three in the big rooms
const FRESH = (() => {
  const out: { x: number; y: number; room: 0 | 1; tiny: boolean }[] = [];
  TINY.slice(0, 3).forEach((t, k) => {
    const p = POINTS[t.i];
    const x = clamp(p.x + (k % 2 ? 0.018 : -0.018), t.x0 + 0.008, t.x1 - 0.008);
    const y = clamp(p.y + 0.02, t.y0 + 0.008, t.y1 - 0.008);
    out.push({ x, y, room: t.c, tiny: true });
  });
  [
    [0.2, 0.3],
    [0.75, 0.7],
    [0.3, 0.85],
  ].forEach(([x, y]) => out.push({ x, y, room: leafOf({ x, y, c: 0 }), tiny: false }));
  return out;
})();

// small jitter directions for the shake
const SHAKE = (() => {
  const r = mulberry32(8);
  return POINTS.map(() => [r() * 2 - 1, r() * 2 - 1]);
})();
const POP = (() => {
  const r = mulberry32(3);
  const o = POINTS.map((_, i) => ({ i, k: r() })).sort((a, b) => a.k - b.k);
  const rank = new Array<number>(N);
  o.forEach((q, n) => (rank[q.i] = n));
  return rank;
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const L = voice.on.bind(voice);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const sqIn = ch('sqIn');
  const dotsIn = ch('dotsIn');
  const sb90 = ch('sb90');
  const goalO = ch('goalO');
  const goal2 = ch('goal2');
  const rootO = ch('rootO');
  const rootPose = ch('rootPose');
  const meterFill = ch('meterFill');
  const entLbl = ch('entLbl');
  const formO = ch('formO');
  const shake = ch('shake');
  const cutX = ch('cutX', TRIAL_T);
  const cutO = ch('cutO');
  const kidsO = ch('kidsO');
  const kidsFill = ch('kidsFill');
  const gainO = ch('gainO');
  const sbGain = ch('sbGain');
  const gainLbl = ch('gainLbl');
  const greedyLbl = ch('greedyLbl');
  const curveX = ch('curveX');
  const curveXO = ch('curveXO', 1);
  const curveLbl = ch('curveLbl');
  const lock1 = ch('lock1');
  const peak1 = ch('peak1');
  const q1 = ch('q1');
  const tintR = ch('tintR');
  const pulseL = ch('pulseL');
  const askLbl = ch('askLbl');
  const dimR = ch('dimR');
  const cutY = ch('cutY', 0.02);
  const cutYO = ch('cutYO');
  const curveY = ch('curveY');
  const curveYO = ch('curveYO', 1);
  const lock2 = ch('lock2');
  const sbGain2 = ch('sbGain2');
  const q2 = ch('q2');
  const leavesO = ch('leavesO');
  const tint3 = ch('tint3');
  const sbCorrect = ch('sbCorrect');
  const wrongO = ch('wrongO');
  const stair = ch('stair');
  const stairGlow = ch('stairGlow');
  const axisLbl = ch('axisLbl');
  const diag = ch('diag');
  const diagLbl = ch('diagLbl');
  const tiny = ch('tiny');
  const sb90b = ch('sb90b');
  const fresh = ch('fresh');
  const freshO = ch('freshO', 1);
  const deep = ch('deep');
  const ctl1 = ch('ctl1');
  const ctl2 = ch('ctl2');
  const ctl3 = ch('ctl3');
  const ctlO = ch('ctlO', 1);
  const prune = ch('prune');
  const chip1 = ch('chip1');
  const chip2 = ch('chip2');
  const chip3 = ch('chip3');
  const forest = ch('forest');

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · ninety points, twenty questions
  tl.tween(sqIn, 1, { at: 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(dotsIn, 1, { at: 0.4, dur: 3.2, ease: ease.linear });
  tl.tween(sb90, 1, { at: L(0, 'Ninety') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(goalO, 1, { at: L(0, 'goal') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(goal2, 1, { at: L(0, 'yes') - 0.05, dur: 0.5, ease: ease.enter });

  // 1 · entropy: how mixed a room is
  tl.tween(goalO, 0, { at: L(1, 'score') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(sb90, 0, { at: L(1, 'Entropy') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(rootO, 1, { at: L(1, 'mixed') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(entLbl, 1, { at: L(1, 'Entropy') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(formO, 1, { at: L(1, 'measures') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(shake, 1, { at: L(1, 'thoroughly') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(meterFill, 1, { at: L(1, 'one full bit') - 0.1, dur: 1.0, ease: ease.move });

  // 2 · a good question, and information gain
  tl.tween(entLbl, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(rootPose, 1, { at: voice.at(2) + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(cutO, 1, { at: L(2, 'splits') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(kidsO, 1, { at: L(2, 'two sides') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(kidsFill, 1, { at: L(2, 'purer') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(formO, 0, { at: L(2, 'drop') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(gainO, 1, { at: L(2, 'information') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(sbGain, 1, { at: L(2, 'information') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gainLbl, 1, { at: L(2, 'information') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(greedyLbl, 1, { at: L(2, 'greedy') - 0.05, dur: 0.5, ease: ease.enter });

  // 3 · sweep every cut, the curve is the measurement
  tl.tween(gainLbl, 0, { at: L(3, 'tries') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(greedyLbl, 0, { at: L(3, 'tries') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(cutX, 0.02, { at: L(3, 'tries'), dur: 1.0, ease: ease.move });
  const tSweep = L(3, 'sweep') - 0.05;
  tl.tween(cutX, 0.98, { at: tSweep, dur: 5.8, ease: ease.linear });
  tl.tween(curveX, 1, { at: tSweep, dur: 5.8, ease: ease.linear });
  tl.tween(curveLbl, 1, { at: L(3, 'curve') - 0.05, dur: 0.5, ease: ease.enter });

  // 4 · the winner: x = 0.47, about 0.38 bits, the root
  tl.tween(cutX, ROOT.t, { at: L(4, 'winner') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(lock1, 1, { at: L(4, 'forty') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(peak1, 1, { at: L(4, 'four') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(q1, 1, { at: L(4, 'root') - 0.05, dur: 0.6, ease: ease.enter });

  // 5 · right nearly pure, left still a mess
  tl.tween(curveLbl, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  tl.tween(gainO, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(tintR, 1, { at: L(5, 'nearly') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(pulseL, 1, { at: L(5, 'mess') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(askLbl, 1, { at: L(5, 'next') - 0.05, dur: 0.5, ease: ease.enter });

  // 6 · same search, new room
  tl.tween(curveXO, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(sbGain, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(dimR, 1, { at: L(6, 'new room') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(askLbl, 0, { at: L(6, 'sweep') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(cutYO, 1, { at: L(6, 'sweep') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(sbGain2, 1, { at: L(6, 'sweep') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(cutY, 0.98, { at: L(6, 'sweep') - 0.05, dur: 3.2, ease: ease.linear });
  tl.tween(curveY, 1, { at: L(6, 'sweep') - 0.05, dur: 3.2, ease: ease.linear });
  tl.tween(cutY, LSPLIT.t, { at: L(6, 'gain') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(lock2, 1, { at: L(6, 'fifty') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(q2, 1, { at: L(6, 'Cut there') - 0.05, dur: 0.6, ease: ease.enter });

  // 7 · three rooms, 86 of 90, a staircase
  tl.tween(curveYO, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(sbGain2, 0, { at: voice.at(7) + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(dimR, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(leavesO, 1, { at: L(7, 'three') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(tint3, 1, { at: L(7, 'three') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(sbCorrect, 1, { at: L(7, 'Eighty') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(wrongO, 1, { at: L(7, 'correctly') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stair, 1, { at: L(7, 'decision') - 0.05, dur: 1.4, ease: ease.draw });

  // 8 · rectangles; clumsy on diagonals
  tl.tween(stairGlow, 1, { at: L(8, 'staircase') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(axisLbl, 1, { at: L(8, 'slices') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(diag, 1, { at: L(8, 'clumsy') - 0.05, dur: 1.4, ease: ease.draw });
  tl.tween(diagLbl, 1, { at: L(8, 'clumsy') - 0.05, dur: 0.5, ease: ease.enter });

  // 9 · keep asking: private rooms, 90 of 90, brittle
  const t9 = voice.at(9);
  for (const c of [diag, diagLbl, axisLbl]) tl.tween(c, 0, { at: t9, dur: 0.5, ease: ease.move });
  tl.tween(tiny, 1, { at: L(9, 'carve') - 0.05, dur: 2.0, ease: ease.linear });
  tl.tween(deep, 1, { at: L(9, 'carve') - 0.05, dur: 2.0, ease: ease.linear });
  tl.tween(sbCorrect, 0, { at: L(9, 'memorizing') - 0.15, dur: 0.3, ease: ease.move });
  tl.tween(sb90b, 1, { at: L(9, 'memorizing') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fresh, 1, { at: L(9, 'brittle') - 0.1, dur: 1.2, ease: ease.move });

  // 10 · stop early
  const t10 = voice.at(10);
  tl.tween(sb90b, 0, { at: t10 + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(freshO, 0, { at: t10 + 0.8, dur: 0.6, ease: ease.move });
  tl.tween(ctl1, 1, { at: L(10, 'limit') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ctl2, 1, { at: L(10, 'require') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ctl3, 1, { at: L(10, 'prune') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(prune, 1, { at: L(10, 'prune') + 0.2, dur: 1.2, ease: ease.move });

  // 11 · recap
  const t11 = voice.at(11);
  tl.tween(ctlO, 0, { at: t11, dur: 0.5, ease: ease.move });
  tl.tween(chip1, 1, { at: L(11, 'measure') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(chip2, 1, { at: L(11, 'greedily') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(chip3, 1, { at: L(11, 'stop') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(forest, 1, { at: L(11, 'trees vote') - 0.3, dur: 0.9, ease: ease.enter });

  return {
    tl, life, sqIn, dotsIn, sb90, goalO, goal2, rootO, rootPose, meterFill, entLbl, formO, shake, cutX, cutO, kidsO,
    kidsFill, gainO, sbGain, gainLbl, greedyLbl, curveX, curveXO, curveLbl, lock1, peak1, q1, tintR, pulseL, askLbl,
    dimR, cutY, cutYO, curveY, curveYO, lock2, sbGain2, q2, leavesO, tint3, sbCorrect, wrongO, stair, stairGlow,
    axisLbl, diag, diagLbl, tiny, sb90b, fresh, freshO, deep, ctl1, ctl2, ctl3, ctlO, prune, chip1, chip2, chip3, forest,
  };
}
const scene = buildScene();

/** A room of the tree: its name or question, and a meter of its entropy in bits. */
function RoomNode({
  box,
  title,
  bits,
  fill = 1,
  opacity = 1,
  border = '#9fb4cf',
  leaf,
  pulse = 0,
  gain = 0,
  gainBits = 0,
  big = false,
}: {
  box: NodeBox;
  title: string;
  bits: number;
  fill?: number;
  opacity?: number;
  border?: string;
  leaf?: 0 | 1;
  pulse?: number;
  gain?: number;
  gainBits?: number;
  big?: boolean;
}) {
  if (opacity <= 0.004) return null;
  const { x, y, w, h } = box;
  const pad = big ? 26 : 16;
  const titleSize = big ? 36 : w < 210 ? 24 : 26;
  const valSize = big ? 36 : w < 210 ? 24 : 26;
  const valW = big ? 92 : w < 210 ? 56 : 62;
  const barW = w - pad * 2 - valW;
  const barH = big ? 22 : 14;
  const barY = y + h * 0.18;
  const v = bits * fill;
  const leafCol = leaf === undefined ? null : leaf === 1 ? AMBER : BLUE;
  return (
    <g opacity={opacity}>
      {pulse > 0 && <rect x={x - w / 2 - 8} y={y - h / 2 - 8} width={w + 16} height={h + 16} rx={20} fill="none" stroke={WRONG} strokeOpacity={pulse} strokeWidth={3} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={14} fill={leafCol ? mix(leafCol === AMBER ? AMBER_DEEP : BLUE_DEEP, '#0b1220', 0.45) : '#0d1526'} fillOpacity={0.94} stroke={leafCol ?? border} strokeOpacity={leafCol ? 0.95 : 0.5} strokeWidth={leafCol ? 3 : 1.8} />
      <Label x={x - w / 2 + pad} y={y - h * 0.1} text={title} size={titleSize} color={INK} anchor="start" weight={700} halo={false} />
      <rect x={x - w / 2 + pad} y={barY} width={barW} height={barH} rx={barH / 2} fill="#ffffff" fillOpacity={0.08} />
      <rect x={x - w / 2 + pad} y={barY} width={barW * v} height={barH} rx={barH / 2} fill={SCORE} />
      {gain > 0.004 && gainBits > 0.001 && (
        <rect x={x - w / 2 + pad + barW * (v - gainBits)} y={barY - 3} width={barW * gainBits} height={barH + 6} rx={(barH + 6) / 2} fill={RIGHT} opacity={gain} />
      )}
      <Label x={x + w / 2 - pad} y={barY + barH / 2 + valSize * 0.36} text={f2(v)} size={valSize} color={SCORE} anchor="end" weight={750} halo={false} opacity={fill > 0.01 ? 1 : 0} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const life = g(scene.life);
  const sqIn = g(scene.sqIn);
  const dotsIn = g(scene.dotsIn);
  const shake = g(scene.shake);
  const cutX = g(scene.cutX);
  const cutO = g(scene.cutO);
  const lock1 = g(scene.lock1);
  const cutY = g(scene.cutY);
  const cutYO = g(scene.cutYO);
  const lock2 = g(scene.lock2);
  const tintR = g(scene.tintR);
  const tint3 = g(scene.tint3);
  const dimR = g(scene.dimR);
  const stair = g(scene.stair);
  const stairGlow = g(scene.stairGlow);
  const tiny = g(scene.tiny);
  const prune = g(scene.prune);
  const fresh = g(scene.fresh);
  const freshO = g(scene.freshO);
  const wrongO = g(scene.wrongO);

  // live measurements at the current cuts
  const sx = split(POINTS, 'x', cutX);
  const sy = split(LEFT, 'y', cutY);
  const cut1Locked = lock1 > 0;
  const rootW = cutO > 0 ? (cut1Locked ? ROOT.t : cutX) : ROOT.t;

  // rooms
  const roomsAfter = tint3 > 0;
  const shakeAmp = 7 * bump(shake);
  const dotXY = (i: number): [number, number] => {
    const p = POINTS[i];
    const ph = life * 400 + i;
    return [X(p.x) + SHAKE[i][0] * shakeAmp * Math.sin(ph * 2.1), Y(p.y) + SHAKE[i][1] * shakeAmp * Math.cos(ph * 1.7)];
  };

  // nodes
  const rootPose = g(scene.rootPose);
  const rootBox = lerpBox(N_ROOT_BIG, N_ROOT, smooth(rootPose));
  const kidsO = g(scene.kidsO);
  const kidsFill = g(scene.kidsFill);
  const q1 = g(scene.q1);
  const q2 = g(scene.q2);
  const leavesO = g(scene.leavesO);
  const gainO = g(scene.gainO);
  const pulseL = g(scene.pulseL);
  const deep = g(scene.deep);
  const pruneGone = 1 - smooth(prune);

  // curves
  const curveX = g(scene.curveX);
  const curveXO = g(scene.curveXO);
  const curveY = g(scene.curveY);
  const curveYO = g(scene.curveYO);
  const curvePath = (vals: number[], upto: number, horiz: boolean) => {
    const n = Math.max(1, Math.floor(upto * (SWEEP_N - 1)));
    const pts: string[] = [];
    for (let i = 0; i <= n; i++) {
      const t = sweepT(i);
      if (horiz) pts.push(`${X(t).toFixed(1)},${(CURVE_BASE - vals[i] * GSCALE).toFixed(1)}`);
      else pts.push(`${(CURVE_LEFT - vals[i] * GSCALE).toFixed(1)},${Y(t).toFixed(1)}`);
    }
    return `M${pts.join(' L')}`;
  };
  const curveFill = (vals: number[], upto: number) => {
    const n = Math.max(1, Math.floor(upto * (SWEEP_N - 1)));
    return `${curvePath(vals, upto, true)} L${X(sweepT(n)).toFixed(1)},${CURVE_BASE} L${X(sweepT(0)).toFixed(1)},${CURVE_BASE} Z`;
  };

  const sbGainV = sx.gain;
  const stairD = `M${X(0)} ${Y(LSPLIT.t)} L${X(ROOT.t)} ${Y(LSPLIT.t)} L${X(ROOT.t)} ${Y(0)}`;
  const forest = g(scene.forest);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <clipPath id={`${UID}-sq`}>
          <rect x={SQ.x} y={SQ.y} width={SQ.s} height={SQ.s} rx={6} />
        </clipPath>
      </defs>

      {/* ── the square ─────────────────────────────────────────────── */}
      <Fade o={sqIn}>
        <rect x={SQ.x} y={SQ.y} width={SQ.s} height={SQ.s} rx={6} fill="#0b1220" fillOpacity={0.6} />
        <g clipPath={`url(#${UID}-sq)`}>
          <g transform={`translate(${((life * 600) % 32) - 32} 0)`}>
            <rect x={SQ.x} y={SQ.y} width={SQ.s + 64} height={SQ.s} fill={`url(#${UID}-lattice)`} />
          </g>
          {/* room tints */}
          {tintR > 0 && <rect x={X(ROOT.t)} y={Y(1)} width={X(1) - X(ROOT.t)} height={SQ.s} fill={AMBER_DEEP} fillOpacity={0.55 * tintR * (1 - 0.6 * dimR)} />}
          {roomsAfter && (
            <g opacity={tint3}>
              <rect x={X(0)} y={Y(1)} width={X(ROOT.t) - X(0)} height={Y(LSPLIT.t) - Y(1)} fill={M_LU ? AMBER_DEEP : BLUE_DEEP} fillOpacity={0.55} />
              <rect x={X(0)} y={Y(LSPLIT.t)} width={X(ROOT.t) - X(0)} height={Y(0) - Y(LSPLIT.t)} fill={M_LD ? AMBER_DEEP : BLUE_DEEP} fillOpacity={0.62} />
            </g>
          )}
          {/* the right room steps back while the left one is searched */}
          {dimR > 0 && <rect x={X(ROOT.t)} y={Y(1)} width={X(1) - X(ROOT.t)} height={SQ.s} fill="#05070d" fillOpacity={0.5 * dimR} />}
          {/* tiny private rooms */}
          {tiny > 0 &&
            TINY.map((t, k) => {
              const u = stag(tiny, k, TINY.length, 0.5) * pruneGone;
              if (u <= 0) return null;
              return (
                <rect key={k} x={X(t.x0)} y={Y(t.y1)} width={X(t.x1) - X(t.x0)} height={Y(t.y0) - Y(t.y1)} fill={t.c ? AMBER_DEEP : BLUE_DEEP} fillOpacity={0.95 * u} stroke={g(scene.ctl2) > 0.5 && prune < 1 ? WRONG : EDGE} strokeOpacity={u} strokeWidth={2.5} />
              );
            })}
        </g>
        <rect x={SQ.x} y={SQ.y} width={SQ.s} height={SQ.s} rx={6} fill="none" stroke="#9fb4cf" strokeOpacity={0.28} strokeWidth={1.5} />
      </Fade>

      {/* the diagonal sketch */}
      {g(scene.diag) > 0.004 && (
        <g clipPath={`url(#${UID}-sq)`}>
          <line x1={X(0.05)} y1={Y(0.95)} x2={lerp(X(0.05), X(0.95), g(scene.diag))} y2={lerp(Y(0.95), Y(0.05), g(scene.diag))} stroke={SCORE} strokeWidth={3} strokeDasharray="10 8" />
          <path
            d={(() => {
              const n = 9;
              let d = `M${X(0.05)} ${Y(0.95)}`;
              for (let k = 0; k < n; k++) {
                const a = 0.05 + (0.9 * (k + 1)) / n;
                d += ` L${X(a)} ${Y(1 - (a - 0.9 / n))} L${X(a)} ${Y(1 - a)}`;
              }
              return d;
            })()}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.85}
            strokeWidth={2.2}
            pathLength={1}
            strokeDasharray={`${g(scene.diag)} 1`}
          />
        </g>
      )}

      {/* cuts */}
      {cutO > 0.004 && (
        <g>
          <line x1={X(rootW)} x2={X(rootW)} y1={Y(1)} y2={lerp(Y(1), Y(0), clamp01(cutO * 1.2))} stroke={EDGE} strokeWidth={cut1Locked ? 5 : 3.5} strokeOpacity={0.95} />
          {curveXO > 0 && curveX > 0 && !cut1Locked && <line x1={X(cutX)} x2={X(cutX)} y1={Y(0)} y2={CURVE_BASE - sx.gain * GSCALE} stroke={EDGE} strokeOpacity={0.35 * curveXO} strokeWidth={1.5} strokeDasharray="4 5" />}
        </g>
      )}
      {cutYO > 0.004 && (
        <line x1={X(0)} x2={X(ROOT.t)} y1={Y(cutY)} y2={Y(cutY)} stroke={EDGE} strokeWidth={lock2 > 0 ? 5 : 3.5} opacity={cutYO} />
      )}
      {/* the staircase boundary */}
      {stair > 0.004 && (
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d={stairD} stroke={EDGE} strokeOpacity={0.22 + 0.25 * bump(stairGlow)} strokeWidth={18 + 10 * bump(stairGlow)} pathLength={1} strokeDasharray={`${stair} 1`} />
          <path d={stairD} stroke={EDGE} strokeWidth={6} pathLength={1} strokeDasharray={`${stair} 1`} />
        </g>
      )}

      {/* the dots */}
      {POINTS.map((p, i) => {
        const u = stag(dotsIn, POP[i], N, 10);
        if (u <= 0) return null;
        const [x, y] = dotXY(i);
        const dimmed = dimR > 0 && p.x > ROOT.t ? 1 - 0.55 * dimR : 1;
        const isWrong = WRONG_IDX.includes(i);
        return (
          <g key={i}>
            <Dot uid={UID} x={x} y={y} r={10 * (u < 1 ? 1 + 0.3 * Math.sin(Math.PI * u) : 1)} cls={p.c ? 'amber' : 'blue'} opacity={clamp01(u * 3) * dimmed} />
            {isWrong && wrongO > 0 && <circle cx={x} cy={y} r={17} fill="none" stroke={WRONG} strokeWidth={3} strokeOpacity={wrongO * (tiny > 0 ? 1 - stag(tiny, WRONG_IDX.indexOf(i), 4, 0.5) : 1)} />}
          </g>
        );
      })}

      {/* made-up new points */}
      {fresh > 0.004 && freshO > 0.004 && (
        <g opacity={freshO}>
          {FRESH.map((f, k) => {
            const u = clamp01(fresh * 1.6 - k * 0.12);
            if (u <= 0) return null;
            const y = lerp(Y(1) - 60, Y(f.y), smooth(u));
            const landed = u >= 1;
            return (
              <g key={k}>
                <circle cx={X(f.x)} cy={y} r={8} fill={landed ? (f.room ? AMBER : BLUE) : GREY} stroke="#ffffff" strokeWidth={2.5} />
                {landed && f.tiny && <Mark x={X(f.x) + 20} y={y - 18} ok={false} size={22} />}
              </g>
            );
          })}
          <Note x={SQ.x + SQ.s / 2} y={584} anchor="middle" text="made-up new points" opacity={clamp01(fresh * 2)} />
        </g>
      )}

      {/* gain curve under the square (x sweep) */}
      {curveX > 0.004 && curveXO > 0.004 && (
        <g opacity={curveXO}>
          <line x1={X(0)} x2={X(1)} y1={CURVE_BASE} y2={CURVE_BASE} stroke="#9fb4cf" strokeOpacity={0.4} strokeWidth={1.5} />
          <path d={curveFill(GAIN_X, curveX)} fill={RIGHT} fillOpacity={0.12} />
          <path d={curvePath(GAIN_X, curveX, true)} fill="none" stroke={RIGHT} strokeWidth={3.5} strokeLinejoin="round" />
          {!cut1Locked && <circle cx={X(cutX)} cy={CURVE_BASE - sx.gain * GSCALE} r={7} fill="#ffffff" />}
          <Label x={X(1) + 16} y={CURVE_BASE - 8} text="gain at every cut" size={26} color={RIGHT} anchor="start" opacity={g(scene.curveLbl)} />
          {g(scene.peak1) > 0 && (
            <g opacity={g(scene.peak1)}>
              <circle cx={X(ROOT.t)} cy={CURVE_BASE - ROOT.gain * GSCALE} r={9} fill={RIGHT} stroke="#ffffff" strokeWidth={3} />
              <Label x={X(ROOT.t) - 16} y={CURVE_BASE - ROOT.gain * GSCALE - 6} text={f2(ROOT.gain)} size={30} color={RIGHT} anchor="end" weight={750} />
            </g>
          )}
        </g>
      )}

      {/* gain curve left of the square (y sweep in the left room) */}
      {curveY > 0.004 && curveYO > 0.004 && (
        <g opacity={curveYO}>
          <line x1={CURVE_LEFT} x2={CURVE_LEFT} y1={Y(0)} y2={Y(1)} stroke="#9fb4cf" strokeOpacity={0.4} strokeWidth={1.5} />
          <path d={curvePath(GAIN_Y, curveY, false)} fill="none" stroke={RIGHT} strokeWidth={3.5} strokeLinejoin="round" />
          {lock2 <= 0 && <circle cx={CURVE_LEFT - sy.gain * GSCALE} cy={Y(cutY)} r={7} fill="#ffffff" />}
          {lock2 > 0 && <circle cx={CURVE_LEFT - LSPLIT.gain * GSCALE} cy={Y(LSPLIT.t)} r={9} fill={RIGHT} stroke="#ffffff" strokeWidth={3} opacity={lock2} />}
        </g>
      )}

      {/* cut names */}
      <Label x={X(ROOT.t) + 12} y={Y(1) + 34} text="x = 0.47" size={30} color={INK} anchor="start" weight={750} opacity={lock1 * (1 - tint3)} />
      <Label x={X(0) + 10} y={Y(LSPLIT.t) - 12} text="y = 0.59" size={30} color={INK} anchor="start" weight={750} opacity={lock2 * (1 - tint3)} />

      <Note x={SQ.x} y={SQ.y + SQ.s + 30} text="our own example data" opacity={clamp01(dotsIn * 4) * (1 - curveXO * clamp01(curveX * 10)) * (fresh > 0 ? 0 : 1)} />

      {/* ── the tree, which is also the meter ──────────────────────── */}
      <Label x={N_ROOT_BIG.x} y={N_ROOT_BIG.y - 100} text="entropy = how mixed up" size={34} color={INK} opacity={g(scene.entLbl)} weight={700} />
      {/* edges */}
      {kidsO > 0.004 && (
        <g stroke="#9fb4cf" strokeOpacity={0.5 * kidsO} strokeWidth={2.5} fill="none">
          <path d={`M${rootBox.x} ${rootBox.y + rootBox.h / 2} L${N_L.x} ${N_L.y - N_L.h / 2}`} />
          <path d={`M${rootBox.x} ${rootBox.y + rootBox.h / 2} L${N_R.x} ${N_R.y - N_R.h / 2}`} />
        </g>
      )}
      {leavesO > 0.004 && (
        <g stroke="#9fb4cf" strokeOpacity={0.5 * leavesO} strokeWidth={2.5} fill="none">
          <path d={`M${N_L.x} ${N_L.y + N_L.h / 2} L${N_LD.x} ${N_LD.y - N_LD.h / 2}`} />
          <path d={`M${N_L.x} ${N_L.y + N_L.h / 2} L${N_LU.x} ${N_LU.y - N_LU.h / 2}`} />
        </g>
      )}
      <RoomNode
        box={rootBox}
        big={rootPose < 0.5}
        title={q1 > 0.5 ? 'x ≤ 0.47?' : 'all 90 points'}
        bits={H_ROOT}
        fill={g(scene.meterFill)}
        opacity={g(scene.rootO)}
        gain={gainO}
        gainBits={cut1Locked ? ROOT.gain : sx.gain}
      />
      <Label x={rootBox.x} y={rootBox.y + rootBox.h / 2 + 34} text="bits" size={24} color={DIM} opacity={g(scene.rootO) * (1 - rootPose)} />
      <RoomNode
        box={N_L}
        title={q2 > 0.5 ? 'y ≤ 0.59?' : `left: ${sx.L.length} points`}
        bits={sx.hL}
        fill={kidsFill}
        opacity={kidsO}
        pulse={bump(pulseL) * (pulseL < 1 ? 1 : 0)}
      />
      <RoomNode box={N_R} title={`right: ${sx.R.length} points`} bits={sx.hR} fill={kidsFill} opacity={kidsO * (1 - 0.5 * dimR)} leaf={tintR > 0.5 ? M_R : undefined} />
      <RoomNode box={N_LD} title={`${(lock2 > 0 ? LD : sy.L).length} points`} bits={lock2 > 0 ? entropy(LD) : sy.hL} opacity={Math.max(cutYO * 0.95, leavesO)} leaf={leavesO > 0.5 ? M_LD : undefined} />
      <RoomNode box={N_LU} title={`${(lock2 > 0 ? LU : sy.R).length} points`} bits={lock2 > 0 ? entropy(LU) : sy.hR} opacity={Math.max(cutYO * 0.95, leavesO)} leaf={leavesO > 0.5 ? M_LU : undefined} />
      <Label x={N_L.x} y={N_L.y + N_L.h / 2 + 38} text="ask here next" size={28} color={WRONG} weight={700} opacity={g(scene.askLbl)} />

      {/* deeper nodes for the private rooms, and the depth limit */}
      {deep > 0.004 && pruneGone > 0.004 && (
        <g opacity={pruneGone}>
          {TINY.map((t, k) => {
            const u = stag(deep, k, TINY.length, 0.5);
            if (u <= 0) return null;
            const parent = t.i >= 0 && POINTS[t.i].x > ROOT.t ? N_R : POINTS[t.i].y > LSPLIT.t ? N_LU : N_LD;
            const cx = parent.x - 40 + (k % 2) * 80;
            const cy = parent.y + parent.h / 2 + 34 + (parent === N_R ? 0 : 0);
            return (
              <g key={k} opacity={u}>
                <line x1={parent.x} y1={parent.y + parent.h / 2} x2={cx} y2={cy - 10} stroke="#9fb4cf" strokeOpacity={0.5} strokeWidth={2} />
                <rect x={cx - 11} y={cy - 11} width={22} height={22} rx={5} fill={t.c ? AMBER : BLUE} stroke={g(scene.ctl1) > 0.5 ? WRONG : '#ffffff'} strokeWidth={2} />
              </g>
            );
          })}
        </g>
      )}
      {g(scene.ctl1) > 0.004 && (
        <line x1={620} x2={1225} y1={N_LD.y + N_LD.h / 2 + 12} y2={N_LD.y + N_LD.h / 2 + 12} stroke={WRONG} strokeWidth={2.5} strokeDasharray="10 7" opacity={g(scene.ctl1) * g(scene.ctlO)} />
      )}
      {/* scissors */}
      {g(scene.ctl3) > 0.004 && prune < 1 && (
        <g opacity={g(scene.ctl3) * (1 - prune)} transform={`translate(${N_R.x + 70} ${N_R.y + 64}) rotate(${-20 + 30 * bump(prune * 2)})`}>
          <circle cx={-14} cy={10} r={8} fill="none" stroke={INK} strokeWidth={3} />
          <circle cx={14} cy={10} r={8} fill="none" stroke={INK} strokeWidth={3} />
          <path d="M-9 4 L12 -22 M9 4 L-12 -22" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </g>
      )}

      {/* ── right column texts ───────────────────────────────────── */}
      <Scoreboard label="labeled points" value="90" opacity={g(scene.sb90)} />
      <Fade o={g(scene.goalO)}>
        <Label x={700} y={330} text="goal:" size={34} color={DIM} anchor="start" />
        <Label x={700} y={386} text="the fewest yes / no" size={40} color={INK} anchor="start" weight={700} opacity={g(scene.goal2)} />
        <Label x={700} y={436} text="questions" size={40} color={INK} anchor="start" weight={700} opacity={g(scene.goal2)} />
      </Fade>
      {g(scene.formO) > 0.004 && <MathLabel tex={String.raw`H = -p\log_2 p - (1-p)\log_2(1-p)`} x={N_ROOT_BIG.x} y={480} fontSize={30} color="#d3deeb" opacity={g(scene.formO)} />}
      <Label x={N_ROOT_BIG.x} y={528} text="p = share of amber" size={24} color={DIM} opacity={g(scene.formO)} />
      <Scoreboard label="information gain, bits" value={f2(cut1Locked ? ROOT.gain : sbGainV)} opacity={g(scene.sbGain)} color={RIGHT} />
      <Scoreboard label="gain in the left room, bits" value={f2(lock2 > 0 ? LSPLIT.gain : sy.gain)} opacity={g(scene.sbGain2)} color={RIGHT} />
      <Scoreboard label="sorted correctly" value={`${CORRECT} of ${N}`} opacity={g(scene.sbCorrect)} size={88} />
      <Scoreboard label="training points right" value={`${N} of ${N}`} opacity={g(scene.sb90b)} size={88} />
      <Fade o={g(scene.gainLbl)}>
        <Label x={N_ROOT_BIG.x} y={486} text="gain = entropy before − after" size={30} color={RIGHT} weight={700} />
      </Fade>
      <Label x={N_ROOT_BIG.x} y={532} text="greedy = best step right now" size={30} color={SOFT} weight={600} opacity={g(scene.greedyLbl)} />

      {/* rectangles */}
      <Label x={SQ.x + SQ.s / 2} y={552} text="every cut is along one axis" size={30} color={INK} opacity={g(scene.axisLbl)} weight={700} />
      <Note x={SQ.x + SQ.s / 2} y={584} anchor="middle" text="a sketch of a diagonal" opacity={g(scene.diagLbl)} />
      <Label x={X(0.75)} y={Y(0.1) - 8} text="clumsy" size={28} color={WRONG} weight={700} opacity={g(scene.diagLbl)} />

      {/* overfitting */}
      <Label x={SQ.x + SQ.s / 2} y={552} text="overfitting = memorizing noise" size={30} color={WRONG} weight={700} opacity={g(scene.sb90b) * freshO} />

      {/* three ways to stop */}
      <Fade o={g(scene.ctlO)}>
        {(['limit depth', 'minimum room size', 'prune afterward'] as const).map((t, k) => {
          const u = [g(scene.ctl1), g(scene.ctl2), g(scene.ctl3)][k];
          return <Label key={t} x={1225} y={82 + k * 46} text={t} size={30} color={k === 2 && prune > 0.5 ? RIGHT : INK} anchor="end" weight={700} opacity={u} />;
        })}
      </Fade>

      {/* recap chips */}
      {(['entropy: measure the mess', 'gain: buy the biggest drop', 'stop before memorizing'] as const).map((t, k) => {
        const u = [g(scene.chip1), g(scene.chip2), g(scene.chip3)][k];
        return <Label key={t} x={1225} y={82 + k * 46} text={t} size={30} color={k === 2 ? RIGHT : k === 1 ? RIGHT : SCORE} anchor="end" weight={700} opacity={u} />;
      })}

      {/* next: trees that vote */}
      {forest > 0.004 && (
        <g opacity={forest}>
          {Array.from({ length: 4 }, (_, k) => {
            const x = 1225 - 18 - k * 44;
            const y = 528;
            return (
              <g key={k} transform={`translate(${x} ${y}) scale(${0.9 + 0.1 * Math.sin(k)})`}>
                <line x1={0} y1={0} x2={0} y2={-16} stroke="#9fb4cf" strokeWidth={3} />
                <path d="M0 -50 L-18 -14 L18 -14 Z" fill={k % 2 ? AMBER_DEEP : BLUE_DEEP} stroke={k % 2 ? AMBER : BLUE} strokeWidth={2} />
              </g>
            );
          })}
          <Label x={1225} y={566} text="next: trees that vote" size={26} color={DIM} anchor="end" />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

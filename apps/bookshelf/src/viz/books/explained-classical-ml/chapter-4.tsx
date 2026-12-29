// Classical ML, chapter 4: of all the lines that split twenty points, the support vector machine keeps the widest
// empty street, held up by three points; when XOR has no street, a kernel lifts the corners to where one exists.
import { CanvasLayer, MathLabel, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  BLUE,
  CastDefs,
  DIM,
  Dot,
  Fade,
  INK,
  Label,
  Mark,
  Note,
  RIGHT,
  SCORE,
  SOFT,
  Scoreboard,
  WRONG,
  clamp01,
  lerp,
  paintField,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-classical-ml-4';

// ── twenty points and their exactly solved widest street (the old scene's run) ──
interface Pt {
  x: number;
  y: number;
  c: -1 | 1;
}
const POINTS: Pt[] = (() => {
  const rand = mulberry32(66);
  const g = gaussian(rand);
  const pts: Pt[] = [];
  for (let i = 0; i < 10; i++) pts.push({ x: -1.05 + g() * 0.4, y: -0.75 + g() * 0.4, c: -1 });
  for (let i = 0; i < 10; i++) pts.push({ x: 1.05 + g() * 0.4, y: 0.75 + g() * 0.4, c: 1 });
  return pts;
})();
interface V2 {
  x: number;
  y: number;
}
interface Plane {
  w: V2;
  b: number;
  marg: number;
  sv: number[];
}
/** Exact max margin: try every support set of two (one per class) or three (two + one), keep the widest feasible street. */
const SOLVED: Plane = (() => {
  const P = POINTS;
  const n = P.length;
  let best: Plane | null = null;
  const feasible = (w: V2, b: number) => P.every((p) => p.c * (w.x * p.x + w.y * p.y + b) >= 1 - 1e-9);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      if (P[i].c !== 1 || P[j].c !== -1) continue;
      const dx = P[i].x - P[j].x;
      const dy = P[i].y - P[j].y;
      const d2 = dx * dx + dy * dy;
      const w = { x: (2 * dx) / d2, y: (2 * dy) / d2 };
      const b = -(w.x * (P[i].x + P[j].x) + w.y * (P[i].y + P[j].y)) / 2;
      if (feasible(w, b)) {
        const marg = 2 / Math.hypot(w.x, w.y);
        if (!best || marg > best.marg) best = { w, b, marg, sv: [i, j] };
      }
    }
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (P[i].c !== P[j].c) continue;
      for (let k = 0; k < n; k++) {
        if (P[k].c === P[i].c) continue;
        const ux = P[j].x - P[i].x;
        const uy = P[j].y - P[i].y;
        const dot = -uy * (P[i].x - P[k].x) + ux * (P[i].y - P[k].y);
        if (Math.abs(dot) < 1e-9) continue;
        const sc = (2 * P[i].c) / dot;
        const w = { x: -uy * sc, y: ux * sc };
        const b = P[i].c - (w.x * P[i].x + w.y * P[i].y);
        if (feasible(w, b)) {
          const marg = 2 / Math.hypot(w.x, w.y);
          if (!best || marg > best.marg) best = { w, b, marg, sv: [i, j, k] };
        }
      }
    }
  return best!;
})(); // w = (0.707, 1.405), b = -0.386, width 1.272, support vectors 11, 13, 5
const W = SOLVED.w;
const WN = Math.hypot(W.x, W.y); // 1.573
const W2 = WN * WN;
const fOf = (p: V2) => W.x * p.x + W.y * p.y + SOLVED.b;
/** move p along the normal until the decision value is `f` */
const toF = (p: V2, f: number): V2 => {
  const d = (f - fOf(p)) / W2;
  return { x: p.x + d * W.x, y: p.y + d * W.y };
};
const SV = SOLVED.sv;
const WIDTH = SOLVED.marg.toFixed(2); // "1.27"
const WNORM = WN.toFixed(3); // "1.573"

// a fan of lines that all get every point right: the street's own centre line, the two close ones (the centre line
// pushed 0.8 toward a class), a slanted one, and nine more found by a grid search
interface Line {
  n: V2; // unit normal, amber side positive
  c: number; // n·p = c
}
const fromWB = (w: V2, b: number): Line => {
  const L = Math.hypot(w.x, w.y);
  return { n: { x: w.x / L, y: w.y / L }, c: -b / L };
};
const lineMargin = (l: Line) => Math.min(...POINTS.map((p) => p.c * (l.n.x * p.x + l.n.y * p.y - l.c)));
const FAN: Line[] = (() => {
  const fixed = [fromWB(W, SOLVED.b), fromWB(W, SOLVED.b + 0.8), fromWB(W, SOLVED.b - 0.8), fromWB({ x: 2.4, y: 1.5 }, -0.75)];
  const cand: { l: Line; th: number }[] = [];
  for (let a = 0; a <= 40; a++)
    for (let ci = 0; ci <= 40; ci++) {
      const th = ((20 + a * 2.5) * Math.PI) / 180;
      const l = { n: { x: Math.cos(th), y: Math.sin(th) }, c: -0.8 + ci * 0.04 };
      if (lineMargin(l) >= 0.07) cand.push({ l, th });
    }
  const picked: { l: Line; th: number }[] = fixed.map((l) => ({ l, th: Math.atan2(l.n.y, l.n.x) }));
  const dist = (p: { l: Line; th: number }, q: { l: Line; th: number }) => Math.hypot((p.th - q.th) / 0.5, (p.l.c - q.l.c) / 0.25);
  while (picked.length < 13) {
    let bi = 0;
    let bd = -1;
    cand.forEach((c, i) => {
      const d = Math.min(...picked.map((p) => dist(c, p)));
      if (d > bd) {
        bd = d;
        bi = i;
      }
    });
    picked.push(cand[bi]);
  }
  return picked.map((p) => p.l);
})();
const CLOSE = [1, 2]; // the centre line pushed 0.8 toward each class: they graze the nearest points

// the test point nudged across the close line (decision value −1.05 → −0.55 under the street; the close line sits at −0.8)
const TEST_A = toF({ x: -0.6, y: (0.6 * W.x - SOLVED.b) / W.y }, -1.05);
const TEST_B = toF(TEST_A, -0.55);
// two strays for the soft margin sketch: a blue and an amber point pushed across the street
const STRAYS: Record<number, number> = { 3: 0.35, 14: -0.3 };

// ── stage ──
const DW = { x0: -2.0, x1: 2.3, y0: -1.85, y1: 1.95 };
const SCL = 130;
const PLOT = { x: 80, y: 56, w: (DW.x1 - DW.x0) * SCL, h: (DW.y1 - DW.y0) * SCL };
const px = (x: number) => PLOT.x + (x - DW.x0) * SCL;
const py = (y: number) => PLOT.y + (DW.y1 - y) * SCL;
/** the stage segment of the line {f(p) = v} for the street's normal, long enough to cross the plot */
function levelSeg(v: number) {
  const p0 = { x: (W.x * (v - SOLVED.b)) / W2, y: (W.y * (v - SOLVED.b)) / W2 };
  const d = { x: W.y / WN, y: -W.x / WN };
  return { x1: px(p0.x - 5 * d.x), y1: py(p0.y - 5 * d.y), x2: px(p0.x + 5 * d.x), y2: py(p0.y + 5 * d.y) };
}
function streetPoly(lo: number, hi: number) {
  const a = levelSeg(lo);
  const b = levelSeg(hi);
  return `M${a.x1} ${a.y1} L${a.x2} ${a.y2} L${b.x2} ${b.y2} L${b.x1} ${b.y1} Z`;
}
function lineSeg(l: Line) {
  const p0 = { x: l.n.x * l.c, y: l.n.y * l.c };
  const d = { x: -l.n.y, y: l.n.x };
  return { x1: px(p0.x - 5 * d.x), y1: py(p0.y - 5 * d.y), x2: px(p0.x + 5 * d.x), y2: py(p0.y + 5 * d.y) };
}
/** where each fan line leaves the plot at its upper left: its tick goes there */
const TICKS = FAN.map((l) => {
  const p0 = { x: l.n.x * l.c, y: l.n.y * l.c };
  const d = { x: -l.n.y, y: l.n.x };
  const box = { x0: DW.x0 + 0.25, x1: DW.x1 - 0.25, y0: DW.y0 + 0.25, y1: DW.y1 - 0.25 };
  let lo = -9;
  let hi = 9;
  for (const [pp, dd, a, b] of [
    [p0.x, d.x, box.x0, box.x1],
    [p0.y, d.y, box.y0, box.y1],
  ] as const) {
    if (Math.abs(dd) < 1e-9) continue;
    const t1 = (a - pp) / dd;
    const t2 = (b - pp) / dd;
    lo = Math.max(lo, Math.min(t1, t2));
    hi = Math.min(hi, Math.max(t1, t2));
  }
  const e1 = { x: p0.x + lo * d.x, y: p0.y + lo * d.y };
  const e2 = { x: p0.x + hi * d.x, y: p0.y + hi * d.y };
  return e1.y - e1.x > e2.y - e2.x ? e1 : e2;
});
const RULER_C = { x: 1.45, y: (-SOLVED.b - 1.45 * W.x) / W.y }; // a spot on the centre line with no points near
const RULER_A = toF(RULER_C, -1);
const RULER_B = toF(RULER_C, 1);

// XOR: matching corners are one class (+1, drawn blue), opposite corners the other (−1, amber)
const XOR: Pt[] = [
  { x: -1, y: -1, c: 1 },
  { x: 1, y: 1, c: 1 },
  { x: -1, y: 1, c: -1 },
  { x: 1, y: -1, c: -1 },
];
const k2 = (a: V2, b: V2) => (a.x * b.x + a.y * b.y + 1) ** 2;
const XOR_ALPHA: number[] = (() => {
  const K = XOR.map((a) => XOR.map((b) => k2(a, b)));
  const al = [0.1, 0.1, 0.1, 0.1];
  for (let it = 0; it < 20000; it++) {
    for (let i = 0; i < 4; i++) {
      const gr = 1 - XOR[i].c * al.reduce((s, aj, j) => s + aj * XOR[j].c * K[i][j], 0);
      al[i] = Math.max(0, al[i] + 0.01 * gr);
    }
    const sum = al.reduce((s2, a, i) => s2 + a * XOR[i].c, 0);
    for (let i = 0; i < 4; i++) al[i] = Math.max(0, al[i] - (sum / 4) * XOR[i].c);
  }
  return al;
})(); // all 0.125
const XOR_F = (p: V2) => XOR.reduce((s, q, i) => s + XOR_ALPHA[i] * q.c * k2(q, p), 0);
const XOR_B = XOR.reduce((s, p) => s + (p.c - XOR_F(p)), 0) / 4;
const xorDecision = (p: V2) => XOR_F(p) + XOR_B; // works out to x·y: +1 and −1 exactly at the corners
const CORNER_SCORE = XOR.map((p) => Math.round(xorDecision(p) * 1000) / 1000);
const XR = 1.6;
const XPLOT = { x: 150, y: 70, w: 460, h: 460 };
const XS = XPLOT.w / (2 * XR);
const XCX = XPLOT.x + XPLOT.w / 2;
const XCY = XPLOT.y + XPLOT.h / 2;
const XFN = 92;
const XFIELD = (() => {
  const f = new Float32Array(XFN * XFN);
  for (let r = 0; r < XFN; r++)
    for (let c = 0; c < XFN; c++) {
      const p = { x: -XR + (2 * XR * (c + 0.5)) / XFN, y: XR - (2 * XR * (r + 0.5)) / XFN };
      f[r * XFN + c] = 0.5 - 0.5 * Math.tanh(1.6 * xorDecision(p)); // +1 side painted blue
    }
  return f;
})();
// the decision's level curves: 0 is the two axes, ±1 are hyperbolas through the corners
const hyper = (sx: 1 | -1, sy: 1 | -1) => {
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const x = 1 / XR + ((XR - 1 / XR) * i) / 40;
    const y = 1 / x;
    pts.push(`${i ? 'L' : 'M'}${(XCX + sx * x * XS).toFixed(1)} ${(XCY - sy * y * XS).toFixed(1)}`);
  }
  return pts.join(' ');
};
const CURB_PATHS = [hyper(1, 1), hyper(-1, -1), hyper(-1, 1), hyper(1, -1)];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const L = voice.on.bind(voice);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const plotO = ch('plotO');
  const dotsIn = ch('dotsIn');
  const lbl20 = ch('lbl20');
  const fan = ch('fan');
  const ticks = ch('ticks');
  const rightLbl = ch('rightLbl');
  const closeRed = ch('closeRed');
  const fanDim = ch('fanDim');
  const testO = ch('testO');
  const nudge = ch('nudge');
  const nudgeLbl = ch('nudgeLbl');
  const qO = ch('qO');
  const oneLine = ch('oneLine');
  const street = ch('street');
  const wider = ch('wider');
  const marginLbl = ch('marginLbl');
  const widestLbl = ch('widestLbl');
  const ruler = ch('ruler');
  const widthSb = ch('widthSb');
  const formula = ch('formula');
  const formula2 = ch('formula2');
  const svRing = ch('svRing');
  const svLbl = ch('svLbl');
  const vanish = ch('vanish');
  const countLbl = ch('countLbl');
  const overlap = ch('overlap');
  const springs = ch('springs');
  const softLbl = ch('softLbl');
  const sliderO = ch('sliderO');
  const smallC = ch('smallC');
  const regLbl = ch('regLbl');
  const xorO = ch('xorO');
  const corners = ch('corners');
  const matchLbl = ch('matchLbl');
  const oppLbl = ch('oppLbl');
  const sweep = ch('sweep');
  const sweepO = ch('sweepO');
  const failSb = ch('failSb');
  const kForm = ch('kForm');
  const kLbl = ch('kLbl');
  const lift = ch('lift');
  const sheet = ch('sheet');
  const curves = ch('curves');
  const fieldO = ch('fieldO');
  const plusLbl = ch('plusLbl');
  const minusLbl = ch('minusLbl');
  const fin = ch('fin');
  const fin1 = ch('fin1');
  const fin2 = ch('fin2');
  const fin3 = ch('fin3');
  const D = voice.duration;
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 · twenty points; infinitely many right lines
  tl.tween(plotO, 1, { at: 0.02, dur: 0.6, ease: ease.enter });
  tl.tween(dotsIn, 1, { at: L(0, 'Twenty') - 0.05, dur: 2.2, ease: ease.linear });
  tl.tween(lbl20, 1, { at: L(0, 'two classes') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fan, 1, { at: L(0, 'infinitely') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(ticks, 1, { at: L(0, 'every point') - 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(rightLbl, 1, { at: L(0, 'every point') - 0.05, dur: 0.5, ease: ease.enter });

  // 1 · two lines graze the data; a nudge flips the answer
  tl.tween(lbl20, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  tl.tween(rightLbl, 0, { at: L(1, 'close') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(ticks, 0, { at: L(1, 'close') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(closeRed, 1, { at: L(1, 'uncomfortably') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(fanDim, 1, { at: L(1, 'uncomfortably') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(testO, 1, { at: L(1, 'One nudge') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(nudge, 1, { at: L(1, 'test time') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(nudgeLbl, 1, { at: L(1, 'misfire') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(qO, 1, { at: L(1, 'Which') - 0.05, dur: 0.5, ease: ease.pop });

  // 2 · keep one line; grow the widest street
  const t2 = voice.at(2);
  for (const c of [nudgeLbl, testO, qO]) tl.tween(c, 0, { at: t2, dur: 0.4, ease: ease.move });
  tl.tween(oneLine, 1, { at: L(2, 'support vector') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(street, 1, { at: L(2, 'widest') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(marginLbl, 1, { at: L(2, 'margin') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(widestLbl, 1, { at: L(2, 'both sides') - 0.05, dur: 0.5, ease: ease.enter });

  // 3 · width 1.27, exactly; wider streets hit points
  tl.tween(marginLbl, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(widestLbl, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(ruler, 1, { at: L(3, 'width') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(widthSb, 1, { at: L(3, 'one point two seven') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(formula, 1, { at: L(3, 'one point two seven') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(wider, 1, { at: L(3, 'no wider') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(formula2, 1, { at: L(3, 'keeps') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(wider, 0, { at: L(3, 'outside') - 0.05, dur: 0.6, ease: ease.move });

  // 4 · three points touch the curb; the other seventeen can go
  tl.tween(formula, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(formula2, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(svRing, 1, { at: L(4, 'Only three') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(svLbl, 1, { at: L(4, 'support vectors') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(countLbl, 1, { at: L(4, 'Every other') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(vanish, 1, { at: L(4, 'could vanish') - 0.1, dur: 1.4, ease: ease.linear });

  // 5 · soft margin (a sketch)
  const t5 = voice.at(5);
  for (const c of [svLbl, countLbl, ruler, widthSb]) tl.tween(c, 0, { at: t5, dur: 0.4, ease: ease.move });
  tl.tween(vanish, 0, { at: t5, dur: 0.6, ease: ease.move });
  tl.tween(svRing, 0, { at: t5, dur: 0.4, ease: ease.move });
  tl.tween(overlap, 1, { at: L(5, 'overlaps') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(softLbl, 1, { at: L(5, 'soft margin') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(springs, 1, { at: L(5, 'penalty') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(sliderO, 1, { at: L(5, 'C sets') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(smallC, 1, { at: L(5, 'smaller') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(regLbl, 1, { at: L(5, 'regularization') - 0.3, dur: 0.5, ease: ease.enter });

  // 6 · XOR: no street at all
  const t6 = voice.at(6);
  for (const c of [softLbl, springs, sliderO, regLbl]) tl.tween(c, 0, { at: t6, dur: 0.4, ease: ease.move });
  tl.tween(plotO, 0, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(xorO, 1, { at: t6 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(corners, 1, { at: L(6, 'exclusive') - 0.05, dur: 0.8, ease: ease.linear });
  tl.tween(matchLbl, 1, { at: L(6, 'matching') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(oppLbl, 1, { at: L(6, 'opposite') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sweepO, 1, { at: L(6, 'Sweep') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(sweep, 1, { at: L(6, 'Sweep') - 0.1, dur: voice.end(6) - L(6, 'Sweep') + 1.2, ease: ease.linear });
  tl.tween(failSb, 1, { at: L(6, 'fails') - 0.05, dur: 0.4, ease: ease.enter });

  // 7 · the kernel lifts the corners
  const t7 = voice.at(7);
  tl.tween(sweepO, 0, { at: t7 + 0.7, dur: 0.4, ease: ease.move });
  for (const c of [matchLbl, oppLbl]) tl.tween(c, 0, { at: t7, dur: 0.4, ease: ease.move });
  tl.tween(failSb, 0, { at: L(7, 'Replace') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(kForm, 1, { at: L(7, 'kernel') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(kLbl, 1, { at: L(7, 'Replace') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lift, 1, { at: L(7, 'with a kernel') - 0.05, dur: 1.8, ease: ease.move });
  tl.tween(sheet, 1, { at: L(7, 'flat street') - 0.1, dur: 1.0, ease: ease.move });

  // 8 · project back down: curves, ±1 exactly
  tl.tween(kLbl, 0, { at: L(8, 'project') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(lift, 0, { at: L(8, 'project') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(sheet, 0, { at: L(8, 'project') + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(curves, 1, { at: L(8, 'straight street') - 0.05, dur: 2.0, ease: ease.draw });
  tl.tween(fieldO, 1, { at: L(8, 'split') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(plusLbl, 1, { at: L(8, 'plus one') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(minusLbl, 1, { at: L(8, 'minus one') - 0.05, dur: 0.5, ease: ease.enter });

  // 9 · the two halves
  const t9 = voice.at(9);
  tl.tween(kForm, 0, { at: t9, dur: 0.4, ease: ease.move });
  tl.tween(fin, 1, { at: t9 + 0.1, dur: 1.4, ease: ease.move });
  tl.tween(plotO, 1, { at: t9 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(overlap, 0, { at: t9, dur: 0.1, ease: ease.move });
  tl.tween(smallC, 0, { at: t9, dur: 0.1, ease: ease.move });
  tl.tween(svRing, 1, { at: t9 + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(ruler, 1, { at: t9 + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(fin1, 1, { at: L(9, 'widest street') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(fin2, 1, { at: L(9, 'handful') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(fin3, 1, { at: L(9, 'borrow') - 0.05, dur: 0.6, ease: ease.enter });

  return {
    tl, life, plotO, dotsIn, lbl20, fan, ticks, rightLbl, closeRed, fanDim, testO, nudge, nudgeLbl, qO, oneLine, street,
    wider, marginLbl, widestLbl, ruler, widthSb, formula, formula2, svRing, svLbl, vanish, countLbl, overlap, springs,
    softLbl, sliderO, smallC, regLbl, xorO, corners, matchLbl, oppLbl, sweep, sweepO, failSb, kForm, kLbl, lift, sheet,
    curves, fieldO, plusLbl, minusLbl, fin, fin1, fin2, fin3,
  };
}
const scene = buildScene();

/** a little zigzag spring from a to b */
function spring(a: V2, b: V2, coils = 6, amp = 6) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  let d = `M${a.x} ${a.y}`;
  const n = coils * 2;
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const s = i % 2 ? amp : -amp;
    d += ` L${a.x + dx * u + nx * s} ${a.y + dy * u + ny * s}`;
  }
  return `${d} L${b.x} ${b.y}`;
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const T = g(scene.life) * voice.duration;
  const plotO = g(scene.plotO);
  const fin = smooth(g(scene.fin));
  const fan = g(scene.fan);
  const fanDim = g(scene.fanDim);
  const closeRed = g(scene.closeRed);
  const oneLine = g(scene.oneLine);
  const street = g(scene.street);
  const wider = g(scene.wider);
  const overlap = g(scene.overlap);
  const smallC = g(scene.smallC);
  const springs = g(scene.springs);
  const vanish = g(scene.vanish);
  const svRing = g(scene.svRing);
  const nudge = g(scene.nudge);

  // the street's half width in decision units: grows from 0 to the curbs, a trial push wider, and the soft sketch
  const half = smooth(street) * (1 + 0.27 * smooth(wider)) * (1 + 0.45 * smooth(smallC));
  const pos = POINTS.map((p, i) => (i in STRAYS ? lerpV(p, toF(p, STRAYS[i]), smooth(overlap)) : (p as V2)));
  const inside = POINTS.map((p, i) => p.c * fOf(pos[i]) < half - 1e-3);

  // main plot transform (the closing frame shrinks it to the left half)
  const mS = lerp(1, 0.68, fin);
  const mX = lerp(0, 60 - PLOT.x * 0.68, fin);
  const mY = lerp(0, 76 - PLOT.y * 0.68, fin);
  const mp = (x: number, y: number) => ({ x: mX + mS * x, y: mY + mS * y });
  // XOR transform
  const xO = g(scene.xorO);
  const xS = lerp(1, 0.73, fin);
  const xX = lerp(0, 790 - XPLOT.x * 0.73, fin);
  const xY = lerp(0, 76 - XPLOT.y * 0.73, fin);
  const xp = (x: number, y: number) => ({ x: xX + xS * x, y: xY + xS * y });

  // the lift into the kernel's space: the floor tilts back and each corner rises by x₁·x₂ (shifted up so all clear the page)
  const lift = smooth(g(scene.lift));
  const proj = (x: number, y: number, h: number) => ({
    x: XCX + x * XS + y * XS * 0.42 * lift,
    y: XCY + 95 * lift - y * XS * (1 - 0.62 * lift) - h * lift,
  });
  const HUP = 95;
  const cornerH = (p: Pt) => (1.25 + p.x * p.y) * HUP + 5 * Math.sin(T * 1.9 + p.x * 1.3 + p.y * 2.1);
  const floor = [
    proj(-XR, -XR, 0),
    proj(XR, -XR, 0),
    proj(XR, XR, 0),
    proj(-XR, XR, 0),
  ];
  const sheetH = 1.25 * HUP;
  const sheetO = g(scene.sheet);
  const sheetPts = [proj(-XR, -XR, sheetH), proj(XR, -XR, sheetH), proj(XR, XR, sheetH), proj(-XR, XR, sheetH)];

  // the sweeping line on XOR, and which corners it gets wrong
  const sw = g(scene.sweep);
  const th = Math.PI * 0.18 + sw * Math.PI * 2.3;
  const nrm = { x: Math.cos(th), y: Math.sin(th) };
  const off = 1.25 * Math.sin(sw * Math.PI * 5.2);
  const side = XOR.map((p) => (nrm.x * p.x + nrm.y * p.y - off >= 0 ? 1 : -1));
  const votes = (sd: number) => XOR.reduce((a, p, i) => a + (side[i] === sd ? p.c : 0), 0);
  const labelOf = (sd: number) => (votes(sd) >= 0 ? 1 : -1);
  const xorWrong = XOR.map((p, i) => labelOf(side[i]) !== p.c);
  const sweepO = g(scene.sweepO) * (1 - lift);
  const segX = (() => {
    const p0 = { x: nrm.x * off, y: nrm.y * off };
    const d = { x: -nrm.y, y: nrm.x };
    return { x1: XCX + (p0.x - 4 * d.x) * XS, y1: XCY - (p0.y - 4 * d.y) * XS, x2: XCX + (p0.x + 4 * d.x) * XS, y2: XCY - (p0.y + 4 * d.y) * XS };
  })();

  const lattice = (T * 6) % 32;
  const curves = g(scene.curves);
  const fieldO = g(scene.fieldO);
  const testP = lerpV(TEST_A, TEST_B, smooth(nudge));
  const testF = fOf(testP) + 0.8; // the close line's verdict
  const ruler = g(scene.ruler);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <clipPath id={`${UID}-plot`}>
          <rect x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} rx={16} />
        </clipPath>
        <clipPath id={`${UID}-xplot`}>
          <rect x={XPLOT.x} y={XPLOT.y} width={XPLOT.w} height={XPLOT.h} rx={14} />
        </clipPath>
      </defs>

      {/* ── the twenty points and the street ──────────────────────────── */}
      {plotO > 0.004 && (
        <g opacity={plotO} transform={`translate(${mX} ${mY}) scale(${mS})`}>
          <rect x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} rx={16} fill="#0b1220" fillOpacity={0.6} />
          <g clipPath={`url(#${UID}-plot)`}>
            <g transform={`translate(${lattice - 32} 0)`}>
              <rect x={PLOT.x} y={PLOT.y} width={PLOT.w + 64} height={PLOT.h} fill={`url(#${UID}-lattice)`} />
            </g>
            {/* the street */}
            {half > 0.002 && (
              <g>
                <path d={streetPoly(-half, half)} fill="#dfe8f5" fillOpacity={0.1 + 0.03 * Math.sin(T * 2.2)} />
                {[-half, half].map((v, k) => {
                  const sg = levelSeg(v);
                  return <line key={k} {...sg} stroke={wider > 0.02 ? WRONG : '#dfe8f5'} strokeOpacity={0.85} strokeWidth={2.5} strokeDasharray="12 8" />;
                })}
              </g>
            )}
            {/* the fan of right lines */}
            {fan > 0.004 &&
              FAN.map((l, i) => {
                const u = stag(fan, i, FAN.length, 3);
                if (u <= 0) return null;
                const isClose = CLOSE.includes(i);
                const isMain = i === 0;
                let o = 0.75 * (1 - fanDim * (isClose ? 0 : 0.75));
                if (isMain) o = lerp(o, 1, oneLine);
                else o *= 1 - smooth(oneLine);
                if (o <= 0.004) return null;
                const sg = lineSeg(l);
                const red = isClose ? closeRed : 0;
                const col = red > 0 ? WRONG : isMain && oneLine > 0 ? '#ffffff' : '#c7d5e8';
                const wdt = isMain ? lerp(2, 4, oneLine) : 2 + 2.5 * red * (0.6 + 0.4 * Math.sin(T * 6));
                return <line key={i} {...sg} stroke={col} strokeOpacity={o} strokeWidth={wdt} pathLength={1} strokeDasharray={u < 1 ? `${u} 1` : undefined} />;
              })}
            {/* the ruler across the street */}
            {ruler > 0.004 && street > 0.5 && (
              <g opacity={clamp01(ruler * 2)}>
                <line x1={px(RULER_A.x)} y1={py(RULER_A.y)} x2={lerp(px(RULER_A.x), px(RULER_B.x), ruler)} y2={lerp(py(RULER_A.y), py(RULER_B.y), ruler)} stroke={SCORE} strokeWidth={4} strokeLinecap="round" />
                {[RULER_A, RULER_B].map((p, k) => {
                  const d = { x: (W.y / WN) * 0.12, y: (-W.x / WN) * 0.12 };
                  return <line key={k} x1={px(p.x - d.x)} y1={py(p.y - d.y)} x2={px(p.x + d.x)} y2={py(p.y + d.y)} stroke={SCORE} strokeWidth={4} strokeLinecap="round" opacity={k === 0 ? 1 : clamp01(ruler * 3 - 2)} />;
                })}
              </g>
            )}
          </g>
          <rect x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} rx={16} fill="none" stroke="#9fb4cf" strokeOpacity={0.25} strokeWidth={1.5} />
          {/* springs on points inside the soft street */}
          {springs > 0.004 &&
            POINTS.map((p, i) => {
              if (!inside[i]) return null;
              const foot = toF(pos[i], -p.c * half);
              return <path key={i} d={spring({ x: px(pos[i].x), y: py(pos[i].y) }, { x: px(foot.x), y: py(foot.y) })} fill="none" stroke={WRONG} strokeWidth={2.2} opacity={springs} />;
            })}
          {/* ticks: every fan line is right */}
          {g(scene.ticks) > 0.004 &&
            TICKS.map((t, i) => <Mark key={i} x={px(t.x)} y={py(t.y)} ok size={22} opacity={stag(g(scene.ticks), i, TICKS.length, 3)} />)}
          {/* the points */}
          {POINTS.map((p, i) => {
            const u = stag(g(scene.dotsIn), i, POINTS.length, 6);
            if (u <= 0) return null;
            const isSV = SV.includes(i);
            const order = [...Array(20).keys()].filter((j) => !SV.includes(j)).indexOf(i);
            const gone = isSV ? 0 : stag(vanish, order, 17, 3);
            const o = clamp01(u * 3) * (1 - gone) * (svRing > 0 && !isSV ? 1 - 0.45 * svRing * (1 - fin) : 1);
            const hit = wider > 0.02 && inside[i];
            return (
              <g key={i}>
                <Dot uid={UID} x={px(pos[i].x)} y={py(pos[i].y)} r={13 * Math.min(1, u * 1.4)} cls={p.c === 1 ? 'amber' : 'blue'} opacity={o} />
                {isSV && svRing > 0.004 && <circle cx={px(pos[i].x)} cy={py(pos[i].y)} r={21 + 2 * Math.sin(T * 3 + i)} fill="none" stroke="#ffffff" strokeWidth={3.5} opacity={svRing} />}
                {hit && <circle cx={px(pos[i].x)} cy={py(pos[i].y)} r={20} fill="none" stroke={WRONG} strokeWidth={3.5} opacity={smooth(wider)} />}
              </g>
            );
          })}
          {/* the test point */}
          {g(scene.testO) > 0.004 && (
            <g opacity={g(scene.testO)}>
              <circle cx={px(testP.x)} cy={py(testP.y)} r={13} fill={testF > 0 ? AMBER : BLUE} />
              <circle cx={px(testP.x)} cy={py(testP.y)} r={13} fill="none" stroke="#ffffff" strokeWidth={4} />
              {nudge > 0.02 && nudge < 0.98 && (
                <line x1={px(TEST_A.x)} y1={py(TEST_A.y)} x2={px(testP.x)} y2={py(testP.y)} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} strokeDasharray="4 5" />
              )}
            </g>
          )}
        </g>
      )}

      {/* main plot labels, screen space */}
      <Fade o={plotO * (1 - fin)}>
        <Note x={PLOT.x + 4} y={PLOT.y + PLOT.h + 28} text={smallC > 0.01 || overlap > 0.01 ? 'our own example data; the soft street is a sketch, not data' : 'our own example data'} opacity={clamp01(g(scene.dotsIn) * 3)} />
      </Fade>
      <Label x={700} y={200} text="20 points, 2 classes" size={34} color={INK} anchor="start" weight={700} opacity={g(scene.lbl20)} />
      <Label x={700} y={290} text="every line here is right" size={32} color={RIGHT} anchor="start" weight={700} opacity={g(scene.rightLbl)} />
      <Label x={700} y={250} text="a nudge of noise flips the answer" size={30} color={WRONG} anchor="start" weight={700} opacity={g(scene.nudgeLbl)} />
      <Label x={960} y={450} text="?" size={130} color={INK} weight={800} opacity={g(scene.qO)} />
      {(() => {
        // the margin brace sits beside the ruler spot, outside the street
        const a = { x: px(RULER_A.x) + 40, y: py(RULER_A.y) };
        return (
          <g>
            <Label x={700} y={250} text="margin = the empty street" size={32} color={INK} anchor="start" weight={700} opacity={g(scene.marginLbl)} />
            <Label x={700} y={300} text="widest street wins" size={32} color={SCORE} anchor="start" weight={700} opacity={g(scene.widestLbl)} />
            {g(scene.marginLbl) > 0.004 && (
              <line x1={a.x} y1={a.y} x2={700 - 12} y2={240} stroke={INK} strokeOpacity={0.35 * g(scene.marginLbl)} strokeWidth={2} />
            )}
          </g>
        );
      })()}
      <Scoreboard label="street width" value={WIDTH} opacity={g(scene.widthSb) * (1 - fin)} />
      {ruler > 0.004 && fin < 0.5 && (
        <Label x={px(RULER_B.x) + 18} y={py(RULER_B.y) + 6} text={WIDTH} size={34} color={SCORE} anchor="start" weight={750} opacity={ruler * plotO * (1 - fin * 2)} />
      )}
      <Label x={700} y={290} text={`width = 2 ÷ ${WNORM} = ${WIDTH}`} size={32} color={INK} anchor="start" weight={700} opacity={g(scene.formula)} />
      <Label x={700} y={340} text="max 2/‖w‖, every point outside" size={28} color={SOFT} anchor="start" opacity={g(scene.formula2)} />
      <Label x={700} y={400} text="wider: hits points" size={30} color={WRONG} anchor="start" weight={700} opacity={smooth(wider)} />
      <Label x={700} y={290} text="support vector = a point on the curb" size={30} color={INK} anchor="start" weight={700} opacity={g(scene.svLbl)} />
      <Label x={700} y={340} text="3 of 20 · 20 − 3 = 17 not needed" size={30} color={SOFT} anchor="start" weight={650} opacity={g(scene.countLbl)} />
      <Label x={700} y={200} text="soft margin: some points allowed in" size={30} color={INK} anchor="start" weight={700} opacity={g(scene.softLbl)} />
      <Label x={700} y={245} text="each one pays a penalty" size={28} color={WRONG} anchor="start" weight={650} opacity={g(scene.springs)} />
      <Label x={700} y={540} text="smaller C = more regularization" size={28} color={SCORE} anchor="start" weight={700} opacity={g(scene.regLbl)} />
      {g(scene.sliderO) > 0.004 && (
        <g opacity={g(scene.sliderO)}>
          <Label x={760} y={310} text="C" size={36} color={SCORE} weight={750} />
          <line x1={760} y1={330} x2={760} y2={490} stroke="#9fb4cf" strokeOpacity={0.4} strokeWidth={6} strokeLinecap="round" />
          <circle cx={760} cy={lerp(346, 474, smooth(smallC))} r={14} fill={SCORE} />
          <Label x={790} y={356} text="big: strict" size={24} color={DIM} anchor="start" />
          <Label x={790} y={484} text="small: wide street" size={24} color={DIM} anchor="start" />
        </g>
      )}

      {/* ── XOR ───────────────────────────────────────────────────────── */}
      {xO > 0.004 && (
        <g opacity={xO} transform={`translate(${xX} ${xY}) scale(${xS})`}>
          {/* floor (the page) */}
          <path d={`M${floor.map((p) => `${p.x} ${p.y}`).join(' L')} Z`} fill="#0b1220" fillOpacity={0.6} stroke="#9fb4cf" strokeOpacity={0.3} strokeWidth={1.5} />
          {lift < 0.01 && (
            <g clipPath={`url(#${UID}-xplot)`}>
              <g transform={`translate(${lattice - 32} 0)`}>
                <rect x={XPLOT.x} y={XPLOT.y} width={XPLOT.w + 64} height={XPLOT.h} fill={`url(#${UID}-lattice)`} />
              </g>
            </g>
          )}
          {fieldO > 0.004 && lift < 0.01 && (
            <CanvasLayer state={s} x={XPLOT.x} y={XPLOT.y} width={XPLOT.w} height={XPLOT.h} draw={(ctx) => paintField(ctx, XFIELD, XFN, XFN, { x: 0, y: 0, w: XPLOT.w, h: XPLOT.h }, fieldO * 0.8)} />
          )}
          {/* the sweeping line */}
          {sweepO > 0.004 && (
            <g clipPath={`url(#${UID}-xplot)`} opacity={sweepO}>
              <line {...segX} stroke="#ffffff" strokeWidth={3.5} />
            </g>
          )}
          {/* curves: the kernel street projected back down */}
          {curves > 0.004 && lift < 0.01 && (
            <g>
              {CURB_PATHS.map((d, i) => (
                <path key={i} d={d} fill="none" stroke="#dfe8f5" strokeWidth={2.5} strokeDasharray="10 7" strokeOpacity={0.9} opacity={curves} />
              ))}
              <path
                d={`M${XCX} ${XPLOT.y} V${XPLOT.y + XPLOT.h} M${XPLOT.x} ${XCY} H${XPLOT.x + XPLOT.w}`}
                fill="none"
                stroke="#f2f2f2"
                strokeWidth={4}
                pathLength={1}
                strokeDasharray={curves < 1 ? `${curves} 1` : undefined}
              />
            </g>
          )}
          {/* the sheet that separates the lifted corners */}
          {sheetO > 0.004 && lift > 0.05 && (
            <path d={`M${sheetPts.map((p) => `${p.x} ${p.y}`).join(' L')} Z`} fill="#ffffff" fillOpacity={0.16 * sheetO} stroke="#ffffff" strokeOpacity={0.8 * sheetO} strokeWidth={2.5} />
          )}
          {/* the four corners */}
          {XOR.map((p, i) => {
            const u = stag(g(scene.corners), i, 4, 1.5);
            if (u <= 0) return null;
            const base = proj(p.x, p.y, 0);
            const top = proj(p.x, p.y, cornerH(p));
            return (
              <g key={i}>
                {lift > 0.02 && <line x1={base.x} y1={base.y} x2={top.x} y2={top.y} stroke={p.c === 1 ? BLUE : AMBER} strokeOpacity={0.6} strokeWidth={2.5} strokeDasharray="5 5" />}
                {lift > 0.02 && <ellipse cx={base.x} cy={base.y} rx={12} ry={5} fill="#000" fillOpacity={0.4 * lift} />}
                <Dot uid={UID} x={top.x} y={top.y} r={20 * Math.min(1, u * 1.3)} cls={p.c === 1 ? 'blue' : 'amber'} opacity={clamp01(u * 3)} />
                {sweepO > 0.05 && xorWrong[i] && <circle cx={top.x} cy={top.y} r={29} fill="none" stroke={WRONG} strokeWidth={4} opacity={sweepO} />}
                {curves > 0.5 && lift < 0.01 && <circle cx={top.x} cy={top.y} r={29} fill="none" stroke="#ffffff" strokeWidth={3} opacity={clamp01(curves * 2 - 1)} />}
              </g>
            );
          })}
          {sweepO > 0.004 && <Mark x={XCX + nrm.x * off * XS} y={XCY - nrm.y * off * XS} ok={false} size={30} opacity={sweepO} />}
          {/* the height axis in the lifted view */}
          {lift > 0.05 && (
            <g opacity={lift}>
              {(() => {
                const a = proj(-XR, XR, 0);
                const b = proj(-XR, XR, 2.5 * HUP);
                return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#9fb4cf" strokeWidth={2.5} />;
              })()}
            </g>
          )}
        </g>
      )}
      {/* XOR labels, screen space */}
      {(() => {
        const lab = (p: Pt, k: number) => {
          const q = proj(p.x * 1.32, p.y * 1.32, 0);
          const sp = xp(q.x, q.y + 10);
          return <Label key={k} x={sp.x} y={sp.y} text={CORNER_SCORE[k] > 0 ? `+${CORNER_SCORE[k]}` : `−${Math.abs(CORNER_SCORE[k])}`} size={34} color={p.c === 1 ? '#b4d3f2' : '#ffe0a0'} weight={800} opacity={xO * (p.c === 1 ? g(scene.plusLbl) : g(scene.minusLbl))} />;
        };
        const ax = proj(-XR, XR, 2.5 * HUP);
        return (
          <g>
            {XOR.map((p, k) => lab(p, k))}
            <Label x={ax.x + 14} y={ax.y + 8} text="height = x₁ × x₂" size={26} color={SOFT} anchor="start" opacity={xO * lift} />
          </g>
        );
      })()}
      <Label x={690} y={200} text="XOR: matching corners together" size={30} color={INK} anchor="start" weight={700} opacity={g(scene.matchLbl)} />
      <Label x={690} y={245} text="opposite corners apart" size={30} color={SOFT} anchor="start" weight={650} opacity={g(scene.oppLbl)} />
      <Scoreboard label="lines that separate" value="0" color={WRONG} opacity={g(scene.failSb)} y={440} size={96} />
      {g(scene.kForm) > 0.004 && <MathLabel tex={String.raw`k(\mathbf{x},\mathbf{y}) = (\mathbf{x}\cdot\mathbf{y} + 1)^2`} x={960} y={150} fontSize={44} color="#dfe8f5" opacity={g(scene.kForm)} />}
      <Label x={960} y={260} text="kernel = the dot product, replaced" size={28} color={SOFT} opacity={g(scene.kLbl)} />
      <Label x={960} y={380} text="+1 where both signs match (blue)" size={30} color="#b4d3f2" weight={700} opacity={g(scene.plusLbl) * (1 - fin)} />
      <Label x={960} y={430} text="−1 where they differ (amber)" size={30} color="#ffe0a0" weight={700} opacity={g(scene.minusLbl) * (1 - fin)} />

      {/* ── the closing two halves ───────────────────────────────────── */}
      {fin > 0.004 && (
        <g>
          {(() => {
            const r = mp(px(RULER_B.x) + 18, py(RULER_B.y) + 6);
            return <Label x={r.x} y={r.y} text={WIDTH} size={28} color={SCORE} anchor="start" weight={750} opacity={fin * ruler} />;
          })()}
          <Label x={60 + (PLOT.w * 0.68) / 2} y={466} text="widest street" size={34} color={INK} weight={750} opacity={g(scene.fin1)} />
          <Label x={60 + (PLOT.w * 0.68) / 2} y={508} text="3 points carry it" size={30} color={SOFT} weight={650} opacity={g(scene.fin2)} />
          <Label x={790 + (XPLOT.w * 0.73) / 2} y={466} text="kernel: borrow a street" size={34} color={INK} weight={750} opacity={g(scene.fin3)} />
          <rect x={44} y={60} width={PLOT.w * 0.68 + 32} height={PLOT.h * 0.68 + 32} rx={20} fill="none" stroke="#ffffff" strokeOpacity={0.5 * g(scene.fin1) * (1 - 0.6 * g(scene.fin3))} strokeWidth={2} />
          <rect x={774} y={60} width={XPLOT.w * 0.73 + 32} height={XPLOT.h * 0.73 + 32} rx={20} fill="none" stroke="#ffffff" strokeOpacity={0.5 * g(scene.fin3)} strokeWidth={2} />
        </g>
      )}
    </g>
  );
}

function lerpV(a: V2, b: V2, u: number): V2 {
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}

export const vizScene = () => scene;

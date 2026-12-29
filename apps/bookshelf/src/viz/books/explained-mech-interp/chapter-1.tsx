// Mechanistic Interpretability, chapter 1: 240 real activation vectors in one disc; a trained probe turns the view until they fall into two clouds.
import { MathLabel, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arrow,
  Check,
  DEG,
  DIM,
  DOT_GREY,
  FCOL,
  ORANGE,
  PLANTED,
  PROBE,
  Plane,
  RIGHT,
  SOFT,
  Seal,
  TEAL,
  TEAL_LIT,
  Txt,
  WRONG,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);

// ── the data: 240 activation vectors in 8 dimensions ──────────────────────
// Half carry a hidden attribute, added as +1.6 along one planted unit vector; all get
// gaussian noise of spread 0.5. A logistic-regression probe is trained for real
// (12000 full-batch steps, weight decay 1.0): cosine 0.993 with the planted vector, 227 of 240 right.
const D = 8;
const N = 240;
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const norm = (a: number[]) => Math.sqrt(dot(a, a));
const unit = (a: number[]) => {
  const n = norm(a);
  return a.map((v) => v / n);
};

const g = gaussian(mulberry32(5));
const vA = Array.from({ length: D }, () => g());
const TRUE_DIR = unit(vA);
const X: number[][] = [];
const Y: number[] = [];
for (let i = 0; i < N; i++) {
  const y = i % 2;
  const x = Array.from({ length: D }, () => g() * 0.5);
  if (y) for (let d = 0; d < D; d++) x[d] += 1.6 * TRUE_DIR[d];
  X.push(x);
  Y.push(y);
}

const PROBE_FIT = (() => {
  const w = new Array(D).fill(0);
  let b = 0;
  for (let it = 0; it < 12000; it++) {
    const gw = new Array(D).fill(0);
    let gb = 0;
    for (let i = 0; i < N; i++) {
      const p = 1 / (1 + Math.exp(-(dot(w, X[i]) + b)));
      const e = p - Y[i];
      for (let d = 0; d < D; d++) gw[d] += e * X[i][d];
      gb += e;
    }
    for (let d = 0; d < D; d++) w[d] -= (0.2 / N) * (gw[d] + 1.0 * w[d]);
    b -= (0.2 / N) * gb;
  }
  const cos = dot(w, TRUE_DIR) / norm(w);
  const right = X.map((x, i) => (dot(w, x) + b > 0 ? 1 : 0) === Y[i]);
  return { w, b, cos, right, acc: right.filter(Boolean).length };
})();
const W_HAT = unit(PROBE_FIT.w);
const COS_TXT = PROBE_FIT.cos.toFixed(3); // "0.993"
const ACC = PROBE_FIT.acc; // 227
const WRONG_N = N - ACC; // 13
const ANGLE = Math.acos(PROBE_FIT.cos) / DEG; // the angle between probe and planted

// Two orthonormal views of the same 8-D space: an arbitrary one, and one whose first axis is the probe.
const g2 = gaussian(mulberry32(124));
const rA = Array.from({ length: D }, () => g2());
const rB = Array.from({ length: D }, () => g2());
const A1 = unit(rA);
const A2 = unit(rB.map((v, i) => v - dot(rB, A1) * A1[i]));
const P1 = W_HAT;
const P2 = unit(A2.map((v, i) => v - dot(A2, P1) * P1[i]));
const MEAN = Array.from({ length: D }, (_, d) => X.reduce((s, x) => s + x[d], 0) / N);
const XC = X.map((x) => x.map((v, d) => v - MEAN[d]));

/** the view basis part-way through the turn (u = 0 arbitrary, 1 probe), kept orthonormal */
function viewBasis(u: number): [number[], number[]] {
  const e1 = unit(A1.map((v, i) => lerp(v, P1[i], u)));
  const f = A2.map((v, i) => lerp(v, P2[i], u));
  const e2 = unit(f.map((v, i) => v - dot(f, e1) * e1[i]));
  return [e1, e2];
}

// ── the stage ─────────────────────────────────────────────────────────────
const CX = 470;
const CY = 300;
const R = 248;
const SC = 100; // px per unit of activation
const ARROW_L = 282; // a unit direction, drawn
const RX = 1240; // right edge of the right-hand column
const BOUND = (-PROBE_FIT.b / norm(PROBE_FIT.w) - dot(MEAN, P1)) * SC; // probe boundary, px from centre

const VIEW_A = XC.map((x) => [dot(x, A1), dot(x, A2)]);
const VIEW_P = XC.map((x) => [dot(x, P1), dot(x, P2)]);
const PHI_A = Math.atan2(dot(W_HAT, A2), dot(W_HAT, A1)) / DEG; // probe direction seen in the arbitrary view
const LEN_A = Math.hypot(dot(W_HAT, A1), dot(W_HAT, A2));
const PLANT_UP = dot(TRUE_DIR, P2) >= 0 ? 1 : -1;

// one dot that drops its line onto the probe axis: a right orange dot high above the axis
const DROP_I = (() => {
  let best = 1;
  for (let i = 1; i < N; i += 2) if (PROBE_FIT.right[i] && VIEW_P[i][0] > 0.9 && VIEW_P[i][1] > VIEW_P[best][1]) best = i;
  return best;
})();

// number columns for the opening: real vectors from the data
const COLS = 6;
const COL_HI = 4; // the column that stops in the middle
const COL_X = (c: number, scroll: number) => CX + 330 + c * 240 - scroll;
const SCROLL_END = 330 + COL_HI * 240;
const order = Array.from({ length: N }, (_, i) => i);
const rr = mulberry32(77);
for (let i = N - 1; i > 0; i--) {
  const j = Math.floor(rr() * (i + 1));
  [order[i], order[j]] = [order[j], order[i]];
}
const ARRIVE = new Array(N).fill(0); // arrival rank of each dot
// the vector that stops in the middle arrives first
const HI_I = order[COL_HI];
order.splice(COL_HI, 1);
order.unshift(HI_I);
order.forEach((i, k) => (ARRIVE[i] = k));
const COL_VEC = (c: number) => X[c === COL_HI ? HI_I : order[(c * 31 + 7) % N]];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  const colsIn = tl.channel('colsIn', 0);
  const scroll = tl.channel('scroll', 230);
  const blk = tl.channel('blk', 1);
  const clean = tl.channel('clean', 0);
  const colHi = tl.channel('colHi', 0);
  const collapse = tl.channel('collapse', 0);
  const pour = tl.channel('pour', 0);
  const disc = tl.channel('disc', 0);
  const axes = tl.channel('axes', 0);
  const toyLbl = tl.channel('toyLbl', 0);
  const blobPulse = tl.channel('blobPulse', 0);
  const split = tl.channel('split', 0);
  const twinkA = tl.channel('twinkA', 0);
  const twinkB = tl.channel('twinkB', 0);
  const qmark = tl.channel('qmark', 0);
  const color = tl.channel('color', 0);
  const arb = tl.channel('arb', 0);
  const countsOut = tl.channel('countsOut', 0);
  const cand = tl.channel('cand', 0);
  const ang = tl.channel('ang', 150);
  const len = tl.channel('len', 205);
  const probeOn = tl.channel('probeOn', 0);
  const steps = tl.channel('steps', 0);
  const line = tl.channel('line', 0);
  const formula = tl.channel('formula', 0);
  const tick = tl.channel('tick', 0);
  const rot = tl.channel('rot', 0);
  const horiz = tl.channel('horiz', 0);
  const same = tl.channel('same', 0);
  const planted = tl.channel('planted', 0);
  const plantLbl = tl.channel('plantLbl', 0);
  const arc = tl.channel('arc', 0);
  const num = tl.channel('num', 0);
  const gloss = tl.channel('gloss', 0);
  const bound = tl.channel('bound', 0);
  const acc = tl.channel('acc', 0);
  const wrongs = tl.channel('wrongs', 0);
  const drop = tl.channel('drop', 0);
  const tool = tl.channel('tool', 0);
  const dim = tl.channel('dim', 1);
  const seal1 = tl.channel('seal1', 0);
  const seal2 = tl.channel('seal2', 0);
  const interv = tl.channel('interv', 0);
  const lblsOff = tl.channel('lblsOff', 0);
  const teaser = tl.channel('teaser', 0);

  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // 0 · lists of numbers → dots → the plane
  tl.tween(colsIn, 1, { at: 0, dur: 0.4, ease: ease.enter });
  tl.tween(scroll, SCROLL_END, { at: 0, dur: voice.on(0, 'activation vectors'), ease: (u: number) => 1 - Math.pow(1 - u, 1.7) });
  tl.tween(colHi, 1, { at: voice.on(0, 'activation vectors') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(collapse, 1, { at: voice.after(0, 'vectors') + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(colHi, 0, { at: voice.after(0, 'vectors') + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(disc, 1, { at: 0, dur: 1.4, ease: ease.draw });
  tl.tween(pour, 1, { at: voice.on(0, 'two hundred forty'), dur: 2.9, ease: ease.linear });
  tl.tween(toyLbl, 1, { at: voice.on(0, 'toy model'), dur: 0.5, ease: ease.enter });
  tl.tween(axes, 1, { at: voice.on(0, 'projected'), dur: 0.9, ease: ease.draw });

  // 1 · a blob; half have the attribute
  tl.tween(blobPulse, 1, { at: voice.on(1, 'blob'), dur: 1.4, ease: ease.linear });
  tl.tween(toyLbl, 0, { at: voice.on(1, 'half'), dur: 0.4, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(1, 'half'), dur: 0.9, ease: ease.move });
  tl.tween(twinkA, 1, { at: voice.on(1, 'half'), dur: 1.6, ease: ease.linear });
  tl.tween(twinkB, 1, { at: voice.on(1, 'half#2'), dur: 1.6, ease: ease.linear });
  tl.tween(qmark, 1, { at: voice.on(1, 'Can we find'), dur: 0.5, ease: ease.pop });
  tl.tween(qmark, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });

  // 2 · colour by the truth; still a blob; a feature is a direction
  tl.tween(color, 1, { at: voice.on(2, 'Color'), dur: 1.3, ease: ease.linear });
  tl.tween(arb, 1, { at: voice.on(2, 'two arbitrary'), dur: 0.6, ease: ease.enter });
  tl.tween(cand, 1, { at: voice.on(2, 'features are directions'), dur: 0.7, ease: ease.enter });
  tl.tween(ang, 205, { at: voice.on(2, 'hunt'), dur: voice.on(3, 'linear') - voice.on(2, 'hunt'), ease: ease.linear });

  // 3 · the linear probe, trained for real
  const tProbe = voice.on(3, 'linear probe');
  tl.tween(countsOut, 1, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(probeOn, 1, { at: tProbe, dur: 0.6, ease: ease.enter });
  const tSettle = voice.on(3, 'trained for real') + 0.2;
  tl.tween(ang, 480, { at: tProbe, dur: tSettle - tProbe - 1.0, ease: ease.linear });
  tl.tween(ang, 360 + PHI_A, { at: tSettle - 1.0, dur: 1.6, ease: ease.move });
  tl.tween(len, LEN_A * ARROW_L, { at: tSettle - 1.0, dur: 1.6, ease: ease.move });
  tl.tween(steps, 12000, { at: tProbe, dur: tSettle + 0.6 - tProbe, ease: ease.linear });
  tl.tween(line, 1, { at: voice.on(3, 'some line'), dur: 1.0, ease: ease.draw });
  tl.tween(formula, 1, { at: voice.on(3, 'some line'), dur: 0.6, ease: ease.enter });

  // 4 · it succeeds; turn the view
  tl.tween(tick, 1, { at: voice.on(4, 'succeeds') - 0.1, dur: 0.6, ease: ease.pop });
  const tRot = voice.on(4, 'Rotate');
  tl.tween(formula, 0, { at: tRot, dur: 0.5, ease: ease.enter });
  tl.tween(blk, 0, { at: tRot, dur: 0.5, ease: ease.enter });
  tl.tween(rot, 1, { at: tRot, dur: voice.after(4, 'clouds') - 0.2 - tRot, ease: ease.move });
  tl.tween(horiz, 1, { at: voice.on(4, 'horizontal axis'), dur: 0.6, ease: ease.enter });
  tl.tween(line, 0, { at: voice.after(4, 'clouds'), dur: 0.6, ease: ease.enter });
  tl.tween(same, 1, { at: voice.on(4, 'Nothing moved'), dur: 0.6, ease: ease.enter });

  // 5 · the planted direction, cosine 0.993
  tl.tween(horiz, 0, { at: voice.on(5, 'planted') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(same, 0, { at: voice.on(5, 'planted') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(planted, 1, { at: voice.on(5, 'planted'), dur: 1.0, ease: ease.draw });
  tl.tween(plantLbl, 1, { at: voice.on(5, 'known unit vector'), dur: 0.5, ease: ease.enter });
  tl.tween(arc, 1, { at: voice.on(5, 'cosine'), dur: 0.7, ease: ease.draw });
  tl.tween(gloss, 1, { at: voice.on(5, 'cosine'), dur: 0.5, ease: ease.enter });
  tl.tween(num, 1, { at: voice.on(5, 'zero point nine'), dur: 0.7, ease: ease.pop });

  // 6 · 227 of 240, one dot product
  const tAcc = voice.at(6);
  tl.tween(bound, 1, { at: tAcc, dur: 0.9, ease: ease.draw });
  tl.tween(acc, 1, { at: tAcc, dur: voice.after(6, 'forty') - tAcc, ease: ease.linear });
  tl.tween(wrongs, 1, { at: voice.on(6, 'classified'), dur: 0.6, ease: ease.pop });
  tl.tween(drop, 1, { at: voice.on(6, 'single dot product'), dur: 0.9, ease: ease.draw });
  tl.tween(tool, 1, { at: voice.on(6, 'first tool'), dur: 0.6, ease: ease.enter });

  // 7 · readable is not used
  tl.tween(num, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(tool, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(drop, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(lblsOff, 1, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(dim, 0.62, { at: voice.on(7, 'careful'), dur: 0.8, ease: ease.move });
  tl.tween(seal1, 1, { at: voice.on(7, 'present and readable'), dur: 0.6, ease: ease.pop });
  tl.tween(seal2, 1, { at: voice.on(7, 'does not prove'), dur: 0.6, ease: ease.pop });
  tl.tween(interv, 1, { at: voice.on(7, 'intervention'), dur: 0.8, ease: ease.draw });

  // 8 · the clean frame, and a teaser
  const t8 = voice.at(8);
  for (const ch of [seal1, seal2, interv]) tl.tween(ch, 0, { at: t8, dur: 0.5, ease: ease.enter });
  tl.tween(dim, 1, { at: t8, dur: 0.8, ease: ease.move });
  tl.tween(clean, 1, { at: t8, dur: 0.7, ease: ease.enter });
  tl.tween(lblsOff, 0, { at: t8 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(num, 1, { at: t8 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(gloss, 1, { at: t8 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(teaser, 1, { at: voice.on(8, 'cram') - 0.1, dur: 0.7, ease: ease.move });

  return {
    tl, life, colsIn, scroll, blk, clean, colHi, collapse, pour, disc, axes, toyLbl, blobPulse, split, twinkA, twinkB, qmark, color, arb,
    countsOut, cand, ang, len, probeOn, steps, line, formula, tick, rot, horiz, same, planted, plantLbl, arc, num, gloss,
    bound, acc, wrongs, drop, tool, dim, seal1, seal2, interv, lblsOff, teaser,
  };
}
const scene = buildScene();

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const colsIn = s.get(scene.colsIn);
  const scroll = s.get(scene.scroll);
  const blk = s.get(scene.blk);
  const clean = s.get(scene.clean);
  const colHi = s.get(scene.colHi);
  const collapse = s.get(scene.collapse);
  const pour = s.get(scene.pour);
  const disc = s.get(scene.disc);
  const axes = s.get(scene.axes);
  const toyLbl = s.get(scene.toyLbl);
  const blobPulse = s.get(scene.blobPulse);
  const split = s.get(scene.split);
  const twinkA = s.get(scene.twinkA);
  const twinkB = s.get(scene.twinkB);
  const qmark = s.get(scene.qmark);
  const color = s.get(scene.color);
  const arb = s.get(scene.arb);
  const countsOut = s.get(scene.countsOut);
  const cand = s.get(scene.cand);
  const ang = s.get(scene.ang);
  const len = s.get(scene.len);
  const probeOn = s.get(scene.probeOn);
  const steps = s.get(scene.steps);
  const line = s.get(scene.line);
  const formula = s.get(scene.formula);
  const tick = s.get(scene.tick);
  const rot = s.get(scene.rot);
  const horiz = s.get(scene.horiz);
  const same = s.get(scene.same);
  const planted = s.get(scene.planted);
  const plantLbl = s.get(scene.plantLbl);
  const arc = s.get(scene.arc);
  const num = s.get(scene.num);
  const gloss = s.get(scene.gloss);
  const bound = s.get(scene.bound);
  const acc = s.get(scene.acc);
  const wrongs = s.get(scene.wrongs);
  const drop = s.get(scene.drop);
  const tool = s.get(scene.tool);
  const dim = s.get(scene.dim);
  const seal1 = s.get(scene.seal1);
  const seal2 = s.get(scene.seal2);
  const interv = s.get(scene.interv);
  const lblsOff = s.get(scene.lblsOff);
  const teaser = s.get(scene.teaser);

  // the view: arbitrary → probe
  const [e1, e2] = rot > 0 && rot < 1 ? viewBasis(rot) : [null, null];
  const coord = (i: number): [number, number] => {
    if (rot <= 0) return [VIEW_A[i][0], VIEW_A[i][1]];
    if (rot >= 1 || !e1 || !e2) return [VIEW_P[i][0], VIEW_P[i][1]];
    return [dot(XC[i], e1), dot(XC[i], e2)];
  };

  // the probe arrow, in screen degrees (counter-clockwise, up is positive)
  let arrowAng = ang;
  let arrowLen = len;
  if (rot > 0) {
    const [b1, b2] = rot >= 1 || !e1 || !e2 ? [P1, P2] : [e1, e2];
    arrowAng = Math.atan2(dot(W_HAT, b2), dot(W_HAT, b1)) / DEG;
    arrowLen = Math.hypot(dot(W_HAT, b1), dot(W_HAT, b2)) * ARROW_L;
  }
  const ar = arrowAng * DEG;
  const tipX = CX + Math.cos(ar) * arrowLen;
  const tipY = CY - Math.sin(ar) * arrowLen;
  const spin = life * 1.6 - (rot > 0 ? smooth(rot) * PHI_A : 0);

  // dots
  const nArrived = pour;
  const dots = [];
  const rings = [];
  const accN = Math.round(acc * ACC);
  for (let i = 0; i < N; i++) {
    const k = ARRIVE[i];
    const start = (k / N) * 0.78;
    const u = clamp01((nArrived - start) / 0.22);
    if (u <= 0) continue;
    const [c1, c2] = coord(i);
    const wob = 1.3;
    const tx = CX + c1 * SC + Math.sin(life * 0.9 + i * 1.7) * wob;
    const ty = CY - c2 * SC + Math.cos(life * 0.8 + i * 2.3) * wob;
    const sx = i === HI_I ? CX : 1300;
    const sy = i === HI_I ? 300 : 430 + ((k % 9) - 4) * 12;
    const e = smooth(u);
    const x = lerp(sx, tx, e);
    const y = lerp(sy, ty, e) - (i === HI_I ? 0 : Math.sin(Math.PI * e) * 30);
    const cu = stag(color, (i * 37) % N, N, 40);
    const fill = Y[i] ? mix(DOT_GREY, ORANGE, cu) : mix(DOT_GREY, TEAL, cu);
    const tw = Y[i] ? bump(twinkA) : bump(twinkB);
    const rad = 5.2 * (u < 1 ? 0.6 + 0.4 * e : 1) * (1 + tw * 0.55);
    dots.push(<circle key={i} cx={x} cy={y} r={rad} fill={fill} stroke={tw > 0.05 ? '#ffffff' : '#05080f'} strokeWidth={tw > 0.05 ? 1.5 * tw : 0.8} strokeOpacity={tw > 0.05 ? tw : 0.5} />);
    if (acc > 0 && PROBE_FIT.right[i]) {
      // right ones get a thin green ring, in order of the counter
      const rank = (i * 53) % N;
      if (rank / N < accN / ACC && clean < 1) rings.push(<circle key={`r${i}`} cx={x} cy={y} r={8} fill="none" stroke={RIGHT} strokeWidth={1.4} opacity={0.55 * (1 - clean)} />);
    }
    if (wrongs > 0 && clean < 1 && !PROBE_FIT.right[i]) rings.push(<circle key={`w${i}`} cx={x} cy={y} r={10.5 * (0.6 + 0.4 * wrongs)} fill="none" stroke={WRONG} strokeWidth={3} opacity={wrongs * (1 - clean)} />);
  }
  const arrived = Math.round(clamp01((pour - 0.22) / 0.78) * N);

  // number columns of the opening: a conveyor of real vectors, one stopping in the middle
  const cols = [];
  if (pour < 0.06) {
    for (let c = 0; c < COLS; c++) {
      const x0 = COL_X(c, scroll);
      const win = clamp01(1 - (Math.abs(x0 - CX) - 120) / 80);
      if (win <= 0) continue;
      const vec = COL_VEC(c);
      const k = c === COL_HI ? smooth(collapse) : 0;
      const hi = c === COL_HI ? colHi : 0;
      cols.push(
        <g key={c} opacity={colsIn * (c === COL_HI ? win : win * (1 - smooth(collapse)))}>
          {k < 1 &&
            vec.map((val, d) => {
              const y0 = 300 + (d - 3.5) * 40;
              return (
                <text key={d} x={x0} y={lerp(y0, 300, k) + 10} textAnchor="middle" fontSize={32 * (1 - k * 0.85)} fill={mix('#9fb0c6', '#ffffff', hi)} fontFamily={mono} fontWeight={500} opacity={1 - k}>
                  {val >= 0 ? `+${val.toFixed(2)}` : val.toFixed(2)}
                </text>
              );
            })}
          {k > 0 && <circle cx={x0} cy={300} r={5.2 * k} fill={DOT_GREY} />}
        </g>,
      );
    }
  }
  const hiX = COL_X(COL_HI, scroll);

  const countsU = split * (1 - countsOut);
  const disp240 = 1 - split;
  const probeCol = mix('#e8eef6', PROBE, probeOn);
  const showArrow = cand > 0;
  const lblU = 1 - lblsOff;
  const fullAxis = rot >= 1;

  // the planted arrow: the same angle away from the probe as their cosine says
  const pa = PLANT_UP * ANGLE * DEG;
  const pTipX = CX + Math.cos(pa) * ARROW_L;
  const pTipY = CY - Math.sin(pa) * ARROW_L;

  // the dropped dot
  const [dc1, dc2] = VIEW_P[DROP_I];
  const dX = CX + dc1 * SC;
  const dY = CY - dc2 * SC;

  return (
    <g>
      <g opacity={dim}>
        <Plane id="explained-mech-interp-1-plane" cx={CX} cy={CY} r={R} grow={disc} opacity={disc > 0 ? 1 : 0} spin={spin} axisOpacity={axes * (fullAxis ? 1 : 1)} axisColor={mix('#56667c', '#c3d0e0', bump(arb) * 0.8)} />
        {/* the opening's lists of numbers */}
        {cols}
        {colHi > 0 && (
          <g opacity={colHi}>
            <rect x={hiX - 72} y={300 - 4 * 40 - 14} width={144} height={8 * 40 + 28} rx={18} fill="none" stroke="#ffffff" strokeWidth={2} opacity={0.75} />
            <line x1={hiX + 80} y1={300} x2={RX - 330} y2={300} stroke="#ffffff" strokeWidth={1.5} opacity={0.5} />
            <Txt x={RX} y={292} size={34} anchor="end">activation vector</Txt>
            <Txt x={RX} y={332} size={26} anchor="end" color={SOFT} weight={500}>= a list of 8 numbers</Txt>
          </g>
        )}

        {/* axis names */}
        {axes > 0 && rot < 0.15 && (
          <g opacity={axes * (1 - rot / 0.15)}>
            <Txt x={CX + R - 26} y={CY + 34} size={22} anchor="end" color={mix(DIM, '#e6edf6', arb)} weight={500}>
              {arb > 0 ? 'arbitrary axis 1' : 'axis 1'}
            </Txt>
            <Txt x={CX + 12} y={CY - R + 46} size={22} color={mix(DIM, '#e6edf6', arb)} weight={500}>
              {arb > 0 ? 'arbitrary axis 2' : 'axis 2'}
            </Txt>
          </g>
        )}
        {/* "a blob" */}
        {blobPulse > 0 && blobPulse < 1 && <circle cx={CX} cy={CY} r={150 + blobPulse * 30} fill="none" stroke="#ffffff" strokeWidth={2} opacity={bump(blobPulse) * 0.45} />}

        {/* the probe's boundary */}
        {bound > 0 && clean < 1 && (
          <g opacity={bound * (1 - clean)}>
            <line x1={CX + BOUND} y1={CY - R + 30} x2={CX + BOUND} y2={lerp(CY - R + 30, CY + R - 30, bound)} stroke="#cbd5e1" strokeWidth={2} strokeDasharray="8 7" opacity={0.75} />
            <Txt x={CX + BOUND - 10} y={CY - R + 62} size={22} anchor="end" color={SOFT} weight={500}>boundary</Txt>
          </g>
        )}

        {dots}
        {rings}

        {/* the probe's line: "some line in activation space" */}
        {line > 0 && (
          <line
            x1={CX - Math.cos(ar) * (R - 10) * line}
            y1={CY + Math.sin(ar) * (R - 10) * line}
            x2={CX + Math.cos(ar) * (R - 10) * line}
            y2={CY - Math.sin(ar) * (R - 10) * line}
            stroke={PROBE}
            strokeWidth={2}
            strokeDasharray="10 8"
            opacity={0.8 * line}
          />
        )}

        {/* the planted direction */}
        {planted > 0 && (
          <g>
            <line x1={CX} y1={CY} x2={lerp(CX, pTipX, planted)} y2={lerp(CY, pTipY, planted)} stroke={PLANTED} strokeWidth={4} strokeDasharray="12 8" strokeLinecap="round" />
            {planted > 0.95 && <circle cx={pTipX} cy={pTipY} r={6} fill={PLANTED} />}
          </g>
        )}

        {/* the hunted direction → the probe */}
        {showArrow && (
          <Arrow
            x1={CX}
            y1={CY}
            x2={tipX}
            y2={tipY}
            color={probeCol}
            w={lerp(3.5, 7, probeOn)}
            opacity={cand}
            glow={probeOn > 0.5}
          />
        )}
        {arc > 0 && (
          <path
            d={`M ${CX + 150} ${CY} A 150 150 0 0 ${PLANT_UP > 0 ? 0 : 1} ${CX + Math.cos(pa * arc) * 150} ${CY - Math.sin(pa * arc) * 150}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth={3}
            opacity={arc}
          />
        )}

        {/* the one dot product */}
        {drop > 0 && (
          <g>
            <circle cx={dX} cy={dY} r={11} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={drop} />
            <line x1={dX} y1={dY} x2={dX} y2={lerp(dY, CY, drop)} stroke="#ffffff" strokeWidth={2.5} strokeDasharray="5 5" />
            {drop > 0.9 && <circle cx={dX} cy={CY} r={6} fill="#ffffff" />}
            <Txt x={dX} y={CY + 44} size={30} anchor="middle" color="#ffffff" opacity={clamp01((drop - 0.6) / 0.4)} family={mono} weight={700}>w · x</Txt>
          </g>
        )}

        {/* 13 on the wrong side */}
        <Txt x={CX + BOUND - 14} y={CY + R - 44} size={24} anchor="end" color={WRONG} opacity={wrongs * lblU * (1 - clean)}>
          {`${WRONG_N} on the wrong side`}
        </Txt>

        {/* question mark */}
        {qmark > 0 && (
          <text x={CX} y={CY + 52} textAnchor="middle" fontSize={150 * (0.9 + 0.1 * qmark) * (1 + 0.04 * Math.sin(life * 5))} fontWeight={800} fill="#ffffff" opacity={qmark * 0.92} fontFamily="inherit" stroke="#070b14" strokeWidth={6} paintOrder="stroke">
            ?
          </text>
        )}
      </g>

      {/* arrow names */}
      {showArrow && rot < 1 && probeOn < 1 && cand > 0 && (
        <Txt x={Math.max(200, Math.min(1080, tipX))} y={tipY - 22} size={28} anchor="middle" opacity={cand * (1 - probeOn)}>
          a feature = a direction
        </Txt>
      )}
      {probeOn > 0 && (
        <g opacity={probeOn * lblU}>
          <Txt x={tipX + 16} y={tipY - (PLANT_UP < 0 || rot < 1 ? 16 : -40)} size={28} color={PROBE}>probe w</Txt>
          <Check x={tipX + 146} y={tipY - (PLANT_UP < 0 || rot < 1 ? 26 : -30)} s={0.9} opacity={tick} draw={tick} />
        </g>
      )}
      <g opacity={plantLbl * lblU}>
        <Txt x={pTipX + 16} y={pTipY + (PLANT_UP < 0 ? 34 : -16)} size={28} color={PLANTED}>planted</Txt>
        <Txt x={pTipX + 134} y={pTipY + (PLANT_UP < 0 ? 34 : -16)} size={22} color={DIM} weight={500}>length 1</Txt>
      </g>

      {/* ── the right-hand column ── */}
      {/* 240 and its two halves */}
      {pour > 0 && countsOut < 1 && (
        <g opacity={1 - countsOut}>
          <g opacity={disp240}>
            <Txt x={RX} y={150} size={112} anchor="end" weight={700} family={mono}>{String(arrived)}</Txt>
            <Txt x={RX} y={196} size={28} anchor="end" color={SOFT}>dots, one per input</Txt>
            <Txt x={RX} y={232} size={22} anchor="end" color={DIM} weight={500} opacity={toyLbl}>from a small model we built</Txt>
          </g>
          {countsU > 0 && (
            <g opacity={countsU}>
              {[0, 1].map((row) => {
                const y = 116 + row * 92;
                const c = row === 0 ? ORANGE : TEAL_LIT;
                const fill = row === 0 ? mix('#e6edf6', ORANGE, color) : mix('#e6edf6', TEAL_LIT, color);
                return (
                  <g key={row}>
                    <circle cx={RX - 368} cy={y - 18} r={9} fill={row === 0 ? mix(DOT_GREY, ORANGE, color) : mix(DOT_GREY, TEAL, color)} stroke={c} strokeOpacity={color} strokeWidth={1.5} />
                    <Txt x={RX - 260} y={y} size={60} anchor="end" weight={700} family={mono} color={fill}>120</Txt>
                    <Txt x={RX - 246} y={y - 8} size={26} color={fill} weight={600}>{row === 0 ? 'have the' : 'do not'}</Txt>
                    {row === 0 && <Txt x={RX - 246} y={y + 22} size={26} color={fill} weight={600}>hidden attribute</Txt>}
                  </g>
                );
              })}
              <line x1={RX - 380} y1={258} x2={RX - 60} y2={258} stroke={DIM} strokeWidth={1.5} opacity={0.6} />
              <Txt x={RX - 260} y={300} size={40} anchor="end" weight={700} family={mono} color={SOFT}>240</Txt>
              <Txt x={RX - 246} y={296} size={24} color={DIM} weight={500}>in all</Txt>
            </g>
          )}
        </g>
      )}

      {/* the probe, training */}
      {probeOn > 0 && (
        <g opacity={probeOn * blk}>
          <Txt x={RX} y={110} size={34} anchor="end" color={PROBE}>linear probe</Txt>
          <Txt x={RX} y={146} size={24} anchor="end" color={SOFT} weight={500}>a straight-line classifier</Txt>
          <Txt x={RX} y={214} size={44} anchor="end" family={mono} weight={700}>{fmt(steps)}</Txt>
          <Txt x={RX} y={244} size={22} anchor="end" color={DIM} weight={500}>training steps</Txt>
        </g>
      )}
      {formula > 0 && (
        <g opacity={formula}>
          <MathLabel tex={'p = \\sigma(w \\cdot x + b)'} x={RX - 190} y={410} fontSize={40} color="#e6edf6" anchor="middle" />
          <Txt x={RX} y={470} size={22} anchor="end" color={SOFT} weight={500}>w·x = how far x points along w</Txt>
        </g>
      )}

      {/* the turn */}
      <g opacity={horiz}>
        <Txt x={RX} y={120} size={30} anchor="end">horizontal axis</Txt>
        <Txt x={RX} y={156} size={30} anchor="end" color={PROBE}>= probe direction</Txt>
      </g>
      <g opacity={same}>
        <Txt x={RX} y={214} size={26} anchor="end" color={SOFT} weight={500}>same 240 vectors,</Txt>
        <Txt x={RX} y={246} size={26} anchor="end" color={SOFT} weight={500}>new viewpoint</Txt>
      </g>

      {/* cosine */}
      {num > 0 && (
        <g>
          <Txt x={RX} y={262} size={96 * (0.8 + 0.2 * num)} anchor="end" weight={700} family={mono} opacity={clamp01(num)}>{COS_TXT}</Txt>
        </g>
      )}
      <g opacity={gloss}>
        <Txt x={RX} y={298} size={28} anchor="end" color={SOFT}>cosine similarity</Txt>
        <Txt x={RX} y={328} size={22} anchor="end" color={DIM} weight={500} opacity={clamp01(num * 2)}>1.0 = exactly the same direction</Txt>
      </g>

      {/* 227 / 240 */}
      {acc > 0 && (
        <g>
          <Txt x={RX} y={440} size={76} anchor="end" weight={700} family={mono}>
            {`${Math.round(acc * ACC)} / ${N}`}
          </Txt>
          <Txt x={RX} y={474} size={22} anchor="end" color={SOFT} weight={500} opacity={clamp01(acc * 3 - 2)}>
            our run: right, on the 240 it learned from
          </Txt>
        </g>
      )}
      <g opacity={tool}>
        <Txt x={RX} y={96} size={32} anchor="end" color={PROBE}>tool 1:</Txt>
        <Txt x={RX} y={134} size={32} anchor="end">linear probe</Txt>
      </g>

      {/* readable, not yet used */}
      {(seal1 > 0 || seal2 > 0) && (
        <g>
          <Seal x={RX - 330} y={116} r={48} state="yes" color={RIGHT} opacity={seal1} />
          <Txt x={RX - 330} y={198} size={28} anchor="middle" color={RIGHT} opacity={seal1}>readable</Txt>
          <Txt x={RX - 330} y={228} size={20} anchor="middle" color={DIM} weight={500} opacity={seal1}>fails on shuffled labels</Txt>
          <Seal x={RX - 100} y={116} r={48} state="open" color="#b8c2cf" opacity={seal2} pulse={seal2 > 0 ? 0.5 + 0.5 * Math.sin(life * 3) : 0} />
          <Txt x={RX - 100} y={198} size={28} anchor="middle" color={SOFT} opacity={seal2}>used by</Txt>
          <Txt x={RX - 100} y={230} size={28} anchor="middle" color={SOFT} opacity={seal2}>the model?</Txt>
        </g>
      )}
      {interv > 0 && (
        <g opacity={clamp01(interv * 2)}>
          <path d={`M ${RX - 100} ${300} L ${RX - 100} ${lerp(300, 252, interv)}`} stroke="#ffffff" strokeWidth={3} strokeDasharray="8 6" />
          {interv > 0.95 && <path d={`M ${RX - 110} 264 L ${RX - 100} 250 L ${RX - 90} 264`} fill="none" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />}
          <Txt x={RX - 100} y={332} size={28} anchor="middle">intervention</Txt>
          <Txt x={RX - 100} y={362} size={24} anchor="middle" color={SOFT} weight={500}>comes in chapter 5</Txt>
        </g>
      )}

      {/* teaser: five features, two dimensions */}
      {teaser > 0 && (
        <g opacity={teaser}>
          <circle cx={RX - 330} cy={118} r={52} fill="#0f182b" stroke="#5b7ea6" strokeWidth={2} />
          <line x1={RX - 382} y1={118} x2={RX - 278} y2={118} stroke="#56667c" strokeWidth={1} />
          <line x1={RX - 330} y1={66} x2={RX - 330} y2={170} stroke="#56667c" strokeWidth={1} />
          {FCOL.map((c, j) => {
            const a = (90 + j * 72 + (1 - teaser) * 50) * DEG;
            const l = 40 * teaser;
            return <line key={j} x1={RX - 330} y1={118} x2={RX - 330 + Math.cos(a) * l} y2={118 - Math.sin(a) * l} stroke={c} strokeWidth={5} strokeLinecap="round" />;
          })}
          <Txt x={RX} y={108} size={28} anchor="end">next: 5 features</Txt>
          <Txt x={RX} y={142} size={28} anchor="end">in 2 dimensions</Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

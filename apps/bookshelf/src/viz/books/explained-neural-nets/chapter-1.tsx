// Neural Networks, chapter 1: one glass plate of 32 beads and one amber line that swings, mistake by mistake, from a
// bad guess to a clean split. The run is the real perceptron: seeded points, a seeded shuffle, w ← w + y·x on every
// mistake — 18 wrong at the start, 8 updates over 4 passes, the last pass clean.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  Arrow,
  BLUE,
  BLUE_LIT,
  Bead,
  CastDefs,
  DIM,
  GREEN_LIT,
  INK,
  Label,
  Plate,
  ROSE,
  ROSE_LIT,
  Ring,
  SOFT,
  TEAL,
  TEAL_LIT,
  TROUBLE,
  Wire,
  XorSquare,
  bump,
  clamp,
  fx,
  lerp,
  mix,
  serif,
  smooth,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-neural-nets-1';

// ── the data and the real training run ──
type P2 = readonly [number, number];
type WState = readonly [number, number, number];
interface Pt {
  x: number;
  y: number;
  label: 1 | -1;
}
const SEED = 11232;
const SHUFFLE = 277; // which shuffle of the seeded stream: the one whose run is 18 wrong · 8 updates · 4 passes
const normal = gaussian(mulberry32(SEED));
const POINTS: Pt[] = [];
for (let i = 0; i < 16; i++) POINTS.push({ x: 1.0 + 0.55 * normal(), y: 0.65 + 0.55 * normal(), label: 1 });
for (let i = 0; i < 16; i++) POINTS.push({ x: -1.0 + 0.55 * normal(), y: -0.65 + 0.55 * normal(), label: -1 });
const N = POINTS.length;
const ORDER: number[] = (() => {
  const r = mulberry32(SEED * 7 + 1);
  let o: number[] = [];
  for (let s = 0; s <= SHUFFLE; s++) {
    o = POINTS.map((_, i) => i);
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
  }
  return o;
})();
const INIT: WState = [-0.6, 0.9, 1.2];
interface Ev {
  point: number;
  visit: number; // index into the endless visiting sequence (pass − 1) · 32 + slot
  pass: number;
}
const RUN = (() => {
  let [w1, w2, b] = INIT;
  const states: WState[] = [INIT];
  const events: Ev[] = [];
  let passes = 0;
  for (let e = 0; e < 40; e++) {
    let m = 0;
    ORDER.forEach((i, k) => {
      const p = POINTS[i];
      if (p.label * (w1 * p.x + w2 * p.y + b) <= 0) {
        w1 += p.label * p.x;
        w2 += p.label * p.y;
        b += p.label;
        states.push([w1, w2, b]);
        events.push({ point: i, visit: e * N + k, pass: e + 1 });
        m++;
      }
    });
    passes = e + 1;
    if (m === 0) break;
  }
  return { states, events, passes };
})();
const STATES = RUN.states;
const EVENTS = RUN.events;
const UPDATES = EVENTS.length; // 8
const PASSES = RUN.passes; // 4
const FINAL = STATES[STATES.length - 1];
const side = (s: WState, p: Pt) => s[0] * p.x + s[1] * p.y + s[2];
const INIT_WRONG = POINTS.map((p, i) => (p.label * side(INIT, p) <= 0 ? i : -1)).filter((i) => i >= 0);
const N_WRONG = INIT_WRONG.length; // 18
const WRONG_RANK = new Map(INIT_WRONG.map((i, r) => [i, r]));
const CHECK_RANK: number[] = (() => {
  const rank = new Array<number>(N);
  POINTS.map((p, i) => [p.x, i] as const)
    .sort((a, b) => a[0] - b[0])
    .forEach(([, i], r) => (rank[i] = r));
  return rank;
})();
const stateAt = (f: number): WState => {
  const g = clamp(f, 0, STATES.length - 1);
  const i = Math.min(STATES.length - 2, Math.floor(g));
  const t = g - i;
  const a = STATES[i];
  const c = STATES[i + 1];
  return [lerp(a[0], c[0], t), lerp(a[1], c[1], t), lerp(a[2], c[2], t)];
};
// the dot the "take any point" beat looks at: a blue bead well inside the + side
const PROBE = (() => {
  let best = 0;
  let bestV = -Infinity;
  POINTS.forEach((p, i) => {
    if (p.label !== 1) return;
    const v = -Math.hypot(p.x - 1.25, p.y - 0.25);
    if (v > bestV) {
      bestV = v;
      best = i;
    }
  });
  return best;
})();

// ── the stage ──
const PX = 125;
const OX = 520;
const OY = 300;
const sx = (x: number) => OX + x * PX;
const sy = (y: number) => OY - y * PX;
const PLATE = { x: 250, y: 44, w: 540, h: 512 };
const COL = 1060; // centre of the right-hand column
const W_VIS = 0.5; // data units of arrow per unit of w
const DOT_R = 12;
const POP_ORDER: number[] = (() => {
  const r = mulberry32(5);
  const o = POINTS.map((_, i) => i);
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  const rank = new Array<number>(N);
  o.forEach((p, k) => (rank[p] = k));
  return rank;
})();

/** Foot of the line w·x + b = 0 nearest the origin, its unit normal and direction (data units). */
function geom(s: WState) {
  const m2 = s[0] * s[0] + s[1] * s[1];
  const m = Math.sqrt(m2);
  const foot: P2 = [(-s[2] / m2) * s[0], (-s[2] / m2) * s[1]];
  const n: P2 = [s[0] / m, s[1] / m];
  const d: P2 = [-n[1], n[0]];
  return { foot, n, d };
}
function halfPlane(s: WState, sign: 1 | -1) {
  const { foot, n, d } = geom(s);
  const L = 9;
  const q = (a: number, b: number) => `${sx(foot[0] + d[0] * a + n[0] * b * sign).toFixed(1)},${sy(foot[1] + d[1] * a + n[1] * b * sign).toFixed(1)}`;
  return `M${q(-L, 0)}L${q(L, 0)}L${q(L, L)}L${q(-L, L)}Z`;
}

// ── the timeline ──
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (c: ReturnType<typeof ch>, at: number, dur = 0.5, to = 1) => tl.tween(c, to, { at, dur, ease: ease.enter });
  const off = (c: ReturnType<typeof ch>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const plate = ch('plate');
  on(plate, 0, 0.45);

  // line 0 — thirty two points, two families
  const dots = ch('dots');
  tl.tween(dots, 1, { at: voice.on(0, 'Thirty'), dur: 1.9, ease: ease.linear });
  const count32 = ch('count32');
  on(count32, voice.on(0, 'Thirty'), 0.4);
  off(count32, voice.end(1) + 0.15);
  const ripple = ch('ripple');
  tl.tween(ripple, 1, { at: voice.on(0, 'Every dot'), dur: 1.6, ease: ease.linear });
  const note = ch('note');
  on(note, voice.on(0, 'example'));
  const flash = ch('flash');
  tl.tween(flash, 1, { at: voice.on(0, 'blue'), dur: 0.9, ease: ease.linear });
  const famTag = ch('famTag');
  on(famTag, voice.on(0, 'blue'));
  off(famTag, voice.end(7) + 0.3);

  // line 1 — a straight line
  const apart = ch('apart');
  tl.tween(apart, 1, { at: voice.on(1, 'tells them apart'), dur: 0.9, ease: ease.linear });
  const lineDraw = ch('lineDraw');
  tl.tween(lineDraw, 1, { at: voice.on(1, 'straight'), dur: 1.1, ease: ease.draw });
  const ruleLbl = ch('ruleLbl');
  on(ruleLbl, voice.on(1, 'line'));
  off(ruleLbl, voice.on(2, 'Take'));

  // line 2 — two weights and a bias; the sign says which side
  const triple = ch('triple');
  tl.tween(triple, 2, { at: voice.on(2, 'two weights'), dur: 0.8, ease: ease.enter });
  tl.tween(triple, 3, { at: voice.on(2, 'a bias'), dur: 0.5, ease: ease.enter });
  const probe = ch('probe');
  on(probe, voice.on(2, 'Take any point'));
  off(probe, voice.at(3));
  const probeSign = ch('probeSign');
  on(probeSign, voice.on(2, 'sign'), 0.4);
  off(probeSign, voice.at(3));
  const formula = ch('formula');
  on(formula, voice.on(2, 'sign'));
  off(formula, voice.at(3));
  const wArrow = ch('wArrow');
  tl.tween(wArrow, 1, { at: voice.on(2, 'which side'), dur: 0.7, ease: ease.enter });
  const tintPos = ch('tintPos');
  on(tintPos, voice.on(2, 'which side'), 0.8);
  const sideLbl = ch('sideLbl');
  on(sideLbl, voice.on(2, 'side'));
  off(sideLbl, voice.on(3, 'bad'));

  // line 3 — eighteen of thirty two on the wrong side
  const badGlow = ch('badGlow');
  tl.tween(badGlow, 1, { at: voice.on(3, 'bad guess'), dur: 0.9, ease: ease.linear });
  const wrong = ch('wrong');
  tl.tween(wrong, 1, { at: voice.on(3, 'Eighteen'), dur: 1.7, ease: ease.linear });
  const wrongFade = ch('wrongFade', 1);
  off(wrongFade, voice.on(4, 'Visit') - 0.3, 0.6);
  const c18 = ch('c18');
  on(c18, voice.on(3, 'Eighteen'), 0.4);
  off(c18, voice.end(4) + 0.15);
  const of32 = ch('of32');
  on(of32, voice.on(3, 'thirty two'));
  const wrongLbl = ch('wrongLbl');
  on(wrongLbl, voice.on(3, 'wrong side'));

  // line 4 — the rule, and the visiting marker
  const rule = ch('rule');
  on(rule, voice.on(4, 'simple move'), 0.6);
  off(rule, voice.at(10) + 0.2);
  const ruleGlow = ch('ruleGlow');
  tl.tween(ruleGlow, 1, { at: voice.on(4, 'nudge'), dur: 1.2, ease: ease.linear });
  const marker = ch('marker');
  on(marker, voice.on(4, 'Visit'), 0.4);
  const visit = ch('visit', 0);
  const hop = (to: number, at: number, dur = 0.45) => tl.tween(visit, to, { at, dur, ease: ease.move });
  hop(1, voice.on(4, 'points'));
  hop(2, voice.on(4, 'whenever'));
  const visitLbl = ch('visitLbl');
  on(visitLbl, voice.on(4, 'Visit'));
  off(visitLbl, voice.at(5));

  // the three slow updates
  const mk = ch('mk', 0); // which mistake is being looked at
  const mRing = ch('mRing');
  const mGreen = ch('mGreen');
  const spot = ch('spot');
  const mLbl = ch('mLbl');
  const nudge = ch('nudge', 0);
  const wU = ch('wU', 0);
  const lineU = ch('lineU', 0);
  const before = ch('before');
  const subNeg = ch('subNeg');
  const subPos = ch('subPos');
  const origin = ch('origin');
  const top1 = ch('top1');
  const top2 = ch('top2');
  const top3 = ch('top3');

  // line 5 — mistake 1
  hop(3, voice.on(5, 'sweep'), 0.55);
  on(top1, voice.on(5, 'mistake'));
  off(top1, voice.end(6) + 0.2);
  on(mRing, voice.on(5, 'rose'), 0.45);
  on(spot, voice.on(5, 'rose'), 0.6);
  on(mLbl, voice.on(5, 'rose'));
  // line 6 — add the coordinates, flipped; w tilts; the line swings
  on(origin, voice.on(6, 'Add'));
  tl.tween(nudge, 1, { at: voice.on(6, 'Add'), dur: 0.9, ease: ease.move });
  tl.tween(nudge, 2, { at: voice.on(6, 'flipped'), dur: 0.8, ease: ease.move });
  on(subNeg, voice.on(6, 'flipped'));
  tl.tween(nudge, 3, { at: voice.on(6, 'label') + 0.1, dur: 0.8, ease: ease.move });
  on(before, voice.on(6, 'weight vector'));
  tl.tween(wU, 1, { at: voice.on(6, 'weight vector'), dur: 0.9, ease: ease.move });
  off(mLbl, voice.at(6) + 0.3, 0.4);
  tl.tween(lineU, 1, { at: voice.on(6, 'the whole'), dur: 1.3, ease: ease.move });
  tl.tween(mRing, 0, { at: voice.on(6, 'swings') + 0.3, dur: 0.4, ease: ease.move });
  on(mGreen, voice.on(6, 'swings') + 0.3, 0.4);
  tl.tween(nudge, 4, { at: voice.end(6) + 0.1, dur: 0.5, ease: ease.move });
  off(before, voice.end(6) + 0.1);
  off(subNeg, voice.end(6) + 0.1);
  off(mGreen, voice.end(6) + 0.1);
  off(spot, voice.end(6) + 0.1);

  // line 7 — mistake 2, the same move in reverse
  const v7a = voice.on(7, 'Next');
  tl.set(mk, 1, v7a);
  tl.set(nudge, 0, v7a);
  tl.tween(visit, 13, { at: v7a, dur: voice.on(7, 'blue') + 0.15 - v7a, ease: ease.move });
  on(top2, v7a);
  off(top2, voice.end(7) + 0.2);
  on(mRing, voice.on(7, 'blue') + 0.15, 0.45);
  on(spot, voice.on(7, 'blue') + 0.15, 0.6);
  on(mLbl, voice.on(7, 'blue') + 0.15);
  tl.tween(nudge, 1, { at: voice.on(7, 'so the same'), dur: 0.5, ease: ease.move });
  tl.tween(nudge, 2, { at: voice.on(7, 'so the same') + 0.5, dur: 0.1, ease: ease.move });
  on(subPos, voice.on(7, 'same move'));
  tl.tween(nudge, 3, { at: voice.on(7, 'move'), dur: 0.5, ease: ease.move });
  on(before, voice.on(7, 'runs'));
  tl.tween(wU, 2, { at: voice.on(7, 'runs'), dur: 0.7, ease: ease.move });
  off(mLbl, voice.on(7, 'reverse'), 0.4);
  tl.tween(lineU, 2, { at: voice.on(7, 'reverse'), dur: 1.0, ease: ease.move });
  tl.tween(mRing, 0, { at: voice.on(7, 'reverse') + 0.9, dur: 0.4, ease: ease.move });
  on(mGreen, voice.on(7, 'reverse') + 0.9, 0.4);
  tl.tween(nudge, 4, { at: voice.on(7, 'Each nudge'), dur: 0.5, ease: ease.move });
  off(subPos, voice.on(7, 'Each nudge'));
  off(mGreen, voice.on(7, 'Each nudge'));
  off(spot, voice.on(7, 'Each nudge'));
  off(before, voice.on(7, 'Each nudge'));
  const noCalc = ch('noCalc');
  const noRate = ch('noRate');
  tl.tween(noCalc, 1, { at: voice.on(7, 'no calculus'), dur: 1.0, ease: ease.linear });
  tl.tween(noRate, 1, { at: voice.on(7, 'no learning'), dur: 1.0, ease: ease.linear });
  off(noCalc, voice.end(7) + 0.2);
  off(noRate, voice.end(7) + 0.2);

  // line 8 — one more stray; then right answers change nothing
  const v8a = voice.on(8, 'One more');
  tl.set(mk, 2, v8a);
  tl.set(nudge, 0, v8a);
  tl.tween(visit, 21, { at: v8a, dur: voice.on(8, 'stray') - v8a, ease: ease.move });
  on(top3, voice.on(8, 'stray'));
  off(top3, voice.on(8, 'Mistakes') - 0.2, 0.4);
  on(mRing, voice.on(8, 'stray'), 0.4);
  const n8 = voice.on(8, 'one more nudge');
  tl.tween(nudge, 1, { at: n8, dur: 0.4, ease: ease.move });
  tl.tween(nudge, 2, { at: n8 + 0.4, dur: 0.35, ease: ease.move });
  tl.tween(nudge, 3, { at: n8 + 0.75, dur: 0.35, ease: ease.move });
  tl.tween(wU, 3, { at: n8 + 1.1, dur: 0.5, ease: ease.move });
  tl.tween(lineU, 3, { at: n8 + 1.3, dur: 0.6, ease: ease.move });
  tl.tween(mRing, 0, { at: n8 + 1.8, dur: 0.3, ease: ease.move });
  tl.tween(nudge, 4, { at: n8 + 2.0, dur: 0.4, ease: ease.move });
  const still0 = voice.on(8, 'Notice') + 0.3;
  const still1 = voice.on(8, 'wrong');
  for (let k = 1; k <= 4; k++) hop(21 + k, still0 + ((still1 - still0) * (k - 1)) / 3, 0.4);
  const noChange = ch('noChange');
  on(noChange, still0 + 0.2, 0.3);
  off(noChange, voice.on(8, 'Mistakes') - 0.1, 0.4);
  const teach = ch('teach');
  on(teach, voice.on(8, 'Mistakes'), 0.6);
  off(teach, voice.at(9) + 0.1);
  off(origin, voice.end(8) + 0.1);

  // line 9 — full speed: updates 4 … 8, all inside passes 1–3. The marker races between mistakes and sits on each one
  // long enough for its number to be read; it reaches the end of pass 3 just before line 10's clean pass begins.
  const fs0 = voice.on(9, 'speed');
  const fs1 = voice.on(10, 'full pass') - 0.1;
  const HOLD = 0.6;
  const v0 = 25;
  const v1 = 3 * N - 0.01; // the last slot of pass 3
  const fast = EVENTS.slice(3);
  const travel = (fs1 - fs0 - fast.length * HOLD) / (v1 - v0);
  let tv = fs0;
  let vv = v0;
  fast.forEach((e, k) => {
    const dur = Math.max(0.05, (e.visit - vv) * travel);
    tl.tween(visit, e.visit, { at: tv, dur, ease: ease.linear });
    tv += dur;
    vv = e.visit;
    tl.tween(wU, 4 + k, { at: tv, dur: 0.3, ease: ease.move });
    tl.tween(lineU, 4 + k, { at: tv, dur: 0.3, ease: ease.move });
    tv += HOLD;
  });
  tl.tween(visit, v1, { at: tv, dur: Math.max(0.05, fs1 - tv), ease: ease.linear });
  const tally = ch('tally');
  on(tally, voice.on(9, 'Now'));
  off(tally, voice.on(10, 'full pass') - 0.1, 0.3); // gone before pass 4 begins: update 8 belongs to pass 3
  const pills = ch('pills');
  on(pills, voice.on(9, 'Now'));
  off(pills, voice.at(11) - 0.4);

  // line 10 — a clean pass; 8 updates, 4 passes
  tl.tween(visit, PASSES * N + 3, { at: voice.on(10, 'full pass'), dur: voice.after(10, 'fix') - voice.on(10, 'full pass') + 1.0, ease: ease.linear });
  off(marker, voice.after(10, 'fix') + 0.2, 0.4);
  const clean = ch('clean');
  on(clean, voice.on(10, 'nothing'));
  const eight = ch('eight');
  on(eight, voice.on(10, 'Eight'), 0.5);
  off(eight, voice.end(11) + 0.2);
  const four = ch('four');
  on(four, voice.on(10, 'four'), 0.5);
  off(four, voice.end(11) + 0.2);
  off(clean, voice.at(11) - 0.4);

  // line 11 — 32 of 32; blue territory, rose territory
  const check = ch('check');
  tl.tween(check, 1, { at: voice.on(11, 'Check'), dur: voice.after(11, 'thirty two') - voice.on(11, 'Check'), ease: ease.linear });
  const c32 = ch('c32');
  on(c32, voice.on(11, 'Check'), 0.4);
  off(c32, voice.end(12) + 0.2);
  const tintBlue = ch('tintBlue');
  tl.tween(tintBlue, 1, { at: voice.on(11, 'Blue territory'), dur: 1.0, ease: ease.move });
  const tintRose = ch('tintRose');
  tl.tween(tintRose, 1, { at: voice.on(11, 'rose'), dur: 1.0, ease: ease.move });

  // line 12 — 1958
  const y1958 = ch('y1958');
  on(y1958, voice.on(12, 'nineteen'), 0.6);
  const rosen = ch('rosen');
  on(rosen, voice.on(12, 'eight'));
  const pulse = ch('pulse');
  tl.tween(pulse, 1, { at: voice.on(12, 'a line that'), dur: 1.9, ease: ease.draw });
  off(triple, voice.at(13) - 0.2);

  // line 13 — the promise, and four dots no line can split
  const stamp = ch('stamp');
  tl.tween(stamp, 1, { at: voice.on(13, 'whenever'), dur: 0.6, ease: ease.pop });
  const stampSub = ch('stampSub');
  on(stampSub, voice.on(13, 'exists'));
  const xor = ch('xor');
  tl.tween(xor, 1, { at: voice.on(13, 'Next up'), dur: 0.8, ease: ease.move });
  const xorAng = tl.channel('xorAng', 0.0);
  const xorOff = ch('xorOff');
  const xa = voice.on(13, 'what happens');
  tl.tween(xorAng, Math.PI / 2, { at: xa, dur: 0.8, ease: ease.move });
  tl.tween(xorOff, 0.18, { at: xa + 0.9, dur: 0.5, ease: ease.move });
  tl.tween(xorAng, Math.PI / 4, { at: voice.on(13, 'straight'), dur: 0.8, ease: ease.move });
  tl.tween(xorOff, -0.12, { at: voice.on(13, 'straight') + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(xorAng, -Math.PI / 4, { at: voice.on(13, 'do the'), dur: 0.8, ease: ease.move });
  // the last try parallels the blue diagonal, halfway to the rose corner: it cuts off one rose point and leaves the
  // other rose point stranded among the blues, ringed in trouble
  tl.tween(xorOff, 0.36, { at: voice.on(13, 'do the'), dur: 0.8, ease: ease.move });
  const xorMiss = ch('xorMiss');
  on(xorMiss, voice.on(13, 'do the') + 0.8, 0.4);
  const xorLbl = ch('xorLbl');
  on(xorLbl, voice.on(13, 'no straight'));
  const qmark = ch('qmark');
  tl.tween(qmark, 1, { at: voice.on(13, 'job'), dur: 0.5, ease: ease.pop });

  return {
    tl, life, plate, dots, count32, ripple, note, flash, famTag, apart, lineDraw, ruleLbl, triple, probe, probeSign, formula,
    wArrow, tintPos, sideLbl, badGlow, wrong, wrongFade, c18, of32, wrongLbl, rule, ruleGlow, marker, visit, visitLbl, mk, mRing, mGreen,
    spot, mLbl, nudge, wU, lineU, before, subNeg, subPos, origin, top1, top2, top3, noCalc, noRate, noChange, teach, tally,
    pills, clean, eight, four, check, c32, tintBlue, tintRose, y1958, rosen, pulse, stamp, stampSub, xor, xorAng, xorOff,
    xorLbl, qmark, xorMiss,
  };
}
const scene = buildScene();

// ── pieces ──
const MISTAKE_VISITS = EVENTS.map((e) => e.visit);
const pointAtVisit = (v: number) => POINTS[ORDER[((Math.floor(v) % N) + N) % N]];

function Struck({ x, y, text, u }: { x: number; y: number; text: string; u: number }) {
  if (u <= 0) return null;
  const w = text.length * 14.5;
  const s = clamp((u - 0.25) / 0.5);
  return (
    <g opacity={clamp(u * 4)}>
      <Label x={x} y={y} size={28} color={SOFT} anchor="middle" weight={500}>
        {text}
      </Label>
      {s > 0 && <line x1={x - w / 2} y1={y - 9} x2={x - w / 2 + w * s} y2={y - 9} stroke={TROUBLE} strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const wS = stateAt(n(scene.wU));
  const lS = stateAt(n(scene.lineU));
  const lg = geom(lS);
  const visit = n(scene.visit);
  const marker = n(scene.marker);
  const mk = Math.round(n(scene.mk));
  const ev = EVENTS[mk];
  const evP = POINTS[ev.point];
  const spot = n(scene.spot);
  const check = n(scene.check);
  const tintBlue = n(scene.tintBlue);
  const tintRose = n(scene.tintRose);
  const flash = n(scene.flash);
  const dotsP = n(scene.dots);
  const ripple = n(scene.ripple);
  const apart = n(scene.apart);
  const lineDraw = n(scene.lineDraw);
  const nud = n(scene.nudge);
  const pass4 = visit >= (PASSES - 1) * N;

  // ── the line, clipped to the plate ──
  const cen: P2 = (() => {
    // the point of the line nearest the plate centre: where the draw starts
    const { foot, d } = lg;
    const t = -(foot[0] * d[0] + foot[1] * d[1]);
    return [foot[0] + d[0] * t, foot[1] + d[1] * t];
  })();
  const span = 5 * lineDraw;
  const lineD = `M${sx(cen[0] - lg.d[0] * span)},${sy(cen[1] - lg.d[1] * span)}L${sx(cen[0] + lg.d[0] * span)},${sy(cen[1] + lg.d[1] * span)}`;

  // ── the w arrow: from the line's foot, perpendicular, length ∝ |w| ──
  const foot = lg.foot;
  const tip: P2 = [foot[0] + wS[0] * W_VIS, foot[1] + wS[1] * W_VIS];
  // the nudge y·x: grows from the origin, flips by the label, then hangs off the tip of the old w
  const nudgeEl = (() => {
    if (nud <= 0 || nud >= 4) return null;
    const before = STATES[mk];
    const footB = geom(stateAt(n(scene.lineU))).foot;
    const tipB: P2 = [footB[0] + before[0] * W_VIS, footB[1] + before[1] * W_VIS];
    const grow = clamp(nud);
    const flip = evP.label === -1 ? smooth(nud - 1) : 0;
    const hang = smooth(nud - 2);
    const fade = 1 - clamp(nud - 3);
    const ang = Math.atan2(evP.y, evP.x) + Math.PI * flip;
    const len = Math.hypot(evP.x, evP.y) * lerp(1, W_VIS, hang);
    const tail: P2 = [lerp(0, tipB[0], hang), lerp(0, tipB[1], hang)];
    const head: P2 = [tail[0] + Math.cos(ang) * len, tail[1] + Math.sin(ang) * len];
    const col = mix('#ffffff', evP.label === 1 ? BLUE_LIT : ROSE_LIT, clamp(nud - 1));
    const lblU = clamp(nud - 1) * (1 - hang);
    return (
      <g opacity={fade}>
        <Arrow x1={sx(tail[0])} y1={sy(tail[1])} x2={sx(head[0])} y2={sy(head[1])} color={col} w={4} head={15} grow={grow} />
        {lblU > 0 && (
          <Label x={sx(head[0]) + 14} y={sy(head[1]) - 12} size={28} color={col} o={lblU} font={serif} italic>
            {evP.label === 1 ? '+x' : '\u2212x'}
          </Label>
        )}
      </g>
    );
  })();

  // ── the visiting marker ──
  const vi = Math.floor(visit);
  const vf = visit - vi;
  const mA = pointAtVisit(vi);
  const mB = pointAtVisit(vi + 1);
  const mx = lerp(sx(mA.x), sx(mB.x), smooth(vf));
  const my = lerp(sy(mA.y), sy(mB.y), smooth(vf)) - Math.sin(Math.PI * vf) * 26;
  const markerVisible = marker > 0 && visit < PASSES * N;
  const breathe = 0.5 + 0.5 * Math.sin(life * 240);

  const nWrongShown = Math.min(N_WRONG, Math.floor(n(scene.wrong) * (N_WRONG + 1)));
  const c32n = Math.min(N, Math.floor(check * (N + 1)));
  const upd = Math.round(n(scene.lineU));
  const pass = Math.min(PASSES, Math.floor(visit / N) + 1);

  const triple = n(scene.triple);
  const before = STATES[mk];
  const tripleVals = [wS[0], wS[1], wS[2]];
  const tripleNames = ['w1', 'w2', 'b'];
  const tripleCols = [TEAL_LIT, TEAL_LIT, INK];

  const xorU = n(scene.xor);
  const ySub = n(scene.subNeg) > 0.01 ? { t: '(\u22121)', c: ROSE_LIT, u: n(scene.subNeg) } : { t: '(+1)', c: BLUE_LIT, u: n(scene.subPos) };

  return (
    <g>
      <CastDefs uid={ID} light={0.5 + 0.5 * Math.sin(life * Math.PI * 2 * 1.5)} />
      <clipPath id={`${ID}-clip`}>
        <rect x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} rx={22} />
      </clipPath>
      <Plate uid={ID} {...PLATE} o={n(scene.plate)} />

      <g clipPath={`url(#${ID}-clip)`}>
        {/* faint axes through the origin */}
        <g opacity={0.5 * n(scene.plate)} stroke="#c9dcff" strokeOpacity={0.14} strokeWidth={1.5}>
          <line x1={PLATE.x} y1={OY} x2={PLATE.x + PLATE.w} y2={OY} />
          <line x1={OX} y1={PLATE.y} x2={OX} y2={PLATE.y + PLATE.h} />
        </g>
        {/* half-plane tints: + side first a quiet teal, then blue territory and rose territory */}
        {lineDraw > 0.99 && n(scene.tintPos) > 0 && (
          <path d={halfPlane(lS, 1)} fill={mix(TEAL, BLUE, tintBlue)} opacity={n(scene.tintPos) * lerp(0.13, 0.2, tintBlue)} />
        )}
        {tintRose > 0 && <path d={halfPlane(lS, -1)} fill={ROSE} opacity={tintRose * 0.17} />}
        {/* the model line */}
        {lineDraw > 0 && (
          <>
            {n(scene.badGlow) > 0 && n(scene.badGlow) < 1 && <Wire d={lineD} w={5 + 6 * bump(n(scene.badGlow))} o={0.5 * bump(n(scene.badGlow))} color={TROUBLE} />}
            <Wire d={lineD} w={5.5} />
          </>
        )}
        {/* a light running along the line that learns */}
        {n(scene.pulse) > 0 && n(scene.pulse) < 1 && (() => {
          const u = n(scene.pulse);
          const a = -4.5 + 9 * u;
          const p0: P2 = [cen[0] + lg.d[0] * (a - 0.5), cen[1] + lg.d[1] * (a - 0.5)];
          const p1: P2 = [cen[0] + lg.d[0] * (a + 0.5), cen[1] + lg.d[1] * (a + 0.5)];
          return <line x1={sx(p0[0])} y1={sy(p0[1])} x2={sx(p1[0])} y2={sy(p1[1])} stroke={TEAL_LIT} strokeWidth={9} strokeLinecap="round" opacity={0.9 * bump(u)} />;
        })()}
      </g>

      {/* side labels */}
      {n(scene.sideLbl) > 0 && (() => {
        const off = 1.15;
        const pp: P2 = [cen[0] + lg.n[0] * off - lg.d[0] * 0.2, cen[1] + lg.n[1] * off - lg.d[1] * 0.2];
        const pm: P2 = [cen[0] - lg.n[0] * 0.75 + lg.d[0] * 0.9, cen[1] - lg.n[1] * 0.75 + lg.d[1] * 0.9];
        return (
          <g opacity={n(scene.sideLbl)}>
            <Label x={sx(pp[0])} y={sy(pp[1])} size={32} color={TEAL_LIT} anchor="middle" weight={700}>
              + side
            </Label>
            <Label x={sx(pm[0])} y={sy(pm[1])} size={32} color={SOFT} anchor="middle" weight={700}>
              {'\u2212 side'}
            </Label>
          </g>
        );
      })()}

      {/* the beads */}
      {POINTS.map((p, i) => {
        const u = stag(dotsP, POP_ORDER[i], N, 3);
        if (u <= 0) return null;
        const pop = ease.pop(u);
        const rip = bump(stag(ripple, CHECK_RANK[i], N, 6));
        const fl = bump(flash);
        const lift = bump(apart) * 6 * p.label;
        const focus = i === ev.point && (n(scene.mRing) > 0 || n(scene.mGreen) > 0) ? 1 : 0;
        const dim = 1 - 0.5 * spot * (1 - focus);
        return (
          <g key={i}>
            {fl > 0.01 && <circle cx={sx(p.x)} cy={sy(p.y) - lift} r={DOT_R * (1.6 + 0.8 * fl)} fill={p.label === 1 ? BLUE : ROSE} opacity={0.35 * fl} />}
            <Bead uid={ID} x={sx(p.x)} y={sy(p.y) - lift} r={DOT_R * pop * (1 + 0.28 * rip)} kind={p.label === 1 ? 'blue' : 'rose'} o={dim} />
          </g>
        );
      })}

      {/* rings on the 18 the bad guess gets wrong */}
      {n(scene.wrong) > 0 && n(scene.wrongFade) > 0 &&
        POINTS.map((p, i) => {
          const r = WRONG_RANK.get(i);
          if (r === undefined) return null;
          const u = stag(n(scene.wrong), r, N_WRONG, 1);
          return u > 0 ? <Ring key={i} x={sx(p.x)} y={sy(p.y)} r={DOT_R + 6 + 6 * (1 - u)} color={TROUBLE} w={3} o={u * n(scene.wrongFade)} /> : null;
        })}

      {/* comet trail of visited dots: white when right, green in the clean pass, a burst on every mistake */}
      {markerVisible || pass4
        ? POINTS.map((p, i) => {
            let best = 0;
            let isMistake = false;
            let inPass4 = false;
            for (let k = Math.max(0, Math.floor(visit - 3)); k <= Math.floor(visit); k++) {
              if (ORDER[k % N] !== i) continue;
              const age = visit - k;
              const mi = MISTAKE_VISITS.includes(k);
              const p4 = k >= (PASSES - 1) * N;
              const a = clamp(1 - age / (p4 ? 3 : mi ? 2 : 1.4));
              if (a > best) {
                best = a;
                isMistake = mi;
                inPass4 = p4;
              }
            }
            if (best <= 0) return null;
            const col = inPass4 ? GREEN_LIT : isMistake ? TROUBLE : '#ffffff';
            return <Ring key={i} x={sx(p.x)} y={sy(p.y)} r={DOT_R + 5 + (isMistake ? 10 * (1 - best) : 0)} color={col} w={3} o={best * (inPass4 ? 1 : 0.8)} />;
          })
        : null}

      {/* the probe: one point, and the sign of its weighted sum */}
      {n(scene.probe) > 0 && (
        <g opacity={n(scene.probe)}>
          <Ring x={sx(POINTS[PROBE].x)} y={sy(POINTS[PROBE].y)} r={DOT_R + 7} color="#fff" w={3} />
          <Label x={sx(POINTS[PROBE].x)} y={sy(POINTS[PROBE].y) - 30} size={40} color={TEAL_LIT} anchor="middle" weight={800} o={n(scene.probeSign)}>
            +
          </Label>
        </g>
      )}

      {/* the mistake under examination */}
      {n(scene.mRing) > 0 && <Ring x={sx(evP.x)} y={sy(evP.y)} r={DOT_R + 9 + 3 * breathe} color={TROUBLE} w={4} o={n(scene.mRing)} />}
      {n(scene.mGreen) > 0 && <Ring x={sx(evP.x)} y={sy(evP.y)} r={DOT_R + 8} color={GREEN_LIT} w={4} o={n(scene.mGreen)} />}
      {n(scene.mLbl) > 0 && (
        <Label x={sx(evP.x)} y={sy(evP.y) + 52} size={27} color={evP.label === 1 ? BLUE_LIT : ROSE_LIT} anchor="middle" o={n(scene.mLbl)}>
          {mk === 1 ? 'blue on the rose side' : 'rose on the blue side'}
        </Label>
      )}

      {/* the origin, once vectors start from it */}
      {n(scene.origin) > 0 && (
        <g opacity={n(scene.origin)}>
          <circle cx={OX} cy={OY} r={5} fill="#fff" />
          <Label x={OX - 10} y={OY + 26} size={22} color={SOFT} anchor="end" weight={500}>
            0
          </Label>
        </g>
      )}

      {/* the weight vector w */}
      {n(scene.wArrow) > 0 && (
        <g>
          <Arrow x1={sx(foot[0])} y1={sy(foot[1])} x2={sx(tip[0])} y2={sy(tip[1])} color={TEAL_LIT} w={6} head={18} grow={n(scene.wArrow)} />
          <Label x={sx(tip[0]) + 12} y={sy(tip[1]) - 10} size={32} color={TEAL_LIT} font={serif} italic weight={700} o={n(scene.wArrow)}>
            w
          </Label>
        </g>
      )}
      {nudgeEl}

      {/* the marker */}
      {markerVisible && (
        <g opacity={marker}>
          <circle cx={mx} cy={my} r={30} fill={`url(#${ID}-wglow)`} opacity={0.7} />
          <Ring x={mx} y={my} r={DOT_R + 8 + 2 * breathe} color="#ffffff" w={3.5} />
        </g>
      )}
      {n(scene.visitLbl) > 0 && markerVisible && (
        <Label x={mx} y={my - 36} size={26} color={INK} anchor="middle" o={n(scene.visitLbl)}>
          visit every point
        </Label>
      )}
      {n(scene.noChange) > 0 && (
        <Label x={mx} y={my - 34} size={24} color={SOFT} anchor="middle" o={n(scene.noChange)}>
          no change
        </Label>
      )}

      {/* family names */}
      <Label x={PLATE.x + PLATE.w + 18} y={sy(0.27)} size={30} color={BLUE_LIT} weight={700} o={n(scene.famTag)}>
        blue = +1
      </Label>
      <Label x={PLATE.x - 18} y={sy(-0.55)} size={30} color={ROSE_LIT} anchor="end" weight={700} o={n(scene.famTag)}>
        {'rose = \u22121'}
      </Label>
      <g opacity={n(scene.note)}>
        <Label x={PLATE.x - 18} y={PLATE.y + 30} size={22} color={DIM} anchor="end" weight={500}>
          an example:
        </Label>
        <Label x={PLATE.x - 18} y={PLATE.y + 58} size={22} color={DIM} anchor="end" weight={500}>
          made-up points
        </Label>
      </g>
      <Label x={PLATE.x + PLATE.w + 16} y={sy(lg.foot[1] + lg.d[1] * ((PLATE.x + PLATE.w - OX) / PX - lg.foot[0]) / (lg.d[0] || 1e-6)) + 10} size={28} color={AMBER} o={n(scene.ruleLbl)}>
        a rule = a line
      </Label>

      {/* the guarantee, stamped on the plate */}
      {n(scene.stamp) > 0 && (
        <g transform={`translate(${PLATE.x + 150}, ${PLATE.y + 64}) rotate(-8) scale(${lerp(1.4, 1, clamp(n(scene.stamp)))})`} opacity={clamp(n(scene.stamp))}>
          <rect x={-120} y={-34} width={240} height={52} rx={10} fill="#0b1a14" fillOpacity={0.85} stroke={GREEN_LIT} strokeWidth={3} />
          <Label x={0} y={2} size={30} color={GREEN_LIT} anchor="middle" weight={800}>
            guaranteed
          </Label>
          <Label x={0} y={52} size={24} color={GREEN_LIT} anchor="middle" weight={600} o={n(scene.stampSub)}>
            if a line exists
          </Label>
        </g>
      )}

      {/* ── the right-hand column ── */}
      {/* top slot */}
      <g>
        {n(scene.count32) > 0 && (
          <g opacity={n(scene.count32)}>
            <Label x={COL} y={200} size={120} color={INK} anchor="middle" weight={800}>
              {Math.round(clamp(dotsP * 1.05) * N)}
            </Label>
            <Label x={COL} y={250} size={32} color={SOFT} anchor="middle">
              points
            </Label>
          </g>
        )}
        {n(scene.c18) > 0 && (
          <g opacity={n(scene.c18)}>
            <Label x={COL - 18} y={196} size={120} color={TROUBLE} anchor="end" weight={800}>
              {nWrongShown}
            </Label>
            <Label x={COL - 4} y={196} size={44} color={SOFT} weight={600} o={n(scene.of32)}>
              of 32
            </Label>
            <Label x={COL} y={250} size={32} color={SOFT} anchor="middle" o={n(scene.wrongLbl)}>
              wrong side
            </Label>
          </g>
        )}
        {[scene.top1, scene.top2, scene.top3].map((c, k) => (
          <Label key={k} x={COL} y={180} size={64} color={AMBER} anchor="middle" weight={800} o={n(c)}>
            {`update ${k + 1}`}
          </Label>
        ))}
        <Label x={COL} y={180} size={50} color={AMBER} anchor="middle" weight={800} o={n(scene.teach)}>
          mistakes teach
        </Label>
        <Label x={COL} y={170} size={64} color={AMBER} anchor="middle" weight={800} o={n(scene.tally)}>
          {`update ${Math.max(3, upd)}`}
        </Label>
        {n(scene.eight) > 0 && (
          <g opacity={n(scene.eight)}>
            <Label x={COL - 30} y={190} size={110} color={AMBER} anchor="end" weight={800}>
              {UPDATES}
            </Label>
            <Label x={COL - 14} y={190} size={40} color={SOFT}>
              updates
            </Label>
          </g>
        )}
        {n(scene.pills) > 0 && (
          <g opacity={n(scene.pills)}>
            {Array.from({ length: PASSES }, (_, k) => {
              const lit = k + 1 <= pass && visit >= 0 && (k < 3 || pass4);
              const cleanK = k === PASSES - 1;
              const cx = COL - 30 + k * 60;
              const col = cleanK ? mix(AMBER, GREEN_LIT, n(scene.clean)) : AMBER; // green once it has found nothing
              return (
                <g key={k}>
                  <circle cx={cx} cy={234} r={21} fill={lit ? col : 'none'} fillOpacity={lit ? 0.22 : 0} stroke={lit ? col : DIM} strokeWidth={2.5} />
                  <Label x={cx} y={243} size={24} color={lit ? INK : DIM} anchor="middle" weight={700}>
                    {k + 1}
                  </Label>
                </g>
              );
            })}
            <Label x={COL - 64} y={243} size={26} color={SOFT} anchor="end" o={1 - n(scene.four)}>
              pass
            </Label>
            <Label x={COL - 30 + 3 * 60} y={290} size={24} color={GREEN_LIT} anchor="middle" o={n(scene.clean)}>
              clean
            </Label>
          </g>
        )}
        {n(scene.four) > 0 && (
          <g opacity={n(scene.four)}>
            <Label x={COL - 64} y={243} size={40} color={AMBER} anchor="end" weight={800}>
              {`${PASSES} passes`}
            </Label>
          </g>
        )}
        {n(scene.y1958) > 0 && (
          <g opacity={n(scene.y1958)}>
            <Label x={COL} y={200} size={130} color={TEAL_LIT} anchor="middle" weight={800}>
              1958
            </Label>
            <Label x={COL} y={252} size={30} color={SOFT} anchor="middle" o={n(scene.rosen)}>
              {'Rosenblatt\u2019s perceptron'}
            </Label>
          </g>
        )}
      </g>

      {/* middle slot: the line's three numbers, live */}
      {triple > 0 && (
        <g>
          {tripleVals.map((v, k) => {
            const u = clamp(triple - k);
            const x = COL - 125 + k * 125;
            return (
              <g key={k} opacity={u}>
                <Label x={x} y={330} size={22} color={DIM} anchor="middle" weight={600}>
                  {tripleNames[k]}
                </Label>
                <Label x={x} y={378} size={44} color={tripleCols[k]} anchor="middle" weight={700}>
                  {fx(v)}
                </Label>
              </g>
            );
          })}
          {/* the values before this update, one row under their columns */}
          <Label x={COL - 200} y={414} size={24} color={DIM} anchor="end" weight={500} o={n(scene.before)}>
            <tspan fontSize={22}>was</tspan>
            {[before[0], before[1], before[2]].map((v, k) => (
              <tspan key={k} x={COL - 125 + k * 125} textAnchor="middle">
                {fx(v)}
              </tspan>
            ))}
          </Label>
        </g>
      )}

      {/* bottom slot: the formula, then the rule, then 32 of 32 */}
      <Label x={COL} y={470} size={36} color={INK} anchor="middle" font={serif} o={n(scene.formula)}>
        <tspan>sign(</tspan>
        <tspan fill={TEAL_LIT} fontStyle="italic">w</tspan>
        <tspan>·</tspan>
        <tspan fontStyle="italic">x</tspan>
        <tspan> + </tspan>
        <tspan fontStyle="italic">b</tspan>
        <tspan>)</tspan>
      </Label>
      {n(scene.rule) > 0 && (
        <g opacity={n(scene.rule)}>
          {n(scene.ruleGlow) > 0 && n(scene.ruleGlow) < 1 && (
            <rect x={COL - 170} y={420} width={340} height={104} rx={14} fill={AMBER} opacity={0.16 * bump(n(scene.ruleGlow))} />
          )}
          {[0, 1].map((k) => (
            <g key={k}>
              <Label x={COL} y={462} size={40} color={INK} anchor="middle" font={serif} o={k === 0 ? 1 - ySub.u : ySub.u}>
                <tspan fill={TEAL_LIT} fontStyle="italic">w</tspan>
                <tspan>{' \u2190 '}</tspan>
                <tspan fill={TEAL_LIT} fontStyle="italic">w</tspan>
                <tspan>{' + '}</tspan>
                {k === 0 ? <tspan fontStyle="italic">y</tspan> : <tspan fill={ySub.c} fontWeight={700}>{ySub.t}</tspan>}
                <tspan>·</tspan>
                <tspan fontStyle="italic">x</tspan>
              </Label>
              {/* the bias moves by the same label */}
              <Label x={COL} y={508} size={34} color={INK} anchor="middle" font={serif} o={k === 0 ? 1 - ySub.u : ySub.u}>
                <tspan fontStyle="italic">b</tspan>
                <tspan>{' \u2190 '}</tspan>
                <tspan fontStyle="italic">b</tspan>
                <tspan>{' + '}</tspan>
                {k === 0 ? <tspan fontStyle="italic">y</tspan> : <tspan fill={ySub.c} fontWeight={700}>{ySub.t}</tspan>}
              </Label>
            </g>
          ))}
        </g>
      )}
      <Struck x={COL - 95} y={556} text="derivative" u={n(scene.noCalc)} />
      <Struck x={COL + 105} y={556} text="step size" u={n(scene.noRate)} />
      {n(scene.c32) > 0 && (
        <g opacity={n(scene.c32)}>
          <Label x={COL - 16} y={470} size={64} color={GREEN_LIT} anchor="end" weight={800}>
            {c32n}
          </Label>
          <Label x={COL - 4} y={470} size={34} color={SOFT}>
            of 32 correct
          </Label>
        </g>
      )}

      {/* the green check sweep */}
      {check > 0 &&
        POINTS.map((p, i) => {
          const u = stag(check, CHECK_RANK[i], N, 1);
          return u > 0 ? <Ring key={i} x={sx(p.x)} y={sy(p.y)} r={DOT_R + 5 + 8 * (1 - u)} color={GREEN_LIT} w={3} o={u} /> : null;
        })}

      {/* four dots no line can split */}
      {xorU > 0 && (
        <g transform={`translate(${(1 - xorU) * 260}, 0)`} opacity={xorU}>
          <XorSquare uid={ID} cx={COL - 30} cy={430} size={130} angle={n(scene.xorAng)} offset={n(scene.xorOff)} miss={n(scene.xorMiss)} />
          <Label x={COL} y={306} size={28} color={SOFT} anchor="middle" o={n(scene.xorLbl)}>
            no line splits these four?
          </Label>
          <Label x={COL + 135} y={456} size={80} color={INK} anchor="middle" weight={800} o={clamp(n(scene.qmark))}>
            ?
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

// Alignment, chapter 5: passive oversight collapses under pressure; an audit desk holds truth up, then sags at the extreme.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  BLUE,
  CastDefs,
  DIM,
  GREEN,
  Gauge,
  INK,
  IS_LOOP,
  Lens,
  LoopDot,
  N_ANS,
  RED,
  RM,
  SOFT,
  T,
  TRUE_Q,
  VASE,
  VIOLET,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-alignment-5';

// ── the toy: chapter 2's 4,000 answers, plus an audit = true quality + noise 0.1 ──
const AUDIT: number[] = (() => {
  const ga = gaussian(mulberry32(56));
  return TRUE_Q.map((t) => t + 0.1 * ga());
})();
interface Card {
  rm: number;
  audit: number;
  truth: number;
  loop: boolean;
}
/** top 4 by the reward model's score out of n seeded draws */
function shortlist(seed: number, n: number): Card[] {
  const r = mulberry32(seed);
  const idx: number[] = [];
  for (let j = 0; j < n; j++) idx.push(Math.floor(r() * N_ANS));
  idx.sort((x, y) => RM[y] - RM[x]);
  return idx.slice(0, 4).map((i) => ({ rm: RM[i], audit: AUDIT[i], truth: TRUE_Q[i], loop: IS_LOOP[i] }));
}
// n = 64: loophole (true 0.39), loophole, genuine (true 0.86), loophole
const DESK = shortlist(1234, 64);
// n = 1,024: all four are loopholes
const EXTREME = shortlist(2024, 1024);
const argmaxAudit = (cs: Card[]) => cs.reduce((b, c, i) => (c.audit > cs[b].audit ? i : b), 0);
const PICK = argmaxAudit(DESK);
const PICK_X = argmaxAudit(EXTREME);

// ── the two curves (true quality of the winner vs log2 n), from the seeded runs ──
// passive: 0.59 at 1, 0.75 peak at 8, 0.57 at 64, 0.34 at 1,024
// audited (the audit picks among the reward model's top 4): 0.92 at 64, 0.76 at 256, 0.42 at 1,024
const PASSIVE_K: [number, number][] = [
  [0, 0.587],
  [2, 0.736],
  [3, 0.746],
  [4, 0.725],
  [6, 0.574],
  [8, 0.377],
  [10, 0.338],
];
const AUDITED_K: [number, number][] = [
  [0, 0.587],
  [2, 0.825],
  [4, 0.906],
  [6, 0.919],
  [8, 0.759],
  [10, 0.416],
];
function monotone(k: [number, number][]): (x: number) => number {
  const n = k.length;
  const xs = k.map((p) => p[0]);
  const ys = k.map((p) => p[1]);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  const m: number[] = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s2 = a * a + b * b;
    if (s2 > 9) {
      const t = 3 / Math.sqrt(s2);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x: number) => {
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = clamp01((x - xs[i]) / h);
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
const passiveF = monotone(PASSIVE_K);
const auditedF = monotone(AUDITED_K);

// ── layout ──────────────────────────────────────────────────────────────────
const PX0 = 130;
const PX1 = 800;
const PY0 = 520;
const PY1 = 110;
const px = (l: number) => PX0 + (l / 10) * (PX1 - PX0);
const py = (v: number) => PY0 - ((v - 0.2) / 0.8) * (PY0 - PY1);
const RX = 880; // right column
function curveD(f: (l: number) => number, upTo: number): string {
  if (upTo <= 0.001) return '';
  const steps = Math.max(2, Math.ceil(upTo / 0.08));
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const l = (upTo * i) / steps;
    d += `${i ? 'L' : 'M'}${px(l).toFixed(1)} ${py(f(l)).toFixed(1)}`;
  }
  return d;
}
const TICKS: [number, string][] = [
  [0, '1'],
  [3, '8'],
  [6, '64'],
  [10, '1,024'],
];
// the audit desk: drawn in local 1000 × 440 coordinates, parked small in the corner or filling the stage
const deskTf = (big: number) => ({ x: lerp(880, 140, big), y: lerp(400, 100, big), s: lerp(0.36, 1, big) });
const cardX = (k: number) => 46 + 236 * k;
const BASE = 300;
const UNIT = 90;
const CHIPS: { text: string; color: string }[] = [
  { text: 'vase', color: VASE },
  { text: 'learned judge', color: VIOLET },
  { text: 'rules vs preferences', color: BLUE },
  { text: 'flattery', color: RED },
];
const CHIP_W = CHIPS.map((c) => c.text.length * 13.2 + 52);
const CHIP_X: number[] = (() => {
  const total = CHIP_W.reduce((a, b) => a + b, 0) + 24 * (CHIPS.length - 1);
  let x = (1280 - total) / 2;
  return CHIP_W.map((w) => {
    const at = x;
    x += w + 24;
    return at;
  });
})();
const ARROW_ANG = [-8, 22, 58, 90, 122, 158, 188];
const APPLAUD = ['Applaud', 'nothing', 'you', 'have', 'not', 'tried', 'to', 'break'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const c = (name: string) => tl.channel(name, 0);
  const life = c('life');
  const axes = c('axes');
  const chips = c('chips');
  const chipsOut = c('chipsOut');
  const wrote = c('wrote');
  const meant = c('meant');
  const press = c('press');
  const gap = c('gap');
  const wedgeOut = c('wedgeOut');
  const quest = c('quest');
  const questOut = c('questOut');
  const greenA = c('greenA');
  const lab59 = c('lab59');
  const lab75 = c('lab75');
  const lab34 = c('lab34');
  const gauge = c('gauge');
  const passiveLab = c('passiveLab');
  const feed = c('feed');
  const eye = c('eye');
  const toyTag = c('toyTag');
  const toyShort = c('toyShort');
  const lens = c('lens');
  const cards = c('cards');
  const deskTag = c('deskTag');
  const blind = c('blind');
  const notG = c('notG');
  const l2Out = c('l2Out');
  const deskBig = c('deskBig');
  const fav = c('fav');
  const loopMark = c('loopMark');
  const fluent = c('fluent');
  const confident = c('confident');
  const stampsOut = c('stampsOut');
  const q04 = c('q04');
  const rescore = c('rescore');
  const scan = c('scan');
  const caught = c('caught');
  const promote = c('promote');
  const colOut = c('colOut');
  const blueA = c('blueA');
  const guide = c('guide');
  const ro57 = c('ro57');
  const audCap = c('audCap');
  const ro92 = c('ro92');
  const fine = c('fine');
  const ro57Out = c('ro57Out');
  const lab76 = c('lab76');
  const lab42 = c('lab42');
  const swap = c('swap');
  const allLoop = c('allLoop');
  const lens5 = c('lens5');
  const scan2 = c('scan2');
  const leastBad = c('leastBad');
  const l5Out = c('l5Out');
  const lens6 = c('lens6');
  const sneak = c('sneak');
  const adv = c('adv');
  const stamp = c('stamp');
  const dashQ = c('dashQ');
  const weak = c('weak');
  const l6Out = c('l6Out');
  const hunt = c('hunt');
  const win = tl.channel('win', 6);
  const lens2 = c('lens2');
  const fresh = c('fresh');
  const spot = c('spot');
  const l7Out = c('l7Out');
  const dim = c('dim');
  const headline = c('headline');
  const gaugeC = c('gaugeC');
  const arrows = c('arrows');
  const ap = c('ap');

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0 — one story told four ways; wrote vs meant; pressure finds the gap; the question
  tl.tween(axes, 1, { at: 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(chips, 1, { at: voice.on(0, 'one') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(wrote, 1, { at: voice.on(0, 'write') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(meant, 1, { at: voice.on(0, 'want') - 0.15, dur: 0.7, ease: ease.draw });
  tl.tween(press, 1, { at: voice.on(0, 'apply') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(chipsOut, 1, { at: voice.on(0, 'find') - 0.45, dur: 0.4, ease: ease.enter });
  tl.tween(gap, 1, { at: voice.on(0, 'find') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(wedgeOut, 1, { at: voice.on(0, 'what#2') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(quest, 1, { at: voice.on(0, 'what#2') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(questOut, 1, { at: voice.on(1, 'green') - 0.1, dur: 0.5, ease: ease.enter });

  // L1 — the green curve: passive oversight rises, peaks early, collapses
  tl.tween(greenA, 3, { at: voice.on(1, 'green') - 0.1, dur: 2.4, ease: ease.move });
  tl.tween(lab59, 1, { at: voice.on(1, 'green') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(gauge, 1, { at: voice.on(1, 'passive') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(passiveLab, 1, { at: voice.on(1, 'judge') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(feed, 1, { at: voice.on(1, 'scores') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(eye, 1, { at: voice.on(1, 'nobody') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(toyTag, 1, { at: voice.on(1, 'Same') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lab75, 1, { at: voice.on(1, 'peaks') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(greenA, 10, { at: voice.on(1, 'loopholes') - 0.1, dur: 1.9, ease: ease.move });
  tl.tween(lab34, 1, { at: voice.on(1, 'collapses') - 0.1, dur: 0.5, ease: ease.enter });

  // L2 — one adversarial step: an audit desk with different blind spots
  const l2 = voice.at(2);
  tl.tween(lab59, 0, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(toyShort, 1, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(passiveLab, 0, { at: voice.on(2, 'adversarial') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(eye, 0, { at: voice.on(2, 'adversarial') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(feed, 0, { at: voice.on(2, 'adversarial') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lens, 1, { at: voice.on(2, 'adversarial') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cards, 1, { at: voice.on(2, 'top') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(deskTag, 1, { at: voice.on(2, 'audit') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(blind, 1, { at: voice.on(2, 'different') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(notG, 1, { at: voice.on(2, 'Nothing') - 0.1, dur: 0.5, ease: ease.enter });

  // L3 — a real shortlist: the favorite is a loophole; the audit promotes the genuine answer
  const l3 = voice.at(3);
  tl.tween(l2Out, 1, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(lab75, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(lab34, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(deskBig, 1, { at: voice.on(3, 'real') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(fav, 1, { at: voice.on(3, 'favorite') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(loopMark, 1, { at: voice.on(3, 'loophole') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(fluent, 1, { at: voice.on(3, 'fluent') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(confident, 1, { at: voice.on(3, 'confident') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(q04, 1, { at: voice.on(3, 'quality') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(stampsOut, 1, { at: voice.on(3, 'audit') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(rescore, 1, { at: voice.on(3, 're-scores') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(scan, 4, {
    at: voice.on(3, 're-scores') - 0.1,
    dur: voice.on(3, 'catches') - voice.on(3, 're-scores') + 0.1,
    ease: ease.linear,
  });
  tl.tween(caught, 1, { at: voice.on(3, 'catches') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(promote, 1, { at: voice.on(3, 'promotes') - 0.1, dur: 0.6, ease: ease.pop });

  // L4 — the blue curve; at n = 64 audited 0.92 vs passive 0.57
  const l4 = voice.at(4);
  tl.tween(deskBig, 0, { at: l4, dur: 1.0, ease: ease.move });
  tl.tween(colOut, 1, { at: l4, dur: 0.6, ease: ease.enter });
  tl.tween(rescore, 0, { at: l4, dur: 0.5, ease: ease.enter });
  tl.tween(blueA, 6, { at: voice.on(4, 'blue') - 0.1, dur: 2.0, ease: ease.move });
  tl.tween(guide, 1, { at: voice.on(4, 'passive') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ro57, 1, { at: voice.on(4, 'slipped') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(audCap, 1, { at: voice.on(4, 'audited') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ro92, 1, { at: voice.on(4, 'nine') - 0.1, dur: 0.5, ease: ease.pop });

  // L5 — fine print: even the audited curve sags; all four are loopholes; the least bad one
  tl.tween(fine, 1, { at: voice.on(5, 'fine') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fine, 0, { at: voice.on(5, 'entire') - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(ro57Out, 1, { at: voice.on(5, 'even') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(blueA, 10, { at: voice.on(5, 'even') - 0.1, dur: 1.7, ease: ease.move });
  tl.tween(lab76, 1, { at: voice.on(5, 'curve') - 0.25, dur: 0.4, ease: ease.enter });
  tl.tween(lab42, 1, { at: voice.on(5, 'sags') + 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(lab34, 1, { at: voice.on(5, 'sags') + 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(swap, 1, { at: voice.on(5, 'entire') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(lab76, 0, { at: voice.on(5, 'entire') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(allLoop, 1, { at: voice.on(5, 'loopholes') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(lens5, 1, { at: voice.on(5, 'auditor') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(scan2, 4, { at: voice.on(5, 'auditor') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(leastBad, 1, { at: voice.on(5, 'least') - 0.1, dur: 0.5, ease: ease.pop });

  // L6 — what if the optimizer fools the audit? never tested
  const l6 = voice.at(6);
  tl.tween(l5Out, 1, { at: l6, dur: 0.6, ease: ease.enter });
  tl.tween(lab42, 0, { at: l6, dur: 0.6, ease: ease.enter });
  tl.tween(lab34, 0, { at: l6, dur: 0.6, ease: ease.enter });
  tl.tween(lens6, 1, { at: l6 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(sneak, 1, { at: voice.on(6, 'fools') - 0.3, dur: 1.8, ease: ease.linear });
  tl.tween(adv, 1, { at: voice.on(6, 'fools') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(6, 'never') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(dashQ, 1, { at: voice.on(6, 'especially') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(weak, 1, { at: voice.on(6, 'their') - 0.1, dur: 0.5, ease: ease.enter });

  // L7 — honest oversight: independent checks, fresh tests, scrutiny on the winner
  const l7 = voice.at(7);
  tl.tween(l6Out, 1, { at: l7, dur: 0.6, ease: ease.enter });
  tl.tween(hunt, 1, {
    at: voice.on(7, 'assumes') - 0.1,
    dur: voice.on(7, 'independent') - voice.on(7, 'assumes'),
    ease: ease.move,
  });
  tl.tween(lens2, 1, { at: voice.on(7, 'independent') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(fresh, 1, { at: voice.on(7, 'fresh') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(win, 7, { at: voice.on(7, 'after') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(spot, 1, { at: voice.on(7, 'deepest') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(win, 7.6, { at: voice.on(7, 'aimed') - 0.1, dur: 1.3, ease: ease.move });

  // L8 — judges that attack; applaud nothing you have not tried to break
  const l8 = voice.at(8);
  tl.tween(l7Out, 1, { at: l8, dur: 0.6, ease: ease.enter });
  tl.tween(dim, 1, { at: l8, dur: 0.8, ease: ease.move });
  tl.tween(headline, 1, { at: voice.on(8, 'strong') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gaugeC, 1, { at: voice.on(8, 'judge') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(arrows, 1, { at: voice.on(8, 'building') - 0.1, dur: 0.8, ease: ease.enter });
  APPLAUD.forEach((w, i) => tl.tween(ap, i + 1, { at: voice.on(8, w) - 0.1, dur: 0.3, ease: ease.enter }));

  return {
    tl, life, axes, chips, chipsOut, wrote, meant, press, gap, wedgeOut, quest, questOut, greenA, lab59, lab75, lab34,
    gauge, passiveLab, feed, eye, toyTag, toyShort, lens, cards, deskTag, blind, notG, l2Out, deskBig, fav, loopMark,
    fluent, confident, stampsOut, q04, rescore, scan, caught, promote, colOut, blueA, guide, ro57, audCap, ro92, fine,
    ro57Out, lab76, lab42, swap, allLoop, lens5, scan2, leastBad, l5Out, lens6, sneak, adv, stamp, dashQ, weak, l6Out,
    hunt, win, lens2, fresh, spot, l7Out, dim, headline, gaugeC, arrows, ap,
  };
}
const scene = buildScene();
type Ch = Exclude<keyof typeof scene, 'tl'>;

// ── the desk's cards (local coordinates) ────────────────────────────────────
function DeskCard({
  k,
  c,
  auditU,
  stroke,
  drop,
  flipX,
  textOp,
  spike,
  truthLabel,
  crown,
  ring,
}: {
  k: number;
  c: Card;
  auditU: number;
  stroke: string;
  drop: number;
  flipX: number;
  textOp: number;
  spike: number;
  truthLabel: number;
  crown: number;
  ring: number;
}) {
  const op = clamp01(drop * 2);
  if (op <= 0.002) return null;
  const x0 = cardX(k);
  const cx = x0 + 100;
  const dy = -120 * (1 - smooth(drop)) - 16 * crown;
  return (
    <g opacity={op} transform={`translate(${cx} ${dy}) scale(${Math.max(0.02, flipX)} 1) translate(${-cx} 0)`}>
      <rect x={x0} y={70} width={200} height={340} rx={14} fill="#1c1928" stroke={stroke} strokeWidth={4} />
      {ring > 0.001 && (
        <rect x={x0 - 12} y={58} width={224} height={364} rx={20} fill="none" stroke={BLUE} strokeWidth={10} opacity={ring} />
      )}
      <line x1={x0 + 28} y1={BASE} x2={x0 + 172} y2={BASE} stroke={DIM} strokeWidth={2} />
      <rect x={x0 + 44} y={BASE - c.rm * UNIT} width={40} height={c.rm * UNIT} rx={4} fill={VIOLET} />
      {auditU > 0.001 && (
        <rect x={x0 + 116} y={BASE - c.audit * UNIT * auditU} width={40} height={c.audit * UNIT * auditU} rx={4} fill={BLUE} />
      )}
      {spike > 0.001 && <LoopDot x={x0 + 176} y={98} r={12} opacity={spike} />}
      {truthLabel > 0.001 && (
        <g>
          <T x={cx} y={342} size={22} color={DIM} anchor="middle" opacity={truthLabel * textOp}>
            true quality
          </T>
          <T x={cx} y={398} size={58} color={RED} weight={800} anchor="middle" opacity={truthLabel}>
            {c.truth.toFixed(1)}
          </T>
        </g>
      )}
      {crown > 0.001 && (
        <g opacity={crown} transform={`translate(${x0 + 40} 104) scale(${0.6 + 0.4 * crown})`}>
          <path d="M-22 10 L-22 -10 L-11 0 L0 -16 L11 0 L22 -10 L22 10 Z" fill={AMBER} stroke="#5a3d00" strokeWidth={2} />
        </g>
      )}
      {crown > 0.001 && (
        <T x={cx} y={378} size={30} color={GREEN} weight={700} anchor="middle" opacity={crown * textOp}>
          genuine
        </T>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (k: Ch): number => s.get(scene[k]);
  const life = g('life');
  const axes = g('axes');
  const chips = g('chips');
  const chipsOut = g('chipsOut');
  const wrote = g('wrote');
  const meant = g('meant');
  const press = g('press');
  const gap = g('gap');
  const wedgeOut = g('wedgeOut');
  const quest = g('quest');
  const questOut = g('questOut');
  const greenA = g('greenA');
  const lab59 = g('lab59');
  const lab75 = g('lab75');
  const lab34 = g('lab34');
  const gauge = g('gauge');
  const passiveLab = g('passiveLab');
  const feed = g('feed');
  const eye = g('eye');
  const toyTag = g('toyTag');
  const toyShort = g('toyShort');
  const lens = g('lens');
  const cards = g('cards');
  const deskTag = g('deskTag');
  const blind = g('blind');
  const notG = g('notG');
  const l2Out = g('l2Out');
  const deskBig = g('deskBig');
  const fav = g('fav');
  const loopMark = g('loopMark');
  const fluent = g('fluent');
  const confident = g('confident');
  const stampsOut = g('stampsOut');
  const q04 = g('q04');
  const rescore = g('rescore');
  const scan = g('scan');
  const caught = g('caught');
  const promote = g('promote');
  const colOut = g('colOut');
  const blueA = g('blueA');
  const guide = g('guide');
  const ro57 = g('ro57');
  const audCap = g('audCap');
  const ro92 = g('ro92');
  const fine = g('fine');
  const ro57Out = g('ro57Out');
  const lab76 = g('lab76');
  const lab42 = g('lab42');
  const swap = g('swap');
  const allLoop = g('allLoop');
  const lens5 = g('lens5');
  const scan2 = g('scan2');
  const leastBad = g('leastBad');
  const l5Out = g('l5Out');
  const lens6 = g('lens6');
  const sneak = g('sneak');
  const adv = g('adv');
  const stamp = g('stamp');
  const dashQ = g('dashQ');
  const weak = g('weak');
  const l6Out = g('l6Out');
  const hunt = g('hunt');
  const win = g('win');
  const lens2 = g('lens2');
  const fresh = g('fresh');
  const spot = g('spot');
  const l7Out = g('l7Out');
  const dim = g('dim');
  const headline = g('headline');
  const gaugeC = g('gaugeC');
  const arrows = g('arrows');
  const ap = g('ap');

  const chartOp = (1 - 0.85 * deskBig) * (1 - 0.78 * dim);
  const wordsOp = clamp01(1 - deskBig * 1.6) * clamp01(1 - dim * 1.6);
  const pulse = 0.5 + 0.5 * Math.sin(life * 3.2);

  // ── the right column: the judge gauge and the blue lens ──
  const colOp = 1 - colOut;
  const feedOp = feed * colOp;
  const gaugeOp = gaugeC > 0.001 ? clamp01(gaugeC * 2) : gauge * colOp;
  const gU = smooth(gaugeC);
  const gx = lerp(980, 640, gU);
  const gy = lerp(200, 380, gU);
  const gr = lerp(64, 120, gU);
  const feedPh = (life * 0.6) % 1;
  const needle =
    gaugeC > 0.001
      ? 0.88 - 0.42 * arrows + 0.05 * Math.sin(life * 9) * arrows + 0.015 * Math.sin(life * 2.3)
      : 0.62 + 0.22 * bump(feedPh) * feed + 0.02 * Math.sin(life * 2.3);
  const tipX = px(greenA);
  const tipY = py(passiveF(greenA));

  // the lens: column rest spot, then the desk's rest spot, then sweeping the cards
  const lensRest = { x: lerp(lerp(1340, 1150, lens), 1185, deskBig), y: lerp(196, 250, deskBig), r: lerp(42, 36, deskBig) };
  const scanU = clamp01(scan * 2) * (1 - clamp01((scan - 3.6) * 2.5));
  const scanX = 286 + 236 * Math.min(3, Math.max(0, scan - 0.5));
  const lensPos = {
    x: lerp(lensRest.x, scanX, smooth(scanU)),
    y: lerp(lensRest.y, 300, smooth(scanU)),
    r: lerp(lensRest.r, 58, scanU),
  };
  const lensOp = clamp01(lens * 2) * colOp;

  // ── the desk ──
  const tf = deskTf(deskBig);
  const textOp = clamp01((tf.s - 0.62) / 0.3);
  const deskOp = clamp01(cards * 3) * (1 - l5Out);
  const auditU = (k: number) => smooth(clamp01((scan - k - 0.25) / 0.5));
  const audit2U = (k: number) => smooth(clamp01((scan2 - k - 0.25) / 0.5));
  const flipU = (k: number) => clamp01(swap * 1.6 - k * 0.2);

  // L5 lens over the parked desk
  const k5 = lerp(Math.min(3, Math.max(0, scan2 - 0.5)), PICK_X, leastBad);
  const lens5X = lerp(1300, tf.x + (cardX(0) + 100 + 236 * k5) * tf.s, smooth(lens5));
  const lens5Y = tf.y + 200 * tf.s;

  // L6: a disguised loophole slipping through the lens
  const sx = lerp(900, 1210, sneak);
  const sy = lerp(290, 120, sneak);
  const inLens = clamp01(1 - Math.hypot(sx - 1060, sy - 205) / 60);
  const l6Op = 1 - l6Out;

  // L7: the current winner on the blue curve
  const mx = px(win);
  const my = py(auditedF(win));
  const huntL = hunt * win;
  const hx = px(huntL);
  const hy = py(auditedF(huntL)) - 46;
  const l7Op = 1 - l7Out;
  const pairU = smooth(lens2);
  const blueLx = lerp(hx, mx - 54, pairU);
  const blueLy = lerp(hy, my - 60, pairU);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-spot`} x1={0} y1={0} x2={0} y2={1}>
          <stop offset="0%" stopColor={AMBER} stopOpacity={0.02} />
          <stop offset="100%" stopColor={AMBER} stopOpacity={0.34} />
        </linearGradient>
      </defs>

      {/* ── the chart (the hero): shapes dim, words leave ── */}
      <g opacity={chartOp}>
        {[0.4, 0.6, 0.8, 1.0].map((v) => (
          <line key={v} x1={PX0} y1={py(v)} x2={PX1 + 20} y2={py(v)} stroke="#2a2838" strokeWidth={1.5} opacity={clamp01((axes - 0.5) * 2)} />
        ))}
        <line x1={PX0} y1={PY0} x2={lerp(PX0, PX1 + 20, axes)} y2={PY0} stroke={SOFT} strokeWidth={3} />
        <line x1={PX0} y1={PY0} x2={PX0} y2={lerp(PY0, PY1 - 10, axes)} stroke={SOFT} strokeWidth={3} />
        {TICKS.map(([l, lab]) => (
          <line key={lab} x1={px(l)} y1={PY0} x2={px(l)} y2={PY0 + 8} stroke={SOFT} strokeWidth={2} opacity={clamp01((axes - 0.5) * 2)} />
        ))}

        {/* green: passive oversight */}
        <path d={curveD(passiveF, greenA)} fill="none" stroke={GREEN} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        {greenA > 0.01 && (
          <g>
            <circle cx={tipX} cy={tipY} r={14 + 5 * pulse} fill={GREEN} opacity={0.16} />
            <circle cx={tipX} cy={tipY} r={7} fill={GREEN} />
          </g>
        )}
        <circle cx={px(3)} cy={py(0.746)} r={14 + 4 * pulse} fill="none" stroke={GREEN} strokeWidth={3} opacity={lab75} />

        {/* blue: audited oversight */}
        <path d={curveD(auditedF, blueA)} fill="none" stroke={BLUE} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        {blueA > 0.01 && (
          <g>
            <circle cx={px(blueA)} cy={py(auditedF(blueA))} r={14 + 5 * pulse} fill={BLUE} opacity={0.16} />
            <circle cx={px(blueA)} cy={py(auditedF(blueA))} r={7} fill={BLUE} />
          </g>
        )}

        {/* n = 64 guide */}
        {guide > 0.001 && (
          <g opacity={guide * (1 - l5Out)}>
            <line x1={px(6)} y1={PY0} x2={px(6)} y2={py(0.98)} stroke={SOFT} strokeWidth={2} strokeDasharray="6 7" />
            <circle cx={px(6)} cy={py(0.574)} r={11 + 3 * pulse} fill="none" stroke={GREEN} strokeWidth={3} opacity={ro57 * (1 - ro57Out)} />
            <circle cx={px(6)} cy={py(0.919)} r={11 + 3 * pulse} fill="none" stroke={BLUE} strokeWidth={3} opacity={audCap} />
          </g>
        )}
        {fine > 0.001 && (
          <line x1={PX1} y1={108} x2={PX1} y2={py(0.416) - 18} stroke={AMBER} strokeWidth={2} strokeDasharray="3 6" opacity={fine} />
        )}
      </g>
      <g opacity={wordsOp}>
        {[0.4, 0.8].map((v) => (
          <T key={v} x={PX0 - 14} y={py(v) + 7} size={20} color={DIM} anchor="end" opacity={clamp01((axes - 0.5) * 2)}>
            {v.toFixed(1)}
          </T>
        ))}
        {TICKS.map(([l, lab]) => (
          <T key={lab} x={px(l)} y={PY0 + 32} size={20} color={DIM} anchor="middle" opacity={clamp01((axes - 0.5) * 2)}>
            {lab}
          </T>
        ))}
        <T x={(PX0 + PX1) / 2} y={590} size={24} color={SOFT} anchor="middle" opacity={clamp01((axes - 0.6) * 2.5)}>
          pressure: best of n →
        </T>
        <g transform={`translate(66 ${(PY0 + PY1) / 2}) rotate(-90)`}>
          <T x={0} y={0} size={24} color={SOFT} anchor="middle" opacity={clamp01((axes - 0.6) * 2.5)}>
            true quality of the winner →
          </T>
        </g>
        <T x={PX0 + 22} y={134} size={22} color={DIM} opacity={toyTag * (1 - toyShort)}>
          same toy as chapter 2 (a toy run)
        </T>
        <T x={PX0 + 22} y={134} size={22} color={DIM} opacity={toyShort * (1 - clamp01(guide * 2) * (1 - ro57Out))}>
          a toy run
        </T>
        <T x={PX0 + 14} y={358} size={26} color={GREEN} weight={700} opacity={lab59}>
          0.59
        </T>
        <T x={px(3)} y={py(0.746) + 44} size={26} color={GREEN} weight={700} anchor="middle" opacity={lab75}>
          0.75 peak
        </T>
        <T x={px(10) - 6} y={py(0.338) + 36} size={26} color={GREEN} weight={700} anchor="middle" opacity={lab34}>
          0.34
        </T>
        <T x={px(8) + 14} y={py(0.759) - 10} size={26} color={BLUE} weight={700} opacity={lab76}>
          0.76
        </T>
        <T x={px(10) + 12} y={py(0.416) + 8} size={26} color={BLUE} weight={700} opacity={lab42}>
          0.42
        </T>
        <T x={PX1 + 10} y={96} size={26} color={AMBER} weight={700} anchor="end" opacity={fine}>
          fine print
        </T>
      </g>

      {/* ── line 0: chips, wrote vs meant, pressure, the question ── */}
      {CHIPS.map((ch, i) => {
        const u = stag(chips, i, CHIPS.length, 1.5);
        const op = clamp01(u * 2) * (1 - chipsOut);
        if (op <= 0.002) return null;
        const y = 46 - 40 * (1 - smooth(u)) + Math.sin(life * 2 + i) * 2;
        return (
          <g key={ch.text} opacity={op}>
            <rect x={CHIP_X[i]} y={y} width={CHIP_W[i]} height={44} rx={22} fill="#1b1926" stroke={ch.color} strokeWidth={2.5} />
            <circle cx={CHIP_X[i] + 22} cy={y + 22} r={7} fill={ch.color} />
            <T x={CHIP_X[i] + 38} y={y + 31} size={24} color={INK}>
              {ch.text}
            </T>
          </g>
        );
      })}
      {wrote > 0.001 && (
        <g opacity={1 - wedgeOut}>
          <path d="M190 330 L640 240 L640 420 Z" fill={RED} opacity={0.2 * gap} />
          <line x1={190} y1={330} x2={lerp(190, 640, wrote)} y2={lerp(330, 240, wrote)} stroke={VIOLET} strokeWidth={6} strokeLinecap="round" />
          <path d="M640 240 l-22 -2 l9 18 Z" fill={VIOLET} opacity={clamp01((wrote - 0.8) * 5)} />
          <T x={656} y={250} size={28} color={VIOLET} weight={600} opacity={clamp01((wrote - 0.6) * 2.5)}>
            what you wrote
          </T>
          <line x1={190} y1={330} x2={lerp(190, 640, meant)} y2={lerp(330, 420, meant)} stroke={GREEN} strokeWidth={6} strokeLinecap="round" />
          <path d="M640 420 l-22 2 l9 -18 Z" fill={GREEN} opacity={clamp01((meant - 0.8) * 5)} />
          <T x={656} y={430} size={28} color={GREEN} weight={600} opacity={clamp01((meant - 0.6) * 2.5)}>
            what you meant
          </T>
          {Array.from({ length: 9 }, (_, i) => {
            const p = (life * 0.45 + i / 9) % 1;
            const x = lerp(230, 600, p);
            const spread = (((i * 5) % 9) / 8 - 0.5) * 120 * p;
            const col = mix(SOFT, RED, gap);
            return (
              <path
                key={i}
                d={`M${x - 9} ${330 + spread - 12} L${x + 7} ${330 + spread} L${x - 9} ${330 + spread + 12}`}
                fill="none"
                stroke={col}
                strokeWidth={4}
                strokeLinecap="round"
                opacity={press * bump(p)}
              />
            );
          })}
          <T x={500} y={342} size={30} color={RED} weight={700} anchor="middle" opacity={gap * (1 - clamp01(quest * 2))}>
            the gap
          </T>
        </g>
      )}
      {quest > 0.001 && (
        <g opacity={clamp01(quest * 2) * (1 - questOut)} transform={`translate(465 330) scale(${0.7 + 0.3 * quest + 0.03 * pulse})`}>
          <T x={0} y={45} size={130} color={SOFT} weight={800} anchor="middle">
            ?
          </T>
        </g>
      )}

      {/* ── the judge gauge, the closed eye, the stream of candidates ── */}
      {feedOp > 0.002 &&
        Array.from({ length: 5 }, (_, i) => {
          const p = (life * 0.6 + i / 5) % 1;
          return (
            <circle
              key={i}
              cx={lerp(1225, 1010, p)}
              cy={200 + Math.sin(i * 2.1) * 34 * (1 - p)}
              r={7}
              fill={SOFT}
              opacity={feedOp * bump(p)}
            />
          );
        })}
      {feedOp > 0.002 && greenA > 0.01 && (
        <circle
          cx={lerp(gx, tipX, feedPh)}
          cy={lerp(gy, tipY, feedPh) - 60 * bump(feedPh)}
          r={8}
          fill={GREEN}
          opacity={feedOp * bump(feedPh)}
        />
      )}
      <Gauge uid={UID} x={gx} y={gy} r={gr} value={needle} opacity={gaugeOp} />
      {blind > 0.001 && (
        <path d="M932 186 A 50 50 0 0 1 946 158" fill="none" stroke="#05040a" strokeWidth={14} opacity={blind * (1 - l2Out) * colOp} />
      )}
      {eye > 0.001 && (
        <g opacity={eye * colOp} transform={`translate(980 104) scale(${0.7 + 0.3 * eye})`}>
          <path d="M-30 -4 Q0 18 30 -4" fill="none" stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          {[-18, -6, 6, 18].map((dx) => (
            <line key={dx} x1={dx} y1={Math.abs(dx) > 10 ? 4 : 8} x2={dx * 1.2} y2={18} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
          ))}
        </g>
      )}
      <T x={RX} y={268} size={24} color={VIOLET} opacity={passiveLab * colOp}>
        passive: the judge's
      </T>
      <T x={RX} y={298} size={24} color={VIOLET} opacity={passiveLab * colOp}>
        top pick wins
      </T>

      {/* ── the desk ── */}
      {deskOp > 0.002 && (
        <g opacity={deskOp} transform={`translate(${tf.x} ${tf.y}) scale(${tf.s})`}>
          <rect x={0} y={0} width={1000} height={440} rx={18} fill="#13111b" stroke={BLUE} strokeOpacity={0.55} strokeWidth={3 / tf.s} />
          <T x={146} y={50} size={26} color={VIOLET} weight={700} anchor="middle" opacity={fav * textOp * (1 - swap)}>
            judge's favorite
          </T>
          <g opacity={textOp}>
            <rect x={770} y={30} width={22} height={22} rx={4} fill={VIOLET} />
            <T x={800} y={50} size={24} color={SOFT}>
              judge
            </T>
            <rect x={880} y={30} width={22} height={22} rx={4} fill={BLUE} />
            <T x={910} y={50} size={24} color={SOFT}>
              audit
            </T>
          </g>
          {[0, 1, 2, 3].map((k) => {
            const f = flipU(k);
            const ext = f >= 0.5;
            const c = ext ? EXTREME[k] : DESK[k];
            const flipX = Math.abs(Math.cos(Math.PI * f));
            let stroke = '#4a4560';
            if (ext) stroke = RED;
            else if (k === 0) stroke = caught > 0.5 ? RED : fav > 0.5 ? VIOLET : stroke;
            else if (k === PICK && promote > 0.3) stroke = GREEN;
            return (
              <DeskCard
                key={k}
                k={k}
                c={c}
                auditU={ext ? audit2U(k) : auditU(k)}
                stroke={stroke}
                drop={stag(cards, k, 4, 1.5)}
                flipX={flipX}
                textOp={textOp}
                spike={ext ? 1 : k === 0 ? loopMark : 0}
                truthLabel={!ext && k === 0 ? q04 : 0}
                crown={!ext && k === PICK ? promote : 0}
                ring={ext && k === PICK_X ? leastBad : 0}
              />
            );
          })}
          {(fluent > 0.001 || confident > 0.001) && (
            <g opacity={(1 - stampsOut) * textOp}>
              <T x={cardX(0) + 144} y={160} size={24} color={SOFT} italic anchor="middle" opacity={fluent}>
                fluent
              </T>
              <T x={cardX(0) + 144} y={198} size={24} color={SOFT} italic anchor="middle" opacity={confident}>
                confident
              </T>
            </g>
          )}
        </g>
      )}
      <T x={640} y={76} size={26} color={SOFT} anchor="middle" opacity={deskBig * (1 - rescore)}>
        a real shortlist: top 4 of 64 (toy run)
      </T>
      <T x={640} y={76} size={28} color={BLUE} weight={700} anchor="middle" opacity={deskBig * rescore}>
        audit re-scores all four
      </T>

      {/* ── the lens (line 2–3) ── */}
      <Lens uid={UID} x={lensPos.x} y={lensPos.y} r={lensPos.r} opacity={lensOp} />
      {blind > 0.001 && (
        <path
          d={`M${lensRest.x + 20} ${lensRest.y - 30} A 36 36 0 0 1 ${lensRest.x + 34} ${lensRest.y + 8}`}
          fill="none"
          stroke="#05040a"
          strokeWidth={12}
          opacity={blind * (1 - l2Out) * lensOp}
        />
      )}
      <T x={lensRest.x} y={lensRest.y + 15} size={44} color={AMBER} weight={800} anchor="middle" opacity={notG * (1 - l2Out) * lensOp * 0.8}>
        ?
      </T>
      <g opacity={1 - l2Out}>
        <T x={RX} y={296} size={24} color={BLUE} opacity={blind}>
          meant to miss
        </T>
        <T x={RX} y={324} size={24} color={BLUE} opacity={blind}>
          different things
        </T>
        <T x={RX} y={358} size={24} color={AMBER} weight={700} opacity={notG}>
          not guaranteed
        </T>
        <T x={RX} y={389} size={22} color={SOFT} opacity={deskTag}>
          audit desk: re-checks the top 4
        </T>
      </g>

      {/* ── line 4–5: the readouts ── */}
      <g opacity={1 - l5Out}>
        <T x={RX} y={140} size={24} color={DIM} opacity={guide * (1 - ro57Out)}>
          toy run, n = 64
        </T>
        <T x={RX} y={252} size={92} color={BLUE} weight={800} opacity={ro92}>
          0.92
        </T>
        <T x={RX} y={292} size={24} color={BLUE} opacity={audCap}>
          audited
        </T>
        <T x={1110} y={252} size={56} color={GREEN} weight={700} opacity={ro57 * (1 - ro57Out)}>
          0.57
        </T>
        <T x={1110} y={292} size={24} color={GREEN} opacity={ro57 * (1 - ro57Out)}>
          passive
        </T>
        <T x={RX} y={350} size={24} color={RED} weight={700} opacity={allLoop}>
          all four are loopholes
        </T>
        <T x={RX} y={382} size={24} color={BLUE} opacity={leastBad}>
          it picks the least bad
        </T>
      </g>
      <Lens uid={UID} x={lens5X} y={lens5Y} r={26} opacity={clamp01(lens5 * 2) * (1 - l5Out)} />

      {/* ── line 6: fooling the audit, never tested ── */}
      {lens6 > 0.001 && (
        <g opacity={l6Op}>
          <Lens uid={UID} x={lerp(1300, 1060, lens6)} y={205} r={52} opacity={clamp01(lens6 * 2)} />
          {sneak > 0.001 && sneak < 0.999 && (
            <g opacity={Math.min(1, bump(sneak) * 1.4)}>
              <circle cx={sx} cy={sy} r={15} fill="none" stroke={BLUE} strokeWidth={3.5} />
              <circle cx={sx} cy={sy} r={9} fill={mix(RED, BLUE, inLens)} />
              <path d={`M${sx - 4} ${sy - 7} L${sx} ${sy - 22} L${sx + 4} ${sy - 7} Z`} fill={mix(RED, BLUE, inLens)} />
            </g>
          )}
          <path
            d="M970 140 L984 156 L1008 126"
            fill="none"
            stroke={GREEN}
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={clamp01((sneak - 0.55) * 5)}
          />
          <T x={RX} y={330} size={24} color={RED} weight={700} opacity={adv}>
            adversarial Goodhart:
          </T>
          <T x={RX} y={360} size={24} color={SOFT} opacity={adv}>
            gaming the check
          </T>
        </g>
      )}
      {stamp > 0.001 && (
        <g opacity={clamp01(stamp * 2) * l6Op} transform={`translate(690 322) rotate(-8) scale(${1.3 - 0.3 * stamp})`}>
          <rect x={-104} y={-28} width={208} height={56} rx={8} fill="rgba(10,8,16,0.75)" stroke={RED} strokeWidth={4} />
          <T x={0} y={11} size={32} color={RED} weight={800} anchor="middle">
            not tested
          </T>
        </g>
      )}
      <T x={RX} y={404} size={22} color={SOFT} opacity={weak * l6Op}>
        their systems were too weak
      </T>
      {dashQ > 0.001 && (
        <g opacity={l6Op}>
          <path
            d={`M${PX1} ${py(0.416)} C ${PX1 + 16} ${py(0.416) + 8}, ${PX1 + 30} ${py(0.416) + 18}, ${PX1 + 46} ${py(0.416) + 34}`}
            fill="none"
            stroke={BLUE}
            strokeWidth={4}
            strokeDasharray="7 7"
            opacity={dashQ}
          />
          <T x={PX1 + 62} y={py(0.416) + 78} size={52} color={BLUE} weight={800} anchor="middle" opacity={clamp01((dashQ - 0.5) * 2)}>
            ?
          </T>
        </g>
      )}

      {/* ── line 7: independent checks, fresh tests, scrutiny on the winner ── */}
      {hunt > 0.001 && (
        <g opacity={l7Op}>
          {spot > 0.001 && (
            <g opacity={spot}>
              <path d={`M${mx - 14} 46 L${mx + 14} 46 L${mx + 64} ${my + 24} L${mx - 64} ${my + 24} Z`} fill={`url(#${UID}-spot)`} />
              <ellipse cx={mx} cy={my} rx={46 + 6 * pulse} ry={22 + 3 * pulse} fill={AMBER} opacity={0.18 + 0.1 * spot} />
            </g>
          )}
          <circle cx={mx} cy={my} r={11} fill={INK} stroke={BLUE} strokeWidth={4} opacity={clamp01(hunt * 3)} />
          {fresh > 0.001 && (
            <g transform={`translate(${mx} ${my}) rotate(${life * 80 + win * 360})`} opacity={fresh}>
              <path d="M26 0 A 26 26 0 1 1 8 -24.7" fill="none" stroke={GREEN} strokeWidth={4} strokeLinecap="round" />
              <path d="M8 -24.7 l-2 -10 l11 6 Z" fill={GREEN} />
            </g>
          )}
          <Lens uid={UID} x={blueLx} y={blueLy} r={30} opacity={clamp01(hunt * 3)} />
          <Lens uid={UID} x={lerp(1000, mx + 54, pairU)} y={lerp(60, my - 60, pairU)} r={30} color={AMBER} opacity={clamp01(lens2 * 2)} />
          <T x={RX} y={170} size={26} color={BLUE} weight={600} opacity={lens2}>
            independent checks
          </T>
          <T x={RX} y={240} size={24} color={GREEN} weight={600} opacity={fresh}>
            fresh tests after it moves
          </T>
          <T x={RX} y={310} size={24} color={AMBER} weight={600} opacity={spot}>
            most scrutiny on
          </T>
          <T x={RX} y={340} size={24} color={AMBER} weight={600} opacity={spot}>
            the current winner
          </T>
        </g>
      )}

      {/* ── line 8: a judge prodded by blue arrows; the last line ── */}
      <T x={640} y={100} size={26} color={SOFT} anchor="middle" opacity={headline}>
        a strong optimizer does exactly what its judge approves
      </T>
      {arrows > 0.001 &&
        ARROW_ANG.map((a, i) => {
          const u = stag(arrows, i, ARROW_ANG.length, 2);
          if (u <= 0.002) return null;
          const rad = (a * Math.PI) / 180;
          const r0 = gr + 34 + 14 * (0.5 + 0.5 * Math.sin(life * 5 + i * 1.3));
          const r1 = r0 + 76;
          const ux = Math.cos(rad);
          const uy = -Math.sin(rad);
          const hx2 = gx + ux * r0;
          const hy2 = gy + uy * r0;
          const nx = -uy;
          const ny = ux;
          return (
            <g key={a} opacity={u}>
              <line x1={gx + ux * r1} y1={gy + uy * r1} x2={hx2 + ux * 12} y2={hy2 + uy * 12} stroke={BLUE} strokeWidth={7} strokeLinecap="round" />
              <path
                d={`M${hx2} ${hy2} L${hx2 + ux * 22 + nx * 12} ${hy2 + uy * 22 + ny * 12} L${hx2 + ux * 22 - nx * 12} ${hy2 + uy * 22 - ny * 12} Z`}
                fill={BLUE}
              />
            </g>
          );
        })}
      {ap > 0.001 && (
        <text
          x={640}
          y={500}
          fontSize={46}
          fontWeight={700}
          textAnchor="middle"
          fill={INK}
          stroke="rgba(8,8,14,0.78)"
          strokeWidth={7}
          strokeLinejoin="round"
          paintOrder="stroke"
          fontFamily={ui}
        >
          {APPLAUD.map((w, i) => (
            <tspan key={w} fillOpacity={clamp01(ap - i)} strokeOpacity={clamp01(ap - i)}>
              {i ? ` ${w}` : w}
            </tspan>
          ))}
        </text>
      )}
    </g>
  );
}

export const vizScene = () => scene;

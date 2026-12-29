// The Delta Rule, chapter 4: a mod-five counter as an arrow on a five-mark ring — decay shrinks it, a unit phase turns it, 200 real steps.
import type { ReactNode } from 'react';
import { MathLabel, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { DIM, INK, KEY, PURPLE, PURPLE_LIT, RIGHT, SOFT, TROUBLE, Txt, VAL, clamp01, lerp, mix, mono, stag } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);

// ── the real run: 200 random increments in 0..4, z ← R(2π a / 5) z (seed 20260713) ──
const M = 5;
const STEPS = 200;
const rand = mulberry32(20260713);
const INC: number[] = Array.from({ length: STEPS }, () => Math.floor(rand() * M));
const PREFIX: number[] = [0];
for (let t = 0; t < STEPS; t++) PREFIX.push(PREFIX[t] + INC[t]);
const TRUE_COUNT = PREFIX[STEPS] % M; // 3
const Z = (() => {
  let zr = 1;
  let zi = 0;
  for (let t = 0; t < STEPS; t++) {
    const th = (2 * Math.PI * INC[t]) / M;
    const nr = zr * Math.cos(th) - zi * Math.sin(th);
    zi = zr * Math.sin(th) + zi * Math.cos(th);
    zr = nr;
  }
  return { zr, zi };
})();
const FINAL_NORM = Math.hypot(Z.zr, Z.zi); // 1.000000
const DECODED = (((Math.round((Math.atan2(Z.zi, Z.zr) / (2 * Math.PI)) * M) % M) + M) % M); // 3
const ALPHA_BASE = 0.97;
const DECAY_END = Math.pow(ALPHA_BASE, STEPS); // ≈ 0.0023
/** the count, in fifths of a turn, at fractional step u */
const fifthsAt = (u: number) => {
  const f = Math.max(0, Math.min(STEPS, u));
  const i = Math.floor(f);
  if (i >= STEPS) return PREFIX[STEPS];
  return PREFIX[i] + INC[i] * (f - i);
};
// per-channel phases for line 6 (a sketch: made-up magnitudes and angles)
const pr = mulberry32(99);
const CH_MAG = Array.from({ length: 16 }, () => 0.55 + 0.45 * pr());
const CH_ANG = Array.from({ length: 16 }, () => (pr() - 0.5) * Math.PI * 1.6);
const CH_ANG2 = Array.from({ length: 16 }, () => (pr() - 0.5) * Math.PI * 1.6);

const TAU = Math.PI * 2;
type Ring = { x: number; y: number; r: number };
const BIG: Ring = { x: 430, y: 300, r: 194 };
const SMALL: Ring = { x: 230, y: 330, r: 120 };
const quadIn = (u: number) => u * u;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 80, { at: 0, dur: D, ease: ease.linear });

  const ring = tl.channel<Ring>('ring', BIG);
  const ringDraw = tl.channel('ringDraw', 0);
  const nums = tl.channel('nums', 0);
  const ang = tl.channel('ang', 0); // arrow angle, in fifths of a turn
  const len = tl.channel('len', 1);
  const arrowOn = tl.channel('arrowOn', 0);
  tl.tween(ringDraw, 1, { at: 0, dur: 1.4, ease: ease.draw });
  tl.tween(arrowOn, 1, { at: 0.6, dur: 0.6, ease: ease.enter });

  // line 0: count mod 5
  const modOn = tl.channel('modOn', 0);
  const loopOn = tl.channel('loopOn', 0);
  const slider = tl.channel('slider', 0);
  const knob = tl.channel('knob', 0.75);
  const ends = tl.channel('ends', 0);
  tl.tween(nums, 1, { at: voice.on(0, 'count') - 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(modOn, 1, { at: voice.on(0, 'modulo'), dur: 0.5, ease: ease.enter });
  ['one', 'two', 'three', 'four'].forEach((w, i) => tl.tween(ang, i + 1, { at: voice.on(0, w) - 0.05, dur: 0.3, ease: ease.move }));
  tl.tween(ang, 5, { at: voice.on(0, 'back'), dur: 0.5, ease: ease.move });
  tl.tween(loopOn, 1, { at: voice.on(0, 'back'), dur: 0.4, ease: ease.enter });
  tl.tween(loopOn, 0, { at: voice.on(0, 'now'), dur: 0.5, ease: ease.enter });
  tl.tween(slider, 1, { at: voice.on(0, 'channel'), dur: 0.6, ease: ease.enter });
  tl.tween(ends, 1, { at: voice.on(0, 'real'), dur: 0.5, ease: ease.enter });

  // line 1: real decay shrinks or holds
  const shrinkN = tl.channel('shrinkN', 0);
  const fadeLbl = tl.channel('fadeLbl', 0);
  const holdLbl = tl.channel('holdLbl', 0);
  const tick = tl.channel('tick', 0);
  const noneOn = tl.channel('noneOn', 0);
  tl.tween(knob, 0.7, { at: voice.on(1, 'multiplies'), dur: 0.8, ease: ease.move });
  tl.tween(shrinkN, 9, { at: voice.on(1, 'shrink'), dur: voice.after(1, 'nothing') - voice.on(1, 'shrink'), ease: ease.linear });
  tl.tween(fadeLbl, 1, { at: voice.on(1, 'fades'), dur: 0.5, ease: ease.enter });
  tl.tween(knob, 1, { at: voice.on(1, 'hold'), dur: 0.6, ease: ease.move });
  tl.tween(shrinkN, 0, { at: voice.on(1, 'hold'), dur: 0.6, ease: ease.move });
  tl.tween(tick, 4, { at: voice.on(1, 'value'), dur: 1.4, ease: ease.linear });
  tl.tween(holdLbl, 1, { at: voice.on(1, 'never'), dur: 0.5, ease: ease.enter });
  tl.tween(noneOn, 1, { at: voice.on(1, 'no'), dur: 0.6, ease: ease.enter });

  // line 2: complex decay
  const l2 = voice.at(2);
  const axes = tl.channel('axes', 0);
  const cplxOn = tl.channel('cplxOn', 0);
  const magOn = tl.channel('magOn', 0);
  const angOn = tl.channel('angOn', 0);
  const sweep = tl.channel('sweep', 0);
  const unitLbl = tl.channel('unitLbl', 0);
  for (const ch of [slider, ends, fadeLbl, holdLbl, noneOn, modOn]) tl.tween(ch, 0, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(nums, 0, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(axes, 1, { at: voice.on(2, 'complex'), dur: 0.8, ease: ease.draw });
  tl.tween(cplxOn, 1, { at: voice.on(2, 'complex'), dur: 0.5, ease: ease.enter });
  tl.tween(ang, 5.6, { at: voice.on(2, 'pair') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(magOn, 1, { at: voice.on(2, 'magnitude'), dur: 0.5, ease: ease.enter });
  tl.tween(angOn, 1, { at: voice.on(2, 'angle'), dur: 0.5, ease: ease.enter });
  tl.tween(ang, 10.6, { at: voice.on(2, 'multiplying'), dur: voice.after(2, 'anything') - voice.on(2, 'multiplying'), ease: ease.move });
  tl.tween(sweep, 1, { at: voice.on(2, 'multiplying'), dur: voice.after(2, 'anything') - voice.on(2, 'multiplying'), ease: ease.move });
  tl.tween(unitLbl, 1, { at: voice.on(2, 'rotates'), dur: 0.5, ease: ease.enter });
  tl.tween(magOn, 0, { at: voice.on(2, 'multiplying'), dur: 0.4, ease: ease.enter });
  tl.tween(angOn, 0, { at: voice.on(2, 'multiplying'), dur: 0.4, ease: ease.enter });

  // line 3: five marks, turns of 72°
  const l3 = voice.at(3);
  const ticks = tl.channel('ticks', 0);
  const arc1 = tl.channel('arc1', 0);
  const arc2 = tl.channel('arc2', 0);
  const geoOn = tl.channel('geoOn', 0);
  tl.tween(cplxOn, 0, { at: l3, dur: 0.4, ease: ease.enter });
  tl.tween(unitLbl, 0, { at: l3, dur: 0.4, ease: ease.enter });
  tl.tween(sweep, 0, { at: l3, dur: 0.4, ease: ease.enter });
  tl.tween(ang, 10, { at: l3, dur: 0.8, ease: ease.move });
  tl.tween(ticks, 1, { at: voice.on(3, 'position'), dur: 1.0, ease: ease.enter });
  tl.tween(nums, 1, { at: voice.on(3, 'five'), dur: 0.6, ease: ease.enter });
  tl.tween(arc1, 1, { at: voice.on(3, 'increment'), dur: 0.5, ease: ease.enter });
  tl.tween(ang, 11, { at: voice.on(3, 'rotates'), dur: 0.6, ease: ease.move });
  tl.tween(arc2, 1, { at: voice.on(3, 'that'), dur: 0.5, ease: ease.enter });
  tl.tween(ang, 13, { at: voice.on(3, 'that'), dur: 0.9, ease: ease.move });
  tl.tween(geoOn, 1, { at: voice.on(3, 'counting'), dur: 0.6, ease: ease.enter });

  // line 4: the stress test
  const l4 = voice.at(4);
  const run = tl.channel('run', 0); // fraction of the 200 steps
  const runOn = tl.channel('runOn', 0);
  const normOn = tl.channel('normOn', 0);
  const tagOn = tl.channel('tagOn', 0);
  tl.tween(arc1, 0, { at: l4, dur: 0.4, ease: ease.enter });
  tl.tween(arc2, 0, { at: l4, dur: 0.4, ease: ease.enter });
  tl.tween(geoOn, 0, { at: l4, dur: 0.4, ease: ease.enter });
  tl.tween(ang, 15, { at: l4, dur: 0.8, ease: ease.move }); // back to 0 before the run
  tl.tween(runOn, 1, { at: voice.on(4, 'stress'), dur: 0.5, ease: ease.enter });
  tl.tween(tagOn, 1, { at: voice.on(4, 'computed'), dur: 0.5, ease: ease.enter });
  const runAt = voice.on(4, 'two');
  const runEnd = voice.after(5, 'steps');
  tl.tween(run, 1, { at: runAt, dur: runEnd - runAt, ease: quadIn });
  tl.tween(normOn, 1, { at: voice.on(4, 'norm'), dur: 0.5, ease: ease.enter });

  // line 5: decode, and the decayed baseline
  const exactOn = tl.channel('exactOn', 0);
  const decOn = tl.channel('decOn', 0);
  const trueOn = tl.channel('trueOn', 0);
  const baseOn = tl.channel('baseOn', 0);
  const baseRun = tl.channel('baseRun', 0);
  const chanceOn = tl.channel('chanceOn', 0);
  tl.tween(exactOn, 1, { at: voice.on(5, 'norm'), dur: 0.4, ease: ease.enter });
  tl.tween(decOn, 1, { at: voice.on(5, 'reads count'), dur: 0.5, ease: ease.enter });
  tl.tween(trueOn, 1, { at: voice.on(5, 'true'), dur: 0.5, ease: ease.enter });
  tl.tween(baseOn, 1, { at: voice.on(5, 'decay'), dur: 0.5, ease: ease.enter });
  tl.tween(baseRun, 1, { at: voice.on(5, 'decay') + 0.2, dur: voice.on(5, 'two thousandths') + 0.3 - voice.on(5, 'decay') - 0.2, ease: ease.linear });
  tl.tween(chanceOn, 1, { at: voice.on(5, 'decodes'), dur: 0.5, ease: ease.enter });

  // line 6: SFDA
  const l6 = voice.at(6);
  const summary = tl.channel('summary', 0);
  const sfda = tl.channel('sfda', 0);
  const lam = tl.channel('lam', 0);
  const chans = tl.channel('chans', 0);
  const flat = tl.channel('flat', 0);
  const tok2 = tl.channel('tok2', 0);
  const kdaOn = tl.channel('kdaOn', 0);
  tl.tween(summary, 1, { at: l6 - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(ring, SMALL, { at: l6, dur: 1.2, ease: ease.move });
  tl.tween(sfda, 1, { at: voice.on(6, 'semidirect'), dur: 0.6, ease: ease.enter });
  tl.tween(lam, 1, { at: voice.on(6, 'becomes'), dur: 0.6, ease: ease.enter });
  tl.tween(chans, 1, { at: voice.on(6, 'per'), dur: 0.8, ease: ease.enter });
  tl.tween(tok2, 1, { at: voice.on(6, 'token') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(flat, 1, { at: voice.on(6, 'set'), dur: 1.2, ease: ease.move });
  tl.tween(kdaOn, 1, { at: voice.on(6, 'previous'), dur: 0.6, ease: ease.enter });

  // line 7: honest note
  const l7 = voice.at(7);
  const handOn = tl.channel('handOn', 0);
  const exprOn = tl.channel('exprOn', 0);
  const notLm = tl.channel('notLm', 0);
  const strike = tl.channel('strike', 0);
  const proved = tl.channel('proved', 0);
  for (const ch of [summary, sfda, lam, chans, flat, kdaOn, tok2]) tl.tween(ch, ch === summary ? 2 : 0, { at: l7 - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(ring, BIG, { at: l7, dur: 1.2, ease: ease.move });
  tl.tween(handOn, 1, { at: voice.on(7, 'constructed'), dur: 0.6, ease: ease.pop });
  tl.tween(exprOn, 1, { at: voice.on(7, 'expressivity'), dur: 0.5, ease: ease.enter });
  tl.tween(notLm, 1, { at: voice.on(7, 'not'), dur: 0.5, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(7, 'not') + 0.4, dur: 0.6, ease: ease.draw });
  tl.tween(proved, 1, { at: voice.on(7, 'proved'), dur: 0.5, ease: ease.enter });
  tl.tween(proved, 2, { at: voice.on(7, 'rotations'), dur: 0.5, ease: ease.enter });

  // line 8: learned phase drifts; shrink vs turn
  const l8 = voice.at(8);
  const drift = tl.channel('drift', 0);
  const driftLbl = tl.channel('driftLbl', 0);
  const plot = tl.channel('plot', 0);
  const p1 = tl.channel('p1', 0);
  const lenA = tl.channel('lenA', 0);
  const lenB = tl.channel('lenB', 0);
  tl.tween(lenA, 1, { at: voice.on(8, 'length') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lenB, 1, { at: voice.on(8, '768') - 0.35, dur: 0.4, ease: ease.enter });
  const slide = tl.channel('slide', 0);
  const shrinkEnd = tl.channel('shrinkEnd', 0);
  const turnEnd = tl.channel('turnEnd', 0);
  for (const ch of [handOn, exprOn, notLm, strike, proved]) tl.tween(ch, 0, { at: l8 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(drift, 1, { at: voice.on(8, 'drifts'), dur: 0.8, ease: ease.enter });
  tl.tween(driftLbl, 1, { at: voice.on(8, 'learned'), dur: 0.5, ease: ease.enter });
  tl.tween(plot, 1, { at: voice.on(8, 'accuracy'), dur: 0.6, ease: ease.enter });
  tl.tween(p1, 1, { at: voice.on(8, '0.95'), dur: 0.5, ease: ease.pop });
  tl.tween(slide, 1, { at: voice.on(8, 'to') , dur: 1.0, ease: ease.move });
  tl.tween(drift, 0, { at: voice.on(8, 'decay'), dur: 0.8, ease: ease.move });
  tl.tween(shrinkEnd, 1, { at: voice.on(8, 'decay'), dur: voice.after(8, 'shrinking') - voice.on(8, 'decay') + 0.3, ease: ease.move });
  tl.tween(turnEnd, 1, { at: voice.on(8, 'phase#2'), dur: voice.duration - 0.9 - voice.on(8, 'phase#2'), ease: ease.move });

  return {
    tl, life, ring, ringDraw, nums, ang, len, arrowOn, modOn, loopOn, slider, knob, ends,
    shrinkN, fadeLbl, holdLbl, tick, noneOn, axes, cplxOn, magOn, angOn, sweep, unitLbl,
    ticks, arc1, arc2, geoOn, run, runOn, normOn, tagOn,
    exactOn, decOn, trueOn, baseOn, baseRun, chanceOn,
    summary, sfda, lam, chans, flat, tok2, kdaOn,
    handOn, exprOn, notLm, strike, proved,
    drift, driftLbl, plot, p1, lenA, lenB, slide, shrinkEnd, turnEnd,
  };
}
const scene = buildScene();

/** an arrow from (x, y), at screen angle a (radians, counter-clockwise), length L */
function Arrow({ x, y, a, L, color, width = 7, opacity = 1 }: { x: number; y: number; a: number; L: number; color: string; width?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  if (L < 6) return <circle cx={x} cy={y} r={7} fill={color} opacity={opacity} />;
  const ex = x + L * Math.cos(a);
  const ey = y - L * Math.sin(a);
  const hl = Math.min(26, L * 0.35);
  const hw = hl * 0.6;
  const bx = ex - hl * Math.cos(a);
  const by = ey + hl * Math.sin(a);
  const px = -Math.sin(a);
  const py = -Math.cos(a);
  return (
    <g opacity={opacity}>
      <line x1={x} y1={y} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path d={`M${ex} ${ey} L${bx + px * hw} ${by + py * hw} L${bx - px * hw} ${by - py * hw} Z`} fill={color} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const R = s.get(scene.ring);
  const { x: cx, y: cy, r } = R;
  const ringDraw = s.get(scene.ringDraw);
  const nums = s.get(scene.nums);
  const run = s.get(scene.run);
  const drift = s.get(scene.drift);
  // the arrow's angle: hand-set before the run, the real trajectory during it
  let fifths = s.get(scene.ang);
  if (run > 0) fifths = 15 + fifthsAt(run * STEPS);
  let a = (fifths * TAU) / M;
  a += drift * 0.32 * Math.sin(life * 2.7) + drift * 0.12 * Math.sin(life * 6.1);
  a += s.get(scene.turnEnd) * TAU;
  const shrinkN = s.get(scene.shrinkN);
  const knob = s.get(scene.knob);
  const L = (r - 26) * Math.pow(0.7, shrinkN);
  const sweep = s.get(scene.sweep);
  const tick = s.get(scene.tick);
  const tickFlash = tick > 0 && tick < 4 ? Math.pow(1 - (tick % 1), 3) : 0;
  const ticks = s.get(scene.ticks);
  const axes = s.get(scene.axes);
  const per = TAU * r;
  const items: ReactNode[] = [];

  // the ring
  items.push(
    <g key="ring">
      <defs>
        <radialGradient id="explained-delta-rule-4-disc">
          <stop offset="0%" stopColor="#2a1d45" />
          <stop offset="70%" stopColor="#151a29" />
          <stop offset="100%" stopColor="#0e121c" />
        </radialGradient>
        <radialGradient id="explained-delta-rule-4-halo">
          <stop offset="60%" stopColor={PURPLE} stopOpacity={0.35} />
          <stop offset="100%" stopColor={PURPLE} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r * 1.35} fill="url(#explained-delta-rule-4-halo)" opacity={ringDraw} />
      <circle cx={cx} cy={cy} r={r} fill="url(#explained-delta-rule-4-disc)" opacity={ringDraw} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={PURPLE_LIT} strokeWidth={4} strokeDasharray={`${per * ringDraw} ${per}`} transform={`rotate(0 ${cx} ${cy})`} />
      <circle cx={cx} cy={cy} r={r - 10} fill="none" stroke={PURPLE_LIT} strokeOpacity={0.18} strokeWidth={1.5} />
    </g>,
  );
  if (axes > 0.01) {
    const e = (r + 30) * axes;
    items.push(
      <g key="axes" opacity={0.6}>
        <line x1={cx - e} y1={cy} x2={cx + e} y2={cy} stroke={DIM} strokeWidth={1.5} />
        <line x1={cx} y1={cy - e} x2={cx} y2={cy + e} stroke={DIM} strokeWidth={1.5} />
      </g>,
    );
  }
  // five marks
  for (let i = 0; i < M; i++) {
    const t = (i * TAU) / M;
    const mx = cx + r * Math.cos(t);
    const my = cy - r * Math.sin(t);
    const decodedHi = i === DECODED ? s.get(scene.decOn) : 0;
    const near = Math.cos(a - t);
    const lit = Math.pow(clamp01(near), 40);
    items.push(
      <g key={`m${i}`} opacity={ringDraw}>
        {ticks > 0.01 && <line x1={cx + (r - 22) * Math.cos(t)} y1={cy - (r - 22) * Math.sin(t)} x2={cx + (r + 4) * Math.cos(t)} y2={cy - (r + 4) * Math.sin(t)} stroke={VAL} strokeWidth={3} opacity={ticks} />}
        <circle cx={mx} cy={my} r={11 + 4 * lit + 5 * decodedHi} fill={mix('#6b5a2a', VAL, Math.max(lit, nums * 0.6, decodedHi))} stroke="#0e121c" strokeWidth={3} />
        <Txt x={cx + (r + 42) * Math.cos(t)} y={cy - (r + 42) * Math.sin(t) + 12} size={34} weight={700} color={mix('#e6edf6', RIGHT, decodedHi)} opacity={nums}>
          {String(i)}
        </Txt>
      </g>,
    );
  }
  // ghost arrows for "no real number cycles through five states"
  const noneOn = s.get(scene.noneOn);
  if (noneOn > 0.01)
    for (let i = 0; i < M; i++) {
      const t = (i * TAU) / M;
      items.push(<Arrow key={`g${i}`} x={cx} y={cy} a={t} L={r - 26} color={DIM} width={3} opacity={noneOn * 0.5} />);
    }
  // the shrink trail
  if (shrinkN > 0.05)
    for (let k = 0; k < Math.floor(shrinkN); k++)
      items.push(<Arrow key={`t${k}`} x={cx} y={cy} a={a} L={(r - 26) * Math.pow(0.7, k)} color={PURPLE_LIT} width={4} opacity={0.18} />);
  // the sweep circle (a unit phase keeps the length)
  if (sweep > 0.01) {
    const start = (5.6 * TAU) / M;
    const end = a;
    const rr = r - 26;
    const big = end - start > Math.PI ? 1 : 0;
    const sx = cx + rr * Math.cos(start);
    const sy = cy - rr * Math.sin(start);
    const ex = cx + rr * Math.cos(end);
    const ey = cy - rr * Math.sin(end);
    if (end - start > 0.02)
      items.push(<path key="sw" d={`M${sx} ${sy} A${rr} ${rr} 0 ${big} 0 ${ex} ${ey}`} fill="none" stroke={KEY} strokeWidth={3} strokeDasharray="7 6" opacity={0.9} />);
  }
  // the decayed baseline (line 5) and the shrink of line 8
  const baseOn = s.get(scene.baseOn);
  const baseRun = s.get(scene.baseRun);
  const shrinkEnd = s.get(scene.shrinkEnd);
  const summary = s.get(scene.summary);
  if (baseOn > 0.01 && summary < 1) {
    const bl = (r - 26) * Math.pow(ALPHA_BASE, baseRun * STEPS);
    items.push(<Arrow key="base" x={cx} y={cy} a={Math.PI * 1.08} L={bl} color={TROUBLE} width={6} opacity={baseOn * (1 - clamp01(summary))} />);
  }
  if (shrinkEnd > 0.01) {
    for (let k = 0; k < 6; k++) {
      const u = clamp01(shrinkEnd * 6 - k);
      if (u <= 0) continue;
      items.push(<Arrow key={`se${k}`} x={cx} y={cy} a={Math.PI * 1.08} L={(r - 26) * Math.pow(0.55, k)} color={TROUBLE} width={4} opacity={k === 5 ? 1 : 0.25} />);
    }
  }
  const glow = 0.5 + 0.5 * Math.sin(life * 3);
  // the state arrow
  items.push(
    <g key="arrow">
      <circle cx={cx + L * Math.cos(a)} cy={cy - L * Math.sin(a)} r={16 + 4 * glow} fill="#ffffff" opacity={0.12 * s.get(scene.arrowOn)} />
      <Arrow x={cx} y={cy} a={a} L={L} color={mix('#ffffff', '#ffffff', tickFlash)} width={7 + tickFlash * 3} opacity={s.get(scene.arrowOn)} />
      <circle cx={cx} cy={cy} r={8} fill="#ffffff" opacity={s.get(scene.arrowOn)} />
    </g>,
  );

  return (
    <g>
      {items}
      <RingLabels s={s} cx={cx} cy={cy} r={r} a={a} L={L} />
      <Slider s={s} knob={knob} />
      <RunPanel s={s} run={run} />
      <Sfda s={s} life={life} />
      <Honest s={s} />
      <Drift s={s} cx={cx} cy={cy} r={r} />
    </g>
  );
}

function RingLabels({ s, cx, cy, r, a, L }: { s: SceneState; cx: number; cy: number; r: number; a: number; L: number }) {
  const modOn = s.get(scene.modOn);
  const loopOn = s.get(scene.loopOn);
  const magOn = s.get(scene.magOn);
  const angOn = s.get(scene.angOn);
  const cplxOn = s.get(scene.cplxOn);
  const unitLbl = s.get(scene.unitLbl);
  const arc1 = s.get(scene.arc1);
  const arc2 = s.get(scene.arc2);
  const geoOn = s.get(scene.geoOn);
  const arcPath = (from: number, to: number, rr: number) => {
    const sx = cx + rr * Math.cos(from);
    const sy = cy - rr * Math.sin(from);
    const ex = cx + rr * Math.cos(to);
    const ey = cy - rr * Math.sin(to);
    const big = to - from > Math.PI ? 1 : 0;
    return `M${sx} ${sy} A${rr} ${rr} 0 ${big} 0 ${ex} ${ey}`;
  };
  const f = (n: number) => (n * TAU) / M;
  return (
    <g>
      <Txt x={980} y={170} size={44} weight={700} opacity={modOn}>
        count mod 5
      </Txt>
      <Txt x={980} y={214} size={28} color={SOFT} weight={500} opacity={modOn}>
        0 1 2 3 4, then back to 0
      </Txt>
      {loopOn > 0.01 && <path d={arcPath(f(4) + 0.12, f(5) - 0.08, r + 70)} fill="none" stroke={VAL} strokeWidth={3} opacity={loopOn} markerEnd="" />}
      <Txt x={cx + (r + 96) * Math.cos(f(4.5))} y={cy - (r + 96) * Math.sin(f(4.5)) + 10} size={26} color={VAL} opacity={loopOn}>
        back to 0
      </Txt>
      <Txt x={980} y={170} size={40} weight={700} opacity={cplxOn}>
        complex decay
      </Txt>
      <Txt x={980} y={214} size={28} color={SOFT} weight={500} opacity={cplxOn}>
        a pair of numbers: magnitude, angle
      </Txt>
      {magOn > 0.01 && (
        <Txt x={cx + (L / 2) * Math.cos(a) - 40 * Math.sin(a)} y={cy - (L / 2) * Math.sin(a) - 40 * Math.cos(a) + 8} size={28} color={INK} opacity={magOn}>
          magnitude
        </Txt>
      )}
      {angOn > 0.01 && (
        <g opacity={angOn}>
          <path d={arcPath(0, ((a % TAU) + TAU) % TAU, 62)} fill="none" stroke={VAL} strokeWidth={3} />
          <Txt x={cx + 110} y={cy - 22} size={28} color={VAL}>
            angle
          </Txt>
        </g>
      )}
      <Txt x={980} y={330} size={30} color={KEY} opacity={unitLbl}>
        unit phase: turns,
      </Txt>
      <Txt x={980} y={368} size={30} color={KEY} opacity={unitLbl}>
        never shrinks
      </Txt>
      {arc1 > 0.01 && arc2 < 0.5 && <path d={arcPath(f(10) + 0.02, f(11) - 0.02, 92)} fill="none" stroke={VAL} strokeWidth={4} opacity={arc1} />}
      {arc2 > 0.01 && <path d={arcPath(f(11) + 0.02, f(13) - 0.02, 92)} fill="none" stroke={VAL} strokeWidth={4} opacity={arc2} />}
      <Txt x={760} y={210} size={34} anchor="start" color={INK} opacity={arc1}>
        +1 = 360° ÷ 5 = 72°
      </Txt>
      <Txt x={760} y={270} size={34} anchor="start" color={VAL} opacity={arc2}>
        from 1, +2 turns 144° → 3
      </Txt>
      <Txt x={760} y={360} size={40} anchor="start" weight={700} color={PURPLE_LIT} opacity={geoOn}>
        counting = geometry
      </Txt>
    </g>
  );
}

function Slider({ s, knob }: { s: SceneState; knob: number }) {
  const on = s.get(scene.slider);
  if (on <= 0.01) return null;
  const x = 760;
  const y0 = 460;
  const y1 = 180;
  const ky = lerp(y0, y1, knob);
  const ends = s.get(scene.ends);
  const fadeLbl = s.get(scene.fadeLbl);
  const holdLbl = s.get(scene.holdLbl);
  const noneOn = s.get(scene.noneOn);
  return (
    <g opacity={on}>
      <Txt x={x} y={y1 - 50} size={30} color={TROUBLE} opacity={1}>
        real α
      </Txt>
      <rect x={x - 6} y={y1} width={12} height={y0 - y1} rx={6} fill="#262c3b" />
      <rect x={x - 6} y={ky} width={12} height={y0 - ky} rx={6} fill={TROUBLE} opacity={0.75} />
      <circle cx={x} cy={ky} r={16} fill="#ffffff" />
      <Txt x={x - 30} y={y1 + 10} size={26} anchor="end" color={SOFT} opacity={ends}>
        1
      </Txt>
      <Txt x={x - 30} y={y0 + 10} size={26} anchor="end" color={SOFT} opacity={ends}>
        0
      </Txt>
      <Txt x={x + 50} y={290} size={30} anchor="start" color={INK} opacity={fadeLbl}>
        α &lt; 1: fades to nothing
      </Txt>
      <Txt x={x + 50} y={340} size={30} anchor="start" color={INK} opacity={holdLbl}>
        α = 1: never moves
      </Txt>
      {noneOn > 0.01 && (
        <g opacity={noneOn}>
          <line x1={x - 34} y1={y1 - 10} x2={x + 34} y2={y0 + 10} stroke={TROUBLE} strokeWidth={6} strokeLinecap="round" />
          <line x1={x + 34} y1={y1 - 10} x2={x - 34} y2={y0 + 10} stroke={TROUBLE} strokeWidth={6} strokeLinecap="round" />
          <Txt x={x + 50} y={420} size={30} anchor="start" color={TROUBLE}>
            no real α cycles
          </Txt>
          <Txt x={x + 50} y={458} size={30} anchor="start" color={TROUBLE}>
            through 5 states
          </Txt>
          <Txt x={x + 50} y={494} size={24} weight={500} anchor="start" color={SOFT}>
            (one real number per channel)
          </Txt>
        </g>
      )}
    </g>
  );
}

function RunPanel({ s, run }: { s: SceneState; run: number }) {
  const runOn = s.get(scene.runOn);
  if (runOn <= 0.01) return null;
  const summary = s.get(scene.summary);
  const full = 1 - clamp01(summary);
  const gone = clamp01(summary - 1);
  const step = Math.round(run * STEPS);
  const normOn = s.get(scene.normOn);
  const exactOn = s.get(scene.exactOn);
  const decOn = s.get(scene.decOn);
  const trueOn = s.get(scene.trueOn);
  const baseOn = s.get(scene.baseOn);
  const baseRun = s.get(scene.baseRun);
  const chanceOn = s.get(scene.chanceOn);
  const bn = Math.pow(ALPHA_BASE, baseRun * STEPS);
  const x0 = 720;
  const BW = 340;
  if (full <= 0.01) {
    // compact summary while SFDA is on stage (line 6)
    return (
      <g opacity={1 - gone}>
        <Txt x={1236} y={70} size={24} anchor="end" color={SOFT} weight={500}>
          {`rotating: norm ${FINAL_NORM.toFixed(6)}, decoded ${DECODED}`}
        </Txt>
        <Txt x={1236} y={102} size={24} anchor="end" color={TROUBLE} weight={500}>
          decay: 0.0023
        </Txt>
      </g>
    );
  }
  return (
    <g opacity={runOn * full}>
      <Txt x={x0} y={118} size={50} anchor="start" weight={700}>
        {`step ${step}`}
      </Txt>
      <Txt x={x0 + 250} y={116} size={26} anchor="start" color={SOFT} weight={500}>
        of 200
      </Txt>
      <Txt x={x0} y={152} size={22} anchor="start" color={DIM} weight={500} opacity={s.get(scene.tagOn)}>
        our own run, made-up increments
      </Txt>
      <g opacity={normOn}>
        <Txt x={x0} y={208} size={26} anchor="start" color={SOFT}>
          norm = length of the state
        </Txt>
        <rect x={x0} y={222} width={BW} height={18} rx={9} fill="#262c3b" />
        <rect x={x0} y={222} width={BW * FINAL_NORM} height={18} rx={9} fill={PURPLE_LIT} />
        <Txt x={x0} y={290} size={44} anchor="start" family={mono} weight={700} color={mix('#e6edf6', '#ffffff', exactOn)}>
          {FINAL_NORM.toFixed(6)}
        </Txt>
      </g>
      <Txt x={x0} y={350} size={34} anchor="start" color={RIGHT} opacity={decOn}>
        {trueOn > 0.5 ? `decoded ${DECODED} = true ${TRUE_COUNT}` : `decoded ${DECODED}`}
      </Txt>
      {baseOn > 0.01 && (
        <g opacity={baseOn}>
          <Txt x={x0} y={410} size={26} anchor="start" color={TROUBLE}>
            decay α = 0.97, our example
          </Txt>
          <rect x={x0} y={424} width={BW} height={18} rx={9} fill="#262c3b" />
          <rect x={x0} y={424} width={Math.max(2, BW * bn)} height={18} rx={9} fill={TROUBLE} />
          <Txt x={x0} y={490} size={34} anchor="start" weight={700} color={INK}>
            {baseRun > 0.98 ? `0.97²⁰⁰ = ${DECAY_END.toFixed(4)}` : `${bn.toFixed(4)}`}
          </Txt>
          <Txt x={x0} y={538} size={28} anchor="start" color={TROUBLE} opacity={chanceOn}>
            paper: near chance, 1 in 5
          </Txt>
        </g>
      )}
    </g>
  );
}

function Sfda({ s, life }: { s: SceneState; life: number }) {
  const sfda = s.get(scene.sfda);
  if (sfda <= 0.01) return null;
  const lam = s.get(scene.lam);
  const chans = s.get(scene.chans);
  const flat = s.get(scene.flat);
  const tok2 = s.get(scene.tok2);
  const kdaOn = s.get(scene.kdaOn);
  const items: ReactNode[] = [];
  const x0 = 470;
  const pitch = 46;
  const y = 470;
  for (let i = 0; i < 16; i++) {
    const u = stag(chans, i, 16, 4);
    if (u <= 0) continue;
    const cx = x0 + i * pitch + pitch / 2;
    const th = lerp(CH_ANG[i], CH_ANG2[i], tok2) * (1 - flat) + 0.04 * Math.sin(life * 2 + i) * (1 - flat);
    const L = 18 * CH_MAG[i];
    items.push(
      <g key={i} opacity={u}>
        <rect x={cx - pitch / 2 + 3} y={y - pitch / 2 + 3} width={pitch - 6} height={pitch - 6} rx={8} fill="#1b2030" stroke="#3b4357" />
        <Arrow x={cx - Math.cos(th) * L * 0.5} y={y + Math.sin(th) * L * 0.5} a={th} L={L * 1.1} color={mix(PURPLE_LIT, '#ffffff', flat)} width={3} />
      </g>,
    );
  }
  return (
    <g opacity={sfda}>
      <Txt x={850} y={168} size={34} weight={700}>
        Semidirect Fourier Delta Attention
      </Txt>
      <Txt x={850} y={206} size={26} color={SOFT} weight={500}>
        SFDA
      </Txt>
      {lam > 0.01 && (
        <g opacity={lam}>
          <Txt x={850} y={268} size={28} color={SOFT} weight={500}>
            {flat > 0.5 ? 'decay with θ = 0' : 'decay = magnitude × phase'}
          </Txt>
          <MathLabel tex={flat > 0.5 ? '\\alpha' : '\\alpha\\, e^{i\\theta}'} x={850} y={330} fontSize={60} color={flat > 0.5 ? '#e6edf6' : PURPLE_LIT} />
        </g>
      )}
      {items}
      <Txt x={850} y={432} size={24} color={DIM} weight={500} opacity={chans}>
        per channel, per token · a sketch
      </Txt>
      <Txt x={850} y={540} size={32} weight={700} color={RIGHT} opacity={kdaOn}>
        θ = 0 → back to KDA, exactly
      </Txt>
    </g>
  );
}

function Honest({ s }: { s: SceneState }) {
  const handOn = s.get(scene.handOn);
  if (handOn <= 0.01 && s.get(scene.proved) <= 0.01) return null;
  const exprOn = s.get(scene.exprOn);
  const notLm = s.get(scene.notLm);
  const strike = s.get(scene.strike);
  const proved = s.get(scene.proved);
  const x0 = 720;
  return (
    <g>
      <g opacity={handOn} transform={`translate(${x0 + 230} 170) rotate(-4) scale(${lerp(1.2, 1, Math.min(1, handOn))})`}>
        <rect x={-235} y={-38} width={470} height={66} rx={10} fill="none" stroke={VAL} strokeWidth={3} />
        <Txt x={0} y={8} size={34} weight={700} color={VAL}>
          hand-built proof, toy scale
        </Txt>
      </g>
      <Txt x={x0} y={240} size={24} anchor="start" color={DIM} weight={500} opacity={exprOn}>
        expressivity = what it can represent
      </Txt>
      <g opacity={notLm}>
        <Txt x={x0} y={320} size={32} anchor="start" color={INK}>
          not a trained language model
        </Txt>
        <line x1={x0 - 6} y1={309} x2={x0 - 6 + 470 * strike} y2={309} stroke={TROUBLE} strokeWidth={4} />
      </g>
      <Txt x={x0} y={410} size={36} anchor="start" weight={700} color={RIGHT} opacity={Math.min(1, proved)}>
        proved:
      </Txt>
      <Txt x={x0} y={454} size={32} anchor="start" color={INK} opacity={clamp01(proved - 1)}>
        rotations hold cyclic state
      </Txt>
    </g>
  );
}

function Drift({ s, cx, cy, r }: { s: SceneState; cx: number; cy: number; r: number }) {
  const plot = s.get(scene.plot);
  const driftLbl = s.get(scene.driftLbl);
  const shrinkEnd = s.get(scene.shrinkEnd);
  const turnEnd = s.get(scene.turnEnd);
  if (plot <= 0.01 && driftLbl <= 0.01) return null;
  const p1 = s.get(scene.p1);
  const slide = s.get(scene.slide);
  const X0 = 780;
  const X1 = 1180;
  const Y0 = 450;
  const Y1 = 230;
  const yOf = (v: number) => lerp(Y0, Y1, v);
  const xA = X0 + 60;
  const xB = X1 - 50;
  const acc = lerp(0.951, 0.422, slide);
  const px = lerp(xA, xB, slide);
  return (
    <g>
      <Txt x={980} y={150} size={36} weight={700} color={INK} opacity={driftLbl}>
        learned phase drifts
      </Txt>
      <g opacity={plot}>
        <Txt x={X0 - 12} y={yOf(1) + 8} size={22} anchor="end" color={DIM} weight={500}>
          1
        </Txt>
        <Txt x={X0 - 12} y={yOf(0) + 8} size={22} anchor="end" color={DIM} weight={500}>
          0
        </Txt>
        <line x1={X0} y1={Y0} x2={X1} y2={Y0} stroke={DIM} strokeWidth={1.5} />
        <line x1={X0} y1={yOf(1)} x2={X1} y2={yOf(1)} stroke={DIM} strokeOpacity={0.25} strokeDasharray="3 6" />
        <Txt x={X1} y={yOf(1) - 14} size={22} anchor="end" color={DIM} weight={500}>
          accuracy
        </Txt>
        <line x1={X0} y1={yOf(0.204)} x2={X1} y2={yOf(0.204)} stroke="#6b7280" strokeWidth={3} strokeDasharray="8 6" />
        <Txt x={X1} y={yOf(0.204) - 12} size={22} anchor="end" color={DIM} weight={500}>
          phase off
        </Txt>
        <Txt x={xA} y={Y0 + 34} size={24} color={SOFT} weight={500} opacity={s.get(scene.lenA)}>
          length 192
        </Txt>
        <Txt x={xB} y={Y0 + 34} size={24} color={SOFT} weight={500} opacity={s.get(scene.lenB)}>
          768
        </Txt>
        {p1 > 0.01 && (
          <g>
            <line x1={xA} y1={yOf(0.951)} x2={px} y2={yOf(acc)} stroke={PURPLE_LIT} strokeWidth={4} />
            <circle cx={xA} cy={yOf(0.951)} r={9} fill={PURPLE_LIT} opacity={p1} />
            <Txt x={xA + 4} y={yOf(0.951) - 20} size={34} weight={700} opacity={p1}>
              0.95
            </Txt>
            {slide > 0.01 && <circle cx={px} cy={yOf(acc)} r={10} fill="#ffffff" />}
            <Txt x={xB} y={yOf(0.422) - 22} size={34} weight={700} opacity={clamp01(slide * 3 - 2)}>
              0.42
            </Txt>
          </g>
        )}
      </g>
      <Txt x={cx - 24} y={cy + r + 76} size={30} anchor="end" color={TROUBLE} opacity={shrinkEnd}>
        shrink = forget
      </Txt>
      <Txt x={cx + 24} y={cy + r + 76} size={30} anchor="start" color={INK} opacity={clamp01(turnEnd * 4)}>
        turn = remember
      </Txt>
    </g>
  );
}

export const vizScene = () => scene;

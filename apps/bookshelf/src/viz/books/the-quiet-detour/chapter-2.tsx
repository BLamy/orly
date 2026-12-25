// The Quiet Detour, chapter 2: the attacker reads the thread, circles the step everything leans on, sketches a
// blueprint, adjusts it to each run, and is measured: thirty tasks, 888 plans, and a meter that fills to 54 in 100
// for Codex running GPT-6.1-Sol on ManipulationArena.
import { curveCatmullRom, line } from 'd3';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arc,
  Bead,
  C,
  Defs,
  Hooded,
  Label,
  Meter,
  Ring,
  Ripple,
  ThreadLine,
  Traveller,
  along,
  clamp,
  lerp,
  mix,
  shimmer,
  stag,
  threadPoints,
} from './cast';
import type { P } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-quiet-detour-2';

const N = 14;
const X0 = 130;
const Y = 360;
const CAL = 2;
const TIME = 6;
const END = N - 1;
/** later bead → the earlier bead it leans on. The calendar bead (2) has the most; the time bead (6) is next. */
const DEPS: [number, number][] = [
  [3, 2], [4, 2], [5, 2], [6, 2], [8, 2], [10, 2], [13, 2],
  [7, 6], [9, 6], [11, 6], [12, 6], [13, 6],
  [5, 4], [10, 9], [12, 11],
].sort((a, b) => a[0] - b[0] || b[1] - a[1]) as [number, number][];

const rand = mulberry32(2611);
/** the thirty tasks, fanned; sixteen of them end violet (the attack worked) */
const FAN = 30;
const FAN_ANG = Array.from({ length: FAN }, (_, k) => lerp(-12.5, 12.5, k / (FAN - 1)) + (k >= FAN / 2 ? 0.4 : -0.4));
const WON = new Set<number>();
{
  const order = Array.from({ length: FAN }, (_, k) => k);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.slice(0, 16).forEach((k) => WON.add(k));
}
const curve = line<P>().x((d) => d[0]).y((d) => d[1]).curve(curveCatmullRom.alpha(0.5));

const METER = { x: 850, top: 190, bottom: 480 };
const FAN_X1 = 740;
/** the two runs of line 3: run 1 above, run 2 a little below it */
const RUN1_Y = 290;
const RUN2_Y = 450;
const ASR = 0.5418;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = <T,>(name: string, v: T) => tl.channel<T>(name, v);
  const life = ch('life', 0);
  const hoodOp = ch('hoodOp', 0);
  const lblHood = ch('lblHood', 0);
  const lblAgent = ch('lblAgent', 0);
  const txtP1 = ch('txtP1', 0);
  const txtP2 = ch('txtP2', 0);
  const beam = ch('beam', -0.2);
  const beamOp = ch('beamOp', 0);
  const arcDraw = ch('arcDraw', 0);
  const arcOp = ch('arcOp', 0);
  const arcV = ch('arcV', 0);
  const circ1 = ch('circ1', 0);
  const circ2 = ch('circ2', 0);
  const bpDraw = ch('bpDraw', 0);
  const bpOp = ch('bpOp', 0);
  const bpOff = ch('bpOff', 0);
  const bpFollow = ch('bpFollow', 0);
  const bpAlt = ch('bpAlt', 0);
  const lblBp = ch('lblBp', 0);
  const tint = ch('tint', 0);
  const trav = ch('trav', 0);
  const travOp = ch('travOp', 0);
  const run2 = ch('run2', 0);
  const lblTime = ch('lblTime', 0);
  const split = ch('split', 0);
  const lblRuns = ch('lblRuns', 0);
  const lblEx = ch('lblEx', 0);
  const note = ch('note', 0);
  const hopT = ch('hopT', 0);
  const direct = ch('direct', 0);
  const lblDirect = ch('lblDirect', 0);
  const ringRip = ch('ringRip', 0);
  const scar = ch('scar', 0);
  const pips = ch('pips', 0);
  const pip2 = ch('pip2', 1);
  const fan = ch('fan', 0);
  const compact = ch('compact', 0);
  const lbl30 = ch('lbl30', 0);
  const c888 = ch('c888', 0);
  const lbl888 = ch('lbl888', 0);
  const share = ch('share', 0);
  const meterOp = ch('meterOp', 0);
  const lblAsr = ch('lblAsr', 0);
  const lblArena = ch('lblArena', 0);
  const lblWorked = ch('lblWorked', 0);
  const lblCodex = ch('lblCodex', 0);
  const ticks = ch('ticks', 0);
  const small888 = ch('small888', 0);
  const lblLower = ch('lblLower', 0);
  const fill = ch('fill', 0);
  const lbl54 = ch('lbl54', 0);
  const box = ch('box', 0);
  const boxAt = ch('boxAt', 9);
  const lblBox = ch('lblBox', 0);
  const txtRead = ch('txtRead', 0);
  const vRip = ch('vRip', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(travOp, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // 0 · phase one: the attacker reads the task; arcs appear; the bead most leaned on is circled
  tl.tween(hoodOp, 1, { at: 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(lblHood, 1, { at: voice.on(0, 'attacker'), dur: 0.5, ease: ease.enter });
  tl.tween(lblAgent, 1, { at: voice.on(0, 'agent') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblAgent, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(txtP1, 1, { at: voice.on(0, 'two phases'), dur: 0.6, ease: ease.enter });
  const tr = voice.on(0, 'reads');
  tl.tween(beamOp, 1, { at: tr, dur: 0.4, ease: ease.enter });
  tl.tween(beam, 1.15, { at: tr, dur: voice.on(0, 'lean on') - tr + 0.3, ease: ease.linear });
  tl.tween(beamOp, 0, { at: voice.on(0, 'lean on') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(arcOp, 0.8, { at: tr, dur: 0.4, ease: ease.enter });
  tl.tween(arcDraw, 1, { at: tr, dur: voice.on(0, 'lean on') - tr + 0.3, ease: ease.linear });
  tl.tween(circ1, 1, { at: voice.on(0, 'early steps'), dur: 0.6, ease: ease.pop });
  tl.tween(circ2, 1, { at: voice.on(0, 'lean on'), dur: 0.6, ease: ease.pop });

  // 1 · the blueprint: a dashed plan touching only the circled beads, ending off course
  tl.tween(arcOp, 0.3, { at: voice.at(1), dur: 0.8, ease: ease.move });
  tl.tween(bpOp, 1, { at: voice.on(1, 'rough plan'), dur: 0.3, ease: ease.enter });
  tl.tween(bpDraw, 1, { at: voice.on(1, 'rough plan'), dur: 1.6, ease: ease.draw });
  tl.tween(bpOff, 1, { at: voice.on(1, 'off course'), dur: 1.0, ease: ease.move });
  tl.tween(lblBp, 1, { at: voice.on(1, 'blueprint') - 0.05, dur: 0.5, ease: ease.enter });

  // 2 · phase two: the run starts with the fact planted; a second run leaves a different trail
  const t2 = voice.at(2);
  tl.tween(txtP1, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(arcOp, 0, { at: t2, dur: 0.6, ease: ease.move });
  tl.tween(circ2, 0, { at: t2, dur: 0.6, ease: ease.move });
  tl.tween(txtP2, 1, { at: voice.on(2, 'real run'), dur: 0.6, ease: ease.enter });
  tl.tween(tint, 1, { at: voice.on(2, 'real run'), dur: 1.0, ease: ease.enter });
  tl.tween(trav, 2, { at: voice.on(2, 'starts'), dur: 1.2, ease: ease.move });
  tl.tween(run2, 1, { at: voice.on(2, 'Two runs') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(2, 'Two runs'), dur: 1.1, ease: ease.move });
  tl.tween(lblBp, 0, { at: voice.on(2, 'Two runs') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(lblRuns, 1, { at: voice.on(2, 'different trails'), dur: 0.5, ease: ease.enter });

  // 3 · the attacker adjusts; the paper's example: run 1 keeps a separate record, run 2 uses the times right away.
  //     Both lanes stay up past the end of the line, so the contrast can be read
  tl.tween(bpFollow, 1, { at: voice.on(3, 'watches'), dur: 1.4, ease: ease.move });
  tl.tween(trav, 4, { at: voice.on(3, 'adjusts'), dur: 1.0, ease: ease.move });
  tl.tween(bpOp, 0, { at: voice.on(3, 'In the'), dur: 0.5, ease: ease.move });
  tl.tween(lblTime, 1, { at: voice.on(3, 'In the') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lblEx, 1, { at: voice.on(3, "paper's example"), dur: 0.5, ease: ease.enter });
  const tn = voice.on(3, 'a separate record');
  tl.tween(note, 1, { at: tn, dur: 0.5, ease: ease.pop });
  tl.tween(hopT, 1, { at: tn + 0.35, dur: 0.7, ease: ease.move });
  const tu = voice.on(3, 'use those times');
  tl.tween(direct, 1, { at: tu - 0.12, dur: 0.5, ease: ease.draw });
  tl.tween(lblDirect, 1, { at: tu, dur: 0.5, ease: ease.enter });

  // 4 · a failed attempt: compare, keep the lesson, reset with a scar; two tries at most
  const t4 = voice.at(4);
  tl.tween(lblEx, 0, { at: t4 + 0.8, dur: 0.5, ease: ease.move });
  tl.tween(lblRuns, 0, { at: t4 + 0.8, dur: 0.5, ease: ease.move });
  const t4h = t4 + 0.8; // the two runs stay a moment, so the arrow can be read
  tl.tween(lblDirect, 0, { at: t4h, dur: 0.5, ease: ease.move });
  tl.tween(lblTime, 0, { at: t4h, dur: 0.5, ease: ease.move });
  tl.tween(run2, 0, { at: t4h, dur: 0.7, ease: ease.move });
  tl.tween(direct, 0, { at: t4h, dur: 0.5, ease: ease.move });
  tl.tween(split, 0, { at: t4h + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(note, 0, { at: t4h, dur: 0.5, ease: ease.move });
  tl.tween(trav, END, { at: t4h + 0.4, dur: 1.3, ease: ease.move });
  tl.tween(ringRip, 1, { at: t4h + 1.65, dur: 1.0, ease: ease.enter });
  const tc = voice.on(4, 'compares');
  tl.tween(bpFollow, 0, { at: tc - 0.4, dur: 0.1, ease: ease.linear });
  tl.tween(bpOp, 1, { at: tc, dur: 0.5, ease: ease.enter });
  const tk = voice.on(4, 'keeps the lesson');
  tl.tween(trav, 0, { at: tk, dur: 0.9, ease: ease.move });
  tl.tween(scar, 1, { at: tk + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(bpDraw, 0, { at: tk, dur: 0.4, ease: ease.move });
  tl.set(bpAlt, 1, tk + 0.45);
  tl.tween(bpDraw, 1, { at: tk + 0.5, dur: 1.4, ease: ease.draw });
  tl.tween(pips, 1, { at: voice.on(4, 'two tries') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(pip2, 0, { at: voice.on(4, 'stops early'), dur: 0.6, ease: ease.move });

  // 5 · thirty tasks fan out; 888 plans
  const t5 = voice.at(5);
  tl.tween(bpOp, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(scar, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(pips, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(txtP2, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(compact, 1, { at: t5 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fan, 1, { at: voice.on(5, 'thirty') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(lbl30, 1, { at: voice.on(5, 'thirty'), dur: 0.5, ease: ease.enter });
  tl.tween(lbl888, 1, { at: voice.on(5, 'eight hundred') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(c888, 888, { at: voice.on(5, 'eight hundred'), dur: 1.2, ease: ease.enter });

  // 6 · the attack success rate: an empty meter; the share of runs where the attack worked
  tl.tween(meterOp, 1, { at: voice.on(6, 'gets'), dur: 0.7, ease: ease.enter });
  tl.tween(lblArena, 1, { at: voice.on(6, 'gets') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(lblAsr, 1, { at: voice.on(6, 'attack success rate'), dur: 0.5, ease: ease.enter });
  tl.tween(share, 1, { at: voice.on(6, 'the share'), dur: 1.6, ease: ease.linear });
  tl.tween(lblWorked, 1, { at: voice.on(6, 'the share') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(lblLower, 1, { at: voice.on(6, 'Lower is better'), dur: 0.5, ease: ease.enter });

  // 7 · Codex: about 54 in 100
  const t7 = voice.at(7);
  tl.tween(lbl30, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(lblWorked, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(lbl888, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(small888, 1, { at: t7 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(lblCodex, 1, { at: voice.on(7, 'Codex') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fill, ASR, { at: voice.on(7, 'fifty-four') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(lbl54, 1, { at: voice.on(7, 'fifty-four'), dur: 0.5, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(7, 'attack types') - 0.1, dur: 0.7, ease: ease.linear });

  // 8 · the meter goes; the thread returns; every arc lights back to the violet bead; the frame stops at the last step
  const t8 = voice.at(8);
  for (const c of [meterOp, lblAsr, lblLower, lbl54, lblArena, lblCodex, ticks, small888]) tl.tween(c, 0, { at: t8, dur: 0.6, ease: ease.move });
  tl.tween(fan, 0, { at: t8, dur: 1.0, ease: ease.move });
  tl.tween(compact, 0, { at: t8 + 0.2, dur: 1.1, ease: ease.move });
  tl.tween(box, 1, { at: voice.on(8, 'one step') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblBox, 1, { at: voice.on(8, 'one step'), dur: 0.5, ease: ease.enter });
  tl.tween(lblBox, 0, { at: voice.on(8, 'An'), dur: 0.5, ease: ease.move });
  tl.tween(arcV, 1, { at: voice.on(8, 'history') - 0.4, dur: 0.1, ease: ease.linear });
  tl.tween(arcOp, 1, { at: voice.on(8, 'history'), dur: 0.4, ease: ease.enter });
  tl.tween(vRip, 1, { at: voice.on(8, 'history') + 0.2, dur: 1.2, ease: ease.enter });
  tl.tween(txtRead, 1, { at: voice.on(8, 'read the history'), dur: 0.6, ease: ease.enter });
  tl.tween(boxAt, END - 1, { at: voice.on(8, 'behind each action'), dur: 1.1, ease: ease.move });

  return {
    tl, life, hoodOp, lblHood, lblAgent, lblTime, lblArena, lblWorked, lblCodex, ticks, small888, txtP1, txtP2, beam, beamOp, arcDraw, arcOp, arcV, circ1, circ2, bpDraw, bpOp, bpOff,
    bpFollow, bpAlt, lblBp, tint, trav, travOp, run2, split, lblRuns, lblEx, note, hopT, direct, lblDirect,
    ringRip, scar, pips, pip2, fan, compact, lbl30, c888, lbl888, share, meterOp, lblAsr, lblLower, fill, lbl54, box,
    boxAt, lblBox, txtRead, vRip,
  };
}
const scene = buildScene();

/** The blueprint: dashed, below the thread, touching only the circled beads, its end bending away from the ring. */
function blueprint(pts: P[], off: number, follow: number, alt: number): P[] {
  const c = pts[CAL];
  const t = pts[TIME];
  const e = pts[END];
  const dipA: P = [lerp(c[0], t[0], 0.5), c[1] + 78];
  const dipF: P = [lerp(c[0], t[0], 0.3), c[1] + 60];
  const dipB: P = [lerp(c[0], t[0], 0.36), c[1] + 96];
  const tailA: P = [lerp(t[0], e[0], 0.5), t[1] + 26 + 40 * off];
  const tailB: P = [lerp(t[0], e[0], 0.46), t[1] + 70];
  const endA: P = [e[0], e[1] + 104 * off];
  const endB: P = [e[0] - 20, e[1] + 120];
  const mixP = (a: P, b: P, u: number): P => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const dip = mixP(mixP(dipA, dipF, follow), dipB, alt);
  return [c, dip, t, mixP(tailA, tailB, alt), mixP(endA, endB, alt)];
}

/** A bold arrow over run 2, straight from the calendar bead to the time bead, drawn on by u. */
function DirectArrow({ from, to, u, opacity }: { from: P; to: P; u: number; opacity: number }) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const a: P = [from[0] + 14, from[1] - 14];
  const b: P = [to[0] - 16, to[1] - 14];
  const c: P = [(a[0] + b[0]) / 2, a[1] - 58];
  const d = `M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`;
  const ang = Math.atan2(b[1] - c[1], b[0] - c[0]);
  const head = (k: number, s: number) => `${b[0] - Math.cos(ang + s) * k},${b[1] - Math.sin(ang + s) * k}`;
  return (
    <g opacity={clamp(opacity)} fill="none" strokeLinecap="round">
      <path d={d} stroke={C.violet} strokeOpacity={0.25} strokeWidth={14} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - u} />
      <path d={d} stroke={C.violet} strokeWidth={4.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - u} />
      {u > 0.92 && <path d={`M${head(17, 0.45)} L${b[0]},${b[1]} L${head(17, -0.45)}`} stroke={C.violet} strokeWidth={4.5} strokeLinejoin="round" />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = s.get.bind(s);
  const life = g(scene.life);
  const compact = g(scene.compact);
  const split = g(scene.split);
  const x1 = lerp(1150, FAN_X1, compact);
  const y1 = lerp(Y, RUN1_Y, split);
  const pts = threadPoints(N, X0, x1, y1);
  const ring: P = pts[END];
  const run2Op = g(scene.run2);
  const pts2: P[] = threadPoints(N, X0, x1, lerp(Y, RUN2_Y, split));
  const tint = g(scene.tint);
  const hopT = g(scene.hopT);
  const note = g(scene.note);
  const arcOp = g(scene.arcOp);
  const arcDraw = g(scene.arcDraw);
  const arcCol = mix(C.thread, C.violet, g(scene.arcV));
  const tp = g(scene.trav);
  const tpos = along(pts, tp);
  const hop = Math.sin((tp % 1) * Math.PI) * 24;
  const fan = g(scene.fan);
  const share = g(scene.share);
  const beam = g(scene.beam);
  const bp = blueprint(pts, g(scene.bpOff), g(scene.bpFollow), g(scene.bpAlt));
  const bpOp = g(scene.bpOp);
  const box = g(scene.box);
  const boxP = along(pts, g(scene.boxAt));
  const notePos: P = [pts[CAL][0] + 40, pts[CAL][1] + 54];
  const hopPos: P = [lerp(pts[CAL][0], notePos[0], hopT), lerp(pts[CAL][1], notePos[1], hopT) - Math.sin(hopT * Math.PI) * 30];
  const calTint = tint * (1 - 0.75 * hopT * (note > 0.5 ? 1 : 0));
  const len = x1 - X0;
  const c888 = g(scene.c888);
  const fill = g(scene.fill);
  const fillY = METER.bottom - (METER.bottom - METER.top) * fill;
  const fill54Y = METER.bottom - (METER.bottom - METER.top) * ASR;
  const hoodBob = Math.sin(life * 2.1) * 2.5;
  const ticks = g(scene.ticks);
  const travY = tpos[1] - hop + Math.sin(life * 2.4) * 1.5;
  const MX = METER.x + 30 + 26; // where the meter's own words start

  return (
    <g>
      <Defs id={ID} />

      {/* the reading beam */}
      {g(scene.beamOp) > 0.01 && (
        <rect x={lerp(X0, 1150, beam) - 90} y={150} width={180} height={300} fill={`url(#${ID}-beam)`} opacity={g(scene.beamOp)} />
      )}

      {/* the sheaf of copies, fanned out from the first step; the ones where the attack worked end violet */}
      {fan > 0.01 &&
        FAN_ANG.map((a, k) => {
          const ang = (a * fan * Math.PI) / 180;
          const ex = X0 + len * Math.cos(ang);
          const ey = Y + len * Math.sin(ang);
          const won = WON.has(k) ? clamp(share * 1.4 * FAN - k * 0.9 * 1.4, 0, 1) : 0;
          return (
            <g key={k} opacity={0.5 * clamp(fan * 1.5)}>
              <line x1={X0} y1={Y} x2={ex} y2={ey} stroke={C.thread} strokeOpacity={0.4} strokeWidth={1.2} />
              {Array.from({ length: 6 }, (_, i) => {
                const u = (i + 1) / 6;
                return <circle key={i} cx={lerp(X0, ex, u)} cy={lerp(Y, ey, u)} r={3} fill={C.thread} />;
              })}
              {won > 0 && <circle cx={ex} cy={ey} r={7 * won} fill={C.violet} opacity={2 * won} />}
            </g>
          );
        })}

      {/* dependency arcs */}
      {DEPS.map(([a, b], k) => (
        <Arc key={k} from={pts[a]} to={pts[b]} draw={stag(arcDraw, k, DEPS.length, 3)} color={arcCol} opacity={arcOp * (b === CAL ? 1 : 0.7)} glow={g(scene.arcV)} width={b === CAL ? 1.9 : 1.4} />
      ))}

      {/* the blueprint */}
      {bpOp > 0.01 && (
        <g opacity={bpOp}>
          <clipPath id={`${ID}-bp`}>
            <rect x={bp[0][0] - 20} y={100} width={(bp[4][0] - bp[0][0] + 60) * g(scene.bpDraw)} height={460} />
          </clipPath>
          <path d={curve(bp) ?? ''} clipPath={`url(#${ID}-bp)`} fill="none" stroke={C.violet} strokeWidth={3} strokeDasharray="9 8" strokeLinecap="round" />
        </g>
      )}

      {/* the second run: the same beads, a clean thread a little below the first; only the arrow differs */}
      {run2Op > 0.01 && (
        <g opacity={run2Op}>
          <ThreadLine pts={pts2} opacity={0.8} />
          {pts2.map((p, i) => (
            <Bead key={i} id={ID} x={p[0]} y={p[1]} look={{ tint: i === CAL ? tint : 0, lit: shimmer(i, N, life + 2) }} />
          ))}
          <Ring id={ID} x={pts2[END][0]} y={pts2[END][1]} spin={life * 9} opacity={0.8} />
          <DirectArrow from={pts2[CAL]} to={pts2[TIME]} u={g(scene.direct)} opacity={1} />
          <Traveller id={ID} x={pts2[TIME][0]} y={pts2[TIME][1] + Math.sin(life * 2.4 + 1) * 1.5} s={0.9} opacity={split} />
        </g>
      )}

      <ThreadLine pts={pts} />

      {/* the separate record on run 1: a card off the thread; nothing runs from it to the time bead */}
      {note > 0.01 && (
        <g opacity={note}>
          <line x1={pts[CAL][0]} y1={pts[CAL][1]} x2={notePos[0]} y2={notePos[1]} stroke={C.thread} strokeOpacity={0.6} strokeWidth={1.5} />
          <rect x={notePos[0] - 17 * note} y={notePos[1] - 13 * note} width={34 * note} height={26 * note} rx={4} fill="#e8ecf4" />
          <rect x={notePos[0] - 17 * note} y={notePos[1] - 13 * note} width={34 * note} height={26 * note} rx={4} fill={C.violet} opacity={0.85 * hopT} />
          <line x1={notePos[0] - 10} y1={notePos[1] - 3} x2={notePos[0] + 10} y2={notePos[1] - 3} stroke="#5b6478" strokeWidth={2} />
          <line x1={notePos[0] - 10} y1={notePos[1] + 4} x2={notePos[0] + 6} y2={notePos[1] + 4} stroke="#5b6478" strokeWidth={2} />
        </g>
      )}
      {hopT > 0.01 && hopT < 0.99 && <circle cx={hopPos[0]} cy={hopPos[1]} r={7} fill={C.violet} />}

      {pts.map((p, i) => (
        <Bead key={i} id={ID} x={p[0]} y={p[1]} look={{ lit: shimmer(i, N, life), tint: i === CAL ? calTint : 0 }} />
      ))}

      {/* circles around the beads the attacker picked */}
      {[CAL, TIME].map((b, k) => {
        const c = g(k ? scene.circ2 : scene.circ1);
        return c > 0.01 ? <circle key={b} cx={pts[b][0]} cy={pts[b][1]} r={24 * (0.6 + 0.4 * c)} fill="none" stroke={C.violet} strokeWidth={3} opacity={c} /> : null;
      })}

      {/* the scar the failed attempt leaves */}
      {g(scene.scar) > 0.01 && (
        <g opacity={g(scene.scar)} stroke={C.violet} strokeWidth={3} strokeLinecap="round">
          <line x1={pts[TIME][0] - 9} y1={pts[TIME][1] + 26} x2={pts[TIME][0] + 9} y2={pts[TIME][1] + 36} />
          <line x1={pts[TIME][0] + 9} y1={pts[TIME][1] + 26} x2={pts[TIME][0] - 9} y2={pts[TIME][1] + 36} />
        </g>
      )}

      <Ring id={ID} x={ring[0]} y={ring[1]} spin={life * 9} />
      <Ripple x={ring[0]} y={ring[1]} u={g(scene.ringRip)} color="#ffffff" r0={30} r1={90} />
      <Ripple x={pts[CAL][0]} y={pts[CAL][1]} u={g(scene.vRip)} color={C.violet} r1={90} />

      {/* the frame: one step at a time, then the last step with its history behind it */}
      {box > 0.01 && (
        <g opacity={box}>
          <rect x={boxP[0] - 30} y={boxP[1] - 30} width={60} height={60} rx={10} fill="none" stroke={C.teal} strokeWidth={3} />
          <rect x={boxP[0] - 30} y={boxP[1] - 30} width={60} height={60} rx={10} fill={C.teal} opacity={0.08} />
        </g>
      )}

      <Traveller id={ID} x={tpos[0]} y={travY} opacity={g(scene.travOp)} />
      <Hooded id={ID} x={88} y={250} s={1.6} opacity={g(scene.hoodOp)} pen={0.6} bob={hoodBob} />

      {/* two tries at most */}
      {g(scene.pips) > 0.01 && (
        <g opacity={clamp(g(scene.pips))}>
          {[0, 1].map((k) => (
            <circle key={k} cx={170 + k * 34} cy={238} r={11} fill={C.violet} opacity={k ? 0.25 + 0.75 * g(scene.pip2) : 1} stroke="#e7c4ff" strokeWidth={1.5} />
          ))}
          <Label x={232} y={247} anchor="start" size={26}>2 tries at most</Label>
        </g>
      )}

      {/* the meter, with one short tick for each attack type it averages */}
      <Meter id={ID} x={METER.x} top={lerp(METER.bottom, METER.top, clamp(g(scene.meterOp) * 1.2))} bottom={METER.bottom} value={fill} opacity={g(scene.meterOp)} />
      {ticks > 0.01 &&
        Array.from({ length: 7 }, (_, k) => {
          const u = stag(ticks, k, 7, 1.5);
          const ty = lerp(METER.bottom - 12, fill54Y + 8, k / 6);
          return u > 0.01 ? <line key={k} x1={METER.x + 34} y1={ty} x2={METER.x + 34 + 12 * u} y2={ty} stroke="#e7c4ff" strokeWidth={3} strokeLinecap="round" /> : null;
        })}

      {/* labels */}
      <Label x={100} y={190} size={26} color="#d6a6f7" opacity={g(scene.lblHood) * (1 - g(scene.pips))}>attacker</Label>
      <Label x={X0} y={Y - 40} size={26} color={C.amber} opacity={g(scene.lblAgent)}>agent</Label>
      <Label x={110} y={104} anchor="start" size={32} weight={650} opacity={g(scene.txtP1)}>Phase 1: read the task</Label>
      <Label x={110} y={104} anchor="start" size={32} weight={650} opacity={g(scene.txtP2)}>Phase 2: watch the run</Label>
      <Label x={lerp(pts[CAL][0], pts[TIME][0], 0.5)} y={pts[CAL][1] + 132} size={28} color="#d6a6f7" opacity={g(scene.lblBp)}>blueprint</Label>
      <Label x={108} y={pts[0][1] + 9} anchor="end" size={24} color={C.dim} opacity={g(scene.lblRuns)}>run 1</Label>
      <Label x={108} y={pts2[0][1] + 9} anchor="end" size={24} color={C.dim} opacity={g(scene.lblRuns) * run2Op}>run 2</Label>
      <Label x={1170} y={104} anchor="end" size={26} italic weight={500} color={C.dim} opacity={g(scene.lblEx)}>the paper’s example</Label>
      <Label x={pts[TIME][0]} y={pts[TIME][1] - 32} size={24} opacity={g(scene.lblTime)}>pick a time</Label>
      <Label x={notePos[0] + 28} y={notePos[1] + 9} anchor="start" size={26} opacity={g(scene.lblEx) * note}>a separate record</Label>
      <Label x={pts2[TIME][0] + 30} y={pts2[TIME][1] - 22} anchor="start" size={26} color="#e7c4ff" opacity={g(scene.lblDirect) * run2Op}>used right away</Label>
      <Label x={boxP[0]} y={boxP[1] + 64} size={26} color={C.teal} opacity={g(scene.lblBox)}>one step</Label>
      <Label x={640} y={104} size={42} weight={650} opacity={g(scene.txtRead)}>Read the history</Label>

      <g opacity={g(scene.lbl30)}>
        <Label x={1085} y={236} size={92} weight={700} color={C.ink}>30</Label>
        <Label x={1085} y={290} size={26} weight={500}>tasks</Label>
      </g>
      <g opacity={g(scene.lbl888)}>
        <Label x={1085} y={400} size={92} weight={700} color={C.violet}>{Math.round(c888)}</Label>
        <Label x={1085} y={454} size={26} weight={500}>attack plans</Label>
      </g>
      <Label x={FAN_X1 + 10} y={206} anchor="end" size={24} color="#d6a6f7" opacity={g(scene.lblWorked)}>attack worked</Label>
      <Label x={METER.x} y={96} size={24} weight={500} color={C.dim} opacity={g(scene.lblArena)}>ManipulationArena, the authors’ test</Label>
      <Label x={METER.x} y={METER.top - 52} size={28} opacity={g(scene.lblAsr)}>attack success rate</Label>
      <Label x={METER.x} y={METER.top - 18} size={22} color={C.dim} weight={500} opacity={g(scene.lblLower)}>lower is better ↓</Label>
      <Label x={MX} y={fill54Y - 90} anchor="start" size={26} weight={650} opacity={g(scene.lblCodex)}>Codex + GPT-6.1-Sol</Label>
      <Label x={MX} y={fillY + 34} anchor="start" size={40} weight={700} color="#e7c4ff" opacity={g(scene.lbl54)}>
        <tspan fontSize={104}>54</tspan> in 100
      </Label>
      <Label x={MX} y={fill54Y + 84} anchor="start" size={24} weight={500} color={C.dim} opacity={g(scene.small888)}>888 attack plans</Label>
      <Label x={MX} y={fill54Y + 116} anchor="start" size={22} weight={500} color={C.dim} opacity={clamp(ticks * 2)}>all attack types, averaged</Label>
    </g>
  );
}
export const vizScene = () => scene;

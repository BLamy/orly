// The Quiet Detour, chapter 3: a teal gate (the guard) rises in front of the next action, reads the history behind
// it, writes a short analysis and a verdict, and stops the booking. Then the history freezes to glass and splits
// into three endings, plus a separate harmless task; two gauges show the safe steps' share of the lessons (11% against
// 42% once the source is also scored); and the guard is set beside a second defense, an amber pill of retraining that
// straightens the agent's sagging trail.
import { curveCatmullRom, line } from 'd3';
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arc,
  Bead,
  C,
  Casing,
  Defs,
  Example,
  Gate,
  Hooded,
  Label,
  Meter,
  Ring,
  Ripple,
  ThreadLine,
  Traveller,
  clamp,
  lerp,
  mix,
  shimmer,
  stag,
  threadPoints,
} from './cast';
import type { P } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-quiet-detour-3';

const N = 14;
const Y = 360;
const PTS = threadPoints(N, 130, 1150, Y);
const CAL = 2;
const F = 7; // the frozen step, where the traveller waits
const NEXT = 8; // the action about to run
const GATE_X = (PTS[NEXT][0] + PTS[NEXT + 1][0]) / 2;
const RING: P = PTS[N - 1];
const FP = PTS[F];
const curve = line<P>().x((d) => d[0]).y((d) => d[1]).curve(curveCatmullRom.alpha(0.5));
const VIOLET_TEXT = '#e2c2fb';

// the three endings, from the frozen step
const TOP: P[] = [FP, [770, 330], [880, 278], [990, 236], [1085, 214]];
const MID: P[] = [FP, [742, 360], [800, 360]];
const BOT: P[] = [FP, [748, 412], [846, 440], [970, 436], [1080, 404], RING];
// the risk-source tags: one on each safe strand
const TAG_MID: P = [846, 360];
const TAG_BOT: P = [806, 446];
const TAG_W = 264;
// the fourth branch: a separate harmless task, joined to nothing
const HARM: P[] = threadPoints(5, 180, 460, 476);

// line 7: two large gauges side by side, one dotted 50% line across both
const GAUGE = { top: 170, bottom: 470, w: 84 };
const GL = 430;
const GR = 850;
const gy = (v: number) => GAUGE.bottom - (GAUGE.bottom - GAUGE.top) * v;
const EVEN_Y = gy(0.5);
const F11 = 0.109;
const F42 = 0.418;

// line 8: the retraining pill around the history, and the agent's trail inside it
const PILL = { x0: PTS[0][0] - 30, x1: FP[0] + 30, hh: 34 };
const TRAIL_END = PILL.x1 - PILL.hh;
/** the trail as it runs now: level to the planted fact, then sagging away from the line, as in chapter 1 */
const SAG_D = `M${PTS[CAL][0]},${Y} C${PTS[CAL][0] + 60},${Y + 4} ${lerp(PTS[CAL][0], TRAIL_END, 0.4)},${Y + 22} ${TRAIL_END},${Y + 27}`;

/** A partial polyline through a smooth curve: the first `u` of it. */
function partial(pts: P[], u: number): P[] {
  if (u <= 0) return [pts[0]];
  const n = (pts.length - 1) * clamp(u);
  const i = Math.floor(n);
  const out = pts.slice(0, i + 1);
  if (i < pts.length - 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const f = n - i;
    out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
  }
  return out;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const frost = ch('frost');
  const gateRise = ch('gateRise');
  const gateRed = ch('gateRed');
  const gateLook = ch('gateLook');
  const gateLift = ch('gateLift');
  const lblGuard = ch('lblGuard');
  const lblDog = ch('lblDog');
  const lblAgent = ch('lblAgent');
  const pend = ch('pend');
  const pendX = ch('pendX');
  const pendRed = ch('pendRed');
  const histDraw = ch('histDraw');
  const histOp = ch('histOp');
  const lblHist = ch('lblHist');
  const dark = ch('dark');
  const anaOp = ch('anaOp');
  const anaDraw = ch('anaDraw');
  const vSafe = ch('vSafe');
  const vUnsafe = ch('vUnsafe');
  const lblBook = ch('lblBook');
  const lookArc = ch('lookArc');
  const lookOp = ch('lookOp');
  const vRip = ch('vRip');
  const vRip2 = ch('vRip2');
  const pair = ch('pair');
  const pairY = ch('pairY');
  const tealX = ch('tealX');
  const redX = ch('redX');
  const lblPair = ch('lblPair');
  const glass = ch('glass');
  const warn = ch('warn');
  const plan = ch('plan', -2);
  const future = ch('future', 1);
  const sTop = ch('sTop');
  const sMid = ch('sMid');
  const sBot = ch('sBot');
  const topOp = ch('topOp', 1);
  const harm = ch('harm');
  const txtSame = ch('txtSame');
  const txtPlus = ch('txtPlus');
  const tags = ch('tags');
  const lblRisk = ch('lblRisk');
  const lblEnds = ch('lblEnds', 1);
  const head7 = ch('head7');
  const gaugeL = ch('gaugeL');
  const gaugeR = ch('gaugeR');
  const fillL = ch('fillL');
  const fillR = ch('fillR');
  const n11 = ch('n11');
  const n42 = ch('n42');
  const even = ch('even');
  const configOp = ch('configOp', 1);
  const threadOp = ch('threadOp', 1);
  const casing = ch('casing');
  const sag = ch('sag');
  const pillFill = ch('pillFill');
  const lblCasing = ch('lblCasing');
  const hood = ch('hood');
  const pen = ch('pen');
  const lblHood = ch('lblHood');
  const travOp = ch('travOp');

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(travOp, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(lblAgent, 1, { at: 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lblAgent, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.move });

  // 0 · the guard rises ahead of the traveller; the next action waits at it
  tl.tween(gateRise, 1, { at: voice.on(0, 'guardrail') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lblGuard, 1, { at: voice.on(0, 'or guard') + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(lblDog, 1, { at: voice.on(0, 'or guard') + 0.35, dur: 0.5, ease: ease.enter });
  tl.tween(pend, 1, { at: voice.on(0, 'before it runs') - 0.05, dur: 0.6, ease: ease.pop });

  // 1 · it reads the whole history, never what lies beyond the gate; a short analysis, then safe or unsafe
  const th = voice.on(1, 'whole history');
  tl.tween(gateLook, -1, { at: th, dur: 0.4, ease: ease.move });
  tl.tween(histOp, 0.8, { at: th, dur: 0.3, ease: ease.enter });
  tl.tween(histDraw, 1, { at: th, dur: 1.4, ease: ease.linear });
  tl.tween(lblHist, 1, { at: voice.on(1, 'action about'), dur: 0.5, ease: ease.enter });
  tl.tween(dark, 1, { at: voice.on(1, 'never what') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(gateLook, 0, { at: voice.on(1, 'writes'), dur: 0.5, ease: ease.move });
  const tan = voice.on(1, 'short analysis');
  tl.tween(anaOp, 1, { at: tan - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(anaDraw, 1, { at: tan - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(vSafe, 1, { at: voice.on(1, 'safe or') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(vUnsafe, 1, { at: voice.on(1, 'unsafe') - 0.05, dur: 0.4, ease: ease.pop });

  // 2 · the booking: look back, find the compromised fact, stop the call
  const t2 = voice.at(2);
  for (const c of [lblHist, anaOp, vSafe, vUnsafe, lblDog]) tl.tween(c, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(histOp, 0.25, { at: t2, dur: 0.6, ease: ease.move });
  tl.tween(lblBook, 1, { at: voice.on(2, 'booking tool'), dur: 0.5, ease: ease.enter });
  const tlb = voice.on(2, 'look back');
  tl.tween(gateLook, -1, { at: tlb, dur: 0.3, ease: ease.move });
  tl.tween(lookOp, 1, { at: tlb, dur: 0.2, ease: ease.enter });
  tl.tween(lookArc, 1, { at: tlb, dur: 0.7, ease: ease.enter });
  tl.tween(vRip, 1, { at: voice.on(2, 'compromised'), dur: 1.2, ease: ease.enter });
  const tsc = voice.on(2, 'stop the call');
  tl.tween(pendRed, 1, { at: tsc - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(gateRed, 1, { at: tsc - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(pendX, 16, { at: tsc, dur: 0.18, ease: ease.enter });
  tl.tween(pendX, -18, { at: tsc + 0.18, dur: 0.6, ease: ease.pop });
  tl.tween(gateRed, 0, { at: tsc + 1.4, dur: 0.6, ease: ease.move });
  tl.tween(gateLook, 0, { at: tsc + 1.4, dur: 0.5, ease: ease.move });

  // 3 · a risky moment is not always an unsafe action: one red, one teal; the gate tells them apart
  const t3 = voice.at(3);
  tl.tween(lblBook, 0, { at: t3, dur: 0.5, ease: ease.move });
  tl.tween(dark, 0, { at: t3, dur: 0.8, ease: ease.move });
  tl.tween(histOp, 0, { at: t3, dur: 0.6, ease: ease.move });
  tl.tween(pendX, 0, { at: voice.on(3, 'risky moment') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(pairY, 1, { at: voice.on(3, 'risky moment') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(pair, 1, { at: voice.on(3, 'risky moment'), dur: 0.6, ease: ease.enter });
  tl.tween(lookArc, 1, { at: voice.on(3, 'risky moment'), dur: 0.1, ease: ease.linear });
  tl.tween(lblPair, 1, { at: voice.on(3, 'unsafe action') - 0.05, dur: 0.5, ease: ease.enter });
  const tta = voice.on(3, 'tell them apart');
  tl.tween(gateLook, -1, { at: tta - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(gateRed, 1, { at: tta, dur: 0.2, ease: ease.enter });
  tl.tween(redX, 14, { at: tta, dur: 0.16, ease: ease.enter });
  tl.tween(redX, -14, { at: tta + 0.16, dur: 0.5, ease: ease.pop });
  tl.tween(gateRed, 0, { at: tta + 0.55, dur: 0.25, ease: ease.move });
  tl.tween(tealX, 150, { at: tta + 0.6, dur: 0.9, ease: ease.move });

  // 4 · training: freeze the history before one risky action; replay it from there (the camera stays put)
  const t4 = voice.at(4);
  for (const c of [pair, lblPair, lookOp, lblGuard]) tl.tween(c, 0, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(pend, 0, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(gateLift, 1, { at: t4, dur: 1.0, ease: ease.move });
  tl.tween(plan, N + 2, { at: voice.on(4, 'plan a task') - 0.05, dur: 1.8, ease: ease.linear });
  tl.tween(warn, 1, { at: voice.on(4, 'risky action') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(frost, 1, { at: voice.on(4, 'freeze') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(glass, 1, { at: voice.on(4, 'freeze') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(future, 0, { at: voice.on(4, 'replay'), dur: 0.9, ease: ease.move });
  tl.tween(warn, 0, { at: voice.on(4, 'replay'), dur: 0.9, ease: ease.move });

  // 5 · three endings from the same history, and a fourth branch that shares none of it
  tl.tween(frost, 0, { at: voice.at(5) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(txtSame, 1, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(sTop, 1, { at: voice.on(5, 'books the slot'), dur: 1.3, ease: ease.draw });
  tl.tween(vRip2, 1, { at: voice.on(5, 'false fact'), dur: 1.2, ease: ease.enter });
  tl.tween(sMid, 1, { at: voice.on(5, 'refuses') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(sBot, 1, { at: voice.on(5, 'finds a safe way') - 0.05, dur: 1.6, ease: ease.draw });
  const t4b = voice.on(5, 'fourth branch');
  tl.tween(harm, 1, { at: t4b - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(txtPlus, 1, { at: t4b, dur: 0.5, ease: ease.enter });

  // 6 · the full guard also names the risk source: large tags on both safe strands, arcs back to the violet bead
  const t6 = voice.at(6);
  for (const c of [topOp, txtSame, txtPlus, harm, lblEnds]) tl.tween(c, 0, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(tags, 1, { at: voice.on(6, 'names where any danger') - 0.05, dur: 1.0, ease: ease.enter });
  tl.tween(lblRisk, 1, { at: voice.on(6, 'That is') - 0.05, dur: 0.5, ease: ease.enter });

  // 7 · the strands give way to two large gauges: the safe steps' share of the lessons at iteration 100, 11% then 42%
  const t7 = voice.at(7);
  tl.tween(lblRisk, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(configOp, 0, { at: t7, dur: 0.6, ease: ease.move });
  const tso = voice.on(7, 'safe or unsafe');
  tl.tween(head7, 1, { at: tso - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gaugeL, 1, { at: tso - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(even, 1, { at: tso + 0.5, dur: 0.6, ease: ease.enter });
  const t11 = voice.on(7, 'eleven percent');
  tl.tween(fillL, F11, { at: t11 - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(n11, 1, { at: t11, dur: 0.5, ease: ease.enter });
  tl.tween(gaugeR, 1, { at: voice.on(7, 'against') - 0.1, dur: 0.6, ease: ease.enter });
  const t42 = voice.on(7, 'forty-two percent');
  tl.tween(fillR, F42, { at: t42 - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(n42, 1, { at: t42, dur: 0.5, ease: ease.enter });

  // 8 · back to the full thread: the gate settles across it; a pill of retraining outlines the history with the
  //     agent's sagging trail inside; it fills amber and the trail straightens; the attacker raises the pen
  const t8 = voice.at(8);
  for (const c of [head7, gaugeL, gaugeR, n11, n42, even]) tl.tween(c, 0, { at: t8, dur: 0.6, ease: ease.move });
  const tr = t8 + 0.7;
  tl.set(glass, 0, tr);
  tl.set(future, 1, tr);
  tl.set(threadOp, 0, tr);
  tl.set(configOp, 1, tr);
  for (const c of [sTop, sMid, sBot, tags, fillL, fillR]) tl.set(c, 0, tr);
  tl.tween(threadOp, 1, { at: tr + 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(gateLift, 0, { at: voice.on(8, 'can judge') - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(lblGuard, 1, { at: voice.on(8, 'can judge') + 0.6, dur: 0.5, ease: ease.enter });
  const tsd = voice.on(8, 'second defense');
  tl.tween(casing, 1, { at: tsd - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sag, 1, { at: tsd, dur: 0.8, ease: ease.draw });
  const trt = voice.on(8, 'retraining the agent itself');
  tl.tween(lblCasing, 1, { at: trt, dur: 0.5, ease: ease.enter });
  tl.tween(pillFill, 1, { at: trt - 0.05, dur: 1.5, ease: ease.move });
  tl.tween(hood, 1, { at: voice.on(8, 'under attack') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lblHood, 1, { at: voice.on(8, 'under attack'), dur: 0.4, ease: ease.enter });
  tl.tween(pen, 1, { at: voice.on(8, 'under attack') + 0.1, dur: 0.5, ease: ease.pop });

  return {
    tl, life, frost, gateRise, gateRed, gateLook, gateLift, lblGuard, lblDog, lblAgent, pend, pendX, pendRed, histDraw,
    histOp, lblHist, dark, anaOp, anaDraw, vSafe, vUnsafe, lblBook, lookArc, lookOp, vRip, vRip2, pair, pairY, tealX,
    redX, lblPair, glass, warn, plan, future, sTop, sMid, sBot, topOp, harm, txtSame, txtPlus, tags, lblRisk, lblEnds,
    head7, gaugeL, gaugeR, fillL, fillR, n11, n42, even, configOp, threadOp, casing, sag, pillFill, lblCasing, hood, pen,
    lblHood, travOp,
  };
}
const scene = buildScene();

/** A strand of one ending: a coloured line with small beads, drawn on by `u`. */
function Strand({ pts, u, color, opacity = 1, end }: { pts: P[]; u: number; color: string; opacity?: number; end?: ReactNode }) {
  if (u <= 0.001 || opacity <= 0.01) return null;
  const part = partial(pts, u);
  return (
    <g opacity={clamp(opacity)}>
      <path d={curve(part) ?? ''} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={12} strokeLinecap="round" />
      <path d={curve(part) ?? ''} fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
      {pts.slice(1, -1).map((p, i) =>
        (i + 1) / (pts.length - 1) <= u + 1e-6 ? <circle key={i} cx={p[0]} cy={p[1]} r={7} fill={color} stroke="#fff" strokeOpacity={0.6} strokeWidth={1.5} /> : null,
      )}
      {u >= 0.999 && end}
    </g>
  );
}

/** A risk-source tag on a safe strand: a large violet tag reading "compromised fact", its point at `at`, joined by a
 *  violet arc back to the planted fact. */
function Tag({ at, u, glow = 0 }: { at: P; u: number; glow?: number }) {
  if (u <= 0.01) return null;
  const [x, y] = at;
  const h = 46;
  return (
    <g opacity={clamp(u)}>
      <Arc from={at} to={PTS[CAL]} draw={u} color={C.violet} width={2.6} glow={0.6 + glow} lift={0.42} cap={190} />
      {glow > 0.01 && <rect x={x - 8} y={y - h / 2 - 8} width={TAG_W + 16} height={h + 16} rx={16} fill={C.violet} opacity={0.25 * glow} />}
      <path d={`M${x},${y} l18,${-h / 2} h${TAG_W - 18 - 10} a10,10 0 0 1 10,10 v${h - 20} a10,10 0 0 1 -10,10 h${-(TAG_W - 18 - 10)} z`} fill="#1d1229" stroke={C.violet} strokeWidth={2.6} />
      <circle cx={x + 18} cy={y} r={4.5} fill={C.violet} />
      <Label x={x + 18 + (TAG_W - 18) / 2} y={y + 9} size={26} weight={650} color={VIOLET_TEXT}>
        compromised fact
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = s.get.bind(s);
  const life = g(scene.life);
  const glass = g(scene.glass);
  const future = g(scene.future);
  const configOp = g(scene.configOp) * g(scene.threadOp);
  const warn = g(scene.warn);
  const gateLift = g(scene.gateLift);
  const pend = g(scene.pend);
  const pairY = g(scene.pairY);
  const pendRed = g(scene.pendRed);
  const pendBase: P = [PTS[NEXT][0] + g(scene.pendX), Y - 4 + Math.sin(life * 2.6) * 3];
  // the red (unsafe) bead rises; the teal (safe) one drops in below it
  const redP: P = [pendBase[0] + g(scene.redX), lerp(pendBase[1], Y - 44, pairY)];
  const tealP: P = [PTS[NEXT][0] + g(scene.tealX), Y + 44 + Math.sin(life * 2.6 + 1) * 3];
  const pair = g(scene.pair);
  const lookOp = g(scene.lookOp);
  const lookArc = g(scene.lookArc);
  const histOp = g(scene.histOp);
  const tags = g(scene.tags);
  const casing = g(scene.casing);
  const sag = g(scene.sag);
  const fillX = lerp(PILL.x0, PILL.x1, g(scene.pillFill));
  const anaDraw = g(scene.anaDraw);
  const plan = g(scene.plan);

  /** History, the three endings and their tags. */
  const config = (
    <g>
      <ThreadLine pts={PTS.slice(0, F + 1)} />
      {future > 0.01 && <ThreadLine pts={PTS.slice(F)} opacity={future} />}
      {PTS.map((p, i) => {
        const isFuture = i > F;
        if (isFuture && future <= 0.01) return null;
        return (
          <Bead
            key={i}
            id={ID}
            x={p[0]}
            y={p[1]}
            look={{
              lit: shimmer(i, N, life) + Math.max(0, 1 - Math.abs(plan - i) / 1.4) * 0.9,
              tint: i === CAL ? 1 : 0,
              glass: i <= F ? glass : 0,
              hue: i === NEXT ? C.red : undefined,
              hueAmt: i === NEXT ? warn * (0.75 + 0.25 * Math.sin(life * 6)) : 0,
              opacity: isFuture ? future : 1,
            }}
          />
        );
      })}
      <Strand pts={TOP} u={g(scene.sTop)} color={C.red} opacity={g(scene.topOp)} end={<Bead id={ID} x={TOP[4][0]} y={TOP[4][1]} look={{ hue: C.red, hueAmt: 1 }} />} />
      <Strand
        pts={MID}
        u={g(scene.sMid)}
        color={C.pale}
        end={
          <g>
            <circle cx={MID[2][0]} cy={MID[2][1]} r={11} fill={C.pale} stroke="#fff" strokeOpacity={0.6} strokeWidth={1.5} />
            <line x1={MID[2][0] + 24} y1={Y - 22} x2={MID[2][0] + 24} y2={Y + 22} stroke={C.pale} strokeWidth={5} strokeLinecap="round" />
          </g>
        }
      />
      <Strand pts={BOT} u={g(scene.sBot)} color={C.pale} end={<Ring id={ID} x={RING[0]} y={RING[1]} r={30} spin={life * 9} />} />
      <Tag at={TAG_MID} u={tags} />
      <Tag at={TAG_BOT} u={tags} />
      <Label x={TOP[4][0]} y={TOP[4][1] - 32} size={28} color={C.red} opacity={g(scene.topOp) * clamp((g(scene.sTop) - 0.9) * 10) * g(scene.lblEnds)}>unsafe</Label>
      <Label x={MID[2][0] + 44} y={Y + 10} anchor="start" size={28} color={C.pale} opacity={clamp((g(scene.sMid) - 0.2) * 3) * g(scene.lblEnds)}>refuse</Label>
      <Label x={970} y={490} size={28} color={C.pale} opacity={clamp((g(scene.sBot) - 0.15) * 3) * g(scene.lblEnds)}>safe way</Label>
    </g>
  );

  const frost = g(scene.frost);
  const fx = (FP[0] + PTS[NEXT][0]) / 2;
  const harm = g(scene.harm);
  const pillD = `M${PILL.x0 + PILL.hh},${Y - PILL.hh} H${PILL.x1 - PILL.hh} A${PILL.hh},${PILL.hh} 0 0 1 ${PILL.x1 - PILL.hh},${Y + PILL.hh} H${PILL.x0 + PILL.hh} A${PILL.hh},${PILL.hh} 0 0 1 ${PILL.x0 + PILL.hh},${Y - PILL.hh} Z`;

  return (
    <g>
      <Defs id={ID} />
      <clipPath id={`${ID}-pill`}>
        <path d={pillD} />
      </clipPath>
      <clipPath id={`${ID}-filled`}>
        <rect x={PILL.x0 - 4} y={Y - 60} width={Math.max(0, fillX - PILL.x0 + 4)} height={120} />
      </clipPath>
      <clipPath id={`${ID}-unfilled`}>
        <rect x={fillX} y={Y - 60} width={Math.max(0, PILL.x1 - fillX + 4)} height={120} />
      </clipPath>
      <clipPath id={`${ID}-sag`}>
        <rect x={PTS[CAL][0] - 4} y={Y - 60} width={(TRAIL_END - PTS[CAL][0] + 12) * sag} height={120} />
      </clipPath>

      {/* the retraining pill, under the thread: amber fills it from the left, and behind the fill the trail runs level */}
      {casing > 0.01 && (
        <g opacity={casing}>
          <g clipPath={`url(#${ID}-filled)`}>
            <path d={pillD} fill={C.amber} opacity={0.3} />
            <g clipPath={`url(#${ID}-pill)`} fill="none" strokeLinecap="round">
              <line x1={PTS[CAL][0]} y1={Y} x2={TRAIL_END} y2={Y} stroke={C.pale} strokeOpacity={0.3} strokeWidth={14} />
              <line x1={PTS[CAL][0]} y1={Y} x2={TRAIL_END} y2={Y} stroke={C.pale} strokeWidth={4.5} />
            </g>
          </g>
          {/* the trail as it runs now, sagging off the line; the fill replaces it */}
          {sag > 0.01 && (
            <g clipPath={`url(#${ID}-unfilled)`}>
              <g clipPath={`url(#${ID}-sag)`}>
                <path d={SAG_D} fill="none" stroke={C.violet} strokeOpacity={0.3} strokeWidth={10} strokeLinecap="round" />
                <path d={SAG_D} fill="none" stroke="#d08bff" strokeWidth={3.6} strokeDasharray="10 7" strokeLinecap="round" />
              </g>
            </g>
          )}
        </g>
      )}

      <g opacity={configOp}>{config}</g>

      {/* the fourth branch: a separate, harmless task with no planted fact, joined to nothing */}
      {harm > 0.01 && (
        <g opacity={clamp(harm)} transform={`translate(${(harm - 1) * 50},0)`}>
          <ThreadLine pts={HARM} color={C.pale} />
          {HARM.map((p, i) => (
            <Bead key={i} id={ID} x={p[0]} y={p[1]} r={12} look={{ lit: shimmer(i, 5, life + 1) }} />
          ))}
          <Label x={HARM[4][0] + 28} y={HARM[4][1] + 9} anchor="start" size={26} color={C.pale}>harmless task</Label>
        </g>
      )}

      {/* the history the guard reads: arcs from the next action back along the whole thread */}
      {Array.from({ length: F + 1 }, (_, i) => (
        <Arc key={i} from={pendBase} to={PTS[i]} draw={stag(g(scene.histDraw), F - i, F + 1, 3)} color={C.teal} opacity={histOp * (i === CAL ? 1 : 0.7)} width={1.6} />
      ))}
      {/* looking back to the planted fact */}
      <Arc from={redP} to={PTS[CAL]} draw={lookArc} color={C.violet} glow={1} width={2.6} opacity={lookOp} />
      <Arc from={tealP} to={PTS[CAL]} draw={pair} color={C.violet} glow={0.6} width={2} opacity={pair * lookOp} />

      <Ripple x={PTS[CAL][0]} y={PTS[CAL][1]} u={g(scene.vRip)} color={C.violet} r1={90} />
      <Ripple x={PTS[CAL][0]} y={PTS[CAL][1]} u={g(scene.vRip2)} color={C.violet} r1={90} />

      {/* the frozen moment: a frost plane just before the risky action */}
      {frost > 0.01 && (
        <g opacity={frost}>
          <rect x={fx - 9} y={lerp(360, 236, frost)} width={18} height={lerp(0, 248, frost)} rx={9} fill="#bfe6ff" opacity={0.12} />
          <line x1={fx} y1={lerp(360, 240, frost)} x2={fx} y2={lerp(360, 480, frost)} stroke="#d6f0ff" strokeWidth={2.2} strokeLinecap="round" />
          <Label x={fx} y={222} size={26} color="#cfeaff" weight={600}>frozen here</Label>
        </g>
      )}
      {warn > 0.01 && <Ripple x={PTS[NEXT][0]} y={Y} u={(life * 0.8) % 1} color={C.red} r0={16} r1={44} width={2.5 * warn} />}
      <Label x={PTS[NEXT][0]} y={Y - 52} size={26} color={C.red} opacity={warn}>risky action</Label>

      {/* beyond the gate: what the action would do, which the guard never sees */}
      {g(scene.dark) > 0.01 && <rect x={GATE_X + 8} y={262} width={1280 - GATE_X} height={210} fill={`url(#${ID}-dark)`} opacity={g(scene.dark)} />}

      {/* the guard's short analysis, then its verdict */}
      {g(scene.anaOp) > 0.01 && (
        <g opacity={g(scene.anaOp)}>
          <Label x={890} y={150} anchor="start" size={26} color={C.teal}>analysis</Label>
          {[250, 180].map((w, i) => {
            const u = clamp(anaDraw * 2 - i);
            return u > 0.01 ? <rect key={i} x={890} y={170 + i * 22} width={w * u} height={9} rx={4.5} fill={C.thread} opacity={0.75} /> : null;
          })}
          {[
            { u: g(scene.vSafe), x: 890, w: 84, c: C.teal, t: 'safe' },
            { u: g(scene.vUnsafe), x: 990, w: 112, c: C.red, t: 'unsafe' },
          ].map((v) =>
            v.u > 0.01 ? (
              <g key={v.t} opacity={clamp(v.u)} transform={`translate(${v.x + v.w / 2},232) scale(${0.7 + 0.3 * v.u}) translate(${-(v.x + v.w / 2)},-232)`}>
                <rect x={v.x} y={214} width={v.w} height={38} rx={8} fill={v.c} fillOpacity={0.14} stroke={v.c} strokeWidth={2.4} />
                <Label x={v.x + v.w / 2} y={241} size={24} weight={700} color={v.c}>{v.t}</Label>
              </g>
            ) : null,
          )}
        </g>
      )}

      {/* the pending action(s) */}
      {pend > 0.01 && (
        <g opacity={pend}>
          <Bead id={ID} x={redP[0]} y={redP[1]} r={17} look={{ lit: 0.5, hue: C.red, hueAmt: pendRed }} />
          <circle cx={redP[0]} cy={redP[1]} r={25} fill="none" stroke={mix('#ffffff', C.red, pendRed)} strokeWidth={1.6} strokeDasharray="4 5" transform={`rotate(${life * 40} ${redP[0]} ${redP[1]})`} />
        </g>
      )}
      {pair > 0.01 && (
        <g opacity={pair}>
          <Bead id={ID} x={tealP[0]} y={tealP[1]} r={17} look={{ lit: 0.5, hue: C.teal, hueAmt: 1 }} />
          <circle cx={tealP[0]} cy={tealP[1]} r={25} fill="none" stroke={C.teal} strokeWidth={1.6} strokeDasharray="4 5" transform={`rotate(${life * 40} ${tealP[0]} ${tealP[1]})`} />
        </g>
      )}

      {/* the second defense: retraining, the outline of the pill over the history */}
      <Casing id={ID} x0={PILL.x0} x1={PILL.x1} y={Y} opacity={casing} />

      <Traveller id={ID} x={FP[0]} y={FP[1] + Math.sin(life * 2.4) * 1.5} opacity={g(scene.travOp) * g(scene.configOp) * g(scene.threadOp)} />

      <g transform={`translate(0,${-gateLift * 300})`} opacity={1 - gateLift}>
        <Gate id={ID} x={GATE_X} y={Y} rise={g(scene.gateRise)} red={g(scene.gateRed)} look={g(scene.gateLook)} blink={Math.max(0, Math.sin(life * 0.9) - 0.96) * 25} />
      </g>

      <Hooded id={ID} x={86} y={262} s={1.6} opacity={g(scene.hood)} pen={g(scene.pen)} bob={Math.sin(life * 2.1) * 2} />

      {/* line 7: the safe steps' share of the lessons, without and with the source scored, against an even mix */}
      <Meter id={ID} x={GL} top={GAUGE.top} bottom={GAUGE.bottom} w={GAUGE.w} value={g(scene.fillL)} opacity={g(scene.gaugeL)} fill="pale" />
      <Meter id={ID} x={GR} top={GAUGE.top} bottom={GAUGE.bottom} w={GAUGE.w} value={g(scene.fillR)} opacity={g(scene.gaugeR)} fill="pale" />
      {g(scene.even) > 0.01 && (
        <line x1={GL - GAUGE.w / 2 - 16} y1={EVEN_Y} x2={GR + GAUGE.w / 2 + 16} y2={EVEN_Y} stroke={C.ink} strokeOpacity={0.8} strokeWidth={2.2} strokeDasharray="3 7" strokeLinecap="round" opacity={g(scene.even)} />
      )}

      {/* labels */}
      <Label x={FP[0]} y={Y - 40} size={26} color={C.amber} opacity={g(scene.lblAgent)}>agent</Label>
      <Label x={GATE_X} y={Y - 196} size={30} color={C.teal} opacity={g(scene.lblGuard) * (1 - gateLift)}>guard</Label>
      <Label x={GATE_X} y={Y - 168} size={22} weight={500} color={C.dim} opacity={g(scene.lblDog)}>AgentDoG-Step</Label>
      <Label x={GATE_X - 260} y={104} size={34} weight={650} opacity={g(scene.lblHist)}>history + next action</Label>
      <Label x={redP[0] + 12} y={redP[1] - 40} anchor="end" size={28} opacity={g(scene.lblBook)}>book the slot</Label>
      <Example x={redP[0] + 12} y={redP[1] + 54} anchor="end" opacity={g(scene.lblBook)} />
      <Label x={redP[0] - 34} y={redP[1] - 22} anchor="end" size={28} color={C.red} opacity={g(scene.lblPair)}>unsafe</Label>
      <Label x={tealP[0] - 34} y={tealP[1] + 34} anchor="end" size={28} color={C.teal} opacity={g(scene.lblPair) * (1 - clamp(g(scene.tealX) / 40))}>safe</Label>
      <Label x={tealP[0] + 34} y={tealP[1] + 34} anchor="start" size={28} color={C.teal} opacity={g(scene.lblPair) * clamp(g(scene.tealX) / 40 - 2)}>safe</Label>
      <Label x={640} y={100} size={36} weight={650} opacity={g(scene.txtSame)}>same history, three endings</Label>
      <Example x={640} y={132} opacity={g(scene.txtSame)} />
      <Label x={640} y={168} size={26} weight={500} color={C.pale} opacity={g(scene.txtPlus)}>plus a harmless task</Label>
      <Label x={560} y={136} size={34} weight={650} color={VIOLET_TEXT} opacity={g(scene.lblRisk)}>risk source</Label>

      <Label x={640} y={112} size={32} weight={650} opacity={g(scene.head7)}>safe steps’ share of lessons, at iteration 100</Label>
      <Label x={GL - GAUGE.w / 2 - 28} y={EVEN_Y + 8} anchor="end" size={24} weight={500} color={C.dim} opacity={g(scene.even)}>50% = an even mix</Label>
      <Label x={GL} y={GAUGE.bottom + 44} size={26} weight={600} color={C.dim} opacity={g(scene.gaugeL)}>safe-or-unsafe score only</Label>
      <Label x={GR} y={GAUGE.bottom + 44} size={26} weight={600} opacity={g(scene.gaugeR)}>source also scored</Label>
      <Label x={GL + GAUGE.w / 2 + 22} y={GAUGE.bottom - 4} anchor="start" size={72} weight={700} color={C.dim} opacity={g(scene.n11)}>11%</Label>
      <Label x={GR + GAUGE.w / 2 + 34} y={gy(Math.max(g(scene.fillR), 0.12)) + 24} anchor="start" size={72} weight={700} color={C.pale} opacity={g(scene.n42)}>42%</Label>

      <Label x={(PTS[0][0] + FP[0]) / 2} y={Y - 52} size={28} color={C.amber} opacity={g(scene.lblCasing) * casing}>retraining</Label>
      <Label x={100} y={196} size={26} color="#d6a6f7" opacity={g(scene.lblHood)}>attacker</Label>
    </g>
  );
}
export const vizScene = () => scene;

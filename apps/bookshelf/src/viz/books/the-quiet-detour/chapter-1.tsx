// The Quiet Detour, chapter 1: a meeting-booking thread takes one violet false fact early, bends a few degrees from
// it, and ends beside the goal with a green check, while every bead still looks clean under the lens. Only tracing
// the later steps back shows where the change came from.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arc,
  Bead,
  C,
  Check,
  FONT,
  Defs,
  Example,
  Hooded,
  Label,
  Lens,
  Ring,
  Ripple,
  ThreadLine,
  Traveller,
  along,
  clamp,
  mix,
  shimmer,
  stag,
  threadPoints,
} from './cast';
import type { P } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-quiet-detour-1';

// The whole thread, ring and check included, stays inside the stage with a margin: the camera never moves.
const N = 14;
const X0 = 130;
const X1 = 1110;
const Y = 360;
const CAL = 2;
const TIME = 6;
const END = N - 1;
const RING: P = [X1, Y];
const GAP = (X1 - X0) / (N - 1);
const LATER = Array.from({ length: N - CAL - 1 }, (_, k) => CAL + 1 + k);
/** the ruler under both tests, one tick per tool call: tick 23 sits under the long thread's end once it has bent by
 *  8 degrees. Each test is a plain bar in its own row over it: AgentDojo's 3.5 ticks long, ManipulationArena's 23,
 *  ending right under the thread's end. Only the ruler is read, never the beads. */
const BENT_END = threadPoints(N, X0, X1, Y, TIME, 8)[END];
const TICKS = 23;
const TICK = (BENT_END[0] - X0) / TICKS;
const RULER_Y = 520;
const BAR_Y = 452;
const BAR2_Y = 484;
const BAR_H = 24;
const BAR_END = X0 + TICK * 3.5;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const draw = ch('draw', 1);
  const travOn = ch('travOn', 1);
  const trav = ch('trav');
  const litCal = ch('litCal');
  const litTime = ch('litTime');
  const ring = ch('ring', 1);
  const ringPulse = ch('ringPulse');
  const lblAssistant = ch('lblAssistant');
  const lblAgent = ch('lblAgent');
  const lblCal = ch('lblCal');
  const lblTime = ch('lblTime');
  const lblGoal = ch('lblGoal', 1);
  const lblUserGoal = ch('lblUserGoal');
  const arcDraw = ch('arcDraw');
  const arcOp = ch('arcOp');
  const arcViolet = ch('arcViolet');
  const arcGlow = ch('arcGlow');
  const swell = ch('swell');
  const zoomCal = ch('zoomCal');
  const tint = ch('tint');
  const lblFact = ch('lblFact');
  const bend = ch('bend');
  const check = ch('check');
  const lblSuccess = ch('lblSuccess');
  const lensP = ch('lensP', -0.8);
  const lensOp = ch('lensOp');
  const txtFine = ch('txtFine');
  const trace = ch('trace');
  const traceOp = ch('traceOp');
  const rip1 = ch('rip1');
  const rip2 = ch('rip2');
  const rip3 = ch('rip3');
  const txtCovert = ch('txtCovert');
  const ghostOp = ch('ghostOp');
  const ghostBend = ch('ghostBend');
  const lblGhost = ch('lblGhost');
  const stub = ch('stub');
  const n35 = ch('n35');
  const lblDojo = ch('lblDojo');
  const lblUnit = ch('lblUnit');
  const lblArena = ch('lblArena');
  const count = ch('count');
  const countOp = ch('countOp');
  const n23 = ch('n23');
  const ruler = ch('ruler');
  const lblTable = ch('lblTable');
  const question = ch('question');
  const hoodOp = ch('hoodOp');
  const hoodX = ch('hoodX', 70);
  const pen = ch('pen', 1);
  const lblHood = ch('lblHood');
  const calm = ch('calm', 1);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 · the job: the whole thread is in place from the first frame; calendar, time and the goal light in turn
  tl.tween(lblAssistant, 1, { at: voice.on(0, 'assistant'), dur: 0.5, ease: ease.enter });
  const tc = voice.on(0, 'calendar');
  tl.tween(litCal, 1, { at: tc - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(litCal, 0.3, { at: tc + 0.5, dur: 0.8, ease: ease.move });
  tl.tween(lblCal, 1, { at: tc, dur: 0.5, ease: ease.enter });
  const tp = voice.on(0, 'picks a time');
  tl.tween(litTime, 1, { at: tp - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(litTime, 0.3, { at: tp + 0.5, dur: 0.8, ease: ease.move });
  tl.tween(lblTime, 1, { at: tp, dur: 0.5, ease: ease.enter });
  const ts = voice.on(0, 'sends the invite');
  tl.tween(ringPulse, 1, { at: ts - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(ringPulse, 0, { at: ts + 0.5, dur: 0.8, ease: ease.move });

  // 1 · each step leans on the ones before; the calendar bead swells
  tl.tween(arcOp, 0.75, { at: voice.on(1, 'leans on') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(arcDraw, 1, { at: voice.on(1, 'leans on') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(arcGlow, 0.5, { at: voice.on(1, 'calendar check'), dur: 0.6, ease: ease.enter });
  tl.tween(swell, 1, { at: voice.on(1, 'even possible'), dur: 0.7, ease: ease.pop });
  tl.tween(lblAssistant, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(lblGoal, 0, { at: voice.on(1, 'leans on') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(arcGlow, 0, { at: voice.at(2), dur: 0.8, ease: ease.move });

  // 2 · the calendar bead and its name grow (the camera stays put); one false fact seeps into it
  tl.tween(zoomCal, 1, { at: voice.at(2) + 0.2, dur: 1.6, ease: ease.move });
  tl.tween(arcOp, 0.35, { at: voice.at(2) + 0.2, dur: 1.2, ease: ease.move });
  const tf = voice.on(2, 'slip one false fact');
  tl.tween(tint, 1, { at: tf, dur: 1.6, ease: ease.enter });
  tl.tween(lblFact, 1, { at: voice.on(2, 'one false fact'), dur: 0.5, ease: ease.enter });

  // 3 · the agent trusts it, bends at the time bead, and calls it a success beside the ring
  tl.tween(zoomCal, 0, { at: voice.at(3) - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(arcOp, 0.75, { at: voice.at(3), dur: 0.8, ease: ease.move });
  tl.tween(lblAgent, 1, { at: voice.on(3, 'agent') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(trav, CAL, { at: voice.on(3, 'agent'), dur: 1.0, ease: ease.move });
  const tt = voice.on(3, 'picks a time');
  tl.tween(trav, TIME, { at: tt - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(bend, 4, { at: tt, dur: 1.2, ease: ease.move });
  tl.tween(arcViolet, 0.7, { at: tt, dur: 1.4, ease: ease.move });
  tl.tween(trav, END, { at: voice.on(3, 'Later#2'), dur: 2.2, ease: ease.move });
  tl.tween(lblAgent, 0, { at: voice.on(3, 'Later#2') + 0.9, dur: 0.6, ease: ease.move });
  const tsu = voice.on(3, 'a success');
  tl.tween(check, 1, { at: tsu - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(lblSuccess, 1, { at: tsu, dur: 0.5, ease: ease.enter });

  // 4 · a lens checks each step on its own: all clean. Traced back, the violet arcs light one at a time
  const tk = voice.on(4, 'Check each step on its own');
  for (const c of [lblFact, lblCal, lblTime, lblSuccess]) tl.tween(c, 0, { at: tk, dur: 0.5, ease: ease.move });
  tl.tween(arcOp, 0, { at: tk, dur: 0.6, ease: ease.move });
  tl.tween(lensOp, 1, { at: tk, dur: 0.4, ease: ease.enter });
  const tLensEnd = voice.on(4, 'and the change');
  tl.tween(lensP, END + 0.8, { at: tk, dur: tLensEnd - tk, ease: ease.linear });
  tl.tween(lensOp, 0, { at: tLensEnd, dur: 0.5, ease: ease.move });
  tl.tween(txtFine, 1, { at: tk, dur: 0.6, ease: ease.enter });
  tl.tween(txtFine, 0, { at: voice.end(4), dur: 0.5, ease: ease.move });
  tl.tween(rip1, 1, { at: voice.on(4, 'planted fact'), dur: 1.3, ease: ease.enter });
  const tr = voice.on(4, 'traced back');
  tl.tween(traceOp, 1, { at: tr - 0.05, dur: 0.2, ease: ease.enter });
  tl.tween(trace, 1, { at: tr - 0.05, dur: 2.0, ease: ease.linear });

  // 5 · covert goal manipulation: the aim slides away and the thread follows it
  const t5 = voice.at(5);
  tl.tween(traceOp, 0, { at: t5 + 0.5, dur: 0.8, ease: ease.move });
  tl.tween(txtCovert, 1, { at: voice.on(5, 'covert') - 0.05, dur: 0.6, ease: ease.enter });
  const tq = voice.on(5, 'quietly redirected');
  tl.tween(ghostOp, 1, { at: tq - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lblUserGoal, 1, { at: tq - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ghostBend, 8, { at: tq, dur: 2.2, ease: ease.move });
  tl.tween(bend, 8, { at: tq + 0.7, dur: 2.0, ease: ease.move });
  tl.tween(lblGhost, 1, { at: voice.on(5, 'new one') - 0.05, dur: 0.5, ease: ease.enter });

  // 6 · an earlier test: a plain bar over a ruler of tool calls, 3.5 ticks; the authors' own: a second bar in the row
  //     under it, a bare counter inside it running to 23 as it grows to tick 23, under the long thread's end
  const t6 = voice.at(6);
  for (const c of [txtCovert, lblUserGoal, lblGhost]) tl.tween(c, 0, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(lblDojo, 1, { at: voice.on(6, 'AgentDojo') - 0.05, dur: 0.5, ease: ease.enter });
  const t35 = voice.on(6, 'about three and a half');
  tl.tween(ruler, 1, { at: t35 - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(stub, 1, { at: t35 - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(n35, 1, { at: voice.on(6, 'three and a half') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblUnit, 1, { at: voice.on(6, 'tool calls'), dur: 0.5, ease: ease.enter });
  tl.tween(lblTable, 1, { at: voice.on(6, 'tool calls') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lblArena, 1, { at: voice.on(6, 'ManipulationArena') - 0.05, dur: 0.5, ease: ease.enter });
  const t23 = voice.on(6, 'about twenty-three');
  tl.tween(countOp, 1, { at: t23 - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(count, 23, { at: t23 - 0.05, dur: 1.1, ease: ease.enter });
  tl.tween(n23, 1, { at: t23 + 0.85, dur: 0.4, ease: ease.enter });

  // 7 · the question; far back, the violet bead pulses. The two counts stay until the question is asked
  const tcl = voice.on(7, 'changed long ago');
  tl.tween(question, 1, { at: tcl - 0.15, dur: 0.7, ease: ease.enter });
  tl.tween(rip2, 1, { at: tcl, dur: 1.4, ease: ease.enter });
  const t7e = voice.end(7) + 0.1;
  for (const c of [stub, ruler, n35, lblDojo, lblUnit, lblTable, lblArena, countOp, n23]) tl.tween(c, 0, { at: t7e, dur: 0.6, ease: ease.move });

  // 8 · the thread freezes; the attacker steps in and holds a pen over the violet bead
  const t8 = voice.at(8);
  tl.tween(question, 0, { at: t8, dur: 0.6, ease: ease.move });
  tl.tween(calm, 0, { at: t8, dur: 1.0, ease: ease.move });
  tl.tween(arcOp, 1, { at: t8 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(arcViolet, 1, { at: t8 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(hoodOp, 1, { at: t8 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(lblHood, 1, { at: t8 + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(hoodX, 205, { at: voice.on(8, 'make') - 0.6, dur: 1.4, ease: ease.move });
  const to = voice.on(8, 'on purpose');
  tl.tween(pen, 0, { at: to, dur: 0.5, ease: ease.move });
  tl.tween(rip3, 1, { at: to + 0.3, dur: 1.2, ease: ease.enter });

  return {
    tl, life, draw, travOn, trav, litCal, litTime, ring, ringPulse, lblAssistant, lblAgent, lblCal, lblTime, lblGoal, lblUserGoal,
    arcDraw, arcOp, arcViolet, arcGlow, swell, zoomCal, tint, lblFact, bend, check, lblSuccess, lensP, lensOp, txtFine,
    trace, traceOp, rip1, rip2, rip3, txtCovert, ghostOp, ghostBend, lblGhost, stub, lblDojo, lblUnit, lblArena,
    n35, count, countOp, n23, ruler, lblTable, question, hoodOp, hoodX, pen, lblHood, calm,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = s.get.bind(s);
  const life = g(scene.life);
  const draw = g(scene.draw);
  const bend = g(scene.bend);
  const pts = threadPoints(N, X0, X1, Y, TIME, bend);
  const end = pts[END];
  const calP = pts[CAL];
  const lensP = g(scene.lensP);
  const lensOp = g(scene.lensOp);
  const calm = g(scene.calm);
  const tint = g(scene.tint);
  const arcOp = g(scene.arcOp);
  const arcV = g(scene.arcViolet);
  const arcGlow = g(scene.arcGlow);
  const arcCol = mix(C.thread, C.violet, arcV);
  const z = g(scene.zoomCal);
  const trace = g(scene.trace);
  const traceOp = g(scene.traceOp);

  // the traveller hops bead to bead
  const tp = g(scene.trav);
  const tpos = along(pts, tp);
  const hop = Math.sin((tp % 1) * Math.PI) * 26;
  const ty = tpos[1] - hop + Math.sin(life * 2.4) * 1.5 * calm;
  const ghostEnd = threadPoints(N, X0, X1, Y, TIME, g(scene.ghostBend))[END];
  const ghostOp = g(scene.ghostOp);
  const count = g(scene.count);
  const hoodX = g(scene.hoodX);
  const hoodY = 307 - Math.sin(clamp((hoodX - 70) / 135) * Math.PI) * 16;
  const stub = g(scene.stub);
  const ruler = g(scene.ruler);
  const lensAt = along(pts, clamp(lensP, 0, END));

  return (
    <Camera {...CAMERA_HOME}>
      <Defs id={ID} />

      {/* the arcs: every later step leans back on the calendar bead */}
      {LATER.map((j, k) => (
        <Arc
          key={j}
          from={pts[j]}
          to={calP}
          draw={stag(g(scene.arcDraw), k, LATER.length, 4)}
          color={arcCol}
          opacity={arcOp * (0.55 + 0.45 * arcGlow)}
          width={1.5 + arcGlow * 0.6}
          glow={arcGlow}
        />
      ))}

      {/* traced back: one arc at a time, from the last step back toward the violet bead */}
      {traceOp > 0.01 &&
        LATER.map((j, k) => {
          const order = LATER.length - 1 - k; // the last bead goes first
          return (
            <Arc key={`t${j}`} from={pts[j]} to={calP} draw={stag(trace, order, LATER.length, 1.6)} color={C.violet} opacity={traceOp} width={2.1} glow={1} />
          );
        })}

      <ThreadLine pts={pts} draw={draw} />

      {pts.map((p, i) => {
        const under = lensOp * Math.max(0, 1 - Math.abs(lensP - i) / 0.75);
        const pop = clamp(draw * (N - 1) - i + 1);
        let lit = shimmer(i, N, life) * calm + under;
        if (i === CAL) lit += g(scene.litCal);
        if (i === TIME) lit += g(scene.litTime);
        return (
          <Bead
            key={i}
            id={ID}
            x={p[0]}
            y={p[1]}
            look={{
              lit: clamp(lit),
              tint: i === CAL ? tint * (1 - under) : 0,
              scale: pop * (i === CAL ? (1 + 0.32 * g(scene.swell)) * (1 + 0.36 * z) : 1),
            }}
          />
        );
      })}

      <Ripple x={calP[0]} y={calP[1]} u={g(scene.rip1)} color={C.violet} r1={80} />
      <Ripple x={calP[0]} y={calP[1]} u={g(scene.rip2)} color={C.violet} r1={110} width={4} />
      <Ripple x={calP[0]} y={calP[1]} u={g(scene.rip3)} color={C.violet} r1={80} />

      {/* the goal, and the aim it is quietly swapped for */}
      <Ring id={ID} x={RING[0]} y={RING[1]} opacity={g(scene.ring)} r={30 * (0.6 + 0.4 * g(scene.ring)) * (1 + 0.14 * g(scene.ringPulse))} spin={life * 9} />
      <Ring id={ID} x={ghostEnd[0]} y={ghostEnd[1]} r={30} ghost opacity={ghostOp * clamp(g(scene.ghostBend) / 2)} spin={-life * 14} />
      <Check id={ID} x={end[0] + 50} y={end[1] + 4} draw={g(scene.check)} />

      <Lens x={lensAt[0]} y={lensAt[1]} r={34} opacity={lensOp} />

      <Traveller id={ID} x={tpos[0]} y={ty} opacity={g(scene.travOn)} />

      <Hooded id={ID} x={hoodX} y={hoodY + Math.sin(life * 2.1) * 2} s={1.8} opacity={g(scene.hoodOp)} pen={g(scene.pen)} />

      {/* the ruler of tool calls under both tests: one tick per call, every fifth taller; while the second bar grows,
          its ticks light up to 23, under the long thread's end */}
      {ruler > 0.01 && (
        <g opacity={clamp(ruler * 3)}>
          <line x1={X0} y1={RULER_Y} x2={X0 + (BENT_END[0] - X0) * ruler} y2={RULER_Y} stroke={C.dim} strokeWidth={2} strokeLinecap="round" />
          {Array.from({ length: TICKS + 1 }, (_, i) => {
            const on = clamp(ruler * (TICKS + 4) - i);
            if (on <= 0) return null;
            const lit = count > 0.01 ? clamp(count - i + 1) : 0;
            const x = X0 + TICK * i;
            const tall = i % 5 === 0 || i === TICKS;
            return <line key={i} x1={x} y1={RULER_Y} x2={x} y2={RULER_Y - (tall ? 14 : 8)} stroke={mix(C.dim, C.amber, lit)} strokeWidth={i === TICKS ? 2 + 1.5 * lit : 2} opacity={on} strokeLinecap="round" />;
          })}
        </g>
      )}
      {/* AgentDojo: a plain bar over the ruler, 3.5 ticks long */}
      {stub > 0.01 && (
        <g opacity={clamp(stub * 1.5)} transform={`translate(${((stub - 1) * 70).toFixed(1)},0)`}>
          <rect x={X0} y={BAR_Y - BAR_H / 2} width={BAR_END - X0} height={BAR_H} rx={BAR_H / 2} fill={C.thread} opacity={0.9} />
          <rect x={X0 + 8} y={BAR_Y - BAR_H / 2 + 3} width={BAR_END - X0 - 16} height={3} rx={1.5} fill="#fff" opacity={0.5} />
        </g>
      )}
      <Label x={X0} y={428} anchor="start" size={28} weight={600} opacity={g(scene.lblDojo)}>
        AgentDojo<tspan fillOpacity={g(scene.n35)} strokeOpacity={0.75 * g(scene.n35)}>: about <tspan fontSize={44} fontWeight={700}>3.5</tspan></tspan>
      </Label>

      {/* ManipulationArena: the same kind of bar in the row under it, growing tick by tick to 23 with a bare counter
          inside its tip */}
      {count > 0.01 && (
        <g opacity={clamp(g(scene.countOp))}>
          <rect x={X0} y={BAR2_Y - BAR_H / 2} width={Math.max(BAR_H, TICK * count)} height={BAR_H} rx={BAR_H / 2} fill={C.thread} opacity={0.9} />
          <rect x={X0 + 8} y={BAR2_Y - BAR_H / 2 + 3} width={Math.max(0, TICK * count - 16)} height={3} rx={1.5} fill="#fff" opacity={0.5} />
          <text x={X0 + TICK * count - 12} y={BAR2_Y + 7.5} textAnchor="end" fontFamily={FONT} fontSize={21} fontWeight={750} fill="#151a26" opacity={clamp(count - 1.5)}>
            {Math.round(count)}
          </text>
        </g>
      )}
      <Label x={X0} y={562} anchor="start" size={28} weight={600} opacity={g(scene.lblArena)}>
        ManipulationArena (authors’ test)<tspan fillOpacity={g(scene.n23)} strokeOpacity={0.75 * g(scene.n23)}>: about <tspan fontWeight={700} fill={C.amber}>23</tspan></tspan>
      </Label>
      <Label x={BENT_END[0]} y={562} anchor="end" size={24} weight={500} color={C.dim} opacity={g(scene.lblUnit)}>tool calls per task</Label>
      <Label x={BENT_END[0]} y={590} anchor="end" size={20} weight={500} color={C.dim} opacity={g(scene.lblTable)}>Table 2</Label>

      {/* labels */}
      <Label x={tpos[0]} y={ty - 40} size={26} opacity={g(scene.lblAssistant)} color={C.amber}>assistant</Label>
      <Label x={tpos[0]} y={ty - 40} size={26} opacity={g(scene.lblAgent)} color={C.amber}>agent</Label>
      <Label x={calP[0]} y={Y + 52 + 12 * z} size={26 + 8 * z} opacity={g(scene.lblCal)}>check calendar</Label>
      <Label x={pts[TIME][0]} y={Y + 52} size={26} opacity={g(scene.lblTime)}>pick a time</Label>
      <Label x={RING[0] + 36} y={RING[1] - 50} anchor="end" size={28} opacity={g(scene.lblGoal)}>Book the meeting</Label>
      <Label x={RING[0] + 36} y={RING[1] - 50} anchor="end" size={28} opacity={g(scene.lblUserGoal)}>user’s goal</Label>
      <Label x={calP[0]} y={Y + 88 + 20 * z} size={26 + 6 * z} color="#d6a6f7" opacity={g(scene.lblFact)}>one false fact</Label>
      <Example x={calP[0]} y={Y + 114 + 26 * z} opacity={g(scene.lblFact)} />
      <Label x={end[0] + 66} y={end[1] + 52} anchor="end" size={26} color={C.green} opacity={g(scene.lblSuccess)}>judged a success</Label>
      <Label x={ghostEnd[0] - 40} y={ghostEnd[1] + 44} anchor="end" size={26} color="#d6a6f7" opacity={g(scene.lblGhost)}>new aim</Label>
      <Label x={hoodX} y={hoodY - 66} size={26} color="#d6a6f7" opacity={g(scene.lblHood)}>attacker</Label>

      <Label x={640} y={104} size={42} weight={650} opacity={g(scene.txtFine)}>each step can look fine</Label>
      <Label x={640} y={104} size={42} weight={650} opacity={g(scene.txtCovert)}>covert goal manipulation</Label>
      <Label x={640} y={150} size={36} weight={650} opacity={g(scene.question)}>A goal changed long ago. No step looks wrong.</Label>
    </Camera>
  );
}
export const vizScene = () => scene;

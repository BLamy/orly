// The Work Map, chapter 2: the loosened thread falls apart into five knots, and threads that say "needs" are drawn
// between them: a map. Three jobs start at once, repair waits for all of them, and the map grows a checker, a new
// step, and finally empty tags: it says what should happen, not what did.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  ANCHOR,
  BAD,
  CHECKER,
  CHECK_AT,
  Defs,
  EDGES,
  Example,
  OTHER,
  OTHER_EX,
  OTHER_LBL,
  OtherJobs,
  MONO,
  JOBS,
  KNOT_R,
  Knot,
  Label,
  MUTE,
  NAME,
  ON_WEB,
  Room,
  SILK,
  SILK_HI,
  Silk,
  Spark,
  TXT,
  Tag,
  at,
  bump,
  clamp,
  curve,
  lerp,
  lerpP,
  looseAt,
  mix,
  span,
  stag,
  tagAt,
  webLabel,
} from './cast';
import type { Job, P } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-work-map-2';

const SECOND: P = [585, 120];
/** LLMCompiler's own small example, set well apart from the crash web; the camera pans to it */
const EX_CAM: CameraState = { x: 1880, y: 330, k: 1 };
const EX_CALLS = ['a()', 'b()', 'c()', 'd(a, b, c)'];
const EX_LIST: P[] = EX_CALLS.map((_, i) => [1370, 222 + i * 70]);
const EX_NODE: P[] = [
  [1730, 196],
  [1730, 326],
  [1730, 456],
  [2070, 326],
];
const EX_R = 34;
/** a step of the example graph that hasn't run yet */
const EX_DARK = '#4a5254';
const LEFT: Job[] = ['logs', 'repro', 'code'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const c = <T,>(name: string, v: T) => tl.channel<T>(name, v);
  const cam = tl.channel<CameraState>('cam', { x: 585, y: 345, k: 1.08 });
  const life = c('life', 0);
  const fall = c('fall', 0);
  const testCalm = c('testCalm', 0);
  const embers = c('embers', 0.18);
  const arrows = c('arrows', 0);
  const pulse = c('pulse', 0);
  const graphW = c('graphW', 0);
  const bars = c('bars', 0);
  const lbl = c('lbl', 0); // 0..5 knot names, in order
  const edgeDim = c('edgeDim', 1);
  const noLinks = c('noLinks', 0);
  const trace3 = c('trace3', 0);
  const trace4 = c('trace4', 0);
  const page = c('page', 0);
  const scan = c('scan', 0);
  const bright = c('bright', 0);
  const wait = c('wait', 0);
  const ringLeft = c('ringLeft', 0); // logs, reproduce and code, ringed together as ready
  const ringRepair = c('ringRepair', 0);
  const sparkL = c('sparkL', 0);
  const sparkR = c('sparkR', 0);
  const sparkC = c('sparkC', 0);
  const litRepair = c('litRepair', 0);
  const ready = c('ready', 0);
  const compiler = c('compiler', 0);
  const exList = c('exList', 0);
  const exMorph = c('exMorph', 0);
  const exFire = c('exFire', 0);
  const exDone = c('exDone', 0);
  const exOut = c('exOut', 0);
  const others = c('others', 0);
  const otherLbl = c('otherLbl', 0);
  const flash3 = c('flash3', 0);
  const who = c('who', 0);
  const checkOn = c('checkOn', 0);
  const checkEdge = c('checkEdge', 0);
  const checkName = c('checkName', 0);
  const types = c('types', 0);
  const typesOut = c('typesOut', 0);
  const secondLbl = c('secondLbl', 0);
  const second = c('second', 0);
  const secondEdge = c('secondEdge', 0);
  const secondOut = c('secondOut', 0);
  const shift = c('shift', 0);
  const hollow = c('hollow', 0);
  const should = c('should', 0);
  const tags = c('tags', 0);
  const did = c('did', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the thread falls apart into dots; arrows are drawn where one job needs another
  tl.tween(cam, { x: 640, y: 360, k: 1 }, { at: voice.on(0, 'draw'), dur: 1.6, ease: ease.move });
  tl.tween(testCalm, 1, { at: voice.on(0, 'draw'), dur: 1.2, ease: ease.move });
  tl.tween(fall, 1, { at: voice.on(0, 'dot') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(others, 1, { at: voice.on(0, 'dot'), dur: 1.8, ease: ease.move });
  tl.tween(arrows, 1, { at: voice.on(0, 'arrow') - 0.1, dur: 1.4, ease: ease.draw });

  // 1 — that's called a graph (not a bar chart)
  tl.tween(graphW, 1, { at: voice.on(1, 'graph'), dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(1, 'graph'), dur: 1.0, ease: ease.linear });
  tl.tween(bars, 1, { at: voice.on(1, 'bar chart') - 0.05, dur: 1.3, ease: ease.linear });
  tl.tween(graphW, 0, { at: voice.at(2) + 0.6, dur: 0.6, ease: ease.enter });

  // 2 — the three reading jobs get names; no arrows between them
  tl.tween(edgeDim, 0.3, { at: voice.at(2), dur: 0.8, ease: ease.move });
  tl.tween(lbl, 1, { at: voice.on(2, 'logs'), dur: 0.5, ease: ease.enter });
  tl.tween(lbl, 2, { at: voice.on(2, 'reproducing'), dur: 0.5, ease: ease.enter });
  tl.tween(lbl, 3, { at: voice.on(2, 'code'), dur: 0.5, ease: ease.enter });
  tl.tween(noLinks, 1, { at: voice.on(2, 'no arrows'), dur: 1.3, ease: ease.linear });

  // 3 — repair needs all three; testing needs repair
  tl.tween(lbl, 4, { at: voice.on(3, 'Repair'), dur: 0.5, ease: ease.enter });
  tl.tween(edgeDim, 1, { at: voice.on(3, 'arrow'), dur: 0.6, ease: ease.move });
  tl.tween(trace3, 1, { at: voice.on(3, 'arrow'), dur: 1.3, ease: ease.linear });
  tl.tween(lbl, 5, { at: voice.on(3, 'testing'), dur: 0.5, ease: ease.enter });
  tl.tween(trace4, 1, { at: voice.on(3, 'testing'), dur: 0.9, ease: ease.linear });

  // 4 — the order is on the page; a program can read it
  tl.tween(page, 1, { at: voice.on(4, 'on the page'), dur: 0.9, ease: ease.enter });
  tl.tween(bright, 1, { at: voice.on(4, 'on the page'), dur: 0.7, ease: ease.enter });
  tl.tween(embers, 0, { at: voice.on(4, 'on the page'), dur: 0.8, ease: ease.enter });
  tl.tween(scan, 1, { at: voice.on(4, 'program'), dur: 1.6, ease: ease.move });
  tl.tween(others, 2, { at: voice.on(4, 'on the page'), dur: 0.8, ease: ease.enter });
  tl.tween(otherLbl, 1, { at: voice.on(4, 'on the page') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(otherLbl, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });

  // 5 — the first three start together; repair is ready when the last input is done
  tl.tween(page, 0, { at: voice.at(5) - 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(bright, 0, { at: voice.at(5) - 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(wait, 1, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  const go = voice.on(5, 'start together');
  const fin = voice.on(5, 'has finished');
  // the three ready jobs are ringed together; each finishes in its own time and sends its result to repair. When the
  // last one is in, their rings clear and repair alone is ringed as ready. Test is never ringed: repair hasn't run.
  tl.tween(flash3, 1, { at: go, dur: 0.8, ease: ease.linear });
  tl.tween(ringLeft, 1, { at: go, dur: 0.6, ease: ease.linear });
  tl.tween(sparkL, 1, { at: go + 1.4, dur: 0.8, ease: ease.linear });
  tl.tween(sparkC, 1, { at: go + 2.4, dur: 0.8, ease: ease.linear });
  tl.tween(sparkR, 1, { at: fin - 0.8, dur: 0.8, ease: ease.linear });
  tl.tween(ringLeft, 0, { at: fin, dur: 0.4, ease: ease.enter });
  tl.tween(ringRepair, 1, { at: fin, dur: 0.6, ease: ease.linear });
  tl.tween(litRepair, 1, { at: fin, dur: 0.5, ease: ease.pop });
  tl.tween(ready, 1, { at: voice.on(5, 'ready'), dur: 0.5, ease: ease.enter });

  // 6 — LLMCompiler, apart from the crash web: a plan of function calls becomes a small example graph; its three
  //     ready steps fire in parallel, and the step that needs them waits until they are done
  tl.tween(ready, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(cam, EX_CAM, { at: voice.at(6) + 0.3, dur: 3.6, ease: ease.move });
  tl.tween(compiler, 1, { at: voice.on(6, 'LLMCompiler'), dur: 0.5, ease: ease.enter });
  // the plan's heading comes in on "does this" and its calls type out, complete by "turns"
  tl.tween(exList, 1, { at: voice.on(6, 'does this'), dur: voice.on(6, 'turns') - voice.on(6, 'does this'), ease: ease.linear });
  tl.tween(exMorph, 1, { at: voice.on(6, 'into such a graph'), dur: 1.3, ease: ease.move });
  // a, b and c light at once on "in parallel"; their pulses run to d, and the last one lands on "are done"
  tl.tween(exFire, 1, { at: voice.on(6, 'in parallel'), dur: voice.on(6, 'are done') - voice.on(6, 'in parallel'), ease: ease.linear });
  tl.tween(exDone, 1, { at: voice.on(6, 'are done'), dur: 0.5, ease: ease.pop });

  // 7 — who does each job, and who checks it; what an arrow can mean
  tl.tween(compiler, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(exOut, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(cam, { x: 640, y: 360, k: 1 }, { at: voice.at(7), dur: 1.4, ease: ease.move });
  tl.tween(wait, 0, { at: voice.at(7), dur: 0.8, ease: ease.move });
  tl.tween(who, 1, { at: voice.on(7, 'who'), dur: 0.6, ease: ease.pop });
  tl.tween(checkOn, 1, { at: voice.on(7, 'who checks'), dur: 0.6, ease: ease.pop });
  tl.tween(checkEdge, 1, { at: voice.on(7, 'who checks') + 0.2, dur: 0.9, ease: ease.draw });
  tl.tween(types, 1, { at: voice.on(7, 'assign'), dur: 0.4, ease: ease.enter });
  tl.tween(types, 2, { at: voice.on(7, 'hand off'), dur: 0.4, ease: ease.enter });
  tl.tween(types, 3, { at: voice.on(7, 'review'), dur: 0.4, ease: ease.enter });
  tl.tween(types, 4, { at: voice.on(7, 'report'), dur: 0.4, ease: ease.enter });

  // 8 — the map changes while the work runs: a dot is added
  tl.tween(typesOut, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(who, 0, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(checkName, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(secondLbl, 1, { at: voice.on(8, 'second'), dur: 0.5, ease: ease.enter });
  tl.tween(shift, 1, { at: voice.on(8, 'adds') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(second, 1, { at: voice.on(8, 'adds'), dur: 0.9, ease: ease.move });
  tl.tween(secondEdge, 1, { at: voice.on(8, 'dot'), dur: 0.8, ease: ease.draw });

  // 9 — only what should happen: hollow knots, empty tags
  tl.tween(secondOut, 1, { at: voice.at(9), dur: 0.8, ease: ease.move });
  tl.tween(secondLbl, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(shift, 0, { at: voice.at(9), dur: 0.8, ease: ease.move });
  tl.tween(hollow, 1, { at: voice.on(9, 'only says') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(should, 1, { at: voice.on(9, 'should'), dur: 0.5, ease: ease.enter });
  tl.tween(tags, 1, { at: voice.on(9, 'By itself'), dur: 0.7, ease: ease.enter });
  tl.tween(did, 1, { at: voice.on(9, 'record') - 0.05, dur: 0.4, ease: ease.enter });

  return {
    tl, cam, life, fall, testCalm, embers, arrows, pulse, graphW, bars, lbl, edgeDim, noLinks, trace3, trace4, page, scan,
    bright, wait, ringLeft, ringRepair, sparkL, sparkR, sparkC, litRepair, ready, compiler, exList, exMorph,
    exFire, exDone, exOut, others, otherLbl, flash3,
    who, checkOn, checkEdge, checkName, types, typesOut, secondLbl, second, secondEdge, secondOut, shift, hollow, should,
    tags, did,
  };
}
const scene = buildScene();

const EDGE_WORDS: { text: string; edge: [P, P]; t: number; dy: number; dx?: number }[] = [
  { text: 'assign', edge: [ON_WEB.logs, ON_WEB.repair], t: 0.5, dy: -22 },
  { text: 'hand off', edge: [ON_WEB.repair, ON_WEB.test], t: 0.5, dy: -24 },
  { text: 'review', edge: [ON_WEB.repair, CHECK_AT], t: 0.5, dy: 12, dx: 62 },
  { text: 'report', edge: [ON_WEB.code, ON_WEB.repair], t: 0.55, dy: 40 },
];

/** the page behind the map */
const GRID_X = Array.from({ length: 25 }, (_, i) => 160 + i * 40);
const GRID_Y = Array.from({ length: 12 }, (_, i) => 70 + i * 40);

const isLeftJob = (j: Job) => j === 'logs' || j === 'repro' || j === 'code';

/** a plan of function calls that becomes a small graph; its ready steps fire in parallel, the last one waits */
function ExampleGraph({ s, life }: { s: SceneState; life: number }) {
  const out = s.get(scene.exOut);
  const name = s.get(scene.compiler);
  const list = s.get(scene.exList);
  const morph = s.get(scene.exMorph);
  const fire = s.get(scene.exFire);
  const done = s.get(scene.exDone);
  if (name + list <= 0.003 || out >= 0.997) return null;
  const D = EX_NODE[3];
  const edgeTo = span(morph, 0.55, 1);
  // the three pulses leave together; the last reaches d as `fire` reaches 1
  const SPEED = [0.78, 0.89, 1];
  const burst = clamp(fire * 3);
  return (
    <g opacity={1 - out}>
      <Label x={EX_CAM.x} y={84} text="LLMCompiler" size={44} weight={400} family={MONO} op={name} />
      <Label x={EX_LIST[0][0] + 80} y={160} text="a plan of function calls" size={28} color={MUTE} op={clamp(list * 3) * (1 - clamp(morph * 2))} />
      <Label x={(EX_NODE[0][0] + D[0]) / 2} y={134} text="an example graph" size={28} color={MUTE} op={clamp(morph * 2 - 1)} />
      {/* the threads: three ready steps feed the one that needs them */}
      {[0, 1, 2].map((i) => {
        const cv = curve(EX_NODE[i], D, 8);
        const travel = clamp(fire / SPEED[i]);
        return (
          <g key={`e${i}`}>
            <Silk cv={cv} to={edgeTo} op={0.9} w={2} life={life} arrow endR={EX_R} />
            {travel > 0 && travel < 1 && (() => {
              const p = at(cv, travel);
              return <Spark x={p[0]} y={p[1]} r={7} op={Math.min(1, Math.sin(Math.PI * travel) * 2.5)} />;
            })()}
          </g>
        );
      })}
      {EX_CALLS.map((call, i) => {
        const shown = call.slice(0, Math.round(clamp(list * 4.2 - i * 1.05) * call.length));
        const u = clamp(morph * 1.5 - i * 0.15);
        const p = lerpP(EX_LIST[i], EX_NODE[i], u);
        const isLast = i === 3;
        // every step is dark grey until it runs: a, b, c together on "in parallel", d when its inputs are done
        const lit = isLast ? done : clamp(fire * 20);
        const fill = 0.25 + 0.75 * lit;
        const glow = isLast ? 0.15 + 0.9 * done + 1.2 * bump(done) : 0.15 + 1.4 * bump(burst) + 0.85 * lit;
        const color = mix(EX_DARK, SILK, lit);
        return (
          <g key={call}>
            {u < 0.99 && shown && (
              <Label x={p[0]} y={p[1] + 10} text={shown} size={30} family={MONO} color={SILK_HI} anchor="start" op={1 - clamp(u * 1.6)} />
            )}
            {u > 0.01 && (
              <>
                <Knot id={ID} tag={`ex${i}`} x={p[0]} y={p[1]} r={EX_R * Math.min(1.08, u)} color={color} fill={fill} glow={glow} />
                <Label x={p[0]} y={p[1] + 8} text={call[0]} size={24} weight={700} color={fill > 0.5 ? '#0c1110' : SILK_HI} op={clamp(u * 2 - 1)} family={MONO} />
              </>
            )}
            {!isLast && burst > 0 && burst < 1 && (
              <circle cx={p[0]} cy={p[1]} r={EX_R + 6 + 34 * burst} fill="none" stroke={SILK_HI} strokeWidth={2.5} opacity={1 - burst} />
            )}
          </g>
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const fall = s.get(scene.fall);
  const shift = s.get(scene.shift);
  const secondOut = s.get(scene.secondOut);
  const pv = s.get(scene.pulse);
  const pulse = bump(pv - Math.floor(pv));
  const bright = s.get(scene.bright);
  const wait = s.get(scene.wait);
  const hollow = s.get(scene.hollow);
  const embers = s.get(scene.embers);
  const edgeDim = s.get(scene.edgeDim);

  // where each knot is
  const pos = {} as Record<Job, P>;
  for (const j of JOBS) {
    let p = lerpP(looseAt(j, 1), ON_WEB[j], fall);
    if (j === 'logs') p = [p[0] - 14 * shift, p[1] + 18 * shift];
    if (j === 'repro') p = [p[0] - 8 * shift, p[1] + 8 * shift];
    pos[j] = p;
  }

  // the old thread, stretching and falling away
  const oldPts: P[] = [ANCHOR, ...JOBS.map((j) => pos[j])];
  const oldOp = clamp(1 - fall * 1.6) * 0.75;

  // which knots are done (line 5) and how they glow
  const ringLeft = s.get(scene.ringLeft);
  const rings: Record<Job, number> = { logs: ringLeft, repro: ringLeft, code: ringLeft, repair: s.get(scene.ringRepair), test: 0 };
  // a ready job is done once it sends its result on to repair
  const sent: Record<Job, number> = { logs: s.get(scene.sparkL), repro: s.get(scene.sparkR), code: s.get(scene.sparkC), repair: 0, test: 0 };
  const done = (j: Job) => (j === 'repair' ? s.get(scene.litRepair) : clamp(sent[j] * 5));
  const testCalm = s.get(scene.testCalm);

  const knotColor = (j: Job) => (j === 'test' ? mix(BAD, SILK, testCalm) : SILK);

  // edges
  const arrows = s.get(scene.arrows);
  const trace3 = s.get(scene.trace3);
  const trace4 = s.get(scene.trace4);
  const sparks: { p: P; op: number; r?: number }[] = [];
  const edgeSpark = (a: P, b: P, u: number, r = 6) => {
    if (u <= 0 || u >= 1) return;
    sparks.push({ p: at(curve(a, b, 10), u), op: Math.min(1, Math.sin(Math.PI * u) * 2.2), r });
  };
  EDGES.forEach(([a, b], i) => {
    if (i < 3) edgeSpark(pos[a], pos[b], stag(trace3, i, 3, 0.6));
    else edgeSpark(pos[a], pos[b], trace4);
  });
  edgeSpark(pos.logs, pos.repair, s.get(scene.sparkL));
  edgeSpark(pos.code, pos.repair, s.get(scene.sparkC));
  edgeSpark(pos.repro, pos.repair, s.get(scene.sparkR));

  // the knots' tags
  const tags = s.get(scene.tags);

  // the checker
  const checkOn = s.get(scene.checkOn);
  const checkEdge = s.get(scene.checkEdge);
  const checkName = s.get(scene.checkName);

  // the added step
  const second = s.get(scene.second) * (1 - secondOut);
  const secondP = lerpP(pos.logs, SECOND, s.get(scene.second) * (1 - secondOut));
  const secondEdge = s.get(scene.secondEdge) * (1 - secondOut);

  // who does each job
  const who = s.get(scene.who);
  const types = s.get(scene.types);
  const typesOut = s.get(scene.typesOut);

  const lbl = s.get(scene.lbl);
  const noLinks = s.get(scene.noLinks);
  const scan = s.get(scene.scan);
  const page = s.get(scene.page);
  const bars = s.get(scene.bars);

  return (
    <Camera {...s.get(scene.cam)}>
      <Defs id={ID} />
      <Room id={ID} y={290} />

      {/* the page */}
      {page > 0.003 && (
        <g opacity={page} stroke={SILK} strokeWidth={1}>
          {GRID_X.map((x) => (
            <line key={`x${x}`} x1={x} y1={GRID_Y[0]} x2={x} y2={GRID_Y[GRID_Y.length - 1]} strokeOpacity={0.07} />
          ))}
          {GRID_Y.map((y) => (
            <line key={`y${y}`} x1={GRID_X[0]} y1={y} x2={GRID_X[GRID_X.length - 1]} y2={y} strokeOpacity={0.07} />
          ))}
          {scan > 0 && scan < 1 && (
            <g>
              <rect x={lerp(GRID_X[0], GRID_X[GRID_X.length - 1], scan) - 60} y={GRID_Y[0]} width={60} height={GRID_Y[GRID_Y.length - 1] - GRID_Y[0]} fill={SILK} fillOpacity={0.06} stroke="none" />
              <line x1={lerp(GRID_X[0], GRID_X[GRID_X.length - 1], scan)} y1={GRID_Y[0]} x2={lerp(GRID_X[0], GRID_X[GRID_X.length - 1], scan)} y2={GRID_Y[GRID_Y.length - 1]} strokeOpacity={0.6} strokeWidth={2} />
            </g>
          )}
        </g>
      )}

      {/* the old line, coming apart */}
      {oldOp > 0.003 &&
        oldPts.slice(0, -1).map((p, k) => (
          <Silk key={`o${k}`} cv={curve(p, oldPts[k + 1], 16 + 50 * fall)} op={oldOp} w={1.3} life={life} dew={false} />
        ))}
      {oldOp > 0.003 && <Knot id={ID} tag="anchor" x={ANCHOR[0]} y={ANCHOR[1]} r={8} op={oldOp} glow={0.5} />}

      {/* the map's threads */}
      {EDGES.map(([a, b], i) => (
        <Silk
          key={`${a}-${b}`}
          cv={curve(pos[a], pos[b], 10)}
          to={stag(arrows, i, 4, 0.5)}
          op={edgeDim * (0.85 + 0.15 * bright + 0.3 * pulse) * (1 - 0.35 * wait)}
          w={2.2}
          life={life}
          arrow
        />
      ))}
      {/* "no arrows" between the three: a faint link tries and dissolves */}
      {noLinks > 0 && noLinks < 1 &&
        [0, 1].map((k) => {
          const a = pos[LEFT[k]];
          const b = pos[LEFT[k + 1]];
          const u = noLinks;
          const len = (b[1] - a[1] - 2 * KNOT_R - 16) * Math.sin(Math.PI * u);
          const mid = (a[1] + b[1]) / 2;
          return (
            <g key={k} opacity={Math.sin(Math.PI * u)}>
              <line x1={a[0]} y1={mid - len / 2} x2={a[0]} y2={mid + len / 2} stroke={MUTE} strokeWidth={2.5} strokeDasharray="4 7" />
              <path d={`M${a[0] - 12},${mid - 12} l24,24 M${a[0] + 12},${mid - 12} l-24,24`} stroke={TXT} strokeWidth={3} strokeLinecap="round" opacity={u > 0.35 ? 1 : 0} />
            </g>
          );
        })}

      {/* the checker's thread */}
      {checkEdge > 0.003 && (
        <Silk cv={curve(pos.repair, CHECK_AT, -8)} to={checkEdge} color={CHECKER} op={0.95} w={2} life={life} arrow endR={KNOT_R * 0.8} />
      )}
      {/* the added step's threads */}
      {secondEdge > 0.003 && (
        <g>
          <Silk cv={curve(pos.logs, secondP, -6)} to={secondEdge} op={0.95} w={2} life={life} arrow endR={KNOT_R * 0.8} />
          <Silk cv={curve(secondP, pos.repair, 8)} to={secondEdge} op={0.95} w={2} life={life} arrow />
        </g>
      )}

      {sparks.map((sp, k) => (
        <Spark key={`s${k}`} x={sp.p[0]} y={sp.p[1]} r={sp.r ?? 6} op={sp.op} />
      ))}

      {/* the knots */}
      {JOBS.map((j, i) => {
        const p = pos[j];
        const lit = done(j);
        const dim = wait * (1 - lit);
        // the ready rings: the three together, then repair alone once all three are in
        const ring = rings[j] * wait;
        const flash = isLeftJob(j) ? bump(s.get(scene.flash3)) : 0;
        const nameOp = clamp(lbl - i);
        const L = webLabel(j, p);
        const isLeft = i < 3;
        const tagged = stag(tags, i, 5, 0.5);
        const tp = tagAt(p);
        return (
          <g key={j}>
            <Knot
              id={ID}
              tag={j}
              x={p[0]}
              y={p[1]}
              color={mix(knotColor(j), '#3d6662', dim * 0.55)}
              glow={(1 + 0.6 * bright + 0.7 * pulse + 0.9 * bump(lit) + 1.3 * flash) * (1 - 0.7 * dim)}
              fill={1 - 0.9 * hollow}
              ring={ring}
              ember={embers * (j === 'test' ? 0 : 1)}
            />
            <Label x={L.x} y={L.y} text={NAME[j]} size={30} anchor={L.anchor} op={nameOp} color={mix(TXT, MUTE, dim * 0.5)} />
            {tagged > 0.003 && (
              <Tag x={tp[0]} y={tp[1]} op={tagged} swing={4 * Math.sin(life * 1.3 + i) * (isLeft ? 1 : 0.8) + (1 - tagged) * 20} lit={0} fill={0} />
            )}
            {/* who does it */}
            {isLeft && who > 0.003 && (
              <g opacity={who} transform={`translate(${p[0] + 36},${p[1] - 32 + 3 * Math.sin(life * 2 + i)})`}>
                <circle r={16} fill={AGENT} opacity={0.15} />
                <circle r={9} fill={AGENT} />
                <circle r={3.2} cx={-2} cy={-2} fill="#fff8e6" />
              </g>
            )}
          </g>
        );
      })}
      <Label x={ON_WEB.logs[0] + 62} y={ON_WEB.logs[1] - 44} text="who" size={28} color={AGENT} anchor="start" op={who} />

      {/* the checker */}
      {checkOn > 0.003 && (
        <g>
          <Knot id={ID} tag="check" x={CHECK_AT[0]} y={CHECK_AT[1]} r={KNOT_R * 0.8 * Math.min(1.1, checkOn)} color={CHECKER} glow={1} fill={1 - 0.9 * hollow} />
          <Label x={CHECK_AT[0] + 44} y={CHECK_AT[1] + 10} text="who checks" size={28} anchor="start" color={CHECKER} op={checkOn * (1 - checkName)} />
          <Label x={CHECK_AT[0] + 44} y={CHECK_AT[1] + 10} text="checker" size={30} anchor="start" color={CHECKER} op={checkName} />
          {stag(tags, 4, 5, 0.5) > 0.003 && (
            <Tag x={CHECK_AT[0]} y={CHECK_AT[1] + KNOT_R * 0.8} op={stag(tags, 4, 5, 0.5)} swing={4 * Math.sin(life * 1.3 + 7)} fill={0} />
          )}
        </g>
      )}

      {/* the added step */}
      {second > 0.003 && (
        <g>
          <Knot id={ID} tag="second" x={secondP[0]} y={secondP[1]} r={KNOT_R * 0.8 * Math.max(0.2, second)} glow={1} />
        </g>
      )}
      <Label x={SECOND[0]} y={SECOND[1] - 46} text="second problem" size={30} op={s.get(scene.secondLbl)} />
      <Example x={SECOND[0] + 142} y={SECOND[1] - 46} anchor="start" op={s.get(scene.secondLbl)} />

      {/* what an arrow can mean */}
      {EDGE_WORDS.map((w, i) => {
        const op = clamp(types - i) * (1 - typesOut);
        if (op <= 0.003) return null;
        const p = at(curve(w.edge[0], w.edge[1], 10), w.t);
        return <Label key={w.text} x={p[0] + (w.dx ?? 0)} y={p[1] + w.dy} text={w.text} size={26} italic color={SILK_HI} op={op} />;
      })}

      {/* words for the whole map */}
      <Label x={640} y={115} text="graph" size={56} weight={300} op={s.get(scene.graphW)} spacing={2} />
      {bars > 0 && bars < 1 && (
        <g opacity={Math.sin(Math.PI * bars) * (0.6 + 0.4 * Math.sin(life * 40))} transform="translate(764,68)">
          {[26, 44, 18, 36].map((h, k) => (
            <rect key={k} x={k * 18} y={50 - h} width={12} height={h} fill={MUTE} opacity={0.7} />
          ))}
          <line x1={-8} y1={56} x2={74} y2={-6} stroke={MUTE} strokeWidth={3} strokeLinecap="round" opacity={bars > 0.4 ? 1 : 0} />
        </g>
      )}
      <Label x={640} y={78} text="ready when its inputs are done" size={32} weight={400} op={s.get(scene.ready)} />

      {/* the other jobs: made up, never joined to repair or test */}
      {(() => {
        const o = s.get(scene.others);
        const u = clamp(o);
        const drift: P[] = OTHER.map((p, i) => [p[0] + (90 + 30 * i) * (1 - u), p[1] - 50 * (1 - u)]);
        return <OtherJobs id={ID} pos={drift} op={clamp(o * 1.5)} faint={0.6 * clamp(o - 1) * (1 - 0.6 * hollow)} life={life} />;
      })()}
      <Label x={OTHER_LBL[0]} y={OTHER_LBL[1]} text="other jobs" size={28} op={s.get(scene.otherLbl)} />
      <Example x={OTHER_EX[0]} y={OTHER_EX[1]} anchor="start" op={s.get(scene.otherLbl)} />

      {/* LLMCompiler's own example, apart from the crash web */}
      <ExampleGraph s={s} life={life} />
      <Label x={740} y={110} text="should" size={36} weight={400} op={s.get(scene.should)} />
      <Label x={1072} y={ON_WEB.test[1] + 82} text="did?" size={36} weight={400} anchor="start" color="#e8e4d8" op={s.get(scene.did)} />
    </Camera>
  );
}
export const vizScene = () => scene;

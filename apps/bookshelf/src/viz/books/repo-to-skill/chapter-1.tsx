// The Missing Layer, chapter 1: the same agent crosses the same terrain twice, once lost among dead ends, once on a
// route its operating context K lights before it moves.
import { contours, geoIdentity, geoPath } from 'd3';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AgentBlock,
  C,
  Check,
  DeadEnd,
  FONT,
  Glow,
  KPlate,
  Label,
  Padlock,
  Pill,
  Pin,
  RunDot,
  SkillCard,
  clamp,
  lerp,
  makePath,
  mix,
  skillLayers,
  smooth,
  smoothPts,
  span,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'repo-to-skill-1';

type Box = { x: number; y: number; w: number; h: number };
/** the agent, filling the stage */
const A_BIG: Box = { x: 200, y: 165, w: 880, h: 330 };
/** the agent at the left edge, beside the terrain */
const A_SIDE: Box = { x: 40, y: 270, w: 240, h: 130 };
/** the agent with K clicked on, centered together */
const A_K: Box = { x: 165, y: 150, w: 690, h: 268 };
const kSocket = (a: Box): Box => ({ x: a.x + a.w + 10, y: a.y, w: a.h * 0.92, h: a.h });

// ── the terrain: a topographic field (real contours of a sum of hills) with dim paths across it ──
const TX = 400;
const TY = 40;
const CELL = 10;
const GW = 84;
const GH = 54;
const rand = mulberry32(41);
const hills = Array.from({ length: 9 }, () => ({ x: rand() * GW, y: rand() * GH, s: 5 + rand() * 9, a: 0.5 + rand() }));
const field: number[] = [];
for (let j = 0; j < GH; j++)
  for (let i = 0; i < GW; i++) {
    let v = 0;
    for (const h of hills) v += h.a * Math.exp(-((i - h.x) ** 2 + (j - h.y) ** 2) / (2 * h.s * h.s));
    field.push(v);
  }
const lo = Math.min(...field);
const hi = Math.max(...field);
const levels = Array.from({ length: 11 }, (_, k) => lo + ((hi - lo) * (k + 0.5)) / 11);
const toStage = geoIdentity().scale(CELL).translate([TX, TY]);
const contourPath = geoPath(toStage);
const CONTOURS = contours().size([GW, GH]).thresholds(levels)(field).map((c, k) => ({ d: contourPath(c) ?? '', k }));

type P = [number, number];
const S: P = [450, 335];
const F1: P = [580, 335];
const F2: P = [770, 335];
const D1: P = [690, 212];
const D2: P = [690, 458];
const D3: P = [915, 432];
const G: P = [1130, 300];
const path1 = smoothPts([F1, [622, 290], D1], 10);
const path2 = smoothPts([F1, [622, 380], D2], 10);
const path3 = smoothPts([F2, [840, 400], D3], 10);
const routeTail = smoothPts([F2, [850, 262], [965, 226], [1065, 258], G], 12);
const decoys: P[][] = [smoothPts([[850, 262], [870, 190], [905, 150]], 8), smoothPts([[965, 226], [1015, 150]], 6), smoothPts([D3, [990, 470]], 6)];
const DIM_PATHS = [[S, F1, F2], path1, path2, path3, routeTail, ...decoys].map((pts) => makePath(pts));
const ROUTE = makePath([S, F1, ...routeTail]);
const rev = (pts: P[]) => [...pts].reverse();

// the wandering run's whole itinerary, and where each leg ends on it
const legs: P[][] = [[S, F1], path1, rev(path1), path2, rev(path2), [F1, F2, ...path3.slice(1)], rev(path3), path3];
const WANDER_PTS: P[] = [];
const legEnd: number[] = [];
{
  let acc = 0;
  legs.forEach((leg, li) => {
    leg.forEach((p, k) => {
      if (k === 0 && li > 0) return;
      if (WANDER_PTS.length) acc += Math.hypot(p[0] - WANDER_PTS[WANDER_PTS.length - 1][0], p[1] - WANDER_PTS[WANDER_PTS.length - 1][1]);
      WANDER_PTS.push(p);
    });
    legEnd.push(acc);
  });
}
const WANDER = makePath(WANDER_PTS);

// the question pills, and the mark on the terrain each one shrinks into
const QS = [
  { text: 'Which method?', at: [600, 118] as P, to: [F1[0], F1[1] - 36] as P },
  { text: 'Which package and settings?', at: [930, 170] as P, to: [F2[0], F2[1] - 36] as P },
  { text: 'How would it fail?', at: [1010, 432] as P, to: D3 },
];

// L3: the two plates, facts and actions
const FACTS: Box = { x: 515, y: 228, w: 270, h: 150 };
const ACTS: Box = { x: 875, y: 228, w: 300, h: 150 };
// L5: the skill card
const CARD = { cx: 760, cy: 318, w: 470, h: 350 };
const LAYERS = skillLayers(CARD.cy, CARD.w, CARD.h);
// L7: the numbers
const TOK_X = 90;
const COL1 = 470;
const COL2 = 770;
const BASE = 488;
const BAR_W = 150;
const tokH = (m: number) => (m / 5) * 210; // 0 to 5M tokens

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // the agent
  const agentIn = tl.channel('agentIn', 0);
  const agent = tl.channel<Box>('agent', A_BIG);
  const model = tl.channel('model', 0);
  const harness = tl.channel('harness', 0);
  const icons = tl.channel('icons', 0);
  const detail = tl.channel('detail', 1);
  tl.tween(agentIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(model, 1, { at: voice.on(0, 'that reasons'), dur: 0.6, ease: ease.enter });
  tl.tween(harness, 1, { at: voice.on(0, 'that plans'), dur: 0.6, ease: ease.enter });
  tl.tween(icons, 1, { at: voice.on(0, 'plans'), dur: 0.45, ease: ease.enter });
  tl.tween(icons, 2, { at: voice.on(0, 'runs'), dur: 0.45, ease: ease.enter });
  tl.tween(icons, 3, { at: voice.on(0, 'remembers'), dur: 0.45, ease: ease.enter });
  tl.tween(icons, 4, { at: voice.on(0, 'checks'), dur: 0.45, ease: ease.enter });
  // L1: to the left edge
  tl.tween(agent, A_SIDE, { at: voice.at(1), dur: 1.2, ease: ease.move });
  tl.tween(detail, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });

  // the terrain
  const terrain = tl.channel('terrain', 0); // shown
  const draw = tl.channel('draw', 0); // dim paths drawn out from the start
  const tdim = tl.channel('tdim', 1);
  tl.tween(terrain, 1, { at: voice.on(1, 'unfamiliar'), dur: 1.0, ease: ease.enter });
  tl.tween(draw, 1, { at: voice.on(1, 'unfamiliar'), dur: 1.4, ease: ease.draw });
  const pin = tl.channel('pin', 0);
  tl.tween(pin, 1, { at: voice.on(1, 'task'), dur: 0.6, ease: ease.pop });
  const qs = tl.channel('qs', 0);
  tl.tween(qs, 1, { at: voice.on(1, 'which'), dur: 0.5, ease: ease.enter });
  tl.tween(qs, 2, { at: voice.on(1, 'package'), dur: 0.5, ease: ease.enter });
  tl.tween(qs, 3, { at: voice.on(1, 'failure'), dur: 0.5, ease: ease.enter });
  const qShrink = tl.channel('qShrink', 0);
  tl.tween(qShrink, 1, { at: voice.end(1) + 0.1, dur: 0.8, ease: ease.move });

  // L2: the run wanders
  const runIn = tl.channel('runIn', 0);
  const wander = tl.channel('wander', 0);
  tl.tween(runIn, 1, { at: voice.on(2, 'task'), dur: 0.3, ease: ease.enter });
  const w0 = voice.on(2, 'wanders');
  const legT: [number, number][] = [
    [w0, 0.25],
    [w0 + 0.25, 0.35],
    [w0 + 0.6, 0.3],
    [w0 + 0.9, 0.35],
    [w0 + 1.25, 0.3],
    [w0 + 1.55, voice.on(2, 'dead') - (w0 + 1.55)],
    [voice.on(2, 'and') - 0.15, 0.45],
    [voice.on(2, 'pays'), 0.45],
  ];
  legT.forEach(([at, dur], i) => tl.tween(wander, legEnd[i], { at, dur, ease: i === 5 || i === 7 ? ease.linear : ease.move }));
  const trial1 = legT[1][0] + legT[1][1];
  const trial2 = legT[3][0] + legT[3][1];
  const deadAt = voice.on(2, 'dead');
  const againAt = legT[7][0] + legT[7][1];
  const trials = tl.channel('trials', 0);
  tl.tween(trials, 1, { at: trial1 - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(trials, 2, { at: trial2 - 0.1, dur: 0.3, ease: ease.enter });
  const dead = tl.channel('dead', 0);
  tl.tween(dead, 1, { at: deadAt, dur: 0.4, ease: ease.enter });
  const again = tl.channel('again', 0);
  tl.tween(again, 1, { at: voice.on(2, 'pays'), dur: 0.4, ease: ease.enter });
  const thud = tl.channel('thud', 0); // the second hit on the same dead end
  tl.tween(thud, 1, { at: againAt, dur: 0.12, ease: ease.enter });
  tl.tween(thud, 0, { at: againAt + 0.12, dur: 0.6, ease: ease.move });
  const spent = tl.channel('spent', 0); // budget spent, in dead ends paid for
  [trial1, trial2, deadAt, againAt].forEach((at, i) => tl.tween(spent, i + 1, { at, dur: 0.3, ease: ease.enter }));
  const meter = tl.channel('meter', 0);
  tl.tween(meter, 1, { at: voice.on(2, 'wanders'), dur: 0.5, ease: ease.enter });
  tl.tween(meter, 0, { at: voice.end(2) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(runIn, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(trials, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });

  // L3: freeze, dim, facts become actions
  tl.tween(terrain, 0, { at: voice.at(3), dur: 0.8, ease: ease.move });
  const facts = tl.channel('facts', 0);
  tl.tween(facts, 1, { at: voice.on(3, 'missing'), dur: 0.6, ease: ease.enter });
  const arrow = tl.channel('arrow', 0);
  tl.tween(arrow, 1, { at: voice.on(3, 'operational'), dur: 0.8, ease: ease.draw });
  const acts = tl.channel('acts', 0);
  tl.tween(acts, 1, { at: voice.on(3, 'operational') + 0.2, dur: 0.7, ease: ease.enter });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: voice.on(3, 'operational'), dur: 0.7, ease: ease.enter });
  const flow = tl.channel('flow', 0); // facts travelling across into actions
  tl.tween(flow, 1, { at: voice.on(3, 'turns'), dur: voice.end(3) - voice.on(3, 'turns') + 0.6, ease: ease.linear });

  // L4: add K
  const addK = voice.on(4, 'Add');
  tl.tween(facts, 0, { at: addK, dur: 0.5, ease: ease.move });
  tl.tween(arrow, 0, { at: addK, dur: 0.4, ease: ease.move });
  tl.tween(title, 0, { at: addK, dur: 0.5, ease: ease.move });
  tl.tween(agent, A_K, { at: addK, dur: 1.0, ease: ease.move });
  const morph = tl.channel('morph', 0); // the actions plate becoming K, held above its socket
  tl.tween(morph, 1, { at: addK, dur: 0.9, ease: ease.move });
  const kLift = tl.channel('kLift', 70);
  const clickAt = voice.on(4, 'to') + 0.05;
  tl.tween(kLift, 0, { at: clickAt - 0.35, dur: 0.35, ease: (u) => u * u });
  const click = tl.channel('click', 0);
  tl.tween(click, 1, { at: clickAt, dur: 0.6, ease: ease.enter });
  const tag1 = tl.channel('tag1', 0);
  const tag2 = tl.channel('tag2', 0);
  tl.tween(tag1, 1, { at: voice.on(4, 'capability'), dur: 0.5, ease: ease.enter });
  tl.tween(tag2, 1, { at: voice.on(4, 'policy'), dur: 0.5, ease: ease.enter });
  tl.tween(tag1, 0, { at: voice.end(4) + 0.15, dur: 0.5, ease: ease.move });
  tl.tween(tag2, 0, { at: voice.end(4) + 0.15, dur: 0.5, ease: ease.move });

  // L5: K unfolds into a skill
  const port = voice.on(5, 'portable') - 0.1;
  tl.tween(agent, A_SIDE, { at: port, dur: 1.0, ease: ease.move });
  const card = tl.channel('card', 0); // 0 = K in its socket, 1 = the open skill card
  tl.tween(card, 1, { at: port, dur: 1.1, ease: ease.move });
  const skillName = tl.channel('skillName', 0);
  tl.tween(skillName, 1, { at: port + 0.6, dur: 0.5, ease: ease.enter });
  const lit0 = tl.channel('lit0', 0.15);
  const lit1 = tl.channel('lit1', 0);
  tl.tween(lit0, 1, { at: voice.on(5, 'entry'), dur: 0.5, ease: ease.enter });
  const n1 = tl.channel('n1', 0);
  const n2 = tl.channel('n2', 0);
  tl.tween(n1, 1, { at: voice.on(5, 'deeper'), dur: 0.5, ease: ease.enter });
  tl.tween(n2, 1, { at: voice.on(5, 'executable'), dur: 0.5, ease: ease.enter });
  const needed = tl.channel('needed', 0);
  tl.tween(needed, 1, { at: voice.on(5, 'open'), dur: 0.5, ease: ease.enter });
  const cursor = tl.channel('cursor', 0); // 0 away, 1 on the references layer
  tl.tween(cursor, 1, { at: voice.on(5, 'that') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(lit1, 1, { at: voice.on(5, 'only'), dur: 0.35, ease: ease.enter });
  tl.tween(lit1, 0, { at: voice.end(5) + 0.15, dur: 0.4, ease: ease.move });
  tl.tween(cursor, 0, { at: voice.end(5) + 0.15, dur: 0.6, ease: ease.move });

  // L6: the same task again, with K
  const again6 = voice.at(6);
  tl.tween(card, 0, { at: again6, dur: 1.0, ease: ease.move });
  tl.tween(skillName, 0, { at: again6, dur: 0.4, ease: ease.move });
  tl.tween(needed, 0, { at: again6, dur: 0.4, ease: ease.move });
  tl.tween(n1, 0, { at: again6, dur: 0.5, ease: ease.move });
  tl.tween(n2, 0, { at: again6, dur: 0.5, ease: ease.move });
  tl.tween(terrain, 1, { at: again6 + 0.3, dur: 1.0, ease: ease.enter });
  tl.set(tdim, 0.8, again6);
  tl.tween(runIn, 1, { at: again6 + 0.6, dur: 0.5, ease: ease.enter });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(6, 'same#2'), dur: 0.5, ease: ease.enter });
  const route = tl.channel('route', 0);
  tl.tween(route, 1, { at: voice.on(6, 'lights'), dur: 1.3, ease: ease.draw });
  const qClear = tl.channel('qClear', 0);
  tl.tween(qClear, 1, { at: voice.on(6, 'lights') + 0.3, dur: 0.8, ease: ease.move });
  const before = tl.channel('before', 0);
  tl.tween(before, 1, { at: voice.on(6, 'before'), dur: 0.5, ease: ease.enter });

  // L7: the run follows the route; the numbers
  const go = tl.channel('go', 0);
  tl.tween(go, 1, { at: voice.at(7), dur: voice.on(7, 'verified') + 0.1 - voice.at(7), ease: ease.move });
  const check = tl.channel('check', 0);
  tl.tween(check, 1, { at: voice.on(7, 'verified'), dur: 0.7, ease: ease.enter });
  tl.tween(same, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(before, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  const higher = voice.on(7, 'higher');
  tl.tween(terrain, 0, { at: higher, dur: 0.7, ease: ease.move });
  tl.tween(agentIn, 0, { at: higher, dur: 0.6, ease: ease.move });
  const score = tl.channel('score', 0);
  tl.tween(score, 1, { at: higher, dur: 0.7, ease: ease.enter });
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, { at: voice.on(7, 'spends'), dur: 1.4, ease: ease.move });
  const v1 = tl.channel('v1', 0);
  const v2 = tl.channel('v2', 0);
  tl.tween(v1, 1, { at: voice.on(7, '2.46'), dur: 0.4, ease: ease.enter });
  tl.tween(v2, 1, { at: voice.on(7, '4.47'), dur: 0.4, ease: ease.enter });
  const statsOut = tl.channel('statsOut', 0);
  tl.tween(statsOut, 1, { at: voice.end(7) + 0.1, dur: 0.6, ease: ease.move });

  // L8: hold everything, change only K
  const back = voice.at(8) - 0.2;
  tl.set(agent, A_K, back);
  tl.tween(agentIn, 1, { at: back, dur: 0.7, ease: ease.enter });
  const lockM = tl.channel('lockM', 0);
  const lockH = tl.channel('lockH', 0);
  const lockB = tl.channel('lockB', 0);
  tl.tween(lockM, 1, { at: voice.on(8, 'backbone'), dur: 0.45, ease: ease.pop });
  tl.tween(lockH, 1, { at: voice.on(8, 'harness'), dur: 0.45, ease: ease.pop });
  tl.tween(lockB, 1, { at: voice.on(8, 'budget'), dur: 0.45, ease: ease.pop });
  const kOn = tl.channel('kOn', 1);
  const changeAt = voice.on(8, 'change');
  const changed = tl.channel('changed', 0);
  tl.tween(changed, 1, { at: changeAt, dur: 0.5, ease: ease.enter });
  [0, 1, 0, 1].forEach((v, i) => tl.tween(kOn, v, { at: changeAt + i * 0.5, dur: 0.22, ease: ease.move }));

  return {
    tl, life, agentIn, agent, model, harness, icons, detail, terrain, draw, tdim, pin, qs, qShrink, runIn, wander, trials,
    dead, again, thud, spent, meter, facts, arrow, acts, title, flow, morph, kLift, click, tag1, tag2, card, skillName,
    lit0, lit1, n1, n2, needed, qClear, cursor, same, route, before, go, check, score, bars, v1, v2, statsOut, lockM, lockH, lockB,
    kOn, changed,
  };
}
const scene = buildScene();

const lerpBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

function Terrain({ s }: { s: SceneState }) {
  const shown = s.get(scene.terrain);
  if (shown <= 0.001) return null;
  const dim = s.get(scene.tdim);
  const drawn = s.get(scene.draw);
  const life = s.get(scene.life);
  const route = s.get(scene.route);
  const qShrink = smooth(s.get(scene.qShrink));
  const dead = s.get(scene.dead);
  const qo = 1 - s.get(scene.qClear);
  return (
    <g opacity={shown}>
      <defs>
        <radialGradient id={`${ID}-tfade`} cx="0.5" cy="0.5" r="0.55">
          <stop offset="0.55" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <mask id={`${ID}-tmask`}>
          <rect x={TX} y={TY} width={GW * CELL} height={GH * CELL} fill={`url(#${ID}-tfade)`} />
        </mask>
      </defs>
      <g mask={`url(#${ID}-tmask)`} opacity={0.35 + 0.65 * dim}>
        {CONTOURS.map(({ d, k }) => (
          <path
            key={k}
            d={d}
            fill={k % 3 === 0 ? '#16303a' : 'none'}
            fillOpacity={0.25}
            stroke={mix('#26414d', '#3f6b78', k / 10)}
            strokeWidth={1.4}
            strokeOpacity={0.55 + 0.25 * Math.sin(life * 0.5 + k * 0.6)}
          />
        ))}
      </g>
      <g opacity={dim}>
        {drawn > 0.001 &&
          DIM_PATHS.map((p, i) => (
            <path key={i} d={p.upTo(p.total * clamp(drawn * 1.6 - (i === 0 ? 0 : 0.35)))} fill="none" stroke="#8796aa" strokeWidth={4.5} strokeLinecap="round" strokeDasharray="1 12" />
          ))}
        {[F1, F2].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={7} fill="#7d8da1" opacity={drawn} />
        ))}
        <circle cx={S[0]} cy={S[1]} r={9} fill="none" stroke={C.run} strokeWidth={2.5} opacity={drawn} />
        {/* the question marks the pills shrink into, and the two short trials' unknown ends */}
        {[D1, D2, decoys[0][decoys[0].length - 1], decoys[1][decoys[1].length - 1]].map(([x, y], i) => (
          <Label key={i} x={x} y={y - 2} size={30} weight={700} color={C.muted} opacity={drawn * 0.85 * qo}>
            ?
          </Label>
        ))}
        {QS.map((q, i) =>
          i < 2 ? (
            <Label key={i} x={q.to[0]} y={q.to[1]} size={30} weight={700} color={C.muted} opacity={qShrink * qo}>
              ?
            </Label>
          ) : null,
        )}
        <Label x={D3[0]} y={D3[1]} size={30} weight={700} color={C.muted} opacity={qShrink * (1 - dead)}>
          ?
        </Label>
        <DeadEnd x={D3[0]} y={D3[1]} s={17 + 8 * s.get(scene.thud)} p={dead} />
      </g>
      {route > 0 && (
        <g>
          <path d={ROUTE.upTo(ROUTE.total * route)} fill="none" stroke={C.amber} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" opacity={0.18} />
          <path d={ROUTE.upTo(ROUTE.total * route)} fill="none" stroke={C.amberHi} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      <Pin x={G[0]} y={G[1]} s={1.1 * s.get(scene.pin)} color={C.run} opacity={s.get(scene.pin) * (1 - clamp(s.get(scene.check) * 3))} />
      <Label x={1100} y={G[1] + 42} size={24} weight={500} color={C.text} opacity={s.get(scene.pin) * (1 - clamp(s.get(scene.check) * 3))}>
        an unfamiliar ML task
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const agentIn = s.get(scene.agentIn);
  const a = s.get(scene.agent);
  const sock = kSocket(a);
  const morph = s.get(scene.morph);
  const cardU = s.get(scene.card);
  const kOn = s.get(scene.kOn);
  const statsOut = s.get(scene.statsOut);

  // where K is: from the actions plate, to above its socket, down into it; then out into the card and back
  const lift = s.get(scene.kLift);
  const kHeld: Box = { ...sock, y: sock.y - lift };
  let kBox = lerpBox(ACTS, kHeld, smooth(morph));
  const cardBox: Box = { x: CARD.cx - CARD.w / 2, y: CARD.cy - CARD.h / 2, w: CARD.w, h: CARD.h };
  if (cardU > 0) kBox = lerpBox(sock, cardBox, cardU);
  const kVisible = morph > 0.001;
  const kPlateO = kVisible ? clamp(1 - cardU * 1.6) * (morph < 1 ? clamp(morph * 2) : 1) : 0;
  const cardO = clamp((cardU - 0.35) / 0.5);
  const socketO = kVisible && (cardU > 0.001 || morph >= 1) ? 1 : 0;

  // the run
  const runIn = s.get(scene.runIn);
  const go = s.get(scene.go);
  const wanderU = s.get(scene.wander);
  const runPts: [number, number][] = go > 0 ? ROUTE.trail(ROUTE.total * go, 70) : WANDER.trail(wanderU, 70);
  const terrainO = s.get(scene.terrain);

  // L3
  const facts = s.get(scene.facts);
  const acts = s.get(scene.acts);
  const arrow = s.get(scene.arrow);
  const flow = s.get(scene.flow);
  const actsO = acts * clamp(1 - morph * 2.5);

  // L5 cursor
  const cur = smooth(s.get(scene.cursor));
  const cx = lerp(1150, CARD.cx + CARD.w * 0.18, cur);
  const cy = lerp(560, LAYERS[1].cy + 6, cur);

  // L7
  const score = s.get(scene.score) * (1 - statsOut);
  const bars = s.get(scene.bars);
  const g1 = smooth(clamp(bars * 1.6));
  const g2 = smooth(clamp(bars * 1.6 - 0.6));
  const check = s.get(scene.check);

  // L8
  const lockM = s.get(scene.lockM);
  const lockH = s.get(scene.lockH);
  const lockB = s.get(scene.lockB);
  const changed = s.get(scene.changed);

  const spent = s.get(scene.spent);
  const meter = s.get(scene.meter);
  const click = s.get(scene.click);
  const isBig = a.w > 500;
  const kOnNow = cardU > 0.001 ? 1 : kOn;

  return (
    <g fontFamily={FONT}>
      <Terrain s={s} />

      {/* the run */}
      {runIn > 0.001 && terrainO > 0.001 && <RunDot pts={runPts} opacity={runIn * terrainO} />}
      {s.get(scene.trials) > 0 && terrainO > 0.001 && (
        <g opacity={terrainO}>
          <Label x={D1[0] + 26} y={D1[1] - 30} size={24} anchor="start" color={C.muted} weight={500} opacity={clamp(s.get(scene.trials)) * runIn}>
            trial
          </Label>
          <Label x={D2[0] + 26} y={D2[1] + 30} size={24} anchor="start" color={C.muted} weight={500} opacity={clamp(s.get(scene.trials) - 1) * runIn}>
            trial
          </Label>
        </g>
      )}
      {terrainO > 0.001 && (
        <Label x={D3[0] + 10} y={D3[1] + 62} size={26} color={C.redHi} weight={700} opacity={s.get(scene.dead) * terrainO * Math.min(1, s.get(scene.tdim) * 1.1)}>
          dead end
        </Label>
      )}

      {/* the question pills */}
      {QS.map((q, i) => {
        const o = clamp(s.get(scene.qs) - i);
        const u = smooth(s.get(scene.qShrink));
        if (o <= 0.001 || u >= 0.999) return null;
        const x = lerp(q.at[0], q.to[0], u);
        const y = lerp(q.at[1], q.to[1], u);
        return (
          <g key={i} transform={`translate(${x},${y}) scale(${(0.85 + 0.15 * o) * (1 - u * 0.85)}) translate(${-x},${-y})`} opacity={o * (1 - u)}>
            <Pill x={x} y={y} text={q.text} size={28} fill="#141c26" stroke={C.muted} />
          </g>
        );
      })}

      {/* budget spent, while the run wanders */}
      {meter > 0.001 && (
        <g opacity={meter}>
          <Label x={A_SIDE.x} y={452} size={24} anchor="start" color={C.muted} weight={600}>
            budget spent
          </Label>
          <rect x={A_SIDE.x} y={474} width={A_SIDE.w} height={20} rx={10} fill="#1a222d" stroke="#3a4656" strokeWidth={1.5} />
          <rect x={A_SIDE.x} y={474} width={(A_SIDE.w * clamp(spent / 5))} height={20} rx={10} fill={C.red} />
          <Label x={A_SIDE.x + A_SIDE.w + 16} y={484} size={26} anchor="start" color={C.redHi} weight={700} opacity={s.get(scene.again)}>
            pays again
          </Label>
          <Label x={1230} y={70} size={22} anchor="end" color={C.muted} weight={500}>
            an example
          </Label>
        </g>
      )}

      {/* L3: facts become actions */}
      {facts > 0.001 && (
        <g opacity={facts}>
          <rect x={FACTS.x} y={FACTS.y} width={FACTS.w} height={FACTS.h} rx={22} fill="#1b222c" stroke="#5f6b7a" strokeWidth={2.5} />
          <Label x={FACTS.x + FACTS.w / 2} y={FACTS.y + 54} size={36} weight={700} color="#c4ccd6">
            facts
          </Label>
          <Label x={FACTS.x + FACTS.w / 2} y={FACTS.y + 104} size={26} weight={500} color={C.muted}>
            what holds
          </Label>
        </g>
      )}
      {arrow > 0.001 && (
        <g opacity={morph > 0 ? 1 - morph : 1}>
          <line x1={FACTS.x + FACTS.w + 12} y1={FACTS.y + FACTS.h / 2} x2={lerp(FACTS.x + FACTS.w + 12, ACTS.x - 16, arrow)} y2={FACTS.y + FACTS.h / 2} stroke={C.amber} strokeWidth={6} strokeLinecap="round" />
          <path d={`M ${ACTS.x - 26} ${ACTS.y + ACTS.h / 2 - 14} l 16 14 l -16 14`} fill="none" stroke={C.amber} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={clamp(arrow * 3 - 2)} />
          {flow > 0 &&
            flow < 1 &&
            [0, 1, 2, 3, 4, 5].map((k) => {
              const u = (flow * 6 + k / 6) % 1;
              const x = lerp(FACTS.x + FACTS.w - 20, ACTS.x + 20, u);
              return <circle key={k} cx={x} cy={FACTS.y + FACTS.h / 2 + Math.sin(u * Math.PI * 2 + k) * 4} r={5} fill={mix('#aab4c0', C.amberHi, u)} opacity={Math.sin(u * Math.PI)} />;
            })}
        </g>
      )}
      {actsO > 0.001 && (
        <g opacity={actsO} transform={`translate(${ACTS.x + ACTS.w / 2},${ACTS.y + ACTS.h / 2}) scale(${0.7 + 0.3 * acts}) translate(${-(ACTS.x + ACTS.w / 2)},${-(ACTS.y + ACTS.h / 2)})`}>
          <Glow x={ACTS.x + ACTS.w / 2} y={ACTS.y + ACTS.h / 2} r={220} color={C.amber} opacity={0.6} />
          <rect x={ACTS.x} y={ACTS.y} width={ACTS.w} height={ACTS.h} rx={22} fill={C.amber} />
          <rect x={ACTS.x + 1.5} y={ACTS.y + 1.5} width={ACTS.w - 3} height={ACTS.h - 3} rx={21} fill="none" stroke="#ffe3a3" strokeWidth={2} opacity={0.7} />
          <Label x={ACTS.x + ACTS.w / 2} y={ACTS.y + 54} size={36} weight={800} color="#2a1a04">
            actions
          </Label>
          <Label x={ACTS.x + ACTS.w / 2} y={ACTS.y + 104} size={26} weight={600} color="#3d2905">
            what to do
          </Label>
        </g>
      )}
      <Label x={845} y={150} size={42} weight={700} color={C.amberHi} opacity={s.get(scene.title)}>
        Operational knowledge
      </Label>

      {/* the agent, and K */}
      {agentIn > 0.001 && (
        <g opacity={agentIn} transform={!isBig ? undefined : `translate(${a.x + a.w / 2},${a.y + a.h / 2}) scale(${0.94 + 0.06 * agentIn}) translate(${-(a.x + a.w / 2)},${-(a.y + a.h / 2)})`}>
          <AgentBlock
            id={ID}
            x={a.x}
            y={a.y}
            w={a.w}
            h={a.h}
            model={s.get(scene.model)}
            harness={s.get(scene.harness)}
            icons={s.get(scene.icons)}
            detail={s.get(scene.detail)}
            life={life}
            lockModel={lockM}
            lockHarness={lockH}
          />
          {socketO > 0 && cardU > 0.001 && <KPlate id={`${ID}-sock`} x={sock.x} y={sock.y} w={sock.w} h={sock.h} on={0} caption={0} />}
          {kVisible && kPlateO > 0.001 && (
            <g>
              {click > 0 && click < 1 && <rect x={sock.x - 14 * click} y={sock.y - 14 * click} width={sock.w + 28 * click} height={sock.h + 28 * click} rx={26} fill="none" stroke={C.amberHi} strokeWidth={4} opacity={1 - click} />}
              <KPlate id={`${ID}-k`} x={kBox.x} y={kBox.y} w={kBox.w} h={kBox.h} on={kOnNow} opacity={kPlateO} caption={kBox.h > 180 ? 1 : 0} glow={0.5 + 0.5 * Math.sin(life * 1.2)} />
            </g>
          )}
        </g>
      )}
      {/* K's two tags */}
      {[
        { o: s.get(scene.tag1), text: 'capability', y: 450 },
        { o: s.get(scene.tag2), text: 'policy: when and how to use it', y: 512 },
      ].map(({ o, text, y }, i) =>
        o > 0.001 ? (
          <g key={i} opacity={o}>
            <line x1={sock.x + sock.w / 2} y1={sock.y + sock.h + 18} x2={sock.x + sock.w / 2} y2={y - 22} stroke={C.amber} strokeWidth={2.5} opacity={i === 0 ? 1 : 0} />
            <Pill x={sock.x + sock.w / 2} y={y + (1 - o) * 10} text={text} size={26} color={C.amberHi} stroke={C.amber} fill="#1f1a10" />
          </g>
        ) : null,
      )}

      {/* L5: the skill card */}
      {cardO > 0.001 && (
        <g>
          <SkillCard id={`${ID}-card`} cx={kBox.x + kBox.w / 2} cy={kBox.y + kBox.h / 2} w={kBox.w} h={kBox.h} lit={[s.get(scene.lit0), s.get(scene.lit1), 0]} opacity={cardO} names={1} nameSize={28} />
          <Label x={CARD.cx} y={CARD.cy - CARD.h / 2 - 44} size={38} weight={700} color={C.tealHi} opacity={s.get(scene.skillName) * cardO}>
            Skill
          </Label>
          <Label x={CARD.cx + CARD.w / 2 + 24} y={LAYERS[0].cy} size={28} anchor="start" weight={600} color={C.text} opacity={s.get(scene.lit0) > 0.3 ? cardO * clamp((s.get(scene.lit0) - 0.3) / 0.5) : 0}>
            entry point
          </Label>
          {[1, 2].map((i) => {
            const n = s.get(i === 1 ? scene.n1 : scene.n2);
            const L = LAYERS[i];
            return n > 0.001 ? (
              <rect key={i} x={CARD.cx - L.w / 2 - 6} y={L.top - 6} width={L.w + 12} height={L.h + 12} rx={18} fill="none" stroke={C.tealHi} strokeWidth={3} opacity={n * cardO * 0.9} />
            ) : null;
          })}
          {s.get(scene.needed) > 0.001 && (
            <g opacity={s.get(scene.needed) * cardO}>
              <path
                d={`M ${CARD.cx + CARD.w / 2 - 10} ${LAYERS[1].top - 4} h 26 V ${LAYERS[2].top + LAYERS[2].h + 4} h -26`}
                fill="none"
                stroke={C.tealHi}
                strokeWidth={3}
                strokeLinecap="round"
              />
              <Label x={CARD.cx + CARD.w / 2 + 34} y={(LAYERS[1].cy + LAYERS[2].cy) / 2 - 18} size={28} anchor="start" weight={600} color={C.tealHi}>
                opens only
              </Label>
              <Label x={CARD.cx + CARD.w / 2 + 34} y={(LAYERS[1].cy + LAYERS[2].cy) / 2 + 18} size={28} anchor="start" weight={600} color={C.tealHi}>
                when needed
              </Label>
            </g>
          )}
          {cur > 0.001 && (
            <g transform={`translate(${cx},${cy})`} opacity={cur * cardO}>
              <path d="M 0 0 L 0 34 L 9 26 L 16 42 L 23 39 L 16 23 L 28 23 Z" fill={C.text} stroke="#0e1620" strokeWidth={2.5} strokeLinejoin="round" />
            </g>
          )}
        </g>
      )}

      {/* L6 tags */}
      <Label x={A_SIDE.x + (A_SIDE.w + 130) / 2} y={A_SIDE.y - 48} size={26} weight={600} color={C.slateRim} opacity={s.get(scene.same)}>
        same model and harness
      </Label>
      <Label x={960} y={140} size={26} weight={600} color={C.amberHi} opacity={s.get(scene.before)}>
        route lit before the run starts
      </Label>

      {/* L7: verified, and what it cost */}
      {check > 0.001 && (
        <g opacity={1 - statsOut}>
          <Check x={G[0]} y={G[1] - 4} r={lerp(34, 54, s.get(scene.score))} p={check} />
          <Label x={G[0]} y={G[1] + 84} size={28} weight={700} color={C.greenHi} opacity={clamp(check * 2)}>
            verified result
          </Label>
        </g>
      )}
      {score > 0.001 && (
        <g opacity={score} transform={`translate(${(1 - s.get(scene.score)) * -30},0)`}>
          <Label x={TOK_X} y={100} size={36} anchor="start" weight={700}>
            FrontierCS
          </Label>
          <Label x={COL1} y={100} size={28} weight={600} color={C.noSkill}>
            no skills
          </Label>
          <Label x={COL2} y={100} size={28} weight={600} color={C.withSkill}>
            with skills
          </Label>
          <Label x={TOK_X} y={190} size={30} anchor="start" weight={600} color={C.muted}>
            score
          </Label>
          <Label x={COL1} y={190} size={80} weight={700} color={C.noSkill}>
            70.63
          </Label>
          <Label x={COL2} y={186} size={100} weight={800} color={C.withSkill}>
            77.14
          </Label>
          {bars > 0.001 && (
            <g>
              <Label x={TOK_X} y={BASE - 60} size={30} anchor="start" weight={600} color={C.muted}>
                tokens
              </Label>
              <Label x={TOK_X} y={BASE - 24} size={30} anchor="start" weight={600} color={C.muted}>
                per task
              </Label>
              <line x1={COL1 - 110} y1={BASE} x2={COL2 + 110} y2={BASE} stroke={C.muted} strokeWidth={2} opacity={0.6} />
              {[
                { x: COL1, h: tokH(2.46) * g1, c: C.noSkill, v: '2.46M', vo: s.get(scene.v1), g: g1 },
                { x: COL2, h: tokH(4.47) * g2, c: C.withSkill, v: '4.47M', vo: s.get(scene.v2), g: g2 },
              ].map((b, i) => (
                <g key={i} opacity={clamp(b.g * 4)}>
                  <rect x={b.x - BAR_W / 2} y={BASE - b.h} width={BAR_W} height={Math.max(b.h, 1)} rx={8} fill={b.c} />
                  {/* tokens rising through the column */}
                  {Array.from({ length: Math.floor(b.h / 16) }, (_, k) => {
                    const y = BASE - 8 - k * 16 - ((life * 30) % 16);
                    return y > BASE - b.h + 8 ? <rect key={k} x={b.x - BAR_W / 2 + 14} y={y} width={BAR_W - 28} height={4} rx={2} fill="#0d1520" opacity={0.18} /> : null;
                  })}
                  <Label x={b.x} y={BASE - b.h - 30} size={44} weight={800} color={b.c} opacity={b.vo}>
                    {b.v}
                  </Label>
                </g>
              ))}
            </g>
          )}
        </g>
      )}

      {/* L8: the locks, and the one thing that changes */}
      {lockM > 0.001 && (
        <Label x={a.x + a.w / 4 + 28} y={a.y - 28} size={24} anchor="start" weight={600} color={C.muted} opacity={clamp(lockM)}>
          model locked
        </Label>
      )}
      {lockH > 0.001 && (
        <Label x={a.x + (a.w * 3) / 4 + 28} y={a.y - 28} size={24} anchor="start" weight={600} color={C.muted} opacity={clamp(lockH)}>
          harness locked
        </Label>
      )}
      {lockB > 0.001 && (
        <g opacity={clamp(lockB * 2)}>
          <rect x={a.x} y={a.y + a.h + 40} width={a.w} height={38} rx={19} fill="#2a3e54" stroke={C.slateRim} strokeOpacity={0.5} strokeWidth={2} />
          <Label x={a.x + 22} y={a.y + a.h + 60} size={24} anchor="start" weight={700} color={C.text}>
            budget
          </Label>
          <Label x={a.x + a.w - 64} y={a.y + a.h + 60} size={24} anchor="end" weight={600} color={C.slateRim}>
            locked
          </Label>
          <Padlock x={a.x + a.w - 34} y={a.y + a.h + 52} s={0.6} closed={lockB} />
        </g>
      )}
      <Label x={sock.x + sock.w / 2} y={sock.y + sock.h + 60} size={28} weight={700} color={C.amberHi} opacity={changed}>
        changed: K only
      </Label>
    </g>
  );
}

export const vizScene = () => scene;

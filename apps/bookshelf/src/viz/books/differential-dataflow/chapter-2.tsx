// Differential Dataflow, chapter 2: one glowing rail of four operator gates (the README's out-degree query). One new
// edge rides it as a single difference, the count answers with two, and only two distribution bars move.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  Arrow,
  CastDefs,
  Chip,
  CHIP_FIELDS,
  CHIP_INK,
  Glow,
  INK,
  Label,
  MAGENTA,
  MAGENTA_LIT,
  MINUS_LIT,
  Node,
  PLUS_LIT,
  SOFT,
  Tag,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  ui,
  vis,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'differential-dataflow-2';

// ── the README example graph ──
const IDS = ['A', 'B', 'C', 'D', 'E'] as const;
type Id = (typeof IDS)[number];
const BASE_EDGES: [Id, Id][] = [
  ['A', 'B'],
  ['A', 'C'],
  ['B', 'C'],
  ['C', 'D'],
  ['D', 'A'],
  ['D', 'B'],
];
const DEG0: Record<Id, number> = { A: 2, B: 1, C: 1, D: 2, E: 0 };
const GC = { x: 250, y: 400 };
const GR = 112;
const NR = 38;
const POS: Record<Id, { x: number; y: number }> = Object.fromEntries(
  IDS.map((id, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return [id, { x: GC.x + GR * Math.cos(a), y: GC.y + GR * Math.sin(a) }];
  }),
) as Record<Id, { x: number; y: number }>;
const bendOf = (a: Id, b: Id) => ((a === 'D' && b === 'B') || (a === 'B' && b === 'D') ? 16 : 0);
const mid = (a: Id, b: Id) => {
  const pa = POS[a];
  const pb = POS[b];
  const dx = pb.x - pa.x;
  const dy = pb.y - pa.y;
  const l = Math.hypot(dx, dy);
  const bd = bendOf(a, b);
  return { x: (pa.x + pb.x) / 2 + (-dy / l) * bd * 0.5, y: (pa.y + pb.y) / 2 + (dx / l) * bd * 0.5 };
};

// ── the rail ──
const RAIL_Y = 150;
const RAIL_X0 = 70;
const RAIL_X1 = 1210;
const GATE_X = [260, 520, 780, 1040];
const GATE_W = 176;
const GATE_H = 100;
const GATES: [string, string][] = [
  ['map', 'source'],
  ['count', 'per node'],
  ['map', 'degree'],
  ['count', 'per degree'],
];
const CODE = 'edges.map(|(src, _dst)| src).count().map(|(_src, deg)| deg).count()';

// ── the distribution bars ──
const BAR_X = [945, 1105];
const FLOOR = 500;
const UNIT = 62;
const SPOT = { x: 630, y: 400 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0–1: the rail and its operators
  const rail = tl.channel('rail', 0);
  tl.tween(rail, 1, { at: 0, dur: 1.3, ease: ease.move });
  const opsTag = vis(tl, 'opsTag', voice.on(0, 'dataflow') - 0.05, voice.at(1), 0.5, 0.4);
  const title = vis(tl, 'title', voice.on(0, 'out-degree') - 0.05, voice.at(2), 0.5, 0.5);
  const readme = vis(tl, 'readme', voice.on(0, 'project') - 0.05, voice.at(2), 0.5, 0.5);
  const gateName = [voice.on(1, 'Extract'), voice.on(1, 'count'), voice.on(1, 'per') + 0.3, voice.on(1, 'count#2')].map((at, i) =>
    vis(tl, `gname${i}`, at - 0.05, undefined, 0.45),
  );
  const code = vis(tl, 'code', voice.on(1, 'Extract') + 0.3, voice.at(2), 0.6, 0.5);

  // line 2: load six edges, run once
  const graphIn = tl.channel('graphIn', 0);
  tl.tween(graphIn, 1, { at: voice.at(2) - 0.1, dur: 0.6, ease: ease.enter });
  const edgesIn = tl.channel('edgesIn', 0);
  tl.tween(edgesIn, 1, { at: voice.on(2, 'six') - 0.05, dur: 0.9, ease: ease.linear });
  const load = tl.channel('load', 0);
  tl.tween(load, 1, { at: voice.on(2, 'edges') + 0.2, dur: 3.2, ease: ease.linear });
  const loadLbl = vis(tl, 'loadLbl', voice.on(2, 'Load') - 0.05, voice.on(2, 'distribution') - 0.3, 0.5, 0.4);
  const degIn = tl.channel('degIn', 0);
  tl.tween(degIn, 1, { at: voice.on(2, 'Degrees') - 0.05, dur: 0.9, ease: ease.linear });
  const degOut = vis(tl, 'degOut', voice.on(5, 'ships'), undefined, 0.6);
  const degLbl = vis(tl, 'degLbl', voice.on(2, 'Degrees') - 0.05, voice.at(3), 0.5, 0.4);
  const bar1 = tl.channel('bar1', 0);
  const bar2 = tl.channel('bar2', 0);
  tl.tween(bar1, 2, { at: voice.on(2, 'distribution') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(bar2, 2, { at: voice.on(2, 'distribution') + 0.15, dur: 0.9, ease: ease.move });
  const distLbl = vis(tl, 'distLbl', voice.on(2, 'distribution') - 0.05, undefined, 0.5);
  const distHead = vis(tl, 'distHead', voice.on(2, 'distribution') - 0.05, voice.at(3), 0.5, 0.5);
  tl.tween(distHead, 1, { at: voice.on(9, 'final') - 0.1, dur: 0.5, ease: ease.enter });
  const timesTag = vis(tl, 'timesTag', voice.on(2, 'Load'), voice.at(10), 0.5, 0.5);

  // line 3: one new edge, B → D
  const newEdge = tl.channel('newEdge', 0);
  tl.tween(newEdge, 1, { at: voice.on(3, 'B') - 0.05, dur: 1.0, ease: ease.draw });
  const oneEdge = vis(tl, 'oneEdge', voice.on(3, 'Just') - 0.05, voice.at(4), 0.45, 0.4);

  // line 4: the batch instinct
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(4, 'run') - 0.05, dur: 3.2, ease: ease.linear });
  const ghostOn = vis(tl, 'ghostOn', voice.on(4, 'run') - 0.05, voice.on(5, 'ships'), 0.4, 0.6);
  const edgeFlash = tl.channel('edgeFlash', 0);
  tl.tween(edgeFlash, 1, { at: voice.on(4, 'every') - 0.05, dur: 1.2, ease: ease.linear });
  const countFlash = tl.channel('countFlash', 0);
  tl.tween(countFlash, 1, { at: voice.on(4, 'every#2') - 0.05, dur: 1.2, ease: ease.linear });
  const stamp = vis(tl, 'stamp', voice.on(4, 'every') - 0.05, voice.on(5, 'ships'), 0.4, 0.5);
  const twoRows = vis(tl, 'twoRows', voice.on(4, 'two') - 0.05, voice.on(5, 'ships'), 0.45, 0.5);

  // line 5: the change itself
  const chipIn = tl.channel('chipIn', 0);
  tl.tween(chipIn, 1, { at: voice.on(5, 'change') - 0.05, dur: 1.1, ease: ease.move });
  const beadOn = vis(tl, 'beadOn', voice.on(5, 'enters') - 0.05, undefined, 0.4);
  const bx = tl.channel('bx', RAIL_X0 + 20);
  tl.tween(bx, GATE_X[0], { at: voice.on(6, 'map') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(bx, (GATE_X[0] + GATE_X[1]) / 2 - 20, { at: voice.on(6, 'source') - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(bx, GATE_X[1], { at: voice.on(7, 'count') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(bx, (GATE_X[1] + GATE_X[2]) / 2, { at: voice.on(7, 'two#2') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(bx, GATE_X[2], { at: voice.on(9, 'ride') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(bx, GATE_X[3], { at: voice.on(9, 'count') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(bx, RAIL_X1 - 30, { at: voice.on(9, 'restates'), dur: 0.8, ease: ease.move });
  const fieldLit = [voice.on(5, 'this'), voice.on(5, 'this#2'), voice.on(5, 'plus')].map((at, i) => {
    const ch = tl.channel(`field${i}`, 0);
    tl.tween(ch, 1, { at: at - 0.05, dur: 0.4, ease: ease.enter });
    tl.tween(ch, 0, { at: voice.end(5) + 0.4, dur: 0.5, ease: ease.move });
    return ch;
  });

  // line 6: the map keeps only the source
  const morph1 = tl.channel('morph1', 0);
  tl.tween(morph1, 1, { at: voice.on(6, 'keeps'), dur: 0.9, ease: ease.move });
  const nodeLit = vis(tl, 'nodeLit', voice.on(6, 'node') - 0.05, voice.end(6) + 0.3, 0.4, 0.5);

  // line 7: the count retracts and asserts
  const memIn = vis(tl, 'memIn', voice.on(7, 'Node') - 0.05, voice.at(8) - 0.3, 0.5, 0.4);
  const memFlip = tl.channel('memFlip', 0);
  tl.tween(memFlip, 1, { at: voice.on(7, 'now#2') - 0.05, dur: 0.6, ease: ease.move });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(7, 'two#2') - 0.05, dur: 1.0, ease: ease.move });
  const retract = vis(tl, 'retract', voice.on(7, 'retract') - 0.05, voice.at(8) - 0.3, 0.45, 0.35);
  const assert = vis(tl, 'assert', voice.on(7, 'assert') - 0.05, voice.at(8) - 0.3, 0.45, 0.35);

  // line 8: one in, two out
  const oneIn = vis(tl, 'oneIn', voice.on(8, 'One') - 0.05, voice.at(9), 0.45, 0.4);
  const twoOut = vis(tl, 'twoOut', voice.on(8, 'Two') - 0.05, voice.at(9), 0.45, 0.4);
  const collToo = vis(tl, 'collToo', voice.on(8, 'output') - 0.05, voice.at(9) + 0.2, 0.5, 0.4);
  const outline = vis(tl, 'outline', voice.on(8, 'differences') - 0.1, voice.at(9) + 0.2, 0.5, 0.4);

  // line 9: ride on, restate two rows
  const morph2 = tl.channel('morph2', 0);
  tl.tween(morph2, 1, { at: voice.on(9, 'ride') + 0.25, dur: 0.8, ease: ease.move });
  const toBar1 = tl.channel('toBar1', 0);
  tl.tween(toBar1, 1, { at: voice.on(9, 'one') - 0.5, dur: 0.6, ease: ease.move });
  const toBar2 = tl.channel('toBar2', 0);
  tl.tween(toBar2, 1, { at: voice.on(9, 'one#2') - 0.5, dur: 0.6, ease: ease.move });
  tl.tween(bar1, 1, { at: voice.on(9, 'one') + 0.05, dur: 0.8, ease: ease.move });
  tl.tween(bar2, 3, { at: voice.on(9, 'one#2') + 0.05, dur: 0.8, ease: ease.move });
  const chg1 = vis(tl, 'chg1', voice.on(9, 'one') + 0.05, undefined, 0.5);
  const chg2 = vis(tl, 'chg2', voice.on(9, 'one#2') + 0.05, undefined, 0.5);
  const current = vis(tl, 'current', voice.on(9, 'current') - 0.05, undefined, 0.5);

  // line 10: the others slept
  const sleep = ['A', 'C', 'D', 'E'].map((id) => {
    const ch = tl.channel(`sleep${id}`, 0);
    tl.tween(ch, 1, { at: voice.on(10, id) - 0.05, dur: 0.5, ease: ease.move });
    return ch;
  });
  const asleep = vis(tl, 'asleep', voice.on(10, 'slept') - 0.05, undefined, 0.5);
  const work = vis(tl, 'work', voice.on(10, 'proportional') - 0.1, voice.at(11) + 0.4, 0.5, 0.5);
  const graphNum = vis(tl, 'graphNum', voice.on(10, 'size') - 0.1, voice.at(11) + 0.4, 0.5, 0.5);
  const exGraph = vis(tl, 'exGraph', voice.on(10, 'Nodes'), undefined, 0.5);

  // line 11: differences in, differences out, compose
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: voice.at(11), dur: D - voice.at(11), ease: ease.linear });
  const diffIn = vis(tl, 'diffIn', voice.on(11, 'Differences') - 0.05, undefined, 0.45);
  const diffOut = vis(tl, 'diffOut', voice.on(11, 'differences#2') - 0.05, undefined, 0.45);
  const compose = tl.channel('compose', 0);
  tl.tween(compose, 1, { at: voice.on(11, 'compose') - 0.05, dur: 1.2, ease: ease.move });
  const redo = vis(tl, 'redo', voice.on(11, 'redo') - 0.1, undefined, 0.6);

  return {
    tl,
    life,
    rail,
    opsTag,
    title,
    readme,
    gateName,
    code,
    graphIn,
    edgesIn,
    load,
    loadLbl,
    degIn,
    degOut,
    degLbl,
    bar1,
    bar2,
    distLbl,
    distHead,
    timesTag,
    newEdge,
    oneEdge,
    ghost,
    ghostOn,
    edgeFlash,
    countFlash,
    stamp,
    twoRows,
    chipIn,
    beadOn,
    bx,
    fieldLit,
    morph1,
    nodeLit,
    memIn,
    memFlip,
    split,
    retract,
    assert,
    oneIn,
    twoOut,
    collToo,
    outline,
    morph2,
    toBar1,
    toBar2,
    chg1,
    chg2,
    current,
    sleep,
    asleep,
    work,
    graphNum,
    exGraph,
    flow,
    diffIn,
    diffOut,
    compose,
    redo,
  };
}
const scene = buildScene();

/** a glowing bead riding the rail */
function Bead({ x, y, color, r = 13, opacity = 1 }: { x: number; y: number; color: string; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={clamp01(opacity)}>
      <circle cx={x} cy={y} r={r * 2.4} fill={color} opacity={0.18} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.4} fill="#fff" opacity={0.75} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g(S.life);
  const rail = g(S.rail);
  const compose = g(S.compose);
  const flow = g(S.flow);

  // rail geometry: compose squeezes the first rail left and a second one joins its end
  const sq = (x: number) => lerp(x, RAIL_X0 + (x - RAIL_X0) * 0.7, smooth(compose));
  const railEnd = sq(RAIL_X1);
  const gateX = GATE_X.map(sq);

  // ── the beads in flight ──
  const beadsEls: ReactNode[] = [];
  const gateHeat = [0, 0, 0, 0];
  const heat = (x: number, w = 1) => {
    gateX.forEach((gx, i) => {
      gateHeat[i] = Math.max(gateHeat[i], w * clamp01(1 - Math.abs(x - gx) / 70));
    });
  };
  // lines 0–1: faint sparks show the rail is a pipe
  const idle = clamp01(1 - g(S.graphIn));
  if (idle > 0.01 && rail > 0.5) {
    for (let i = 0; i < 4; i++) {
      const u = (life * 0.09 + i / 4) % 1;
      const x = lerp(RAIL_X0 + 10, RAIL_X1 - 10, u);
      beadsEls.push(<Bead key={`i${i}`} x={x} y={RAIL_Y} r={7} color="#e6edf6" opacity={idle * 0.5 * bump(u) * 1.4} />);
    }
  }
  // line 2: six edges load
  const load = g(S.load);
  if (load > 0 && load < 1) {
    BASE_EDGES.forEach(([a, b], i) => {
      const u = clamp01(load * 1.6 - i * 0.12);
      if (u <= 0 || u >= 1) return;
      const m = mid(a, b);
      let x: number;
      let y: number;
      if (u < 0.25) {
        const v = smooth(u / 0.25);
        x = lerp(m.x, RAIL_X0 + 10, v);
        y = lerp(m.y, RAIL_Y, v);
      } else {
        x = lerp(RAIL_X0 + 10, railEnd - 10, (u - 0.25) / 0.75);
        y = RAIL_Y;
        heat(x);
      }
      beadsEls.push(<Bead key={`l${i}`} x={x} y={y} color={PLUS_LIT} opacity={bump(u) * 1.6} />);
    });
  }
  // line 4: the batch ghost floods the rail again
  const ghost = g(S.ghost);
  const ghostOn = g(S.ghostOn);
  if (ghostOn > 0.01 && ghost > 0) {
    for (let i = 0; i < 7; i++) {
      const u = clamp01(ghost * 1.5 - i * 0.07);
      if (u <= 0 || u >= 1) continue;
      const x = lerp(RAIL_X0 + 10, railEnd - 10, u);
      heat(x, 0.6);
      beadsEls.push(<Bead key={`g${i}`} x={x} y={RAIL_Y} color="#9aa3b2" opacity={ghostOn * bump(u) * 1.5} />);
    }
  }
  // the one difference (later two)
  const beadOn = g(S.beadOn);
  const bx = sq(g(S.bx));
  const split = g(S.split);
  const toBar1 = g(S.toBar1);
  const toBar2 = g(S.toBar2);
  if (beadOn > 0.01) heat(bx);
  // line 11: steady stream in and out
  if (flow > 0) {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const u = (flow * 6 + i / n) % 1;
      const x = lerp(RAIL_X0 + 10, RAIL_X1 - 10, u);
      const second = x > railEnd;
      heat(x, 0.8);
      beadsEls.push(
        <Bead key={`f${i}`} x={x} y={RAIL_Y} color={i % 3 === 1 ? MINUS_LIT : PLUS_LIT} r={11} opacity={clamp01(flow * 8) * bump(u) * 1.4 * (second ? clamp01(compose * 2) : 1)} />,
      );
    }
  }

  // ── rail ──
  const railLen = (RAIL_X1 - RAIL_X0) * rail;
  const dash = (life * 60) % 40;
  const railEl = (
    <g>
      <defs>
        <linearGradient id={`${UID}-tube`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4560" />
          <stop offset="0.45" stopColor="#1d2435" />
          <stop offset="1" stopColor="#0f131d" />
        </linearGradient>
      </defs>
      <rect x={RAIL_X0} y={RAIL_Y - 16} width={railLen} height={32} rx={16} fill={`url(#${UID}-tube)`} />
      <rect x={RAIL_X0} y={RAIL_Y - 14} width={railLen} height={28} rx={14} fill="none" stroke={MAGENTA_LIT} strokeWidth={2} opacity={0.35} />
      <line x1={RAIL_X0 + 10} y1={RAIL_Y} x2={RAIL_X0 + Math.max(10, railLen - 10)} y2={RAIL_Y} stroke={MAGENTA_LIT} strokeWidth={3} strokeDasharray="6 34" strokeDashoffset={-dash} opacity={0.55} />
      {compose > 0.01 && (
        <g opacity={clamp01(compose * 1.5)}>
          <circle cx={railEnd} cy={RAIL_Y} r={10} fill={MAGENTA_LIT} />
          {[0, 1].map((k) => {
            const x = lerp(railEnd + 60, railEnd + 110 + k * 150, smooth(compose));
            return (
              <g key={k}>
                <rect x={x - 55} y={RAIL_Y - 40} width={110} height={80} rx={18} fill="#222a3c" stroke={SOFT} strokeWidth={2.5} opacity={0.9} />
                <circle cx={x - 18} cy={RAIL_Y} r={6} fill={SOFT} />
                <circle cx={x} cy={RAIL_Y} r={6} fill={SOFT} />
                <circle cx={x + 18} cy={RAIL_Y} r={6} fill={SOFT} />
              </g>
            );
          })}
        </g>
      )}
    </g>
  );

  // ── gates ──
  const gateEls = GATES.map(([a, b], i) => {
    const u = stag(rail, i, 4, 2);
    if (u <= 0.01) return null;
    const nm = g(S.gateName[i]);
    const x = gateX[i];
    const h = gateHeat[i];
    const ghostish = ghostOn * clamp01(1 - Math.abs((ghost * 1.5 - 0.3) * 4 - i) / 1.5) * 0.4;
    const rim = mix('#5a6478', MAGENTA_LIT, Math.max(h, nm * 0.35));
    const w = lerp(GATE_W, 140, smooth(compose));
    return (
      <g key={i} opacity={u}>
        <Glow uid={UID} id="gMag" x={x} y={RAIL_Y} r={110} opacity={h * 0.9 + ghostish} />
        <rect x={x - w / 2 + 3} y={RAIL_Y - GATE_H / 2 + 7} width={w} height={GATE_H} rx={20} fill="#000" opacity={0.35} />
        <rect x={x - w / 2} y={RAIL_Y - GATE_H / 2} width={w} height={GATE_H} rx={20} fill="#1f2738" stroke={rim} strokeWidth={3 + 2 * h} />
        <rect x={x - w / 2 + 6} y={RAIL_Y - GATE_H / 2 + 6} width={w - 12} height={GATE_H / 2 - 6} rx={14} fill="#fff" opacity={0.05} />
        <text x={x} fontSize={22} fontFamily={ui} textAnchor="middle" dominantBaseline="middle" opacity={nm}>
          <tspan x={x} y={RAIL_Y - 14} fontSize={32} fontWeight={800} fill={INK}>
            {a}
          </tspan>
          <tspan x={x} y={RAIL_Y + 22} fontSize={23} fontWeight={600} fill={SOFT}>
            {b}
          </tspan>
        </text>
      </g>
    );
  });

  // ── the graph ──
  const graphIn = g(S.graphIn);
  const edgesIn = g(S.edgesIn);
  const newEdge = g(S.newEdge);
  const edgeFlash = g(S.edgeFlash);
  const countFlash = g(S.countFlash);
  const nodeLit = g(S.nodeLit);
  const sleepOf = (id: Id) => {
    const k = ['A', 'C', 'D', 'E'].indexOf(id);
    return k < 0 ? 0 : g(S.sleep[k]);
  };
  const flashOf = (u: number, i: number, n: number) => bump(clamp01(u * (n + 2) - i) / 1.2) * ghostOn;
  const memFlip = g(S.memFlip);
  const degIn = g(S.degIn);
  const degOut = g(S.degOut);
  const graphEl =
    graphIn > 0.01 ? (
      <g opacity={graphIn}>
        {BASE_EDGES.map(([a, b], i) => {
          const p = stag(edgesIn, i, 6, 1.5);
          const fl = flashOf(edgeFlash, i, 7);
          const asl = Math.min(sleepOf(a), 1) * 0.6;
          return (
            <Arrow
              key={i}
              x1={POS[a].x}
              y1={POS[a].y}
              x2={POS[b].x}
              y2={POS[b].y}
              r1={NR}
              r2={NR}
              bend={bendOf(a, b)}
              p={p}
              color={mix(mix('#c5ccd8', '#8a93a3', fl), '#4a5263', asl)}
              width={5}
            />
          );
        })}
        <Arrow x1={POS.B.x} y1={POS.B.y} x2={POS.D.x} y2={POS.D.y} r1={NR} r2={NR} bend={bendOf('B', 'D')} p={newEdge} color={mix(PLUS_LIT, '#8a93a3', flashOf(edgeFlash, 6, 7))} width={7} />
        {IDS.map((id, i) => {
          const p = POS[id];
          const sl = sleepOf(id);
          const touched = id === 'B' ? Math.max(nodeLit, memFlip > 0 ? 1 : 0, g(S.chipIn) > 0.5 ? 1 : 0) : 0;
          const deg = id === 'B' && memFlip >= 0.5 ? 2 : DEG0[id];
          const du = stag(degIn, i, 5, 1.5);
          const cf = id !== 'E' ? flashOf(countFlash, i, 5) : 0;
          // the degree badge, outward from the centre
          const ang = Math.atan2(p.y - GC.y, p.x - GC.x);
          void ang;
          const bxp = p.x + NR * 0.85;
          const byp = p.y - NR * 0.85;
          const keep = id === 'B' ? 1 : 1 - degOut;
          const flip = id === 'B' ? bump(memFlip) : 0;
          return (
            <g key={id}>
              <Node uid={UID} x={p.x} y={p.y} r={NR} text={id} size={36} ring={touched > 0.01 ? MAGENTA_LIT : undefined} ringW={5} asleep={sl} opacity={stag(graphIn, i, 5, 1)} />
              {deg > 0 && du > 0.01 && keep > 0.01 && (
                <g opacity={du * keep * (1 - 0.6 * cf)} transform={`translate(${bxp} ${byp}) scale(${1 + 0.35 * flip})`}>
                  <circle r={18} fill={id === 'B' && memFlip > 0.5 ? MAGENTA : '#2b3446'} stroke={MAGENTA_LIT} strokeWidth={2} />
                  <text y={1} fontSize={22} fontWeight={800} fontFamily={ui} fill="#fff" textAnchor="middle" dominantBaseline="middle">
                    {deg}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </g>
    ) : null;

  // ── distribution bars ──
  const bar1 = g(S.bar1);
  const bar2 = g(S.bar2);
  const chg1 = g(S.chg1);
  const chg2 = g(S.chg2);
  const distLbl = g(S.distLbl);
  const barsEl =
    distLbl > 0.01 ? (
      <g>
        <line x1={BAR_X[0] - 90} y1={FLOOR} x2={BAR_X[1] + 90} y2={FLOOR} stroke={SOFT} strokeWidth={3} opacity={0.6 * distLbl} />
        {[bar1, bar2].map((v, k) => {
          const x = BAR_X[k];
          const h = v * UNIT;
          const cf = flashOf(countFlash, 3 + k, 5);
          const chg = k === 0 ? chg1 : chg2;
          const shimmer = 0.5 + 0.5 * Math.sin(life * 1.5 + k * 2);
          return (
            <g key={k} opacity={distLbl * (1 - 0.6 * cf)}>
              {h > 1 && (
                <>
                  <rect x={x - 55} y={FLOOR - h} width={110} height={h} rx={8} fill={`url(#${UID}-barMag)`} />
                  <rect x={x - 55} y={FLOOR - h} width={110} height={10} rx={5} fill={MAGENTA_LIT} />
                  <rect x={x - 30} y={FLOOR - h + 14} width={9} height={Math.max(0, h - 22)} rx={4} fill="#fff" opacity={0.12 + 0.1 * shimmer} />
                </>
              )}
              <text x={x} fontSize={26} fontFamily={ui} textAnchor="middle" dominantBaseline="middle">
                <tspan x={x} y={FLOOR - h - 30} fontSize={chg > 0.01 ? 36 : 42} fontWeight={800} fill={chg > 0.5 ? (k === 0 ? MINUS_LIT : PLUS_LIT) : INK}>
                  {chg > 0.5 ? (k === 0 ? '2 → 1' : '2 → 3') : Math.round(v)}
                </tspan>
                <tspan x={x} y={FLOOR + 30} fontSize={26} fontWeight={700} fill={SOFT}>
                  {`degree ${k + 1}`}
                </tspan>
              </text>
            </g>
          );
        })}
      </g>
    ) : null;

  // ── the spotlight chips ──
  const chipIn = g(S.chipIn);
  const morph1 = g(S.morph1);
  const morph2 = g(S.morph2);
  const outline = g(S.outline);
  const fl = S.fieldLit.map((c) => g(c)) as [number, number, number];
  const spotEls: ReactNode[] = [];
  const tether = (key: string, x1: number, y1: number, x2: number, y2: number, color: string, op: number) =>
    op > 0.01 ? <path key={key} d={`M${x1},${y1 + 14} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`} fill="none" stroke={color} strokeWidth={2.5} strokeDasharray="4 7" opacity={0.6 * op} /> : null;
  if (chipIn > 0.01) {
    const m = mid('B', 'D');
    if (split < 0.5) {
      const x = lerp(m.x, SPOT.x, chipIn);
      const y = lerp(m.y, SPOT.y, chipIn);
      const sc = lerp(0.35, 1.15, chipIn);
      const data = morph1 < 0.5 ? 'B→D' : 'B';
      const op = clamp01(chipIn * 3) * (1 - smooth((split - 0.3) / 0.2));
      spotEls.push(tether('t1', bx, RAIL_Y, x, y - 32, PLUS_LIT, beadOn * op));
      spotEls.push(<Chip key="one" uid={UID} x={x} y={y} s={sc} data={data} time="t3" diff={1} opacity={op} lit={0.5 * Math.max(...fl) + 0.4 * nodeLit} fieldLit={[Math.max(fl[0], nodeLit), fl[1], Math.max(fl[2], nodeLit)]} />);
      // the dropped half of the edge falls away
      if (morph1 > 0.01 && morph1 < 1) {
        spotEls.push(
          <text key="drop" x={x + (CHIP_FIELDS[0] + 34) * sc} y={y + 2 + morph1 * 90} fontSize={28 * sc} fontWeight={700} fontFamily={mono} fill={CHIP_INK} opacity={1 - morph1} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke' }} stroke="#fff" strokeWidth={6}>
            →D
          </text>,
        );
      }
      if (beadOn > 0.01) beadsEls.push(<Bead key="b1" x={bx} y={RAIL_Y} color={PLUS_LIT} opacity={beadOn * op} />);
    }
    if (split > 0.01) {
      const u = smooth(split);
      const sp = [
        { d: -1, data: morph2 < 0.5 ? '(B,1)' : '1', y: 360, to: toBar1, bar: 0, color: MINUS_LIT },
        { d: 1, data: morph2 < 0.5 ? '(B,2)' : '2', y: 440, to: toBar2, bar: 1, color: PLUS_LIT },
      ];
      sp.forEach((c, k) => {
        const x0 = SPOT.x;
        const y0 = lerp(SPOT.y, c.y, u);
        const tx = BAR_X[c.bar];
        const ty = FLOOR - (c.bar === 0 ? 2 : 2) * UNIT - 60;
        const x = lerp(x0, tx, c.to);
        const y = lerp(y0, ty, c.to);
        const sc = lerp(1.05, 0.35, c.to);
        const op = clamp01(u * 2) * (1 - smooth((c.to - 0.7) / 0.3));
        if (op <= 0.01) return;
        const bxx = bx + (k === 0 ? -14 : 14) * u;
        spotEls.push(tether(`t2${k}`, bxx, RAIL_Y, x, y - 28, c.color, op * (1 - c.to)));
        spotEls.push(<Chip key={`sp${k}`} uid={UID} x={x} y={y} s={sc} data={c.data} time="t3" diff={c.d} opacity={op} outline={outline > 0.5 ? MAGENTA_LIT : undefined} lit={outline * 0.6} />);
        beadsEls.push(<Bead key={`bs${k}`} x={bxx} y={RAIL_Y} color={c.color} opacity={op} />);
      });
    }
  }

  // ── count memory under the count gate ──
  const memIn = g(S.memIn);
  const memEl =
    memIn > 0.01 ? (
      <g opacity={memIn}>
        <rect x={gateX[1] - 100} y={RAIL_Y + 62} width={200} height={50} rx={12} fill="#1f2738" stroke={MAGENTA_LIT} strokeWidth={2} />
        <text x={gateX[1]} y={RAIL_Y + 88} fontSize={28} fontWeight={700} fontFamily={ui} fill={INK} textAnchor="middle" dominantBaseline="middle">
          <tspan>B: degree </tspan>
          <tspan fill={memFlip > 0.5 ? PLUS_LIT : MINUS_LIT} fontWeight={800}>
            {memFlip > 0.5 ? '2' : '1'}
          </tspan>
        </text>
      </g>
    ) : null;

  const stamp = g(S.stamp);
  const twoRows = g(S.twoRows);
  const work = g(S.work);
  const graphNum = g(S.graphNum);

  return (
    <g>
      <CastDefs uid={UID} />
      <Glow uid={UID} id="gPaper" x={640} y={300} r={700} opacity={0.6} />
      {railEl}
      {gateEls}
      {beadsEls}
      <Label x={640} y={238} text="operators" size={28} weight={600} color={SOFT} opacity={g(S.opsTag)} />
      <Label x={640} y={370} text="out-degree distribution" size={60} weight={800} color={INK} opacity={g(S.title)} />
      <Tag x={640} y={428} text="from the project README" opacity={g(S.readme)} />
      <Label x={640} y={238} text={CODE} size={21} weight={500} family={mono} color={SOFT} opacity={g(S.code)} />
      {graphEl}
      <Label x={RAIL_X0 + 10} y={68} text="time t2: load" size={28} weight={700} anchor="start" color={INK} opacity={g(S.loadLbl)} />
      <Label x={130} y={282} text="degrees" size={28} weight={700} color={MAGENTA_LIT} opacity={g(S.degLbl)} />
      <Label x={(BAR_X[0] + BAR_X[1]) / 2} y={236} text="distribution" size={30} weight={700} color={INK} opacity={g(S.distHead) * (1 - g(S.current))} />
      <Label x={(BAR_X[0] + BAR_X[1]) / 2} y={236} text="current ✓" size={32} weight={800} color={PLUS_LIT} opacity={g(S.current)} />
      {barsEl}
      <Tag x={1210} y={66} anchor="end" text="times are an example" opacity={g(S.timesTag)} />
      <Label x={POS.B.x + 60} y={(POS.B.y + POS.D.y) / 2 + 40} text="1 edge" size={34} weight={800} anchor="start" color={PLUS_LIT} opacity={g(S.oneEdge)} />
      {stamp > 0.01 && (
        <g opacity={stamp} transform={`rotate(-4 ${SPOT.x} ${SPOT.y - 10})`}>
          <rect x={SPOT.x - 210} y={SPOT.y - 44} width={420} height={68} rx={12} fill="none" stroke="#9aa3b2" strokeWidth={4} />
          <text x={SPOT.x} y={SPOT.y - 8} fontSize={32} fontWeight={800} fontFamily={ui} fill="#b7bfcc" textAnchor="middle" dominantBaseline="middle">
            batch: re-read everything
          </text>
        </g>
      )}
      {twoRows > 0.01 && (
        <g opacity={twoRows}>
          <Label x={SPOT.x} y={SPOT.y + 66} text="only two rows change" size={30} weight={700} color={INK} />
          {BAR_X.map((x, k) => (
            <ellipse key={k} cx={x} cy={FLOOR - 2 * UNIT - 30} rx={42} ry={30} fill="none" stroke={MAGENTA_LIT} strokeWidth={3} />
          ))}
        </g>
      )}
      {memEl}
      {spotEls}
      <Label x={SPOT.x} y={312} text="retract the old answer" size={28} weight={700} color={MINUS_LIT} opacity={g(S.retract)} />
      <Label x={SPOT.x} y={490} text="assert the new one" size={28} weight={700} color={PLUS_LIT} opacity={g(S.assert)} />
      {g(S.oneIn) > 0.01 && <circle cx={RAIL_X0 + 26} cy={RAIL_Y} r={16} fill="none" stroke={PLUS_LIT} strokeWidth={4} opacity={g(S.oneIn)} />}
      <Label x={RAIL_X0 + 10} y={66} text="1 in" size={44} weight={800} anchor="start" color={INK} opacity={g(S.oneIn)} />
      <Label x={gateX[1] + 110} y={66} text="2 out" size={44} weight={800} anchor="start" color={INK} opacity={g(S.twoOut)} />
      <Label x={SPOT.x} y={312} text="outputs are collections too" size={28} weight={700} color={MAGENTA_LIT} opacity={g(S.collToo)} />
      <Label x={130} y={282} text="asleep" size={28} weight={700} color="#8d97a8" opacity={g(S.asleep)} />
      <Tag x={GC.x} y={566} text="an example graph" opacity={g(S.exGraph)} />
      {work > 0.01 && (
        <text x={SPOT.x - 100} fontSize={26} fontFamily={ui} textAnchor="middle" dominantBaseline="middle" opacity={work}>
          <tspan x={SPOT.x - 100} y={SPOT.y - 10} fontSize={110} fontWeight={800} fill={PLUS_LIT}>
            1
          </tspan>
          <tspan x={SPOT.x - 100} y={SPOT.y + 62} fontSize={26} fontWeight={700} fill={INK}>
            work: 1 edge
          </tspan>
        </text>
      )}
      {graphNum > 0.01 && (
        <text x={SPOT.x + 110} fontSize={26} fontFamily={ui} textAnchor="middle" dominantBaseline="middle" opacity={graphNum}>
          <tspan x={SPOT.x + 110} y={SPOT.y - 10} fontSize={110} fontWeight={800} fill="#9aa3b2">
            7
          </tspan>
          <tspan x={SPOT.x + 110} y={SPOT.y + 62} fontSize={26} fontWeight={700} fill={SOFT}>
            graph: 7 edges
          </tspan>
        </text>
      )}
      <Label x={RAIL_X0 + 10} y={68} text="differences in" size={32} weight={800} anchor="start" color={PLUS_LIT} opacity={g(S.diffIn)} />
      <Label x={RAIL_X1 - 10} y={68} text="differences out" size={32} weight={800} anchor="end" color={PLUS_LIT} opacity={g(S.diffOut)} />
      {g(S.redo) > 0.01 && (
        <text x={SPOT.x} fontSize={38} fontWeight={700} fontFamily={ui} fill={INK} textAnchor="middle" dominantBaseline="middle" opacity={g(S.redo)}>
          <tspan x={SPOT.x} y={SPOT.y - 24}>
            redo only what
          </tspan>
          <tspan x={SPOT.x} y={SPOT.y + 24}>
            a change touches
          </tspan>
        </text>
      )}
    </g>
  );
}

export const vizScene = () => scene;

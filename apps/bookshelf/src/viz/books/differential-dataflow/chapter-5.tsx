// Differential Dataflow, chapter 5: one loop ring — the iterate operator — beside a made-up 12-node graph. Each lap
// carries only the new differences (3, 4, 2, then 0); later one new edge is absorbed in two small laps.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER_LIT,
  Arrow,
  CastDefs,
  FrontierDefs,
  FrontierLine,
  Glow,
  INK,
  Label,
  MAGENTA_LIT,
  MINUS,
  Node,
  PAPER,
  PLUS,
  PLUS_LIT,
  SLATE_LIT,
  SOFT,
  Tag,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
  ui,
  vis,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const UID = 'differential-dataflow-5';

// ── the made-up graph ──
type NodeDef = { id: string; x: number; y: number; lap: number };
const NODES: NodeDef[] = [
  { id: 'root', x: 100, y: 305, lap: 0 },
  { id: 'a', x: 215, y: 190, lap: 1 },
  { id: 'b', x: 215, y: 305, lap: 1 },
  { id: 'c', x: 215, y: 420, lap: 1 },
  { id: 'd', x: 330, y: 150, lap: 2 },
  { id: 'e', x: 330, y: 262, lap: 2 },
  { id: 'f', x: 330, y: 355, lap: 2 },
  { id: 'g', x: 330, y: 455, lap: 2 },
  { id: 'h', x: 445, y: 150, lap: 3 },
  { id: 'i', x: 445, y: 455, lap: 3 },
  { id: 'u', x: 455, y: 292, lap: 5 },
  { id: 'v', x: 560, y: 292, lap: 6 },
];
const N = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<string, NodeDef>;
const EDGES: [string, string][] = [
  ['root', 'a'],
  ['root', 'b'],
  ['root', 'c'],
  ['a', 'd'],
  ['b', 'e'],
  ['b', 'f'],
  ['c', 'g'],
  ['d', 'h'],
  ['g', 'i'],
  ['u', 'v'],
];
const NR = 25;
const LAPS = [3, 4, 2, 0];
const LAPS2 = [1, 1, 0];

// ── the ring ──
const RING = { x: 900, y: 285, r: 140 };
const RING_END = { x: 640, y: 270, r: 118 };
const METER = { x0: 1092, dx: 40, floor: 500, unit: 28 };
const STOPS = [
  { ang: -90, at: 'enters' },
  { ang: 0, at: 'joins' },
  { ang: 90, at: 'found' },
  { ang: 180, at: 'distinct' },
];

// recap tiles
const TILES = [
  { word: 'ledgers', x: 300, y: 165, at: 'Collections' },
  { word: 'operators', x: 980, y: 165, at: 'Operators' },
  { word: 'arrangements', x: 980, y: 400, at: 'Arrangements' },
  { word: 'frontiers', x: 300, y: 400, at: 'Frontiers' },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  // line 0: the graph and the question
  const graphIn = tl.channel('graphIn', 0);
  tl.tween(graphIn, 1, { at: 0, dur: 1.4, ease: ease.linear });
  const question = vis(tl, 'question', voice.on(0, 'reach') - 0.1, voice.at(2), 0.5, 0.5);
  const feeds = vis(tl, 'feeds', voice.on(0, 'feeds') - 0.05, voice.at(1) + 0.4, 0.5, 0.5);
  const madeUp = vis(tl, 'madeUp', voice.on(0, 'Reachability') - 0.1, voice.on(8, 'retrace') - 0.1, 0.5, 0.5);

  // line 0–1: the ring forms and is named
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(0, 'need') - 0.05, dur: 1.4, ease: ease.draw });
  const iterLbl = vis(tl, 'iterLbl', voice.on(1, 'iterate') - 0.05, voice.on(7, 'batch') - 0.2, 0.5, 0.5);
  const stopIn = STOPS.map((st, i) => vis(tl, `stop${i}`, voice.on(1, st.at) - 0.05, voice.at(2) + 0.6, 0.45, 0.5));
  const readme = vis(tl, 'readme', voice.on(1, 'reached') - 0.05, voice.at(2) + 0.6, 0.5, 0.5);

  // laps: one channel per lap sweep (0 → 1 is one turn)
  const lapCh = (name: string, at: number, dur: number) => {
    const ch = tl.channel(name, 0);
    tl.tween(ch, 1, { at, dur, ease: ease.linear });
    return ch;
  };
  const lap = [
    lapCh('lap1', voice.on(2, 'First') - 0.05, 1.8),
    lapCh('lap2', voice.on(3, 'Lap') - 0.05, 1.9),
    lapCh('lap3', voice.on(3, 'shrink') - 0.3, 1.4),
    lapCh('lap4', voice.on(4, 'lap') - 0.1, 1.3),
  ];
  const lit = [voice.on(2, 'three') - 0.05, voice.on(3, 'four') - 0.05, voice.on(3, 'two#2') - 0.05].map((at, i) => vis(tl, `lit${i}`, at, undefined, 0.5));
  const diffsLbl = vis(tl, 'diffsLbl', voice.on(2, 'differences') - 0.05, voice.at(3), 0.5, 0.4);
  const plusOnes = vis(tl, 'plusOnes', voice.on(2, 'plus') - 0.1, voice.at(3), 0.4, 0.4);
  const meter = [voice.on(2, 'three') - 0.05, voice.on(3, 'four') - 0.05, voice.on(3, 'two#2') - 0.05, voice.on(4, 'nothing') - 0.05].map((at, i) => {
    const ch = tl.channel(`bar${i}`, 0);
    tl.tween(ch, 1, { at, dur: 0.7, ease: ease.move });
    return ch;
  });
  const upFrom = vis(tl, 'upFrom', voice.on(3, 'up') - 0.05, voice.on(3, 'Then') - 0.1, 0.4, 0.4);
  const dissip = vis(tl, 'dissip', voice.on(3, 'dissipating') - 0.1, voice.at(5) - 0.2, 0.5, 0.4);
  // what the centre of the ring shows: [at, value, lap label]
  const centre = tl.channel('centre', -1);
  const centreKeys: [number, number][] = [
    [voice.on(2, 'three') - 0.05, 0],
    [voice.on(3, 'four') - 0.05, 1],
    [voice.on(3, 'two#2') - 0.05, 2],
    [voice.on(4, 'nothing') - 0.05, 3],
    [voice.on(6, 'One') - 0.05, 4],
    [voice.on(6, 'next') + 0.4, 5],
    [voice.on(6, 'quiet') - 0.3, 6],
  ];
  for (const [at, v] of centreKeys) tl.set(centre, v, at);
  const centrePop = tl.channel('centrePop', 0);
  centreKeys.forEach(([at], k) => tl.tween(centrePop, k + 1, { at, dur: 0.5, ease: ease.linear }));

  // line 4: fixed point
  const calm = tl.channel('calm', 0);
  tl.tween(calm, 1, { at: voice.on(4, 'fixed') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(calm, 0, { at: voice.on(6, 'drops') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(calm, 1, { at: voice.on(6, 'quiet') - 0.05, dur: 1.0, ease: ease.move });
  const fixedLbl = vis(tl, 'fixedLbl', voice.on(4, 'fixed') - 0.05, voice.at(5) - 0.2, 0.45, 0.4);
  const nothingLbl = vis(tl, 'nothingLbl', voice.on(4, 'nothing#2') - 0.05, voice.at(5) - 0.2, 0.45, 0.4);
  const ranOut = vis(tl, 'ranOut', voice.on(4, 'runs') - 0.05, voice.at(5) - 0.2, 0.45, 0.4);

  // line 5: one new edge, e → u
  tl.tween(cam, { x: 400, y: 290, k: 1.45 }, { at: voice.on(5, 'Long') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.at(6) - 0.2, dur: 1.2, ease: ease.move });
  const newEdge = tl.channel('newEdge', 0);
  tl.tween(newEdge, 1, { at: voice.on(5, 'added') - 0.1, dur: 0.9, ease: ease.draw });
  const newLbl = vis(tl, 'newLbl', voice.on(5, 'added') - 0.1, voice.at(6) + 0.6, 0.45, 0.5);
  const settledTag = vis(tl, 'settledTag', voice.on(5, 'settled') - 0.05, voice.at(6) - 0.2, 0.4, 0.4);
  const unreachTag = vis(tl, 'unreachTag', voice.on(5, 'nobody') - 0.05, voice.at(6) - 0.2, 0.4, 0.4);

  // line 6: the difference drops in; two small laps
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: voice.on(6, 'single') - 0.05, dur: 1.6, ease: ease.move });
  const lapB = [lapCh('lapB1', voice.on(6, 'One') - 0.1, 1.2), lapCh('lapB2', voice.on(6, 'next') - 0.2, 1.1), lapCh('lapB3', voice.on(6, 'Then') - 0.05, 1.2)];
  const litU = vis(tl, 'litU', voice.on(6, 'node') - 0.1, undefined, 0.5);
  const litV = vis(tl, 'litV', voice.on(6, 'more') - 0.1, undefined, 0.5);
  const meterB = [voice.on(6, 'node') - 0.1, voice.on(6, 'more') - 0.1, voice.on(6, 'quiet') - 0.1].map((at, i) => {
    const ch = tl.channel(`barB${i}`, 0);
    tl.tween(ch, 1, { at, dur: 0.6, ease: ease.move });
    return ch;
  });
  const absorbed = vis(tl, 'absorbed', voice.on(6, 'absorbed') - 0.05, voice.at(7), 0.45, 0.4);

  // line 7: batch would re-flood twelve; differential touched two
  const ringFade = tl.channel('ringFade', 0);
  tl.tween(ringFade, 1, { at: voice.on(7, 'batch') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(ringFade, 0, { at: voice.on(8, 'retrace') - 0.1, dur: 0.8, ease: ease.move });
  const flood = tl.channel('flood', 0);
  tl.tween(flood, 1, { at: voice.on(7, 're-flooded') - 0.05, dur: 1.4, ease: ease.linear });
  const twelve = vis(tl, 'twelve', voice.on(7, 'twelve') - 0.05, voice.on(8, 'retrace') - 0.1, 0.45, 0.5);
  const two = vis(tl, 'two', voice.on(7, 'touched') - 0.05, voice.on(8, 'retrace') - 0.1, 0.45, 0.5);
  const crush = vis(tl, 'crush', voice.on(7, 'Small') - 0.05, voice.on(8, 'retrace') - 0.1, 0.5, 0.5);

  // line 8: retrace the machine
  const graphOut = tl.channel('graphOut', 0);
  tl.tween(graphOut, 1, { at: voice.on(8, 'retrace') - 0.1, dur: 0.8, ease: ease.move });
  const centreMove = tl.channel('centreMove', 0);
  tl.tween(centreMove, 1, { at: voice.on(8, 'retrace') - 0.1, dur: 1.2, ease: ease.move });
  const tileIn = TILES.map((t, i) => vis(tl, `tile${i}`, voice.on(8, t.at) - 0.05, undefined, 0.5));
  const loopsWord = vis(tl, 'loopsWord', voice.on(8, 'loops') - 0.05, undefined, 0.5);
  const iconsOut = tl.channel('iconsOut', 0);
  tl.tween(iconsOut, 1, { at: voice.at(9) - 0.1, dur: 0.8, ease: ease.move });

  // line 9: the closing image
  const work = vis(tl, 'work', voice.on(9, 'Work') - 0.05, undefined, 0.6);
  const oneDiff = vis(tl, 'oneDiff', voice.on(9, 'One') - 0.05, undefined, 0.5);
  const ride = tl.channel('ride', 0);
  tl.tween(ride, 1, { at: voice.on(9, 'One') - 0.05, dur: 2.2, ease: ease.move });

  return {
    tl,
    life,
    cam,
    graphIn,
    question,
    feeds,
    madeUp,
    ring,
    iterLbl,
    stopIn,
    readme,
    lap,
    lit,
    diffsLbl,
    plusOnes,
    meter,
    upFrom,
    dissip,
    centre,
    centrePop,
    calm,
    fixedLbl,
    nothingLbl,
    ranOut,
    newEdge,
    newLbl,
    settledTag,
    unreachTag,
    drop,
    lapB,
    litU,
    litV,
    meterB,
    absorbed,
    ringFade,
    flood,
    twelve,
    two,
    crush,
    graphOut,
    centreMove,
    tileIn,
    loopsWord,
    iconsOut,
    work,
    oneDiff,
    ride,
  };
}
const scene = buildScene();

const CENTRE = [
  { v: 3, lbl: 'lap 1' },
  { v: 4, lbl: 'lap 2' },
  { v: 2, lbl: 'lap 3' },
  { v: 0, lbl: 'lap 4' },
  { v: 1, lbl: 'lap 1 · u' },
  { v: 1, lbl: 'lap 2 · v' },
  { v: 0, lbl: 'lap 3' },
];

/** small drawings for the recap tiles */
function TileIcon({ kind, x, y, life }: { kind: number; x: number; y: number; life: number }) {
  if (kind === 0) {
    // the ledger: a cream page with three chip rows
    return (
      <g>
        <rect x={x - 80} y={y - 62} width={160} height={110} rx={10} fill={PAPER} />
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <rect x={x - 62} y={y - 46 + k * 32} width={124} height={24} rx={6} fill="#fff" stroke="#22252b" strokeWidth={2} />
            <rect x={x + 22} y={y - 43 + k * 32} width={37} height={18} rx={4} fill={k === 2 ? MINUS : PLUS} />
          </g>
        ))}
      </g>
    );
  }
  if (kind === 1) {
    // the rail: a tube, three gates and a bead
    const bx = x - 80 + ((life * 50) % 160);
    return (
      <g>
        <rect x={x - 90} y={y - 12} width={180} height={24} rx={12} fill="#2a3244" stroke={MAGENTA_LIT} strokeOpacity={0.5} strokeWidth={2} />
        {[-55, 0, 55].map((dx) => (
          <rect key={dx} x={x + dx - 20} y={y - 32} width={40} height={64} rx={10} fill="#1f2738" stroke={MAGENTA_LIT} strokeWidth={2.5} />
        ))}
        <circle cx={bx} cy={y} r={9} fill={PLUS_LIT} />
      </g>
    );
  }
  if (kind === 2) {
    // the shelf: two sealed bricks
    return (
      <g>
        <line x1={x - 95} y1={y + 40} x2={x + 95} y2={y + 40} stroke={SOFT} strokeWidth={4} />
        <rect x={x - 88} y={y - 44} width={86} height={80} rx={10} fill={`url(#${UID}-slate)`} stroke={SLATE_LIT} strokeWidth={2} />
        <rect x={x + 2} y={y - 44} width={86} height={80} rx={10} fill={`url(#${UID}-slate)`} stroke={SLATE_LIT} strokeWidth={2} />
      </g>
    );
  }
  // the frontier: a wave with settled dots behind and molten ahead
  return (
    <g>
      <line x1={x - 95} y1={y + 36} x2={x + 95} y2={y + 36} stroke={SOFT} strokeWidth={3} />
      {[-70, -40].map((dx) => (
        <circle key={dx} cx={x + dx} cy={y + (dx === -70 ? -6 : 10)} r={11} fill="#3d4a5c" stroke={SLATE_LIT} strokeWidth={2} />
      ))}
      {[45, 75].map((dx) => (
        <g key={dx}>
          <circle cx={x + dx} cy={y + (dx === 45 ? 6 : -10)} r={20} fill={AMBER_LIT} opacity={0.2} />
          <circle cx={x + dx} cy={y + (dx === 45 ? 6 : -10)} r={11} fill="#f0a030" />
        </g>
      ))}
      <FrontierLine uid={UID} x={x + 8} y0={y - 50} y1={y + 46} phase={life * 2.2} amp={4} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g(S.life);
  const ring = g(S.ring);
  const calm = g(S.calm);
  const ringFade = g(S.ringFade);
  const graphOut = g(S.graphOut);
  const cm = smooth(g(S.centreMove));
  const RX = lerp(RING.x, RING_END.x, cm);
  const RY = lerp(RING.y, RING_END.y, cm);
  const RR = lerp(RING.r, RING_END.r, cm);
  const ringOp = 1 - ringFade;

  // ── which nodes are reached ──
  const litLap = (lap: number) => (lap === 0 ? 1 : lap <= 3 ? g(S.lit[lap - 1]) : lap === 5 ? g(S.litU) : g(S.litV));
  const flood = g(S.flood);
  const graphIn = g(S.graphIn);
  const graphOp = 1 - graphOut;
  const graphEl =
    graphOp > 0.01 ? (
      <g opacity={graphOp}>
        {EDGES.map(([a, b], i) => {
          const reached = Math.min(litLap(N[a].lap), litLap(N[b].lap));
          return (
            <Arrow
              key={i}
              x1={N[a].x}
              y1={N[a].y}
              x2={N[b].x}
              y2={N[b].y}
              r1={a === 'root' ? 34 : NR}
              r2={NR}
              p={stag(graphIn, i, EDGES.length, 4)}
              color={mix('#4f586b', '#aeb8c8', reached)}
              width={4}
            />
          );
        })}
        <Arrow x1={N.e.x} y1={N.e.y} x2={N.u.x} y2={N.u.y} r1={NR} r2={NR} p={g(S.newEdge)} color={PLUS_LIT} width={6} />
        {NODES.map((n, i) => {
          const r = litLap(n.lap);
          const fresh = n.lap > 0 ? bump(r) : 0;
          // the batch re-flood: every node flashes in breadth-first order
          const fl = flood > 0 && flood < 1 ? bump(clamp01(flood * 8 - [0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4][i] * 1.4) / 1.6) : 0;
          const twoLit = g(S.two) * (n.id === 'u' || n.id === 'v' ? 1 : 0);
          const ringCol = n.id === 'root' ? MAGENTA_LIT : n.id === 'e' && g(S.settledTag) > 0.5 ? '#ffffff' : n.id === 'u' && g(S.unreachTag) > 0.5 && g(S.litU) < 0.5 ? AMBER_LIT : twoLit > 0.5 ? PLUS_LIT : fresh > 0.05 ? PLUS_LIT : r > 0.5 ? SLATE_LIT : undefined;
          return (
            <g key={n.id} opacity={stag(graphIn, i, NODES.length, 3)}>
              {(fresh > 0.01 || fl > 0.01 || twoLit > 0.01) && (
                <circle cx={n.x} cy={n.y} r={NR * 2} fill={fl > fresh ? '#c5ccd8' : PLUS_LIT} opacity={0.3 * Math.max(fresh, fl, twoLit * (0.6 + 0.4 * Math.sin(life * 4)))} />
              )}
              <Node uid={UID} x={n.x} y={n.y} r={n.id === 'root' ? 34 : NR} text="" ring={ringCol} ringW={4} asleep={(1 - r) * 0.85 * (1 - fl)} />
            </g>
          );
        })}
        {[NODES.filter((n) => n.lap <= 3), NODES.filter((n) => n.lap > 3)].map((group, gi) => (
          <text key={`letters${gi}`} fontSize={24} fontWeight={800} fontFamily={ui} textAnchor="middle" dominantBaseline="middle">
            {group.map((n) => {
              const i = NODES.indexOf(n);
              const fl = flood > 0 && flood < 1 ? bump(clamp01(flood * 8 - [0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4][i] * 1.4) / 1.6) : 0;
              const a = clamp01((1 - litLap(n.lap)) * 0.85 * (1 - fl));
              return (
                <tspan key={n.id} x={n.x} y={n.y + 2} fontSize={n.id === 'root' ? 20 : 24} fill={mix('#22252b', '#9aa3b2', a)} fillOpacity={stag(graphIn, i, NODES.length, 3)}>
                  {n.id}
                </tspan>
              );
            })}
          </text>
        ))}
      </g>
    ) : null;

  // ── the ring ──
  const lapP = [...S.lap.map((c) => g(c)), ...S.lapB.map((c) => g(c))];
  const lapCount = [...LAPS, ...LAPS2];
  const active = lapP.findIndex((p) => p > 0 && p < 1);
  const ringCol = mix(MAGENTA_LIT, SLATE_LIT, calm);
  const ringEls: ReactNode[] = [];
  if (ring > 0.01 && ringOp > 0.01) {
    const circ = 2 * Math.PI * RR;
    const spin = life * 12;
    ringEls.push(
      <g key="ring" opacity={ringOp}>
        <Glow uid={UID} id={calm > 0.5 ? 'gWhite' : 'gMag'} x={RX} y={RY} r={RR * 1.6} opacity={0.35 * ring} />
        <circle cx={RX} cy={RY} r={RR} fill="none" stroke="#000" strokeWidth={30} opacity={0.3} transform={`translate(3 6)`} />
        <circle cx={RX} cy={RY} r={RR} fill="none" stroke="#1f2738" strokeWidth={28} strokeDasharray={`${circ * ring} ${circ}`} transform={`rotate(-90 ${RX} ${RY})`} />
        <circle cx={RX} cy={RY} r={RR} fill="none" stroke={ringCol} strokeWidth={4} opacity={0.9} strokeDasharray={`${circ * ring} ${circ}`} transform={`rotate(-90 ${RX} ${RY})`} />
        <circle cx={RX} cy={RY} r={RR} fill="none" stroke={ringCol} strokeWidth={2} opacity={0.18 + 0.2 * (1 - calm)} strokeDasharray="4 22" transform={`rotate(${spin} ${RX} ${RY})`} />
      </g>,
    );
    // stops around the ring
    STOPS.forEach((st, i) => {
      const v = g(S.stopIn[i]);
      if (v <= 0.01) return;
      const a = (st.ang * Math.PI) / 180;
      ringEls.push(<circle key={`s${i}`} cx={RX + Math.cos(a) * RR} cy={RY + Math.sin(a) * RR} r={13 + 4 * bump(v)} fill={MAGENTA_LIT} opacity={v * ringOp} />);
    });
    // the lap sweep and its differences
    if (active >= 0) {
      const p = lapP[active];
      const head = -90 + 360 * p;
      const arc = (a0: number, a1: number) => {
        const r0 = (a0 * Math.PI) / 180;
        const r1 = (a1 * Math.PI) / 180;
        return `M${RX + Math.cos(r0) * RR},${RY + Math.sin(r0) * RR} A${RR},${RR} 0 0 1 ${RX + Math.cos(r1) * RR},${RY + Math.sin(r1) * RR}`;
      };
      ringEls.push(<path key="comet" d={arc(head - 70, head)} fill="none" stroke={MAGENTA_LIT} strokeWidth={14} strokeLinecap="round" opacity={0.55 * bump(p) * ringOp} />);
      const n = lapCount[active];
      for (let k = 0; k < n; k++) {
        const a = ((head - 6 - k * 24) * Math.PI) / 180;
        ringEls.push(
          <g key={`b${k}`} opacity={clamp01(bump(p) * 2) * ringOp}>
            <circle cx={RX + Math.cos(a) * RR} cy={RY + Math.sin(a) * RR} r={17} fill={PLUS} stroke="#fff" strokeWidth={2.5} />
            <text x={RX + Math.cos(a) * RR} y={RY + Math.sin(a) * RR + 1} fontSize={20} fontWeight={800} fontFamily={ui} fill="#fff" textAnchor="middle" dominantBaseline="middle">
              +1
            </text>
          </g>,
        );
      }
    }
  }

  // ── the centre of the ring ──
  const centre = g(S.centre);
  const pop = g(S.centrePop);
  const cIdx = Math.round(centre);
  const popU = pop - Math.floor(pop);
  const showCentre = cIdx >= 0 && ringOp > 0.01;
  const cv = showCentre ? CENTRE[cIdx] : null;
  const endZero = g(S.loopsWord);

  // ── meters ──
  const zoomedM = clamp01((g(S.cam).k - 1) / 0.2);
  const meterEls: ReactNode[] = [];
  const mOp = ringOp * (1 - graphOut) * (1 - zoomedM);
  if (mOp > 0.01) {
    LAPS.forEach((v, i) => {
      const u = g(S.meter[i]);
      if (u <= 0.01) return;
      const second = g(S.drop) > 0.3 ? 1 : 0;
      const x = METER.x0 + i * METER.dx - (second ? 9 : 0);
      const h = v * METER.unit * u;
      const col = second ? '#6b7487' : PLUS_LIT;
      meterEls.push(
        <g key={`m${i}`} opacity={mOp}>
          <rect x={x - 12} y={METER.floor - Math.max(h, 4)} width={second ? 16 : 26} height={Math.max(h, 4)} rx={4} fill={col} />
          <text x={x} y={METER.floor - h - 16} fontSize={22} fontWeight={800} fontFamily={ui} fill={second ? '#8d97a8' : INK} textAnchor="middle" dominantBaseline="middle" opacity={u}>
            {v}
          </text>
        </g>,
      );
    });
    LAPS2.forEach((v, i) => {
      const u = g(S.meterB[i]);
      if (u <= 0.01) return;
      const x = METER.x0 + i * METER.dx + 11;
      const h = v * METER.unit * u;
      meterEls.push(
        <g key={`mb${i}`} opacity={mOp}>
          <rect x={x - 8} y={METER.floor - Math.max(h, 4)} width={16} height={Math.max(h, 4)} rx={4} fill={PLUS_LIT} />
        </g>,
      );
    });
    if (g(S.meter[0]) > 0.01) {
      meterEls.push(
        <g key="floor" opacity={mOp}>
          <line x1={METER.x0 - 26} y1={METER.floor} x2={METER.x0 + 3 * METER.dx + 26} y2={METER.floor} stroke={SOFT} strokeWidth={2.5} />
          <text fontSize={22} fontWeight={700} fontFamily={ui} fill={SOFT} textAnchor="middle" dominantBaseline="middle">
            {[1, 2, 3, 4].map((k) => (
              <tspan key={k} x={METER.x0 + (k - 1) * METER.dx} y={METER.floor + 22}>
                {k}
              </tspan>
            ))}
          </text>
          <Label x={METER.x0 + 1.5 * METER.dx} y={METER.floor + 54} text="per lap" size={22} weight={600} color={SOFT} />
        </g>,
      );
    }
  }

  // ── the dropped difference (line 6) ──
  const drop = g(S.drop);
  const dropEl =
    drop > 0.01 && drop < 1 ? (
      (() => {
        const sx = (N.e.x + N.u.x) / 2;
        const sy = (N.e.y + N.u.y) / 2;
        const x = lerp(sx, RX, smooth(drop));
        const y = lerp(sy, RY - RR, smooth(drop)) - bump(drop) * 80;
        return (
          <g opacity={clamp01((1 - drop) * 6)}>
            <rect x={x - 62} y={y - 22} width={124} height={44} rx={10} fill="#fff" stroke="#22252b" strokeWidth={2.5} />
            <rect x={x + 10} y={y - 17} width={47} height={34} rx={7} fill={PLUS} />
            <text y={y + 2} fontSize={22} fontWeight={800} fontFamily={ui} textAnchor="middle" dominantBaseline="middle">
              <tspan x={x - 26} fill="#22252b">
                e→u
              </tspan>
              <tspan x={x + 33} fill="#fff">
                +1
              </tspan>
            </text>
          </g>
        );
      })()
    ) : null;

  // ── recap tiles ──
  const iconsOut = g(S.iconsOut);
  const tileEls = TILES.map((t, i) => {
    const v = g(S.tileIn[i]);
    if (v <= 0.01) return null;
    const ex = lerp(t.x, i === 0 || i === 3 ? 330 : 950, smooth(iconsOut));
    const ey = lerp(t.y + 92, i < 2 ? 190 : 360, smooth(iconsOut));
    return (
      <g key={t.word}>
        <g opacity={v * (1 - iconsOut)} transform={`translate(0 ${(1 - v) * 20})`}>
          <TileIcon kind={i} x={t.x} y={t.y} life={life} />
        </g>
        <Label x={ex} y={ey} text={t.word} size={32} weight={800} color={i === 3 ? MAGENTA_LIT : INK} opacity={v} />
      </g>
    );
  });

  // the closing ride: one +1 around the calm ring
  const rideP = g(S.ride);
  const rideEl =
    rideP > 0.01 && rideP < 1 ? (
      (() => {
        const a = ((-90 + 360 * rideP) * Math.PI) / 180;
        const x = RX + Math.cos(a) * RR;
        const y = RY + Math.sin(a) * RR;
        return (
          <g opacity={clamp01(bump(rideP) * 3)}>
            <circle cx={x} cy={y} r={34} fill={PLUS_LIT} opacity={0.2} />
            <circle cx={x} cy={y} r={19} fill={PLUS} stroke="#fff" strokeWidth={2.5} />
            <text x={x} y={y + 1} fontSize={21} fontWeight={800} fontFamily={ui} fill="#fff" textAnchor="middle" dominantBaseline="middle">
              +1
            </text>
          </g>
        );
      })()
    ) : null;

  const camS = g(S.cam);
  const zoomed = clamp01((camS.k - 1) / 0.45);

  return (
    <g>
      <CastDefs uid={UID} />
      <FrontierDefs uid={UID} />
      <Camera {...camS}>
        <Glow uid={UID} id="gPaper" x={640} y={330} r={720} opacity={0.5} />
        {graphEl}
        {ringEls}
        {meterEls}
        {dropEl}
        {showCentre && cv && (
          <text x={RX} fontSize={26} fontFamily={ui} textAnchor="middle" dominantBaseline="middle" opacity={ringOp * (1 - endZero)}>
            <tspan x={RX} y={RY - 12} fontSize={110 * (1 + 0.12 * bump(popU))} fontWeight={800} fill={cv.v === 0 ? SLATE_LIT : PLUS_LIT}>
              {cv.v}
            </tspan>
            <tspan x={RX} y={RY + 62} fontSize={28} fontWeight={700} fill={SOFT} fillOpacity={1 - cm}>
              {cv.lbl}
            </tspan>
          </text>
        )}
        {endZero > 0.01 && (
          <text x={RX} y={RY - 4} fontSize={110} fontWeight={800} fontFamily={ui} fill={SLATE_LIT} textAnchor="middle" dominantBaseline="middle" opacity={endZero}>
            0
          </text>
        )}
        {rideEl}
        <Label x={330} y={58} text="reach from the root?" size={38} weight={800} color={INK} opacity={g(S.question)} />
        {g(S.feeds) > 0.01 && (
          <g opacity={g(S.feeds)}>
            <path d={`M${N.i.x + 60},${N.i.y + 20} C ${700},${560} ${760},${470} ${RING.x - RING.r - 30},${RING.y + 60}`} fill="none" stroke={MAGENTA_LIT} strokeWidth={4} strokeDasharray="10 8" />
            <Label x={680} y={540} text="feeds on its own answer" size={28} weight={700} color={MAGENTA_LIT} />
          </g>
        )}
        <Tag x={330} y={540} text="made-up graph" opacity={g(S.madeUp) * (1 - g(S.feeds)) * (1 - zoomed)} />
        <Label x={RX - RR - 6} y={RY - RR + 6} anchor="end" text="iterate" size={32} weight={800} color={MAGENTA_LIT} opacity={g(S.iterLbl) * ringOp} />
        <Label x={RING.x} y={RING.y - RING.r - 40} text="enter" size={28} weight={700} color={INK} opacity={g(S.stopIn[0])} />
        <text x={RING.x + RING.r + 26} fontSize={28} fontWeight={700} fontFamily={ui} fill={INK} dominantBaseline="middle" opacity={g(S.stopIn[1])}>
          <tspan x={RING.x + RING.r + 26} y={RING.y - 16}>
            semijoin
          </tspan>
          <tspan x={RING.x + RING.r + 26} y={RING.y + 18}>
            edges
          </tspan>
        </text>
        <Label x={RING.x} y={RING.y + RING.r + 40} text="concat" size={28} weight={700} color={INK} opacity={g(S.stopIn[2])} />
        <Label x={RING.x - RING.r - 26} y={RING.y} text="distinct" size={28} weight={700} anchor="end" color={INK} opacity={g(S.stopIn[3])} />
        <Tag x={RING.x} y={RING.y + RING.r + 78} text="the README fragment" opacity={g(S.readme)} />
        <Label x={RING.x} y={RING.y - RING.r - 44} text="the differences, not the set" size={28} weight={700} color={PLUS_LIT} opacity={g(S.diffsLbl)} />
        <Label x={RING.x} y={RING.y + RING.r + 44} text="+1 +1 +1" size={34} weight={800} color={PLUS_LIT} opacity={g(S.plusOnes)} />
        <Label x={RING.x} y={RING.y + RING.r + 44} text="up from 3" size={30} weight={700} color={PLUS_LIT} opacity={g(S.upFrom)} />
        <Label x={METER.x0 + 1.5 * METER.dx} y={METER.floor - 4 * METER.unit - 56} text="dissipating" size={28} weight={700} color={SOFT} opacity={g(S.dissip)} />
        <Label x={RING.x} y={RING.y - RING.r - 44} text="fixed point" size={40} weight={800} color="#dfe6f0" opacity={g(S.fixedLbl)} />
        <Label x={RING.x} y={RING.y + RING.r + 44} text="nothing changed" size={30} weight={700} color={SOFT} opacity={g(S.nothingLbl) * (1 - g(S.ranOut))} />
        <Label x={RING.x} y={RING.y + RING.r + 44} text="it ran out of changes" size={30} weight={700} color={SOFT} opacity={g(S.ranOut)} />
        {/* line 5, seen through the zoomed camera */}
        <Label x={560} y={N.u.y - 50} text="+1  new edge e → u" size={22} weight={800} color={PLUS_LIT} opacity={g(S.newLbl)} />
        <Label x={548} y={N.u.y + 46} text="unreached" size={20} weight={700} color={AMBER_LIT} opacity={g(S.unreachTag) * (1 - g(S.litU))} />
        <Label x={RING.x} y={RING.y - RING.r - 44} text="the fixed point absorbed it" size={28} weight={700} color="#dfe6f0" opacity={g(S.absorbed)} />
        {g(S.twelve) > 0.01 && (
          <text x={800} fontSize={26} fontFamily={ui} textAnchor="middle" dominantBaseline="middle" opacity={g(S.twelve)}>
            <tspan x={800} y={250} fontSize={120} fontWeight={800} fill="#9aa3b2">
              12
            </tspan>
            <tspan x={800} y={340} fontSize={28} fontWeight={700} fill={SOFT}>
              batch: 12 nodes
            </tspan>
          </text>
        )}
        {g(S.two) > 0.01 && (
          <text x={1070} fontSize={26} fontFamily={ui} textAnchor="middle" dominantBaseline="middle" opacity={g(S.two)}>
            <tspan x={1070} y={250} fontSize={120} fontWeight={800} fill={PLUS_LIT}>
              2
            </tspan>
            <tspan x={1070} y={340} fontSize={28} fontWeight={700} fill={INK}>
              differential: 2 nodes
            </tspan>
          </text>
        )}
        <Label x={935} y={430} text="small change, big settled state" size={28} weight={700} color={INK} opacity={g(S.crush)} />
        {tileEls}
        <Label x={RX} y={RY + RR + 44} text="loops" size={32} weight={800} color={PLUS_LIT} opacity={g(S.loopsWord)} />
        <Label x={640} y={498} text="work proportional to the change" size={38} weight={800} color={INK} opacity={g(S.work)} />
        <Label x={640} y={74} text="one difference at a time" size={40} weight={800} color={PLUS_LIT} opacity={g(S.oneDiff)} />
      </Camera>
    </g>
  );
}

export const vizScene = () => scene;

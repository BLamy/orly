// Bootstrapping the Evidence Loop, chapter 1: one huge violet ring, the Replay QA project, becomes the witness that
// every input, journey, run and recording docks onto; then the camera drops to the app's own event log beneath it.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  Builder,
  CastDefs,
  Critic,
  Cross,
  DIM,
  Digest,
  EventLog,
  ExampleTag,
  Glow,
  INK,
  JourneyCard,
  Pin,
  ProjectRing,
  RED,
  RED_LIT,
  SKY,
  SKY_LIT,
  Scout,
  TEAL,
  TEAL_LIT,
  Tape,
  Thread,
  Txt,
  VIOLET,
  VIOLET_LIT,
  VIOLET_PALE,
  WHITE,
  back,
  bump,
  clamp,
  easeOut,
  lerp,
  mixHex,
  quad,
  ramp,
  span,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const v = voice;
const D = v.duration;

// The ring, in world units.
const R = { x: 640, y: 280, r: 166, w: 44 };
const polar = (deg: number, rr = R.r) => ({ x: R.x + Math.cos((deg * Math.PI) / 180) * rr, y: R.y + Math.sin((deg * Math.PI) / 180) * rr });

// Key moments, straight from the recording.
const K = {
  testIn: 0.15,
  testOut: v.on(0, 'test'),
  witness: v.on(0, 'one stable witness'),
  witnessWord: v.on(0, 'witness'),
  name: v.on(0, 'Replay'),
  runs: v.on(0, 'every later run'),
  // 1
  card: v.on(1, 'local'),
  idThread: v.on(1, 'keeps only'),
  bookmark: v.on(1, 'bookmark'),
  db: v.on(1, 'database'),
  catalog: v.on(1, 'copy'),
  l1end: v.end(1),
  // 2
  notYet: v.on(2, 'does not exist'),
  mcp: v.on(2, 'Model Context Protocol'),
  chip1: v.on(2, 'stable target address'),
  chip2: v.on(2, 'testing instructions'),
  chip3: v.on(2, 'design document'),
  l2end: v.end(2),
  // 3
  ghostGo: v.on(3, 'QA') - 0.1,
  rejects: v.on(3, 'rejects'),
  second: v.on(3, 'second project'),
  same: v.on(3, 'same target'),
  split: v.on(3, 'splitting'),
  l3end: v.end(3),
  // 4
  active: v.on(4, 'active'),
  queues: v.on(4, 'queues'),
  journeys: v.on(4, 'journeys'),
  wakes: v.on(4, 'wakes'),
  workers: v.on(4, 'workers'),
  l4end: v.end(4),
  // 5
  toggle: v.at(5),
  off: v.on(5, 'switch it off'),
  starts: v.on(5, 'starts'),
  initial: v.on(5, 'initial exploration'),
  browses: v.on(5, 'browses'),
  records: v.on(5, 'records'),
  guided: v.on(5, 'guided'),
  l5end: v.end(5),
  // 6
  dock: [v.on(6, 'journeys'), v.on(6, 'test runs'), v.on(6, 'explorations'), v.on(6, 'recordings')],
  sameId: v.on(6, 'same project identifier'),
  idWord: v.on(6, 'identifier'),
  l6end: v.end(6),
  // 7
  below: v.on(7, 'different truth'),
  streams: v.on(7, 'Durable Streams'),
  cells: [v.on(7, 'different truth') + 0.5, v.on(7, 'messages'), v.on(7, 'offsets')],
  history: v.on(7, 'event-sourced'),
  l7end: v.end(7),
  // 8
  notDb: v.on(8, 'does not use'),
  database: v.on(8, 'database'),
  ticket: v.on(8, 'ticket'),
  cites: v.on(8, 'cites both layers'),
  behavior: v.on(8, 'recording for behavior'),
  offsets: v.on(8, 'stream offsets'),
  digests: v.on(8, 'digests'),
  state: v.on(8, 'state'),
  l8end: v.end(8),
  // 9
  anchors: v.on(9, 'two anchors'),
  builder: v.on(9, 'builder'),
  critic: v.on(9, 'critic'),
  returns: v.on(9, 'returns'),
  instead: v.on(9, 'instead'),
  inventing: v.on(9, 'inventing'),
  l9end: v.end(9),
};

// The four things that dock on the rim, at the diagonals.
const DOCKS = [
  { name: 'journeys', path: '/journeys', deg: 225, at: { x: 380, y: 112 }, color: AMBER_LIT },
  { name: 'test runs', path: '/test-runs', deg: 135, at: { x: 380, y: 448 }, color: WHITE },
  { name: 'explorations', path: '/explorations', deg: 315, at: { x: 900, y: 112 }, color: TEAL_LIT },
  { name: 'recordings', path: '/recording-events', deg: 45, at: { x: 900, y: 448 }, color: TEAL },
];

// The three inputs to the create-project call.
const INPUTS = [
  { name: 'target_url', gloss: "the app's address", y: 236, at: K.chip1 },
  { name: 'instructions', gloss: 'what to explore', y: 330, at: K.chip2 },
  { name: 'design_document', gloss: 'expected features', y: 424, at: K.chip3 },
];
const AGENT = { x: 1110, y: 104 };

// The app the scout explores (line 5): six screens.
const APP = { x: 880, y: 196, w: 320, h: 220 };
const TILES = Array.from({ length: 6 }, (_, i) => ({
  x: APP.x + 18 + (i % 3) * 98,
  y: APP.y + 46 + Math.floor(i / 3) * 82,
  w: 86,
  h: 70,
}));
const tileCentre = (i: number) => ({ x: TILES[i].x + TILES[i].w / 2, y: TILES[i].y + TILES[i].h / 2 });
const SCOUT_ORDER = [0, 1, 4, 2, 5, 3];

// The event log beneath (lines 7-9).
const LOG = { x: 190, y: 560, cw: 270, h: 76 };
const LOG_CELLS: { top: string; label: string }[] = [
  { top: '128', label: 'message.appended' },
  { top: '129', label: 'agent.invoked' },
  { top: '130', label: 'agent.replied' },
];
const DIGEST = { x: LOG.x + 3 * (LOG.cw + 8) + 40, y: LOG.y + LOG.h / 2 };
const TICKET = { x: 1140, y: 300 };
const NOTDB_X = LOG.x + 2 * (LOG.cw + 8) + 1;

// Camera: home, then down to show the log under the ring.
const CAM_DROP: CameraState = { x: 640, y: 440, k: 0.82 };
const CAM_END: CameraState = { x: 640, y: 425, k: 0.8 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, CAM_DROP, { at: K.below - 0.1, dur: 1.5, ease: ease.move });
  tl.tween(cam, CAM_END, { at: v.at(9), dur: 1.2, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function ConfigCard({ t }: { t: number }) {
  const inU = ramp(t, K.card, 0.6, easeOut);
  const out = ramp(t, K.notYet - 0.2, 0.7, ease.move);
  const side = ramp(t, K.l1end + 0.2, 0.5);
  const op = inU * (1 - clamp(out * 1.4 - 0.4));
  if (op <= 0.01) return null;
  const x = lerp(-420, 56, inU) + out * 380;
  const y = 70;
  const thread = ramp(t, K.idThread, 1.0, ease.draw);
  const bm = ramp(t, K.bookmark, 0.5, back);
  const db = ramp(t, K.db - 0.05, 0.5, easeOut);
  const cat = ramp(t, K.catalog - 0.05, 0.5, easeOut);
  return (
    <g opacity={op}>
      {/* bookmark thread to the ring */}
      <Thread a={{ x: x + 400, y: y + 104 }} b={polar(200, R.r + R.w / 2)} bend={-30} u={thread} color={VIOLET_LIT} width={3} pulse={thread >= 1 ? ((t - K.idThread) * 0.6) % 1 : -1} />
      <rect x={x} y={y} width={400} height={136} rx={14} fill="#111827" stroke="#94a3b8" strokeWidth={2} />
      <path d={`M ${x + 360} ${y} L ${x + 400} ${y + 40} L ${x + 360} ${y + 40} Z`} fill="#334155" />
      <Txt x={x + 22} y={y + 38} size={22} mono anchor="start" color={DIM} weight={500}>
        .replay/config.json
      </Txt>
      <Txt x={x + 22} y={y + 78} size={22} mono anchor="start" color={VIOLET_PALE}>
        "qa-project-id":
      </Txt>
      <Txt x={x + 44} y={y + 110} size={22} mono anchor="start" color={VIOLET_PALE}>
        "proj-slack-clone-…"
      </Txt>
      {/* the bookmark ribbon */}
      {bm > 0.01 && (
        <g transform={`translate(${x + 318} ${y - 4}) scale(${bm})`}>
          <path d="M 0 0 L 30 0 L 30 54 L 15 42 L 0 54 Z" fill={VIOLET} stroke={VIOLET_LIT} strokeWidth={2} />
        </g>
      )}
      <Txt x={x + 200} y={y + 180} size={30} color={INK} weight={700} opacity={bm * (1 - side)}>
        a bookmark
      </Txt>
      {/* not a database */}
      <g opacity={db * (1 - side)} transform={`translate(${x + 90} ${300 + (1 - db) * 20})`}>
        <ellipse cx={0} cy={-34} rx={46} ry={14} fill="#1e293b" stroke="#94a3b8" strokeWidth={2.4} />
        <path d="M -46 -34 L -46 34 A 46 14 0 0 0 46 34 L 46 -34" fill="#1e293b" stroke="#94a3b8" strokeWidth={2.4} />
        <path d="M -46 0 A 46 14 0 0 0 46 0" fill="none" stroke="#94a3b8" strokeWidth={2} opacity={0.6} />
        <Txt x={0} y={86} size={24} color={DIM} weight={600}>
          database
        </Txt>
      </g>
      <Cross x={x + 90} y={300} s={42} u={ramp(t, K.db + 0.25, 0.4)} opacity={1 - side} />
      {/* not a copy of the test catalog */}
      <g opacity={cat * (1 - side)} transform={`translate(${x + 300} ${300 + (1 - cat) * 20})`}>
        {[2, 1, 0].map((k) => (
          <rect key={k} x={-56 + k * 8} y={-40 + k * 10} width={96} height={60} rx={8} fill="#2e1d04" stroke={AMBER} strokeWidth={2} opacity={0.6 + 0.2 * (2 - k)} />
        ))}
        <Txt x={0} y={86} size={24} color={DIM} weight={600}>
          test catalog
        </Txt>
      </g>
      <Cross x={x + 300} y={300} s={42} u={ramp(t, K.catalog + 0.3, 0.4)} opacity={1 - side} />
    </g>
  );
}

function Inputs({ t }: { t: number }) {
  const agentU = ramp(t, K.notYet + 0.3, 0.6, easeOut);
  const agentName = ramp(t, K.mcp - 0.1, 0.4);
  const absorb = ramp(t, K.l2end + 0.45, 0.6, ease.move);
  const agentOut = ramp(t, K.l2end + 0.3, 0.5);
  const nodes: ReactNode[] = [];
  INPUTS.forEach((inp, i) => {
    const u = ramp(t, inp.at - 0.05, 0.6, easeOut);
    if (u <= 0.01) return;
    // slide in from the right edge to the stack beside the ring
    const p = { x: lerp(1460, 1030, u), y: inp.y };
    // then they sink into the ring; target_url turns into a small tag on the rim (TargetTag)
    let x = p.x;
    let y = p.y;
    let sc = lerp(0.85, 1, u);
    const dest = i === 0 ? TAG : { x: R.x, y: R.y };
    x = lerp(x, dest.x, absorb);
    y = lerp(y, dest.y, absorb);
    sc = lerp(sc, i === 0 ? 0.6 : 0.2, absorb);
    const op = 1 - clamp(absorb * 1.6 - 0.4);
    const lit = ramp(t, inp.at + 0.6, 0.4) * (1 - ramp(t, inp.at + 1.0, 0.8));
    nodes.push(
      <g key={inp.name} opacity={op} transform={`translate(${x} ${y}) scale(${sc})`}>
        {lit > 0.01 && <rect x={-176} y={-46} width={352} height={92} rx={22} fill={VIOLET} opacity={0.25 * lit} />}
        <rect x={-166} y={-38} width={332} height={76} rx={16} fill="#150d2e" stroke={VIOLET_LIT} strokeWidth={2.4} />
        <Txt x={-146} y={-6} size={25} mono anchor="start" color={VIOLET_PALE} weight={700} halo={false}>
          {inp.name}
        </Txt>
        <Txt x={-146} y={24} size={21} anchor="start" color={DIM} weight={500} halo={false} opacity={clamp(u * 5 - 4) * (1 - clamp(absorb * 3))}>
          {inp.gloss}
        </Txt>
      </g>,
    );
  });
  // a short connector from each card in the stack to the ring while they wait
  const wire = (i: number) => ramp(t, INPUTS[i].at + 0.7, 0.4) * (1 - absorb);
  return (
    <g>
      {INPUTS.map((inp, i) => (
        <Thread key={inp.name} a={{ x: 854, y: inp.y }} b={polar(lerp(-25, 25, i / 2), R.r + R.w / 2)} u={wire(i)} color={VIOLET_LIT} width={2.4} dashed />
      ))}
      {/* the agent that makes the call */}
      {agentU * (1 - agentOut) > 0.01 && (
        <g opacity={agentU * (1 - agentOut)}>
          <Glow x={AGENT.x} y={AGENT.y} r={70} color={VIOLET_LIT} opacity={0.6} />
          <rect x={AGENT.x - 26} y={AGENT.y - 26} width={52} height={52} rx={14} fill="#1e1b4b" stroke={VIOLET_LIT} strokeWidth={2.6} />
          <circle cx={AGENT.x - 9} cy={AGENT.y - 4} r={5} fill={VIOLET_PALE} />
          <circle cx={AGENT.x + 9} cy={AGENT.y - 4} r={5} fill={VIOLET_PALE} />
          <rect x={AGENT.x - 10} y={AGENT.y + 9} width={20} height={4} rx={2} fill={VIOLET_PALE} />
          <Txt x={AGENT.x - 46} y={AGENT.y + 10} size={26} anchor="end" color={INK} weight={700} opacity={agentName}>
            an agent, over MCP
          </Txt>
        </g>
      )}
      {nodes}
    </g>
  );
}

const TAG = { x: 940, y: R.y };
function TargetTag({ t }: { t: number }) {
  const inU = ramp(t, K.l2end + 0.75, 0.4);
  const sink = ramp(t, K.l3end + 0.3, 0.7, ease.move);
  const op = inU * (1 - clamp(sink * 1.5 - 0.5));
  if (op <= 0.01) return null;
  const x = lerp(TAG.x, R.x + R.r, sink);
  const same = bump(ramp(t, K.same - 0.1, 1.2));
  return (
    <g opacity={op}>
      <line x1={R.x + R.r + R.w / 2} y1={TAG.y} x2={x - 95} y2={TAG.y} stroke={VIOLET_LIT} strokeWidth={3} />
      {same > 0.01 && <rect x={x - 105} y={TAG.y - 33} width={210} height={66} rx={33} fill={VIOLET} opacity={0.35 * same} />}
      <rect x={x - 95} y={TAG.y - 23} width={190} height={46} rx={23} fill="#150d2e" stroke={VIOLET_LIT} strokeWidth={2.4} />
      <Txt x={x} y={TAG.y + 8} size={24} mono color={VIOLET_PALE} weight={700} halo={false}>
        target_url
      </Txt>
    </g>
  );
}

function SecondRing({ t }: { t: number }) {
  const go = ramp(t, K.ghostGo, K.rejects - K.ghostGo, ease.enter);
  const bounce = ramp(t, K.rejects, 0.9, easeOut);
  const out = ramp(t, K.l3end + 0.3, 0.5);
  if (go <= 0.01 || out >= 0.99) return null;
  const touch = { x: 1100, y: 330 };
  const start = { x: 1420, y: 640 };
  const rest = { x: 1110, y: 455 };
  const x = bounce > 0 ? lerp(touch.x, rest.x, bounce) : lerp(start.x, touch.x, go);
  const y = bounce > 0 ? lerp(touch.y, rest.y, bounce) : lerp(start.y, touch.y, go);
  const flash = bump(ramp(t, K.rejects - 0.05, 0.7));
  const label = ramp(t, K.second, 0.4);
  const split = ramp(t, K.split, 0.5, easeOut);
  return (
    <g opacity={1 - out}>
      {/* the red bar where the second project is refused */}
      <rect x={1012} y={226} width={12} height={110} rx={6} fill={RED} opacity={Math.max(flash, 0.9 * ramp(t, K.rejects, 0.2)) * (1 - ramp(t, K.rejects + 1.6, 0.6))} />
      <Txt x={1018} y={212} size={26} color={RED_LIT} weight={700} opacity={ramp(t, K.rejects, 0.3) * (1 - ramp(t, K.rejects + 1.6, 0.6))}>
        refused
      </Txt>
      <ProjectRing cx={x} cy={y} r={86} w={22} turn={-t * 8} lit={0.2} ghost />
      {/* it aims at the same target */}
      <line x1={x - 60} y1={y - 64} x2={TAG.x + 40} y2={TAG.y + 26} stroke="#94a3b8" strokeWidth={2.4} strokeDasharray="6 7" opacity={ramp(t, K.same - 0.1, 0.4) * (1 - ramp(t, K.split, 0.4))} />
      <Txt x={x + 10} y={y - 116} size={28} color={INK} weight={700} opacity={label}>
        a second project
      </Txt>
      {/* an empty second catalog inside it */}
      <g opacity={split}>
        {[0, 1, 2].map((k) => (
          <rect key={k} x={x - 40} y={y - 32 + k * 22} width={80} height={16} rx={4} fill="none" stroke={AMBER} strokeWidth={1.8} strokeDasharray="5 4" />
        ))}
        <Txt x={x} y={y + 128} size={26} color={DIM} weight={600}>
          a second catalog
        </Txt>
      </g>
      <Cross x={x} y={y} s={70} u={ramp(t, K.split + 0.35, 0.5)} width={9} />
    </g>
  );
}

function QueueAndWorkers({ t }: { t: number }) {
  const out = ramp(t, K.l4end + 0.3, 0.5);
  if (t < K.queues - 0.1 || out >= 0.99) return null;
  const q = ramp(t, K.queues - 0.05, 1.2, ease.linear);
  const w = ramp(t, K.wakes - 0.05, 1.3, ease.linear);
  const go = ramp(t, K.workers + 0.2, 1.1, ease.move);
  const cards: ReactNode[] = [];
  for (let i = 0; i < 4; i++) {
    const u = easeOut(stag(q, i, 4, 1));
    if (u <= 0.01) continue;
    // the queue moves up one place as the first card leaves
    const slot = i === 0 ? 0 : i - go;
    let x = 310;
    let y = 210 + slot * 70;
    let sc = 1;
    if (i === 0 && go > 0) {
      // over the top of the ring, along its band, to the first worker
      const a = lerp(200, 340, go);
      const p = polar(a, R.r + 64);
      x = lerp(310, p.x, clamp(go * 4));
      y = lerp(210, p.y, clamp(go * 4));
      if (go > 0.8) {
        const k = (go - 0.8) / 0.2;
        x = lerp(p.x, 960, k);
        y = lerp(p.y, 214, k);
      }
      sc = lerp(1, 0.7, go);
    }
    cards.push(<JourneyCard key={i} x={x - (1 - u) * 80} y={y} w={150} h={54} opacity={u} scale={sc} />);
  }
  return (
    <g opacity={1 - out}>
      <Txt x={310} y={156} size={28} color={AMBER_LIT} weight={700} opacity={ramp(t, K.journeys, 0.4)}>
        journeys
      </Txt>
      <Txt x={1000} y={156} size={28} color={INK} weight={700} opacity={ramp(t, K.workers, 0.4)}>
        workers
      </Txt>
      {[0, 1, 2, 3].map((i) => {
        const on = stag(w, i, 4, 1);
        const y = 214 + i * 70;
        return (
          <g key={i} opacity={clamp(w * 4)}>
            <Glow x={1000} y={y} r={46} color={WHITE} opacity={on * 0.8} />
            <circle cx={1000} cy={y} r={18} fill={mixHex('#1e293b', '#e2e8f0', on)} stroke="#94a3b8" strokeWidth={2} />
            <path d={`M ${993} ${y - 7} L ${1009} ${y} L ${993} ${y + 7} Z`} fill={mixHex('#475569', '#0f172a', on)} />
          </g>
        );
      })}
      {cards}
    </g>
  );
}

function Exploration({ t }: { t: number }) {
  const toggleU = ramp(t, K.toggle - 0.1, 0.5, easeOut) * (1 - ramp(t, K.l5end + 0.2, 0.5));
  // false while "switch it off" is heard, then back to true
  const off = ramp(t, K.off, 0.3) * (1 - ramp(t, K.starts - 0.1, 0.3));
  const appU = ramp(t, K.initial, 0.7) * (1 - ramp(t, K.dock[0] - 0.6, 0.6));
  const browse = ramp(t, K.browses - 0.2, K.l5end - K.browses + 0.2, ease.linear);
  const leave = ramp(t, K.initial - 0.2, 1.0, ease.move);
  const toChip = ramp(t, K.dock[2] - 0.2, 0.8, ease.move);
  const tapeToChip = ramp(t, K.dock[3] - 0.2, 0.8, ease.move);
  const nodes: ReactNode[] = [];
  // the toggle
  if (toggleU > 0.01) {
    const on = 1 - off;
    const tx = 300;
    const ty = 290;
    nodes.push(
      <g key="toggle" opacity={toggleU}>
        <Txt x={tx} y={ty - 50} size={24} mono color={VIOLET_PALE} weight={700}>
          start_exploration
        </Txt>
        <rect x={tx - 48} y={ty - 24} width={96} height={48} rx={24} fill={mixHex('#334155', VIOLET, on)} stroke={VIOLET_LIT} strokeWidth={2} />
        <circle cx={tx + lerp(-24, 24, on)} cy={ty} r={18} fill={WHITE} />
        <Txt x={tx} y={ty + 64} size={28} mono color={on > 0.5 ? INK : DIM} weight={700}>
          {on > 0.5 ? 'true' : 'false'}
        </Txt>
        <Txt x={tx} y={ty + 98} size={22} color={DIM} weight={500} opacity={ramp(t, K.starts, 0.4)}>
          the default
        </Txt>
      </g>,
    );
  }
  // the app being explored
  if (appU > 0.01) {
    nodes.push(
      <g key="app" opacity={appU}>
        <rect x={APP.x} y={APP.y} width={APP.w} height={APP.h} rx={14} fill="#0f172a" stroke="#94a3b8" strokeWidth={2.2} />
        <line x1={APP.x} y1={APP.y + 32} x2={APP.x + APP.w} y2={APP.y + 32} stroke="#475569" strokeWidth={2} />
        {[0, 1, 2].map((k) => (
          <circle key={k} cx={APP.x + 18 + k * 16} cy={APP.y + 16} r={5} fill="#475569" />
        ))}
        {TILES.map((tile, i) => {
          const order = SCOUT_ORDER.indexOf(i);
          const lit = clamp(browse * 6 - order);
          return <rect key={i} x={tile.x} y={tile.y} width={tile.w} height={tile.h} rx={8} fill={mixHex('#1e293b', '#115e59', lit)} stroke={lit > 0.5 ? TEAL_LIT : '#334155'} strokeWidth={1.8} />;
        })}
        <Txt x={APP.x + APP.w / 2} y={APP.y - 16} size={26} color={INK} weight={700} opacity={ramp(t, v.on(5, 'app') - 0.1, 0.4)}>
          the app
        </Txt>
      </g>,
    );
  }
  // the scout: sits grey on the ring while the toggle is off, then leaves and browses
  const scoutVisible = ramp(t, K.off, 0.3) * (1 - ramp(t, K.dock[2] + 0.5, 0.3));
  if (scoutVisible > 0.01) {
    const home = polar(180, R.r);
    let p = home;
    if (leave > 0) {
      const first = tileCentre(SCOUT_ORDER[0]);
      p = quad(home, { x: 640, y: 40 }, first, leave);
    }
    if (browse > 0) {
      const f = browse * 5;
      const k = Math.min(4, Math.floor(f));
      const u = easeOut(f - k);
      const a = tileCentre(SCOUT_ORDER[k]);
      const b = tileCentre(SCOUT_ORDER[Math.min(5, k + 1)]);
      p = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - bump(u) * 20 };
    }
    // into the "explorations" chip
    const chip = DOCKS[2].at;
    const pc = { x: lerp(p.x, chip.x - 70, toChip), y: lerp(p.y, chip.y, toChip) };
    nodes.push(<Scout key="scout" x={pc.x} y={pc.y} r={lerp(13, 11, toChip)} grey={off * (1 - leave)} opacity={1 - ramp(t, K.dock[2] + 0.5, 0.3)} />);
    nodes.push(
      <Txt key="scout-l" x={pc.x} y={pc.y - 28} size={26} color={TEAL_LIT} weight={700} opacity={ramp(t, K.initial + 0.4, 0.4) * (1 - toChip)}>
        exploration
      </Txt>,
    );
  }
  // the tape it lays
  const tapeLen = ramp(t, K.records - 0.1, K.l5end - K.records + 0.4, ease.linear);
  if (tapeLen > 0.01 && tapeToChip < 0.99) {
    const chip = DOCKS[3].at;
    const x = lerp(APP.x, chip.x - 90, tapeToChip);
    const y = lerp(APP.y + APP.h + 24, chip.y - 14, tapeToChip);
    const w = lerp(APP.w, 40, tapeToChip);
    nodes.push(
      <g key="tape" opacity={1 - clamp(tapeToChip * 1.5 - 0.5)}>
        <Tape x={x} y={y} w={w} h={lerp(44, 28, tapeToChip)} len={tapeLen} offset={-t * 20} />
        <Txt x={APP.x + APP.w / 2} y={APP.y + APP.h + 102} size={26} color={TEAL_LIT} weight={700} opacity={ramp(t, K.records, 0.4) * (1 - tapeToChip)}>
          a recording
        </Txt>
      </g>,
    );
  }
  // guidance from the ring to the scout
  const guide = ramp(t, K.guided, 0.6) * (1 - ramp(t, K.l5end + 0.1, 0.4));
  if (guide > 0.01) {
    nodes.push(<Thread key="guide" a={polar(-20, R.r + R.w / 2)} b={{ x: APP.x - 6, y: APP.y + 60 }} bend={-20} u={guide} color={VIOLET_LIT} width={2.4} dashed opacity={0.9} pulse={(t * 0.8) % 1} />);
  }
  return <g>{nodes}</g>;
}

function Docks({ t, compact }: { t: number; compact: number }) {
  const nodes: ReactNode[] = [];
  const glowId = bump(ramp(t, K.sameId, 1.4));
  DOCKS.forEach((d, i) => {
    const at = K.dock[i];
    const u = ramp(t, at - 0.1, 0.7, ease.move);
    if (u <= 0.01) return;
    const rim = polar(d.deg, R.r + R.w / 2 + 4);
    const fromEdge = { x: d.at.x < 640 ? -200 : 1480, y: d.at.y };
    const fromX = i === 2 || i === 3 ? d.at.x : fromEdge.x; // explorations and recordings grow out of the scout and tape
    const x = lerp(fromX, d.at.x, u);
    const y = d.at.y;
    const w = lerp(216, 70, compact);
    const near = { x: d.at.x < 640 ? x + w / 2 : x - w / 2, y };
    const labelOp = 1 - compact;
    const addr = ramp(t, at + 0.25, 0.4) * (1 - ramp(t, K.l6end + 0.3, 0.4));
    nodes.push(
      <g key={d.name}>
        <Thread a={rim} b={near} u={ramp(t, at + 0.2, 0.5, ease.draw)} color={VIOLET_LIT} width={3} pulse={glowId > 0.05 ? ramp(t, K.sameId, 1.2) : -1} />
        <g opacity={i >= 2 ? clamp(u * 1.4) : 1}>
          <Glow x={x} y={y} r={90} color={VIOLET} opacity={glowId} />
          <rect x={x - w / 2} y={y - 28} width={w} height={56} rx={28} fill="#12101f" stroke={d.color} strokeWidth={2.6} />
          <DockIcon kind={i} x={x - w / 2 + 34} y={y} />
          <Txt x={x - w / 2 + 62} y={y + 9} size={26} anchor="start" color={INK} weight={700} halo={false} opacity={labelOp}>
            {d.name}
          </Txt>
          <Txt x={x} y={y + 58} size={21} mono color={DIM} weight={500} opacity={addr * labelOp}>
            {d.path}
          </Txt>
        </g>
      </g>,
    );
  });
  return <g>{nodes}</g>;
}

function DockIcon({ kind, x, y }: { kind: number; x: number; y: number }) {
  if (kind === 0)
    return (
      <g>
        <rect x={x - 16} y={y - 12} width={32} height={24} rx={5} fill="#5a3a08" stroke={AMBER_LIT} strokeWidth={2} />
        <rect x={x - 10} y={y - 6} width={16} height={4} rx={2} fill={AMBER_LIT} />
      </g>
    );
  if (kind === 1) return <path d={`M ${x - 9} ${y - 13} L ${x + 13} ${y} L ${x - 9} ${y + 13} Z`} fill={WHITE} />;
  if (kind === 2) return <Scout x={x} y={y} r={9} />;
  return <Tape x={x - 18} y={y - 13} w={36} h={26} />;
}

function Log({ t }: { t: number }) {
  const inU = ramp(t, K.below + 0.3, 0.8, easeOut);
  if (inU <= 0.01) return null;
  const cells = LOG_CELLS.map((c, i) => ({ ...c, u: ramp(t, K.cells[i] - 0.05, 0.6), lit: bump(ramp(t, K.cells[i], 1.0)) + ramp(t, K.offsets - 0.1, 0.4) * (1 - ramp(t, K.l8end, 0.5)) }));
  const digest = ramp(t, K.digests - 0.1, 0.5, back);
  const shimmer = (t * 0.25) % 1;
  return (
    <g opacity={inU} transform={`translate(${(1 - inU) * -80} 0)`}>
      <Txt x={LOG.x} y={LOG.y - 56} size={30} anchor="start" color={INK} weight={700}>
        the Slack app's log
      </Txt>
      <Txt x={LOG.x} y={LOG.y + LOG.h + 46} size={28} anchor="start" color={SKY_LIT} weight={700} opacity={ramp(t, K.streams, 0.4)}>
        a Durable Stream
      </Txt>
      {/* the rail the cells sit on */}
      <line x1={LOG.x - 20} y1={LOG.y + LOG.h + 12} x2={LOG.x + 3 * (LOG.cw + 8) + 120} y2={LOG.y + LOG.h + 12} stroke={SKY} strokeWidth={2} opacity={0.4} />
      <circle cx={lerp(LOG.x - 20, LOG.x + 3 * (LOG.cw + 8) + 120, shimmer)} cy={LOG.y + LOG.h + 12} r={4} fill={SKY_LIT} opacity={0.8} />
      <EventLog x={LOG.x} y={LOG.y} cw={LOG.cw} h={LOG.h} cells={cells} topSize={26} labelSize={25} />
      {/* append only: an arrow past the last cell */}
      <g opacity={ramp(t, K.cells[2] + 0.4, 0.5) * (1 - digest)}>
        <path d={`M ${LOG.x + 3 * (LOG.cw + 8) + 6} ${LOG.y + LOG.h / 2} l 60 0 m -14 -12 l 14 12 l -14 12`} fill="none" stroke={SKY_LIT} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Txt x={LOG.x + 3 * (LOG.cw + 8) + 40} y={LOG.y - 14} size={24} color={SKY_LIT} weight={700} opacity={ramp(t, K.cells[2] + 0.4, 0.5)}>
        append only
      </Txt>
      <Digest x={DIGEST.x} y={DIGEST.y} s={70} seed={11} opacity={digest} lit={ramp(t, K.digests, 0.4) * (1 - ramp(t, K.l8end, 0.5))} />
      <ExampleTag x={LOG.x + 3 * (LOG.cw + 8) - 8} y={LOG.y + LOG.h + 46} anchor="end" size={25} text="example entries, made up" opacity={ramp(t, K.cells[0], 0.5)} />
    </g>
  );
}

function Ticket({ t }: { t: number }) {
  const drop = ramp(t, K.ticket - 0.1, 0.7, back);
  const out = ramp(t, K.l8end + 0.3, 0.5);
  const op = clamp(drop * 2) * (1 - out);
  if (op <= 0.01) return null;
  const y = lerp(80, TICKET.y, drop);
  const b = ramp(t, K.behavior - 0.1, 0.7, ease.draw);
  const s1 = ramp(t, K.offsets - 0.1, 0.7, ease.draw);
  const s2 = ramp(t, K.digests, 0.6, ease.draw);
  const rec = DOCKS[3].at;
  return (
    <g opacity={op}>
      <Thread a={{ x: TICKET.x - 80, y: y + 10 }} b={{ x: rec.x + 42, y: rec.y - 6 }} bend={-20} u={b} color={TEAL_LIT} width={3.5} />
      <Txt x={968} y={392} size={28} anchor="end" color={TEAL_LIT} weight={700} opacity={ramp(t, K.behavior + 0.3, 0.4)}>
        behavior
      </Txt>
      <Thread a={{ x: TICKET.x - 30, y: y + 52 }} b={{ x: LOG.x + 2 * (LOG.cw + 8) + LOG.cw / 2, y: LOG.y - 46 }} bend={-40} u={s1} color={SKY_LIT} width={3.5} />
      <Thread a={{ x: TICKET.x + 20, y: y + 52 }} b={{ x: DIGEST.x + 10, y: DIGEST.y - 44 }} bend={-10} u={s2} color={SKY_LIT} width={3.5} />
      <Txt x={1166} y={478} size={28} anchor="start" color={SKY_LIT} weight={700} opacity={ramp(t, K.offsets, 0.4)}>
        state
      </Txt>
      <g transform={`translate(${TICKET.x} ${y}) rotate(${lerp(-14, -4, drop)})`}>
        <path d="M -82 -50 L 82 -50 L 82 -14 A 14 14 0 0 0 82 14 L 82 50 L -82 50 L -82 14 A 14 14 0 0 0 -82 -14 Z" fill="#e2e8f0" stroke="#ffffff" strokeWidth={2} />
        <line x1={-40} y1={-40} x2={-40} y2={40} stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" />
        <Txt x={20} y={10} size={30} color="#0f172a" weight={800} halo={false}>
          ticket
        </Txt>
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const cam = s.get(scene.cam);
  const turn = t * 6;

  // the ring's states
  const draw = ramp(t, 0, 1.3, ease.draw);
  const lit = lerp(0.45, 0.58, ramp(t, K.witness, 0.8)) + 0.42 * ramp(t, K.active - 0.1, 0.9);
  const wave = ramp(t, K.active - 0.1, 1.4, easeOut);
  // "if the project does not exist yet": the ring thins to a dashed outline until the call's inputs arrive
  const notYet = ramp(t, K.notYet, 0.6) * (1 - ramp(t, K.l2end + 0.35, 0.6));
  const pop = bump(ramp(t, K.witness, 0.9)) * 0.06 + bump(ramp(t, K.active - 0.1, 0.9)) * 0.05;
  const absorbFlash = bump(ramp(t, K.l2end + 0.4, 0.8));

  // "a test", slid in and away
  const testIn = ramp(t, K.testIn, 0.5, easeOut);
  const testOut = ramp(t, K.testOut, 0.8, ease.move);
  const testOp = testIn * (1 - testOut);

  // later runs returning to the ring (line 0)
  const runsU = ramp(t, K.runs - 0.15, 0.6) * (1 - ramp(t, v.at(1) - 0.3, 0.6));
  const runs: ReactNode[] = [];
  if (runsU > 0.01) {
    for (let i = 0; i < 4; i++) {
      const a = { x: 1260, y: 130 + i * 110 };
      const b = polar(-40 + i * 27, R.r + R.w / 2 + 6);
      const c = { x: 1000, y: a.y + (i - 1.5) * 30 };
      const ph = ((t - K.runs) * 0.55 + i * 0.27) % 1;
      const pts: string[] = [];
      for (let k = 0; k <= 20; k++) {
        const p = quad(a, c, b, k / 20);
        pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      const p = quad(a, c, b, ph);
      runs.push(
        <g key={i}>
          <polyline points={pts.join(' ')} fill="none" stroke={VIOLET_LIT} strokeWidth={2.4} strokeDasharray="8 9" opacity={0.7} />
          <circle cx={p.x} cy={p.y} r={7} fill={WHITE} opacity={ph < 0.92 ? 1 : 0} />
        </g>,
      );
    }
  }

  const compact = ramp(t, K.below - 0.1, 0.8);
  const idU = ramp(t, K.idWord - 0.2, 0.5);
  const witnessLabel = ramp(t, K.witnessWord, 0.4) * (1 - ramp(t, v.end(0) + 0.3, 0.5));
  const activeLabel = ramp(t, K.active, 0.4) * (1 - ramp(t, K.l4end + 0.2, 0.4));

  // the "not its database" dotted line between the layers
  const notDb = ramp(t, K.notDb - 0.1, 0.6, ease.draw) * (1 - ramp(t, K.l8end + 0.3, 0.5));

  // the ending: two pins, builder and critic returning, a ghost that never forms
  const pins = ramp(t, K.anchors, 0.5, back);
  const bU = ramp(t, K.builder - 0.1, 0.5);
  const cU = ramp(t, K.critic - 0.1, 0.5);
  const ret = ramp(t, K.returns - 0.1, 1.3, ease.move);
  const bob = Math.sin(t * 1.6) * 6;
  const bStart = { x: 250, y: 330 };
  const cStart = { x: 1030, y: 330 };
  const bRim = { x: R.x - R.r - R.w / 2 - 50, y: R.y + 30 + bob };
  const cRim = { x: R.x + R.r + R.w / 2 + 50, y: R.y + 30 - bob };
  // each swings out on a loop and comes back to the ring
  const loopB = { x: Math.cos(ret * Math.PI * 2) * -60 * bump(ret), y: Math.sin(ret * Math.PI * 2) * 90 };
  const bP = { x: lerp(bStart.x, bRim.x, ret) + loopB.x, y: lerp(bStart.y, bRim.y, ret) - loopB.y };
  const cP = { x: lerp(cStart.x, cRim.x, ret) - loopB.x, y: lerp(cStart.y, cRim.y, ret) - loopB.y };
  const ghost = ramp(t, K.instead, 0.5) * (1 - ramp(t, K.inventing + 0.9, 0.7));

  return (
    <Camera {...cam}>
      <CastDefs />

      {/* "a test" is not where a project begins */}
      {testOp > 0.01 && (
        <g opacity={testOp * (1 - 0.5 * testOut)} transform={`translate(${lerp(-200, 250, testIn) - testOut * 300} 290)`}>
          <rect x={-90} y={-56} width={180} height={112} rx={14} fill="#1e293b" stroke="#94a3b8" strokeWidth={2.4} />
          <path d="M -50 -6 l 22 22 l 40 -44" fill="none" stroke="#94a3b8" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          <Txt x={0} y={92} size={30} color={INK} weight={700}>
            a test
          </Txt>
        </g>
      )}

      {runs}
      <Txt x={1130} y={96} size={28} color={INK} weight={700} opacity={ramp(t, K.runs + 0.3, 0.4) * runsU}>
        every later run
      </Txt>

      {/* the witness */}
      <g transform={`translate(${R.x} ${R.y}) scale(${1 + pop}) translate(${-R.x} ${-R.y})`}>
        <ProjectRing cx={R.x} cy={R.y} r={R.r} w={R.w} turn={turn} lit={clamp(lit)} draw={draw} glow={0.6 + absorbFlash * 0.6} opacity={1 - notYet} />
        <ProjectRing cx={R.x} cy={R.y} r={R.r} w={R.w * 0.5} turn={turn} lit={0.1} ghost opacity={notYet} />
      </g>
      {wave > 0.01 && wave < 0.99 && <circle cx={R.x} cy={R.y} r={R.r + R.w / 2 + wave * 160} fill="none" stroke={VIOLET_LIT} strokeWidth={6 * (1 - wave)} opacity={1 - wave} />}
      <Txt x={R.x} y={R.y - 6} size={32} color={INK} weight={800} opacity={ramp(t, K.name, 0.5) * (1 - 0.6 * notYet)}>
        Replay QA
      </Txt>
      <Txt x={R.x} y={R.y + 32} size={32} color={INK} weight={800} opacity={ramp(t, K.name, 0.5) * (1 - 0.6 * notYet)}>
        project
      </Txt>
      <Txt x={R.x} y={R.y + 74} size={24} mono color={VIOLET_PALE} weight={600} opacity={idU}>
        proj-slack-clone-…
      </Txt>
      <Txt x={R.x - R.r - R.w / 2 - 24} y={R.y + 10} size={34} anchor="end" color={VIOLET_PALE} weight={800} opacity={witnessLabel}>
        witness
      </Txt>
      <Txt x={R.x} y={R.y - R.r - R.w / 2 - 22} size={28} color={VIOLET_PALE} weight={700} opacity={activeLabel}>
        active
      </Txt>

      <ConfigCard t={t} />
      <Inputs t={t} />
      {/* the target_url tag stays on the rim during the refusal */}
      <TargetTag t={t} />
      <SecondRing t={t} />
      <QueueAndWorkers t={t} />
      <Exploration t={t} />
      <Docks t={t} compact={compact} />

      <Log t={t} />
      {notDb > 0.01 && (
        <g opacity={notDb}>
          <line x1={NOTDB_X} y1={446} x2={NOTDB_X} y2={446 + 92 * notDb} stroke={VIOLET_LIT} strokeWidth={3} strokeDasharray="4 8" strokeLinecap="round" />
          <Cross x={NOTDB_X} y={494} s={20} u={ramp(t, K.database - 0.1, 0.4)} />
          <Txt x={NOTDB_X + 34} y={504} size={28} anchor="start" color={RED_LIT} weight={700} opacity={ramp(t, K.database, 0.4)}>
            not its database
          </Txt>
        </g>
      )}
      <Ticket t={t} />

      {/* two anchors */}
      <Pin x={R.x} y={R.y - R.r - R.w / 2 + 4} s={lerp(0.2, 1.1, pins)} opacity={clamp(pins * 2)} color={VIOLET_LIT} />
      <Pin x={LOG.x + 2} y={LOG.y + 4} s={lerp(0.2, 1.1, pins)} opacity={clamp(pins * 2)} color={SKY_LIT} />

      {/* builder and critic come back to the same ring */}
      <Builder x={bP.x} y={bP.y} r={18} opacity={bU} />
      <Txt x={bP.x} y={bP.y - 32} size={28} color={INK} weight={700} opacity={bU}>
        builder
      </Txt>
      <Critic x={cP.x} y={cP.y} r={16} opacity={cU} />
      <Txt x={cP.x} y={cP.y - 34} size={28} color={INK} weight={700} opacity={cU}>
        critic
      </Txt>
      {ghost > 0.01 && (
        <g opacity={ghost}>
          <ProjectRing cx={1110} cy={260} r={70} w={18} turn={-turn} lit={0.1} ghost />
          <Txt x={1110} y={164} size={26} color={DIM} weight={700}>
            a new project
          </Txt>
          <Cross x={1110} y={260} s={50} u={ramp(t, K.inventing, 0.5)} width={8} />
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;

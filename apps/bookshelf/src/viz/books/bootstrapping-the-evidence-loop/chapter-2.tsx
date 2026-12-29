// Bootstrapping the Evidence Loop, chapter 2: one long tunnel from a laptop to a hosted test browser. It starts as a
// wall, is built from the cloud end, dials out from the laptop, lights two gates, breaks and pauses the run, and ends
// whole under the project ring, with the agent's control road running above it and never touching it.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER_LIT,
  CastDefs,
  Check,
  Cross,
  DIM,
  Glow,
  INK,
  Lamp,
  P,
  ProjectRing,
  RED,
  RED_LIT,
  TEAL,
  TEAL_LIT,
  Tape,
  Thread,
  Txt,
  VIOLET_LIT,
  VIOLET_PALE,
  WHITE,
  GREEN,
  GREEN_LIT,
  back,
  bump,
  clamp,
  easeOut,
  lerp,
  mixHex,
  ramp,
  span,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const v = voice;
const D = v.duration;
const ID = `${P}-2`;

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const PY = 340; // the pipe's centre line
const PH = 84; // its thickness
const LAP = { x: 48, y: 252, w: 262, h: 178 }; // the laptop's screen
const PROXY = { x: 326, w: 64 };
const FRPC = { x: 400, w: 66 };
const PIPE = { x0: 466, x1: 836 };
const FRPS = { x: 836, w: 84 };
const CLOUD = { x: 952, y: 214, w: 300, h: 272 };
const BROWSER = { x: 1010, y: 270, w: 196, h: 128 };
const RING = { x: 640, y: 100, r: 46 };
const AGENT = { x: 1160, y: 92 };
const WALL_X = 650;
const TAPE = { x: 1010, y: 412, w: 196, h: 38 };
const BELOW = PY + PH / 2 + 48; // the row of words under the pipe
const L1 = { x: FRPC.x + FRPC.w / 2, y: 248 }; // lamp: frpc connected
const L2 = { x: PROXY.x + PROXY.w / 2, y: 196 }; // lamp: healthy data path
const STATUS = { x: LAP.x + LAP.w / 2, y: 222 }; // a word about the laptop, above it

const K = {
  // 0
  ring: v.on(0, 'Replay QA project'),
  unreach: v.on(0, 'unreachable'),
  setup: v.on(0, 'Reverse-proxy'),
  onboarding: v.on(0, 'onboarding'),
  l0end: v.end(0),
  // 1
  provisions: v.on(1, 'provisions'),
  frps: v.on(1, 'frps'),
  priv: v.on(1, 'private cluster-service'),
  pub: v.on(1, 'public network-load-balancer'),
  control: v.on(1, 'client control'),
  l1end: v.end(1),
  // 2
  hostname: v.on(2, 'hostname'),
  before: v.on(2, 'before public'),
  catches: v.on(2, 'catches'),
  keeps: v.on(2, 'keeps the session'),
  polls: v.on(2, 'polls'),
  negative: v.on(2, 'giving an early'),
  frpc: v.on(2, 'frpc'),
  l2end: v.end(2),
  // 3
  returns: v.on(3, 'returns an address'),
  write: v.on(3, 'write'),
  start: v.on(3, 'start the local'),
  allow: v.on(3, 'allowlisted'),
  open: v.on(3, 'open an outbound'),
  nothing: v.on(3, 'Nothing dials'),
  l3end: v.end(3),
  // 4
  gate: v.on(4, 'separate gate'),
  notStarted: v.on(4, 'has not started'),
  tunnel: v.on(4, 'the tunnel can'),
  waits: v.on(4, 'waits and retries'),
  l4end: v.end(4),
  // 5
  two: v.on(5, 'two things'),
  lamp1: v.on(5, 'frpc is connected'),
  lamp2: v.on(5, 'healthy local data path'),
  reaches: v.on(5, 'reaches the app'),
  l5end: v.end(5),
  // 6
  agent: v.on(6, 'an agent'),
  mcp: v.on(6, 'Model Context Protocol'),
  controlReq: v.on(6, 'That control request'),
  never: v.on(6, 'never enters'),
  l6end: v.end(6),
  // 7
  drops: v.on(7, 'drops'),
  offline: v.on(7, 'user-target'),
  suspends: v.on(7, 'suspends'),
  records: v.on(7, 'records the disconnect'),
  waitsW: v.on(7, 'waits instead'),
  falseR: v.on(7, 'false test result'),
  l7end: v.end(7),
  // 8
  close: v.at(8),
  disconnects: v.on(8, 'disconnects'),
  keep: v.on(8, 'Keep it open'),
  finishes: v.on(8, 'until Replay QA finishes'),
  restart: v.on(8, 'restart'),
  signin: v.on(8, 'after any sign-in'),
  l8end: v.end(8),
  // 9
  dead: v.on(9, 'A real dead endpoint'),
  never9: v.on(9, 'never serves'),
  stays: v.on(9, 'stays unreachable'),
  timeout: v.on(9, 'past the timeout'),
  reaps: v.on(9, 'reaps'),
  nextPoll: v.on(9, 'next poll'),
  reprov: v.on(9, 'reprovisions'),
  l9end: v.end(9),
  // 10
  g1: v.on(10, 'Frpc connected'),
  g2: v.on(10, 'healthy local data path'),
  gates: v.on(10, 'two gates'),
  key: v.on(10, 'one project key'),
  verbs: [v.on(10, 'Wait'), v.on(10, 'suspend'), v.on(10, 'reconnect'), v.on(10, 'resume')],
  losing: v.on(10, 'without losing'),
  catalog: v.on(10, 'catalog history'),
  l10end: v.end(10),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', { ...CAMERA_HOME, y: 362 }, cameraInterp);
  // a very slow drift, so the long tunnel never sits dead still
  tl.tween(cam, { x: 646, y: 356, k: 1.015 }, { at: 0, dur: D / 2, ease: ease.pulse });
  tl.tween(cam, { x: 636, y: 362, k: 1.0 }, { at: D / 2, dur: D / 2, ease: ease.pulse });
  return { tl, clock, cam };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Laptop({ app, t }: { app: number; t: number }) {
  const { x, y, w, h } = LAP;
  const lines: ReactNode[] = [];
  for (let i = 0; i < 5; i++) {
    const ly = y + 30 + i * 24;
    const ww = [120, 90, 140, 70, 110][i];
    lines.push(<rect key={i} x={x + 70} y={ly} width={ww} height={10} rx={5} fill={i === 4 ? TEAL_LIT : '#cbd5e1'} opacity={0.75 * app} />);
    lines.push(<circle key={`a${i}`} cx={x + 58} cy={ly + 5} r={6} fill={['#f472b6', '#60a5fa', '#fbbf24', '#34d399', '#a78bfa'][i]} opacity={0.85 * app} />);
  }
  return (
    <g>
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={14} fill="#1e293b" stroke="#94a3b8" strokeWidth={2.4} />
      <rect x={x} y={y} width={w} height={h} rx={6} fill={mixHex('#05080f', '#111827', app)} />
      {/* the Slack app on localhost */}
      <rect x={x} y={y} width={36} height={h} rx={6} fill="#334155" opacity={0.9 * app} />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={x + 9} y={y + 14 + k * 26} width={18} height={18} rx={5} fill="#64748b" opacity={app} />
      ))}
      {lines}
      <path d={`M ${x - 34} ${y + h + 10} L ${x + w + 34} ${y + h + 10} L ${x + w + 14} ${y + h + 26} L ${x - 14} ${y + h + 26} Z`} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
      {app < 0.5 && (
        <Txt x={x + w / 2} y={y + h / 2 + 8} size={22} color={DIM} weight={600} opacity={1 - app * 2}>
          app not started
        </Txt>
      )}
      {/* a faint shimmer on the screen */}
      <rect x={x + ((t * 40) % (w + 60)) - 60} y={y} width={30} height={h} fill="#ffffff" opacity={0.03 * app} />
    </g>
  );
}

function Cloud({ page }: { page: number }) {
  const { x, y, w, h } = CLOUD;
  const d = `M ${x + 40} ${y + h} C ${x - 20} ${y + h} ${x - 20} ${y + h * 0.5} ${x + 40} ${y + h * 0.45} C ${x + 30} ${y + 10} ${x + 120} ${y - 20} ${x + 160} ${y + 30} C ${x + 200} ${y - 10} ${x + w + 10} ${y + 20} ${x + w - 20} ${y + h * 0.42} C ${x + w + 30} ${y + h * 0.5} ${x + w + 20} ${y + h} ${x + w - 30} ${y + h} Z`;
  const B = BROWSER;
  return (
    <g>
      <path d={d} fill={`url(#${ID}-cloud)`} stroke="#64748b" strokeWidth={2} />
      <rect x={B.x} y={B.y} width={B.w} height={B.h} rx={10} fill="#0f172a" stroke={WHITE} strokeWidth={2.4} />
      <line x1={B.x} y1={B.y + 24} x2={B.x + B.w} y2={B.y + 24} stroke="#475569" strokeWidth={2} />
      {[0, 1, 2].map((k) => (
        <circle key={k} cx={B.x + 14 + k * 13} cy={B.y + 12} r={4} fill="#64748b" />
      ))}
      {/* the page: the app when reached, blank when not */}
      <g opacity={page}>
        <rect x={B.x + 10} y={B.y + 34} width={26} height={B.h - 44} rx={4} fill="#334155" />
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={B.x + 46} y={B.y + 38 + k * 20} width={[100, 76, 118, 60][k]} height={9} rx={4} fill="#cbd5e1" opacity={0.7} />
        ))}
      </g>
    </g>
  );
}

/** A block at an end of the tunnel. */
function Block({ x, w, label, color, opacity = 1, grey = 0, grow = 1 }: { x: number; w: number; label?: string; color: string; opacity?: number; grey?: number; grow?: number }) {
  if (opacity <= 0.01 || grow <= 0.01) return null;
  const h = (PH + 26) * grow;
  const c = mixHex(color, '#475569', grey);
  return (
    <g opacity={opacity}>
      <rect x={x} y={PY - h / 2} width={w} height={h} rx={10} fill={mixHex('#0f172a', c, 0.25)} stroke={c} strokeWidth={2.8} />
      <rect x={x + 6} y={PY - h / 2 + 6} width={w - 12} height={4} rx={2} fill={c} opacity={0.6} />
      {label && grow > 0.9 && (
        <Txt x={x + w / 2} y={PY + 9} size={24} mono color={mixHex('#f1f5f9', '#94a3b8', grey)} weight={700} halo={false}>
          {label}
        </Txt>
      )}
    </g>
  );
}

function Pipe({ draw, solid, lit, traffic, gap, dark, t }: { draw: number; solid: number; lit: number; traffic: number; gap: number; dark: number; t: number }) {
  const x0 = PROXY.x + PROXY.w;
  const x1 = PIPE.x1;
  const top = PY - PH / 2;
  const mid = 645;
  const g = gap * 46;
  const nodes: ReactNode[] = [];
  // the planned outline, dashed
  if (draw > 0.01 && solid < 0.99) {
    const L = (x1 - x0) * draw;
    nodes.push(
      <g key="plan" opacity={1 - solid}>
        <line x1={x1} y1={top} x2={x1 - L} y2={top} stroke={WHITE} strokeWidth={2.4} strokeDasharray="10 9" />
        <line x1={x1} y1={top + PH} x2={x1 - L} y2={top + PH} stroke={WHITE} strokeWidth={2.4} strokeDasharray="10 9" />
      </g>,
    );
  }
  if (solid > 0.01) {
    // solid from the laptop end outwards
    const xs = lerp(x0, x1, solid);
    const segs = gap > 0.01 ? [[x0, mid - g], [mid + g, xs]] : [[x0, xs]];
    segs.forEach(([a, b], i) => {
      if (b <= a) return;
      nodes.push(
        <g key={`seg${i}`}>
          <rect x={a} y={top} width={b - a} height={PH} fill={`url(#${P}-pipe)`} stroke="#94a3b8" strokeWidth={2.2} />
          <rect x={a} y={top + 8} width={b - a} height={5} fill="#ffffff" opacity={0.12} />
          {lit > 0.01 && <rect x={a} y={PY - 6} width={b - a} height={12} rx={6} fill={TEAL_LIT} opacity={0.55 * lit * (1 - dark)} />}
          {lit > 0.01 && <rect x={a} y={PY - 18} width={b - a} height={36} rx={18} fill={TEAL} opacity={0.18 * lit * (1 - dark)} />}
        </g>,
      );
    });
    // pulses of browser traffic, from the browser to the app
    if (traffic > 0.01) {
      for (let k = 0; k < 7; k++) {
        const u = ((t * 0.45 + k / 7) % 1);
        const px = lerp(x1, x0, u);
        if (px > xs) continue;
        if (gap > 0.01 && px > mid - g && px < mid + g) continue;
        nodes.push(<circle key={`p${k}`} cx={px} cy={PY} r={9} fill="#ecfeff" opacity={traffic * (1 - dark)} />);
      }
    }
    // sparks at the break
    if (gap > 0.01) {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + t * 3;
        const r = 20 + ((t * 60 + k * 13) % 30);
        nodes.push(<circle key={`s${k}`} cx={mid + Math.cos(a) * r * 0.6} cy={PY + Math.sin(a) * r} r={3} fill={k % 2 ? AMBER_LIT : RED_LIT} opacity={gap * 0.8} />);
      }
    }
  }
  return <g>{nodes}</g>;
}

function Wall({ u, t }: { u: number; t: number }) {
  if (u <= 0.01) return null;
  const bricks: ReactNode[] = [];
  for (let r = 0; r < 9; r++) {
    const off = r % 2 ? 16 : 0;
    for (let c = -1; c < 3; c++) {
      const x0 = Math.max(WALL_X - 36, WALL_X - 36 + c * 32 + off);
      const x1 = Math.min(WALL_X + 36, WALL_X - 36 + c * 32 + off + 29);
      if (x1 - x0 < 6) continue;
      bricks.push(<rect key={`${r}-${c}`} x={x0} y={226 + r * 26} width={x1 - x0} height={23} rx={3} fill="#475569" stroke="#64748b" strokeWidth={1.5} />);
    }
  }
  return (
    <g opacity={u}>
      <rect x={WALL_X - 40} y={220} width={80} height={242} rx={6} fill="#1e293b" />
      {bricks}
      <rect x={WALL_X - 40} y={220} width={80} height={242} rx={6} fill="none" stroke="#94a3b8" strokeWidth={2} opacity={0.4 + 0.1 * Math.sin(t)} />
    </g>
  );
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const cam = s.get(scene.cam);
  const nodes: ReactNode[] = [];

  // --- states ---
  const wall = (1 - ramp(t, K.setup + 0.6, 0.9)) * ramp(t, 0, 0.4);
  const draw = ramp(t, K.setup - 0.1, 1.3, ease.draw);
  const frpsGrow = ramp(t, K.provisions, 2.6, ease.move);
  const dialU = ramp(t, K.open - 0.1, 1.5, ease.draw); // the solid pipe, built outward from the laptop
  // dead endpoint (line 9)
  const deadGrey = ramp(t, K.never9, 0.6) * (1 - ramp(t, K.reaps, 0.4));
  const reaped = ramp(t, K.reaps, 0.7, ease.move);
  const rebuilt = ramp(t, K.reprov - 0.6, 1.2, ease.move);
  const frpsVisible = reaped > 0 && rebuilt <= 0 ? 1 - reaped : 1;
  // the break (line 7) and its repair after the line
  const gap = ramp(t, K.drops, 0.5, easeOut) * (1 - ramp(t, K.l7end + 0.3, 0.6));
  // the proxy window closed (line 8)
  const closed = ramp(t, K.close + 0.5, 0.4) * (1 - ramp(t, K.keep, 0.5));
  const deadDark = ramp(t, K.never9, 0.6) * (1 - ramp(t, K.reprov, 0.8));
  const dark = Math.max(closed, deadDark);
  const lit = ramp(t, K.open + 1.2, 0.6) * (1 - 0.85 * dark);
  // the app on the laptop: running at first, dark while it "has not started yet", healthy again on the second lamp
  const app = 1 - ramp(t, K.notStarted - 0.1, 0.5) * (1 - ramp(t, K.lamp2, 0.5));
  // traffic flows once ready
  const traffic = ramp(t, K.reaches - 0.1, 0.5) * (1 - gap) * (1 - closed) * (1 - deadDark);
  const page = Math.max(ramp(t, K.reaches + 0.3, 0.5) * (1 - closed) * (1 - deadDark), 1 - ramp(t, K.setup, 0.4)) * (1 - ramp(t, K.unreach, 0.4) * (1 - ramp(t, K.reaches + 0.3, 0.5)));

  // --- the project ring above, joined to both ends ---
  const ringIn = ramp(t, K.ring - 0.2, 0.6, easeOut);
  const ringBig = ramp(t, K.agent - 0.1, 1.0, ease.move);
  const ringR = lerp(RING.r, 58, ringBig);
  const ringY = lerp(RING.y, 104, ringBig);
  const threads = ramp(t, K.ring + 0.3, 0.8, ease.draw) * (1 - ramp(t, K.l0end + 0.4, 0.6));
  nodes.push(
    <g key="ring" opacity={ringIn}>
      <Thread a={{ x: RING.x - ringR - 8, y: ringY + 10 }} b={{ x: LAP.x + LAP.w / 2, y: LAP.y - 14 }} bend={30} u={threads} color={VIOLET_LIT} width={2.4} dashed />
      <Thread a={{ x: RING.x + ringR + 8, y: ringY + 10 }} b={{ x: CLOUD.x + 150, y: CLOUD.y + 4 }} bend={-30} u={threads} color={VIOLET_LIT} width={2.4} dashed />
      <ProjectRing cx={RING.x} cy={ringY} r={ringR} w={lerp(16, 20, ringBig)} turn={t * 8} lit={1} glow={0.5} />
      <Txt x={RING.x} y={ringY + 9} size={22} color={INK} weight={800} halo={false}>
        QA
      </Txt>
      <Txt x={RING.x - ringR - 22} y={ringY + 10} size={26} anchor="end" color={VIOLET_PALE} weight={700}>
        Replay QA project
      </Txt>
    </g>,
  );

  // --- laptop, cloud ---
  nodes.push(<Laptop key="laptop" app={app} t={t} />);
  nodes.push(
    <Txt key="lap-l" x={LAP.x + LAP.w / 2} y={LAP.y + LAP.h + 64} size={26} color={INK} weight={700}>
      private app, on a laptop
    </Txt>,
  );
  nodes.push(<Cloud key="cloud" page={page} />);
  nodes.push(
    <Txt key="cloud-l" x={CLOUD.x + CLOUD.w / 2 + 10} y={CLOUD.y - 26} size={26} color={INK} weight={700}>
      hosted test browser
    </Txt>,
  );

  // --- line 0: the wall, and an arrow from the browser that bounces off it ---
  nodes.push(<Wall key="wall" u={wall} t={t} />);
  const shot = ramp(t, K.unreach - 0.5, 0.9, ease.linear);
  const back0 = ramp(t, K.unreach + 0.4, 0.8, easeOut);
  const shotOp = ramp(t, K.unreach - 0.5, 0.2) * (1 - ramp(t, K.setup, 0.4));
  if (shotOp > 0.01) {
    const ax = lerp(BROWSER.x - 6, WALL_X + 44, shot) + back0 * 90;
    nodes.push(
      <g key="shot" opacity={shotOp}>
        <line x1={BROWSER.x - 6} y1={PY} x2={ax} y2={PY} stroke={WHITE} strokeWidth={4} strokeDasharray="10 8" />
        <path d={`M ${ax + 16} ${PY - 13} L ${ax} ${PY} L ${ax + 16} ${PY + 13}`} fill="none" stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
        <Cross x={WALL_X + 76} y={PY - 64} s={16} u={ramp(t, K.unreach + 0.2, 0.4)} />
        <Txt x={WALL_X + 104} y={PY - 56} size={26} anchor="start" color={RED_LIT} weight={700} opacity={ramp(t, K.unreach + 0.2, 0.4)}>
          unreachable
        </Txt>
      </g>,
    );
  }
  // onboarding panel that starts the setup
  const onb = ramp(t, K.setup - 0.2, 0.5) * (1 - ramp(t, K.l0end + 0.4, 0.5));
  nodes.push(
    <g key="onb" opacity={onb}>
      <Txt x={650} y={PY - PH / 2 - 52} size={28} color={INK} weight={700}>
        reverse proxy
      </Txt>
      <Txt x={650} y={PY - PH / 2 - 20} size={22} color={DIM} weight={500}>
        a tunnel out of your laptop
      </Txt>
      <g opacity={ramp(t, K.onboarding - 0.1, 0.4)}>
        <rect x={530} y={BELOW - 32} width={240} height={46} rx={10} fill="#111827" stroke="#94a3b8" strokeWidth={2} />
        <Txt x={650} y={BELOW - 1} size={22} color={INK} weight={600} halo={false}>
          set up in onboarding
        </Txt>
      </g>
    </g>,
  );

  // --- the pipe ---
  nodes.push(<Pipe key="pipe" draw={draw} solid={dialU} lit={lit} traffic={traffic} gap={gap} dark={dark} t={t} />);

  // the private link from frps to the browser (data + health)
  const privU = ramp(t, K.priv - 0.1, 0.7, ease.draw) * frpsVisible;
  if (privU > 0.01) {
    const xa = FRPS.x + FRPS.w;
    nodes.push(
      <g key="priv">
        <line x1={xa} y1={PY} x2={lerp(xa, BROWSER.x, privU)} y2={PY} stroke={TEAL_LIT} strokeWidth={8} strokeLinecap="round" opacity={0.9 * (1 - deadDark * 0.7)} />
        <circle cx={xa} cy={PY} r={10} fill={TEAL_LIT} stroke="#042f2e" strokeWidth={3} />
      </g>,
    );
  }

  // --- the cloud end: frps ---
  const frpsLabel = ramp(t, K.frps - 0.1, 0.4);
  if (reaped <= 0 || rebuilt > 0) {
    const grow = reaped > 0 ? rebuilt : frpsGrow;
    nodes.push(<Block key="frps" x={FRPS.x} w={FRPS.w} label={frpsLabel > 0.5 ? 'frps' : undefined} color={WHITE} grey={deadGrey} grow={grow} />);
  } else {
    // swept away
    nodes.push(<Block key="frps-gone" x={FRPS.x + reaped * 60} w={FRPS.w} label="frps" color={WHITE} grey={1} opacity={1 - reaped} />);
  }
  // frps gloss (line 1)
  const gloss1 = ramp(t, K.frps, 0.4) * (1 - ramp(t, K.l1end + 0.3, 0.5));
  nodes.push(
    <Txt key="frps-g" x={FRPS.x + FRPS.w / 2} y={PY - PH / 2 - 30} size={24} color={INK} weight={700} opacity={gloss1}>
      cloud end
    </Txt>,
  );
  // the two addresses (line 1)
  const privLabel = ramp(t, K.priv, 0.4) * (1 - ramp(t, K.l1end + 0.3, 0.5));
  nodes.push(
    <g key="priv-l" opacity={privLabel}>
      <Txt x={968} y={BELOW} size={24} color={TEAL_LIT} weight={700}>
        private name
      </Txt>
      <Txt x={968} y={BELOW + 28} size={22} color={DIM} weight={500}>
        data + health
      </Txt>
    </g>,
  );
  const pubU = ramp(t, K.pub - 0.1, 0.5, back) * frpsVisible;
  const pubLabel = ramp(t, K.pub, 0.4) * (1 - ramp(t, K.l1end + 0.3, 0.5));
  const door = ramp(t, K.stays, 0.5) * (1 - ramp(t, K.reaps, 0.3));
  if (pubU > 0.01) {
    nodes.push(
      <g key="pub">
        <circle cx={FRPS.x} cy={PY} r={13 * pubU} fill={mixHex(WHITE, '#475569', deadGrey)} stroke="#0f172a" strokeWidth={3} />
        {door > 0.01 && <rect x={FRPS.x - 12} y={PY - 30} width={24} height={60 * door} rx={4} fill="#64748b" stroke={RED_LIT} strokeWidth={2.5} />}
      </g>,
    );
  }
  nodes.push(
    <g key="pub-l" opacity={pubLabel}>
      <Txt x={FRPS.x - 14} y={BELOW} size={24} anchor="end" color={WHITE} weight={700}>
        public endpoint
      </Txt>
      <Txt x={FRPS.x - 14} y={BELOW + 28} size={22} anchor="end" color={DIM} weight={500} opacity={ramp(t, K.control, 0.4)}>
        control connection
      </Txt>
    </g>,
  );

  // --- line 2: hostname yes, address not yet; polls; an early "no" held back ---
  const addrCard = ramp(t, K.hostname - 0.1, 0.5) * (1 - ramp(t, K.l3end - 0.6, 0.5));
  const addrFilled = ramp(t, K.returns, 0.4);
  if (addrCard > 0.01) {
    const cx = 790;
    const cy = 214;
    const spin = (t * 300) % 360;
    nodes.push(
      <g key="addr" opacity={addrCard}>
        <rect x={cx - 130} y={cy - 54} width={260} height={104} rx={14} fill="#0f172a" stroke="#94a3b8" strokeWidth={2} />
        <line x1={cx + 90} y1={cy + 50} x2={FRPS.x + 4} y2={PY - 14} stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 6" />
        <Txt x={cx - 110} y={cy - 14} size={24} anchor="start" color={INK} weight={600} halo={false}>
          hostname
        </Txt>
        <Check x={cx + 96} y={cy - 22} s={11} u={1} width={5} />
        <Txt x={cx - 110} y={cy + 30} size={24} anchor="start" color={addrFilled > 0.5 ? INK : DIM} weight={600} halo={false} opacity={ramp(t, K.before, 0.4)}>
          address
        </Txt>
        {addrFilled < 0.5 ? (
          <g opacity={ramp(t, K.before, 0.4)} transform={`translate(${cx + 96} ${cy + 22})`}>
            <circle r={13} fill="none" stroke={AMBER_LIT} strokeWidth={3} />
            <line x1={0} y1={0} x2={Math.cos((spin * Math.PI) / 180) * 9} y2={Math.sin((spin * Math.PI) / 180) * 9} stroke={AMBER_LIT} strokeWidth={3} strokeLinecap="round" />
          </g>
        ) : (
          <Check x={cx + 96} y={cy + 22} s={11} u={ramp(t, K.returns, 0.5)} width={5} />
        )}
      </g>,
    );
  }
  // polling pulses: rings leaving the cloud end, while it waits, and again in line 9
  const pollA = ramp(t, K.polls - 0.1, 0.4) * (1 - ramp(t, K.returns, 0.4));
  const pollB = span(t, K.nextPoll - 0.2, K.reprov + 0.4, 0.3);
  const poll = Math.max(pollA, pollB);
  if (poll > 0.01) {
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.8 + k / 3) % 1;
      nodes.push(<circle key={`poll${k}`} cx={FRPS.x + FRPS.w / 2} cy={PY} r={50 + u * 90} fill="none" stroke={WHITE} strokeWidth={3 * (1 - u)} opacity={poll * (1 - u) * 0.8} />);
    }
    nodes.push(
      <Txt key="poll-l" x={FRPS.x + FRPS.w / 2 + 4} y={BELOW} size={24} color={INK} weight={700} opacity={pollA}>
        polling
      </Txt>,
    );
  }
  // the early "no", held behind glass at the cloud end
  const noU = ramp(t, K.negative - 0.1, 0.5) * (1 - ramp(t, K.returns, 0.4));
  if (noU > 0.01) {
    const press = Math.sin(t * 5) * 4;
    nodes.push(
      <g key="no" opacity={noU}>
        <rect x={776} y={PY - PH / 2 - 14} width={8} height={PH + 28} rx={3} fill="#bae6fd" opacity={0.6} />
        <rect x={784} y={PY - PH / 2 - 14} width={3} height={PH + 28} fill="#ffffff" opacity={0.5} />
        <g transform={`translate(${812 + press} ${PY})`}>
          <rect x={-30} y={-20} width={60} height={40} rx={20} fill={RED} />
          <Txt x={0} y={8} size={22} color="#ffffff" weight={800} halo={false}>
            no
          </Txt>
        </g>
        <Txt x={790} y={BELOW} size={22} anchor="end" color={RED_LIT} weight={600}>
          early "no", held back
        </Txt>
      </g>,
    );
  }

  // --- the laptop end: frpc and the proxy ---
  const frpcU = ramp(t, K.frpc - 0.15, 0.5, back);
  nodes.push(<Block key="frpc" x={FRPC.x} w={FRPC.w} label="frpc" color="#e2e8f0" grow={frpcU} />);
  const frpcGloss = ramp(t, K.frpc - 0.1, 0.4) * (1 - ramp(t, K.l3end - 0.3, 0.5));
  nodes.push(
    <Txt key="frpc-g" x={FRPC.x + FRPC.w / 2} y={BELOW} size={24} color={INK} weight={700} opacity={frpcGloss}>
      laptop end
    </Txt>,
  );
  // three steps, in order: config, proxy, dial out
  const cfg = ramp(t, K.write - 0.1, 0.5, back) * (1 - ramp(t, K.l3end + 0.3, 0.5));
  if (cfg > 0.01) {
    nodes.push(
      <g key="cfg" opacity={clamp(cfg * 2)} transform={`translate(${FRPC.x + FRPC.w / 2} ${PY - PH / 2 - 56}) scale(${cfg})`}>
        <path d="M -20 -26 L 10 -26 L 22 -14 L 22 26 L -20 26 Z" fill="#e2e8f0" stroke="#ffffff" strokeWidth={2} />
        {[0, 1, 2].map((k) => (
          <rect key={k} x={-13} y={-12 + k * 11} width={26} height={5} rx={2} fill="#64748b" />
        ))}
        <Txt x={0} y={-38} size={22} color={INK} weight={700}>
          config
        </Txt>
      </g>,
    );
  }
  const proxyU = ramp(t, K.start - 0.1, 0.5, back);
  const lamp2On = ramp(t, K.lamp2, 0.4) * (1 - ramp(t, K.drops, 0.3)) + ramp(t, K.g2 - 0.1, 0.4);
  nodes.push(<Block key="proxy" x={PROXY.x} w={PROXY.w} color={TEAL_LIT} grow={proxyU} />);
  const proxyLabel = ramp(t, K.start, 0.4) * (1 - ramp(t, K.l3end + 0.3, 0.5));
  nodes.push(
    <g key="proxy-l" opacity={proxyLabel}>
      <Txt x={PROXY.x + PROXY.w / 2 - 20} y={PY - PH / 2 - 70} size={24} color={TEAL_LIT} weight={700}>
        proxy
      </Txt>
      <Txt x={PROXY.x + PROXY.w / 2 - 20} y={PY - PH / 2 - 44} size={22} color={DIM} weight={500} opacity={ramp(t, K.allow, 0.4)}>
        allowlisted
      </Txt>
    </g>,
  );
  // the outbound dial: a bright head running from frpc to the public endpoint
  const dialHead = ramp(t, K.open - 0.1, 1.5, ease.draw);
  if (dialHead > 0.01 && dialHead < 0.99) {
    const hx = lerp(FRPC.x + FRPC.w, PIPE.x1, dialHead);
    nodes.push(<Glow key="dial" x={hx} y={PY} r={60} color={WHITE} opacity={1} />);
    nodes.push(<circle key="dial-c" cx={hx} cy={PY} r={12} fill="#ffffff" />);
  }
  const dialLabel = ramp(t, K.open + 0.3, 0.4) * (1 - ramp(t, K.l3end + 0.3, 0.5));
  nodes.push(
    <Txt key="dial-l" x={680} y={BELOW} size={26} color={INK} weight={700} opacity={dialLabel}>
      dials out →
    </Txt>,
  );
  // nothing dials in
  const inU = ramp(t, K.nothing - 0.1, 0.5) * (1 - ramp(t, K.l3end + 0.3, 0.5));
  if (inU > 0.01) {
    nodes.push(
      <g key="in" opacity={inU}>
        {[
          { x1: 60, y1: 160, x2: 120, y2: LAP.y - 16 },
          { x1: 300, y1: 150, x2: 284, y2: LAP.y - 16 },
        ].map((a, i) => (
          <g key={i}>
            <line x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} stroke="#94a3b8" strokeWidth={4} strokeDasharray="8 7" />
            <Cross x={(a.x1 + a.x2) / 2} y={(a.y1 + a.y2) / 2} s={16} u={ramp(t, K.nothing + 0.35 + i * 0.2, 0.4)} />
          </g>
        ))}
        <Txt x={60} y={140} size={24} anchor="start" color={INK} weight={700}>
          nothing dials in
        </Txt>
      </g>,
    );
  }

  // --- line 4: a barrier at the app while it has not started; retries ---
  const bar = ramp(t, K.notStarted - 0.1, 0.5, easeOut) * (1 - ramp(t, K.lamp2, 0.5));
  if (bar > 0.01) {
    const bx = LAP.x + LAP.w + 6;
    nodes.push(
      <g key="bar">
        <rect x={bx} y={lerp(PY - 140, PY - PH / 2 - 10, bar)} width={10} height={PH + 20} rx={4} fill={RED} stroke={RED_LIT} strokeWidth={2} />
      </g>,
    );
    const retry = ramp(t, K.waits - 0.1, 0.4) * (1 - ramp(t, K.lamp2, 0.4));
    if (retry > 0.01) {
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.9 + k / 3) % 1;
        const a = u * Math.PI * 2;
        nodes.push(<circle key={`r${k}`} cx={bx + 5 + Math.cos(a) * 34} cy={PY + Math.sin(a) * 50} r={6} fill={AMBER_LIT} opacity={retry * (1 - u * 0.6)} />);
      }
      nodes.push(
        <Txt key="retry-l" x={STATUS.x} y={STATUS.y} size={24} color={AMBER_LIT} weight={700} opacity={retry}>
          checking app health…
        </Txt>,
      );
    }
  }
  const tunnelUp = ramp(t, K.tunnel, 0.4) * (1 - ramp(t, K.l4end + 0.3, 0.5));
  nodes.push(
    <Txt key="tunnel-up" x={650} y={BELOW} size={26} color={TEAL_LIT} weight={700} opacity={tunnelUp}>
      tunnel up
    </Txt>,
  );

  // --- lamps: frpc connected, healthy data path ---
  const lamp1On = ramp(t, K.lamp1, 0.4) * (1 - ramp(t, K.drops, 0.3)) + ramp(t, K.g1 - 0.1, 0.4);
  const lamp1Red = ramp(t, K.offline - 0.1, 0.3) * (1 - ramp(t, K.l7end + 0.3, 0.5));
  const lampsIn = ramp(t, K.two - 0.1, 0.5);
  if (lampsIn > 0.01) {
    const c1 = lamp1Red > 0.5 ? RED : GREEN;
    nodes.push(<Lamp key="lamp1" x={L1.x} y={L1.y} r={14} color={c1} on={Math.max(clamp(lamp1On), lamp1Red)} opacity={lampsIn} />);
    nodes.push(<Lamp key="lamp2" x={L2.x} y={L2.y} r={14} color={GREEN} on={clamp(lamp2On)} opacity={lampsIn} />);
    nodes.push(<line key="l1stem" x1={L1.x} y1={L1.y + 18} x2={L1.x} y2={PY - PH / 2 - 14} stroke="#475569" strokeWidth={2} opacity={lampsIn} />);
    nodes.push(<line key="l2stem" x1={L2.x} y1={L2.y + 18} x2={L2.x} y2={PY - PH / 2 - 14} stroke="#475569" strokeWidth={2} opacity={lampsIn} />);
    const lab1 = lamp1Red > 0.5 ? 'user-target: offline' : 'frpc connected';
    nodes.push(
      <Txt key="lamp1-l" x={L1.x + 26} y={L1.y + 8} size={24} anchor="start" color={lamp1Red > 0.5 ? RED_LIT : GREEN_LIT} weight={700} opacity={lampsIn * Math.max(ramp(t, K.lamp1, 0.4), lamp1Red)}>
        {lab1}
      </Txt>,
    );
    nodes.push(
      <Txt key="lamp2-l" x={L2.x + 26} y={L2.y + 8} size={24} anchor="start" color={GREEN_LIT} weight={700} opacity={lampsIn * ramp(t, K.lamp2, 0.4)}>
        healthy data path
      </Txt>,
    );
  }
  // ready: true
  const ready = ramp(t, v.after(5, 'path') - 0.1, 0.5, back) * (1 - ramp(t, K.l5end + 0.4, 0.5));
  if (ready > 0.01) {
    nodes.push(
      <g key="ready" opacity={clamp(ready * 2)} transform={`translate(650 ${BELOW - 8}) scale(${ready})`}>
        <rect x={-100} y={-26} width={200} height={52} rx={26} fill="#052e16" stroke={GREEN_LIT} strokeWidth={2.6} />
        <Txt x={0} y={9} size={26} mono color={GREEN_LIT} weight={800} halo={false}>
          ready: true
        </Txt>
      </g>,
    );
  }

  // --- the run's recording, under the browser ---
  const tapeIn = ramp(t, K.reaches + 0.2, 0.5);
  const frozen = ramp(t, K.suspends - 0.1, 0.3) * (1 - ramp(t, K.l7end + 0.4, 0.5));
  if (tapeIn > 0.01) {
    // it grows while the run goes on, and stops growing while paused
    const runT = (tt: number) => clamp((tt - K.reaches) / (D - K.reaches));
    const len = 0.35 + 0.65 * runT(Math.min(t, K.suspends) + Math.max(0, t - (K.l7end + 0.5)));
    const notch = ramp(t, K.records - 0.1, 0.4);
    const glowEnd = ramp(t, K.losing, 0.5);
    nodes.push(
      <g key="tape" opacity={tapeIn}>
        <Tape x={TAPE.x} y={TAPE.y} w={TAPE.w} h={TAPE.h} len={len} offset={frozen > 0.5 ? K.suspends * -30 : -t * 30} frozen={frozen} glow={glowEnd} />
        {notch > 0.01 && <rect x={TAPE.x + TAPE.w * 0.55} y={TAPE.y - 8} width={6} height={TAPE.h + 16} rx={2} fill={RED_LIT} opacity={notch} />}
        <Txt x={TAPE.x + TAPE.w / 2} y={TAPE.y + TAPE.h + 28} size={22} color={TEAL_LIT} weight={700} opacity={1 - ramp(t, K.suspends - 0.1, 0.3) + ramp(t, K.l7end + 0.4, 0.4)}>
          the run's recording
        </Txt>
      </g>,
    );
  }
  // run paused, not failed
  const paused = ramp(t, K.suspends, 0.4) * (1 - ramp(t, K.l7end + 0.3, 0.5));
  nodes.push(
    <Txt key="paused" x={TAPE.x + TAPE.w / 2} y={TAPE.y + TAPE.h + 28} size={22} color={INK} weight={700} opacity={paused}>
      run paused
    </Txt>,
  );
  const discLabel = ramp(t, K.records, 0.4) * (1 - ramp(t, K.l7end + 0.3, 0.5));
  nodes.push(
    <Txt key="disc" x={TAPE.x - 16} y={TAPE.y + 28} size={22} anchor="end" color={RED_LIT} weight={700} opacity={discLabel}>
      disconnect recorded
    </Txt>,
  );
  // the false "test failed" that never lands
  const fail = ramp(t, K.falseR - 0.5, 0.5) * (1 - ramp(t, K.falseR + 0.4, 0.6));
  if (fail > 0.01) {
    nodes.push(
      <g key="fail" opacity={fail} transform={`translate(${BROWSER.x + BROWSER.w / 2} ${BROWSER.y + BROWSER.h / 2}) rotate(-8)`}>
        <rect x={-104} y={-26} width={208} height={52} rx={6} fill="#0a0e1a" fillOpacity={0.7} stroke={RED} strokeWidth={3} strokeDasharray="8 6" />
        <Txt x={0} y={9} size={24} mono color={RED_LIT} weight={800} halo={false}>
          TEST FAILED?
        </Txt>
      </g>,
    );
  }
  const notFailed = ramp(t, K.falseR + 0.3, 0.4) * (1 - ramp(t, K.l7end + 0.3, 0.5));
  nodes.push(
    <Txt key="notfailed" x={BROWSER.x + BROWSER.w / 2} y={BROWSER.y + BROWSER.h / 2 + 8} size={24} color={INK} weight={700} opacity={notFailed}>
      not a failure
    </Txt>,
  );

  // --- line 6: the agent's control road, over MCP, above the tunnel ---
  const agentU = ramp(t, K.agent - 0.1, 0.5, easeOut);
  const road = ramp(t, K.mcp - 0.1, 0.9, ease.draw);
  if (agentU > 0.01) {
    nodes.push(
      <g key="agent" opacity={agentU}>
        <Thread a={{ x: AGENT.x - 32, y: AGENT.y + 6 }} b={{ x: RING.x + 72, y: 104 }} u={road} color={VIOLET_LIT} width={5} pulse={road >= 1 ? 1 - ((t * 0.6) % 1) : -1} />
        <Glow x={AGENT.x} y={AGENT.y} r={64} color={VIOLET_LIT} opacity={0.6} />
        <rect x={AGENT.x - 26} y={AGENT.y - 26} width={52} height={52} rx={14} fill="#1e1b4b" stroke={VIOLET_LIT} strokeWidth={2.6} />
        <circle cx={AGENT.x - 9} cy={AGENT.y - 4} r={5} fill={VIOLET_PALE} />
        <circle cx={AGENT.x + 9} cy={AGENT.y - 4} r={5} fill={VIOLET_PALE} />
        <rect x={AGENT.x - 10} y={AGENT.y + 9} width={20} height={4} rx={2} fill={VIOLET_PALE} />
        <Txt x={AGENT.x - 40} y={AGENT.y - 12} size={24} anchor="end" color={INK} weight={700}>
          an agent
        </Txt>
      </g>,
    );
    const roads = ramp(t, K.mcp + 0.4, 0.4) * (1 - ramp(t, K.l6end + 0.3, 0.5));
    nodes.push(
      <g key="roads" opacity={roads}>
        <Txt x={900} y={140} size={24} color={VIOLET_PALE} weight={700}>
          agent control, over MCP
        </Txt>
      </g>,
    );
    const road1 = ramp(t, K.controlReq, 0.4) * (1 - ramp(t, K.l6end + 0.3, 0.5));
    nodes.push(
      <Txt key="road1" x={650} y={BELOW} size={24} color={TEAL_LIT} weight={700} opacity={road1}>
        browser traffic, through the tunnel
      </Txt>,
    );
    const neverU = ramp(t, K.never - 0.1, 0.5) * (1 - ramp(t, K.l6end + 0.3, 0.5));
    if (neverU > 0.01) {
      nodes.push(
        <g key="never" opacity={neverU}>
          <line x1={760} y1={104} x2={720} y2={PY - PH / 2 - 8} stroke={VIOLET_LIT} strokeWidth={3} strokeDasharray="6 7" />
          <Cross x={740} y={(104 + PY - PH / 2) / 2 + 2} s={16} u={ramp(t, K.never + 0.3, 0.4)} />
        </g>,
      );
    }
  }

  // --- line 8: the proxy window ---
  const win = ramp(t, K.close - 0.1, 0.4, back) * (1 - ramp(t, K.close + 0.5, 0.3)) + ramp(t, K.keep - 0.1, 0.5, back);
  const winOp = clamp(win) * (1 - ramp(t, K.l8end + 0.5, 0.5));
  if (winOp > 0.01) {
    const wx = LAP.x + 4;
    const wy = LAP.y + 70;
    const restart = ramp(t, K.restart - 0.1, 1.2, ease.move);
    nodes.push(
      <g key="win" opacity={winOp}>
        <rect x={wx} y={wy} width={272} height={92} rx={10} fill="#020617" stroke="#94a3b8" strokeWidth={2.2} />
        <rect x={wx} y={wy} width={272} height={24} rx={10} fill="#1e293b" />
        <Txt x={wx + 14} y={wy + 62} size={22} mono anchor="start" color={TEAL_LIT} weight={600} halo={false}>
          $ replayqa proxy
        </Txt>
        <rect x={wx + 14 + 216} y={wy + 46} width={12} height={22} fill={TEAL_LIT} opacity={Math.sin(t * 6) > 0 ? 1 : 0.2} />
        {/* the close button */}
        <circle cx={wx + 256} cy={wy + 12} r={7} fill={RED} />
        {restart > 0.01 && restart < 0.99 && (
          <path d={`M ${wx + 136 + Math.cos(restart * Math.PI * 2) * 160} ${wy + 46 + Math.sin(restart * Math.PI * 2) * 70} A 160 70 0 0 1 ${wx + 136 + Math.cos(restart * Math.PI * 2 + 1.2) * 160} ${wy + 46 + Math.sin(restart * Math.PI * 2 + 1.2) * 70}`} fill="none" stroke={TEAL_LIT} strokeWidth={4} strokeLinecap="round" />
        )}
      </g>,
    );
    // the cursor that presses close
    const cur = ramp(t, K.close, 0.5, ease.move) * (1 - ramp(t, K.close + 0.9, 0.3));
    if (cur > 0.01) {
      const cx = lerp(wx + 330, wx + 258, cur);
      const cy = lerp(wy + 90, wy + 16, cur);
      nodes.push(<path key="cursor" d={`M ${cx} ${cy} l 0 26 l 7 -7 l 6 12 l 5 -2 l -6 -12 l 10 0 Z`} fill="#ffffff" stroke="#0f172a" strokeWidth={2} />);
    }
  }
  const closedLabel = ramp(t, K.disconnects, 0.4) * (1 - ramp(t, K.keep, 0.4));
  nodes.push(
    <g key="closed-l" opacity={closedLabel}>
      <Txt x={BROWSER.x + BROWSER.w / 2} y={BROWSER.y + BROWSER.h / 2 + 14} size={22} color={RED_LIT} weight={700}>
        app unreachable
      </Txt>
      <Txt x={STATUS.x} y={STATUS.y} size={24} color={RED_LIT} weight={700}>
        proxy closed
      </Txt>
    </g>,
  );
  const keepLabel = ramp(t, K.keep, 0.4) * (1 - ramp(t, K.l8end + 0.5, 0.5));
  nodes.push(
    <Txt key="keep" x={STATUS.x} y={STATUS.y} size={24} color={TEAL_LIT} weight={700} opacity={keepLabel * ramp(t, K.keep + 0.35, 0.3) * (1 - ramp(t, K.restart, 0.3))}>
      keep it open
    </Txt>,
  );
  const flag = ramp(t, K.finishes, 0.5, back) * (1 - ramp(t, K.l8end + 0.5, 0.5));
  if (flag > 0.01) {
    const fx = BROWSER.x + BROWSER.w - 20;
    const fy = BROWSER.y - 10;
    nodes.push(
      <g key="flag" opacity={clamp(flag * 2)} transform={`translate(${fx} ${fy}) scale(${flag})`}>
        <line x1={0} y1={0} x2={0} y2={-58} stroke={WHITE} strokeWidth={3} />
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={(k % 2) * 13} y={-58 + Math.floor(k / 2) * 12} width={13} height={12} fill={k === 0 || k === 3 ? WHITE : '#0f172a'} />
        ))}
        <Txt x={-14} y={-36} size={22} anchor="end" color={INK} weight={700}>
          until QA finishes
        </Txt>
      </g>,
    );
  }
  const signin = ramp(t, K.signin - 0.1, 0.4, back) * (1 - ramp(t, K.l8end + 0.5, 0.5));
  if (signin > 0.01) {
    nodes.push(
      <g key="signin" opacity={clamp(signin * 2)} transform={`translate(${LAP.x + LAP.w / 2 + 40} ${LAP.y + 52}) scale(${signin})`}>
        <rect x={-80} y={-34} width={160} height={68} rx={10} fill="#e2e8f0" stroke="#ffffff" strokeWidth={2} />
        <Txt x={0} y={-4} size={22} color="#0f172a" weight={800} halo={false}>
          sign in
        </Txt>
        <rect x={-50} y={10} width={100} height={12} rx={6} fill="#94a3b8" />
      </g>,
    );
  }
  const restartLabel = ramp(t, K.restart, 0.4) * (1 - ramp(t, K.l8end + 0.5, 0.5));
  nodes.push(
    <Txt key="restart-l2" x={STATUS.x} y={STATUS.y} size={24} color={TEAL_LIT} weight={700} opacity={restartLabel}>
      restart after sign-in
    </Txt>,
  );

  // --- line 9: a real dead endpoint ---
  const deadNote = ramp(t, K.dead, 0.5) * (1 - ramp(t, K.l9end + 0.3, 0.5));
  nodes.push(
    <Txt key="dead-note" x={800} y={206} size={26} color={INK} weight={700} opacity={deadNote}>
      a dead endpoint ≠ a wait
    </Txt>,
  );
  const deadCross = ramp(t, K.never9 + 0.1, 0.4) * (1 - ramp(t, K.reaps, 0.3));
  nodes.push(<Cross key="dead-x" x={FRPS.x + FRPS.w / 2} y={PY} s={30} u={deadCross} opacity={deadCross > 0 ? 1 : 0} />);
  const timer = ramp(t, K.timeout - 0.1, 1.0, ease.linear) * (1 - ramp(t, K.reaps, 0.3));
  if (timer > 0.01) {
    const r = 74;
    const C = 2 * Math.PI * r;
    nodes.push(
      <g key="timer">
        <circle cx={FRPS.x + FRPS.w / 2} cy={PY} r={r} fill="none" stroke="#334155" strokeWidth={6} />
        <circle cx={FRPS.x + FRPS.w / 2} cy={PY} r={r} fill="none" stroke={AMBER_LIT} strokeWidth={6} strokeDasharray={`${C * timer} ${C}`} transform={`rotate(-90 ${FRPS.x + FRPS.w / 2} ${PY})`} />
        <Txt x={FRPS.x + FRPS.w / 2} y={PY - r - 16} size={24} color={AMBER_LIT} weight={700}>
          timeout
        </Txt>
      </g>,
    );
  }
  const broom = ramp(t, K.reaps - 0.1, 0.8, ease.move);
  if (broom > 0.01 && broom < 0.99) {
    const bx = lerp(FRPS.x - 60, FRPS.x + FRPS.w + 80, broom);
    nodes.push(
      <g key="broom" opacity={bump(broom)}>
        <path d={`M ${bx} ${PY - 70} Q ${bx - 30} ${PY} ${bx} ${PY + 70}`} fill="none" stroke={WHITE} strokeWidth={6} strokeLinecap="round" />
      </g>,
    );
  }
  const reapLabel = ramp(t, K.reaps, 0.4) * (1 - ramp(t, K.l9end + 0.3, 0.5));
  nodes.push(
    <Txt key="reap-l" x={FRPS.x + FRPS.w / 2} y={BELOW + 4} size={26} color={INK} weight={700} opacity={reapLabel}>
      {t < K.nextPoll ? 'reaped' : 'reaped, then rebuilt'}
    </Txt>,
  );

  // --- line 10: two gates, one key, four verbs, nothing lost ---
  const keyU = ramp(t, K.key - 0.1, 0.8, ease.draw);
  if (keyU > 0.01) {
    nodes.push(<Thread key="key" a={{ x: RING.x + 10, y: 104 + 58 + 14 }} b={{ x: RING.x + 10, y: PY - PH / 2 - 4 }} u={keyU} color={VIOLET_LIT} width={4} />);
    nodes.push(
      <Txt key="key-l" x={RING.x + 28} y={236} size={26} anchor="start" color={VIOLET_PALE} weight={700} opacity={ramp(t, K.key + 0.3, 0.4)}>
        one project key
      </Txt>,
    );
  }
  K.verbs.forEach((at, i) => {
    const on = ramp(t, at - 0.05, 0.35);
    if (on <= 0.01) return;
    const words = ['wait', 'suspend', 'reconnect', 'resume'];
    const x = [400, 560, 740, 910][i];
    const now = 1 - ramp(t, (K.verbs[i + 1] ?? K.losing) - 0.05, 0.4) * 0.45;
    nodes.push(
      <g key={`verb${i}`} opacity={on}>
        <Glow x={x} y={BELOW - 8} r={50} color={TEAL_LIT} opacity={bump(ramp(t, at - 0.05, 0.9))} />
        <Txt x={x} y={BELOW} size={26} color={mixHex('#94a3b8', '#f1f5f9', now)} weight={700}>
          {words[i]}
        </Txt>
      </g>,
    );
  });
  // the catalog, kept beside the ring
  const cat = ramp(t, K.catalog - 0.1, 0.5, back);
  if (cat > 0.01) {
    nodes.push(
      <g key="cat" opacity={clamp(cat * 2)} transform={`translate(${RING.x + 160} 156) scale(${cat})`}>
        {[0, 1, 2].map((k) => (
          <rect key={k} x={-30 + k * 6} y={-26 + k * 10} width={56} height={34} rx={6} fill="#2e1d04" stroke={AMBER_LIT} strokeWidth={2} />
        ))}
        <Txt x={46} y={8} size={24} anchor="start" color={AMBER_LIT} weight={700}>
          catalog
        </Txt>
      </g>,
    );
  }
  const keptRec = ramp(t, K.losing + 0.6, 0.4);
  nodes.push(
    <g key="kept" opacity={keptRec}>
      <Check x={TAPE.x + TAPE.w + 22} y={TAPE.y + TAPE.h / 2} s={13} u={keptRec} width={5} />
    </g>,
  );

  return (
    <Camera {...cam}>
      <defs>
        <radialGradient id={`${ID}-cloud`} cx="0.45" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#1e293b" />
          <stop offset="1" stopColor="#0b1220" />
        </radialGradient>
      </defs>
      <CastDefs />
      {nodes}
    </Camera>
  );
}

export const vizScene = () => scene;

// Bootstrapping the Evidence Loop, chapter 4: a big loop (builder, evidence, critic, verdict) carries one claim.
// Beside it the builder's two witnesses grow, a teal tape and a sky-blue log; the critic cross-examines them, breaks
// a disposable copy, appends a refutation, and only after a fresh lap appends verified, on top of a whole history.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER_LIT,
  Builder,
  CastDefs,
  Check,
  Critic,
  Cross,
  DIM,
  Digest,
  EventLog,
  ExampleTag,
  GREEN,
  GREEN_LIT,
  Glow,
  INK,
  Lamp,
  Magnifier,
  P,
  RED,
  RED_LIT,
  SKY,
  SKY_LIT,
  Stamp,
  TEAL,
  TEAL_LIT,
  Tape,
  Txt,
  WHITE,
  back,
  bump,
  clamp,
  easeOut,
  lerp,
  mixHex,
  ramp,
  span,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const v = voice;
const D = v.duration;

const K = {
  // 0
  builder: v.on(0, 'builder'),
  claim: v.on(0, 'claim'),
  works: v.on(0, 'this exact change works'),
  enters: v.on(0, 'enters a loop'),
  alone: v.on(0, 'not allowed'),
  l0end: v.end(0),
  // 1
  finalRun: v.on(1, 'one final run'),
  browser: v.on(1, 'browser session'),
  replayRec: v.on(1, 'Replay recording'),
  backend: v.on(1, 'backend'),
  eventLog: v.on(1, 'event log'),
  offsets: v.on(1, 'offsets'),
  digest: v.on(1, 'state digest'),
  l1end: v.end(1),
  // 2
  judges: v.on(2, 'critic judges'),
  who: v.on(2, 'who checks'),
  third: v.on(2, 'every third'),
  failed: v.on(2, 'failed run'),
  progress: v.on(2, 'separate progress critic'),
  fresh: v.on(2, 'fresh session'),
  reviews: v.on(2, 'reviews the reports'),
  l2end: v.end(2),
  // 3
  takes: v.on(3, 'takes the exact recording'),
  cited: v.on(3, 'cited'),
  redrive: v.on(3, 'does not redrive'),
  hope: v.on(3, 'hope'),
  cross: v.on(3, 'cross examines'),
  l3end: v.end(3),
  // 4
  tools: v.on(4, 'Model Context Protocol tools'),
  predicts: v.on(4, 'predicts a moment'),
  panels: [v.on(4, 'console'), v.on(4, 'network'), v.on(4, 'interactions'), v.on(4, 'rendered state')],
  l4end: v.end(4),
  // 5
  replays: v.on(5, 'replays'),
  beginning: v.on(5, 'from the beginning'),
  recomputes: v.on(5, 'recomputes'),
  citedDigest: v.on(5, 'cited digest'),
  tape: v.on(5, 'The tape explains'),
  logProves: v.on(5, 'the log proves'),
  l5end: v.end(5),
  // 6
  sensitivity: v.on(6, 'sensitivity'),
  input: v.on(6, 'changes an input'),
  sabotages: v.on(6, 'sabotages'),
  copy: v.on(6, 'disposable copy'),
  detector: v.on(6, 'supposed detector'),
  green: v.on(6, 'stays green'),
  cannot: v.on(6, 'cannot protect'),
  l6end: v.end(6),
  // 7
  refutation: v.on(7, 'refutation'),
  appended: v.on(7, 'appended'),
  notEdited: v.on(7, 'not edited'),
  receives: v.on(7, 'receives'),
  context: v.on(7, 'new context'),
  reworks: v.on(7, 'reworks'),
  freshRun: v.on(7, 'fresh final run'),
  old: v.on(7, 'old evidence'),
  l7end: v.end(7),
  // 8
  lap: v.on(8, 'fresh lap'),
  both: v.on(8, 'both witnesses'),
  goRed: v.on(8, 'proves it can go red'),
  red: v.on(8, 'red'),
  verified: v.on(8, 'append verified'),
  history: v.on(8, 'history'),
  l8end: v.end(8),
};

// ---------------------------------------------------------------------------
// The loop
// ---------------------------------------------------------------------------
const RING = { x: 380, y: 292, r: 176 };
const at = (deg: number, rr = RING.r) => ({ x: RING.x + Math.cos((deg * Math.PI) / 180) * rr, y: RING.y + Math.sin((deg * Math.PI) / 180) * rr });
const STATIONS = [
  { name: 'builder', deg: -90, lx: 0, ly: -34, anchor: 'middle' as const },
  { name: 'evidence', deg: 0, lx: 30, ly: 9, anchor: 'start' as const },
  { name: 'critic', deg: 90, lx: 34, ly: 26, anchor: 'start' as const },
  { name: 'verdict', deg: 180, lx: -30, ly: 9, anchor: 'end' as const },
];

// The witnesses on the right
const TAPE = { x: 680, y: 142, w: 520, h: 60 };
const LOG = { x: 700, y: 338, cw: 96, h: 58 };
const LOG_CELLS = ['128', '129', '130'];
const DIGEST_X = LOG.x + 3 * (LOG.cw + 8) + 44;
// the verification log (lines 7-8)
const LEDGER = { x: 724, y: 108, w: 480, row: 84 };
const ledgerRow = (i: number) => LEDGER.y + 92 + i * LEDGER.row;

const CAM_ZOOM: CameraState = { x: 930, y: 282, k: 1.22 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, CAM_ZOOM, { at: K.takes - 0.6, dur: 1.4, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: K.l5end + 0.4, dur: 1.4, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

/** where the claim token is on the ring, in degrees (-90 is the builder, clockwise) */
function tokenDeg(t: number): number {
  let d = -90;
  d = lerp(d, -52, ramp(t, K.enters, 1.0, ease.move));
  d = lerp(d, 0, ramp(t, K.l1end + 0.2, 0.7, ease.move));
  d = lerp(d, 90, ramp(t, K.judges - 0.2, 0.8, ease.move));
  d = lerp(d, 180, ramp(t, K.refutation - 0.2, 0.9, ease.move));
  d = lerp(d, 270, ramp(t, K.receives, 1.8, ease.move));
  d = lerp(d, 270 + 270, ramp(t, K.lap - 0.2, K.verified - K.lap + 0.2, ease.move));
  return d;
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const cam = s.get(scene.cam);
  const nodes: ReactNode[] = [];
  const under: ReactNode[] = [];
  const zoomed = ramp(t, K.takes - 0.6, 1.0) * (1 - ramp(t, K.l5end + 0.6, 1.0));

  // ===== the loop =====
  const draw = ramp(t, 0, 1.2, ease.draw);
  const C = 2 * Math.PI * RING.r;
  const flow = -t * 30;
  nodes.push(
    <g key="ring">
      <Glow x={RING.x} y={RING.y} r={RING.r + 60} color="#94a3b8" opacity={0.25} />
      <circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke="#1e293b" strokeWidth={30} strokeDasharray={`${C * draw} ${C}`} transform={`rotate(-90 ${RING.x} ${RING.y})`} />
      <circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke="#475569" strokeWidth={30} opacity={0.35} strokeDasharray={`${C * draw} ${C}`} transform={`rotate(-90 ${RING.x} ${RING.y})`} />
      <circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke="#cbd5e1" strokeWidth={4} strokeDasharray="6 22" strokeDashoffset={flow} opacity={0.55 * draw} />
      <circle cx={RING.x} cy={RING.y} r={RING.r + 15} fill="none" stroke="#64748b" strokeWidth={1.5} opacity={0.6 * draw} />
      <circle cx={RING.x} cy={RING.y} r={RING.r - 15} fill="none" stroke="#64748b" strokeWidth={1.5} opacity={0.6 * draw} />
    </g>,
  );
  // stations
  const critLit = ramp(t, K.judges - 0.1, 0.5);
  STATIONS.forEach((st, i) => {
    const u = ramp(t, 0.2 + i * 0.25, 0.5, back);
    if (u <= 0.01) return;
    const p = at(st.deg);
    const lit = i === 0 ? bump(ramp(t, K.finalRun - 0.1, 1.2)) + bump(ramp(t, K.reworks - 0.1, 1.6)) : i === 2 ? critLit : i === 3 ? bump(ramp(t, K.refutation, 1.4)) + bump(ramp(t, K.verified, 1.4)) : 0;
    nodes.push(
      <g key={st.name} opacity={clamp(u * 2)}>
        <Glow x={p.x} y={p.y} r={70} color={i === 3 ? AMBER_LIT : WHITE} opacity={lit} />
        <circle cx={p.x} cy={p.y} r={24 * u} fill="#0f172a" stroke={WHITE} strokeWidth={3} />
        <Txt x={p.x + st.lx} y={p.y + st.ly} size={28} anchor={st.anchor} color={INK} weight={700} opacity={i === 1 ? 1 : 1 - zoomed}>
          {st.name}
        </Txt>
      </g>,
    );
  });
  nodes.push(<Builder key="b" x={at(-90).x} y={at(-90).y} r={15} opacity={ramp(t, 0.3, 0.5)} glow={bump(ramp(t, K.reworks - 0.1, 1.6))} />);
  // the critic stays at its station except while it goes to fetch the tape
  const fetch = ramp(t, K.takes - 0.2, 1.4, ease.move) * (1 - ramp(t, K.l5end + 0.4, 1.2, ease.move));
  const critHome = at(90);
  const critAway = { x: TAPE.x + TAPE.w * 0.62, y: TAPE.y + TAPE.h + 70 };
  const cx = lerp(critHome.x, critAway.x, fetch);
  const cy = lerp(critHome.y, critAway.y, fetch) - bump(fetch) * 60;
  nodes.push(<Critic key="c" x={cx} y={cy} r={15} opacity={ramp(t, 0.8, 0.5)} glow={critLit * 0.6} />);
  // "who checks the critic?"
  const who = ramp(t, K.who, 0.4) * (1 - ramp(t, K.third, 0.4));
  nodes.push(
    <Txt key="who" x={critHome.x - 40} y={critHome.y + 10} size={34} anchor="end" color={AMBER_LIT} weight={800} opacity={who}>
      ?
    </Txt>,
  );

  // ===== the claim token =====
  const tokIn = ramp(t, K.claim - 0.1, 0.5, back);
  if (tokIn > 0.01) {
    const deg = tokenDeg(t);
    const onRing = ramp(t, K.enters, 0.6);
    const ring = at(deg);
    const above = { x: at(-90).x, y: at(-90).y - 74 };
    const p = { x: lerp(above.x, ring.x, onRing), y: lerp(above.y, ring.y, onRing) };
    // red while it carries the failed prediction home
    const redness = ramp(t, K.refutation, 0.4) * (1 - ramp(t, K.reworks, 0.5));
    const col = mixHex('#f8fafc', '#f87171', redness);
    // the claim's words ride with it while the claim is the subject
    const words = ramp(t, K.works - 0.1, 0.4) * (1 - ramp(t, K.l1end, 0.5));
    const failedWords = ramp(t, K.receives - 0.1, 0.4) * (1 - ramp(t, K.reworks, 0.5));
    const outward = { x: (p.x - RING.x) / RING.r, y: (p.y - RING.y) / RING.r };
    // slots for its evidence, either side along the ring (line 0 on)
    const slots = ramp(t, K.alone, 0.5) * (1 - ramp(t, K.l1end + 0.4, 0.5));
    if (slots > 0.01) {
      const filled = [ramp(t, K.replayRec, 0.5), ramp(t, K.digest, 0.5)];
      [-1, 1].forEach((sd, k) => {
        const q = at(deg + sd * 13);
        nodes.push(
          <g key={`slot${k}`} opacity={slots}>
            <rect x={q.x - 17} y={q.y - 17} width={34} height={34} rx={8} fill={filled[k] > 0.5 ? (k === 0 ? '#0f524e' : '#0c4a6e') : '#0f172a'} stroke={k === 0 ? TEAL_LIT : SKY_LIT} strokeWidth={2.4} strokeDasharray={filled[k] > 0.5 ? undefined : '5 4'} />
            {filled[k] > 0.5 && k === 0 && <Tape x={q.x - 12} y={q.y - 9} w={24} h={18} />}
            {filled[k] > 0.5 && k === 1 && <Digest x={q.x} y={q.y} s={22} seed={5} />}
          </g>,
        );
      });
    }
    nodes.push(
      <g key="token" opacity={clamp(tokIn * 2)}>
        <Glow x={p.x} y={p.y} r={52} color={col} opacity={0.9} />
        <circle cx={p.x} cy={p.y} r={15 * tokIn} fill={col} stroke="#0f172a" strokeWidth={3} />
      </g>,
    );
    const lx = p.x + outward.x * 60;
    const ly = p.y + outward.y * 56;
    nodes.push(
      <g key="claim-words" opacity={words}>
        <rect x={lx - 158} y={ly - 24} width={316} height={46} rx={23} fill="#0f172a" stroke="#e2e8f0" strokeWidth={2} />
        <Txt x={lx} y={ly + 8} size={24} color={INK} weight={700} halo={false}>
          this exact change works
        </Txt>
      </g>,
    );
    nodes.push(
      <Txt key="claim-l" x={lx} y={ly - 36} size={24} color={DIM} weight={600} opacity={ramp(t, K.claim, 0.4) * (1 - ramp(t, K.enters - 0.2, 0.4))}>
        a claim
      </Txt>,
    );
    nodes.push(
      <Txt key="failed-w" x={Math.max(150, p.x)} y={p.y + lerp(-40, 52, clamp((RING.y - p.y) / 120))} size={24} anchor="middle" color={RED_LIT} weight={700} opacity={failedWords}>
        failed prediction
      </Txt>,
    );
  }
  // the final-run button at the builder
  const btn = ramp(t, K.finalRun - 0.3, 0.4) * (1 - ramp(t, K.l1end, 0.5));
  if (btn > 0.01) {
    const press = bump(ramp(t, K.finalRun + 0.1, 0.4));
    const b = { x: at(-90).x - 140, y: at(-90).y };
    nodes.push(
      <g key="btn" opacity={btn} transform={`translate(${b.x} ${b.y}) scale(${1 - press * 0.12})`}>
        <rect x={-72} y={-24} width={144} height={48} rx={24} fill={mixHex('#134e4a', '#2dd4bf', press)} stroke={TEAL_LIT} strokeWidth={2.4} />
        <Txt x={0} y={8} size={24} color={WHITE} weight={800} halo={false}>
          final run
        </Txt>
      </g>,
    );
  }

  // ===== line 2: three failed runs and the progress critic =====
  const failOut = ramp(t, K.l2end + 0.2, 0.5);
  [0, 1, 2].forEach((k) => {
    const u = ramp(t, K.third + k * 0.5, 0.4, back);
    if (u <= 0.01 || failOut >= 0.99) return;
    const p = at(118 + k * 20, RING.r + 46);
    nodes.push(<Cross key={`fx${k}`} x={p.x} y={p.y} s={12} u={u} opacity={1 - failOut} width={6} />);
  });
  nodes.push(
    <Txt key="fx-l" x={at(140, RING.r + 46).x - 34} y={at(140, RING.r + 46).y + 42} size={24} anchor="middle" color={RED_LIT} weight={700} opacity={ramp(t, K.failed, 0.4) * (1 - failOut)}>
      third failed run
    </Txt>,
  );
  const pc = ramp(t, K.progress - 0.1, 0.6, back) * (1 - failOut);
  if (pc > 0.01) {
    const p = { x: 70, y: 96 };
    nodes.push(
      <g key="pc" opacity={clamp(pc * 2)}>
        <Critic x={p.x} y={p.y} r={18} glow={0.6} />
        <Txt x={p.x + 34} y={p.y - 6} size={26} anchor="start" color={INK} weight={700}>
          progress critic
        </Txt>
        <Txt x={p.x + 34} y={p.y + 22} size={22} anchor="start" color={DIM} weight={600} opacity={ramp(t, K.fresh, 0.4)}>
          fresh, read-only
        </Txt>
        {[0, 1, 2].map((k) => {
          const u = ramp(t, K.reviews + k * 0.15, 0.4, easeOut);
          return (
            <g key={k} opacity={u} transform={`translate(${p.x - 30 + k * 26} ${p.y + 46 + (1 - u) * 20})`}>
              <rect x={0} y={0} width={44} height={56} rx={5} fill="#e2e8f0" stroke="#ffffff" strokeWidth={1.5} />
              {[0, 1, 2].map((r) => (
                <rect key={r} x={7} y={10 + r * 12} width={30} height={5} rx={2} fill={r === 0 ? RED : '#94a3b8'} />
              ))}
            </g>
          );
        })}
      </g>,
    );
  }

  // ===== the witnesses on the right =====
  const toLedger = ramp(t, K.refutation - 0.6, 1.0, ease.move);
  const row0 = ledgerRow(0);
  // the tape
  const tapeLen = ramp(t, K.browser - 0.1, 1.8, ease.linear);
  if (tapeLen > 0.01) {
    const x = lerp(TAPE.x, LEDGER.x + 130, toLedger);
    const y = lerp(TAPE.y, row0 - 16, toLedger);
    const w = lerp(TAPE.w, 120, toLedger);
    const h = lerp(TAPE.h, 32, toLedger);
    const head = ramp(t, K.tools + 1.0, K.predicts - K.tools - 0.6, ease.move);
    const frozen = ramp(t, K.cross, 0.4) * (1 - ramp(t, K.l3end + 0.4, 0.4));
    const glow = Math.max(ramp(t, K.cited - 0.2, 0.4) * (1 - ramp(t, K.redrive, 0.4)), span(t, K.tape - 0.1, K.l5end + 0.3, 0.4), bump(ramp(t, K.both - 0.1, 1.2)) * 0);
    nodes.push(
      <g key="tape">
        <Tape x={x} y={y} w={w} h={h} len={tapeLen} offset={tapeLen < 1 ? -t * 40 : 0} head={head > 0.01 && toLedger < 0.5 ? 0.62 * head : -1} glow={glow} frozen={frozen * 0.5} />
        <Txt x={TAPE.x} y={TAPE.y - 18} size={26} anchor="start" color={TEAL_LIT} weight={700} opacity={ramp(t, K.replayRec - 0.1, 0.4) * (1 - toLedger) * (1 - span(t, K.takes, K.l3end + 0.3, 0.3)) * (1 - span(t, K.predicts - 0.3, K.l4end + 0.3, 0.3))}>
          browser → Replay recording
        </Txt>
        <Txt x={TAPE.x} y={TAPE.y - 18} size={26} anchor="start" color={TEAL_LIT} weight={700} opacity={span(t, K.cited - 0.1, K.l3end + 0.3, 0.3)}>
          the recording the builder cited
        </Txt>
        <Txt x={TAPE.x + TAPE.w} y={TAPE.y + TAPE.h + 34} size={24} anchor="end" color={TEAL_LIT} weight={700} opacity={span(t, K.tape - 0.1, K.l5end + 0.3, 0.4)}>
          explains the browser
        </Txt>
      </g>,
    );
  }
  // a fresh rerun that the critic does not do
  const ghost = ramp(t, K.redrive - 0.1, 0.5) * (1 - ramp(t, K.cross - 0.3, 0.5));
  if (ghost > 0.01) {
    nodes.push(
      <g key="ghost" opacity={ghost}>
        <Tape x={TAPE.x} y={TAPE.y + TAPE.h + 36} w={TAPE.w * 0.5} h={44} dashed />
        <Txt x={TAPE.x + TAPE.w * 0.25} y={TAPE.y + TAPE.h + 65} size={24} color={DIM} weight={700} halo={false}>
          a fresh rerun
        </Txt>
        <Cross x={TAPE.x + TAPE.w * 0.25} y={TAPE.y + TAPE.h + 58} s={34} u={ramp(t, K.redrive + 0.5, 0.5)} />
      </g>,
    );
  }
  // the magnifier over the frozen tape
  const mag = ramp(t, K.cross, 0.5) * (1 - ramp(t, K.l3end + 0.4, 0.4));
  if (mag > 0.01) {
    const mx = TAPE.x + TAPE.w * (0.4 + 0.1 * Math.sin(t * 1.3));
    nodes.push(<Magnifier key="mag" x={mx} y={TAPE.y + TAPE.h / 2} r={44} opacity={mag} angle={50} />);
  }
  // line 4: predict a moment, then four views around it
  const pinU = ramp(t, K.predicts - 0.05, 0.5, back) * (1 - ramp(t, K.l4end + 0.3, 0.5));
  if (pinU > 0.01) {
    const px = TAPE.x + TAPE.w * 0.62;
    nodes.push(
      <g key="pred" opacity={clamp(pinU * 2)}>
        <g transform={`translate(${px - 150} ${TAPE.y - 70}) scale(${pinU})`}>
          <rect x={0} y={-24} width={136} height={44} rx={10} fill="#fef3c7" stroke={AMBER_LIT} strokeWidth={2} />
          <Txt x={68} y={6} size={22} color="#422006" weight={800} halo={false}>
            prediction
          </Txt>
        </g>
        <line x1={px - 14} y1={TAPE.y - 70} x2={px} y2={TAPE.y - 6} stroke={AMBER_LIT} strokeWidth={3} />
        <circle cx={px} cy={TAPE.y - 6} r={7} fill={AMBER_LIT} />
      </g>,
    );
    const NAMES = ['console', 'network', 'clicks', 'render'];
    K.panels.forEach((pa, i) => {
      const u = ramp(t, pa - 0.1, 0.5, back);
      if (u <= 0.01) return;
      const bx = TAPE.x + 76 + i * 130;
      const by = TAPE.y + TAPE.h + 116;
      nodes.push(
        <g key={`pan${i}`} opacity={clamp(u * 2) * (1 - ramp(t, K.l4end + 0.3, 0.5))}>
          <line x1={px} y1={TAPE.y + TAPE.h} x2={bx + 58} y2={by} stroke={AMBER_LIT} strokeWidth={2} opacity={0.6} />
          <g transform={`translate(${bx} ${by}) scale(${u})`}>
            <rect x={0} y={0} width={116} height={86} rx={10} fill="#111827" stroke="#94a3b8" strokeWidth={2} />
            <PanelIcon kind={i} x={58} y={32} />
            <Txt x={58} y={72} size={22} color={INK} weight={700} halo={false}>
              {NAMES[i]}
            </Txt>
          </g>
        </g>,
      );
    });
  }
  // the event log
  const logIn = (i: number) => ramp(t, i === 0 ? K.eventLog : K.offsets + (i - 1) * 0.35, 0.5);
  const logAway = span(t, K.tools - 0.3, K.l4end + 0.6, 0.5); // out of the way while the four views are open
  const sweep = ramp(t, K.beginning - 0.05, K.recomputes - K.beginning + 0.1, ease.linear);
  if (logIn(0) > 0.01) {
    const op = (1 - logAway) * (1 - toLedger);
    const cells = LOG_CELLS.map((c, i) => ({ top: c, u: logIn(i), lit: sweep > 0 && sweep < 1.01 ? clamp(1 - Math.abs(sweep * 3.3 - (i + 0.8))) : 0 }));
    const recomputed = ramp(t, K.recomputes, 0.7, back);
    const match = ramp(t, K.citedDigest + 0.4, 0.5);
    nodes.push(
      <g key="log" opacity={op}>
        <EventLog x={LOG.x} y={LOG.y} cw={LOG.cw} h={LOG.h} cells={cells} topSize={24} />
        <Digest x={DIGEST_X} y={LOG.y + LOG.h / 2} s={58} seed={9} opacity={ramp(t, K.digest - 0.1, 0.5)} lit={match} />
        <Txt x={DIGEST_X} y={LOG.y - 12} size={22} color={SKY_LIT} weight={700} opacity={ramp(t, K.digest, 0.4) * (1 - ramp(t, K.replays, 0.3)) + ramp(t, K.recomputes, 0.4)}>
          {t < K.replays ? 'digest' : 'cited'}
        </Txt>
        {recomputed > 0.01 && (
          <g>
            <Digest x={DIGEST_X + 116} y={LOG.y + LOG.h / 2} s={58} seed={9} opacity={clamp(recomputed * 2)} lit={match} />
            <Txt x={DIGEST_X + 116} y={LOG.y - 12} size={22} color={SKY_LIT} weight={700}>
              recomputed
            </Txt>
            <Txt x={DIGEST_X + 58} y={LOG.y + LOG.h / 2 + 10} size={30} color={GREEN_LIT} weight={800} opacity={match}>
              =
            </Txt>
            <Check x={DIGEST_X + 58} y={LOG.y + LOG.h + 30} s={14} u={match} width={5} />
          </g>
        )}
        <Txt x={LOG.x} y={LOG.y + LOG.h + 40} size={24} anchor="start" color={SKY_LIT} weight={700} opacity={ramp(t, K.backend, 0.4) * (1 - span(t, K.replays - 0.4, K.l5end + 0.3, 0.3))}>
          backend → event log + digest
        </Txt>
        <Txt x={LOG.x} y={LOG.y + LOG.h + 40} size={24} anchor="start" color={SKY_LIT} weight={700} opacity={span(t, K.logProves - 0.1, K.l5end + 0.3, 0.4)}>
          proves the state
        </Txt>
        <ExampleTag x={LOG.x} y={LOG.y + LOG.h + 70} text="example offsets, made up" opacity={ramp(t, K.offsets, 0.4)} />
        {/* the replay head, from offset -1 */}
        {sweep > 0.001 && sweep < 1 && (
          <g>
            <line x1={lerp(LOG.x - 30, LOG.x + 3 * (LOG.cw + 8), sweep)} y1={LOG.y - 40} x2={lerp(LOG.x - 30, LOG.x + 3 * (LOG.cw + 8), sweep)} y2={LOG.y + LOG.h + 10} stroke={WHITE} strokeWidth={3} />
            <circle cx={lerp(LOG.x - 30, LOG.x + 3 * (LOG.cw + 8), sweep)} cy={LOG.y - 40} r={7} fill={WHITE} />
          </g>
        )}
        <g opacity={span(t, K.beginning - 0.1, K.l5end + 0.3, 0.3)}>
          <line x1={LOG.x - 30} y1={LOG.y - 6} x2={LOG.x - 30} y2={LOG.y + LOG.h + 6} stroke={WHITE} strokeWidth={3} strokeDasharray="4 4" />
          <Txt x={LOG.x - 40} y={LOG.y + LOG.h / 2 + 8} size={22} mono anchor="end" color={INK} weight={700}>
            -1
          </Txt>
          <Txt x={LOG.x - 40} y={LOG.y + LOG.h / 2 + 34} size={20} anchor="end" color={DIM} weight={600}>
            start
          </Txt>
        </g>
      </g>,
    );
  }

  // ===== line 6: sensitivity, inside the loop =====
  const rigIn = ramp(t, K.sensitivity - 0.2, 0.6) * (1 - ramp(t, K.l6end + 0.3, 0.5));
  const rig2 = ramp(t, K.lap, 0.5);
  const rigOp = Math.max(rigIn, rig2);
  if (rigOp > 0.01) {
    const peel = ramp(t, K.sabotages - 0.1, 0.8, ease.move);
    const notch = ramp(t, K.copy + 0.3, 0.4);
    const o = { x: RING.x - 66, y: RING.y - 10 };
    const dup = { x: lerp(o.x, RING.x + 52, rig2 > 0.5 ? 1 : peel), y: o.y + 20 };
    const goesRed = ramp(t, K.red - 0.1, 0.3);
    const lampCol = goesRed > 0.5 ? RED : GREEN;
    nodes.push(
      <g key="rig" opacity={rigOp}>
        <Txt x={RING.x} y={RING.y - 92} size={26} color={INK} weight={700} opacity={rigIn * ramp(t, K.sensitivity, 0.4)}>
          sensitivity
        </Txt>
        <CodeCard x={o.x} y={o.y} label="the change" faded={0} />
        <CodeCard x={dup.x} y={dup.y} label="a copy" faded={0.4} notch={rig2 > 0.5 ? 1 : notch} labelOp={rig2 > 0.5 ? 1 : clamp(peel * 2 - 0.6)} />
        <Lamp x={dup.x} y={dup.y + 84} r={13} color={lampCol} on={ramp(t, K.detector - 0.1, 0.4) + rig2} />
        <Txt x={dup.x + 26} y={dup.y + 92} size={22} anchor="start" color={goesRed > 0.5 ? RED_LIT : GREEN_LIT} weight={700} opacity={ramp(t, K.detector, 0.4) * rigIn + goesRed}>
          {goesRed > 0.5 ? 'goes red' : 'detector'}
        </Txt>
      </g>,
    );
    // the refuted stamp: a detector that stays green cannot protect the claim
    const st = ramp(t, K.cannot - 0.1, 0.5) * (1 - ramp(t, K.l6end + 0.3, 0.5));
    if (st > 0.01) nodes.push(<Stamp key="st6" x={RING.x + 52} y={RING.y + 12} kind="refuted" u={st} size={0.7} rot={-10} />);
  }

  // ===== lines 7-8: the verification log =====
  const ledgerIn = ramp(t, K.refutation - 0.5, 0.8, ease.move);
  if (ledgerIn > 0.01) {
    const rows = [
      { at: K.refutation - 0.5, kind: 'evidence' as const, label: 'run 1: evidence' },
      { at: K.appended - 0.1, kind: 'refuted' as const, label: '' },
      { at: K.freshRun - 0.1, kind: 'evidence' as const, label: 'run 2: fresh evidence' },
      { at: K.verified - 0.1, kind: 'verified' as const, label: '' },
    ];
    const h = 56 + LEDGER.row * Math.max(1, rows.reduce((n, r) => n + ramp(t, r.at, 0.6, ease.move), 0));
    const histGlow = bump(ramp(t, K.history - 0.1, 1.6));
    under.push(
      <g key="ledger" opacity={ledgerIn}>
        {histGlow > 0.01 && <rect x={LEDGER.x - 16} y={LEDGER.y - 16} width={LEDGER.w + 32} height={h + 32} rx={24} fill={GREEN} opacity={0.12 * histGlow} />}
        <rect x={LEDGER.x} y={LEDGER.y} width={LEDGER.w} height={h} rx={16} fill={`url(#${P}-panel)`} stroke="#475569" strokeWidth={2} />
        <Txt x={LEDGER.x + 22} y={LEDGER.y + 36} size={26} anchor="start" color={INK} weight={700}>
          verification log
        </Txt>
        {rows.map((r, i) => {
          const u = ramp(t, r.at, 0.6, ease.move);
          if (u <= 0.01) return null;
          const y = ledgerRow(i) + 22;
          const glowOld = i === 0 ? bump(ramp(t, K.old - 0.1, 1.4)) : i === 2 ? bump(ramp(t, K.both - 0.1, 1.4)) : 0;
          return (
            <g key={i} opacity={clamp(u * 2)} transform={`translate(0 ${(1 - u) * 30})`}>
              <line x1={LEDGER.x + 16} y1={y - 42} x2={LEDGER.x + LEDGER.w - 16} y2={y - 42} stroke="#334155" strokeWidth={1.5} />
              {glowOld > 0.01 && <rect x={LEDGER.x + 10} y={y - 38} width={LEDGER.w - 20} height={LEDGER.row - 8} rx={10} fill={TEAL} opacity={0.18 * glowOld} />}
              {r.kind === 'evidence' ? (
                <g>
                  {i === 2 && <Tape x={LEDGER.x + 130} y={y - 16} w={120} h={32} />}
                  <rect x={LEDGER.x + 270} y={y - 16} width={34} height={32} rx={6} fill={`url(#${P}-cell)`} stroke={SKY} strokeWidth={2} />
                  <rect x={LEDGER.x + 310} y={y - 16} width={34} height={32} rx={6} fill={`url(#${P}-cell)`} stroke={SKY} strokeWidth={2} />
                  <Digest x={LEDGER.x + 370} y={y} s={32} seed={i === 2 ? 13 : 9} />
                  <Txt x={LEDGER.x + 22} y={y + 8} size={22} anchor="start" color={DIM} weight={700}>
                    {i === 0 ? 'run 1' : 'run 2'}
                  </Txt>
                </g>
              ) : (
                <Stamp x={LEDGER.x + LEDGER.w / 2} y={y} kind={r.kind} u={u} size={0.85} rot={r.kind === 'refuted' ? -4 : -3} />
              )}
            </g>
          );
        })}
      </g>,
    );
    const note = ramp(t, K.notEdited, 0.4) * (1 - ramp(t, K.l7end + 0.3, 0.5));
    nodes.push(
      <Txt key="note7" x={LEDGER.x + LEDGER.w / 2} y={ledgerRow(2) + 30} size={24} color={DIM} weight={700} opacity={note * (1 - ramp(t, K.freshRun - 0.3, 0.3))}>
        appended, never edited
      </Txt>,
    );
    const hist = ramp(t, K.history - 0.1, 0.5);
    nodes.push(
      <Txt key="hist" x={LEDGER.x + LEDGER.w / 2} y={LEDGER.y + h + 44} size={28} color="#bbf7d0" weight={800} opacity={hist}>
        a history, not a green light
      </Txt>,
    );
  }

  return (
    <Camera {...cam}>
      <CastDefs />
      {under}
      {nodes}
    </Camera>
  );
}

function CodeCard({ x, y, label, faded, notch = 0, labelOp = 1 }: { x: number; y: number; label: string; faded: number; notch?: number; labelOp?: number }) {
  return (
    <g opacity={1 - faded * 0.35}>
      <rect x={x - 46} y={y - 36} width={92} height={72} rx={8} fill="#111827" stroke={faded > 0 ? '#94a3b8' : WHITE} strokeWidth={2.2} strokeDasharray={faded > 0 ? '6 5' : undefined} />
      {[0, 1, 2, 3].map((k) => (
        <rect key={k} x={x - 34} y={y - 24 + k * 13} width={[52, 64, 40, 58][k]} height={6} rx={3} fill={k === 2 && notch > 0.5 ? RED_LIT : '#94a3b8'} />
      ))}
      {notch > 0.01 && <path d={`M ${x + 46} ${y - 12} l -14 12 l 14 12`} fill="#0a0e1a" stroke={RED_LIT} strokeWidth={3} opacity={notch} />}
      <Txt x={x} y={y - 46} size={20} color={DIM} weight={700} opacity={labelOp}>
        {label}
      </Txt>
    </g>
  );
}

function PanelIcon({ kind, x, y }: { kind: number; x: number; y: number }) {
  if (kind === 0)
    return (
      <Txt x={x} y={y + 8} size={22} mono color={TEAL_LIT} weight={800} halo={false}>
        {'>_'}
      </Txt>
    );
  if (kind === 1)
    return (
      <g stroke={SKY_LIT} strokeWidth={3} strokeLinecap="round" fill="none">
        <path d={`M ${x - 16} ${y - 6} h 26 m -7 -6 l 7 6 l -7 6`} />
        <path d={`M ${x + 16} ${y + 8} h -26 m 7 -6 l -7 6 l 7 6`} />
      </g>
    );
  if (kind === 2) return <path d={`M ${x - 6} ${y - 14} l 0 26 l 7 -7 l 6 12 l 5 -2 l -6 -12 l 10 0 Z`} fill={WHITE} />;
  return (
    <g>
      <rect x={x - 18} y={y - 14} width={36} height={28} rx={4} fill="none" stroke={AMBER_LIT} strokeWidth={2.4} />
      <rect x={x - 12} y={y - 8} width={14} height={16} rx={2} fill={AMBER_LIT} opacity={0.7} />
    </g>
  );
}

export const vizScene = () => scene;

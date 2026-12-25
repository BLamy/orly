// Electric Agents, chapter 3: the agent is a dark ring above its tape. Nothing runs between wakes;
// a wake entry is written to the tape first, then the handler runs fresh, reads back, and sleeps.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Block,
  Bracket,
  Cross,
  DIM,
  EV,
  INK,
  MONO,
  READER,
  RIGHT,
  Strike,
  TABLE,
  TROUBLE,
  TablePanel,
  Tape,
  TapeDefs,
  Txt,
  WakeEntry,
  clamp,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'electric-agents-3';

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const RC = { x: 640, y: 196 };
const RR = 122; // ring centre-line radius
const RW = 38; // ring thickness
const TY = 420;
const TH = 80;
const TX0 = 50;
const TX1 = 1188;
const SW = 56;
const sx = (i: number): number => 70 + i * 64; // slot left edge
const scx = (i: number): number => sx(i) + SW / 2;
const offX = (o: number): number => sx(o) - 4; // the boundary where offset o starts
const HISTORY: (keyof typeof EV)[] = ['inbox', 'run', 'step', 'text', 'tool', 'text', 'text', 'step', 'text', 'tool', 'text', 'text'];
const WAKE_Y = TY - TH / 2 - 20; // wake entries sit pinned along the tape's top edge
const RIGHT_COL = 830;

const LIGHTNING = (x0: number, y0: number, x1: number, y1: number): string => {
  const n = 7;
  let d = `M${x0} ${y0}`;
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const jx = (i % 2 ? 1 : -1) * 26;
    const jy = (i % 2 ? -1 : 1) * 14;
    d += `L${lerp(x0, x1, u) + jx} ${lerp(y0, y1, u) + jy}`;
  }
  return d + `L${x1} ${y1}`;
};
const BOLT_FROM = { x: 1210, y: 50 };
const BOLT_TO = { x: RC.x + RR * 0.8, y: RC.y - RR * 0.6 };

// seven wake sources, around the ring
const SOURCES = [
  { word: 'a message', text: 'message', x: RIGHT_COL, y: 96, side: 1 },
  { word: 'child', text: 'child finishes', x: RIGHT_COL + 20, y: 168, side: 1 },
  { word: 'observed', text: 'observed entity', x: RIGHT_COL + 20, y: 240, side: 1 },
  { word: 'shared', text: 'shared state', x: RIGHT_COL, y: 312, side: 1 },
  { word: 'schedule', text: 'schedule', x: 450, y: 110, side: -1 },
  { word: 'webhook', text: 'webhook', x: 430, y: 210, side: -1 },
  { word: 'Postgres', text: 'Postgres row via sync', x: 450, y: 310, side: -1 },
];

const THREATS = [
  { word: 'restarts', text: 'restarts', y: 130 },
  { word: 'network', text: 'network blips', y: 210 },
  { word: 'crashes', text: 'crashes', y: 290 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const up = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.45) => tl.tween(c, 0, { at, dur, ease: ease.move });

  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const lit = ch('lit'); // how awake the ring is
  const flash = ch('flash'); // short bursts of light

  // line 0: nothing runs
  const name = ch('name');
  up(name, 0.2, 0.6);
  const no = [ch('no0'), ch('no1'), ch('no2')];
  const noX = [ch('nx0'), ch('nx1'), ch('nx2')];
  [['no process', 'process'], ['No loop', 'spinning'], ['no memory', 'held']].forEach(([w, x], i) => {
    up(no[i], voice.on(0, w) - 0.1, 0.45);
    tl.tween(noX[i], 1, { at: voice.after(0, x) - 0.1, dur: 0.4, ease: ease.move });
  });
  no.forEach((c) => down(c, voice.end(0) + 0.3));
  const rest = ch('rest');
  up(rest, voice.on(0, 'its stream'), 0.8);
  down(rest, voice.end(0) + 0.4);
  const tglow = ch('tglow');
  tl.tween(tglow, 0.7, { at: voice.on(0, 'its stream'), dur: 0.8, ease: ease.enter });
  tl.tween(tglow, 0, { at: voice.end(0) + 0.6, dur: 0.8, ease: ease.move });

  // line 1: a wake from outside
  const bolt1 = ch('bolt1');
  tl.tween(bolt1, 1, { at: voice.on(1, 'Wakes') - 0.15, dur: 0.9, ease: ease.linear });
  tl.tween(flash, 1, { at: voice.on(1, 'Wakes'), dur: 0.15, ease: ease.enter });
  tl.tween(flash, 0, { at: voice.on(1, 'Wakes') + 0.2, dur: 1.4, ease: ease.move });
  const wakeLbl = ch('wakeLbl');
  up(wakeLbl, voice.on(1, 'Wakes'));
  const callLbl = ch('callLbl');
  up(callLbl, voice.on(1, 'one invocation'));
  const outLbl = ch('outLbl');
  up(outLbl, voice.on(1, 'triggered'));
  const bolt2 = ch('bolt2');
  tl.tween(bolt2, 1, { at: voice.on(1, 'outside') - 0.15, dur: 0.9, ease: ease.linear });
  tl.tween(flash, 1, { at: voice.on(1, 'outside'), dur: 0.15, ease: ease.enter });
  tl.tween(flash, 0, { at: voice.on(1, 'outside') + 0.2, dur: 1.2, ease: ease.move });
  [wakeLbl, callLbl, outLbl].forEach((c) => down(c, voice.end(1) + 0.3));
  down(name, voice.at(2) - 0.3, 0.4);

  // line 2: seven sources
  const seven = ch('seven');
  up(seven, voice.on(2, 'Seven') - 0.1, 0.5, ease.pop);
  const src = SOURCES.map((_, i) => ch(`src${i}`));
  SOURCES.forEach((sv, i) => up(src[i], voice.on(2, sv.word) - 0.1, 0.5));
  [seven, ...src].forEach((c) => down(c, voice.end(2) + 0.3, 0.5));
  up(name, voice.end(2) + 0.6, 0.5);

  // line 3: one message; the wake entry first; then the ring
  const msg = ch('msg');
  tl.tween(msg, 1, { at: voice.at(3), dur: 1.1, ease: ease.move });
  const w1 = ch('w1');
  tl.tween(w1, 1, { at: voice.on(3, 'persists') - 0.1, dur: 0.7, ease: ease.pop });
  const firstLbl = ch('firstLbl');
  up(firstLbl, voice.on(3, 'wake entry'));
  const beam1 = ch('beam1');
  tl.tween(beam1, 1, { at: voice.after(3, 'stream') + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(lit, 1, { at: voice.after(3, 'stream') + 0.5, dur: 0.6, ease: ease.enter });
  const guarLbl = ch('guarLbl');
  up(guarLbl, voice.on(3, 'durability'));
  [firstLbl, guarLbl].forEach((c) => down(c, voice.end(3) + 0.3));
  tl.tween(lit, 0, { at: voice.end(3) + 0.3, dur: 0.8, ease: ease.move });

  down(name, voice.at(4) - 0.2, 0.4);
  up(name, voice.end(4) + 0.6, 0.5);
  down(name, voice.on(6, 'carries') - 0.3, 0.3);
  up(name, voice.end(6) + 0.6, 0.5);
  // line 4: pinned through restarts, blips and crashes
  const wGlow = ch('wGlow');
  tl.tween(wGlow, 1, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  const thr = THREATS.map((_, i) => ch(`thr${i}`));
  const hit = THREATS.map((_, i) => ch(`hit${i}`));
  THREATS.forEach((tv, i) => {
    up(thr[i], voice.on(4, tv.word) - 0.45, 0.4);
    tl.tween(hit[i], 1, { at: voice.on(4, tv.word) - 0.35, dur: 1.0, ease: ease.linear });
  });
  thr.forEach((c) => down(c, voice.end(4) + 0.3));
  const delivLbl = ch('delivLbl');
  up(delivLbl, voice.on(4, 'delivered'));
  down(delivLbl, voice.end(4) + 0.3);
  const pin = ch('pin');
  tl.tween(pin, 1, { at: voice.on(4, 'pinned') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(wGlow, 0, { at: voice.end(4) + 0.6, dur: 0.6, ease: ease.move });
  const deliver1 = ch('deliver1');
  tl.tween(deliver1, 1, { at: voice.end(4) - 0.1, dur: 1.0, ease: ease.move });

  // line 5: the handler runs; the WakeEvent
  tl.tween(lit, 1, { at: voice.on(5, 'handler') - 0.1, dur: 0.5, ease: ease.enter });
  const card = ch('card');
  up(card, voice.on(5, 'wake event') - 0.1, 0.7, ease.move);
  const fields = [ch('fd0'), ch('fd1'), ch('fd2'), ch('fd3')];
  ['source', 'the type', 'range', 'how many'].forEach((w, i) => up(fields[i], voice.on(5, w) - 0.1, 0.45));
  const range1 = ch('range1');
  up(range1, voice.on(5, 'range') - 0.1, 0.5);
  [card, range1].forEach((c) => down(c, voice.end(5) + 0.35, 0.5));

  // line 6: fresh every time; reads back
  const box = ch('box');
  tl.tween(box, 1, { at: voice.on(6, 'called') - 0.1, dur: 0.6, ease: ease.pop });
  const freshLbl = ch('freshLbl');
  up(freshLbl, voice.on(6, 'fresh'));
  const ghost = ch('ghost');
  tl.tween(ghost, 1, { at: voice.on(6, 'carries') - 0.1, dur: 1.6, ease: ease.move });
  const nothingLbl = ch('nothingLbl');
  up(nothingLbl, voice.on(6, 'nothing'));
  const readBack = ch('readBack');
  tl.tween(readBack, 1, { at: voice.on(6, 'reads') - 0.1, dur: 1.2, ease: ease.move });
  const readLbl = ch('readLbl');
  up(readLbl, voice.on(6, 'reads'));
  [freshLbl, nothingLbl, readLbl].forEach((c) => down(c, voice.end(6) + 0.3));
  down(box, voice.end(6) + 0.4, 0.5);

  // line 7: three messages while it slept; one wake
  tl.tween(lit, 0, { at: voice.at(7) - 0.1, dur: 0.9, ease: ease.move });
  const pk = [ch('pk0'), ch('pk1'), ch('pk2')];
  pk.forEach((c, i) => tl.tween(c, 1, { at: voice.on(7, 'three') - 0.2 + i * 0.35, dur: 0.9, ease: ease.move }));
  const ghosts3 = ch('ghosts3');
  up(ghosts3, voice.on(7, 'spawn') - 0.1, 0.35);
  const ghostX = ch('ghostX');
  tl.tween(ghostX, 1, { at: voice.on(7, 'three handlers') + 0.1, dur: 0.45, ease: ease.move });
  down(ghosts3, voice.after(7, 'handlers') + 0.5, 0.4);
  const w2 = ch('w2');
  tl.tween(w2, 1, { at: voice.on(7, 'coalesces'), dur: 0.9, ease: ease.move });
  const coLbl = ch('coLbl');
  up(coLbl, voice.on(7, 'coalesces'));
  const evLbl = ch('evLbl');
  up(evLbl, voice.on(7, 'single'));
  const range2 = ch('range2');
  up(range2, voice.on(7, 'contiguous') - 0.1, 0.5);
  [coLbl, evLbl].forEach((c) => down(c, voice.end(7) + 0.3));
  down(range2, voice.end(8) + 0.3, 0.5);

  // line 8: delivered twice; written once
  const dlv = [ch('dlv0'), ch('dlv1')];
  tl.tween(dlv[0], 1, { at: voice.on(8, 'same wake') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(dlv[1], 1, { at: voice.on(8, 'twice') - 0.5, dur: 0.8, ease: ease.move });
  tl.tween(lit, 1, { at: voice.on(8, 'same wake') + 0.5, dur: 0.4, ease: ease.enter });
  const twiceLbl = ch('twiceLbl');
  up(twiceLbl, voice.on(8, 'twice') - 0.1);
  const tbl = ch('tbl');
  up(tbl, voice.on(8, 'Handlers') - 0.1, 0.6);
  const wr = [ch('wr0'), ch('wr1')];
  tl.tween(wr[0], 1, { at: voice.on(8, 'key each') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(wr[1], 1, { at: voice.on(8, 'primary') - 0.4, dur: 0.8, ease: ease.move });
  const sameLbl = ch('sameLbl');
  up(sameLbl, voice.on(8, 'primary'));
  [twiceLbl, tbl, sameLbl].forEach((c) => down(c, voice.end(8) + 0.35, 0.5));

  // line 9: sleep; the ack is saved; dark
  const sleepLbl = ch('sleepLbl');
  up(sleepLbl, voice.on(9, 'sleep'));
  tl.tween(lit, 0.45, { at: voice.on(9, 'sleep'), dur: 0.6, ease: ease.move });
  const flag = ch('flag');
  tl.tween(flag, 1, { at: voice.on(9, 'acknowledged') - 0.1, dur: 0.7, ease: ease.pop });
  const ackLbl = ch('ackLbl');
  up(ackLbl, voice.on(9, 'acknowledged'));
  tl.tween(lit, 0, { at: voice.on(9, 'goes dark') - 0.1, dur: 0.9, ease: ease.move });
  const idleLbl = ch('idleLbl');
  up(idleLbl, voice.on(9, 'dark'));
  [sleepLbl, ackLbl, idleLbl].forEach((c) => down(c, voice.end(9) + 0.35));

  // line 10: nothing held; a month later; picks up at the flag
  const heldLbl = ch('heldLbl');
  up(heldLbl, voice.on(10, 'no idle') - 0.1);
  const cal = ch('cal');
  tl.tween(cal, 1, { at: voice.on(10, 'sleep') - 0.1, dur: 0.9, ease: ease.move });
  const late = ch('late');
  tl.tween(late, 1, { at: voice.on(10, 'month') - 0.3, dur: 0.6, ease: ease.pop });
  const beam2 = ch('beam2');
  tl.tween(beam2, 1, { at: voice.on(10, 'pick') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(lit, 1, { at: voice.on(10, 'pick'), dur: 0.6, ease: ease.enter });
  const resumeLbl = ch('resumeLbl');
  up(resumeLbl, voice.on(10, 'pick') + 0.2);

  return {
    tl, cam, clock, lit, flash, name, no, noX, rest, tglow, bolt1, bolt2, wakeLbl, callLbl, outLbl, seven, src, msg, w1,
    firstLbl, beam1, guarLbl, wGlow, thr, hit, delivLbl, pin, deliver1, card, fields, range1, box, freshLbl, ghost,
    nothingLbl, readBack, readLbl, pk, ghosts3, ghostX, w2, coLbl, evLbl, range2, dlv, twiceLbl, tbl, wr, sameLbl,
    sleepLbl, flag, ackLbl, idleLbl, heldLbl, cal, late, beam2, resumeLbl,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Ring({ lit, spin, id }: { lit: number; spin: number; id: string }) {
  const L = clamp(lit);
  let ticks = '';
  for (let i = 0; i < 48; i++) {
    const a = spin + (i / 48) * Math.PI * 2;
    const r0 = RR - RW / 2 + 7;
    const r1 = RR + RW / 2 - 7;
    if (i % 2) continue;
    ticks += `M${RC.x + Math.cos(a) * r0} ${RC.y + Math.sin(a) * r0}L${RC.x + Math.cos(a) * r1} ${RC.y + Math.sin(a) * r1}`;
  }
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0.45" stopColor="#c7d2fe" stopOpacity="0" />
          <stop offset="0.62" stopColor="#c7d2fe" stopOpacity="0.55" />
          <stop offset="1" stopColor="#818cf8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#475569" />
          <stop offset="0.5" stopColor="#1e293b" />
          <stop offset="1" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`${id}-lit`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#c7d2fe" />
          <stop offset="1" stopColor="#818cf8" />
        </linearGradient>
      </defs>
      {L > 0.01 && <circle cx={RC.x} cy={RC.y} r={RR * 1.9} fill={`url(#${id}-glow)`} opacity={L} />}
      <circle cx={RC.x} cy={RC.y + 6} r={RR} fill="none" stroke="#000" strokeOpacity={0.4} strokeWidth={RW} />
      <circle cx={RC.x} cy={RC.y} r={RR} fill="none" stroke={`url(#${id}-dark)`} strokeWidth={RW} />
      {L > 0.01 && <circle cx={RC.x} cy={RC.y} r={RR} fill="none" stroke={`url(#${id}-lit)`} strokeWidth={RW} opacity={L} />}
      <circle cx={RC.x} cy={RC.y} r={RR + RW / 2} fill="none" stroke="#94a3b8" strokeOpacity={0.5 + 0.5 * L} strokeWidth={2} />
      <circle cx={RC.x} cy={RC.y} r={RR - RW / 2} fill="none" stroke="#94a3b8" strokeOpacity={0.35} strokeWidth={1.5} />
      <path d={ticks} stroke={L > 0.5 ? '#4f46e5' : '#64748b'} strokeOpacity={0.35 + 0.4 * L} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** The handler: a small box in the ring's hole. */
function Handler({ x, y, s, op, rows = 0, dim = 0 }: { x: number; y: number; s: number; op: number; rows?: number; dim?: number }) {
  if (op <= 0.01 || s <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op * (1 - dim * 0.5)}>
      <rect x={-62} y={-48} width={124} height={96} rx={14} fill="#111827" stroke="#e0e7ff" strokeWidth={3} />
      <text y={-20} fontSize={22} fontWeight={800} fill="#e0e7ff" textAnchor="middle" fontFamily="inherit">
        handler
      </text>
      {[0, 1, 2].map((k) => {
        const p = clamp(rows * 3 - k);
        return p > 0 ? <rect key={k} x={-46} y={-4 + k * 16} width={92 * p} height={10} rx={5} fill={[EV.inbox, EV.step, EV.text][k]} /> : null;
      })}
    </g>
  );
}

function Envelope({ x, y, s = 1, op = 1 }: { x: number; y: number; s?: number; op?: number }) {
  if (op <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      <circle r={34} fill={EV.inbox} opacity={0.18} />
      <rect x={-24} y={-16} width={48} height={32} rx={5} fill={EV.inbox} />
      <path d="M-24 -14l24 18l24 -18" fill="none" stroke="#0b1020" strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}

function ThreatIcon({ i, x, y, s = 1 }: { i: number; x: number; y: number; s?: number }) {
  const c = TROUBLE;
  const st = { fill: 'none', stroke: c, strokeWidth: 4.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={30} fill={c} opacity={0.14} />
      {i === 0 && (
        <g {...st}>
          <path d="M14 -12a18 18 0 1 0 4 14" />
          <path d="M16 -22v11h-11" />
        </g>
      )}
      {i === 1 && (
        <g {...st}>
          <path d="M-20 -4a28 28 0 0 1 40 0" />
          <path d="M-12 5a17 17 0 0 1 24 0" />
          <circle cx={0} cy={14} r={2.5} fill={c} />
          <line x1={-18} y1={18} x2={18} y2={-18} />
        </g>
      )}
      {i === 2 && <path d="M4 -24l-16 26h12l-6 22l18 -28h-12z" fill={c} stroke="none" />}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const t = g(scene.clock);
  const lit = Math.max(g(scene.lit), g(scene.flash));
  const spin = t * 0.05 + g(scene.lit) * 0.6;

  const msgP = g(scene.msg);
  const w1 = g(scene.w1);
  const w2 = g(scene.w2);
  const pin = g(scene.pin);
  const wGlow = g(scene.wGlow);
  const pk = scene.pk.map((c) => g(c));
  const flagP = g(scene.flag);
  const late = g(scene.late);

  // which blocks are on the tape
  const blocks: { slot: number; kind: keyof typeof EV; dy: number; op: number }[] = HISTORY.map((k, i) => ({ slot: i, kind: k, dy: 0, op: 1 }));
  if (msgP > 0.6) blocks.push({ slot: 12, kind: 'inbox', dy: -60 * (1 - clamp((msgP - 0.6) / 0.4)), op: 1 });
  pk.forEach((p, i) => {
    if (p > 0.6) blocks.push({ slot: 13 + i, kind: 'inbox', dy: -60 * (1 - clamp((p - 0.6) / 0.4)), op: 1 });
  });
  if (late > 0.5) blocks.push({ slot: 16, kind: 'inbox', dy: -60 * (1 - clamp((late - 0.5) / 0.5)), op: 1 });

  const wakeFly = (p: number, x0: number, w: number, key: string) => {
    if (p <= 0.001 || p >= 0.999) return null;
    const x = lerp(x0, RC.x - w / 2, smooth(p));
    const y = lerp(WAKE_Y, RC.y, smooth(p)) - Math.sin(p * Math.PI) * 60;
    return (
      <g key={key} opacity={1 - clamp((p - 0.8) / 0.2)}>
        <WakeEntry id={ID} x={x} y={y} w={w} h={32} glow={0.8} />
      </g>
    );
  };

  return (
    <Camera {...g(scene.cam)}>
      <TapeDefs id={ID} />

      {/* ---- the tape ---- */}
      <Tape id={ID} x0={TX0} x1={TX1} y={TY} h={TH} glow={g(scene.tglow)} shimmer={t * 0.07} tip={0.7 + 0.3 * Math.sin(t * 1.8)} />
      {blocks.map((b) => (
        <Block key={b.slot} id={ID} x={sx(b.slot)} y={TY + 2} w={SW} h={46} color={EV[b.kind]} dy={b.dy} opacity={b.op} />
      ))}
      <Txt x={TX0 + 10} y={TY - TH / 2 - 20} size={30} anchor="start" opacity={g(scene.rest)} color="#ffd0d3">
        the stream: at rest
      </Txt>

      {/* wake entries pinned on the tape */}
      {w1 > 0.01 && (
        <WakeEntry
          id={ID}
          x={scx(12) - 31}
          y={WAKE_Y - (1 - clamp(w1)) * 70}
          w={62}
          h={34}
          opacity={clamp(w1 * 2)}
          glow={Math.max(wGlow, 1 - w1)}
          pin={pin}
          pinColor={pin > 0.5 && g(scene.deliver1) > 0.9 ? RIGHT : '#e2e8f0'}
        />
      )}
      {w2 > 0.01 && (() => {
        const u = smooth(w2);
        const x0 = lerp(scx(14) - 20, sx(13) - 2, u);
        const x1 = lerp(scx(14) + 20, sx(15) + SW + 2, u);
        return <WakeEntry id={ID} x={x0} y={WAKE_Y} w={x1 - x0} h={34} glow={1 - u * 0.6} opacity={clamp(w2 * 3)} />;
      })()}

      {/* offset ranges under the tape */}
      {g(scene.range1) > 0.01 && (
        <g opacity={g(scene.range1)}>
          <Bracket x0={offX(12)} x1={offX(13)} y={TY + TH / 2 + 6} color={EV.wake} />
          <Txt x={offX(12)} y={TY + TH / 2 + 44} size={22} mono>
            12
          </Txt>
          <Txt x={offX(13)} y={TY + TH / 2 + 44} size={22} mono>
            13
          </Txt>
        </g>
      )}
      {g(scene.range2) > 0.01 && (
        <g opacity={g(scene.range2)}>
          <Bracket x0={offX(13)} x1={offX(16)} y={TY + TH / 2 + 6} color={EV.wake} />
          <Txt x={offX(13)} y={TY + TH / 2 + 44} size={22} mono>
            13
          </Txt>
          <Txt x={offX(16)} y={TY + TH / 2 + 44} size={22} mono>
            16
          </Txt>
        </g>
      )}

      {/* ---- the ring ---- */}
      <Ring lit={lit} spin={spin} id={ID} />
      <Txt x={RC.x - RR - RW / 2 - 24} y={RC.y + 10} size={32} anchor="end" opacity={g(scene.name)}>
        the agent
      </Txt>

      {/* line 0: nothing held */}
      {['no process', 'no loop', 'no memory'].map((w, i) => {
        const op = g(scene.no[i]);
        if (op <= 0.01) return null;
        const y = 130 + i * 72;
        const wpx = w.length * 17;
        return (
          <g key={i} opacity={op} transform={`translate(${(1 - op) * 30} 0)`}>
            <Txt x={RIGHT_COL} y={y} size={34} anchor="start">
              {w}
            </Txt>
            <Strike x0={RIGHT_COL - 6} x1={RIGHT_COL + wpx + 6} y={y - 11} p={g(scene.noX[i])} />
          </g>
        );
      })}

      {/* line 1: the bolts */}
      {[g(scene.bolt1), g(scene.bolt2)].map((p, k) => {
        if (p <= 0.001 || p >= 0.999) return null;
        const drawn = clamp(p * 4);
        const fade = 1 - clamp((p - 0.35) / 0.65);
        const d = LIGHTNING(BOLT_FROM.x, BOLT_FROM.y, BOLT_TO.x, BOLT_TO.y);
        return (
          <g key={k} opacity={fade}>
            <path d={d} fill="none" stroke="#c7d2fe" strokeWidth={14} strokeOpacity={0.3} pathLength={1} strokeDasharray={`${drawn} 1`} strokeLinejoin="round" />
            <path d={d} fill="none" stroke="#fff" strokeWidth={5} pathLength={1} strokeDasharray={`${drawn} 1`} strokeLinejoin="round" />
          </g>
        );
      })}
      <Txt x={RIGHT_COL + 20} y={210} size={48} anchor="start" weight={800} color="#e0e7ff" opacity={g(scene.wakeLbl)}>
        wake
      </Txt>
      <Txt x={RIGHT_COL + 20} y={256} size={30} anchor="start" opacity={g(scene.callLbl)}>
        one handler call
      </Txt>
      <Txt x={1200} y={112} size={26} anchor="end" color={DIM} opacity={g(scene.outLbl)}>
        triggered from outside
      </Txt>

      {/* line 2: seven sources */}
      {g(scene.seven) > 0.01 && (
        <Txt x={RC.x} y={RC.y + 36} size={100} weight={800} opacity={g(scene.seven)} color="#e0e7ff">
          7
        </Txt>
      )}
      {SOURCES.map((sv, i) => {
        const op = g(scene.src[i]);
        if (op <= 0.01) return null;
        const ax = RC.x + sv.side * (RR + RW / 2 + 6);
        const ay = lerp(RC.y, sv.y - 9, 0.5);
        const ex = sv.x - sv.side * 12;
        const ey = sv.y - 9;
        const dotU = clamp(op * 1.4 - 0.3);
        return (
          <g key={i} opacity={op}>
            <line x1={ex} y1={ey} x2={ax} y2={ay} stroke={EV.wake} strokeWidth={2.5} opacity={0.7} />
            <circle cx={lerp(ex, ax, dotU)} cy={lerp(ey, ay, dotU)} r={6} fill={EV.wake} />
            <Txt x={sv.x} y={sv.y} size={28} anchor={sv.side > 0 ? 'start' : 'end'}>
              {sv.text}
            </Txt>
          </g>
        );
      })}

      {/* line 3: one message in */}
      {msgP > 0.001 && msgP < 0.62 && (
        <Envelope x={lerp(90, scx(12), smooth(msgP / 0.62))} y={lerp(140, TY, smooth(msgP / 0.62)) - Math.sin((msgP / 0.62) * Math.PI) * 60} />
      )}
      {g(scene.beam1) > 0.001 && g(scene.beam1) < 0.999 && (() => {
        const p = g(scene.beam1);
        const x = lerp(scx(12), RC.x + RR * 0.7, p);
        const y = lerp(WAKE_Y, RC.y + RR * 0.7, p);
        return <circle cx={x} cy={y} r={10} fill={EV.wake} opacity={1 - p * 0.5} />;
      })()}
      <Txt x={scx(12) + 60} y={WAKE_Y + 8} size={26} anchor="start" color={EV.wake} opacity={g(scene.firstLbl)}>
        wake entry, written first
      </Txt>
      <Txt x={RIGHT_COL + 10} y={250} size={32} anchor="start" opacity={g(scene.guarLbl)}>
        durability guarantee
      </Txt>

      {/* line 4: what can't move it */}
      {THREATS.map((tv, i) => {
        const op = g(scene.thr[i]);
        if (op <= 0.01) return null;
        const h = g(scene.hit[i]);
        const rest = { x: 110, y: tv.y };
        const target = { x: scx(12), y: WAKE_Y - 26 };
        // out to the wake entry and back
        const u = h < 0.5 ? smooth(h / 0.5) : 1 - smooth((h - 0.5) / 0.5);
        const x = lerp(rest.x, target.x, u);
        const y = lerp(rest.y, target.y, u) - Math.sin(u * Math.PI) * 50;
        const impact = h > 0.42 && h < 0.62 ? 1 - Math.abs(h - 0.5) / 0.1 : 0;
        return (
          <g key={i} opacity={op}>
            {impact > 0 && <circle cx={target.x} cy={target.y + 20} r={30 + impact * 30} fill="none" stroke={TROUBLE} strokeWidth={3} opacity={impact} />}
            <ThreatIcon i={i} x={x} y={y} />
            <Txt x={rest.x + 44} y={tv.y + 10} size={28} anchor="start" opacity={op}>
              {tv.text}
            </Txt>
          </g>
        );
      })}
      <Txt x={RIGHT_COL + 10} y={250} size={30} anchor="start" color={EV.wake} opacity={g(scene.delivLbl)}>
        written = will be delivered
      </Txt>
      {wakeFly(g(scene.deliver1), scx(12) - 31, 62, 'd1')}

      {/* line 5: the WakeEvent card */}
      {g(scene.card) > 0.01 && (() => {
        const c = g(scene.card);
        const x = RIGHT_COL;
        const y = 70;
        const w = 380;
        const h = 262 * smooth(c);
        const rows = [
          ['source', 'entity stream'],
          ['type', 'inbox'],
          ['offsets', '12 → 13'],
          ['events', '1'],
        ];
        return (
          <g opacity={clamp(c * 2)}>
            <path d={`M${RC.x + RR + RW / 2} ${RC.y}L${x} ${y + 40}`} stroke="#e0e7ff" strokeWidth={2} opacity={0.5} />
            <rect x={x} y={y} width={w} height={h} rx={16} fill="#111827" stroke="#e0e7ff" strokeWidth={2.5} />
            <text x={x + 20} y={y + 42} fontSize={30} fontWeight={800} fontFamily={MONO} fill="#e0e7ff">
              WakeEvent
            </text>
            <text x={x + w - 18} y={y + 40} fontSize={20} fill={DIM} textAnchor="end" fontFamily="inherit">
              an example
            </text>
            {rows.map(([k, v], i) => {
              const op = g(scene.fields[i]) * clamp(c * 2 - 1);
              if (op <= 0.01) return null;
              const ry = y + 92 + i * 46;
              return (
                <g key={i} opacity={op}>
                  <text x={x + 20} y={ry} fontSize={26} fontFamily={MONO} fill={DIM}>
                    {k}
                  </text>
                  <text x={x + 150} y={ry} fontSize={26} fontFamily={MONO} fontWeight={700} fill={INK}>
                    {v}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })()}

      {/* line 6: the fresh handler */}
      {(() => {
        const b = g(scene.box);
        const gh = g(scene.ghost);
        const rb = g(scene.readBack);
        return (
          <g>
            {gh > 0.001 && gh < 0.999 && (
              <Handler x={lerp(RC.x, RC.x - 300, smooth(gh))} y={lerp(RC.y, RC.y - 60, smooth(gh))} s={0.95} op={(1 - gh) * 0.8} rows={1} />
            )}
            <Handler x={RC.x} y={RC.y} s={0.6 + 0.4 * b} op={b} rows={rb} />
            {rb > 0.001 && rb < 0.999 &&
              [2, 6, 9].map((slot, k) => {
                const u = clamp(rb * 1.5 - k * 0.25);
                if (u <= 0 || u >= 1) return null;
                const x = lerp(scx(slot), RC.x - 40 + k * 40, smooth(u));
                const y = lerp(TY - 20, RC.y + 10, smooth(u));
                return <circle key={k} cx={x} cy={y} r={9} fill={[EV.step, EV.text, EV.tool][k]} />;
              })}
          </g>
        );
      })()}
      <Txt x={RIGHT_COL} y={150} size={30} anchor="start" opacity={g(scene.freshLbl)}>
        fresh every time
      </Txt>
      <Txt x={RIGHT_COL} y={205} size={30} anchor="start" opacity={g(scene.nothingLbl)}>
        nothing carried over
      </Txt>
      <Txt x={RIGHT_COL} y={260} size={30} anchor="start" opacity={g(scene.readLbl)}>
        read back from the stream
      </Txt>

      {/* line 7: three messages, one wake */}
      {pk.map((p, i) => {
        if (p <= 0.001 || p >= 0.62) return null;
        const u = smooth(p / 0.62);
        return <Envelope key={i} x={lerp(80, scx(13 + i), u)} y={lerp(120 + i * 40, TY, u) - Math.sin(u * Math.PI) * 50} s={0.85} />;
      })}
      {g(scene.ghosts3) > 0.01 &&
        [0, 1, 2].map((i) => (
          <g key={i} opacity={g(scene.ghosts3)}>
            <g transform={`translate(${scx(13 + i) + (i - 1) * 30} 300) scale(0.5)`}>
              <rect x={-62} y={-48} width={124} height={96} rx={14} fill="none" stroke="#e0e7ff" strokeWidth={5} strokeDasharray="10 8" />
            </g>
            <Cross x={scx(13 + i) + (i - 1) * 30} y={300} r={20} p={g(scene.ghostX)} />
          </g>
        ))}
      <Txt x={RIGHT_COL} y={130} size={32} anchor="start" opacity={g(scene.coLbl)}>
        3 messages → 1 wake
      </Txt>
      {g(scene.evLbl) > 0.01 && (
        <g opacity={g(scene.evLbl)}>
          <Txt x={RIGHT_COL} y={180} size={30} anchor="start" mono>
            events: 3
          </Txt>
          <Txt x={RIGHT_COL} y={218} size={22} anchor="start" color={DIM}>
            an example
          </Txt>
        </g>
      )}

      {/* line 8: twice delivered, once written */}
      {scene.dlv.map((c, k) => wakeFly(g(c), sx(13) - 2, 3 * 64 - 4, `dl${k}`))}
      <Txt x={RIGHT_COL} y={120} size={30} anchor="start" opacity={g(scene.twiceLbl)}>
        delivered twice
      </Txt>
      {g(scene.tbl) > 0.01 && (() => {
        const op = g(scene.tbl);
        const x = RIGHT_COL;
        const y = 150;
        const w0 = g(scene.wr[0]);
        const w1p = g(scene.wr[1]);
        const rowOn = w0 > 0.95;
        const pulse = w1p > 0.9 ? 1 - clamp((w1p - 0.9) / 0.1) * 0 : 0;
        const flashRow = w1p > 0.85 && w1p < 1 ? 1 : 0;
        return (
          <g opacity={op}>
            <TablePanel x={x} y={y} w={360} h={124} title="collection" titleSize={26}>
              <text x={x + 342} y={y + 32} fontSize={20} fill={DIM} textAnchor="end" fontFamily="inherit">
                an example key
              </text>
              {rowOn && (
                <g>
                  <rect x={x + 14} y={y + 66} width={332} height={44} rx={10} fill={TABLE} opacity={0.1 + flashRow * 0.3 + pulse * 0} />
                  <text x={x + 30} y={y + 97} fontSize={26} fontFamily={MONO} fontWeight={700} fill={INK}>
                    reply-1
                  </text>
                  <text x={x + 330} y={y + 97} fontSize={22} fill={DIM} textAnchor="end" fontFamily="inherit">
                    1 row
                  </text>
                </g>
              )}
            </TablePanel>
            {[w0, w1p].map((p, k) => {
              if (p <= 0.001 || p >= 0.999) return null;
              const xx = lerp(RC.x + RR, x + 60, smooth(p));
              const yy = lerp(RC.y, y + 88, smooth(p)) - Math.sin(p * Math.PI) * 40;
              return (
                <g key={k}>
                  <rect x={xx - 40} y={yy - 14} width={80} height={28} rx={6} fill="#e0e7ff" />
                  <text x={xx} y={yy + 6} fontSize={20} fontFamily={MONO} fontWeight={800} fill="#0b1020" textAnchor="middle">
                    reply-1
                  </text>
                </g>
              );
            })}
          </g>
        );
      })()}
      <Txt x={RIGHT_COL} y={304} size={28} anchor="start" opacity={g(scene.sameLbl)}>
        same key → same row
      </Txt>

      {/* line 9: sleep and the ack flag */}
      <Txt x={RIGHT_COL} y={150} size={34} anchor="start" opacity={g(scene.sleepLbl)}>
        sleep
      </Txt>
      <Txt x={RIGHT_COL} y={200} size={30} anchor="start" opacity={g(scene.ackLbl)}>
        ack offset saved
      </Txt>
      <Txt x={RIGHT_COL} y={250} size={30} anchor="start" color={DIM} opacity={g(scene.idleLbl)}>
        idle
      </Txt>
      {flagP > 0.01 && (() => {
        const x = offX(16);
        const drop = (1 - clamp(flagP)) * -60;
        return (
          <g opacity={clamp(flagP * 2)} transform={`translate(0 ${drop})`}>
            <line x1={x} y1={TY - TH / 2 + 4} x2={x} y2={316} stroke="#e2e8f0" strokeWidth={4} />
            <path d={`M${x} 316h104l-14 17l14 17h-104z`} fill={RIGHT} />
            <text x={x + 12} y={341} fontSize={22} fontFamily={MONO} fontWeight={800} fill="#0b1020">
              ack 16
            </text>
            <Txt x={x} y={TY + TH / 2 + 34 - drop} size={20} color={DIM}>
              an example
            </Txt>
          </g>
        );
      })()}

      {/* line 10: a month later */}
      <Txt x={RIGHT_COL} y={130} size={30} anchor="start" opacity={g(scene.heldLbl)}>
        asleep: nothing held
      </Txt>
      {g(scene.cal) > 0.01 && (() => {
        const c = g(scene.cal);
        const x = RIGHT_COL + 36;
        const y = 196;
        const flipA = Math.cos(clamp(late) * Math.PI);
        return (
          <g opacity={clamp(c * 2)}>
            <rect x={x - 36} y={y - 34} width={72} height={76} rx={10} fill="#1e293b" stroke={INK} strokeWidth={3} />
            <rect x={x - 36} y={y - 34} width={72} height={20} rx={8} fill={TROUBLE} />
            <g transform={`translate(${x} ${y + 12}) scale(1 ${Math.max(0.02, Math.abs(flipA))})`}>
              <rect x={-26} y={-18} width={52} height={36} rx={4} fill="#334155" />
              {[0, 1, 2].map((k) => (
                <rect key={k} x={-20} y={-12 + k * 10} width={40} height={5} rx={2} fill={late > 0.5 ? '#e2e8f0' : '#64748b'} />
              ))}
            </g>
            <Txt x={x + 56} y={y + 20} size={30} anchor="start" opacity={clamp(late * 2 - 1)}>
              a month later
            </Txt>
          </g>
        );
      })()}
      {g(scene.beam2) > 0.01 && (() => {
        const p = g(scene.beam2);
        const x0 = scx(16);
        const y0 = TY - 24;
        const x1 = RC.x + RR * 0.75;
        const y1 = RC.y + RR * 0.65;
        return (
          <g>
            <line x1={x0} y1={y0} x2={lerp(x0, x1, smooth(p))} y2={lerp(y0, y1, smooth(p))} stroke={READER} strokeWidth={4} strokeLinecap="round" opacity={0.9} />
            <circle cx={x0} cy={y0} r={8} fill={READER} />
          </g>
        );
      })()}
      <Txt x={RIGHT_COL} y={290} size={28} anchor="start" opacity={g(scene.resumeLbl)}>
        wakes at the saved offset
      </Txt>
    </Camera>
  );
}

export const vizScene = () => scene;

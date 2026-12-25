// Electric Internals, chapter 2: the durable proxy as one big gate between client and provider. A request
// passes the allowlist, the gate mints a tape and batches the provider's bytes onto it; the client reads the
// tape through its ticket, leaves, comes back, and the provider never knows.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Box,
  CastDefs,
  Cell,
  Cross,
  DIM,
  DrawLine,
  ExampleTag,
  Head,
  MONO,
  PROD,
  PROD_LIT,
  Playhead,
  Pool,
  READ,
  READ_LIT,
  RIGHT,
  Rail,
  Shine,
  Stamp,
  TAPE_LIT,
  TROUBLE,
  Tick,
  Txt,
  UI,
  DARK,
  clamp,
  lerp,
  smooth,
  vis,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'electric-internals-2';

// Layout.
const CLX = 150; // client
const CLY = 220;
const PVX = 1125; // provider
const PVY = 220;
const GX0 = 510; // gate
const GX1 = 770;
const GY0 = 92;
const GY1 = 352;
const GCX = (GX0 + GX1) / 2;
const TY = 410; // tape top
const CH = 70;
const TCY = TY + CH / 2;
const TX0 = 565;
const GAP = 8;
// Each batch is one append; a full batch is 4 KB, a batch cut by the 50 ms check is smaller.
const W = [72, 34, 52, 72, 44, 72, 60, 72, 40, 56];
const SLOT: number[] = [];
{
  let x = TX0;
  for (const w of W) {
    SLOT.push(x);
    x += w + GAP;
  }
}
const tapeEnd = (n: number) => {
  const k = Math.floor(n);
  const base = k <= 0 ? TX0 : SLOT[Math.min(k, W.length) - 1] + W[Math.min(k, W.length) - 1];
  const frac = n - k;
  return k < W.length ? base + frac * (W[k] + (k > 0 ? GAP : 0)) : base;
};
const phX = (p: number) => {
  const a = clamp(Math.floor(p), 0, W.length - 1);
  const b = clamp(a + 1, 0, W.length - 1);
  const f = p - Math.floor(p);
  return { x: lerp(SLOT[a], SLOT[b], f), w: lerp(W[a], W[b], f) };
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = <T,>(name: string, v: T) => tl.channel<T>(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  const life = ch('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const intro = ch('intro', 0);
  tl.tween(intro, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // Line 0: client, provider, already streaming; the gate drops between them.
  const stream0 = ch('stream0', 0);
  tl.tween(stream0, 1, { at: 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(stream0, 0, { at: voice.at(1) + 0.3, dur: 0.6, ease: ease.move });
  const existing = ch('existing', 0);
  tl.tween(existing, 1, { at: voice.on(0, 'already'), dur: 0.5, ease: ease.enter });
  tl.tween(existing, 0, { at: voice.end(0) + 0.3, dur: 0.5, ease: ease.move });
  const gate = ch('gate', 0);
  tl.tween(gate, 1, { at: voice.on(0, 'sit') - 0.1, dur: 0.75, ease: ease.pop });

  // Line 1: the durable fetch card, its headers. The camera leans in.
  tl.tween(cam, { x: 395, y: 230, k: 1.6 }, { at: voice.on(1, 'calls'), dur: 1.0, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.end(1) + 0.15, dur: 1.0, ease: ease.move });
  const card = ch('card', 0);
  tl.tween(card, 1, { at: voice.on(1, 'durable'), dur: 0.7, ease: ease.move });
  const inner = ch('inner', 0);
  tl.tween(inner, 1, { at: voice.on(1, 'wraps'), dur: 0.5, ease: ease.pop });
  const hURL = ch('hURL', 0);
  tl.tween(hURL, 1, { at: voice.on(1, 'destination'), dur: 0.5, ease: ease.pop });
  const hAuth = ch('hAuth', 0);
  tl.tween(hAuth, 1, { at: voice.on(1, 'authorization'), dur: 0.6, ease: ease.move });
  const relabel = ch('relabel', 0);
  tl.tween(relabel, 1, { at: voice.on(1, 'relabeled'), dur: 0.5, ease: ease.move });
  // the card shrinks into a pill that carries its upstream host
  const shrink = ch('shrink', 0);
  tl.tween(shrink, 1, { at: voice.end(1) + 0.15, dur: 1.0, ease: ease.move });

  // Line 2: the allowlist.
  const gateFlash = ch('gateFlash', 0);
  tl.tween(gateFlash, 1, { at: voice.on(2, 'gate'), dur: 0.25, ease: ease.enter });
  tl.tween(gateFlash, 0, { at: voice.on(2, 'gate') + 0.35, dur: 0.8, ease: ease.move });
  const plaque = ch('plaque', 0);
  tl.tween(plaque, 1, { at: voice.on(2, 'hosts'), dur: 0.5, ease: ease.enter });
  const toGate = ch('toGate', 0);
  tl.tween(toGate, 1, { at: voice.on(2, 'forwards'), dur: 0.8, ease: ease.move });
  const okTick = ch('okTick', 0);
  tl.tween(okTick, 1, { at: voice.on(2, 'allowlist'), dur: 0.4, ease: ease.enter });
  const bad = ch('bad', 0);
  tl.tween(bad, 1, { at: voice.on(2, 'anything') - 0.1, dur: 0.7, ease: ease.move });
  const bounce = ch('bounce', 0);
  tl.tween(bounce, 1, { at: voice.on(2, 'bounces'), dur: 0.6, ease: ease.enter });
  const notIn = ch('notIn', 0);
  tl.tween(notIn, 1, { at: voice.on(2, 'before'), dur: 0.4, ease: ease.pop });
  const badOut = ch('badOut', 0);
  tl.tween(badOut, 1, { at: voice.end(2) + 0.3, dur: 0.5, ease: ease.move });

  // Line 3: through the gate; a fresh stream; the gate calls the provider.
  const pass = ch('pass', 0);
  tl.tween(pass, 1, { at: voice.on(3, 'allowed'), dur: 0.7, ease: ease.move });
  const fresh = ch('fresh', 0);
  tl.tween(fresh, 1, { at: voice.on(3, 'mints'), dur: 0.8, ease: ease.draw });
  const callP = ch('callP', 0);
  tl.tween(callP, 1, { at: voice.on(3, 'calls'), dur: 0.8, ease: ease.draw });
  const plaqueOut = ch('plaqueOut', 0);
  tl.tween(plaqueOut, 1, { at: voice.on(5, 'batches') - 0.6, dur: 0.4, ease: ease.move });
  const callWord = ch('callWord', 0);
  tl.tween(callWord, 1, { at: voice.on(3, 'calls'), dur: 0.5, ease: ease.enter });
  tl.tween(callWord, 0, { at: voice.end(4) + 0.3, dur: 0.5, ease: ease.move });

  // Line 4: the ticket.
  const ticket = ch('ticket', 0);
  tl.tween(ticket, 1, { at: voice.on(4, 'gets'), dur: 0.9, ease: ease.move });
  const tSigned = ch('tSigned', 0);
  tl.tween(tSigned, 1, { at: voice.on(4, 'pre'), dur: 0.4, ease: ease.enter });
  const tStamp = ch('tStamp', 0);
  tl.tween(tStamp, 1, { at: voice.on(4, 'signed#2'), dur: 0.4, ease: ease.pop });
  const tClock = ch('tClock', 0);
  tl.tween(tClock, 1, { at: voice.on(4, 'expiring'), dur: 0.5, ease: ease.pop });
  const tName = ch('tName', 0);
  tl.tween(tName, 1, { at: voice.on(4, 'ticket'), dur: 0.4, ease: ease.enter });
  const tSmall = ch('tSmall', 0);
  tl.tween(tSmall, 1, { at: voice.end(5) + 0.3, dur: 0.8, ease: ease.move });

  // Line 5 on: the provider's bytes fill the bucket in the gate; each flush is one append.
  const bytes = ch('bytes', 0);
  tl.tween(bytes, 1, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(bytes, 0, { at: voice.on(9, 'finishes'), dur: 0.6, ease: ease.move });
  tl.tween(bytes, 1, { at: voice.on(10, 'one'), dur: 0.6, ease: ease.enter });
  const flow = ch('flow', 0);
  tl.tween(flow, D - voice.at(5), { at: voice.at(5), dur: D - voice.at(5), ease: ease.linear });
  const bucket = ch('bucket', 0);
  tl.tween(bucket, 1, { at: voice.on(5, 'batches') - 0.3, dur: 0.5, ease: ease.enter });
  const fill = ch('fill', 0);
  const cells = ch('cells', 0);
  const F = [
    voice.on(5, 'four'),
    voice.on(5, 'after'),
    voice.on(5, 'each'),
    voice.on(6, 'tape'),
    voice.on(6, 'head'),
    voice.on(7, 'talking'),
    voice.on(7, 'appending'),
    voice.on(7, 'growing'),
    voice.on(8, 'catches'),
    voice.on(9, 'finishes'),
  ];
  F.forEach((t, k) => {
    const start = k === 0 ? voice.on(5, 'bytes') : F[k - 1] + 0.35;
    if (k === 1) {
      tl.tween(fill, 0.32, { at: start, dur: voice.on(5, 'chunk') - start, ease: ease.linear });
      tl.tween(fill, W[1] / 72, { at: t - 0.15, dur: 0.15, ease: ease.enter });
    } else {
      tl.tween(fill, W[k] / 72, { at: start, dur: t - start - 0.05, ease: ease.linear });
    }
    tl.tween(fill, 0, { at: t, dur: 0.3, ease: ease.move });
    tl.tween(cells, k + 1, { at: t, dur: 0.7, ease: ease.move });
  });
  const kb = ch('kb', 0);
  tl.tween(kb, 1, { at: voice.on(5, 'four'), dur: 0.4, ease: ease.pop });
  const clock = ch('clock', 0);
  tl.tween(clock, 1, { at: F[0] + 0.35, dur: F[1] - F[0] - 0.35, ease: ease.linear });
  tl.tween(clock, 0, { at: F[1] + 0.2, dur: 0.3, ease: ease.move });
  const ms = ch('ms', 0);
  tl.tween(ms, 1, { at: voice.on(5, 'fifty'), dur: 0.4, ease: ease.pop });
  const numsOut = ch('numsOut', 0);
  tl.tween(numsOut, 1, { at: voice.end(6) + 0.3, dur: 0.5, ease: ease.move });
  const batchWord = ch('batchWord', 0);
  tl.tween(batchWord, 1, { at: voice.on(5, 'appends'), dur: 0.5, ease: ease.enter });
  tl.tween(batchWord, 0, { at: voice.end(5) + 0.35, dur: 0.5, ease: ease.move });

  // Line 6: the client never touches the upstream; it reads the tape one beat behind.
  const upWire = ch('upWire', 0);
  tl.tween(upWire, 1, { at: voice.on(6, 'never') - 0.1, dur: 0.6, ease: ease.draw });
  const upCross = ch('upCross', 0);
  tl.tween(upCross, 1, { at: voice.on(6, 'upstream'), dur: 0.5, ease: ease.enter });
  const upOut = ch('upOut', 0);
  tl.tween(upOut, 1, { at: voice.end(6) + 0.3, dur: 0.5, ease: ease.move });
  const readOn = ch('readOn', 0);
  tl.tween(readOn, 1, { at: voice.on(6, 'reads'), dur: 0.5, ease: ease.enter });
  const ph = ch('ph', 1);
  tl.tween(ph, 2, { at: F[3] + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(ph, 3, { at: F[4] + 0.3, dur: 0.5, ease: ease.move });
  const readWord = ch('readWord', 0);
  tl.tween(readWord, 1, { at: voice.on(6, 'reads'), dur: 0.5, ease: ease.enter });
  const beatWord = ch('beatWord', 0);
  tl.tween(beatWord, 1, { at: voice.on(6, 'trailing'), dur: 0.5, ease: ease.enter });
  tl.tween(readWord, 0, { at: voice.end(6) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(beatWord, 0, { at: voice.end(6) + 0.3, dur: 0.4, ease: ease.move });

  // Line 7: the tab dies; nothing is lost.
  const clientDark = ch('clientDark', 0);
  tl.tween(clientDark, 1, { at: voice.on(7, 'kill'), dur: 0.5, ease: ease.enter });
  tl.tween(readOn, 0, { at: voice.on(7, 'kill'), dur: 0.4, ease: ease.move });
  const closedWord = ch('closedWord', 0);
  tl.tween(closedWord, 1, { at: voice.on(7, 'tab'), dur: 0.4, ease: ease.enter });
  tl.tween(closedWord, 0, { at: voice.at(8), dur: 0.4, ease: ease.move });
  const nothing = ch('nothing', 0);
  tl.tween(nothing, 1, { at: voice.on(7, 'nothing'), dur: 0.45, ease: ease.pop });
  tl.tween(nothing, 0, { at: voice.end(7) + 0.4, dur: 0.5, ease: ease.move });

  // Line 8: back with the same id and the saved ticket; read from the start, catch up, ride live.
  tl.tween(clientDark, 0, { at: voice.on(8, 'returns'), dur: 0.5, ease: ease.enter });
  const sameId = ch('sameId', 0);
  tl.tween(sameId, 1, { at: voice.on(8, 'same'), dur: 0.5, ease: ease.enter });
  tl.tween(sameId, 0, { at: voice.end(8) + 0.3, dur: 0.5, ease: ease.move });
  const tGlow = ch('tGlow', 0);
  tl.tween(tGlow, 1, { at: voice.on(8, 'saved'), dur: 0.4, ease: ease.enter });
  tl.tween(tGlow, 0, { at: voice.end(8) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(readOn, 1, { at: voice.on(8, 'reads'), dur: 0.4, ease: ease.enter });
  tl.tween(ph, 0, { at: voice.on(8, 'reads'), dur: 0.01, ease: ease.linear });
  const fromStart = ch('fromStart', 0);
  tl.tween(fromStart, 1, { at: voice.on(8, 'again'), dur: 0.5, ease: ease.enter });
  tl.tween(fromStart, 0, { at: voice.end(8) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(ph, 8, { at: voice.on(8, 'catches'), dur: 1.0, ease: ease.linear });
  const live = ch('live', 0);
  tl.tween(live, 1, { at: voice.on(8, 'rides'), dur: 0.4, ease: ease.enter });
  tl.tween(live, 0, { at: voice.at(9) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(readOn, 0, { at: voice.at(9) + 0.3, dur: 0.5, ease: ease.move });

  // Line 9: closed, many readers, a day to live.
  const closed = ch('closed', 0);
  tl.tween(closed, 1, { at: voice.on(9, 'closes'), dur: 0.45, ease: ease.pop });
  const readers = ch('readers', 0);
  tl.tween(readers, 1, { at: voice.on(9, 'any'), dur: 5.4, ease: ease.linear });
  const readersOut = ch('readersOut', 0);
  tl.tween(readersOut, 1, { at: voice.end(9) + 0.3, dur: 0.5, ease: ease.move });
  const ttl = ch('ttl', 0);
  tl.tween(ttl, 1, { at: voice.on(9, 'time-to-live'), dur: 0.5, ease: ease.enter });
  const ttlRun = ch('ttlRun', 0);
  tl.tween(ttlRun, 1, { at: voice.on(9, 'runs'), dur: D - voice.on(9, 'runs'), ease: ease.linear });
  const ttlDay = ch('ttlDay', 0);
  tl.tween(ttlDay, 1, { at: voice.on(9, 'day'), dur: 0.4, ease: ease.enter });

  // Line 10: one fork; the provider never knew.
  const fork = ch('fork', 0);
  tl.tween(fork, 1, { at: voice.on(10, 'one'), dur: 0.5, ease: ease.pop });
  const never = ch('never', 0);
  tl.tween(never, 1, { at: voice.on(10, 'never'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, intro, stream0, existing, gate, card, inner, hURL, hAuth, relabel, shrink, gateFlash, plaque,
    toGate, okTick, bad, bounce, notIn, badOut, pass, fresh, callP, plaqueOut, callWord, ticket, tSigned, tStamp,
    tClock, tName, tSmall, bytes, flow, bucket, fill, cells, kb, clock, ms, numsOut, batchWord, upWire, upCross,
    upOut, readOn, ph, readWord, beatWord, clientDark, closedWord, nothing, sameId, tGlow, fromStart, live, closed,
    readers, readersOut, ttl, ttlRun, ttlDay, fork, never,
  };
}
const scene = buildScene();

function Gate({ y, flash }: { y: number; flash: number }) {
  return (
    <g transform={`translate(0,${y})`}>
      <defs>
        <linearGradient id={`${ID}-gate`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2b3546" />
          <stop offset="0.5" stopColor="#4a586e" />
          <stop offset="1" stopColor="#232c3a" />
        </linearGradient>
      </defs>
      <rect x={GX0} y={GY0 + 10} width={GX1 - GX0} height={GY1 - GY0} rx={24} fill="#04060a" opacity={0.6} />
      <rect x={GX0} y={GY0} width={GX1 - GX0} height={GY1 - GY0} rx={24} fill={`url(#${ID}-gate)`} stroke="#8a9ab3" strokeWidth={2.5} />
      <rect x={GX0 + 18} y={GY0 + 46} width={GX1 - GX0 - 36} height={GY1 - GY0 - 62} rx={14} fill="#080d15" stroke="#5d6b82" strokeWidth={2} />
      {flash > 0.01 && <rect x={GX0} y={GY0} width={GX1 - GX0} height={GY1 - GY0} rx={24} fill="#cfe3ff" opacity={0.25 * flash} />}
      <text x={GCX} y={GY0 + 34} fontSize={32} fontWeight={800} fontFamily={UI} textAnchor="middle" fill="#e8eef8">
        proxy
      </text>
    </g>
  );
}

function Pill({ x, y, text, color, opacity = 1, k = 1 }: { x: number; y: number; text: string; color: string; opacity?: number; k?: number }) {
  if (opacity <= 0.01) return null;
  const w = text.length * 13 + 36;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity}>
      <rect x={-w / 2} y={-22} width={w} height={44} rx={22} fill="#101826" stroke={color} strokeWidth={3} />
      <text x={0} y={8} fontSize={21} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill="#e8eef8">
        {text}
      </text>
    </g>
  );
}

function ClockFace({ x, y, r, p, color }: { x: number; y: number; r: number; p: number; color: string }) {
  const a = -Math.PI / 2 + clamp(p) * Math.PI * 2;
  const large = clamp(p) > 0.5 ? 1 : 0;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#0b111b" stroke={color} strokeWidth={3} />
      {p > 0.01 && p < 0.999 && (
        <path d={`M${x} ${y}L${x} ${y - r + 4}A${r - 4} ${r - 4} 0 ${large} 1 ${x + Math.cos(a) * (r - 4)} ${y + Math.sin(a) * (r - 4)}Z`} fill={color} opacity={0.45} />
      )}
      {p >= 0.999 && <circle cx={x} cy={y} r={r - 4} fill={color} opacity={0.45} />}
      <line x1={x} y1={y} x2={x + Math.cos(a) * (r - 6)} y2={y + Math.sin(a) * (r - 6)} stroke={color} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const T = s.get(S.life) * voice.duration;
  const pulse = 0.5 + 0.5 * Math.sin(T * 2.6);
  const intro = s.get(S.intro);
  const gate = s.get(S.gate);
  const gateY = (1 - gate) * -420;
  const cells = s.get(S.cells);
  const fresh = s.get(S.fresh);
  const clientDark = s.get(S.clientDark);
  const readOn = s.get(S.readOn);
  const live = s.get(S.live);
  const ph = s.get(S.ph);
  const closed = s.get(S.closed);
  const flow = s.get(S.flow);
  const bytesOn = s.get(S.bytes);
  const shrink = s.get(S.shrink);
  const tSmall = s.get(S.tSmall);
  const numsOut = s.get(S.numsOut);

  // The tape's right end, and where the head glows.
  const end = Math.max(TX0 + 52 * fresh, tapeEnd(cells));
  const railX1 = lerp(TX0, end + 22, fresh);

  // stream0: dots from the provider to the client, before the proxy.
  const dots0: JSX.Element[] = [];
  const s0 = s.get(S.stream0);
  if (s0 > 0.01) {
    for (let i = 0; i < 14; i++) {
      const u = ((T * 0.32 + i / 14) % 1 + 1) % 1;
      const x = lerp(PVX - 110, CLX + 100, u);
      dots0.push(<rect key={i} x={x} y={CLY - 6} width={14 + (i % 3) * 8} height={12} rx={6} fill={i % 4 === 0 ? PROD_LIT : '#e8eef8'} opacity={s0} />);
    }
  }
  // bytes from the provider into the gate (line 5 on)
  const bytes: JSX.Element[] = [];
  if (bytesOn > 0.01) {
    for (let i = 0; i < 9; i++) {
      const u = ((flow * 0.55 + i / 9) % 1 + 1) % 1;
      const x = lerp(PVX - 110, GX1 - 6, u);
      bytes.push(<rect key={i} x={x} y={PVY + 18} width={12} height={12} rx={3} fill={PROD_LIT} opacity={bytesOn * clamp((1 - u) * 6)} />);
    }
  }

  // The request card.
  const card = s.get(S.card);
  const relabel = s.get(S.relabel);
  const toGate = s.get(S.toGate);
  const pass = s.get(S.pass);
  const cardX = lerp(CLX, 395, smooth(card));
  const pillX = lerp(395, GX0 - 95, toGate) + pass * 140;
  const pillY = lerp(CLY, 170, toGate);
  // The second card that bounces.
  const bad = s.get(S.bad);
  const bounce = s.get(S.bounce);
  const badX = lerp(CLX + 100, GX0 - 95, smooth(bad)) - bounce * 120;
  const badY = 290 + bounce * 18;

  // The ticket.
  const ticket = s.get(S.ticket);
  const tkX = lerp(GCX, 160, smooth(ticket));
  const tkY = lerp(GY0 + 40, 360, smooth(ticket)) - Math.sin(Math.PI * ticket) * 140;
  const tkK = lerp(0.3, 1, smooth(ticket)) * lerp(1, 0.85, tSmall);
  const tkYs = lerp(tkY, 330, tSmall);

  // The reader's playhead on the tape.
  const P = phX(ph);
  const readers = s.get(S.readers);

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs id={ID} />
      <Pool id={ID} x={760} y={300} rx={680} ry={300} />

      {/* the original stream, before the proxy */}
      {s0 > 0.01 && <line x1={CLX + 95} y1={CLY} x2={PVX - 105} y2={CLY} stroke="#6c7891" strokeWidth={3} opacity={s0 * 0.7} />}
      {dots0}
      {/* the proxy calling the provider */}
      {s.get(S.callP) > 0.01 && (
        <g>
          <DrawLine x1={GX1 + 4} y1={PVY + 24} x2={PVX - 108} y2={PVY + 24} p={s.get(S.callP)} color={PROD} width={5} />
          <Txt x={(GX1 + PVX - 105) / 2} y={PVY - 14} size={26} color={PROD_LIT} opacity={s.get(S.callWord)}>
            calls the provider
          </Txt>
        </g>
      )}
      {bytes}

      {/* the tape under the gate */}
      {fresh > 0.01 && (
        <g>
          <Rail x0={TX0 - 18} x1={railX1} y={TCY} h={CH + 24} />
          {W.map((w, k) => {
            const a = clamp(cells - k);
            if (a <= 0) return null;
            const e = smooth(a);
            const x = lerp(GCX - w / 2, SLOT[k], e);
            const y = lerp(GY1 - 40, TY, Math.min(1, e * 1.3));
            const read = readOn * clamp(1 - Math.abs(ph - k)) * (1 - clientDark);
            const many = readers > 0 ? [0, 1, 2].reduce((m, j) => Math.max(m, clamp(1 - Math.abs(clamp(readers * 1.5 - j * 0.25) * 9 - k))), 0) * (1 - s.get(S.readersOut)) : 0;
            return (
              <Cell key={k} id={ID} x={x} y={y} w={w} h={CH} seed={k + 3} lit={Math.max(read, many)} litColor={live > 0.5 && k === 8 ? RIGHT : READ_LIT} opacity={clamp(a * 3)} />
            );
          })}
          <Shine id={ID} x0={TX0 - 18} x1={railX1} y={TCY} h={CH + 14} phase={T / 6} />
          {closed < 0.5 && <Head id={ID} x={end + 6} y={TCY} h={CH} pulse={pulse} opacity={fresh} />}
          <Txt x={TX0 + 80} y={TY + CH + 54} size={26} color={TAPE_LIT} anchor="start" opacity={fresh * (1 - clamp(cells))}>
            new stream
          </Txt>
        </g>
      )}

      {/* closed latch */}
      {closed > 0.01 && (
        <g opacity={clamp(closed * 2)} transform={`translate(${end + 16},${TCY}) scale(${lerp(1.6, 1, clamp(closed))})`}>
          <rect x={-6} y={-CH / 2 - 14} width={12} height={CH + 28} rx={6} fill="#e8eef8" />
          <rect x={-2} y={-CH / 2 - 52} width={26} height={22} rx={4} fill="#e8eef8" />
          <path d="M3 -87v-8a8 8 0 0 1 16 0v8" fill="none" stroke="#e8eef8" strokeWidth={4} />
        </g>
      )}
      <Txt x={end - 4} y={TY - 22} size={26} anchor="end" opacity={clamp(closed * 2)}>
        closed
      </Txt>

      {/* the gate */}
      {gate > 0.01 && <Gate y={gateY} flash={Math.max(s.get(S.gateFlash), pass * (1 - pass) * 3)} />}

      {/* allowlist plaque inside the gate */}
      {s.get(S.plaque) > 0.01 && (
        <g opacity={vis(s.get(S.plaque), s.get(S.plaqueOut))}>
          <Txt x={GCX} y={GY0 + 88} size={26} color={TAPE_LIT} halo={false}>
            allowlist
          </Txt>
          <rect x={GX0 + 30} y={GY0 + 108} width={GX1 - GX0 - 60} height={40} rx={8} fill={RIGHT} opacity={0.18 * s.get(S.okTick)} />
          <Txt x={GX0 + 40} y={GY0 + 136} size={21} mono anchor="start" weight={600} halo={false}>
            model.example
          </Txt>
          <Tick x={GX1 - 48} y={GY0 + 128} r={14} p={s.get(S.okTick)} />
          <Txt x={GX0 + 40} y={GY0 + 182} size={21} mono anchor="start" weight={600} halo={false}>
            llm.example
          </Txt>
          <ExampleTag x={GCX} y={GY0 + 236} text="example hosts" />
        </g>
      )}

      {/* the bucket that batches bytes */}
      {s.get(S.bucket) > 0.01 && (
        <g opacity={s.get(S.bucket)}>
          <rect x={GCX - 40} y={GY0 + 82} width={80} height={170} rx={10} fill="#0e1622" stroke="#8a9ab3" strokeWidth={3} />
          <rect
            x={GCX - 36}
            y={GY0 + 248 - 162 * s.get(S.fill)}
            width={72}
            height={162 * s.get(S.fill)}
            rx={7}
            fill={PROD}
            opacity={0.9}
          />
          <line x1={GCX - 48} x2={GCX + 48} y1={GY0 + 86} y2={GY0 + 86} stroke="#e8eef8" strokeWidth={3} strokeDasharray="6 5" />
          <g opacity={1 - numsOut}>
            <Txt x={GCX + 54} y={GY0 + 96} size={26} anchor="start" opacity={s.get(S.kb)} halo={false}>
              4 KB
            </Txt>
            <ClockFace x={GX0 + 46} y={GY0 + 180} r={22} p={s.get(S.clock)} color={TAPE_LIT} />
            <Txt x={GX0 + 46} y={GY0 + 232} size={22} opacity={s.get(S.ms)} halo={false}>
              50 ms
            </Txt>
          </g>
        </g>
      )}
      <Txt x={GX1 + 30} y={TY - 30} size={26} anchor="start" color={DIM} opacity={s.get(S.batchWord)}>
        a batch becomes one append
      </Txt>

      {/* the client never touches the upstream */}
      {s.get(S.upWire) > 0.01 && (
        <g opacity={1 - s.get(S.upOut)}>
          <path
            d={`M${CLX + 60} ${CLY - 52}Q${640} ${-70} ${PVX - 60} ${PVY - 52}`}
            fill="none"
            stroke="#8a94a6"
            strokeWidth={4}
            strokeDasharray="10 9"
            pathLength={1}
            opacity={0.9}
            style={{ strokeDasharray: `${s.get(S.upWire)} 1` }}
          />
          <Cross x={360} y={64} r={22} p={s.get(S.upCross)} />
        </g>
      )}

      {/* the client reading the tape */}
      {readOn > 0.01 && (
        <g opacity={readOn * (1 - clientDark)}>
          <path
            d={`M${CLX + 70} ${tkYs + 20}C${420} ${tkYs + 30} ${P.x - 120} ${TCY} ${P.x - 12} ${TCY}`}
            fill="none"
            stroke={live > 0.5 ? RIGHT : READ_LIT}
            strokeWidth={4}
          />
          <Playhead x={P.x} y={TY} w={P.w} h={CH} color={live > 0.5 ? RIGHT : READ_LIT} glow={live} />
        </g>
      )}
      <Txt x={360} y={TCY + 70} size={26} color={READ_LIT} opacity={s.get(S.readWord)}>
        reads the tape
      </Txt>
      <Txt x={P.x + P.w / 2} y={TY + CH + 54} size={26} color={READ_LIT} opacity={s.get(S.beatWord)}>
        one beat behind
      </Txt>
      <Txt x={360} y={TCY + 70} size={26} color={READ_LIT} opacity={s.get(S.fromStart)}>
        reads again from the start
      </Txt>

      {/* many readers */}
      {readers > 0.01 &&
        [0, 1, 2].map((j) => {
          const p = clamp(readers * 1.5 - j * 0.25) * 9;
          const Q = phX(p);
          return <Playhead key={j} x={Q.x} y={TY} w={Q.w} h={CH} color={READ_LIT} opacity={clamp(readers * 8 - j) * (1 - s.get(S.readersOut))} />;
        })}
      <Txt x={GX1 + 30} y={TY - 30} size={26} anchor="start" color={READ_LIT} opacity={clamp(readers * 8) * (1 - s.get(S.readersOut))}>
        any number of readers
      </Txt>

      {/* time to live */}
      {s.get(S.ttl) > 0.01 && (
        <g opacity={s.get(S.ttl)}>
          <rect x={TX0} y={TY + CH + 26} width={(1210 - TX0) * (1 - 0.35 * s.get(S.ttlRun))} height={10} rx={5} fill={TAPE_LIT} opacity={0.8} />
          <Txt x={TX0} y={TY + CH + 72} size={26} anchor="start">
            {s.get(S.ttlDay) > 0.5 ? 'time-to-live: 24 hours by default' : 'time-to-live'}
          </Txt>
        </g>
      )}

      <Stamp x={960} y={330} text="nothing lost" color={RIGHT} p={s.get(S.nothing)} size={40} rotate={-4} />

      {/* the request card (line 1), then a pill */}
      {card > 0.01 && shrink < 0.99 && (
        <g transform={`translate(${cardX},${CLY + 10}) scale(${lerp(0.3, 1, smooth(card)) * (1 - shrink * 0.6)})`} opacity={clamp(card * 3) * (1 - shrink)}>
          <rect x={-160} y={-112} width={320} height={224} rx={18} fill="#131c2b" stroke="#c9d6ea" strokeWidth={2.5} />
          <text x={0} y={-76} fontSize={26} fontWeight={800} fontFamily={UI} textAnchor="middle" fill="#e8eef8">
            durable fetch
          </text>
          <g opacity={clamp(s.get(S.inner) * 2)} transform={`scale(${lerp(0.6, 1, clamp(s.get(S.inner)))})`}>
            <rect x={-130} y={-56} width={260} height={40} rx={10} fill="#0b111b" stroke="#6c7891" strokeWidth={2} />
            <text x={0} y={-29} fontSize={21} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={DIM}>
              a normal request
            </text>
          </g>
          <g opacity={clamp(s.get(S.hURL) * 2)} transform={`translate(0,${(1 - clamp(s.get(S.hURL))) * 14})`}>
            <rect x={-130} y={-6} width={260} height={40} rx={10} fill={TAPE_LIT} />
            <text x={0} y={21} fontSize={21} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={DARK}>
              Upstream-URL
            </text>
          </g>
          <g opacity={clamp(s.get(S.hAuth) * 2)} transform={`translate(${(1 - smooth(s.get(S.hAuth))) * -220},0)`}>
            <rect x={-150} y={44} width={300} height={40} rx={10} fill={relabel > 0.5 ? TAPE_LIT : '#c9d6ea'} />
            <text x={0} y={71} fontSize={relabel > 0.5 ? 20 : 21} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={DARK} opacity={Math.abs(relabel - 0.5) * 2}>
              {relabel > 0.5 ? 'Upstream-Authorization' : 'Authorization'}
            </text>
          </g>
        </g>
      )}
      <Pill x={pillX} y={pillY} text="to model.example" color={s.get(S.okTick) > 0.5 ? RIGHT : '#c9d6ea'} opacity={clamp(shrink * 2) * (1 - pass)} k={lerp(0.8, 1, shrink)} />
      {bad > 0.01 && (
        <g opacity={1 - s.get(S.badOut)}>
          <g transform={`rotate(${-bounce * 8},${badX},${badY})`}>
            <Pill x={badX} y={badY} text="to other.example" color={bounce > 0.3 ? TROUBLE : '#c9d6ea'} opacity={clamp(bad * 3)} />
          </g>
          <Stamp x={330} y={370} text="not in allowlist" p={s.get(S.notIn)} size={28} rotate={-4} />
        </g>
      )}

      {/* the ticket */}
      {ticket > 0.01 && (
        <g transform={`translate(${tkX},${tkYs}) scale(${tkK})`} opacity={clamp(ticket * 3)}>
          {s.get(S.tGlow) > 0.01 && <ellipse cx={0} cy={0} rx={170} ry={100} fill={`url(#${ID}-glow)`} opacity={s.get(S.tGlow)} />}
          <path d="M-115 -58h230v38a20 20 0 0 0 0 40v38h-230v-38a20 20 0 0 0 0-40z" fill="#f1e3bf" stroke="#fff6df" strokeWidth={2} />
          <line x1={-60} y1={-50} x2={-60} y2={50} stroke="#8a7a55" strokeWidth={2} strokeDasharray="5 5" />
          <text x={-88} y={8} fontSize={25} fontWeight={800} fontFamily={UI} textAnchor="middle" fill="#3b2f16" transform="rotate(-90,-88,0)">
            ticket
          </text>
          <text x={28} y={-18} fontSize={25} fontWeight={800} fontFamily={UI} textAnchor="middle" fill="#3b2f16" opacity={s.get(S.tSigned)}>
            signed URL
          </text>
          <g opacity={1 - tSmall}>
            <g opacity={clamp(s.get(S.tStamp) * 2)} transform={`translate(-6,22) rotate(-8) scale(${lerp(1.6, 1, clamp(s.get(S.tStamp)))})`}>
              <rect x={-38} y={-15} width={76} height={30} rx={5} fill="none" stroke="#b2402f" strokeWidth={3} />
              <text x={0} y={7} fontSize={20} fontWeight={800} fontFamily={UI} textAnchor="middle" fill="#b2402f">
                signed
              </text>
            </g>
            <g opacity={s.get(S.tClock)}>
              <circle cx={62} cy={14} r={13} fill="none" stroke="#3b2f16" strokeWidth={3} />
              <path d="M62 6v8l6 4" fill="none" stroke="#3b2f16" strokeWidth={3} strokeLinecap="round" />
              <text x={62} y={48} fontSize={20} fontWeight={700} fontFamily={UI} textAnchor="middle" fill="#3b2f16">
                expires
              </text>
            </g>
          </g>
        </g>
      )}
      <Txt x={160} y={445} size={26} color="#f1e3bf" opacity={s.get(S.tName) * (1 - tSmall)}>
        its ticket
      </Txt>

      {/* client and provider */}
      <Box id={ID} x={CLX} y={CLY} w={190} h={100} color={READ} label="Client" size={32} dark={clientDark} opacity={intro} />
      <Box id={ID} x={PVX} y={PVY} w={210} h={100} color={PROD} label="Model provider" size={26} opacity={intro} />
      <g opacity={s.get(S.existing)}>
        <Txt x={PVX - 10} y={PVY + 88} size={24} color={DIM}>
          an existing
        </Txt>
        <Txt x={PVX - 10} y={PVY + 118} size={24} color={DIM}>
          streaming endpoint
        </Txt>
      </g>
      <Txt x={CLX} y={CLY - 70} size={26} color={TROUBLE} opacity={s.get(S.closedWord)}>
        tab closed
      </Txt>
      <Txt x={CLX + 10} y={CLY - 70} size={26} color={READ_LIT} opacity={s.get(S.sameId)}>
        same request id
      </Txt>
      <Txt x={GCX} y={GY0 - 22} size={40} weight={800} opacity={s.get(S.fork)}>
        one fork
      </Txt>
      <Txt x={PVX - 10} y={PVY + 92} size={24} color={DIM} opacity={s.get(S.never)}>
        never knew you left
      </Txt>
    </Camera>
  );
}
export const vizScene = () => scene;

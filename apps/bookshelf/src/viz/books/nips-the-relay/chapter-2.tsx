// The Relay, chapter 2: one wire, one gate. The gate shuts in front of private rooms, a proof card is built tag by
// tag beside the client, signed with the key, checked at the gate, and the gate opens for the rest of the connection.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AMBER_LIT,
  CastDefs,
  Card,
  Check,
  Client,
  Cross,
  DIM,
  Door,
  ExampleTag,
  GREEN,
  Glow,
  INKD,
  KeyIcon,
  Label,
  NO,
  ROSE,
  ROSE_LIT,
  SKY,
  SKY_LIT,
  SOFT,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'nips-the-relay-2';

// ── layout ─────────────────────────────────────────────────────────────────
const WIRE_Y = 430;
const CLIENT = { x: 92, y: WIRE_Y };
const KEY_AT = { x: 92, y: 378 };
const GATE = { x: 630, l: 552, r: 708, top: 204, bottom: 486 };
const RELAY = { x: 1135, b: 520, h: 300 };
const ROOMS = [
  { x: 848, name: 'direct messages' },
  { x: 1004, name: 'paid shelf' },
];
const ROOM_B = 345;
const ROOM_H = 130;
const CARD = { x: 140, y: 52, w: 380, h: 330 };
const SLIP = { x: 150, y: 400, w: 270, h: 64 };
const CHALLENGE = 'ch-3f1a9c7e5b2d';
const LAMPS = ['relay', 'challenge', 'time', 'signature'];
const OTHER = { x: 880, b: 372, h: 170 }; // a different relay, for "replayed elsewhere"
const DIAL = { x: 830, y: 232, r: 72 };

// a repeatable scramble, as a function of time only
const GLYPHS = '0123456789abcdef';
const scramble = (i: number, tick: number) => GLYPHS[Math.abs(Math.floor(Math.sin(i * 91.7 + tick * 12.9898) * 43758.5453)) % 16];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const intro = tl.channel('intro', 0);
  const traffic = tl.channel('traffic', 1);
  const rooms = tl.channel('rooms', 0);
  const roomsAway = tl.channel('roomsAway', 0);
  const gate = tl.channel('gate', 0); // 0 open … 1 shut
  const who = tl.channel('who', 0);
  const req = tl.channel('req', 0); // someone else's request: out and back
  const closed = tl.channel('closed', 0);
  const prefix = tl.channel('prefix', 0);
  const notErr = tl.channel('notErr', 0);
  const invite = tl.channel('invite', 0);
  const closedOut = tl.channel('closedOut', 0);
  const slip = tl.channel('slip', 0);
  const shuffle = tl.channel('shuffle', 0);
  const fresh = tl.channel('fresh', 0);
  const slipOut = tl.channel('slipOut', 0);
  const card = tl.channel('card', 0);
  const kind = tl.channel('kind', 0);
  const ephem = tl.channel('ephem', 0);
  const stored = tl.channel('stored', 0);
  const bcast = tl.channel('bcast', 0);
  const sigSlot = tl.channel('sigSlot', 0);
  const stickersOut = tl.channel('stickersOut', 0);
  const relayTag = tl.channel('relayTag', 0);
  const fits = tl.channel('fits', 0);
  const other = tl.channel('other', 0);
  const otherOut = tl.channel('otherOut', 0);
  const chTag = tl.channel('chTag', 0);
  const copy = tl.channel('copy', 0);
  const advance = tl.channel('advance', 0);
  const advanceOut = tl.channel('advanceOut', 0);
  const created = tl.channel('created', 0);
  const dial = tl.channel('dial', 0);
  const fence3 = tl.channel('fence3', 0);
  const yesterday = tl.channel('yesterday', 0);
  const dialOut = tl.channel('dialOut', 0);
  const stampKey = tl.channel('stampKey', 0);
  const signed = tl.channel('signed', 0);
  const send = tl.channel('send', 0);
  const lamps = tl.channel('lamps', 0);
  const authed = tl.channel('authed', 0);
  const through = tl.channel('through', 0);
  const checksOut = tl.channel('checksOut', 0);
  const restrict = tl.channel('restrict', 0);
  const proven = tl.channel('proven', 0);
  const twoWords = tl.channel('twoWords', 0);
  const twoOut = tl.channel('twoOut', 0);
  const olds = tl.channel('olds', 0);
  const keyBig = tl.channel('keyBig', 0);
  const toNote = tl.channel('toNote', 0);
  const toProof = tl.channel('toProof', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(intro, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // 0 · most relays talk to anyone; some hold private rooms; the gate shuts
  tl.tween(rooms, 1, { at: voice.on(0, 'private rooms'), dur: 2.4, ease: ease.linear });
  tl.tween(gate, 1, { at: voice.on(0, 'who'), dur: 0.9, ease: ease.move });
  tl.tween(traffic, 0, { at: voice.on(0, 'who'), dur: 0.8, ease: ease.move });
  tl.tween(who, 1, { at: voice.on(0, 'who'), dur: 0.5, ease: ease.pop });

  // 1 · someone else's messages → CLOSED, auth-required: — an invitation
  tl.tween(who, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  tl.tween(req, 1, { at: voice.on(1, 'Ask'), dur: 3.0, ease: ease.linear });
  tl.tween(closed, 1, { at: voice.on(1, 'closed') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(prefix, 1, { at: voice.on(1, 'auth required') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(notErr, 1, { at: voice.on(1, 'Not an error'), dur: 0.4, ease: ease.enter });
  tl.tween(invite, 1, { at: voice.on(1, 'An invitation') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(closedOut, 1, { at: voice.at(2) + 0.3, dur: 0.6, ease: ease.move });

  // 2 · the challenge: one random string, this connection only
  tl.tween(slip, 1, { at: voice.on(2, 'challenge'), dur: 1.4, ease: ease.move });
  tl.tween(shuffle, 1, { at: voice.on(2, 'random'), dur: 1.0, ease: ease.linear });
  tl.tween(fresh, 1, { at: voice.on(2, 'fresh') - 0.05, dur: 0.5, ease: ease.enter });

  // 3 · kind 22242, ephemeral; its only job is to be signed
  tl.tween(fresh, 0, { at: voice.at(3) + 1.0, dur: 0.5, ease: ease.move });
  tl.tween(roomsAway, 1, { at: voice.at(3), dur: 0.7, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(3, 'client answers'), dur: 0.9, ease: ease.move });
  tl.tween(kind, 1, { at: voice.on(3, 'twenty-two'), dur: 0.45, ease: ease.enter });
  tl.tween(ephem, 1, { at: voice.on(3, 'ephemeral'), dur: 0.5, ease: ease.pop });
  tl.tween(stored, 1, { at: voice.on(3, 'not meant'), dur: 0.5, ease: ease.enter });
  tl.tween(bcast, 1, { at: voice.on(3, 'never broadcast'), dur: 0.6, ease: ease.enter });
  tl.tween(sigSlot, 1, { at: voice.on(3, 'signed') - 0.1, dur: 0.5, ease: ease.enter });

  // 4 · the relay tag (only this relay) and the challenge tag (copied off the slip)
  tl.tween(stickersOut, 1, { at: voice.on(4, 'Two tags'), dur: 0.6, ease: ease.move });
  tl.tween(relayTag, 1, { at: voice.on(4, 'relay tag'), dur: 0.5, ease: ease.pop });
  tl.tween(fits, 1, { at: voice.on(4, 'which relay'), dur: 0.9, ease: ease.draw });
  tl.tween(other, 1, { at: voice.on(4, 'replayed') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(otherOut, 1, { at: voice.on(4, 'echoes'), dur: 0.5, ease: ease.move });
  tl.tween(chTag, 1, { at: voice.on(4, 'challenge tag'), dur: 0.5, ease: ease.pop });
  tl.tween(copy, 1, { at: voice.on(4, 'echoes'), dur: 0.9, ease: ease.move });
  tl.tween(advance, 1, { at: voice.on(4, 'prepared') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(slipOut, 1, { at: voice.end(4) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(advanceOut, 1, { at: voice.end(4) + 0.4, dur: 0.5, ease: ease.move });

  // 5 · created_at within about ten minutes: a third fence
  tl.tween(created, 1, { at: voice.on(5, 'timestamp') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(dial, 1, { at: voice.on(5, 'ten minutes') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(fence3, 1, { at: voice.on(5, 'third fence'), dur: 0.5, ease: ease.pop });
  tl.tween(yesterday, 1, { at: voice.on(5, 'replaying'), dur: 0.9, ease: ease.move });
  tl.tween(dialOut, 1, { at: voice.at(6) + 0.6, dur: 0.6, ease: ease.move });

  // 6 · sign it, send it inside AUTH, four checks, the gate opens for good
  const signAt = voice.on(6, 'Sign');
  tl.tween(stampKey, 1, { at: signAt - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(signed, 1, { at: signAt + 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(send, 1, { at: voice.on(6, 'back') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(lamps, 1, { at: voice.on(6, 'all'), dur: 0.4, ease: ease.linear });
  tl.tween(lamps, 2, { at: voice.on(6, 'three'), dur: 0.4, ease: ease.linear });
  tl.tween(lamps, 3, { at: voice.on(6, 'fences'), dur: 0.4, ease: ease.linear });
  tl.tween(lamps, 4, { at: voice.on(6, 'signature'), dur: 0.4, ease: ease.linear });
  const authAt = voice.on(6, 'authenticated');
  tl.tween(gate, 0, { at: authAt - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(authed, 1, { at: authAt - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(roomsAway, 0, { at: authAt, dur: 0.8, ease: ease.move });
  tl.tween(through, 1, { at: authAt, dur: 1.1, ease: ease.move });
  tl.tween(traffic, 1, { at: voice.on(6, 'every later'), dur: 0.6, ease: ease.enter });

  // 7 · restricted: proven, still not allowed
  tl.tween(checksOut, 1, { at: voice.at(7) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(restrict, 1, { at: voice.on(7, 'restricted') - 0.9, dur: 1.3, ease: ease.linear });
  tl.tween(proven, 1, { at: voice.on(7, 'proved'), dur: 0.5, ease: ease.enter });
  tl.tween(twoWords, 1, { at: voice.on(7, 'Authentication'), dur: 1.4, ease: ease.linear });
  tl.tween(twoOut, 1, { at: voice.at(8) + 1.6, dur: 0.6, ease: ease.move });

  // 8 · no cookies, no passwords, no session tokens; one keypair
  tl.tween(olds, 1, { at: voice.on(8, 'cookies') - 0.2, dur: 0.6, ease: ease.linear });
  tl.tween(olds, 2, { at: voice.on(8, 'passwords') - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(olds, 3, { at: voice.on(8, 'session') - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(olds, 4, { at: voice.on(8, 'steal'), dur: 1.0, ease: ease.linear });
  tl.tween(keyBig, 1, { at: voice.on(8, 'keypair'), dur: 0.7, ease: ease.move });
  tl.tween(toNote, 1, { at: voice.on(8, 'signs your notes'), dur: 0.7, ease: ease.draw });
  tl.tween(toProof, 1, { at: voice.on(8, 'signs your way'), dur: 0.7, ease: ease.draw });

  return {
    tl, cam, life, intro, traffic, rooms, roomsAway, gate, who, req, closed, prefix, notErr, invite, closedOut, slip,
    shuffle, fresh, slipOut, card, kind, ephem, stored, bcast, sigSlot, stickersOut, relayTag, fits, other, otherOut,
    chTag, copy, advance, advanceOut, created, dial, fence3, yesterday, dialOut, stampKey, signed, send, lamps, authed,
    through, checksOut, restrict, proven, twoWords, twoOut, olds, keyBig, toNote, toProof,
  };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Gate({ shut, lamps, t }: { shut: number; lamps: number; t: number }) {
  const barsBottom = lerp(GATE.top + 34, GATE.bottom, smooth(shut));
  const bars = [0, 1, 2, 3, 4].map((i) => lerp(GATE.l + 26, GATE.r - 26, i / 4));
  return (
    <g>
      <Glow uid={UID} x={GATE.x} y={(GATE.top + GATE.bottom) / 2} r={190} opacity={0.35 + 0.08 * Math.sin(t * 1.2)} />
      <ellipse cx={GATE.x} cy={GATE.bottom + 6} rx={110} ry={12} fill="#000" opacity={0.35} />
      {bars.map((x, i) => (
        <g key={i}>
          <rect x={x - 4} y={GATE.top + 10} width={8} height={barsBottom - GATE.top - 10} fill={`url(#${UID}-frame)`} />
          <polygon points={`${x - 6},${barsBottom - 2} ${x + 6},${barsBottom - 2} ${x},${barsBottom + 12}`} fill={ROSE_LIT} />
        </g>
      ))}
      {[0.38, 0.72].map((k, i) => {
        const y = lerp(GATE.top + 22, GATE.bottom, k);
        if (y > barsBottom - 6) return null;
        return <rect key={i} x={GATE.l + 14} y={y - 4} width={GATE.r - GATE.l - 28} height={8} fill="#9f1239" />;
      })}
      {/* posts and lintel */}
      <rect x={GATE.l - 14} y={GATE.top - 8} width={24} height={GATE.bottom - GATE.top + 8} rx={5} fill={`url(#${UID}-frame)`} />
      <rect x={GATE.r - 10} y={GATE.top - 8} width={24} height={GATE.bottom - GATE.top + 8} rx={5} fill={`url(#${UID}-frame)`} />
      <rect x={GATE.l - 22} y={GATE.top - 22} width={GATE.r - GATE.l + 44} height={30} rx={8} fill={`url(#${UID}-frame)`} />
      {LAMPS.map((_, i) => {
        const on = clamp01(lamps - i);
        const x = lerp(GATE.l + 4, GATE.r - 4, i / 3);
        return (
          <g key={i}>
            {on > 0.01 && <circle cx={x} cy={GATE.top - 7} r={22} fill={`url(#${UID}-glow-green)`} opacity={on} />}
            <circle cx={x} cy={GATE.top - 7} r={8} fill={on > 0.5 ? GREEN : '#3b1220'} stroke={on > 0.5 ? '#d1fae5' : '#7f1d3a'} strokeWidth={2} />
          </g>
        );
      })}
    </g>
  );
}

function Fence({ x, y, p, n }: { x: number; y: number; p: number; n: number }) {
  if (p <= 0.004) return null;
  return (
    <g opacity={clamp01(p * 1.5)} transform={`translate(${x},${y}) scale(${0.5 + 0.5 * p})`}>
      <circle r={15} fill={ROSE} />
      <text y={8} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={21} fill="#1a0610">
        {n}
      </text>
    </g>
  );
}

function Hand({ x, y, p }: { x: number; y: number; p: number }) {
  if (p <= 0.004) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -20})`} opacity={clamp01(p * 1.5)} fill={SKY_LIT}>
      <rect x={-16} y={-4} width={32} height={30} rx={10} />
      {[-12, -4, 4, 12].map((fx, i) => (
        <rect key={i} x={fx - 3.5} y={-26 + Math.abs(i - 1.5) * 3} width={7} height={28} rx={3.5} />
      ))}
      <rect x={-30} y={4} width={22} height={8} rx={4} transform="rotate(-35,-14,8)" />
    </g>
  );
}

function Cookie({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={20} fill="#b7794a" />
      {[
        [-7, -6],
        [6, -8],
        [2, 5],
        [-8, 7],
        [10, 6],
      ].map(([dx, dy], i) => (
        <circle key={i} cx={x + dx} cy={y + dy} r={2.6} fill="#3b2414" />
      ))}
    </g>
  );
}
function Password({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 38} y={y - 16} width={76} height={32} rx={6} fill="#1e293b" stroke="#94a3b8" strokeWidth={2} />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={x - 24 + i * 12} cy={y} r={4} fill="#e2e8f0" />
      ))}
    </g>
  );
}
function Token({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 30} y={y - 18} width={60} height={36} rx={6} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
      <rect x={x - 20} y={y - 7} width={40} height={5} rx={2} fill="#cbd5e1" />
      <rect x={x - 20} y={y + 3} width={26} height={5} rx={2} fill="#cbd5e1" />
    </g>
  );
}

function Seal({ x, y, s = 1, p = 1 }: { x: number; y: number; s?: number; p?: number }) {
  if (p <= 0.004) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s * (0.7 + 0.3 * p)})`} opacity={clamp01(p * 1.4)}>
      <circle r={17} fill={AMBER} />
      <circle r={12.5} fill="none" stroke="#7c4a03" strokeWidth={1.6} />
      <circle cx={-3} cy={0} r={4} fill="none" stroke="#7c4a03" strokeWidth={2} />
      <line x1={1} y1={0} x2={9} y2={0} stroke="#7c4a03" strokeWidth={2} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (c) => s.get(c);
  const t = g(scene.life) * voice.duration;
  const intro = g(scene.intro);
  const traffic = g(scene.traffic);
  const rooms = g(scene.rooms) * (1 - g(scene.roomsAway));
  const shut = g(scene.gate);
  const who = g(scene.who);
  const req = g(scene.req);
  const closed = g(scene.closed) * (1 - g(scene.closedOut));
  const prefix = g(scene.prefix);
  const notErr = g(scene.notErr);
  const invite = g(scene.invite);
  const slipU = g(scene.slip);
  const slipOp = clamp01(slipU * 3) * (1 - g(scene.slipOut));
  const shuffle = g(scene.shuffle);
  const fresh = g(scene.fresh);
  const cardU = g(scene.card);
  const kind = g(scene.kind);
  const ephem = g(scene.ephem);
  const stickersOut = g(scene.stickersOut);
  const stored = g(scene.stored) * (1 - stickersOut);
  const bcast = g(scene.bcast) * (1 - stickersOut);
  const sigSlot = g(scene.sigSlot);
  const relayTag = g(scene.relayTag);
  const fits = g(scene.fits);
  const other = g(scene.other) * (1 - g(scene.otherOut));
  const chTag = g(scene.chTag);
  const copy = g(scene.copy);
  const advance = g(scene.advance) * (1 - g(scene.advanceOut));
  const created = g(scene.created);
  const dialOut = g(scene.dialOut);
  const dial = g(scene.dial) * (1 - dialOut);
  const fence3 = g(scene.fence3);
  const yesterday = g(scene.yesterday) * (1 - dialOut);
  const stampKey = g(scene.stampKey);
  const signed = g(scene.signed);
  const send = g(scene.send);
  const lamps = g(scene.lamps);
  const authed = g(scene.authed);
  const through = g(scene.through);
  const checksOp = clamp01(lamps * 3) * (1 - g(scene.checksOut));
  const restrict = g(scene.restrict);
  const proven = g(scene.proven) * (1 - g(scene.twoOut));
  const twoOutU = g(scene.twoOut);
  const twoWords = g(scene.twoWords) * (1 - twoOutU);
  const olds = g(scene.olds);
  const keyBig = g(scene.keyBig);
  const toNote = g(scene.toNote);
  const toProof = g(scene.toProof);

  const flow = t * 0.45;
  const gateX = GATE.l - 30;

  // where the proof card is: beside the client, then folded into an AUTH frame on the wire, then through the gate
  const sendU = smooth(send);
  const thr = smooth(through);
  const cardK = lerp(lerp(0.25, 1, smooth(cardU)), 0.32, sendU);
  const envX = lerp(CARD.x, lerp(330, gateX - CARD.w * 0.32, sendU), sendU);
  const cardX = lerp(lerp(CLIENT.x, CARD.x, smooth(cardU)), envX, sendU) + thr * (RELAY.x - 60 - gateX);
  const cardY = lerp(lerp(CLIENT.y - 60, CARD.y, smooth(cardU)), WIRE_Y - CARD.h * 0.32 * 0.5, sendU);
  const cardOp = clamp01(cardU * 3) * (1 - clamp01(through * 2.2 - 1.2));

  // key: sits on the client, flies to stamp the signature slot, grows at the end
  const keyTo = { x: CARD.x + 300, y: CARD.y + 282 };
  const kfly = bump(stampKey);
  const keyX = lerp(KEY_AT.x, keyTo.x, kfly) + keyBig * 40;
  const keyY = lerp(KEY_AT.y, keyTo.y, kfly) - keyBig * 40;
  const keyS = 1.1 + keyBig * 0.6;

  // the AUTH frame label around the travelling card
  const frameOp = clamp01(send * 3 - 0.5) * (1 - clamp01(through * 3));

  // someone else's request
  const reqOut = clamp01(req / 0.5);
  const reqBack = clamp01((req - 0.5) / 0.5);
  const reqX = req < 0.5 ? lerp(CLIENT.x + 60, GATE.l - 40, smooth(reqOut)) : lerp(GATE.l - 40, 300, smooth(reqBack));
  const reqOp = req > 0 && req < 1 ? (req < 0.5 ? 1 : 1 - clamp01(reqBack * 3)) : 0;

  // slip from the relay along the wire to rest beside the client
  const slipX = lerp(RELAY.x - 80 - SLIP.w, SLIP.x, smooth(slipU));
  const resolved = (i: number) => shuffle * (CHALLENGE.length + 4) - i > 2;
  const slipText = CHALLENGE.split('')
    .map((c, i) => (i < 3 || resolved(i) ? c : scramble(i, Math.floor(t * 18))))
    .join('');

  // restricted: a request goes through the open gate to the DM room and bounces
  const rx = restrict < 0.6 ? lerp(GATE.r + 30, ROOMS[0].x - 10, smooth(restrict / 0.6)) : ROOMS[0].x - 10;
  const rOp = restrict > 0 && restrict < 0.75 ? 1 - clamp01((restrict - 0.6) / 0.15) : 0;
  const rLabel = clamp01((restrict - 0.62) * 4);

  const wireColor = mix(SKY, GREEN, authed);

  return (
    <Camera {...g(scene.cam)}>
      <CastDefs uid={UID} />
      <g opacity={intro}>
        {/* the wire */}
        <line x1={CLIENT.x} y1={WIRE_Y} x2={RELAY.x - 70} y2={WIRE_Y} stroke={wireColor} strokeWidth={lerp(2.5, 6, authed)} opacity={lerp(0.45, 0.9, authed)} />
        {authed > 0.01 && <line x1={CLIENT.x} y1={WIRE_Y} x2={RELAY.x - 70} y2={WIRE_Y} stroke={GREEN} strokeWidth={16} opacity={0.12 * authed} />}

        {/* rooms behind the gate */}
        {rooms > 0.004 &&
          ROOMS.map((r, i) => {
            const u = clamp01(rooms * 2.2 - i * 0.9);
            if (u <= 0.004) return null;
            const isDm = i === 0;
            return (
              <g key={i} opacity={u}>
                <line x1={r.x} y1={ROOM_B} x2={r.x} y2={WIRE_Y} stroke={ROSE} strokeWidth={2} opacity={0.5} />
                <Door uid={UID} x={r.x} bottom={ROOM_B} h={ROOM_H} glow={0.25} />
                <Label x={r.x} y={ROOM_B - ROOM_H - 22 - (isDm ? 32 : 0)} text={r.name} size={24} color={ROSE_LIT} weight={600} />
                {isDm && rLabel * (1 - twoOutU) > 0.004 && (
                  <g>
                    <rect x={r.x - 70} y={ROOM_B - 74} width={140} height={38} rx={8} fill="#2a0a14" stroke={ROSE} strokeWidth={2.5} opacity={rLabel * (1 - twoOutU)} />
                    <Label x={r.x} y={ROOM_B - 47} text="restricted:" size={24} color={ROSE_LIT} family={mono} opacity={rLabel * (1 - twoOutU)} halo={false} />
                  </g>
                )}
              </g>
            );
          })}

        {/* the relay */}
        <Door uid={UID} x={RELAY.x} bottom={RELAY.b} h={RELAY.h} sign="relay" swing={Math.sin(t * 1.1) * 0.03} glow={0.5 + 0.1 * Math.sin(t)} open={0.12 + 0.18 * authed} />

        {/* ordinary traffic */}
        <WireDots x1={CLIENT.x + 30} x2={shut > 0.5 ? GATE.l - 26 : RELAY.x - 80} flow={flow} opacity={traffic} stopAt={shut > 0.5} />

        <Gate shut={shut} lamps={lamps} t={t} />

        {/* client and its key */}
        <Client uid={UID} x={CLIENT.x} y={CLIENT.y + Math.sin(t * 1.2) * 2} />
        <KeyIcon uid={UID} x={keyX} y={keyY} s={keyS} glow={0.4 + 0.5 * proven + 0.5 * keyBig} />
        <Label x={CLIENT.x} y={CLIENT.y - 110} text="?" size={60} color={SKY_LIT} weight={800} opacity={who} />
        {proven > 0.004 && <Check x={KEY_AT.x + 40} y={KEY_AT.y - 30} s={12} p={proven} />}
        <Label x={keyX + 50} y={keyY + 46} text="one keypair" size={30} color={AMBER_LIT} anchor="start" weight={700} opacity={keyBig} />
      </g>

      {/* someone else's request flies out and bounces */}
      {reqOp > 0.004 && (
        <g opacity={reqOp}>
          <rect x={reqX - 34} y={WIRE_Y - 20} width={68} height={40} rx={8} fill="#0c1a26" stroke={SKY} strokeWidth={2.5} />
          <text x={reqX - 8} y={WIRE_Y + 8} textAnchor="middle" fontFamily={mono} fontWeight={700} fontSize={20} fill={SKY_LIT}>
            REQ
          </text>
          <circle cx={reqX + 22} cy={WIRE_Y} r={7} fill="#a78bfa" />
          <Label x={reqX} y={WIRE_Y - 38} text="someone else's DMs" size={24} color={SKY_LIT} weight={600} />
        </g>
      )}

      {/* CLOSED, with its machine-readable prefix */}
      {closed > 0.004 && (
        <g opacity={clamp01(closed * 2)} transform={`translate(${lerp(GATE.l - 120, 0, smooth(closed))},0)`}>
          <Card uid={UID} x={150} y={100} w={370} h={250} tone="rose">
            <text x={335} y={168} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={48} fill={ROSE_LIT}>
              CLOSED
            </text>
            {prefix > 0.01 && <rect x={180} y={196} width={310} height={52} rx={10} fill={ROSE} opacity={0.18 + 0.25 * bump(prefix) + 0.55 * prefix} />}
            <text x={335} y={232} textAnchor="middle" fontFamily={mono} fontWeight={700} fontSize={30} fill={prefix > 0.5 ? '#1a0610' : ROSE_LIT} opacity={0.35 + 0.65 * prefix}>
              auth-required:
            </text>
            <Cross x={210} y={300} s={14} p={notErr * (1 - invite)} />
            <Label x={240} y={309} text="not an error" size={26} color={SOFT} anchor="start" weight={600} opacity={notErr * (1 - invite)} />
            <Hand x={212} y={302} p={invite} />
            <Label x={250} y={309} text="an invitation" size={28} color={SKY_LIT} anchor="start" weight={700} opacity={invite} />
          </Card>
        </g>
      )}

      {/* the challenge slip */}
      {slipOp > 0.004 && (
        <g opacity={slipOp}>
          <rect x={slipX} y={SLIP.y} width={SLIP.w} height={SLIP.h} rx={8} fill="#2a0a14" stroke={ROSE} strokeWidth={2.5} />
          <text x={slipX + 14} y={SLIP.y + 26} fontFamily={mono} fontWeight={800} fontSize={20} fill={ROSE}>
            AUTH
          </text>
          <text x={slipX + 14} y={SLIP.y + 53} fontFamily={mono} fontWeight={700} fontSize={24} fill={ROSE_LIT}>
            {slipText}
          </text>
          <Label x={slipX + SLIP.w - 12} y={SLIP.y + 26} text="challenge" size={20} color={ROSE_LIT} anchor="end" weight={600} halo={false} opacity={1 - chTag} />
          <ExampleTag x={slipX + 4} y={SLIP.y + SLIP.h + 28} text="a made-up challenge" anchor="start" opacity={clamp01(slipU * 2 - 1)} />
          <Label x={slipX + SLIP.w / 2} y={SLIP.y - 14} text="this connection only" size={24} color={ROSE_LIT} weight={600} opacity={fresh} />
        </g>
      )}

      {/* another relay: the proof would not fit it */}
      {other > 0.004 && (
        <g opacity={other}>
          <Door uid={UID} x={OTHER.x} bottom={OTHER.b} h={OTHER.h} dim={0.6} glow={0.2} />
          <Label x={OTHER.x} y={OTHER.b - OTHER.h - 26} text="another relay" size={24} color={DIM} weight={600} />
          <Cross x={OTHER.x} y={OTHER.b - OTHER.h * 0.5} s={26} p={clamp01(other * 1.6 - 0.4)} width={7} />
        </g>
      )}

      {/* the proof card */}
      {cardOp > 0.004 && (
        <g opacity={cardOp} transform={`translate(${cardX},${cardY}) scale(${cardK})`}>
          <ProofCard
            kind={kind}
            ephem={ephem}
            stored={stored}
            bcast={bcast}
            sigSlot={sigSlot}
            relayTag={relayTag}
            chTag={chTag}
            copy={copy}
            created={created}
            fence3={fence3}
            signed={signed}
            t={t}
            tagsOp={1 - sendU}
            inner={1 - clamp01(sendU * 2.5)}
          />
        </g>
      )}
      {frameOp > 0.004 && (
        <g opacity={frameOp}>
          <text x={cardX + (CARD.w * cardK) / 2} y={cardY + CARD.h * cardK * 0.42} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={24} fill={INKD}>
            22242
          </text>
          <Seal x={cardX + (CARD.w * cardK) / 2} y={cardY + CARD.h * cardK * 0.72} s={0.9} />
          <text x={cardX - 12} y={WIRE_Y - 42} textAnchor="end" fontFamily={mono} fontWeight={800} fontSize={30} fill={SKY_LIT}>
            ["AUTH",
          </text>
          <text x={cardX + CARD.w * cardK + 10} y={WIRE_Y - 42} textAnchor="start" fontFamily={mono} fontWeight={800} fontSize={30} fill={SKY_LIT}>
            ]
          </text>
        </g>
      )}

      {/* the copied challenge string, in flight from slip to card */}
      {copy > 0.01 && copy < 0.99 && (
        <text
          x={lerp(slipX + 14, CARD.x + 132, smooth(copy))}
          y={lerp(SLIP.y + 53, CARD.y + 178, smooth(copy))}
          fontFamily={mono}
          fontWeight={700}
          fontSize={24}
          fill={ROSE}
          opacity={bump(copy)}
        >
          {CHALLENGE}
        </text>
      )}

      {/* the relay tag fits only this relay */}
      {fits > 0.004 && relayTag > 0 && (
        <g opacity={(1 - sendU) * (1 - g(scene.otherOut))}>
          <path
            d={`M ${CARD.x + CARD.w} ${CARD.y + 124} C ${CARD.x + CARD.w + 260} ${CARD.y + 40}, ${RELAY.x - 220} ${CARD.y + 40}, ${RELAY.x} ${RELAY.b - RELAY.h + 18}`}
            fill="none"
            stroke={ROSE}
            strokeWidth={3}
            strokeDasharray={`${fits * 900} 900`}
          />
          <Check x={RELAY.x - 108} y={RELAY.b - RELAY.h - 62} s={14} p={clamp01(fits * 2 - 1)} />
          <Label x={RELAY.x - 86} y={RELAY.b - RELAY.h - 52} text="this relay only" size={26} color={ROSE_LIT} anchor="start" opacity={clamp01(fits * 2 - 1)} />
        </g>
      )}

      {/* made in advance? impossible: the string did not exist yet */}
      {advance > 0.004 && (
        <g opacity={advance}>
          <Card uid={UID} x={812} y={178} w={110} h={130} opacity={0.55} />
          <circle cx={867} cy={230} r={26} fill="none" stroke={INKD} strokeWidth={3} opacity={0.7} />
          <line x1={867} y1={230} x2={867} y2={212} stroke={INKD} strokeWidth={3} opacity={0.7} />
          <line x1={867} y1={230} x2={881} y2={236} stroke={INKD} strokeWidth={3} opacity={0.7} />
          <Cross x={867} y={243} s={44} p={clamp01(advance * 1.6 - 0.4)} width={8} />
          <Label x={867} y={350} text="made in advance" size={24} color={SOFT} weight={600} />
        </g>
      )}

      {/* the ten-minute window */}
      {dial > 0.004 && <TimeDial p={dial} yesterday={yesterday} t={t} />}

      {/* the four checks */}
      {checksOp > 0.004 && (
        <g opacity={checksOp}>
          {LAMPS.map((name, i) => {
            const on = clamp01(lamps - i);
            const y = 120 + i * 54;
            return (
              <g key={name} opacity={clamp01(on * 2)}>
                <Label x={200} y={y + 10} text={name} size={32} color={SOFT} anchor="start" weight={700} />
                <Check x={420} y={y} s={14} p={on} />
              </g>
            );
          })}
          <Label x={330} y={WIRE_Y - 46} text="connection authenticated" size={30} color={GREEN} weight={700} opacity={authed} />
        </g>
      )}

      {/* restricted: a request through the open gate, refused at the room */}
      {rOp > 0.004 && (
        <g opacity={rOp}>
          <rect x={rx - 34} y={WIRE_Y - 20} width={68} height={40} rx={8} fill="#0c1a26" stroke={SKY} strokeWidth={2.5} />
          <text x={rx} y={WIRE_Y + 8} textAnchor="middle" fontFamily={mono} fontWeight={700} fontSize={20} fill={SKY_LIT}>
            REQ
          </text>
        </g>
      )}

      {/* authentication is not authorization */}
      {twoWords > 0.004 && (
        <g>
          <g opacity={clamp01(twoWords * 3)}>
            <Check x={80} y={130} s={13} p={clamp01(twoWords * 3)} />
            <Label x={106} y={140} text="authentication: who you are" size={27} color={SOFT} anchor="start" weight={700} />
          </g>
          <g opacity={clamp01(twoWords * 3 - 1.2)}>
            <Cross x={80} y={190} s={11} p={clamp01(twoWords * 3 - 1.2)} width={5} />
            <Label x={106} y={200} text="authorization: what you may do" size={27} color={SOFT} anchor="start" weight={700} />
          </g>
        </g>
      )}

      {/* the old ways fall off the wire */}
      {olds > 0.004 && (
        <g>
          {[0, 1, 2].map((i) => {
            const appear = clamp01(olds - i);
            const fall = clamp01(olds - 3);
            const xs = [190, 320, 450];
            const x = xs[i];
            const y = WIRE_Y - 36 + fall * 60;
            const op = appear * (1 - fall);
            if (op <= 0.004) return null;
            const labels = ['no cookies', 'no passwords', 'no session tokens'];
            return (
              <g key={i} opacity={op}>
                {i === 0 && <Cookie x={x} y={y} />}
                {i === 1 && <Password x={x} y={y} />}
                {i === 2 && <Token x={x} y={y} />}
                <Cross x={x} y={y} s={22} p={clamp01(appear * 1.5 - 0.3)} width={5} />
                <Label x={x} y={i === 1 ? y + 58 : y - 40} text={labels[i]} size={24} color={SOFT} weight={600} />
              </g>
            );
          })}
        </g>
      )}

      {/* one key signs both */}
      {toNote > 0.004 && (
        <g>
          <line x1={keyX + 12} y1={keyY - 10} x2={lerp(keyX + 12, 250, toNote)} y2={lerp(keyY - 10, 200, toNote)} stroke={AMBER} strokeWidth={3} strokeDasharray="4 6" />
          <g opacity={clamp01(toNote * 2 - 0.6)}>
            <Card uid={UID} x={180} y={110} w={150} h={110}>
              <text x={255} y={150} textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={26} fill={INKD}>
                a note
              </text>
              <rect x={200} y={168} width={80} height={7} rx={3} fill="#9ca3af" />
              <Seal x={300} y={192} s={0.8} />
            </Card>
          </g>
        </g>
      )}
      {toProof > 0.004 && (
        <g>
          <line x1={keyX + 20} y1={keyY - 6} x2={lerp(keyX + 20, 420, toProof)} y2={lerp(keyY - 6, 200, toProof)} stroke={AMBER} strokeWidth={3} strokeDasharray="4 6" />
          <g opacity={clamp01(toProof * 2 - 0.6)}>
            <Card uid={UID} x={360} y={110} w={170} h={110}>
              <text x={445} y={150} textAnchor="middle" fontFamily={mono} fontWeight={700} fontSize={24} fill={INKD}>
                kind 22242
              </text>
              <rect x={380} y={168} width={80} height={7} rx={3} fill="#9ca3af" />
              <Seal x={500} y={192} s={0.8} />
            </Card>
          </g>
        </g>
      )}
    </Camera>
  );
}

function WireDots({ x1, x2, flow, opacity, stopAt }: { x1: number; x2: number; flow: number; opacity: number; stopAt: boolean }) {
  if (opacity <= 0.004) return null;
  const n = 7;
  return (
    <g opacity={opacity}>
      {Array.from({ length: n }, (_, i) => {
        const u = (((flow + i / n) % 1) + 1) % 1;
        const x = lerp(x1, x2, u);
        const fade = stopAt ? 1 - clamp01((u - 0.8) / 0.2) : bump(u) * 0.6 + 0.4 * (1 - clamp01((u - 0.9) / 0.1));
        return <rect key={i} x={x - 12} y={WIRE_Y - 8} width={24} height={16} rx={5} fill={SKY} opacity={0.85 * fade} />;
      })}
    </g>
  );
}

function ProofCard(p: {
  kind: number;
  ephem: number;
  stored: number;
  bcast: number;
  sigSlot: number;
  relayTag: number;
  chTag: number;
  copy: number;
  created: number;
  fence3: number;
  signed: number;
  t: number;
  tagsOp: number;
  inner: number;
}) {
  const W = CARD.w;
  const H = CARD.h;
  const row = (y: number, label: string, value: string, u: number, color = INKD) =>
    u > 0.004 && (
      <g opacity={clamp01(u * 1.5)} transform={`translate(${(1 - smooth(u)) * 30},0)`}>
        <rect x={16} y={y - 25} width={W - 32} height={38} rx={19} fill={mix(ROSE, '#ffffff', 0.78)} stroke={ROSE} strokeWidth={2} />
        <text x={32} y={y} fontFamily={mono} fontWeight={700} fontSize={21} fill={'#9f1239'}>
          {label}
          <tspan x={32 + (label.length + 1) * 12.6} fontWeight={600} fill={color}>
            {value}
          </tspan>
        </text>
      </g>
    );
  return (
    <g>
      <Card uid={UID} x={0} y={0} w={W} h={H} />
      <g opacity={p.inner}>
      {/* kind */}
      <text x={20} y={60} fontFamily={mono} fontWeight={700} fontSize={26} fill="#475569">
        kind
      </text>
      <rect x={96} y={30} width={150} height={40} rx={6} fill="#cbd5e1" opacity={0.5 * (1 - p.kind)} />
      {p.kind > 0.004 && (
        <text
          x={96}
          y={62}
          fontFamily={mono}
          fontWeight={800}
          fontSize={42}
          fill={INKD}
          opacity={clamp01(p.kind * 1.6)}
          transform={`translate(${96},${50}) scale(${lerp(1.5, 1, smooth(p.kind))}) translate(${-96},${-50})`}
        >
          22242
        </text>
      )}
      {/* ephemeral: a chip clipped to the corner */}
      {p.ephem > 0.004 && (
        <g transform={`translate(${W - 92},${0}) scale(${0.6 + 0.4 * p.ephem})`} opacity={clamp01(p.ephem * 1.5)}>
          <rect x={-74} y={-18} width={148} height={36} rx={18} fill="#1f2937" stroke="#e2e8f0" strokeWidth={2} />
          <text x={0} y={7} textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={22} fill="#f1f5f9">
            ephemeral
          </text>
        </g>
      )}
      {/* stickers */}
      {p.stored > 0.004 && (
        <g opacity={p.stored}>
          <ellipse cx={40} cy={106} rx={14} ry={5} fill="none" stroke="#475569" strokeWidth={2.5} />
          <path d="M26 106 v18 a14 5 0 0 0 28 0 v-18" fill="none" stroke="#475569" strokeWidth={2.5} />
          <line x1={24} y1={132} x2={56} y2={100} stroke={NO} strokeWidth={3} />
          <text x={70} y={124} fontFamily={ui} fontWeight={600} fontSize={25} fill={INKD}>
            not meant to be stored
          </text>
        </g>
      )}
      {p.bcast > 0.004 && (
        <g opacity={p.bcast}>
          <circle cx={40} cy={166} r={4} fill="#475569" />
          <path d="M30 156 a14 14 0 0 0 0 20 M50 156 a14 14 0 0 1 0 20 M24 150 a22 22 0 0 0 0 32 M56 150 a22 22 0 0 1 0 32" fill="none" stroke="#475569" strokeWidth={2.5} />
          <line x1={22} y1={184} x2={58} y2={148} stroke={NO} strokeWidth={3} />
          <text x={70} y={175} fontFamily={ui} fontWeight={600} fontSize={25} fill={INKD}>
            never broadcast
          </text>
        </g>
      )}
      <g opacity={p.tagsOp}>
        {row(126, 'relay', 'wss://relay.example', p.relayTag)}
        {row(178, 'challenge', p.copy > 0.9 ? CHALLENGE : '', p.chTag)}
        {row(230, 'created_at', '1700000123', p.created, INKD)}
        {/* fences beside the three checked fields */}
        <Fence x={-24} y={120} p={p.relayTag} n={1} />
        <Fence x={-24} y={172} p={p.chTag} n={2} />
        <Fence x={-24} y={224} p={p.fence3} n={3} />
        {p.fence3 > 0.004 && (
          <text x={-52} y={172} textAnchor="middle" transform="rotate(-90,-52,172)" fontFamily={ui} fontWeight={700} fontSize={24} fill={ROSE_LIT} opacity={p.fence3}>
            fences
          </text>
        )}
      </g>
      {/* the signature slot */}
      {p.sigSlot > 0.004 && (
        <g opacity={clamp01(p.sigSlot * 1.5)}>
          <text x={20} y={292} fontFamily={mono} fontWeight={700} fontSize={24} fill="#92400e">
            sig
          </text>
          <rect x={76} y={266} width={200} height={38} rx={8} fill={p.signed > 0.5 ? mix(AMBER, '#ffffff', 0.55) : 'none'} stroke={AMBER} strokeWidth={2.5} strokeDasharray={p.signed > 0.5 ? undefined : '7 6'} />
          <Seal x={176} y={285} s={0.9} p={p.signed} />
        </g>
      )}
      <ExampleTagDark x={W - 14} y={H - 16} opacity={clamp01(p.relayTag * 2) * p.tagsOp} />
      </g>
    </g>
  );
}

/** the example tag, in ink, on a paper card */
function ExampleTagDark({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.004) return null;
  return (
    <text x={x} y={y} textAnchor="end" fontFamily={ui} fontStyle="italic" fontWeight={500} fontSize={20} fill="#64748b" opacity={opacity}>
      made-up values
    </text>
  );
}

function TimeDial({ p, yesterday, t }: { p: number; yesterday: number; t: number }) {
  const { x, y, r } = DIAL;
  // a 60-minute face: now at the top, the band ±10 minutes around it
  const ang = (min: number) => (min / 60) * Math.PI * 2 - Math.PI / 2;
  const band = 10 * smooth(p);
  const arc = (m0: number, m1: number, rr: number) => {
    const a0 = ang(m0);
    const a1 = ang(m1);
    const large = m1 - m0 > 30 ? 1 : 0;
    return `M ${x + rr * Math.cos(a0)} ${y + rr * Math.sin(a0)} A ${rr} ${rr} 0 ${large} 1 ${x + rr * Math.cos(a1)} ${y + rr * Math.sin(a1)}`;
  };
  const yx = x + 160;
  const yy = y + (1 - smooth(yesterday)) * -30;
  return (
    <g opacity={clamp01(p * 2)}>
      <circle cx={x} cy={y} r={r} fill="#0f172a" stroke="#475569" strokeWidth={3} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = ang(i * 5);
        return <line key={i} x1={x + (r - 10) * Math.cos(a)} y1={y + (r - 10) * Math.sin(a)} x2={x + (r - 3) * Math.cos(a)} y2={y + (r - 3) * Math.sin(a)} stroke="#64748b" strokeWidth={2} />;
      })}
      {band > 0.05 && <path d={arc(-band, band, r - 16)} fill="none" stroke={GREEN} strokeWidth={14} strokeLinecap="round" opacity={0.85} />}
      <line x1={x} y1={y} x2={x + (r - 12) * Math.cos(ang(Math.sin(t * 2) * 0.4))} y2={y + (r - 12) * Math.sin(ang(Math.sin(t * 2) * 0.4))} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={5} fill={SOFT} />
      <Label x={x} y={y - r - 14} text="now" size={24} color={SOFT} weight={700} />
      <Label x={x} y={y + r + 36} text="within ~10 minutes" size={26} color={GREEN} weight={700} />
      {yesterday > 0.004 && (
        <g opacity={yesterday}>
          <g transform={`translate(${yx - 50},${yy - 62})`}>
            <Card uid={UID} x={0} y={0} w={100} h={124} opacity={0.75} />
            <rect x={14} y={28} width={70} height={7} rx={3} fill="#9ca3af" />
            <rect x={14} y={58} width={70} height={7} rx={3} fill="#9ca3af" />
            <rect x={14} y={76} width={52} height={7} rx={3} fill="#9ca3af" />
          </g>
          <Cross x={yx} y={yy} s={34} p={clamp01(yesterday * 1.6 - 0.5)} width={7} />
          <Label x={yx + 20} y={y - r - 14} text="yesterday's proof" size={26} color={SOFT} weight={700} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

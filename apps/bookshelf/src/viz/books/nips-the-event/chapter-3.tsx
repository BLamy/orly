// The Event, chapter 3: one glowing wire between a client and a relay; every message is a short plain-text frame
// that rides it — publish, OK, rejection, REQ, the stored events, EOSE, a live push, and the three ways to end.
import { Camera, CAMERA_HOME, Player, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER, Check, DIM, GREEN, INK, Label, MONO, NodeBox, RED, SKY, VIOLET, WireFrame, breathe, clamp, frameWidth,
  lerp, mix, smooth,
} from './cast';

const voice = voiceTrack(recording);
const on = voice.on;

// ───────────────────────── geometry ─────────────────────────

const CLIENT = { x: 50, y: 206, w: 210, h: 100 };
const RELAY = { x: 1020, y: 206, w: 210, h: 100 };
const WIRE_Y = 256;
const UP_Y = 226;
const DOWN_Y = 288;
const WIRE_L = CLIENT.x + CLIENT.w;
const WIRE_R = RELAY.x;

const UP_WORDS = ['EVENT', 'REQ', 'CLOSE'];
const DOWN_WORDS = ['EVENT', 'OK', 'EOSE', 'CLOSED', 'NOTICE'];
const UP_STACK = UP_WORDS.map((w, i) => ({ w, x: CLIENT.x + CLIENT.w / 2, y: 112 + i * 30 }));
const DOWN_STACK = DOWN_WORDS.map((w, i) => ({ w, x: RELAY.x + RELAY.w / 2, y: 82 + i * 28 }));

const GREY = '#94a3b8';
const SEPIA = '#b59a72';

// ───────────────────────── the frames that ride the wire ─────────────────────────

interface Frame {
  text: string;
  color: string;
  dir: 'up' | 'down';
  y?: number;
  size?: number;
  at: number;
  dur: number;
  /** when it fades away */
  out: number;
  /** highlights over time: [from time, start char, end char, colour] */
  hi?: [number, number, number, string][];
  /** dim everything but the highlight from this time */
  dimAt?: number;
  /** stop short of the far end, as a fraction of the run (feed items land in the client's feed) */
}

const sub = (text: string) => [text.indexOf('sub1'), text.indexOf('sub1') + 4] as const;

const E1 = '["EVENT", {…}]';
const OK1 = '["OK", "a9f8…", true, ""]';
const E2 = '["EVENT", {…}]';
const OK2 = '["OK", "7c2d…", false, "invalid: bad signature"]';
const REQ = '["REQ", "sub1", {"kinds":[1],"limit":3}]';
const STORED = ['3f1a…', '9be0…', 'd52c…'];
const evFrame = (id: string) => `["EVENT", "sub1", {"id":"${id}"}]`;
const EOSE = '["EOSE", "sub1"]';
const LIVE = '["EVENT", "sub1", {…}]';
const CLOSE = '["CLOSE", "sub1"]';
const CLOSED = '["CLOSED", "sub1", "error: shutting down idle subscription"]';
const NOTICE = '["NOTICE", "a message for people"]';

const FRAMES: Frame[] = [
  // line 0: a frame of plain text ticks along
  { text: '["…", "…"]', color: GREY, dir: 'up', at: on(0, 'plain') - 0.4, dur: 1.6, out: on(0, 'The') },
  // line 1: publish and OK
  { text: E1, color: SKY, dir: 'up', at: on(1, 'event') - 0.1, dur: 1.4, out: voice.end(1) + 0.1 },
  {
    text: OK1, color: GREEN, dir: 'down', at: on(1, 'OK') - 0.1, dur: 1.1, out: voice.end(1) + 0.1,
    hi: [[on(1, 'naming'), OK1.indexOf('"a9f8'), OK1.indexOf('"a9f8') + 7, GREEN]],
  },
  // line 2: rejected
  { text: E2, color: SKY, dir: 'up', at: on(2, 'Rejections') - 0.1, dur: 1.0, out: voice.end(2) + 0.1 },
  {
    text: OK2, color: RED, dir: 'down', size: 24, at: on(2, 'false') - 0.3, dur: 1.0, out: voice.end(2) + 0.1,
    hi: [
      [on(2, 'false'), OK2.indexOf('false'), OK2.indexOf('false') + 5, RED],
      [on(2, 'machine'), OK2.indexOf('invalid:'), OK2.indexOf('invalid:') + 8, RED],
    ],
    dimAt: on(2, 'without'),
  },
  // line 3: the request
  {
    text: REQ, color: AMBER, dir: 'up', at: on(3, 'request') - 0.15, dur: 1.4, out: voice.end(3) + 0.1,
    hi: [
      [on(3, 'subscription'), sub(REQ)[0] - 1, sub(REQ)[1] + 1, AMBER],
      [on(3, 'filter'), REQ.indexOf('{'), REQ.length - 1, AMBER],
    ],
  },
  // line 4: stored events stream back, newest first
  ...STORED.map((id, i): Frame => ({
    text: evFrame(id), color: SKY, dir: 'down', at: on(4, 'stream') + i * 1.2, dur: 0.8, out: i < 2 ? on(4, 'stream') + (i + 1) * 1.2 - 0.4 : voice.end(4) + 0.1,
    hi: i === 2 ? [[on(4, 'subscription'), sub(evFrame(id))[0] - 1, sub(evFrame(id))[1] + 1, AMBER]] : undefined,
  })),
  // line 5: end of stored events
  { text: EOSE, color: GREY, dir: 'down', at: on(5, 'marker') - 0.1, dur: 1.2, out: voice.end(5) + 0.1 },
  // line 6: a live push
  { text: LIVE, color: SKY, dir: 'down', at: on(6, 'down') - 0.1, dur: 0.9, out: voice.end(6) + 0.1, hi: [[on(6, 'down') + 0.8, sub(LIVE)[0] - 1, sub(LIVE)[1] + 1, AMBER]] },
  // line 7: three endings
  { text: CLOSE, color: GREY, dir: 'up', at: on(7, 'close') - 0.1, dur: 1.0, out: voice.end(7) + 0.1 },
  {
    text: CLOSED, color: VIOLET, dir: 'down', size: 20, at: on(7, 'closed') - 0.1, dur: 0.9, out: voice.end(7) + 0.1,
    hi: [[on(7, 'machine'), CLOSED.indexOf('error:'), CLOSED.indexOf('error:') + 6, RED]],
  },
  { text: NOTICE, color: INK, dir: 'down', y: DOWN_Y + 58, at: on(7, 'notice') - 0.1, dur: 0.9, out: voice.end(7) + 0.1 },
];

/** where a frame sits: it leaves its sender and comes to rest against the receiver */
const framePos = (f: Frame, u: number) => {
  const w = frameWidth(f.text, f.size ?? 26);
  const lo = WIRE_L + 14 + w / 2;
  const hi = WIRE_R - 14 - w / 2;
  const [a, b] = f.dir === 'up' ? [Math.min(lo - 120, hi - 60), Math.max(hi, lo)] : [Math.max(hi + 120, lo + 60), Math.min(lo, hi)];
  return lerp(a, b, u);
};

// ───────────────────────── the client's feed and the relay's shelf ─────────────────────────

const FEED_X = CLIENT.x + 10;
const FEED_Y = (i: number) => 352 + i * 32;
const SHELF_Y = (i: number) => 352 + i * 30;

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, { x: 640, y: 330, k: 1.04 }, { at: voice.at(8), dur: 9, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────

/** 0 before `at`, 1 after `at + dur`, eased */
const win = (t: number, at: number, dur: number, e: (u: number) => number = ease.move) => e(clamp((t - at) / dur));
const flash = (t: number, at: number, dur = 0.8) => (t < at || t > at + dur ? 0 : Math.sin(((t - at) / dur) * Math.PI));

function Chip({ x, y, text, color, opacity = 1, pulse = 0 }: { x: number; y: number; text: string; color: string; opacity?: number; pulse?: number }) {
  if (opacity < 0.01) return null;
  const w = text.length * 13.2 + 22;
  return (
    <g opacity={opacity}>
      {pulse > 0.01 && <rect x={x - w / 2 - 10 * pulse} y={y - 17 - 10 * pulse} width={w + 20 * pulse} height={34 + 20 * pulse} rx={17 + 10 * pulse} fill="none" stroke={color} strokeWidth={2} opacity={1 - pulse * 0.6} />}
      <rect x={x - w / 2} y={y - 17} width={w} height={34} rx={17} fill={mix('#0b1220', color, 0.3)} stroke={color} strokeWidth={2} />
      <text x={x} y={y + 7} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={700} fill={color}>
        {text}
      </text>
    </g>
  );
}

function MiniCard({ x, y, k = 1, opacity = 1, check = 0 }: { x: number; y: number; k?: number; opacity?: number; check?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity}>
      <rect x={-34} y={-42} width={68} height={84} rx={8} fill="#122136" stroke={SKY} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={-24} y={-32 + i * 10.5} width={i === 6 ? 30 : 46} height={4} rx={2} fill={i === 6 ? AMBER : SKY} opacity={0.75} />
      ))}
      <Check x={30} y={30} r={14} u={check} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);

  // ── arrivals ──
  const clientIn = win(t, 0.1, 0.7, ease.enter);
  const relayIn = win(t, on(0, 'relay') - 0.1, 0.7, ease.enter);
  const wire = win(t, on(0, 'one') - 0.1, 1.1, ease.draw);
  const upWords = (i: number) => win(t, on(0, 'three') + i * 0.15, 0.45, ease.enter);
  const downWords = (i: number) => win(t, on(0, 'five') - 0.1 + i * 0.12, 0.45, ease.enter);
  const nip = win(t, on(0, 'entire'), 0.5, ease.enter) * (1 - win(t, voice.at(1) - 0.3, 0.5));

  // ── the ending: words line up along the wire ──
  const fin = win(t, on(8, 'Three') - 0.1, 1.2);
  const fin2 = win(t, on(8, 'five') - 0.1, 1.2);
  const dimRest = Math.max(fin, 0);
  const filterIn = win(t, on(8, 'Next') - 0.05, 0.6, ease.enter);
  const filterArrow = win(t, on(8, 'little') - 0.1, 0.7, ease.draw);

  // which word is in use, for lighting the stacks
  const litUp = [
    Math.max(flash(t, on(1, 'event') - 0.1, 2.2), flash(t, on(2, 'Rejections') - 0.1, 1.6)),
    flash(t, on(3, 'request') - 0.15, 2.4),
    flash(t, on(7, 'close') - 0.1, 2),
  ];
  const litDown = [
    Math.max(...STORED.map((_, i) => flash(t, on(4, 'stream') + i * 1.2, 1.4)), flash(t, on(6, 'down') - 0.1, 1.6)),
    Math.max(flash(t, on(1, 'OK') - 0.1, 2), flash(t, on(2, 'false') - 0.3, 2)),
    flash(t, on(5, 'marker') - 0.1, 2.2),
    flash(t, on(7, 'closed') - 0.1, 2),
    flash(t, on(7, 'notice') - 0.1, 2),
  ];

  // ── line 1: the card rides along, is checked, is filed ──
  const e1 = FRAMES[1];
  const e1u = win(t, e1.at, e1.dur);
  const cardChecked = win(t, on(1, 'checks'), 0.6, ease.pop);
  const cardFiled = win(t, on(1, 'files') - 0.05, 0.8);
  const cardOn = t > e1.at && cardFiled < 1;

  // ── the relay's shelf ──
  const shelfOp = relayIn * (1 - dimRest);
  const shelfItems = [{ id: 'a9f8…', at: on(1, 'files') + 0.7 }, ...STORED.map((id) => ({ id, at: -1 }))];

  // ── the feed ──
  const feedArrive = (i: number) => win(t, on(4, 'stream') + i * 1.2 + 0.9, 0.4, ease.enter);
  const eose = win(t, on(5, 'end') - 0.1, 0.7);
  const history = win(t, on(5, 'history'), 0.6);
  const live = win(t, on(5, 'live'), 0.6);
  const liveItem = win(t, on(6, 'down') + 0.7, 0.5, ease.enter);
  const feedOp = 1 - dimRest;

  // ── the pinned subscription ──
  const pin = win(t, on(3, 'pins') - 0.05, 0.9);
  const unpin = win(t, on(7, 'subscription') - 0.1, 0.8);
  const chipPulse = Math.max(flash(t, on(6, 'matching') - 0.1, 0.9), flash(t, on(6, 'standing') - 0.1, 1.1), flash(t, on(6, 'question'), 1.0));

  // ── line 6: someone else ──
  const other = win(t, on(6, 'someone') - 0.2, 0.6, ease.enter) * (1 - win(t, voice.end(6) + 0.1, 0.6));
  const otherPub = win(t, on(6, 'publishes') - 0.1, 0.9);

  // ── labels under the wire ──
  const under = (at: number, until: number) => win(t, at, 0.45, ease.enter) * (1 - win(t, until, 0.5));
  const L_ = [
    { text: 'prefix first, then the reason', at: on(2, 'machine'), until: voice.end(2) + 0.1, color: INK, row: 0 },
    { text: 'sub1 = an id the client invents', at: on(3, 'invents') - 0.2, until: voice.end(3) + 0.1, color: AMBER, row: 0 },
    { text: 'kinds [1] = text notes · limit 3', at: on(3, 'three'), until: voice.end(3) + 0.1, color: INK, row: 1 },
    { text: 'EOSE: end of stored events', at: on(5, 'end'), until: voice.end(5) + 0.1, color: INK, row: 0 },
    { text: 'pushed at once, no polling', at: on(6, 'No'), until: voice.end(6) + 0.1, color: INK, row: 0 },
    { text: 'CLOSE: client ends it', at: on(7, 'close'), until: voice.end(7) + 0.1, color: INK, row: 4 },
    { text: 'CLOSED: relay ends it', at: on(7, 'closed'), until: voice.end(7) + 0.1, color: INK, row: 5 },
    { text: 'NOTICE: words for humans', at: on(7, 'notice'), until: voice.end(7) + 0.1, color: INK, row: 6 },
  ];
  const ROW_Y = [348, 384, 0, 0, 404, 440, 476];

  // ── prefix tags ──
  const PREFIX = [
    { w: 'invalid', at: on(2, 'Invalid'), c: RED },
    { w: 'blocked', at: on(2, 'blocked'), c: RED },
    { w: 'rate-limited', at: on(2, 'rate'), c: RED },
    { w: 'pow', at: on(2, 'pow'), c: INK },
    { w: 'duplicate', at: on(2, 'duplicate'), c: INK },
  ];
  const prefW = PREFIX.map((p) => p.w.length * 15.6 + 26);
  const prefTotal = prefW.reduce((a, b) => a + b, 0) + 16 * (PREFIX.length - 1);
  const prefOut = win(t, voice.end(2) + 0.1, 0.5);
  const reads = win(t, on(2, 'react') - 0.1, 0.7, ease.draw) * (1 - prefOut);

  const flow = (t * 60) % 40;

  return (
    <Camera {...s.get(scene.cam)}>
      {/* the wire */}
      {wire > 0.01 && (
        <g>
          <line x1={WIRE_L} x2={lerp(WIRE_L, WIRE_R, wire)} y1={WIRE_Y} y2={WIRE_Y} stroke={SKY} strokeWidth={18} strokeOpacity={0.08} strokeLinecap="round" />
          <line x1={WIRE_L} x2={lerp(WIRE_L, WIRE_R, wire)} y1={WIRE_Y} y2={WIRE_Y} stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" opacity={0.75} />
          <line x1={WIRE_L} x2={lerp(WIRE_L, WIRE_R, wire)} y1={WIRE_Y} y2={WIRE_Y} stroke="#ffffff" strokeWidth={2} strokeDasharray="3 37" strokeDashoffset={-flow} opacity={0.8} />
          <Label x={640} y={WIRE_Y + 74} text="NIP-01 · one websocket" size={24} color={DIM} weight={500} opacity={nip} />
        </g>
      )}

      {/* frames */}
      {FRAMES.map((f, i) => {
        const u = win(t, f.at, f.dur);
        if (t < f.at) return null;
        const op = clamp((t - f.at) / 0.25) * (1 - win(t, f.out, 0.45));
        if (op < 0.01) return null;
        let hi: [number, number] | undefined;
        let hiColor: string | undefined;
        let hiAmt = 0;
        for (const h of f.hi ?? []) {
          if (t >= h[0]) {
            hi = [h[1], h[2]];
            hiColor = h[3];
            hiAmt = clamp((t - h[0]) / 0.3);
          }
        }
        const y = f.y ?? (f.dir === 'up' ? UP_Y : DOWN_Y);
        return (
          <WireFrame
            key={i}
            x={framePos(f, u)}
            y={y}
            text={f.text}
            color={f.color}
            size={f.size ?? 26}
            opacity={op}
            hi={hi}
            hiColor={hiColor}
            hiAmt={hiAmt}
            dimRest={f.dimAt ? win(t, f.dimAt, 0.6) : 0}
          />
        );
      })}

      {/* the card from last chapter rides the first EVENT */}
      {cardOn && (
        <MiniCard
          x={lerp(framePos(e1, e1u) - frameWidth(E1, 26) / 2 + 40, RELAY.x + RELAY.w / 2, cardFiled)}
          y={lerp(UP_Y - 70, SHELF_Y(0), cardFiled)}
          k={lerp(1, 0.4, cardFiled)}
          check={cardChecked}
          opacity={1 - cardFiled * 0.6}
        />
      )}

      {/* the pinned sub1 chip on the relay's side of the wire */}
      {(() => {
        const req = FRAMES[5];
        if (t < on(3, 'pins') - 0.1) return null;
        const from = { x: framePos(req, 1) - frameWidth(REQ, 26) / 2 + 14 + sub(REQ)[0] * 15.6 + 31, y: UP_Y };
        const to = { x: RELAY.x - 44, y: WIRE_Y };
        const p = smooth(pin);
        const op = (1 - unpin) * (1 - dimRest);
        return <Chip x={lerp(from.x, to.x, p)} y={lerp(from.y, to.y, p) - Math.sin(p * Math.PI) * 30} text="sub1" color={AMBER} opacity={op} pulse={chipPulse} />;
      })()}
      {unpin > 0.01 && unpin < 1 && (
        <g opacity={1 - unpin}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={RELAY.x - 44 + Math.cos(i) * 40 * unpin} cy={WIRE_Y + Math.sin(i * 1.7) * 30 * unpin} r={4} fill={AMBER} />
          ))}
        </g>
      )}

      {/* boxes */}
      <NodeBox {...CLIENT} label="client" color={SKY} opacity={clientIn} size={34} lit={Math.max(reads, litUp.reduce((a, b) => Math.max(a, b), 0) * 0.6)} />
      <NodeBox {...RELAY} label="relay" color={VIOLET} opacity={relayIn} size={34} lit={Math.max(cardChecked * (1 - cardFiled), chipPulse)} />
      <Check x={RELAY.x + RELAY.w - 6} y={RELAY.y + 6} r={18} u={cardChecked * (1 - win(t, voice.end(1), 0.5))} />

      {/* word stacks */}
      {UP_STACK.map((w, i) => {
        const a = upWords(i);
        if (a < 0.01) return null;
        const x = lerp(w.x, 380 + i * 150, fin);
        const y = lerp(w.y, WIRE_Y - 52, fin);
        const lit = litUp[i];
        return (
          <text key={w.w} x={x} y={y} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={lerp(24, 30, fin)} fill={mix('#7dd3fc', '#ffffff', lit)} opacity={a * (0.8 + 0.2 * Math.max(lit, fin))}>
            {w.w}
          </text>
        );
      })}
      {DOWN_STACK.map((w, i) => {
        const a = downWords(i);
        if (a < 0.01) return null;
        const x = lerp(w.x, 330 + i * 150, fin2);
        const y = lerp(w.y, WIRE_Y + 74, fin2);
        const lit = litDown[i];
        return (
          <text key={w.w + i} x={x} y={y} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={lerp(24, 30, fin2)} fill={mix('#c4b5fd', '#ffffff', lit)} opacity={a * (0.8 + 0.2 * Math.max(lit, fin2))}>
            {w.w}
          </text>
        );
      })}
      <Label x={CLIENT.x + CLIENT.w + 26} y={150} text="3 words" size={30} color={SKY} anchor="start" opacity={upWords(0) * (1 - win(t, voice.at(1) - 0.2, 0.6))} />
      <Label x={RELAY.x - 26} y={150} text="5 words" size={30} color={VIOLET} anchor="end" opacity={downWords(0) * (1 - win(t, voice.at(1) - 0.2, 0.6))} />
      {/* the ending's arrows */}
      {fin > 0.01 && (
        <g opacity={fin}>
          <Label x={640} y={WIRE_Y - 112} text="3 up · 5 down" size={34} color={INK} weight={700} />
          <path d={`M${WIRE_L + 20},${WIRE_Y - 34} H${WIRE_R - 30} l-12,-8 m12,8 l-12,8`} fill="none" stroke={SKY} strokeWidth={2.5} opacity={0.7} />
        </g>
      )}
      {fin2 > 0.01 && <path d={`M${WIRE_R - 20},${WIRE_Y + 34} H${WIRE_L + 30} l12,-8 m-12,8 l12,8`} fill="none" stroke={VIOLET} strokeWidth={2.5} opacity={0.7 * fin2} />}

      {/* the relay's shelf of stored events */}
      {shelfOp > 0.01 && (
        <g opacity={shelfOp}>
          <line x1={RELAY.x + 8} x2={RELAY.x + RELAY.w - 8} y1={SHELF_Y(0) - 24} y2={SHELF_Y(0) - 24} stroke={VIOLET} strokeWidth={3} opacity={0.6} />
          {shelfItems.map((it, i) => {
            const a = it.at < 0 ? 1 : win(t, it.at, 0.4, ease.enter);
            const row = it.at < 0 ? i - 1 + win(t, on(1, 'files') + 0.5, 0.5) : 0;
            if (a < 0.01) return null;
            const sending = i > 0 ? flash(t, on(4, 'stream') + (i - 1) * 1.2 - 0.1, 0.7) : 0;
            return (
              <g key={it.id} opacity={a}>
                <rect x={RELAY.x + 20} y={SHELF_Y(row) - 13} width={170} height={26} rx={6} fill={mix('#151a2e', SKY, 0.12 + 0.4 * sending)} stroke={VIOLET} strokeOpacity={0.6} />
                <text x={RELAY.x + 34} y={SHELF_Y(row) + 7} fontFamily={MONO} fontSize={20} fill={INK}>
                  {it.id}
                </text>
              </g>
            );
          })}
          <Label x={RELAY.x + RELAY.w / 2} y={SHELF_Y(4) + 14} text="stored" size={22} color={VIOLET} weight={600} opacity={win(t, on(1, 'files'), 0.5)} />
        </g>
      )}

      {/* the client's feed */}
      {feedOp > 0.01 && (
        <g opacity={feedOp}>
          {STORED.map((id, i) => {
            const a = feedArrive(i);
            if (a < 0.01) return null;
            const col = mix(INK, SEPIA, history);
            return (
              <g key={id} opacity={a} transform={`translate(${(1 - a) * 30},0)`}>
                <rect x={FEED_X} y={FEED_Y(i) - 14} width={190} height={28} rx={6} fill={mix('#122136', '#2a2216', history)} stroke={mix(SKY, SEPIA, history)} strokeOpacity={0.7} />
                <text x={FEED_X + 12} y={FEED_Y(i) + 7} fontFamily={MONO} fontSize={20} fill={col}>
                  {id}
                </text>
                <text x={FEED_X + 178} y={FEED_Y(i) + 7} textAnchor="end" fontFamily={MONO} fontSize={20} fontWeight={700} fill={AMBER} opacity={0.9}>
                  sub1
                </text>
              </g>
            );
          })}
          <Label x={FEED_X + 210} y={FEED_Y(0) + 8} text="newest first" size={24} color={INK} anchor="start" weight={600} opacity={win(t, on(4, 'newest'), 0.4, ease.enter) * (1 - history)} />
          <Label x={FEED_X + 210} y={FEED_Y(1) + 8} text="example ids" size={20} color={DIM} anchor="start" weight={500} opacity={feedArrive(0) * (1 - history)} />
          {eose > 0.01 && (
            <line x1={FEED_X - 6} x2={lerp(FEED_X - 6, FEED_X + 196, eose)} y1={FEED_Y(3) - 12} y2={FEED_Y(3) - 12} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          )}
          <Label x={FEED_X + 210} y={FEED_Y(1) + 8} text="history" size={26} color={SEPIA} anchor="start" opacity={history} />
          <Label x={FEED_X + 210} y={FEED_Y(3) + 18} text="live" size={26} color={GREEN} anchor="start" opacity={live} />
          {live > 0.01 && <rect x={FEED_X - 6} y={FEED_Y(3) - 6} width={202} height={36} rx={8} fill={GREEN} opacity={0.06 + 0.06 * breathe(t, 1.8)} />}
          {liveItem > 0.01 && (
            <g opacity={liveItem}>
              <rect x={FEED_X} y={FEED_Y(3)} width={190} height={28} rx={6} fill={mix('#122136', GREEN, 0.15 + 0.5 * flash(t, on(6, 'down') + 0.7, 1.2))} stroke={GREEN} />
              <text x={FEED_X + 12} y={FEED_Y(3) + 21} fontFamily={MONO} fontSize={20} fill={INK}>
                new note
              </text>
            </g>
          )}
        </g>
      )}

      {/* someone else publishes */}
      {other > 0.01 && (
        <g opacity={other}>
          <NodeBox x={560} y={58} w={180} h={56} label="someone else" color={SKY} size={22} />
          <Label x={650} y={146} text="a new note arrives" size={24} color={INK} weight={500} opacity={win(t, on(6, 'publishes'), 0.4, ease.enter)} />
          {otherPub > 0.01 && otherPub < 1 && (
            <g>
              <circle cx={lerp(740, RELAY.x + 20, otherPub)} cy={lerp(86, RELAY.y + 8, otherPub)} r={9} fill={SKY} />
              <circle cx={lerp(740, RELAY.x + 20, otherPub)} cy={lerp(86, RELAY.y + 8, otherPub)} r={20} fill={SKY} opacity={0.2} />
            </g>
          )}
          <path d={`M740,86 Q${900},${100} ${RELAY.x + 20},${RELAY.y + 8}`} fill="none" stroke={SKY} strokeWidth={2} strokeDasharray="5 7" opacity={0.5 * otherPub} />
        </g>
      )}

      {/* prefix tags */}
      {PREFIX.map((p, i) => {
        const a = win(t, p.at - 0.05, 0.4, ease.enter) * (1 - prefOut);
        if (a < 0.01) return null;
        const x = 640 - prefTotal / 2 + prefW.slice(0, i).reduce((m, v) => m + v + 16, 0);
        return (
          <g key={p.w} opacity={a} transform={`translate(0,${(1 - a) * 12})`}>
            <rect x={x} y={402} width={prefW[i]} height={40} rx={10} fill={mix('#0b1220', p.c, 0.16)} stroke={p.c} strokeWidth={2} />
            <text x={x + prefW[i] / 2} y={430} textAnchor="middle" fontFamily={MONO} fontSize={26} fontWeight={700} fill={p.c}>
              {p.w}
            </text>
          </g>
        );
      })}
      {/* the client reads only the prefix */}
      {reads > 0.01 && (() => {
        const f = FRAMES[4];
        const x0 = framePos(f, 1) - frameWidth(f.text, 24) / 2 + 14 + OK2.indexOf('invalid:') * 14.4 + 50;
        return <path d={`M${x0},${DOWN_Y + 22} Q${x0 - 120},${DOWN_Y + 90} ${CLIENT.x + CLIENT.w - 10},${CLIENT.y + CLIENT.h - 10}`} fill="none" stroke={RED} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - reads} />;
      })()}

      {/* labels under the wire */}
      {L_.map((l) => (
        <Label key={l.text} x={640} y={ROW_Y[l.row]} text={l.text} size={26} color={l.color} weight={600} opacity={under(l.at, l.until)} />
      ))}

      {/* next: the filter */}
      {filterIn > 0.01 && (
        <g opacity={filterIn}>
          <rect x={860} y={402} width={370} height={54} rx={12} fill="#2a2108" stroke={AMBER} strokeWidth={2.5} />
          <text x={880} y={437} fontFamily={MONO} fontSize={24} fill={INK}>
            {'{"kinds":[1],"limit":3}'}
          </text>
          <Label x={1045} y={490} text="next: the filter" size={28} color={AMBER} />
          {filterArrow > 0.01 && <path d={`M760,${470} Q800,${430} ${852},${429}`} fill="none" stroke={AMBER} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - filterArrow} />}
          {filterArrow > 0.99 && <path d="M852,429 l-14,-8 l2,15 Z" fill={AMBER} />}
        </g>
      )}
    </Camera>
  );
}

export function Chapter3() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(s) => <Render s={s} />}
      </Player>
    </div>
  );
}
export const vizScene = () => scene;

// Effect, chapter 3: one big hub ring of 256 cells with a bright 50-cell replay arc. A publisher writes once, every
// subscriber reads its own copy from its own needle, a slow billing reader holds the whole hub back, and a latecomer
// is handed the recent past.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  EVENTS,
  EVENT_COLOR,
  EventChip,
  EventTile,
  Fiber,
  GREEN,
  Glow,
  INK,
  Label,
  PURPLE,
  PURPLE_LIT,
  PauseBadge,
  SOFT,
  Socket,
  Struck,
  TEAL,
  Tile,
  bump,
  clamp01,
  frac,
  lerp,
  mix,
  mono,
  smooth,
  span,
  vis,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'effect-advanced-3';
const D = voice.duration;

// ── the ring ──
const N = 256;
const R = 172;
const RW = 13; // half the cell thickness
const RING = { x: 590, y: 300, k: 1 };
const SIDE = { x: 300, y: 300, k: 0.62 };
const A0 = -Math.PI / 2; // the first cell is at the top
const thetaOf = (n: number) => A0 + ((n + 0.5) / N) * Math.PI * 2;
const polar = (cx: number, cy: number, r: number, a: number) => ({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
/** cell outlines, in ring coordinates (centre 0,0) */
const CELLS = Array.from({ length: N }, (_, i) => {
  const a0 = A0 + (i / N) * Math.PI * 2 + 0.0022;
  const a1 = A0 + ((i + 1) / N) * Math.PI * 2 - 0.0022;
  const p = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  return `M ${p(R - RW, a0)} L ${p(R + RW, a0)} A ${R + RW} ${R + RW} 0 0 1 ${p(R + RW, a1)} L ${p(R - RW, a1)} A ${R - RW} ${R - RW} 0 0 0 ${p(R - RW, a0)} Z`;
});
const eventOf = (n: number) => EVENTS[((n % 3) + 3) % 3];
const arcPath = (r: number, a0: number, a1: number) => {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const p0 = polar(0, 0, r, a0);
  const p1 = polar(0, 0, r, a1);
  return `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${large} 1 ${p1.x} ${p1.y}`;
};

// ── who is around it ──
const PUB = { x: 150, y: 300 };
const SUBS = [
  { name: 'email', color: '#7dd3fc', y: 150 },
  { name: 'billing', color: '#f9a8d4', y: 262 },
  { name: 'analytics', color: '#c4b5fd', y: 374 },
  { name: 'latecomer', color: '#e2e8f0', y: 486 },
];
const SUB_X = 1100;
const trayX = (k: number) => 880 + k * 32;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: from one owner to everyone
  const rack0 = vis(tl, 'rack0', 0, voice.on(0, 'hub') - 0.2, 0.4, 0.8);
  const cons0 = vis(tl, 'cons0', 0, voice.on(0, 'order event') - 0.3, 0.4, 0.5);
  const ev0 = vis(tl, 'ev0', voice.on(0, 'order event'), undefined, 0.6);
  const subIn = [
    vis(tl, 'sub0', voice.on(0, 'email'), undefined, 0.5),
    vis(tl, 'sub1', voice.on(0, 'billing'), undefined, 0.5),
    vis(tl, 'sub2', voice.on(0, 'analytics'), undefined, 0.5),
  ];
  const ringIn = tl.channel('ringIn', 0);
  tl.tween(ringIn, 1, { at: voice.on(0, 'hub') - 0.1, dur: 1.2, ease: ease.draw });
  const pubIn = vis(tl, 'pubIn', voice.on(0, 'Effect has'), undefined, 0.6);
  const ev0Fly = tl.channel('ev0Fly', 0);
  tl.tween(ev0Fly, 1, { at: voice.on(0, 'publish once'), dur: 0.8, ease: ease.move });
  const burst = tl.channel('burst', 0);
  tl.tween(burst, 1, { at: voice.on(0, 'every subscriber') - 0.1, dur: 1.1, ease: ease.move });

  // line 1: capacity and replay
  const capLbl = vis(tl, 'capLbl', voice.on(1, 'capacity'), voice.at(3) - 0.2);
  const cells = tl.channel('cells', 0);
  tl.tween(cells, 1, { at: voice.on(1, 'Two hundred'), dur: 1.5, ease: ease.linear });
  const replay = tl.channel('replay', 0);
  tl.tween(replay, 1, { at: voice.on(1, 'last fifty'), dur: 0.9, ease: ease.draw });
  const code = vis(tl, 'code', voice.on(1, 'kept around'), voice.at(2) + 0.6);

  // line 2: scoped subscriptions, own positions
  const scope = vis(tl, 'scope', voice.on(2, 'Subscribing'), voice.at(3) - 0.2, 0.6, 0.6);
  const threads = tl.channel('threads', 0);
  tl.tween(threads, 1, { at: voice.on(2, 'each subscriber'), dur: 0.9, ease: ease.draw });
  const needles = vis(tl, 'needles', voice.on(2, 'its own copy'), undefined, 0.5);
  const ownPos = vis(tl, 'ownPos', voice.on(2, 'its own copy'), voice.on(2, 'Nobody') - 0.4, 0.5, 0.4);
  const compete = vis(tl, 'compete', voice.on(2, 'Nobody'), voice.at(3) - 0.1, 0.4, 0.4);
  const competeX = tl.channel('competeX', 0);
  tl.tween(competeX, 1, { at: voice.on(2, 'competes'), dur: 0.45, ease: ease.move });

  // publishes and reads: counts along the ring
  const P = tl.channel('P', 0);
  const rd = [tl.channel('rE', 0), tl.channel('rB', 0), tl.channel('rA', 0), tl.channel('rL', 0)];
  const fly = tl.channel('fly', 0); // a tile in flight from the publisher: n + progress
  const flyOn = tl.channel('flyOn', 0);

  // line 3: one event
  const t3 = voice.on(3, 'publish one');
  tl.set(fly, 0, t3 - 0.01);
  tl.tween(flyOn, 1, { at: t3, dur: 0.2, ease: ease.enter });
  tl.tween(fly, 0.999, { at: t3, dur: 1.0, ease: ease.move });
  tl.tween(flyOn, 0, { at: t3 + 1.0, dur: 0.1, ease: ease.linear });
  tl.tween(P, 1, { at: voice.on(3, 'keeps') - 0.1, dur: 0.4, ease: ease.move });
  const r3 = voice.on(3, 'every subscriber');
  rd.slice(0, 3).forEach((ch, i) => tl.tween(ch, 1, { at: r3 + i * 0.5, dur: 0.75, ease: ease.move }));
  const tIn = vis(tl, 'tIn', voice.on(3, 'One event'), voice.at(4) + 0.6);
  const tOut = vis(tl, 'tOut', voice.on(3, 'one copy'), voice.at(4) + 0.6);

  // line 4: captured, shipped
  for (const [n, word] of [
    [1, 'captured'],
    [2, 'shipped'],
  ] as const) {
    const at0 = voice.on(4, word) - 0.55;
    tl.set(fly, n, at0 - 0.01);
    tl.tween(flyOn, 1, { at: at0, dur: 0.15, ease: ease.enter });
    tl.tween(fly, n + 0.999, { at: at0, dur: 0.55, ease: ease.move });
    tl.tween(flyOn, 0, { at: at0 + 0.55, dur: 0.1, ease: ease.linear });
    tl.tween(P, n + 1, { at: at0 + 0.5, dur: 0.3, ease: ease.move });
    rd.slice(0, 3).forEach((ch, i) => tl.tween(ch, n + 1, { at: at0 + 0.75 + i * 0.25, dur: 0.6, ease: ease.move }));
  }
  const names = [
    vis(tl, 'nm0', voice.on(4, 'placed') - 0.1, voice.at(5) - 0.2),
    vis(tl, 'nm1', voice.on(4, 'captured') - 0.1, voice.at(5) - 0.2),
    vis(tl, 'nm2', voice.on(4, 'shipped') - 0.1, voice.at(5) - 0.2),
  ];
  const sameOrder = vis(tl, 'sameOrder', voice.on(4, 'in publish order'), voice.at(5) - 0.2);
  const replayGlow = tl.channel('replayGlow', 0);
  tl.tween(replayGlow, 1, { at: voice.on(4, 'replay ring'), dur: 2.2, ease: ease.linear });

  // line 5: billing falls behind
  const bSleep = tl.channel('bSleep', 0);
  tl.tween(bSleep, 1, { at: voice.on(5, 'billing'), dur: 0.6, ease: ease.enter });
  // the counter leaves as the parked publish lands: 256, 255 as billing takes one, then the publish fills it again
  const counter = vis(tl, 'counter', voice.on(5, 'backlog'), voice.on(7, 'slides'), 0.5, 0.3);
  const band = vis(tl, 'band', voice.on(5, 'backlog'), voice.at(8) - 0.2);
  for (const [n, word] of [
    [3, 'grows'],
    [4, 'event'],
    [5, 'event#2'],
  ] as const) {
    const at0 = voice.on(5, word) - 0.1;
    tl.tween(P, n + 1, { at: at0, dur: 0.35, ease: ease.move });
    tl.tween(rd[0], n + 1, { at: at0 + 0.25, dur: 0.35, ease: ease.move });
    tl.tween(rd[2], n + 1, { at: at0 + 0.35, dur: 0.35, ease: ease.move });
  }
  const caught = vis(tl, 'caught', voice.on(5, 'everyone'), voice.at(6) - 0.2);

  // line 6: 256 waiting, the publisher parks
  const spinAt = voice.at(6) + 0.1;
  const spinEnd = voice.on(6, '256') + 0.15;
  tl.tween(P, 259, { at: spinAt, dur: spinEnd - spinAt, ease: ease.move });
  tl.tween(rd[0], 259, { at: spinAt + 0.05, dur: spinEnd - spinAt, ease: ease.move });
  tl.tween(rd[2], 259, { at: spinAt + 0.1, dur: spinEnd - spinAt, ease: ease.move });
  const sped = vis(tl, 'sped', spinAt, spinEnd + 0.6, 0.3, 0.5);
  const waitFly = tl.channel('waitFly', 0);
  tl.tween(waitFly, 1, { at: voice.on(6, 'next publish') - 0.2, dur: 0.7, ease: ease.move });
  const parked = tl.channel('parked', 0);
  tl.tween(parked, 1, { at: voice.on(6, 'parks'), dur: 0.4, ease: ease.enter });
  const slowest = vis(tl, 'slowest', voice.on(6, 'parks') + 0.1, voice.on(7, 'Backpressure') - 0.4, 0.5, 0.4);
  const tags = [vis(tl, 'tagD', voice.on(6, 'dropping'), voice.at(7) - 0.1), vis(tl, 'tagS', voice.on(6, 'sliding'), voice.at(7) - 0.1)];

  // line 7: one take, the publish slides home
  tl.tween(rd[1], 4, { at: voice.on(7, 'takes'), dur: 0.5, ease: ease.move });
  tl.tween(bSleep, 0, { at: voice.on(7, 'takes') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(waitFly, 2, { at: voice.on(7, 'slides'), dur: 0.5, ease: ease.move });
  tl.tween(P, 260, { at: voice.on(7, 'slides') + 0.35, dur: 0.3, ease: ease.move });
  tl.tween(parked, 0, { at: voice.on(7, 'slides') + 0.2, dur: 0.4, ease: ease.move });
  const moves = voice.on(7, 'line moves');
  tl.tween(rd[0], 260, { at: moves - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(rd[2], 260, { at: moves - 0.2, dur: 0.4, ease: ease.move });
  tl.set(fly, 260, moves - 0.01);
  tl.tween(flyOn, 1, { at: moves, dur: 0.15, ease: ease.enter });
  tl.tween(fly, 260.999, { at: moves, dur: 0.5, ease: ease.move });
  tl.tween(flyOn, 0, { at: moves + 0.5, dur: 0.1, ease: ease.linear });
  tl.tween(P, 261, { at: moves + 0.45, dur: 0.3, ease: ease.move });
  tl.tween(rd[1], 5, { at: moves + 0.45, dur: 0.3, ease: ease.move }); // billing takes the next one as it lands: still full
  tl.tween(rd[0], 261, { at: moves + 0.7, dur: 0.4, ease: ease.move });
  tl.tween(rd[2], 261, { at: moves + 0.8, dur: 0.4, ease: ease.move });
  const bp = vis(tl, 'bp', voice.on(7, 'Backpressure'), voice.at(8) - 0.2);
  const lost0 = vis(tl, 'lost0', voice.on(7, 'nothing'), voice.at(8) + 1.2);

  // line 8: billing catches up; a latecomer
  tl.tween(rd[1], 261, { at: voice.at(8) + 0.2, dur: 3.2, ease: ease.move });
  const late = vis(tl, 'late', voice.on(8, 'latecomer'), undefined, 0.7);
  tl.set(rd[3], 261, 0);
  const lateNeedle = vis(tl, 'lateNeedle', voice.on(8, 'subscribes'), undefined, 0.5);
  const future = vis(tl, 'future', voice.on(8, 'hear only'), voice.on(9, 'recent past') - 0.5, 0.5, 0.4);

  // line 9: replay hands it the recent past
  const rep = tl.channel('rep', 0);
  tl.tween(rep, 1, { at: voice.on(9, 'last events'), dur: 0.8, ease: ease.move });
  tl.tween(rep, 2, { at: voice.on(9, 'stream'), dur: 0.8, ease: ease.move });
  tl.tween(rep, 3, { at: voice.on(9, 'off the ring'), dur: 0.8, ease: ease.move });
  const repLbl = vis(tl, 'repLbl', voice.on(9, 'recent past'), voice.at(10), 0.5, 0.6);
  const newAt = voice.on(9, 'before') - 0.1;
  tl.set(fly, 261, newAt - 0.01);
  tl.tween(flyOn, 1, { at: newAt, dur: 0.15, ease: ease.enter });
  tl.tween(fly, 261.999, { at: newAt, dur: 0.6, ease: ease.move });
  tl.tween(flyOn, 0, { at: newAt + 0.6, dur: 0.1, ease: ease.linear });
  tl.tween(P, 262, { at: newAt + 0.55, dur: 0.3, ease: ease.move });
  rd.forEach((ch, i) => tl.tween(ch, 262, { at: newAt + 0.8 + i * 0.15, dur: 0.4, ease: ease.move }));

  // line 10: a subscription is a stream; the service
  const lay = tl.channel('lay', RING);
  const t10 = voice.on(10, 'wrap');
  tl.tween(lay, SIDE, { at: t10 - 0.4, dur: 1.2, ease: ease.move });
  const crowdOut = tl.channel('crowdOut', 0);
  tl.tween(crowdOut, 1, { at: t10 - 0.4, dur: 0.7, ease: ease.move });
  const pipe = vis(tl, 'pipe', t10, voice.at(11) - 0.1, 0.8, 0.6);
  const line1 = vis(tl, 'line1', voice.on(10, 'reuse'), voice.at(11) - 0.1, 0.7, 0.6);
  const svc = vis(tl, 'svc', voice.on(10, 'service') - 0.3, voice.at(11) - 0.1, 0.7, 0.6);
  const methods = [
    vis(tl, 'm0', voice.on(10, 'publish,'), voice.at(11) - 0.1),
    vis(tl, 'm1', voice.on(10, 'publish all'), voice.at(11) - 0.1),
    vis(tl, 'm2', voice.on(10, 'subscribe'), voice.at(11) - 0.1),
  ];

  // line 11: back to the hub, then on to shared state
  tl.tween(lay, RING, { at: voice.at(11), dur: 1.2, ease: ease.move });
  tl.tween(crowdOut, 0, { at: voice.at(11) + 0.3, dur: 0.8, ease: ease.move });
  const handOff = vis(tl, 'handOff', voice.on(11, 'queues hand'), voice.on(11, 'harder') - 0.3);
  const broad = vis(tl, 'broad', voice.on(11, 'broadcast'), voice.on(11, 'harder') - 0.3);
  tl.tween(lay, SIDE, { at: voice.on(11, 'harder'), dur: 1.2, ease: ease.move });
  tl.tween(crowdOut, 1, { at: voice.on(11, 'harder'), dur: 0.7, ease: ease.move });
  const tug = vis(tl, 'tug', voice.on(11, 'state'), undefined, 0.7);
  const tugLbl = vis(tl, 'tugLbl', voice.on(11, 'two fibers'), undefined, 0.5);
  const tx = vis(tl, 'tx', voice.on(11, 'transactions'), undefined, 0.5);

  return {
    tl, life, rack0, cons0, ev0, subIn, ringIn, pubIn, ev0Fly, burst, capLbl, cells, replay, code, scope, threads, needles,
    names, slowest, band, ownPos, compete, competeX, P, rd, fly, flyOn, tIn, tOut, sameOrder, replayGlow, bSleep, counter, caught, sped,
    waitFly, parked, tags, bp, lost0, late, lateNeedle, future, rep, repLbl, lay, crowdOut, pipe, line1, svc, methods,
    handOff, broad, tug, tugLbl, tx,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const S = scene;
  const t = v(S.life);
  const lay = s.get(S.lay);
  const crowd = 1 - v(S.crowdOut);
  const ringIn = v(S.ringIn);
  const cellsU = v(S.cells);
  const P = v(S.P);
  const Pi = Math.floor(P + 1e-6);
  const rd = S.rd.map((c) => v(c));
  const lateOn = v(S.late);
  const readers = lateOn > 0.5 ? rd : rd.slice(0, 3);
  const minR = Math.min(...readers.map((r) => Math.floor(r + 1e-6)));
  const toStage = (lx: number, ly: number) => ({ x: lay.x + lx * lay.k, y: lay.y + ly * lay.k });

  const els: ReactElement[] = [];
  const over: ReactElement[] = [];

  // ── line 0: the queue it came from ──
  const rack0 = v(S.rack0);
  if (rack0 > 0.01) {
    const dx = (1 - rack0) * -260;
    const cx = 360 + dx;
    const ty = frac(t * 0.4);
    const slots = [0, 1, 2, 3].map((i) => cx - 120 + i * 80);
    els.push(
      <g key="rack0" opacity={rack0}>
        <Glow uid={UID} kind="gPurple" x={cx} y={300} r={260} opacity={0.4} />
        <rect x={cx - 170} y={250} width={340} height={100} rx={24} fill={`url(#${UID}-steel)`} stroke={PURPLE_LIT} strokeWidth={3} />
        {slots.map((x, i) => (
          <rect key={i} x={x - 33} y={267} width={66} height={66} rx={14} fill="#0b0f18" stroke="#2a3346" strokeWidth={2} />
        ))}
        <g opacity={v(S.cons0)}>
          <Tile x={lerp(slots[3], cx + 330, smooth(ty))} y={300} v={1} s={60} opacity={Math.min(1, (1 - ty) * 5)} />
          <Fiber uid={UID} x={cx + 420} y={300} name="consumer" w={190} h={58} size={24} phase={t * 0.6} />
        </g>
        <Label x={cx} y={206} size={32} weight={700} color={PURPLE_LIT}>
          Queue
        </Label>
        <Label x={cx + 420} y={370} size={30} color={GREEN} opacity={span(t, 1.4, 2.0) * v(S.cons0)}>
          one owner
        </Label>
      </g>,
    );
  }

  // ── the ring ──
  const ringEls: ReactElement[] = [];
  if (ringIn > 0.01) {
    ringEls.push(<Glow key="rg" uid={UID} kind="gPurple" x={0} y={0} r={R * 1.7} opacity={0.55 * ringIn} />);
    // the solid ring, before it is cut into cells
    const solid = 1 - cellsU;
    if (solid > 0.01) {
      const a1 = A0 + Math.PI * 2 * Math.min(0.9999, ringIn);
      ringEls.push(<path key="solid" d={arcPath(R, A0, a1)} fill="none" stroke={PURPLE} strokeWidth={RW * 2} opacity={solid} />);
      ringEls.push(<path key="solidRim" d={arcPath(R + RW, A0, a1)} fill="none" stroke={PURPLE_LIT} strokeWidth={2} opacity={solid} />);
    }
    // replay arc: the 50 cells behind the publisher
    const rp = v(S.replay);
    if (rp > 0.01) {
      const a1 = thetaOf(P - 0.5);
      const a0 = a1 - (50 / N) * Math.PI * 2 * rp;
      const g = 0.5 + 0.5 * bump(v(S.replayGlow));
      ringEls.push(<path key="rpA" d={arcPath(R, a0, a1)} fill="none" stroke="#e9d5ff" strokeWidth={RW * 2 + 14} opacity={0.18 * g * cellsU} strokeLinecap="round" />);
      ringEls.push(<path key="rpB" d={arcPath(R + RW + 9, a0, a1)} fill="none" stroke="#e9d5ff" strokeWidth={4} opacity={0.9 * cellsU} strokeLinecap="round" />);
    }
    // cells
    if (cellsU > 0.01) {
      for (let i = 0; i < N; i++) {
        const shown = clamp01(cellsU * (N + 30) / N - i / N) > 0 ? clamp01((cellsU * (N + 30) - i) / 30) : 0;
        if (shown <= 0) continue;
        let fill = '#3b2a5e';
        let op = 1;
        if (Pi - 1 >= i) {
          const n = i + N * Math.floor((Pi - 1 - i) / N);
          const age = Pi - n;
          const unread = n >= minR;
          const inReplay = age <= 50;
          if (unread || inReplay) {
            fill = EVENT_COLOR[eventOf(n)];
            op = unread ? 1 : 0.7;
          }
        }
        ringEls.push(<path key={`c${i}`} d={CELLS[i]} fill={fill} opacity={op * shown} />);
      }
    }
    // the backlog band (billing), inside the ring
    const bs = Math.max(v(S.bSleep), v(S.band) * (P - rd[1] > 0.5 ? 1 : 0));
    const backlog = P - rd[1];
    if (bs > 0.01 && backlog > 0.05) {
      const a0 = thetaOf(rd[1] - 0.5);
      const a1 = a0 + (Math.min(backlog, N - 0.01) / N) * Math.PI * 2;
      const c = mix(PURPLE_LIT, AMBER, span(backlog, 200, 256));
      ringEls.push(<path key="band" d={arcPath(R - RW - 12, a0, a1)} fill="none" stroke={c} strokeWidth={12} opacity={0.85 * Math.min(1, bs * 2)} strokeLinecap="round" />);
    }
    // the publisher's needle
    if (cellsU > 0.5) {
      const a = thetaOf(P - 0.5);
      const p0 = polar(0, 0, R - RW - 2, a);
      const p1 = polar(0, 0, R - RW - 30, a);
      ringEls.push(<line key="pn" x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={PURPLE_LIT} strokeWidth={6} strokeLinecap="round" opacity={span(cellsU, 0.5, 1)} />);
    }
  }
  els.push(
    <g key="ring" transform={`translate(${lay.x} ${lay.y}) scale(${lay.k})`}>
      {ringEls}
    </g>,
  );
  over.push(
    <Label key="hubL" x={lay.x - 180 * lay.k} y={lay.y + 205 * lay.k} anchor="end" size={36} weight={750} color={PURPLE_LIT} opacity={span(ringIn, 0.3, 1) * (1 - v(S.bp)) * (1 - v(S.code))}>
      PubSub
    </Label>,
  );

  // ── the publisher ──
  const pubIn = v(S.pubIn) * crowd;
  const parked = v(S.parked);
  if (pubIn > 0.01) {
    els.push(<Fiber key="pub" uid={UID} x={PUB.x} y={PUB.y} name="publisher" w={200} h={60} size={24} run={1 - parked} phase={t * 0.6} opacity={pubIn} />);
    if (parked > 0.01) {
      els.push(<PauseBadge key="pp" x={PUB.x + 84} y={PUB.y - 38} r={20} opacity={parked * pubIn} />);
      over.push(
        <Label key="parkL" x={PUB.x} y={PUB.y - 70} size={28} color={AMBER} opacity={parked * pubIn}>
          parked
        </Label>,
      );
    }
  }
  // tiles in flight from the publisher to their cell
  const flyOn = v(S.flyOn);
  if (flyOn > 0.01) {
    const f = v(S.fly);
    const n = Math.floor(f);
    const u = f - n;
    const target = toStage(polar(0, 0, R, thetaOf(n)).x, polar(0, 0, R, thetaOf(n)).y);
    const x = lerp(PUB.x + 110, target.x, smooth(u));
    const y = lerp(PUB.y, target.y, smooth(u)) - bump(u) * 40;
    const big = u < 0.75;
    if (big) els.push(<EventTile key="fly" x={x} y={y} name={eventOf(n)} size={22 * (1 - u * 0.4)} opacity={flyOn} />);
    else els.push(<EventChip key="fly" x={x} y={y} name={eventOf(n)} s={26} opacity={flyOn} />);
  }
  // the publish waiting at the entrance (line 6) and sliding home (line 7)
  const wf = v(S.waitFly);
  if (wf > 0.01 && wf < 1.999) {
    const cellAt = toStage(polar(0, 0, R, thetaOf(259)).x, polar(0, 0, R, thetaOf(259)).y);
    const door = { x: cellAt.x - 74, y: cellAt.y };
    const p = wf <= 1 ? { x: lerp(PUB.x + 110, door.x, smooth(wf)), y: lerp(PUB.y, door.y, smooth(wf)) } : { x: lerp(door.x, cellAt.x, smooth(wf - 1)), y: lerp(door.y, cellAt.y, smooth(wf - 1)) };
    const n = 259;
    if (wf <= 1.4) els.push(<EventChip key="wait" x={p.x} y={p.y} name={eventOf(n)} s={30} opacity={1} />);
    else els.push(<EventChip key="wait" x={p.x} y={p.y} name={eventOf(n)} s={26} opacity={clamp01((2 - wf) * 4)} />);
    if (wf > 0.9 && wf <= 1.05) els.push(<circle key="waitRing" cx={p.x} cy={p.y} r={26} fill="none" stroke={AMBER} strokeWidth={3} opacity={0.6 + 0.4 * Math.sin(t * 5)} />);
  }

  // ── line 0: one event, many audiences ──
  const ev0 = v(S.ev0);
  const ev0Fly = v(S.ev0Fly);
  if (ev0 > 0.01 && ev0Fly < 0.999) {
    const x = lerp(780, lay.x, smooth(ev0Fly));
    const y = lerp(300, lay.y, smooth(ev0Fly));
    els.push(<EventTile key="ev0" x={x} y={y} name="OrderPlaced" size={30 * (1 - ev0Fly * 0.5)} opacity={ev0 * (1 - span(ev0Fly, 0.8, 1))} glow={1} />);
  }
  const burst = v(S.burst);
  if (burst > 0.01 && burst < 0.999) {
    SUBS.slice(0, 3).forEach((sb, i) => {
      const x = lerp(lay.x, SUB_X - 120, smooth(burst));
      const y = lerp(lay.y, sb.y, smooth(burst));
      els.push(<EventChip key={`b${i}`} x={x} y={y} name="OrderPlaced" s={30} opacity={clamp01((1 - burst) * 6)} />);
    });
  }

  // ── subscribers: capsules, scopes, threads, needles, trays ──
  const thr = v(S.threads);
  const needles = v(S.needles);
  const scope = v(S.scope);
  const bSleep = v(S.bSleep);
  SUBS.forEach((sb, i) => {
    const appear = (i < 3 ? v(S.subIn[i]) : lateOn) * crowd;
    if (appear <= 0.01) return;
    const r = rd[i];
    const nA = thetaOf(r - 0.5);
    const rr = R + RW + 14 + i * 13;
    const tip = toStage(polar(0, 0, R + RW + 3 + i * 13, nA).x, polar(0, 0, R + RW + 3 + i * 13, nA).y);
    const base = toStage(polar(0, 0, rr + 12, nA).x, polar(0, 0, rr + 12, nA).y);
    const show = i < 3 ? needles : v(S.lateNeedle);
    // thread from the needle to the subscriber's tray
    const thrA = (i < 3 ? thr : v(S.lateNeedle)) * appear;
    if (thrA > 0.01) {
      const x1 = trayX(0) - 24;
      const len = Math.hypot(x1 - base.x, sb.y - base.y) + 60;
      els.push(
        <path
          key={`th${i}`}
          d={`M ${base.x} ${base.y} C ${base.x + 80} ${base.y} ${x1 - 80} ${sb.y} ${x1} ${sb.y}`}
          fill="none"
          stroke={sb.color}
          strokeWidth={2.5}
          opacity={0.55 * thrA}
          strokeDasharray={`${len}`}
          strokeDashoffset={len * (1 - Math.min(1, thrA))}
        />,
      );
    }
    if (show > 0.01) {
      const l = polar(0, 0, rr + 12, nA - 0.045);
      const rgt = polar(0, 0, rr + 12, nA + 0.045);
      const pl = toStage(l.x, l.y);
      const pr = toStage(rgt.x, rgt.y);
      els.push(<polygon key={`nd${i}`} points={`${tip.x},${tip.y} ${pl.x},${pl.y} ${pr.x},${pr.y}`} fill={sb.color} opacity={show * appear} />);
    }
    // the tray: the order's three events, as they are read
    for (let k = 0; k < 3; k++) {
      let u: number;
      let fromN: number;
      if (i < 3) {
        u = clamp01(r - k);
        fromN = k;
      } else {
        u = clamp01(v(S.rep) - k);
        fromN = 258 + k;
      }
      if (u <= 0.001) continue;
      const cell = toStage(polar(0, 0, R, thetaOf(fromN)).x, polar(0, 0, R, thetaOf(fromN)).y);
      const x = lerp(cell.x, trayX(k), smooth(u));
      const y = lerp(cell.y, sb.y, smooth(u)) - bump(u) * 30;
      els.push(<EventChip key={`tr${i}-${k}`} x={x} y={y} name={EVENTS[k]} s={26} opacity={appear * Math.min(1, u * 4)} />);
    }
    const asleep = i === 1 ? bSleep : 0;
    els.push(
      <Fiber key={`sf${i}`} uid={UID} x={SUB_X} y={sb.y} name={sb.name} w={210} h={58} size={24} run={i === 3 ? 0.6 : 1 - asleep} phase={t * 0.6 + i} opacity={appear} color={i === 3 ? '#cbd5e1' : undefined} />,
    );
    if (asleep > 0.01) {
      over.push(
        <Label key="zzz" x={SUB_X + 118} y={sb.y - 34 - 4 * Math.sin(t * 2)} size={26} weight={800} color={SOFT} opacity={asleep * appear} anchor="start">
          z z
        </Label>,
      );
    }
    if (i < 3 && scope > 0.01) {
      els.push(
        <rect key={`sc${i}`} x={trayX(0) - 28} y={sb.y - 38} width={SUB_X + 105 - trayX(0) + 40} height={76} rx={38} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="8 7" opacity={0.7 * scope * appear} />,
      );
    }
  });
  if (scope > 0.01) {
    over.push(
      <Label key="scopeL" x={SUB_X - 60} y={92} size={28} color={SOFT} opacity={scope * crowd}>
        scoped subscriptions
      </Label>,
    );
  }
  over.push(
    <Label key="ownPos" x={trayX(1) - 30} y={SUBS[3].y} size={28} color={INK} opacity={v(S.ownPos) * crowd}>
      each its own position
    </Label>,
  );
  const cp = v(S.compete) * crowd;
  if (cp > 0.01) over.push(<Struck key="cmp" x={940} y={SUBS[3].y} text="compete" size={30} strike={v(S.competeX)} opacity={cp} />);
  over.push(
    <Label key="same" x={940} y={SUBS[3].y} size={28} color={GREEN} opacity={v(S.sameOrder) * crowd}>
      same order for all
    </Label>,
  );
  const caught = v(S.caught) * crowd;
  if (caught > 0.01) {
    for (const i of [0, 2]) {
      over.push(
        <Label key={`cu${i}`} x={SUB_X + 112} y={SUBS[i].y + 2} anchor="start" size={22} color={GREEN} opacity={caught}>
          ✓
        </Label>,
      );
    }
    over.push(
      <Label key="cuL" x={940} y={SUBS[3].y} size={28} color={GREEN} opacity={caught}>
        email, analytics: caught up
      </Label>,
    );
  }

  // ── the ring's centre: capacity, tallies, the backlog counter ──
  const c = { x: lay.x, y: lay.y };
  const capA = v(S.capLbl) * (lay.k > 0.9 ? 1 : 0);
  if (capA > 0.01) {
    const n = Math.round(N * cellsU);
    over.push(
      <g key="cap" opacity={capA}>
        <Label x={c.x} y={c.y - 14} size={96} weight={800} color={INK} opacity={cellsU > 0.01 ? 1 : 0}>
          {n}
        </Label>
        <Label x={c.x} y={c.y + 56} size={28} color={SOFT}>
          capacity
        </Label>
      </g>,
    );
  }
  const tIn = v(S.tIn);
  const tOut = v(S.tOut);
  if (tIn > 0.01) {
    over.push(
      <Label key="tin" x={c.x} y={c.y - 32} size={52} weight={800} color={INK} opacity={tIn}>
        in: 1
      </Label>,
    );
    over.push(
      <Label key="tout" x={c.x} y={c.y + 36} size={52} weight={800} color={GREEN} opacity={tOut}>
        out: 3
      </Label>,
    );
  }
  // line 4: the order's three events, named, in the order they went in
  S.names.forEach((ch, k) => {
    const a = v(ch);
    if (a > 0.01) {
      els.push(<EventTile key={`nm${k}`} x={c.x} y={c.y - 58 + k * 58 + (1 - a) * -10} name={EVENTS[k]} size={22} opacity={a * crowd} />);
    }
  });
  over.push(
    <Label key="slowest" x={lay.x} y={lay.y - (R + 62)} size={32} color={AMBER} opacity={v(S.slowest)}>
      the slowest reader sets the pace
    </Label>,
  );
  const ctr = v(S.counter);
  if (ctr > 0.01) {
    const back = Math.max(0, Math.round(P - rd[1]));
    const full = back >= 256;
    over.push(
      <g key="ctr" opacity={ctr}>
        <Label x={c.x} y={c.y - 62} size={26} color={SOFT}>
          billing waiting
        </Label>
        <Label x={c.x} y={c.y + 4} size={96} weight={800} color={full ? AMBER : INK}>
          {String(Math.min(back, 256))}
        </Label>
        <Label x={c.x} y={c.y + 66} size={30} weight={700} color={SOFT} opacity={span(t, voice.on(6, '256') - 0.1, voice.on(6, '256') + 0.3)}>
          / 256
        </Label>
      </g>,
    );
    over.push(
      <Label key="sped" x={c.x} y={c.y + 104} size={24} color={SOFT} opacity={v(S.sped)}>
        skipping ahead
      </Label>,
    );
  }
  const rpLbl = v(S.replay) * crowd;
  if (rpLbl > 0.01) {
    const a = thetaOf(P - 25);
    const p = toStage(polar(0, 0, R + 84, a).x, polar(0, 0, R + 84, a).y);
    over.push(
      <Label key="rpL" x={p.x} y={p.y} size={28} color="#e9d5ff" opacity={rpLbl * (1 - v(S.bp)) * (1 - v(S.slowest))}>
        replay: 50
      </Label>,
    );
  }
  over.push(
    <Label key="code" x={640} y={50} size={24} font={mono} weight={500} color={PURPLE_LIT} opacity={v(S.code)}>
      {'PubSub.bounded({ capacity: 256, replay: 50 })'}
    </Label>,
  );
  const tg = S.tags.map((x) => v(x));
  over.push(
    <Label key="tagD" x={PUB.x + 20} y={440} size={24} font={mono} weight={600} color={SOFT} opacity={tg[0]}>
      PubSub.dropping
    </Label>,
  );
  over.push(
    <Label key="tagS" x={PUB.x + 20} y={480} size={24} font={mono} weight={600} color={SOFT} opacity={tg[1]}>
      PubSub.sliding
    </Label>,
  );
  over.push(
    <Label key="bp" x={lay.x} y={lay.y - (R + 62)} size={32} color={PURPLE_LIT} opacity={v(S.bp)}>
      backpressure crossed the hub
    </Label>,
  );
  over.push(
    <Label key="lost0" x={PUB.x} y={PUB.y + 72} size={34} weight={800} color="#6ee7b7" opacity={v(S.lost0) * crowd}>
      lost: 0
    </Label>,
  );
  // latecomer: only the future, then the recent past
  const fut = v(S.future) * crowd;
  if (fut > 0.01) {
    over.push(
      <Label key="fut" x={trayX(1) - 20} y={SUBS[3].y - 46} size={26} color={SOFT} opacity={fut}>
        only what comes next
      </Label>,
    );
  }
  over.push(
    <Label key="rep" x={trayX(1) - 20} y={SUBS[3].y - 46} size={26} color="#e9d5ff" opacity={v(S.repLbl) * crowd}>
      example: last 3 of up to 50
    </Label>,
  );

  // ── line 10: the subscription as a stream; the service ──
  const pipe = v(S.pipe);
  if (pipe > 0.01) {
    const y = 190;
    const x0 = 520;
    const x1 = 1200;
    const st = 860;
    const l1 = v(S.line1);
    const chips: ReactElement[] = [];
    for (let i = 0; i < 6; i++) {
      const u = frac(t * 0.12 + i / 6);
      const x = lerp(x0 - 60, x1 - 40, u);
      const pastMap = x > st;
      chips.push(
        pastMap && l1 > 0.5 ? (
          <rect key={i} x={x - 13} y={y - 13} width={26} height={26} rx={6} fill={TEAL} opacity={bump(u) * pipe} />
        ) : (
          <EventChip key={i} x={x} y={y} name={EVENTS[i % 3]} s={26} opacity={bump(u) * pipe} />
        ),
      );
    }
    els.push(
      <g key="pipe" opacity={pipe}>
        <path d={`M ${lay.x + 120} ${lay.y - 40} C ${x0 - 120} ${lay.y - 40} ${x0 - 140} ${y} ${x0 - 40} ${y}`} fill="none" stroke={SUBS[3].color} strokeWidth={3} opacity={0.6} />
        <rect x={x0 - 40} y={y - 40} width={x1 - x0 + 40} height={80} rx={40} fill={`url(#${UID}-steel)`} stroke={PURPLE_LIT} strokeWidth={3} />
        {chips}
        <g opacity={l1}>
          <rect x={st - 50} y={y - 62} width={100} height={124} rx={16} fill={PURPLE} fillOpacity={0.3} stroke={PURPLE_LIT} strokeWidth={3} />
          <Label x={st} y={y + 88} size={28}>
            map
          </Label>
          <rect x={x1 - 58} y={y - 54} width={68} height={108} rx={16} fill="#121826" stroke={PURPLE_LIT} strokeWidth={3} />
          <Label x={x1 - 24} y={y + 88} size={28}>
            collect
          </Label>
        </g>
      </g>,
    );
    over.push(
      <Label key="fromPubSub" x={(x0 + x1) / 2 - 20} y={y - 76} size={26} font={mono} weight={600} color={PURPLE_LIT} opacity={pipe}>
        Stream.fromPubSub(pubsub)
      </Label>,
    );
  }
  const svc = v(S.svc);
  if (svc > 0.01) {
    const sx = 860;
    const sy = 400;
    const ms = S.methods.map((m) => v(m));
    const names = ['publish', 'publishAll', 'subscribe'];
    const xs = [700, 860, 1030];
    els.push(<Socket key="svc" uid={UID} x={sx} y={sy} w={520} h={150} name="" opacity={svc} lit={0.3} />);
    over.push(
      <Label key="svcN" x={sx} y={sy - 38} size={32} weight={750} opacity={svc}>
        OrderEvents
      </Label>,
    );
    names.forEach((nm, i) => {
      over.push(
        <Label key={`m${i}`} x={xs[i]} y={sy + 30} size={26} font={mono} weight={650} color={ms[i] > 0.5 ? INK : SOFT} opacity={svc * (0.35 + 0.65 * ms[i])}>
          {nm}
        </Label>,
      );
    });
  }

  // ── line 11 ──
  over.push(
    <Label key="hand" x={190} y={92} size={30} color={SOFT} opacity={v(S.handOff)}>
      queues hand off
    </Label>,
  );
  over.push(
    <Label key="broad" x={980} y={92} size={30} color={PURPLE_LIT} opacity={v(S.broad)}>
      hubs broadcast
    </Label>,
  );
  const tug = v(S.tug);
  if (tug > 0.01) {
    const cx = 900;
    const cy = 300;
    // they pull in turn: the tile is dragged one way, then the other, and the pulling arm lights
    const pullAB = Math.sin((t - voice.on(11, 'state')) * 2.4);
    const wob = pullAB * 34;
    const fa = { x: 720, y: 170 };
    const fb = { x: 1100, y: 170 };
    els.push(
      <g key="tug" opacity={tug}>
        <line x1={fa.x + 60} y1={fa.y + 26} x2={cx - 30 + wob} y2={cy - 40} stroke={mix('#60a5fa', '#fb7185', clamp01(-pullAB))} strokeWidth={4 + 4 * clamp01(-pullAB)} strokeLinecap="round" />
        <line x1={fb.x - 60} y1={fb.y + 26} x2={cx + 30 + wob} y2={cy - 40} stroke={mix('#60a5fa', '#fb7185', clamp01(pullAB))} strokeWidth={4 + 4 * clamp01(pullAB)} strokeLinecap="round" />
        <Tile x={cx + wob} y={cy} v={1} s={120} text="100" glow={1} />
        <Fiber uid={UID} x={fa.x} y={fa.y} name="fiber A" w={180} h={58} size={24} phase={t * 0.8} />
        <Fiber uid={UID} x={fb.x} y={fb.y} name="fiber B" w={180} h={58} size={24} phase={t * 0.8 + 1} />
      </g>,
    );
    over.push(
      <Label key="tugL" x={cx} y={cy + 110} size={30} opacity={v(S.tugLbl)}>
        two fibers, one state
      </Label>,
    );
    over.push(
      <Label key="txL" x={cx} y={cy + 160} size={36} weight={750} color={PURPLE_LIT} opacity={v(S.tx)}>
        transactions
      </Label>,
    );
  }

  return (
    <Camera {...CAMERA_HOME}>
      <CastDefs uid={UID} />
      {els}
      {over}
    </Camera>
  );
}
export const vizScene = () => scene;

// Effect, chapter 2: one big four-slot queue rack between a producer and a consumer. Values hop through it, two
// consumers compete, a fast producer fills it, and the same offers are replayed in three lanes: suspend, drop, slide.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  BLUE,
  CastDefs,
  DoneToken,
  EventChip,
  EventTile,
  Fiber,
  GREEN,
  Glow,
  INK,
  Label,
  PURPLE_DEEP,
  PURPLE_LIT,
  PauseBadge,
  Padlock,
  RED,
  SOFT,
  Struck,
  Tile,
  bump,
  clamp01,
  tileColor,
  frac,
  lerp,
  mix,
  mono,
  ui,
  smooth,
  span,
  vis,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'effect-advanced-2';
const D = voice.duration;

// ── the rack, in its own coordinates (origin at its centre) ──
const CAP = 4;
const PITCH = 110;
const TS = 86;
const slotX = (p: number) => 165 - p * PITCH; // slot 0 is the front, next to be taken
const ENTRY = -292;
const EXIT = 292;
const PROD = { x: -470, y: 0 };
const CONS = { x: 470, y: 0 };
const C1_UP = { x: 470, y: -84 };
const C2 = { x: 470, y: 84 };

// ── tracks: a tile's keyframes, in the clock its rack runs on ──
interface Key {
  t: number;
  x: number;
  y: number;
  a: number;
}
interface Track {
  v: number;
  ks: Key[];
}
function at(tr: Track, t: number): Key | null {
  const ks = tr.ks;
  if (!ks.length || t < ks[0].t) return null;
  for (let i = 0; i < ks.length - 1; i++) {
    const a = ks[i];
    const b = ks[i + 1];
    if (t < b.t) {
      const u = b.t > a.t ? smooth((t - a.t) / (b.t - a.t)) : 1;
      return { t, x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), a: lerp(a.a, b.a, u) };
    }
  }
  return ks[ks.length - 1];
}

/** A queue that writes keyframes as things happen. `d` stretches every motion (1 = sim seconds). */
class QueueAnim {
  tracks: Track[] = [];
  q: Track[] = [];
  parks: [number, number][] = [];
  constructor(private d = 1) {}
  private push(tr: Track, k: Key) {
    const last = tr.ks[tr.ks.length - 1];
    if (last && k.t < last.t) k.t = last.t;
    tr.ks.push(k);
  }
  private hold(tr: Track, t: number) {
    const last = tr.ks[tr.ks.length - 1];
    this.push(tr, { ...last, t });
  }
  spawn(v: number, t: number): Track {
    const d = this.d;
    const tr: Track = { v, ks: [] };
    tr.ks.push({ t: t - 0.42 * d, x: PROD.x + 112, y: 0, a: 0 });
    tr.ks.push({ t: t - 0.3 * d, x: PROD.x + 150, y: 0, a: 1 });
    tr.ks.push({ t, x: ENTRY, y: 0, a: 1 });
    this.tracks.push(tr);
    return tr;
  }
  enter(tr: Track, t: number) {
    this.hold(tr, t);
    this.push(tr, { t: t + 0.18 * this.d + 0.04 * (CAP - 1 - this.q.length) * this.d, x: slotX(this.q.length), y: 0, a: 1 });
    this.q.push(tr);
  }
  offer(v: number, t: number) {
    const tr = this.spawn(v, t);
    this.enter(tr, t);
    return tr;
  }
  private shift(t: number) {
    this.q.forEach((tr, p) => {
      this.hold(tr, t);
      this.push(tr, { t: t + 0.25 * this.d, x: slotX(p), y: 0, a: 1 });
    });
  }
  take(t: number, c: { x: number; y: number }) {
    const tr = this.q.shift();
    if (!tr) return;
    const d = this.d;
    this.hold(tr, t);
    this.push(tr, { t: t + 0.2 * d, x: EXIT, y: 0, a: 1 });
    this.push(tr, { t: t + 0.45 * d, x: c.x - 70, y: c.y, a: 1 });
    this.push(tr, { t: t + 0.75 * d, x: c.x - 10, y: c.y, a: 0 });
    this.shift(t);
    return tr;
  }
  bounce(tr: Track, t: number) {
    const d = this.d;
    this.push(tr, { t: t + 0.12 * d, x: ENTRY - 26, y: -30, a: 1 });
    this.push(tr, { t: t + 0.55 * d, x: ENTRY - 80, y: 120, a: 0 });
  }
  evict(t: number) {
    const tr = this.q.shift();
    if (!tr) return;
    const d = this.d;
    this.hold(tr, t);
    this.push(tr, { t: t + 0.2 * d, x: EXIT + 20, y: 0, a: 1 });
    this.push(tr, { t: t + 0.6 * d, x: EXIT + 70, y: -120, a: 0 });
    this.shift(t);
  }
}

// ── the three policies, the plan's numbers: offers every 0.55 s from 0.45 s, a slow consumer ──
type Policy = 'suspend' | 'dropping' | 'sliding';
function simulate(policy: Policy, takes: { t: number; c: { x: number; y: number } }[]) {
  const qa = new QueueAnim(1);
  let next = 0.45;
  let v = 1;
  let pending: Track | null = null;
  let parkedAt = 0;
  let ti = 0;
  const lost: { v: number; t: number }[] = [];
  while (v <= 9 || pending) {
    const tTake = ti < takes.length ? takes[ti].t : Infinity;
    const tOffer = pending ? Infinity : v <= 9 ? next : Infinity;
    if (tTake === Infinity && tOffer === Infinity) break;
    if (tTake <= tOffer) {
      qa.take(tTake, takes[ti].c);
      ti++;
      if (pending) {
        qa.enter(pending, tTake);
        qa.parks.push([parkedAt, tTake]);
        pending = null;
        next = tTake + 0.55;
      }
      continue;
    }
    if (qa.q.length < CAP) {
      qa.offer(v, tOffer);
    } else if (policy === 'suspend') {
      pending = qa.spawn(v, tOffer);
      parkedAt = tOffer;
    } else if (policy === 'dropping') {
      qa.bounce(qa.spawn(v, tOffer), tOffer);
      lost.push({ v, t: tOffer });
    } else {
      lost.push({ v: qa.q[0].v, t: tOffer });
      qa.evict(tOffer);
      qa.offer(v, tOffer);
    }
    v++;
    if (!pending) next = tOffer + 0.55;
  }
  // the takes left over (the suspend lane drains later in the chapter)
  while (ti < takes.length) {
    qa.take(takes[ti].t, takes[ti].c);
    ti++;
  }
  return { tracks: qa.tracks, parks: qa.parks, lost };
}

const SIM_SUSPEND = simulate('suspend', [
  { t: 1.2, c: CONS },
  { t: 2.8, c: CONS },
  { t: 4.4, c: CONS },
  { t: 5.6, c: CONS },
  { t: 6.4, c: CONS },
  { t: 7.2, c: C1_UP },
  { t: 8.0, c: C2 },
  { t: 8.8, c: C1_UP },
  { t: 9.6, c: C2 },
]);
const SIM_DROP = simulate('dropping', [
  { t: 1.2, c: CONS },
  { t: 2.8, c: CONS },
  { t: 4.4, c: CONS },
]);
const SIM_SLIDE = simulate('sliding', [
  { t: 1.2, c: CONS },
  { t: 2.8, c: CONS },
  { t: 4.4, c: CONS },
]);
/** what a lane has lost by a moment of its own clock: the label grows with each loss, and only then */
const lostBy = (lost: { v: number; t: number }[], t: number) =>
  lost
    .filter((l) => l.t <= t)
    .map((l) => l.v)
    .join(', ');
const parkedIn = (parks: [number, number][], t: number) => parks.some(([a, b]) => t >= a && t < b);

// ── lines 1–3, on the voice's own clock ──
const T = {
  offer: voice.on(1, 'Offer'),
  take: voice.on(1, 'take'),
  cross: voice.on(2, 'crosses'),
  second: voice.on(3, 'second consumer'),
  lands: voice.on(3, 'Each value'),
};
const SCRIPT = (() => {
  const qa = new QueueAnim(1.7);
  qa.offer(1, T.offer);
  qa.offer(2, T.offer + 0.5);
  qa.offer(3, T.offer + 1.0);
  qa.take(T.take, CONS);
  qa.take(T.cross, CONS);
  qa.offer(4, T.second + 0.7);
  qa.offer(5, T.second + 1.2);
  qa.offer(6, T.second + 1.7);
  qa.take(T.lands, C1_UP);
  qa.take(T.lands + 0.75, C2);
  qa.take(T.lands + 1.3, C1_UP);
  qa.take(T.lands + 1.85, C2);
  return qa.tracks;
})();
const SCRIPT_GLOW = 2; // the value that crosses in line 2

interface Layout {
  x: number;
  y: number;
  k: number;
}
const BIG: Layout = { x: 640, y: 300, k: 1 };
const LANE_K = 0.6;
const LANE_X = 760;
const LANE_Y = [148, 300, 452];
const SMALL: Layout = { x: 310, y: 300, k: 0.66 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const clash = vis(tl, 'clash', voice.on(0, 'fight') - 0.1, voice.on(0, 'mailbox'), 0.4, 0.6);
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: voice.on(0, 'mailbox'), dur: 1.4, ease: ease.move });
  const queueLbl = vis(tl, 'queueLbl', voice.on(0, 'queue'), voice.at(5) - 0.1);
  const rules = vis(tl, 'rules', voice.on(0, 'rules'), voice.at(1) + 0.4);
  const roles = vis(tl, 'roles', voice.at(1) - 0.2, undefined, 0.8);
  const gloss = vis(tl, 'gloss', voice.on(0, 'fibers') - 0.1, voice.at(1) - 0.2, 0.5, 0.6);

  // line 1
  const bounded = vis(tl, 'bounded', voice.on(1, 'bounded'), voice.at(5) - 0.1);
  const slots = tl.channel('slots', 0);
  tl.tween(slots, 1, { at: voice.on(1, 'four slots'), dur: 1.2, ease: ease.linear });
  const four = vis(tl, 'four', voice.on(1, 'four slots'), T.offer - 0.3, 0.5, 0.4);
  const offerLbl = vis(tl, 'offerLbl', T.offer, voice.at(2) - 0.1);
  const takeLbl = vis(tl, 'takeLbl', T.take, voice.at(2) - 0.1);
  const order = vis(tl, 'order', voice.on(1, 'strictly'), voice.at(2) + 0.8);

  // line 2
  const route = tl.channel('route', 0);
  tl.tween(route, 1, { at: T.cross, dur: 1.3, ease: ease.draw });
  tl.tween(route, 2, { at: voice.on(2, 'No locks') - 0.75, dur: 0.55, ease: ease.move });
  const lock = vis(tl, 'lock', voice.on(2, 'No locks'), voice.on(2, 'ownership') - 0.5, 0.5, 0.4);
  const lockX = run(tl, 'lockX', voice.on(2, 'locks'), 0.5);
  const shared = vis(tl, 'shared', voice.on(2, 'no shared'), voice.on(2, 'ownership') - 0.5, 0.5, 0.4);
  const sharedX = run(tl, 'sharedX', voice.on(2, 'mutable'), 0.5);
  const owner = vis(tl, 'owner', voice.on(2, 'ownership'), voice.at(3) + 0.6);
  const ownerMove = run(tl, 'ownerMove', voice.on(2, 'ownership') + 0.2, 1.1);

  // line 3
  const c2a = tl.channel('c2a', 0);
  tl.tween(c2a, 1, { at: T.second - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(c2a, 0, { at: voice.at(4), dur: 0.9, ease: ease.move });
  const compete = vis(tl, 'compete', voice.on(3, 'compete'), T.lands - 0.2, 0.5, 0.3);
  const oneTaker = vis(tl, 'oneTaker', T.lands + 0.1, voice.at(4) - 0.1);
  const copy = vis(tl, 'copy', voice.on(3, 'never duplicates'), voice.at(4) - 0.1, 0.4, 0.4);
  const copyX = run(tl, 'copyX', voice.on(3, 'duplicates'), 0.45);

  // line 4: fast producer, slow consumer, the clock
  const fast = vis(tl, 'fast', voice.on(4, 'producer fast'), voice.on(4, 'faces') - 0.4);
  const slow = vis(tl, 'slow', voice.on(4, 'consumer slow'), voice.on(4, 'faces') - 0.4);
  const simM = tl.channel('simM', 0);
  tl.tween(simM, 3.3, { at: voice.on(4, 'consumer slow') - 0.2, dur: 4.6, ease: ease.linear });
  tl.tween(simM, 3.75, { at: voice.on(4, 'faces') - 0.1, dur: voice.on(4, 'finds') - voice.on(4, 'faces') + 0.1, ease: ease.linear });
  const clock = vis(tl, 'clock', voice.on(4, 'consumer slow') - 0.4, voice.at(6) - 0.2);
  const full = vis(tl, 'full', voice.on(4, 'all four'), voice.at(5) + 0.5);
  const q7 = vis(tl, 'q7', voice.on(4, 'finds') - 0.1, voice.on(5, 'parks') - 0.1);

  // line 5: suspend (the big rack becomes lane 1)
  const lay = tl.channel<Layout>('lay', BIG);
  tl.tween(lay, { x: LANE_X, y: LANE_Y[0], k: LANE_K }, { at: voice.at(5), dur: 1.3, ease: ease.move });
  const name1 = vis(tl, 'name1', voice.on(5, 'suspend'), voice.at(9) + 0.1);
  const park = tl.channel('park', 0);
  tl.tween(park, 1, { at: voice.on(5, 'parks'), dur: 0.5, ease: ease.enter });
  tl.tween(park, 0, { at: voice.on(5, 'wakes'), dur: 0.3, ease: ease.move });
  const busyW = vis(tl, 'busyW', voice.on(5, 'busy'), voice.at(6) - 0.2, 0.4, 0.5);
  const errW = vis(tl, 'errW', voice.on(5, 'error'), voice.at(6) - 0.2, 0.4, 0.5);
  tl.tween(simM, 4.4, { at: voice.on(5, 'wakes') - 0.6, dur: 0.6, ease: ease.linear });
  tl.tween(simM, 7.18, { at: voice.on(5, 'frees') + 0.3, dur: 2.6, ease: ease.linear });
  const res1 = vis(tl, 'res1', voice.on(5, 'Nothing'));

  // line 6: dropping
  const in2 = tl.channel('in2', 0);
  tl.tween(in2, 1, { at: voice.on(6, 'dropping') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(in2, 0, { at: voice.at(9), dur: 0.9, ease: ease.move });
  const sim2 = tl.channel('sim2', 0);
  tl.tween(sim2, 3.3, { at: voice.on(6, 'keeps') - 0.2, dur: 3.3, ease: ease.linear });
  tl.tween(sim2, 4.4, { at: voice.on(6, 'fresh') - 0.3, dur: 2.4, ease: ease.linear });
  tl.tween(sim2, 5.3, { at: voice.on(6, 'and the offer'), dur: 1.4, ease: ease.linear });
  const res2 = vis(tl, 'res2', voice.on(6, 'off'));
  const falseB = vis(tl, 'falseB', voice.on(6, 'returns'), voice.at(7) + 0.6);

  // line 7: sliding
  const in3 = tl.channel('in3', 0);
  tl.tween(in3, 1, { at: voice.on(7, 'sliding') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(in3, 0, { at: voice.at(9), dur: 0.9, ease: ease.move });
  const sim3 = tl.channel('sim3', 0);
  tl.tween(sim3, 3.3, { at: voice.on(7, 'keeps') - 0.1, dur: 2.5, ease: ease.linear });
  tl.tween(sim3, 4.4, { at: voice.on(7, 'oldest') - 0.6, dur: 2.6, ease: ease.linear });
  tl.tween(sim3, 5.3, { at: voice.on(7, 'room') + 0.2, dur: 1.3, ease: ease.linear });
  const res3 = vis(tl, 'res3', voice.on(7, 'slides'));
  const latest = tl.channel('latest', 0);
  tl.tween(latest, 1, { at: voice.on(7, 'latest'), dur: 1.6, ease: ease.linear });

  // line 8: compare
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(8, 'Same'), dur: 1.4, ease: ease.linear });
  const hl = [tl.channel('hl1', 0), tl.channel('hl2', 0), tl.channel('hl3', 0)];
  tl.tween(hl[0], 1, { at: voice.on(8, 'Suspend'), dur: 2.2, ease: ease.linear });
  tl.tween(hl[1], 1, { at: voice.on(8, 'Drop'), dur: 2.0, ease: ease.linear });
  tl.tween(hl[2], 1, { at: voice.on(8, 'Slide'), dur: 2.0, ease: ease.linear });
  const ctor = vis(tl, 'ctor', voice.on(8, 'constructor') - 0.1, undefined, 0.6);

  // line 9: end, gate, drain, done
  tl.tween(lay, BIG, { at: voice.at(9) + 0.1, dur: 1.3, ease: ease.move });
  const ended = vis(tl, 'ended', voice.on(9, 'ends'), voice.at(10), 0.5, 0.6);
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: voice.on(9, 'gate'), dur: 0.6, ease: ease.pop });
  const gateLbl = vis(tl, 'gateLbl', voice.on(9, 'closes'), voice.at(10), 0.5, 0.6);
  tl.tween(c2a, 1, { at: voice.on(9, 'consumers') - 0.5, dur: 0.8, ease: ease.move });
  tl.tween(simM, 10.42, { at: voice.on(9, 'consumers') + 0.1, dur: 2.3, ease: ease.linear });
  const drain = vis(tl, 'drain', voice.on(9, 'drain'), voice.at(10), 0.5, 0.6);
  const done = vis(tl, 'done', voice.on(9, 'every taker'), undefined, 0.5);

  // line 10: one owner, and events every listener must hear
  tl.tween(lay, SMALL, { at: voice.on(10, 'But'), dur: 1.3, ease: ease.move });
  const fibersOut = run(tl, 'fibersOut', voice.on(10, 'But'), 0.8);
  const oneOwner = vis(tl, 'oneOwner', voice.on(10, 'one owner'));
  const ev1 = vis(tl, 'ev1', voice.on(10, 'order placed'), undefined, 0.6);
  const ev2 = vis(tl, 'ev2', voice.on(10, 'payment'), undefined, 0.6);
  const listeners = vis(tl, 'listeners', voice.on(10, 'every listener') - 0.1, undefined, 0.7);
  const hear = vis(tl, 'hear', voice.on(10, 'hear'), undefined, 0.5);

  return {
    tl, life, gloss, clash, fold, queueLbl, rules, roles, bounded, slots, four, offerLbl, takeLbl, order, route, lock, lockX,
    shared, sharedX, owner, ownerMove, c2a, compete, oneTaker, copy, copyX, fast, slow, simM, clock, full, q7, lay, name1, park,
    busyW, errW, res1, in2, sim2, res2, falseB, in3, sim3, res3, latest, same, hl, ctor, ended, gate, gateLbl, drain,
    done, fibersOut, oneOwner, ev1, ev2, listeners, hear,
  };
}
function run(tl: Timeline, name: string, at0: number, dur: number): ChannelRef<number> {
  const ch = tl.channel(name, 0);
  tl.tween(ch, 1, { at: at0, dur, ease: ease.move });
  return ch;
}
const scene = buildScene();

/** The rack body: a steel tray with four wells. */
function RackBody({ glow, slots, opacity, gate }: { glow: number; slots: number; opacity: number; gate: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <Glow uid={UID} kind="gPurple" x={0} y={0} r={330} opacity={0.35 + 0.4 * glow} />
      <rect x={-232} y={-66} width={464} height={140} rx={30} fill="#000" opacity={0.4} />
      <rect x={-232} y={-72} width={464} height={144} rx={30} fill={`url(#${UID}-steel)`} stroke={mix(PURPLE_LIT, '#ffffff', glow * 0.4)} strokeWidth={3.5} />
      <rect x={-218} y={-64} width={436} height={10} rx={5} fill="#fff" opacity={0.08} />
      {[0, 1, 2, 3].map((p) => {
        const lit = bump(clamp01(slots * 4.6 - (3 - p) * 1.1));
        return (
          <rect
            key={p}
            x={slotX(p) - 50}
            y={-50}
            width={100}
            height={100}
            rx={20}
            fill={mix('#0b0f18', '#3b2560', lit)}
            stroke={mix('#2a3346', PURPLE_LIT, lit)}
            strokeWidth={2}
          />
        );
      })}
      {/* entry and exit mouths */}
      <path d={`M ${-232} -40 L ${-262} -52 M ${-232} 40 L ${-262} 52`} stroke={PURPLE_LIT} strokeWidth={3} opacity={0.6} />
      <path d={`M 232 -40 L 262 -52 M 232 40 L 262 52`} stroke={PURPLE_LIT} strokeWidth={3} opacity={0.6} />
      {gate > 0.01 && (
        <g>
          <rect x={-258} y={lerp(-170, -62, gate)} width={18} height={124} rx={6} fill={AMBER} opacity={0.95} />
          <rect x={-262} y={lerp(-176, -68, gate)} width={26} height={12} rx={4} fill="#fde68a" />
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const S = scene;
  const t = v(S.life);
  const lay = s.get(S.lay);
  const fold = v(S.fold);
  const k = lay.k;
  const toStage = (lx: number, ly: number, L: Layout = lay) => ({ x: L.x + lx * L.k, y: L.y + ly * L.k });
  const laneMode = clamp01((1 - k) / (1 - LANE_K));
  const fibersOut = v(S.fibersOut);

  const els: ReactElement[] = [];
  const over: ReactElement[] = []; // stage-space labels

  // ── line 0: shared memory, fought over ──
  if (fold < 0.999) {
    const blobOp = 1 - fold;
    const cx = 640;
    const cy = 300;
    const blobs: ReactElement[] = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996;
      const r0 = 30 + 52 * Math.sqrt(i / 9);
      const wob = Math.sin(t * 1.3 + i) * 6;
      const bx = cx + Math.cos(a) * r0 + wob;
      const by = cy + Math.sin(a) * r0 * 0.7;
      const target = i < 4 ? { x: cx + slotX(i), y: cy } : { x: cx, y: cy };
      blobs.push(
        <circle
          key={i}
          cx={lerp(bx, target.x, smooth(fold))}
          cy={lerp(by, target.y, smooth(fold))}
          r={lerp(52 - i * 2, i < 4 ? 46 : 0, smooth(fold))}
          fill="#4b5568"
          opacity={0.55 * blobOp}
        />,
      );
    }
    els.push(<g key="blob">{blobs}</g>);
    over.push(
      <Label key="memL" x={640} y={170} size={30} color={SOFT} opacity={blobOp * (1 - fold * 2)}>
        shared memory
      </Label>,
    );
    // both fibers reach into it
    const clash = v(S.clash);
    for (const side of [-1, 1]) {
      const fx = 640 + side * 380;
      const ex = 640 + side * 70 + Math.sin(t * 7 + side) * 10 * clash;
      els.push(<line key={`arm${side}`} x1={fx} y1={300} x2={ex} y2={300 + Math.cos(t * 5 + side) * 8 * clash} stroke={BLUE} strokeWidth={5} opacity={0.75 * blobOp} strokeLinecap="round" />);
    }
    if (clash > 0.01) {
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + t * 0.9;
        const r1 = 30 + 10 * Math.sin(t * 9 + i);
        const x0 = 640 + Math.cos(ang) * r1;
        const y0 = 300 + Math.sin(ang) * r1;
        const x1 = 640 + Math.cos(ang) * (r1 + 46);
        const y1 = 300 + Math.sin(ang) * (r1 + 46);
        const mx = (x0 + x1) / 2 + Math.sin(ang) * 12;
        const my = (y0 + y1) / 2 - Math.cos(ang) * 12;
        els.push(<polyline key={`z${i}`} points={`${x0},${y0} ${mx},${my} ${x1},${y1}`} fill="none" stroke={RED} strokeWidth={5} strokeLinejoin="round" opacity={clash * blobOp} />);
      }
      over.push(
        <Label key="fightL" x={640} y={430} size={30} color={RED} opacity={clash * blobOp}>
          a fight
        </Label>,
      );
    }
  }

  // ── a rack, at a layout, with its fibers and tiles ──
  const drawRack = (
    key: string,
    L: Layout,
    opts: {
      tracks: Track[];
      time: number;
      glowV?: number;
      rackOp: number;
      fiberOp: number;
      names: boolean;
      prodRun: number;
      prodPark: number;
      c2: number;
      glow?: number;
      tileGlow?: number;
      tileBright?: number;
      gate?: number;
      cons1Y?: number;
      done?: number;
      phaseFast?: number;
    },
  ) => {
    const inner: ReactElement[] = [];
    inner.push(<RackBody key="body" glow={opts.glow ?? 0} slots={key === 'm' ? v(S.slots) : 0} opacity={opts.rackOp} gate={opts.gate ?? 0} />);
    for (const tr of opts.tracks) {
      const p = at(tr, opts.time);
      if (!p || p.a <= 0.01) continue;
      const g = opts.glowV === tr.v ? 1 : 0;
      inner.push(<Tile key={`t${tr.v}-${tr.ks[0].t}`} x={p.x} y={p.y} v={tr.v} s={TS} opacity={p.a * opts.rackOp} glow={g + (opts.tileGlow ?? 0)} />);
    }
    const fo = opts.fiberOp;
    if (fo > 0.01) {
      const ph = t * 0.6 * (1 + (opts.phaseFast ?? 0) * 3);
      const nsize = 26 / Math.max(L.k, 0.6) * (L.k < 0.9 ? 1.25 : 1);
      const showNames = opts.names && L.k > 0.9;
      const pName = showNames ? (v(S.roles) > 0.5 ? 'producer' : 'fiber A') : '';
      const cName = showNames ? (v(S.roles) > 0.5 ? 'consumer' : 'fiber B') : '';
      const w = 210;
      const c1y = opts.cons1Y ?? 0;
      inner.push(
        <Fiber key="prod" uid={UID} x={PROD.x} y={PROD.y} name={pName} w={w} h={64} size={nsize} run={opts.prodRun * (1 - opts.prodPark)} phase={ph} opacity={fo} />,
      );
      inner.push(<Fiber key="cons" uid={UID} x={CONS.x} y={c1y} name={cName} w={w} h={64} size={nsize} run={1} phase={t * 0.6} opacity={fo} />);
      if (opts.c2 > 0.01) {
        inner.push(<Fiber key="cons2" uid={UID} x={C2.x + (1 - opts.c2) * 120} y={C2.y} name={showNames ? 'consumer 2' : ''} w={w} h={64} size={nsize * 0.92} run={1} phase={t * 0.6 + 1} opacity={fo * opts.c2} />);
      }
      if (opts.prodPark > 0.01) inner.push(<PauseBadge key="pp" x={PROD.x + 90} y={PROD.y - 40} r={22} opacity={opts.prodPark * fo} />);
      const dn = opts.done ?? 0;
      if (dn > 0.01) {
        inner.push(<DoneToken key="d1" uid={UID} x={CONS.x - 158} y={c1y} r={40} opacity={dn * fo} />);
        inner.push(<DoneToken key="d2" uid={UID} x={C2.x - 158} y={C2.y} r={40} opacity={dn * fo * opts.c2} />);
      }
    }
    els.push(
      <g key={key} transform={`translate(${L.x} ${L.y}) scale(${L.k})`}>
        {inner}
      </g>,
    );
  };

  // ── the main rack ──
  const simM = v(S.simM);
  const c2a = v(S.c2a);
  const park = v(S.park);
  const prodPark = simM < 4.39 ? park : parkedIn(SIM_SUSPEND.parks, simM) ? 1 : 0;
  const endedRun = clamp01((t - voice.on(9, 'ends')) / 0.6);
  const tracksM = simM > 0.001 ? SIM_SUSPEND.tracks : SCRIPT;
  const timeM = simM > 0.001 ? simM : t;
  drawRack('m', lay, {
    tracks: tracksM,
    time: timeM,
    glowV: simM > 0.001 ? (v(S.q7) > 0.01 ? 7 : undefined) : t > T.cross - 0.5 && t < T.cross + 2.5 ? SCRIPT_GLOW : undefined,
    rackOp: fold,
    fiberOp: 1 - fibersOut,
    names: true,
    prodRun: 1 - 0.75 * endedRun,
    prodPark,
    c2: c2a,
    cons1Y: lerp(0, C1_UP.y, c2a),
    glow: bump(v(S.hl[0])) + 0.6 * bump(v(S.same)),
    gate: v(S.gate),
    done: v(S.done),
    phaseFast: v(S.fast),
  });

  // ── lanes 2 and 3 ──
  const in2 = v(S.in2);
  const in3 = v(S.in3);
  if (in2 > 0.01) {
    drawRack('l2', { x: LANE_X + (1 - in2) * 700, y: LANE_Y[1], k: LANE_K }, {
      tracks: SIM_DROP.tracks,
      time: v(S.sim2),
      rackOp: in2,
      fiberOp: in2,
      names: false,
      prodRun: 1,
      prodPark: 0,
      c2: 0,
      glow: bump(v(S.hl[1])) + 0.6 * bump(v(S.same)),
    });
  }
  if (in3 > 0.01) {
    drawRack('l3', { x: LANE_X + (1 - in3) * 700, y: LANE_Y[2], k: LANE_K }, {
      tracks: SIM_SLIDE.tracks,
      time: v(S.sim3),
      rackOp: in3,
      fiberOp: in3,
      names: false,
      prodRun: 1,
      prodPark: 0,
      c2: 0,
      glow: bump(v(S.hl[2])) + 0.6 * bump(v(S.same)),
      tileGlow: bump(v(S.latest)) * 0.8,
    });
  }

  // what a fiber is, under each one, while they are still 'fiber A' and 'fiber B'
  const gl0 = v(S.gloss) * (1 - fibersOut);
  if (gl0 > 0.01) {
    const p = toStage(PROD.x - 105, 62);
    over.push(
      <Label key="gloss" x={p.x} y={p.y} size={24} color={SOFT} opacity={gl0} anchor="start">
        fiber: a lightweight thread
      </Label>,
    );
  }

  // ── labels around the big rack ──
  const big = 1 - laneMode;
  const above = toStage(0, -122);
  const under = toStage(0, 130);
  const qName = v(S.bounded) > 0.5 ? 'Queue.bounded(4)' : 'Queue';
  const qa = Math.max(v(S.queueLbl), v(S.bounded)) * big;
  over.push(
    <Label key="qL" x={above.x} y={above.y} size={qName === 'Queue' ? 36 : 32} font={qName === 'Queue' ? undefined : mono} weight={700} color={PURPLE_LIT} opacity={qa}>
      {qName}
    </Label>,
  );
  const smallLbl = toStage(0, -150);
  over.push(
    <Label key="qS" x={smallLbl.x} y={smallLbl.y} size={30} weight={700} color={PURPLE_LIT} opacity={fibersOut}>
      Queue
    </Label>,
  );
  const underLbl = (key: string, text: string, a: number, color = INK, size = 30, font?: string) => {
    if (a > 0.01) {
      over.push(
        <Label key={key} x={under.x} y={under.y} size={size} color={color} opacity={a * big} font={font}>
          {text}
        </Label>,
      );
    }
  };
  underLbl('rules', 'suspend · drop · slide', v(S.rules), SOFT);
  underLbl('four', '4 slots, never more', v(S.four));
  underLbl('order', '1 → 2 → 3, in order', v(S.order));
  underLbl('owner', 'owner: producer → consumer', v(S.owner), PURPLE_LIT);
  underLbl('compete', '2 consumers compete', v(S.compete));
  underLbl('oneTaker', 'each value: one taker', v(S.oneTaker), GREEN);
  underLbl('full', 'all 4 slots taken', v(S.full), AMBER);
  underLbl('drain', 'drain', v(S.drain), SOFT);
  const pTop = toStage(PROD.x, -70);
  const cTop = toStage(CONS.x, -70);
  const offerA = v(S.offerLbl) * big;
  if (offerA > 0.01) {
    const p = toStage(ENTRY - 20, -62);
    over.push(
      <Label key="offer" x={p.x} y={p.y} size={30} font={mono} weight={700} color={INK} opacity={offerA}>
        offer
      </Label>,
    );
  }
  const takeA = v(S.takeLbl) * big;
  if (takeA > 0.01) {
    const p = toStage(EXIT + 20, -62);
    over.push(
      <Label key="take" x={p.x} y={p.y} size={30} font={mono} weight={700} color={INK} opacity={takeA}>
        take
      </Label>,
    );
  }
  // line 2: the route, the lock, "shared"
  const route = v(S.route);
  if (route > 0.01 && big > 0.5) {
    const a = route <= 1 ? 1 : 2 - route;
    const p0 = toStage(PROD.x + 60, 40);
    const p1 = toStage(CONS.x - 60, 40);
    const len = p1.x - p0.x;
    els.push(
      <path
        key="route"
        d={`M ${p0.x} ${p0.y} C ${p0.x + len * 0.25} ${p0.y + 90} ${p1.x - len * 0.25} ${p1.y + 90} ${p1.x} ${p1.y}`}
        fill="none"
        stroke={tileColor(2)}
        strokeWidth={5}
        strokeDasharray={`${len * 1.3}`}
        strokeDashoffset={len * 1.3 * (1 - Math.min(route, 1))}
        opacity={a * 0.9}
        strokeLinecap="round"
      />,
    );
    if (route <= 1) underLbl('once', 'exactly once', span(route, 0.5, 1), tileColor(2));
    else underLbl('once', 'exactly once', a, tileColor(2));
  }
  const lock = v(S.lock) * big;
  if (lock > 0.01) {
    over.push(<Padlock key="lock" x={470} y={428} s={1.1} cross={v(S.lockX)} opacity={lock} />);
    over.push(<Struck key="lockW" x={560} y={432} text="locks" size={30} strike={v(S.lockX)} opacity={lock} />);
  }
  const sh = v(S.shared) * big;
  if (sh > 0.01) over.push(<Struck key="shW" x={790} y={432} text="shared state" size={30} strike={v(S.sharedX)} opacity={sh} />);
  const cp = v(S.copy) * big;
  if (cp > 0.01) {
    const p = toStage(CONS.x - 10, -170);
    over.push(<Struck key="copy" x={p.x} y={p.y} text="copy" size={30} strike={v(S.copyX)} opacity={cp} />);
  }
  const own = v(S.owner) * big;
  if (own > 0.01) {
    const u = v(S.ownerMove);
    const x = lerp(pTop.x, cTop.x, u);
    const y = pTop.y - 22 - bump(u) * 50;
    over.push(
      <g key="ownTag" opacity={own}>
        <rect x={x - 56} y={y - 20} width={112} height={40} rx={20} fill={PURPLE_DEEP} stroke={PURPLE_LIT} strokeWidth={2.5} />
        <Label x={x} y={y + 1} size={24} color={PURPLE_LIT}>
          owner
        </Label>
      </g>,
    );
  }
  // line 4: fast and slow
  const fastA = v(S.fast) * big;
  if (fastA > 0.01) {
    over.push(
      <Label key="fast" x={pTop.x} y={pTop.y - 24} size={28} color={BLUE} opacity={fastA}>
        producer: fast
      </Label>,
    );
  }
  const slowA = v(S.slow) * big;
  if (slowA > 0.01) {
    over.push(
      <Label key="slow" x={cTop.x} y={cTop.y - 24} size={28} color={SOFT} opacity={slowA}>
        consumer: slow
      </Label>,
    );
  }
  const q7 = v(S.q7);
  if (q7 > 0.01) {
    const p = toStage(ENTRY, -116);
    over.push(
      <Label key="q7" x={p.x + 10} y={p.y} size={34 * Math.max(0.8, k)} weight={800} color={AMBER} opacity={q7}>
        7: now what?
      </Label>,
    );
  }
  // the clock (sim seconds)
  const clock = v(S.clock);
  if (clock > 0.01) {
    const cx = 1170;
    const cy = 78;
    const ang = -Math.PI / 2 + (simM / 5) * Math.PI * 2;
    over.push(
      <g key="clock" opacity={clock}>
        <circle cx={cx} cy={cy} r={30} fill="#121826" stroke={SOFT} strokeWidth={3} />
        <line x1={cx} y1={cy} x2={cx + Math.cos(ang) * 22} y2={cy + Math.sin(ang) * 22} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <Label x={cx - 46} y={cy + 1} anchor="end" size={30} font={mono} weight={700}>
          {`${simM.toFixed(2)} s`}
        </Label>
      </g>,
    );
  }
  // line 9: Queue.end, the gate
  const ended = v(S.ended) * big;
  if (ended > 0.01) {
    over.push(
      <Label key="end" x={pTop.x} y={pTop.y - 26} size={30} font={mono} weight={700} color={AMBER} opacity={ended}>
        Queue.end
      </Label>,
    );
  }
  const gl = v(S.gateLbl) * big;
  if (gl > 0.01) {
    const p = toStage(-250, 105);
    over.push(
      <Label key="gateL" x={p.x} y={p.y} size={28} color={AMBER} opacity={gl}>
        gate closed
      </Label>,
    );
  }

  // ── lane labels (left column) ──
  const laneLbl = (i: number, a: number, name: string, ctorName: string, res: string, resA: number, color: string) => {
    if (a <= 0.01) return;
    const y = LANE_Y[i];
    const c = v(S.ctor);
    over.push(
      <text key={`ln${i}`} x={56} y={y - 14} fontSize={26} fontFamily={c > 0.5 ? mono : ui} opacity={a} dominantBaseline="middle">
        <tspan fontSize={c > 0.5 ? 26 : 32} fontWeight={700} fill={color}>
          {c > 0.5 ? ctorName : name}
        </tspan>
        <tspan x={56} dy={36} fontSize={26} fontWeight={600} fontFamily={ui} fill={res === 'nothing lost' ? GREEN : RED} opacity={resA}>
          {resA > 0.01 ? res : ''}
        </tspan>
      </text>,
    );
  };
  laneLbl(0, v(S.name1) * laneMode, 'suspend', 'Queue.bounded', 'nothing lost', v(S.res1), INK);
  const lost2 = lostBy(SIM_DROP.lost, v(S.sim2));
  const lost3 = lostBy(SIM_SLIDE.lost, v(S.sim3));
  laneLbl(1, in2, 'dropping', 'Queue.dropping', `new lost: ${lost2}`, lost2 ? v(S.res2) : 0, INK);
  laneLbl(2, in3, 'sliding', 'Queue.sliding', `old lost: ${lost3}`, lost3 ? v(S.res3) : 0, INK);
  // suspend: the producer parked, and what it does not do
  if (laneMode > 0.5 && prodPark > 0.01 && simM < 4.4) {
    const p = toStage(PROD.x, -78);
    over.push(
      <Label key="parked" x={p.x} y={p.y - 8} size={26} color={AMBER} opacity={park}>
        parked
      </Label>,
    );
  }
  over.push(<Struck key="busyW" x={560} y={330} text="busy wait" size={30} strike={span(v(S.busyW), 0.4, 1)} opacity={v(S.busyW)} />);
  over.push(<Struck key="errW" x={820} y={330} text="error" size={30} strike={span(v(S.errW), 0.4, 1)} opacity={v(S.errW)} />);
  const fb = v(S.falseB);
  if (fb > 0.01) {
    const p = toStage(PROD.x, -84, { x: LANE_X, y: LANE_Y[1], k: LANE_K });
    over.push(
      <g key="false" opacity={fb * in2}>
        <rect x={p.x - 92} y={p.y - 20} width={184} height={40} rx={20} fill="#2a1420" stroke={RED} strokeWidth={2} />
        <Label x={p.x} y={p.y + 1} size={24} font={mono} weight={700} color={RED}>
          offer → false
        </Label>
      </g>,
    );
  }

  // ── line 10: one owner, and an event everyone must hear ──
  const oo = v(S.oneOwner);
  if (oo > 0.01) {
    const p = toStage(0, 150);
    over.push(
      <Label key="oo" x={p.x} y={p.y} size={30} color={GREEN} opacity={oo}>
        one owner
      </Label>,
    );
  }
  const ev1 = v(S.ev1);
  const ev2 = v(S.ev2);
  const li = v(S.listeners);
  const LIS = [
    { name: 'email', x: 1110, y: 175 },
    { name: 'billing', x: 1120, y: 300 },
    { name: 'analytics', x: 1110, y: 425 },
  ];
  const E1 = { x: 790, y: 260 };
  const E2 = { x: 790, y: 350 };
  if (li > 0.01) {
    LIS.forEach((l, i) => {
      const x0 = E1.x + 110;
      const x1 = l.x - 100;
      const d = `M ${x0} ${E1.y} C ${x0 + 60} ${E1.y} ${x1 - 60} ${l.y} ${x1} ${l.y}`;
      els.push(<path key={`ll${i}`} d={d} fill="none" stroke={PURPLE_LIT} strokeWidth={3} opacity={0.6 * li} strokeDasharray="300" strokeDashoffset={300 * (1 - li)} />);
      for (let j = 0; j < 2; j++) {
        const u = frac(t * 0.45 + j * 0.5);
        const bx = (1 - u) ** 3 * x0 + 3 * (1 - u) ** 2 * u * (x0 + 60) + 3 * (1 - u) * u * u * (x1 - 60) + u ** 3 * x1;
        const by = (1 - u) ** 3 * E1.y + 3 * (1 - u) ** 2 * u * E1.y + 3 * (1 - u) * u * u * l.y + u ** 3 * l.y;
        els.push(<EventChip key={`lc${i}-${j}`} x={bx} y={by} name="OrderPlaced" s={20} opacity={li * bump(u)} />);
      }
      els.push(<Fiber key={`lf${i}`} uid={UID} x={l.x} y={l.y} name={l.name} w={200} h={58} size={24} phase={t * 0.6 + i} opacity={li} />);
    });
  }
  els.push(<EventTile key="e1" x={E1.x} y={lerp(E1.y - 30, E1.y, ev1)} name="OrderPlaced" size={26} opacity={ev1} glow={li} />);
  els.push(<EventTile key="e2" x={E2.x} y={lerp(E2.y - 30, E2.y, ev2)} name="PaymentCaptured" size={26} opacity={ev2} />);
  over.push(
    <Label key="hear" x={900} y={110} size={30} color={PURPLE_LIT} opacity={v(S.hear)}>
      everyone must hear it
    </Label>,
  );

  return (
    <Camera {...CAMERA_HOME}>
      <CastDefs uid={UID} />
      {els}
      {over}
    </Camera>
  );
}
export const vizScene = () => scene;

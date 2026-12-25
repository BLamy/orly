// The Load Balancer, chapter 1: one heavy door with a dial stands between a stream of envelopes and four servers,
// dealing, checking, switching, unlocking and pinning, until it turns out to be a single point of failure and doubles.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  CLOCK,
  Door,
  Envelope,
  Label,
  MUTE,
  Padlock,
  REQ,
  RIGHT,
  RIM,
  Server,
  TROUBLE,
  TXT,
  clamp,
  lerp,
  mix,
  quad,
} from './cast';
import type { P } from './cast';

const voice = voiceTrack(recording);
const ID = 'sds-load-balancer-1';

// ───────────────────────── layout ─────────────────────────
const SX = [790, 900, 1010, 1120];
const S_TOP = 190;
const S_W = 84;
const S_H = 290;
const LAND_Y = S_TOP - 16;
const LANE_Y = 400;

interface DoorGeo {
  x: number;
  y: number;
  w: number;
  h: number;
}
const SOLO: DoorGeo = { x: 330, y: 130, w: 300, h: 420 };
const PAIR_A: DoorGeo = { x: 190, y: 130, w: 240, h: 420 };
const PAIR_B: DoorGeo = { x: 460, y: 130, w: 240, h: 420 };
const lerpGeo = (a: DoorGeo, b: DoorGeo, u: number): DoorGeo => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
});

// ───────────────────────── key moments ─────────────────────────
const T = {
  full: voice.on(0, 'much'),
  two: voice.on(0, 'two'),
  door: voice.on(0, 'door'),
  name: voice.on(0, 'load'),
  l1: voice.at(1),
  rr: voice.on(1, 'round'),
  deal: voice.on(1, 'deal'),
  blind: voice.on(1, 'completely'),
  l2: voice.at(2),
  health: voice.on(2, 'health'),
  stops: voice.on(2, 'stops'),
  drops: voice.on(2, 'drops'),
  until: voice.on(2, 'until'),
  l3: voice.at(3),
  random: voice.on(3, 'random'),
  least: voice.on(3, 'least'),
  sticky: voice.on(3, 'sticky'),
  sw: voice.on(3, 'switch'),
  flowing: voice.on(3, 'flowing'),
  l4: voice.at(4),
  enc: voice.on(4, 'encryption'),
  decrypts: voice.on(4, 'decrypts'),
  plain: voice.on(4, 'plain'),
  certs: voice.on(4, 'certificates'),
  l5: voice.at(5),
  memory: voice.on(5, 'sessions'),
  cookie: voice.on(5, 'cookie'),
  whileUp: voice.on(5, 'while'),
  l6: voice.at(6),
  every: voice.on(6, 'every'),
  oneBox: voice.on(6, 'one box'),
  spof: voice.on(6, 'single'),
  become: voice.on(6, 'become'),
  pair: voice.on(6, 'pair'),
  active: voice.on(6, 'active'),
  passive: voice.on(6, 'passive'),
  both: voice.on(6, 'both'),
  l7: voice.at(7),
  hw: voice.on(7, 'hardware'),
  sw2: voice.on(7, 'software'),
  hap: voice.on(7, 'h a proxy'),
  sealed: voice.on(7, 'only reads'),
  open: voice.on(7, 'open the mail'),
  end: voice.duration,
};
const READY = T.door + 0.9;

// ───────────────────────── the envelopes ─────────────────────────
interface Trip {
  t0: number;
  tDoor: number;
  tGo: number;
  tLand: number;
  door: -1 | 0 | 1;
  server: number;
  queue: number;
  tag?: string;
  locked: boolean;
  failed: boolean;
  client?: 'A' | 'B';
  lift: number;
  conn: boolean;
}
const IN_DUR = 1.1;
const OUT_DUR = 0.85;
const PASS = 0.22;

const TRIPS: Trip[] = (() => {
  const out: Trip[] = [];
  let rr = 0;
  let queue = 0;
  let failedN = 0;
  let doorAlt = 0;
  let clientAlt = 0;
  const conns = [9, 3, 4, 2];
  let t0 = -1.6;
  while (t0 < T.end - 1.2) {
    const tDoor = t0 + IN_DUR;
    const trip: Trip = { t0, tDoor, tGo: tDoor, tLand: 0, door: 0, server: 0, queue: 0, locked: false, failed: false, lift: 120, conn: false };
    if (tDoor < T.two + 0.4) {
      trip.door = -1;
      trip.server = 0;
      trip.tLand = t0 + 1.9;
    } else {
      if (tDoor < READY + 0.2) {
        trip.queue = queue++;
        trip.tGo = READY + trip.queue * 0.42;
      } else if (queue > 0) {
        trip.tGo = Math.max(tDoor, READY + queue * 0.42);
        queue++;
      }
      const g = trip.tGo;
      trip.tLand = g + PASS + OUT_DUR;
      if (g < T.deal) {
        trip.server = rr++ % 2;
      } else if (g < T.sw) {
        const healthy = [0, 1, 2, 3].filter((i) => !(i === 1 && g > T.drops && g < T.l3));
        trip.server = healthy[rr++ % healthy.length];
        if (g < T.l3) trip.tag = String(trip.server + 1);
        if (trip.server === 1 && trip.tLand > T.stops + 0.3 && g < T.drops && failedN < 3) {
          trip.failed = true;
          failedN++;
        }
      } else if (g < T.l4) {
        let best = 0;
        for (let i = 1; i < 4; i++) if (conns[i] < conns[best]) best = i;
        conns[best]++;
        trip.server = best;
        trip.lift = 20;
        trip.conn = true;
      } else if (g >= T.cookie && g < T.l6) {
        const c = clientAlt++ % 2 === 0 ? 'A' : 'B';
        trip.client = c;
        trip.tag = c;
        trip.server = c === 'A' ? 2 : 0;
        if (c === 'A' && trip.tLand > T.whileUp + 0.2) trip.failed = true;
      } else {
        trip.server = rr++ % 4;
      }
      if (g >= T.both) trip.door = (doorAlt++ % 2) as 0 | 1;
      if (tDoor > T.enc - 0.6 && tDoor < T.l5) trip.locked = true;
    }
    out.push(trip);
    // spacing: calmer while the queue forms and while least loaded counts
    const g = out[out.length - 1].tGo;
    t0 += tDoor > T.two && tDoor < READY ? 0.7 : g > T.sw && g < T.l4 ? 0.72 : 0.56;
  }
  return out;
})();
const FAILED = TRIPS.filter((t) => t.failed && t.tLand < T.l3 && t.server === 1);

/** open connections per server at time t, while least loaded is shown */
function connCounts(t: number) {
  const c = [9, 3, 4, 2];
  for (const tr of TRIPS) if (tr.conn && tr.tLand <= t) c[tr.server]++;
  return c;
}

// ───────────────────────── the timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', { x: 900, y: 340, k: 1.32 }, cameraInterp);
  const clk = tl.channel('clk', 0);
  const rise = tl.channel('rise', 0);
  const name = tl.channel('name', 0);
  const doorway = tl.channel('doorway', 0);
  const srv2 = tl.channel('srv2', 0);
  const srv34 = tl.channel('srv34', 0);
  const bars = tl.channel<number[]>('bars', [0.4, 0, 0, 0]);
  const full = tl.channel('full', 0);
  const who = tl.channel('who', 0);
  const reqLbl = tl.channel('reqLbl', 1);
  const dial = tl.channel('dial', -90);
  const dialOn = tl.channel('dialOn', 0);
  const example = tl.channel('example', 0);
  const blind = tl.channel('blind', 0);
  const probes = tl.channel('probes', 0);
  const s2down = tl.channel('s2down', 0);
  const s2dot = tl.channel('s2dot', 1);
  const failLbl = tl.channel('failLbl', 0);
  const lostLbl = tl.channel('lostLbl', 0);
  const lost = tl.channel('lost', 0);
  const connMode = tl.channel('connMode', 0);
  const rock = tl.channel('rock', 0);
  const lock = tl.channel('lock', 0);
  const unlock = tl.channel('unlock', 0);
  const encLbl = tl.channel('encLbl', 0);
  const plainLbl = tl.channel('plainLbl', 0);
  const cert = tl.channel('cert', 0);
  const chip = tl.channel('chip', 0);
  const cookie = tl.channel('cookie', 0);
  const s3down = tl.channel('s3down', 0);
  const snap = tl.channel('snap', 0);
  const glow = tl.channel('glow', 0);
  const alarm = tl.channel('alarm', 0);
  const crack = tl.channel('crack', 0);
  const spof = tl.channel('spof', 0);
  const twin = tl.channel('twin', 0);
  const passive = tl.channel('passive', 1);
  const roles = tl.channel('roles', 0);
  const hw = tl.channel('hw', 0);
  const sw = tl.channel('sw', 0);
  const bold = tl.channel('bold', 0);
  const big = tl.channel('big', 0);
  const flap = tl.channel('flap', 0);

  tl.tween(clk, T.end, { at: 0, dur: T.end, ease: ease.linear });

  // line 0: one server fills; a second; the door rises
  tl.tween(bars, [1, 0, 0, 0], { at: 0.1, dur: T.full - 0.1, ease: ease.move });
  tl.tween(full, 1, { at: T.full, dur: 0.4, ease: ease.enter });
  tl.tween(srv2, 1, { at: T.two - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(bars, [0.75, 0.25, 0, 0], { at: T.two + 0.4, dur: 1.2, ease: ease.move });
  tl.tween(cam, { x: 760, y: 345, k: 1.12 }, { at: T.two - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(doorway, 1, { at: T.two + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(who, 1, { at: T.two + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(cam, CAMERA_HOME, { at: T.door - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(rise, 1, { at: T.door, dur: 1.0, ease: ease.move });
  tl.tween(who, 0, { at: T.door + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(doorway, 0, { at: T.door + 0.8, dur: 0.3, ease: ease.enter });
  tl.tween(full, 0, { at: T.door + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(reqLbl, 0, { at: T.door + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(dialOn, 1, { at: T.door + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(name, 1, { at: T.name - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bars, [0.5, 0.45, 0, 0], { at: T.door + 1.2, dur: 2, ease: ease.move });

  // line 1: four servers, round robin, blind
  tl.tween(srv34, 1, { at: T.l1, dur: 1.0, ease: ease.move });
  tl.tween(bars, [0.3, 0.2, 0.4, 0.95], { at: T.l1 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(example, 1, { at: T.l1 + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(dial, -90, { at: T.rr, dur: 0.2 });
  tl.tween(blind, 1, { at: T.blind, dur: 0.5, ease: ease.enter });
  tl.tween(blind, 0, { at: T.l2 + 0.3, dur: 0.5, ease: ease.enter });

  // line 2: health checks
  tl.tween(probes, 1, { at: T.health - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(s2dot, 0, { at: T.stops, dur: 0.4, ease: ease.enter });
  tl.tween(failLbl, 1, { at: T.stops + 0.7, dur: 0.3, ease: ease.enter });
  tl.tween(s2down, 1, { at: T.drops, dur: 0.6, ease: ease.move });
  tl.tween(failLbl, 0, { at: T.until - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(lostLbl, 1, { at: T.until, dur: 0.5, ease: ease.enter });
  tl.tween(lostLbl, 0, { at: T.l3 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lost, 1, { at: T.l3 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(probes, 0, { at: T.l3 + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(s2down, 0, { at: T.l3 + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(s2dot, 1, { at: T.l3 + 0.3, dur: 0.6, ease: ease.move });

  // line 3: the dial turns; least loaded; water around the rock
  tl.tween(dial, -30, { at: T.random, dur: 0.4, ease: ease.move });
  tl.tween(dial, 30, { at: T.least, dur: 0.4, ease: ease.move });
  tl.tween(dial, 90, { at: T.sticky, dur: 0.4, ease: ease.move });
  tl.tween(dial, 30, { at: T.sw, dur: 0.5, ease: ease.pop });
  tl.tween(connMode, 1, { at: T.sw, dur: 0.6, ease: ease.move });
  tl.tween(rock, 1, { at: T.flowing - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(rock, 0, { at: T.l4 + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(connMode, 0, { at: T.l4 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(example, 0, { at: T.l4 + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bars, [0.35, 0.3, 0.4, 0.35], { at: T.l4 + 0.1, dur: 0.8, ease: ease.move });

  // line 4: encryption ends at the door
  tl.tween(lock, 1, { at: T.enc, dur: 0.5, ease: ease.pop });
  tl.tween(encLbl, 1, { at: T.enc + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(unlock, 1, { at: T.decrypts, dur: 0.5, ease: ease.move });
  tl.tween(plainLbl, 1, { at: T.plain, dur: 0.5, ease: ease.enter });
  tl.tween(cert, 1, { at: T.certs, dur: 0.5, ease: ease.pop });
  tl.tween(lock, 0, { at: T.l5 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(encLbl, 0, { at: T.l5 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(plainLbl, 0, { at: T.l5 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(cert, 0, { at: T.l5 + 0.1, dur: 0.4, ease: ease.enter });

  // line 5: sticky sessions
  tl.tween(chip, 1, { at: T.memory, dur: 0.5, ease: ease.pop });
  tl.tween(dial, 90, { at: T.cookie, dur: 0.5, ease: ease.move });
  tl.tween(cookie, 1, { at: T.cookie, dur: 0.5, ease: ease.enter });
  tl.tween(s3down, 1, { at: T.whileUp, dur: 0.5, ease: ease.move });
  tl.tween(snap, 1, { at: T.whileUp + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(chip, 0, { at: T.whileUp + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(cookie, 0, { at: T.l6 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dial, -90, { at: T.l6 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(s3down, 0, { at: T.l6 + 0.2, dur: 0.6, ease: ease.move });

  // line 6: single point of failure, then a pair
  tl.tween(cam, { x: 640, y: 340, k: 0.94 }, { at: T.every, dur: 1.2, ease: ease.move });
  tl.tween(glow, 1, { at: T.oneBox - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(spof, 1, { at: T.spof, dur: 0.5, ease: ease.pop });
  tl.tween(alarm, 1, { at: T.become, dur: 0.5, ease: ease.move });
  tl.tween(crack, 1, { at: T.become, dur: 0.6, ease: ease.draw });
  tl.tween(cam, CAMERA_HOME, { at: T.pair - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(twin, 1, { at: T.pair, dur: 1.0, ease: ease.move });
  tl.tween(glow, 0, { at: T.pair, dur: 0.5, ease: ease.enter });
  tl.tween(spof, 0, { at: T.pair, dur: 0.4, ease: ease.enter });
  tl.tween(alarm, 0, { at: T.pair + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(crack, 0, { at: T.pair + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(roles, 1, { at: T.active, dur: 0.4, ease: ease.enter });
  tl.tween(passive, 0, { at: T.both, dur: 0.6, ease: ease.move });
  tl.tween(roles, 0, { at: T.l7 + 0.05, dur: 0.4, ease: ease.enter });

  // line 7: hardware and software; sealed; one flap lifts

  tl.tween(hw, 1, { at: T.hw, dur: 0.6, ease: ease.enter });
  tl.tween(sw, 1, { at: T.sw2, dur: 0.6, ease: ease.enter });
  tl.tween(bold, 1, { at: T.sealed, dur: 0.6, ease: ease.enter });
  tl.tween(big, 1, { at: T.sealed, dur: 0.9, ease: ease.move });
  tl.tween(flap, 1, { at: T.open, dur: 1.0, ease: ease.move });
  return { tl, cam, clk, rise, name, doorway, srv2, srv34, bars, full, who, reqLbl, dial, dialOn, example, blind, probes, s2down, s2dot, failLbl, lostLbl, lost, connMode, rock, lock, unlock, encLbl, plainLbl, cert, chip, cookie, s3down, snap, glow, alarm, crack, spof, twin, passive, roles, hw, sw, bold, big, flap };
}
const scene = buildScene();

const PROBES = [0, 1.3, 2.6, 3.9, 5.2, 6.5, 7.8, 9.1].map((d) => T.health + d);
const modeAt = (t: number) => {
  if (t < T.rr) return '';
  if (t < T.random) return 'Round robin';
  if (t < T.least) return 'Random';
  if (t < T.sticky) return 'Least loaded';
  if (t < T.sw) return 'Sticky';
  if (t < T.cookie) return 'Least loaded';
  if (t < T.l6) return 'Sticky';
  return 'Round robin';
};

// ───────────────────────── drawing ─────────────────────────
function Eye({ x, y, open, opacity }: { x: number; y: number; open: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const h = 14 * open;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <path d={`M-30 0 Q0 ${-h - 4} 30 0 Q0 ${h + 4} -30 0 Z`} fill="#0f161e" stroke={TXT} strokeWidth={3} />
      {open > 0.2 && <circle r={8 * open} fill={TXT} />}
      {open < 0.5 && <path d="M-26 6 L-32 14 M0 10 L0 19 M26 6 L32 14" stroke={TXT} strokeWidth={3} strokeLinecap="round" />}
    </g>
  );
}

function Rock({ x, y, s, opacity, label }: { x: number; y: number; s: number; opacity: number; label: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-44 18 Q-48 -8 -26 -26 Q-4 -40 20 -30 Q46 -18 44 8 Q40 26 10 28 Q-30 32 -44 18 Z" fill="#6b7178" stroke="#a9b0b8" strokeWidth={2} />
      <path d="M-20 -14 Q-6 -24 12 -20" stroke="#c3c9cf" strokeWidth={3} fill="none" opacity={0.6} />
      <text y={6} fontSize={36} fill={TXT} textAnchor="middle" dominantBaseline="middle" fontWeight={800} fontFamily="inherit">
        {label}
      </text>
    </g>
  );
}

function Cert({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) rotate(-6) scale(${lerp(0.7, 1, opacity)})`}>
      <rect x={-92} y={-30} width={184} height={60} rx={6} fill="#f4ead2" stroke={CLOCK} strokeWidth={3} />
      <circle cx={-66} cy={0} r={14} fill={CLOCK} />
      <path d="M-72 12 L-76 30 L-66 24 L-56 30 L-60 12" fill={CLOCK} />
      <text x={12} y={2} fontSize={24} fill="#2a2414" textAnchor="middle" dominantBaseline="middle" fontWeight={800}>
        Certificate
      </text>
    </g>
  );
}

function Chip({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${lerp(0.6, 1, opacity)})`}>
      <rect x={-30} y={-22} width={60} height={44} rx={5} fill="#1f2a1f" stroke={RIGHT} strokeWidth={2.5} />
      {[-18, -6, 6, 18].map((d) => (
        <g key={d}>
          <line x1={d} x2={d} y1={-22} y2={-30} stroke={RIGHT} strokeWidth={2} />
          <line x1={d} x2={d} y1={22} y2={30} stroke={RIGHT} strokeWidth={2} />
        </g>
      ))}
      {/* a cart */}
      <path d="M-16 -8 H-10 L-5 8 H12 L16 -4 H-8" fill="none" stroke={TXT} strokeWidth={2.6} strokeLinejoin="round" />
      <circle cx={-3} cy={13} r={2.6} fill={TXT} />
      <circle cx={10} cy={13} r={2.6} fill={TXT} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clk);
  const rise = s.get(scene.rise);
  const twin = s.get(scene.twin);
  const passive = s.get(scene.passive);
  const bars = s.get(scene.bars);
  const srv2 = s.get(scene.srv2);
  const srv34 = s.get(scene.srv34);
  const connMode = s.get(scene.connMode);
  const s2down = s.get(scene.s2down);
  const s3down = s.get(scene.s3down);
  const probes = s.get(scene.probes);
  const bold = s.get(scene.bold);
  const big = s.get(scene.big);
  const lock = s.get(scene.lock);
  const unlock = s.get(scene.unlock);

  const A = lerpGeo(SOLO, PAIR_A, twin);
  const B: DoorGeo = { ...PAIR_B, x: lerp(PAIR_A.x + 20, PAIR_B.x, twin) };
  const doorOf = (d: number) => (d === 1 ? B : A);
  const sx = [SX[0], lerp(1360, SX[1], srv2), lerp(1420, SX[2], srv34), lerp(1480, SX[3], srv34)];
  const conns = connCounts(t);
  const bar = (i: number) => lerp(bars[i], Math.min(1, conns[i] / 10), connMode);

  // envelopes, split into those behind the door (arriving) and in front (leaving)
  const behind: JSX.Element[] = [];
  const front: JSX.Element[] = [];
  const middle: JSX.Element[] = [];
  TRIPS.forEach((tr, i) => {
    if (t < tr.t0 || t > tr.tLand + 0.4) {
      if (!(tr.failed && t > tr.tLand && t < T.l3 + 0.5 && tr.server === 1)) return;
    }
    const sealedBold = bold;
    if (tr.door === -1) {
      const u = clamp((t - tr.t0) / (tr.tLand - tr.t0));
      if (t <= tr.tLand) {
        const p = quad([-30, LANE_Y], [420, 150], [sx[0], LAND_Y], u);
        front.push(<Envelope key={i} x={p[0]} y={p[1]} rot={lerp(0, 12, u)} />);
      } else {
        const v = (t - tr.tLand) / 0.4;
        front.push(<Envelope key={i} x={sx[0]} y={LAND_Y + 30 * v} opacity={1 - v} />);
      }
      return;
    }
    const D = doorOf(tr.door);
    const entry: P = tr.door === 1 ? [D.x + 30, D.y + D.h - 30] : [D.x + 6, LANE_Y];
    if (t < tr.tDoor) {
      const u = (t - tr.t0) / IN_DUR;
      const p = tr.door === 1 ? quad([-30, LANE_Y], [260, 640], entry, u) : ([lerp(-30, entry[0], u), LANE_Y] as P);
      const qx = tr.tGo > tr.tDoor + 0.05 ? Math.min(p[0], entry[0] - 40 - tr.queue * 70) : p[0];
      behind.push(
        <Envelope key={i} x={qx} y={p[1]} locked={tr.locked ? 1 : 0} tag={tr.client} bold={sealedBold} />,
      );
      return;
    }
    if (t < tr.tGo) {
      const slot = Math.max(0, tr.queue - Math.floor((t - READY) / 0.42 + 1e-6) - (t > READY ? 1 : 0));
      const x = entry[0] - 40 - Math.min(slot, tr.queue) * 70;
      behind.push(<Envelope key={i} x={x} y={LANE_Y + 6 * Math.sin(t * 5 + i)} rot={4 * Math.sin(t * 3 + i)} />);
      return;
    }
    if (t < tr.tGo + PASS) {
      const u = (t - tr.tGo) / PASS;
      behind.push(<Envelope key={i} x={lerp(entry[0] - 30, entry[0] + 30, u)} y={entry[1]} locked={tr.locked ? 1 : 0} tag={tr.client} />);
      return;
    }
    const ex: P = [D.x + D.w - 4, D.y + 190];
    const dest: P = [sx[tr.server], LAND_Y];
    const pairA = tr.door === 0 && twin > 0.02;
    const ctrl: P = [(ex[0] + dest[0]) / 2, Math.min(ex[1], dest[1]) - (140 - tr.lift)];
    if (t <= tr.tLand) {
      const u = (t - tr.tGo - PASS) / OUT_DUR;
      const p = quad(ex, ctrl, dest, u);
      (pairA && p[0] < B.x + B.w + 20 ? middle : front).push(<Envelope key={i} x={p[0]} y={p[1]} rot={lerp(-10, 14, u)} tag={tr.tag} bold={sealedBold} />);
    } else if (tr.failed) {
      const k = FAILED.indexOf(tr);
      if (tr.server === 1 && k >= 0) {
        const lostOut = s.get(scene.lost);
        front.push(
          <Envelope key={i} x={sx[1] + (k - (FAILED.length - 1) / 2) * 50} y={LAND_Y - 6 - k * 6} rot={(k - 1) * 12} tag={tr.tag} crossed={1} opacity={1 - lostOut} />,
        );
      } else {
        const v = clamp((t - tr.tLand) / 0.4);
        front.push(<Envelope key={i} x={dest[0]} y={dest[1]} tag={tr.tag} crossed={1} opacity={1 - v} />);
      }
    } else {
      const v = (t - tr.tLand) / 0.4;
      front.push(<Envelope key={i} x={dest[0]} y={dest[1] + 30 * v} opacity={1 - v} tag={tr.tag} />);
    }
  });

  // probes: a pulse out to every server and back, one beat each
  const probeEls: JSX.Element[] = [];
  if (probes > 0.01) {
    const ex: P = [A.x + A.w - 4, A.y + 190];
    for (let i = 0; i < 4; i++) {
      const dot: P = [sx[i], S_TOP + 22];
      const dead = i === 1 && t > T.stops;
      const cut = i === 1 ? s2down : 0;
      probeEls.push(
        <line key={`l${i}`} x1={ex[0]} y1={ex[1]} x2={lerp(dot[0], (ex[0] + dot[0]) / 2, cut)} y2={lerp(dot[1], (ex[1] + dot[1]) / 2, cut)} stroke={dead ? TROUBLE : RIGHT} strokeOpacity={0.35 * probes} strokeWidth={2} strokeDasharray="6 6" />,
      );
      for (const p0 of PROBES) {
        const u = (t - p0) / 0.9;
        if (u < 0 || u > 1) continue;
        if (i === 1 && p0 > T.drops - 0.2) continue;
        const out = u < 0.5;
        if (dead && !out) continue;
        const v = out ? u * 2 : 2 - u * 2;
        probeEls.push(
          <circle key={`p${i}-${p0}`} cx={lerp(ex[0], dot[0], v)} cy={lerp(ex[1], dot[1], v)} r={7} fill={dead ? TROUBLE : RIGHT} opacity={probes} />,
        );
      }
    }
  }
  const failsSeen = PROBES.filter((p0) => p0 > T.stops && p0 + 0.45 <= t && p0 < T.drops).length;

  const mode = modeAt(t);
  const camS = s.get(scene.cam);
  const glow = s.get(scene.glow);
  const cookie = s.get(scene.cookie);
  const snap = s.get(scene.snap);
  const roles = s.get(scene.roles);
  const hw = s.get(scene.hw);
  const sw = s.get(scene.sw);
  const flap = s.get(scene.flap);
  const eyeOn = s.get(scene.blind);
  const exA: P = [A.x + A.w - 4, A.y + 190];

  return (
    <Camera {...camS}>
      {/* the empty doorway, before anyone stands in it */}
      {s.get(scene.doorway) > 0.01 && (
        <path
          d={`M${SOLO.x} ${SOLO.y + SOLO.h} L${SOLO.x} ${SOLO.y + SOLO.w / 2} A${SOLO.w / 2} ${SOLO.w / 2} 0 0 1 ${SOLO.x + SOLO.w} ${SOLO.y + SOLO.w / 2} L${SOLO.x + SOLO.w} ${SOLO.y + SOLO.h}`}
          fill="none"
          stroke={MUTE}
          strokeWidth={3}
          strokeDasharray="12 10"
          opacity={0.6 * s.get(scene.doorway)}
        />
      )}
      <Label x={SOLO.x + SOLO.w / 2} y={262} size={34} opacity={s.get(scene.who)}>
        Who decides?
      </Label>
      <Label x={560} y={LANE_Y + 56} size={30} opacity={s.get(scene.reqLbl)}>
        Requests
      </Label>

      {/* servers */}
      {[0, 1, 2, 3].map((i) => {
        const op = i === 0 ? 1 : i === 1 ? clamp(srv2 * 3) : clamp(srv34 * 3);
        const down = i === 1 ? s2down : i === 2 ? s3down : 0;
        const dot = i === 1 ? s.get(scene.s2dot) : 1;
        const label = t < T.two ? 'Server' : String(i + 1);
        const swell = i === 0 ? 1 + 0.05 * connMode * s.get(scene.rock) : 1;
        return (
          <g key={i} transform={`translate(${sx[i]},${S_TOP + S_H}) scale(${swell}) translate(${-sx[i]},${-(S_TOP + S_H)})`}>
            <Server
              id={`${ID}-s${i}`}
              x={sx[i]}
              y={S_TOP}
              w={S_W}
              h={S_H}
              fill={bar(i)}
              down={down}
              dot={dot}
              label={label}
              opacity={op}
              hot={i === 0 ? Math.max(s.get(scene.full), connMode) : i === 3 ? eyeOn : 0}
            >
              {i === 2 && <Chip x={sx[2]} y={S_TOP + S_H - 60} opacity={s.get(scene.chip)} />}
            </Server>
          </g>
        );
      })}
      <Label x={sx[0]} y={S_TOP - 62} size={32} color={TROUBLE} weight={800} opacity={s.get(scene.full)}>
        Full
      </Label>
      <Label x={(SX[0] + SX[3]) / 2} y={S_TOP + S_H + 74} size={22} color={MUTE} weight={500} opacity={s.get(scene.example) * (1 - connMode)}>
        loads: an example
      </Label>
      {connMode > 0.01 && (
        <g opacity={connMode}>
          {[1, 2, 3].map((i) => (
            <Label key={i} x={sx[i]} y={S_TOP - 40} size={34} weight={800} color={TXT}>
              {conns[i]}
            </Label>
          ))}
          <Label x={(SX[0] + SX[3]) / 2} y={S_TOP + S_H + 74} size={22} color={MUTE} weight={500}>
            open connections: an example
          </Label>
          {s.get(scene.rock) < 0.5 && (
            <Label x={sx[0]} y={S_TOP - 40} size={34} weight={800} color={TROUBLE}>
              {conns[0]}
            </Label>
          )}
        </g>
      )}
      <Rock x={sx[0]} y={S_TOP - 40} s={lerp(0.5, 1, s.get(scene.rock))} opacity={s.get(scene.rock)} label={String(conns[0])} />

      {/* health check counter */}
      <Label x={sx[1]} y={S_TOP - 100} size={28} color={TROUBLE} weight={700} opacity={s.get(scene.failLbl) * (1 - s2down)}>
        {`failed ${Math.max(1, Math.min(3, failsSeen))} of 3`}
      </Label>
      <Label x={sx[1]} y={S_TOP - 100} size={28} color={TROUBLE} weight={700} opacity={s2down * (1 - s.get(scene.lostLbl)) * (t < T.l3 ? 1 : 0)}>
        Out of rotation
      </Label>
      <Label x={sx[1]} y={S_TOP - 100} size={28} color={TROUBLE} weight={700} opacity={s.get(scene.lostLbl)}>
        Requests failed
      </Label>
      <Label x={SOLO.x + SOLO.w / 2} y={86} size={30} color={RIGHT} opacity={probes}>
        Health checks
      </Label>

      {/* sticky: the pinned lines */}
      {cookie > 0.01 && (
        <g opacity={cookie}>
          {(() => {
            const pa = quad(exA, [(exA[0] + sx[2]) / 2, 60], [sx[2], LAND_Y], 0.5);
            const pb = quad(exA, [(exA[0] + sx[0]) / 2, 150], [sx[0], LAND_Y], 0.5);
            const brk = snap > 0.01;
            return (
              <>
                <path d={`M${exA[0]} ${exA[1]} Q${(exA[0] + sx[2]) / 2} 60 ${sx[2]} ${LAND_Y}`} fill="none" stroke={REQ} strokeWidth={4} strokeDasharray={brk ? `${lerp(400, 150, snap)} ${lerp(0, 40, snap)} 400` : undefined} opacity={0.7} />
                <path d={`M${exA[0]} ${exA[1]} Q${(exA[0] + sx[0]) / 2} 150 ${sx[0]} ${LAND_Y}`} fill="none" stroke={MUTE} strokeWidth={4} opacity={0.7} />
                <Label x={pa[0]} y={pa[1] - 26} size={28} weight={800} color={REQ}>
                  A
                </Label>
                <Label x={pb[0] - 6} y={pb[1] - 26} size={28} weight={800} color={TXT}>
                  B
                </Label>
              </>
            );
          })()}
          <Label x={300} y={96} size={30} weight={700} color={CLOCK}>
            Cookie: server=3
          </Label>
        </g>
      )}
      <Label x={sx[2]} y={S_TOP - 44} size={26} weight={700} color={RIGHT} opacity={s.get(scene.chip) * (1 - snap)}>
        Session
      </Label>

      {probeEls}

      {/* envelopes arriving go behind the door */}
      {behind}

      {/* the balancer */}
      {glow > 0.01 && <path d={`M${A.x - 14} ${A.y + A.h} L${A.x - 14} ${A.y + A.w / 2} A${A.w / 2 + 14} ${A.w / 2 + 14} 0 0 1 ${A.x + A.w + 14} ${A.y + A.w / 2} L${A.x + A.w + 14} ${A.y + A.h}`} fill="none" stroke={TXT} strokeWidth={4} opacity={glow * (0.5 + 0.3 * Math.sin(t * 4))} />}
      {hw > 0.01 && (
        <g opacity={hw}>
          <rect x={A.x - 26} y={A.y + 70} width={A.w + 52} height={A.h - 70} rx={6} fill="none" stroke={RIM} strokeWidth={3} opacity={0.6} />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <g key={k}>
              <circle cx={A.x - 13} cy={A.y + 100 + k * 64} r={5} fill={RIM} opacity={0.7} />
              <circle cx={A.x + A.w + 13} cy={A.y + 100 + k * 64} r={5} fill={RIM} opacity={0.7} />
            </g>
          ))}
        </g>
      )}
      {middle}
      {twin > 0.01 && (
        <Door id={`${ID}-b`} x={B.x} y={B.y} w={B.w} h={B.h} opacity={clamp(twin * 2)} passive={passive} dialOn={1} dial={s.get(scene.dial)} sheen={t * 0.07 + 0.5} />
      )}
      {sw > 0.01 && (
        <g opacity={sw}>
          <path d={`M${B.x - 30} ${B.y + B.h + 4} H${B.x + B.w + 30} L${B.x + B.w + 10} ${B.y + B.h + 22} H${B.x - 10} Z`} fill="#55687b" stroke={RIM} strokeOpacity={0.5} />
        </g>
      )}
      <Door
        id={`${ID}-a`}
        x={A.x}
        y={A.y}
        w={A.w}
        h={A.h}
        rise={rise}
        name={s.get(scene.name)}
        dial={s.get(scene.dial)}
        dialOn={s.get(scene.dialOn)}
        mode={mode}
        alarm={s.get(scene.alarm)}
        crack={s.get(scene.crack)}
        sheen={t * 0.07}
      >
        <Eye x={A.x + A.w / 2} y={A.y + 64} open={1 - eyeOn} opacity={eyeOn} />
      </Door>
      <Padlock x={A.x} y={LANE_Y} s={64} opacity={lock} open={unlock} />
      <Cert x={A.x + 40} y={A.y + 40} opacity={s.get(scene.cert)} />

      {/* passive heartbeat */}
      {twin > 0.5 && passive > 0.01 && roles > 0.01 && (
        <circle cx={lerp(A.x + A.w, B.x, (t * 1.2) % 1)} cy={A.y + 120} r={8} fill={RIGHT} opacity={roles * passive} />
      )}

      {/* envelopes leaving, in front */}
      {front}

      {/* words */}
      <Label x={A.x + A.w / 2} y={86} size={32} weight={800} color={TROUBLE} opacity={s.get(scene.spof)}>
        Single point of failure
      </Label>
      <Label x={SOLO.x + SOLO.w / 2} y={86} size={30} weight={700} opacity={eyeOn}>
        Blind to load
      </Label>
      <Label x={A.x + A.w / 2} y={92} size={30} weight={700} color={RIGHT} opacity={roles}>
        Active
      </Label>
      <Label x={B.x + B.w / 2} y={92} size={30} weight={700} color={mix(MUTE, RIGHT, 1 - passive)} opacity={roles}>
        {passive > 0.5 ? 'Passive' : 'Active'}
      </Label>
      <Label x={A.x + A.w / 2} y={86} size={30} weight={700} opacity={hw}>
        Hardware box
      </Label>
      <Label x={B.x + B.w / 2} y={60} size={22} weight={500} color={MUTE} opacity={sw}>
        software
      </Label>
      <Label x={B.x + B.w / 2} y={94} size={32} weight={800} opacity={t > T.hap ? sw : 0}>
        HAProxy
      </Label>
      <Label x={150} y={LANE_Y - 60} size={28} color={CLOCK} opacity={s.get(scene.encLbl)}>
        Encrypted
      </Label>
      <Label x={A.x + A.w + 70} y={LANE_Y + 40} size={28} opacity={s.get(scene.plainLbl)}>
        Plain
      </Label>

      {/* the one sealed envelope that is about to be opened */}
      {big > 0.01 && (
        <g>
          <Envelope x={lerp(60, 102, big)} y={lerp(LANE_Y, 236 + 5 * Math.sin(t * 1.7), big)} w={lerp(60, 112, big)} flap={0.5 * flap} bold={1} rot={-4 + 2 * Math.sin(t * 1.3)} />
          <Label x={44} y={172} size={26} anchor="start" opacity={big * clamp(1 - flap * 2)}>
            Sealed
          </Label>
          <Label x={44} y={172} size={26} anchor="start" color={CLOCK} opacity={big * clamp(flap * 2 - 1)}>
            Next: open
          </Label>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;

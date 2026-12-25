// The Load Balancer, chapter 2: one big letter meets the door. Layer 4 sees only the address through a window; layer 7
// opens and unfolds it and routes by its first line; the same door becomes a reverse proxy with seven jobs, doubles,
// and steps back in front of the planet.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  CLOCK,
  Door,
  Envelope,
  FileIcon,
  LandDots,
  Label,
  MONO,
  MUTE,
  Padlock,
  REQ,
  REQ_DARK,
  RIGHT,
  RIM,
  Server,
  Sphere,
  TROUBLE,
  TXT,
  arcPoints,
  clamp,
  lerp,
  mix,
  project,
  ptsPath,
  quad,
  span,
} from './cast';
import type { P, View } from './cast';

const voice = voiceTrack(recording);
const ID = 'sds-load-balancer-2';

const T = {
  letter: voice.on(0, 'letter'),
  outside: voice.on(0, 'outside'),
  came: voice.on(0, 'where'),
  going: voice.on(0, 'where#2'),
  addresses: voice.on(0, 'addresses'),
  ports: voice.on(0, 'ports'),
  inside: voice.on(0, 'inside'),
  l1: voice.at(1),
  reads: voice.on(1, 'reads'),
  source: voice.on(1, 'source'),
  dest: voice.on(1, 'destination'),
  port: voice.on(1, 'port'),
  done: voice.on(1, 'done'),
  rewrites: voice.on(1, 'rewrites'),
  forwards: voice.on(1, 'forwards'),
  refusal: voice.on(1, 'that refusal'),
  fast: voice.on(1, 'fast'),
  l2: voice.at(2),
  seven: voice.on(2, 'seven'),
  opens: voice.on(2, 'opens'),
  term: voice.on(2, 'terminates'),
  conn: voice.on(2, 'connection'),
  readsH: voice.on(2, 'reads'),
  headers: voice.on(2, 'headers'),
  message: voice.on(2, 'message'),
  cookies: voice.on(2, 'cookies'),
  decides: voice.on(2, 'decides'),
  l3: voice.at(3),
  video: voice.on(3, 'video'),
  billing: voice.on(3, 'billing'),
  hardened: voice.on(3, 'security'),
  same: voice.on(3, 'same'),
  l4: voice.at(4),
  four: voice.on(4, 'layer four'),
  cheaper: voice.on(4, 'cheaper'),
  sevenB: voice.on(4, 'layer seven'),
  costs: voice.on(4, 'costs'),
  flex: voice.on(4, 'flexibility'),
  l5: voice.at(5),
  reverse: voice.on(5, 'reverse'),
  position: voice.on(5, 'same position'),
  onlyOne: voice.on(5, 'only one'),
  l6: voice.at(6),
  hides: voice.on(6, 'hides'),
  black: voice.on(6, 'blacklists'),
  limits: voice.on(6, 'limits'),
  enc: voice.on(6, 'ends encryption'),
  caches: voice.on(6, 'caches'),
  compresses: voice.on(6, 'compresses'),
  stat: voice.on(6, 'serves'),
  seven7: voice.on(6, 'seven'),
  calm: voice.on(6, 'one calm'),
  l7: voice.at(7),
  nginx: voice.on(7, 'engine x'),
  hap: voice.on(7, 'h a proxy'),
  both: voice.on(7, 'plays both'),
  rp: voice.on(7, 'reverse proxying'),
  l8: voice.at(8),
  single: voice.on(8, 'any single'),
  spof: voice.on(8, 'single point'),
  dbl: voice.on(8, 'double'),
  leave: voice.on(8, 'leave'),
  follow: voice.on(8, 'follow'),
  end: voice.duration,
};
const JOBS = [T.hides, T.black, T.limits, T.enc, T.caches, T.compresses, T.stat];
const JOB_NAMES = ['Hide', 'Blacklist', 'Limit', 'Encrypt', 'Cache', 'Compress', 'Static files'];

// ───────────────────────── layout ─────────────────────────
interface Geo {
  x: number;
  y: number;
  w: number;
  h: number;
}
const DOOR_BIG: Geo = { x: 450, y: 100, w: 380, h: 480 };
const DOOR_L3: Geo = { x: 250, y: 100, w: 380, h: 480 };
const DOOR_L7_TRADE: Geo = { x: 780, y: 150, w: 260, h: 390 };
const DOOR_RP: Geo = { x: 470, y: 120, w: 300, h: 440 };
const DOOR_JOBS: Geo = { x: 110, y: 120, w: 300, h: 440 };
const DOOR_SOLO: Geo = { x: 490, y: 120, w: 300, h: 440 };
const DOOR_PAIR_A: Geo = { x: 330, y: 120, w: 280, h: 440 };
const DOOR_FAR_A: Geo = { x: 552, y: 410, w: 80, h: 110 };
const L4_SMALL: Geo = { x: 220, y: 150, w: 200, h: 390 };
const SERVER_X = 1170;
const geoLerp = (a: Geo, b: Geo, u: number): Geo => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
const geoInterp = (a: Geo, b: Geo) => (u: number) => geoLerp(a, b, u);

// the letter: base size 520 × 343, drawn around its centre
const LW = 520;
const LH = 343;
const WINDOW: [number, number, number, number] = [470, 320, 340, 116];

interface LetterState {
  x: number;
  y: number;
  k: number;
}
const letterInterp = (a: LetterState, b: LetterState) => (u: number) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), k: lerp(a.k, b.k, u) });

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clk = tl.channel('clk', 0);
  const letter = tl.channel<LetterState>('letter', { x: 640, y: 330, k: 0.92 }, letterInterp);
  const letterOp = tl.channel('letterOp', 1);
  const addr = tl.channel('addr', 0);
  const hlSrc = tl.channel('hlSrc', 0);
  const hlDst = tl.channel('hlDst', 0);
  const hlPort = tl.channel('hlPort', 0);
  const madeUp = tl.channel('madeUp', 0);
  const flap = tl.channel('flap', 0);
  const rise = tl.channel('rise', 0);
  const insideLbl = tl.channel('insideLbl', 0);
  const door = tl.channel<Geo>('door', DOOR_BIG, geoInterp);
  const doorRise = tl.channel('doorRise', 0);
  const hole = tl.channel('hole', 1);
  const dialOn = tl.channel('dialOn', 0);
  const zip = tl.channel('zip', 0);
  const toNew = tl.channel('toNew', 0);
  const unchanged = tl.channel('unchanged', 0);
  const fwd = tl.channel('fwd', 0);
  const srv = tl.channel('srv', 0);
  const fastLbl = tl.channel('fastLbl', 0);
  const conn1 = tl.channel('conn1', 0);
  const conn2 = tl.channel('conn2', 0);
  const unfold = tl.channel('unfold', 0);
  const hlHdr = tl.channel('hlHdr', 0);
  const hlMsg = tl.channel('hlMsg', 0);
  const hlCk = tl.channel('hlCk', 0);
  const decide = tl.channel('decide', 0);
  const rooms = tl.channel('rooms', 0);
  const vid = tl.channel('vid', 0);
  const bill = tl.channel('bill', 0);
  const sameDoor = tl.channel('sameDoor', 0);
  const trade = tl.channel('trade', 0);
  const l4Rise = tl.channel('l4Rise', 0);
  const cheapLbl = tl.channel('cheapLbl', 0);
  const costLbl = tl.channel('costLbl', 0);
  const flexLbl = tl.channel('flexLbl', 0);
  const coin = tl.channel('coin', 0);
  const fan = tl.channel('fan', 0);
  const rpName = tl.channel('rpName', 0);
  const rpSrv = tl.channel('rpSrv', 0);
  const oneLbl = tl.channel('oneLbl', 0);
  const hideSrv = tl.channel('hideSrv', 0);
  const badges = tl.channel('badges', 0);
  const counterOn = tl.channel('counterOn', 0);
  const calm = tl.channel('calm', 0);
  const nginx = tl.channel('nginx', 0);
  const hap = tl.channel('hap', 0);
  const hats = tl.channel('hats', 0);
  const alarm = tl.channel('alarm', 0);
  const crack = tl.channel('crack', 0);
  const spof = tl.channel('spof', 0);
  const twin = tl.channel('twin', 0);
  const dblLbl = tl.channel('dblLbl', 0);
  const away = tl.channel('away', 0);
  const path = tl.channel('path', 0);
  const spin = tl.channel('spin', 0);

  tl.tween(clk, T.end, { at: 0, dur: T.end, ease: ease.linear });
  tl.tween(spin, 1, { at: 0, dur: T.end, ease: ease.linear });

  // line 0: the letter, its addresses, the message inside
  tl.tween(letter, { x: 640, y: 335, k: 1 }, { at: 0, dur: T.outside, ease: ease.move });
  tl.tween(addr, 1, { at: T.outside - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(hlSrc, 1, { at: T.came, dur: 0.4, ease: ease.enter });
  tl.tween(madeUp, 1, { at: T.came, dur: 0.4, ease: ease.enter });
  tl.tween(hlSrc, 0, { at: T.going, dur: 0.4, ease: ease.enter });
  tl.tween(hlDst, 1, { at: T.going, dur: 0.4, ease: ease.enter });
  tl.tween(hlDst, 0, { at: T.addresses, dur: 0.4, ease: ease.enter });
  tl.tween(hlPort, 1, { at: T.ports - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(flap, 1, { at: T.inside, dur: 0.6, ease: ease.move });
  tl.tween(rise, 1, { at: T.inside + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(insideLbl, 1, { at: T.inside + 0.5, dur: 0.5, ease: ease.enter });

  // line 1: layer 4 reads only the envelope, through a window
  tl.tween(insideLbl, 0, { at: T.l1, dur: 0.3, ease: ease.enter });
  tl.tween(hlPort, 0, { at: T.l1, dur: 0.3, ease: ease.enter });
  tl.tween(rise, 0, { at: T.l1, dur: 0.6, ease: ease.move });
  tl.tween(flap, 0, { at: T.l1 + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(letter, { x: 250, y: 315, k: 0.78 }, { at: T.l1 + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(doorRise, 1, { at: T.l1 + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(letter, { x: 640, y: 315, k: 0.78 }, { at: T.reads, dur: 1.0, ease: ease.move });
  tl.tween(hlSrc, 1, { at: T.source, dur: 0.4, ease: ease.enter });
  tl.tween(hlDst, 1, { at: T.dest, dur: 0.4, ease: ease.enter });
  tl.tween(hlPort, 1, { at: T.port, dur: 0.4, ease: ease.enter });
  tl.tween(zip, 1, { at: T.done, dur: 0.6, ease: ease.move });
  tl.tween(letter, { x: 1040, y: 300, k: 0.7 }, { at: T.done, dur: 0.6, ease: ease.move });
  tl.tween(hlSrc, 0, { at: T.done + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(hlPort, 0, { at: T.done + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(toNew, 1, { at: T.rewrites, dur: 0.6, ease: ease.move });
  tl.tween(unchanged, 1, { at: T.rewrites + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(srv, 1, { at: T.forwards - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(fwd, 1, { at: T.forwards, dur: 1.0, ease: ease.move });
  tl.tween(letter, { x: SERVER_X, y: 330, k: 0.14 }, { at: T.forwards, dur: 1.0, ease: ease.move });
  tl.tween(hlDst, 0, { at: T.forwards + 0.6, dur: 0.3, ease: ease.enter });
  tl.tween(unchanged, 0, { at: T.refusal, dur: 0.4, ease: ease.enter });
  tl.tween(fastLbl, 1, { at: T.fast, dur: 0.5, ease: ease.pop });

  // line 2: layer 7 opens the letter
  tl.tween(fastLbl, 0, { at: T.l2 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hole, 0, { at: T.seven, dur: 0.6, ease: ease.move });
  tl.tween(dialOn, 1, { at: T.seven + 0.3, dur: 0.6, ease: ease.enter });
  tl.set(fwd, 0, T.l2);
  tl.set(toNew, 0, T.l2);
  tl.set(letter, { x: -200, y: 300, k: 0.68 }, T.l2);
  tl.tween(addr, 0, { at: T.forwards, dur: 0.25, ease: ease.enter });
  tl.tween(letter, { x: 640, y: 300, k: 0.68 }, { at: T.opens - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(flap, 1, { at: T.opens + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(rise, 1, { at: T.opens + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(conn1, 1, { at: T.term, dur: 0.6, ease: ease.draw });
  tl.tween(conn2, 1, { at: T.conn + 0.2, dur: 0.6, ease: ease.draw });
  tl.tween(unfold, 1, { at: T.readsH - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(letterOp, 0, { at: T.readsH, dur: 0.4, ease: ease.enter });
  tl.tween(hlHdr, 1, { at: T.headers, dur: 0.3, ease: ease.enter });
  tl.tween(hlMsg, 1, { at: T.message, dur: 0.3, ease: ease.enter });
  tl.tween(hlCk, 1, { at: T.cookies, dur: 0.3, ease: ease.enter });
  tl.tween(decide, 1, { at: T.decides - 0.1, dur: 1.0, ease: ease.move });

  // line 3: routes by the first line
  tl.tween(conn1, 0, { at: T.l3, dur: 0.4, ease: ease.enter });
  tl.tween(conn2, 0, { at: T.l3, dur: 0.4, ease: ease.enter });
  tl.tween(srv, 0, { at: T.l3, dur: 0.5, ease: ease.enter });
  tl.tween(rooms, 1, { at: T.l3 + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(door, DOOR_L3, { at: T.l3, dur: 1.0, ease: ease.move });
  tl.tween(vid, 1, { at: T.video, dur: 1.6, ease: ease.move });
  tl.tween(bill, 1, { at: T.billing - 0.1, dur: 2.0, ease: ease.move });
  tl.tween(sameDoor, 1, { at: T.same, dur: 0.6, ease: ease.enter });

  // line 4: the trade, side by side
  tl.tween(rooms, 0, { at: T.l4, dur: 0.5, ease: ease.enter });
  tl.tween(sameDoor, 0, { at: T.l4, dur: 0.4, ease: ease.enter });
  tl.tween(trade, 1, { at: T.l4, dur: 1.0, ease: ease.move });
  tl.tween(door, DOOR_L7_TRADE, { at: T.l4, dur: 1.0, ease: ease.move });
  tl.tween(l4Rise, 1, { at: T.four - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(cheapLbl, 1, { at: T.cheaper, dur: 0.5, ease: ease.enter });
  tl.tween(coin, 1, { at: T.costs, dur: 0.5, ease: ease.pop });
  tl.tween(costLbl, 1, { at: T.costs, dur: 0.5, ease: ease.enter });
  tl.tween(fan, 1, { at: T.flex - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(flexLbl, 1, { at: T.flex, dur: 0.5, ease: ease.enter });

  // line 5: the same door, renamed reverse proxy, one server
  const out5 = T.l5 + 0.1;
  for (const c of [cheapLbl, costLbl, flexLbl, coin, fan]) tl.tween(c, 0, { at: out5, dur: 0.4, ease: ease.enter });
  tl.tween(l4Rise, 0, { at: out5, dur: 0.6, ease: ease.move });
  tl.tween(trade, 0, { at: out5, dur: 0.6, ease: ease.move });
  tl.tween(door, DOOR_RP, { at: out5 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(rpName, 1, { at: T.reverse, dur: 0.6, ease: ease.move });
  tl.tween(rpSrv, 1, { at: T.position, dur: 0.8, ease: ease.move });
  tl.tween(oneLbl, 1, { at: T.onlyOne, dur: 0.5, ease: ease.enter });

  // line 6: seven jobs
  tl.tween(oneLbl, 0, { at: T.l6, dur: 0.3, ease: ease.enter });
  tl.tween(door, DOOR_JOBS, { at: T.l6 - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(hideSrv, 1, { at: T.hides, dur: 0.6, ease: ease.move });
  tl.tween(counterOn, 1, { at: T.hides, dur: 0.4, ease: ease.enter });
  tl.tween(badges, 1, { at: T.hides, dur: 0.01 });
  tl.tween(calm, 1, { at: T.calm, dur: 0.6, ease: ease.enter });

  // line 7: one seat, two roles
  tl.tween(badges, 0, { at: T.l7, dur: 0.5, ease: ease.enter });
  tl.tween(counterOn, 0, { at: T.l7, dur: 0.5, ease: ease.enter });
  tl.tween(calm, 0, { at: T.l7, dur: 0.5, ease: ease.enter });
  tl.tween(door, DOOR_SOLO, { at: T.l7 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(nginx, 1, { at: T.nginx, dur: 0.5, ease: ease.pop });
  tl.tween(hap, 1, { at: T.hap, dur: 0.5, ease: ease.pop });
  tl.tween(hats, 1, { at: T.both, dur: 0.7, ease: ease.move });

  // line 8: single point of failure, doubled, then out to the planet
  tl.tween(nginx, 0, { at: T.l8, dur: 0.4, ease: ease.enter });
  tl.tween(hap, 0, { at: T.l8, dur: 0.4, ease: ease.enter });
  tl.tween(alarm, 1, { at: T.single, dur: 0.5, ease: ease.move });
  tl.tween(crack, 1, { at: T.single + 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(spof, 1, { at: T.spof, dur: 0.5, ease: ease.pop });
  tl.tween(door, DOOR_PAIR_A, { at: T.dbl, dur: 0.9, ease: ease.move });
  tl.tween(twin, 1, { at: T.dbl, dur: 0.9, ease: ease.move });
  tl.tween(spof, 0, { at: T.dbl, dur: 0.4, ease: ease.enter });
  tl.tween(dblLbl, 1, { at: T.dbl + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(alarm, 0, { at: T.dbl + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(crack, 0, { at: T.dbl + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(dblLbl, 0, { at: T.leave - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(away, 1, { at: T.leave, dur: 1.6, ease: ease.move });
  tl.tween(door, DOOR_FAR_A, { at: T.leave, dur: 1.6, ease: ease.move });
  tl.tween(path, 1, { at: T.follow, dur: 1.4, ease: ease.draw });

  return { tl, clk, letter, letterOp, addr, hlSrc, hlDst, hlPort, madeUp, flap, rise, insideLbl, door, doorRise, hole, dialOn, zip, toNew, unchanged, fwd, srv, fastLbl, conn1, conn2, unfold, hlHdr, hlMsg, hlCk, decide, rooms, vid, bill, sameDoor, trade, l4Rise, cheapLbl, costLbl, flexLbl, coin, fan, rpName, rpSrv, oneLbl, hideSrv, badges, counterOn, calm, nginx, hap, hats, alarm, crack, spof, twin, dblLbl, away, path, spin };
}
const scene = buildScene();

// ───────────────────────── the letter ─────────────────────────
const SHEET_W = 440;
const SHEET_H = 250;
const SHEET_LINES = ['GET /video/intro', 'Host: example.com', 'Accept: video/mp4', 'Cookie: user=a7'];
const LINE_Y = [46, 104, 146, 204];

function Sheet({ x, y, k, hlMsg = 0, hlHdr = 0, hlCk = 0, first }: { x: number; y: number; k: number; hlMsg?: number; hlHdr?: number; hlCk?: number; first?: string }) {
  const lines = first ? [first, ...SHEET_LINES.slice(1)] : SHEET_LINES;
  const hl = [hlMsg, hlHdr, hlHdr, hlCk];
  return (
    <g transform={`translate(${x},${y}) scale(${k}) translate(${-SHEET_W / 2},0)`}>
      <rect x={4} y={6} width={SHEET_W} height={SHEET_H} rx={6} fill="#000" opacity={0.35} />
      <rect width={SHEET_W} height={SHEET_H} rx={6} fill="#f3ecdc" />
      <line x1={0} x2={SHEET_W} y1={75} y2={75} stroke="#d8cdb4" strokeWidth={2} />
      <line x1={0} x2={SHEET_W} y1={175} y2={175} stroke="#d8cdb4" strokeWidth={2} />
      {lines.map((l, i) => (
        <g key={i}>
          {hl[i] > 0 && <rect x={14} y={LINE_Y[i] - 20} width={SHEET_W - 28} height={40} rx={5} fill={CLOCK} opacity={0.35 * hl[i]} />}
          <text x={26} y={LINE_Y[i]} fontSize={28} fontFamily={MONO} fontWeight={i === 0 ? 800 : 600} fill="#1d232b" dominantBaseline="middle">
            {l}
          </text>
        </g>
      ))}
    </g>
  );
}

function BigLetter({ x, y, k, flap, rise, addr, hlSrc, hlDst, hlPort, toNew, opacity = 1, sheet = true }: { x: number; y: number; k: number; flap: number; rise: number; addr: number; hlSrc: number; hlDst: number; hlPort: number; toNew: number; opacity?: number; sheet?: boolean }) {
  if (opacity <= 0.01) return null;
  const top = -LH / 2;
  const tipY = lerp(LH * 0.5, -LH * 0.55, flap) + top;
  const flapD = `M${-LW / 2} ${top} L0 ${tipY} L${LW / 2} ${top} Z`;
  const flapEl = <path d={flapD} fill={flap > 0.5 ? REQ_DARK : '#ee5a60'} stroke={REQ_DARK} strokeWidth={4} strokeLinejoin="round" />;
  const paperTop = top + 30 - rise * 112;
  const AX = -126;
  const CX = 100;
  const PX = 120;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${ID}-env`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0545a" />
          <stop offset="1" stopColor="#c62f37" />
        </linearGradient>
        <clipPath id={`${ID}-paperclip`}>
          <rect x={-LW} y={-LH * 2} width={LW * 2} height={LH * 2 + top + 2} />
        </clipPath>
      </defs>
      <ellipse cx={0} cy={LH / 2 + 18} rx={LW * 0.46} ry={16} fill="#000" opacity={0.35} />
      {tipY < top && flapEl}
      {sheet && rise > 0.01 && (
        <g clipPath={`url(#${ID}-paperclip)`}>
          <Sheet x={0} y={paperTop} k={1} />
        </g>
      )}
      <rect x={-LW / 2} y={top} width={LW} height={LH} rx={16} fill={`url(#${ID}-env)`} stroke="#ff9aa0" strokeOpacity={0.5} strokeWidth={2} />
      <path d={`M${-LW / 2 + 8} ${LH / 2 - 8} L-60 ${20} M${LW / 2 - 8} ${LH / 2 - 8} L60 ${20}`} stroke={REQ_DARK} strokeWidth={3} opacity={0.5} />
      {tipY >= top && flapEl}
      {/* the address label */}
      <g opacity={addr}>
        <rect x={-232} y={top + 186} width={464} height={136} rx={10} fill="#f6f0e2" />
        <rect x={-222} y={top + 196} width={444} height={56} rx={6} fill={CLOCK} opacity={0.4 * hlSrc} />
        <rect x={-222} y={top + 256} width={444} height={56} rx={6} fill={CLOCK} opacity={0.4 * hlDst} />
        <text x={-212} y={top + 224} fontSize={26} fontWeight={700} fill="#5b5446" dominantBaseline="middle">
          From
        </text>
        <text x={-212} y={top + 284} fontSize={26} fontWeight={700} fill="#5b5446" dominantBaseline="middle">
          To
        </text>
        <text x={AX} y={top + 224} fontSize={28} fontFamily={MONO} fontWeight={700} fill="#1d232b" dominantBaseline="middle">
          203.0.113.7
        </text>
        <text x={CX} y={top + 224} fontSize={28} fontFamily={MONO} fill="#1d232b" dominantBaseline="middle">
          :
        </text>
        <text x={PX} y={top + 224} fontSize={28} fontFamily={MONO} fontWeight={700} fill="#1d232b" dominantBaseline="middle">
          51514
        </text>
        <text x={AX} y={top + 284} fontSize={28} fontFamily={MONO} fontWeight={700} fill="#1d232b" dominantBaseline="middle" opacity={1 - toNew}>
          198.51.100.10
        </text>
        <text x={AX} y={top + 284} fontSize={28} fontFamily={MONO} fontWeight={800} fill={mix('#1d232b', '#0e7a52', toNew)} dominantBaseline="middle" opacity={toNew}>
          10.0.0.2
        </text>
        <text x={CX} y={top + 284} fontSize={28} fontFamily={MONO} fill="#1d232b" dominantBaseline="middle">
          :
        </text>
        <text x={PX} y={top + 284} fontSize={28} fontFamily={MONO} fontWeight={700} fill="#1d232b" dominantBaseline="middle">
          443
        </text>
        {hlPort > 0 && (
          <g opacity={hlPort} fill="none" stroke={REQ} strokeWidth={4}>
            <ellipse cx={PX + 42} cy={top + 224} rx={58} ry={25} />
            <ellipse cx={PX + 25} cy={top + 284} rx={42} ry={25} />
          </g>
        )}
      </g>
    </g>
  );
}

// ───────────────────────── small envelopes on fixed routes ─────────────────────────
interface Trip {
  t0: number;
  dur: number;
  kind: 'l4' | 'fast' | 'l7' | 'rp';
}
const TRIPS: Trip[] = (() => {
  const out: Trip[] = [];
  for (let t = T.refusal - 0.6; t < T.l2 - 0.8; t += 0.75) out.push({ t0: t, dur: 1.0, kind: 'l4' });
  for (let t = T.four - 0.2; t < T.l5 - 0.6; t += 0.7) out.push({ t0: t, dur: 0.75, kind: 'fast' });
  for (let t = T.sevenB - 1.2; t < T.l5 - 2; t += 2.4) out.push({ t0: t, dur: 2.2, kind: 'l7' });
  for (let t = T.l5 + 1.4; t < T.l8 - 0.4; t += 0.9) out.push({ t0: t, dur: 1.5, kind: 'rp' });
  return out;
})();

// ───────────────────────── badges ─────────────────────────
function JobIcon({ i, x, y, p }: { i: number; x: number; y: number; p: number }) {
  const c = TXT;
  const icon = (() => {
    switch (i) {
      case 0:
        return (
          <g>
            <path d="M-16 0 Q0 -14 16 0 Q0 14 -16 0 Z" fill="none" stroke={c} strokeWidth={3} />
            <circle r={5} fill={c} />
            <line x1={-16} y1={14} x2={16} y2={-14} stroke={c} strokeWidth={3.5} />
          </g>
        );
      case 1:
        return <path d="M-11 -11 L11 11 M11 -11 L-11 11" stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />;
      case 2:
        return (
          <g>
            <path d="M-15 8 A16 16 0 0 1 15 8" fill="none" stroke={c} strokeWidth={3.5} />
            <line x1={0} y1={8} x2={11} y2={-5} stroke={TROUBLE} strokeWidth={3.5} strokeLinecap="round" />
          </g>
        );
      case 3:
        return <Padlock x={0} y={2} s={30} color={CLOCK} />;
      case 4:
        return (
          <g>
            <line x1={-16} x2={16} y1={10} y2={10} stroke={c} strokeWidth={3} />
            <FileIcon x={0} y={-3} s={22} color={c} />
          </g>
        );
      case 5:
        return <path d="M-16 -8 L-6 0 L-16 8 M16 -8 L6 0 L16 8" fill="none" stroke={c} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />;
      default:
        return (
          <g>
            <rect x={-15} y={-12} width={30} height={24} rx={3} fill="none" stroke={c} strokeWidth={3} />
            <path d="M-11 8 L-3 -2 L3 4 L7 0 L12 8 Z" fill={c} />
          </g>
        );
    }
  })();
  return (
    <g transform={`translate(${x},${y}) scale(${lerp(0.4, 1, p)})`} opacity={clamp(p * 2)}>
      <circle r={32} fill="#1b2633" stroke={RIM} strokeOpacity={0.5} strokeWidth={2} />
      {icon}
    </g>
  );
}
const BADGE_POS: P[] = [
  [530, 150],
  [530, 250],
  [530, 350],
  [530, 450],
  [810, 150],
  [810, 250],
  [810, 350],
];

// ───────────────────────── globe at the end ─────────────────────────
const NY: P = [-74, 40.7];
const LDN: P = [-0.1, 51.5];

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clk);
  const L = s.get(scene.letter);
  const D = s.get(scene.door);
  const doorRise = s.get(scene.doorRise);
  const hole = s.get(scene.hole);
  const trade = s.get(scene.trade);
  const rpName = s.get(scene.rpName);
  const hats = s.get(scene.hats);
  const twin = s.get(scene.twin);
  const away = s.get(scene.away);
  const unfold = s.get(scene.unfold);
  const decide = s.get(scene.decide);
  const zip = s.get(scene.zip);
  const fwd = s.get(scene.fwd);
  const srv = s.get(scene.srv);
  const rpSrv = s.get(scene.rpSrv);
  const hideSrv = s.get(scene.hideSrv);

  // the door's name, which changes with the line
  const swap7 = span(t, T.seven - 0.25, T.seven + 0.25);
  const nameText: [string, string] =
    hats > 0.5 ? ['Reverse proxy', 'Load balancer'] : rpName > 0.5 ? ['Reverse', 'proxy'] : swap7 < 0.5 ? ['Layer 4', 'balancer'] : ['Layer 7', 'balancer'];
  const nameOp = Math.min(Math.abs(1 - 2 * swap7), Math.abs(1 - 2 * rpName), Math.abs(1 - 2 * hats)) * (1 - span(away, 0, 0.4));
  const holeRect: [number, number, number, number] = [WINDOW[0], WINDOW[1] + (WINDOW[3] * (1 - hole)) / 2, WINDOW[2], WINDOW[3] * hole];
  const nameSize = hats > 0.5 ? 30 : undefined;

  // the window in the door only makes sense where the door is at its big spot
  const atBig = D.x === DOOR_BIG.x && D.w === DOOR_BIG.w;

  // envelopes on routes
  const behind: JSX.Element[] = [];
  const front: JSX.Element[] = [];
  const laneY = D.y + D.h * 0.62;
  TRIPS.forEach((tr, i) => {
    const u = (t - tr.t0) / tr.dur;
    if (u < 0 || u > 1) return;
    if (tr.kind === 'l4') {
      const x = lerp(-40, SERVER_X, u);
      const y = 372;
      const el = (
        <g key={i}>
          <line x1={x - 90} x2={x - 34} y1={y} y2={y} stroke={REQ} strokeWidth={3} opacity={0.5} strokeLinecap="round" />
          <Envelope x={x} y={y} opacity={u > 0.92 ? (1 - u) / 0.08 : 1} />
        </g>
      );
      behind.push(el);
    } else if (tr.kind === 'fast') {
      const x = lerp(-40, 560, u);
      const y = 380;
      behind.push(
        <g key={i} opacity={trade * (u > 0.85 ? (1 - u) / 0.15 : 1)}>
          <line x1={x - 110} x2={x - 34} y1={y} y2={y} stroke={REQ} strokeWidth={3} opacity={0.55} strokeLinecap="round" />
          <Envelope x={x} y={y} />
        </g>,
      );
    } else if (tr.kind === 'l7') {
      // arrive, stop at the desk and open, then leave by one of the exits
      const stop: P = [D.x - 10, 380];
      const k = Math.floor(tr.t0 / 2.4) % 3;
      const exit: P = [1230, [200, 330, 460][k]];
      let p: P;
      let fl = 0;
      if (u < 0.3) p = [lerp(680, stop[0], u / 0.3), 380];
      else if (u < 0.7) {
        p = stop;
        fl = Math.sin(((u - 0.3) / 0.4) * Math.PI) * 0.8;
      } else p = [lerp(D.x + D.w * 0.5, exit[0], (u - 0.7) / 0.3), lerp(380, exit[1], (u - 0.7) / 0.3)];
      const el = <Envelope key={i} x={p[0]} y={p[1]} flap={fl} opacity={trade * (u > 0.94 ? (1 - u) / 0.06 : 1)} />;
      (u < 0.7 ? front : behind).push(el);
    } else {
      const inX = D.x + 10;
      const srvX = 1010;
      if (u < 0.55) behind.push(<Envelope key={i} x={lerp(-40, inX, u / 0.55)} y={laneY} />);
      else if (rpSrv * (1 - hideSrv) > 0.5) {
        const v = (u - 0.55) / 0.45;
        behind.push(<Envelope key={i} x={lerp(D.x + D.w - 10, srvX, v)} y={lerp(laneY, 250, v)} opacity={v > 0.85 ? (1 - v) / 0.15 : 1} />);
      }
    }
  });

  // the globe at the very end
  const v: View = { cx: 640, cy: lerp(560, 300, away), r: lerp(80, 240, away), lon: -38 + 6 * s.get(scene.spin), lat: 32 };
  const pathOn = s.get(scene.path);
  const globePts = pathOn > 0.01 ? arcPoints(v, NY, LDN, 0.12, 0, pathOn) : [];
  const ny = project(v, NY[0], NY[1]);

  const counter = JOBS.filter((j) => t >= j).length;
  const badges = s.get(scene.badges);
  const letterOp = s.get(scene.letterOp);
  const sheetAt = { x: L.x, y: L.y + (-LH / 2 + 30 - 112) * L.k };
  const sheetK = lerp(L.k, 1.15, unfold);
  const sheetX = lerp(sheetAt.x, 640, unfold);
  const sheetY = lerp(sheetAt.y, 150, unfold);
  const B: Geo = { ...DOOR_PAIR_A, x: lerp(DOOR_PAIR_A.x + 30, 670, twin) };
  const Bfar: Geo = { x: 648, y: 410, w: 80, h: 110 };
  const Bg = geoLerp(B, Bfar, away);

  // where the big letter is drawn: in line 1 it passes behind the door; at the end it sits in front
  const letterBehind = t > T.l1 && t < T.l2;
  const letterEl = (
    <BigLetter
      x={L.x + (t > T.leave ? 0 : 0)}
      y={L.y}
      k={L.k}
      flap={s.get(scene.flap)}
      rise={s.get(scene.rise) * (1 - unfold)}
      addr={s.get(scene.addr)}
      hlSrc={s.get(scene.hlSrc)}
      hlDst={s.get(scene.hlDst)}
      hlPort={s.get(scene.hlPort)}
      toNew={s.get(scene.toNew)}
      opacity={letterOp * clamp((1 - fwd) * 3) * (t < T.l3 ? 1 : 0)}
    />
  );

  return (
    <g>
      {/* the planet, behind everything, at the end */}
      {away > 0.01 && (
        <g opacity={away}>
          <Sphere id={`${ID}-globe`} v={v} />
          <LandDots v={v} />
          {globePts.length > 1 && <path d={ptsPath(globePts)} fill="none" stroke={REQ} strokeWidth={5} strokeLinecap="round" />}
          {pathOn > 0.01 && ny.z > 0 && <circle cx={ny.x} cy={ny.y} r={8} fill={REQ} stroke="#fff" strokeWidth={2} />}
        </g>
      )}

      {/* line 1: the server the letter is forwarded to; line 2: connection 2 ends here */}
      <Server id={`${ID}-srv`} x={lerp(1360, SERVER_X, srv)} y={210} w={84} h={250} fill={0.35} opacity={srv} />

      {/* line 3: two rooms */}
      {s.get(scene.rooms) > 0.01 && (
        <g opacity={s.get(scene.rooms)}>
          {[0, 1].map((r) => {
            const y0 = r === 0 ? 60 : 300;
            const hard = r === 1;
            return (
              <g key={r}>
                <rect x={960} y={y0} width={280} height={200} rx={14} fill="#16202b" stroke={hard ? CLOCK : RIM} strokeOpacity={hard ? 0.9 : 0.4} strokeWidth={hard ? 8 : 2} />
                {[0, 1, 2].map((k) => (
                  <Server key={k} id={`${ID}-room${r}-${k}`} x={1030 + k * 70} y={y0 + 74} w={46} h={106} fill={0.3 + 0.1 * k} />
                ))}
                <Label x={hard ? 1084 : 1100} y={y0 + 36} size={26} weight={700} color={hard ? CLOCK : TXT}>
                  {hard ? 'Hardened servers' : 'Video servers'}
                </Label>
                {hard && (
                  <path d="M0 -16 l16 6 v14 q0 14 -16 22 q-16 -8 -16 -22 v-14 Z" fill={CLOCK} transform={`translate(1212,${y0 + 32})`} />
                )}
              </g>
            );
          })}
        </g>
      )}

      {behind}
      {letterBehind && letterEl}

      {/* line 4: the narrow layer 4 gate on the left */}
      {s.get(scene.l4Rise) > 0.01 && (
        <Door id={`${ID}-l4`} x={L4_SMALL.x} y={L4_SMALL.y} w={L4_SMALL.w} h={L4_SMALL.h} rise={s.get(scene.l4Rise)} dialOn={0} nameText={['Layer 4', '']} nameSize={32} sheen={t * 0.08 + 0.3} />
      )}

      {/* the twin, at the end */}
      {twin > 0.01 && <Door id={`${ID}-twin`} x={Bg.x} y={Bg.y} w={Bg.w} h={Bg.h} opacity={clamp(twin * 2)} nameText={['Reverse proxy', 'Load balancer']} nameSize={26} name={1 - span(away, 0, 0.4)} dialOn={1 - away} dial={-90} sheen={t * 0.07 + 0.5} />}

      {/* the door */}
      <Door
        id={`${ID}-door`}
        x={D.x}
        y={D.y}
        w={D.w}
        h={D.h}
        rise={doorRise}
        name={nameOp}
        nameText={nameText}
        nameSize={twin > 0.01 ? 26 : nameSize}
        dialOn={s.get(scene.dialOn) * (1 - away)}
        dial={-90 + 8 * Math.sin(t * 0.6)}
        hole={atBig && hole > 0.01 ? holeRect : undefined}
        alarm={s.get(scene.alarm)}
        crack={s.get(scene.crack)}
        sheen={t * 0.07}
      />
      {s.get(scene.calm) > 0.01 && (
        <path d={`M${D.x - 12} ${D.y + D.h} L${D.x - 12} ${D.y + D.w / 2} A${D.w / 2 + 12} ${D.w / 2 + 12} 0 0 1 ${D.x + D.w + 12} ${D.y + D.w / 2} L${D.x + D.w + 12} ${D.y + D.h}`} fill="none" stroke={RIGHT} strokeWidth={4} opacity={s.get(scene.calm) * 0.7} />
      )}

      {/* the reverse proxy's one server, which then hides behind the door */}
      {rpSrv > 0.01 && hideSrv < 0.99 && (
        <Server id={`${ID}-rp`} x={lerp(lerp(1300, 1010, rpSrv), D.x + D.w / 2, hideSrv)} y={190} w={90} h={280} fill={0.4} opacity={rpSrv * (1 - hideSrv)} />
      )}
      <Label x={1010} y={150} size={28} weight={700} opacity={s.get(scene.oneLbl)}>
        One server
      </Label>

      {/* line 1 words */}
      <Label x={640} y={64} size={30} weight={800} color={RIGHT} opacity={s.get(scene.fastLbl)}>
        cheap · fast
      </Label>
      {s.get(scene.fastLbl) > 0.01 && (
        <g opacity={s.get(scene.fastLbl)} stroke={RIGHT} strokeWidth={3} strokeLinecap="round">
          {[0, 1, 2].map((k) => {
            const ph = (t * 1.6 + k / 3) % 1;
            return <line key={k} x1={850 + ph * 300} x2={850 + ph * 300 + 60} y1={330 + k * 30} y2={330 + k * 30} opacity={1 - ph} />;
          })}
        </g>
      )}

      {/* line 2: two connections */}
      {s.get(scene.conn1) > 0.01 && (
        <g>
          <line x1={50} y1={480} x2={lerp(50, D.x - 6, s.get(scene.conn1))} y2={480} stroke={TXT} strokeWidth={4} strokeLinecap="round" />
          {s.get(scene.conn1) > 0.95 && <line x1={D.x - 6} x2={D.x - 6} y1={462} y2={498} stroke={TROUBLE} strokeWidth={6} strokeLinecap="round" />}
          <Label x={240} y={518} size={24} weight={600} opacity={s.get(scene.conn1)}>
            Connection 1 ends
          </Label>
        </g>
      )}
      {s.get(scene.conn2) > 0.01 && (
        <g>
          <line x1={D.x + D.w + 6} y1={480} x2={lerp(D.x + D.w + 6, SERVER_X - 50, s.get(scene.conn2))} y2={480} stroke={TXT} strokeWidth={4} strokeLinecap="round" />
          <circle cx={D.x + D.w + 6} cy={480} r={7} fill={RIGHT} />
          <Label x={1000} y={518} size={24} weight={600} opacity={s.get(scene.conn2)}>
            Connection 2 starts
          </Label>
        </g>
      )}

      {!letterBehind && letterEl}

      {/* the unfolded sheet, in front of the door */}
      {unfold > 0.01 && decide < 0.99 && (
        <g opacity={1 - span(decide, 0.5, 1)}>
          <Sheet x={sheetX} y={lerp(sheetY, 300, span(decide, 0, 0.6))} k={lerp(sheetK, 0.2, span(decide, 0, 0.6))} hlMsg={s.get(scene.hlMsg)} hlHdr={s.get(scene.hlHdr)} hlCk={s.get(scene.hlCk)} />
          {(
            [
              ['Message', s.get(scene.hlMsg), 150 + LINE_Y[0] * 1.15],
              ['Headers', s.get(scene.hlHdr), 150 + ((LINE_Y[1] + LINE_Y[2]) / 2) * 1.15],
              ['Cookies', s.get(scene.hlCk), 150 + LINE_Y[3] * 1.15],
            ] as [string, number, number][]
          ).map(([w, o, y]) => (
            <Label key={w} x={378} y={y} size={28} weight={700} color={CLOCK} anchor="end" opacity={o * (1 - decide)}>
              {w}
            </Label>
          ))}
        </g>
      )}
      {decide > 0.4 && t < T.l3 + 0.5 && (
        <Envelope x={lerp(D.x + D.w, SERVER_X, span(decide, 0.4, 1))} y={lerp(380, 300, span(decide, 0.4, 1))} opacity={1 - span(t, T.l3, T.l3 + 0.4)} />
      )}

      {/* line 3: two letters, two corridors */}
      {(() => {
        const vidOn = s.get(scene.vid);
        const billOn = s.get(scene.bill);
        const rooms = s.get(scene.rooms);
        if (rooms <= 0.01) return null;
        const ex: P = [D.x + D.w - 10, 330];
        const vEnd: P = [985, 160];
        const bEnd: P = [985, 400];
        const vc: P = [800, 120];
        const bc: P = [800, 470];
        const same = s.get(scene.sameDoor);
        const els: JSX.Element[] = [];
        els.push(
          <path key="vr" d={`M${ex[0]} ${ex[1]} Q${vc[0]} ${vc[1]} ${vEnd[0]} ${vEnd[1]}`} fill="none" stroke={REQ} strokeWidth={3 + 3 * same} strokeDasharray="10 8" opacity={rooms * clamp(vidOn * 3) * 0.8} />,
          <path key="br" d={`M${ex[0]} ${ex[1]} Q${bc[0]} ${bc[1]} ${bEnd[0]} ${bEnd[1]}`} fill="none" stroke={REQ} strokeWidth={3 + 3 * same} strokeDasharray="10 8" opacity={rooms * clamp(billOn * 3) * 0.8} />,
        );
        // the video letter: starts as the opened sheet's first line, leaves the door
        if (vidOn > 0.01) {
          const p = quad(ex, vc, vEnd, vidOn);
          els.push(<Envelope key="ve" x={p[0]} y={p[1]} w={70} opacity={rooms} />);
          els.push(
            <Label key="vl" x={lerp(p[0], 940, span(vidOn, 0.8, 1))} y={lerp(p[1] - 44, 120, span(vidOn, 0.8, 1))} size={26} mono weight={700} anchor={vidOn > 0.9 ? 'end' : 'middle'} opacity={rooms}>
              /video/intro
            </Label>,
          );
        }
        if (billOn > 0.01) {
          const inU = span(billOn, 0, 0.4);
          const outU = span(billOn, 0.4, 1);
          const p: P = billOn < 0.4 ? [lerp(-40, D.x + 30, inU), 330] : quad(ex, bc, bEnd, outU);
          const el = (
            <g key="be">
              <Envelope x={p[0]} y={p[1]} w={70} opacity={rooms} />
              <Label x={billOn > 0.9 ? 940 : p[0]} y={billOn > 0.9 ? 470 : p[1] + 48} size={26} mono weight={700} anchor={billOn > 0.9 ? 'end' : 'middle'} opacity={rooms}>
                /billing/pay
              </Label>
            </g>
          );
          els.push(el);
        }
        return <g>{els}</g>;
      })()}
      <Label x={D.x + D.w / 2} y={64} size={30} weight={800} opacity={s.get(scene.sameDoor)}>
        Same front door
      </Label>

      {/* line 4 words and the coin and the fan */}
      <Label x={L4_SMALL.x + L4_SMALL.w / 2} y={96} size={30} weight={800} color={RIGHT} opacity={s.get(scene.cheapLbl)}>
        cheaper · faster
      </Label>
      <Label x={DOOR_L7_TRADE.x + DOOR_L7_TRADE.w / 2} y={96} size={30} weight={800} color={CLOCK} opacity={s.get(scene.costLbl)}>
        {s.get(scene.flexLbl) > 0.5 ? 'costs more · flexible' : 'costs more'}
      </Label>
      {s.get(scene.coin) > 0.01 && (
        <g transform={`translate(${DOOR_L7_TRADE.x + 40},${DOOR_L7_TRADE.y + 40}) scale(${s.get(scene.coin)})`}>
          <circle r={28} fill={CLOCK} stroke="#8a5a00" strokeWidth={3} />
          <circle r={19} fill="none" stroke="#8a5a00" strokeWidth={2} />
        </g>
      )}
      {s.get(scene.fan) > 0.01 && (
        <g stroke={CLOCK} strokeWidth={3} strokeLinecap="round" opacity={0.8}>
          {[200, 330, 460].map((y) => (
            <line key={y} x1={DOOR_L7_TRADE.x + DOOR_L7_TRADE.w} y1={380} x2={lerp(DOOR_L7_TRADE.x + DOOR_L7_TRADE.w, 1230, s.get(scene.fan))} y2={lerp(380, y, s.get(scene.fan))} />
          ))}
        </g>
      )}
      {front}

      {/* line 6: badges and the counter */}
      {badges > 0.01 && (
        <g opacity={badges}>
          {JOBS.map((j, i) => {
            const p = clamp((t - j) / 0.4);
            if (p <= 0) return null;
            const [bx, by] = BADGE_POS[i];
            return (
              <g key={i}>
                <JobIcon i={i} x={bx} y={by} p={p} />
                <Label x={bx + 48} y={by + 2} size={28} weight={700} anchor="start" opacity={clamp(p * 2)}>
                  {JOB_NAMES[i]}
                </Label>
              </g>
            );
          })}
        </g>
      )}
      {s.get(scene.counterOn) > 0.01 && (
        <g opacity={s.get(scene.counterOn)}>
          <Label x={1140} y={290} size={130} weight={800} color={t >= T.seven7 ? RIGHT : TXT}>
            {counter}
          </Label>
          <Label x={1140} y={380} size={30} weight={700} color={MUTE}>
            jobs
          </Label>
        </g>
      )}

      {/* line 7: two products, both roles */}
      <Label x={DOOR_SOLO.x - 150} y={300} size={44} weight={800} mono opacity={s.get(scene.nginx)}>
        nginx
      </Label>
      <Label x={DOOR_SOLO.x + DOOR_SOLO.w + 170} y={300} size={44} weight={800} mono opacity={s.get(scene.hap)}>
        HAProxy
      </Label>
      {hats > 0.01 && (
        <g stroke={MUTE} strokeWidth={3} opacity={hats * Math.max(s.get(scene.nginx), s.get(scene.hap))} strokeDasharray="6 6">
          <line x1={DOOR_SOLO.x - 70} y1={300} x2={DOOR_SOLO.x - 8} y2={DOOR_SOLO.y + DOOR_SOLO.h - 100} />
          <line x1={DOOR_SOLO.x + DOOR_SOLO.w + 80} y1={300} x2={DOOR_SOLO.x + DOOR_SOLO.w + 8} y2={DOOR_SOLO.y + DOOR_SOLO.h - 100} />
        </g>
      )}

      {/* line 8 words */}
      <Label x={DOOR_SOLO.x + DOOR_SOLO.w / 2} y={72} size={32} weight={800} color={TROUBLE} opacity={s.get(scene.spof)}>
        Single point of failure
      </Label>
      <Label x={640} y={72} size={32} weight={800} color={RIGHT} opacity={s.get(scene.dblLbl)}>
        Double them
      </Label>

      {/* line 0 and line 1 notes beside the letter */}
      <Label x={L.x} y={L.y + (LH / 2) * L.k + 46} size={22} weight={500} color={MUTE} opacity={s.get(scene.madeUp) * (t < T.reads ? 1 : 0) * (1 - s.get(scene.insideLbl))}>
        made-up addresses
      </Label>
      <Label x={890} y={140} size={30} weight={700} anchor="start" opacity={s.get(scene.insideLbl)}>
        Inside: the message
      </Label>
      <Label x={SERVER_X + 42} y={176} size={26} weight={700} mono anchor="end" color={RIGHT} opacity={s.get(scene.unchanged) * span(fwd, 0.6, 1)}>
        To 10.0.0.2 : 443
      </Label>
      <Label x={1040} y={500} size={22} weight={500} color={MUTE} opacity={s.get(scene.unchanged)}>
        some setups leave it unchanged
      </Label>
      <Label x={640} y={62} size={22} weight={500} color={MUTE} opacity={s.get(scene.madeUp) * (t > T.reads && t < T.done + 0.6 ? 1 : 0)}>
        made-up addresses
      </Label>

      {/* the final small sealed letter in front of the pair */}
      {away > 0.01 && <Envelope x={lerp(640, 495, away)} y={lerp(380, 478, away) + 4 * Math.sin(t * 2)} w={74} opacity={away} rot={-3} />}
      {zip > 0 && zip < 1 && (
        <g stroke={REQ} strokeWidth={4} strokeLinecap="round" opacity={Math.sin(zip * Math.PI)}>
          {[0, 1, 2].map((k) => (
            <line key={k} x1={L.x - 300 - k * 40} x2={L.x - 220 - k * 40} y1={260 + k * 40} y2={260 + k * 40} />
          ))}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

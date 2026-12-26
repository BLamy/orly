// The Budget App, chapter 1: one long glass pipe from a phone to a bank vault. A key ring rides it to the accounts
// table and becomes a fingerprint; a blue queue opens under it; the bank drains into two stores; the two ends are
// weighed, 2,000 writes against 200 reads; and the fingerprint fails at the bank door until the bank grants a pass.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BLUE,
  BLUE_HI,
  Bell,
  Defs,
  DIM,
  Fingerprint,
  GOLD,
  GOLD_HI,
  GOOD,
  GREY,
  Glow,
  INK,
  JobCard,
  Key,
  KeyRing,
  Label,
  MONO,
  Phone,
  RED,
  TagMark,
  Vault,
  clamp,
  fmt,
  hash,
  lerp,
  smooth,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'sds-mint-1';

// ---------------------------------------------------------------------------------------------------------------
// World geometry (stage units at camera zoom 1).
// ---------------------------------------------------------------------------------------------------------------
const PY = 260; // pipe centre line
const PR = 32; // pipe half thickness
const PX0 = 228; // pipe mouth, at the phone
const VX = 2110; // bank vault centre
const VR = 120;
const PX1 = VX - VR * 1.12; // pipe end, at the vault rim
const PHONE = { x: 140, y: PY, w: 150, h: 260 };
const J = { client: 360, web: 640, svc: 920 } as const;
const TABLE = { x0: 760, x1: 1080, hy: 70, ry: 114, rh: 52, cell: 900 };
const CELL_C = { x: (TABLE.cell + TABLE.x1) / 2, y: TABLE.ry + TABLE.rh / 2 };
const LANE = { x0: J.svc, x1: 1840, y: 445, h: 70 };
const SLOT = (k: number) => 1780 - k * 112;
const WORKER = { x: 1905, y: LANE.y };
const DRUM = { x: 2060, y: 570, w: 130, h: 110 };
const TTAB = { x: 2300, y: 570, w: 210, h: 110 };
const METER = { x: 690, y: PY, r: 170 };
const SRC = { refresh: 1075, daily: 1480, y: 362 };

// Camera shots
const SHOT = {
  open: { x: 640, y: 266, k: 1 },
  link: { x: 660, y: 228, k: 1.05 },
  row: { x: 940, y: 168, k: 2.2 },
  far: { x: 1480, y: 320, k: 0.75 },
  queue: { x: 1320, y: 340, k: 1 },
  drain: { x: 2000, y: 405, k: 0.85 },
  wide: { x: 1210, y: 120, k: 0.5 },
  door: { x: 1760, y: 300, k: 0.8 },
  end: { x: 1560, y: 368, k: 0.7 },
};
const TOK = { x: 1930, y: 64 }; // where the bank issues the token
const HAND = { x: 1800, y: 352 }; // the token in the worker's keeping
const USER = { x: 1520, y: 140 }; // the user's own phone, outside the app

// Ten million users, as a band of dots across the top of the wide shot (screen space).
const CLOUD = (() => {
  const rand = mulberry32(71);
  return Array.from({ length: 640 }, () => {
    const u = rand();
    const v = rand();
    const x = 90 + u * 1100;
    const y = 62 + v * 104 + Math.sin(u * 9) * 7;
    const d = Math.hypot((x - 640) / 550, (y - 114) / 60);
    return { x, y, d, r: 1.6 + rand() * 1.6, o: 0.35 + rand() * 0.5 };
  });
})();

// ---------------------------------------------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', SHOT.open, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const pipe = tl.channel('pipe', 0.12);
  tl.tween(pipe, 1, { at: 0, dur: 1.1, ease: ease.draw });
  const keys = tl.channel('keys', 0);
  tl.tween(keys, 1, { at: voice.on(0, 'hands') - 0.05, dur: 1.0, ease: ease.move });
  const keysLab = tl.channel('keysLab', 0);
  tl.tween(keysLab, 1, { at: voice.on(0, 'bank'), dur: 0.5, ease: ease.enter });
  tl.tween(keysLab, 0, { at: voice.end(0) + 0.15, dur: 0.5, ease: ease.enter });
  const meter = tl.channel('meter', 0);
  tl.tween(meter, 1, { at: voice.on(0, 'watch') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(meter, 0, { at: voice.end(0) + 0.15, dur: 0.7, ease: ease.enter });
  const level = tl.channel('level', 0);
  tl.tween(level, 0.82, { at: voice.on(0, 'watch'), dur: 1.6, ease: ease.move });
  tl.tween(level, 0.07, { at: voice.on(0, 'before'), dur: 1.1, ease: ease.move });
  const bell = tl.channel('bell', 0);
  tl.tween(bell, 1, { at: voice.on(0, 'speak') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(bell, 0, { at: voice.end(0) + 0.15, dur: 0.6, ease: ease.enter });

  // line 1
  const jc = tl.channel('jc', 0);
  const jw = tl.channel('jw', 0);
  const js = tl.channel('js', 0);
  tl.tween(cam, SHOT.link, { at: voice.at(1), dur: 1.4, ease: ease.move });
  tl.tween(jc, 1, { at: voice.on(1, 'client') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(jw, 1, { at: voice.on(1, 'web server') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(js, 1, { at: voice.on(1, 'accounts service') - 0.05, dur: 0.5, ease: ease.pop });
  const pkt = tl.channel('pkt', PX0 + 70);
  tl.tween(pkt, J.web, { at: voice.on(1, 'posts'), dur: voice.on(1, 'web server') + 0.3 - voice.on(1, 'posts'), ease: ease.move });
  tl.tween(pkt, J.svc, { at: voice.on(1, 'server') + 0.1, dur: 1.1, ease: ease.move });
  const row = tl.channel('row', 0);
  tl.tween(row, 1, { at: voice.on(1, 'writes') - 0.05, dur: 0.7, ease: ease.move });
  const thead = tl.channel('thead', 0);
  tl.tween(thead, 1, { at: voice.on(1, 'accounts table') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(thead, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(thead, 1, { at: voice.at(7), dur: 0.5, ease: ease.enter });

  // line 2
  tl.tween(cam, SHOT.row, { at: voice.at(2) - 0.2, dur: 1.3, ease: ease.move });
  const colName = tl.channel('colName', 0);
  tl.tween(colName, 1, { at: voice.on(2, 'stores'), dur: 0.5, ease: ease.enter });
  const keyOut = tl.channel('keyOut', 0);
  tl.tween(keyOut, 1, { at: voice.on(2, 'not the password') - 0.05, dur: 0.9, ease: ease.move });
  const fp = tl.channel('fp', 0);
  tl.tween(fp, 1, { at: voice.on(2, 'hash') - 0.05, dur: 1.0, ease: ease.draw });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(2, 'never') - 0.05, dur: 0.6, ease: ease.pop });
  const rowLabs = tl.channel('rowLabs', 1);
  tl.tween(rowLabs, 0, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.enter });

  // line 3
  tl.tween(cam, SHOT.far, { at: voice.at(3), dur: 1.5, ease: ease.move });
  const vault = tl.channel('vault', 0);
  tl.tween(vault, 1, { at: voice.at(3) + 0.3, dur: 0.7, ease: ease.enter });
  const slow = tl.channel('slow', 0);
  tl.tween(slow, 1, { at: voice.on(3, 'pulling') - 0.05, dur: 5.5, ease: ease.linear });
  const slowO = tl.channel('slowO', 0);
  tl.tween(slowO, 1, { at: voice.on(3, 'pulling') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(slowO, 0, { at: voice.after(3, 'queue') + 0.1, dur: 0.6, ease: ease.enter });
  const slowLab = tl.channel('slowLab', 0);
  tl.tween(slowLab, 1, { at: voice.on(3, 'keeps') - 0.05, dur: 0.5, ease: ease.enter });
  const req = tl.channel('req', 0);
  tl.tween(req, 1, { at: voice.on(3, 'web request') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(req, 2, { at: voice.on(3, 'returns') - 0.05, dur: 0.6, ease: ease.move });
  const lane = tl.channel('lane', 0);
  tl.tween(lane, 1, { at: voice.on(3, 'drops') - 0.05, dur: 0.8, ease: ease.draw });
  const job0 = tl.channel('job0', 0); // 0 at svc, 1 in lane, 2 at slot 0
  tl.tween(job0, 1, { at: voice.on(3, 'drops') - 0.05, dur: 0.55, ease: ease.move });
  tl.tween(job0, 2, { at: voice.on(3, 'queue'), dur: 1.3, ease: ease.move });
  const qLab = tl.channel('qLab', 0);
  tl.tween(qLab, 1, { at: voice.on(3, 'queue') - 0.05, dur: 0.5, ease: ease.enter });

  // line 4
  tl.tween(cam, SHOT.queue, { at: voice.at(4) - 0.3, dur: 1.3, ease: ease.move });
  const j1 = tl.channel('j1', 0);
  tl.tween(j1, 1, { at: voice.on(4, 'first linked') - 0.05, dur: 0.55, ease: ease.move });
  tl.tween(j1, 2, { at: voice.on(4, 'first linked') + 0.6, dur: 1.1, ease: ease.move });
  const refresh = tl.channel('refresh', 0);
  tl.tween(refresh, 1, { at: voice.on(4, 'refreshes') - 0.05, dur: 0.5, ease: ease.pop });
  const tap = tl.channel('tap', 0);
  tl.tween(tap, 1, { at: voice.on(4, 'refreshes') + 0.25, dur: 0.35, ease: ease.move });
  const j2 = tl.channel('j2', 0);
  tl.tween(j2, 1, { at: voice.on(4, 'by hand') - 0.1, dur: 0.55, ease: ease.move });
  tl.tween(j2, 2, { at: voice.on(4, 'by hand') + 0.5, dur: 1.0, ease: ease.move });
  const cal = tl.channel('cal', 0);
  tl.tween(cal, 1, { at: voice.on(4, 'every day') - 0.05, dur: 0.5, ease: ease.pop });
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: voice.on(4, 'every day') + 0.3, dur: 0.6, ease: ease.move });
  const active = tl.channel('active', 0);
  tl.tween(active, 1, { at: voice.on(4, 'only'), dur: 0.5, ease: ease.enter });
  const j3 = tl.channel('j3', 0); // the active user's card
  tl.tween(j3, 1, { at: voice.on(4, 'users') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(j3, 2, { at: voice.on(4, 'past'), dur: 0.9, ease: ease.move });
  const j4 = tl.channel('j4', 0); // the inactive user's card, which crumbles
  tl.tween(j4, 1, { at: voice.on(4, 'users') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(j4, 2, { at: voice.on(4, 'active') + 0.1, dur: 1.1, ease: ease.linear });
  const srcO = tl.channel('srcO', 1);
  tl.tween(srcO, 0, { at: voice.end(4) + 0.15, dur: 0.6, ease: ease.enter });

  // line 5
  tl.tween(cam, SHOT.drain, { at: voice.at(5) - 0.2, dur: 1.5, ease: ease.move });
  const worker = tl.channel('worker', 0);
  tl.tween(worker, 1, { at: voice.on(5, 'transaction') - 0.05, dur: 0.6, ease: ease.pop });
  const pull = tl.channel('pull', 0);
  tl.tween(pull, 1, { at: voice.on(5, 'pulls') - 0.05, dur: 0.9, ease: ease.move });
  const pour = tl.channel('pour', 0);
  tl.tween(pour, 1, { at: voice.on(5, 'drains') - 0.05, dur: 0.6, ease: ease.enter });
  const drum = tl.channel('drum', 0);
  tl.tween(drum, 1, { at: voice.on(5, 'raw') - 0.05, dur: 0.6, ease: ease.pop });
  const ttab = tl.channel('ttab', 0);
  tl.tween(ttab, 1, { at: voice.on(5, 'rows') - 0.05, dur: 0.6, ease: ease.pop });
  const wLab = tl.channel('wLab', 1);
  tl.tween(wLab, 0, { at: voice.end(5) + 0.1, dur: 0.5, ease: ease.enter });

  // line 6
  tl.tween(cam, SHOT.wide, { at: voice.at(6) - 0.2, dur: 1.7, ease: ease.move });
  const cloud = tl.channel('cloud', 0);
  tl.tween(cloud, 1, { at: voice.on(6, 'Ten') - 0.1, dur: 1.2, ease: ease.enter });
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(6, 'five') - 0.05, dur: 1.3, ease: ease.enter });
  const writes = tl.channel('writes', 0);
  tl.tween(writes, 1, { at: voice.on(6, 'two thousand') - 0.05, dur: 0.8, ease: ease.enter });
  const reads = tl.channel('reads', 0);
  tl.tween(reads, 1, { at: voice.on(6, 'two hundred') - 0.05, dur: 0.8, ease: ease.enter });
  const drip = tl.channel('drip', 0);
  tl.tween(drip, 1, { at: voice.on(6, 'People') - 0.05, dur: 0.6, ease: ease.enter });
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, { at: voice.on(6, 'People') - 0.05, dur: 1.4, ease: ease.linear });
  const lonely = tl.channel('lonely', 0);
  tl.tween(lonely, 1, { at: voice.on(6, 'check') - 0.1, dur: 0.3, ease: ease.enter });
  const math = tl.channel('math', 1);
  tl.tween(math, 0, { at: voice.end(6) + 0.2, dur: 0.6, ease: ease.enter });

  // line 7
  tl.tween(cam, SHOT.door, { at: voice.at(7) - 0.3, dur: 1.4, ease: ease.move });
  const print = tl.channel('print', 0); // the fingerprint in the worker's hand
  tl.tween(print, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  const oneWay = tl.channel('oneWay', 0);
  tl.tween(oneWay, 1, { at: voice.on(7, 'hash') - 0.05, dur: 0.7, ease: ease.draw });
  const noBack = tl.channel('noBack', 0);
  tl.tween(noBack, 1, { at: voice.on(7, 'back') - 0.1, dur: 0.7, ease: ease.draw });
  const arrowsO = tl.channel('arrowsO', 1);
  tl.tween(arrowsO, 0, { at: voice.after(7, 'log') + 0.5, dur: 0.5, ease: ease.enter });
  const press = tl.channel('press', 0);
  tl.tween(press, 1, { at: voice.on(7, "can't#2") - 0.05, dur: 0.5, ease: ease.move });
  const shake = tl.channel('shake', 0);
  tl.tween(shake, 1, { at: voice.on(7, 'log'), dur: 1.0, ease: ease.linear });
  tl.tween(press, 2, { at: voice.on(7, 'standard') - 0.1, dur: 0.6, ease: ease.enter });
  const token = tl.channel('token', 0); // the blank pass appears at the bank
  tl.tween(token, 1, { at: voice.on(7, 'token') - 0.05, dur: 0.6, ease: ease.pop });
  const user = tl.channel('user', 0); // the user's phone appears
  tl.tween(user, 1, { at: voice.on(7, 'user') - 0.1, dur: 0.5, ease: ease.enter });
  const signIn = tl.channel('signIn', 0); // the key flies from the phone to the bank door
  tl.tween(signIn, 1, { at: voice.on(7, 'signs') - 0.05, dur: voice.after(7, 'bank') - voice.on(7, 'signs') + 0.1, ease: ease.move });
  tl.tween(user, 0, { at: voice.on(7, 'hands') - 0.1, dur: 0.6, ease: ease.enter });
  const stamp = tl.channel('stamp', 0); // the bank stamps the pass
  tl.tween(stamp, 1, { at: voice.on(7, 'bank#2') - 0.05, dur: 0.4, ease: ease.pop });
  const pass = tl.channel('pass', 0); // the stamped pass slides to the worker
  tl.tween(pass, 1, { at: voice.on(7, 'hands') - 0.05, dur: 1.0, ease: ease.move });
  const limited = tl.channel('limited', 0);
  tl.tween(limited, 1, { at: voice.on(7, 'limited') - 0.05, dur: 0.5, ease: ease.enter });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(7, 'access') - 0.2, dur: 1.0, ease: ease.move });
  const endLabs = tl.channel('endLabs', 1);
  const jLab = tl.channel('jLab', 1);
  tl.tween(jLab, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.enter });
  const svcLab = tl.channel('svcLab', 1);
  tl.set(svcLab, 0, voice.at(2) + 1.5);
  tl.tween(svcLab, 1, { at: voice.on(3, 'accounts service') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cam, SHOT.end, { at: voice.on(7, 'bank#2') - 0.1, dur: 1.6, ease: ease.move });

  return {
    tl, cam, life, pipe, keys, keysLab, meter, level, bell, jc, jw, js, pkt, row, thead, colName, keyOut, fp, lock, rowLabs,
    vault, slow, slowO, slowLab, req, lane, job0, qLab, j1, refresh, tap, j2, cal, flip, active, j3, j4, srcO, worker, pull,
    pour, drum, ttab, wLab, cloud, count, writes, reads, bars, drip, lonely, math, print, oneWay, noBack, arrowsO, press, shake,
    token, user, signIn, stamp, pass, limited, open, endLabs, jLab, svcLab,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------------------------------------------
function PipeBody({ x1, life }: { x1: number; life: number }) {
  const len = x1 - PX0;
  if (len <= 0) return null;
  const marks: ReactElement[] = [];
  // the slow flow inside the glass: faint chevrons that never stop
  for (let i = 0; i < 40; i++) {
    const x = PX0 + 20 + ((i * 70 + life * 38) % 2800);
    if (x > x1 - 14) continue;
    marks.push(<path key={i} d={`M${x - 7},${PY - 9} L${x + 3},${PY} L${x - 7},${PY + 9}`} stroke="#9fb4d3" strokeWidth={2.5} fill="none" opacity={0.16} strokeLinecap="round" />);
  }
  return (
    <g>
      <rect x={PX0} y={PY - PR - 6} width={len} height={PR * 2 + 12} rx={PR + 6} fill="#000" opacity={0.35} />
      <rect x={PX0} y={PY - PR} width={len} height={PR * 2} rx={PR} fill={`url(#${ID}-pipe)`} stroke="#6f7f96" strokeWidth={2.5} />
      <rect x={PX0 + 10} y={PY - PR + 7} width={Math.max(0, len - 20)} height={5} rx={2.5} fill="#fff" opacity={0.13} />
      {marks}
    </g>
  );
}

function Collar({ x, p, name, z, lab = 1 }: { x: number; p: number; name: string; z: number; lab?: number }) {
  if (p <= 0.001) return null;
  return (
    <g>
      <g transform={`translate(${x} ${PY}) scale(1 ${p})`}>
        <rect x={-15} y={-PR - 14} width={30} height={PR * 2 + 28} rx={7} fill={`url(#${ID}-steel)`} stroke="#c9d1dc" strokeWidth={1.5} />
        <rect x={-15} y={-PR - 14} width={30} height={6} rx={3} fill="#fff" opacity={0.35} />
      </g>
      <Label x={x} y={PY + PR + 40 * Math.min(1, z * 1.1)} size={28 * z} opacity={clamp(p) * lab}>
        {name}
      </Label>
    </g>
  );
}

function Lock({ x, y, s, p }: { x: number; y: number; s: number; p: number }) {
  if (p <= 0.001) return null;
  const drop = (1 - clamp(p)) * -10;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp(p * 2)}>
      <path d={`M-9,${-2 + drop} V${-10 + drop} A9,9 0 0 1 9,${-10 + drop} V${-2 + drop}`} fill="none" stroke="#d6dce5" strokeWidth={4} strokeLinecap="round" />
      <rect x={-14} y={-3} width={28} height={22} rx={4} fill="#9aa4b3" stroke="#e3e8ef" strokeWidth={1.5} />
      <circle cx={0} cy={7} r={3} fill="#2b313a" />
    </g>
  );
}

function Clock({ x, y, r, a, opacity }: { x: number; y: number; r: number; a: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={r} fill="#141820" stroke={DIM} strokeWidth={3} />
      {Array.from({ length: 12 }, (_, i) => {
        const t = (i / 12) * Math.PI * 2;
        return <line key={i} x1={Math.cos(t) * r * 0.78} y1={Math.sin(t) * r * 0.78} x2={Math.cos(t) * r * 0.9} y2={Math.sin(t) * r * 0.9} stroke={DIM} strokeWidth={2} />;
      })}
      <line x1={0} y1={0} x2={Math.cos(a / 12 - Math.PI / 2) * r * 0.5} y2={Math.sin(a / 12 - Math.PI / 2) * r * 0.5} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <line x1={0} y1={0} x2={Math.cos(a - Math.PI / 2) * r * 0.75} y2={Math.sin(a - Math.PI / 2) * r * 0.75} stroke={GOLD_HI} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** A small card that holds the fingerprint, as the worker carries it. */
function PrintChip({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <rect x={-30} y={-36} width={60} height={72} rx={9} fill="#1c222c" stroke="#aab3c0" strokeWidth={2.5} />
      <Fingerprint x={0} y={0} r={30} width={2.6} />
    </g>
  );
}

/** The token: a blank grey pass until the bank stamps it, then green with a tick. */
function Pass({ x, y, s = 1, opacity = 1, stamp = 1 }: { x: number; y: number; s?: number; opacity?: number; stamp?: number }) {
  if (opacity <= 0.001) return null;
  const st = clamp(stamp);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <circle r={80} fill={`url(#${ID}-glowGood)`} opacity={st} />
      <rect x={-58} y={-38} width={116} height={76} rx={10} fill="#1a1f27" stroke={DIM} strokeWidth={3.5} strokeDasharray="8 6" />
      <g opacity={st}>
        <rect x={-58} y={-38} width={116} height={76} rx={10} fill="#0f2a21" stroke={GOOD} strokeWidth={3.5} />
        <g transform={`translate(-26 0) scale(${lerp(1.6, 1, st)})`}>
          <circle r={18} fill="none" stroke={GOOD} strokeWidth={3} />
          <path d="M-8,0 l6,7 l12,-14" stroke={GOOD} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
      <rect x={2} y={-14} width={42} height={6} rx={3} fill={st > 0.5 ? GOOD : DIM} opacity={0.8} />
      <rect x={2} y={0} width={32} height={6} rx={3} fill={st > 0.5 ? GOOD : DIM} opacity={0.5} />
      <rect x={2} y={14} width={38} height={6} rx={3} fill={st > 0.5 ? GOOD : DIM} opacity={0.5} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const z = 1 / cam.k;
  const life = s.get(scene.life);
  const toScreen = (x: number, y: number): [number, number] => [(x - cam.x) * cam.k + 640, (y - cam.y) * cam.k + 360];

  const pipe = s.get(scene.pipe);
  const keys = s.get(scene.keys);
  const keysLab = s.get(scene.keysLab);
  const meter = s.get(scene.meter);
  const level = s.get(scene.level);
  const bell = s.get(scene.bell);
  const jc = s.get(scene.jc);
  const jw = s.get(scene.jw);
  const js = s.get(scene.js);
  const pkt = s.get(scene.pkt);
  const row = s.get(scene.row);
  const thead = s.get(scene.thead);
  const colName = s.get(scene.colName);
  const keyOut = s.get(scene.keyOut);
  const fp = s.get(scene.fp);
  const lock = s.get(scene.lock);
  const rowLabs = s.get(scene.rowLabs);
  const vault = s.get(scene.vault);
  const slow = s.get(scene.slow);
  const slowO = s.get(scene.slowO);
  const slowLab = s.get(scene.slowLab);
  const req = s.get(scene.req);
  const lane = s.get(scene.lane);
  const job0 = s.get(scene.job0);
  const qLab = s.get(scene.qLab);
  const j1 = s.get(scene.j1);
  const refresh = s.get(scene.refresh);
  const tap = s.get(scene.tap);
  const j2 = s.get(scene.j2);
  const cal = s.get(scene.cal);
  const flip = s.get(scene.flip);
  const active = s.get(scene.active);
  const j3 = s.get(scene.j3);
  const j4 = s.get(scene.j4);
  const srcO = s.get(scene.srcO);
  const worker = s.get(scene.worker);
  const pull = s.get(scene.pull);
  const pour = s.get(scene.pour);
  const drum = s.get(scene.drum);
  const ttab = s.get(scene.ttab);
  const wLab = s.get(scene.wLab);
  const cloud = s.get(scene.cloud);
  const count = s.get(scene.count);
  const writes = s.get(scene.writes);
  const reads = s.get(scene.reads);
  const drip = s.get(scene.drip);
  const lonely = s.get(scene.lonely);
  const math = s.get(scene.math);
  const print = s.get(scene.print);
  const oneWay = s.get(scene.oneWay);
  const noBack = s.get(scene.noBack);
  const arrowsO = s.get(scene.arrowsO);
  const press = s.get(scene.press);
  const shake = s.get(scene.shake);
  const pass = s.get(scene.pass);
  const open = s.get(scene.open);
  const token = s.get(scene.token);
  const user = s.get(scene.user);
  const signIn = s.get(scene.signIn);
  const stamp = s.get(scene.stamp);
  const limited = s.get(scene.limited);
  const bars = s.get(scene.bars);
  const svcLab = s.get(scene.svcLab);
  const endLabs = s.get(scene.endLabs);

  const world: ReactElement[] = [];
  const add = (el: ReactElement | null | false) => {
    if (el) world.push(el);
  };

  // --- the pipe and the phone at its mouth -------------------------------------------------------------------
  const pipeEnd = lerp(PX0, PX1, pipe);
  add(<PipeBody key="pipe" x1={pipeEnd} life={life} />);
  const phoneOn = toScreen(PHONE.x, PY)[0] > -120;
  add(
    phoneOn &&
    <Phone key="phone" x={PHONE.x} y={PHONE.y} w={PHONE.w} h={PHONE.h} lit={lonely * Math.max(0, Math.sin(life * 2.6)) ** 6}>
      <text x={0} y={-22} fontSize={Math.max(30, 21 * z)} fontWeight={750} fill={INK} textAnchor="middle" dominantBaseline="middle">
        Budget
      </text>
      <text x={0} y={Math.max(16, 14 * z)} fontSize={Math.max(30, 21 * z)} fontWeight={750} fill={GOLD_HI} textAnchor="middle" dominantBaseline="middle">
        app
      </text>
    </Phone>,
  );

  // --- line 0: the round meter that drains, the bell that rings ---------------------------------------------
  if (meter > 0.001) {
    const r = METER.r;
    const ly = METER.y + r - level * 2 * r;
    const tags: ReactElement[] = [];
    for (let i = 0; i < 6; i++) {
      const u = (life * 0.55 + i / 6) % 1;
      const x = lerp(PX0 + 90, METER.x - r + 10, u);
      tags.push(<TagMark key={i} x={x} y={PY} scale={0.95} opacity={smooth(u * 6) * (1 - smooth((u - 0.85) * 6.6)) * meter} />);
    }
    add(
      <g key="meter" opacity={meter}>
        {tags}
        <Glow id={ID} name="glowGold" x={METER.x} y={METER.y} r={r * 1.6} opacity={0.5 * level + 0.15} />
        <clipPath id={`${ID}-meterClip`}>
          <circle cx={METER.x} cy={METER.y} r={r - 10} />
        </clipPath>
        <circle cx={METER.x} cy={METER.y} r={r} fill="#10141b" stroke="#8a98ad" strokeWidth={4} />
        <g clipPath={`url(#${ID}-meterClip)`}>
          <path
            d={`M${METER.x - r},${ly} ${Array.from({ length: 13 }, (_, i) => {
              const x = METER.x - r + (i / 12) * 2 * r;
              return `L${x},${ly + Math.sin(i * 0.9 + life * 3) * 5}`;
            }).join(' ')} L${METER.x + r},${METER.y + r} L${METER.x - r},${METER.y + r} Z`}
            fill={GOLD}
            opacity={0.9}
          />
          <rect x={METER.x - r} y={METER.y - r} width={r * 2} height={r * 2} fill={`url(#${ID}-meterShade)`} />
        </g>
        <circle cx={METER.x} cy={METER.y} r={r - 10} fill="none" stroke="#fff" strokeOpacity={0.12} strokeWidth={10} />
        <path d={`M${METER.x - r * 0.62},${METER.y - r * 0.55} A${r * 0.8},${r * 0.8} 0 0 1 ${METER.x + r * 0.1},${METER.y - r * 0.82}`} stroke="#fff" strokeOpacity={0.35} strokeWidth={6} fill="none" strokeLinecap="round" />
        <Label x={METER.x} y={METER.y - r - 30} size={28}>
          budget left
        </Label>
      </g>,
    );
  }
  if (bell > 0.001) {
    const ringA = Math.sin(life * 16) * 22 * clamp((life - voice.on(0, 'speak')) / 0.3) * Math.max(0, 1 - Math.max(0, life - voice.on(0, 'speak') - 1.6) / 1.2);
    add(<Bell key="bell" id={ID} x={1120} y={150} size={78 * bell} ring={ringA} glow={bell} opacity={clamp(bell * 2)} />);
    add(
      <Label key="bellLab" x={1120} y={232} size={28} opacity={clamp(bell)} color={RED}>
        alert
      </Label>,
    );
  }

  // --- the key ring: into the mouth, then along the pipe as a packet, then up into the row -------------------
  const keyAtMouth = { x: lerp(PHONE.x + PHONE.w / 2 - 10, PX0 + 70, keys), y: PY };
  const pktX = pkt;
  const inPipe = row < 0.001;
  const ringPos = inPipe ? { x: pktX === PX0 + 70 ? keyAtMouth.x : pktX, y: PY } : { x: lerp(J.svc, CELL_C.x + 34, smooth(row)), y: lerp(PY, CELL_C.y, smooth(row)) };
  if (inPipe && pktX === PX0 + 70) ringPos.y = keyAtMouth.y;
  const outX = lerp(ringPos.x, TABLE.x1 + 70, smooth(keyOut));
  const outY = lerp(ringPos.y, CELL_C.y, smooth(keyOut));
  const ringScale = lerp(1.25, 0.62, smooth(row));
  if (keys > 0.001) {
    const moving = inPipe && pktX > PX0 + 71 && pktX < J.svc - 1;
    add(
      <g key="ring">
        {inPipe && pktX > PX0 + 70.5 && <Glow id={ID} name="glowWhite" x={ringPos.x} y={PY} r={70} opacity={0.8} />}
        {moving && <rect x={ringPos.x - 60} y={PY - 5} width={40} height={10} rx={5} fill="#dfe8ff" opacity={0.25} />}
        <KeyRing x={outX} y={outY} scale={ringScale} spin={life * 30} opacity={clamp(keys * 3) * (keyOut > 0 ? rowLabs : 1)} />
        {keyOut > 0.01 && <line x1={outX - 30} y1={outY + 26} x2={outX + 30} y2={outY - 26} stroke={DIM} strokeWidth={3 * Math.min(1, z * 1.5)} opacity={smooth(keyOut) * rowLabs} strokeLinecap="round" />}
      </g>,
    );
  }

  add(
    keysLab > 0.001 && <g key="keysLab" opacity={keysLab}>
      <Label x={430} y={PY - 112} size={28} color={GOLD_HI}>
        Bank A · Bank B · Bank C
      </Label>
      <Label x={430} y={PY - 78} size={22} color={DIM}>
        (made-up names)
      </Label>
    </g>,
  );

  // --- the joints ----------------------------------------------------------------------------------------------
  const jLab = s.get(scene.jLab);
  const edge = (x: number, name: string): number => {
    const [sx] = toScreen(x, PY);
    const half = name.length * 28 * 0.3;
    return clamp((sx - half - 44) / 30) * clamp((1236 - sx - half) / 30);
  };
  const jointLab = (cam.k < 0.7 ? 0 : 1) * rowLabsFade(cam.k) * jLab;
  add(<Collar key="jc" x={J.client} p={jc} name="client" z={z} lab={jointLab * edge(J.client, 'client')} />);
  add(<Collar key="jw" x={J.web} p={jw} name="web server" z={z} lab={jointLab * edge(J.web, 'web server')} />);
  add(<Collar key="js" x={J.svc} p={js} name="accounts service" z={z} lab={jointLab * svcLab * edge(J.svc, 'accounts service')} />);

  // --- the accounts table, with its one row ---------------------------------------------------------------------
  if (row > 0.001) {
    const ro = clamp(row * 1.6);
    const stem = lerp(PY - PR, TABLE.ry + TABLE.rh, smooth(row));
    add(
      <g key="table">
        <line x1={J.svc} x2={J.svc} y1={PY - PR - 14} y2={stem} stroke="#6f7f96" strokeWidth={6} opacity={ro} />
        <g opacity={ro}>
          <rect x={TABLE.x0} y={TABLE.hy} width={TABLE.x1 - TABLE.x0} height={TABLE.ry - TABLE.hy} rx={8} fill="#1f2a3a" stroke="#7d8ba0" strokeWidth={2} />
          <g transform={`translate(0 ${(1 - smooth(row)) * 40})`}>
            <rect x={TABLE.x0} y={TABLE.ry} width={TABLE.x1 - TABLE.x0} height={TABLE.rh} fill="#141b26" stroke="#7d8ba0" strokeWidth={2} />
            <line x1={TABLE.cell} x2={TABLE.cell} y1={TABLE.ry} y2={TABLE.ry + TABLE.rh} stroke="#7d8ba0" strokeWidth={1.5} />
            <rect x={TABLE.x0 + 18} y={TABLE.ry + 14} width={84} height={8} rx={4} fill={DIM} opacity={0.6} />
            <rect x={TABLE.x0 + 18} y={TABLE.ry + 30} width={56} height={8} rx={4} fill={DIM} opacity={0.4} />
            <Glow id={ID} name="glowGold" x={CELL_C.x} y={CELL_C.y} r={90} opacity={(1 - smooth(row)) * 0.9 + 0.0} />
          </g>
        </g>
        <Label x={TABLE.x0 + 16} y={(TABLE.hy + TABLE.ry) / 2} size={clamp(22 * z, 26, 44)} anchor="start" opacity={thead}>
          accounts
        </Label>
        {colName * rowLabs > 0.001 && <text x={CELL_C.x} y={(TABLE.hy + TABLE.ry) / 2 + 1} fontSize={20 * z} fontFamily={MONO} fill={GOLD_HI} textAnchor="middle" dominantBaseline="middle" opacity={colName * rowLabs}>
          account_password_hash
        </text>}
        <Fingerprint x={CELL_C.x} y={CELL_C.y} r={21} width={2.2} draw={fp} opacity={fp > 0 ? 1 : 0} />
        <Lock x={CELL_C.x + 62} y={CELL_C.y - 4} s={0.62} p={lock} />
      </g>,
    );
  }
  if (cam.k > 1.3) {
    add(
      <Label key="hashLab" x={CELL_C.x - 10} y={TABLE.ry + TABLE.rh + 22 * z + 4} size={28 * z} color={INK} opacity={clamp(fp * 2) * rowLabs}>
        stored: a hash
      </Label>,
    );
    add(
      <Label key="notLab" x={TABLE.x1 + 70} y={CELL_C.y + 60} size={26 * z} color={DIM} opacity={smooth(keyOut) * rowLabs}>
        not the password
      </Label>,
    );
  }

  // --- the bank vault --------------------------------------------------------------------------------------------
  const shakeX = shake > 0 && shake < 1 ? Math.sin(shake * 40) * 7 * (1 - shake) : 0;
  add(<Vault key="vault" id={ID} x={VX} y={PY} r={VR} opacity={vault} open={open} shake={shakeX} spin={life * 4 + pour * life * 20} />);
  add(
    toScreen(VX, PY)[0] < 1340 &&
    <Label key="bankLab" x={VX} y={PY - VR * 1.12 - 26 * z} size={30 * z} opacity={vault * (1 - writes * math)}>
      bank
    </Label>,
  );

  // --- line 3: the slow thread and its clock ------------------------------------------------------------------
  if (slowO > 0.001) {
    const tipX = lerp(PX1 - 10, 1500, slow);
    add(
      <g key="slow" opacity={slowO}>
        <line x1={PX1 - 6} x2={tipX} y1={PY + PR + 44} y2={PY + PR + 44} stroke={GOLD} strokeWidth={5} strokeDasharray="12 9" strokeDashoffset={life * 6} />
        <circle cx={tipX} cy={PY + PR + 44} r={6} fill={GOLD_HI} />
        <Clock x={tipX - 56} y={PY + PR + 44} r={40} a={life * 2.2} opacity={1} />
        <Label x={1640} y={PY + PR + 98} size={26 * z} opacity={slowLab} color={GOLD_HI}>
          slow: leave it off the request
        </Label>
      </g>,
    );
  }
  if (req > 0.001 && req < 1.999) {
    const x = req <= 1 ? lerp(560, J.svc - 40, req) : lerp(J.svc - 40, 520, req - 1);
    const o = req <= 1 ? 1 : 1 - smooth((req - 1) * 1.4 - 0.3);
    add(
      <g key="req" opacity={o}>
        <Glow id={ID} name="glowWhite" x={x} y={PY} r={60} />
        <rect x={x - 26} y={PY - 13} width={52} height={26} rx={13} fill="#eef3ff" />
        <Label x={x - 40} y={PY} size={24 * z} color={INK} anchor="end">
          request
        </Label>
      </g>,
    );
  }

  // --- the blue queue lane and its job cards --------------------------------------------------------------------
  if (lane > 0.001) {
    const x1 = lerp(LANE.x0, LANE.x1, lane);
    add(
      <g key="lane">
        <line x1={J.svc} x2={J.svc} y1={PY + PR + 14} y2={LANE.y - LANE.h / 2} stroke={BLUE} strokeWidth={5} opacity={0.7 * clamp(lane * 3)} />
        <rect x={LANE.x0 - 10} y={LANE.y - LANE.h / 2} width={x1 - LANE.x0 + 10} height={LANE.h} rx={LANE.h / 2} fill="#0f1c2e" stroke={BLUE} strokeWidth={3} />
        {Array.from({ length: 16 }, (_, i) => {
          const x = LANE.x0 + 30 + ((i * 60 + life * 14) % 960);
          return x < x1 - 20 ? <circle key={i} cx={x} cy={LANE.y + LANE.h / 2 - 9} r={2.5} fill={BLUE_HI} opacity={0.35} /> : null;
        })}
        <Label x={LANE.x0 + 120} y={LANE.y} size={28 * z} color={BLUE_HI} opacity={qLab * (cam.k > 0.6 ? 1 : 0)}>
          queue
        </Label>
      </g>,
    );
  }
  // queue advances one slot when the worker takes the front card
  const adv = smooth(pull);
  const slotX = (k: number) => SLOT(k - adv);
  const cardAt = (p: number, fromX: number, fromY: number, slot: number): { x: number; y: number; o: number } => {
    if (p <= 1) return { x: lerp(fromX, fromX + 40, smooth(p)), y: lerp(fromY, LANE.y, p * p), o: clamp(p * 4) };
    return { x: lerp(fromX + 40, slotX(slot), smooth(p - 1)), y: LANE.y, o: 1 };
  };
  if (job0 > 0.001) {
    const c = cardAt(job0, J.svc, PY + PR, 0);
    // the worker lifts the front card
    const lx = lerp(c.x, WORKER.x, smooth(pull));
    const ly = c.y - Math.sin(Math.PI * clamp(pull)) * 60;
    add(<JobCard key="job0" word={cam.k > 0.7} id={ID} x={job0 >= 2 ? lx : c.x} y={job0 >= 2 ? ly : c.y} opacity={c.o * (1 - smooth((pull - 0.75) * 4))} scale={1 - 0.3 * smooth(pull)} />);
  }
  if (j1 > 0.001) {
    const c = cardAt(j1, J.svc, PY + PR, 1);
    add(<JobCard key="j1" word={cam.k > 0.7 && j1 < 1.6} id={ID} x={c.x} y={c.y} opacity={c.o} />);
  }
  if (j2 > 0.001) {
    const c = cardAt(j2, SRC.refresh - 40, SRC.y, 2);
    add(<JobCard key="j2" word={cam.k > 0.7 && j2 < 1.6} id={ID} x={c.x} y={c.y} opacity={c.o} />);
  }
  if (j3 > 0.001) {
    const c = cardAt(j3, SRC.daily - 70, SRC.y + 18, 3);
    add(<JobCard key="j3" word={cam.k > 0.7 && j3 < 1.6} id={ID} x={c.x} y={c.y} opacity={c.o} />);
    add(<circle key="j3dot" cx={c.x - 30} cy={c.y - 22} r={8} fill={GOLD_HI} opacity={c.o * srcO} />);
  }
  if (j4 > 0.001 && j4 < 2) {
    // the inactive user's card: it leaves the calendar beside the active one, stops short of the lane and crumbles
    const p = Math.min(1, j4);
    const x = SRC.daily + 240;
    const y = lerp(SRC.y, LANE.y - 68, p);
    const crumble = clamp(j4 - 1);
    if (crumble <= 0.001) {
      add(<JobCard key="j4" id={ID} x={x} y={y} opacity={clamp(p * 4)} />);
      add(<circle key="j4dot" cx={x - 30} cy={y - 22} r={8} fill={GREY} opacity={0.6} />);
    } else {
      const bits: ReactElement[] = [];
      for (let i = 0; i < 14; i++) {
        const bx = x + (hash(i) - 0.5) * 90 + (hash(i + 40) - 0.5) * 60 * crumble;
        const by = y + (hash(i + 20) - 0.5) * 60 + crumble * crumble * (120 + hash(i + 7) * 120);
        bits.push(<rect key={i} x={bx - 9} y={by - 7} width={18} height={14} rx={2} fill={BLUE} opacity={(1 - crumble) * 0.9} transform={`rotate(${hash(i + 3) * 180 * crumble} ${bx} ${by})`} />);
      }
      add(<g key="j4bits">{bits}</g>);
    }
  }

  // --- line 4: the three triggers --------------------------------------------------------------------------------
  if (srcO > 0.001 && j1 > 0.001) {
    add(
      <Label key="l-first" x={J.svc - 24} y={SRC.y} size={28 * z} anchor="end" opacity={clamp(j1 * 3) * srcO} color={BLUE_HI}>
        first link
      </Label>,
    );
  }
  if (refresh > 0.001) {
    const press = Math.sin(Math.PI * tap);
    add(
      <g key="refresh" opacity={srcO}>
        <g transform={`translate(${SRC.refresh} ${SRC.y}) scale(${refresh * (1 - press * 0.12)})`}>
          <circle r={24} fill="#16243a" stroke={BLUE_HI} strokeWidth={3} />
          <path d="M10,-9 A13,13 0 1 0 13,4" stroke={BLUE_HI} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <path d="M5,-14 L12,-9 L5,-3" stroke={BLUE_HI} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <g transform={`translate(${SRC.refresh + 22 - press * 10} ${SRC.y + 20 - press * 10})`} opacity={clamp(refresh * 2)}>
          <path d="M0,0 l-4,-22 a4,4 0 0 1 8,-1 l3,14 l10,2 a6,6 0 0 1 5,7 l-2,14 h-18 z" fill="#e9d5c0" stroke="#8b7764" strokeWidth={1.5} />
        </g>
        <Label x={SRC.refresh + 56} y={SRC.y} size={28 * z} anchor="start" color={BLUE_HI} opacity={clamp(refresh * 2)}>
          refresh by hand
        </Label>
      </g>,
    );
  }
  if (cal > 0.001) {
    add(
      <g key="cal" opacity={srcO}>
        <g transform={`translate(${SRC.daily} ${SRC.y}) scale(${cal})`}>
          <rect x={-24} y={-24} width={48} height={50} rx={6} fill="#e9eef6" />
          <rect x={-24} y={-24} width={48} height={14} rx={5} fill={BLUE} />
          <g transform={`scale(1 ${Math.abs(Math.cos(Math.PI * flip))})`}>
            {Array.from({ length: 6 }, (_, i) => {
              const lit = (flip < 0.5 ? 1 : 2) + Math.floor(Math.max(0, life - voice.on(4, 'every day') - 1) / 1.2);
              return <rect key={i} x={-17 + (i % 3) * 12} y={-4 + Math.floor(i / 3) * 12} width={9} height={9} rx={2} fill={i === lit % 6 ? BLUE : '#9aa6b8'} />;
            })}
          </g>
        </g>
        <Label x={SRC.daily + 44} y={SRC.y} size={28 * z} anchor="start" color={BLUE_HI} opacity={clamp(cal * 2)}>
          every day
        </Label>
        <Label x={SRC.daily + 60} y={PY - PR - 58} size={30 * z} color={GOLD_HI} opacity={active}>
          only users active in the last 30 days
        </Label>
      </g>,
    );
  }

  // --- line 5: the worker, the drain, the two stores --------------------------------------------------------------
  if (worker > 0.001) {
    add(
      <g key="worker" transform={`translate(${WORKER.x} ${WORKER.y}) scale(${worker})`}>
        <rect x={-52} y={-46} width={104} height={92} rx={14} fill="#1b2230" stroke="#c3ccd8" strokeWidth={3} />
        <g transform={`rotate(${life * 40 * (0.3 + pour)})`}>
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x={-5} y={-28} width={10} height={12} rx={2} fill="#9aa5b5" transform={`rotate(${i * 45})`} />
          ))}
          <circle r={19} fill="#9aa5b5" />
          <circle r={8} fill="#1b2230" />
        </g>
      </g>,
    );
    add(
      <Label key="wlab" x={WORKER.x - 150} y={(PY + PR + LANE.y - LANE.h / 2) / 2 + 4} size={26 * z} opacity={clamp(worker) * wLab * (cam.k > 0.6 ? 1 : 0)}>
        transaction extraction service
      </Label>,
    );
  }
  if (pour > 0.001) {
    const marks: ReactElement[] = [];
    const topY = PY + VR * 1.12 - 6;
    const splitY = DRUM.y - DRUM.h / 2 - 22;
    for (let i = 0; i < 7; i++) {
      const u = (life * 0.6 + i / 7) % 1;
      if (u < 0.45) {
        const y = lerp(topY, splitY, u / 0.45);
        marks.push(<TagMark key={`f${i}`} x={VX} y={y} scale={0.9} opacity={smooth(u * 10) * pour} />);
      } else {
        const v = (u - 0.45) / 0.55;
        if (drum > 0.001) {
          const x = lerp(VX, DRUM.x, smooth(v));
          const y = lerp(splitY, DRUM.y - 6 + (i % 4) * 9, smooth(v));
          marks.push(<rect key={`d${i}`} x={x - 26} y={y - 3} width={52} height={6} rx={3} fill={GREY} opacity={pour * drum * (1 - smooth((v - 0.8) * 5))} />);
        }
        if (ttab > 0.001) {
          const x = lerp(VX, TTAB.x, smooth(v));
          const y = lerp(splitY, TTAB.y + 6, smooth(v));
          marks.push(<TagMark key={`t${i}`} x={x} y={y} scale={0.9} opacity={pour * ttab * (1 - smooth((v - 0.8) * 5))} />);
        }
        if (drum <= 0.001 && ttab <= 0.001) marks.push(<TagMark key={`x${i}`} x={VX} y={splitY + v * 20} scale={0.9} opacity={pour * (1 - v)} />);
      }
    }
    add(<g key="pour">{marks}</g>);
  }
  if (drum > 0.001) {
    const lines = clamp((life - voice.on(5, 'raw')) / 6) * 9;
    add(
      <g key="drum" transform={`translate(${DRUM.x} ${DRUM.y}) scale(${drum})`}>
        <path d={`M${-DRUM.w / 2},${-DRUM.h / 2} V${DRUM.h / 2} A${DRUM.w / 2},16 0 0 0 ${DRUM.w / 2},${DRUM.h / 2} V${-DRUM.h / 2}`} fill="#1a1f27" stroke="#a6afbd" strokeWidth={3} />
        {Array.from({ length: Math.floor(lines) }, (_, i) => (
          <rect key={i} x={-DRUM.w / 2 + 16 + (i % 2) * 10} y={DRUM.h / 2 - 12 - i * 9} width={DRUM.w - 40 - (i % 3) * 12} height={5} rx={2.5} fill={GREY} opacity={0.8} />
        ))}
        <ellipse cx={0} cy={-DRUM.h / 2} rx={DRUM.w / 2} ry={16} fill="#2a313c" stroke="#c4ccd8" strokeWidth={3} />
      </g>,
    );
    add(
      <g key="drumLab" opacity={drum * wLab}>
        <Label x={DRUM.x - DRUM.w / 2 - 14} y={DRUM.y - 8} size={26 * z} anchor="end">
          object store
        </Label>
        <Label x={DRUM.x - DRUM.w / 2 - 14} y={DRUM.y + 26 * z} size={22 * z} anchor="end" color={DIM}>
          raw log files
        </Label>
      </g>,
    );
  }
  if (ttab > 0.001) {
    const rows = clamp((life - voice.on(5, 'rows')) / 3.5) * 4;
    add(
      <g key="ttab" transform={`translate(${TTAB.x} ${TTAB.y}) scale(${ttab})`}>
        <rect x={-TTAB.w / 2} y={-TTAB.h / 2} width={TTAB.w} height={TTAB.h} rx={8} fill="#141b26" stroke="#7d8ba0" strokeWidth={2.5} />
        <rect x={-TTAB.w / 2} y={-TTAB.h / 2} width={TTAB.w} height={30} rx={8} fill="#1f2a3a" />
        {Array.from({ length: Math.floor(rows) }, (_, i) => (
          <g key={i}>
            <rect x={-TTAB.w / 2 + 12} y={-TTAB.h / 2 + 38 + i * 17} width={8} height={10} rx={2} fill={GOLD} />
            <rect x={-TTAB.w / 2 + 28} y={-TTAB.h / 2 + 40 + i * 17} width={TTAB.w - 50 - (i % 2) * 30} height={6} rx={3} fill={DIM} opacity={0.55} />
          </g>
        ))}
      </g>,
    );
    add(
      <Label key="ttabLab" x={TTAB.x + TTAB.w / 2 + 14} y={TTAB.y + 10} size={26 * z} anchor="start" opacity={ttab * wLab}>
        transactions
      </Label>,
    );
  }

  // --- line 7: the fingerprint at the door, the pass, the last resort ------------------------------------------
  if (print > 0.001 && press < 2) {
    const px = lerp(WORKER.x, VX - VR * 0.95 + 20, smooth(Math.min(1, press)));
    const py = lerp(WORKER.y - 90, PY + 10, smooth(Math.min(1, press)));
    const fall = clamp(press - 1);
    add(<PrintChip key="chip" x={px + shakeX} y={py + fall * fall * 120} s={0.95} opacity={print * (1 - fall)} />);
  }
  if (user > 0.001) {
    // the user signs in at the bank itself: their own phone, their own key, straight to the door
    const kx = lerp(USER.x + 40, VX - VR * 0.8, smooth(signIn));
    const ky = lerp(USER.y, PY - 30, smooth(signIn)) - Math.sin(Math.PI * clamp(signIn)) * 40;
    add(
      <g key="user" opacity={user}>
        <Phone x={USER.x} y={USER.y} w={56} h={96} lit={0.6} />
        <Label x={USER.x} y={USER.y + 76} size={26 * z}>
          user
        </Label>
        <Key x={kx} y={ky} scale={0.7} />
      </g>,
    );
    add(<Glow key="doorLit" id={ID} name="glowGold" x={VX - VR * 0.6} y={PY - 20} r={90} opacity={user * clamp((signIn - 0.85) * 6)} />);
  }
  if (token > 0.001) {
    const x = lerp(TOK.x, HAND.x, smooth(pass));
    const y = lerp(TOK.y, HAND.y, smooth(pass)) - Math.sin(Math.PI * clamp(pass)) * 50;
    const sc = lerp(1, 0.62, smooth(pass));
    add(<Pass key="pass" x={x} y={y} s={sc * clamp(token * 1.2)} opacity={clamp(token * 3)} stamp={stamp} />);
    add(
      <Label key="tokLab" x={TOK.x} y={TOK.y - 52 * Math.max(1, z * 0.8)} size={28 * z} color={INK} opacity={clamp(token * 2) * (1 - smooth(pass * 3))}>
        token
      </Label>,
    );
    add(
      <Label key="passLab" x={HAND.x - 50} y={HAND.y} size={28 * z} anchor="end" color={GOOD} opacity={smooth((pass - 0.6) * 2.5) * endLabs}>
        token from the bank
      </Label>,
    );
    add(
      <Label key="limLab" x={1620} y={PY - PR - 64} size={26 * z} color={GOOD} opacity={limited * endLabs}>
        only what it needs, and it expires
      </Label>,
    );
  }

  // ===============================================================================================================
  // Screen-space overlays: the envelope math (line 6) and the one-way arrows (line 7)
  // ===============================================================================================================
  const over: ReactElement[] = [];
  if (cloud > 0.001 && math > 0.001) {
    over.push(
      <g key="cloud" opacity={math * (1 - smooth(bars * 2.5))}>
        {CLOUD.map((d, i) => {
          const a = clamp(cloud * 1.6 - d.d * 0.6);
          return a > 0 ? <circle key={i} cx={d.x} cy={d.y} r={d.r * a} fill="#d5dceb" opacity={d.o * a} /> : null;
        })}
        <Label x={640} y={114} size={36} opacity={clamp(cloud * 2)}>
          10,000,000 users
        </Label>
      </g>,
    );
  }
  if (math > 0.001) {
    const [vx, vy] = toScreen(VX, PY - VR * 1.12);
    const [phx, phy] = toScreen(PHONE.x, PHONE.y - PHONE.h / 2);
    if (count > 0.001) {
      const n = 5e9 * count;
      over.push(
        <g key="count" opacity={math * (1 - smooth(bars * 2.5))}>
          <Label x={565} y={226} size={60} color={GOLD_HI} weight={800}>
            {fmt(Math.round(n / 1e7) * 1e7)}
          </Label>
          <Label x={565} y={274} size={28} color={INK}>
            transactions / month
          </Label>
          <Label x={565} y={306} size={24} color={DIM} opacity={writes}>
            ÷ 2,500,000 s
          </Label>
        </g>,
      );
    }
    if (writes > 0.001) {
      // the fat intake: 2,000 a second, ten times the width of the outlet
      const wFat = 40;
      const marks: ReactElement[] = [];
      for (let i = 0; i < 6; i++) {
        const u = (life * 0.9 + i / 6) % 1;
        marks.push(<TagMark key={i} x={vx} y={lerp(176, vy - 6, u)} scale={0.8} opacity={drip * smooth(u * 8) * (1 - smooth((u - 0.85) * 7))} />);
      }
      over.push(
        <g key="writes" opacity={math * (1 - smooth(bars * 2.5))}>
          <rect x={vx - wFat / 2} y={176} width={wFat} height={Math.max(0, (vy - 176) * writes)} rx={6} fill={GOLD} opacity={0.55} />
          <rect x={vx - wFat / 2 + 6} y={176} width={6} height={Math.max(0, (vy - 176) * writes)} fill="#fff" opacity={0.15} />
          {marks}
          <Label x={vx - wFat / 2 - 18} y={226} size={66} anchor="end" color={GOLD_HI} weight={800} opacity={writes}>
            2,000
          </Label>
          <Label x={vx - wFat / 2 - 18} y={274} size={28} anchor="end" opacity={writes}>
            writes / s
          </Label>
        </g>,
      );
    }
    if (reads > 0.001) {
      const lit = lonely * Math.max(0, Math.sin(life * 2.6)) ** 6;
      over.push(
        <g key="reads" opacity={math * (1 - smooth(bars * 2.5))}>
          <rect x={phx - 2} y={lerp(phy - 4, 176, reads)} width={4} height={Math.max(0, (phy - 4 - 176) * reads)} rx={2} fill={GOLD_HI} opacity={0.75} />
          <circle cx={phx} cy={lerp(phy - 4, 176, (life * 0.35) % 1)} r={5} fill={GOLD_HI} opacity={reads * (0.4 + lit * 0.6)} />
          <Label x={phx + 26} y={226} size={66} anchor="start" color={GOLD_HI} weight={800} opacity={reads}>
            200
          </Label>
          <Label x={phx + 26} y={274} size={28} anchor="start" opacity={reads}>
            reads / s
          </Label>
        </g>,
      );
    }
  }
  if (bars > 0.35 && math > 0.001) {
    // writes and reads on one scale, from one baseline: 2,000 against 200 a second
    const X0 = 300;
    const PX = 0.3;
    const g = smooth((bars - 0.35) / 0.65);
    const wLen = 2000 * PX * g;
    const rLen = 200 * PX * g;
    const WY = 130;
    const RY = 236;
    const H = 50;
    const marks: ReactElement[] = [];
    for (let i = 0; i < 12; i++) {
      const u = (life * 0.5 + i / 12) % 1;
      marks.push(<TagMark key={i} x={X0 + 22 + u * (wLen - 44)} y={WY} scale={0.75} opacity={drip * g * smooth(u * 10) * (1 - smooth((u - 0.9) * 10))} />);
    }
    const lit = lonely * Math.max(0, Math.sin(life * 2.6)) ** 6;
    over.push(
      <g key="bars" opacity={math * g}>
        <line x1={X0} x2={X0} y1={WY - H / 2 - 14} y2={RY + H / 2 + 14} stroke={DIM} strokeWidth={3} />
        <rect x={X0} y={WY - H / 2} width={wLen} height={H} rx={8} fill={GOLD} opacity={0.6} />
        <rect x={X0} y={WY - H / 2 + 6} width={wLen} height={5} fill="#fff" opacity={0.15} />
        {marks}
        <rect x={X0} y={RY - H / 2} width={rLen} height={H} rx={8} fill={GOLD} opacity={0.6 + lit * 0.4} />
        <Label x={X0 - 18} y={WY} size={28} anchor="end">
          writes / s
        </Label>
        <Label x={X0 - 18} y={RY} size={28} anchor="end">
          reads / s
        </Label>
        <Label x={X0 + wLen + 20} y={WY + 2} size={66} anchor="start" color={GOLD_HI} weight={800}>
          2,000
        </Label>
        <Label x={X0 + rLen + 20} y={RY + 2} size={66} anchor="start" color={GOLD_HI} weight={800}>
          200
        </Label>
      </g>,
    );
  }
  if (oneWay > 0.001 && arrowsO > 0.001) {
    const row1 = 118;
    const row2 = 196;
    const x0 = 190;
    over.push(
      <g key="oneway" opacity={arrowsO}>
        <g opacity={clamp(oneWay * 2)}>
          <Key x={x0} y={row1} scale={0.8} />
          <line x1={x0 + 66} x2={x0 + 66 + 110 * oneWay} y1={row1} y2={row1} stroke={INK} strokeWidth={4} />
          <path d={`M${x0 + 166},${row1 - 10} l14,10 l-14,10`} stroke={INK} strokeWidth={4} fill="none" opacity={clamp(oneWay * 3 - 2)} strokeLinejoin="round" />
          <Fingerprint x={x0 + 222} y={row1} r={26} width={2.6} />
          <path d={`M${x0 + 272},${row1} l10,10 l20,-22`} stroke={GOOD} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={clamp(oneWay * 3 - 2)} />
        </g>
        {noBack > 0.001 && (
          <g opacity={clamp(noBack * 2)}>
            <Fingerprint x={x0 + 18} y={row2} r={26} width={2.6} />
            <line x1={x0 + 66} x2={x0 + 66 + 110 * noBack} y1={row2} y2={row2} stroke={DIM} strokeWidth={4} strokeDasharray="8 6" />
            <path d={`M${x0 + 166},${row2 - 10} l14,10 l-14,10`} stroke={DIM} strokeWidth={4} fill="none" opacity={clamp(noBack * 3 - 2)} strokeLinejoin="round" />
            <Key x={x0 + 196} y={row2} scale={0.8} color={DIM} />
            <g stroke={RED} strokeWidth={6} strokeLinecap="round" opacity={clamp(noBack * 3 - 2)}>
              <line x1={x0 + 104} y1={row2 - 20} x2={x0 + 136} y2={row2 + 20} />
              <line x1={x0 + 136} y1={row2 - 20} x2={x0 + 104} y2={row2 + 20} />
            </g>
          </g>
        )}
      </g>,
    );
  }

  return (
    <g>
      <Defs id={ID}>
        <linearGradient id={`${ID}-pipe`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4658" />
          <stop offset="0.22" stopColor="#1d2532" />
          <stop offset="0.7" stopColor="#121821" />
          <stop offset="1" stopColor="#2a3342" />
        </linearGradient>
        <linearGradient id={`${ID}-meterShade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.35" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </linearGradient>
      </Defs>
      <Camera {...cam}>{world}</Camera>
      {over}
    </g>
  );
}

/** joint labels only read when the camera is close enough */
function rowLabsFade(k: number): number {
  return k > 1.6 ? 0 : 1;
}

export const vizScene = () => scene;
void CAMERA_HOME;

// Distributed Systems, chapter 4: five Raft servers in a wide ring, each with an election clock and a log. A leader is
// elected, a write commits on a majority, a partition makes a second leader, and the healed cluster ends with one log.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { DIM, GOLD, INK, LOST, MSG, Message, RIGHT, SLATE, SOFT, Server, Txt, bump, clamp01, lerp, mix, mono, smooth } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-distributed-4';
const on = voice.on;

// ── the cluster ──────────────────────────────────────────────────────────
// index 0..4 is S1..S5; S1 and S3 end up on the small side of the wall
const POS = [
  { x: 160, y: 178 },
  { x: 640, y: 138 },
  { x: 330, y: 410 },
  { x: 1120, y: 178 },
  { x: 950, y: 410 },
];
const LEFT = [true, false, true, false, false];
const CW = 156; // a server card, which is also its election clock
const CH = 184;
const WALL_X = 482;
const WALL_TOP = 50;
const WALL_BOT = 410;
const CLIENT = { x: 640, y: 470 };
const S1 = 0;
const S2 = 1;
const S3 = 2;
const S4 = 3;
const S5 = 4;

// ── key moments, from the recording ──────────────────────────────────────
const T = {
  clocks: on(0, 'with'),
  s3zero: on(1, 'zero'),
  s3cand: on(2, 'votes'),
  ask: on(2, 'calls'),
  term2: on(2, 'Term'),
  v1: on(3, 'Three'),
  v2: on(3, 'five'),
  s3lead: on(3, 'S3'),
  s5late: on(3, 'late'),
  hb0: on(4, 'Heartbeats'),
  client: on(5, 'client'),
  set5: on(5, '5'),
  nobody: on(5, 'nobody'),
  append5: on(6, 'Appended'),
  fan5: on(6, 'fans'),
  ack1: on(6, 'acks'),
  commit5: on(7, 'Committed'),
  mark5: on(8, 'mark'),
  wall: on(9, 'network'),
  write7: on(10, 'appends'),
  rep7: on(10, 'replication'),
  s4zero: on(11, 'expires'),
  s4cand: on(11, 'candidate'),
  w1: on(12, 'Three'),
  w2: on(12, 'five'),
  twoLeaders: on(12, 'Two'),
  retry: on(13, 'retries'),
  s4found: on(13, 'S4'),
  set8: on(13, '8'),
  copies8: on(14, 'copies'),
  commit8: on(14, 'commits'),
  read: on(15, 'answer'),
  majority: on(15, 'majority'),
  heal: on(15, 'heals'),
  hearTerm: on(16, 'term'),
  stepDown: on(16, 'steps'),
  rollback: on(17, 'rolls'),
  flows: on(17, 'flows'),
};
const HEAL_DONE = T.heal + 0.6;

// ── messages, worked out once ────────────────────────────────────────────
interface Msg {
  from: number | 'client';
  to: number | 'client';
  depart: number;
  arrive: number;
  hb?: boolean;
  label?: string;
  color?: string;
  faint?: boolean;
  /** crosses the wall while it stands: stops at the wall and shatters */
  blocked?: boolean;
  bounce?: boolean;
  labelFrom?: number;
}
const at = (p: number | 'client') => (p === 'client' ? CLIENT : POS[p]);
const wallUp = (t: number) => t >= T.wall + 0.4 && t < T.heal + 0.3;
const crosses = (a: number | 'client', b: number | 'client') => {
  if (a === 'client' || b === 'client') return false;
  return LEFT[a] !== LEFT[b];
};
const MSGS: Msg[] = [];
const send = (m: Msg) => MSGS.push({ ...m, blocked: m.blocked ?? (crosses(m.from, m.to) && wallUp(m.depart)) });
// first election
[S1, S2, S4, S5].forEach((f) => send({ from: S3, to: f, depart: T.ask, arrive: T.ask + 0.8, label: f === S2 ? 'vote for me?' : undefined }));
send({ from: S1, to: S3, depart: T.v1 - 0.7, arrive: T.v1 });
send({ from: S2, to: S3, depart: T.v2 - 0.7, arrive: T.v2 });
send({ from: S5, to: S3, depart: T.s5late - 1.1, arrive: T.s5late, faint: true });
// S3's heartbeats, every 2.4 s, until the wall comes down
for (let d = T.hb0 - 0.45; d < T.heal - 0.5; d += 2.4) {
  [S1, S2, S4, S5].forEach((f) => send({ from: S3, to: f, depart: d, arrive: d + 0.65, hb: true, label: d > T.mark5 - 2 && d < T.mark5 - 0.4 && f === S2 ? 'committed' : undefined }));
}
// the first write
send({ from: 'client', to: S3, depart: T.set5 - 0.8, arrive: T.set5, label: 'set x = 5' });
[S1, S2, S4, S5].forEach((f) => send({ from: S3, to: f, depart: T.fan5, arrive: T.fan5 + 0.75, label: f === S4 ? 'x=5' : undefined }));
send({ from: S1, to: S3, depart: T.ack1 - 0.5, arrive: T.ack1 + 0.15, color: RIGHT });
send({ from: S4, to: S3, depart: T.ack1 - 0.2, arrive: T.ack1 + 0.85, color: RIGHT });
// x = 7 on the small side
send({ from: 'client', to: S3, depart: on(10, 'asks'), arrive: T.write7 + 0.1, label: 'set x = 7' });
[S1, S2, S4, S5].forEach((f) => send({ from: S3, to: f, depart: T.rep7 - 0.1, arrive: T.rep7 + 0.65 }));
// second election
[S2, S5, S1, S3].forEach((f) => send({ from: S4, to: f, depart: T.s4cand + 0.3, arrive: T.s4cand + 1.0 }));
send({ from: S2, to: S4, depart: T.w1 - 0.7, arrive: T.w1 });
send({ from: S5, to: S4, depart: T.w2 - 0.7, arrive: T.w2 });
// S4's heartbeats from the moment it leads
for (let d = T.w2 + 0.9; d < voice.duration - 1; d += 2.4) {
  const heal = d >= HEAL_DONE;
  (heal ? [S1, S2, S3, S5] : [S2, S5, S1, S3]).forEach((f) => {
    if (f === S3 && heal && d < T.hearTerm) return;
    send({ from: S4, to: f, depart: d, arrive: d + 0.7, hb: true });
  });
}
send({ from: S4, to: S3, depart: T.hearTerm - 0.8, arrive: T.hearTerm, label: 'term 3' });
// the client retries
send({ from: 'client', to: S3, depart: T.retry - 2.0, arrive: T.retry - 1.2, bounce: true });
send({ from: 'client', to: S4, depart: on(13, 'finds'), arrive: on(13, 'set') + 0.3, label: 'set x = 8', labelFrom: on(13, 'set') - 0.1 });
[S2, S5].forEach((f) => send({ from: S4, to: f, depart: T.copies8 - 0.4, arrive: T.copies8 + 0.35, label: f === S2 ? 'x=8' : undefined }));
// read on the small side
send({ from: 'client', to: S3, depart: T.read - 0.7, arrive: T.read, label: 'read x?' });
[S2, S4, S5].forEach((f) => send({ from: S3, to: f, depart: T.read + 1.6, arrive: T.read + 2.3 }));
// the real log flows in
[S1, S3].forEach((f) => send({ from: S4, to: f, depart: T.flows - 0.8, arrive: T.flows, label: f === S3 ? 'x=8' : undefined, color: RIGHT }));

/** when each server last heard something that resets its clock, at time t */
const RESETS: number[][] = [[], [], [], [], []];
for (const m of MSGS) if (typeof m.to === 'number' && !m.blocked && m.from !== 'client' && !m.faint) RESETS[m.to].push(m.arrive);
RESETS.forEach((r) => r.sort((a, b) => a - b));
const RATE_START = [0.072, 0.064, 1 / (T.s3zero - T.clocks), 0.078, 0.06];
const lastHeard = (i: number, t: number) => {
  let last = T.clocks;
  for (const r of RESETS[i]) if (r <= t) last = r;
  return last;
};
// on the big side, S4 runs out first, on the word
const RATE_WALL = (() => {
  const s4 = 1 / (T.s4zero - lastHeard(S4, T.wall + 0.5));
  return [0.06, s4 * 0.84, 0.06, s4, s4 * 0.72];
})();

type Role = 'follower' | 'candidate' | 'leader';
function roleOf(i: number, t: number): Role {
  if (i === S3) return t >= T.stepDown ? 'follower' : t >= T.s3lead ? 'leader' : t >= T.s3cand ? 'candidate' : 'follower';
  if (i === S4) return t >= T.w2 ? 'leader' : t >= T.s4cand ? 'candidate' : 'follower';
  return 'follower';
}
const termOf = (i: number, t: number) => (i === S4 && t >= T.s4cand ? 3 : 2);
/** a follower's clock, 1 full .. 0 run out */
function clockOf(i: number, t: number) {
  const role = roleOf(i, t);
  if (role === 'leader') return 1;
  if (i === S3 && t >= T.s3zero && t < T.s3cand) return 0;
  if (i === S4 && t >= T.s4zero && t < T.s4cand) return 0;
  let last = lastHeard(i, t);
  if (i === S3 && t >= T.s3cand && t < T.s3lead) last = Math.max(last, T.s3cand);
  if (i === S4 && t >= T.s4cand) last = Math.max(last, T.s4cand);
  if (i === S3 && t >= T.stepDown) last = Math.max(last, T.stepDown);
  const rate = t >= T.wall + 0.5 && t < HEAL_DONE ? RATE_WALL[i] : last <= T.clocks + 0.01 ? RATE_START[i] : 0.07;
  return clamp01(1 - (t - last) * rate);
}

// ── the logs ─────────────────────────────────────────────────────────────
type Entry = { text: string; from: number; green?: number; struck?: number; gone?: number };
const LOGS: Entry[][][] = [[], [], [], [], []]; // server → slot → entries over time
const put = (i: number, slot: number, e: Entry) => {
  (LOGS[i][slot] ??= []).push(e);
};
put(S3, 0, { text: 'x=5', from: T.append5, green: T.commit5 });
[S1, S2, S4, S5].forEach((f) => put(f, 0, { text: 'x=5', from: T.fan5 + 0.75, green: T.mark5 }));
put(S3, 1, { text: 'x=7', from: T.write7 + 0.25, struck: T.rollback, gone: T.rollback + 1.0 });
put(S1, 1, { text: 'x=7', from: T.rep7 + 0.65, struck: T.rollback, gone: T.rollback + 1.0 });
put(S4, 1, { text: 'x=8', from: on(13, 'set') + 0.4, green: T.commit8 });
[S2, S5].forEach((f) => put(f, 1, { text: 'x=8', from: T.copies8 + 0.35, green: T.commit8 }));
[S1, S3].forEach((f) => put(f, 1, { text: 'x=8', from: T.flows, green: T.flows }));
/** how many copies of x=5 S3 knows about: its own plus acks */
const acksAt = (t: number) => (t >= T.ack1 + 0.85 ? 2 : t >= T.ack1 + 0.15 ? 1 : 0);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const label = (name: string, inAt: number, out?: number, dur = 0.5) => {
    const ch = c(name);
    tl.tween(ch, 1, { at: inAt, dur, ease: ease.enter });
    if (out !== undefined) tl.tween(ch, 0, { at: out, dur: 0.5, ease: ease.move });
    return ch;
  };
  const cards = c('cards');
  tl.tween(cards, 1, { at: 0.05, dur: 1.2, ease: ease.linear });
  const wall = c('wall');
  tl.tween(wall, 1, { at: T.wall, dur: 0.8, ease: ease.draw });
  tl.tween(wall, 2, { at: T.heal, dur: 0.6, ease: ease.move });
  const clientIn = c('clientIn');
  tl.tween(clientIn, 1, { at: T.client, dur: 0.5, ease: ease.pop });
  const L = {
    intro: label('intro', on(0, 'followers'), voice.at(1)),
    first: label('first', T.s3zero, voice.at(2) + 0.6),
    term2: label('term2', T.term2, voice.at(3)),
    votes: label('votes', T.v1, voice.at(4)),
    hbTag: label('hbTag', on(4, 'reset'), voice.at(5)),
    only: label('only', on(5, 'leader'), voice.at(6)),
    noOne: label('noOne', T.nobody, voice.at(6)),
    appended: label('appended', T.append5, voice.at(7)),
    three5: label('three5', on(7, 'three'), voice.at(8)),
    committed: label('committed', T.commit5, voice.at(8)),
    marks: label('marks', on(8, 'followers'), voice.at(9) + 0.5),
    sides: label('sides', on(9, 'small'), voice.at(11)),
    two7: label('two7', on(10, 'Two'), voice.at(11)),
    nothing: label('nothing', on(10, 'nothing'), voice.at(11)),
    noHb: label('noHb', on(11, 'no'), voice.at(12)),
    twoL: label('twoL', T.twoLeaders, voice.at(13)),
    canCommit: label('canCommit', on(12, 'only'), voice.at(15)),
    retries: label('retries', T.retry, voice.at(14)),
    three8: label('three8', T.copies8, voice.at(15)),
    stuck: label('stuck', on(14, 'stuck'), T.heal),
    noAnswer: label('noAnswer', T.majority, T.heal + 0.4),
    bigger: label('bigger', T.hearTerm + 0.2, voice.at(17)),
    rolled: label('rolled', T.rollback, voice.at(18)),
    promised: label('promised', on(17, 'promised'), voice.at(18)),
    final: label('final', on(18, 'One')),
  };
  return { tl, ch: { life, cards, wall, clientIn, ...L } };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

/** where the line from a towards b leaves a box of half-size hw × hh centred on a */
const edge = (a: { x: number; y: number }, b: { x: number; y: number }, hw: number, hh: number) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const k = Math.min(Math.abs(dx) > 1e-6 ? hw / Math.abs(dx) : 1e9, Math.abs(dy) > 1e-6 ? hh / Math.abs(dy) : 1e9);
  return { x: a.x + dx * k, y: a.y + dy * k };
};
const half = (p: number | 'client') => (p === 'client' ? [80, 32] : [CW / 2 + 8, CH / 2 + 8]);
const leave = (p: number | 'client', q: number | 'client') => {
  const [hw, hh] = half(p);
  return edge(at(p), at(q), hw, hh);
};

function Messages({ t }: { t: number }) {
  const out: ReactElement[] = [];
  MSGS.forEach((m, k) => {
    if (t < m.depart || t > m.arrive + (m.blocked || m.bounce ? 0.8 : 0)) return;
    const a = leave(m.from, m.to);
    const b = leave(m.to, m.from);
    let u = (t - m.depart) / (m.arrive - m.depart);
    const color = m.color ?? MSG;
    const r = m.hb ? 6 : 10;
    // a message that hits the wall stops there and bursts
    if (m.blocked) {
      const cut = (WALL_X - a.x) / (b.x - a.x);
      if (u >= cut) {
        const p = { x: lerp(a.x, b.x, cut), y: lerp(a.y, b.y, cut) };
        const since = (t - (m.depart + cut * (m.arrive - m.depart))) / 0.5;
        if (since > 1) return;
        out.push(
          <g key={k} opacity={1 - since}>
            {[0, 1, 2, 3, 4, 5].map((j) => {
              const ang = (j / 6) * Math.PI * 2 + k;
              return <circle key={j} cx={p.x + Math.cos(ang) * since * 26} cy={p.y + Math.sin(ang) * since * 26} r={r * 0.5} fill={LOST} />;
            })}
          </g>,
        );
        return;
      }
    }
    if (m.bounce && u > 1) {
      u = Math.max(0, 2 - u * 1);
      const back = (t - m.arrive) / 0.8;
      out.push(<Message key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} u={1 - back} r={r} color={LOST} />);
      return;
    }
    if (u >= 1) return;
    out.push(<Message key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} u={u} r={r} color={color} opacity={m.faint ? 0.45 : m.hb ? 0.8 : 1} />);
    if (m.label && u > 0.05 && u < 0.97 && t >= (m.labelFrom ?? 0)) {
      const p = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
      const w = m.label.length * 15 + 26;
      out.push(
        <g key={`l${k}`} transform={`translate(${p.x} ${p.y - 34})`}>
          <rect x={-w / 2} y={-19} width={w} height={38} rx={11} fill="#2a1022" stroke={color} strokeWidth={2.5} />
          <text x={0} y={8} fontSize={24} fontWeight={800} fontFamily={mono} textAnchor="middle" fill={INK}>
            {m.label}
          </text>
        </g>,
      );
    }
  });
  return <g>{out}</g>;
}

/** a rounded box as a path that starts at the top middle and runs clockwise, so a dash can drain round it */
function cardPath(x: number, y: number) {
  const w = CW / 2;
  const h = CH / 2;
  const r = 24;
  return `M${x} ${y - h} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y - h + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x - w + r} A${r} ${r} 0 0 1 ${x - w} ${y + h - r} V${y - h + r} A${r} ${r} 0 0 1 ${x - w + r} ${y - h} Z`;
}

function Card({ i, v, t }: { i: number; v: V; t: number }) {
  const show = clamp01(v.cards * 2.2 - i * 0.3);
  if (show <= 0) return null;
  const p = POS[i];
  const role = roleOf(i, t);
  const clock = t >= T.clocks ? clockOf(i, t) : 1;
  const zeroAt = i === S3 ? T.s3zero : i === S4 ? T.s4zero : -1;
  const ambitious = zeroAt > 0 && t >= zeroAt && role === 'follower' && (i === S3 ? t < T.stepDown : true) ? 1 : 0;
  const hot = '#fb923c';
  const color = role === 'leader' ? GOLD : role === 'candidate' || ambitious ? hot : '#93a6c0';
  const pulse = zeroAt > 0 ? bump(clamp01((t - zeroAt) / 0.9)) : 0;
  const stuckLeader = i === S3 && t >= on(12, 'only') && t < T.stepDown ? 1 : 0;
  const goodLeader = i === S4 && t >= on(12, 'only') && t < T.heal ? 1 : 0;
  const clockOn = t >= T.clocks ? clamp01((t - T.clocks) / 0.5) : 0;
  const low = 1 - clock;
  const ringColor = stuckLeader ? LOST : role === 'leader' ? GOLD : mix('#a9bad3', hot, low * low * clockOn);
  const votes = i === S3 ? (t >= T.v2 ? 3 : t >= T.v1 ? 2 : t >= T.s3cand ? 1 : 0) : i === S4 ? (t >= T.w2 ? 3 : t >= T.w1 ? 2 : t >= T.s4cand ? 1 : 0) : 0;
  const votesOp = i === S3 ? 1 - clamp01((t - on(3, 'S5')) / 0.5) : 1 - clamp01((t - T.twoLeaders) / 0.5);
  const roleText = role;
  const readQ = i === S3 && t >= T.read && t < T.heal ? 1 : 0;
  const k = 1 + 0.06 * pulse;
  const glow = role === 'leader' ? 0.6 : ambitious || role === 'candidate' ? 0.45 : 0;
  const top = p.y - CH / 2;
  return (
    <g opacity={show} transform={`translate(${p.x} ${p.y}) scale(${k}) translate(${-p.x} ${-p.y})`}>
      {glow > 0 && <rect x={p.x - CW / 2 - 18} y={top - 18} width={CW + 36} height={CH + 36} rx={40} fill={color} opacity={0.1 * glow * 2} />}
      <rect x={p.x - CW / 2} y={top + 6} width={CW} height={CH} rx={24} fill="#000000" opacity={0.4} />
      <rect x={p.x - CW / 2} y={top} width={CW} height={CH} rx={24} fill={`url(#${ID}-card)`} />
      {/* the outline is the election clock: it drains clockwise from the top */}
      <path d={cardPath(p.x, p.y)} fill="none" stroke="#2a3550" strokeWidth={7} />
      <path d={cardPath(p.x, p.y)} fill="none" stroke={goodLeader ? RIGHT : ringColor} strokeWidth={7} pathLength={1} strokeDasharray={`${Math.max(0.0001, clock)} 2`} strokeLinecap="round" />
      <line x1={p.x - CW / 2 + 14} y1={p.y + 4} x2={p.x + CW / 2 - 14} y2={p.y + 4} stroke="#33415e" strokeWidth={2} />
      <text x={p.x} y={p.y - 38} fontSize={40} fontWeight={800} fontFamily={mono} textAnchor="middle" fill={INK}>
        {`S${i + 1}`}
        <tspan x={p.x} dy={30} fontSize={22} fontWeight={700} fontFamily="inherit" fill={role === 'follower' ? (ambitious ? hot : DIM) : color}>
          {roleText}
        </tspan>
      </text>
      {readQ > 0 && (
        <Txt x={p.x + 56} y={p.y - 44} size={44} weight={800} color={GOLD} anchor="middle">
          ?
        </Txt>
      )}
      {votes > 0 && votesOp > 0.01 && (
        <g opacity={votesOp}>
          <circle cx={p.x + CW / 2 - 4} cy={top + 4} r={22} fill={GOLD} stroke="#0b1020" strokeWidth={3} />
          <text x={p.x + CW / 2 - 4} y={top + 13} fontSize={26} fontWeight={800} fontFamily={mono} textAnchor="middle" fill="#0b1020">
            {votes}
          </text>
        </g>
      )}
      {((role !== 'follower' && t >= (i === S3 ? T.term2 : on(11, 'term'))) || (i === S3 && t >= T.stepDown && t < T.stepDown + 0.6)) && (
        <g opacity={i === S3 && role === 'follower' ? 1 - clamp01((t - T.stepDown) / 0.6) : 1}>
          <rect x={p.x - 52} y={top - 40} width={104} height={32} rx={16} fill="#1b2232" stroke={color} strokeWidth={2} />
          <text x={p.x} y={top - 17} fontSize={22} fontWeight={800} fontFamily={mono} textAnchor="middle" fill={color}>
            {`term ${termOf(i, t)}`}
          </text>
        </g>
      )}
      <Log i={i} t={t} />
    </g>
  );
}

/** the log inside a card: one box per slot */
function Log({ i, t }: { i: number; t: number }) {
  const p = POS[i];
  const y = p.y + 20;
  const boxes: ReactElement[] = [];
  const texts: { x: number; text: string; color: string; op: number }[] = [];
  [0, 1].forEach((slot) => {
    const entries = LOGS[i][slot] ?? [];
    const x = p.x + (slot === 0 ? -36 : 36);
    entries.forEach((e, k) => {
      if (t < e.from) return;
      if (e.gone !== undefined && t >= e.gone) return;
      const inU = clamp01((t - e.from) / 0.35);
      const green = e.green !== undefined ? clamp01((t - e.green) / 0.4) : 0;
      const struck = e.struck !== undefined ? clamp01((t - e.struck) / 0.4) : 0;
      const fade = e.gone !== undefined && e.struck !== undefined ? 1 - clamp01((t - e.struck - 0.5) / 0.5) : 1;
      const op = inU * fade;
      const fill = mix('#1a2335', '#0f5a43', green);
      const stroke = struck > 0 ? LOST : mix('#8da2be', RIGHT, green);
      boxes.push(
        <g key={`${slot}-${k}`} opacity={op}>
          {green > 0 && <rect x={x - 37} y={y - 5} width={74} height={56} rx={12} fill={RIGHT} opacity={0.2 * green} />}
          <rect x={x - 32} y={y} width={64} height={46} rx={9} fill={fill} stroke={stroke} strokeWidth={2.5} strokeDasharray={green > 0.5 && struck === 0 ? undefined : '6 5'} />
          {struck > 0 && <line x1={x - 27} y1={y + 23} x2={x - 27 + 54 * struck} y2={y + 23} stroke={LOST} strokeWidth={4} strokeLinecap="round" />}
        </g>,
      );
      texts.push({ x, text: e.text, color: struck > 0 ? LOST : green > 0.5 ? '#d1fae5' : SOFT, op });
    });
  });
  // the empty slots, so the log reads as a log before anything is in it
  return (
    <g>
      {[0, 1].map((slot) => (
        <rect key={`e${slot}`} x={p.x + (slot === 0 ? -36 : 36) - 32} y={y} width={64} height={46} rx={9} fill="none" stroke="#2c3954" strokeWidth={2} />
      ))}
      {boxes}
      {texts.length > 0 && (
        <text fontSize={22} fontWeight={800} fontFamily={mono} textAnchor="middle">
          {texts.map((tx, k) => (
            <tspan key={k} x={tx.x} y={y + 31} fill={tx.color} fillOpacity={tx.op}>
              {tx.text}
            </tspan>
          ))}
        </text>
      )}
    </g>
  );
}

function Wall({ v }: { v: V }) {
  if (v.wall <= 0 || v.wall >= 2) return null;
  const draw = clamp01(v.wall);
  const gone = clamp01(v.wall - 1);
  const pts: string[] = [];
  const n = 14;
  for (let k = 0; k <= n; k++) {
    const y = lerp(WALL_TOP, WALL_BOT, k / n);
    if (k / n > draw) break;
    const jag = (k % 2 ? 1 : -1) * 16;
    pts.push(`${WALL_X + jag + (gone ? (k % 2 ? 1 : -1) * gone * 30 : 0)},${y + gone * (k % 3) * 8}`);
  }
  return (
    <g opacity={1 - gone}>
      <polyline points={pts.join(' ')} fill="none" stroke={LOST} strokeOpacity={0.25} strokeWidth={22} strokeLinejoin="round" />
      <polyline points={pts.join(' ')} fill="none" stroke={LOST} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
    </g>
  );
}

function Client({ v, t }: { v: V; t: number }) {
  if (v.clientIn <= 0) return null;
  const pulse = bump(clamp01((t - on(13, 'partition')) / 1.0));
  const nobody = t >= T.nobody && t < voice.at(6) + 0.3 ? 1 - clamp01((t - voice.at(6)) / 0.3) : 0;
  return (
    <g>
      {nobody > 0 &&
        [S1, S2, S4, S5].map((f) => {
          const a = leave('client', f);
          const b = leave(f, 'client');
          const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          return (
            <g key={f} opacity={nobody * clamp01((t - T.nobody) / 0.4)}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={DIM} strokeWidth={3} strokeDasharray="8 7" />
              <path d={`M${m.x - 12} ${m.y - 12} L${m.x + 12} ${m.y + 12} M${m.x + 12} ${m.y - 12} L${m.x - 12} ${m.y + 12}`} stroke={LOST} strokeWidth={6} strokeLinecap="round" />
            </g>
          );
        })}
      <g opacity={v.clientIn} transform={`translate(${CLIENT.x} ${CLIENT.y}) scale(${1 + pulse * 0.08})`}>
        <rect x={-76} y={-28} width={152} height={56} rx={16} fill={SLATE} stroke={INK} strokeWidth={3} />
        <Txt x={0} y={9} size={28} anchor="middle" weight={700}>
          client
        </Txt>
      </g>
    </g>
  );
}

function Wires({ v }: { v: V }) {
  const out: ReactElement[] = [];
  for (let a = 0; a < 5; a++)
    for (let b = a + 1; b < 5; b++) {
      const p = leave(a, b);
      const q = leave(b, a);
      out.push(<line key={`${a}${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#3b4a66" strokeWidth={2} opacity={0.4 * clamp01(v.cards * 1.5 - 0.5)} />);
    }
  return <g>{out}</g>;
}

function Centre({ v, t }: { v: V; t: number }) {
  const CX = 640 + 40 * smooth(v.wall <= 1 ? v.wall : 2 - v.wall);
  const big = (key: string, op: number, lines: { text: string; size: number; color?: string; weight?: number; family?: string }[], y = 300) => {
    if (op <= 0.01) return null;
    let dy = 0;
    return (
      <Txt key={key} x={CX} y={y} size={lines[0].size} anchor="middle" weight={lines[0].weight ?? 800} color={lines[0].color ?? INK} opacity={op} family={lines[0].family}>
        {lines[0].text}
        {lines.slice(1).map((l, k) => {
          dy = l.size * 1.25 + (k === 0 ? lines[0].size * 0.15 : 0);
          return (
            <tspan key={k} x={CX} dy={dy} fontSize={l.size} fill={l.color ?? SOFT} fontWeight={l.weight ?? 600} fontFamily={l.family}>
              {l.text}
            </tspan>
          );
        })}
      </Txt>
    );
  };
  const acks = acksAt(t);
  return (
    <g>
      {big('intro', v.intro, [
        { text: 'all followers', size: 40 },
        { text: 'follower = waits for a leader', size: 26 },
      ])}
      {big('first', v.first, [{ text: 'first to zero', size: 40, color: '#fb923c' }])}
      {big('term2', v.term2, [
        { text: 'term 2', size: 68, family: mono },
        { text: 'term = a numbered stretch, one leader', size: 24 },
      ])}
      {big('votes', v.votes, [
        { text: '3 of 5 votes', size: 60 },
        { text: 'a majority', size: 30, color: RIGHT, weight: 700 },
        { text: t >= on(3, 'S5') ? 'S5’s vote: late' : ' ', size: 26, color: DIM },
      ])}
      {big('hb', v.hbTag, [
        { text: 'heartbeat', size: 40, color: MSG },
        { text: '= “I’m still here”', size: 28 },
      ])}
      {big('only', v.only, [{ text: 'only the leader', size: 40 }])}
      {big('appended', v.appended * (1 - v.three5), [
        { text: 'appended ≠ committed', size: 36 },
        { text: acks > 0 ? `acks: ${acks}` : ' ', size: 34, color: RIGHT, weight: 800 },
      ])}
      {big('three5', v.three5, [
        { text: '2 acks + own copy', size: 34 },
        { text: '= 3 of 5', size: 60, color: v.committed > 0.5 ? RIGHT : INK, weight: 800 },
        { text: v.committed > 0.5 ? 'committed: safe on a majority' : ' ', size: 26, color: RIGHT, weight: 700 },
      ])}
      {big('marks', v.marks, [
        { text: 'everyone marks', size: 32, color: RIGHT },
        { text: 'x=5 committed', size: 32, color: RIGHT, weight: 800 },
      ])}
      {v.sides > 0.01 && (
        <g opacity={v.sides}>
          <Txt x={150} y={312} size={30} anchor="middle" weight={700} color={SOFT}>
            2 servers
          </Txt>
          <Txt x={880} y={92} size={30} anchor="middle" weight={700} color={SOFT}>
            3 servers
          </Txt>
        </g>
      )}
      {big('two7', v.two7, [
        { text: 'x=7: 2 of 5', size: 50, color: LOST, family: mono },
        { text: 'not a majority', size: 28, color: LOST, weight: 700 },
        { text: v.nothing > 0.5 ? 'nothing commits' : ' ', size: 28, color: INK, weight: 700 },
      ])}
      {big('noHb', v.noHb, [{ text: 'no heartbeats', size: 36, color: SOFT }])}
      {big('twoL', v.twoL, [
        { text: 'two leaders', size: 48, color: GOLD },
        { text: v.canCommit > 0.5 ? 'only one can commit' : ' ', size: 30, color: INK, weight: 700 },
      ])}
      {big('retries', v.retries * (1 - v.three8), [{ text: 'the client retries', size: 34 }])}
      {big('three8', v.three8, [
        { text: 'x=8: 3 of 5', size: 50, color: RIGHT, family: mono },
        { text: t >= T.commit8 ? 'committed' : ' ', size: 30, color: RIGHT, weight: 700 },
      ])}
      <Txt x={148} y={312} size={28} anchor="middle" weight={700} color={LOST} opacity={v.stuck}>
        stuck in
        <tspan x={148} dy={32}>
          the past
        </tspan>
      </Txt>
      {big('noAnswer', v.noAnswer, [
        { text: '2 of 5: no answer', size: 40, color: LOST },
        { text: 'a read needs a majority', size: 28 },
      ])}
      {big('bigger', v.bigger, [
        { text: 'term 3 > term 2', size: 46, family: mono, color: GOLD },
        { text: t >= T.stepDown ? 'S3 steps down' : ' ', size: 30, color: INK, weight: 700 },
      ])}
      {big('rolled', v.rolled, [
        { text: 'x=7 rolled back', size: 40, color: LOST },
        { text: v.promised > 0.5 ? 'never promised to a client' : ' ', size: 28 },
      ])}
      {big('final', v.final, [
        { text: 'one leader per term', size: 38 },
        { text: 'one log', size: 38, color: INK, weight: 800 },
        { text: 'S4 leads term 3', size: 28, color: GOLD, weight: 700 },
      ])}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]);
  const t = v.life;
  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-card`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#222d45" />
          <stop offset="1" stopColor="#141b2b" />
        </linearGradient>
        <radialGradient id={`${ID}-floor`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#1a2540" stopOpacity={0.55} />
          <stop offset="1" stopColor="#1a2540" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={640} cy={290} rx={600} ry={260} fill={`url(#${ID}-floor)`} opacity={clamp01(v.cards * 2)} />
      <Wires v={v} />
      <Wall v={v} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Card key={i} i={i} v={v} t={t} />
      ))}
      <Client v={v} t={t} />
      <Messages t={t} />
      <Centre v={v} t={t} />
    </g>
  );
}
export const vizScene = () => scene;

// The Key-Value Store, chapter 4: the three replicas of user:42 as three big slabs, B, C and D, with the W and R dials
// that set how many must answer — a write, a read, the overlap that makes W + R > N, a miss, and the panel Dynamo ships.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BAD,
  Check,
  CopyCard,
  DIM,
  Dial,
  FONT,
  GOOD,
  INK,
  Label,
  MONO,
  NODE_COLOR,
  NODE_LIGHT,
  Pool,
  Stamp,
  backOut,
  clamp,
  dialShown,
  lerp,
  mix,
  ramp,
  span,
  win,
} from './cast';
import type { NodeId } from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;

const T = {
  coord: voice.on(0, 'B, coordinates'),
  dials: voice.on(0, 'Two dials'),
  w0: voice.on(0, 'W'),
  r0: voice.on(0, 'R'),
  e0: voice.end(0),
  l1: voice.at(1),
  confirm: voice.on(1, 'confirm a write'),
  askRead: voice.on(1, 'you ask before'),
  e1: voice.end(1),
  l2: voice.at(2),
  wTwo: voice.on(2, 'W at two'),
  goes: voice.on(2, 'goes out to all three'),
  twoConf: voice.on(2, 'two confirmations'),
  e2: voice.end(2),
  bConf: voice.on(3, 'B'),
  cConf: voice.on(3, 'C confirm'),
  done: voice.on(3, 'done is declared'),
  dNot: voice.on(3, 'D has not'),
  stale: voice.on(3, 'stale replica'),
  e3: voice.end(3),
  l4: voice.at(4),
  rTwo: voice.on(4, 'R at two'),
  asks: voice.on(4, 'asks all three'),
  twoReply: voice.on(4, 'two reply'),
  dOld: voice.on(4, 'D says old'),
  cNew: voice.on(4, 'C says new'),
  clocks: voice.on(4, 'vector clocks'),
  seen: voice.on(4, 'has seen all'),
  ancestor: voice.on(4, 'ancestor'),
  wins: voice.on(4, 'the new wins'),
  e4: voice.end(4),
  l5: voice.at(5),
  writing: voice.on(5, 'two replicas writing'),
  reading: voice.on(5, 'two reading'),
  share: voice.on(5, 'share at least one node'),
  e5: voice.end(5),
  strict: voice.on(6, 'strict quorum'),
  wPlus: voice.on(6, 'W plus R'),
  greater: voice.on(6, 'greater than N'),
  e6: voice.end(6),
  l7: voice.at(7),
  crank: voice.on(7, 'Crank W to three'),
  every: voice.on(7, 'every write'),
  slowest: voice.on(7, 'slowest machine'),
  latency: voice.on(7, 'write latency'),
  e7: voice.end(7),
  l8: voice.at(8),
  rOne: voice.on(8, 'R of one'),
  single: voice.on(8, 'any single replica'),
  strong: voice.on(8, 'strong consistency'),
  e8: voice.end(8),
  l9: voice.at(9),
  both: voice.on(9, 'both dials down to one'),
  wWait: voice.on(9, 'Writes barely wait'),
  rAsk: voice.on(9, 'reads barely ask'),
  miss: voice.on(9, 'miss each other'),
  e9: voice.end(9),
  l10: voice.at(10),
  lands: voice.on(10, 'write lands on B alone'),
  asksD: voice.on(10, 'the read asks D'),
  yesterday: voice.on(10, "yesterday's value"),
  eventually: voice.on(10, 'reads will eventually see it'),
  e10: voice.end(10),
  l11: voice.at(11),
  cap: voice.on(11, 'C-A-P theorem'),
  partitions: voice.on(11, 'network partitions'),
  perfC: voice.on(11, 'perfect consistency'),
  perfA: voice.on(11, 'perfect availability'),
  choose: voice.on(11, 'choose your loss'),
  e11: voice.end(11),
  pick: voice.on(12, 'pick'),
  exposes: voice.on(12, 'exposes'),
  nN: voice.on(12, 'N'),
  dialsIn: voice.on(12, 'dials in the loss'),
};

// ───────────────────────── geometry ─────────────────────────

const IDS: NodeId[] = ['B', 'C', 'D'];
const SX: Record<string, number> = { B: 520, C: 760, D: 1000 };
const S_TOP = 172;
const S_BOT = 442;
const S_W = 200;
const CARD_Y = 330;
const R1 = 84; // first readout row
const R2 = 140; // second readout row
const UNDER = 488; // labels under the slabs
const CLIENT = { x: 330, y: 74 };
const DIAL_W = { x: 180, y: 210 };
const DIAL_R = { x: 180, y: 410 };
const PANEL_DIAL = { N: { x: 400, y: 320 }, W: { x: 640, y: 320 }, R: { x: 880, y: 320 } };
const WRITE_C = '#7dd3fc';
const READ_C = '#d8b4fe';

/** A card's path from one point to another, arching over the slabs. */
function arc(ax: number, ay: number, bx: number, by: number, u: number, lift = 150) {
  const mx = (ax + bx) / 2;
  const my = Math.min(ay, by) - lift;
  const m = 1 - u;
  return { x: m * m * ax + 2 * m * u * mx + u * u * bx, y: m * m * ay + 2 * m * u * my + u * u * by };
}

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  // the dials: values 0 (blank) to 3
  const w = tl.channel('w', 0);
  const r = tl.channel('r', 0);
  const n = tl.channel('n', 0);
  tl.tween(w, 2, { at: T.wTwo, dur: 0.8, ease: ease.move });
  tl.tween(r, 2, { at: T.rTwo, dur: 0.8, ease: ease.move });
  tl.tween(w, 3, { at: T.crank, dur: 0.8, ease: ease.pop });
  tl.tween(r, 1, { at: T.rOne, dur: 0.8, ease: ease.move });
  tl.tween(w, 1, { at: T.both, dur: 1.0, ease: ease.move });
  // the choice: needles swing between the two corners, then settle on the common setting
  tl.tween(w, 3, { at: T.choose, dur: 0.6, ease: ease.move });
  tl.tween(r, 1, { at: T.choose, dur: 0.6, ease: ease.move });
  tl.tween(w, 1, { at: T.choose + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(n, 3, { at: T.dialsIn, dur: 0.8, ease: ease.move });
  tl.tween(w, 2, { at: T.dialsIn, dur: 0.8, ease: ease.move });
  tl.tween(r, 2, { at: T.dialsIn, dur: 0.8, ease: ease.move });
  return { tl, clock, w, r, n };
}
const scene = buildScene();

// ───────────────────────── render ─────────────────────────

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const w = s.get(scene.w);
  const r = s.get(scene.r);
  const nVal = s.get(scene.n);

  const slabIn = (i: number) => ramp(t, 0.1 + i * 0.25, 0.8, backOut);
  const crown = ramp(t, T.coord, 0.6, backOut) * (1 - ramp(t, T.l11, 0.6));
  const away = ramp(t, T.pick, 2.0); // slabs leave for the panel
  const panel = ramp(t, T.pick + 2.3, 1.0);

  // ── values on the slabs
  const bV = t >= T.lands + 0.6 ? 'v3' : t >= T.goes ? 'v2' : 'v1';
  const cV = t >= T.goes + 1.1 ? 'v2' : 'v1';
  const dLand = ramp(t, T.l5, 0.8);
  const dLate = ramp(t, T.eventually, 2.0);
  const dV = dLate >= 1 ? 'v3' : dLand >= 1 ? 'v2' : 'v1';

  // ── checks (confirmations)
  const chk = (id: NodeId) => {
    if (id === 'B') return win(t, T.bConf, T.l4, 0.4, 0.4);
    if (id === 'C') return win(t, T.cConf, T.l4, 0.4, 0.4);
    return 0;
  };
  const latChk = (id: NodeId) => {
    const done = id === 'B' ? T.every + 0.5 : id === 'C' ? T.every + 1.1 : T.latency - 0.2;
    return win(t, done, T.l8, 0.3, 0.4);
  };

  // ── outlines (write set, read set)
  const wSet = win(t, T.writing, T.wPlus, 0.5, 0.5);
  const rSet = win(t, T.reading, T.wPlus, 0.5, 0.5);
  const both = ramp(t, T.share, 0.5) * (1 - ramp(t, T.wPlus, 0.5));
  const wOne = win(t, T.wWait, T.e10, 0.5, 0.6);
  const rOne = win(t, T.rAsk, T.e10, 0.5, 0.6);
  const apart = ramp(t, T.miss, 0.8);

  // ── latency bars (line 7)
  const barOp = win(t, T.every - 0.3, T.l8, 0.3, 0.5);
  const barP = (id: NodeId) => {
    const dur = id === 'B' ? 0.5 : id === 'C' ? 1.1 : T.latency - 0.2 - T.every;
    return ramp(t, T.every, dur, (u) => u);
  };

  // ── partition break (line 11)
  const breakOp = win(t, T.partitions, T.pick + 0.4, 0.3, 0.6);

  const glowC = Math.max(both, 0);

  const slab = (id: NodeId, i: number): ReactNode => {
    const inK = slabIn(i);
    if (inK <= 0) return null;
    const x = SX[id];
    const big = id === 'B' ? 1 + crown * 0.06 : 1;
    const op = clamp(inK) * (1 - away);
    if (op <= 0) return null;
    const scl = big * (1 - away * 0.6) * (0.85 + 0.15 * clamp(inK));
    const cy = (S_TOP + S_BOT) / 2;
    const fill = mix('#101626', NODE_COLOR[id], 0.42);
    const edge = NODE_LIGHT[id];
    const v = id === 'B' ? bV : id === 'C' ? cV : dV;
    const stale = id === 'D' ? (t >= T.dNot && t < T.l5 + 0.4 ? 0.8 : 0) + (t >= T.yesterday && dLate < 1 ? 0.8 : 0) : 0;
    const float = Math.sin(t * 0.9 + i * 1.9) * 3;
    const cGlow = id === 'C' ? glowC : 0;
    return (
      <g key={id} opacity={op} transform={`translate(${x},${cy + float}) scale(${scl}) translate(${-x},${-cy})`}>
        {cGlow > 0 && <rect x={x - S_W / 2 - 18} y={S_TOP - 18} width={S_W + 36} height={S_BOT - S_TOP + 36} rx={34} fill={NODE_LIGHT.C} opacity={0.16 * cGlow} />}
        <rect x={x - S_W / 2 + 4} y={S_TOP + 10} width={S_W} height={S_BOT - S_TOP} rx={24} fill="#04060b" opacity={0.5} />
        <rect x={x - S_W / 2} y={S_TOP} width={S_W} height={S_BOT - S_TOP} rx={24} fill={fill} stroke={edge} strokeWidth={3} />
        <rect x={x - S_W / 2 + 10} y={S_TOP + 8} width={S_W - 20} height={60} rx={16} fill="#ffffff" opacity={0.06} />
        <text x={x} y={S_TOP + 76} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={64} fill={INK}>
          {id}
        </text>
        <CopyCard x={x} y={CARD_Y} v={v} scale={1.45} stale={stale} />
        {id === 'B' && crown > 0 && (
          <g transform={`translate(${x},${S_TOP - 6}) scale(${crown})`}>
            <path d="M-30,8 L-34,-22 L-16,-6 L0,-30 L16,-6 L34,-22 L30,8 Z" fill="#f5d061" stroke="#7a5a10" strokeWidth={2} strokeLinejoin="round" />
          </g>
        )}
        {barOp > 0 && (
          <g opacity={barOp}>
            <rect x={x - 80} y={S_BOT - 50} width={160} height={20} rx={10} fill="#0b1020" stroke="#56627a" strokeWidth={2} />
            <rect x={x - 80} y={S_BOT - 50} width={160 * barP(id)} height={20} rx={10} fill={id === 'D' ? '#f5b971' : WRITE_C} />
          </g>
        )}
      </g>
    );
  };

  // ── flights
  const flights: ReactNode[] = [];
  // line 2: v2 goes out from B to C and D
  if (t >= T.goes && t < T.l5 + 0.9) {
    const uc = ramp(t, T.goes, 1.1);
    if (uc < 1) {
      const p = arc(SX.B, CARD_Y, SX.C, CARD_Y, uc);
      flights.push(<CopyCard key="toC" x={p.x} y={p.y} v="v2" scale={1.2} trail={{ dx: 1, dy: 0, len: 60 }} />);
    }
    // D's copy is slow: it hangs above D until line 5, then drops in
    const hang = { x: SX.D + 34 + Math.sin(t * 1.3) * 6, y: S_TOP - 40 + Math.sin(t * 0.9) * 4 };
    if (dLand < 1) {
      const u1 = ramp(t, T.goes, 2.4);
      const p1 = arc(SX.B, CARD_Y, hang.x, hang.y, u1, 120);
      const p = dLand > 0 ? { x: lerp(hang.x, SX.D, dLand), y: lerp(hang.y, CARD_Y, dLand) } : p1;
      flights.push(<CopyCard key="toD" x={p.x} y={p.y} v="v2" scale={1.2} opacity={0.62 + 0.38 * dLand} />);
    }
  }
  // line 4: the read — asks out, replies back
  const askOp = win(t, T.asks, T.twoReply + 0.6, 0.2, 0.4);
  if (askOp > 0) {
    const u = ramp(t, T.asks, 0.9);
    IDS.forEach((id) => {
      if (id === 'B') return;
      const p = arc(SX.B, S_TOP - 10, SX[id], S_TOP - 10, u, 70);
      flights.push(<circle key={`ask${id}`} cx={p.x} cy={p.y} r={9} fill={READ_C} opacity={askOp} />);
    });
  }
  // replies as cards in the compare zone
  const COMP_Y = 112;
  const oldX = 600;
  const newX = 800;
  const oldU = ramp(t, T.dOld, 0.9);
  const newU = ramp(t, T.cNew, 0.9);
  const strike = ramp(t, T.wins, 0.4);
  const toClient = ramp(t, T.wins + 0.2, 1.0);
  const compOp = 1 - ramp(t, T.e4 + 0.2, 0.5);
  if (oldU > 0 && compOp > 0) {
    const p = arc(SX.D, CARD_Y, oldX, COMP_Y, oldU, 60);
    flights.push(
      <g key="old" opacity={compOp * (1 - ramp(t, T.wins + 0.5, 0.6))}>
        <CopyCard x={p.x} y={p.y} v="v1" scale={1.1} stale={0.5} />
        {strike > 0 && <line x1={oldX - 50} y1={COMP_Y + 26} x2={oldX - 50 + 210 * strike} y2={COMP_Y - 26} stroke={BAD} strokeWidth={6} strokeLinecap="round" />}
      </g>,
    );
  }
  if (newU > 0 && compOp > 0) {
    const base = arc(SX.C, CARD_Y, newX, COMP_Y, newU, 60);
    const p = toClient > 0 ? arc(newX, COMP_Y, CLIENT.x + 70, CLIENT.y, toClient, 30) : base;
    flights.push(<CopyCard key="new" x={p.x} y={p.y} v="v2" scale={1.1} opacity={compOp} />);
  }
  const tagOp = win(t, T.clocks, T.e4 + 0.2, 0.4, 0.5);
  // line 8: one read to C, v2 back to the client
  const r8 = ramp(t, T.rOne + 0.2, 0.8);
  const r8back = ramp(t, T.single, 1.0);
  const r8Op = win(t, T.rOne + 0.2, T.e8, 0.2, 0.5);
  if (r8Op > 0) {
    if (r8back <= 0) {
      const p = arc(CLIENT.x + 40, CLIENT.y + 20, SX.C, S_TOP - 10, r8, 20);
      flights.push(<circle key="r8" cx={p.x} cy={p.y} r={9} fill={READ_C} opacity={r8Op} />);
    } else {
      const p = arc(SX.C, CARD_Y, CLIENT.x + 70, CLIENT.y, r8back, 40);
      flights.push(<CopyCard key="r8c" x={p.x} y={p.y} v="v2" scale={1.1} opacity={r8Op} />);
      if (r8back >= 1) flights.push(<Check key="r8k" x={CLIENT.x + 120} y={CLIENT.y - 14} r={16} opacity={r8Op} />);
    }
  }
  // line 10: the miss
  const w10 = ramp(t, T.lands - 0.2, 0.8);
  if (w10 > 0 && w10 < 1) {
    const p = arc(CLIENT.x + 40, CLIENT.y + 20, SX.B, CARD_Y, w10, 20);
    flights.push(<CopyCard key="w10" x={p.x} y={p.y} v="v3" scale={1.2} />);
  }
  const ask10 = ramp(t, T.asksD, 0.9);
  const ans10 = ramp(t, T.yesterday - 0.4, 1.0);
  const miss10Op = win(t, T.asksD, T.l11, 0.2, 0.5);
  if (miss10Op > 0) {
    if (ans10 <= 0) {
      const p = arc(CLIENT.x + 40, CLIENT.y + 20, SX.D, S_TOP - 10, ask10, 40);
      flights.push(<circle key="a10" cx={p.x} cy={p.y} r={9} fill={READ_C} opacity={miss10Op} />);
    } else {
      const p = arc(SX.D, CARD_Y, CLIENT.x + 70, CLIENT.y + 4, ans10, 60);
      flights.push(<CopyCard key="ans10" x={p.x} y={p.y} v="v2" scale={1.1} stale={0.6} opacity={miss10Op} />);
    }
  }
  if (dLate > 0 && dLate < 1) {
    const p = arc(SX.B, CARD_Y, SX.D, CARD_Y, dLate, 120);
    flights.push(<CopyCard key="late" x={p.x} y={p.y} v="v3" scale={1.2} trail={{ dx: 1, dy: 0, len: 50 }} />);
  }
  const clientOp = Math.max(win(t, T.wins, T.l5 + 0.5, 0.4, 0.5), win(t, T.rOne, T.e8 + 0.2, 0.4, 0.5), win(t, T.l10, T.e10 + 0.3, 0.4, 0.5));

  // ── dials: rise out of B, sit on the left, then join the panel
  const dialIn = ramp(t, T.dials, 1.1);
  const toPanel = ramp(t, T.pick + 1.6, 1.6);
  const dialPos = (home: { x: number; y: number }, pan: { x: number; y: number }) => {
    const x0 = lerp(SX.B, home.x, dialIn);
    const y0 = lerp(CARD_Y, home.y, dialIn);
    return { x: lerp(x0, pan.x, toPanel), y: lerp(y0, pan.y, toPanel) };
  };
  const dw = dialPos(DIAL_W, PANEL_DIAL.W);
  const dr = dialPos(DIAL_R, PANEL_DIAL.R);
  const dialR = lerp(lerp(30, 66, dialIn), 86, toPanel);
  const wLit = Math.max(ramp(t, T.w0, 0.4) * (1 - ramp(t, T.e0 + 0.5, 0.6)), win(t, T.confirm, T.e1, 0.4, 0.6), ramp(t, T.wTwo, 0.4));
  const rLit = Math.max(ramp(t, T.r0, 0.4) * (1 - ramp(t, T.e0 + 0.5, 0.6)), win(t, T.askRead, T.e1, 0.4, 0.6), ramp(t, T.rTwo, 0.4));

  // ── readout words
  const ro = (text: string, a: number, b: number, y: number, o: { size?: number; color?: string; x?: number; weight?: number; font?: string } = {}) => {
    const op = win(t, a, b, 0.45, 0.45);
    if (op <= 0) return null;
    return (
      <Label key={`${text}${a}`} x={o.x ?? 760} y={y} size={o.size ?? 30} color={o.color ?? INK} weight={o.weight ?? 700} font={o.font} opacity={op}>
        {text}
      </Label>
    );
  };
  const confCount = t >= T.cConf ? 2 : t >= T.bConf ? 1 : 0;

  // CAP buttons (line 11)
  const capOp = win(t, T.cap, T.pick + 0.6, 0.5, 0.6);
  const btnC = ramp(t, T.perfC, 0.4);
  const btnA = ramp(t, T.perfA, 0.4);
  const breakX = (SX.B + SX.C) / 2;

  // the panel's readout
  const finalOp = ramp(t, T.dialsIn + 0.6, 0.6);

  return (
    <g>
      <Pool x={760} y={310} rx={560} ry={290} color="#5b7fb5" opacity={1} />

      {/* outlines behind the slabs */}
      {wSet > 0 && <rect x={SX.B - 122} y={S_TOP - 20} width={SX.C - SX.B + 244} height={S_BOT - S_TOP + 30} rx={34} fill={WRITE_C} fillOpacity={0.06} stroke={WRITE_C} strokeWidth={4} opacity={wSet} />}
      {rSet > 0 && <rect x={SX.C - 116} y={S_TOP - 12} width={SX.D - SX.C + 232} height={S_BOT - S_TOP + 28} rx={30} fill={READ_C} fillOpacity={0.06} stroke={READ_C} strokeWidth={4} strokeDasharray="14 8" opacity={rSet} />}
      {wOne > 0 && <rect x={SX.B - 122 - apart * 14} y={S_TOP - 20} width={244} height={S_BOT - S_TOP + 30} rx={34} fill={WRITE_C} fillOpacity={0.06} stroke={WRITE_C} strokeWidth={4} opacity={wOne * (1 - away)} />}
      {rOne > 0 && <rect x={SX.D - 116 + apart * 14} y={S_TOP - 12} width={232} height={S_BOT - S_TOP + 28} rx={30} fill={READ_C} fillOpacity={0.06} stroke={READ_C} strokeWidth={4} strokeDasharray="14 8" opacity={rOne * (1 - away)} />}

      {IDS.map((id, i) => slab(id, i))}

      {/* checks */}
      {IDS.map((id) => {
        const a = Math.max(chk(id), latChk(id));
        if (a <= 0) return null;
        return <Check key={id} x={SX[id] + 76} y={S_TOP + 26} r={22} opacity={a} scale={0.6 + 0.4 * a} />;
      })}

      {/* the partition */}
      {breakOp > 0 && (
        <g opacity={breakOp}>
          <path
            d={`M${breakX},${S_TOP - 40} L${breakX - 14},${S_TOP + 30} L${breakX + 12},${S_TOP + 90} L${breakX - 12},${S_TOP + 160} L${breakX + 14},${S_TOP + 220} L${breakX - 8},${S_BOT + 30}`}
            fill="none"
            stroke={BAD}
            strokeWidth={7}
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={`${ramp(t, T.partitions, 0.6)} 1`}
          />
          <Label x={breakX} y={UNDER + 6} size={28} weight={700} color={BAD}>
            network partition
          </Label>
        </g>
      )}

      {flights}
      {tagOp > 0 && (
        <g opacity={tagOp}>
          <Label x={oldX + 52} y={COMP_Y + 9} anchor="start" size={24} font={MONO} color={DIM} opacity={1 - ramp(t, T.wins + 0.5, 0.6)}>
            (B,1)
          </Label>
          <Label x={newX + 52} y={COMP_Y + 9} anchor="start" size={24} font={MONO} color={INK} opacity={1 - ramp(t, T.wins + 0.2, 0.4)}>
            (B,2)
          </Label>
        </g>
      )}

      {/* the client */}
      {clientOp > 0 && (
        <g opacity={clientOp}>
          <rect x={CLIENT.x - 54} y={CLIENT.y - 22} width={108} height={44} rx={22} fill="#0d1422" stroke={INK} strokeWidth={2.5} />
          <text x={CLIENT.x} y={CLIENT.y + 8} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={24} fill={INK}>
            client
          </text>
        </g>
      )}

      {/* the panel */}
      {panel > 0 && (
        <g opacity={panel}>
          <rect x={250} y={170} width={780} height={300} rx={30} fill="#0c1220" stroke="#4a5a78" strokeWidth={3} />
          <rect x={262} y={180} width={756} height={20} rx={10} fill="#ffffff" opacity={0.04} />
          <Dial x={PANEL_DIAL.N.x} y={PANEL_DIAL.N.y} r={86} name="N" value={nVal} shown={dialShown(nVal)} color={INK} lit={ramp(t, T.nN, 0.4)} opacity={ramp(t, T.nN - 0.2, 0.5)} />
        </g>
      )}
      {/* dials */}
      {dialIn > 0 && (
        <g>
          <Dial x={dw.x} y={dw.y} r={dialR} name="W" value={w} shown={dialShown(w)} color={WRITE_C} lit={wLit} opacity={clamp(dialIn * 2)} />
          <Dial x={dr.x} y={dr.y} r={dialR} name="R" value={r} shown={dialShown(r)} color={READ_C} lit={rLit} opacity={clamp(dialIn * 2)} />
        </g>
      )}

      {/* ── readouts ── */}
      {ro('coordinator: B', T.coord, T.l2, UNDER, { x: SX.B, size: 28 })}
      {ro('N = 3', 0.8, T.l2, UNDER, { x: (SX.C + SX.D) / 2, size: 30 })}
      {ro('W: must confirm a write', T.confirm, T.l2, R1, { color: WRITE_C })}
      {ro('R: must answer a read', T.askRead, T.l2, R2, { color: READ_C })}
      {ro('write, W = 2', T.wTwo, T.bConf, R1, { color: WRITE_C })}
      {ro(confCount === 0 ? 'waits for 2 confirmations' : `confirmations: ${confCount} of 2`, T.twoConf, T.done, R2, { size: 32 })}
      {(() => {
        const op = win(t, T.done, T.l4, 0.3, 0.45);
        if (op <= 0) return null;
        return <Stamp x={760} y={R1 + 4} text="done: 2 of 2" color={GOOD} opacity={op} scale={lerp(1.4, 1, ramp(t, T.done, 0.4))} />;
      })()}
      {ro('a stale replica is allowed', T.stale, T.l4, R2 + 4)}
      {ro('D still shows v1', T.dNot, T.l4, UNDER, { x: SX.D, size: 28, color: '#f5b971' })}
      {ro('read, R = 2', T.rTwo, T.dOld - 0.2, R1, { color: READ_C })}
      {ro('a vector clock is a version record', T.clocks, T.seen, 62, { size: 26 })}
      {ro('(B,2) has seen all that (B,1) saw', T.seen, T.ancestor - 0.1, 62, { size: 28, font: MONO })}
      {ro('(B,1) is an ancestor of (B,2)', T.ancestor, T.e4 + 0.2, 62, { size: 28, font: MONO })}
      {ro('the new wins', T.wins, T.e4 + 0.2, UNDER, { x: SX.C, size: 28, color: GOOD })}
      {ro('write set: B, C', T.writing, T.wPlus, S_TOP - 34, { x: 662, size: 28, color: WRITE_C })}
      {ro('read set: C, D', T.reading, T.wPlus, S_TOP - 34, { x: 935, size: 28, color: READ_C })}
      {ro('C is in both', T.share, T.wPlus, UNDER, { x: SX.C, size: 30, color: NODE_LIGHT.C })}
      {ro('D catches up', T.l5 + 0.2, T.share - 0.2, UNDER, { x: SX.D, size: 28, color: '#f5b971' })}
      {(() => {
        const op = win(t, T.strict, T.l7 + 0.2, 0.4, 0.5);
        if (op <= 0) return null;
        return <Stamp x={1130} y={R1 - 6} text="strict quorum" color={INK} size={24} rot={0} opacity={op} />;
      })()}
      {(() => {
        const op = win(t, T.wPlus, T.e7 + 0.2, 0.3, 0.5);
        if (op <= 0) return null;
        const a = ramp(t, T.wPlus, 0.3);
        const b = ramp(t, voice.on(6, 'R'), 0.3);
        const c = ramp(t, T.greater, 0.3);
        return (
          <text x={760} y={R1 + 18} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={64} fill={INK} stroke="rgba(6,8,14,0.85)" strokeWidth={10} paintOrder="stroke" opacity={op}>
            <tspan fill={WRITE_C} opacity={a}>W</tspan>
            <tspan opacity={b}> + </tspan>
            <tspan fill={READ_C} opacity={b}>R</tspan>
            <tspan opacity={c}>{' > N'}</tspan>
          </text>
        );
      })()}
      {ro('2 + 2 > 3', T.greater, T.crank, UNDER, { size: 40, weight: 800 })}
      {ro('waits for the slowest replica', T.slowest, T.l8, UNDER, { size: 30 })}
      {ro('bar lengths:', T.every, T.l8, S_BOT - 44, { x: 1175, size: 22, color: DIM, weight: 600 })}
      {ro('an example', T.every, T.l8, S_BOT - 16, { x: 1175, size: 22, color: DIM, weight: 600 })}
      {ro('W = 3, R = 1: any replica is fresh', T.single, T.l9, UNDER)}
      {(() => {
        const op = win(t, T.strong, T.l9, 0.3, 0.45);
        if (op <= 0) return null;
        return <Stamp x={760} y={R1 - 2} text="strong consistency" color={GOOD} opacity={op} scale={lerp(1.4, 1, ramp(t, T.strong, 0.4))} />;
      })()}
      {ro('W = 1, R = 1', T.both, T.l10, R1, { size: 34 })}
      {ro('1 + 1 ≤ 3', T.miss, T.l11, UNDER, { size: 40, weight: 800, color: BAD })}
      {ro('write set: B', T.wWait, T.e10, UNDER, { x: SX.B - 30, size: 28, color: WRITE_C })}
      {ro('read set: D', T.rAsk, T.e10, UNDER, { x: SX.D + 30, size: 28, color: READ_C })}
      {ro("customer sees: v2", T.yesterday, T.l11, CLIENT.y + 9, { x: 600, size: 28, color: '#f5b971' })}
      {ro('later: v3 reaches D', T.eventually, T.l11, R1 + 10, { x: 960, size: 30, color: GOOD })}

      {/* CAP buttons */}
      {capOp > 0 && (
        <g opacity={capOp}>
          {[
            ['consistent', 600, btnC],
            ['available', 920, btnA],
          ].map(([label, x, lit]) => (
            <g key={label as string} transform={`translate(${x as number},${R1 - 4})`}>
              <rect x={-118} y={-30} width={236} height={60} rx={30} fill={mix('#0d1422', '#1e3a5f', lit as number)} stroke={mix('#56627a', '#9fc4ff', lit as number)} strokeWidth={3} />
              <text y={10} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill={INK}>
                {label as string}
              </text>
            </g>
          ))}
          {ro('pick: consistent or available', T.choose - 0.2, T.pick + 0.6, R1 + 68, { size: 28 })}
        </g>
      )}

      {finalOp > 0 && (
        <g opacity={finalOp}>
          <Label x={640} y={104} size={48} weight={800}>
            (N, W, R) = (3, 2, 2)
          </Label>
          <Label x={640} y={146} size={28} color={DIM}>
            a common Dynamo setting
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

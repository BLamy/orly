// Linux in a Tab, chapter 2: one long glass tube from the guest, through slirp, out a provider door, until the tab is the node.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CastDefs,
  Cross,
  DIM,
  Glow,
  HOT,
  HOT_LIT,
  INK,
  KeyIcon,
  Label,
  Node,
  PEER,
  PEER_LIT,
  RIGHT,
  SOFT,
  StageLight,
  TAB,
  TAB_LIT,
  TROUBLE,
  TabFrame,
  Tag,
  Tick,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  prog,
  rgba,
  smooth,
  vis,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'wasm-vm-internals-2';

// ---------------------------------------------------------------------------- geometry
const TABF = { x: 56, y: 214, w: 224, h: 196 };
const TY = 312; // tube centre line
const TR = 26; // tube radius
const T0 = TABF.x + TABF.w; // tube start
const SX = 600; // slirp
const JX = 930; // junction
const DOOR_X = 1110;
const DOOR_W = 150;
const DOOR_H = 76;
const DOOR_Y = [150, 300, 450];
const RING = { x: 1075, y: 330, r: 118 };
const RING_PEERS = [-60, 0, 60, 120, 200];
const NODE_A = 180; // the browser node sits on the ring facing the tube
const ringAt = (a: number) => ({ x: RING.x + RING.r * Math.cos((a * Math.PI) / 180), y: RING.y + RING.r * Math.sin((a * Math.PI) / 180) });
const FRAMES = [
  { name: 'OPEN', said: 'Open a stream' },
  { name: 'DATA', said: 'send data' },
  { name: 'WINDOW', said: 'grant window' },
  { name: 'SHUTDOWN_WR', said: 'half-close' },
  { name: 'CLOSE', said: 'close,' },
  { name: 'RST', said: 'reset' },
];
const LANES = [-15, -5, 5, 15];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the guest asks for an address
  const tube = prog(tl, 'tube', 0.05, 1.4, ease.draw);
  const tab = vis(tl, 'tab', 0.0, undefined, 0.5);
  const stock = vis(tl, 'stock', voice.on(0, 'unmodified'), voice.at(1), 0.5, 0.5);
  const nic = prog(tl, 'nic', voice.on(0, 'ordinary network'), 0.9, ease.move);
  const ask = prog(tl, 'ask', voice.on(0, 'asks'), 1.6, ease.move);
  const askL = vis(tl, 'askL', voice.on(0, 'asks'), voice.at(1) + 0.4, 0.4, 0.5);
  const addr = prog(tl, 'addr', voice.on(0, 'ten'), 1.6, ease.move);
  const idea = vis(tl, 'idea', voice.on(0, 'no idea'), voice.at(1) + 0.4, 0.5, 0.5);

  // 1 — slirp
  const slirp = vis(tl, 'slirp', voice.on(1, 'slirp'), undefined, 0.6);
  const slirpSub = vis(tl, 'slirpSub', voice.on(1, 'complete'), voice.at(2), 0.5, 0.5);
  const gw = vis(tl, 'gw', voice.on(1, 'gateway'), voice.at(2) + 0.3, 0.5, 0.5);
  const ns = vis(tl, 'ns', voice.on(1, 'name server'), voice.at(2) + 0.3, 0.5, 0.5);
  const flows = prog(tl, 'flows', voice.on(1, 'table'), 1.2, ease.linear);
  const flowsV = vis(tl, 'flowsV', voice.on(1, 'table'), voice.at(2) + 0.3, 0.4, 0.5);
  const noTap = prog(tl, 'noTap', voice.on(1, 'tap device'), 0.6, ease.enter);
  const noRoot = prog(tl, 'noRoot', voice.on(1, 'privileged'), 0.6, ease.enter);
  const privV = vis(tl, 'privV', voice.on(1, 'tap device'), voice.at(2) + 0.3, 0.4, 0.5);

  // 2 — packets end here
  const pkt = prog(tl, 'pkt', voice.on(2, 'guest packets') - 0.4, 1.1, ease.move);
  const unwrap = prog(tl, 'unwrap', voice.on(2, 'end here'), 0.9, ease.move);
  const endL = vis(tl, 'endL', voice.on(2, 'end here'), voice.at(3) - 0.2, 0.4, 0.5);
  const raw = prog(tl, 'raw', voice.on(2, 'Nothing') - 0.3, 1.2, ease.move);
  const rawV = vis(tl, 'rawV', voice.on(2, 'Nothing') - 0.3, voice.on(2, 'connection') - 0.2, 0.3, 0.4);
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(2, 'unwrapped'), dur: 1.0, ease: ease.move });
  tl.tween(card, 2, { at: voice.on(3, 'choice'), dur: 1.2, ease: ease.move });
  tl.tween(card, 3, { at: voice.at(4) - 0.3, dur: 0.6, ease: ease.move });
  const hostL = vis(tl, 'hostL', voice.on(2, 'one host'), voice.at(4) - 0.3, 0.5, 0.5);

  // 3 — three doors
  const doors = prog(tl, 'doors', voice.on(3, 'provider'), 0.8, ease.enter);
  const d1 = prog(tl, 'd1', voice.on(3, 'Offline'), 0.6, ease.enter);
  const d2 = prog(tl, 'd2', voice.on(3, 'Relay'), 0.8, ease.move);
  const d3 = prog(tl, 'd3', voice.on(3, 'Tailscale'), 0.8, ease.move);
  const worker = vis(tl, 'worker', voice.on(3, 'Worker'), undefined, 0.5);
  const nodeOn = vis(tl, 'nodeOn', voice.on(3, 'node'), undefined, 0.5);
  const desc = vis(tl, 'desc', voice.on(3, 'Offline'), voice.on(4, 'framed'), 0.4, 0.5);

  // 4 — frames
  const framed = vis(tl, 'framed', voice.on(4, 'framed'), voice.at(5), 0.5, 0.5);
  const fr = FRAMES.map((f, k) => prog(tl, `fr${k}`, voice.on(4, f.said), 0.4, ease.enter));
  const same = vis(tl, 'same', voice.on(4, 'Same frames'), voice.at(5), 0.5, 0.5);
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.on(4, 'swappable'), dur: 0.9, ease: ease.move });
  tl.tween(swap, 0, { at: voice.end(4) + 0.3, dur: 0.9, ease: ease.move });

  // 5 — window credit
  const lanes = vis(tl, 'lanes', voice.on(5, 'Window credit'), voice.at(6) - 0.2, 0.7, 0.6);
  const credit = tl.channel('credit', 0);
  tl.tween(credit, 1, { at: voice.on(5, 'two hundred'), dur: 0.6, ease: ease.enter });
  tl.tween(credit, 0, { at: voice.on(5, 'stops reading'), dur: voice.on(5, 'stalls') - voice.on(5, 'stops reading') + 0.2, ease: ease.linear });
  const gauge = vis(tl, 'gauge', voice.on(5, 'two hundred'), voice.at(6) - 0.2, 0.5, 0.6);
  const stall = prog(tl, 'stall', voice.on(5, 'stalls'), 0.4, ease.enter);
  const bounded = vis(tl, 'bounded', voice.on(5, 'bounded'), voice.at(6) - 0.2, 0.4, 0.6);
  const others = vis(tl, 'others', voice.on(5, 'every other'), voice.at(6) - 0.2, 0.4, 0.6);

  // 6 — names
  const q = tl.channel('q', 0);
  tl.tween(q, 1, { at: voice.on(6, 'asks'), dur: voice.on(6, 'three') - voice.on(6, 'asks') + 0.6, ease: ease.move });
  tl.tween(q, 2, { at: voice.on(6, 'asking'), dur: 1.2, ease: ease.move });
  tl.tween(q, 3, { at: voice.on(6, 'private'), dur: 1.4, ease: ease.move });
  const qV = vis(tl, 'qV', voice.on(6, 'asks'), voice.at(7) - 0.2, 0.4, 0.5);
  const ns2 = vis(tl, 'ns2', voice.on(6, 'ten'), voice.at(7) - 0.2, 0.5, 0.5);
  const priv = vis(tl, 'priv', voice.on(6, 'private'), voice.at(7) - 0.2, 0.5, 0.5);
  const never = vis(tl, 'never', voice.on(6, 'never heard'), voice.at(7) - 0.2, 0.5, 0.5);

  // 7 — exit node or a clean timeout
  const exit = vis(tl, 'exit', voice.on(7, 'exit node'), voice.at(8) - 0.2, 0.6, 0.5);
  const net = prog(tl, 'net', voice.on(7, 'public internet'), 0.9, ease.draw);
  const apk = vis(tl, 'apk', voice.on(7, 'package'), voice.on(7, 'Pick none'), 0.4, 0.4);
  const none = prog(tl, 'none', voice.on(7, 'Pick none'), 0.6, ease.move);
  const tick = prog(tl, 'tick', voice.on(7, 'connection'), voice.on(7, 'fails') - voice.on(7, 'connection'), ease.linear);
  const failed = vis(tl, 'failed', voice.on(7, 'fails'), voice.at(8) - 0.2, 0.3, 0.5);
  const timeoutL = vis(tl, 'timeoutL', voice.on(7, 'timeout'), voice.at(8) - 0.2, 0.4, 0.5);

  // 8 — the tab is the node
  const ringM = prog(tl, 'ringM', voice.on(8, 'identity'), 1.4, ease.move);
  const fly = prog(tl, 'fly', voice.on(8, 'tab itself'), 1.2, ease.move);
  const named = vis(tl, 'named', voice.on(8, 'named node'), undefined, 0.5);
  const key = vis(tl, 'key', voice.on(8, 'own key'), voice.at(11) - 0.2, 0.5, 0.5);
  const noBack = prog(tl, 'noBack', voice.on(8, 'impersonates'), 0.6, ease.enter);
  const noBackV = vis(tl, 'noBackV', voice.on(8, 'backend') - 0.1, voice.at(9) + 0.4, 0.4, 0.5);
  const hidden = vis(tl, 'hidden', voice.on(8, 'credential'), voice.at(9) + 0.4, 0.5, 0.5);

  // 9 — the ACL test
  const acl = vis(tl, 'acl', voice.on(9, 'Deny'), voice.at(10) - 0.2, 0.5, 0.5);
  const deny = prog(tl, 'deny', voice.on(9, 'Deny'), 0.5, ease.enter);
  const allow = prog(tl, 'allow', voice.on(9, 'relay allowed'), 0.5, ease.enter);
  const probe = prog(tl, 'probe', voice.on(9, 'If anything'), 1.2, ease.move);
  const refuted = vis(tl, 'refuted', voice.on(9, 'refuted'), voice.at(10) - 0.2, 0.4, 0.5);
  const testable = vis(tl, 'testable', voice.on(9, 'testable'), voice.on(9, 'Deny'), 0.4, 0.4);

  // 10 — 25 MB, fetched only when chosen
  const rt = vis(tl, 'rt', voice.on(10, 'Tailscale runtime'), voice.at(11) - 0.2, 0.6, 0.5);
  const mb25 = vis(tl, 'mb25', voice.on(10, 'twenty-five'), voice.at(11) + 0.6, 0.5, 0.5);
  const pull = prog(tl, 'pull', voice.on(10, 'choose'), 1.2, ease.move);
  const neverReq = vis(tl, 'neverReq', voice.on(10, 'Relay and offline'), voice.at(11) - 0.2, 0.5, 0.5);

  // 11 — the clean frame
  const fin1 = vis(tl, 'fin1', voice.on(11, 'ordinary network'), undefined, 0.5);
  const fin2 = vis(tl, 'fin2', voice.on(11, 'no privileges'), undefined, 0.5);
  const fin3 = vis(tl, 'fin3', voice.on(11, 'real node'), undefined, 0.5);
  const next = vis(tl, 'next', voice.on(11, 'Next'), undefined, 0.5);

  return {
    tl, clock, tube, tab, stock, nic, ask, askL, addr, idea, slirp, slirpSub, gw, ns, flows, flowsV, noTap, noRoot, privV,
    pkt, unwrap, endL, raw, rawV, card, hostL, doors, d1, d2, d3, worker, nodeOn, desc, framed, fr, same, swap, lanes, credit,
    gauge, stall, bounded, others, q, qV, ns2, priv, never, exit, net, apk, none, tick, failed, timeoutL, ringM, fly,
    named, key, noBack, noBackV, hidden, acl, deny, allow, probe, refuted, testable, rt, mb25, pull, neverReq, fin1, fin2,
    fin3, next,
  };
}
const scene = buildScene();
type Ch = Parameters<SceneState['get']>[0];

// ---------------------------------------------------------------------------- drawing helpers
function Tube({ x0, x1, y, r, p, uid }: { x0: number; x1: number; y: number; r: number; p: number; uid: string }) {
  const x = lerp(x0, x1, clamp01(p));
  if (x - x0 < 1) return null;
  return (
    <g>
      <rect x={x0} y={y - r - 6} width={x - x0} height={2 * r + 12} rx={r + 6} fill="#060b10" opacity={0.7} />
      <rect x={x0} y={y - r} width={x - x0} height={2 * r} rx={r} fill={`url(#${uid}-glass)`} stroke={rgba(TAB_LIT, 0.45)} strokeWidth={1.5} />
      <rect x={x0 + 10} y={y - r + 5} width={Math.max(0, x - x0 - 20)} height={5} rx={2.5} fill="rgba(220,245,255,0.22)" />
    </g>
  );
}

function Branch({ x0, y0, x1, y1, r, op, color = TAB_LIT }: { x0: number; y0: number; x1: number; y1: number; r: number; op: number; color?: string }) {
  if (op <= 0.01) return null;
  const d = `M${x0},${y0} C${x0 + 70},${y0} ${x1 - 70},${y1} ${x1},${y1}`;
  return (
    <g opacity={op}>
      <path d={d} fill="none" stroke="#0d1820" strokeWidth={r * 2 + 4} strokeLinecap="round" />
      <path d={d} fill="none" stroke={rgba(color, 0.35)} strokeWidth={r * 2} strokeLinecap="round" />
      <path d={d} fill="none" stroke="rgba(220,245,255,0.18)" strokeWidth={3} strokeLinecap="round" transform={`translate(0,${-r * 0.5})`} />
    </g>
  );
}

const branchPt = (y1: number, u: number) => {
  // cubic from (JX,TY) to (DOOR_X - DOOR_W/2, y1)
  const x0 = JX;
  const x1 = DOOR_X - DOOR_W / 2;
  const p0 = [x0, TY];
  const p1 = [x0 + 70, TY];
  const p2 = [x1 - 70, y1];
  const p3 = [x1, y1];
  const m = 1 - u;
  return {
    x: m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0],
    y: m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1],
  };
};

function Door({ x, y, open, label, color, op, shut = false }: { x: number; y: number; open: number; label: string; color: string; op: number; shut?: boolean }) {
  if (op <= 0.01) return null;
  const w = DOOR_W;
  const h = DOOR_H;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const sw = open * 0.75; // panel swing
  return (
    <g opacity={op}>
      <rect x={x0 - 6} y={y0 - 6} width={w + 12} height={h + 12} rx={10} fill="#0c141b" stroke={rgba(color, 0.6)} strokeWidth={2} />
      <rect x={x0} y={y0} width={w} height={h} rx={6} fill={open > 0.05 ? rgba(color, 0.22) : '#141d25'} />
      <path d={`M${x0},${y0} L${x0 + w * (1 - sw)},${y0 + h * 0.08 * sw} L${x0 + w * (1 - sw)},${y0 + h - h * 0.08 * sw} L${x0},${y0 + h} Z`} fill={shut ? '#2a333c' : mix('#26323c', color, 0.25)} stroke={rgba(color, 0.7)} strokeWidth={1.5} />
      <text x={x} y={y + 9} fontSize={26} fontWeight={700} fill={INK} textAnchor="middle" fontFamily="inherit" stroke="rgba(6,10,18,0.85)" strokeWidth={4} paintOrder="stroke">
        {label}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const g = (ch: unknown) => s.get(ch as Ch) as number;
  const t = g(scene.clock);
  const parts: ReactNode[] = [];
  const add = (n: ReactNode) => parts.push(n);
  const ringM = g(scene.ringM);
  const swap = g(scene.swap);
  const doorsP = g(scene.doors) * (1 - ringM);
  const doorY = [DOOR_Y[0], lerp(DOOR_Y[1], DOOR_Y[2], swap), lerp(DOOR_Y[2], DOOR_Y[1], swap)];
  const tubeP = g(scene.tube);
  const slirpV = g(scene.slirp);
  const lanesV = g(scene.lanes);
  const fly = g(scene.fly);

  // ------------------------------------------------ tube and branches
  add(<Tube key="tube" x0={T0 - 4} x1={JX + 8} y={TY} r={TR} p={tubeP} uid={UID} />);
  const branchOp = [g(scene.d1), g(scene.d2), g(scene.d3)];
  [0, 1, 2].forEach((k) => {
    const op = doorsP * (0.35 + 0.65 * branchOp[k]);
    if (k === 0) add(<Branch key={`br${k}`} x0={JX} y0={TY} x1={DOOR_X - DOOR_W / 2} y1={doorY[k]} r={10} op={op} color={DIM} />);
    else add(<Branch key={`br${k}`} x0={JX} y0={TY} x1={DOOR_X - DOOR_W / 2} y1={doorY[k]} r={10} op={op} />);
  });
  // when the doors become the ring, one branch runs straight to the node
  if (ringM > 0.01) {
    const n = ringAt(NODE_A);
    add(<Branch key="brN" x0={JX} y0={TY} x1={n.x} y1={n.y} r={10} op={ringM} color={TAB_LIT} />);
  }

  // the slow life: faint data dots drifting down the tube while the network is up
  {
    const dots: ReactNode[] = [];
    const on = clamp01(tubeP * 2 - 1) * (1 - lanesV);
    for (let k = 0; k < 14; k++) {
      const u = (t * 0.07 + k / 14) % 1;
      const x = lerp(T0 + 10, JX, u);
      if (slirpV < 0.5 && x > SX - 60) continue;
      dots.push(<circle key={k} cx={x} cy={TY + Math.sin(k * 1.7) * 9} r={2.4} fill={TAB_LIT} opacity={on * 0.5 * Math.sin(u * Math.PI)} />);
    }
    add(<g key="drift">{dots}</g>);
  }

  // ------------------------------------------------ 5 — lanes and window credit
  if (lanesV > 0.01) {
    const stall = g(scene.stall);
    const cr = g(scene.credit);
    const beads: ReactNode[] = [];
    LANES.forEach((dy, li) => {
      const stalled = li === 1;
      for (let k = 0; k < 7; k++) {
        let u = (t * 0.16 + k / 7 + li * 0.13) % 1;
        if (stalled && stall > 0) {
          const frozen = ((voice.on(5, 'stalls') * 0.16 + k / 7 + li * 0.13) % 1);
          u = frozen;
        }
        const x = lerp(SX + 70, JX - 6, u);
        beads.push(<rect key={`${li}-${k}`} x={x - 7} y={TY + dy - 3} width={14} height={6} rx={3} fill={stalled ? mix(TAB_LIT, TROUBLE, stall) : TAB_LIT} opacity={lanesV * 0.9} />);
      }
      beads.push(<line key={`ln${li}`} x1={SX + 60} x2={JX} y1={TY + dy} y2={TY + dy} stroke={stalled ? mix(TAB_LIT, TROUBLE, stall) : rgba(TAB_LIT, 0.3)} strokeWidth={stalled ? 1.5 : 1} opacity={lanesV} />);
    });
    add(<g key="lanes">{beads}</g>);
    const gv = g(scene.gauge);
    if (gv > 0.01) {
      const gx = 690;
      const gy = 186;
      const w = 210;
      add(
        <g key="gauge" opacity={gv}>
          <line x1={gx + w / 2} y1={gy + 22} x2={gx + w / 2} y2={TY - 5} stroke={mix(TAB_LIT, TROUBLE, g(scene.stall))} strokeWidth={2} strokeDasharray="4 4" />
          <rect x={gx} y={gy - 8} width={w} height={30} rx={8} fill="#0f1820" stroke={SOFT} strokeWidth={1.5} />
          <rect x={gx + 4} y={gy - 4} width={(w - 8) * cr} height={22} rx={5} fill={mix(TROUBLE, TAB_LIT, clamp01(cr * 3))} />
          <Label x={gx + w / 2} y={gy - 24} text="256 KB credit per stream" size={28} />
          <Label x={gx + w + 20} y={gy + 15} text={cr < 0.02 ? 'stalled' : ''} size={26} color={TROUBLE} anchor="start" />
        </g>,
      );
    }
    add(<Label key="bounded" x={SX + 195} y={TY + 150} text="memory it can pin: bounded" size={24} color={SOFT} opacity={g(scene.bounded)} />);
    add(<Label key="others" x={SX + 195} y={TY + 184} text="every other stream keeps flowing" size={24} color={TAB_LIT} opacity={g(scene.others)} />);
  }

  // ------------------------------------------------ the guest's tab
  {
    const tv = g(scene.tab);
    const idea = g(scene.idea);
    const glow = Math.max(bump(idea), fly > 0 && fly < 1 ? bump(fly) : 0);
    add(<Glow key="tabglow" uid={UID} kind="gTab" x={TABF.x + TABF.w / 2} y={TABF.y + TABF.h / 2} r={200} opacity={glow * 0.9} />);
    add(
      <TabFrame key="tab" uid={UID} x={TABF.x} y={TABF.y} w={TABF.w} h={TABF.h} opacity={tv} stroke={TAB_LIT}>
        <rect x={TABF.x + 14} y={TABF.y + 48} width={TABF.w - 28} height={TABF.h - 62} rx={6} fill="#061015" />
        <text x={TABF.x + 26} y={TABF.y + 84} fontSize={22} fontFamily={mono} fill="#cfe9ee">
          alpine:~#
        </text>
        <text x={TABF.x + 26} y={TABF.y + 116} fontSize={22} fontFamily={mono} fill={HOT_LIT} opacity={g(scene.apk)}>
          apk add …
        </text>
        <rect x={TABF.x + 150} y={TABF.y + 68} width={12} height={20} fill={TAB_LIT} opacity={Math.floor(t * 2) % 2} />
      </TabFrame>,
    );
    add(<Label key="guest" x={TABF.x + TABF.w / 2} y={TABF.y - 22} text="the guest" size={30} color={SOFT} opacity={tv * (1 - g(scene.stock))} />);
    add(<Label key="stock" x={TABF.x + TABF.w / 2} y={TABF.y - 22} text="stock Alpine" size={30} color={SOFT} opacity={g(scene.stock)} />);
    // the network card plugging in
    const nic = g(scene.nic);
    if (nic > 0.01) {
      const x = lerp(TABF.x + 100, T0 - 26, smooth(nic));
      add(
        <g key="nic" opacity={clamp01(nic * 3)}>
          <rect x={x} y={TY - 18} width={46} height={36} rx={4} fill="#1d4f36" stroke={PEER_LIT} strokeWidth={1.5} />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={x + 6 + k * 10} y={TY + 18} width={6} height={6} fill={HOT} />
          ))}
          <Label x={T0 - 10} y={TY + 62} text="network card" size={22} color={SOFT} opacity={1 - g(scene.addr)} />
        </g>,
      );
    }
    // the address plate
    const ad = g(scene.addr);
    if (ad > 0.01) {
      const x = lerp(SX, TABF.x + TABF.w / 2, smooth(ad));
      const y = lerp(TY, TABF.y + TABF.h + 46, smooth(ad));
      add(
        <g key="addr">
          <rect x={x - 112} y={y - 30} width={224} height={52} rx={10} fill="#0c2a33" stroke={TAB_LIT} strokeWidth={2} />
          <text x={x} y={y + 7} fontSize={34} fontWeight={700} fontFamily={mono} fill={INK} textAnchor="middle">
            10.0.2.15
          </text>
        </g>,
      );
    }
    add(<Label key="idea" x={TABF.x + TABF.w / 2} y={TABF.y - 64} text="“a real machine”" size={28} color={TAB_LIT} opacity={idea} />);
  }

  // ------------------------------------------------ 0 — the DHCP question
  {
    const ak = g(scene.ask);
    if (ak > 0.01 && ak < 1) {
      const x = lerp(T0 + 10, SX - 40, ak);
      add(
        <g key="ask" opacity={bump(ak) * 1.5 > 1 ? 1 : bump(ak) * 1.5}>
          <rect x={x - 70} y={TY - 20} width={140} height={40} rx={20} fill="#183f4a" stroke={TAB_LIT} strokeWidth={2} />
          <text x={x} y={TY + 8} fontSize={22} fontWeight={600} fill={INK} textAnchor="middle">
            address?
          </text>
        </g>,
      );
    }
    add(<Label key="askL" x={(T0 + SX) / 2} y={TY - 52} text="asks DHCP, the ordinary way" size={26} color={SOFT} opacity={g(scene.askL)} />);
  }

  // ------------------------------------------------ slirp, the collar in the middle
  {
    const pre = clamp01(tubeP * 1.5 - 0.5) * 0.45;
    const sv = Math.max(pre, slirpV);
    const lit = slirpV;
    add(<Glow key="sglow" uid={UID} kind="gTab" x={SX} y={TY} r={150} opacity={lit * (0.6 + 0.2 * Math.sin(t * 2))} />);
    add(
      <g key="slirp" opacity={sv}>
        <rect x={SX - 56} y={TY - 72} width={112} height={144} rx={18} fill={`url(#${UID}-collar)`} stroke={mix('#3b4a56', TAB_LIT, lit)} strokeWidth={2.5} />
        <rect x={SX - 44} y={TY - 60} width={88} height={8} rx={4} fill="rgba(220,245,255,0.25)" />
        {[0, 1, 2, 3, 4].map((k) => (
          <line key={k} x1={SX - 40} x2={SX + 40} y1={TY - 30 + k * 15} y2={TY - 30 + k * 15} stroke={rgba(TAB_LIT, 0.25 + 0.35 * lit)} strokeWidth={2} />
        ))}
      </g>,
    );
    add(<Label key="slirpL" x={SX} y={TY - 92} text="slirp" size={40} weight={700} color={TAB_LIT} opacity={slirpV} />);
    add(<Label key="slirpS" x={SX} y={TY - 140} text="a network stack in the emulator" size={26} color={SOFT} opacity={g(scene.slirpSub)} />);
    const gw = g(scene.gw);
    const ns = Math.max(g(scene.ns), g(scene.ns2));
    add(<Label key="gw" x={SX} y={TY + 110} text="gateway 10.0.2.2" size={28} font={mono} color={INK} opacity={gw} />);
    add(<Label key="ns" x={SX} y={TY + 146} text="name server 10.0.2.3" size={28} font={mono} color={g(scene.ns2) > 0.5 ? TAB_LIT : INK} opacity={ns} />);
    const fv = g(scene.flowsV);
    if (fv > 0.01) {
      const fl = g(scene.flows);
      const rows: ReactNode[] = [];
      for (let k = 0; k < 4; k++) {
        const u = clamp01(fl * 4 - k);
        rows.push(
          <g key={k} opacity={u}>
            <rect x={SX + 90} y={TY + 168 + k * 0} width={0} height={0} />
            <circle cx={SX - 80 + k * 54} cy={TY + 190} r={6} fill={TAB_LIT} />
            <line x1={SX - 72 + k * 54} x2={SX - 40 + k * 54} y1={TY + 190} y2={TY + 190} stroke={TAB_LIT} strokeWidth={2} />
          </g>,
        );
      }
      add(
        <g key="flows" opacity={fv * (1 - gw * 0)}>
          <Label x={SX - 100} y={TY + 198} text="open flows" size={24} color={SOFT} anchor="end" />
          {rows}
        </g>,
      );
    }
    const pv = g(scene.privV);
    if (pv > 0.01) {
      add(
        <g key="priv" opacity={pv}>
          <Label x={SX + 300} y={TY + 120} text="TAP device" size={28} color={SOFT} />
          <line x1={SX + 220} x2={SX + 220 + 160 * g(scene.noTap)} y1={TY + 110} y2={TY + 110} stroke={TROUBLE} strokeWidth={4} />
          <Label x={SX + 300} y={TY + 164} text="root" size={28} color={SOFT} />
          <line x1={SX + 265} x2={SX + 265 + 70 * g(scene.noRoot)} y1={TY + 154} y2={TY + 154} stroke={TROUBLE} strokeWidth={4} />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 2 — a packet ends in slirp
  {
    const pk = g(scene.pkt);
    const uw = g(scene.unwrap);
    if (pk > 0.01 && uw < 1) {
      const x = lerp(T0 + 20, SX - 70, smooth(pk));
      const peel = uw;
      add(
        <g key="pkt">
          <g opacity={1 - peel}>
            <rect x={x - 46 - peel * 30} y={TY - 22 - peel * 40} width={92} height={44} rx={6} fill="#3a2d16" stroke={HOT} strokeWidth={2} />
            <text x={x - peel * 30} y={TY + 7 - peel * 40} fontSize={20} fontWeight={700} fill={HOT_LIT} textAnchor="middle">
              ethernet
            </text>
          </g>
          <rect x={x - 26 + peel * 60} y={TY - 12} width={52} height={24} rx={4} fill={TAB_LIT} opacity={0.9} />
        </g>,
      );
    }
    add(<Label key="endL" x={SX} y={TY - 92 - 48} text="packets end here" size={30} color={HOT_LIT} opacity={g(scene.endL)} />);
    const rv = g(scene.rawV);
    if (rv > 0.01) {
      const r = g(scene.raw);
      const x = lerp(SX + 70, SX + 170, smooth(clamp01(r * 1.6)));
      add(
        <g key="raw" opacity={rv}>
          <rect x={x - 46} y={TY - 22} width={92} height={44} rx={6} fill="#3a2d16" stroke={HOT} strokeWidth={2} />
          <text x={x} y={TY + 7} fontSize={20} fontWeight={700} fill={HOT_LIT} textAnchor="middle">
            ethernet
          </text>
          <Cross x={x} y={TY} s={1.6} p={clamp01(r * 2 - 0.8)} />
          <Label x={x + 10} y={TY + 74} text="no raw ethernet out" size={26} color={TROUBLE} opacity={clamp01(r * 2 - 1)} />
        </g>,
      );
    }
    const cd = g(scene.card);
    if (cd > 0.01 && cd < 2.99) {
      const u1 = Math.min(1, cd);
      const u2 = clamp01(cd - 1);
      const x = lerp(SX, lerp(SX + 170, JX - 60, u2), smooth(u1));
      const y = TY;
      add(
        <g key="card" opacity={clamp01(u1 * 3) * (1 - clamp01(cd - 2))}>
          <rect x={x - 76} y={y - 24} width={152} height={48} rx={8} fill="#0f2a33" stroke={TAB_LIT} strokeWidth={2} />
          <text x={x} y={y + 9} fontSize={26} fontFamily={mono} fontWeight={700} fill={INK} textAnchor="middle">
            files:443
          </text>
        </g>,
      );
      add(<Label key="hostL" x={lerp(SX + 170, JX - 60, u2)} y={TY - 52} text="host : port" size={30} color={TAB_LIT} opacity={g(scene.hostL)} />);
      add(<Label key="hostEx" x={lerp(SX + 170, JX - 60, u2)} y={TY + 58} text="an example" size={22} color={DIM} opacity={g(scene.hostL)} />);
    }
  }

  // ------------------------------------------------ 3 — doors
  if (doorsP > 0.01) {
    const op = [g(scene.d1), g(scene.d2), g(scene.d3)];
    add(<Door key="door0" x={DOOR_X} y={doorY[0]} open={0} label="Offline" color={DIM} op={doorsP * (0.4 + 0.6 * op[0])} shut />);
    add(<Door key="door1" x={DOOR_X} y={doorY[1]} open={op[1]} label="Relay" color={TAB_LIT} op={doorsP * (0.4 + 0.6 * op[1])} />);
    add(<Door key="door2" x={DOOR_X} y={doorY[2]} open={op[2]} label="Tailscale" color={PEER_LIT} op={doorsP * (0.4 + 0.6 * op[2])} />);
    add(<Label key="dd0" x={DOOR_X} y={doorY[0] + 66} text="fails cleanly" size={22} color={SOFT} opacity={doorsP * op[0] * g(scene.desc)} />);
    add(<Label key="dd1" x={DOOR_X} y={doorY[1] + 66} text="web socket proxy" size={22} color={SOFT} opacity={doorsP * op[1] * g(scene.desc)} />);
    add(<Label key="dd2" x={DOOR_X} y={doorY[2] + 66} text={g(scene.nodeOn) > 0.5 ? 'a Worker on your tailnet' : 'a Worker'} size={22} color={PEER_LIT} opacity={doorsP * g(scene.worker) * g(scene.desc)} />);
  }

  // ------------------------------------------------ 4 — framed protocol
  {
    const fv = g(scene.framed);
    if (fv > 0.01) {
      const beads: ReactNode[] = [];
      for (let k = 0; k < 9; k++) {
        const u = (t * 0.22 + k / 9) % 1;
        const x = lerp(SX + 66, JX - 8, u);
        beads.push(<rect key={k} x={x - 9} y={TY - 6} width={18} height={12} rx={6} fill={HOT} opacity={fv * Math.sin(u * Math.PI)} />);
      }
      add(<g key="beads">{beads}</g>);
      add(<Label key="fp" x={(SX + JX) / 2} y={TY + 70} text="framed messages" size={24} color={SOFT} opacity={fv} />);
      const pos = (k: number) => ({ x: 690 + (k % 3) * 0, y: 0 });
      void pos;
      const xs = [700, 790, 880, 726, 850, 920];
      const ys = [160, 160, 160, 200, 200, 200];
      FRAMES.forEach((f, k) => {
        const u = g(scene.fr[k]);
        const xRow = k < 3 ? [690, 780, 890][k] : [748, 894, 968][k - 3];
        void xs;
        add(
          <g key={`frame${k}`} opacity={fv * u}>
            <text x={xRow} y={ys[k]} fontSize={24} fontFamily={mono} fontWeight={700} fill={u > 0.5 ? HOT_LIT : SOFT} textAnchor="middle" stroke="rgba(6,10,18,0.85)" strokeWidth={4} paintOrder="stroke">
              {f.name}
            </text>
          </g>,
        );
      });
      const sm = g(scene.same);
      if (sm > 0.01) {
        const sb: ReactNode[] = [];
        [1, 2].forEach((k) => {
          for (let j = 0; j < 4; j++) {
            const u = (t * 0.3 + j / 4) % 1;
            const pt = branchPt(doorY[k], u);
            sb.push(<rect key={`${k}-${j}`} x={pt.x - 6} y={pt.y - 4} width={12} height={8} rx={4} fill={HOT} opacity={sm * Math.sin(u * Math.PI)} />);
          }
        });
        add(<g key="sameb">{sb}</g>);
        add(<Label key="sameL" x={DOOR_X} y={doorY[0] + 66} text="same frames" size={26} color={HOT_LIT} opacity={sm} />);
      }
    }
  }

  // ------------------------------------------------ 6 — a private name
  {
    const qv = g(scene.qV);
    if (qv > 0.01) {
      const qq = g(scene.q);
      const nsPos = { x: SX, y: TY + 146 };
      const door = { x: DOOR_X - DOOR_W / 2, y: doorY[2] };
      let x = T0 + 20;
      let y = TY;
      let text = 'build-box?';
      if (qq <= 1) {
        x = lerp(T0 + 60, nsPos.x - 250, smooth(qq));
        y = lerp(TY, nsPos.y - 10, smooth(qq));
      } else if (qq <= 2) {
        const u = smooth(qq - 1);
        const b = branchPt(doorY[2], u * 0.8);
        x = u < 0.3 ? lerp(nsPos.x - 250, JX, u / 0.3) : b.x;
        y = u < 0.3 ? lerp(nsPos.y - 10, TY, u / 0.3) : b.y;
        void door;
      } else {
        const u = smooth(qq - 2);
        x = lerp(DOOR_X - DOOR_W / 2, TABF.x + TABF.w / 2, u);
        y = lerp(doorY[2], TABF.y + 130, u);
        text = 'build-box ✓';
      }
      add(
        <g key="q" opacity={qv}>
          <rect x={x - 82} y={y - 22} width={164} height={44} rx={22} fill={qq > 2 ? '#123a2a' : '#183f4a'} stroke={qq > 2 ? PEER_LIT : TAB_LIT} strokeWidth={2} />
          <text x={x} y={y + 8} fontSize={24} fontFamily={mono} fontWeight={700} fill={INK} textAnchor="middle">
            {text}
          </text>
        </g>,
      );
      add(<Tag key="priv" x={TABF.x + TABF.w / 2} y={TABF.y + TABF.h + 98} text="a made-up name" color={SOFT} opacity={g(scene.priv)} />);
      add(<Label key="never" x={TABF.x + TABF.w / 2} y={TABF.y - 64} text="no Tailscale inside" size={26} color={PEER_LIT} opacity={g(scene.never)} />);
    }
  }

  // ------------------------------------------------ 7 — exit node, or a clean timeout
  {
    const ev = g(scene.exit);
    if (ev > 0.01) {
      const none = g(scene.none);
      const nt = g(scene.net);
      const ex = { x: 940, y: 470 };
      add(
        <g key="exit" opacity={ev}>
          <rect x={DOOR_X + 30} y={doorY[2] - 18} width={0} height={0} />
          <rect x={ex.x - 40} y={ex.y - 26} width={80} height={52} rx={8} fill={mix('#1d4f36', '#20262c', none)} stroke={mix(PEER_LIT, DIM, none)} strokeWidth={2} />
          <Label x={ex.x} y={ex.y + 58} text="exit node" size={26} color={mix(PEER_LIT, DIM, none)} />
          <path d={`M${DOOR_X - DOOR_W / 2},${doorY[2] + 10} Q${ex.x + 60},${ex.y} ${ex.x + 40},${ex.y}`} fill="none" stroke={mix(PEER_LIT, DIM, none)} strokeWidth={3} opacity={0.8} />
          <path d={`M${ex.x - 40},${ex.y} L${730},${ex.y}`} fill="none" stroke={mix(PEER_LIT, DIM, none)} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - nt} />
          <g opacity={nt}>
            <ellipse cx={670} cy={ex.y - 4} rx={62} ry={30} fill={mix('#21323f', '#1a1f24', none)} stroke={SOFT} strokeWidth={1.5} />
            <ellipse cx={630} cy={ex.y + 8} rx={34} ry={20} fill={mix('#21323f', '#1a1f24', none)} stroke={SOFT} strokeWidth={1.5} />
            <Label x={668} y={ex.y + 6} text="internet" size={24} color={SOFT} />
          </g>
        </g>,
      );
      const tk = g(scene.tick);
      if (none > 0.01) {
        const c = { x: (SX + JX) / 2 + 20, y: TY };
        const fl = g(scene.failed);
        add(
          <g key="timeout" opacity={none}>
            <circle cx={c.x} cy={c.y} r={40} fill="#0d151c" stroke="#2b3640" strokeWidth={6} />
            <circle cx={c.x} cy={c.y} r={40} fill="none" stroke={fl > 0.5 ? TROUBLE : HOT} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={tk} transform={`rotate(-90,${c.x},${c.y})`} />
            {fl > 0.01 && <Cross x={c.x} y={c.y} s={1} p={fl} />}
            <Label x={c.x} y={c.y + 80} text="failed, cleanly" size={28} color={TROUBLE} opacity={fl} />
            <Label x={c.x} y={c.y - 66} text="at the timeout, not a hang" size={24} color={SOFT} opacity={g(scene.timeoutL)} />
          </g>,
        );
      }
    }
  }

  // ------------------------------------------------ 8–11 — the ring: the tab is the node
  if (ringM > 0.01) {
    const nodes: ReactNode[] = [];
    nodes.push(<circle key="ring" cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke={PEER} strokeWidth={3} strokeOpacity={0.75} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ringM} />);
    nodes.push(<Label key="tn" x={RING.x} y={RING.y - RING.r - 22} text="tailnet" size={30} color={PEER_LIT} opacity={ringM} />);
    RING_PEERS.forEach((a, k) => {
      const p = ringAt(a);
      nodes.push(<Node key={`rp${k}`} uid={UID} x={p.x} y={p.y} r={12} kind="peer" opacity={clamp01(ringM * 2 - 1)} />);
    });
    // the Worker that might have stood in for the tab
    const nbv = g(scene.noBackV);
    if (nbv > 0.01) {
      const wp = { x: RING.x, y: RING.y };
      nodes.push(
        <g key="worker" opacity={nbv}>
          <rect x={wp.x - 50} y={wp.y - 24} width={100} height={48} rx={8} fill="#1b2128" stroke={DIM} strokeWidth={2} />
          <Label x={wp.x} y={wp.y + 8} text="backend" size={22} color={DIM} />
          <Cross x={wp.x} y={wp.y} s={1.3} p={g(scene.noBack)} />
        </g>,
      );
    }
    const n = ringAt(NODE_A);
    // the tab itself flies down the tube and becomes the node
    const fl = g(scene.fly);
    if (fl > 0.01) {
      const x = lerp(TABF.x + TABF.w / 2, n.x, smooth(fl));
      const y = lerp(TABF.y + TABF.h / 2, n.y, smooth(fl)) - Math.sin(fl * Math.PI) * 90;
      const r = lerp(40, 18, smooth(fl));
      nodes.push(<Node key="tabnode" uid={UID} x={x} y={y} r={r} kind="tab" ring={g(scene.named)} />);
      nodes.push(<Label key="bn" x={n.x - 10} y={n.y - 62} text="browser node" size={28} color={TAB_LIT} anchor="end" opacity={g(scene.named) * (1 - g(scene.fin3)) * (1 - g(scene.acl))} />);
      nodes.push(<Label key="bn2" x={n.x - 10} y={n.y - 62} text="a real node" size={28} color={TAB_LIT} anchor="end" opacity={g(scene.fin3)} />);
      nodes.push(<KeyIcon key="key" x={n.x + 4} y={n.y + 42} s={0.8} color={HOT_LIT} opacity={g(scene.key)} />);
      nodes.push(<Label key="keyL" x={n.x - 30} y={n.y + 52} text="its own key" size={24} color={HOT_LIT} anchor="end" opacity={g(scene.key) * (1 - g(scene.testable)) * (1 - g(scene.acl)) * (1 - g(scene.rt))} />);
    }
    add(<g key="ringg">{nodes}</g>);
    // the guest never sees the credential
    const hv = g(scene.hidden);
    if (hv > 0.01) {
      const kx = TABF.x + TABF.w - 40;
      const ky = TABF.y + TABF.h - 40;
      add(
        <g key="hidden" opacity={hv}>
          <KeyIcon x={kx} y={ky} s={0.7} color={DIM} />
          <Cross x={kx} y={ky} s={1.1} p={1} />
          <Label x={TABF.x + TABF.w / 2} y={TABF.y + TABF.h + 106} text="guest sees no credential" size={24} color={SOFT} />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 9 — the ACL test
  {
    add(<Label key="testable" x={RCX2} y={150} text="a test that can fail" size={28} color={SOFT} opacity={g(scene.testable)} />);
    const av = g(scene.acl);
    if (av > 0.01) {
      const x0 = 640;
      const y0 = 96;
      const dn = g(scene.deny);
      const al = g(scene.allow);
      const pr = g(scene.probe);
      const n = ringAt(NODE_A);
      const rf = g(scene.refuted);
      add(
        <g key="acl" opacity={av}>
          <rect x={x0} y={y0} width={300} height={112} rx={12} fill="#0e161d" stroke={SOFT} strokeWidth={1.5} />
          <Label x={x0 + 150} y={y0 - 14} text="access rules" size={26} color={SOFT} />
          <g opacity={clamp01(dn * 2)}>
            <text x={x0 + 20} y={y0 + 44} fontSize={24} fontWeight={600} fill={INK}>
              browser node
            </text>
            <text x={x0 + 280} y={y0 + 44} fontSize={24} fontWeight={700} fill={TROUBLE} textAnchor="end">
              deny
            </text>
          </g>
          <g opacity={clamp01(al * 2)}>
            <text x={x0 + 20} y={y0 + 88} fontSize={24} fontWeight={600} fill={INK}>
              relay
            </text>
            <text x={x0 + 280} y={y0 + 88} fontSize={24} fontWeight={700} fill={RIGHT} textAnchor="end">
              allow
            </text>
          </g>
          {pr > 0.01 && (
            <g>
              <line x1={n.x} y1={n.y} x2={lerp(n.x, RING.x + RING.r * 0.7, Math.min(1, pr * 1.3))} y2={lerp(n.y, RING.y - RING.r * 0.7, Math.min(1, pr * 1.3))} stroke={TAB_LIT} strokeWidth={3} strokeDasharray="6 6" />
              <Label x={RING.x + 6} y={RING.y - 8} text="if anything" size={24} color={SOFT} opacity={clamp01(pr * 2 - 0.5)} />
              <Label x={RING.x + 6} y={RING.y + 20} text="gets through?" size={24} color={SOFT} opacity={clamp01(pr * 2 - 0.5)} />
            </g>
          )}
          <Label x={RING.x + 6} y={RING.y + 62} text="→ refuted" size={32} weight={700} color={TROUBLE} opacity={rf} />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 10 — the 25 MB runtime
  {
    const rv = g(scene.rt);
    if (rv > 0.01) {
      const pl = g(scene.pull);
      const from = { x: 760, y: 150 };
      const node = ringAt(NODE_A);
      const to = { x: node.x - 80, y: node.y + 66 }; // on the tab's own node, never inside the guest
      const x = lerp(from.x, to.x, smooth(pl));
      const y = lerp(from.y, to.y, smooth(pl)) - Math.sin(pl * Math.PI) * 60;
      const sc = lerp(1, 0.55, smooth(pl));
      add(
        <g key="rt" opacity={rv}>
          {pl > 0.01 && pl < 1 && <line x1={from.x} y1={from.y} x2={x} y2={y} stroke={PEER_LIT} strokeWidth={2} strokeDasharray="5 6" />}
          <g transform={`translate(${x},${y}) scale(${sc})`}>
            <rect x={-80} y={-46} width={160} height={92} rx={10} fill={pl > 0.5 ? '#1d4f36' : '#252c33'} stroke={pl > 0.5 ? PEER_LIT : DIM} strokeWidth={2.5} />
            <rect x={-80} y={-46} width={160} height={16} rx={8} fill={pl > 0.5 ? PEER : '#3a434c'} />
            <text x={0} y={16} fontSize={34} fontWeight={700} fill={INK} textAnchor="middle" opacity={g(scene.mb25)}>
              ≈ 25 MB
            </text>
          </g>
          <Label x={from.x} y={from.y - 64} text="Tailscale runtime" size={28} color={SOFT} opacity={1 - pl} />
          <Label x={from.x} y={from.y - 64} text="fetched only when chosen" size={26} color={PEER_LIT} opacity={clamp01(pl * 2)} />
        </g>,
      );
      const nr = g(scene.neverReq);
      if (nr > 0.01) {
        add(
          <g key="neverReq" opacity={nr}>
            <Label x={860} y={460} text="relay, offline: never fetched" size={26} color={SOFT} />
            <Cross x={680} y={452} s={0.8} p={nr} />
          </g>,
        );
      }
    }
  }

  // ------------------------------------------------ 11 — the clean frame
  {
    add(<Label key="f1" x={TABF.x + TABF.w / 2} y={TABF.y - 64} text="an ordinary network" size={28} color={SOFT} opacity={g(scene.fin1)} />);
    add(<Tag key="f2" x={SX} y={TY + 196} text="no privileges" color={RIGHT} size={24} opacity={g(scene.fin2)} />);
    add(<Label key="nx" x={RING.x} y={RING.y + RING.r + 74} text="Next: freeze it" size={30} color={HOT_LIT} opacity={g(scene.next)} />);
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c4652" />
          <stop offset="0.5" stopColor="#0c1f27" />
          <stop offset="1" stopColor="#123540" />
        </linearGradient>
        <linearGradient id={`${UID}-collar`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f5866" />
          <stop offset="0.55" stopColor={TAB} />
          <stop offset="1" stopColor="#0b2f38" />
        </linearGradient>
      </defs>
      <StageLight uid={UID} x={600} y={TY} rx={700} ry={330} />
      {parts}
    </g>
  );
}
const RCX2 = 790;

export const vizScene = () => scene;

// Linux in a Tab, chapter 5: a ring of six tabs gains a control plane, then carries your private half as sealed shards.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BUCKET,
  CastDefs,
  Cross,
  DIM,
  DISK,
  Drum,
  Glow,
  HOT,
  HOT_LIT,
  INK,
  KeyIcon,
  Label,
  LockIcon,
  Noise,
  PEER_LIT,
  RIGHT,
  SEAL,
  SOFT,
  StageLight,
  Stripes,
  TAB_LIT,
  TROUBLE,
  TabFrame,
  Tag,
  Terminal,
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
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const UID = 'wasm-vm-internals-5';

// ---------------------------------------------------------------------------- the ring
const RX = 300;
const RY = 150;
const ANG = [0, 60, 120, 180, 240, 300].map((d) => (d * Math.PI) / 180);
const TW = 100;
const TH = 70;
const SHARD_NAMES = ['d0', 'd1', 'd2', 'd3', 'p0', 'p1'];
// Which tab holds which shard (any one per tab).
const CLOSE = 2; // the tab a person closes in line 7
const DARK2 = [1, 4]; // the two peers that vanish in line 12
const OFFLINE = 3; // the peer that is offline during the restore

// What each tab happened to touch: a random handful of chunk slots (an illustration).
const ACC = (() => {
  const r = mulberry32(55);
  return ANG.map(() => {
    const s: number[] = [];
    for (let k = 0; k < 8; k++) if (r() < 0.55) s.push(k);
    if (s.length < 2) s.push(0, 5);
    return s;
  });
})();
const HOT_ON = [0, 3]; // the hot chunk starts on two tabs; the reconciler adds a third
const HOT_ADD = 5;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // ring placement
  const cx = tl.channel('cx', 640);
  const cy = tl.channel('cy', 310);
  const sc = tl.channel('sc', 0.9);
  const move = (at: number, x: number, y: number, s: number, dur = 1.2) => {
    tl.tween(cx, x, { at, dur, ease: ease.move });
    tl.tween(cy, y, { at, dur, ease: ease.move });
    tl.tween(sc, s, { at, dur, ease: ease.move });
  };
  tl.tween(sc, 1, { at: 0.05, dur: 1.4, ease: ease.move });
  move(voice.on(1, 'IPFS') - 0.1, 400, 320, 0.62);
  move(voice.on(3, 'cluster') - 0.1, 640, 310, 1);
  move(voice.on(4, 'announces') - 0.1, 540, 310, 0.9);
  move(voice.on(5, 'every hot chunk') - 0.6, 640, 310, 1);
  move(voice.on(14, 'brand-new') - 0.1, 520, 310, 0.88);
  move(voice.at(15) + 0.2, 640, 310, 1);
  move(voice.at(16) - 0.1, 640, 300, 0.95);

  const ring = prog(tl, 'ring', 0.05, 1.6, ease.enter);
  const dim = tl.channel('dim', 0);
  const dimTo = (at: number, v: number) => tl.tween(dim, v, { at, dur: 0.6, ease: ease.move });

  // 0 — accidental swarm
  const acc = tl.channel('acc', 0);
  tl.tween(acc, 1, { at: voice.on(0, 'hash-named') - 0.1, dur: 1.2, ease: ease.enter });
  tl.tween(acc, 0, { at: voice.on(6, 'stripe') - 0.1, dur: 0.6, ease: ease.move });
  const seed0 = vis(tl, 'seed0', voice.on(0, 'web seed') - 0.1, voice.at(1) - 0.1, 0.5, 0.5);
  const touched = vis(tl, 'touched', voice.on(0, 'accidental') - 0.1, voice.at(1) - 0.1, 0.4, 0.5);
  const nobody = vis(tl, 'nobody', voice.on(0, 'nobody') - 0.1, voice.at(1) + 0.2, 0.4, 0.5);

  // 1–2 — IPFS beside ours
  const ipfs = vis(tl, 'ipfs', voice.on(1, 'IPFS'), voice.at(3) - 0.1, 0.6, 0.6);
  const blocks = prog(tl, 'blocks', voice.on(1, 'blocks named'), 0.8, ease.enter);
  const find = prog(tl, 'find', voice.on(1, 'look up') - 0.1, 0.6, ease.pop);
  const pin = prog(tl, 'pin', voice.on(1, 'deliberate') - 0.1, 0.6, ease.pop);
  const neigh = vis(tl, 'neigh', voice.on(2, 'A torrent'), voice.at(3) - 0.1, 0.5, 0.5);
  const piece = vis(tl, 'piece', voice.on(2, 'connected peers'), voice.at(3) - 0.1, 0.4, 0.5);
  const ripple = vis(tl, 'ripple', voice.on(2, 'who has') - 0.15, voice.at(3) - 0.1, 0.4, 0.5);
  const answer = prog(tl, 'answer', voice.on(2, 'any holder'), 0.6, ease.pop);
  const lookupL = vis(tl, 'lookupL', voice.on(2, 'live record') - 0.1, voice.at(3) - 0.1, 0.4, 0.5);

  // 3 — a cluster with no control plane
  const cluster = vis(tl, 'cluster', voice.on(3, 'cluster') - 0.1, voice.at(4) - 0.1, 0.5, 0.5);
  const tagT = prog(tl, 'tagT', voice.on(3, 'Tabs') - 0.1, 0.5, ease.enter);
  const tagC = prog(tl, 'tagC', voice.on(3, 'chunks are') - 0.1, 0.5, ease.enter);
  const tagN = prog(tl, 'tagN', voice.on(3, 'tailnet') - 0.1, 0.5, ease.enter);
  const cp = vis(tl, 'cp', voice.on(3, 'control plane') - 0.15, voice.at(5) - 0.1, 0.5, 0.5);
  const design = vis(tl, 'design', voice.at(4), undefined, 0.5);

  // 4 — provider records
  const bitmap = prog(tl, 'bitmap', voice.on(4, 'announces') - 0.1, 1.2, ease.move);
  const bitV = vis(tl, 'bitV', voice.on(4, 'announces') - 0.1, voice.at(5) + 2, 0.4, 0.6);
  const kb = vis(tl, 'kb', voice.on(4, 'bitmap') - 0.1, voice.at(5) + 2, 0.4, 0.6);
  const look = prog(tl, 'look', voice.on(4, 'look up'), 0.9, ease.move);
  const lookV = vis(tl, 'lookV', voice.on(4, 'look up'), voice.at(5) - 0.1, 0.3, 0.5);
  const fall = prog(tl, 'fall', voice.on(4, 'bucket') - 0.6, 0.8, ease.move);

  // 5 — desired state
  const spec = vis(tl, 'spec', voice.on(5, 'every hot chunk') - 0.1, voice.at(9) - 0.1, 0.5, 0.5);
  const shardSpec = prog(tl, 'shardSpec', voice.on(6, 'six tabs') - 0.1, 0.6, ease.move);
  const hot = vis(tl, 'hot', voice.on(5, 'pinning') - 0.1, voice.on(6, 'stripe') - 0.1, 0.4, 0.4);
  const loop = vis(tl, 'loop', voice.on(5, 'reconciler') - 0.1, voice.at(6) - 0.1, 0.4, 0.5);
  const specS = prog(tl, 'specS', voice.at(6) - 0.1, 0.8, ease.move);
  const copy = prog(tl, 'copy', voice.on(5, 'reconciler') + 0.9, 1.0, ease.move);
  const k8s = vis(tl, 'k8s', voice.on(5, 'kubernetes') - 0.1, voice.at(6) - 0.1, 0.4, 0.5);
  const pods = vis(tl, 'pods', voice.on(5, 'pods') - 0.1, voice.at(6) - 0.1, 0.4, 0.5);

  // 6 — stripe into shards
  const region = vis(tl, 'region', voice.on(6, 'stripe') - 0.1, voice.on(6, 'four data') + 0.3, 0.4, 0.3);
  const split = prog(tl, 'split', voice.on(6, 'four data') - 0.1, 0.7, ease.move);
  const parity = prog(tl, 'parity', voice.on(6, 'two parity') - 0.1, 0.6, ease.pop);
  const fly = prog(tl, 'fly', voice.on(6, 'spread') - 0.1, 1.2, ease.move);
  const pub = vis(tl, 'pub', voice.on(6, 'four data') - 0.1, voice.at(9) + 0.4, 0.4, 0.6);
  const shardL = vis(tl, 'shardL', voice.on(6, 'four data') - 0.1, voice.at(8) - 0.1, 0.4, 0.5);
  const any4 = prog(tl, 'any4', voice.on(6, 'Any four') - 0.1, 0.8, ease.enter);
  const cost = vis(tl, 'cost', voice.on(6, 'redundant') - 0.1, voice.at(7) + 3, 0.5, 0.5);

  // 7 — a tab closes
  const close = prog(tl, 'close', voice.on(7, 'close them') - 0.1, 0.7, ease.move);
  const gauge = vis(tl, 'gauge', voice.on(7, 'One vanishes') - 0.1, voice.at(9) - 0.1, 0.4, 0.5);
  const parityC = prog(tl, 'parityC', voice.on(7, 'parity covers') - 0.1, 0.6, ease.enter);
  const drift = prog(tl, 'drift', voice.on(7, 'drifted') - 0.1, 0.6, ease.enter);

  // 8 — repair
  const rebuild = prog(tl, 'rebuild', voice.on(8, 'reconstructs') - 0.1, 1.6, ease.move);
  const fresh = prog(tl, 'fresh', voice.on(8, 'fresh tab') - 0.4, 1.0, ease.move);
  const land = prog(tl, 'land', voice.on(8, 'fresh tab') + 0.4, 0.8, ease.move);
  const restored = prog(tl, 'restored', voice.on(8, 'Desired state') - 0.1, 0.6, ease.pop);
  const lists = vis(tl, 'lists', voice.on(8, 'No coordinator') - 0.1, voice.at(9) - 0.1, 0.4, 0.5);

  // 9 — two halves
  const halves = vis(tl, 'halves', voice.on(9, 'public half') - 0.1, voice.at(10) - 0.1, 0.5, 0.5);
  const privH = prog(tl, 'privH', voice.on(9, 'other half') - 0.1, 0.6, ease.enter);
  const bounce = prog(tl, 'bounce', voice.on(9, 'plaintext') - 0.8, 1.4, ease.linear);
  const lose = prog(tl, 'lose', voice.on(9, 'losing it') - 0.1, 0.6, ease.enter);

  // 10 — compress first
  dimTo(voice.at(10) - 0.1, 0.8);
  const pipe = vis(tl, 'pipe', voice.at(10) + 0.1, voice.at(11) + 1.5, 0.5, 0.5);
  const noiseRow = vis(tl, 'noiseRow', voice.on(10, 'random noise') - 0.1, voice.on(10, 'squeezed') - 0.1, 0.4, 0.5);
  const pressN = prog(tl, 'pressN', voice.on(10, 'no compressor') - 0.1, 1.2, ease.linear);
  const squeeze = prog(tl, 'squeeze', voice.on(10, 'squeezed') - 0.1, 1.4, ease.move);
  const third = vis(tl, 'third', voice.on(10, 'a third') - 0.1, voice.at(12) - 0.1, 0.4, 0.5);

  // 11 — sealed, named by its ciphertext
  const seal = prog(tl, 'seal', voice.on(11, 'sealed') - 0.1, 1.2, ease.move);
  const sealV = vis(tl, 'sealV', voice.at(11) + 0.2, voice.on(12, 'six shards') + 0.4, 0.4, 0.4);
  const keyL = vis(tl, 'keyL', voice.on(11, 'you control') - 0.1, voice.at(12) - 0.1, 0.4, 0.5);
  const nameL = vis(tl, 'nameL', voice.on(11, 'own hash') - 0.1, voice.at(12) + 0.4, 0.4, 0.5);
  const helpers = [voice.on(11, 'verify'), voice.on(11, 'route')].map((a, k) => prog(tl, `help${k}`, a - 0.1, 0.5, ease.pop));
  const helpV = vis(tl, 'helpV', voice.on(11, 'verify') - 0.1, voice.at(12) - 0.1, 0.3, 0.5);

  // 12 — six private shards out to the peers
  dimTo(voice.on(12, 'six shards') - 0.1, 0);
  const pSplit = prog(tl, 'pSplit', voice.on(12, 'six shards') - 0.1, 0.6, ease.move);
  const pFly = prog(tl, 'pFly', voice.on(12, 'six different') - 0.3, 1.2, ease.move);
  const priv = vis(tl, 'priv', voice.on(12, 'six shards') - 0.1, undefined, 0.4);
  const names = [voice.on(12, 'work laptop'), voice.on(12, 'home desktop'), voice.on(12, 'idle')].map((a, k) => vis(tl, `name${k}`, a - 0.1, voice.at(13) - 0.1, 0.4, 0.5));
  const madeUp = vis(tl, 'madeUp', voice.on(12, 'work laptop') - 0.1, voice.at(13) - 0.1, 0.4, 0.5);
  const vanish = vis(tl, 'vanish', voice.on(12, 'two can') - 0.1, voice.at(13) + 0.3, 0.5, 0.5);
  const whole = vis(tl, 'whole', voice.on(12, 'without losing') - 0.2, voice.at(13) + 2.5, 0.4, 0.5);
  const priv64 = vis(tl, 'priv64', voice.on(12, 'six shards') - 0.1, voice.at(14) - 0.1, 0.4, 0.5);

  // 13 — what a peer sees
  dimTo(voice.at(13) + 0.2, 0.8);
  const peer = vis(tl, 'peer', voice.at(13) + 0.2, voice.at(14) - 0.1, 0.6, 0.6);
  const hashN = prog(tl, 'hashN', voice.on(13, 'hash name') - 0.1, 0.5, ease.enter);
  const three = prog(tl, 'three', voice.on(13, 'three of six') - 0.1, 0.9, ease.move);
  const nokey = prog(tl, 'nokey', voice.on(13, 'without your key') - 0.1, 0.5, ease.pop);
  const threeL = vis(tl, 'threeL', voice.on(13, 'three of six') - 0.1, voice.at(14) + 3, 0.4, 0.5);

  // 14 — restore on a new device
  dimTo(voice.at(14) - 0.1, 0);
  const device = prog(tl, 'device', voice.on(14, 'brand-new') - 0.1, 1.0, ease.move);
  const devV = vis(tl, 'devV', voice.on(14, 'brand-new') - 0.1, voice.at(15) - 0.1, 0.5, 0.5);
  const unlock = prog(tl, 'unlock', voice.on(14, 'unlock') - 0.1, 0.8, ease.move);
  const manifest = prog(tl, 'manifest', voice.on(14, 'manifest') - 0.1, 0.8, ease.move);
  const pull = vis(tl, 'pull', voice.on(14, 'Any four') - 0.1, voice.on(14, 'reassembles') + 0.6, 0.4, 0.5);
  const offline = prog(tl, 'offline', voice.on(14, 'offline') - 0.1, 0.5, ease.move);
  const steps = [voice.on(14, 'Decode'), voice.on(14, 'decrypt'), voice.on(14, 'decompress'), voice.on(14, 'hash-check')].map((a, k) => prog(tl, `step${k}`, a - 0.1, 0.4, ease.enter));
  const login = prog(tl, 'login', voice.on(14, 'reassembles') - 0.1, 0.6, ease.enter);
  const design2 = vis(tl, 'design2', voice.at(14), voice.at(15) - 0.1, 0.5, 0.5);

  // 15 — the honest cost
  dimTo(voice.at(15) - 0.1, 0.85);
  const ab = vis(tl, 'ab', voice.at(15) + 0.1, voice.at(16) - 0.1, 0.5, 0.5);
  const abSeal = prog(tl, 'abSeal', voice.on(15, 'two people') - 0.1, 1.0, ease.move);
  const abDiff = prog(tl, 'abDiff', voice.on(15, 'different ciphertext') - 0.1, 0.5, ease.pop);
  const chain = prog(tl, 'chain', voice.on(15, 'cleverness') - 0.1, 2.0, ease.linear);
  const delta = prog(tl, 'delta', voice.on(15, 'delta-encoded') - 0.1, 1.2, ease.move);
  const minimal = prog(tl, 'minimal', voice.on(15, 'minimal diff') - 0.2, 0.6, ease.move);

  // 16 — one machine, two halves
  dimTo(voice.at(16) - 0.1, 0);
  const fin = prog(tl, 'fin', voice.at(16), 1.0, ease.move);
  const finPub = prog(tl, 'finPub', voice.on(16, 'public half') - 0.1, 0.8, ease.enter);
  const finPriv = prog(tl, 'finPriv', voice.on(16, 'private half') - 0.1, 0.8, ease.enter);
  const everyone = prog(tl, 'everyone', voice.on(16, 'Everyone') - 0.15, 0.5, ease.enter);
  const onlyYou = prog(tl, 'onlyYou', voice.on(16, 'Only you') - 0.15, 0.5, ease.enter);

  return {
    tl, clock, cx, cy, sc, shardSpec, ring, dim, acc, seed0, touched, nobody, ipfs, blocks, find, pin, neigh, piece, ripple, answer, lookupL,
    cluster, tagT, tagC, tagN, cp, design, bitmap, bitV, kb, look, lookV, fall, spec, specS, hot, loop, copy, k8s, pods, region, split,
    parity, fly, pub, shardL, any4, cost, close, gauge, parityC, drift, rebuild, fresh, land, restored, lists, halves, privH,
    bounce, lose, pipe, noiseRow, pressN, squeeze, third, seal, sealV, keyL, nameL, helpers, helpV, pSplit, pFly, priv, names,
    madeUp, vanish, whole, priv64, peer, hashN, three, nokey, threeL, device, devV, unlock, manifest, pull, offline, steps,
    login, design2, ab, abSeal, abDiff, chain, delta, minimal, fin, finPub, finPriv, everyone, onlyYou,
  };
}
const scene = buildScene();
type Ch = Parameters<SceneState['get']>[0];

// A small chunk square, hash-named in spirit: a tile with a notch.
function Chunk({ x, y, s, c, op = 1 }: { x: number; y: number; s: number; c: string; op?: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      <rect x={x} y={y} width={s} height={s} rx={2} fill={c} />
      <rect x={x + 2} y={y + 2} width={s * 0.4} height={2} fill="#0b1220" opacity={0.6} />
    </g>
  );
}

// ---------------------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const g = (ch: unknown) => s.get(ch as Ch) as number;
  const t = g(scene.clock);
  const CX = g(scene.cx);
  const CY = g(scene.cy);
  const S = g(scene.sc);
  const dim = g(scene.dim);
  const ringP = g(scene.ring);
  const fin = g(scene.fin);
  const P = (i: number) => ({ x: CX + RX * S * Math.cos(ANG[i]), y: CY + RY * S * Math.sin(ANG[i]) });
  const parts: ReactNode[] = [];
  const add = (n: ReactNode) => parts.push(n);
  const ringOp = 1 - dim;
  const lblOp = 1 - clamp01(dim * 1.3);

  // per-tab state
  const close = g(scene.close);
  const fresh = g(scene.fresh);
  const vanish = g(scene.vanish);
  const offline = g(scene.offline) * g(scene.devV);
  const darkOf = (i: number) => {
    let d = 0;
    if (i === CLOSE) d = Math.max(d, close * (1 - fresh));
    if (DARK2.includes(i)) d = Math.max(d, vanish);
    if (i === OFFLINE) d = Math.max(d, offline);
    return d;
  };

  // ------------------------------------------------ the tailnet fabric: a dashed ellipse that slowly flows
  {
    const tn = g(scene.tagN);
    add(
      <ellipse key="fabric" cx={CX} cy={CY} rx={RX * S} ry={RY * S} fill="none" stroke={mix(DIM, PEER_LIT, tn * g(scene.cluster))} strokeWidth={2 + tn * g(scene.cluster) * 1.5} strokeDasharray="6 10" strokeDashoffset={-t * 14} opacity={ringP * ringOp * 0.9} />,
    );
  }

  // ------------------------------------------------ 9 / 16 — the two halves behind the ring
  {
    const hv = Math.max(g(scene.halves), fin);
    if (hv > 0.01) {
      const ph = Math.max(g(scene.privH), fin);
      const w = RX * S + 80;
      const h = RY * S + 70;
      add(
        <g key="halves" opacity={hv * ringOp}>
          <path d={`M${CX},${CY - h} A${w},${h} 0 0 0 ${CX},${CY + h} Z`} fill={rgba(DISK, 0.18)} stroke={rgba(DISK, 0.6)} strokeWidth={1.5} />
          <path d={`M${CX},${CY - h} A${w},${h} 0 0 1 ${CX},${CY + h} Z`} fill={rgba(SEAL, 0.14 * ph)} stroke={rgba(SEAL, 0.7 * ph)} strokeWidth={1.5} />
          <line x1={CX} x2={CX} y1={CY - h - 10} y2={CY + h + 10} stroke={SOFT} strokeWidth={2} strokeDasharray="8 6" />
          <LockIcon x={CX + w - 30} y={CY - h + 70} s={1.1} color={SEAL} opacity={ph} />
        </g>,
      );
    }
  }

  // ------------------------------------------------ the six tabs
  const acc = g(scene.acc);
  const hotV = g(scene.hot);
  const copy = g(scene.copy);
  const pub = g(scene.pub);
  const fly = g(scene.fly);
  const parityC = g(scene.parityC);
  const land = g(scene.land);
  const priv = g(scene.priv);
  const pFly = g(scene.pFly);
  const finPub = g(scene.finPub);
  const finPriv = g(scene.finPriv);
  const ansP = g(scene.answer) * g(scene.ripple);
  const neigh = g(scene.neigh);
  for (let i = 0; i < 6; i++) {
    const p = P(i);
    const w = TW * S;
    const h = TH * S;
    const dk = darkOf(i);
    const appear = clamp01(ringP * 1.6 - i * 0.12);
    const isFresh = i === CLOSE && fresh > 0;
    const ox = isFresh ? (1 - smooth(fresh)) * -160 : 0;
    const oy = isFresh ? (1 - smooth(fresh)) * 120 : 0;
    const x0 = p.x - w / 2 + ox;
    const y0 = p.y - h / 2 + oy;
    const inner: ReactNode[] = [];
    const cs = 13 * S;
    const slot = (k: number) => ({ x: x0 + 10 * S + (k % 4) * (cs + 6 * S), y: y0 + 26 * S + Math.floor(k / 4) * (cs + 6 * S) });
    // accidental chunks
    const accOp = acc * (1 - fin);
    if (accOp > 0.01) ACC[i].forEach((k) => inner.push(<Chunk key={`a${k}`} {...slot(k)} s={cs} c={DISK} op={accOp * (i === CLOSE && fresh > 0 ? 0 : 1)} />));
    // the hot chunk
    if (hotV > 0.01) {
      const on = HOT_ON.includes(i) || (i === HOT_ADD && copy > 0.98);
      if (on) inner.push(<Chunk key="hot" {...slot(1)} s={cs} c={HOT} op={hotV} />);
    }
    // public shards
    if (pub > 0.01 && fly > 0.98) {
      const lost = i === CLOSE && close > 0.5 && land < 0.98;
      if (!lost) {
        const isP = i >= 4;
        const sx = x0 + w / 2 - 18 * S;
        const sy = y0 + h / 2 - 8 * S;
        inner.push(
          <g key="sh" opacity={pub}>
            <rect x={sx} y={sy} width={36 * S} height={26 * S} rx={4} fill={isP ? rgba(PEER_LIT, 0.25) : rgba(HOT, 0.3)} stroke={isP ? PEER_LIT : HOT} strokeWidth={2} />
            <text x={sx + 18 * S} y={sy + 19 * S} fontSize={Math.max(20, 18 * S)} fontFamily={mono} fontWeight={700} fill={isP ? PEER_LIT : HOT_LIT} textAnchor="middle">
              {SHARD_NAMES[i]}
            </text>
          </g>,
        );
      }
    }
    // private shards (noise)
    if (priv > 0.01 && pFly > 0.98) {
      const keep = 1 - (i >= 2 && i <= 4 ? finPub : 0);
      inner.push(<Noise key="pv" x={x0 + w - 40 * S} y={y0 + 22 * S} w={30 * S} h={30 * S} n={5} seed={i + 3} phase={t * 0.4} opacity={priv * keep} />);
    }
    // public half in the last frame: open chunks, each on at least three tabs
    if (finPub > 0.01 && i >= 2 && i <= 4) {
      [0, 1, 2].forEach((k) => inner.push(<Chunk key={`f${k}`} {...slot(k)} s={cs} c={[SOFT, HOT_LIT, TAB_LIT][k]} op={finPub} />));
    }
    const kind = dk > 0.5 ? DIM : TAB_LIT;
    add(
      <g key={`tab${i}`} opacity={appear * ringOp}>
        {ansP > 0.01 && i === 4 && <Glow uid={UID} kind="gPeer" x={p.x} y={p.y} r={90} opacity={ansP} />}
        {neigh > 0.01 && i === 0 && <Glow uid={UID} kind="gTab" x={p.x} y={p.y} r={90} opacity={neigh} />}
        <TabFrame uid={UID} x={x0} y={y0} w={w} h={h} bar={16 * S} stroke={kind} />
        <g opacity={1 - dk * 0.8}>{inner}</g>
        {dk > 0.01 && <Cross x={p.x + ox} y={p.y + oy + 4} s={1.1 * S} p={dk} />}
      </g>,
    );
  }

  // ------------------------------------------------ 0 — web seed, accidental, nobody
  {
    const sv = g(scene.seed0);
    if (sv > 0.01) {
      add(<Drum key="seed" uid={UID} x={1120} y={150} r={34} h={44} label="web seed" size={26} opacity={sv} />);
      add(<path key="seedL" d={`M1080,170 Q980,190 ${P(5).x + 60},${P(5).y}`} fill="none" stroke={BUCKET} strokeWidth={2} strokeDasharray="5 6" strokeDashoffset={-t * 10} opacity={sv * 0.7} />);
    }
    add(<Label key="touched" x={CX} y={CY + RY * S + 85} text="Each tab holds what it touched" size={30} color={SOFT} opacity={g(scene.touched)} />);
    const nb = g(scene.nobody);
    if (nb > 0.01) {
      add(
        <g key="nobody" opacity={nb * ringOp}>
          <text x={CX} y={CY + 30 + Math.sin(t * 2) * 4} fontSize={96} fontWeight={700} fill={rgba(HOT_LIT, 0.9)} textAnchor="middle" fontFamily="inherit">
            ?
          </text>
          <Label x={CX} y={CY - 70} text="Nobody is responsible" size={28} color={HOT_LIT} opacity={1} />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 1–2 — IPFS beside ours
  {
    const iv = g(scene.ipfs);
    if (iv > 0.01) {
      const IX = 960;
      const IY = 320;
      const bl = g(scene.blocks);
      const fd = g(scene.find);
      const pn = g(scene.pin);
      const rp = g(scene.ripple);
      const nodes: ReactNode[] = [];
      for (let k = 0; k < 6; k++) {
        const a = ANG[k];
        const x = IX + 170 * Math.cos(a);
        const y = IY + 95 * Math.sin(a);
        nodes.push(
          <g key={k}>
            <circle cx={x} cy={y} r={20} fill="#10202a" stroke={SOFT} strokeWidth={2} />
            <Chunk x={x - 7} y={y - 7} s={14} c={DISK} op={bl} />
          </g>,
        );
      }
      // the ripple: who has this hash?
      const rings: ReactNode[] = [];
      if (rp > 0.01) {
        for (let k = 0; k < 3; k++) {
          const ph = (t * 0.6 + k / 3) % 1;
          rings.push(<ellipse key={k} cx={IX} cy={IY} rx={30 + 170 * ph} ry={18 + 95 * ph} fill="none" stroke={TAB_LIT} strokeWidth={2} opacity={rp * (1 - ph)} />);
        }
      }
      const ans = g(scene.answer);
      const hx = IX + 170 * Math.cos(ANG[1]);
      const hy = IY + 95 * Math.sin(ANG[1]);
      add(
        <g key="ipfs" opacity={iv}>
          <Label x={IX} y={150} text="IPFS" size={36} weight={700} color={TAB_LIT} />
          <Label x={IX} y={190} text="hash-named blocks" size={24} color={SOFT} opacity={bl * (1 - rp)} />
          <ellipse cx={IX} cy={IY} rx={170} ry={95} fill="none" stroke={DIM} strokeWidth={1.5} strokeDasharray="4 6" />
          {nodes}
          {rings}
          <g opacity={fd * (1 - rp)}>
            <circle cx={IX - 30} cy={IY - 4} r={16} fill="none" stroke={INK} strokeWidth={4} />
            <line x1={IX - 18} y1={IY + 8} x2={IX - 4} y2={IY + 22} stroke={INK} strokeWidth={5} strokeLinecap="round" />
            <Label x={IX} y={IY + 150} text="+ look up who holds a block" size={26} color={INK} />
          </g>
          <g opacity={pn * (1 - rp)}>
            <path d={`M${IX + 30},${IY - 18} l10,0 l-2,16 l8,8 l-24,0 l8,-8 z M${IX + 33},${IY + 6} v16`} fill={HOT} stroke={HOT} strokeWidth={2} />
            <Label x={IX} y={IY + 185} text="+ hold on purpose" size={26} color={HOT_LIT} />
          </g>
          <g opacity={rp}>
            <rect x={IX - 64} y={IY - 18} width={128} height={36} rx={8} fill="#0d1a22" stroke={TAB_LIT} strokeWidth={2} />
            <text x={IX} y={IY + 7} fontSize={20} fontFamily={mono} fill={TAB_LIT} textAnchor="middle">
              who has 9c2e?
            </text>
            <Label x={IX} y={190} text="IPFS: ask who has this hash" size={26} color={TAB_LIT} />
          </g>
          <g opacity={ans * rp}>
            <Glow uid={UID} kind="gPeer" x={hx} y={hy} r={50} opacity={0.9} />
            <path d={`M${hx},${hy - 26} v-26 m-8,8 l8,-8 l8,8`} fill="none" stroke={PEER_LIT} strokeWidth={4} strokeLinecap="round" />
          </g>
        </g>,
      );
      const nv = g(scene.neigh);
      if (nv > 0.01) {
        const a = P(0);
        const n1 = P(1);
        const n5 = P(5);
        add(
          <g key="neigh" opacity={nv}>
            <line x1={a.x} y1={a.y} x2={n1.x} y2={n1.y} stroke={TAB_LIT} strokeWidth={3} />
            <line x1={a.x} y1={a.y} x2={n5.x} y2={n5.y} stroke={TAB_LIT} strokeWidth={3} />
            <Label x={CX} y={160} text="Torrent: peers per torrent" size={26} color={TAB_LIT} />
            <Label x={CX} y={196} text="a piece's holders: only connected peers" size={22} color={SOFT} opacity={g(scene.piece)} />
          </g>,
        );
      }
      add(<Label key="lookupL" x={640} y={540} text="any holder with a live record answers" size={28} color={INK} opacity={g(scene.lookupL)} />);
    }
  }

  // ------------------------------------------------ 3 — a cluster, seen from above
  {
    const cv = g(scene.cluster);
    if (cv > 0.01) {
      add(
        <g key="cluster" opacity={cv}>
          <Label x={CX} y={CY + 10} text="a cluster" size={36} weight={700} />
          <Label x={P(3).x} y={P(3).y + 80} text="Tabs = nodes" size={28} color={TAB_LIT} opacity={g(scene.tagT)} />
          <Label x={P(0).x} y={P(0).y + 80} text="Chunks = workload" size={28} color={SOFT} opacity={g(scene.tagC)} />
          <Label x={CX} y={CY + RY + 70} text="Tailnet = the network" size={28} color={PEER_LIT} opacity={g(scene.tagN)} />
        </g>,
      );
    }
    const cp = g(scene.cp);
    if (cp > 0.01) {
      add(
        <g key="cp" opacity={cp}>
          <rect x={CX - 130} y={62} width={260} height={50} rx={10} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="8 6" strokeDashoffset={-t * 8} />
          <Label x={CX} y={96} text="control plane?" size={26} color={SOFT} />
        </g>,
      );
    }
    add(<Tag key="design" x={150} y={70} text="Design, not built yet" color={HOT} opacity={g(scene.design) + g(scene.design2) * 0} />);
  }

  // ------------------------------------------------ 4 — provider records: one bit per chunk
  {
    const bv = g(scene.bitV);
    if (bv > 0.01) {
      const bm = g(scene.bitmap);
      const src = P(0);
      const BX = 940;
      const BY = 220;
      // 6,144 cells collapse into a strip of bits: 48 drawn columns stand for 6,144 bits (each = 128 bits)
      const cells: ReactNode[] = [];
      const r = mulberry32(9);
      for (let k = 0; k < 48; k++) {
        const on = r() < 0.4;
        const gx = src.x - 30 + (k % 8) * 8;
        const gy = src.y - 20 + Math.floor(k / 8) * 8;
        const tx = BX + 10 + k * 5.6;
        const ty = BY;
        const u = smooth(clamp01(bm * 1.4 - k / 120));
        cells.push(<rect key={k} x={lerp(gx, tx, u)} y={lerp(gy, ty, u)} width={lerp(6, 4, u)} height={lerp(6, 22, u)} fill={on ? HOT_LIT : '#33404c'} />);
      }
      add(
        <g key="bits" opacity={bv}>
          {cells}
          <Label x={BX + 145} y={BY - 18} text="One bit per chunk" size={26} color={HOT_LIT} opacity={bm} />
          <Label x={BX + 145} y={BY + 62} text="6,144 chunks = 768 bytes" size={28} weight={700} opacity={g(scene.kb)} />
        </g>,
      );
    }
    const lv = g(scene.lookV);
    if (lv > 0.01) {
      const lk = g(scene.look);
      const a = P(3);
      const b = P(1);
      const fl = g(scene.fall);
      const dr = { x: 1110, y: 420 };
      const mx = lerp(a.x, b.x, lk);
      const my = lerp(a.y, b.y, lk) - Math.sin(Math.PI * lk) * 60;
      add(
        <g key="look" opacity={lv}>
          <path d={`M${a.x},${a.y} Q${(a.x + b.x) / 2},${(a.y + b.y) / 2 - 120} ${b.x},${b.y}`} fill="none" stroke={TAB_LIT} strokeWidth={2.5} strokeDasharray="6 6" pathLength={1} />
          <circle cx={mx} cy={my} r={8} fill={TAB_LIT} />
          {lk > 0.95 && <Tick x={b.x + 50} y={b.y - 40} s={0.9} p={clamp01((lk - 0.95) * 20)} />}
          <Tag x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 40} text="IPFS-style lookup" color={TAB_LIT} size={20} />
          <g opacity={fl}>
            <Drum uid={UID} x={dr.x} y={dr.y} r={30} h={40} label="bucket" size={24} />
            <path d={`M${P(2).x + 40},${P(2).y + 30} Q${dr.x - 150},${dr.y + 90} ${dr.x - 36},${dr.y + 20}`} fill="none" stroke={BUCKET} strokeWidth={2.5} strokeDasharray="6 6" strokeDashoffset={-t * 16} />
            <Label x={dr.x - 70} y={dr.y + 110} text="no holder? the bucket" size={24} color={SOFT} />
          </g>
        </g>,
      );
    }
  }

  // ------------------------------------------------ 5 — desired state and the reconciler
  {
    const sv = g(scene.spec);
    if (sv > 0.01) {
      const lp = g(scene.loop);
      const cp = g(scene.copy);
      const src = P(HOT_ON[0]);
      const dst = P(HOT_ADD);
      const count = cp > 0.98 ? 3 : 2;
      const ss = g(scene.specS);
      add(
        <g key="specChip" opacity={sv * ss}>
          <rect x={lerp(1030, 990, g(scene.shardSpec))} y={420} width={lerp(190, 240, g(scene.shardSpec))} height={44} rx={22} fill={rgba(HOT, 0.12)} stroke={HOT} strokeWidth={2} />
          <Label x={lerp(1125, 1110, g(scene.shardSpec))} y={450} text="spec: ≥ 3 tabs" size={24} color={HOT_LIT} opacity={1 - g(scene.shardSpec)} />
          <Label x={1110} y={450} text="spec: 6 of 6 shards" size={24} color={HOT_LIT} opacity={g(scene.shardSpec)} />
        </g>,
      );
      const card = (
        <g key="spec" opacity={sv * ringOp * (1 - ss)}>
          <rect x={CX - 170} y={CY - 78} width={340} height={154} rx={12} fill="#0e1a22" stroke={HOT} strokeWidth={2} />
          <Label x={CX} y={CY - 44} text="Spec: every hot chunk" size={26} color={HOT_LIT} />
          <Label x={CX} y={CY - 2} text="on ≥ 3 tabs" size={36} weight={700} color={HOT_LIT} />
          <g opacity={lp * g(scene.hot)}>
            <Label x={CX} y={CY + 48} text={`actual: ${count}`} size={28} color={count < 3 ? TROUBLE : RIGHT} />
          </g>
        </g>
      );
      add(card);
      if (lp > 0.01) {
        const a0 = t * 1.6;
        const rr = 200;
        add(
          <g key="loop" opacity={lp * ringOp}>
            <path d={`M${CX + rr * Math.cos(a0)},${CY - 20 + 90 * Math.sin(a0)} A${rr},90 0 1 1 ${CX + rr * Math.cos(a0 + 4.6)},${CY - 20 + 90 * Math.sin(a0 + 4.6)}`} fill="none" stroke={rgba(HOT_LIT, 0.7)} strokeWidth={3} />
            <circle cx={CX + rr * Math.cos(a0 + 4.6)} cy={CY - 20 + 90 * Math.sin(a0 + 4.6)} r={6} fill={HOT_LIT} />
            <Label x={CX} y={CY - RY - 64} text="reconciler: compare actual with spec" size={26} color={SOFT} opacity={1 - g(scene.k8s)} />
          </g>,
        );
        if (cp > 0.01 && cp < 0.99) {
          add(<rect key="copyFly" x={lerp(src.x, dst.x, smooth(cp)) - 7} y={lerp(src.y, dst.y, smooth(cp)) - 7 - bump(cp) * 80} width={14} height={14} rx={2} fill={HOT} />);
        }
      }
      add(<Label key="k8s" x={CX} y={CY - RY - 64} text="a kubernetes controller loop" size={26} color={SOFT} opacity={g(scene.k8s) * ringOp} />);
      add(<Label key="pods" x={1080} y={CY + 10} text="pods = chunks" size={26} color={HOT_LIT} opacity={g(scene.pods)} />);
    }
  }

  // ------------------------------------------------ 6 — stripe: 4 data + 2 parity
  {
    const rv = g(scene.region);
    const sp = g(scene.split);
    const par = g(scene.parity);
    const fl = g(scene.fly);
    const pv = g(scene.pub);
    if ((rv > 0.01 || sp > 0.01) && fl < 0.99 && pv > 0.01) {
      const items: ReactNode[] = [];
      if (rv > 0.01 && sp < 0.05) items.push(<rect key="reg" x={CX - 80} y={CY - 26} width={160} height={52} rx={6} fill={rgba(HOT, 0.35)} stroke={HOT} strokeWidth={2.5} opacity={rv} />);
      for (let k = 0; k < 6; k++) {
        const isP = k >= 4;
        const showK = isP ? par : sp;
        if (showK <= 0.01) continue;
        const bx = CX - 80 + (k % 4) * 40 + (isP ? (k - 4) * 0 : 0);
        const hx = isP ? CX - 40 + (k - 4) * 44 : bx;
        const hy = isP ? CY + 34 : CY - 26;
        const dst = P(k);
        const u = smooth(fl);
        const x = lerp(hx + (isP ? 0 : sp * (k - 1.5) * 6), dst.x - 18, u);
        const y = lerp(hy, dst.y - 8, u);
        items.push(
          <g key={k} opacity={showK}>
            <rect x={x} y={y} width={36} height={isP ? 26 : lerp(52, 26, u)} rx={4} fill={isP ? rgba(PEER_LIT, 0.25) : rgba(HOT, 0.3)} stroke={isP ? PEER_LIT : HOT} strokeWidth={2} />
            <text x={x + 18} y={y + 19} fontSize={20} fontFamily={mono} fontWeight={700} fill={isP ? PEER_LIT : HOT_LIT} textAnchor="middle">
              {SHARD_NAMES[k]}
            </text>
          </g>,
        );
      }
      add(<g key="stripe">{items}</g>);
    }
    const sl = g(scene.shardL);
    add(<Label key="shardL" x={CX} y={CY - RY - 70} text="4 data + 2 parity = 6 shards" size={30} weight={700} opacity={sl * ringOp * (1 - g(scene.any4) * (g(scene.close) < 0.01 ? 1 : 0))} />);
    const a4 = g(scene.any4);
    if (a4 > 0.01 && pv > 0.01 && g(scene.close) < 0.01) {
      const lit = [0, 2, 3, 5];
      add(
        <g key="any4" opacity={a4 * pv}>
          {lit.map((k) => (
            <Glow key={k} uid={UID} kind="gHot" x={P(k).x} y={P(k).y} r={70} opacity={0.8} />
          ))}
          <Label x={CX} y={CY + 10} text="Any 4 of 6 rebuild it" size={30} color={HOT_LIT} />
        </g>,
      );
    }
    const cv = g(scene.cost);
    if (cv > 0.01) {
      // to scale: 60px per 1× of the region
      const U = 60;
      const X = 1020;
      add(
        <g key="cost" opacity={cv}>
          <rect x={X} y={170} width={3 * U} height={22} rx={3} fill={DISK} />
          <Label x={X} y={160} text="3 copies: 3×" size={24} color={SOFT} anchor="start" />
          <rect x={X} y={240} width={1.5 * U} height={22} rx={3} fill={HOT} />
          <Label x={X} y={230} text="6 shards: 1.5×" size={24} color={HOT_LIT} anchor="start" />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 7–8 — a tab closes; the controller repairs it
  {
    const gv = g(scene.gauge);
    if (gv > 0.01) {
      const rs = g(scene.restored);
      const n = rs > 0.5 ? 6 : 5;
      const GX = 70;
      const GY = 150;
      const bars: ReactNode[] = [];
      for (let k = 0; k < 6; k++) bars.push(<rect key={k} x={GX + k * 22} y={GY} width={18} height={40} rx={3} fill={k < n ? (k === 5 ? mix(DIM, RIGHT, rs) : RIGHT) : '#26323c'} stroke={k === 4 && g(scene.parityC) > 0 && rs < 0.5 ? PEER_LIT : 'none'} strokeWidth={2} />);
      add(
        <g key="gauge" opacity={gv}>
          {bars}
          <text x={GX} y={GY + 100} fontSize={56} fontWeight={700} fill={n === 6 ? RIGHT : HOT_LIT} fontFamily="inherit">
            {`${n} of 6`}
          </text>
          <Label x={GX} y={GY - 16} text={rs > 0.5 ? 'Desired state restored' : n === 5 ? 'still readable' : ''} size={24} color={rs > 0.5 ? RIGHT : SOFT} anchor="start" />
          <Label x={GX} y={GY + 140} text="below spec" size={26} color={TROUBLE} anchor="start" opacity={g(scene.drift) * (1 - rs)} />
          <Label x={GX} y={GY + 140} text="parity covers it" size={24} color={PEER_LIT} anchor="start" opacity={g(scene.parityC) * (1 - g(scene.drift))} />
        </g>,
      );
      add(<Label key="freshL" x={P(CLOSE).x - 40} y={P(CLOSE).y + 80} text="a fresh tab" size={28} color={TAB_LIT} opacity={g(scene.fresh) * (1 - g(scene.lists)) * gv} />);
      add(<Label key="closeL" x={P(CLOSE).x - 40} y={P(CLOSE).y + 80} text="A tab closes" size={28} color={TROUBLE} opacity={g(scene.close) * (1 - g(scene.fresh)) * gv} />);
    }
    const rb = g(scene.rebuild);
    if (rb > 0.01 && rb < 0.999 + 1 && g(scene.pub) > 0.01) {
      const srcs = [0, 1, 3, 4];
      const lnd = g(scene.land);
      const items: ReactNode[] = [];
      srcs.forEach((k, j) => {
        const u = smooth(clamp01(rb * 1.5 - j * 0.12));
        if (u <= 0 || u >= 1) return;
        const a = P(k);
        items.push(<rect key={k} x={lerp(a.x, CX, u) - 6} y={lerp(a.y, CY, u) - 6} width={12} height={12} rx={2} fill={k >= 4 ? PEER_LIT : HOT} />);
      });
      const made = clamp01(rb * 2 - 1);
      const dst = P(CLOSE);
      const ux = smooth(lnd);
      add(
        <g key="rebuild" opacity={g(scene.gauge)}>
          {items}
          <circle cx={CX} cy={CY} r={34} fill="#0e1a22" stroke={SOFT} strokeWidth={2} strokeDasharray="5 5" strokeDashoffset={-t * 20} />
          <Label x={CX} y={CY - 46} text="rebuild from survivors" size={24} color={SOFT} opacity={1 - lnd} />
          {made > 0.01 && lnd < 0.99 && <rect x={lerp(CX - 18, dst.x - 18, ux)} y={lerp(CY - 13, dst.y - 8, ux)} width={36} height={26} rx={4} fill={rgba(HOT, 0.3)} stroke={HOT} strokeWidth={2} opacity={made} />}
        </g>,
      );
    }
    const lv = g(scene.lists);
    if (lv > 0.01) {
      const LX = 1030;
      add(
        <g key="lists" opacity={lv}>
          <rect x={LX} y={140} width={200} height={150} rx={10} fill="#0e1a22" stroke={SOFT} strokeWidth={2} />
          <Label x={LX + 100} y={126} text="controller" size={26} color={SOFT} />
          <text x={LX + 18} y={176} fontSize={20} fontFamily={mono} fill={HOT_LIT}>spec    6</text>
          <text x={LX + 18} y={206} fontSize={20} fontFamily={mono} fill={RIGHT}>actual  6</text>
          <Label x={LX + 100} y={262} text="two lists, no data" size={22} color={SOFT} />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 9 — public and private halves
  {
    const hv = g(scene.halves);
    if (hv > 0.01) {
      const ph = g(scene.privH);
      const bo = g(scene.bounce);
      const lo = g(scene.lose);
      const edge = P(0).x + 60;
      const bx = bo < 0.6 ? lerp(1180, edge, smooth(bo / 0.6)) : lerp(edge, 1120, smooth((bo - 0.6) / 0.4));
      add(
        <g key="halvesL" opacity={hv}>
          <Label x={CX - 220} y={96} text="Public: the base image" size={28} color={SOFT} />
          <Label x={CX + 230} y={96} text="Private: your writes + snapshots" size={28} color={mix(SOFT, '#f19aa8', 1)} opacity={ph} />
          {bo > 0.01 && <Stripes x={bx - 30} y={CY - 90} w={60} h={50} n={5} opacity={clamp01(bo * 5)} />}
          {bo > 0.55 && <Cross x={edge + 10} y={CY - 110} s={0.9} p={clamp01((bo - 0.55) * 5)} />}
          {bo > 0.4 && <Label x={1150} y={CY - 110} text="no plaintext" size={24} color={TROUBLE} opacity={clamp01((bo - 0.4) * 4)} />}
          <g opacity={lo}>
            <TabFrame uid={UID} x={1055} y={CY + 30} w={110} h={76} bar={16} stroke={DIM} />
            <Cross x={1110} y={CY + 74} s={1} p={lo} />
            <Label x={1110} y={CY + 140} text="lose it," size={24} color={SOFT} />
            <Label x={1110} y={CY + 170} text="lose the machine" size={24} color={SOFT} />
          </g>
        </g>,
      );
    }
  }

  // ------------------------------------------------ 10–11 — the pipeline: compress, then seal
  {
    const pv = g(scene.pipe);
    if (pv > 0.01) {
      const sq = g(scene.squeeze);
      const nr = g(scene.noiseRow);
      const pn = g(scene.pressN);
      const sl = g(scene.seal);
      const sv = g(scene.sealV);
      const PX = 600;
      // plaintext row
      const ux = smooth(clamp01(sq * 1.4));
      const bw = lerp(180, 60, smooth(clamp01(sq * 1.6 - 0.4)));
      const bx = lerp(300, 760, ux);
      const plateGap = nr > 0.5 ? 0 : 0;
      void plateGap;
      const press = bump(pn * 2) * 0.6 + bump(pn * 2 - 1) * 0.6;
      add(
        <g key="pipe" opacity={pv}>
          <Label x={640} y={110} text="Compress first, while it is plaintext" size={30} weight={700} opacity={1 - sv} />
          <g opacity={1 - clamp01(sl * 1.5)}>
            <Stripes x={bx} y={170} w={bw} h={120} n={7} />
            <Label x={bx + bw / 2} y={316} text="plaintext" size={24} color={SOFT} opacity={1 - ux} />
          </g>
          {/* the press */}
          <g opacity={1 - sv}>
            <rect x={PX - 34} y={150 + 20 * bump(sq * 1.4)} width={16} height={60} rx={3} fill={SOFT} />
            <rect x={PX + 18} y={150 + 20 * bump(sq * 1.4)} width={16} height={60} rx={3} fill={SOFT} />
            <Label x={PX} y={140} text="compressor" size={22} color={SOFT} />
          </g>
          {/* noise row: nothing to squeeze */}
          <g opacity={nr}>
            <Noise x={300} y={350} w={180} h={100} n={12} seed={4} phase={t * 0.5} />
            <rect x={PX - 34 - press * 40} y={360} width={16} height={80} rx={3} fill={SOFT} />
            <rect x={PX + 18 - press * 40} y={360} width={16} height={80} rx={3} fill={SOFT} />
            <Label x={760} y={410} text="Noise can't be compressed" size={28} color={TROUBLE} anchor="start" />
          </g>
          <g opacity={g(scene.third) * (1 - sv)}>
            <Label x={790} y={316} text="about a third" size={28} weight={700} color={HOT_LIT} />
            <Tag x={790} y={350} text="an illustrative figure" color={HOT} size={20} />
          </g>
        </g>,
      );
    }
  }
  {
    const sv = g(scene.sealV);
    const sl = g(scene.seal);
      if (sv > 0.01) {
        const keyX = lerp(1150, 860, smooth(clamp01(sl * 1.5)));
        const nb = clamp01(sl * 2 - 0.8);
        const hp = scene.helpers.map((c) => g(c));
        const hv = g(scene.helpV);
        const ps = g(scene.pSplit);
        const BX = 760;
        const BY = 170;
        add(
          <g key="seal" opacity={sv}>
            <Stripes x={BX} y={BY} w={60} h={120} n={7} opacity={1 - nb} />
            <Noise x={BX} y={BY} w={60} h={120} n={4} seed={7} phase={t * 0.5} opacity={nb * (1 - ps)} />
            <KeyIcon x={keyX} y={BY + 60} s={1.3} color={HOT} opacity={1 - ps} />
            <Label x={BX + 30} y={BY - 14} text="⅓ the size, an example" size={22} color={HOT_LIT} opacity={g(scene.third) * (1 - ps)} />
            <Label x={905} y={BY + 30} text="Key: you control it" size={24} color={HOT_LIT} anchor="start" opacity={g(scene.keyL)} />
            <g opacity={g(scene.nameL)}>
              <text x={BX + 30} y={BY + 160} fontSize={24} fontFamily={mono} fill={SOFT} textAnchor="middle">
                e3b9…41
              </text>
              <Label x={BX + 30} y={BY + 200} text="Name = hash of the ciphertext" size={28} />
            </g>
            <g opacity={hv}>
              <Tick x={BX - 90} y={BY + 10} s={0.9} p={hp[0]} />
              <Label x={BX - 110} y={BY + 18} text="verify" size={24} color={RIGHT} anchor="end" opacity={hp[0]} />
              <path d={`M${BX - 130},${BY + 64} h46 m-10,-8 l10,8 l-10,8`} fill="none" stroke={TAB_LIT} strokeWidth={4} opacity={hp[1]} />
              <Label x={BX - 140} y={BY + 72} text="route" size={24} color={TAB_LIT} anchor="end" opacity={hp[1]} />
            </g>
          </g>,
        );
      }
  }

  // ------------------------------------------------ 12 — six sealed shards fly to the peers
  {
    const ps = g(scene.pSplit);
    const pf = g(scene.pFly);
    if (ps > 0.01 && pf < 0.99) {
      const items: ReactNode[] = [];
      for (let k = 0; k < 6; k++) {
        const hx = 760 + (k % 2) * 32 - 2;
        const hy = 170 + Math.floor(k / 2) * 42;
        const d = P(k);
        const u = smooth(pf);
        const w = TW * S;
        const x = lerp(hx, d.x + w / 2 - 40 * S, u);
        const y = lerp(hy, d.y - (TH * S) / 2 + 22 * S, u);
        items.push(<Noise key={k} x={x} y={y} w={30} h={30} n={5} seed={k + 3} phase={t * 0.4} opacity={ps} />);
      }
      add(<g key="pfly">{items}</g>);
    }
    const nm = scene.names.map((c) => g(c));
    const pos = [
      { i: 0, dx: 70, dy: 8, a: 'start' as const, text: 'work laptop' },
      { i: 1, dx: 64, dy: 30, a: 'start' as const, text: 'home desktop' },
      { i: 5, dx: 0, dy: -58, a: 'middle' as const, text: "teammate's idle tab" },
    ];
    pos.forEach((p, k) => add(<Label key={`nm${k}`} x={P(p.i).x + p.dx} y={P(p.i).y + p.dy} text={p.text} size={26} color={PEER_LIT} anchor={p.a} opacity={nm[k] * ringOp} />));
    add(<Tag key="madeUp" x={1110} y={P(0).y + 50} text="made-up names" color={SOFT} opacity={g(scene.madeUp)} />);
    add(<Label key="six" x={CX} y={CY + 24} text="6 shards, any 4 rebuild" size={28} weight={700} color={INK} opacity={g(scene.priv64) * lblOp * (1 - g(scene.whole))} />);
    add(<Label key="whole" x={CX} y={CY + 24} text="Lose any 2: still whole" size={30} weight={700} color={RIGHT} opacity={g(scene.whole) * lblOp} />);
  }

  // ------------------------------------------------ 13 — what one peer sees
  {
    const pv = g(scene.peer);
    if (pv > 0.01) {
      const hn = g(scene.hashN);
      const th = g(scene.three);
      const nk = g(scene.nokey);
      const X = 380;
      const Y = 130;
      add(
        <g key="peer" opacity={pv}>
          <TabFrame uid={UID} x={X} y={Y} w={520} h={320} bar={28} stroke={PEER_LIT} />
          <Label x={X + 260} y={Y - 16} text="one peer's view" size={26} color={PEER_LIT} />
          <Noise x={X + 30} y={Y + 50} w={150} h={150} n={10} seed={11} phase={t * 0.5} />
          <text x={X + 105} y={Y + 232} fontSize={24} fontFamily={mono} fill={SOFT} textAnchor="middle" opacity={hn}>
            7f3a…c1
          </text>
          <Label x={X + 350} y={Y + 80} text="Noise, named by a hash" size={26} opacity={hn} />
          <g opacity={hn}>
            <text x={X + 230} y={Y + 130} fontSize={22} fill={DIM}>filename</text>
            <Cross x={X + 360} y={Y + 124} s={0.6} p={hn} />
            <text x={X + 230} y={Y + 170} fontSize={22} fill={DIM}>owner</text>
            <Cross x={X + 360} y={Y + 164} s={0.6} p={hn} />
          </g>
          {[0, 1, 2].map((k) => (
            <Noise key={k} x={lerp(X + 600, X + 230 + k * 50, smooth(clamp01(th * 1.5 - k * 0.2)))} y={Y + 210} w={40} h={40} n={5} seed={k + 20} phase={t * 0.4} opacity={clamp01(th * 3 - k * 0.6)} />
          ))}
          <Label x={X + 300} y={Y + 290} text="3 of 6: slices of ciphertext" size={24} color={SOFT} opacity={g(scene.threeL)} />
          <g opacity={nk}>
            <LockIcon x={X + 105} y={Y + 125} s={1.6} color={HOT_LIT} />
            <Label x={X + 260} y={Y + 370} text="No key, no meaning" size={30} weight={700} color={HOT_LIT} />
          </g>
        </g>,
      );
    }
  }

  // ------------------------------------------------ 14 — restore on a brand-new device
  {
    const dv = g(scene.devV);
    if (dv > 0.01) {
      const dp = g(scene.device);
      const ul = g(scene.unlock);
      const mf = g(scene.manifest);
      const pl = g(scene.pull);
      const lg = g(scene.login);
      const sp = scene.steps.map((c) => g(c));
      const DX = lerp(1300, 1030, dp);
      const DY = 380;
      const dcx = DX + 95;
      const dcy = DY + 60;
      const arrows: ReactNode[] = [];
      if (pl > 0.01) {
        [0, 1, 2, 4, 5, 3].forEach((k) => {
          const a = P(k);
          const dead = k === OFFLINE;
          if (dead && g(scene.offline) > 0.5) return;
          arrows.push(<line key={`l${k}`} x1={a.x} y1={a.y} x2={dcx} y2={dcy} stroke={rgba(SEAL, 0.5)} strokeWidth={2} />);
          for (let j = 0; j < 2; j++) {
            const ph = (t * 0.8 + j / 2 + k * 0.17) % 1;
            arrows.push(<rect key={`d${k}${j}`} x={lerp(a.x, dcx, ph) - 5} y={lerp(a.y, dcy, ph) - 5} width={10} height={10} fill={SEAL} />);
          }
        });
      }
      add(
        <g key="device" opacity={dv}>
          {arrows}
          <TabFrame uid={UID} x={DX} y={DY} w={190} h={120} bar={20} stroke={TAB_LIT} />
          <Label x={DX + 95} y={DY + 150} text="a brand-new device" size={24} color={SOFT} opacity={1 - lg} />
          <KeyIcon x={lerp(DX + 300, DX + 95, smooth(ul))} y={DY + 70} s={1.1} color={HOT} opacity={ul * (1 - mf)} />
          <g opacity={mf * (1 - lg)}>
            {Array.from({ length: 10 }, (_, k) => (
              <rect key={k} x={DX + 20 + k * 15} y={DY + 50} width={11} height={28} rx={2} fill={k < Math.round(mf * 10) ? TAB_LIT : '#26323c'} />
            ))}
            <Label x={DX + 95} y={DY + 104} text="manifest" size={22} color={TAB_LIT} />
          </g>
          <g opacity={lg}>
            <Terminal x={DX + 8} y={DY + 26} w={174} h={86} lines={['login:']} size={22} cursor={Math.floor(t * 2) % 2} stroke={TAB_LIT} />
            <Label x={DX + 95} y={DY + 150} text="reassembled" size={26} color={RIGHT} />
          </g>
          {sp.map((v, k) => (
            <g key={`s${k}`} opacity={v}>
              <rect x={1040} y={120 + k * 52} width={180} height={40} rx={20} fill={rgba(TAB_LIT, 0.12)} stroke={TAB_LIT} strokeWidth={2} />
              <Label x={1130} y={148 + k * 52} text={['decode', 'decrypt', 'decompress', 'hash-check'][k]} size={24} color={INK} />
            </g>
          ))}
          <Label x={1130} y={P(0).y + 2 > 0 ? 100 : 100} text="any 4 of 6, in parallel" size={22} color={SOFT} opacity={pl * (1 - sp[0])} />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 15 — the honest cost: per-user keys
  {
    const av = g(scene.ab);
    if (av > 0.01) {
      const as = g(scene.abSeal);
      const ad = g(scene.abDiff);
      const ch = g(scene.chain);
      const dl = g(scene.delta);
      const mn = g(scene.minimal);
      const person = (x: number, y: number, name: string, c: string) => (
        <g>
          <circle cx={x} cy={y - 14} r={12} fill={c} />
          <path d={`M${x - 18},${y + 20} Q${x},${y - 6} ${x + 18},${y + 20} Z`} fill={c} />
          <Label x={x} y={y + 50} text={name} size={24} color={c} />
        </g>
      );
      const chainItems: ReactNode[] = [];
      for (let k = 0; k < 4; k++) {
        const on = clamp01(ch * 4 - k);
        const x = 760 + k * 115;
        const full = k === 0;
        const w = full ? 70 : lerp(70, 22, dl);
        chainItems.push(
          <g key={k} opacity={on}>
            {k > 0 && <line x1={x - 45} x2={x - 8} y1={420} y2={420} stroke={SOFT} strokeWidth={2} />}
            <Stripes x={x} y={390} w={w} h={60} n={4} color={full ? SOFT : HOT_LIT} />
            {mn > 0.01 && k === 3 && <LockIcon x={x + w + 30} y={414} s={1} color={HOT_LIT} opacity={mn} />}
          </g>,
        );
      }
      add(
        <g key="ab" opacity={av}>
          <Label x={640} y={110} text="Same file, different keys, different noise" size={28} weight={700} opacity={as} />
          {person(200, 200, 'Alice', TAB_LIT)}
          {person(200, 330, 'Bob', PEER_LIT)}
          <Tag x={200} y={420} text="made-up names" color={SOFT} />
          <Stripes x={300} y={170} w={70} h={56} n={4} />
          <Stripes x={300} y={300} w={70} h={56} n={4} />
          <KeyIcon x={lerp(420, 460, as)} y={198} s={0.9} color={TAB_LIT} opacity={as} />
          <KeyIcon x={lerp(420, 460, as)} y={328} s={0.9} color={PEER_LIT} opacity={as} />
          <Noise x={520} y={170} w={70} h={56} n={7} seed={31} phase={t * 0.5} opacity={as} />
          <Noise x={520} y={300} w={70} h={56} n={7} seed={77} phase={t * 0.5} opacity={as} />
          <g opacity={ad}>
            <text x={555} y={278} fontSize={40} fontWeight={700} fill={TROUBLE} textAnchor="middle">≠</text>
            <Label x={620} y={278} text="no dedupe" size={24} color={TROUBLE} anchor="start" />
          </g>
          {chainItems}
          <Label x={930} y={360} text="Dedupe and delta first, then seal" size={26} color={HOT_LIT} opacity={clamp01(ch * 2)} />
          <Label x={930} y={500} text="only the minimal diff is sealed" size={24} color={SOFT} opacity={mn} />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 16 — one machine, two halves
  if (fin > 0.01) {
    add(
      <g key="fin" opacity={fin}>
        <Label x={CX - 125} y={CY - 6} text="Public:" size={24} color={SOFT} opacity={finPub} />
        <Label x={CX - 125} y={CY + 24} text="placed + repaired" size={24} color={SOFT} opacity={finPub} />
        <Label x={CX + 125} y={CY - 6} text="Private:" size={24} color="#f19aa8" opacity={finPriv} />
        <Label x={CX + 125} y={CY + 24} text="sealed + scattered" size={24} color="#f19aa8" opacity={finPriv} />
        <Label x={640} y={72} text="Everyone stores it." size={34} weight={700} opacity={g(scene.everyone)} />
        <Label x={640} y={CY + RY + 90} text="Only you can read it." size={34} weight={700} color={HOT_LIT} opacity={g(scene.onlyYou)} />
      </g>,
    );
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={640} y={300} rx={640} ry={300} />
      {parts}
    </g>
  );
}

export const vizScene = () => scene;

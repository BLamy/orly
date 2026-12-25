// The Key-Value Store, chapter 2: the keyspace itself — twelve keys sorted by key % N into bins, a stampede when N
// grows, then one fixed line of hash values that curls into the hash ring, where a new node takes only one arc.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BAD,
  DIM,
  FONT,
  GOOD,
  INK,
  KEY,
  KeyChip,
  Label,
  MONO,
  NODE_COLOR,
  NODE_LIGHT,
  NODE_S,
  NodeTile,
  OUR_S,
  Pool,
  RINGC,
  TAU,
  backOut,
  clamp,
  depthScale,
  lerp,
  mix,
  ramp,
  smooth,
  span,
  win,
} from './cast';
import type { NodeId } from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;

const T = {
  keyspace: voice.on(0, 'keyspace'),
  arith: voice.on(0, 'arithmetic'),
  hash: voice.on(0, 'hash the key'),
  mod: voice.on(0, 'mod the number of nodes'),
  e0: voice.end(0),
  n34: voice.on(1, 'N changes from 3 to 4'),
  redo: voice.on(1, 'redoing'),
  three: voice.on(1, '3'),
  four: voice.on(1, '4'),
  threeIn4: voice.on(1, 'three keys in four'),
  stampede: voice.on(1, 'stampede'),
  e1: voice.end(1),
  away: voice.on(2, 'throws away N'),
  hashKeys: voice.on(2, 'Hash keys'),
  nodes2: voice.on(2, 'nodes'),
  fixed: voice.on(2, 'one fixed space'),
  never: voice.on(2, 'never changes size'),
  everything: voice.on(2, 'everything a hash function'),
  e2: voice.end(2),
  l3: voice.at(3),
  ends: voice.on(3, 'two ends'),
  wrap: voice.on(3, 'wrap around'),
  glue: voice.on(3, 'glue the ends together'),
  e3: voice.end(3),
  ring: voice.on(4, 'hash ring'),
  walks: voice.on(4, 'walks clockwise'),
  first: voice.on(4, 'first node it meets'),
  e4: voice.end(4),
  l5: voice.at(5),
  joins: voice.on(5, 'fourth node joins'),
  arc: voice.on(5, 'one arc'),
  only: voice.on(5, 'only the keys inside that arc move'),
  e5: voice.end(5),
  oneIn4: voice.on(6, 'about one key in four'),
  compare: voice.on(6, 'Compare that with the stampede'),
  pitch: voice.on(6, 'whole sales pitch'),
  e6: voice.end(6),
  l7: voice.at(7),
  point: voice.on(7, 'hashes to a point'),
  walk7: voice.on(7, 'walks clockwise'),
  nodeB: voice.on(7, 'node B'),
  e7: voice.end(7),
  l8: voice.at(8),
  nodeC: voice.on(8, 'node C'),
  nodeD: voice.on(8, 'then node D'),
  next: voice.on(8, 'Next in line'),
};

// ───────────────────────── data ─────────────────────────

/** Twelve example keys, 0 to 11: bin k % 3, then k % 4. Keys 0, 1 and 2 stay; the other nine move. */
const KEYS = Array.from({ length: 12 }, (_, k) => k);
const MOVES = KEYS.map((k) => k % 3 !== k % 4);
const MOVED = MOVES.filter(Boolean).length; // 9

/** Forty key positions on the ring, an example draw (seed 4242, jittered evenly); 9 fall in D's arc 0.615–0.845. */
const KEY_S = [
  0.013, 0.034, 0.07, 0.088, 0.115, 0.134, 0.158, 0.186, 0.21, 0.239, 0.267, 0.291, 0.314, 0.339, 0.361, 0.392, 0.419,
  0.432, 0.465, 0.481, 0.507, 0.533, 0.556, 0.582, 0.604, 0.632, 0.662, 0.686, 0.714, 0.737, 0.77, 0.785, 0.806, 0.834,
  0.856, 0.89, 0.916, 0.934, 0.969, 0.979,
];
/** Which of the forty dots the twelve keys become. */
const KEY_DOT = KEYS.map((k) => 1 + k * 3 + (k > 8 ? 1 : 0));

const N3: NodeId[] = ['A', 'B', 'C'];
const N4: NodeId[] = ['A', 'B', 'C', 'D'];
function ownerOf(s: number, nodes: NodeId[]): NodeId {
  let best = nodes[0];
  let bestD = Infinity;
  for (const n of nodes) {
    const d = (((NODE_S[n] - s) % 1) + 1) % 1;
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}
const OWN3 = KEY_S.map((s) => ownerOf(s, N3));
const OWN4 = KEY_S.map((s) => ownerOf(s, N4));
const IN_ARC = KEY_S.map((_, i) => OWN3[i] !== OWN4[i]);
const RING_MOVED = IN_ARC.filter(Boolean).length; // 9 of 40

/** Three short demo walks: a dot a little before each node, walking to it. */
const DEMO = N3.map((n) => {
  let best = 0;
  let bd = Infinity;
  KEY_S.forEach((s, i) => {
    if (OWN3[i] !== n) return;
    const g = (((NODE_S[n] - s) % 1) + 1) % 1;
    const d = Math.abs(g - 0.075);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
});

// ───────────────────────── geometry ─────────────────────────

const ROW_Y = 140;
const rowX = (k: number) => 640 + (k - 5.5) * 88;
const BIN_BOTTOM = 486;
const BIN3_X = [300, 520, 740];
const BIN4_X = [270, 470, 670, 870];
const BIN_W = 150;
const BIN_TOP = 200;
const slotY = (slot: number) => BIN_BOTTOM - 40 - slot * 66;

const LINE_Y = 330;
const LINE_L = 1040;
const R0 = 200; // the circle the line curls into, before it tilts
const CY = 290;
const KX = 330 / R0;
const KY = 178 / R0;

interface P {
  x: number;
  y: number;
  depth: number;
}
/** Position s on the strip as it curls (b: 0 line → 1 circle) and tilts (u: 0 flat → 1 the ring). */
function strip(s: number, b: number, u: number): P {
  const L = lerp(LINE_L, TAU * R0, b);
  let x: number;
  let y: number;
  if (b < 1e-4) {
    x = 640 + L * (s - 0.5);
    y = 0;
  } else {
    const phi = TAU * b * (s - 0.5);
    const rho = L / (TAU * b);
    x = 640 + rho * Math.sin(phi);
    y = rho * (1 - Math.cos(phi));
  }
  y += lerp(LINE_Y, CY - R0, b);
  return { x: 640 + (x - 640) * lerp(1, KX, u), y: CY + (y - CY) * lerp(1, KY, u), depth: u * b * Math.cos(TAU * s) };
}

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, { x: 470, y: 320, k: 1.25 }, { at: T.l7 + 0.2, dur: 1.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: T.l8, dur: 1.5, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────

function KeyTile({ x, y, k, moved, glow, scale = 1, opacity = 1 }: { x: number; y: number; k: number; moved: number; glow: number; scale?: number; opacity?: number }) {
  if (opacity <= 0 || scale <= 0.01) return null;
  const fill = mix('#253149', '#4a1f2b', moved);
  const edge = mix(mix('#7f93b5', '#ffffff', glow), BAD, moved);
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      {glow > 0 && <rect x={-40} y={-36} width={80} height={72} rx={18} fill="#9fc4ff" opacity={0.18 * glow} />}
      <rect x={-31} y={-27} width={62} height={54} rx={11} fill={fill} stroke={edge} strokeWidth={3} />
      <rect x={-26} y={-23} width={52} height={14} rx={7} fill="#ffffff" opacity={0.08} />
      <text y={11} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill={INK}>
        {k}
      </text>
    </g>
  );
}

// ───────────────────────── render ─────────────────────────

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const cam = s.get(scene.cam);
  const toScreen = (x: number, y: number) => ({ x: 640 + (x - cam.x) * cam.k, y: 360 + (y - cam.y) * cam.k });

  // ── phases
  const rowIn = (k: number) => ramp(t, 0.2 + k * 0.1, 0.6, backOut);
  const lit = (k: number) => Math.sin(Math.PI * span(t, T.hash + k * 0.08, T.hash + k * 0.08 + 0.7));
  const fallIn = (k: number) => ramp(t, T.mod + k * 0.07, 0.8);
  const binsIn = ramp(t, T.mod - 0.1, 0.6);
  const respace = ramp(t, T.n34, 1.0);
  const bin4In = ramp(t, T.n34 + 0.2, 0.8, backOut);
  const jump = (k: number) => ramp(t, T.redo + k * 0.08, 0.9);
  const binsAway = ramp(t, T.away, T.hashKeys + 0.9 - T.away, (u) => u * u);
  const toLine = (k: number) => ramp(t, T.hashKeys + k * 0.05, 1.0);
  const lineDraw = ramp(t, T.hashKeys, 0.9);
  const nodesIn = (j: number) => ramp(t, T.nodes2 + j * 0.15, 0.6, backOut);
  const extraIn = (i: number) => ramp(t, T.everything + (i % 28) * 0.04, 0.6, backOut);
  const curl = smooth(ramp(t, T.glue, 1.8, (u) => u));
  const tilt = ramp(t, T.ring, 1.2);
  const sweep = ramp(t, T.first, 1.1, (u) => u);
  const dJoin = ramp(t, T.joins, 0.7, backOut);
  const arcGlow = ramp(t, T.arc, 0.6) * (1 - ramp(t, T.e6, 0.6));
  const shift = ramp(t, T.only, 1.0);
  const cmp = ramp(t, T.compare, 1.0) * (1 - ramp(t, T.e6 + 0.6, 1.0));
  const card = ramp(t, T.compare + 0.9, 0.5) * (1 - ramp(t, T.e6 + 0.05, 0.5));

  // ── the strip (line → ring) and its texture
  const onStage = lineDraw > 0;
  const P = (sv: number) => strip(sv, curl, tilt);
  // the ring slides left and shrinks while the comparison card is up
  const gk = lerp(1, 0.8, cmp);
  const gx = lerp(0, -200, cmp);
  const ringXf = `translate(${640 + gx},${CY}) scale(${gk}) translate(-640,${-CY})`;

  const stripNodes: ReactNode[] = [];
  if (onStage) {
    const n = 120;
    const visible = lineDraw;
    let d = '';
    let dHi = '';
    for (let i = 0; i <= n; i++) {
      const sv = (i / n) * visible;
      const p = P(sv);
      d += `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      dHi += `${i ? 'L' : 'M'}${p.x.toFixed(1)},${(p.y - 3).toFixed(1)}`;
    }
    const depthOff = 8 * tilt;
    let dSide = '';
    for (let i = 0; i <= n; i++) {
      const p = P((i / n) * visible);
      dSide += `${i ? 'L' : 'M'}${p.x.toFixed(1)},${(p.y + depthOff).toFixed(1)}`;
    }
    stripNodes.push(
      <path key="glow" d={d} fill="none" stroke={RINGC} strokeWidth={46} opacity={0.05 + 0.05 * (1 - tilt)} strokeLinecap="round" />,
      <path key="side" d={dSide} fill="none" stroke={RINGC} strokeWidth={14} opacity={0.2 * tilt} strokeLinecap="round" />,
      <path key="band" d={d} fill="none" stroke={RINGC} strokeWidth={14} opacity={0.35 + 0.25 * (1 - tilt)} strokeLinecap="round" />,
      <path key="hi" d={dHi} fill="none" stroke="#dbe8ff" strokeWidth={1.6} opacity={0.55} />,
    );
    // ticks flowing along the strip
    for (let i = 0; i < 96; i++) {
      const sv = (i / 96 + (t * 0.004)) % 1;
      if (sv > visible) continue;
      const p = P(sv);
      const q = P(Math.min(1, sv + 0.002));
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l;
      const ny = dx / l;
      const len = i % 8 === 0 ? 9 : 4;
      stripNodes.push(<line key={`t${i}`} x1={p.x - nx * len} y1={p.y - ny * len} x2={p.x + nx * len} y2={p.y + ny * len} stroke={RINGC} strokeWidth={1.4} opacity={0.3 + 0.15 * p.depth} />);
    }
    // ownership tint on the band
    const ownOp = sweep;
    if (ownOp > 0) {
      const nodes = dJoin > 0.5 ? N4 : N3;
      const sorted = [...nodes].sort((a, b) => NODE_S[a] - NODE_S[b]);
      sorted.forEach((nd, j) => {
        const prev = sorted[(j - 1 + sorted.length) % sorted.length];
        let s0 = NODE_S[prev];
        const s1 = NODE_S[nd];
        if (s0 > s1) s0 -= 1;
        let path = '';
        const steps = 40;
        for (let k = 0; k <= steps; k++) {
          let sv = lerp(s0, s1, k / steps);
          if (sv < 0) sv += 1;
          // the sweep reveals tint clockwise from the seam
          const p = P(sv);
          path += `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }
        stripNodes.push(<path key={`own${nd}`} d={path} fill="none" stroke={NODE_LIGHT[nd]} strokeWidth={8} opacity={0.42 * ownOp} />);
      });
    }
    // D's new arc glowing
    if (arcGlow > 0) {
      let path = '';
      for (let k = 0; k <= 40; k++) {
        const p = P(lerp(NODE_S.C, NODE_S.D, k / 40));
        path += `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }
      stripNodes.push(
        <path key="arcG" d={path} fill="none" stroke={NODE_LIGHT.D} strokeWidth={34} opacity={0.16 * arcGlow} strokeLinecap="round" />,
        <path key="arcL" d={path} fill="none" stroke={NODE_LIGHT.D} strokeWidth={8} opacity={0.9 * arcGlow} strokeLinecap="round" />,
      );
    }
  }

  // ── end caps of the line
  const capOp = win(t, T.fixed, T.glue + 1.4, 0.5, 0.4);
  const capPulse = Math.sin(Math.PI * span(t, T.ends, T.ends + 0.8));
  const capL = P(0);
  const capR = P(Math.min(1, lineDraw));

  // ── dots
  const dotNodes: ReactNode[] = [];
  KEY_S.forEach((sv, i) => {
    const keyIdx = KEY_DOT.indexOf(i);
    let op: number;
    if (keyIdx >= 0) op = clamp((toLine(keyIdx) - 0.6) / 0.4);
    else op = extraIn(i);
    if (op <= 0) return;
    const p = P(sv);
    const swept = sweep > 0 && (sv <= sweep || sweep >= 1) ? 1 : 0;
    const owner = IN_ARC[i] ? (shift > 0 ? 'D' : OWN3[i]) : OWN3[i];
    const ownCol = IN_ARC[i] ? mix(NODE_LIGHT[OWN3[i]], NODE_LIGHT.D, shift) : NODE_LIGHT[owner];
    const col = swept ? ownCol : '#9aa6bb';
    // keys in D's arc hop outward as they change hands, and pulse when counted
    const hop = IN_ARC[i] ? Math.sin(Math.PI * shift) * 18 : 0;
    const pulse = IN_ARC[i] ? Math.max(0, Math.sin(Math.PI * span(t, T.oneIn4, T.oneIn4 + 1.2))) : 0;
    const cx = p.x;
    const cy = p.y - hop * 0.6;
    const r = (8 + pulse * 4) * depthScale(p.depth);
    dotNodes.push(
      <g key={i} opacity={op}>
        {pulse > 0 && <circle cx={cx} cy={cy} r={r + 8} fill={NODE_LIGHT.D} opacity={0.25 * pulse} />}
        <circle cx={cx} cy={cy} r={r} fill={col} stroke="#0a0d16" strokeWidth={1.5} />
      </g>,
    );
  });

  // ── nodes on the strip
  const nodeOrder: NodeId[] = ['A', 'B', 'C', 'D'];
  const nodeList: Array<{ depth: number; node: ReactNode }> = [];
  nodeOrder.forEach((id, j) => {
      const inK = id === 'D' ? dJoin : nodesIn(j);
      if (inK <= 0) return;
      const p = P(NODE_S[id]);
      const size = 60 * depthScale(p.depth);
      const homeLit = id === 'B' ? ramp(t, T.nodeB, 0.5) : 0;
      const glowB = id === 'B' ? ramp(t, T.nodeB, 0.6) : 0;
      const halo = id === 'C' ? ramp(t, T.nodeC, 0.5) : id === 'D' ? ramp(t, T.nodeD, 0.5) : 0;
      const drop = (1 - inK) * -60;
      nodeList.push({
        depth: p.depth,
        node: (
          <g key={id}>
            {halo > 0 && (
              <circle cx={p.x} cy={p.y} r={52} fill="none" stroke={NODE_LIGHT[id]} strokeWidth={3} strokeDasharray="8 8" strokeDashoffset={-t * 12} opacity={halo} />
            )}
            <NodeTile id={id} x={p.x} y={p.y + drop} size={size * clamp(inK, 0, 1.2)} lit={homeLit} glow={glowB} opacity={clamp(inK * 2)} />
          </g>
        ),
      });
  });
  const nodeNodes = nodeList.sort((a, b) => a.depth - b.depth).map((n) => n.node);

  // ── demo walks
  const walkNodes: ReactNode[] = [];
  const walkP = ramp(t, T.walks, 1.3, (u) => u);
  const walkOp = win(t, T.walks, T.e4 + 0.1, 0.2, 0.5);
  const out = (p: P) => {
    const dx = p.x - 640;
    const dy = (p.y - CY) * 1.8;
    const l = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / l) * 30, y: p.y + (dy / l) * 30 };
  };
  if (walkOp > 0)
    DEMO.forEach((i, j) => {
      const s0 = KEY_S[i];
      let s1 = NODE_S[N3[j]];
      if (s1 < s0) s1 += 1;
      const end = lerp(s0, s1 - 0.025, walkP);
      let path = '';
      for (let k = 0; k <= 24; k++) {
        const p = out(P(lerp(s0, end, k / 24) % 1));
        path += `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }
      const tip = out(P(end % 1));
      const pre = out(P((end - 0.004) % 1));
      const ang = Math.atan2(tip.y - pre.y, tip.x - pre.x);
      walkNodes.push(
        <g key={j} opacity={walkOp}>
          <path d={path} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="4 8" strokeLinecap="round" />
          <path d="M0,0 L-14,-8 L-14,8 Z" fill={INK} transform={`translate(${tip.x},${tip.y}) rotate(${(ang * 180) / Math.PI})`} />
        </g>,
      );
    });

  // ── user:42 on the ring
  const ourIn = ramp(t, T.point, 0.6, backOut);
  const ourWalk = ramp(t, T.walk7, 1.4);
  const ourP = P(OUR_S);
  const ourEnd = lerp(OUR_S, NODE_S.B - 0.02, ourWalk);
  let ourPath = '';
  for (let k = 0; k <= 16; k++) {
    const p = P(lerp(OUR_S, ourEnd, k / 16));
    ourPath += `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }
  const ourScreen = toScreen(ourP.x, ourP.y);

  // ── the wrap-around arc over the line
  const wrapOp = win(t, T.wrap, T.glue + 0.2, 0.4, 0.5);
  const wrapDraw = ramp(t, T.wrap, 1.0);

  // ── bins
  const binX = (b: number, n: number) => (n === 3 ? BIN3_X[b] : BIN4_X[b]);
  const binNodes: ReactNode[] = [];
  if (binsIn > 0 && binsAway < 1) {
    for (let b = 0; b < 4; b++) {
      const x = b < 3 ? lerp(BIN3_X[b], BIN4_X[b], respace) : lerp(1180, BIN4_X[3], bin4In);
      const op = (b < 3 ? binsIn : clamp(bin4In * 1.5)) * (1 - binsAway);
      if (op <= 0) continue;
      const y = binsAway * 320;
      binNodes.push(
        <g key={b} opacity={op} transform={`translate(0,${y})`}>
          <rect x={x - BIN_W / 2} y={BIN_TOP} width={BIN_W} height={BIN_BOTTOM - BIN_TOP} rx={16} fill="#101828" stroke="#5d7396" strokeWidth={2.5} />
          <rect x={x - BIN_W / 2 + 8} y={BIN_TOP + 6} width={BIN_W - 16} height={10} rx={5} fill="#ffffff" opacity={0.06} />
          <circle cx={x} cy={BIN_TOP - 4} r={22} fill="#1a2438" stroke="#9fc4ff" strokeWidth={2.5} />
          <text x={x} y={BIN_TOP + 6} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={INK}>
            {b}
          </text>
        </g>,
      );
    }
  }

  // ── key tiles (before they become dots)
  const tileNodes: ReactNode[] = [];
  KEYS.forEach((k) => {
    const inK = rowIn(k);
    if (inK <= 0) return;
    const f = fallIn(k);
    const j = jump(k);
    const tl = toLine(k);
    if (tl >= 1) return;
    // row → bin (N=3)
    const b3 = k % 3;
    const s3 = Math.floor(k / 3);
    const b4 = k % 4;
    const s4 = Math.floor(k / 4);
    const x3 = lerp(BIN3_X[b3], BIN4_X[b3], respace);
    const rise = ramp(t, T.arith - 0.6, 1.0);
    const rx = lerp(640 + (rowX(k) - 640) * 1.06, rowX(k), rise);
    const ry = lerp(300, ROW_Y, rise);
    let x = lerp(rx, x3, f);
    let y = lerp(ry, slotY(s3), f) - Math.sin(Math.PI * f) * 40;
    if (j > 0) {
      x = lerp(x3, BIN4_X[b4], j);
      y = lerp(slotY(s3), slotY(s4), j) - (MOVES[k] ? Math.sin(Math.PI * j) * 110 : 0);
    }
    // keys hover as the bins fall away, then fly onto the line
    const bob = Math.sin(t * 1.4 + k) * 3 * (1 - f * 0.6);
    if (tl > 0) {
      const p = P(KEY_S[KEY_DOT[k]]);
      x = lerp(x, p.x, tl);
      y = lerp(y, p.y, tl);
    }
    const moved = MOVES[k] ? ramp(t, T.redo + k * 0.08, 0.5) * (1 - ramp(t, T.hashKeys, 0.6)) : 0;
    tileNodes.push(
      <KeyTile key={k} k={k} x={x} y={y + bob} moved={moved} glow={lit(k)} scale={lerp(1, 0.2, tl) * (0.6 + 0.4 * inK) * lerp(1.3, 1.1, ramp(t, T.arith - 0.6, 1.0))} opacity={clamp(inK) * (1 - clamp((tl - 0.6) / 0.4))} />,
    );
    if (MOVES[k] && j > 0 && j < 1) {
      // the red arc of the jump
      const xs = x3;
      const xe = BIN4_X[b4];
      const ys = slotY(s3);
      const ye = slotY(s4);
      const mx = (xs + xe) / 2;
      const my = Math.min(ys, ye) - 150;
      tileNodes.push(<path key={`a${k}`} d={`M${xs},${ys} Q${mx},${my} ${xe},${ye}`} fill="none" stroke={BAD} strokeWidth={3} strokeDasharray="6 8" opacity={0.7 * Math.sin(Math.PI * j)} />);
    }
  });

  // ── right column: formula, N, and the count of moved keys
  const formOp = ramp(t, T.arith, 0.5) * (1 - ramp(t, T.n34 - 0.1, 0.4));
  const strike = ramp(t, T.away, 0.5);
  const nOp = ramp(t, T.n34, 0.5) * (1 - ramp(t, T.hashKeys + 0.3, 0.6));
  const barP = ramp(t, T.threeIn4, 1.0);
  const barOp = win(t, T.threeIn4, T.hashKeys + 0.3, 0.4, 0.6);
  const shake = T.stampede <= t && t < T.stampede + 0.8 ? Math.sin(t * 60) * 4 * (1 - span(t, T.stampede, T.stampede + 0.8)) : 0;

  // ── labels on the ring
  const ringName = win(t, T.ring, T.l5 + 1.5, 0.6, 0.5);
  const ruleOp = win(t, T.first, T.l5 + 1.5, 0.5, 0.5);
  const joinLbl = win(t, T.joins, T.e5 + 0.1, 0.4, 0.5);
  const arcLbl = win(t, T.arc, T.e5 + 0.1, 0.4, 0.5);
  const oneIn4Op = ramp(t, T.oneIn4, 0.4) * (1 - ramp(t, T.e6 + 0.05, 0.5));

  // ring-space points shown on screen (labels live outside the camera so they keep their size)
  const ringToScreen = (x: number, y: number) => {
    const gx2 = 640 + gx + (x - 640) * gk;
    const gy2 = CY + (y - CY) * gk;
    return toScreen(gx2, gy2);
  };
  const dPt = ringToScreen(P(NODE_S.D).x, P(NODE_S.D).y);
  const cPt = ringToScreen(P(NODE_S.C).x, P(NODE_S.C).y);
  const bPt = ringToScreen(P(NODE_S.B).x, P(NODE_S.B).y);

  // L6 card: ring vs mod N, to scale from zero
  const BAR_X = 840;
  const BAR_W = 360;
  const ringBar = ramp(t, T.compare + 0.9, 0.9);
  const modBar = ramp(t, T.compare + 1.2, 0.9);
  // where "ring: about 1 in 4 move" sits: inside the ring, then on the card
  const lblX = lerp(640, BAR_X, cmp);
  const lblY = lerp(282, 232, cmp);

  return (
    <g>
      <Camera {...cam}>
        <Pool x={640} y={300} rx={600} ry={300} opacity={1} />
        <g transform={`translate(${shake},0)`}>
          {binNodes}
          {tileNodes}
        </g>
        <g transform={ringXf}>
          {stripNodes}
          {wrapOp > 0 && (
            <g opacity={wrapOp}>
              <path
                d={`M${capR.x},${capR.y - 20} C${capR.x},${LINE_Y - 260} ${capL.x},${LINE_Y - 260} ${capL.x},${capL.y - 20}`}
                fill="none"
                stroke={INK}
                strokeWidth={3}
                strokeDasharray="10 10"
                strokeDashoffset={-t * 20}
                opacity={wrapDraw}
              />
              {wrapDraw > 0.95 && <path d="M0,0 L-9,-16 L9,-16 Z" fill={INK} transform={`translate(${capL.x},${capL.y - 18})`} />}
            </g>
          )}
          {capOp > 0 &&
            [capL, capR].map((p, k) => (
              <g key={k} opacity={capOp}>
                <circle cx={p.x} cy={p.y} r={14 + capPulse * 8} fill="none" stroke={INK} strokeWidth={3} opacity={0.6 + 0.4 * capPulse} />
                <circle cx={p.x} cy={p.y} r={6} fill={INK} />
              </g>
            ))}
          {walkNodes}
          {dotNodes}
          {ourIn > 0 && (
            <g opacity={ourIn}>
              {ourWalk > 0 && <path d={ourPath} fill="none" stroke={KEY} strokeWidth={6} strokeLinecap="round" />}
              <circle cx={ourP.x} cy={ourP.y} r={11} fill={KEY} stroke="#2a1606" strokeWidth={2} />
            </g>
          )}
          {nodeNodes}
        </g>
      </Camera>

      {/* ── overlay words (screen space) ── */}
      <Label x={640} y={72} size={26} color={DIM} opacity={win(t, 0.4, T.mod + 0.8, 0.5, 0.5)}>
        keys 0 to 11: an example
      </Label>
      <Label x={1110} y={250} size={46} font={MONO} weight={700} opacity={formOp}>
        key % N
      </Label>
      {nOp > 0 && (
        <g opacity={nOp}>
          <Label x={1110} y={262} size={46} weight={700}>
            {t < T.four ? 'N = 3' : 'N: 3 → 4'}
          </Label>
          {strike > 0 && <line x1={1000} y1={246} x2={1000 + 220 * strike} y2={246} stroke={BAD} strokeWidth={7} strokeLinecap="round" />}
        </g>
      )}
      {barOp > 0 && (
        <g opacity={barOp}>
          <rect x={1010} y={350} width={200} height={22} rx={11} fill="#1a2234" stroke="#4a5a78" strokeWidth={2} />
          <rect x={1010} y={350} width={200 * 0.75 * barP} height={22} rx={11} fill={BAD} />
          {/* the count and its name, one block */}
          <text x={1110} y={428} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={56} fill={BAD}>
            {`${MOVED} of 12`}
            <tspan x={1110} dy={38} fontSize={28} fontWeight={600} fill={INK}>
              keys moved
            </tspan>
          </text>
        </g>
      )}

      {/* the line's ends */}
      <Label x={100} y={LINE_Y + 56} anchor="start" size={28} color={DIM} opacity={win(t, T.fixed + 0.2, T.glue, 0.5, 0.4)}>
        smallest hash
      </Label>
      <Label x={1180} y={LINE_Y + 56} anchor="end" size={28} color={DIM} opacity={win(t, T.fixed + 0.2, T.glue, 0.5, 0.4)}>
        largest hash
      </Label>
      {(() => {
        const op = win(t, T.never, T.glue, 0.5, 0.4);
        if (op <= 0) return null;
        return (
          <g opacity={op}>
            <line x1={120} y1={LINE_Y - 44} x2={1160} y2={LINE_Y - 44} stroke={DIM} strokeWidth={2} />
            <line x1={120} y1={LINE_Y - 54} x2={120} y2={LINE_Y - 34} stroke={DIM} strokeWidth={2} />
            <line x1={1160} y1={LINE_Y - 54} x2={1160} y2={LINE_Y - 34} stroke={DIM} strokeWidth={2} />
            <Label x={640} y={LINE_Y - 60} size={30}>
              same size, always
            </Label>
          </g>
        );
      })()}
      <Label x={640} y={LINE_Y - 216} size={30} opacity={win(t, T.wrap + 0.3, T.glue + 0.3, 0.5, 0.4)}>
        largest wraps to smallest
      </Label>
      {(() => {
        const op = win(t, T.glue + 1.7, T.ring - 0.1, 0.5, 0.5);
        if (op <= 0) return null;
        return (
          <g opacity={op}>
            <Label x={640} y={410} size={28}>
              largest wraps to smallest
            </Label>
            <path d="M640,424 L640,452" stroke={INK} strokeWidth={3} />
            <path d="M632,446 L640,460 L648,446 Z" fill={INK} />
          </g>
        );
      })()}

      {/* ring words */}
      <Label x={640} y={262} size={40} weight={800} opacity={ringName}>
        hash ring
      </Label>
      <Label x={640} y={318} size={30} opacity={ruleOp}>
        first node clockwise
      </Label>
      <Label x={640} y={356} size={22} color={DIM} opacity={ruleOp}>
        node places: an example
      </Label>
      <Label x={dPt.x + 60} y={dPt.y + 70} size={28} opacity={joinLbl}>
        node D joins
      </Label>
      <Label x={cPt.x - 40} y={(cPt.y + dPt.y) / 2 + 10} anchor="end" size={28} color={NODE_LIGHT.D} opacity={arcLbl}>
        only this arc moves
      </Label>

      {/* L6: the count, then the comparison */}
      {oneIn4Op > 0 && (
        <g opacity={oneIn4Op}>
          <Label x={lblX} y={lblY} anchor={cmp > 0.5 ? 'start' : 'middle'} size={30} weight={700} color={cmp > 0.5 ? INK : NODE_LIGHT.D}>
            ring: about 1 in 4 move
          </Label>
          <Label x={lerp(640, BAR_X, cmp)} y={lblY + 34 + cmp * 58} anchor={cmp > 0.5 ? 'start' : 'middle'} size={22} color={DIM}>
            {`an example draw: ${RING_MOVED} of 40`}
          </Label>
        </g>
      )}
      {card > 0 && (
        <g opacity={card}>
          <rect x={BAR_X} y={250} width={BAR_W * (RING_MOVED / 40) * ringBar} height={30} rx={8} fill={GOOD} />
          <line x1={BAR_X} y1={240} x2={BAR_X} y2={444} stroke={DIM} strokeWidth={2} />
          <Label x={BAR_X} y={386} anchor="start" size={30} weight={700}>
            mod N: about 3 in 4 move
          </Label>
          <rect x={BAR_X} y={404} width={BAR_W * (MOVED / 12) * modBar} height={30} rx={8} fill={BAD} />
          <Label x={BAR_X} y={470} anchor="start" size={22} color={DIM}>
            {`${MOVED} of 12 keys`}
          </Label>
        </g>
      )}

      {/* L7–L8: user:42 and its home */}
      {ourIn > 0 && (
        <g opacity={ourIn}>
          <line x1={ourScreen.x - 14} y1={ourScreen.y} x2={ourScreen.x - 70} y2={ourScreen.y + 4} stroke={KEY} strokeWidth={3} />
          <KeyChip x={ourScreen.x - 130} y={ourScreen.y + 6} />
        </g>
      )}
      <Label x={bPt.x} y={bPt.y - 56 * (cam.k > 1.1 ? 1.25 : 1)} size={32} weight={800} color={NODE_LIGHT.B} opacity={ramp(t, T.nodeB, 0.5)}>
        home: B
      </Label>
      {(() => {
        const a = ramp(t, T.next, 0.5, backOut);
        if (a <= 0) return null;
        const tags: Array<[number, number, string]> = [
          [cPt.x + 46, cPt.y - 46, '1'],
          [dPt.x + 50, dPt.y - 44, '2'],
        ];
        return (
          <g>
            {tags.map(([x, y, n]) => (
              <g key={n} transform={`translate(${x},${y}) scale(${a})`}>
                <circle r={20} fill="#0d1422" stroke={INK} strokeWidth={2.5} />
                <text y={8} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} fill={INK}>
                  {n}
                </text>
              </g>
            ))}
            <Label x={1105} y={290} size={30} weight={700} opacity={clamp(a)}>
              next in line
            </Label>
          </g>
        );
      })()}
    </g>
  );
}

export const vizScene = () => scene;

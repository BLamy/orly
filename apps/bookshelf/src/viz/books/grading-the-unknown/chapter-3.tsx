// Grading the Unknown, chapter 3: the gauge reads qubits per spot beside a turning lattice, there from the first frame.
// In version 1 the cap of four was checked on small pieces; twelve runs drop below the amber reference and five win the
// top score, until a lamp shows that the real interactions those pieces add up to run past the cap. In version 2, 20 of
// 24 runs rest on a floor at two, three other tasks' wrong passes hang on a healthy stamp, and its rule plate glows.
import type { ReactNode } from 'react';
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  AMBER,
  BRASS,
  DIM,
  GAP,
  GLASS,
  Gauge,
  INK,
  Label,
  Loupe,
  Mark,
  RecordLine,
  Seal,
  Stamp,
  clamp,
  gy,
  lerp,
  pathD,
  smooth,
  span,
  stag,
} from './cast';
import type { GaugeGeom, Pt } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'grading-the-unknown-3';

const G: GaugeGeom = { x: 380, top: 96, bot: 470, w: 128 };
// the gauge reads from 0.8 at its foot to 2.8 at its top; no zero is drawn, and nothing is a bar
const LO = 0.8;
const HI = 2.8;
const Y25 = gy(G, 2.5, LO, HI);
const Y2 = gy(G, 2, LO, HI);
const QUBIT = '#5eead4';
const GOLD = '#ffd84d';

// ── the lattice: a 3×3×3 cube of spots, turning slowly (a sketch of a grid, not real data) ──
const LC = { x: 890, y: 300, s: 104 };
type V3 = [number, number, number];
const NODES: V3[] = [];
for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) NODES.push([i, j, k]);
const nodeIdx = (v: V3) => (v[0] + 1) * 9 + (v[1] + 1) * 3 + (v[2] + 1);
const EDGES: [number, number][] = [];
NODES.forEach((a, ia) =>
  NODES.forEach((b, ib) => {
    if (ib <= ia) return;
    const d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
    if (d === 1) EDGES.push([ia, ib]);
  }),
);
const PAIR = nodeIdx([1, -1, 1]);
const CHAINS: number[][] = [
  [[-1, -1, -1], [0, -1, -1], [1, -1, -1], [1, 0, -1], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1]],
  [[-1, 1, 1], [-1, 0, 1], [-1, -1, 1], [0, -1, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1]],
  [[-1, 1, -1], [-1, 0, -1], [-1, 0, 0], [0, 0, 0], [0, 0, -1], [0, 1, -1], [1, 1, -1]],
].map((c) => c.map((v) => nodeIdx(v as V3)));
const TILT = -0.42;
function project(v: V3, theta: number): { x: number; y: number; z: number } {
  const [x0, y0, z0] = [v[0] * LC.s, v[1] * LC.s, v[2] * LC.s];
  const x1 = x0 * Math.cos(theta) + z0 * Math.sin(theta);
  const z1 = -x0 * Math.sin(theta) + z0 * Math.cos(theta);
  const y2 = y0 * Math.cos(TILT) - z1 * Math.sin(TILT);
  const z2 = y0 * Math.sin(TILT) + z1 * Math.cos(TILT);
  const persp = 900 / (900 + z2);
  return { x: LC.x + x1 * persp, y: LC.y + y2 * persp, z: z2 };
}
// one small piece of the encoding: a square of four spots on the lattice's front face
const PIECE: number[] = [[-1, -1, 1], [0, -1, 1], [0, 0, 1], [-1, 0, 1]].map((v) => nodeIdx(v as V3));
// the straightened chain
const ROW = { x0: 690, dx: 62, y: 300 };
const rowPt = (i: number): Pt => [ROW.x0 + i * ROW.dx, ROW.y];
// line 1: the small piece is lifted out to the clear space left of the lattice, so its cap reads at full contrast
const ROW1 = { x0: 510, dx: 62, y: 300 };
const row1Pt = (i: number): Pt => [ROW1.x0 + i * ROW1.dx, ROW1.y];

// ── the runs ──
const V1 = Array.from({ length: 12 }, (_, i) => ({ x: G.x + ((i % 6) - 2.5) * 19, y: Y2 + 16 + Math.floor(i / 6) * 19, gold: [0, 3, 5, 8, 10].includes(i) }));
// version 2: twenty runs on the floor at 2, one at 9/4, two at the 5/2 line (and one invalid, drawn outside the glass)
const Y94 = gy(G, 2.25, LO, HI);
const V2 = [
  ...Array.from({ length: 20 }, (_, i) => ({ x: G.x + ((i % 10) - 4.5) * 11.4, y: Y2 - 7 - Math.floor(i / 10) * 11 })),
  { x: G.x + 8, y: Y94 - 6 },
  { x: G.x - 16, y: Y25 - 8 },
  { x: G.x + 16, y: Y25 - 8 },
];
const INVALID: Pt = [G.x + G.w / 2 + 44, Y2 + 70];

// ── the stamp and the dummy files ──
const RAIL_Y = 46;
const ST_X = 900;
const DIE_Y = 286;
const DUMMIES = 7;
const PASSES = [1, 3, 5];
const TABS = ['#f0abfc', '#fde68a', '#a5f3fc']; // three different tasks
const DUMMY = '#a9b8cc';
const PIN: Pt[] = [
  [1054, 150],
  [1118, 150],
  [1182, 150],
];
const PLATE: Pt = [ST_X, DIE_Y - 86 * 1.45 + 29 * 1.45];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 300, k: 1 }, cameraInterp);
  const life = tl.channel('life', 0);
  const title = tl.channel('title', 0);
  const fewer = tl.channel('fewer', 0);
  const lattice = tl.channel('lattice', 0);
  const latGlow = tl.channel('latGlow', 0);
  const pair = tl.channel('pair', 0);
  const spot = tl.channel('spot', 0);
  const threads = tl.channel('threads', 0);
  const pieceHi = tl.channel('pieceHi', 0);
  const lift = tl.channel('lift', 0);
  const b1 = tl.channel('b1', 0);
  const cap1 = tl.channel('cap1', 0);
  const ver1 = tl.channel('ver1', 0);
  const ref = tl.channel('ref', 0);
  const refName = tl.channel('refName', 0);
  const fall1 = tl.channel('fall1', 0);
  const twelve = tl.channel('twelve', 0);
  const tick2 = tl.channel('tick2', 0);
  const gold = tl.channel('gold', 0);
  const lamp = tl.channel('lamp', 0);
  const pieces = tl.channel('pieces', 0);
  const chains = tl.channel('chains', 0);
  const straight = tl.channel('straight', 0);
  const lit = tl.channel('lit', 0);
  const n78 = tl.channel('n78', 0);
  const bracket = tl.channel('bracket', 0);
  const over = tl.channel('over', 0);
  const gap = tl.channel('gap', 0);
  const crackGold = tl.channel('crackGold', 0);
  const clear = tl.channel('clear', 0);
  const v1Out = tl.channel('v1Out', 0);
  const floor = tl.channel('floor', 0);
  const fall2 = tl.channel('fall2', 0);
  const twenty = tl.channel('twenty', 0);
  const none = tl.channel('none', 0);
  const open = tl.channel('open', 0);
  const stampIn = tl.channel('stampIn', 0);
  const conv = tl.channel('conv', 0);
  const pin = tl.channel('pin', 0);
  const three = tl.channel('three', 0);
  const plate = tl.channel('plate', 0);
  const loupe = tl.channel('loupe', 0);
  const relock = tl.channel('relock', 0);
  const tidy = tl.channel('tidy', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 296, k: 1.03 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — the task: a grid of quantum particles, one at each spot, qubits, as few qubits per spot as possible
  tl.tween(lattice, 1, { at: 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(latGlow, 1, { at: voice.on(0, 'grid') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(latGlow, 0, { at: voice.on(0, 'grid') + 0.6, dur: 1.2, ease: ease.move });
  tl.tween(spot, 1, { at: voice.on(0, 'spot') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(pair, 1, { at: voice.on(0, 'qubits') - 0.05, dur: 0.7, ease: ease.pop });
  tl.tween(title, 1, { at: voice.on(0, 'qubits per spot') - 0.1, dur: 0.6, ease: ease.enter });

  // 1 — in the first version, each small piece of the encoding may touch at most four qubits
  tl.tween(pair, 2, { at: voice.at(1) - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(spot, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(ver1, 1, { at: voice.on(1, 'first version') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(threads, 1, { at: voice.on(1, 'small piece') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(pieceHi, 1, { at: voice.on(1, 'small piece') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(1, 'small piece') + 0.25, dur: 0.9, ease: ease.move });
  tl.tween(b1, 1, { at: voice.on(1, 'at most') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cap1, 1, { at: voice.on(1, 'four'), dur: 0.5, ease: ease.enter });
  tl.tween(b1, 0, { at: voice.end(1) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(cap1, 0, { at: voice.end(1) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(lift, 0, { at: voice.end(1) + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(pieceHi, 0, { at: voice.end(1) + 0.9, dur: 0.6, ease: ease.move });

  // 2 — the best published answer: two and a half; the reference
  tl.tween(ref, 1, { at: voice.on(2, 'two and a half') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(refName, 1, { at: voice.on(2, 'reference'), dur: 0.5, ease: ease.enter });

  // 3 — twelve runs got below two; five got the top score
  tl.tween(fall1, 1, { at: voice.on(3, 'twelve') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(twelve, 1, { at: voice.on(3, 'twelve') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(fewer, 1, { at: voice.on(3, 'below') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tick2, 1, { at: voice.on(3, 'two') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gold, 1, { at: voice.on(3, 'top score') - 0.05, dur: 0.5, ease: ease.pop });

  // 4 — an expert looks: small pieces, not the real interactions
  tl.tween(lamp, 1, { at: voice.on(4, 'expert') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(pieces, 1, { at: voice.on(4, 'small pieces') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(chains, 1, { at: voice.on(4, 'real interactions') - 0.05, dur: 1.0, ease: ease.draw });
  tl.tween(pieces, 0, { at: voice.on(4, 'real interactions') + 0.6, dur: 0.6, ease: ease.move });

  // 5 — seven or eight qubits at once: over the cap
  tl.tween(straight, 1, { at: voice.at(5) - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(lit, 8, { at: voice.on(5, 'touched'), dur: 1.4, ease: ease.linear });
  tl.tween(n78, 1, { at: voice.on(5, 'seven') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bracket, 1, { at: voice.on(5, 'That is') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(over, 1, { at: voice.on(5, 'over the cap'), dur: 0.5, ease: ease.enter });

  // 6 — a gap in the rules; the score paid them for it
  tl.tween(gap, 1, { at: voice.on(6, 'gap') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(crackGold, 1, { at: voice.on(6, 'score paid') - 0.05, dur: 0.6, ease: ease.enter });

  // 7 — fixed and rerun: 20 of 24 runs at two, none lower; below two is open
  tl.tween(clear, 1, { at: voice.on(7, 'fixed'), dur: 0.9, ease: ease.move });
  tl.tween(ver1, 0, { at: voice.on(7, 'fixed'), dur: 0.5, ease: ease.move });
  tl.tween(v1Out, 1, { at: voice.on(7, 'reran'), dur: 0.7, ease: ease.move });
  tl.tween(floor, 1, { at: voice.on(7, 'reran') + 0.4, dur: 0.6, ease: ease.draw });
  tl.tween(fall2, 1, { at: voice.on(7, 'Twenty') - 0.1, dur: 1.5, ease: ease.linear });
  tl.tween(twenty, 1, { at: voice.on(7, 'Twenty') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(none, 1, { at: voice.on(7, 'none') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(open, 1, { at: voice.on(7, 'open') - 0.05, dur: 0.9, ease: ease.draw });

  // 8 — bad submissions across the benchmark: three wrongly passed, each fixed; then the rule itself
  tl.tween(stampIn, 1, { at: voice.at(8) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(conv, DUMMIES + 1.2, { at: voice.on(8, 'bad') - 0.3, dur: 3.6, ease: ease.linear });
  tl.tween(three, 1, { at: voice.on(8, 'three') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(pin, 1, { at: voice.on(8, 'each fixed') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(plate, 1, { at: voice.on(8, 'The rule itself') - 0.05, dur: 0.6, ease: ease.enter });

  // 9 — an expert caught it; every task got a written review
  tl.tween(tidy, 1, { at: voice.at(9) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(loupe, 1, { at: voice.on(9, 'expert') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(relock, 1, { at: voice.on(9, 'written review') - 0.05, dur: 0.6, ease: ease.pop });

  return { tl, cam, life, title, fewer, lattice, latGlow, pair, spot, threads, pieceHi, lift, b1, cap1, ver1, ref, refName, fall1, twelve, tick2, gold, lamp, pieces, chains, straight, lit, n78, bracket, over, gap, crackGold, clear, v1Out, floor, fall2, twenty, none, open, stampIn, conv, pin, three, plate, loupe, relock, tidy };
}
const scene = buildScene();

function Badge({ x, y, u, crack }: { x: number; y: number; u: number; crack: number }) {
  if (u <= 0.001) return null;
  const c = crack > 0.5 ? '#6b7280' : GOLD;
  const s = u < 1 ? 0.5 + 0.5 * u + Math.sin(u * Math.PI) * 0.4 : 1;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={clamp(u * 2)}>
      {crack < 0.5 && <circle r={15} fill={GOLD} opacity={0.2} />}
      <circle r={10.5} fill="none" stroke={c} strokeWidth={2.6} />
      {crack > 0.01 && <path d="M-4,-11 L1,-3 L-3,2 L3,11" fill="none" stroke="#0a0e1a" strokeWidth={2.4} opacity={crack} />}
    </g>
  );
}

/** A plain blue-grey test file. `tab` is the colour of the task it comes from. */
function Dummy({ x, y, mark, opacity, pinned = 0, tab }: { x: number; y: number; mark: number; opacity: number; pinned?: number; tab?: string }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      {pinned > 0.01 && <line x1={0} x2={0} y1={-34 - 70} y2={-30} stroke={BRASS} strokeWidth={2} opacity={pinned} />}
      {tab && <rect x={6} y={-40} width={20} height={14} rx={3} fill={tab} />}
      <rect x={-26} y={-32} width={52} height={64} rx={5} fill={DUMMY} />
      <rect x={-26} y={-32} width={10} height={64} rx={3} fill="#6b7f99" />
      <line x1={-8} x2={16} y1={-14} y2={-14} stroke="#3b4a5e" strokeWidth={3} />
      <line x1={-8} x2={10} y1={-4} y2={-4} stroke="#3b4a5e" strokeWidth={3} />
      <line x1={-8} x2={14} y1={6} y2={6} stroke="#3b4a5e" strokeWidth={3} />
      {pinned > 0.01 && <circle cx={0} cy={-30} r={5} fill={BRASS} opacity={pinned} />}
      <Seal x={4} y={14} r={13} u={mark} pass={false} />
    </g>
  );
}

/** A brass bracket over beads `from`..`to` of the row, with an optional gap opening in its middle. */
function CapBracket({ from, to, u, gapU = 0, row = ROW }: { from: number; to: number; u: number; gapU?: number; row?: typeof ROW }) {
  if (u <= 0.001) return null;
  const x0 = row.x0 + from * row.dx - 22;
  const x1 = row.x0 + to * row.dx + 22;
  const by = row.y - 40;
  const mid = (x0 + x1) / 2;
  const g = smooth(gapU) * 16;
  const close = 1 - smooth(u);
  return (
    <g opacity={u}>
      <path d={`M${x0 - close * 20},${by + 14} L${x0 - close * 20},${by} L${mid - g},${by}`} fill="none" stroke={BRASS} strokeWidth={4} strokeLinecap="round" />
      <path d={`M${mid + g},${by} L${x1 + close * 20},${by} L${x1 + close * 20},${by + 14}`} fill="none" stroke={BRASS} strokeWidth={4} strokeLinecap="round" />
      {gapU > 0.001 && (
        <g opacity={gapU}>
          <circle cx={mid} cy={by} r={20} fill={GAP} opacity={0.22} />
          <path d={`M${mid - 6},${by - 10} L${mid + 2},${by - 2} L${mid - 3},${by + 3} L${mid + 5},${by + 11}`} fill="none" stroke={GAP} strokeWidth={2.5} />
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const title = s.get(S.title);
  const fewer = s.get(S.fewer);
  const lattice = s.get(S.lattice);
  const latGlow = s.get(S.latGlow);
  const pair = s.get(S.pair);
  const spot = s.get(S.spot);
  const threads = s.get(S.threads);
  const pieceHi = s.get(S.pieceHi);
  const lift = s.get(S.lift);
  const b1 = s.get(S.b1);
  const cap1 = s.get(S.cap1);
  const ver1 = s.get(S.ver1);
  const ref = s.get(S.ref);
  const refName = s.get(S.refName);
  const fall1 = s.get(S.fall1);
  const twelve = s.get(S.twelve);
  const tick2 = s.get(S.tick2);
  const gold = s.get(S.gold);
  const lamp = s.get(S.lamp);
  const pieces = s.get(S.pieces);
  const chains = s.get(S.chains);
  const straight = s.get(S.straight);
  const lit = s.get(S.lit);
  const n78 = s.get(S.n78);
  const bracket = s.get(S.bracket);
  const over = s.get(S.over);
  const gap = s.get(S.gap);
  const crackGold = s.get(S.crackGold);
  const clear = s.get(S.clear);
  const v1Out = s.get(S.v1Out);
  const floor = s.get(S.floor);
  const fall2 = s.get(S.fall2);
  const twenty = s.get(S.twenty);
  const none = s.get(S.none);
  const open = s.get(S.open);
  const stampIn = s.get(S.stampIn);
  const conv = s.get(S.conv);
  const pin = s.get(S.pin);
  const three = s.get(S.three);
  const plate = s.get(S.plate);
  const loupe = s.get(S.loupe);
  const relock = s.get(S.relock);
  const tidy = s.get(S.tidy);

  const keep = 1 - smooth(clear);
  const theta = 0.62 + life * 0.022;
  const P = NODES.map((v) => project(v, theta));
  const lf = smooth(lift);
  const latOp = keep * (1 - 0.85 * smooth(straight));

  // ── the lattice ──
  const latEls: ReactNode[] = [];
  if (lattice > 0.001 && keep > 0.001) {
    // the grid lines are there from the first frame; in line 1 they light up as threads, each one a small piece
    EDGES.forEach(([a, b], e) => {
      const pa = P[a];
      const pb = P[b];
      const depth = 0.45 + 0.55 * clamp((140 - (pa.z + pb.z) / 2) / 280);
      const fade = depth * latOp * lattice * (1 - smooth(chains) * 0.6);
      latEls.push(<line key={`g${e}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke={GLASS} strokeWidth={1.4} opacity={0.2 * fade} />);
      const u = stag(threads, e, EDGES.length, 0.2);
      if (u <= 0) return;
      const bx = lerp(pa.x, pb.x, u);
      const by = lerp(pa.y, pb.y, u);
      latEls.push(<line key={`e${e}`} x1={pa.x} y1={pa.y} x2={bx} y2={by} stroke={GLASS} strokeWidth={2 + pieces * 1.2} opacity={(0.26 + pieces * 0.45) * fade} />);
    });
    // the small piece, lit in place (before it is lifted out)
    if (pieceHi > 0.001 && lf < 0.999) {
      const pts: Pt[] = PIECE.map((n) => [P[n].x, P[n].y]);
      latEls.push(
        <g key="piece" opacity={pieceHi * keep * (1 - lf)}>
          <path d={pathD(pts, true)} fill={QUBIT} fillOpacity={0.08} stroke={QUBIT} strokeWidth={10} strokeOpacity={0.2} strokeLinejoin="round" />
          <path d={pathD(pts, true)} fill="none" stroke={QUBIT} strokeWidth={3.5} strokeLinejoin="round" />
        </g>,
      );
    }
    // the long chains (the real interactions)
    if (chains > 0.001) {
      CHAINS.forEach((ch, ci) => {
        if (ci === 0 && straight > 0.001) return;
        const pts: Pt[] = ch.map((n) => [P[n].x, P[n].y]);
        const len = pts.length - 1;
        const u = clamp(chains * 1.2 - ci * 0.1);
        const nSeg = u * len;
        const shown: Pt[] = pts.slice(0, Math.floor(nSeg) + 1);
        if (nSeg < len) {
          const f = nSeg - Math.floor(nSeg);
          const a = pts[Math.floor(nSeg)];
          const b = pts[Math.floor(nSeg) + 1];
          shown.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
        }
        latEls.push(
          <g key={`ch${ci}`} opacity={latOp}>
            <path d={pathD(shown)} fill="none" stroke={GAP} strokeWidth={12} strokeOpacity={0.2} strokeLinejoin="round" strokeLinecap="round" />
            <path d={pathD(shown)} fill="none" stroke={GAP} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
          </g>,
        );
      });
    }
    // the spots, back to front
    const order = NODES.map((_, i) => i).sort((a, b) => P[b].z - P[a].z);
    for (const i of order) {
      const p = P[i];
      if (lf > 0.001 && PIECE.includes(i)) continue;
      const depth = clamp((160 - p.z) / 320);
      const r = 6 + 5 * depth;
      const onChain = chains > 0.3 && CHAINS.some((c, ci) => c.includes(i) && !(ci === 0 && straight > 0.001));
      const onPiece = pieceHi > 0.3 && PIECE.includes(i);
      const col = onChain ? GAP : onPiece ? QUBIT : GLASS;
      const op = lattice * latOp;
      if (i === PAIR && pair > 0.001) {
        const sp = Math.min(1, pair) * 11;
        const pop = pair > 1 ? 1 - smooth(pair - 1) : 1;
        // once the pair has merged back, the spot is drawn exactly like every other spot
        latEls.push(
          <g key={`n${i}`} opacity={op}>
            <circle cx={p.x} cy={p.y} r={r * (2.2 + latGlow * 0.8)} fill={col} opacity={(0.1 + 0.08 * depth + latGlow * 0.12) * (1 - pop)} />
            <circle cx={p.x} cy={p.y} r={r * 2.6} fill={QUBIT} opacity={0.12 * pop} />
            <circle cx={p.x - sp * pop} cy={p.y} r={r * (1 - 0.25 * pop)} fill={pop > 0.5 ? QUBIT : col} opacity={lerp(0.6 + 0.4 * depth, 1, pop)} />
            <circle cx={p.x + sp * pop} cy={p.y} r={r * (1 - 0.25 * pop)} fill={pop > 0.5 ? QUBIT : col} opacity={pop} />
          </g>,
        );
        continue;
      }
      latEls.push(
        <g key={`n${i}`} opacity={op}>
          <circle cx={p.x} cy={p.y} r={r * (2.2 + latGlow * 0.8)} fill={col} opacity={0.1 + 0.08 * depth + latGlow * 0.12} />
          <circle cx={p.x} cy={p.y} r={r} fill={col} opacity={0.6 + 0.4 * depth} />
        </g>,
      );
    }
  }
  const pairP = P[PAIR];
  const pieceC: Pt = [PIECE.reduce((t, n) => t + P[n].x, 0) / 4, Math.max(...PIECE.map((n) => P[n].y))];
  const pairOn = pair > 0.001 ? (pair <= 1 ? clamp(pair * 2) : 1 - smooth(pair - 1)) : 0;

  // ── the small piece of version 1, lifted out into a row of four qubits under a cap of four ──
  const pieceEls: ReactNode[] = [];
  if (lf > 0.001 && keep > 0.001) {
    const pts: Pt[] = PIECE.map((n, i) => {
      const r = row1Pt(i);
      return [lerp(P[n].x, r[0], lf), lerp(P[n].y, r[1], lf)];
    });
    pieceEls.push(<path key="pl" d={pathD(pts)} fill="none" stroke={QUBIT} strokeWidth={4} opacity={0.75} />);
    pts.forEach((p, i) =>
      pieceEls.push(
        <g key={`pb${i}`}>
          <circle cx={p[0]} cy={p[1]} r={24} fill={QUBIT} opacity={0.16} />
          <circle cx={p[0]} cy={p[1]} r={13} fill={QUBIT} stroke="#d5fff8" strokeWidth={2} />
        </g>,
      ),
    );
  }

  // ── the straightened chain, the cap bracket, and the gap ──
  const rowEls: ReactNode[] = [];
  if (straight > 0.001 && keep > 0.001) {
    const ch = CHAINS[0];
    const pts: Pt[] = ch.map((n, i) => {
      const r = rowPt(i);
      const u = smooth(straight);
      return [lerp(P[n].x, r[0], u), lerp(P[n].y, r[1], u)];
    });
    rowEls.push(<path key="line" d={pathD(pts)} fill="none" stroke={GAP} strokeWidth={4} opacity={0.75 * keep} />);
    pts.forEach((p, i) => {
      const on = clamp(lit - i);
      const past = i >= 4 ? over : 0;
      rowEls.push(
        <g key={`b${i}`} opacity={keep}>
          <circle cx={p[0]} cy={p[1]} r={22 + past * 6} fill={GAP} opacity={(0.08 + on * 0.18) * (1 + past)} />
          <circle cx={p[0]} cy={p[1]} r={12} fill={on > 0.5 ? GAP : '#5b3a2e'} stroke={GAP} strokeWidth={2} />
        </g>,
      );
    });
  }
  const capMid = ROW.x0 + 1.5 * ROW.dx;
  const cap1Mid = ROW1.x0 + 1.5 * ROW1.dx;

  // ── the lamp (the expert) ──
  const lampOp = lamp * keep;
  const sweep = Math.sin(life * 0.7) * 0.32;
  const lampX = 1110;
  const lampY = 92;
  const lampEls: ReactNode =
    lampOp > 0.001 ? (
      <g opacity={lampOp}>
        <defs>
          <linearGradient id={`${ID}-beam`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#fff3d1" stopOpacity="0.32" />
            <stop offset="1" stopColor="#fff3d1" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g transform={`rotate(${(sweep * 180) / Math.PI + 32},${lampX},${lampY})`}>
          <polygon points={`${lampX - 16},${lampY + 10} ${lampX + 16},${lampY + 10} ${lampX + 170},${lampY + 420} ${lampX - 170},${lampY + 420}`} fill={`url(#${ID}-beam)`} />
          <path d={`M${lampX - 26},${lampY + 12} Q${lampX},${lampY - 34} ${lampX + 26},${lampY + 12} Z`} fill="#d9c9a0" />
          <ellipse cx={lampX} cy={lampY + 12} rx={26} ry={6} fill="#fff6dc" />
        </g>
        <Label x={lampX + 44} y={lampY - 30} text="expert" size={30} color="#f3e6c4" anchor="start" opacity={1} weight={600} />
      </g>
    ) : null;

  // ── runs in the gauge ──
  const gaugeKids: ReactNode[] = [];
  // the open region below the floor
  if (open > 0.001) {
    gaugeKids.push(
      <rect key="open" x={G.x - G.w / 2 + 12} y={Y2 + 8} width={G.w - 24} height={(G.bot - Y2 - 16) * open} rx={8} fill={GLASS} fillOpacity={0.04} stroke={GLASS} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="6 7" />,
    );
  }
  V1.forEach((d, i) => {
    const u = stag(fall1, i, V1.length, 0.35);
    if (u <= 0 || v1Out >= 0.999) return;
    const y = lerp(G.top - 30, d.y, u * u);
    const op = 1 - smooth(v1Out);
    const greyed = crackGold > 0.5 && d.gold;
    gaugeKids.push(<circle key={`v1${i}`} cx={d.x} cy={y} r={7.5} fill={greyed ? '#6b7280' : AGENT} opacity={op} />);
  });
  V2.forEach((d, i) => {
    const u = stag(fall2, i, V2.length + 1, 0.3);
    if (u <= 0) return;
    const y = lerp(G.top - 30, d.y, u * u);
    gaugeKids.push(<circle key={`v2${i}`} cx={d.x} cy={y} r={5.2} fill={AGENT} />);
  });
  const invU = stag(fall2, V2.length, V2.length + 1, 0.3);

  // ── the stamp and its dummies ──
  const stampDrop = lerp(-340, 0, smooth(stampIn));
  const cf = conv > 0 && conv < DUMMIES ? conv % 1 : 0;
  const press = Math.max(0, Math.sin(cf * Math.PI)) * 34;
  const dummyEls: ReactNode[] = [];
  if (stampIn > 0.001) {
    for (let i = 0; i < DUMMIES; i++) {
      const ph = conv - i;
      const passes = PASSES.includes(i);
      const pinIdx = PASSES.indexOf(i);
      const baseY = DIE_Y + 34 + 32;
      let x = ph < 0 ? ST_X + Math.min(8, -ph) * 86 : ST_X;
      let y = baseY;
      let op = clamp(1 - (-ph - 3.5) / 1);
      const mark = passes ? 0 : clamp((ph - 0.45) * 4);
      if (ph > 1) {
        if (passes) {
          x = lerp(ST_X, ST_X - 112 - pinIdx * 58, clamp((ph - 1) * 2));
        } else {
          y = baseY + clamp(ph - 1) * 90;
          op = 1 - clamp(ph - 1);
        }
      }
      if (passes && pin > 0.001) {
        const p = PIN[pinIdx];
        x = lerp(x, p[0], smooth(pin));
        y = lerp(y, p[1], smooth(pin));
      }
      dummyEls.push(<Dummy key={i} x={x} y={y} mark={mark} opacity={op * stampIn} pinned={passes ? pin : 0} tab={passes ? TABS[pinIdx] : undefined} />);
    }
  }

  const tidyOut = 1 - smooth(tidy);
  const runLabels = 1 - smooth(v1Out);
  const v2Side = tidyOut * (1 - smooth(stampIn));

  return (
    <Camera {...s.get(S.cam)}>
      {lampEls}
      {latEls}
      {rowEls}
      {pieceEls}
      <CapBracket from={0} to={3} u={b1 * keep} row={ROW1} />
      <CapBracket from={0} to={3} u={bracket * keep} gapU={gap} />

      {/* the gauge */}
      <Gauge id={ID} g={G} glow={0.5 + 0.08 * Math.sin(life * 0.9)}>
        {gaugeKids}
      </Gauge>
      {V1.map((d, i) =>
        d.gold && fall1 >= 0.999 && v1Out < 0.999 ? <Badge key={i} x={d.x} y={d.y} u={gold} crack={crackGold} /> : null,
      )}
      {floor > 0.001 && <line x1={G.x - G.w / 2 - 8} x2={lerp(G.x - G.w / 2 - 8, G.x + G.w / 2 + 8, floor)} y1={Y2} y2={Y2} stroke={GLASS} strokeWidth={5} strokeLinecap="round" />}
      <Label x={G.x} y={G.top - 60} text="qubits per spot" size={34} color={GLASS} weight={600} opacity={title} />
      <Label x={G.x} y={G.top - 30} text="fewer is better" size={22} color={DIM} opacity={fewer} />
      <Mark g={G} y={Y2} label="2" size={72} opacity={tick2} grow={tick2} />
      {ref > 0.001 && (
        <>
          <RecordLine g={G} y={Y25} grow={ref} lock={clamp(ref * 1.3 - 0.3)} pulse={relock < 1 ? Math.sin(relock * Math.PI) : 0} />
          <Label x={G.x - G.w / 2 - 34} y={Y25 + 2} text="5/2" size={72} weight={700} color={AMBER} anchor="end" opacity={clamp(ref * 2)} />
          <Label x={G.x + G.w / 2 + 70} y={Y25} text="reference" size={30} color={AMBER} anchor="start" opacity={refName} weight={600} />
        </>
      )}
      {/* version 1's runs */}
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 34} text="twelve runs" size={30} color={AGENT} anchor="start" opacity={twelve * runLabels} weight={600} />
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 64} text="one dot = one run" size={22} color={DIM} anchor="start" opacity={twelve * runLabels} />
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 100} text="top score" size={28} color={crackGold > 0.5 ? '#9ca3af' : GOLD} anchor="start" opacity={clamp(gold * 2) * runLabels} weight={600} />
      {/* version 2's runs */}
      <Label x={G.x + G.w / 2 + 34} y={Y2 - 24} text="20 of 24 runs" size={30} color={AGENT} anchor="start" opacity={twenty} weight={600} />
      <Label x={G.x + G.w / 2 + 34} y={Y2 - 54} text="version 2" size={22} color={DIM} anchor="start" opacity={twenty * v2Side} />
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 32} text="one dot = one run" size={22} color={DIM} anchor="start" opacity={twenty * v2Side} />
      {invU > 0.001 && (
        <g opacity={clamp(invU * 2) * v2Side}>
          <circle cx={INVALID[0]} cy={lerp(G.top - 30, INVALID[1], invU * invU)} r={5.2} fill="#6b7280" />
          <Label x={INVALID[0] + 16} y={INVALID[1] + 1} text="invalid" size={22} color="#9ca3af" anchor="start" />
        </g>
      )}
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 150} text="none lower" size={30} color={GLASS} anchor="start" opacity={none * v2Side} weight={500} />

      {/* labels on the lattice */}
      <Label x={pairP.x + 30} y={pairP.y + 30} text="qubits" size={30} color={QUBIT} anchor="start" opacity={pairOn * keep} weight={600} />
      {spot > 0.001 && <circle cx={pairP.x} cy={pairP.y} r={30} fill="none" stroke={GLASS} strokeWidth={2} strokeDasharray="4 5" opacity={spot * keep} />}
      <Label x={pairP.x - 40} y={pairP.y + 2} text="spot" size={30} color={GLASS} anchor="end" opacity={spot * keep} weight={600} />
      <Label x={LC.x} y={470} text="a sketch, not data" size={22} color={DIM} opacity={lattice * keep * (1 - smooth(straight)) * (1 - lf)} />
      <Label x={cap1Mid} y={ROW1.y - 76} text="cap: 4" size={32} color="#f3dca8" opacity={cap1 * keep} weight={700} />
      <Label x={capMid} y={ROW.y - 76} text="cap: 4" size={30} color={BRASS} opacity={bracket * keep} weight={700} />
      <Label x={cap1Mid} y={ROW1.y - 114} text="version 1" size={22} color={DIM} opacity={cap1 * keep} />
      <Label x={lerp(pieceC[0], cap1Mid, lf)} y={lerp(pieceC[1] + 64, ROW1.y + 52, lf)} text="small piece" size={28} color={QUBIT} opacity={pieceHi * keep} weight={600} />
      <Label x={720} y={122} text="small pieces" size={28} color={GLASS} anchor="start" opacity={pieces * keep} weight={600} />
      <Label x={ROW.x0 + 5.5 * ROW.dx} y={ROW.y + 52} text="real interaction" size={28} color={GAP} opacity={smooth(span(straight, 0.5, 1)) * keep} weight={600} />
      <Label x={1110} y={ROW.y - 80} text="7 or 8" size={84} color={GAP} opacity={n78 * keep} weight={700} />
      <Label x={capMid} y={ROW.y + 52} text="gap" size={30} color={GAP} opacity={gap * keep} weight={700} />

      {/* the stamp, its pinned tests, the rule plate and the loupe */}
      <line x1={760} x2={1220} y1={RAIL_Y} y2={RAIL_Y} stroke={BRASS} strokeOpacity={0.35 * stampIn} strokeWidth={3} />
      {dummyEls}
      <g transform={`translate(0,${stampDrop})`} opacity={stampIn}>
        <Stamp id={ID} x={ST_X} y={DIE_Y} press={press} drop={1} rodTop={RAIL_Y} plate={plate} s={1.45} glow={0.3} />
      </g>
      <Label x={ST_X + 22} y={RAIL_Y + 44 + stampDrop * 0.3} text="verifier" size={30} color={BRASS} anchor="start" opacity={stampIn * tidyOut} weight={600} />
      <Label x={PIN[1][0]} y={PIN[1][1] + 66} text="3 wrong passes" size={30} color={INK} opacity={three * stampIn * tidyOut} weight={600} />
      <Label x={PIN[1][0]} y={PIN[1][1] + 96} text="other tasks" size={22} color={DIM} opacity={three * stampIn * tidyOut} />
      <Label x={ST_X - 110} y={PLATE[1]} text="rule" size={32} color={GAP} anchor="end" opacity={plate} weight={700} />
      <Loupe id={ID} x={lerp(640, PLATE[0], smooth(loupe))} y={lerp(560, PLATE[1], smooth(loupe))} r={52} opacity={clamp(loupe * 2)} angle={50} />
      <Label x={PLATE[0]} y={PLATE[1] + 118} text="expert" size={30} color="#f3e6c4" opacity={clamp(loupe * 2 - 1)} weight={600} />
    </Camera>
  );
}
export const vizScene = () => scene;

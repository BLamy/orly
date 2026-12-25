// Grading the Unknown, chapter 3: the gauge reads qubits per spot beside a regular 3x3x3 grid of spots, some holding a
// particle, there from the first frame and turning less than a quarter turn. In version 1 the cap of four was checked on
// small pieces; twelve runs drop below the amber reference and five win the top score, until a lamp shows two pieces
// of four joining into one chain of seven or eight that runs past the cap. In version 2, 20 of 24 runs rest on a floor
// at two. The three wrong passes that testing caught sit on their own testing bench, which leaves with them; the main
// verifier's rule plate glows; an expert caught it, and below two is still open.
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
const LC = { x: 940, y: 300, s: 104 };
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
// spots that hold a particle (the rest are empty): a sketch
const PARTICLES = new Set<number>(([[-1, 1, 1], [0, -1, -1], [1, 1, 0], [-1, 0, -1], [1, 0, 1], [0, 1, -1]] as V3[]).map(nodeIdx));
const SPOT_R = 9;
const TILT = -0.42;
function project(v: V3, theta: number): { x: number; y: number; z: number } {
  const [x0, y0, z0] = [v[0] * LC.s, v[1] * LC.s, v[2] * LC.s];
  const x1 = x0 * Math.cos(theta) + z0 * Math.sin(theta);
  const z1 = -x0 * Math.sin(theta) + z0 * Math.cos(theta);
  const y2 = y0 * Math.cos(TILT) - z1 * Math.sin(TILT);
  const z2 = y0 * Math.sin(TILT) + z1 * Math.cos(TILT);
  const persp = 1500 / (1500 + z2);
  return { x: LC.x + x1 * persp, y: LC.y + y2 * persp, z: z2 };
}
// one small piece of the encoding: a square of four spots on the lattice's front face
const PIECE: number[] = [[-1, -1, 1], [0, -1, 1], [0, 0, 1], [-1, 0, 1]].map((v) => nodeIdx(v as V3));
// line 4: two pieces of four that share one bead and join into one chain of seven, drawn large under the lamp; line 5
// lays the cap of four against the same chain
const ROW = { x0: 768, dx: 72, y: 300 };
const CHAIN_N = 7;
const BEAD_R = 17;
const PIECE_B_SLIDE = 300;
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
// the invalid run has no value: it sits in a small box beside the legend, off the scale, not in the glass
const INVALID: Pt = [G.x + G.w / 2 + 50, Y2 + 112];

// ── the stamp and the dummy files ──
const RAIL_Y = 46;
const ST_X = 880;
const DIE_Y = 286;
const PLATE: Pt = [ST_X, DIE_Y - 86 * 1.45 + 29 * 1.45];
// the testing bench, on the right: a plank, a small grey test stamp, and a board where the three wrong passes are pinned
const BENCH = { x0: 1090, x1: 1530, y: 476 };
const TST = { x: 1480, die: 432 };
const DUMMIES = 7;
const PASSES = [1, 3, 5];
// the three false acceptances the paper documents (appendix B): two Kelvin foam submissions and one fermion encoding
// that passed the finite-size qubit-count check
const TABS = ['#f0abfc', '#f0abfc', '#a5f3fc'];
const DUMMY = '#a9b8cc';
const PIN: Pt[] = [
  [1150, 196],
  [1150, 280],
  [1150, 364],
];
const LOUPE_END: Pt = [990, 120];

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
  const pieceA = tl.channel('pieceA', 0);
  const oneA = tl.channel('oneA', 0);
  const pieceB = tl.channel('pieceB', 0);
  const join = tl.channel('join', 0);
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
  const ruleName = tl.channel('ruleName', 0);
  const loupe = tl.channel('loupe', 0);
  const expName = tl.channel('expName', 0);
  const relock = tl.channel('relock', 0);
  const tidy = tl.channel('tidy', 0);
  const particles = tl.channel('particles', 0);
  const partName = tl.channel('partName', 0);
  const ref20 = tl.channel('ref20', 0);
  const topTag = tl.channel('topTag', 0);
  const above2 = tl.channel('above2', 0);
  const v2Labels = tl.channel('v2Labels', 1);
  const bench = tl.channel('bench', 0);
  const rise = tl.channel('rise', 0);
  const fin = tl.channel('fin', 0);
  const stillOpen = tl.channel('stillOpen', 0);
  const zoomV = tl.channel('zoomV', 0);
  const realOut = tl.channel('realOut', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 296, k: 1.03 }, { at: 0, dur: voice.on(8, 'submissions'), ease: ease.linear });

  // 0 — the task: encode a grid of spots, each able to hold a particle, in qubits; as few qubits per spot as you can.
  // The grid is on stage, whole and regular, from the first frame.
  tl.set(lattice, 1, 0);
  tl.tween(latGlow, 1, { at: voice.on(0, 'grid of spots') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(latGlow, 0, { at: voice.on(0, 'grid of spots') + 1.0, dur: 1.2, ease: ease.move });
  tl.tween(spot, 1, { at: voice.on(0, 'each able') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(particles, 1, { at: voice.on(0, 'electron-like') - 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(partName, 1, { at: voice.on(0, 'particle') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(pair, 1, { at: voice.on(0, 'qubits') - 0.05, dur: 0.7, ease: ease.pop });
  tl.tween(title, 1, { at: voice.on(0, 'qubits per spot') - 0.1, dur: 0.6, ease: ease.enter });

  // 1 — in the first version, each small piece of the encoding may touch at most four qubits
  tl.tween(pair, 2, { at: voice.at(1) - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(spot, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(partName, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(ver1, 1, { at: voice.on(1, 'first version') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(threads, 1, { at: voice.on(1, 'small piece') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(pieceHi, 1, { at: voice.on(1, 'small piece') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(1, 'small piece') + 0.25, dur: 0.9, ease: ease.move });
  // the bracket closes on "at most four"; cap: 4 and version 1 come with it at full brightness and hold through "at
  // once" and the quiet after it; they go, and the piece goes back into the grid, only when line 2 begins
  const tCap = voice.on(1, 'at most four');
  const tL2 = voice.at(2);
  tl.tween(b1, 1, { at: tCap - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(cap1, 1, { at: tCap - 0.05, dur: 0.2, ease: ease.enter });
  tl.tween(b1, 0, { at: tL2, dur: 0.5, ease: ease.move });
  tl.tween(cap1, 0, { at: tL2, dur: 0.5, ease: ease.move });
  tl.tween(lift, 0, { at: tL2 + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(pieceHi, 0, { at: tL2 + 0.7, dur: 0.6, ease: ease.move });

  // 2 — the best published answer: two and a half; the reference
  tl.tween(ref, 1, { at: voice.on(2, 'two and a half') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(refName, 1, { at: voice.on(2, 'reference'), dur: 0.5, ease: ease.enter });
  tl.tween(ref20, 1, { at: voice.on(2, 'reference') + 0.1, dur: 0.5, ease: ease.enter });

  // 3 — twelve runs got below two; five got the top score
  tl.tween(fall1, 1, { at: voice.on(3, 'twelve') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(twelve, 1, { at: voice.on(3, 'twelve') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(fewer, 1, { at: voice.on(3, 'below') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tick2, 1, { at: voice.on(3, 'two') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gold, 1, { at: voice.on(3, 'top score') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(topTag, 1, { at: voice.on(3, 'top score') - 0.05, dur: 0.5, ease: ease.enter });

  // 4 — an expert looks. Drawn from scratch, large, under the lamp: one piece of four, under the cap, on "small pieces";
  // a second piece of four slides in and hooks onto it, sharing one bead, on "real interactions"; on "add up to" the two
  // are one chain, and a longer bracket goes over the whole of it. The lattice steps back while this is drawn, and the
  // top-score tag, which has done its work, makes room.
  tl.tween(fewer, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(topTag, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(lamp, 1, { at: voice.on(4, 'expert') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(straight, 1, { at: voice.on(4, 'small pieces') - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(pieceA, 1, { at: voice.on(4, 'small pieces') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(oneA, 1, { at: voice.on(4, 'small pieces') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(pieceB, 1, { at: voice.on(4, 'real interactions') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(join, 1, { at: voice.on(4, 'add up to') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 — the same chain: its beads are counted off, seven or eight at once, and the cap of four is laid against it
  tl.tween(oneA, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(lit, CHAIN_N, { at: voice.on(5, 'touched'), dur: voice.after(5, 'seven or eight') - voice.on(5, 'touched'), ease: ease.linear });
  tl.tween(n78, 1, { at: voice.on(5, 'seven') - 0.05, dur: 0.6, ease: ease.linear });
  tl.tween(bracket, 1, { at: voice.on(5, 'That is') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(over, 1, { at: voice.on(5, 'over the cap'), dur: 0.5, ease: ease.enter });

  // 6 — a gap in the rules; the score paid them for it
  tl.tween(realOut, 1, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(gap, 1, { at: voice.on(6, 'gap') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(crackGold, 1, { at: voice.on(6, 'score paid') - 0.05, dur: 0.6, ease: ease.enter });

  // 7 — fixed and rerun: twenty of twenty-four runs at two, none lower
  tl.tween(clear, 1, { at: voice.on(7, 'fixed'), dur: 0.9, ease: ease.move });
  tl.tween(ver1, 0, { at: voice.on(7, 'fixed'), dur: 0.5, ease: ease.move });
  tl.tween(v1Out, 1, { at: voice.on(7, 'reran'), dur: 0.7, ease: ease.move });
  tl.tween(floor, 1, { at: voice.on(7, 'reran') + 0.4, dur: 0.6, ease: ease.draw });
  tl.tween(fall2, 1, { at: voice.on(7, 'twenty reached') - 0.1, dur: 1.5, ease: ease.linear });
  tl.tween(twenty, 1, { at: voice.on(7, 'twenty reached') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(above2, 1, { at: voice.on(7, 'twenty reached') + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(none, 1, { at: voice.on(7, 'none') - 0.05, dur: 0.5, ease: ease.enter });

  // 8 — testing with bad submissions, on a separate testing bench: three wrongly passed and stay pinned there. Then the
  // camera goes to the main verifier, which carries no files: its rule plate glows.
  tl.tween(above2, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(none, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(v2Labels, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(twenty, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(stampIn, 1, { at: voice.at(8) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(cam, { x: 820, y: 296, k: 0.85 }, { at: voice.on(8, 'submissions') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(bench, 1, { at: voice.on(8, 'submissions'), dur: 0.9, ease: ease.move });
  tl.tween(conv, DUMMIES + 1.2, { at: voice.on(8, 'across'), dur: 2.8, ease: ease.linear });
  tl.tween(rise, 1, { at: voice.on(8, 'three') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(three, 1, { at: voice.on(8, 'wrongly passed') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pin, 1, { at: voice.on(8, 'each fixed') - 0.1, dur: 0.5, ease: ease.pop });
  // the bench and its three files leave together, completely, before "This time"
  const tBenchOut = voice.after(8, 'each fixed') - 0.1;
  tl.tween(bench, 2, { at: tBenchOut, dur: Math.max(0.4, voice.on(8, 'This time') - 0.05 - tBenchOut), ease: ease.move });
  tl.tween(cam, { x: 650, y: 285, k: 1.1 }, { at: voice.on(8, 'The rule itself') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(plate, 1, { at: voice.on(8, 'The rule itself') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(ruleName, 1, { at: voice.on(8, 'The rule itself') - 0.05, dur: 0.6, ease: ease.enter });

  // 9 — experts reviewed every task; an expert, reading the physics, caught this. The loupe swings onto the rule plate
  // and lands on "an expert"; on "caught this" the plate calms. On "Below two" the camera comes back to the gauge and the
  // empty glass under the 2 line gets its dotted outline; on "still open" its label lands, alone, to the end.
  tl.tween(loupe, 1, { at: voice.on(9, 'Experts'), dur: voice.on(9, 'an expert') + 0.2 - voice.on(9, 'Experts'), ease: ease.move });
  tl.tween(expName, 1, { at: voice.on(9, 'an expert') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(plate, 0, { at: voice.on(9, 'caught this') - 0.05, dur: 0.7, ease: ease.move });
  const tFin = voice.on(9, 'Below two') - 0.1;
  tl.tween(tidy, 1, { at: tFin, dur: 0.6, ease: ease.move });
  tl.tween(fin, 1, { at: tFin, dur: 1.1, ease: ease.move });
  tl.tween(cam, { x: 540, y: 290, k: 1.1 }, { at: tFin, dur: 1.1, ease: ease.move });
  tl.tween(open, 1, { at: voice.on(9, 'Below two') + 0.2, dur: 0.9, ease: ease.draw });
  tl.tween(stillOpen, 1, { at: voice.on(9, 'still open') - 0.05, dur: 0.5, ease: ease.enter });

  return { tl, cam, life, title, fewer, lattice, latGlow, pair, spot, threads, pieceHi, lift, b1, cap1, ver1, ref, refName, fall1, twelve, tick2, gold, lamp, pieceA, oneA, pieceB, join, straight, lit, n78, bracket, over, gap, crackGold, clear, v1Out, floor, fall2, twenty, none, open, stampIn, conv, pin, three, plate, ruleName, loupe, expName, relock, tidy, particles, partName, ref20, topTag, above2, v2Labels, bench, rise, fin, stillOpen, zoomV, realOut };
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
      {tab && <rect x={6} y={-40} width={20} height={14} rx={3} fill={tab} />}
      <rect x={-26} y={-32} width={52} height={64} rx={5} fill={DUMMY} />
      <rect x={-26} y={-32} width={10} height={64} rx={3} fill="#6b7f99" />
      <line x1={-8} x2={16} y1={-14} y2={-14} stroke="#3b4a5e" strokeWidth={3} />
      <line x1={-8} x2={10} y1={-4} y2={-4} stroke="#3b4a5e" strokeWidth={3} />
      <line x1={-8} x2={14} y1={6} y2={6} stroke="#3b4a5e" strokeWidth={3} />
      {pinned > 0.01 && <circle cx={-8} cy={-24} r={6} fill={BRASS} stroke="#f3dca8" strokeWidth={1.5} opacity={pinned} />}
      <Seal x={4} y={14} r={13} u={mark} pass={false} />
    </g>
  );
}

/** A brass bracket over beads `from`..`to` of the row, with an optional gap opening in its middle. */
function CapBracket({ from, to, u, gapU = 0, row = ROW, color = BRASS }: { from: number; to: number; u: number; gapU?: number; row?: typeof ROW; color?: string }) {
  if (u <= 0.001) return null;
  const x0 = row.x0 + from * row.dx - 22;
  const x1 = row.x0 + to * row.dx + 22;
  const by = row.y - 40;
  const mid = (x0 + x1) / 2;
  const g = smooth(gapU) * 16;
  const close = 1 - smooth(u);
  return (
    <g opacity={u}>
      <path d={`M${x0 - close * 20},${by + 14} L${x0 - close * 20},${by} L${mid - g},${by}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
      <path d={`M${mid + g},${by} L${x1 + close * 20},${by} L${x1 + close * 20},${by + 14}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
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
  const pieceA = s.get(S.pieceA);
  const oneA = s.get(S.oneA);
  const pieceB = s.get(S.pieceB);
  const join = s.get(S.join);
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
  const ruleName = s.get(S.ruleName);
  const loupe = s.get(S.loupe);
  const expName = s.get(S.expName);
  const relock = s.get(S.relock);
  const tidy = s.get(S.tidy);
  const particles = s.get(S.particles);
  const partName = s.get(S.partName);
  const ref20 = s.get(S.ref20);
  const topTag = s.get(S.topTag);
  const above2 = s.get(S.above2);
  const v2Labels = s.get(S.v2Labels);
  const bench = s.get(S.bench);
  const rise = s.get(S.rise);
  const fin = s.get(S.fin);
  const stillOpen = s.get(S.stillOpen);
  const zoomV = s.get(S.zoomV);
  const realOut = s.get(S.realOut);
  const unzoomed = 1 - zoomV;

  const keep = 1 - smooth(clear);
  // a slow turn of 1.25 rad (about 72 degrees) over the whole chapter: less than a quarter turn
  const theta = 0.62 + (life / voice.duration) * 1.25;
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
      const fade = depth * latOp * lattice;
      latEls.push(<line key={`g${e}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke={GLASS} strokeWidth={1.4} opacity={0.2 * fade} />);
      const u = stag(threads, e, EDGES.length, 0.2);
      if (u <= 0) return;
      const bx = lerp(pa.x, pb.x, u);
      const by = lerp(pa.y, pb.y, u);
      latEls.push(<line key={`e${e}`} x1={pa.x} y1={pa.y} x2={bx} y2={by} stroke={GLASS} strokeWidth={2} opacity={0.26 * fade} />);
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
    // the spots, back to front
    const order = NODES.map((_, i) => i).sort((a, b) => P[b].z - P[a].z);
    for (const i of order) {
      const p = P[i];
      if (lf > 0.001 && PIECE.includes(i)) continue;
      const depth = clamp((160 - p.z) / 320);
      const r = SPOT_R;
      const onPiece = pieceHi > 0.3 && PIECE.includes(i);
      const col = onPiece ? QUBIT : GLASS;
      const op = lattice * latOp;
      // every spot is the same ring; a few hold a small bright particle
      const ringA = 0.75 + 0.25 * depth;
      const halo = <circle cx={p.x} cy={p.y} r={r * (2 + latGlow * 0.8)} fill={col} opacity={0.08 + latGlow * 0.14} />;
      const partU = PARTICLES.has(i) ? clamp(particles * 2 - (i % 3) * 0.3) : 0;
      if (i === PAIR && pair > 0.001) {
        const sp = Math.min(1, pair) * 12;
        const pop = pair > 1 ? 1 - smooth(pair - 1) : 1;
        // the spot splits into a glowing pair of qubits; once the pair has merged back it is a ring like every other
        latEls.push(
          <g key={`n${i}`} opacity={op}>
            {halo}
            <circle cx={p.x} cy={p.y} r={r} fill="#0b1018" stroke={col} strokeWidth={2.6} opacity={ringA * (1 - pop)} />
            <circle cx={p.x} cy={p.y} r={r * 2.6} fill={QUBIT} opacity={0.12 * pop} />
            <circle cx={p.x - sp * pop} cy={p.y} r={r * 0.8} fill={QUBIT} opacity={pop} />
            <circle cx={p.x + sp * pop} cy={p.y} r={r * 0.8} fill={QUBIT} opacity={pop} />
          </g>,
        );
        continue;
      }
      latEls.push(
        <g key={`n${i}`} opacity={op}>
          {halo}
          <circle cx={p.x} cy={p.y} r={r} fill="#0b1018" stroke={col} strokeWidth={2.6} opacity={ringA} />
          {partU > 0.001 && (
            <>
              <circle cx={p.x} cy={p.y} r={r * 1.5} fill="#fff4c2" opacity={0.18 * partU} />
              <circle cx={p.x} cy={p.y} r={4.6 * (0.4 + 0.6 * partU)} fill="#fff4c2" opacity={partU} />
            </>
          )}
        </g>,
      );
    }
  }
  const pairP = P[PAIR];
  // the particle label sits beside whichever particle-holding spot is furthest left, outside the grid
  const partP = [...PARTICLES].map((n) => P[n]).reduce((a, b) => (b.x < a.x ? b : a));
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

  // ── line 4's chain, drawn from scratch: piece A (beads 0–3), piece B (beads 3–6) sliding in to share bead 3, then
  // one chain of seven; line 5 counts its beads and lays the cap of four against it ──
  const rowEls: ReactNode[] = [];
  if (pieceA > 0.001 && keep > 0.001) {
    const off = (1 - smooth(pieceB)) * PIECE_B_SLIDE;
    const jn = smooth(join);
    const bOp = clamp(pieceB * 3);
    const hooked = smooth(span(pieceB, 0.85, 1));
    const link = (from: number, to: number, dx: number, op: number, key: string) => {
      const [xa, y] = rowPt(from);
      const [xb] = rowPt(to);
      return (
        <g key={key} opacity={op * keep}>
          <line x1={xa + dx} x2={xb + dx} y1={y} y2={y} stroke={QUBIT} strokeWidth={5} strokeLinecap="round" opacity={0.8 * (1 - jn)} />
          <line x1={xa + dx} x2={xb + dx} y1={y} y2={y} stroke={GAP} strokeWidth={5} strokeLinecap="round" opacity={0.8 * jn} />
        </g>
      );
    };
    rowEls.push(link(0, 3, 0, clamp(pieceA * 2), 'la'));
    if (bOp > 0.001) rowEls.push(link(3, 6, off, bOp, 'lb'));
    for (let i = 0; i < CHAIN_N; i++) {
      const inA = i <= 3;
      const u = inA ? stag(pieceA, i, 4, 0.4) : bOp;
      if (u <= 0.001) continue;
      const [bx, by] = rowPt(i);
      const x = inA ? bx : bx + off;
      const on = clamp(lit - i);
      const past = i >= 4 ? over : 0;
      const sc = u < 1 ? 0.5 + 0.5 * u : 1;
      rowEls.push(
        <g key={`b${i}`} opacity={keep * clamp(u * 2)} transform={`translate(${x},${by}) scale(${sc})`}>
          <circle r={BEAD_R + 11 + past * 6} fill={jn > 0.5 ? GAP : QUBIT} opacity={(0.1 + on * 0.18) * (1 + past)} />
          <circle r={BEAD_R} fill={QUBIT} stroke="#d5fff8" strokeWidth={2} opacity={1 - jn} />
          <circle r={BEAD_R} fill={on > 0.5 ? GAP : '#5b3a2e'} stroke={GAP} strokeWidth={2.5} opacity={jn} />
        </g>,
      );
    }
    // piece B's first bead hooks over piece A's last: a ring round the shared bead, until the two are one chain
    if (bOp > 0.001) {
      const [sx, sy] = rowPt(3);
      rowEls.push(<circle key="hook" cx={sx + off} cy={sy} r={BEAD_R + 6} fill="none" stroke="#d5fff8" strokeWidth={2.5} opacity={bOp * keep * (1 - jn) * (0.5 + 0.5 * hooked)} />);
    }
    // the longer bracket under the whole chain: joined
    if (jn > 0.001) {
      const x0 = rowPt(0)[0] - 24;
      const x1 = rowPt(CHAIN_N - 1)[0] + 24;
      const yb = ROW.y + 42;
      const mid = (x0 + x1) / 2;
      const half = ((x1 - x0) / 2) * jn;
      rowEls.push(
        <g key="joined" opacity={keep * (1 - realOut)}>
          <path d={`M${mid - half},${yb - 14} L${mid - half},${yb} L${mid + half},${yb} L${mid + half},${yb - 14}`} fill="none" stroke={GAP} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        </g>,
      );
    }
  }
  const capMid = ROW.x0 + 1.5 * ROW.dx;
  const chainMid = ROW.x0 + ((CHAIN_N - 1) / 2) * ROW.dx;
  const n78Pulse = n78 > 0.001 && n78 < 0.999 ? Math.sin(n78 * Math.PI) : 0;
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
      <rect key="open" x={G.x - G.w / 2 + 12} y={Y2 + 8} width={G.w - 24} height={(G.bot - Y2 - 16) * open} rx={8} fill={GLASS} fillOpacity={0.04 + 0.08 * stillOpen} stroke={stillOpen > 0.01 ? '#ffffff' : GLASS} strokeOpacity={0.55 + 0.45 * stillOpen} strokeWidth={2 + 1.5 * stillOpen} strokeDasharray="6 7" />,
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
    gaugeKids.push(<circle key={`v2${i}`} cx={d.x} cy={y} r={i >= 20 ? 7 : 5.2} fill={AGENT} />);
  });
  const invU = stag(fall2, V2.length, V2.length + 1, 0.3);

  // ── the main verifier, and the separate testing bench with its small grey test stamp ──
  const stampDrop = lerp(-340, 0, smooth(stampIn));
  const benchIn = bench <= 1 ? smooth(bench) : 1;
  const benchOut = bench > 1 ? smooth(bench - 1) : 0;
  const benchDX = (1 - benchIn) * 420 + benchOut * 520;
  const benchOp = clamp(benchIn * 1.5) * (1 - benchOut);
  const benchText = (1 - zoomV) * (1 - clamp(benchOut * 4));
  const cf = conv > 0 && conv < DUMMIES ? conv % 1 : 0;
  const tPress = Math.max(0, Math.sin(cf * Math.PI)) * 22;
  const dummyEls: ReactNode[] = [];
  if (benchOp > 0.001) {
    const baseY = BENCH.y - 34;
    for (let i = 0; i < DUMMIES; i++) {
      const ph = conv - i;
      const passes = PASSES.includes(i);
      const pinIdx = PASSES.indexOf(i);
      // each file slides in from the right along the plank to the test stamp
      let x = ph < 0 ? TST.x + Math.min(6, -ph) * 74 : TST.x;
      let y = baseY;
      let op = clamp(1 - (-ph - 2.5) / 1);
      const mark = passes ? 0 : clamp((ph - 0.45) * 4);
      if (ph > 1) {
        if (passes) {
          // a wrong pass slides on, to wait on the plank left of the stamp
          x = lerp(TST.x, BENCH.x0 + 60 + pinIdx * 74, clamp((ph - 1) * 1.6));
        } else {
          // a rejected file drops behind the bench
          y = baseY + clamp(ph - 1) * 90;
          op = 1 - clamp(ph - 1);
        }
      }
      if (passes && rise > 0.001) {
        const p = PIN[pinIdx];
        x = lerp(x, p[0], smooth(rise));
        y = lerp(y, p[1], smooth(rise)) - Math.sin(smooth(rise) * Math.PI) * 20;
      }
      dummyEls.push(<Dummy key={i} x={x} y={y} mark={mark} opacity={op} pinned={passes ? pin : 0} tab={passes ? TABS[pinIdx] : undefined} />);
    }
  }
  const loupeU = smooth(loupe);
  const fn = smooth(fin);
  const loupeX = lerp(lerp(640, PLATE[0], loupeU), LOUPE_END[0], fn);
  const loupeY = lerp(lerp(560, PLATE[1], loupeU), LOUPE_END[1], fn);

  const tidyOut = 1 - smooth(tidy);
  const runLabels = 1 - smooth(v1Out);
  const v2Side = 1 - fn;

  return (
    <Camera {...s.get(S.cam)}>
      {lampEls}
      {latEls}
      {rowEls}
      {pieceEls}
      <CapBracket from={0} to={3} u={b1 * keep} row={ROW1} />
      <CapBracket from={0} to={3} u={oneA * keep} color={QUBIT} />
      <CapBracket from={0} to={3} u={bracket * keep} gapU={gap} />

      {/* the gauge */}
      <Gauge id={ID} g={G} glow={0.5 + 0.08 * Math.sin(life * 0.9)}>
        {gaugeKids}
      </Gauge>
      {V1.map((d, i) =>
        d.gold && fall1 >= 0.999 && v1Out < 0.999 ? <Badge key={i} x={d.x} y={d.y} u={gold} crack={crackGold} /> : null,
      )}
      {floor > 0.001 && <line x1={G.x - G.w / 2 - 8} x2={lerp(G.x - G.w / 2 - 8, G.x + G.w / 2 + 8, floor)} y1={Y2} y2={Y2} stroke={GLASS} strokeWidth={5} strokeLinecap="round" />}
      <Label x={G.x} y={G.top - 60} text="qubits per spot" size={34} color={GLASS} weight={600} opacity={title * unzoomed} />
      <Label x={G.x} y={G.top - 30} text="fewer is better" size={22} color={DIM} opacity={fewer} />
      <Mark g={G} y={Y2} label="2" size={72} opacity={tick2 * unzoomed} grow={tick2} />
      {zoomV > 0.001 && <Mark g={G} y={Y2} size={72} opacity={tick2 * zoomV} />}
      {ref > 0.001 && (
        <>
          <RecordLine g={G} y={Y25} grow={ref} lock={clamp(ref * 1.3 - 0.3)} pulse={relock < 1 ? Math.sin(relock * Math.PI) : 0} />
          <Label x={G.x - G.w / 2 - 34} y={Y25 + 2} text="5/2" size={72} weight={700} color={AMBER} anchor="end" opacity={clamp(ref * 2) * unzoomed} />
          <Label x={G.x + G.w / 2 + 70} y={Y25} text="reference" size={30} color={AMBER} anchor="start" opacity={refName * tidyOut} weight={700} />
          <Label x={G.x + G.w / 2 + 70} y={Y25 + 34} text="= 20 points" size={26} color={INK} anchor="start" opacity={ref20 * tidyOut} weight={600} />
        </>
      )}
      {/* version 1's runs */}
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 34} text="twelve runs" size={30} color={AGENT} anchor="start" opacity={twelve * runLabels} weight={600} />
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 64} text="one dot = one run" size={22} color={DIM} anchor="start" opacity={twelve * runLabels * (1 - gold)} />
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 96} text="top score =" size={28} color={crackGold > 0.5 ? '#9ca3af' : GOLD} anchor="start" opacity={topTag * runLabels} weight={700} />
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 128} text="the target set in advance" size={24} color={crackGold > 0.5 ? '#9ca3af' : GOLD} anchor="start" opacity={topTag * runLabels} weight={600} />
      {/* version 2's runs: 20 on the floor, 3 above two, 1 invalid on the foot = 24 */}
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 2} text="20 of 24 runs" size={30} color={AGENT} anchor="start" opacity={twenty} weight={600} />
      <Label x={G.x - G.w / 2 - 30} y={Y25 - 58} text="above two" size={28} color={AGENT} anchor="end" opacity={above2} weight={600} />
      {invU > 0.001 && (
        <g opacity={clamp(invU * 2) * v2Side * v2Labels}>
          <rect x={INVALID[0] - 16} y={INVALID[1] - 16} width={32} height={32} rx={6} fill="#141c27" stroke="#8b95a3" strokeWidth={1.8} />
          <circle cx={INVALID[0]} cy={INVALID[1]} r={7 * (0.5 + 0.5 * clamp(invU * 1.5))} fill="#8b95a3" />
          <Label x={INVALID[0] + 30} y={INVALID[1] + 1} text="invalid: not a valid submission" size={24} color="#b4bcc8" anchor="start" />
        </g>
      )}
      <Label x={G.x + G.w / 2 + 34} y={Y2 + 50} text="2 beats the published 2½; none lower" size={30} color={GLASS} anchor="start" opacity={none} weight={500} />
      <Label x={G.x + G.w / 2 + 34} y={(Y2 + G.bot) / 2 + 4} text="below two: still open" size={30} color={INK} anchor="start" opacity={stillOpen} weight={600} />

      {/* labels on the lattice */}
      <Label x={pairP.x + 30} y={pairP.y + 30} text="qubits" size={30} color={QUBIT} anchor="start" opacity={pairOn * keep} weight={600} />
      {spot > 0.001 && <circle cx={pairP.x} cy={pairP.y} r={30} fill="none" stroke={GLASS} strokeWidth={2} strokeDasharray="4 5" opacity={spot * keep} />}
      <Label x={pairP.x - 40} y={pairP.y + 2} text="spot" size={30} color={GLASS} anchor="end" opacity={spot * keep} weight={600} />
      <Label x={partP.x - 24} y={partP.y + 1} text="particle" size={28} color="#fff4c2" anchor="end" opacity={partName * keep} weight={600} />
      <Label x={LC.x} y={470} text="a sketch, not data" size={22} color={DIM} opacity={lattice * keep * (1 - smooth(straight)) * (1 - lf)} />
      <Label x={chainMid} y={ROW.y + 122} text="a sketch" size={22} color={DIM} opacity={clamp(pieceA * 2) * keep} />
      <Label x={cap1Mid} y={ROW1.y - 76} text="cap: 4" size={32} color="#f3dca8" opacity={cap1 * keep} weight={700} />
      <Label x={capMid} y={ROW.y - 76} text="cap: 4" size={30} color={BRASS} opacity={bracket * keep} weight={700} />
      <Label x={cap1Mid} y={ROW1.y - 116} text="version 1" size={26} color={INK} opacity={cap1 * keep} weight={600} />
      <Label x={lerp(pieceC[0], cap1Mid, lf)} y={lerp(pieceC[1] + 64, ROW1.y + 52, lf)} text="small piece" size={28} color={QUBIT} opacity={pieceHi * keep} weight={600} />
      <Label x={capMid} y={ROW.y - 76} text="one piece: 4, under the cap" size={28} color={QUBIT} opacity={oneA * keep} weight={600} />
      <g transform={`translate(${chainMid},${ROW.y + 84}) scale(${1 + 0.12 * n78Pulse}) translate(${-chainMid},${-(ROW.y + 84)})`}>
        <Label x={chainMid} y={ROW.y + 84} text="joined: 7 or 8" size={32} color={GAP} opacity={smooth(join) * keep * (1 - realOut)} weight={700} />
      </g>
      <Label x={capMid} y={ROW.y + 52} text="gap" size={30} color={GAP} opacity={gap * keep} weight={700} />

      {/* the main verifier: it carries no files */}
      <line x1={760} x2={1000} y1={RAIL_Y} y2={RAIL_Y} stroke={BRASS} strokeOpacity={0.35 * stampIn * (1 - fn)} strokeWidth={3} />
      <g transform={`translate(0,${stampDrop})`} opacity={stampIn * (1 - fn)}>
        <Stamp id={ID} x={ST_X} y={DIE_Y} press={0} drop={1} rodTop={RAIL_Y} plate={plate} s={1.45} glow={0.3} />
      </g>
      <Label x={ST_X + 22} y={RAIL_Y + 44 + stampDrop * 0.3} text="verifier" size={30} color={BRASS} anchor="start" opacity={stampIn * tidyOut} weight={600} />
      <Label x={ST_X - 110} y={PLATE[1]} text="rule" size={32} color={plate > 0.5 ? GAP : INK} anchor="end" opacity={ruleName * tidyOut} weight={700} />

      {/* the testing bench, separate, on the right: a plank, a small grey test stamp, and the three wrong passes */}
      {benchOp > 0.001 && (
        <g transform={`translate(${benchDX},0)`} opacity={benchOp}>
          <Label x={(BENCH.x0 + BENCH.x1) / 2} y={96} text="testing: 3 wrong passes" size={32} color={INK} weight={700} opacity={three * benchText} />
          <Label x={(BENCH.x0 + BENCH.x1) / 2} y={96} text="testing" size={32} color={INK} weight={700} opacity={(1 - three) * benchText} />
          {/* the plank and its legs */}
          <rect x={BENCH.x0} y={BENCH.y} width={BENCH.x1 - BENCH.x0} height={12} rx={4} fill="#3a4656" stroke={GLASS} strokeOpacity={0.35} />
          <rect x={BENCH.x0 + 20} y={BENCH.y + 12} width={10} height={44} fill="#2a3442" />
          <rect x={BENCH.x1 - 30} y={BENCH.y + 12} width={10} height={44} fill="#2a3442" />
          {/* the small grey test stamp, standing on the plank */}
          <rect x={TST.x + 34} y={BENCH.y - 150} width={10} height={150} fill="#6b7686" />
          <rect x={TST.x - 6} y={BENCH.y - 156} width={56} height={10} rx={3} fill="#6b7686" />
          <g transform={`translate(0,${tPress})`}>
            <rect x={TST.x - 30} y={TST.die - 96} width={60} height={44} rx={6} fill="#8b95a3" stroke="#d5dbe3" strokeOpacity={0.5} />
            <rect x={TST.x - 8} y={TST.die - 52} width={16} height={16} fill="#6b7686" />
            <rect x={TST.x - 34} y={TST.die - 36} width={68} height={14} rx={3} fill="#a9b2bf" />
          </g>
          <Label x={TST.x} y={TST.die - 124} text="test stamp" size={24} color="#b4bcc8" weight={600} opacity={benchText * (1 - three)} />
          {dummyEls}
          {/* what each wrong pass was: two foams with impossible geometry, one encoding that failed at other sizes */}
          {three > 0.001 && (
            <g opacity={three * benchText}>
              <path d={`M${PIN[0][0] + 36},${PIN[0][1] - 26} q8,0 8,10 l0,${PIN[1][1] - PIN[0][1] - 4} q0,8 8,10 q-8,2 -8,10 l0,${PIN[1][1] - PIN[0][1] - 4} q0,10 -8,10`} fill="none" stroke={TABS[0]} strokeWidth={2} transform={`translate(0,${-(PIN[1][1] - PIN[0][1]) / 2 + 13})`} />
              {['a foam with', 'impossible geometry'].map((t, k) => (
                <Label key={t} x={PIN[0][0] + 58} y={(PIN[0][1] + PIN[1][1]) / 2 - 13 + k * 30} text={t} size={26} color={TABS[0]} anchor="start" weight={600} />
              ))}
              {['an encoding', 'that failed at', 'other sizes'].map((t, k) => (
                <Label key={t} x={PIN[2][0] + 58} y={PIN[2][1] - 22 + k * 29} text={t} size={26} color={TABS[2]} anchor="start" weight={600} />
              ))}
            </g>
          )}
        </g>
      )}

      <Loupe id={ID} x={loupeX} y={loupeY} r={lerp(52, 30, fn)} opacity={clamp(loupe * 2) * (1 - fn)} angle={50} />
      <Label x={PLATE[0]} y={PLATE[1] + 118} text="expert" size={30} color="#f3e6c4" opacity={expName * tidyOut} weight={600} />
    </Camera>
  );
}
export const vizScene = () => scene;

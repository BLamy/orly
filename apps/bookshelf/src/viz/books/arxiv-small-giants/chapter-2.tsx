// Scaling the Horizon, chapter 2: one solution tree grown along the horizon from the small agent. Roots, children,
// an exception, a dip, a commit, a notes file; its five depths become five gates that 200 seeded toy runs pass
// through, once without retries and once with a verifier; then its trunk stretches into run lengths; then a node lies.
import type { ReactElement } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AgentDisc,
  Arrow,
  CastDefs,
  Check,
  Cross,
  GOLD,
  Glow,
  LOSS,
  MUTED,
  ORANGE,
  ORANGE_LIT,
  Ribbon,
  TEXT,
  TreeNode,
  Txt,
  WIN,
  bump,
  clamp01,
  lerp,
  life,
  mono,
  popIn,
  smooth,
  ui,
  win,
} from './cast';
import type { NodeKind } from './cast';

const voice = voiceTrack(recording);
const UID = 'arxiv-small-giants-2';
const D = voice.duration;

// ───────────────────────── the words that move things ─────────────────────────
const T = {
  horizon: voice.on(0, 'horizon'),
  mle: voice.on(0, 'machine learning'),
  notWrite: voice.on(0, 'does not'),
  oneAnswer: voice.on(0, 'one answer'),
  grows: voice.on(0, 'grows'),
  executable: voice.on(0, 'executable'),
  everyNode: voice.on(0, 'every node'),
  realCode: voice.on(0, 'real code'),
  run: voice.on(0, 'run'),
  writing: voice.on(1, 'writing'),
  newRoot: voice.on(1, 'new root'),
  patching: voice.on(1, 'patching'),
  spawns: voice.on(1, 'spawns'),
  executing: voice.on(1, 'executing'),
  output: voice.on(1, 'output'),
  exceptions: voice.on(1, 'exceptions'),
  validation: voice.on(1, 'validation'),
  remembers: voice.on(1, 'remembers'),
  throws: voice.on(2, 'throws'),
  deadEnd: voice.on(2, 'dead end'),
  exception: voice.on(2, 'exception'),
  lifts: voice.on(2, 'lifts'),
  dips: voice.on(2, 'dips'),
  backs: voice.on(2, 'backs up'),
  patchesAgain: voice.on(2, 'patches again'),
  best: voice.on(2, 'best'),
  theBest: voice.on(2, 'the best'),
  notes: voice.on(3, 'notes file'),
  writes: voice.on(3, 'writes down'),
  reads: voice.on(3, 'reads it back'),
  memory: voice.on(3, 'memory'),
  loop: voice.on(4, 'loop'),
  toy: voice.on(4, 'toy'),
  five: voice.on(4, 'five step'),
  eighty: voice.on(4, 'eighty'),
  twoHundred: voice.on(4, 'two hundred'),
  oneShot: voice.on(4, 'one shot'),
  third: voice.on(4, 'about a third'),
  now: voice.at(5),
  verifier: voice.on(5, 'verifier'),
  three: voice.on(5, 'three patches'),
  ninety: voice.on(5, 'ninety six'),
  nothing: voice.on(5, 'nothing'),
  retries: voice.on(5, 'retries plus'),
  price: voice.on(6, 'price'),
  k45: voice.on(6, 'forty five'),
  k48: voice.on(6, 'forty eight'),
  k44: voice.on(6, 'forty four'),
  k3: voice.on(6, 'about three'),
  scores: voice.on(7, 'scores'),
  leakage: voice.on(7, 'leakage'),
  invalidate: voice.on(7, 'invalidate'),
  next: voice.on(7, 'next'),
  small: voice.on(7, 'small model'),
};

// ───────────────────────── the tree (an example: made-up scores) ─────────────────────────
const S = 64;
const AGENT = { x: 130, y: 300, r: 30 };
interface NodeDef {
  x: number;
  y: number;
  parent: string | null;
  sprout: number;
  run?: number;
  kind?: NodeKind;
  score?: string;
}
const NODES: Record<string, NodeDef> = {
  A: { x: 300, y: 270, parent: null, sprout: T.grows, run: T.run - 0.05, kind: 'ok', score: '0.61' },
  B: { x: 470, y: 150, parent: 'A', sprout: T.grows + 0.5, run: T.throws, kind: 'fail' },
  C: { x: 470, y: 300, parent: 'A', sprout: T.grows + 0.95, run: T.lifts - 0.05, kind: 'ok', score: '0.68' },
  D: { x: 640, y: 350, parent: 'C', sprout: T.executable + 0.2, run: T.dips - 0.05, kind: 'ok', score: '0.63' },
  R2: { x: 300, y: 440, parent: null, sprout: T.newRoot - 0.05 },
  E: { x: 470, y: 440, parent: 'R2', sprout: T.spawns - 0.05, run: T.validation - 0.05, kind: 'ok', score: '0.58' },
  F: { x: 640, y: 230, parent: 'C', sprout: T.patchesAgain - 0.05, run: T.patchesAgain + 0.75, kind: 'ok', score: '0.74' },
  G: { x: 810, y: 230, parent: 'F', sprout: T.reads - 0.3 },
  H: { x: 960, y: 170, parent: 'G', sprout: T.reads + 0.25, run: T.scores + 0.75, kind: 'ok', score: '0.97' },
};
const ORDER = ['A', 'B', 'C', 'D', 'R2', 'E', 'F', 'G', 'H'];
const D_DIP = 392;
const NOTES = { x: 1018, y: 120, w: 216, h: 228 };
const NOTE_LINES = ['crash: skip it', 'dip: back up', 'best: 0.74'];
const DIGEST = { x: 52, y: 96, w: 170, h: 84 };

// line 0's long tape: what a long horizon physically is, folded once across the stage
const TAPE = 'M160,300 L1110,300 A60,60 0 0 0 1110,180 L330,180';
const TAPE_LEN = 950 + Math.PI * 60 + 780;
function tapePoint(u: number): { x: number; y: number } {
  let d = u * TAPE_LEN;
  if (d <= 950) return { x: 160 + d, y: 300 };
  d -= 950;
  const arc = Math.PI * 60;
  if (d <= arc) {
    const a = Math.PI / 2 - d / 60;
    return { x: 1110 + 60 * Math.cos(a), y: 240 + 60 * Math.sin(a) };
  }
  d -= arc;
  return { x: 1110 - d, y: 180 };
}

// when the tree folds into gates and when it comes back
const FOLD = T.five - 0.1;
const BACK = T.scores - 0.35;

// ───────────────────────── the toy: 200 seeded runs, 5 steps, 80% a step (seed 11) ─────────────────────────
const RUNS = 200;
const GATES = [300, 470, 640, 810, 980];
const START_X = 170;
const FINISH_X = 1004;
const BAND = { top: 146, bottom: 440 };
const runY = (i: number) => BAND.top + ((i + 0.5) / RUNS) * (BAND.bottom - BAND.top);

interface Seg {
  t0: number;
  t1: number;
  x0: number;
  x1: number;
  retry: boolean;
}
interface Run {
  segs: Seg[];
  /** where it stops: a gate it failed, or the finish */
  stopX: number;
  passed: boolean;
  end: number;
}
const oneShotFail: number[] = [];
const harnessTries: number[][] = [];
{
  const rand = mulberry32(11);
  for (let i = 0; i < RUNS; i++) {
    let first = 5;
    for (let st = 0; st < 5; st++) if (rand() >= 0.8 && first === 5) first = st;
    oneShotFail.push(first);
    const tries: number[] = [];
    for (let st = 0; st < 5; st++) {
      let n = 0;
      let ok = false;
      for (let k = 0; k < 3; k++) {
        n++;
        if (rand() < 0.8) {
          ok = true;
          break;
        }
      }
      tries.push(ok ? n : 4); // 4 = failed all three
      if (!ok) break;
    }
    harnessTries.push(tries);
  }
}
const jitter = mulberry32(5);
const DELAY = Array.from({ length: RUNS }, () => jitter() * 0.35);

function oneShotRun(i: number, t0: number, speed: number): Run {
  const fail = oneShotFail[i];
  const stopX = fail < 5 ? GATES[fail] - 7 : FINISH_X;
  const start = t0 + DELAY[i];
  const end = start + (stopX - START_X) / speed;
  return { segs: [{ t0: start, t1: end, x0: START_X, x1: stopX, retry: false }], stopX, passed: fail === 5, end };
}
const RETRY = 0.16;
function harnessRun(i: number, t0: number, speed: number): Run {
  const segs: Seg[] = [];
  let t = t0 + DELAY[i] * 0.6;
  let x = START_X;
  const tries = harnessTries[i];
  for (let st = 0; st < tries.length; st++) {
    const gx = GATES[st] - 7;
    const t1 = t + (gx - x) / speed;
    segs.push({ t0: t, t1, x0: x, x1: gx, retry: false });
    t = t1;
    x = gx;
    const extra = Math.min(tries[st], 3) - 1 + (tries[st] === 4 ? 1 : 0);
    for (let k = 0; k < extra; k++) {
      segs.push({ t0: t, t1: t + RETRY, x0: gx, x1: gx, retry: true });
      t += RETRY;
    }
    if (tries[st] === 4) return { segs, stopX: gx, passed: false, end: t };
  }
  const t1 = t + (FINISH_X - x) / speed;
  segs.push({ t0: t, t1, x0: x, x1: FINISH_X, retry: false });
  return { segs, stopX: FINISH_X, passed: true, end: t1 };
}
const ONE = Array.from({ length: RUNS }, (_, i) => oneShotRun(i, T.oneShot + 0.05, 300));
const TWO = Array.from({ length: RUNS }, (_, i) => harnessRun(i, T.three - 0.1, 470));
const ONE_PASS = ONE.filter((r) => r.passed).length; // 64
const TWO_PASS = TWO.filter((r) => r.passed).length; // 192

function headX(run: Run, t: number): number {
  if (t <= run.segs[0].t0) return START_X;
  for (const s of run.segs) {
    if (t < s.t1) {
      const u = (t - s.t0) / (s.t1 - s.t0);
      return s.retry ? s.x0 - 16 * Math.sin(u * Math.PI) : lerp(s.x0, s.x1, u);
    }
  }
  return run.stopX;
}

// ───────────────────────── run lengths (Table 2) ─────────────────────────
const LEN = [
  { name: 'Overall', k: 45, at: T.k45, y: 178 },
  { name: 'Coding and engineering', k: 48, at: T.k48, y: 268 },
  { name: 'Deep research', k: 44, at: T.k44, y: 358 },
  { name: 'Instruction following', k: 3, at: T.k3, y: 448 },
];
const LEN_X0 = 160;
const PER_K = 16.5;

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function edgePath(a: { x: number; y: number }, b: { x: number; y: number }, u: number): string {
  const x0 = a.x + S / 2;
  const x1 = b.x - S / 2;
  const mx = (x0 + x1) / 2;
  const ex = lerp(x0, x1, u);
  // a cubic, cut at u by sampling its x; good enough for short spans
  const ey = lerp(a.y, b.y, smooth(u));
  return u >= 0.999 ? `M${x0},${a.y} C${mx},${a.y} ${mx},${b.y} ${x1},${b.y}` : `M${x0},${a.y} C${lerp(x0, mx, u)},${a.y} ${lerp(x0, mx, u)},${ey} ${ex},${ey}`;
}

/** a point on an edge's curve */
function edgePoint(a: { x: number; y: number }, b: { x: number; y: number }, u: number): { x: number; y: number } {
  const x0 = a.x + S / 2;
  const x1 = b.x - S / 2;
  const mx = (x0 + x1) / 2;
  const v = 1 - u;
  const x = v * v * v * x0 + 3 * v * v * u * mx + 3 * v * u * u * mx + u * u * u * x1;
  const y = v * v * v * a.y + 3 * v * v * u * a.y + 3 * v * u * u * b.y + u * u * u * b.y;
  return { x, y };
}

function Shield({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${u})`}>
      <path d="M0,-16 L13,-11 L12,3 C10,10 5,14 0,17 C-5,14 -10,10 -12,3 L-13,-11 Z" fill="#103a28" stroke={WIN} strokeWidth={2.5} />
      <Check x={0} y={0} s={13} w={3} />
    </g>
  );
}

// ───────────────────────── the picture ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const turn = t * 0.07;
  const flow = t * 0.15;

  // the tree is on stage until it folds into gates, and again at the end
  const treeOn = (1 - win(t, FOLD, 0.7)) + win(t, BACK, 0.7);
  const gatesOn = win(t, FOLD + 0.2, 0.8) * (1 - win(t, T.price - 0.1, 0.6));
  const lenOn = win(t, T.price, 0.6) * (1 - win(t, BACK - 0.4, 0.5));

  // the agent: at the root of the tree; a little left while the toy runs
  const ax = lerp(AGENT.x, 100, win(t, FOLD, 0.8) * (1 - win(t, BACK, 0.8))) + win(t, T.small, 1.0) * 20;
  const ar = AGENT.r * popIn(t, 0.1, 0.6) * (1 + win(t, T.small, 1.0) * 0.7);
  const agentGlow = bump(t, T.best + 0.5, 1.2) * 0.8 + win(t, T.small, 1) * 0.6;

  // line 0: the horizon unrolls, one answer is crossed out, the ribbon becomes the trunk
  const ribbonOut = win(t, 0.15, T.horizon + 1.4);
  const ribbonIn = win(t, T.grows - 0.1, 0.9);
  const tape = ribbonOut * (1 - ribbonIn);
  const tapeHead = tapePoint(tape);
  const answer = life(t, T.notWrite - 0.25, T.grows - 0.2, 0.4, 0.45);
  const answerCross = popIn(t, T.oneAnswer + 0.1, 0.4);

  // where each node is and what state it shows
  const nodeState = (id: string) => {
    const n = NODES[id];
    let o = popIn(t, n.sprout, 0.55);
    if (id === 'H' || id === 'G') o *= 1;
    let kind: NodeKind = n.run !== undefined && t >= n.run ? (n.kind ?? 'empty') : 'empty';
    if (id === 'H' && t >= T.invalidate) kind = 'void';
    let y = n.y;
    if (id === 'D') y = lerp(n.y, D_DIP, win(t, T.dips, 0.7));
    return { x: n.x, y, o, kind };
  };

  const treeLabels = (1 - win(t, FOLD - 0.4, 0.4));
  const tagOn = win(t, T.run, 0.4) * treeOn * (t < FOLD + 1 || t > BACK ? 1 : 0);

  // line 1
  const toolLabels = life(t, T.newRoot, voice.end(1) + 0.4, 0.4, 0.5);
  const patchLabel = life(t, T.spawns, voice.end(1) + 0.4, 0.4, 0.5);
  const panel = life(t, T.executing - 0.05, voice.end(1) + 0.4, 0.5, 0.5);
  const digest = win(t, T.remembers - 0.1, 0.6) * (1 - win(t, T.memory + 0.6, 0.6));
  const digestWipe = win(t, T.memory, 0.6);
  const treeGlow = bump(t, T.remembers + 0.8, 1.4);

  // line 2
  const deadLabel = life(t, T.exception - 0.05, voice.end(3) + 0.3, 0.4, 0.5) * treeLabels;
  const backArrow = win(t, T.backs - 0.05, 0.6) * (1 - win(t, T.best + 1.0, 0.5));
  const commit = win(t, T.theBest + 0.7, 0.5);
  const commitLabel = life(t, T.best - 0.05, voice.end(3) + 0.3, 0.4, 0.5) * treeLabels;

  // line 3
  const notesOn = win(t, T.notes - 0.1, 0.7) * (1 - win(t, FOLD - 1.6, 0.6)) + win(t, BACK, 0.7);
  const notesLit = 1 + bump(t, T.memory + 0.8, 1.4) * 0.6;
  const noteLine = (i: number) => win(t, T.writes + i * 0.5, 0.5);
  const noteText = 1 - win(t, BACK - 0.6, 0.3) * (t < BACK + 1 ? 1 : 1);
  const readArrow = life(t, T.reads, voice.end(3) + 0.2, 0.6, 0.5);
  const survives = life(t, T.memory, FOLD - 1.6, 0.5, 0.5);

  // line 4 and 5: the toy
  const toyTag = win(t, T.toy - 0.05, 0.5) * (1 - win(t, T.price - 0.1, 0.5));
  const topLabel = win(t, T.five - 0.05, 0.4) * (1 - win(t, T.price - 0.1, 0.5));
  const show80 = t >= T.eighty - 0.05;
  const show200 = t >= T.twoHundred - 0.05;
  const pulse80 = bump(t, T.nothing + 0.6, 1.2);
  const startDots = win(t, T.twoHundred - 0.05, 0.8);
  const oneOn = t < T.now ? 1 : 1 - win(t, T.now + 0.1, 0.5);
  const twoOn = t >= T.three - 0.2 ? 1 : 0;
  const shields = (g: number) => popIn(t, T.verifier - 0.05 + g * 0.08, 0.45);
  const loops = (g: number) => popIn(t, T.three - 0.05 + g * 0.08, 0.45);
  const onePassed = ONE.filter((r) => r.passed && t >= r.end).length;
  const twoPassed = TWO.filter((r) => r.passed && t >= r.end).length;
  const oneSmall = win(t, T.now + 0.05, 0.8);
  const twoBig = win(t, T.three + 0.6, 0.4);

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ───── header ───── */}
      <Txt x={640} y={64} size={26} weight={600} color={MUTED} opacity={win(t, T.mle, 0.5) * (1 - win(t, T.toy - 0.6, 0.5)) + win(t, BACK + 0.4, 0.5) * 0}>
        machine-learning engineering harness
      </Txt>
      <Txt x={1222} y={64} size={22} anchor="end" italic weight={500} color={MUTED} opacity={tagOn}>
        an example: made-up scores
      </Txt>

      {/* ───── line 0: the horizon, and the one answer it does not write ───── */}
      {tape > 0.002 && (
        <g>
          <path d={TAPE} fill="none" stroke={ORANGE} strokeWidth={20} strokeLinecap="round" opacity={0.12} pathLength={1000} strokeDasharray={`${tape * 1000} 1000`} />
          <path d={TAPE} fill="none" stroke={ORANGE} strokeWidth={13} strokeLinecap="round" pathLength={1000} strokeDasharray={`${tape * 1000} 1000`} />
          <path d={TAPE} fill="none" stroke="#ffd8ab" strokeWidth={3} strokeLinecap="round" opacity={0.55} pathLength={1000} strokeDasharray={`${tape * 1000} 1000`} />
          <circle cx={tapeHead.x} cy={tapeHead.y} r={7} fill="#fff4e6" opacity={tape < 0.995 && tape > 0.01 ? 1 : 0} />
        </g>
      )}
      {answer > 0 && (
        <g opacity={answer}>
          <rect x={560} y={372} width={160} height={110} rx={14} fill="#1b2230" stroke="#9aa6ba" strokeWidth={2} />
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1={584} x2={584 + (i === 3 ? 70 : 112)} y1={400 + i * 20} y2={400 + i * 20} stroke="#9aa6ba" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
          ))}
          <Txt x={640} y={356} size={26}>
            one answer
          </Txt>
          <Cross x={640} y={427} s={90 * Math.min(1.1, answerCross)} w={9} opacity={answerCross > 0 ? 1 : 0} />
        </g>
      )}

      {/* ───── the tree ───── */}
      {treeOn > 0.01 && (
        <g opacity={clamp01(treeOn)}>
          {treeGlow > 0 && <Glow uid={UID} x={560} y={300} r={420} color={ORANGE} opacity={treeGlow * 0.5} />}
          {/* trunk from the agent to each root */}
          {['A', 'R2'].map((id) => {
            const n = nodeState(id);
            if (n.o <= 0) return null;
            const u = clamp01((t - NODES[id].sprout) / 0.6);
            return <path key={id} d={edgePath({ x: AGENT.x + 30 - S / 2, y: AGENT.y }, { x: n.x, y: n.y }, smooth(u))} fill="none" stroke={ORANGE} strokeWidth={7} strokeLinecap="round" opacity={0.9} />;
          })}
          {/* edges */}
          {ORDER.filter((id) => NODES[id].parent).map((id) => {
            const n = nodeState(id);
            const p = nodeState(NODES[id].parent as string);
            const u = clamp01((t - NODES[id].sprout + 0.1) / 0.55);
            if (u <= 0) return null;
            return (
              <g key={id}>
                <path d={edgePath(p, n, smooth(u))} fill="none" stroke={ORANGE} strokeWidth={6} strokeLinecap="round" opacity={0.85} />
                <path d={edgePath(p, n, smooth(u))} fill="none" stroke="#ffd8a8" strokeWidth={1.5} strokeLinecap="round" opacity={0.6} />
              </g>
            );
          })}
          {/* nodes */}
          {ORDER.map((id) => {
            const n = nodeState(id);
            if (n.o <= 0) return null;
            const nd = NODES[id];
            const justRan = nd.run !== undefined ? bump(t, nd.run + 0.35, 0.8) : 0;
            const flick = id === 'H' && t > NODES.H.run! && t < T.invalidate ? 0.6 + 0.4 * Math.abs(Math.sin((t - NODES.H.run!) * 9)) : 1;
            const glow = Math.max(justRan, id === 'F' ? commit * 0.7 : 0, id === 'H' && t < T.invalidate ? (1 - flick) * 1.5 : 0);
            return (
              <g key={id} transform={`translate(${n.x},${n.y}) scale(${Math.min(n.o, 1.15)}) translate(${-n.x},${-n.y})`}>
                <TreeNode uid={UID} x={n.x} y={n.y} s={S} kind={n.kind} score={nd.score} glow={glow} opacity={flick} />
              </g>
            );
          })}
          {/* the committed node */}
          {commit > 0 && (() => {
            const f = nodeState('F');
            return <rect x={f.x - S / 2 - 7} y={f.y - S / 2 - 7} width={S + 14} height={S + 14} rx={18} fill="none" stroke={GOLD} strokeWidth={4} opacity={commit} />;
          })()}
          {/* line 0's label */}
          <Txt x={232} y={368} size={24} anchor="start" opacity={life(t, T.everyNode - 0.05, voice.end(0) + 1.5, 0.4, 0.5)}>
            node = one version of the code
          </Txt>
          {/* line 1: the three tools */}
          <Txt x={300} y={397} size={21} font={mono} color={ORANGE_LIT} weight={700} opacity={toolLabels}>
            write_full_code
          </Txt>
          <Txt x={470} y={397} size={21} font={mono} color={ORANGE_LIT} weight={700} opacity={patchLabel}>
            patch_code
          </Txt>
          {panel > 0 && (
            <g opacity={panel}>
              <path d={`M${502},${440} L${530},${440}`} stroke="#9aa6ba" strokeWidth={2} />
              <rect x={530} y={398} width={240} height={110} rx={12} fill="#141a26" stroke="#9aa6ba" strokeWidth={2} />
              <Txt x={546} y={424} size={21} font={mono} color={ORANGE_LIT} weight={700} anchor="start">
                execute_code
              </Txt>
              <Txt x={546} y={452} size={20} font={mono} anchor="start" weight={500} opacity={win(t, T.output - 0.05, 0.3)}>
                output ✓
              </Txt>
              <Txt x={546} y={476} size={20} font={mono} anchor="start" weight={500} opacity={win(t, T.exceptions - 0.05, 0.3)}>
                exceptions: none
              </Txt>
              <Txt x={546} y={500} size={20} font={mono} anchor="start" weight={700} color={WIN} opacity={win(t, T.validation - 0.05, 0.3)}>
                val score 0.58
              </Txt>
            </g>
          )}
          {/* line 2 */}
          {deadLabel > 0 && (
            <Txt x={512} y={158} size={24} anchor="start" color={LOSS} opacity={deadLabel}>
              exception: dead end
            </Txt>
          )}
          {backArrow > 0 && (() => {
            const d = nodeState('D');
            const c = nodeState('C');
            return (
              <g opacity={backArrow}>
                <path d={`M${d.x + 6},${d.y + S / 2 + 6} C${d.x - 20},${d.y + 70} ${c.x + 10},${c.y + 80} ${c.x + 8},${c.y + S / 2 + 8}`} fill="none" stroke={TEXT} strokeWidth={3} strokeDasharray="7 6" strokeDashoffset={-t * 30} />
                <path d={`M${c.x + 8},${c.y + S / 2 + 4} l-8,12 l15,1 Z`} fill={TEXT} />
              </g>
            );
          })()}
          {commitLabel > 0 && (
            <g opacity={commitLabel}>
              <Txt x={640} y={294} size={21} font={mono} color={GOLD} weight={700}>
                update_answer
              </Txt>
            </g>
          )}
          {/* the agent's choice runs along the tree to the node it commits */}
          {(() => {
            const u = clamp01((t - T.theBest) / 0.75);
            if (u <= 0 || u >= 1) return null;
            const a = nodeState('A');
            const c = nodeState('C');
            const f = nodeState('F');
            const legs: [{ x: number; y: number }, { x: number; y: number }][] = [
              [{ x: AGENT.x + 30 - S / 2, y: AGENT.y }, a],
              [a, c],
              [c, f],
            ];
            const k = Math.min(2, Math.floor(u * 3));
            const p = edgePoint(legs[k][0], legs[k][1], u * 3 - k);
            return (
              <g>
                <Glow uid={UID} x={p.x} y={p.y} r={30} color={GOLD} />
                <circle cx={p.x} cy={p.y} r={8} fill={GOLD} />
              </g>
            );
          })()}
          {/* line 7: the node whose score lies */}
          {t > NODES.H.run! && (
            <Txt x={960} y={110} size={24} color={t >= T.invalidate ? TEXT : LOSS} opacity={win(t, NODES.H.run!, 0.3)}>
              {t >= T.invalidate ? 'invalidated' : t >= T.leakage - 0.05 ? 'leakage? overfitting?' : 'score too good'}
            </Txt>
          )}
        </g>
      )}

      {/* ───── the digest card ───── */}
      {digest > 0 && (
        <g opacity={digest}>
          <rect x={DIGEST.x} y={DIGEST.y} width={DIGEST.w} height={DIGEST.h} rx={12} fill="#161c28" stroke="#8796ad" strokeWidth={2} />
          <Txt x={DIGEST.x + 16} y={DIGEST.y + 30} size={22} anchor="start" weight={700} color={TEXT}>
            digest
          </Txt>
          {[0, 1].map((i) => (
            <line key={i} x1={DIGEST.x + 16} x2={DIGEST.x + 16 + (DIGEST.w - 40) * (1 - clamp01(digestWipe * 2 - i * 0.6))} y1={DIGEST.y + 52 + i * 16} y2={DIGEST.y + 52 + i * 16} stroke="#8796ad" strokeWidth={5} strokeLinecap="round" />
          ))}
        </g>
      )}

      {/* ───── the notes file ───── */}
      {notesOn > 0.01 && (
        <g opacity={clamp01(notesOn)}>
          <Glow uid={UID} x={NOTES.x + NOTES.w / 2} y={NOTES.y + NOTES.h / 2} r={190} color={ORANGE} opacity={(notesLit - 1) * 1.2} />
          <rect x={NOTES.x} y={NOTES.y} width={NOTES.w} height={NOTES.h} rx={12} fill="#1d1812" stroke={ORANGE} strokeWidth={2.5} />
          <rect x={NOTES.x} y={NOTES.y} width={14} height={NOTES.h} rx={6} fill={ORANGE} />
          <Txt x={NOTES.x + 30} y={NOTES.y + 38} size={28} anchor="start" weight={700} color={ORANGE_LIT}>
            notes file
          </Txt>
          {NOTE_LINES.map((line, i) => {
            const u = noteLine(i);
            if (u <= 0) return null;
            return (
              <g key={i}>
                <Txt x={NOTES.x + 30} y={NOTES.y + 84 + i * 40} size={20} anchor="start" weight={500} opacity={u * noteText}>
                  {line}
                </Txt>
                <line x1={NOTES.x + 30} x2={NOTES.x + 30 + 150 * u} y1={NOTES.y + 92 + i * 40} y2={NOTES.y + 92 + i * 40} stroke={ORANGE} strokeWidth={1.5} opacity={0.4} />
                {noteText < 1 && <line x1={NOTES.x + 30} x2={NOTES.x + 30 + 150} y1={NOTES.y + 78 + i * 40} y2={NOTES.y + 78 + i * 40} stroke="#c9b69c" strokeWidth={5} strokeLinecap="round" opacity={(1 - noteText) * 0.7} />}
              </g>
            );
          })}
          <Txt x={NOTES.x + NOTES.w / 2} y={NOTES.y + NOTES.h - 26} size={20} weight={500} italic color={MUTED} opacity={survives}>
            survives compaction
          </Txt>
        </g>
      )}
      {readArrow > 0 && <Arrow x1={NOTES.x - 6} y1={NOTES.y + 130} x2={NODES.H.x + S / 2 + 10} y2={NODES.H.y + 14} u={win(t, T.reads, 0.6)} color={ORANGE_LIT} w={3} opacity={readArrow} dash="3 7" />}

      {/* ───── lines 4–5: five gates, two hundred runs ───── */}
      {gatesOn > 0.01 && (
        <g opacity={gatesOn}>
          {GATES.map((gx, g) => {
            const u = win(t, FOLD + 0.2 + g * 0.1, 0.7);
            const h = (BAND.bottom - BAND.top + 30) * u;
            return (
              <g key={g}>
                <rect x={gx - 7} y={295 - h / 2} width={14} height={h} rx={7} fill={ORANGE} opacity={0.18} />
                <rect x={gx - 3} y={295 - h / 2} width={6} height={h} rx={3} fill="#ffd9ad" opacity={0.9} />
                <Shield x={gx} y={BAND.top - 24} u={shields(g)} />
                {loops(g) > 0 &&
                  [0, 1, 2].map((k) => (
                    <path key={k} d={`M${gx - 22 + k * 15},${BAND.bottom + 26} a6,6 0 1 1 6,6`} fill="none" stroke={WIN} strokeWidth={2.5} opacity={clamp01(loops(g))} transform={`rotate(${t * 120},${gx - 22 + k * 15},${BAND.bottom + 32})`} />
                  ))}
              </g>
            );
          })}
          {/* the 200 runs */}
          {startDots > 0 &&
            Array.from({ length: RUNS }, (_, i) => {
              const y = runY(i);
              const oneX = headX(ONE[i], t);
              const r1 = ONE[i];
              const r2 = TWO[i];
              const out: ReactElement[] = [];
              if (oneOn > 0.01) {
                const failed = !r1.passed && t >= r1.end;
                const col = failed ? LOSS : ORANGE;
                if (oneX > START_X + 1) out.push(<line key={`a${i}`} x1={START_X} x2={oneX} y1={y} y2={y} stroke={col} strokeWidth={1.1} opacity={oneOn * (failed ? 0.55 : 0.85)} />);
                if (failed) out.push(<circle key={`b${i}`} cx={oneX} cy={y + Math.min(14, (t - r1.end) * 30)} r={2.2} fill={LOSS} opacity={oneOn * 0.9} />);
              }
              if (twoOn > 0) {
                const x2 = headX(r2, t);
                const failed = !r2.passed && t >= r2.end;
                if (x2 > START_X + 1) out.push(<line key={`c${i}`} x1={START_X} x2={x2} y1={y} y2={y} stroke={failed ? LOSS : ORANGE} strokeWidth={1.1} opacity={failed ? 0.55 : 0.85} />);
                if (failed) out.push(<circle key={`d${i}`} cx={x2} cy={y + Math.min(14, (t - r2.end) * 30)} r={2.2} fill={LOSS} />);
              }
              // the start of each run, sent out by the agent
              const sx = lerp(ax, START_X, startDots);
              const sy = lerp(AGENT.y, y, startDots);
              out.push(<circle key={`s${i}`} cx={sx} cy={sy} r={1.8} fill={ORANGE_LIT} opacity={0.9} />);
              return out;
            })}
        </g>
      )}
      {/* the toy's labels */}
      <Txt x={60} y={64} size={22} anchor="start" italic weight={500} color={MUTED} opacity={toyTag}>
        {t < T.verifier ? "our toy, not the paper's" : 'our toy: independent tries, exact verifier'}
      </Txt>
      {topLabel > 0 && (
        <text x={640} y={94} textAnchor="middle" fontSize={26} fontFamily={ui} fontWeight={700} fill={TEXT} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke" opacity={topLabel}>
          5 steps
          {show80 && (
            <tspan fill={pulse80 > 0 ? ORANGE_LIT : TEXT} dx={0}>
              {' · 80% per step'}
            </tspan>
          )}
          {show200 && <tspan>{' · 200 runs'}</tspan>}
        </text>
      )}
      {pulse80 > 0 && <rect x={640 - 30} y={68} width={190} height={36} rx={18} fill="none" stroke={ORANGE_LIT} strokeWidth={2.5} opacity={pulse80} />}
      {/* one shot */}
      {t > T.oneShot - 0.1 && t < T.price + 0.6 && (
        <g opacity={1 - win(t, T.price - 0.1, 0.5)}>
          <Txt x={1122} y={lerp(180, 150, oneSmall)} size={lerp(28, 24, oneSmall)} weight={600} color={MUTED} opacity={win(t, T.oneShot - 0.05, 0.4)}>
            one shot
          </Txt>
          <text
            x={1122}
            y={lerp(300, 200, oneSmall)}
            textAnchor="middle"
            fontSize={28}
            fontFamily={ui}
            fontWeight={800}
            fill={ORANGE_LIT}
            stroke="rgba(6,8,12,0.9)"
            strokeWidth={5}
            paintOrder="stroke"
            opacity={onePassed > 0 ? 1 : 0}
          >
            <tspan fontSize={lerp(110, 54, oneSmall)}>{onePassed}</tspan>
          </text>
          <Txt x={1122} y={lerp(356, 230, oneSmall)} size={lerp(28, 22, oneSmall)} weight={600} opacity={onePassed > 0 ? 1 : 0}>
            of 200 pass
          </Txt>
          <Txt x={1122} y={lerp(394, 258, oneSmall)} size={22} weight={500} italic color={MUTED} opacity={win(t, T.third + 0.4, 0.5)}>
            0.8⁵ ≈ 0.33, our sum
          </Txt>
        </g>
      )}
      {/* with a verifier and three tries */}
      {twoBig > 0 && t < T.price + 0.6 && (
        <g opacity={1 - win(t, T.price - 0.1, 0.5)}>
          <Txt x={1122} y={318} size={24} weight={600} color={MUTED} opacity={twoBig}>
            verifier + 3 tries
          </Txt>
          <Txt x={1122} y={396} size={86} weight={800} color={WIN} opacity={win(t, T.ninety - 0.05, 0.4)}>
            96%
          </Txt>
          <text x={1122} y={432} textAnchor="middle" fontSize={24} fontFamily={ui} fontWeight={600} fill={TEXT} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke" opacity={twoBig}>
            <tspan fontWeight={800} fill={WIN}>
              {twoPassed}
            </tspan>
            {' of 200 pass'}
          </text>
          <Txt x={1122} y={466} size={22} weight={500} italic color={MUTED} opacity={win(t, T.ninety + 0.6, 0.5)}>
            0.992⁵ ≈ 0.96, our sum
          </Txt>
        </g>
      )}
      {oneOn > 0.01 && t > T.oneShot + 0.5 && t < T.price + 0.6 && null}

      {/* ───── line 6: the price is length ───── */}
      {lenOn > 0.01 && (
        <g opacity={lenOn}>
          {(() => {
            const stretch = win(t, T.price - 0.05, 1.2) * (1 - win(t, T.k45 - 0.1, 0.8));
            return stretch > 0.01 ? <Ribbon uid={UID} x0={LEN_X0} x1={lerp(LEN_X0, 1180, stretch)} y={300} h={18} flow={flow * 2} lit={1} /> : null;
          })()}
          {LEN.map((row, i) => {
            const u = win(t, row.at - 0.05, 0.9);
            if (u <= 0) return null;
            const w = row.k * PER_K * u;
            return (
              <g key={i}>
                <Ribbon uid={UID} x0={LEN_X0} x1={LEN_X0 + Math.max(w, 6)} y={row.y} h={26} flow={flow * 2 + i * 0.3} lit={i === 0 ? 1 : 0.8} notch={10 * PER_K} />
                <Txt x={LEN_X0} y={row.y - 24} size={26} anchor="start" weight={600} opacity={clamp01(u * 2)}>
                  {row.name}
                </Txt>
                <Txt x={LEN_X0 + w + 16} y={row.y + 14} size={i === 0 ? 48 : 40} anchor="start" weight={800} color={i === 0 ? ORANGE_LIT : TEXT} opacity={clamp01(u * 2)}>
                  {`${row.k}K`}
                </Txt>
              </g>
            );
          })}
          <Txt x={1220} y={64} size={22} anchor="end" italic weight={500} color={MUTED} opacity={win(t, T.k45, 0.5)}>
            average tokens per run
          </Txt>
        </g>
      )}

      {/* ───── line 7: the ranking the invalidated node leaves ───── */}
      {t > BACK + 0.5 && (() => {
        const on = win(t, NODES.H.run! + 0.2, 0.5);
        const drop = win(t, T.invalidate + 0.3, 0.8);
        const vals = ['0.97', '0.74', '0.68', '0.63', '0.61'];
        return (
          <g opacity={on}>
            <Txt x={NOTES.x + 14} y={392} size={22} anchor="start" weight={600} color={MUTED}>
              ranking
            </Txt>
            {vals.map((v, i) => {
              const o = i === 0 ? 1 - drop : i === 4 ? drop : 1;
              const y = 424 + (i - (i > 0 ? drop : 0)) * 28;
              if (o <= 0.01) return null;
              return (
                <g key={v}>
                  <Txt x={NOTES.x + 14} y={y + (i === 0 ? drop * 8 : 0)} size={24} anchor="start" weight={800} color={i === 0 ? LOSS : TEXT} opacity={o}>
                    {v}
                  </Txt>
                  {i === 0 && t > T.invalidate && <line x1={NOTES.x + 10} x2={NOTES.x + 10 + 56 * win(t, T.invalidate, 0.3)} y1={y - 8} y2={y - 8} stroke={TEXT} strokeWidth={3} opacity={o} />}
                </g>
              );
            })}
          </g>
        );
      })()}

      {/* ───── the agent ───── */}
      <AgentDisc uid={UID} x={ax} y={AGENT.y} r={ar} turn={turn} active={0.4} glow={agentGlow} />
      <Txt x={ax} y={AGENT.y + ar + 30} size={24} weight={800} color={ORANGE_LIT} opacity={win(t, 0.3, 0.5)}>
        35B
      </Txt>
    </g>
  );
}

export const vizScene = () => scene;

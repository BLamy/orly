// Agents, chapter 2: a real depth-first search tree for four queens, large across the stage, with the board beside it.
// Candidates are checked on the word, dead branches grey out with a red X, a marker climbs back on each retreat, and
// the winning path 1, 3, 0, 2 lights green.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Bubble,
  CLAIM,
  CLAIM_INK,
  CLAIM_LIT,
  CastDefs,
  DIM,
  DeadNode,
  Dust,
  EVID,
  EVID_LIT,
  FAIL,
  FAIL_LIT,
  GREY,
  Glow,
  PAPER,
  SOFT,
  THOUGHT,
  TEXT,
  Txt,
  WIN,
  WindowBar,
  Wrench,
  blip,
  clamp01,
  lerp,
  mix,
  span,
  track,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-agents-2';
const D = voice.duration;

// ── the search, run for real ───────────────────────────────────────────────
const N = 4;
interface Raw {
  path: number[];
  col: number;
  ok: boolean;
}
const RAW: Raw[] = [];
/** index into RAW of the placed node each retreat abandons, in order */
const RETREATS: number[] = [];
let SOLUTION: number[] = [];
{
  const col: number[] = [];
  const idx: number[] = [];
  const fits = (r: number, c: number) => {
    for (let i = 0; i < r; i++) if (col[i] === c || Math.abs(col[i] - c) === r - i) return false;
    return true;
  };
  let done = false;
  const dfs = (r: number) => {
    if (r === N) {
      SOLUTION = col.slice();
      done = true;
      return;
    }
    for (let c = 0; c < N && !done; c++) {
      const ok = fits(r, c);
      RAW.push({ path: col.slice(), col: c, ok });
      if (ok) {
        col.push(c);
        idx.push(RAW.length - 1);
        dfs(r + 1);
        if (done) return;
        col.pop();
        RETREATS.push(idx.pop() as number);
      }
    }
  };
  dfs(0);
}
// RAW.length = 26 placements checked, RETREATS.length = 4, SOLUTION = [1, 3, 0, 2]
const CHECKED = RAW.length;
const BACKTRACKS = RETREATS.length;

// ── the words ──────────────────────────────────────────────────────────────
const tShrink = 0.9;
const tGoal = voice.on(0, 'real goals');
const tDecompose = voice.on(0, 'decompose');
const tEarly = voice.on(0, 'an early choice');
const tDoom = voice.on(0, 'doom');
const tBoard = voice.on(1, 'four by four');
const tOnePerRow = voice.on(1, 'one per row');
const tNone = voice.on(1, 'none attacking');
const tNarrows = voice.on(1, 'narrows');
const tTree = voice.on(2, 'a plan is a tree');
const tLevel = voice.on(2, 'each level');
const tBranch = voice.on(2, 'each branch');
const tColZero = voice.on(2, 'column zero');
const tRowTwo = voice.on(2, 'checking row two');
const tRowThree = voice.on(3, 'row three');
const tAttacked = voice.on(3, 'every candidate');
const tDead = voice.on(3, 'the branch is dead');
const tRetreats = voice.on(3, 'retreats');
const tUnplace = voice.on(3, 'un-places');
const tSibling = voice.on(3, 'sibling');
const tBacktracking = voice.on(4, 'backtracking');
const tCommitted = voice.on(4, 'committed step');
const tHypothesis = voice.on(4, 'hypothesis');
const tContract = voice.on(4, 'contract');
const tDeadEnds = voice.on(5, 'dead ends');
const tMoreRetreats = voice.on(5, 'three#2');
const tWorks = voice.on(5, 'branch');
const tGreen = [voice.on(5, 'one'), voice.on(5, 'three#3'), voice.on(5, 'zero'), voice.on(5, 'two')];
const tBill = voice.at(6);
const tTwentySix = voice.on(6, 'twenty six');
const tFourBack = voice.on(6, 'four backtracks');
const t256 = voice.on(6, 'two hundred fifty six');
const tCorner = voice.on(6, 'tiny corner');
const tSwap = voice.at(7);
const tSubtasks = voice.on(7, 'goal decomposes');
const tToolCall = voice.on(7, 'each tool call');
const tFailedObs = voice.on(7, 'failed observation');
const tKill = voice.on(7, 'kill the branch');
const tArgued = voice.on(7, 'not be argued');
const tForward = voice.at(8);
const tOnlyForward = voice.on(8, 'repeating earlier');
const tPile = voice.on(8, 'new steps pile');
const tForgive = voice.on(8, 'queens would never');
const tEnd = voice.at(9);
const tWords9 = [voice.on(9, 'decompose'), voice.on(9, 'try'), voice.on(9, 'observe'), voice.on(9, 'retreat')];
const tWindow = voice.on(9, 'context window');

// ── when each check happens ────────────────────────────────────────────────
const CHECK_AT: number[] = [
  tColZero, // [0] ok
  tRowTwo + 0.2, // [0,0] same column
  tRowTwo + 0.75, // [0,1] diagonal
  tRowTwo + 1.3, // [0,2] ok
  tAttacked, tAttacked + 0.25, tAttacked + 0.5, tAttacked + 0.75, // row three: all attacked
  tSibling, // [0,3] ok
  voice.end(4) + 0.25, voice.end(4) + 0.55, // [0,3,0] x, [0,3,1] ok
  tDeadEnds - 0.6, tDeadEnds - 0.4, tDeadEnds - 0.2, tDeadEnds, // row four: all attacked
  tMoreRetreats + 0.25, tMoreRetreats + 0.5, // [0,3,2] x, [0,3,3] x
  tWorks, tWorks + 0.25, tWorks + 0.5, tWorks + 0.75, tWorks + 1.0, // [1], [1,0..3]
  tWorks + 1.25, // [1,3,0]
  tWorks + 1.45, tWorks + 1.6, tWorks + 1.75, // [1,3,0,0..2]
];
const RETREAT_AT = [tRetreats, tMoreRetreats, tMoreRetreats + 0.75, tMoreRetreats + 1.05];
const LIFT_AT = [tUnplace, tMoreRetreats, tMoreRetreats + 0.75, tMoreRetreats + 1.05];

// ── layout: a tidy tree over the explored nodes ────────────────────────────
const LEVEL_Y = [100, 190, 285, 380, 475];
const SLOT_X0 = 182;
const SLOT_W = 42;
const NODE_R = 16;
interface TNode {
  path: number[];
  col: number;
  depth: number;
  ok: boolean;
  x: number;
  y: number;
  parent: number; // -1 = root
  check: number;
  show: number;
  place: number;
  lift: number;
  dead: number;
  green: number;
  untried?: boolean;
}
const key = (p: number[]) => p.join(',');
const NODES: TNode[] = RAW.map((r, i) => ({
  path: r.path,
  col: r.col,
  depth: r.path.length + 1,
  ok: r.ok,
  x: 0,
  y: LEVEL_Y[r.path.length + 1],
  parent: -1,
  check: CHECK_AT[i],
  show: 0,
  place: CHECK_AT[i],
  lift: Infinity,
  dead: Infinity,
  green: Infinity,
}));
// the two first-row candidates the search never needed
NODES.push(
  { path: [], col: 2, depth: 1, ok: false, x: 0, y: LEVEL_Y[1], parent: -1, check: Infinity, show: 0, place: Infinity, lift: Infinity, dead: Infinity, green: Infinity, untried: true },
  { path: [], col: 3, depth: 1, ok: false, x: 0, y: LEVEL_Y[1], parent: -1, check: Infinity, show: 0, place: Infinity, lift: Infinity, dead: Infinity, green: Infinity, untried: true },
);
const byKey = new Map<string, number>();
NODES.forEach((n, i) => byKey.set(key([...n.path, n.col]), i));
NODES.forEach((n) => {
  n.parent = n.path.length ? (byKey.get(key(n.path)) ?? -1) : -1;
});
const kids = (i: number) => NODES.map((n, j) => (n.parent === i ? j : -1)).filter((j) => j >= 0);
{
  // leaves take slots left to right in search order; a parent sits over the middle of its children
  let slot = 0;
  const place = (i: number): number => {
    const ks = kids(i).filter((j) => !NODES[j].untried);
    if (ks.length === 0) {
      NODES[i].x = SLOT_X0 + slot * SLOT_W;
      slot++;
      return NODES[i].x;
    }
    const xs = ks.map(place);
    NODES[i].x = (xs[0] + xs[xs.length - 1]) / 2;
    return NODES[i].x;
  };
  NODES.forEach((n, i) => {
    if (n.depth === 1 && !n.untried) place(i);
  });
  const lastFirst = NODES.filter((n) => n.depth === 1 && !n.untried).map((n) => n.x);
  const right = Math.max(...lastFirst);
  NODES.filter((n) => n.untried).forEach((n, k) => {
    n.x = right + 56 * (k + 1);
  });
}
const ROOT = { x: (Math.min(...NODES.filter((n) => n.depth === 1).map((n) => n.x)) + Math.max(...NODES.filter((n) => n.depth === 1).map((n) => n.x))) / 2, y: LEVEL_Y[0] };
// candidates appear a moment before the first of their row is checked
NODES.forEach((n, i) => {
  const sibs = NODES.filter((m) => m.parent === n.parent && m.depth === n.depth && !m.untried);
  const first = Math.min(...sibs.map((m) => m.check));
  n.show = n.depth === 1 ? tTree : first - 0.3;
  if (n.depth === 2 && n.path[0] === 0) n.show = tRowTwo - 0.1;
  if (n.depth === 3 && key(n.path) === '0,2') n.show = tRowThree;
  if (i === 0) n.place = tOnePerRow;
});
RETREATS.forEach((ni, k) => {
  NODES[ni].lift = LIFT_AT[k];
  NODES[ni].dead = k === 0 ? tDead : RETREAT_AT[k];
});
{
  let p: number[] = [];
  SOLUTION.forEach((c, k) => {
    p = [...p, c];
    const i = byKey.get(key(p));
    if (i !== undefined) NODES[i].green = tGreen[k];
  });
}
// a candidate's mark on the board stays until the search moves on from that row
const EVENTS = [...NODES.filter((n) => !n.untried).map((n) => n.check), ...RETREAT_AT].sort((a, b) => a - b);
const MARK_END = NODES.map((n) => {
  if (n.untried) return 0;
  for (const e of EVENTS) {
    if (e <= n.check + 1e-6) continue;
    const sib = NODES.find((m) => Math.abs(m.check - e) < 1e-6 && m.parent === n.parent && m.depth === n.depth);
    if (!sib) return e;
  }
  return tGreen[3] + 0.8;
});
// who attacks each failed candidate (the first queen on the board that sees it)
const ATTACKER = NODES.map((n) => {
  if (n.ok || n.untried) return -1;
  const r = n.depth - 1;
  for (let i = 0; i < r; i++) if (n.path[i] === n.col || Math.abs(n.path[i] - n.col) === r - i) return i;
  return -1;
});

// the marker: where the search is looking
const MARKER_KEYS: [number, number, number][] = [];
NODES.forEach((n) => {
  if (!n.untried) MARKER_KEYS.push([n.check - 0.12, n.x, n.y]);
});
RETREATS.forEach((ni, k) => {
  const par = NODES[ni].parent;
  const to = par < 0 ? ROOT : NODES[par];
  MARKER_KEYS.push([RETREAT_AT[k], to.x, to.y]);
});
MARKER_KEYS.sort((a, b) => a[0] - b[0]);
const firstRetreat = NODES[RETREATS[0]];
const firstRetreatTo = NODES[firstRetreat.parent];

// ── the board ──────────────────────────────────────────────────────────────
const BX = 968;
const BY = 118;
const CELL = 58;
const BCX = BX + 2 * CELL;
const cellC = (r: number, c: number): [number, number] => [BX + c * CELL + CELL / 2, BY + r * CELL + CELL / 2];
const attacks = (qs: [number, number][], r: number, c: number) => qs.some(([qr, qc]) => qr < r && (qc === c || Math.abs(qc - c) === r - qr));
const READ_Y = [400, 438, 476];

function Queen({ x, y, s = 1, color = PAPER, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M -14 10 L -16 -8 L -7 0 L 0 -14 L 7 0 L 16 -8 L 14 10 Z" fill="#000" opacity={0.35} transform="translate(2 3)" />
      <path d="M -14 10 L -16 -8 L -7 0 L 0 -14 L 7 0 L 16 -8 L 14 10 Z" fill={color} stroke="#7a6a4f" strokeWidth={1.2} strokeLinejoin="round" />
      <rect x={-15} y={10} width={30} height={5} rx={2} fill={color} stroke="#7a6a4f" strokeWidth={1} />
      {[-16, 0, 16].map((dx, i) => (
        <circle key={i} cx={dx} cy={[-8, -14, -8][i]} r={2.6} fill={color} />
      ))}
    </g>
  );
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── line 0: the answer becomes the root
  const shrink = win(T, tShrink, 1.3, ease.move);
  const rootO = clamp01(shrink * 2);
  const goalO = win(T, tGoal, 0.5);
  const bandsP = win(T, tDecompose, 1.0, ease.move);
  const stepsO = span(T, tDecompose + 0.3, voice.end(1) - 8, 0.5, 0.5);
  const earlyO = span(T, tEarly, tTree, 0.4, 0.5);
  const earlyLabelO = span(T, tEarly + 0.2, voice.at(1) + 2, 0.4, 0.5);
  const doomP = win(T, tDoom, 1.0, ease.draw);
  const doomO = 1 - win(T, tTree, 0.6);

  // ── composition: everything slides left at the very end, for the window
  const slide = win(T, tWindow, 1.2, ease.move) * 100;

  // ── board, dots and sketch
  const boardIn = win(T, tBoard, 1.0, ease.move);
  const toDots = win(T, t256, 1.0, ease.move) * (1 - win(T, tSwap, 1.0, ease.move));
  const toSketch = win(T, tForward, 0.6, ease.move) * (1 - win(T, tForgive, 0.6, ease.move));
  const boardO = boardIn * (1 - toDots) * (1 - toSketch);
  const shade = lerp(0.16, 0.3, win(T, tNarrows, 0.6));
  const twoQueens = span(T, tForgive, tEnd, 0.4, 0.4);

  // queens on the board now (row, col)
  const queens: [number, number][] = [];
  const queenO: number[] = [];
  NODES.forEach((n) => {
    if (!n.ok || n.untried) return;
    if (T >= n.place && T < n.lift + 0.5) {
      queens.push([n.depth - 1, n.col]);
      queenO.push(Math.min(win(T, n.place, 0.35, ease.pop), 1 - win(T, n.lift, 0.5)));
    }
  });
  const live = queens.filter((_, i) => queenO[i] > 0.5);

  // ── counters and readouts
  const retreatsDone = RETREAT_AT.filter((t) => T >= t).length;
  const retreatO = span(T, tRetreats, tSwap + 1.0, 0.4, 0.5);
  const backO = win(T, tFourBack, 0.5);
  const countP = win(T, tTwentySix - 1.2, 1.4, ease.linear);
  const count = Math.round(countP * CHECKED);
  const countO = span(T, tTwentySix - 1.2, tSwap + 0.4, 0.3, 0.5);
  const grid256 = toDots;
  const cornerO = span(T, tCorner, tSwap, 0.5, 0.5);
  const label256 = span(T, t256, tSwap, 0.5, 0.5);
  const flashOrder = (i: number) => blip(T, tTwentySix - 1.2 + (i / CHECKED) * 1.4, 0.5);

  // ── line 4
  const btLabel = span(T, tBacktracking, tHypothesis, 0.5, 0.5);
  const retreatArrow = span(T, tRetreats, tHypothesis, 0.3, 0.5);
  const committedDash = win(T, tCommitted, 0.3);
  const allDashed = span(T, tHypothesis, tContract + 0.2, 0.2, 0.3);
  const hypO = span(T, tHypothesis, tDeadEnds - 0.4, 0.4, 0.4);
  const contractO = span(T, tContract, tDeadEnds - 0.4, 0.3, 0.4);
  const contractStrike = win(T, tContract + 0.3, 0.4, ease.draw);

  // ── line 7
  const subtaskO = (k: number) => span(T, tSubtasks + 0.3 * k, tForward, 0.4, 0.5);
  const toolO = span(T, tToolCall, tForward, 0.4, 0.5);
  const failO = span(T, tFailedObs, tForward, 0.4, 0.5);
  const toolRipple = (i: number) => blip(T, tToolCall + (i / CHECKED) * 1.4, 0.6);
  const cut = span(T, tKill, tForward + 0.5, 0.3, 0.5);
  const argueP = clamp01((T - tArgued) / 1.6);
  const argueO = T < tArgued ? 0 : Math.min(1, argueP * 5) * (1 - clamp01((argueP - 0.7) / 0.3));

  // ── line 8: the forward-only agent
  const sketchO = toSketch;
  const fwdArrow = win(T, tOnlyForward, 1.0, ease.draw);
  const pileP = win(T, tPile, 1.8, ease.linear);
  const failLabelO = win(T, tForward + 0.4, 0.5);

  // ── line 9
  const word9 = tWords9.map((t) => win(T, t, 0.4));
  const levelFlash = (k: number) => blip(T, tWords9[0] + k * 0.18, 0.7);
  const tryFlash = (i: number) => blip(T, tWords9[1] + (i / CHECKED) * 0.6, 0.45);
  const observeFlash = blip(T, tWords9[2], 0.9);
  const finalGlow = win(T, tWords9[3] + 0.4, 0.8);
  const barP = win(T, tWindow, 1.4, ease.move);

  // marker
  const mx = track(T, MARKER_KEYS.map(([t, x]) => [t, x] as [number, number]), ROOT.x, 0.3);
  const my = track(T, MARKER_KEYS.map(([t, , y]) => [t, y] as [number, number]), ROOT.y, 0.3);
  const markerO = span(T, tColZero - 0.3, tBill, 0.3, 0.6);

  const nodeDrawn = (n: TNode) => win(T, n.show, 0.45);

  return (
    <g>
      <CastDefs uid={UID} />
      <Dust T={T} />

      <g transform={`translate(${-slide} 0)`}>
        {/* the levels: one band per step */}
        {[1, 2, 3, 4].map((k) => {
          const u = clamp01(bandsP * 4 - (k - 1));
          if (u <= 0.01) return null;
          const fl = levelFlash(k - 1) + (k === 1 ? blip(T, tLevel, 1.2) : 0);
          return (
            <g key={k} opacity={u}>
              <rect x={150} y={LEVEL_Y[k] - 36} width={800} height={72} rx={14} fill="#ffffff" opacity={0.03 + 0.06 * fl} />
              <line x1={150} x2={950} y1={LEVEL_Y[k] - 36} y2={LEVEL_Y[k] - 36} stroke="#ffffff" opacity={0.06} />
              <Txt x={48} y={LEVEL_Y[k] + 8} size={22} weight={600} anchor="start" color={SOFT} opacity={subtaskO(k - 1)}>
                {`subtask ${k}`}
              </Txt>
            </g>
          );
        })}
        <Txt x={60} y={LEVEL_Y[2] + 52} size={30} weight={700} anchor="start" color={SOFT} opacity={stepsO}>
          steps
        </Txt>

        {/* line 0: the doomed thread */}
        {doomP > 0.01 && doomO > 0.01 && (
          <path
            d={`M ${NODES[0].x} ${LEVEL_Y[1] + 18} C ${NODES[0].x + 60} ${LEVEL_Y[2]}, ${NODES[0].x + 90} ${LEVEL_Y[3]}, ${NODES[0].x + 70} ${LEVEL_Y[4]}`}
            fill="none"
            stroke={FAIL_LIT}
            strokeWidth={3}
            strokeDasharray="1 1"
            pathLength={1}
            strokeDashoffset={1 - doomP}
            opacity={0.75 * doomO}
          />
        )}
        {doomP > 0.98 && doomO > 0.01 && <circle cx={NODES[0].x + 70} cy={LEVEL_Y[4]} r={10} fill="none" stroke={FAIL_LIT} strokeWidth={3} opacity={doomO * 0.8} />}

        {/* edges */}
        {NODES.map((n, i) => {
          const o = nodeDrawn(n);
          if (o <= 0.01) return null;
          const p = n.parent < 0 ? ROOT : NODES[n.parent];
          const checked = T >= n.check;
          const isDead = T >= n.dead || (checked && !n.ok);
          const green = win(T, n.green, 0.5);
          const col = green > 0.01 ? mix('#c8d2e0', EVID_LIT, green) : isDead ? GREY : checked ? '#c8d2e0' : '#56627a';
          return (
            <line
              key={`e${i}`}
              x1={p.x}
              y1={p.y + NODE_R}
              x2={n.x}
              y2={n.y - NODE_R}
              stroke={col}
              strokeWidth={green > 0.01 ? 3 + 2 * green : checked && !isDead ? 2.5 : 1.8}
              strokeDasharray={checked ? undefined : '4 5'}
              opacity={o * (isDead ? 0.6 : 0.9)}
            />
          );
        })}

        {/* line 7: cutting a dead branch, and the argument bouncing off */}
        {cut > 0.01 && (() => {
          const a = NODES[firstRetreat.parent];
          const b = firstRetreat;
          const mx2 = (a.x + b.x) / 2;
          const my2 = (a.y + b.y) / 2;
          return (
            <g opacity={cut}>
              <line x1={mx2 - 22} y1={my2 + 10} x2={mx2 + 22} y2={my2 - 10} stroke={FAIL_LIT} strokeWidth={5} strokeLinecap="round" />
            </g>
          );
        })()}

        {/* nodes */}
        {NODES.map((n, i) => {
          const o = nodeDrawn(n);
          if (o <= 0.01) return null;
          const checked = T >= n.check;
          const green = win(T, n.green, 0.5);
          const fl = Math.max(flashOrder(i), toolRipple(i) * 0.9, tryFlash(i));
          if (checked && (!n.ok || T >= n.dead)) {
            const abandoned = n.ok;
            const grey = abandoned ? win(T, n.dead, 0.6) : clamp01((T - n.check - 0.6) / 0.8) * 0.85;
            return (
              <g key={`n${i}`}>
                {fl > 0.01 && <circle cx={n.x} cy={n.y} r={NODE_R + 8} fill="none" stroke={toolRipple(i) > 0.05 ? CLAIM_LIT : '#ffffff'} strokeWidth={3} opacity={fl} />}
                {observeFlash > 0.01 && <Glow x={n.x} y={n.y} r={40} color={FAIL} opacity={observeFlash} />}
                <DeadNode x={n.x} y={n.y} r={NODE_R} grey={grey} opacity={o} />
                {abandoned && committedDash > 0.01 && (
                  <circle cx={n.x} cy={n.y} r={NODE_R + 5} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="4 4" opacity={committedDash * 0.8} />
                )}
              </g>
            );
          }
          const dashed = !checked || allDashed > 0.5;
          const fill = green > 0.01 ? mix('#efe6d2', '#bff0d4', green) : checked ? '#efe6d2' : '#121a2a';
          const stroke = green > 0.01 ? EVID_LIT : checked ? '#ffffff' : n.untried ? '#46506a' : DIM;
          return (
            <g key={`n${i}`} opacity={o * (n.untried ? 0.55 : 1)}>
              {green > 0.01 && <Glow x={n.x} y={n.y} r={44} color={EVID} opacity={green * (0.6 + 0.4 * finalGlow)} />}
              {fl > 0.01 && <circle cx={n.x} cy={n.y} r={NODE_R + 8} fill="none" stroke={toolRipple(i) > 0.05 ? CLAIM_LIT : '#ffffff'} strokeWidth={3} opacity={fl} />}
              <circle cx={n.x} cy={n.y} r={NODE_R} fill={fill} stroke={stroke} strokeWidth={2.5} strokeDasharray={dashed ? '4 4' : undefined} />
              <Txt x={n.x} y={n.y + 7} size={20} weight={800} color={checked ? '#2a2318' : n.untried ? '#5f6b80' : DIM}>
                {n.col}
              </Txt>
            </g>
          );
        })}

        {/* line 0: the early choice */}
        {earlyO > 0.01 && T < tTree + 0.6 && (
          <g opacity={earlyO}>
            <Glow x={NODES[0].x} y={NODES[0].y} r={50} color={CLAIM} />
            <circle cx={NODES[0].x} cy={NODES[0].y} r={NODE_R} fill={CLAIM} stroke={CLAIM_LIT} strokeWidth={3} />
          </g>
        )}
        <Txt x={NODES[0].x + 30} y={LEVEL_Y[1] + 9} size={26} weight={700} anchor="start" color={CLAIM_LIT} opacity={earlyLabelO}>
          an early choice…
        </Txt>

        {/* root */}
        {rootO > 0.01 && (
          <g opacity={rootO}>
            <Glow x={ROOT.x} y={ROOT.y} r={50} color={CLAIM} opacity={0.5} />
            <circle cx={ROOT.x} cy={ROOT.y} r={NODE_R + 2} fill={CLAIM} stroke={CLAIM_LIT} strokeWidth={3} />
          </g>
        )}
        <Txt x={ROOT.x + 30} y={ROOT.y + 9} size={28} weight={800} anchor="start" color={CLAIM_LIT} opacity={goalO}>
          goal
        </Txt>
        {shrink < 0.99 && (
          <g opacity={1 - shrink} transform={`translate(${ROOT.x} ${ROOT.y}) scale(${lerp(1, 0.05, shrink)}) translate(${-ROOT.x} ${-ROOT.y})`}>
            <Bubble cx={ROOT.x} cy={ROOT.y} w={400} h={60} uid={UID} tail="none">
              <Txt x={ROOT.x} y={ROOT.y + 11} size={30} weight={800} color={CLAIM_INK}>
                Opportunity, by 7 km
              </Txt>
            </Bubble>
          </g>
        )}

        {/* the marker, and the first retreat's arrow */}
        {markerO > 0.01 && (
          <g opacity={markerO}>
            <circle cx={mx} cy={my} r={NODE_R + 9} fill="none" stroke="#ffffff" strokeWidth={3} opacity={0.85} />
            <circle cx={mx} cy={my} r={NODE_R + 16} fill="none" stroke="#ffffff" strokeWidth={1.5} opacity={0.25 + 0.15 * Math.sin(T * 3)} />
          </g>
        )}
        {retreatArrow > 0.01 && (
          <g opacity={retreatArrow}>
            <path
              d={`M ${firstRetreat.x - 22} ${firstRetreat.y - 6} C ${firstRetreat.x - 70} ${firstRetreat.y - 30}, ${firstRetreatTo.x - 70} ${firstRetreatTo.y + 30}, ${firstRetreatTo.x - 24} ${firstRetreatTo.y + 8}`}
              fill="none"
              stroke={WIN}
              strokeWidth={4}
              strokeDasharray="1 1"
              pathLength={1}
              strokeDashoffset={1 - win(T, tRetreats, 0.8, ease.draw)}
            />
            <path d={`M ${firstRetreatTo.x - 24} ${firstRetreatTo.y + 8} l -4 -13 m 4 13 l -13 2`} stroke={WIN} strokeWidth={4} strokeLinecap="round" fill="none" opacity={win(T, tRetreats + 0.7, 0.2)} />
          </g>
        )}
        {btLabel > 0.01 && (
          <g opacity={btLabel}>
            <rect x={392} y={206} width={330} height={72} rx={12} fill="#0d1526" stroke={WIN} strokeWidth={2} opacity={0.92} />
            <path d={`M 392 242 L ${firstRetreatTo.x - 40} 238`} stroke={WIN} strokeWidth={2} />
            <Txt x={412} y={236} size={28} weight={800} anchor="start" color="#9ccbff">
              backtracking
            </Txt>
            <Txt x={412} y={266} size={22} weight={500} anchor="start" color={SOFT}>
              = undo the last choice
            </Txt>
          </g>
        )}
        {argueO > 0.01 && (() => {
          const a = NODES[firstRetreat.parent];
          const b = firstRetreat;
          const hx = (a.x + b.x) / 2 + 30;
          const hy = (a.y + b.y) / 2;
          // flies in, hits the cut, bounces back
          const u = argueP < 0.35 ? argueP / 0.35 : 1 - (argueP - 0.35) * 0.6;
          const x = lerp(hx + 260, hx + 100, ease.move(clamp01(u)));
          const y = hy - 4 - (argueP > 0.35 ? Math.sin((argueP - 0.35) * 6) * 30 : 0);
          return (
            <Bubble cx={x} cy={y} w={190} h={46} uid={UID} tail="left" opacity={argueO}>
              <text x={x} y={y + 8} textAnchor="middle" fontSize={23} fontStyle="italic" fontWeight={700} fill={CLAIM_INK}>
                but maybe…
              </text>
            </Bubble>
          );
        })()}

        {/* ── the board, the 256, the forward-only sketch ── */}
        {boardO > 0.01 && (
          <g opacity={boardO} transform={`translate(${BCX} ${BY + 2 * CELL}) scale(${lerp(0.85, 1, boardIn)}) translate(${-BCX} ${-(BY + 2 * CELL)})`}>
            <rect x={BX - 10} y={BY - 10} width={4 * CELL + 20} height={4 * CELL + 20} rx={10} fill="#3b2f22" stroke="#6b5640" strokeWidth={2} />
            {Array.from({ length: 16 }, (_, k) => {
              const r = Math.floor(k / 4);
              const c = k % 4;
              const u = clamp01(boardIn * 16 - k * 0.6);
              const attacked = twoQueens < 0.5 && attacks(live, r, c);
              return (
                <g key={k} opacity={u}>
                  <rect x={BX + c * CELL} y={BY + r * CELL} width={CELL} height={CELL} fill={(r + c) % 2 ? '#7d6446' : '#e3cfa8'} />
                  {attacked && <rect x={BX + c * CELL} y={BY + r * CELL} width={CELL} height={CELL} fill={FAIL} opacity={shade} />}
                </g>
              );
            })}
            {[0, 1, 2, 3].map((c) => (
              <Txt key={c} x={BX + c * CELL + CELL / 2} y={BY - 18} size={22} weight={700} color={SOFT} opacity={boardIn}>
                {c}
              </Txt>
            ))}
            {/* check marks on the board */}
            {twoQueens < 0.5 &&
              NODES.map((n, i) => {
                if (n.untried || T < n.check || T >= MARK_END[i]) return null;
                const o = Math.min(win(T, n.check, 0.2), 1 - win(T, MARK_END[i] - 0.3, 0.3));
                const [cx, cy] = cellC(n.depth - 1, n.col);
                if (n.ok) {
                  return <rect key={i} x={cx - CELL / 2 + 3} y={cy - CELL / 2 + 3} width={CELL - 6} height={CELL - 6} fill="none" stroke={EVID} strokeWidth={4} opacity={o * (1 - win(T, n.check + 0.6, 0.4))} />;
                }
                const a = ATTACKER[i];
                const [ax, ay] = cellC(a, n.path[a]);
                return (
                  <g key={i} opacity={o}>
                    <line x1={ax} y1={ay} x2={cx} y2={cy} stroke={FAIL} strokeWidth={4} strokeLinecap="round" />
                    <rect x={cx - CELL / 2 + 3} y={cy - CELL / 2 + 3} width={CELL - 6} height={CELL - 6} fill="none" stroke={FAIL} strokeWidth={4} />
                    <line x1={cx - 12} y1={cy - 12} x2={cx + 12} y2={cy + 12} stroke={FAIL} strokeWidth={4} strokeLinecap="round" />
                    <line x1={cx + 12} y1={cy - 12} x2={cx - 12} y2={cy + 12} stroke={FAIL} strokeWidth={4} strokeLinecap="round" />
                  </g>
                );
              })}
            {twoQueens < 0.5
              ? queens.map(([r, c], k) => {
                  const [x, y] = cellC(r, c);
                  const n = NODES.find((m) => m.ok && !m.untried && m.depth - 1 === r && m.col === c && T >= m.place && T < m.lift + 0.5);
                  const lifting = n !== undefined && T >= n.lift;
                  const green = n ? win(T, n.green, 0.5) : 0;
                  return <Queen key={`${r}-${c}`} x={x} y={y - (lifting ? (1 - queenO[k]) * 30 : 0)} s={1.05} opacity={queenO[k]} color={green > 0.01 ? mix(PAPER, '#c9f5dc', green) : PAPER} />;
                })
              : (
                <g opacity={twoQueens}>
                  <line x1={cellC(0, 0)[0]} y1={cellC(0, 0)[1]} x2={cellC(1, 1)[0]} y2={cellC(1, 1)[1]} stroke={FAIL} strokeWidth={5} strokeLinecap="round" />
                  <Queen x={cellC(0, 0)[0]} y={cellC(0, 0)[1]} s={1.05} />
                  <Queen x={cellC(1, 1)[0]} y={cellC(1, 1)[1]} s={1.05} />
                </g>
              )}
          </g>
        )}

        {/* 256 possible boards; the 26 checked placements lit in one corner */}
        {grid256 > 0.01 && (
          <g opacity={grid256}>
            {Array.from({ length: 256 }, (_, k) => {
              const r = Math.floor(k / 16);
              const c = k % 16;
              const x = BX + 8 + c * 14.4;
              const y = BY + 8 + r * 14.4;
              const lit = k < CHECKED;
              return <circle key={k} cx={x} cy={y} r={lit ? 5 : 4} fill={lit ? EVID_LIT : '#3a465c'} />;
            })}
            {cornerO > 0.01 && (
              <path
                d={`M ${BX - 2} ${BY - 2} H ${BX + 18 + 15 * 14.4} V ${BY + 18 + 14.4} H ${BX + 18 + 9 * 14.4} V ${BY + 18 + 2 * 14.4} H ${BX - 2} Z`}
                fill="none"
                stroke={WARM_RING}
                strokeWidth={3}
                strokeLinejoin="round"
                opacity={cornerO}
              />
            )}
          </g>
        )}
        <Txt x={BCX} y={92} size={26} weight={700} opacity={label256}>
          4⁴ = 256 full boards
        </Txt>

        {/* line 8: an agent that only goes forward */}
        {sketchO > 0.01 && (
          <g opacity={sketchO}>
            <line x1={1010} y1={120} x2={1010} y2={176} stroke={SOFT} strokeWidth={2.5} />
            <circle cx={1010} cy={120} r={NODE_R} fill="#efe6d2" stroke="#fff" strokeWidth={2.5} />
            <DeadNode x={1010} y={176} r={NODE_R} grey={0} />
            {fwdArrow > 0.01 && (
              <g>
                <line x1={1010} y1={196} x2={1010} y2={196 + 290 * fwdArrow} stroke={GREY} strokeWidth={3} />
                <path d={`M 1000 ${186 + 290 * fwdArrow} l 10 12 l 10 -12`} stroke={GREY} strokeWidth={3} fill="none" />
              </g>
            )}
            {Array.from({ length: 6 }, (_, k) => {
              const u = clamp01(pileP * 6 - k);
              if (u <= 0.01) return null;
              const y = 226 + k * 42;
              return (
                <g key={k} opacity={u} transform={`translate(0 ${(1 - u) * -16})`}>
                  <circle cx={1010} cy={y} r={NODE_R} fill="#2a3244" stroke={GREY} strokeWidth={2.5} />
                  <Wrench x={1010} y={y} s={0.55} color="#8a95a8" />
                </g>
              );
            })}
            <Txt x={1042} y={236} size={23} weight={700} anchor="start" color={FAIL_LIT} opacity={failLabelO}>
              a common failure:
            </Txt>
            <Txt x={1042} y={268} size={23} weight={500} anchor="start" color={SOFT} opacity={failLabelO}>
              repeating
            </Txt>
            <Txt x={1042} y={298} size={23} weight={500} anchor="start" color={SOFT} opacity={failLabelO}>
              earlier steps
            </Txt>
          </g>
        )}

        {/* readouts under the board */}
        <Txt x={BCX} y={READ_Y[0]} size={26} weight={700} opacity={span(T, tBoard, tTree + 2.5, 0.5, 0.5)}>
          4 queens, 4×4 board
        </Txt>
        <Txt x={BCX} y={READ_Y[1]} size={23} weight={500} color={SOFT} opacity={span(T, tNone, tTree + 2.5, 0.5, 0.5)}>
          none may attack another
        </Txt>
        {(['same column', 'diagonal', 'ok'] as const).map((w, k) => (
          <Txt key={w} x={BCX} y={READ_Y[k]} size={28} weight={800} color={k === 2 ? EVID_LIT : FAIL_LIT} opacity={span(T, CHECK_AT[k + 1], tAttacked - 0.2, 0.2, 0.4)}>
            {w}
          </Txt>
        ))}
        <Txt x={BCX} y={READ_Y[0]} size={32} weight={800} color={FAIL_LIT} opacity={span(T, tDead, tBacktracking + 1.0, 0.4, 0.5)}>
          dead end
        </Txt>
        <Txt x={BCX} y={READ_Y[1] + 6} size={28} weight={700} color="#9ccbff" opacity={span(T, tRetreats, tBacktracking + 1.0, 0.4, 0.5)}>
          retreat
        </Txt>
        <Txt x={BCX} y={READ_Y[0]} size={28} weight={800} color={TEXT} opacity={hypO}>
          a hypothesis,
        </Txt>
        {contractO > 0.01 && (
          <g opacity={contractO}>
            <Txt x={BCX} y={READ_Y[1] + 4} size={28} weight={700} color={SOFT}>
              not a contract
            </Txt>
            <line x1={BCX + 4} x2={BCX + 4 + 92 * contractStrike} y1={READ_Y[1] - 5} y2={READ_Y[1] - 7} stroke={FAIL_LIT} strokeWidth={4} strokeLinecap="round" />
          </g>
        )}
        <Txt x={BCX} y={READ_Y[0] + 4} size={30} weight={800} color={EVID_LIT} opacity={span(T, tGreen[0], tTwentySix - 1.4, 0.4, 0.4)}>
          {`columns ${SOLUTION.slice(0, tGreen.filter((t) => T >= t).length).join(', ')}`}
        </Txt>
        {countO > 0.01 && (
          <g opacity={countO}>
            <Txt x={BCX} y={436} size={76} weight={800} color={EVID_LIT}>
              {count}
            </Txt>
            <Txt x={BCX} y={474} size={24} weight={600} color={SOFT}>
              placements checked
            </Txt>
          </g>
        )}
        <Txt x={BCX} y={READ_Y[0]} size={24} weight={700} color={CLAIM_LIT} opacity={toolO}>
          tool call = a test
        </Txt>
        <Txt x={BCX} y={READ_Y[1] + 4} size={24} weight={700} color={FAIL_LIT} opacity={failO}>
          failed observation
        </Txt>
        <Txt x={BCX} y={READ_Y[2] + 4} size={24} weight={700} color={FAIL_LIT} opacity={failO}>
          = prune
        </Txt>
      </g>

      {/* retreats counter, top left */}
      {retreatO > 0.01 && (
        <g opacity={retreatO}>
          <Txt x={60} y={92} size={backO > 0.5 ? 30 : 28} weight={700} anchor="start" color="#9ccbff">
            {backO > 0.5 ? `${BACKTRACKS} backtracks` : `retreats: ${retreatsDone}`}
          </Txt>
        </g>
      )}

      {/* line 9 */}
      <g>
        {['decompose', 'try', 'observe', 'retreat'].map((w, k) => (
          <Txt key={w} x={420 + k * 150} y={58} size={26} weight={700} color={[THOUGHT_SOFT, CLAIM_LIT, FAIL_LIT, '#9ccbff'][k]} opacity={word9[k]}>
            {w}
          </Txt>
        ))}
      </g>
      {barP > 0.01 && (
        <g>
          <WindowBar
            x={1150}
            y={470 - 340 * barP}
            w={48}
            h={340 * barP}
            uid={UID}
            clipId={`${UID}-bar`}
            slabs={Array.from({ length: 9 }, (_, k) => ({ h: (340 * barP * 0.34) / 9, color: [THOUGHT, CLAIM, EVID][k % 3] }))}
          />
          <g transform={`translate(1128 ${470 - 170 * barP}) rotate(-90)`} opacity={win(T, tWindow + 0.6, 0.5)}>
            <Txt x={0} y={0} size={22} weight={700} color="#9ccbff">
              context window
            </Txt>
          </g>
        </g>
      )}
    </g>
  );
}
const WARM_RING = '#fbbf24';
const THOUGHT_SOFT = '#b9adf7';
export const vizScene = () => scene;

// The Three Anchors, chapter 3: one weight matrix W with a low-rank slot (B tall, A wide) bolted to it. A shared slot
// gets painted over; merged LoRA multiplies B × A into ΔW, folds it into W (W grows a layer), and clips on a fresh,
// empty slot. O-LoRA keeps a slot per task instead. Then the anchors pull again, and a merge changes what the weight
// anchor's springs hold.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  CastDefs,
  Cross,
  DATA,
  DIM,
  FUNC,
  FUNC_LIT,
  MODEL_LIT,
  Pool,
  Reel,
  Rope,
  SLOT,
  SOFT,
  Spring,
  TEXT,
  TROUBLE,
  Txt,
  WEIGHT,
  WEIGHT_LIT,
  ChanceBars,
  clamp01,
  lerp,
  mix,
  mono,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'composecl-memory-3';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tLearns = voice.on(0, 'learns');
const tInstead = voice.on(0, 'instead');
const tShared = voice.at(1);
const tEvery = voice.on(1, 'every');
const tLater = voice.on(1, 'Later');
const tRepaint = voice.on(1, 'repaint');
const tChanges = voice.on(2, 'changes');
const tTrain = voice.on(2, 'Train');
const tRank = voice.on(2, 'rank-thirty-two');
const tMultiply = voice.on(2, 'multiply');
const tBoundary = voice.at(3);
const tMerges = voice.on(3, 'merges');
const tUnloads = voice.on(3, 'unloads');
const tWraps = voice.on(4, 'wraps');
const tNext = voice.on(4, 'The');
const tSecond = voice.at(5);
const tFolds = voice.on(5, 'folds');
const tClears = voice.on(5, 'clears');
const tOlora = voice.at(6);
const tRecalls = voice.on(6, 'recalls');
const tKeeps = voice.on(6, 'keeps');
const t27 = voice.on(6, '27%');
const t13 = voice.on(6, '13%');
const tGrow = voice.on(7, 'grow');
const tThis = voice.on(7, 'this');
const tReleased = voice.at(8);
const tMerge8 = voice.on(8, 'merge');
const tSave = voice.on(8, 'save');
const tCreate = voice.on(8, 'create');
const tStill = voice.at(9);
const tBut = voice.on(9, 'But');
const tOldImp = voice.on(9, 'old');
const tWhat = voice.at(10);
const tWhere = voice.on(10, 'where');
const tTests = voice.on(10, 'The');
const tFold = voice.at(11);
const tClear = voice.on(11, 'Clear');
const tKeep = voice.on(11, 'Keep');
const tMeasure = voice.on(11, 'Then');

// ── geometry (big view) ────────────────────────────────────────────────────
const N = 10; // cells per side
const CELL = 34;
const WX = 210;
const WY = 118;
const WS = N * CELL; // 340
const BX = 588; // B: tall, one cell wide
const AX = 650; // A: wide, one cell tall, above ΔW
const AY = 72;
const DX = 650; // where ΔW is formed
const TASK = ['#8ec5ff', '#f5a3c7', '#c5e86c'];
const taskColor = (k: number) => TASK[(k - 1) % 3];

// seeded factor values: B column b_i and A row a_j; ΔW_ij = b_i · a_j
const seed = (i: number, s: number) => {
  const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const BV = (task: number) => Array.from({ length: N }, (_, i) => 0.25 + 0.75 * seed(i, task));
const AV = (task: number) => Array.from({ length: N }, (_, j) => 0.25 + 0.75 * seed(j + 20, task));

// layers folded into W, and when each lands
const foldTimes = (() => {
  const t: number[] = [];
  t.push(tMerges + 0.9); // task 1
  t.push(tFolds + 1.0); // task 2
  t.push(tGrow + 0.2, tGrow + 1.4); // tasks 3, 4 (during the O-LoRA comparison)
  t.push(tMerge8 + 0.8); // task 5
  t.push(tBut + 1.4); // task 6
  return t;
})();
const layersAt = (T: number) => foldTimes.map((ft) => win(T, ft, 0.6, ease.enter));

// the merged side shrinks into the top row while O-LoRA is compared, then comes back
const viewAt = (T: number) => {
  const toRow = win(T, tOlora - 0.1, 1.1, ease.move) * (1 - win(T, tReleased - 0.6, 1.1, ease.move));
  const k = lerp(1, 0.45, toRow);
  const cx = lerp(0, 205 - (WX + WS / 2) * 0.45, toRow);
  const cy = lerp(0, 215 - (WY + WS / 2) * 0.45, toRow);
  return { k, cx, cy, toRow };
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** the shared slot in line 1: three tasks paint over the same cells */
const SHARED_W = [0, 1, 2].map((k) => Array.from({ length: N }, (_, i) => (seed(i, k + 7) > 0.25 ? 0.6 + 0.4 * seed(i, k + 9) : 0)));
function sharedColors(T: number): string[] {
  const p = [tEvery + 0.3, tEvery + 1.1, tEvery + 1.9].map((at) => win(T, at, 0.6));
  const over = win(T, tRepaint, 1.4, ease.move); // later tasks press harder on task 1's cells
  return Array.from({ length: N }, (_, i) => {
    let c = '#16232e';
    for (let k = 0; k < 3; k++) {
      const w = SHARED_W[k][i] * p[k] * (k > 0 ? 0.75 + 0.25 * over : 1);
      c = mix(c, TASK[k], w);
    }
    return c;
  });
}

function WMatrix({ T, layers, lockOp, glow }: { T: number; layers: number[]; lockOp: number; glow: number }) {
  const sheets: ReactNode[] = [];
  for (let k = layers.length - 1; k >= 0; k--) {
    const u = layers[k];
    if (u <= 0.003) continue;
    const off = (k + 1) * 8 * u;
    sheets.push(<rect key={k} x={WX + off} y={WY + off} width={WS} height={WS} rx={16} fill={mix('#0f2a2e', taskColor(k + 1), 0.55)} stroke={taskColor(k + 1)} strokeWidth={1.5} opacity={0.95} />);
  }
  const tintN = layers.reduce((a, b) => a + b, 0);
  const cells: ReactNode[] = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const v = seed(r * N + c, 3);
      let col = mix('#1e8f8a', '#8ff0e6', v * 0.6 + 0.2 * Math.sin(T * 0.6 + (r + c) * 0.5) ** 2);
      // each folded task leaves a trace of its colour in the cells it changed
      for (let k = 0; k < layers.length; k++) {
        if (layers[k] <= 0) continue;
        const d = BV(k + 1)[r] * AV(k + 1)[c];
        col = mix(col, taskColor(k + 1), d * 0.35 * layers[k]);
      }
      cells.push(<rect key={`${r}-${c}`} x={WX + c * CELL + 3} y={WY + r * CELL + 3} width={CELL - 6} height={CELL - 6} rx={5} fill={col} opacity={0.85} />);
    }
  return (
    <g>
      {sheets}
      {glow > 0.01 && <rect x={WX - 14} y={WY - 14} width={WS + 28} height={WS + 28} rx={26} fill={MODEL_LIT} opacity={glow * 0.14} />}
      <rect x={WX} y={WY} width={WS} height={WS} rx={16} fill={`url(#${UID}-face)`} />
      <rect x={WX} y={WY} width={WS} height={WS} rx={16} fill={`url(#${UID}-sheen)`} />
      {cells}
      <rect x={WX + 1.5} y={WY + 1.5} width={WS - 3} height={WS - 3} rx={15} fill="none" stroke="#8ff0e8" strokeOpacity={0.6} strokeWidth={2.5} />
      {lockOp > 0.01 && (
        <g transform={`translate(${WX + WS - 30}, ${WY + 30})`} opacity={lockOp}>
          <circle r={26} fill="rgba(6,10,16,0.85)" />
          <path d="M-8,-2 L-8,-9 A8,8 0 0 1 8,-9 L8,-2" fill="none" stroke="#e6f6ff" strokeWidth={3.5} />
          <rect x={-12} y={-3} width={24} height={17} rx={3} fill="#e6f6ff" />
        </g>
      )}
      {tintN < 0 && null}
    </g>
  );
}

/** B (tall) and A (wide) with per-cell colours; `fill` sweeps them in */
function Factors({ bCols, aCols, fill, op, glow, dx = 0, dy = 0, zeros = 0 }: { bCols: string[]; aCols: string[]; fill: number; op: number; glow: number; dx?: number; dy?: number; zeros?: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op} transform={`translate(${dx}, ${dy})`}>
      {glow > 0.01 && (
        <g opacity={glow * 0.25}>
          <rect x={BX - 10} y={WY - 10} width={CELL + 20} height={WS + 20} rx={18} fill={SLOT} />
          <rect x={AX - 10} y={AY - 10} width={WS + 20} height={CELL + 20} rx={18} fill={SLOT} />
        </g>
      )}
      {/* the bracket joining A to B */}
      <path d={`M${BX + CELL / 2},${WY} L${BX + CELL / 2},${AY + CELL / 2} L${AX},${AY + CELL / 2}`} fill="none" stroke={SLOT} strokeWidth={3} opacity={0.7} />
      <rect x={BX} y={WY} width={CELL} height={WS} rx={14} fill="rgba(8,14,20,0.85)" stroke={SLOT} strokeWidth={3} />
      <rect x={AX} y={AY} width={WS} height={CELL} rx={14} fill="rgba(8,14,20,0.85)" stroke={SLOT} strokeWidth={3} />
      {bCols.map((c, i) => {
        const u = clamp01(fill * (N + 2) - (N - 1 - i));
        return u > 0.01 ? <rect key={`b${i}`} x={BX + 5} y={WY + i * CELL + 4} width={CELL - 10} height={CELL - 8} rx={4} fill={c} opacity={u} /> : null;
      })}
      {aCols.map((c, j) => {
        const u = clamp01(fill * (N + 2) - j);
        return u > 0.01 ? <rect key={`a${j}`} x={AX + j * CELL + 4} y={AY + 5} width={CELL - 8} height={CELL - 10} rx={4} fill={c} opacity={u} /> : null;
      })}
      {zeros > 0.01 &&
        Array.from({ length: N }, (_, i) => (
          <text key={`z${i}`} x={BX + CELL / 2} y={WY + i * CELL + CELL / 2 + 1} fontSize={20} fontFamily={mono} fontWeight={700} fill={SLOT} textAnchor="middle" dominantBaseline="middle" opacity={zeros * 0.8}>
            0
          </text>
        ))}
    </g>
  );
}

/** ΔW = B × A, formed in place, then carried onto W */
function DeltaW({ task, form, carry, op }: { task: number; form: number; carry: number; op: number }) {
  if (op <= 0.003 || form <= 0.003) return null;
  const b = BV(task);
  const a = AV(task);
  const x0 = lerp(DX, WX, carry);
  const y0 = lerp(WY, WY - 10 * (1 - carry) * Math.sin(Math.PI * carry) * 4, carry);
  const cells: ReactNode[] = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const u = clamp01(form * (N * 2) - (r + c));
      if (u <= 0) continue;
      cells.push(<rect key={`${r}-${c}`} x={x0 + c * CELL + 3} y={y0 + r * CELL + 3} width={CELL - 6} height={CELL - 6} rx={5} fill={taskColor(task)} opacity={u * (0.25 + 0.75 * b[r] * a[c])} />);
    }
  return (
    <g opacity={op}>
      <rect x={x0} y={y0} width={WS} height={WS} rx={16} fill="rgba(8,14,20,0.7)" stroke={taskColor(task)} strokeWidth={2.5} strokeDasharray="8 5" opacity={clamp01(form * 3)} />
      {cells}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const view = viewAt(T);
  const layers = layersAt(T);

  // ── line 0 ──
  const slotIn = win(T, tLearns, 0.7, ease.pop);
  const lockPulse = 0.85 + 0.15 * Math.sin(T * 3) * span(T, tInstead, voice.end(0) + 0.5, 0.3, 0.4);
  const factorsLabel = span(T, tLearns + 0.2, tShared - 0.2, 0.5, 0.5);
  const updArrow = span(T, tInstead, voice.end(0) + 0.6, 0.5, 0.5);
  // ── line 1: shared slot ──
  const sharedOn = T >= tShared - 0.3 && T < tTrain - 1.0;
  const sharedClear = win(T, voice.end(1) + 0.5, 0.7);
  const sharedLab = span(T, tShared, voice.end(1) + 0.6, 0.5, 0.5);
  const paintLab = span(T, tLater, voice.end(1) + 0.6, 0.4, 0.5);
  // ── line 2–3: one task, multiplied, folded ──
  const timeline = span(T, tChanges, voice.end(5) + 0.6, 0.5, 0.6);
  const fill1 = win(T, tTrain, 1.0, ease.move);
  const rankBig = span(T, tRank, tMultiply, 0.4, 0.4);
  const form1 = win(T, tMultiply, 1.0, ease.move);
  const carry1 = win(T, tMerges, 0.9, ease.move);
  const delta1Op = 1 - win(T, tMerges + 0.8, 0.4);
  const dwLab = span(T, tMultiply + 0.5, tMerges, 0.4, 0.3);
  const code1 = span(T, tBoundary, tWraps - 0.2, 0.4, 0.4);
  const unload = win(T, tUnloads, 1.0, ease.move);
  const oldSlotOp = 1 - win(T, tWraps - 0.3, 0.5);
  // ── line 4: a fresh slot ──
  const fresh = win(T, tWraps, 0.6, ease.pop);
  const code2 = span(T, tWraps, voice.end(4) + 0.6, 0.4, 0.4);
  const zeros = span(T, tNext, tSecond + 0.3, 0.5, 0.4);
  // ── line 5: task 2 ──
  const fill2 = win(T, tSecond + 0.3, 1.0, ease.move);
  const form2 = win(T, tFolds - 0.2, 0.5, ease.move);
  const carry2 = win(T, tFolds + 0.2, 0.8, ease.move);
  const delta2Op = 1 - win(T, tFolds + 0.9, 0.4);
  const clear2 = win(T, tClears, 0.6);
  const task2Lab = span(T, tSecond, voice.end(5) + 0.6, 0.4, 0.5);
  // ── lines 6–7: O-LoRA ──
  const oloraOp = win(T, tOlora, 0.8) * (1 - win(T, tReleased - 0.6, 0.6, ease.move));
  const oloraSlots = 2 + win(T, tGrow + 0.2, 0.5) + win(T, tGrow + 1.4, 0.5);
  const recallOp = span(T, tRecalls, tGrow - 0.4, 0.5, 0.5);
  const skillHead = span(T, tKeeps, tGrow - 0.4, 0.5, 0.5);
  const bar27 = win(T, t27 - 0.1, 0.8, ease.move) * (1 - win(T, tGrow - 0.4, 0.5));
  const bar13 = win(T, t13 - 0.1, 0.8, ease.move) * (1 - win(T, tGrow - 0.4, 0.5));
  const growLab = span(T, tGrow, tReleased - 0.4, 0.5, 0.5);
  const fixedLab = span(T, tThis, tReleased - 0.4, 0.5, 0.5);
  // ── line 8: the released loop ──
  const fill5 = win(T, tReleased + 0.4, 1.4, ease.move);
  const merge5 = win(T, tMerge8, 0.8, ease.move);
  const codeLine = (i: number) => win(T, [tMerge8, tSave, tCreate][i], 0.4) * (1 - win(T, voice.end(8) + 0.5, 0.6));
  const codeLit = (i: number) => span(T, [tMerge8, tSave, tCreate][i], [tSave, tCreate, voice.end(8) + 0.4][i], 0.3, 0.4);
  const disk = span(T, tSave, voice.end(8) + 0.6, 0.4, 0.5, );
  const fresh5 = win(T, tCreate, 0.5, ease.pop);
  // ── line 9: anchors, and a merge under the springs ──
  const ropesOp = win(T, tStill, 0.8, ease.draw);
  const fill6 = win(T, tStill + 0.6, 1.2, ease.move);
  const merge6 = win(T, tBut + 0.3, 0.9, ease.move);
  const fill7 = win(T, tBut + 1.8, 1.0, ease.move);
  const springOp = win(T, tStill + 1.4, 0.6) * (1 - win(T, voice.end(9) + 0.5, 0.6));
  const mismatch = win(T, tOldImp, 0.5, ease.pop) * (1 - win(T, voice.end(9) + 0.5, 0.6));
  // ── line 10–11 ──
  const keepLab = win(T, tWhat, 0.5);
  const whereLab = win(T, tWhere, 0.5);
  const join = win(T, tTests, 1.0, ease.move);
  const foldArrow = win(T, tFold, 0.8, ease.move);
  const clearLab = win(T, tClear, 0.4);
  const keepGlow = win(T, tKeep, 0.6);
  const measure = win(T, tMeasure, 0.6);

  // what the active slot holds now
  const empty = Array.from({ length: N }, () => '#16232e');
  let bCols = empty;
  let aCols = empty;
  let sFill = 0;
  let sGlow = 0;
  let sZeros = 0;
  if (sharedOn) {
    const sc = sharedColors(T);
    bCols = sc.map((c) => mix(c, '#16232e', sharedClear));
    aCols = sc.slice().reverse().map((c) => mix(c, '#16232e', sharedClear));
    sFill = 1;
  } else if (T < tWraps) {
    bCols = BV(1).map((v) => mix('#16232e', taskColor(1), 0.4 + 0.6 * v));
    aCols = AV(1).map((v) => mix('#16232e', taskColor(1), 0.4 + 0.6 * v));
    sFill = fill1;
  } else if (T < tReleased - 0.6) {
    bCols = BV(2).map((v) => mix('#16232e', taskColor(2), (0.4 + 0.6 * v) * (1 - clear2)));
    aCols = AV(2).map((v) => mix('#16232e', taskColor(2), (0.4 + 0.6 * v) * (1 - clear2)));
    sFill = T > tSecond ? fill2 : 0;
    sGlow = (1 - fresh) * 0 + span(T, tWraps, tNext + 0.5, 0.3, 0.6);
    sZeros = zeros;
  } else if (T < tStill) {
    const drained = merge5 * (1 - fresh5 * 0);
    bCols = BV(5).map((v) => mix('#16232e', taskColor(5), (0.4 + 0.6 * v) * (1 - drained)));
    aCols = AV(5).map((v) => mix('#16232e', taskColor(5), (0.4 + 0.6 * v) * (1 - drained)));
    sFill = fill5;
    sGlow = span(T, tCreate, tCreate + 1.2, 0.3, 0.6);
  } else {
    const before = BV(6).map((v) => mix('#16232e', taskColor(6), (0.4 + 0.6 * v) * (1 - merge6)));
    const after = BV(9).map((v) => mix('#16232e', taskColor(7), (0.4 + 0.6 * v) * fill7));
    const k = T > tBut + 1.6 ? 1 : 0;
    bCols = k ? after.map((c, i) => (fill7 > 0 ? c : before[i])) : before;
    aCols = (k ? AV(9).map((v) => mix('#16232e', taskColor(7), (0.4 + 0.6 * v) * fill7)) : AV(6).map((v) => mix('#16232e', taskColor(6), (0.4 + 0.6 * v) * (1 - merge6))));
    sFill = k ? 1 : fill6;
    if (T > voice.end(9) + 0.5) {
      const dr = win(T, voice.end(9) + 0.5, 0.6);
      bCols = bCols.map((c) => mix(c, '#16232e', dr));
      aCols = aCols.map((c) => mix(c, '#16232e', dr));
    }
  }
  const slotDx = T > tUnloads && T < tWraps + 0.3 ? unload * 320 : 0;
  const slotOpacity = T < tWraps ? slotIn * (T > tUnloads ? oldSlotOp * (1 - unload * 0.4) : 1) : fresh;
  if (T > tUnloads && T < tWraps) {
    bCols = bCols.map((c) => mix(c, '#16232e', unload));
    aCols = aCols.map((c) => mix(c, '#16232e', unload));
  }
  const freshDrop = T >= tWraps && T < tWraps + 0.6 ? (1 - fresh) * -60 : 0;
  const freshDrop5 = T >= tCreate && T < tCreate + 0.5 ? (1 - fresh5) * -60 : 0;
  const slotOp8 = T > tMerge8 + 0.6 && T < tCreate ? 1 - win(T, tMerge8 + 0.6, 0.4) : 1;

  // the coral springs on two of B's cells (line 9)
  const springCells = [2, 6];

  const group = (children: ReactNode) => <g transform={`translate(${view.cx}, ${view.cy}) scale(${view.k})`}>{children}</g>;

  return (
    <g>
      <CastDefs id={UID} />
      <Pool id={UID} x={600} y={320} r={620} />

      {group(
        <g>
          <WMatrix T={T} layers={layers} lockOp={lockPulse * (1 - view.toRow) * foldTimes.reduce((a, ft) => a * (1 - span(T, ft - 0.7, ft + 0.5, 0.3, 0.4)), 1)} glow={keepGlow * (0.6 + 0.4 * Math.sin(T * 2.5))} />
          {/* bolts */}
          <path d={`M${WX + WS},${WY + 60} L${BX},${WY + 60} M${WX + WS},${WY + WS - 60} L${BX},${WY + WS - 60}`} stroke={SLOT} strokeWidth={5} opacity={slotIn * (slotDx > 1 ? 1 - unload : 1) * (T > tWraps ? fresh : 1)} />
          <Factors bCols={bCols} aCols={aCols} fill={sFill} op={slotOpacity * slotOp8} glow={sGlow} dx={slotDx} dy={freshDrop + freshDrop5} zeros={sZeros} />
          <DeltaW task={1} form={form1} carry={carry1} op={delta1Op} />
          <DeltaW task={2} form={form2} carry={carry2} op={delta2Op * (T > tSecond ? 1 : 0)} />
          <DeltaW task={5} form={win(T, tMerge8, 0.5)} carry={1} op={1 - win(T, tMerge8 + 0.7, 0.4)} />
          <DeltaW task={6} form={win(T, tBut, 0.4)} carry={merge6} op={1 - win(T, tBut + 1.1, 0.4)} />
        </g>,
      )}

      {/* labels that belong to the big view */}
      <Txt x={WX + WS / 2} y={WY + WS + 44 + layers.reduce((a, b) => a + b, 0) * 8} size={30} weight={700} opacity={(1 - view.toRow) * (1 - win(T, tStill - 0.4, 0.5)) * (1 - win(T, tMerges, 0.3))}>
        frozen weights W
      </Txt>
      <Txt x={WX + WS / 2} y={WY + WS + 44 + layers.reduce((a, b) => a + b, 0) * 8} size={30} weight={700} opacity={(1 - view.toRow) * (1 - win(T, tStill - 0.4, 0.5)) * win(T, tMerges + 0.3, 0.3)}>
        base weights W
      </Txt>
      <Txt x={BX + CELL / 2} y={WY + WS + 40} size={30} weight={800} color={SLOT} opacity={slotIn * (1 - view.toRow) * (1 - win(T, tStill - 0.4, 0.5)) * (T > tUnloads && T < tWraps + 0.3 ? 1 - unload : 1)}>
        B
      </Txt>
      <Txt x={AX + WS + 28} y={AY + CELL / 2} size={30} weight={800} color={SLOT} opacity={slotIn * (1 - view.toRow) * (1 - win(T, tStill - 0.4, 0.5)) * (T > tUnloads && T < tWraps + 0.3 ? 1 - unload : 1)}>
        A
      </Txt>
      <Txt x={DX + WS / 2 + 10} y={WY + WS / 2} size={30} weight={700} color={SLOT} opacity={factorsLabel * (1 - win(T, tShared - 0.6, 0.4))}>
        two small factors, B and A
      </Txt>
      {updArrow > 0.003 && (
        <g opacity={updArrow} fill="none" stroke={TEXT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
          <path d={`M1170,330 Q900,380 ${BX + CELL + 14},${WY + 200}`} />
          <path d={`M${BX + CELL + 30},${WY + 186} L${BX + CELL + 12},${WY + 200} L${BX + CELL + 32},${WY + 214}`} />
          <path d={`M1170,330 Q1100,180 ${AX + 250},${AY + CELL + 14}`} />
          <path d={`M${AX + 236},${AY + CELL + 30} L${AX + 250},${AY + CELL + 12} L${AX + 266},${AY + CELL + 28}`} />
          <Txt x={1170} y={368} size={28} weight={700}>update</Txt>
        </g>
      )}
      <Txt x={DX + WS / 2} y={WY + WS / 2 + 120} size={26} weight={600} color={SOFT} opacity={updArrow}>
        W stays locked
      </Txt>

      {/* line 1: shared slot */}
      <Txt x={DX + WS / 2} y={WY + WS / 2 - 20} size={34} weight={800} color={SLOT} opacity={sharedLab}>
        one shared slot
      </Txt>
      {sharedOn &&
        [0, 1, 2].map((k) => {
          const at = tEvery + 0.3 + k * 0.8;
          const u = win(T, at - 0.5, 0.5, ease.move);
          const gone = win(T, at, 0.3);
          if (u <= 0 || gone >= 1) return null;
          const x = lerp(1180, BX + CELL / 2, u);
          return (
            <g key={k} opacity={1 - gone}>
              <rect x={x - 24} y={WY + WS / 2 - 30} width={48} height={60} rx={8} fill="#f2f2ee" stroke={TASK[k]} strokeWidth={4} />
              <Txt x={x} y={WY + WS / 2 + 1} size={26} weight={800} color="#1d2733" halo={false}>{`${k + 1}`}</Txt>
            </g>
          );
        })}
      {sharedOn && (
        <g opacity={span(T, tEvery + 0.3, voice.end(1) + 0.6, 0.4, 0.5)}>
          {[0, 1, 2].map((k) => (
            <g key={k} opacity={win(T, tEvery + 0.3 + k * 0.8, 0.4)}>
              <rect x={DX + 10 + k * 116} y={WY + WS / 2 + 30} width={26} height={26} rx={6} fill={TASK[k]} />
              <Txt x={DX + 44 + k * 116} y={WY + WS / 2 + 44} size={24} anchor="start" color={SOFT}>{`task ${k + 1}`}</Txt>
            </g>
          ))}
        </g>
      )}
      <Txt x={DX + WS / 2} y={WY + WS / 2 + 110} size={30} weight={700} color={TEXT} opacity={paintLab}>
        task 3 paints over task 1
      </Txt>

      {/* task timeline above W, lines 2–5 */}
      {timeline > 0.003 && (() => {
        const onTask2 = T > tWraps;
        const left = onTask2 ? 'task 2' : 'task 1';
        const right = onTask2 ? 'task 3' : 'task 2';
        const mk = T < tBoundary ? lerp(0.1, 0.42, win(T, tTrain, 3.5, ease.linear)) : T < tWraps ? 0.5 : T < tSecond ? 0.04 : lerp(0.08, 0.5, win(T, tSecond, tFolds + 0.2 - tSecond, ease.linear));
        const x0 = WX;
        const x1 = WX + WS;
        const bx = (x0 + x1) / 2;
        return (
          <g opacity={timeline}>
            <line x1={x0} y1={66} x2={x1} y2={66} stroke={DIM} strokeWidth={3} />
            <line x1={bx} y1={46} x2={bx} y2={86} stroke="#ffffff" strokeWidth={4} />
            <Txt x={(x0 + bx) / 2} y={40} size={22} color={SOFT}>{left}</Txt>
            <Txt x={(bx + x1) / 2} y={40} size={22} color={SOFT}>{right}</Txt>
            <Txt x={bx + 14} y={104} size={22} weight={700} anchor="start" color="#ffffff" opacity={span(T, tChanges, tMerges + 0.6, 0.4, 0.5)}>boundary</Txt>
            <circle cx={lerp(x0, x1, mk)} cy={66} r={9} fill={MODEL_LIT} />
          </g>
        );
      })()}

      {/* line 2: rank 32, ΔW */}
      {rankBig > 0.003 && (
        <g opacity={rankBig}>
          <Txt x={DX + WS / 2} y={WY + WS / 2 - 20} size={64} weight={800} color={SLOT}>rank 32</Txt>
          <Txt x={DX + WS / 2} y={WY + WS / 2 + 34} size={26} color={SOFT}>rank = width of B and A</Txt>
        </g>
      )}
      <Txt x={BX + CELL} y={WY + WS + 80} anchor="end" size={22} weight={700} color={SOFT} opacity={span(T, tRank, tWraps - 0.2, 0.4, 0.4)}>
        rank 32 · scale 2
      </Txt>
      <g opacity={dwLab}>
        <Txt x={DX + WS + 30} y={WY + 120} size={34} weight={800} color={taskColor(1)} anchor="start">ΔW = B × A</Txt>
        <Txt x={DX + WS + 30} y={WY + 164} size={26} color={SOFT} anchor="start">as big as W</Txt>
      </g>
      <Txt x={DX + WS / 2 + 130} y={WY + WS + 44} size={22} font={mono} weight={600} color={TEXT} opacity={code1}>
        merged = model.merge_and_unload()
      </Txt>
      <Txt x={DX + WS / 2 - 60} y={WY + WS / 2 + 10} size={30} weight={700} color={taskColor(1)} opacity={span(T, tMerges + 0.4, tWraps - 0.2, 0.4, 0.4)}>
        delta folds into W
      </Txt>
      <Txt x={DX + WS / 2 + 130} y={WY + WS + 44} size={22} font={mono} weight={600} color={TEXT} opacity={code2}>
        model = get_peft_model(merged, lora_cfg)
      </Txt>
      <Txt x={DX + WS / 2 - 20} y={WY + WS / 2 + 10} size={30} weight={700} color={SLOT} opacity={zeros}>
        new slot starts at zero
      </Txt>
      <Txt x={DX + WS / 2 - 20} y={WY + WS / 2 - 30} size={32} weight={800} color={taskColor(2)} opacity={task2Lab}>
        task 2
      </Txt>
      <Txt x={DX + WS / 2 - 20} y={WY + WS / 2 + 14} size={28} weight={700} color={SOFT} opacity={span(T, tFolds + 0.8, voice.end(5) + 0.6, 0.4, 0.5)}>
        same W, two layers
      </Txt>

      {/* lines 6–7: O-LoRA keeps a slot per task */}
      {oloraOp > 0.003 && (
        <g opacity={oloraOp}>
          <g transform={`translate(${205 - (WX + WS / 2) * 0.45}, ${425 - (WY + WS / 2) * 0.45}) scale(0.45)`}>
            <WMatrix T={T} layers={[]} lockOp={1} glow={0} />
            {Array.from({ length: 4 }, (_, k) => {
              const u = clamp01(oloraSlots - k);
              if (u <= 0) return null;
              const x = BX + k * 62;
              return (
                <g key={k} opacity={u} transform={`translate(0, ${(1 - u) * -40})`}>
                  <rect x={x} y={WY} width={CELL + 8} height={WS} rx={16} fill="rgba(8,14,20,0.85)" stroke={SLOT} strokeWidth={4} />
                  <rect x={x + 7} y={WY + 7} width={CELL - 6} height={WS - 14} rx={10} fill={taskColor(k + 1)} opacity={0.85} />
                </g>
              );
            })}
          </g>
          <Txt x={110} y={322} size={28} weight={700} anchor="start">O-LoRA: one adapter per task</Txt>
          <Txt x={110} y={112} size={28} weight={700} anchor="start" opacity={view.toRow}>merged LoRA</Txt>
        </g>
      )}
      {skillHead > 0.003 && (
        <g opacity={skillHead}>
          <Txt x={640} y={84} size={28} weight={700} anchor="start">general skill after the fictional-facts stream</Txt>
          <Txt x={640} y={116} size={22} color={SOFT} anchor="start">average of 4 benchmarks</Txt>
        </g>
      )}
      {bar13 > 0.003 && (
        <g opacity={Math.min(1, bar13 * 3)}>
          <Txt x={640} y={168} size={26} weight={700} anchor="start">merged LoRA, general skill</Txt>
          <rect x={640} y={190} width={13.0 * 14 * bar13} height={52} rx={8} fill={SLOT} />
          <Txt x={640 + 13.0 * 14 * bar13 + 16} y={217} size={44} weight={800} anchor="start">13.0%</Txt>
        </g>
      )}
      {bar27 > 0.003 && (
        <g opacity={Math.min(1, bar27 * 3)}>
          <Txt x={640} y={378} size={26} weight={700} anchor="start">O-LoRA, general skill</Txt>
          <rect x={640} y={400} width={26.8 * 14 * bar27} height={52} rx={8} fill={SLOT} />
          <Txt x={640 + 26.8 * 14 * bar27 + 16} y={427} size={44} weight={800} anchor="start">26.8%</Txt>
        </g>
      )}
      <Txt x={640} y={532} size={28} weight={700} anchor="start" color={SOFT} opacity={recallOp}>
        recall: about the same for both methods
      </Txt>
      <Txt x={640} y={427} size={30} weight={700} anchor="start" opacity={growLab}>
        grows with the number of tasks
      </Txt>
      <Txt x={640} y={217} size={30} weight={700} anchor="start" opacity={fixedLab}>
        merged: one slot, fixed size
      </Txt>

      {/* line 8: the released loop, three code lines */}
      {[0, 1, 2].map((i) => (
        <g key={i} opacity={codeLine(i)}>
          <rect x={680} y={170 + i * 90} width={560} height={56} rx={12} fill="rgba(8,12,18,0.85)" stroke={codeLit(i) > 0.1 ? SLOT : DIM} strokeWidth={2} />
          <Txt x={698} y={198 + i * 90} size={22} font={mono} weight={600} anchor="start" color={mix('#c3cedd', '#ffffff', codeLit(i))} halo={false}>
            {['merged = model.merge_and_unload()', 'merged.save_pretrained(ckpt_dir)', 'model = get_peft_model(merged, lora_cfg)'][i]}
          </Txt>
        </g>
      ))}
      {disk > 0.003 && (
        <g transform={`translate(${WX + 40}, ${WY + 40})`} opacity={disk}>
          <rect x={-24} y={-24} width={48} height={48} rx={6} fill="#dfe7f0" />
          <rect x={-14} y={-24} width={28} height={16} fill="#3a4454" />
          <rect x={-16} y={4} width={32} height={18} rx={3} fill="#3a4454" />
        </g>
      )}

      {/* line 9: three ropes on W, and springs on two cells of B */}
      {ropesOp > 0.003 && (
        <g>
          {[0, 1, 2].map((i) => {
            const col = [DATA, FUNC, WEIGHT][i];
            const to: [number, number] = [WX, WY + 80 + i * 80];
            const from: [number, number] = [110, WY + 30 + i * 130];
            const tug = Math.sin(T * 3 + i) * 3 * span(T, tStill, tBut, 0.4, 0.4);
            return (
              <g key={i}>
                <Rope a={[from[0] + tug, from[1]]} b={to} sag={20} color={col} progress={ropesOp} width={7} phase={T * 0.5} />
              </g>
            );
          })}
          <Reel x={96} y={WY + 30} r={24} turn={T * 0.3} opacity={ropesOp} />
          <g opacity={ropesOp}>
            <rect x={60} y={WY + 132} width={76} height={56} rx={9} fill="rgba(20,16,36,0.9)" stroke={FUNC} strokeWidth={3} />
            <ChanceBars x={70} y={WY + 180} w={56} h={38} values={[0.9, 0.55, 0.4, 0.3, 0.2]} color={FUNC_LIT} />
            <Spring a={[96, WY + 270]} b={[96, WY + 310]} coils={4} amp={11} width={4} color={WEIGHT_LIT} />
            <rect x={78} y={WY + 308} width={36} height={18} rx={4} fill={WEIGHT} />
          </g>
          <Txt x={96} y={WY + 220} size={22} weight={700} color={FUNC_LIT} opacity={ropesOp * (1 - win(T, tWhat, 0.4))}>function</Txt>
          <Txt x={96} y={WY - 16} size={22} weight={700} color="#f3bd68" opacity={ropesOp * (1 - win(T, tWhat, 0.4))}>data</Txt>
          <Txt x={96} y={WY + 350} size={22} weight={700} color={WEIGHT_LIT} opacity={ropesOp * (1 - win(T, tWhat, 0.4))}>weights</Txt>
        </g>
      )}
      {springOp > 0.003 &&
        springCells.map((c, k) => {
          const y = WY + c * CELL + CELL / 2;
          const bad = k === 1 ? mismatch : 0;
          return (
            <g key={c} opacity={springOp}>
              <rect x={BX - 3} y={WY + c * CELL + 1} width={CELL + 6} height={CELL - 2} rx={6} fill="none" stroke={bad > 0.1 ? TROUBLE : WEIGHT_LIT} strokeWidth={3} />
              <Spring a={[BX + CELL + 4, y]} b={[BX + CELL + 64, y]} coils={4} amp={7} width={3.5} color={WEIGHT_LIT} />
              <circle cx={BX + CELL + 68} cy={y} r={6} fill="#ffd6d1" />
            </g>
          );
        })}
      {mismatch > 0.003 && (
        <g opacity={mismatch}>
          <Cross x={BX + CELL + 92} y={WY + 6 * CELL + CELL / 2} r={11} width={4} />
          <Txt x={BX + CELL + 116} y={WY + 6 * CELL + CELL / 2} size={30} weight={800} anchor="start" color="#ff8fa3">same square, new meaning</Txt>
          <Txt x={BX + CELL + 116} y={WY + 6 * CELL + CELL / 2 + 40} size={24} anchor="start" color={SOFT}>old importance, new job</Txt>
        </g>
      )}
      <Txt x={BX + CELL + 116} y={WY + 2 * CELL + CELL / 2} size={26} anchor="start" color={WEIGHT_LIT} weight={700} opacity={span(T, tStill + 1.6, tBut - 0.5, 0.4, 0.4) * springOp}>
        springs on these squares
      </Txt>
      <Txt x={BX + CELL + 116} y={WY + 2 * CELL + CELL / 2} size={26} anchor="start" color={SOFT} weight={700} opacity={span(T, tBut + 0.3, tOldImp - 0.1, 0.3, 0.3)}>
        merged: the slot is new
      </Txt>

      {/* line 10: two dimensions */}
      <Txt x={lerp(130, 1010, join)} y={lerp(70, 268, join)} size={30} weight={800} opacity={keepLab * (1 - win(T, tFold - 0.3, 0.4))}>what to keep</Txt>
      <Txt x={lerp(BX + CELL + 24, 1010, join)} y={lerp(WY + WS / 2, 312, join)} anchor={join > 0.5 ? 'middle' : 'start'} size={30} weight={800} color={SLOT} opacity={whereLab * (1 - win(T, tFold - 0.3, 0.4))}>{join > 0.5 ? '× where it is kept' : 'where it is kept'}</Txt>

      {/* line 11: fold, clear, keep, measure */}
      {foldArrow > 0.003 && (
        <g opacity={foldArrow}>
          <path d={`M${BX + 100},${WY - 60} Q${WX + WS / 2 + 60},${WY - 90} ${WX + WS / 2},${WY + 40 * foldArrow}`} fill="none" stroke={taskColor(1)} strokeWidth={6} strokeLinecap="round" />
          <Txt x={BX + 140} y={WY - 64} size={32} weight={800} color={taskColor(1)} anchor="start">fold</Txt>
        </g>
      )}
      <Txt x={BX + CELL + 30} y={WY + WS / 2} size={32} weight={800} color={SLOT} anchor="start" opacity={clearLab}>clear</Txt>
      <Txt x={WX + WS / 2} y={WY + WS + 84} size={32} weight={800} anchor="middle" opacity={keepGlow}>keep</Txt>
      {measure > 0.003 && (
        <g opacity={measure} transform={`translate(${940}, ${300})`}>
          <rect x={0} y={-22} width={240} height={44} rx={6} fill="#e8d9b0" />
          {Array.from({ length: 13 }, (_, i) => (
            <line key={i} x1={12 + i * 18} y1={-22} x2={12 + i * 18} y2={i % 2 ? -10 : -2} stroke="#5a4a2a" strokeWidth={2} />
          ))}
          <Txt x={120} y={56} size={30} weight={800}>next: measure it</Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

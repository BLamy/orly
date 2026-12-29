// The Three Anchors, chapter 2: the model block at one training update. A new task shoves it and an old memory smears;
// then the data rope (replay from a frozen copy), the function rope (compare all word chances) and the weight springs
// (Synaptic Intelligence) are tied on, and all three pull on the same update.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  CastDefs,
  Card,
  ChanceBars,
  Cross,
  DATA,
  DIM,
  ExampleTag,
  FUNC,
  FUNC_LIT,
  ICE,
  MODEL_LIT,
  ModelBlock,
  Pool,
  Reel,
  Rope,
  SLOT,
  SOFT,
  Slot,
  Snowflake,
  Spring,
  TEXT,
  TROUBLE,
  Txt,
  WEIGHT,
  WEIGHT_LIT,
  clamp01,
  lerp,
  mix,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'composecl-memory-2';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tPush = voice.on(0, 'pushes');
const tOld = voice.on(0, 'old');
const tMoves = voice.on(0, 'moves');
const tNobody = voice.on(0, 'nobody');
const tThree = voice.on(1, 'three');
const tData1 = voice.on(1, 'data');
const tFunc1 = voice.on(1, 'function');
const tWeights1 = voice.on(1, 'weights');
const tDataAnchor = voice.on(2, 'data');
const tPrev = voice.on(2, 'previous');
const tGen = voice.on(2, 'generate');
const tSeed = voice.on(2, 'dedicated');
const tGenerated = voice.at(3);
const tSoft = voice.on(3, 'soft');
const tTeacher = voice.on(3, 'frozen');
const tStores = voice.on(3, 'stores');
const tFuncAnchor = voice.at(4);
const tFrozen4 = voice.on(4, 'frozen');
const tBefore = voice.on(4, 'before');
const tCompares = voice.on(4, 'compares');
const tTrained = voice.on(4, 'trained');
const tKL = voice.at(5);
const tPenal = voice.on(5, 'penalizes');
const tCurrent = voice.on(5, 'current');
const tPreserv = voice.on(5, 'preserving');
const tWeightAnchor = voice.at(6);
const tWatches = voice.on(6, 'watches');
const tDuring = voice.on(6, 'during');
const tAccum = voice.on(6, 'accumulates');
const tBoundary = voice.on(7, 'boundary');
const tSI = voice.on(7, 'Synaptic');
const tValuable = voice.on(7, 'Valuable');
const tQuad = voice.on(7, 'quadratic');
const tBack = voice.on(7, 'back');
const tReplay = voice.at(8);
const tDistil = voice.on(8, 'Distillation');
const tSI8 = voice.on(8, 'Synaptic');
const tAdds = voice.on(9, 'adds');
const tObjective = voice.on(9, 'current-task');
const tTogether = voice.on(9, 'They');
const tRelay = voice.on(9, 'not');
const tBecause = voice.at(10);
const tDifferent = voice.on(10, 'different');
const tPreserve10 = voice.on(10, 'preserve');
const tSingle = voice.on(10, 'single');
const tHold = voice.on(11, 'hold');
const tRemain = voice.on(11, 'remaining');
const tWhere = voice.on(11, 'where');

// ── geometry ───────────────────────────────────────────────────────────────
type Box = { x: number; y: number; w: number; h: number };
const CENTER: Box = { x: 640, y: 330, w: 440, h: 270 };
const PUSHED: Box = { x: 730, y: 330, w: 440, h: 270 };
const RIGHT_SIDE: Box = { x: 950, y: 335, w: 360, h: 240 };
const GRID: Box = { x: 600, y: 322, w: 700, h: 360 };
const HOME: Box = { x: 840, y: 322, w: 400, h: 250 };
const GHOST: Box = { x: 245, y: 335, w: 260, h: 180 };

const lerpBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
const blockAt = (T: number): Box => {
  let b = lerpBox(CENTER, PUSHED, win(T, tPush, 1.6, ease.move));
  b = lerpBox(b, CENTER, win(T, voice.end(0) + 0.4, 0.9, ease.move));
  b = lerpBox(b, RIGHT_SIDE, win(T, voice.end(1) + 0.4, 1.0, ease.move));
  b = lerpBox(b, GRID, win(T, voice.end(5) + 0.5, 1.0, ease.move));
  b = lerpBox(b, HOME, win(T, voice.end(7) + 0.3, 1.1, ease.move));
  return b;
};

// the weights inside the block, during lines 6 and 7: 6 × 3 tiles
const GC = 6;
const GR = 3;
const PITCH_X = 104;
const PITCH_Y = 100;
const TILE = 42;
const tileHome = (i: number): [number, number] => {
  const c = i % GC;
  const r = Math.floor(i / GC);
  return [GRID.x - ((GC - 1) * PITCH_X) / 2 + c * PITCH_X - 14, GRID.y + 26 - ((GR - 1) * PITCH_Y) / 2 + r * PITCH_Y];
};
const TILES = Array.from({ length: GC * GR }, (_, i) => {
  const a = Math.sin(i * 7.31 + 1.7) * 1e4;
  const b = Math.sin(i * 3.97 + 0.4) * 1e4;
  const r1 = a - Math.floor(a);
  const r2 = b - Math.floor(b);
  // importance (made up for the sketch) and how far the tile travels during the task
  const omega = [0.9, 0.2, 0.55, 0.15, 0.75, 0.3, 0.25, 1.0, 0.1, 0.6, 0.35, 0.2, 0.5, 0.15, 0.8, 0.3, 0.45, 0.1][i];
  return { omega, ang: r1 * Math.PI * 2, reach: 30 + r2 * 22, curl: (r2 - 0.5) * 2.0 };
});
const tilePath = (i: number, u: number): [number, number] => {
  const t = TILES[i];
  const [hx, hy] = tileHome(i);
  const a = t.ang + t.curl * u;
  return [hx + Math.cos(a) * t.reach * u, hy + Math.sin(a) * t.reach * u * 0.8];
};

// word chances: the frozen copy's, and the trained model's drift away from it
const TEACHER = [0.3, 0.18, 0.12, 0.09, 0.08, 0.07, 0.06, 0.05, 0.03, 0.02];
const SHIFT = [-1.3, 0.9, 1.1, -0.5, 0.7, -0.8, 0.4, 0.9, -0.6, 0.5];
const student = (u: number) => {
  const raw = TEACHER.map((p, i) => p * Math.exp(u * SHIFT[i]));
  const z = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => v / z);
};
const kl = (q: number[]) => TEACHER.reduce((a, p, i) => a + p * Math.log(p / q[i]), 0);
const KL_MAX = kl(student(1));
const SOFT_TARGETS = [
  [0.42, 0.24, 0.14, 0.1, 0.06, 0.04],
  [0.35, 0.3, 0.15, 0.1, 0.06, 0.04],
  [0.5, 0.18, 0.12, 0.1, 0.06, 0.04],
];

// ropes in the second half: from the block's left face out to their icons
const ROPE_FROM = (b: Box, i: number): [number, number] => [b.x - b.w / 2, b.y - 75 + i * 75];
const ROPE_TO: [number, number][] = [
  [330, 168],
  [310, 322],
  [330, 476],
];

// cracks for line 10 (relative to the block centre)
const CRACKS: [number, number][][] = [
  [[-150, -80], [-128, -56], [-140, -30], [-112, -8], [-124, 14], [-100, 40]],
  [[-20, -40], [0, -14], [-14, 8], [10, 30], [-2, 52], [16, 80]],
  [[100, -30], [122, -6], [108, 18], [134, 40], [120, 64], [142, 92]],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Squiggles({ x, y, w, n = 3, color = '#3a4454' }: { x: number; y: number; w: number; n?: number; color?: string }) {
  return (
    <g stroke={color} strokeWidth={4} strokeLinecap="round">
      {Array.from({ length: n }, (_, i) => (
        <line key={i} x1={x - w / 2} y1={y - (n - 1) * 7 + i * 14} x2={x - w / 2 + w * (i === n - 1 ? 0.55 : 0.9)} y2={y - (n - 1) * 7 + i * 14} />
      ))}
    </g>
  );
}

/** the word-chance chart: teacher as outlines, the trained model as violet bars, the gap glowing */
function Compare({ x, y, w, h, u, show = 1, gap = 1 }: { x: number; y: number; w: number; h: number; u: number; show?: number; gap?: number }) {
  if (show <= 0.003) return null;
  const q = student(u);
  const bw = w / TEACHER.length;
  return (
    <g opacity={show}>
      <line x1={x - 6} y1={y} x2={x + w + 6} y2={y} stroke={DIM} strokeWidth={2} />
      {TEACHER.map((p, i) => {
        const hp = (p / 0.36) * h;
        const hq = (q[i] / 0.36) * h;
        const bx = x + i * bw + bw * 0.14;
        const ww = bw * 0.72;
        return (
          <g key={i}>
            <rect x={bx} y={y - hq} width={ww} height={hq} rx={3} fill={FUNC} opacity={0.9} />
            {gap > 0 && Math.abs(hq - hp) > 1 && (
              <rect x={bx - 3} y={y - Math.max(hp, hq)} width={ww + 6} height={Math.abs(hq - hp)} rx={3} fill={FUNC_LIT} opacity={0.35 * gap} />
            )}
            <rect x={bx} y={y - hp} width={ww} height={hp} rx={3} fill="none" stroke={ICE} strokeWidth={2.5} strokeDasharray="6 3" />
          </g>
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const b = blockAt(T);
  const breathe = T / 7;
  const left = b.x - b.w / 2;
  const top = b.y - b.h / 2;

  // ── line 0: the push, the old memory smears ──
  const cardIn = win(T, tPush - 0.6, 0.6, ease.move);
  const cardOp = cardIn * (1 - win(T, voice.end(0) + 0.3, 0.5));
  const pushArrow = span(T, tPush, voice.end(0) + 0.3, 0.4, 0.5);
  const smear = win(T, tOld, 2.2, ease.move);
  const greyOut = win(T, tNobody, 1.2, ease.move);
  const memOp = 1 - win(T, voice.end(0) + 0.4, 0.6);
  const OLD = [9, 10, 17, 18, 11];
  // ── line 1: three surfaces ──
  const surfOut = 1 - win(T, voice.end(1) + 0.4, 0.6, ease.move);
  const dataLit = win(T, tData1, 0.5) * surfOut;
  const funcLit = win(T, tFunc1, 0.5) * surfOut;
  const wLit = win(T, tWeights1, 0.5) * surfOut;
  // ── lines 2–3: the data anchor ──
  const ghostOp = win(T, tPrev - 0.1, 0.6) * (1 - win(T, voice.end(4) + 0.4, 0.6, ease.move));
  const ghostFrom: [number, number] = [GHOST.x + GHOST.w / 2 + 70, GHOST.y];
  const blockLeft: [number, number] = [left, b.y];
  const amberRope = win(T, tDataAnchor, 1.0, ease.draw) * (1 - win(T, voice.end(3) + 0.3, 0.7, ease.move));
  const seedOp = win(T, tSeed, 0.5) * (1 - win(T, voice.end(3) + 0.3, 0.6));
  const flow = clamp01((T - tGen) / 3.8); // cards leave the seed token one after another
  const softOp = win(T, tSoft, 0.5) * (1 - win(T, voice.end(3) + 0.3, 0.6));
  const teacherLab = win(T, tTeacher + 0.2, 0.25);
  const drawerOp = span(T, tStores, voice.end(3) + 2.2, 0.5, 0.5);
  // ── lines 4–5: the function anchor ──
  const violetRope = win(T, tFuncAnchor, 1.0, ease.draw) * (1 - win(T, voice.end(4) + 0.4, 0.6, ease.move));
  const chartsOp = win(T, tFuncAnchor + 0.4, 0.6) * (1 - win(T, voice.end(5) + 0.3, 0.6, ease.move));
  const overlay = win(T, tCompares, 1.0, ease.move);
  const grow = win(T, voice.end(4) + 0.4, 1.1, ease.move);
  const blockFade = 1 - win(T, voice.end(4) + 0.4, 0.6, ease.move) * (1 - win(T, voice.end(5) + 0.4, 0.6));
  const drift = Math.max(0, Math.sin(Math.PI * clamp01((T - tPenal) / 3.4))) * 0.95 + 0.05 * win(T, tCompares, 1);
  const q = student(drift);
  const meter = kl(q) / KL_MAX;
  // ── lines 6–7: the weights ──
  const gridOn = win(T, voice.end(5) + 0.9, 0.6) * (1 - win(T, voice.end(7) + 0.3, 0.7, ease.move));
  const eyes = clamp01((T - tWatches) / 1.4) * (1 - win(T, tBoundary, 0.5));
  const travel = win(T, tDuring, 3.4, ease.move);
  const barsGrow = win(T, tAccum, 2.2, ease.move);
  const flag = win(T, tBoundary - 0.2, 0.9, ease.move);
  const toThick = win(T, tSI, 1.4, ease.move);
  const springsOp = win(T, tValuable, 0.8);
  const pullBack = win(T, tBack, 1.2, ease.move) * 0.45;
  const formulaOp = win(T, tQuad, 0.6) * (1 - win(T, voice.end(7) + 0.3, 0.5));
  const wLabel = span(T, tWeightAnchor, tBoundary - 0.3, 0.5, 0.5);
  // ── lines 8–11: three ropes on the block ──
  const ropesIn = (i: number) => win(T, [tReplay, tDistil, tSI8][i], 0.9, ease.draw);
  const ropeLit = (i: number) => span(T, [tReplay, tDistil, tSI8][i], [tDistil, tSI8, voice.end(8) + 0.4][i], 0.4, 0.6);
  const slack = (i: number) => (i === 0 ? 0 : span(T, tBecause - 0.2, i === 1 ? tPreserve10 : tSingle, 0.5, 0.7));
  const bigWords = (i: number) => win(T, [tReplay, tDistil, tSI8][i] + 0.2, 0.5) * (1 - win(T, tAdds - 0.4, 0.5)) + win(T, tHold - 0.3, 0.6);
  const lossOp = win(T, tAdds, 0.6) * (1 - win(T, voice.end(9) + 0.4, 0.6));
  const lossBuild = clamp01((T - tAdds) / 1.4);
  const tug = span(T, tTogether, voice.end(9) + 0.3, 0.3, 0.6);
  const relayOp = win(T, tRelay, 0.4) * (1 - win(T, voice.end(9) + 0.4, 0.6));
  const updArrow = win(T, tAdds - 0.2, 0.6) * (1 - win(T, voice.end(9) + 0.4, 0.6));
  const crackOp = win(T, tDifferent, 0.6) * (1 - win(T, voice.end(10) + 0.4, 0.6));
  const sealed = (i: number) => (i === 0 ? 1 : win(T, i === 1 ? tPreserve10 : tSingle, 0.5));
  const composedOp = win(T, voice.on(10, 'composition'), 0.5) * (1 - win(T, voice.end(10) + 0.5, 0.6));
  const keepOp = win(T, tHold - 0.2, 0.6);
  const slotOp = win(T, tRemain, 0.6, ease.pop);
  const whereOp = win(T, tWhere, 0.5);

  // tiles inside the block
  const tileFn = (i: number) => {
    if (gridOn > 0.5) return null;
    if (OLD.includes(i) && memOp > 0.01) {
      const k = OLD.indexOf(i);
      const dx = smear * (18 + k * 9);
      const dy = smear * Math.sin(k * 2.1) * 12;
      return { color: mix(mix('#fff7df', '#ffffff', 0.3), '#5b6676', greyOut), dx, dy, op: 1 / 0.7, s: 1 + smear * 0.25 };
    }
    if (wLit > 0.01) return { color: mix('#3fc6c0', WEIGHT_LIT, wLit) };
    return {};
  };

  const ropeNodes: ReactNode[] = [];
  const ropeColors = [DATA, FUNC, WEIGHT];
  const ropeLitColors = ['#f3bd68', FUNC_LIT, WEIGHT_LIT];
  const showRopes = T > tReplay - 0.1;
  if (showRopes) {
    for (let i = 0; i < 3; i++) {
      const from = ROPE_FROM(b, i);
      const slk = slack(i);
      const tugPull = tug * (0.5 + 0.5 * Math.sin(T * 6)) * 6;
      const to: [number, number] = [ROPE_TO[i][0] - tugPull, ROPE_TO[i][1]];
      const sag = lerp(18, 90, slk);
      const p = ropesIn(i);
      const end: [number, number] = [lerp(from[0], to[0], 1), lerp(from[1], to[1], 1)];
      const lit = ropeLit(i);
      ropeNodes.push(
        <g key={i}>
          <Rope a={end} b={from} sag={sag} color={lit > 0.05 ? mix(ropeColors[i], ropeLitColors[i], lit) : ropeColors[i]} progress={p} width={8 + lit * 3} opacity={1 - slk * 0.55} phase={T * 0.5} />
        </g>,
      );
    }
  }
  const iconOp = (i: number) => win(T, [tReplay, tDistil, tSI8][i] + 0.6, 0.5);

  return (
    <g>
      <CastDefs id={UID} />
      <Pool id={UID} x={b.x} y={b.y + 40} r={600} />

      {/* line 0: the new task card and the push */}
      {cardOp > 0.003 && (
        <g opacity={cardOp}>
          <Card id={UID} x={lerp(-120, 150, cardIn) + (b.x - CENTER.x)} y={330} w={130} h={170}>
            <Squiggles x={lerp(-120, 150, cardIn) + (b.x - CENTER.x)} y={318} w={84} n={4} />
          </Card>
          <Txt x={lerp(-120, 150, cardIn) + (b.x - CENTER.x)} y={448} size={28} weight={700}>new task</Txt>
        </g>
      )}
      {pushArrow > 0.003 && (
        <g opacity={pushArrow}>
          <path d={`M${232 + (b.x - CENTER.x)},330 L${left - 26},330`} stroke={TEXT} strokeWidth={10} strokeLinecap="round" />
          <path d={`M${left - 46},308 L${left - 14},330 L${left - 46},352`} fill="none" stroke={TEXT} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
          <Txt x={(232 + left) / 2 + (b.x - CENTER.x) / 2} y={292} size={28} weight={700}>pushes</Txt>
        </g>
      )}

      {/* line 1: the data cards, the output chart, the weights */}
      {dataLit > 0.003 && (
        <g opacity={dataLit}>
          {[2, 1, 0].map((k) => (
            <Card key={k} id={UID} x={210 + k * 12} y={330 - k * 14} w={140} h={100} stroke={k === 0 ? DATA : undefined}>
              <Squiggles x={210 + k * 12} y={330 - k * 14} w={90} />
            </Card>
          ))}
          <Txt x={222} y={420} size={34} weight={800} color="#f3bd68">data</Txt>
        </g>
      )}
      {funcLit > 0.003 && (
        <g opacity={funcLit}>
          <ChanceBars x={b.x - 110} y={top - 18} w={220} h={70} values={TEACHER.map((p) => p / 0.3)} color={FUNC_LIT} />
          <Txt x={b.x + 140} y={top - 50} size={34} weight={800} color={FUNC_LIT} anchor="start">function</Txt>
        </g>
      )}
      <Txt x={left + b.w + 30} y={b.y + 60} size={34} weight={800} color={WEIGHT_LIT} anchor="start" opacity={wLit}>weights</Txt>

      {/* lines 2–5: the frozen copy */}
      {ghostOp > 0.003 && (
        <g opacity={ghostOp * blockFade}>
          <ModelBlock id={UID} x={GHOST.x} y={GHOST.y} w={GHOST.w} h={GHOST.h} ghost label="COPY" labelSize={28} cols={6} rows={3} breathe={0} />
          <Snowflake x={GHOST.x + GHOST.w / 2 - 22} y={GHOST.y - GHOST.h / 2 + 22} r={14} />
          <Txt x={GHOST.x} y={GHOST.y + GHOST.h / 2 + 40} size={28} weight={700} color={ICE} opacity={T < tFuncAnchor ? 1 - win(T, tTeacher, 0.25) : 1}>
            {T < tFuncAnchor ? 'frozen copy' : 'frozen copy: before this task'}
          </Txt>
          <Txt x={GHOST.x} y={GHOST.y + GHOST.h / 2 + 40} size={28} weight={700} color={ICE} opacity={T < tFuncAnchor ? teacherLab : 0}>
            teacher = frozen copy
          </Txt>
        </g>
      )}

      {/* the data rope and the generated cards */}
      <Rope a={ghostFrom} b={blockLeft} sag={26} color={DATA} progress={amberRope * (T < tPrev ? 0.45 : 1)} width={8} phase={T * 0.6} />
      <Reel x={lerp(ghostFrom[0], blockLeft[0], 0.5)} y={b.y + 14} r={24} turn={T * 0.4} opacity={amberRope > 0.2 ? clamp01(amberRope * 1.5) : 0} />
      {seedOp > 0.003 && (
        <g opacity={seedOp}>
          <rect x={ghostFrom[0] - 46} y={GHOST.y - 26} width={60} height={52} rx={12} fill="#2b2418" stroke={DATA} strokeWidth={3} />
          <path d={starPath(ghostFrom[0] - 16, GHOST.y, 15, 6.5)} fill="#ffd98a" />
          <Txt x={ghostFrom[0] + 24} y={GHOST.y + 62} size={26} weight={700} color="#f3bd68">one seed token</Txt>
        </g>
      )}
      {T > tGen && amberRope > 0.01 &&
        [0, 1, 2].map((k) => {
          const u = clamp01(flow * 1.8 - k * 0.4);
          if (u <= 0) return null;
          const pos = lerp(0.18, 0.18 + 0.22 * (k + 1), Math.min(1, u * 1.4));
          const cx = lerp(ghostFrom[0], blockLeft[0], pos);
          const cy = b.y - 92 + Math.sin(pos * Math.PI) * 10;
          const op = amberRope * clamp01(u * 3);
          return (
            <g key={k} opacity={op}>
              <Card id={UID} x={cx} y={cy} w={62} h={74} stroke={DATA}>
                <Squiggles x={cx} y={cy} w={38} n={3} />
              </Card>
              <ChanceBars x={cx - 30} y={b.y + 112} w={60} h={46} values={SOFT_TARGETS[k].map((v) => v / Math.max(...SOFT_TARGETS[k]))} color="#f3bd68" opacity={softOp} />
            </g>
          );
        })}
      <Txt x={lerp(ghostFrom[0], blockLeft[0], 0.5)} y={b.y - 160} size={26} color="#f3bd68" weight={700} opacity={win(T, tGen + 0.4, 0.5) * amberRope * (1 - softOp)}>
        generated examples
      </Txt>
      <Txt x={lerp(ghostFrom[0], blockLeft[0], 0.55)} y={b.y - 160} size={26} color={SOFT} weight={600} opacity={softOp * amberRope}>
        soft target = chances for every word
      </Txt>
      {drawerOp > 0.003 && (
        <g opacity={drawerOp}>
          <rect x={lerp(ghostFrom[0], blockLeft[0], 0.5) - 160} y={78} width={320} height={64} rx={12} fill="rgba(10,14,22,0.85)" stroke={DIM} strokeWidth={2} />
          <Txt x={lerp(ghostFrom[0], blockLeft[0], 0.5) - 14} y={111} size={26} color={TEXT} weight={700}>saved old examples:</Txt>
          <Txt x={lerp(ghostFrom[0], blockLeft[0], 0.5) + 128} y={111} size={30} color={TROUBLE} weight={800}>0</Txt>
        </g>
      )}

      {/* the function rope */}
      <Rope a={ghostFrom} b={blockLeft} sag={26} color={FUNC} progress={violetRope} width={8} phase={T * 0.6} opacity={blockFade} />

      {/* the block itself */}
      {gridOn < 0.999 && (
        <g opacity={blockFade}>
          <ModelBlock id={UID} x={b.x} y={b.y} w={b.w} h={b.h} glow={0.35 + 0.25 * Math.sin(T * 0.8) ** 2} tile={tileFn} breathe={breathe} opacity={1} labelSize={b.w > 500 ? 0.01 : 34} label={b.w > 500 ? '' : 'MODEL'} />
        </g>
      )}
      <path d={`M${left + b.w + 8},${top + b.h * 0.62} L${left + b.w + 30},${top + b.h * 0.62}`} stroke="#fff4d6" strokeWidth={2} opacity={memOp * win(T, 0.2, 0.5)} />
      <Txt x={left + b.w + 38} y={top + b.h * 0.62} size={28} weight={700} color="#fff4d6" opacity={memOp * (1 - win(T, tMoves - 0.1, 0.4))} anchor="start">
        old memory
      </Txt>
      <Txt x={left + b.w + 38} y={top + b.h * 0.62} size={26} weight={700} color={mix('#fff4d6', '#9aa3b2', greyOut)} opacity={memOp * win(T, tMoves - 0.1, 0.4)} anchor="start">
        old memory moves
      </Txt>
      <Txt x={b.x} y={b.y + b.h / 2 + 50} size={30} weight={700} color={SOFT} opacity={win(T, tNobody, 0.5) * memOp}>
        nothing told it to forget
      </Txt>

      {/* line 4: charts on top of each block, overlaid; line 5: grown big */}
      {chartsOp > 0.003 && (() => {
        const smallW = 200;
        const smallH = 70;
        const gx = lerp(GHOST.x - smallW / 2, b.x - smallW / 2, overlay);
        const gy = GHOST.y - GHOST.h / 2 - 24;
        const big = { x: 320, y: 430, w: 600, h: 300 };
        const cx = lerp(b.x - smallW / 2, big.x, grow);
        const cy = lerp(top - 24, big.y, grow);
        const cw = lerp(smallW, big.w, grow);
        const chh = lerp(smallH, big.h, grow);
        return (
          <g opacity={chartsOp}>
            {overlay < 0.999 && grow < 0.01 && <ChanceBars x={gx} y={lerp(gy, top - 24, overlay)} w={smallW} h={smallH} values={TEACHER.map((p) => p / 0.36)} color={ICE} opacity={1 - overlay} />}
            <Compare x={cx} y={cy} w={cw} h={chh} u={grow > 0 ? drift : 0.05 * overlay} show={1} gap={overlay} />
          </g>
        );
      })()}
      <Txt x={b.x} y={b.y + b.h / 2 + 44} size={28} weight={700} color={FUNC_LIT} opacity={win(T, tTrained, 0.4) * (1 - grow) * chartsOp}>
        being trained
      </Txt>
      <Txt x={(GHOST.x + b.x) / 2} y={96} size={30} weight={700} color={TEXT} opacity={win(T, tCompares + 0.2, 0.5) * (1 - grow)}>
        compare all word chances
      </Txt>
      {grow > 0.003 && (
        <g opacity={grow * chartsOp}>
          <Txt x={620} y={84} size={30} weight={700}>KL = how far apart two sets of chances are</Txt>
          <Txt x={700} y={170} size={24} color={ICE} anchor="start">dashed: frozen copy</Txt>
          <Txt x={700} y={204} size={24} color={FUNC_LIT} anchor="start">violet: being trained</Txt>
          {/* the penalty meter */}
          <rect x={1040} y={130} width={56} height={300} rx={14} fill="rgba(10,14,22,0.85)" stroke={DIM} strokeWidth={2} />
          <rect x={1048} y={422 - 284 * meter} width={40} height={284 * meter} rx={9} fill={FUNC_LIT} />
          <Txt x={1068} y={466} size={28} weight={700} color={FUNC_LIT}>penalty</Txt>
          <Txt x={620} y={480} size={26} color={SOFT} opacity={win(T, tCurrent, 0.5)}>current task's questions only</Txt>
        </g>
      )}
      <Txt x={620} y={530} size={30} weight={800} color={TEXT} opacity={win(T, tPreserv, 0.5) * chartsOp}>
        protects behavior, not examples
      </Txt>

      {/* lines 6–7: the weights, each a tile */}
      {gridOn > 0.003 && (
        <g opacity={gridOn}>
          <ModelBlock id={UID} x={b.x} y={b.y} w={b.w} h={b.h} label="" tile={() => null} glow={0.2} />
          <Txt x={b.x} y={top - 36} size={30} weight={700} opacity={wLabel}>weight = one number inside the model</Txt>
          {TILES.map((t, i) => {
            const [hx, hy] = tileHome(i);
            const uNow = travel * (1 - pullBack * t.omega);
            const [px, py] = tilePath(i, uNow);
            const trail: string[] = [];
            for (let k = 0; k <= 12; k++) {
              const [tx, ty] = tilePath(i, (uNow * k) / 12);
              trail.push(`${k ? 'L' : 'M'}${tx.toFixed(1)},${ty.toFixed(1)}`);
            }
            const barH = barsGrow * t.omega * 70 * (1 - toThick);
            const stroke = toThick * (1.5 + t.omega * 8);
            return (
              <g key={i}>
                {travel > 0.01 && <path d={trail.join(' ')} fill="none" stroke="#bff5ef" strokeWidth={2} strokeDasharray="3 4" opacity={0.7 * (1 - springsOp * 0.7)} />}
                {springsOp > 0.01 && (
                  <g opacity={springsOp}>
                    <rect x={hx - TILE / 2} y={hy - TILE / 2} width={TILE} height={TILE} rx={9} fill="none" stroke="#ffd6d1" strokeWidth={2} strokeDasharray="5 4" />
                  </g>
                )}
                <rect x={px - TILE / 2} y={py - TILE / 2} width={TILE} height={TILE} rx={9} fill={mix('#2fb9b1', '#a7f3eb', t.omega * 0.6)} opacity={0.9} stroke={WEIGHT} strokeWidth={stroke} />
                {springsOp > 0.01 && <Spring a={[hx, hy]} b={[px, py]} coils={4} amp={5 + t.omega * 5} width={1.5 + t.omega * 4.5} color="#ffb4ac" opacity={springsOp} />}
                {barH > 0.5 && <rect x={hx + TILE / 2 + 8} y={hy + TILE / 2 - barH} width={12} height={barH} rx={3} fill={WEIGHT_LIT} />}
                {eyes > 0.01 && (
                  <g opacity={clamp01(eyes * 1.6 * GC * GR - i * 1.0) * 0.9}>
                    <ellipse cx={hx} cy={hy - TILE / 2 - 14} rx={11} ry={6.5} fill="none" stroke="#e6f6ff" strokeWidth={2} />
                    <circle cx={hx + Math.sin(T * 2 + i) * 2.5} cy={hy - TILE / 2 - 14} r={3} fill="#e6f6ff" />
                  </g>
                )}
              </g>
            );
          })}
          <Txt x={b.x + b.w / 2 + 30} y={b.y - 40} size={28} weight={700} color={WEIGHT_LIT} anchor="start" opacity={win(T, tAccum + 0.6, 0.5) * (1 - win(T, tSI, 0.4))}>
            path that helped
          </Txt>
          <Txt x={b.x + b.w / 2 + 30} y={b.y} size={28} weight={700} color={WEIGHT_LIT} anchor="start" opacity={win(T, tAccum + 0.6, 0.5) * (1 - win(T, tSI, 0.4))}>
            = importance
          </Txt>
          <Txt x={b.x + b.w / 2 + 30} y={b.y - 40} size={28} weight={700} color={WEIGHT_LIT} anchor="start" opacity={win(T, tSI + 0.4, 0.5)}>
            thicker edge
          </Txt>
          <Txt x={b.x + b.w / 2 + 30} y={b.y} size={28} weight={700} color={WEIGHT_LIT} anchor="start" opacity={win(T, tSI + 0.4, 0.5)}>
            = more important
          </Txt>
          <ExampleTag x={b.x + b.w / 2 + 30} y={b.y + 60} opacity={win(T, tAccum + 0.6, 0.5)} />
          <Txt x={b.x + b.w / 2 + 30} y={b.y + 112} size={24} weight={700} color="#ffd6d1" anchor="start" opacity={springsOp}>dashed = saved value</Txt>
        </g>
      )}
      {flag > 0.003 && flag < 0.999 && gridOn > 0.01 && (
        <line x1={lerp(60, 1220, flag)} y1={90} x2={lerp(60, 1220, flag)} y2={560} stroke="#ffffff" strokeWidth={3} opacity={0.8 * gridOn} />
      )}
      <Txt x={GRID.x} y={GRID.y - GRID.h / 2 - 36} size={30} weight={800} color="#ffffff" opacity={span(T, tBoundary, tQuad - 0.2, 0.4, 0.4) * gridOn}>
        end of the task
      </Txt>
      {formulaOp > 0.003 && (
        <g opacity={formulaOp}>
          <Txt x={GRID.x} y={GRID.y - GRID.h / 2 - 36} size={32} weight={700} color={TEXT}>
            penalty = Σ importance × (weight − saved)²
          </Txt>
          <Txt x={GRID.x} y={GRID.y + GRID.h / 2 + 40} size={26} weight={600} color={SOFT} opacity={win(T, tBack, 0.5)}>
            stretched far = pulled back hard
          </Txt>
        </g>
      )}

      {/* lines 8–11: three ropes */}
      {ropeNodes}
      {showRopes && (
        <g>
          <Reel x={ROPE_TO[0][0]} y={ROPE_TO[0][1]} r={30} turn={T * 0.3} opacity={iconOp(0)} />
          <g opacity={iconOp(1)}>
            <rect x={ROPE_TO[1][0] - 50} y={ROPE_TO[1][1] - 40} width={100} height={70} rx={10} fill="rgba(20,16,36,0.9)" stroke={FUNC} strokeWidth={3} />
            <ChanceBars x={ROPE_TO[1][0] - 38} y={ROPE_TO[1][1] + 22} w={76} h={50} values={[0.9, 0.55, 0.4, 0.3, 0.2, 0.12]} color={FUNC_LIT} />
          </g>
          <g opacity={iconOp(2)}>
            <Spring a={[ROPE_TO[2][0], ROPE_TO[2][1] - 34]} b={[ROPE_TO[2][0], ROPE_TO[2][1] + 14]} coils={4} amp={12} width={4} color={WEIGHT_LIT} />
            <rect x={ROPE_TO[2][0] - 22} y={ROPE_TO[2][1] + 12} width={44} height={22} rx={5} fill={WEIGHT} />
          </g>
          <Txt x={ROPE_TO[0][0] - 52} y={ROPE_TO[0][1]} size={34} weight={800} color="#f3bd68" opacity={bigWords(0)} anchor="end">DATA</Txt>
          <Txt x={ROPE_TO[1][0] - 66} y={ROPE_TO[1][1]} size={34} weight={800} color={FUNC_LIT} opacity={bigWords(1)} anchor="end">OUTPUTS</Txt>
          <Txt x={ROPE_TO[2][0] - 40} y={ROPE_TO[2][1] - (T < tAdds ? 20 : 0)} size={34} weight={800} color={WEIGHT_LIT} opacity={bigWords(2)} anchor="end">
            {T < tAdds ? 'IMPORTANT' : 'WEIGHTS'}
          </Txt>
          <Txt x={ROPE_TO[2][0] - 40} y={ROPE_TO[2][1] + 20} size={34} weight={800} color={WEIGHT_LIT} opacity={T < tAdds ? bigWords(2) : 0} anchor="end">
            WEIGHTS
          </Txt>
        </g>
      )}

      {/* line 9: one loss, one update */}
      {lossOp > 0.003 && (
        <g opacity={lossOp}>
          <Txt x={286} y={84} size={30} weight={700} anchor="end">loss =</Txt>
          {[
            { c: MODEL_LIT, w: 'new task' },
            { c: DATA, w: 'data' },
            { c: FUNC, w: 'function' },
            { c: WEIGHT, w: 'weights' },
          ].map((seg, i) => {
            const u = clamp01(lossBuild * 4 - i);
            return (
              <g key={i} opacity={u}>
                <rect x={300 + i * 172} y={62} width={168 * u} height={46} rx={10} fill={seg.c} />
                <Txt x={300 + i * 172 + 84} y={86} size={24} weight={800} color="#10151d" halo={false}>{seg.w}</Txt>
              </g>
            );
          })}
        </g>
      )}
      {updArrow > 0.003 && (
        <g opacity={updArrow}>
          {(() => {
            const len = 150 - tug * 50;
            const x0 = HOME.x + HOME.w / 2 + 20;
            return (
              <g>
                <path d={`M${x0},${HOME.y} L${x0 + len},${HOME.y}`} stroke={MODEL_LIT} strokeWidth={14} strokeLinecap="round" />
                <path d={`M${x0 + len - 22},${HOME.y - 24} L${x0 + len + 6},${HOME.y} L${x0 + len - 22},${HOME.y + 24}`} fill="none" stroke={MODEL_LIT} strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" />
                <Txt x={x0 + 80} y={HOME.y - 44} size={28} weight={700} color={MODEL_LIT}>update</Txt>
              </g>
            );
          })()}
          <Txt x={HOME.x} y={HOME.y + HOME.h / 2 + 46} size={28} weight={700} opacity={win(T, tTogether, 0.4)}>all at once, one update</Txt>
        </g>
      )}
      {relayOp > 0.003 && (
        <g opacity={relayOp}>
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={1070 + k * 60} cy={430} r={13} fill={[DATA, FUNC, WEIGHT][k]} />
          ))}
          <path d="M1086,430 L1112,430 M1146,430 L1172,430" stroke={SOFT} strokeWidth={3} />
          <Cross x={1130} y={430} r={30} width={5} />
          <Txt x={1130} y={478} size={26} weight={700} color={SOFT}>not a relay</Txt>
        </g>
      )}

      {/* line 10: cracks, sealed by their own ropes */}
      {crackOp > 0.003 &&
        CRACKS.map((pts, i) => {
          const sl = sealed(i);
          const d = pts.map(([x, y], k) => `${k ? 'L' : 'M'}${HOME.x + x},${HOME.y + y}`).join(' ');
          const color = [DATA, FUNC_LIT, WEIGHT_LIT][i];
          const end = pts[pts.length - 1];
          return (
            <g key={i} opacity={crackOp}>
              <path d={d} fill="none" stroke="#0a0f16" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
              <path d={d} fill="none" stroke={mix('#9aa3b2', color, sl)} strokeWidth={3 + sl * 2} strokeLinecap="round" strokeLinejoin="round" />
              {sl < 0.95 &&
                [0, 1, 2, 3, 4].map((k) => {
                  const ph = (T * 0.7 + k / 5) % 1;
                  return <circle key={k} cx={HOME.x + end[0] + ph * 70 + k * 3} cy={HOME.y + end[1] + ph * 46 - k * 4} r={4 - ph * 2} fill="#aab3c2" opacity={(1 - ph) * (1 - sl)} />;
                })}
            </g>
          );
        })}
      <Txt x={HOME.x} y={HOME.y + HOME.h / 2 + 46} size={28} weight={700} opacity={composedOp}>
        in the paper: composed beats any one, 100 tasks
      </Txt>

      {/* line 11: what to keep, and where? */}
      <Txt x={490} y={112} size={34} weight={800} opacity={keepOp}>what to keep</Txt>
      {slotOp > 0.003 && (
        <g>
          <path d={`M${HOME.x + HOME.w / 2},${HOME.y - 60} L${HOME.x + HOME.w / 2 + 34},${HOME.y - 60} M${HOME.x + HOME.w / 2},${HOME.y + 60} L${HOME.x + HOME.w / 2 + 34},${HOME.y + 60}`} stroke={SLOT} strokeWidth={4} opacity={slotOp} />
          <Slot x={HOME.x + HOME.w / 2 + 56} y={HOME.y} w={44} h={230} opacity={slotOp} glow={0.5 + 0.3 * Math.sin(T * 2)} />
          <Txt x={HOME.x + HOME.w / 2 + 56} y={HOME.y + 4} size={40} weight={800} color={SLOT} opacity={slotOp}>?</Txt>
        </g>
      )}
      <Txt x={HOME.x + 60} y={HOME.y + HOME.h / 2 + 50} size={30} weight={700} color={SLOT} opacity={whereOp}>
        where does the new update go?
      </Txt>
    </g>
  );
}

function starPath(cx: number, cy: number, R: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r : R;
    pts.push(`${i ? 'L' : 'M'}${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
  }
  return pts.join(' ') + 'Z';
}

export const vizScene = () => scene;

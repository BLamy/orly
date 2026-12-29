// The Three Anchors, chapter 1: one example card becomes a tape of 100 tasks, the tape folds into the triangular
// accuracy matrix, and the matrix is read: a row, the diagonal, the last row, forgetting, and naive's 1.2%.
import { CanvasLayer, Timeline, ease, voiceTrack } from '../../core';
import type { ReactNode } from "react";
import type { SceneState } from "../../core";
import recording from './chapter-1.voice.json';
import {
  ANCHORS,
  BraceH,
  CARD,
  CastDefs,
  Card,
  Cross,
  DIM,
  ExampleTag,
  MODEL_LIT,
  ModelBlock,
  Pool,
  Rope,
  SOFT,
  TEXT,
  TROUBLE,
  Txt,
  clamp01,
  lerp,
  mix,
  mono,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'composecl-memory-1';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tLearn = voice.on(0, 'one');
const tKeep = voice.on(0, 'then');
const tFirst = voice.on(0, 'first');
const t99 = voice.on(0, 'ninety-nine');
const t100 = voice.on(1, 'one-hundred-task');
const tSeq = voice.on(1, 'learned');
const tNoOld = voice.on(1, 'no');
const tQ = voice.on(2, 'receives');
const tNoLabel = voice.on(2, 'No');
const tWhich = voice.on(2, 'which');
const tThree = voice.at(3);
const tSym = voice.on(3, 'random');
const tInv = voice.on(3, 'invented');
const tReal = voice.on(3, 'questions');
const tFail = voice.on(3, 'failed');
const tEvery = voice.at(4);
const tEval = voice.on(4, 'evaluation');
const tFold = voice.on(4, 'folds');
const tAcc = voice.on(4, 'accuracy');
const tRow = voice.at(5);
const tCkpt = voice.on(5, 'current');
const tSeen = voice.on(5, 'every');
const tDiag = voice.on(6, 'diagonal');
const tImm = voice.on(6, 'immediate');
const tBright = voice.on(6, 'Bright');
const tFinal = voice.on(7, 'final');
const tMean = voice.on(7, 'mean');
const tRet = voice.on(7, 'final retention');
const tSame = voice.at(8);
const tForget = voice.on(8, 'forgetting');
const tBest = voice.on(8, 'best');
const tWith = voice.on(8, 'with');
const tNaive = voice.at(9);
const tNothing = voice.on(9, 'almost');
const tOne = voice.on(9, 'One');
const tTime = voice.on(9, 'time');
const tSharp = voice.on(10, 'sharper');
const tProt = voice.on(10, 'protections');
const tDiff = voice.on(10, 'different');
const tParts = voice.on(10, 'parts');
const tWhat = voice.on(10, 'what');
const tWork = voice.on(10, 'work');

// ── geometry ───────────────────────────────────────────────────────────────
const N = 100;
// the tape, wide, across the top
const TAPE_X = (k: number) => 95 + (k - 1) * 11; // k = 1..100
const TAPE_Y = 175;
const TAPE_W = 8;
const TAPE_H = 54;
// three stacked tapes in line 3
const LANE_Y = [175, 295, 415];
// the matrix, square cells, centred a little right
const MX = 440;
const MY = 66;
const C = 4.3;
const cellX = (j: number) => MX + (j - 1) * C; // left edge of column j
const cellY = (t: number) => MY + (t - 1) * C; // top edge of row t
// the wide staircase before the fold
const WX = (j: number) => TAPE_X(j) - 5;
const WY = (t: number) => 222 + (t - 1) * 3.4;
// the model, during the tape lines
const MODEL_X = 640;
const MODEL_Y = 410;

// ── the sketch of the matrix (shading is a sketch, not data) ───────────────
const NOISE = Array.from({ length: N * N }, (_, i) => {
  const v = Math.sin(i * 91.7 + 3.3) * 15731.7;
  return v - Math.floor(v);
});
/** accuracy of row t (after task t) on task j, for a forgetting time-scale tau (in tasks) */
const acc = (t: number, j: number, tau: number) => {
  const age = t - j;
  if (age === 0) return 0.97 + 0.03 * NOISE[t * N + j];
  return Math.exp(-age / tau) * (0.9 + 0.1 * NOISE[t * N + j]);
};
const TAU_SKETCH = 22;
const TAU_NAIVE = 0.45;

const ROW_T = 60; // the row that is read in line 5
const COL_J = 7; // the column whose drop is drawn in line 8
const OTHER_COLS = [25, 45, 65, 85];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** how many result rows have dropped under the tape */
const rowsAt = (T: number) => N * Math.pow(clamp01((T - 36.6) / (tFold - 36.6)), 2.4);
const foldAt = (T: number) => win(T, tFold, 1.4, ease.move);
const tauAt = (T: number) => {
  const u = win(T, tNaive + 0.5, 2.6, ease.move);
  return Math.exp(lerp(Math.log(TAU_SKETCH), Math.log(TAU_NAIVE), u));
};

function drawCells(ctx: CanvasRenderingContext2D, T: number) {
  const rows = rowsAt(T);
  if (rows <= 0) return;
  const fold = foldAt(T);
  const tau = tauAt(T);
  // focus lights
  const band = span(T, tRow, voice.end(5) + 0.5, 0.5, 0.6); // line 5: row 60
  const sweep = clamp01((T - tSeen) / 1.3);
  const diagLit = Math.max(span(T, tDiag, tFinal - 0.4, 0.6, 0.6), span(T, tSame + 0.2, tNaive - 0.2, 0.6, 0.6));
  const lastLit = win(T, tFinal, 0.6);
  const colLit = span(T, tForget, tNaive - 0.2, 0.8, 0.5);
  const wave = (T * 9) % 150; // a slow glint running down the diagonal, all chapter
  for (let t = 1; t <= N; t++) {
    const drop = clamp01((rows - (t - 1)) / 1.2);
    if (drop <= 0) break;
    const y0 = lerp(TAPE_Y, WY(t), ease.enter(drop));
    const y = lerp(y0, cellY(t), fold);
    const h = lerp(3, C - 0.45, fold);
    for (let j = 1; j <= t; j++) {
      const x = lerp(WX(j), cellX(j), fold);
      const w = lerp(10, C - 0.45, fold);
      let v = acc(t, j, tau);
      let a = drop;
      // focus: line 5 dims all but row 60, which lights left to right
      if (band > 0) {
        if (t === ROW_T) v = Math.max(v, 0.25 + 0.75 * clamp01(sweep * 1.2 * t - j + 1) * (j <= t ? 1 : 0));
        else a *= 1 - 0.6 * band;
      }
      if (diagLit > 0 && t !== j) a *= 1 - 0.35 * diagLit;
      if (t === j) v = Math.min(1, v + 0.25 * Math.exp(-((t - wave) ** 2) / 30));
      let col = mix('#17414b', '#8ff8ea', Math.pow(v, 0.8));
      if (t === j) col = mix(col, '#f4fffd', 0.35 + 0.4 * diagLit);
      if (t === N && lastLit > 0) col = mix(col, '#ffffff', 0.12 * lastLit);
      if (colLit > 0 && j === COL_J && t > j) col = mix(col, TROUBLE, colLit * (0.35 + 0.55 * ((t - j) / (N - j))));
      ctx.globalAlpha = a;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    }
  }
  ctx.globalAlpha = 1;
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const fold = foldAt(T);
  const breathe = T / 6;

  // ── phase A: the model and the tape ──
  const modelOp = 1 - win(T, voice.end(2) + 0.5, 0.6, ease.move);
  const learnGlow = span(T, tLearn, tKeep + 0.6, 0.4, 0.8) * 0.9 + 0.25;
  // the example card: slides in, is learned, then shrinks into slot 1 of the tape
  const cardIn = win(T, 0, 0.9, ease.move);
  const cardShrink = win(T, tKeep, 0.7, ease.move);
  const exX = lerp(lerp(-260, 640, cardIn), TAPE_X(1), cardShrink);
  const exW = lerp(440, TAPE_W, cardShrink);
  const exH = lerp(150, TAPE_H, cardShrink);
  const exText = 1 - win(T, tKeep, 0.3);
  const beam = span(T, tLearn, tKeep, 0.35, 0.4);
  // tape cards appear one by one after "then keep teaching"
  const built = clamp01((T - (tKeep + 0.3)) / 1.35) * N;
  const headK = Math.max(1, Math.min(N, Math.ceil(built)));
  const counterOp = span(T, tKeep + 0.3, tFirst, 0.2, 0.4);
  // the marker walking the tape in line 1
  const walk = clamp01((T - tSeq) / 2.4);
  const walkK = 1 + walk * (N - 1);
  const walkOp = span(T, tSeq, tSeq + 2.6, 0.2, 0.4);
  const reseal = win(T, tThree, 0.8);
  // lanes in line 3
  const split = win(T, tThree, 1.0, ease.move) * (1 - win(T, voice.end(3) + 0.4, 0.8, ease.move));
  const laneOp = (i: number) => (i === 0 ? 1 : split);
  // the wave of 99 later tasks
  const wave99 = clamp01((T - t99) / 1.6);
  // doors flicker in line 2
  const flicker = span(T, tWhich, voice.end(2) + 0.3, 0.3, 0.5);
  const tapeVisible = T >= tKeep && T < tFold + 1.6;

  const tapeCards: ReactNode[] = [];
  if (tapeVisible) {
    for (let lane = 0; lane < 3; lane++) {
      const lo = laneOp(lane);
      if (lo <= 0.003) continue;
      const ly = lane === 0 ? TAPE_Y : lerp(TAPE_Y, LANE_Y[lane], split);
      for (let k = lane === 0 ? 2 : 1; k <= N; k++) {
        if (k > built + 0.5) break;
        const appear = clamp01(built - k + 1);
        let x = TAPE_X(k);
        let y = ly;
        let w = TAPE_W;
        let h = TAPE_H;
        if (lane === 0 && fold > 0) {
          x = lerp(x, cellX(k) + C / 2, fold);
          y = lerp(y, MY - 12, fold);
          w = lerp(w, C - 0.9, fold);
          h = lerp(h, 12, fold);
        }
        const pass = lane === 0 && k > 1 ? clamp01((wave99 * 99 * 1.2 - (k - 2)) / 6) : 0;
        const lift = lane === 0 && k > 1 ? Math.sin(Math.PI * pass) * 10 : 0;
        let dim = lane === 0 ? clamp01((walkK - k) / 2) * (T < tThree ? 1 : 1 - reseal) * 0.85 : 0;
        if (flicker > 0) dim = Math.max(dim, flicker * (0.5 + 0.5 * Math.sin(T * 9 + k * 1.7)) * 0.8);
        tapeCards.push(<Card key={`${lane}-${k}`} id={UID} x={x} y={y - lift + (1 - appear) * -20} w={w} h={h} opacity={appear * lo} dim={dim} />);
      }
    }
  }
  // card 1 (the example card itself, in the tape)
  const c1Dim = clamp01((walkK - 1) / 2) * walkOp * 0.85 + (T > tSeq + 2.4 && T < tThree ? 0.85 : 0) * (1 - reseal);
  const c1X = fold > 0 ? lerp(TAPE_X(1), cellX(1) + C / 2, fold) : exX;
  const c1Y = fold > 0 ? lerp(TAPE_Y, MY - 12, fold) : TAPE_Y;
  const c1W = fold > 0 ? lerp(TAPE_W, C - 0.9, fold) : exW;
  const c1H = fold > 0 ? lerp(TAPE_H, 12, fold) : exH;
  const c1Flick = T > t99 && T < t99 + 1.8 ? 0.35 * Math.abs(Math.sin((T - t99) * 14)) * (1 - wave99 * 0.4) : 0;
  const ring1 = span(T, tFirst, t100, 0.4, 0.6);
  const brace99 = span(T, t99, t100, 0.4, 0.4);
  const brace100 = span(T, t100, voice.end(1) + 1.0, 0.5, 0.6);
  const oldGone = span(T, tNoOld, tQ + 0.3, 0.4, 0.6);

  // the test in line 2
  const testIn = win(T, tQ - 0.1, 0.8, ease.move);
  const testOp = testIn * (1 - win(T, voice.end(2) + 0.4, 0.5, ease.move));
  const tagFall = win(T, tNoLabel, 1.1, ease.move);
  const tx = lerp(-200, 258, testIn);
  const ty = MODEL_Y;

  // lanes' labels and the five tries
  const labOp = (at: number) => span(T, at, voice.end(3) + 0.4, 0.5, 0.5);
  const tries = clamp01((T - tFail) / 0.8);
  const triesOp = span(T, tFail, tEval - 0.2, 0.3, 0.5);

  // ── phase B: the matrix ──
  const matOp = T >= 36.6 ? 1 : 0;
  const axisOp = win(T, tFold + 1.0, 0.6);
  const accLab = win(T, tAcc, 0.5);
  const sketchOp = win(T, tEval, 0.5);
  const askedOp = span(T, tFold + 1.0, tDiag - 0.4, 0.6, 0.5);
  const accOp = accLab * (1 - win(T, tImm - 0.4, 0.5, ease.move) * (1 - win(T, tSame, 0.6))) * (1 - win(T, tSharp - 0.3, 0.6, ease.move));
  const bandOp = span(T, tRow, voice.end(5) + 0.4, 0.5, 0.6);
  const snapOp = span(T, tCkpt, voice.end(5) + 0.4, 0.5, 0.6);
  const seenOp = span(T, tSeen, voice.end(5) + 0.4, 0.5, 0.6);
  const diagDraw = win(T, tDiag, 1.2, ease.draw) * (1 - win(T, tFinal - 0.5, 0.6, ease.move));
  const diagAgain = span(T, tSame + 0.2, tNaive - 0.2, 0.7, 0.5);
  const diagLabel = span(T, tImm, tFinal - 0.6, 0.5, 0.5);
  const lens = span(T, tImm, tFinal - 0.8, 0.7, 0.6);
  const onceOp = span(T, tBright, tFinal - 0.8, 0.5, 0.6);
  const lastBand = win(T, tFinal, 0.6);
  const lastBandHot = 1 - 0.55 * win(T, tSame, 1);
  const funnel = span(T, tMean, tSame + 0.4, 0.8, 0.6);
  const boxOp = span(T, tMean + 0.2, tNaive + 0.2, 0.6, 0.5);
  const boxText2 = win(T, tForget, 0.5); // "mean …" → "forgetting = best − final"
  const arrow7 = win(T, tForget, 1.0, ease.draw) * (1 - win(T, tNaive - 0.2, 0.5, ease.move));
  const bestOp = span(T, tBest, tNaive - 0.2, 0.4, 0.5);
  const others = clamp01((T - tWith) / 1.0) * (1 - win(T, tNaive - 0.2, 0.5, ease.move));
  const naiveOp = win(T, tNaive, 0.5) * (1 - win(T, tSharp, 0.6, ease.move));
  const numOp = win(T, tNothing, 0.5);
  const numMove = win(T, tSharp, 1.0, ease.move);
  const chipsIn = (i: number) => win(T, tOne + i * 0.35, 0.5, ease.pop);
  const chipPoke = (i: number) => span(T, tOne + 0.3 + i * 0.4, tOne + 1.1 + i * 0.4, 0.25, 0.4);
  const aloneOp = win(T, tTime, 0.5) * (1 - win(T, tSharp, 0.6, ease.move));
  const ropeP = [tProt, tDiff, tParts].map((at) => win(T, at, 0.9, ease.draw));
  const knot = win(T, tWork, 0.9, ease.move);
  const qOp = win(T, voice.on(10, "which"), 0.6);
  const chipY = lerp(400, 330, numMove);

  const diagEnd: [number, number] = [cellX(N) + C, cellY(N) + C];
  const rowY = (t: number) => cellY(t) + C / 2;
  const colX = (j: number) => cellX(j) + C / 2;
  const lensX = 900;
  const lensY = 110;
  const LC = 28;

  return (
    <g>
      <CastDefs id={UID} />
      <Pool id={UID} x={640} y={330} r={620} />

      {/* ── phase A: the model ── */}
      {modelOp > 0.003 && (
        <g>
          <ModelBlock id={UID} x={MODEL_X} y={MODEL_Y} w={340} h={200} glow={learnGlow + (T > tSeq && T < tSeq + 2.5 ? 0.3 : 0)} opacity={modelOp} breathe={breathe} />
          {beam > 0.003 && (
            <path d={`M${exX},${TAPE_Y + exH / 2} L${MODEL_X},${MODEL_Y - 100}`} stroke={MODEL_LIT} strokeWidth={6} opacity={beam * 0.8} strokeLinecap="round" />
          )}
          {walkOp > 0.003 && (
            <g opacity={walkOp}>
              <path d={`M${TAPE_X(walkK)},${TAPE_Y + 32} L${MODEL_X},${MODEL_Y - 100}`} stroke={MODEL_LIT} strokeWidth={4} opacity={0.75} />
              <path d={`M${TAPE_X(walkK) - 9},${TAPE_Y + 44} l9,-12 l9,12 z`} fill={MODEL_LIT} />
            </g>
          )}
        </g>
      )}

      {/* the tape */}
      {tapeCards}
      {T < tFold + 1.6 && (
        <Card id={UID} x={c1X} y={c1Y} w={c1W} h={c1H} dim={Math.max(c1Dim, c1Flick)} stroke={ring1 > 0.01 ? `rgba(127,245,230,${ring1})` : undefined}>
          {exText > 0.01 && (
            <g opacity={exText}>
              <Txt x={c1X - exW / 2 + 28} y={TAPE_Y - 28} size={30} anchor="start" color="#1d2733" weight={700} halo={false} font={mono}>
                Q: Name of the red moon?
              </Txt>
              <Txt x={c1X - exW / 2 + 28} y={TAPE_Y + 28} size={30} anchor="start" color="#0e6b66" weight={800} halo={false} font={mono}>
                A: Brell (made up)
              </Txt>
            </g>
          )}
        </Card>
      )}
      <ExampleTag x={exX + exW / 2} y={TAPE_Y - exH / 2 - 26} anchor="end" opacity={cardIn * exText} />
      <Txt x={TAPE_X(headK)} y={TAPE_Y + 52} size={26} weight={700} color={SOFT} opacity={counterOp}>
        {`${headK}`}
      </Txt>
      <Txt x={TAPE_X(1) - 10} y={TAPE_Y + 52} size={24} anchor="start" color={MODEL_LIT} weight={700} opacity={ring1}>
        task 1
      </Txt>
      {/* 99 later tasks, then all 100 */}
      <BraceH x1={lerp(TAPE_X(2) - 4, TAPE_X(1) - 4, win(T, t100, 0.6, ease.move))} x2={TAPE_X(N) + 4} y={TAPE_Y - 34} dir={-1} opacity={Math.max(brace99, brace100)} />
      <g opacity={brace99}>
        <Txt x={640} y={TAPE_Y - 84} size={76} weight={800} anchor="end">99</Txt>
        <Txt x={656} y={TAPE_Y - 78} size={34} weight={600} anchor="start" color={SOFT}>more tasks</Txt>
      </g>
      <g opacity={brace100}>
        <Txt x={572} y={TAPE_Y - 84} size={76} weight={800} anchor="end">100</Txt>
        <Txt x={588} y={TAPE_Y - 78} size={34} weight={600} anchor="start" color={SOFT}>tasks, one after another</Txt>
      </g>
      {oldGone > 0.003 && (
        <g opacity={oldGone}>
          <g transform={`translate(${TAPE_X(6)}, ${TAPE_Y + 72})`}>
            {[0, 1, 2].map((i) => (
              <rect key={i} x={-14 + i * 4} y={-14 - i * 5} width={26} height={30} rx={4} fill="#3a4454" stroke="#8b97a8" strokeWidth={1.5} />
            ))}
            <Cross x={0} y={-6} r={16} width={4} />
          </g>
          <Txt x={TAPE_X(6) + 32} y={TAPE_Y + 68} size={28} anchor="start" color={SOFT}>
            old examples: gone
          </Txt>
        </g>
      )}

      {/* the test: question only, and the label falls off */}
      {testOp > 0.003 && (
        <g opacity={testOp}>
          <path d={`M${tx + 192},${ty} L${MODEL_X - 178},${ty}`} stroke={SOFT} strokeWidth={4} markerEnd="" opacity={0.7} />
          <path d={`M${MODEL_X - 190},${ty - 10} l12,10 l-12,10`} stroke={SOFT} strokeWidth={4} fill="none" opacity={0.7} />
          <Card id={UID} x={tx} y={ty} w={376} h={124}>
            <Txt x={tx - 164} y={ty - 24} size={27} anchor="start" color="#1d2733" weight={700} halo={false}>
              Q: Name of the red moon?
            </Txt>
            <Txt x={tx - 164} y={ty + 26} size={27} anchor="start" color="#1d2733" weight={700} halo={false}>
              A:
            </Txt>
            <rect x={tx - 124} y={ty + 12} width={200} height={28} rx={5} fill="#3a4454" />
          </Card>
          {/* the task tag, then its empty outline */}
          <rect x={tx + 96} y={ty - 96} width={86} height={34} rx={8} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="5 4" opacity={tagFall} />
          <g transform={`translate(${tx + 139 + tagFall * 40}, ${ty - 79 + tagFall * tagFall * 260}) rotate(${tagFall * 70})`} opacity={1 - win(T, tNoLabel + 0.7, 0.4)}>
            <rect x={-43} y={-17} width={86} height={34} rx={8} fill={CARD} stroke="#0e6b66" strokeWidth={2} />
            <Txt x={0} y={1} size={20} color="#0e6b66" weight={800} halo={false}>task 1</Txt>
          </g>
          <Txt x={tx - 186} y={ty - 96} size={28} anchor="start" color={TEXT} opacity={win(T, tQ + 0.3, 0.4)}>
            question only
          </Txt>
          <Txt x={tx} y={ty + 100} size={28} color={TROUBLE} weight={700} opacity={win(T, tNoLabel, 0.4)}>
            no task label
          </Txt>
          <ExampleTag x={tx - 186} y={ty - 146} />
        </g>
      )}
      <Txt x={640} y={98} size={96} weight={800} color={SOFT} opacity={flicker}>?</Txt>

      {/* three streams */}
      <Txt x={TAPE_X(1) - 4} y={LANE_Y[0] - 50} size={30} anchor="start" opacity={labOp(tSym)}>
        Symbol-QA · 10,000 pairs
      </Txt>
      <Txt x={TAPE_X(1) - 4} y={LANE_Y[1] - 50} size={30} anchor="start" opacity={labOp(tInv) * split}>
        LLM-QA · 10,000 pairs
      </Txt>
      <Txt x={TAPE_X(1) - 4} y={LANE_Y[2] - 50} size={30} anchor="start" opacity={labOp(tReal) * split}>
        Real-QA · 5,000 pairs
      </Txt>
      {triesOp > 0.003 && (
        <g opacity={triesOp}>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} opacity={clamp01(tries * 5 - i)}>
              <circle cx={TAPE_X(1) + 14 + i * 40} cy={LANE_Y[2] + 66} r={15} fill="rgba(244,63,94,0.12)" stroke={TROUBLE} strokeWidth={2} />
              <Cross x={TAPE_X(1) + 14 + i * 40} y={LANE_Y[2] + 66} r={7} width={3.5} />
            </g>
          ))}
          <Txt x={TAPE_X(1) + 214} y={LANE_Y[2] + 66} size={28} anchor="start" color={SOFT} opacity={win(T, tFail + 0.3, 0.4)}>
            kept only if the base model fails all 5 tries
          </Txt>
        </g>
      )}

      {/* ── phase B: the matrix ── */}
      {matOp > 0 && <CanvasLayer state={s} draw={(ctx) => drawCells(ctx, T)} />}
      <ExampleTag x={1185} y={110} anchor="end" text="shading: a sketch, not data" opacity={sketchOp * (1 - win(T, tFold - 0.3, 0.3))} />
      <ExampleTag x={95} y={290} text="shading: a sketch, not data" opacity={win(T, tFold + 1.2, 0.4)} />
      <g opacity={axisOp}>
        <Txt x={MX - 14} y={rowY(1) + 2} size={22} anchor="end" color={SOFT}>after task 1</Txt>
        <Txt x={MX - 14} y={rowY(N)} size={lastBand > 0 ? 22 + 6 * lastBand : 22} anchor="end" color={lastBand > 0 ? mix('#c3cedd', '#ffffff', lastBand) : SOFT} weight={lastBand > 0.5 ? 700 : 600}>
          after task 100
        </Txt>
      </g>
      <Txt x={cellX(N) + 18} y={MY - 6} size={22} anchor="start" color={SOFT} opacity={askedOp}>
        ← task asked
      </Txt>
      <Txt x={720} y={150} size={34} weight={700} opacity={accOp}>
        accuracy matrix
      </Txt>
      <Txt x={720} y={190} size={24} color={SOFT} opacity={accLab * (1 - win(T, tRow - 0.3, 0.5))}>
        100 × 100 cells
      </Txt>

      {/* line 5: one row */}
      {bandOp > 0.003 && (
        <g opacity={bandOp}>
          <rect x={MX - 6} y={cellY(ROW_T) - 4} width={ROW_T * C + 12} height={C + 8} rx={5} fill="none" stroke="#e8fbf8" strokeWidth={2.5} />
          <Txt x={770} y={rowY(ROW_T) - 4} size={32} anchor="start" weight={700}>after task t</Txt>
        </g>
      )}
      {snapOp > 0.003 && (
        <g>
          <path d={`M${cellX(ROW_T) + C + 8},${rowY(ROW_T)} L${712 - 38},${rowY(ROW_T)}`} stroke="#e8fbf8" strokeWidth={2} opacity={snapOp} />
          <ModelBlock id={UID} x={716} y={rowY(ROW_T)} w={78} h={50} label="" cols={5} rows={2} depth={5} opacity={snapOp} breathe={breathe} glow={0.4} />
        </g>
      )}
      <Txt x={770} y={rowY(ROW_T) + 40} size={26} anchor="start" color={SOFT} opacity={seenOp}>
        asks about tasks 1 to t
      </Txt>

      {/* line 6: the diagonal and the zoom lens */}
      {diagDraw > 0.003 && (
        <line x1={MX} y1={MY} x2={lerp(MX, diagEnd[0], diagDraw)} y2={lerp(MY, diagEnd[1], diagDraw)} stroke="#f4fffd" strokeWidth={3.5} strokeLinecap="round" opacity={0.95} />
      )}
      {diagAgain > 0.003 && <line x1={MX} y1={MY} x2={diagEnd[0]} y2={diagEnd[1]} stroke="#f4fffd" strokeWidth={2.5} opacity={diagAgain * 0.7} />}
      <g transform={`translate(${MX + 0.4 * N * C + 22}, ${MY + 0.4 * N * C - 22}) rotate(45)`} opacity={diagLabel}>
        <Txt x={0} y={0} size={28} weight={700}>diagonal = right after learning</Txt>
      </g>
      {lens > 0.003 && (
        <g opacity={lens}>
          <rect x={MX - 3} y={MY - 3} width={10 * C + 6} height={10 * C + 6} fill="none" stroke="#f4fffd" strokeWidth={2} />
          <path d={`M${MX + 10 * C + 3},${MY - 3} L${lensX},${lensY} M${MX + 10 * C + 3},${MY + 10 * C + 3} L${lensX},${lensY + 10 * LC}`} stroke={DIM} strokeWidth={1.5} />
          <rect x={lensX - 10} y={lensY - 10} width={10 * LC + 20} height={10 * LC + 20} rx={14} fill="rgba(8,12,18,0.92)" stroke="#e8fbf8" strokeWidth={2} />
          {Array.from({ length: 10 }, (_, t) =>
            Array.from({ length: t + 1 }, (_, j) => {
              const on = t === j;
              const appear = clamp01((T - tImm - 0.3) * 4 - (t + j) * 0.15);
              return (
                <rect
                  key={`${t}-${j}`}
                  x={lensX + j * LC + 2}
                  y={lensY + t * LC + 2}
                  width={LC - 4}
                  height={LC - 4}
                  rx={4}
                  fill={on ? '#9ffbef' : mix('#1a3540', '#3c6670', acc(t + 1, j + 1, TAU_SKETCH))}
                  opacity={appear * (on ? 1 : 0.55)}
                />
              );
            }),
          )}
          <Txt x={lensX + 5 * LC} y={lensY - 34} size={22} color={SOFT}>zoom: tasks 1 to 10 of 100</Txt>
        </g>
      )}
      <Txt x={lensX + 5 * LC} y={lensY + 10 * LC + 50} size={28} weight={700} color={TEXT} opacity={onceOp}>
        learned once ≠ remembered
      </Txt>

      {/* line 7: the last row and its mean */}
      {lastBand > 0.003 && (
        <rect x={MX - 6} y={cellY(N) - 4} width={N * C + 12} height={C + 8} rx={5} fill="none" stroke="#ffffff" strokeWidth={lerp(2, 3.5, lastBandHot)} opacity={lastBand * (0.55 + 0.45 * lastBandHot)} />
      )}
      {funnel > 0.003 && (
        <g opacity={funnel} fill="none" stroke="#e8fbf8" strokeWidth={1.5}>
          {[0, 0.25, 0.5, 0.75, 1].map((u) => (
            <path key={u} d={`M${MX + u * N * C},${cellY(N) - 6} Q${MX + u * N * C + 120},${380} ${900},${420}`} opacity={0.6} />
          ))}
        </g>
      )}
      {boxOp > 0.003 && (
        <g opacity={boxOp}>
          <rect x={900} y={380} width={310} height={84} rx={16} fill="rgba(8,12,18,0.9)" stroke="#e8fbf8" strokeWidth={2} />
          <g opacity={1 - boxText2}>
            <Txt x={1055} y={406} size={24} color={SOFT}>mean of row 100</Txt>
            <Txt x={1055} y={440} size={30} weight={700} opacity={win(T, tRet, 0.4)}>= final retention</Txt>
          </g>
          <g opacity={boxText2}>
            <Txt x={1055} y={406} size={24} color={SOFT}>forgetting</Txt>
            <Txt x={1055} y={440} size={30} weight={700}>= best − final</Txt>
          </g>
        </g>
      )}

      {/* line 8: the drop from best to final */}
      {arrow7 > 0.003 && (
        <g>
          <line x1={colX(COL_J)} y1={rowY(COL_J)} x2={colX(COL_J)} y2={lerp(rowY(COL_J), rowY(N) - 8, arrow7)} stroke={TROUBLE} strokeWidth={4} strokeLinecap="round" />
          {arrow7 > 0.95 && <path d={`M${colX(COL_J) - 9},${rowY(N) - 18} l9,12 l9,-12`} fill="none" stroke={TROUBLE} strokeWidth={4} strokeLinejoin="round" />}
        </g>
      )}
      {bestOp > 0.003 && (
        <g opacity={bestOp}>
          <circle cx={colX(COL_J)} cy={rowY(COL_J)} r={9} fill="none" stroke="#ffffff" strokeWidth={3} />
          <Txt x={colX(COL_J) + 20} y={rowY(COL_J) - 2} size={26} anchor="start" weight={700}>best</Txt>
        </g>
      )}
      {others > 0.003 &&
        OTHER_COLS.map((j, i) => {
          const u = clamp01(others * 2.2 - i * 0.35);
          if (u <= 0) return null;
          return (
            <g key={j} opacity={0.75}>
              <circle cx={colX(j)} cy={rowY(j)} r={5} fill="none" stroke="#ffffff" strokeWidth={2} opacity={u} />
              <line x1={colX(j)} y1={rowY(j) + 6} x2={colX(j)} y2={lerp(rowY(j) + 6, rowY(N) - 6, u)} stroke={TROUBLE} strokeWidth={2.5} strokeLinecap="round" />
            </g>
          );
        })}

      {/* line 9: naive, 1.2% */}
      <Txt x={1040} y={170} size={32} weight={700} opacity={naiveOp}>naive fine-tuning</Txt>
      <Txt x={lerp(1040, cellX(N) + 24, numMove)} y={lerp(262, rowY(N) + 2, numMove)} size={lerp(124, 54, numMove)} weight={800} anchor={numMove > 0.5 ? 'start' : 'middle'} opacity={numOp}>
        1.2%
      </Txt>
      <Txt x={1040} y={338} size={26} color={SOFT} opacity={numOp * naiveOp}>average final retention</Txt>
      {ANCHORS.map((a, i) => {
        const cx = 940 + i * 110;
        const op = chipsIn(i);
        if (op <= 0.003) return null;
        const poke = chipPoke(i);
        const target: [number, number] = [colX([20, 50, 80][i]), rowY(N) - 6];
        const knotPt: [number, number] = [colX(55), rowY(N) - 6];
        const end: [number, number] = [lerp(target[0], knotPt[0], knot), lerp(target[1], knotPt[1], knot)];
        return (
          <g key={a.key}>
            {poke > 0.003 && <path d={`M${cx},${chipY + 20} L${target[0]},${target[1]}`} stroke={a.color} strokeWidth={2.5} strokeDasharray="6 6" opacity={poke * 0.8} fill="none" />}
            <Rope a={[cx, chipY + 18]} b={end} sag={60 - knot * 30} color={a.color} progress={ropeP[i]} width={6} phase={T * 0.6} />
            <g opacity={op}>
              <rect x={cx - 52} y={chipY - 20} width={104} height={40} rx={20} fill="rgba(8,12,18,0.9)" stroke={a.color} strokeWidth={3} />
              <Txt x={cx} y={chipY + 1} size={22} weight={700} color={a.lit} halo={false}>{a.name}</Txt>
            </g>
          </g>
        );
      })}
      {knot > 0.05 && <circle cx={colX(55)} cy={rowY(N) - 6} r={9 * knot} fill="#f6e7c8" stroke="#3b2f1b" strokeWidth={2} />}
      <Txt x={1050} y={462} size={28} weight={700} opacity={aloneOp}>one alone: not enough</Txt>
      <g opacity={qOp}>
        <Txt x={1050} y={190} size={46} weight={800}>which protections</Txt>
        <Txt x={1050} y={248} size={46} weight={800} opacity={win(T, tWork - 0.1, 0.5)}>work together?</Txt>
      </g>
    </g>
  );
}

export const vizScene = () => scene;

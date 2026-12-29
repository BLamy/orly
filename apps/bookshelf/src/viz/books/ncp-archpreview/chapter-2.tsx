// Four Tokens Ahead, chapter 2: one concept, unrolled into a bar of 4,096 cells, is cut into 32 slices; each slice
// snaps to an amber codeword from its own codebook, the codewords join into a new bar, and prediction blends codewords
// by raw scores.
import { CanvasLayer, MathLabel, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Bead,
  CODE,
  CODE_LIT,
  CONCEPT_LIT,
  CastDefs,
  DIM,
  ExampleTag,
  SOFT,
  Stamp,
  TEXT,
  TROUBLE,
  Txt,
  bracePath,
  bump,
  clamp01,
  head,
  lerp,
  mix,
  span,
  win,
} from './cast';

const ID = 'ncp-archpreview-2';
const voice = voiceTrack(recording);

// ── the bar ─────────────────────────────────────────────────────────────────
const S = 32; // segments
const D = 128; // dimensions per segment
const SW = 35; // slice width on the stage
const BX0 = 640 - (S * SW) / 2; // 80
const BAR_H = 80;
const BAR_Y_TOP = 112; // where the bar lies for most of the chapter
const BAR_Y_MID = 236; // where it lies in the closing line
const BAR_H_MID = 136;
const BAR_Y_BIG = 168; // where it lies while it is being cut
const BAR_H_BIG = 176;
const COLS = 8;
const ROWS = 16;
const K = 12; // the segment whose codebook is opened
const sliceX = (j: number, gap: number) => BX0 + j * SW + gap * 1.5;
const SLICE_CX = (j: number) => BX0 + j * SW + SW / 2;

// made-up values for the concept (an example), and the codewords it snaps to
const rand = mulberry32(2026);
const g = gaussian(rand);
const VAL: number[] = Array.from({ length: S * D }, () => Math.max(-1, Math.min(1, g() * 0.5)));
const QVAL: number[] = VAL.map((v) => Math.max(-1, Math.min(1, Math.round(v * 2.2) / 2.2 + g() * 0.05)));
const green = (v: number) => mix('#0d2410', '#c8f2bc', clamp01((v + 1) / 2));
const amber = (v: number) => mix('#2a1a05', '#f8d690', clamp01((v + 1) / 2));

// the open codebook: 128 entries laid out 16 × 8, with a nearest one and raw scores
const GRID_X = 360;
const GRID_Y = 304;
const GC = 16;
const GR = 8;
const GPX = 35;
const GPY = 21;
const NEAREST = 37;
const WINNER = 9;
const chipPos = (i: number) => ({ x: GRID_X + (i % GC) * GPX, y: GRID_Y + Math.floor(i / GC) * GPY });
const CHIP_TONE: number[] = Array.from({ length: GC * GR }, () => 0.75 + rand() * 0.25);
const SCORES: number[] = Array.from({ length: GC * GR }, () => Math.max(-1, Math.min(1, g() * 0.42)));
const BAR_BASE = 382;
const BAR_X0 = 336;
const BAR_DX = 5.4;
const scoreX = (i: number) => BAR_X0 + i * BAR_DX;
const PIECE_X = 1076;

// the field of line 0
const DOTS = Array.from({ length: 220 }, () => ({ x: 170 + rand() * 940, y: 90 + rand() * 400 }));
const LATTICE = DOTS.map((d) => ({ x: 190 + Math.round((d.x - 190) / 75) * 75, y: 110 + Math.round((d.y - 110) / 64) * 64 }));
const JUMPS = Array.from({ length: 12 }, () => Math.floor(rand() * DOTS.length));

// the wall of line 6: one monolithic table, far too big
const WALL_ROWS = 17;
const WALL_X = 640;
const WALL_Y = 330;
const WALL_COLS = 92;
const WALL_TONE: number[] = Array.from({ length: WALL_ROWS * WALL_COLS }, () => rand());

// ── times ───────────────────────────────────────────────────────────────────
const t = {
  drift: voice.on(0, 'drift'),
  anywhere: voice.on(0, 'anywhere'),
  nextTarget: voice.on(0, 'next target'),
  e0: voice.end(0),
  vocab: voice.on(1, 'vocabulary'),
  split: voice.on(1, 'splitting'),
  four: voice.on(1, 'four'),
  equal: voice.on(1, 'equal'),
  e1: voice.end(1),
  seg: voice.on(2, 'thirty-two'),
  w128: voice.on(2, 'one hundred'),
  dims: voice.on(2, 'dimensions'),
  e2: voice.end(2),
  codebook: voice.on(3, 'codebook'),
  e128: voice.on(3, 'one hundred'),
  entries: voice.on(3, 'entries'),
  e3: voice.end(3),
  quant: voice.on(4, 'quantization'),
  nearest: voice.on(4, 'nearest'),
  light: voice.on(4, 'light'),
  e4: voice.end(4),
  concat: voice.on(5, 'concatenate'),
  snaps: voice.on(5, 'snaps'),
  vocab5: voice.on(5, 'vocabulary'),
  e5: voice.end(5),
  choices: voice.on(6, 'thirty-two'),
  enormous: voice.on(6, 'enormous'),
  impossible: voice.on(6, 'impossible'),
  e6: voice.end(6),
  l7: voice.at(7),
  winner: voice.on(7, 'hard winner'),
  headW: voice.on(7, 'linear head'),
  scores: voice.on(7, 'scores every'),
  released: voice.on(7, 'released'),
  raw: voice.on(7, 'raw scores'),
  e7: voice.end(7),
  adds: voice.on(8, 'adds'),
  scaled: voice.on(8, 'scaled'),
  rawScore: voice.on(8, 'raw score'),
  noLonger: voice.on(8, 'no longer'),
  e8: voice.end(8),
  l9: voice.at(9),
  books: voice.on(9, 'product codebooks'),
  heads: voice.on(9, 'prediction heads'),
  explicit: voice.on(9, 'explicit'),
  e9: voice.end(9),
  l10: voice.at(10),
  sSplit: voice.on(10, 'split'),
  sSelect: voice.on(10, 'select'),
  sJoin: voice.on(10, 'concatenate'),
  sBlend: voice.on(10, 'blend'),
  item: voice.on(10, 'predictable'),
  dur: voice.duration,
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, t.dur, { at: 0, dur: t.dur, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── shared progressions (pure functions of the clock) ───────────────────────
const P = (T: number) => {
  const unroll = win(T, t.split - 0.05, 1.3, ease.move);
  const cutP = win(T, t.equal - 0.1, 1.6, ease.linear);
  const gap = win(T, t.seg - 0.05, 0.6, ease.move) * (1 - win(T, t.sJoin - 0.05, 0.6, ease.move)) + bump(T, t.sSplit, 0.9) * 1.2;
  const selectAt = (j: number) => t.light - 0.05 + Math.floor(j / 8) * 0.32 + (j % 8) * 0.035;
  const travel = (j: number) => win(T, t.concat - 0.05 + j * 0.03, 0.9, ease.move);
  const settle = (j: number) => win(T, t.concat + 0.8 + j * 0.03, 0.4);
  const snap = win(T, t.snaps - 0.1, 0.45, ease.pop);
  const toMid = win(T, t.l10, 1.2, ease.move);
  const toTop = win(T, t.codebook - 0.45, 0.9, ease.move);
  const barY = lerp(lerp(BAR_Y_BIG, BAR_Y_TOP, toTop), BAR_Y_MID, toMid);
  const barH = lerp(lerp(BAR_H_BIG, BAR_H, toTop), BAR_H_MID, toMid);
  const greenAgain = win(T, t.item - 0.05, 1.0, ease.move);
  const wall = win(T, t.enormous - 0.05, 2.2, ease.linear);
  const wallA = span(T, t.enormous - 0.05, t.l7 - 0.2, 0.3, 0.5);
  return { unroll, cutP, gap, selectAt, travel, settle, snap, barY, barH, greenAgain, wall, wallA };
};

function drawCanvas(ctx: CanvasRenderingContext2D, s: SceneState) {
  const T = s.get(scene.clock);
  const p = P(T);
  if (p.unroll > 0) {
    const w = S * SW * p.unroll;
    const left = 640 - w / 2;
    const cw = SW / COLS;
    const ch = p.barH / ROWS;
    for (let j = 0; j < S; j++) {
      const sx = lerp(left + (j * SW) * p.unroll, sliceX(j, p.gap), p.unroll);
      const quant = p.snap; // the top bar becomes the quantized concept on the snap
      const blend = bump(T, t.sBlend, 1.0);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const d = j * D + r * COLS + c;
          const shimmer = 0.06 * Math.sin(T * 1.6 + d * 0.13) + blend * 0.25 * Math.sin(T * 9 + d * 0.31);
          const v = lerp(VAL[d], QVAL[d], quant) + shimmer;
          let col = quant > 0.5 ? amber(v) : green(v);
          if (p.greenAgain > 0) col = mix(col, green(v), p.greenAgain);
          const flash = T > p.selectAt(j) ? bump(T, p.selectAt(j), 0.5) : 0;
          const sel = bump(T, t.sSelect + j * 0.02, 0.6);
          if (flash + sel > 0.01) col = mix(col, '#ffe7a8', 0.6 * Math.min(1, flash + sel));
          ctx.fillStyle = col;
          ctx.fillRect(sx + c * cw * p.unroll + 0.4, p.barY + r * ch + 0.4, cw * p.unroll - 0.8, ch - 0.8);
        }
      }
    }
  }
  // the new bar of joined codewords (line 5), before it snaps onto the concept
  if (T > t.concat && p.snap < 1) {
    const cw = SW / COLS;
    const ch = BAR_H / ROWS;
    const y = lerp(300, BAR_Y_TOP, p.snap);
    for (let j = 0; j < S; j++) {
      const k = p.settle(j);
      if (k <= 0) continue;
      ctx.globalAlpha = k;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const d = j * D + r * COLS + c;
          ctx.fillStyle = amber(QVAL[d]);
          ctx.fillRect(sliceX(j, p.gap) + c * cw + 0.4, y + r * ch + 0.4, cw - 0.8, ch - 0.8);
        }
      }
      ctx.globalAlpha = 1;
    }
  }
  // the monolithic table (line 6), running off the stage
  if (p.wallA > 0.01) {
    const trouble = win(T, t.impossible - 0.05, 0.6);
    for (let r = 0; r < WALL_ROWS; r++) {
      for (let c = 0; c < WALL_COLS; c++) {
        const u = clamp01(p.wall * 110 - c);
        if (u <= 0) continue;
        const tone = WALL_TONE[r * WALL_COLS + c];
        ctx.globalAlpha = p.wallA * u * (0.35 + 0.5 * tone);
        ctx.fillStyle = mix(CODE, TROUBLE, trouble * 0.85);
        ctx.fillRect(WALL_X + c * 8.6, WALL_Y + r * 10, 6.6, 7.8);
      }
    }
    ctx.globalAlpha = 1;
  }
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const p = P(T);

  // ── line 0: a bead drifting in an open field ──
  const fieldA = 1 - win(T, t.split - 0.1, 0.7, ease.move);
  const toLattice = win(T, t.vocab - 0.05, 0.9, ease.move);
  const bx = 640 + 300 * Math.sin(0.62 * T + 0.4);
  const by = 290 + 110 * Math.sin(0.93 * T);
  // after the vocabulary arrives the bead hops to its nearest lattice point, then flies to the bar
  const lx = 190 + Math.round((bx - 190) / 75) * 75;
  const ly = 110 + Math.round((by - 110) / 64) * 64;
  const beadX0 = lerp(bx, lx, toLattice);
  const beadY0 = lerp(by, ly, toLattice);
  const toBar = win(T, t.split - 0.6, 0.6, ease.move);
  const beadX = lerp(beadX0, 640, toBar);
  const beadY = lerp(beadY0, BAR_Y_BIG + BAR_H_BIG / 2, toBar);
  const beadR = 62 * (1 - p.unroll);
  const jumpI = Math.max(0, Math.floor((T - t.nextTarget) / 0.5));
  const jumpF = (T - t.nextTarget) / 0.5 - jumpI;
  const jd = DOTS[JUMPS[jumpI % JUMPS.length]];
  const ringA = span(T, t.nextTarget - 0.05, t.vocab, 0.3, 0.5);

  // ── lines 1–2 ──
  const cutLines = Math.floor(p.cutP * 31.999);
  const segA = win(T, t.seg - 0.05, 0.5);

  // ── line 3–4: stacks and the open codebook ──
  const stacksA = win(T, t.codebook - 0.05, 0.6) * (1 - win(T, t.l10 - 0.2, 0.7, ease.move));
  // while one codebook is studied (lines 7–8) only its own stack stays
  const othersA = 1 - span(T, t.l7 - 0.1, t.l9 - 0.1, 0.5, 0.5);
  const stackY = 226;
  const gridA = span(T, t.codebook + 0.35, t.concat - 0.1, 0.6, 0.4) + span(T, t.l7 - 0.05, t.l9 - 0.1, 0.5, 0.5);
  const morph = win(T, t.scores - 0.05, 1.1, ease.move); // chips → score bars
  const threadU = win(T, t.nearest - 0.1, 0.7, ease.draw);
  const threadA = span(T, t.nearest - 0.1, t.concat - 0.1, 0.3, 0.4);

  // ── line 7–8 ──
  const winnerU = span(T, t.winner - 0.1, t.headW - 0.3, 0.35, 0.4);
  const strike = win(T, t.winner + 0.35, 0.35);
  const headA = span(T, t.headW - 0.05, t.l9 - 0.1, 0.5, 0.5);
  const flyU = win(T, t.adds - 0.05, 2.2, ease.linear);
  const pieceA = span(T, t.adds - 0.05, t.l9 - 0.1, 0.5, 0.5);
  const scaleU = win(T, t.scaled - 0.05, 1.0, ease.move);

  // ── line 9 ──
  const smallHeads = span(T, t.heads - 0.05, t.l10 - 0.2, 0.5, 0.6);
  const booksGlow = bump(T, t.books, 1.0) + bump(T, t.choices, 1.0);

  const stackChips = [];
  if (stacksA > 0.01) {
    for (let j = 0; j < S; j++) {
      const sel = T >= p.selectAt(j);
      const lift = sel ? win(T, p.selectAt(j), 0.35, ease.pop) : 0;
      const tr = p.travel(j);
      const cx = sliceX(j, p.gap) + 2;
      if ((j !== K || morph >= 0.99) && othersA <= 0.01) continue;
      for (let q = 3; q >= 0; q--) {
        stackChips.push(
          <rect key={`${j}-${q}`} x={cx + q * 1.5} y={stackY + q * 8} width={SW - 7} height={10} rx={2.5} fill={`url(#${ID}-chip)`} opacity={(0.55 + 0.45 * (1 - q / 3)) * (j === K ? Math.max(othersA, 1 - morph) : othersA)} />,
        );
      }
      if (booksGlow > 0.01) stackChips.push(<rect key={`g${j}`} x={cx - 3} y={stackY - 4} width={SW - 1} height={44} rx={5} fill="none" stroke={CODE_LIT} strokeWidth={2} opacity={Math.min(1, booksGlow)} />);
      // the selected codeword: lifts, then travels to the new bar
      if (sel && p.settle(j) < 1) {
        const x = lerp(cx, sliceX(j, p.gap), tr);
        const y = lerp(stackY - 14 * lift, 300, tr);
        const w = lerp(SW - 7, SW - 3, tr);
        const h = lerp(10, BAR_H, tr);
        stackChips.push(<rect key={`s${j}`} x={x} y={y} width={w} height={h} rx={3} fill={`url(#${ID}-chip)`} stroke="#fff1c8" strokeWidth={1.5} opacity={1 - p.settle(j)} />);
      }
    }
  }

  // the open codebook grid, which becomes the score bars in line 7
  const grid = [];
  if (gridA > 0.01) {
    for (let i = 0; i < GC * GR; i++) {
      const c = chipPos(i);
      const sc = SCORES[i];
      const isNear = i === NEAREST;
      const nearLit = isNear ? threadU * (T < t.concat ? 1 : 0) : 0;
      const isWinner = i === WINNER;
      const lift = isWinner ? winnerU * 16 : 0;
      // morph to a bar: x → score column, height → the score
      const bx2 = scoreX(i);
      const hgt = Math.abs(sc) * 88;
      const x = lerp(c.x, bx2, morph);
      const w = lerp(30, BAR_DX - 1.2, morph);
      const y = lerp(c.y - lift, sc >= 0 ? BAR_BASE - hgt : BAR_BASE, morph);
      const h = lerp(16, Math.max(2, hgt), morph);
      const fly = flyU > 0 ? clamp01(flyU * 1.35 - (i / 128) * 0.35) : 0;
      grid.push(
        <g key={i}>
          <rect x={x} y={y} width={w} height={h} rx={lerp(3.5, 1, morph)} fill={sc < 0 && morph > 0.5 ? '#a8761f' : `url(#${ID}-chip)`} opacity={CHIP_TONE[i] * (morph > 0 ? 1 : 1)} />
          {nearLit > 0.01 && <rect x={c.x - 4} y={c.y - 4} width={38} height={24} rx={6} fill="none" stroke="#ffffff" strokeWidth={3} opacity={nearLit} />}
          {isWinner && winnerU > 0.01 && <rect x={c.x - 4} y={c.y - lift - 4} width={38} height={24} rx={6} fill="none" stroke="#ffffff" strokeWidth={3} opacity={winnerU} />}
          {fly > 0 && fly < 1 && (
            <rect x={lerp(x, PIECE_X + 20, fly)} y={lerp(y, 352, fly)} width={5} height={5} fill={CODE_LIT} opacity={Math.sin(Math.PI * fly)} />
          )}
        </g>,
      );
    }
  }

  return (
    <g>
      <CastDefs id={ID} />

      {/* line 0: the open field, then a lattice of vocabulary points */}
      {fieldA > 0.01 && (
        <g opacity={fieldA}>
          {DOTS.map((d, i) => (
            <circle key={i} cx={lerp(d.x, LATTICE[i].x, toLattice)} cy={lerp(d.y, LATTICE[i].y, toLattice)} r={lerp(2.6, 4.2, toLattice)} fill={toLattice > 0.5 ? CODE : SOFT} opacity={lerp(0.35, 0.9, toLattice)} />
          ))}
          {ringA > 0.01 && (
            <g opacity={ringA}>
              <circle cx={jd.x} cy={jd.y} r={22 + 6 * (1 - jumpF)} fill="none" stroke="#ffffff" strokeWidth={3} strokeDasharray="6 5" />
              <Txt x={Math.max(180, Math.min(1100, jd.x))} y={jd.y - 46} size={28}>next target?</Txt>
            </g>
          )}
          <Txt x={640} y={548} size={30} color={SOFT} opacity={span(T, t.anywhere - 0.05, t.split - 0.2, 0.4, 0.4)}>it can land almost anywhere</Txt>
          <ExampleTag x={1110} y={60} anchor="end" text="a 2-D cartoon" opacity={span(T, 0.4, t.split - 0.2, 0.5, 0.4)} />
        </g>
      )}
      <Bead id={ID} x={beadX} y={beadY} r={beadR} glow={0.3 + 0.2 * Math.sin(T * 2)} opacity={Math.min(1, T / 0.4 + 0.2)} />
      <Txt x={beadX} y={beadY + 96} size={30} color={CONCEPT_LIT} opacity={span(T, 0.3, t.split - 0.4, 0.4, 0.4)}>a concept</Txt>

      {/* the bar itself (canvas: 4,096 cells), with its shadow and rim drawn in SVG */}
      {p.unroll > 0.01 && (
        <g>
          <ellipse cx={640} cy={p.barY + p.barH + 18} rx={(S * SW * p.unroll) / 2 + 20} ry={14} fill="#000000" opacity={0.45} />
          <rect x={640 - (S * SW * p.unroll) / 2 - 7} y={p.barY - 7} width={S * SW * p.unroll + 14} height={p.barH + 14} rx={10} fill="#0b0f0c" />
        </g>
      )}
      <CanvasLayer state={s} draw={drawCanvas} />
      {p.unroll > 0.01 && (
        <rect
          x={640 - (S * SW * p.unroll) / 2 - 7}
          y={p.barY - 7}
          width={S * SW * p.unroll + 14}
          height={p.barH + 14}
          rx={10}
          fill="none"
          stroke={p.snap > 0.5 && p.greenAgain < 0.5 ? CODE_LIT : CONCEPT_LIT}
          strokeOpacity={0.55 + 0.45 * p.greenAgain}
          strokeWidth={2.5 + 1.5 * p.greenAgain}
        />
      )}
      {p.wallA > 0.01 && (
        <rect x={WALL_X - 8} y={WALL_Y - 8} width={1300 - WALL_X} height={WALL_ROWS * 10 + 12} fill="none" stroke={T > t.impossible ? TROUBLE : CODE} strokeOpacity={0.5} strokeWidth={2} opacity={p.wallA * clamp01(p.wall * 3)} />
      )}

      {/* cut lines sweep across */}
      {p.cutP > 0 && T < t.seg + 0.8 && (
        <g opacity={1 - win(T, t.seg, 0.6)}>
          {Array.from({ length: cutLines }, (_, j) => (
            <line key={j} x1={BX0 + (j + 1) * SW} x2={BX0 + (j + 1) * SW} y1={p.barY - 14} y2={p.barY + p.barH + 14} stroke="#ffffff" strokeWidth={2.5} />
          ))}
        </g>
      )}

      {/* lines 1–2 labels */}
      <Txt x={BX0} y={lerp(126, 74, win(T, t.codebook - 0.45, 0.9, ease.move))} size={32} anchor="start" opacity={span(T, t.four - 0.05, t.codebook + 1.2, 0.4, 0.5) * (1 - win(T, t.l10 - 0.4, 0.4))}>
        4,096 numbers
      </Txt>
      <Txt x={BX0 + S * SW} y={126} size={32} anchor="end" color={SOFT} opacity={span(T, t.equal - 0.05, t.seg - 0.1, 0.4, 0.3)}>
        cut into equal pieces
      </Txt>
      <Txt x={BX0 + S * SW} y={lerp(126, 74, win(T, t.codebook - 0.45, 0.9, ease.move))} size={32} anchor="end" opacity={span(T, t.seg - 0.05, t.e3 + 0.3, 0.4, 0.5)}>
        32 segments
      </Txt>
      {/* 128 per segment, under the open one */}
      <g opacity={span(T, t.w128 - 0.05, t.codebook - 0.2, 0.4, 0.4)}>
        <rect x={sliceX(K, p.gap) - 4} y={p.barY - 8} width={SW + 5} height={p.barH + 16} rx={6} fill="none" stroke="#ffffff" strokeWidth={3} />
        <path d={bracePath(sliceX(K, p.gap) - 2, sliceX(K, p.gap) + SW + 1, p.barY + p.barH + 14, 14)} fill="none" stroke={TEXT} strokeWidth={3} />
        <Txt x={SLICE_CX(K)} y={p.barY + p.barH + 52} size={30}>128 numbers each</Txt>
      </g>
      <Txt x={900} y={BAR_Y_BIG + BAR_H_BIG + 52} size={44} weight={700} opacity={span(T, t.dims - 0.05, t.codebook - 0.1, 0.4, 0.4)}>
        32 × 128 = 4,096
      </Txt>

      {/* the codebooks under each slice */}
      <g opacity={stacksA}>{stackChips}</g>
      {/* the open codebook K: a funnel from its stack to the big grid */}
      {gridA > 0.01 && (
        <g opacity={Math.min(1, gridA) * (1 - morph)}>
          <path
            d={`M ${sliceX(K, p.gap)} ${stackY + 40} L ${sliceX(K, p.gap) + SW - 4} ${stackY + 40} L ${GRID_X + GC * GPX + 6} ${GRID_Y - 8} L ${GRID_X - 10} ${GRID_Y - 8} Z`}
            fill={CODE}
            opacity={0.1}
          />
          <rect x={GRID_X - 10} y={GRID_Y - 8} width={GC * GPX + 15} height={GR * GPY + 12} rx={10} fill="none" stroke={CODE} strokeOpacity={0.6} strokeWidth={2} />
        </g>
      )}
      <g opacity={Math.min(1, gridA)}>{grid}</g>
      <Txt x={GRID_X + GC * GPX + 26} y={GRID_Y + 40} size={30} anchor="start" color={CODE_LIT} opacity={span(T, t.codebook - 0.05, t.concat - 0.1, 0.4, 0.4)}>
        its own codebook
      </Txt>
      <Txt x={GRID_X + GC * GPX + 26} y={GRID_Y + 84} size={30} anchor="start" opacity={span(T, t.e128 - 0.05, t.concat - 0.1, 0.4, 0.4)}>
        128 learned entries
      </Txt>
      <Txt x={GRID_X + GC * GPX + 26} y={GRID_Y + 128} size={28} anchor="start" color={SOFT} opacity={span(T, t.entries - 0.05, t.quant + 1.0, 0.4, 0.4)}>
        codeword = one entry
      </Txt>

      {/* line 4: the thread from segment K to its nearest codeword */}
      {threadA > 0.01 && (
        <g opacity={threadA}>
          <path
            d={`M ${SLICE_CX(K)} ${stackY + 44} C ${SLICE_CX(K)} 260 ${chipPos(NEAREST).x + 15} 250 ${chipPos(NEAREST).x + 15} ${chipPos(NEAREST).y - 4}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth={3}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - threadU}
          />
        </g>
      )}
      <Txt x={GRID_X + GC * GPX + 26} y={GRID_Y + 128} size={30} anchor="start" opacity={span(T, t.nearest - 0.05, t.concat - 0.1, 0.4, 0.4)}>
        nearest codeword
      </Txt>
      <Txt x={GRID_X - 30} y={GRID_Y + 84} size={28} anchor="end" color={SOFT} opacity={span(T, t.light - 0.3, t.concat - 0.1, 0.4, 0.4)}>
        quantize =
      </Txt>
      <Txt x={GRID_X - 30} y={GRID_Y + 118} size={28} anchor="end" color={SOFT} opacity={span(T, t.light - 0.3, t.concat - 0.1, 0.4, 0.4)}>
        snap to the closest
      </Txt>

      {/* line 5 labels */}
      <Txt x={lerp(640, 630, p.snap)} y={lerp(430, 316, p.snap)} size={32} anchor={p.snap > 0.5 ? 'end' : 'middle'} color={CODE_LIT} opacity={span(T, t.concat + 0.3, t.choices - 0.1, 0.4, 0.4)}>
        32 codewords joined
      </Txt>
      <Txt x={650} y={316} size={34} anchor="start" weight={700} opacity={span(T, t.vocab5 - 0.05, t.choices - 0.1, 0.4, 0.4)}>
        = one vocabulary item
      </Txt>

      {/* line 6: stored small books vs one impossible table */}
      <Txt x={BX0} y={314} size={32} anchor="start" color={CODE_LIT} opacity={span(T, t.choices - 0.05, t.l7 - 0.2, 0.4, 0.4)}>
        stored: 32 × 128 = 4,096 entries
      </Txt>
      {p.wallA > 0.01 && (
        <g opacity={p.wallA}>
          <MathLabel tex={'128^{32} = 2^{224}'} x={BX0} y={410} fontSize={58} color={TEXT} anchor="start" />
          <Txt x={BX0} y={470} size={30} anchor="start" color={SOFT}>combinations</Txt>
        </g>
      )}
      <Txt x={1200} y={530} size={30} anchor="end" color={TROUBLE} opacity={span(T, t.impossible - 0.05, t.l7 - 0.2, 0.4, 0.4)}>
        one big table would never fit
      </Txt>

      {/* line 7: one head per codebook, a score for every entry */}
      {headA > 0.01 && (
        <g opacity={headA}>
          <path d={`M 150 340 L 280 360 L 280 410 L 150 430 Z`} fill="#1a2028" stroke={SOFT} strokeWidth={3} strokeLinejoin="round" />
          <line x1={284} x2={322} y1={382} y2={382} stroke={SOFT} strokeWidth={3} />
          <path d={head(326, 382, 0, 11)} fill="none" stroke={SOFT} strokeWidth={3} />
          <Txt x={215} y={290} size={28}>one linear head</Txt>
          <Txt x={215} y={320} size={28}>per codebook</Txt>
        </g>
      )}
      {winnerU > 0.01 && (
        <g opacity={winnerU}>
          <Txt x={chipPos(WINNER).x + 15} y={chipPos(WINNER).y - 46} size={30}>hard winner</Txt>
          <line
            x1={chipPos(WINNER).x + 15 - 84 * strike}
            x2={chipPos(WINNER).x + 15 + 84 * strike}
            y1={chipPos(WINNER).y - 46}
            y2={chipPos(WINNER).y - 46}
            stroke={TROUBLE}
            strokeWidth={4}
          />
        </g>
      )}
      {morph > 0.01 && gridA > 0.01 && <line x1={BAR_X0 - 6} x2={BAR_X0 + 128 * BAR_DX + 2} y1={BAR_BASE} y2={BAR_BASE} stroke={SOFT} strokeWidth={2} opacity={Math.min(1, gridA)} />}
      <Txt x={BAR_X0 + 128 * BAR_DX} y={272} size={30} anchor="end" opacity={span(T, t.scores - 0.05, t.adds - 0.1, 0.4, 0.4)}>
        a score for every entry
      </Txt>
      <Txt x={BAR_X0} y={488} size={28} anchor="start" color={SOFT} opacity={span(T, t.released - 0.05, t.scaled - 0.1, 0.4, 0.4)}>
        paper: probabilities
      </Txt>
      <Txt x={BAR_X0 + 128 * BAR_DX} y={488} size={28} anchor="end" color={CODE_LIT} opacity={span(T, t.raw - 0.05, t.scaled - 0.1, 0.4, 0.4)}>
        released code: raw scores
      </Txt>
      <ExampleTag x={215} y={488} opacity={span(T, t.scores - 0.05, t.released - 0.2, 0.4, 0.4) + span(T, t.scaled - 0.05, t.l9 - 0.1, 0.4, 0.4)} />

      {/* line 8: score × codeword, all added into one predicted piece */}
      {pieceA > 0.01 && (
        <g opacity={pieceA}>
          {Array.from({ length: ROWS }, (_, r) =>
            Array.from({ length: COLS }, (_, c) => {
              const d = K * D + r * COLS + c;
              const fill = clamp01(flyU * 1.2);
              const big = lerp(1, 1.45, scaleU);
              const v = QVAL[d] * big + 0.08 * Math.sin(T * 2 + d);
              return <rect key={`${r}-${c}`} x={PIECE_X + c * 11} y={326 + r * 7 * big - (big - 1) * 56} width={10} height={7 * big - 1} fill={mix('#2a1a05', '#fff0c0', clamp01((v + 1) / 2))} opacity={0.25 + 0.75 * fill} />;
            }),
          )}
          <Txt x={PIECE_X + 44} y={lerp(298, 268, scaleU)} size={28} color={CODE_LIT}>predicted piece</Txt>
        </g>
      )}
      <Txt x={BAR_X0 + 128 * BAR_DX - 300} y={272} size={30} opacity={span(T, t.adds - 0.05, t.l9 - 0.1, 0.4, 0.4)}>
        score × codeword, then add
      </Txt>
      <Txt x={BAR_X0} y={488} size={28} anchor="start" color={SOFT} opacity={span(T, t.rawScore - 0.05, t.l9 - 0.1, 0.4, 0.4)}>
        scores can be any size
      </Txt>
      <g opacity={span(T, t.noLonger - 0.05, t.l9 - 0.1, 0.4, 0.4)}>
        <Txt x={PIECE_X + 44} y={500} size={30} color={TROUBLE}>not an average</Txt>
      </g>

      {/* line 9: real parts */}
      {smallHeads > 0.01 &&
        Array.from({ length: S }, (_, j) => {
          const x = sliceX(j, p.gap) + 2;
          return <path key={j} d={`M ${x} 290 L ${x + SW - 7} 290 L ${x + SW - 11} 312 L ${x + 4} 312 Z`} fill="#1a2028" stroke={SOFT} strokeWidth={1.8} opacity={smallHeads * win(T, t.heads - 0.05 + j * 0.02, 0.4)} />;
        })}
      <g opacity={span(T, t.books - 0.05, t.l10 - 0.2, 0.4, 0.5)}>
        <Stamp x={BX0 + 24} y={392} r={22} kind="pass" scale={win(T, t.explicit - 0.05, 0.4, ease.pop)} />
        <Txt x={BX0 + 60} y={392} size={32} anchor="start" color={CODE_LIT}>codebooks: real learned parameters</Txt>
      </g>
      <g opacity={span(T, t.heads - 0.05, t.l10 - 0.2, 0.4, 0.5)}>
        <Stamp x={BX0 + 24} y={450} r={22} kind="pass" scale={win(T, t.explicit + 0.25, 0.4, ease.pop)} />
        <Txt x={BX0 + 60} y={450} size={32} anchor="start">prediction heads: real linear layers</Txt>
      </g>

      {/* line 10: split, select, join, blend */}
      {[
        { at: t.sSplit, x: 190, text: 'split', hw: 44 },
        { at: t.sSelect, x: 430, text: 'select', hw: 58 },
        { at: t.sJoin, x: 660, text: 'join', hw: 40 },
        { at: t.sBlend, x: 1000, text: 'blend = scaled sum', hw: 166 },
      ].map((st, i, all) => {
        const u = win(T, st.at - 0.05, 0.5, ease.pop);
        if (u <= 0.01) return null;
        const next = all[i + 1];
        return (
          <g key={st.text}>
            <Txt x={st.x} y={lerp(200, 186, u)} size={36} weight={700} color={i === 3 ? CODE_LIT : TEXT} opacity={u}>
              {st.text}
            </Txt>
            {next && T > next.at - 0.05 && (
              <g opacity={win(T, next.at - 0.05, 0.4)}>
                <line x1={st.x + st.hw + 14} x2={next.x - next.hw - 16} y1={188} y2={188} stroke={DIM} strokeWidth={3} />
                <path d={head(next.x - next.hw - 14, 188, 0, 10)} fill="none" stroke={DIM} strokeWidth={3} />
              </g>
            )}
          </g>
        );
      })}
      {p.greenAgain > 0.01 && (
        <g opacity={p.greenAgain}>
          <rect x={BX0 - 16} y={p.barY - 16} width={S * SW + 32} height={p.barH + 32} rx={16} fill="none" stroke={CONCEPT_LIT} strokeWidth={2} opacity={0.5} />
          <Txt x={640} y={p.barY + p.barH + 60} size={38} weight={700} color={CONCEPT_LIT}>a predictable vocabulary item</Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

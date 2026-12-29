// Reading Between the Dots, chapter 2: a real two-layer attention toy (A = 7, B = 6, three dots, Q) is filled in one
// layer at a time — the dots copy the operands, the question adds them to 13 — then a teal lens reads every layer.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER_HI,
  ARROW,
  AttnArrow,
  BigQ,
  BLUE_HI,
  CastDefs,
  Check,
  Chip,
  Dot,
  ExampleTag,
  GREEN_HI,
  Label,
  Lens,
  Padlock,
  SOFT,
  TEAL_HI,
  TEALC,
  VIOLET_INK,
  arrowPt,
  clamp01,
  lerp,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-filler-tokens-2';

// ── the toy transformer, computed for real ──────────────────────────────
// positions 0:A 1:B 2:· 3:· 4:· 5:Q · dims 0..5 position one-hot, 6 value, 7 slot A, 8 slot B, 9 answer
const P = 6;
const DIM = 12;
const SCALE = 20;
type Mat = number[][];
const softmax = (r: number[]): number[] => {
  const m = Math.max(...r);
  const e = r.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const attnRows = (targets: number[][]): Mat =>
  targets.map((tgt) => softmax(Array.from({ length: P }, (_, j) => (tgt.includes(j) ? 10 : 0))));
function forward(a: number, b: number) {
  const X: Mat = Array.from({ length: P }, () => Array(DIM).fill(0));
  for (let i = 0; i < P; i++) X[i][i] = 1;
  X[0][6] = a / SCALE;
  X[1][6] = b / SCALE;
  const a1A = attnRows(Array.from({ length: P }, (_, i) => (i === 2 ? [0] : [5])));
  const a1B = attnRows(Array.from({ length: P }, (_, i) => (i === 3 ? [1] : [5])));
  const H = X.map((r) => [...r]);
  for (let i = 0; i < P; i++) {
    H[i][7] += a1A[i].reduce((s, w, j) => s + w * X[j][6], 0);
    H[i][8] += a1B[i].reduce((s, w, j) => s + w * X[j][6], 0);
  }
  const a2 = attnRows(Array.from({ length: P }, (_, i) => (i === 5 ? [2, 3] : [5])));
  const O = H.map((r) => [...r]);
  for (let i = 0; i < P; i++) O[i][9] += 2 * a2[i].reduce((s, w, j) => s + w * (H[j][7] + H[j][8]), 0);
  return { X, H, O, a1A, a1B, a2, ans: O[5][9] * SCALE };
}
const RUN = forward(7, 6); // ans 13.00
const W1A = RUN.a1A[2][0]; // ≈ 1.0
const W1B = RUN.a1B[3][1]; // ≈ 1.0
const W2 = [RUN.a2[5][2], RUN.a2[5][3]]; // ≈ 0.50 each
const ANSWER = Math.round(RUN.ans); // 13
// the lens: the (value, slot A, slot B, answer) readout at every layer and position, in token units
const LENS: number[][][] = [RUN.X, RUN.H, RUN.O].map((M) => [6, 7, 8, 9].map((d) => M.map((row) => row[d] * SCALE)));
const LENS_ROWS = ['value', 'slot A', 'slot B', 'answer'];
const LAYER_NAMES = ['embedding', 'after layer 1', 'after layer 2'];

// ── stack geometry (home coordinates) ───────────────────────────────────
const BW = 104;
const BH = 80;
const cx = (i: number) => 342 + i * 130;
const cy = (r: number) => 150 + r * 150;
const TOKENS = ['operand A', 'operand B', '', 'three dots', '', 'question'];
const isDot = (i: number) => i >= 2 && i <= 4;

// stack transforms: home, beside the lens grid, a small tile
const HOME = { tx: 0, ty: 0, k: 1 };
const SIDE = { tx: 40 - 112 * 0.78, ty: 300 - 285 * 0.78, k: 0.78 };
const TILE = { tx: 250 - 578 * 0.42, ty: 300 - 285 * 0.42, k: 0.42 };

// the lens grid
const GX0 = 904;
const GY0 = 236;
const GC = 54;
const gx = (i: number) => GX0 + i * GC + GC / 2;
const gy = (r: number) => GY0 + r * GC + GC / 2;

// the big block of the real model
const BLK = { x: 560, y: 92, w: 660, h: 380 };

// arrows (home coordinates): from the looking box to the box it reads
const A1 = { x1: cx(2), y1: cy(1) - BH / 2, x2: cx(0) + 20, y2: cy(0) + BH / 2, bend: 34 };
const A2 = { x1: cx(3), y1: cy(1) - BH / 2, x2: cx(1) + 20, y2: cy(0) + BH / 2, bend: 34 };
const Q1 = { x1: cx(5) - 30, y1: cy(2) - BH / 2, x2: cx(2), y2: cy(1) + BH / 2, bend: -40 };
const Q2 = { x1: cx(5) - 12, y1: cy(2) - BH / 2, x2: cx(3), y2: cy(1) + BH / 2, bend: -26 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — the dot row and its question become a small machine with a known answer
  const morph = tl.channel('morph', 0);
  const scaffold = tl.channel('scaffold', 0);
  const badge = tl.channel('badge', 0);
  const flip = tl.channel('flip', 0);
  tl.tween(badge, 1, { at: voice.on(0, 'positive result') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(morph, 1, { at: voice.on(0, 'smallest machine') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(scaffold, 1, { at: voice.on(0, 'smallest machine') + 0.4, dur: 1.4, ease: ease.linear });
  tl.tween(flip, 1, { at: voice.on(0, 'known by construction') - 0.1, dur: 0.8, ease: ease.move });

  // line 1 — the top row fills; the gloss on arrows
  const top = tl.channel('top', 0);
  tl.tween(top, 1, { at: voice.on(1, 'small'), dur: 1.4, ease: ease.linear });
  const layers = tl.channel('layers', 0);
  tl.tween(layers, 1, { at: voice.on(1, 'two layer'), dur: 0.8, ease: ease.linear });
  const gloss = tl.channel('gloss', 0);
  tl.tween(gloss, 1, { at: voice.on(1, 'softmax') - 0.1, dur: 0.7, ease: ease.enter });

  // line 2 — layer 1, the courier
  const l1 = tl.channel('l1', 0);
  tl.tween(l1, 1, { at: voice.on(2, 'Layer one'), dur: 0.6, ease: ease.enter });
  const arA = tl.channel('arA', 0);
  const arB = tl.channel('arB', 0);
  const chipA = tl.channel('chipA', 0);
  const chipB = tl.channel('chipB', 0);
  tl.tween(arA, 1, { at: voice.on(2, 'first dot') - 0.05, dur: 1.0, ease: ease.draw });
  tl.tween(chipA, 1, { at: voice.on(2, 'copies'), dur: 1.3, ease: ease.move });
  tl.tween(arB, 1, { at: voice.on(2, 'second dot') - 0.05, dur: 1.0, ease: ease.draw });
  tl.tween(chipB, 1, { at: voice.on(2, 'operand B') - 0.1, dur: 1.2, ease: ease.move });
  const scratch = tl.channel('scratch', 0);
  tl.tween(scratch, 1, { at: voice.on(2, 'scratch paper') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(gloss, 0, { at: voice.on(2, 'scratch paper') - 0.5, dur: 0.4, ease: ease.enter });

  // line 3 — layer 2, the reader
  const l2 = tl.channel('l2', 0);
  tl.tween(l2, 1, { at: voice.on(3, 'Layer two'), dur: 0.6, ease: ease.enter });
  tl.tween(scratch, 0, { at: voice.on(3, 'Layer two'), dur: 0.5, ease: ease.enter });
  const arFade = tl.channel('arFade', 0);
  tl.tween(arFade, 0.65, { at: voice.on(3, 'Layer two'), dur: 0.6, ease: ease.enter });
  const arQ = tl.channel('arQ', 0);
  tl.tween(arQ, 1, { at: voice.on(3, 'splits') - 0.05, dur: 1.1, ease: ease.draw });
  const pull = tl.channel('pull', 0);
  tl.tween(pull, 1, { at: voice.on(3, 'pulls'), dur: 1.3, ease: ease.move });
  const add = tl.channel('add', 0);
  tl.tween(add, 1, { at: voice.on(3, 'adds'), dur: 0.5, ease: ease.enter });
  const ans = tl.channel('ans', 0);
  tl.tween(ans, 1, { at: voice.on(3, 'thirteen') - 0.1, dur: 0.7, ease: ease.move });
  const thru = tl.channel('thru', 0);
  tl.tween(thru, 1, { at: voice.on(3, 'computed'), dur: 0.6, ease: ease.enter });

  // line 4 — the instrument: stack aside, a grid of empty readings, the lens
  const side = tl.channel('side', 0);
  const l4 = voice.at(4);
  tl.tween(side, 1, { at: l4, dur: 1.3, ease: ease.move });
  tl.tween(arQ, 0, { at: l4, dur: 0.6, ease: ease.enter });
  tl.tween(arFade, 1, { at: l4, dur: 0.6, ease: ease.enter });
  tl.tween(thru, 0, { at: l4, dur: 0.6, ease: ease.enter });
  tl.tween(badge, 2, { at: l4, dur: 0.8, ease: ease.enter }); // 2 = gone
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: voice.on(4, 'reads'), dur: 1.0, ease: ease.linear });
  const lensIn = tl.channel('lensIn', 0);
  tl.tween(lensIn, 1, { at: voice.on(4, 'logit lens') - 0.1, dur: 0.8, ease: ease.draw });
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 1, { at: voice.on(4, 'residual stream'), dur: 0.9, ease: ease.draw });
  const g1 = tl.channel('g1', 0);
  const g2 = tl.channel('g2', 0);
  tl.tween(g1, 1, { at: voice.on(4, 'residual stream'), dur: 0.6, ease: ease.enter });
  tl.tween(g2, 1, { at: voice.on(4, 'linear map') - 0.1, dur: 0.6, ease: ease.enter });
  const rowsPulse = tl.channel('rowsPulse', 0);
  tl.tween(rowsPulse, 1, { at: voice.on(4, 'which token values'), dur: 1.6, ease: ease.linear });

  // the lens's place on the stack: r = layer row, c = position
  const lens = tl.channel('lens', { r: 0, c: 0 });
  const tour = voice.on(4, 'every layer');
  const legs: [number, number][] = [
    [0, 5],
    [1, 5],
    [1, 0],
    [2, 0],
    [2, 5],
    [0, 0],
  ];
  legs.forEach(([r, c], k) => {
    tl.tween(lens, { r, c }, { at: tour + k * 0.36, dur: 0.36, ease: ease.move });
  });

  // line 5 — scan down: each layer read left to right, the grid fills with true values
  const reveal = [0, 1, 2].map((l) => tl.channel(`rev${l}`, 0)); // columns read (0..6)
  const steps = [voice.on(5, 'embedding'), voice.on(5, 'After layer one'), voice.on(5, 'After layer two')];
  steps.forEach((at, l) => {
    tl.tween(lens, { r: l, c: 0 }, { at: at - 0.1, dur: 0.4, ease: ease.move });
    tl.tween(lens, { r: l, c: 5 }, { at: at + 0.3, dur: 1.3, ease: ease.linear });
    tl.tween(reveal[l], 6, { at: at + 0.15, dur: 1.45, ease: ease.linear });
  });
  tl.tween(g1, 0, { at: voice.on(5, 'embedding') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(g2, 0, { at: voice.on(5, 'embedding') - 0.2, dur: 0.4, ease: ease.enter });
  const legible = tl.channel('legible', 0);
  tl.tween(legible, 1, { at: voice.on(5, 'legible') - 0.1, dur: 0.7, ease: ease.draw });

  // line 6 — the toy becomes a tile; a giant block for the real model
  const tile = tl.channel('tile', 0);
  tl.tween(tile, 1, { at: voice.on(6, 'heatmaps') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(grid, 0, { at: voice.on(6, 'heatmaps') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(legible, 0, { at: voice.on(6, 'heatmaps') - 0.1, dur: 0.5, ease: ease.enter });
  const tour2 = voice.on(6, 'read every');
  const legs2: [number, number][] = [
    [0, 0],
    [0, 5],
    [1, 5],
    [1, 0],
    [2, 0],
    [2, 5],
  ];
  legs2.forEach(([r, c], k) => {
    tl.tween(lens, { r, c }, { at: tour2 + k * 0.25, dur: 0.25, ease: ease.move });
  });
  const play = [0, 1, 2].map((k) => tl.channel(`play${k}`, 0));
  tl.tween(play[0], 1, { at: voice.on(6, 'know the intermediates'), dur: 0.6, ease: ease.enter });
  tl.tween(play[1], 1, { at: voice.on(6, 'read every'), dur: 0.6, ease: ease.enter });
  tl.tween(play[2], 1, { at: voice.on(6, 'see where'), dur: 0.6, ease: ease.enter });
  const playOut = tl.channel('playOut', 0);
  tl.tween(playOut, 1, { at: voice.on(6, 'trillion') - 0.3, dur: 0.5, ease: ease.enter });
  const surface = tl.channel('surface', 0);
  tl.tween(surface, 1, { at: voice.on(6, 'surface'), dur: 1.0, ease: ease.linear });
  const block = tl.channel('block', 0);
  tl.tween(block, 1, { at: voice.on(6, 'trillion') - 0.1, dur: 1.2, ease: ease.move });
  const toBlock = tl.channel('toBlock', 0);
  tl.tween(toBlock, 1, { at: voice.on(6, 'parameter model'), dur: 1.3, ease: ease.move });
  const tidy = tl.channel('tidy', 0);
  tl.tween(tidy, 1, { at: voice.on(6, 'tidy') - 0.05, dur: 0.6, ease: ease.pop });

  return {
    tl,
    life,
    morph,
    scaffold,
    badge,
    flip,
    top,
    layers,
    gloss,
    l1,
    arA,
    arB,
    arFade,
    chipA,
    chipB,
    scratch,
    l2,
    arQ,
    pull,
    add,
    ans,
    thru,
    side,
    grid,
    lensIn,
    stream,
    g1,
    g2,
    rowsPulse,
    lens,
    reveal,
    legible,
    tile,
    play,
    playOut,
    surface,
    block,
    toBlock,
    tidy,
  };
}
const scene = buildScene();

// the ten dots of chapter 1 that the machine grows out of
const ROW_X = Array.from({ length: 10 }, (_, i) => 322 + (698 * i) / 9);
const ROW_TO_BOX = ROW_X.map((_, i) => Math.round((i * 5) / 9));

export function Render({ s }: { s: SceneState }): ReactElement {
  const t = s.get(scene.life);
  const morph = s.get(scene.morph);
  const scaffold = s.get(scene.scaffold);
  const side = s.get(scene.side);
  const tile = s.get(scene.tile);
  const T = {
    tx: lerp(lerp(HOME.tx, SIDE.tx, side), TILE.tx, tile),
    ty: lerp(lerp(HOME.ty, SIDE.ty, side), TILE.ty, tile),
    k: lerp(lerp(HOME.k, SIDE.k, side), TILE.k, tile),
  };
  const at = (x: number, y: number): [number, number] => [T.tx + x * T.k, T.ty + y * T.k];
  const textOp = clamp01((T.k - 0.55) / 0.15); // words leave as the stack becomes a tile
  const nameOp = 1 - s.get(scene.l2); // token and slot names leave once layer 2 begins
  const chipTxt = textOp * (1 - side); // in the stack the numbers give way to the lens grid's readings

  const top = s.get(scene.top);
  const layers = s.get(scene.layers);
  const l1 = s.get(scene.l1);
  const l2 = s.get(scene.l2);
  const chipA = s.get(scene.chipA);
  const chipB = s.get(scene.chipB);
  const pull = s.get(scene.pull);
  const add = s.get(scene.add);
  const ans = s.get(scene.ans);
  const badge = s.get(scene.badge);
  const flip = s.get(scene.flip);
  const surface = s.get(scene.surface);
  const lensRC = s.get(scene.lens);
  const reveal = scene.reveal.map((c) => s.get(c));
  const gridOp = s.get(scene.grid);

  // which layer the grid shows in each column: the latest that has been read there
  const shown = (col: number): number => {
    for (let l = 2; l >= 0; l--) if (reveal[l] > col + 0.5) return l;
    return -1;
  };

  // values that surface, for the tile flash
  const flashAt = (k: number) => {
    const u = stag(surface, k, 5, 2);
    return Math.sin(Math.PI * u);
  };

  // lens place on the stage
  const [lsx, lsy] = at(cx(lensRC.c), cy(lensRC.r));
  const toBlock = s.get(scene.toBlock);
  const lensX = lerp(lsx, BLK.x + BLK.w * 0.42, toBlock);
  const lensY = lerp(lsy, BLK.y + BLK.h * 0.55, toBlock) - Math.sin(Math.PI * toBlock) * 50;
  const lensR = lerp(54 * T.k, 70, toBlock);

  // the badge: "?" from chapter 1 travels from above the row to the known-answer box
  const bIn = Math.min(1, badge);
  const bOut = clamp01(badge - 1);
  const BX = 1152;
  const BY = 180;

  return (
    <g>
      <CastDefs id={ID} />

      {/* ── chapter 1's row, becoming the machine ── */}
      {morph < 1 &&
        ROW_X.map((x0, i) => {
          const b = ROW_TO_BOX[i];
          const x = lerp(x0, cx(b), morph);
          const y = lerp(330, cy(0), morph) + Math.sin(t * 1.4 + i * 0.7) * 2.5 * (1 - morph);
          return <Dot key={i} id={ID} x={x} y={y} r={lerp(32, 20, morph)} op={1 - morph} glow={0.3} seed={i} />;
        })}
      {morph < 1 && (
        <Lens id={ID} x={lerp(ROW_X[2] + Math.sin(t * 0.9) * 40, cx(0), morph)} y={330} r={62} op={1 - morph * 1.5} />
      )}

      {/* ── the stack ── */}
      <g transform={`translate(${T.tx} ${T.ty}) scale(${T.k})`}>
        {/* residual streams: one vertical line through each position */}
        {s.get(scene.stream) > 0.01 && [0, 1, 2, 3, 4, 5].map((i) => (
          <line
            key={i}
            x1={cx(i)}
            x2={cx(i)}
            y1={cy(0) - BH / 2 - 10}
            y2={cy(0) - BH / 2 - 10 + (cy(2) - cy(0) + BH + 20) * s.get(scene.stream)}
            stroke={TEAL_HI}
            strokeOpacity={0.35 * (1 - tile)}
            strokeWidth={4}
            strokeLinecap="round"
          />
        ))}
        {[0, 1, 2].map((r) => (
          <Label
            key={r}
            x={262}
            y={cy(r)}
            size={27}
            anchor="end"
            weight={600}
            color={
              reveal[0] > 0 && tile < 0.5 && Math.abs(lensRC.r - r) < 0.5
                ? TEAL_HI
                : r === 0
                  ? SOFT
                  : r === 1
                    ? l1 > 0
                      ? VIOLET_INK
                      : SOFT
                    : l2 > 0
                      ? VIOLET_INK
                      : SOFT
            }
            op={stag(scaffold, r * 6, 18, 4) * (r === 0 ? 1 : 0.55 + 0.45 * layers) * textOp}
          >
            {LAYER_NAMES[r]}
          </Label>
        ))}
        {[0, 1, 2].map((r) =>
          [0, 1, 2, 3, 4, 5].map((i) => {
            const u = stag(scaffold, r * 6 + i, 18, 4);
            if (u <= 0) return null;
            const lit = r === 0 ? 1 : r === 1 ? 0.5 + 0.5 * l1 : 0.5 + 0.5 * l2;
            const qGreen = r === 2 && i === 5 ? ans : 0;
            const readNow = s.get(scene.lensIn) > 0 && Math.abs(lensRC.r - r) < 0.5 && Math.abs(lensRC.c - i) < 0.5 ? 1 : 0;
            return (
              <g key={`${r}-${i}`} opacity={u}>
                <rect
                  x={cx(i) - BW / 2}
                  y={cy(r) - BH / 2}
                  width={BW}
                  height={BH}
                  rx={14}
                  fill={qGreen > 0.5 ? '#1d6e4a' : isDot(i) ? '#1e1233' : i === 5 ? '#122640' : '#161c29'}
                  stroke={
                    readNow ? TEAL_HI : qGreen > 0.5 ? GREEN_HI : isDot(i) ? '#8a62c9' : i === 5 ? BLUE_HI : '#6b7487'
                  }
                  strokeOpacity={0.45 + 0.55 * lit}
                  strokeWidth={2.5}
                />
              </g>
            );
          }),
        )}
        {/* hollow dot rings in the empty dot slots of rows 2 and 3 */}
        {[1, 2].map((r) =>
          [2, 3, 4].map((i) => {
            const filled = r === 1 && ((i === 2 && chipA > 0.98) || (i === 3 && chipB > 0.98));
            const u = stag(scaffold, r * 6 + i, 18, 4);
            return u > 0 && !filled ? (
              <circle
                key={`${r}-${i}`}
                cx={cx(i)}
                cy={cy(r)}
                r={22}
                fill="none"
                stroke="#8a62c9"
                strokeOpacity={0.55}
                strokeWidth={2.5}
                opacity={u}
              />
            ) : null;
          }),
        )}
        {/* top row tokens */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const u = stag(top, i, 6, 2);
          if (u <= 0) return null;
          const name = TOKENS[i];
          return (
            <g key={i}>
              {isDot(i) ? (
                <Dot id={ID} x={cx(i)} y={cy(0) + Math.sin(t * 1.4 + i) * 1.5} r={24} op={u} glow={0.25} seed={i} />
              ) : i === 5 ? (
                <Label x={cx(i)} y={cy(0) + 2} size={40} weight={800} color={BLUE_HI} op={u * textOp}>
                  Q
                </Label>
              ) : (
                <Chip id={ID} x={cx(i)} y={cy(0)} text={i === 0 ? '7' : '6'} size={36} op={u} scale={0.7 + 0.3 * u} textOp={chipTxt} />
              )}
              {name && (
                <Label x={cx(i)} y={cy(0) - BH / 2 - 26} size={23} color={i === 5 ? BLUE_HI : isDot(i) ? VIOLET_INK : AMBER_HI} op={u * nameOp}>
                  {name}
                </Label>
              )}
            </g>
          );
        })}

        {/* layer 1 arrows and the copied chips */}
        <AttnArrow {...A1} w={2 + 8 * W1A} p={s.get(scene.arA)} op={Math.min(1, s.get(scene.arA) * 4) * (1 - s.get(scene.arFade))} />
        <AttnArrow {...A2} w={2 + 8 * W1B} p={s.get(scene.arB)} op={Math.min(1, s.get(scene.arB) * 4) * (1 - s.get(scene.arFade))} />
        {[
          { c: chipA, a: A1, v: '7', slot: 'slot A', i: 2 },
          { c: chipB, a: A2, v: '6', slot: 'slot B', i: 3 },
        ].map(({ c, a, v, slot, i }) => {
          if (c <= 0) return null;
          const [x, y] = c < 1 ? arrowPt(a.x1, a.y1, a.x2, a.y2, a.bend, 1 - c) : [cx(i), cy(1) + 10];
          const fx = c < 1 ? lerp(x, cx(i), clamp01((c - 0.8) / 0.2)) : x;
          const fy = c < 1 ? lerp(y, cy(1) + 10, clamp01((c - 0.8) / 0.2)) : y;
          return (
            <g key={slot}>
              <Chip id={ID} x={fx} y={fy} text={v} size={32} textOp={chipTxt} />
              <Label x={cx(i)} y={cy(1) - 24} size={21} color={AMBER_HI} op={clamp01((c - 0.85) / 0.15) * nameOp}>
                {slot}
              </Label>
            </g>
          );
        })}
        {s.get(scene.scratch) > 0 && (
          <g opacity={s.get(scene.scratch)}>
            <path
              d={`M ${cx(2) - 46} ${cy(1) + BH / 2 + 10} L ${cx(2) - 46} ${cy(1) + BH / 2 + 20} L ${cx(3) + 46} ${
                cy(1) + BH / 2 + 20
              } L ${cx(3) + 46} ${cy(1) + BH / 2 + 10}`}
              fill="none"
              stroke={VIOLET_INK}
              strokeWidth={2.5}
            />
            <Label x={(cx(2) + cx(3)) / 2} y={cy(1) + BH / 2 + 46} size={28} weight={700} color={VIOLET_INK}>
              scratch paper
            </Label>
          </g>
        )}

        {/* layer 2: Q splits its attention, pulls both slots, adds */}
        <AttnArrow {...Q1} w={2 + 8 * W2[0]} p={s.get(scene.arQ)} op={Math.min(1, s.get(scene.arQ) * 4)} />
        <AttnArrow {...Q2} w={2 + 8 * W2[1]} p={s.get(scene.arQ)} op={Math.min(1, s.get(scene.arQ) * 4)} />
        {s.get(scene.arQ) > 0.6 && (
          <g opacity={clamp01((s.get(scene.arQ) - 0.6) / 0.3) * (1 - s.get(scene.side))}>
            {[
              { a: Q1, u: 0.72, v: W2[0] },
              { a: Q2, u: 0.5, v: W2[1] },
            ].map(({ a, u, v }, k) => {
              const [x, y] = arrowPt(a.x1, a.y1, a.x2, a.y2, a.bend, u);
              return (
                <g key={k}>
                  <rect x={x - 34} y={y - 17} width={68} height={34} rx={10} fill="#0b0f18" stroke={ARROW} strokeWidth={1.5} />
                  <Label x={x} y={y + 1} size={24} weight={700} color={ARROW}>
                    {v.toFixed(2)}
                  </Label>
                </g>
              );
            })}
          </g>
        )}
        {pull > 0 &&
          ans < 1 &&
          [
            { a: Q1, v: '7', dx: -34 },
            { a: Q2, v: '6', dx: 34 },
          ].map(({ a, v, dx }) => {
            const [x, y] = arrowPt(a.x1, a.y1, a.x2, a.y2, a.bend, 1 - pull);
            const m = clamp01((pull - 0.75) / 0.25);
            const fx = lerp(x, cx(5) + dx * (1 - ans), m);
            const fy = lerp(y, cy(2), m);
            return <Chip key={v} id={ID} x={fx} y={fy} text={v} size={28} op={1 - ans} />;
          })}
        {add > 0 && ans < 1 && (
          <Label x={cx(5)} y={cy(2) + 1} size={30} weight={800} color="#fff" op={add * (1 - ans)}>
            +
          </Label>
        )}
        {ans > 0 && (
          <Label x={cx(5)} y={cy(2) + 2} size={lerp(30, 50, ans)} weight={800} color="#f2fff8" op={ans * chipTxt}>
            {String(ANSWER)}
          </Label>
        )}
        {[2, 3].map((i) =>
          tile > 0 ? (
            <rect
              key={i}
              x={cx(i) - BW / 2}
              y={cy(1) - BH / 2}
              width={BW}
              height={BH}
              rx={14}
              fill="none"
              stroke={AMBER_HI}
              strokeWidth={6}
              opacity={flashAt(i === 2 ? 2 : 3)}
            />
          ) : null,
        )}
        {tile > 0 &&
          [0, 1].map((i) => (
            <rect
              key={i}
              x={cx(i) - BW / 2}
              y={cy(0) - BH / 2}
              width={BW}
              height={BH}
              rx={14}
              fill="none"
              stroke={AMBER_HI}
              strokeWidth={6}
              opacity={flashAt(i)}
            />
          ))}
        {tile > 0 && (
          <rect
            x={cx(5) - BW / 2}
            y={cy(2) - BH / 2}
            width={BW}
            height={BH}
            rx={14}
            fill="none"
            stroke={GREEN_HI}
            strokeWidth={6}
            opacity={flashAt(4)}
          />
        )}
      </g>
      <Label x={at(cx(5), cy(2))[0] + 70} y={at(cx(5), cy(2))[1] - 14} size={24} anchor="start" color={GREEN_HI} op={s.get(scene.thru)}>
        computed
      </Label>
      <Label x={at(cx(5), cy(2))[0] + 70} y={at(cx(5), cy(2))[1] + 16} size={24} anchor="start" color={GREEN_HI} op={s.get(scene.thru)}>
        through the dots
      </Label>
      <Label x={at(578, 0)[0]} y={at(0, 500)[1] + 26} size={24} color={SOFT} op={tile}>
        toy: 6 positions
      </Label>
      <ExampleTag x={44} y={44} anchor="start" text="an example: a hand-built toy" op={clamp01(scaffold * 2) * (1 - s.get(scene.block))} />

      {/* ── the known-answer badge ── */}
      {bOut < 1 && (
        <g opacity={1 - bOut}>
          {flip < 0.5 ? (
            <BigQ x={lerp(640, BX, bIn)} y={lerp(190, BY + 2, bIn)} size={lerp(150, 70, bIn) * (1 - flip * 2)} />
          ) : null}
          <g opacity={clamp01((bIn - 0.6) / 0.4)}>
            <rect x={BX - 62} y={BY - 50} width={124} height={100} rx={16} fill="#122a20" stroke={GREEN_HI} strokeWidth={2.5} />
            <Label x={BX} y={BY - 78} size={23} color={SOFT}>
              known answer
            </Label>
          </g>
          {flip >= 0.5 && (
            <Label x={BX} y={BY + 3} size={64 * (flip * 2 - 1)} weight={800} color={GREEN_HI}>
              {String(ANSWER)}
            </Label>
          )}
          <Padlock x={BX + 62} y={BY - 46} s={0.7} op={clamp01(flip * 2 - 1)} />
          <Check x={BX} y={BY + 78} s={1.2} p={s.get(scene.thru)} />
        </g>
      )}

      {/* ── gloss: what the arrows mean ── */}
      {s.get(scene.gloss) > 0 && (
        <g opacity={s.get(scene.gloss)}>
          <AttnArrow x1={1100} y1={330} x2={1210} y2={330} w={10} bend={-14} />
          <AttnArrow x1={1100} y1={376} x2={1210} y2={376} w={2.5} bend={-14} />
          <Label x={1155} y={420} size={22}>
            thickness = weight
          </Label>
        </g>
      )}

      {/* ── the lens grid ── */}
      {gridOp > 0 && (
        <g>
          {LENS_ROWS.map((name, r) => (
            <Label
              key={name}
              x={GX0 - 14}
              y={gy(r)}
              size={22}
              anchor="end"
              color={r === 3 ? GREEN_HI : r === 0 ? AMBER_HI : AMBER_HI}
              op={gridOp * (0.75 + 0.25 * Math.sin(Math.PI * stag(s.get(scene.rowsPulse), r, 4, 1.5)))}
            >
              {name}
            </Label>
          ))}
          {['A', 'B', '', '', '', 'Q'].map((h, i) =>
            isDot(i) ? (
              <Dot key={i} id={ID} x={gx(i)} y={GY0 - 22} r={9} op={gridOp} />
            ) : (
              <Label key={i} x={gx(i)} y={GY0 - 22} size={22} color={i === 5 ? BLUE_HI : AMBER_HI} op={gridOp}>
                {h}
              </Label>
            ),
          )}
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4, 5].map((i) => {
              const u = stag(gridOp, r * 6 + i, 24, 4);
              const l = shown(i);
              const v = l >= 0 ? LENS[l][r][i] : 0;
              const on = Math.abs(v) > 0.5;
              const pulse = Math.sin(Math.PI * stag(s.get(scene.rowsPulse), r, 4, 1.5));
              return (
                <g key={`${r}-${i}`} opacity={u}>
                  <rect
                    x={gx(i) - GC / 2 + 3}
                    y={gy(r) - GC / 2 + 3}
                    width={GC - 6}
                    height={GC - 6}
                    rx={8}
                    fill={on ? (r === 3 ? '#1d6e4a' : '#5a3f0a') : '#121826'}
                    stroke={on ? (r === 3 ? GREEN_HI : AMBER_HI) : TEALC}
                    strokeOpacity={on ? 1 : 0.35 + 0.4 * pulse}
                    strokeWidth={2}
                  />
                  {on && (
                    <Label x={gx(i)} y={gy(r) + 1} size={26} weight={800} color={r === 3 ? '#eafff4' : '#ffe6a8'}>
                      {String(Math.round(v))}
                    </Label>
                  )}
                </g>
              );
            }),
          )}
          <Label x={gx(2.5)} y={GY0 - 136} size={27} weight={700} color={TEAL_HI} op={s.get(scene.g1)}>
            residual stream
          </Label>
          <Label x={gx(2.5)} y={GY0 - 104} size={22} op={s.get(scene.g1)}>
            = each spot’s running notes
          </Label>
          <Label x={gx(2.5)} y={GY0 - 64} size={22} color={TEAL_HI} op={s.get(scene.g2)}>
            lens: read the notes as numbers
          </Label>
          {s.get(scene.legible) > 0 && (
            <g opacity={s.get(scene.legible)}>
              <path
                d={`M ${GX0} ${GY0 + 4 * GC + 10} L ${GX0} ${GY0 + 4 * GC + 22} L ${GX0 + 6 * GC} ${GY0 + 4 * GC + 22} L ${
                  GX0 + 6 * GC
                } ${GY0 + 4 * GC + 10}`}
                fill="none"
                stroke={TEAL_HI}
                strokeWidth={2.5}
                pathLength={1}
                strokeDasharray={`${s.get(scene.legible)} 1`}
              />
              <Label x={gx(2.5)} y={GY0 + 4 * GC + 52} size={30} weight={700} color={TEAL_HI}>
                legible
              </Label>
            </g>
          )}
        </g>
      )}

      {/* ── the playbook, beside the tile ── */}
      {s.get(scene.play[0]) > 0 && s.get(scene.playOut) < 1 && (
        <g opacity={1 - s.get(scene.playOut)}>
          {['know the intermediates', 'read every layer and position', 'see where they surface'].map((txt, k) => {
            const u = s.get(scene.play[k]);
            return (
              <g key={k} opacity={u} transform={`translate(${(1 - u) * 30} 0)`}>
                <Check x={590} y={210 + k * 72} s={1.1} p={u} color={TEAL_HI} />
                <Label x={622} y={210 + k * 72} size={32} anchor="start" weight={600}>
                  {txt}
                </Label>
              </g>
            );
          })}
        </g>
      )}

      {/* ── the real model: a giant pale block ── */}
      {s.get(scene.block) > 0 && (
        <g opacity={s.get(scene.block)}>
          {(() => {
            const b = s.get(scene.block);
            const h = BLK.h * b;
            const y = BLK.y + BLK.h - h;
            const rows = 40;
            const cols = 56;
            return (
              <g>
                <rect x={BLK.x} y={y} width={BLK.w} height={h} rx={18} fill="#1b2130" stroke="#8d96aa" strokeOpacity={0.6} strokeWidth={2} />
                <clipPath id={`${ID}-blk`}>
                  <rect x={BLK.x} y={y} width={BLK.w} height={h} rx={18} />
                </clipPath>
                <g clipPath={`url(#${ID}-blk)`} opacity={0.5}>
                  {Array.from({ length: rows }, (_, r) => (
                    <line key={`r${r}`} x1={BLK.x} x2={BLK.x + BLK.w} y1={BLK.y + (r * BLK.h) / rows} y2={BLK.y + (r * BLK.h) / rows} stroke="#8d96aa" strokeOpacity={0.25} />
                  ))}
                  {Array.from({ length: cols }, (_, c) => (
                    <line key={`c${c}`} y1={BLK.y} y2={BLK.y + BLK.h} x1={BLK.x + (c * BLK.w) / cols} x2={BLK.x + (c * BLK.w) / cols} stroke="#8d96aa" strokeOpacity={0.2} />
                  ))}
                </g>
              </g>
            );
          })()}
          <Label x={BLK.x + BLK.w / 2} y={BLK.y + 70} size={46} weight={800}>
            Kimi K2
          </Label>
          <Label x={BLK.x + BLK.w / 2} y={BLK.y + 116} size={30} color={SOFT}>
            1 trillion parameters
          </Label>
          <Label x={BLK.x + BLK.w * 0.72} y={BLK.y + BLK.h * 0.6} size={84} weight={800} color={VIOLET_INK} op={s.get(scene.tidy)}>
            tidy?
          </Label>
        </g>
      )}

      <Lens id={ID} x={lensX} y={lensY} r={lensR} draw={s.get(scene.lensIn)} handle={1} />
    </g>
  );
}

export const vizScene = () => scene;

// Reading Between the Dots, chapter 3: one toy splits into two wirings with the same answer, 13; their real attention
// grids show a relay and a shortcut; ablating the dots kills one (13 → 0), a donor transplant flips it (13 → 7).
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER_HI,
  ARROW,
  AttnArrow,
  BLUE_HI,
  CastDefs,
  Chip,
  Dot,
  ExampleTag,
  GREEN_HI,
  GREY_HI,
  Label,
  RED,
  SOFT,
  TEAL_HI,
  VIOLET_INK,
  clamp01,
  lerp,
  mix,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-filler-tokens-3';

// ── the two toys, computed for real (chapter 2's machine, two wirings) ───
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
function embed(a: number, b: number): Mat {
  const X: Mat = Array.from({ length: P }, () => Array(DIM).fill(0));
  for (let i = 0; i < P; i++) X[i][i] = 1;
  X[0][6] = a / SCALE;
  X[1][6] = b / SCALE;
  return X;
}
const ablateRow = (a2: Mat): Mat =>
  a2.map((row) => {
    const r = row.map((w, j) => (j === 2 || j === 3 ? 0 : w));
    const s = r.reduce((x, y) => x + y, 0) || 1;
    return r.map((w) => w / s);
  });
interface Out {
  H: Mat;
  a1A: Mat;
  a1B: Mat;
  a2: Mat;
  ans: number;
}
function runRelay(a: number, b: number, ablate = false, transplant: Mat | null = null): Out {
  const X = embed(a, b);
  const a1A = attnRows(Array.from({ length: P }, (_, i) => (i === 2 ? [0] : [5])));
  const a1B = attnRows(Array.from({ length: P }, (_, i) => (i === 3 ? [1] : [5])));
  const H = X.map((r) => [...r]);
  for (let i = 0; i < P; i++) {
    H[i][7] += a1A[i].reduce((s, w, j) => s + w * X[j][6], 0);
    H[i][8] += a1B[i].reduce((s, w, j) => s + w * X[j][6], 0);
  }
  if (transplant) {
    H[2] = transplant[2].slice();
    H[3] = transplant[3].slice();
  }
  let a2 = attnRows(Array.from({ length: P }, (_, i) => (i === 5 ? [2, 3] : [5])));
  if (ablate) a2 = ablateRow(a2);
  const O = H.map((r) => [...r]);
  for (let i = 0; i < P; i++) O[i][9] += 2 * a2[i].reduce((s, w, j) => s + w * (H[j][7] + H[j][8]), 0);
  return { H, a1A, a1B, a2, ans: O[5][9] * SCALE };
}
function runDirect(a: number, b: number, ablate = false, transplant: Mat | null = null): Out {
  const X = embed(a, b);
  const H = X.map((r) => [...r]);
  if (transplant) {
    H[2] = transplant[2].slice();
    H[3] = transplant[3].slice();
  }
  let a2 = attnRows(Array.from({ length: P }, (_, i) => (i === 5 ? [0, 1] : [5])));
  if (ablate) a2 = ablateRow(a2);
  const O = H.map((r) => [...r]);
  for (let i = 0; i < P; i++) O[i][9] += 2 * a2[i].reduce((s, w, j) => s + w * H[j][6], 0);
  const none = attnRows(Array.from({ length: P }, () => [5]));
  return { H, a1A: none, a1B: none, a2, ans: O[5][9] * SCALE };
}
const RELAY = runRelay(7, 6); // 13.00
const DIRECT = runDirect(7, 6); // 13.00
const RELAY_ABL = runRelay(7, 6, true); // 0.00
const DIRECT_ABL = runDirect(7, 6, true); // 13.00
const DONOR = runRelay(3, 4); // 7.00
const RELAY_TX = runRelay(7, 6, false, DONOR.H); // 7.00
const DIRECT_TX = runDirect(7, 6, false, runDirect(3, 4).H); // 13.00
const R = (v: number) => Math.round(v);

// the attention map drawn for each model: the row of each position at the layer where it does its work
// (dots at layer 1, the question at layer 2); positions that do nothing are left dark
function mapOf(m: Out, relay: boolean): Mat {
  const z: Mat = Array.from({ length: P }, () => Array(P).fill(0));
  if (relay) {
    z[2] = m.a1A[2].slice();
    z[3] = m.a1B[3].slice();
  }
  z[5] = m.a2[5].slice();
  return z;
}
const MAP_RELAY = mapOf(RELAY, true);
const MAP_DIRECT = mapOf(DIRECT, false);

// ── layout ───────────────────────────────────────────────────────────────
const C = 50; // cell
const TOK = ['7', '6', '', '', '', 'Q'];
const isDot = (i: number) => i >= 2 && i <= 4;
interface Place {
  x: number;
  y: number;
  k: number;
}
const START: Place = { x: 430, y: 270, k: 1.4 };
const A0_REL: Place = { x: 110, y: 330, k: 1.35 };
const A0_DIR: Place = { x: 765, y: 330, k: 1.35 };
const A_REL: Place = { x: 190, y: 210, k: 1 };
const A_DIR: Place = { x: 790, y: 210, k: 1 };
const B_REL: Place = { x: 74, y: 214, k: 0.78 };
const B_DIR: Place = { x: 362, y: 214, k: 0.78 };
const RELAY_COL = VIOLET_INK;
const DIRECT_COL = '#9fb6d6';

// the table (stage coordinates)
const TB = { x: 650, cRel: 1000, cDir: 1160, head: 176, rows: [240, 310, 380], tags: 432 };
const ROW_NAMES = ['clean run', 'ablate the dots', 'transplant'];

// the paper's bars
const BARS = { base: 446, px: 13, x1: 740, x2: 980, w: 120 };

// donor strip / rank line
const DONOR_Y = 92;
const donorX = (i: number) => 800 + i * 52;
const RANK = { x0: 690, x1: 1190, y: 100 };
const rankX = (r: number) => RANK.x0 + ((r - 1) / 99) * (RANK.x1 - RANK.x0);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — one toy splits into two with the same 13
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(0, 'models') - 0.1, dur: 1.3, ease: ease.move });
  const both = tl.channel('both', 0);
  tl.tween(both, 1, { at: voice.on(0, 'thirteen') - 0.1, dur: 0.6, ease: ease.enter });
  const nameRel = tl.channel('nameRel', 0);
  const nameDir = tl.channel('nameDir', 0);
  tl.tween(nameRel, 1, { at: voice.on(0, 'genuinely'), dur: 0.6, ease: ease.enter });
  tl.tween(nameDir, 1, { at: voice.on(0, 'ignores'), dur: 0.6, ease: ease.enter });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(0, 'indistinguishable') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(both, 0, { at: voice.on(1, 'attention map'), dur: 0.5, ease: ease.enter });
  tl.tween(same, 0, { at: voice.on(1, 'attention map'), dur: 0.5, ease: ease.enter });

  // line 1 — relay attention map
  const rise = tl.channel('rise', 0);
  tl.tween(rise, 1, { at: voice.on(1, 'attention map') - 0.1, dur: 1.1, ease: ease.move });
  const gridRel = tl.channel('gridRel', 0);
  tl.tween(gridRel, 1, { at: voice.on(1, 'attention map') + 0.4, dur: 1.2, ease: ease.linear });
  const hiBarely = tl.channel('hiBarely', 0);
  const hop1 = tl.channel('hop1', 0);
  const hop2 = tl.channel('hop2', 0);
  const hopLbl = tl.channel('hopLbl', 0);
  tl.tween(hiBarely, 1, { at: voice.on(1, 'barely'), dur: 0.5, ease: ease.enter });
  tl.tween(hiBarely, 0, { at: voice.on(1, 'flows'), dur: 0.4, ease: ease.enter });
  tl.tween(hop1, 1, { at: voice.on(1, 'flows through the dots') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(hop2, 1, { at: voice.on(1, 'look back') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(hopLbl, 1, { at: voice.on(1, 'two hop') - 0.1, dur: 0.6, ease: ease.enter });

  // line 2 — the direct map, dark rows and columns; the paper's bars
  const gridDir = tl.channel('gridDir', 0);
  tl.tween(gridDir, 1, { at: voice.on(2, 'direct model') - 0.1, dur: 1.2, ease: ease.linear });
  const hopD = tl.channel('hopD', 0);
  tl.tween(hopD, 1, { at: voice.on(2, 'direct model') + 0.5, dur: 1.0, ease: ease.draw });
  const dark = tl.channel('dark', 0);
  tl.tween(dark, 1, { at: voice.on(2, 'dark rows') - 0.1, dur: 0.8, ease: ease.enter });
  const side = tl.channel('side', 0);
  tl.tween(side, 1, { at: voice.on(2, 'at scale') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(hopLbl, 0, { at: voice.on(2, 'at scale') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dark, 0, { at: voice.on(2, 'at scale') - 0.1, dur: 0.6, ease: ease.enter });
  const barTitle = tl.channel('barTitle', 0);
  tl.tween(barTitle, 1, { at: voice.on(2, "answer's attention") - 0.1, dur: 0.6, ease: ease.enter });
  const bar1 = tl.channel('bar1', 0);
  const fall = tl.channel('fall', 0);
  tl.tween(bar1, 1, { at: voice.on(2, 'sixteen') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(fall, 1, { at: voice.on(2, 'three or four') - 0.1, dur: 0.9, ease: ease.move });
  const barsOut = tl.channel('barsOut', 0);
  tl.tween(barsOut, 1, { at: voice.on(3, 'intervene'), dur: 0.6, ease: ease.enter });

  // line 3 — the table; ablate the final layer's reads of the dots
  const table = tl.channel('table', 0);
  tl.tween(table, 1, { at: voice.on(3, 'First experiment') - 0.1, dur: 0.8, ease: ease.enter });
  const ablGloss = tl.channel('ablGloss', 0);
  tl.tween(ablGloss, 1, { at: voice.on(3, 'forbid'), dur: 0.6, ease: ease.enter });
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: voice.on(3, 'forbid') + 0.1, dur: 1.0, ease: ease.draw });
  const renorm = tl.channel('renorm', 0);
  tl.tween(renorm, 1, { at: voice.on(3, 'renormalize'), dur: 0.9, ease: ease.move });

  // line 4 — relay 13 → 0, direct holds
  const relayVal = tl.channel('relayVal', R(RELAY.ans));
  const relayCol = tl.channel('relayCol', GREEN_HI);
  const row2 = tl.channel('row2', 0);
  const row2d = tl.channel('row2d', 0);
  tl.tween(row2, 1, { at: voice.on(4, 'falls') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(relayVal, R(RELAY_ABL.ans), { at: voice.on(4, 'thirteen'), dur: 0.9, ease: ease.move });
  tl.tween(relayCol, RED, { at: voice.on(4, 'thirteen'), dur: 0.6, ease: ease.enter });
  tl.tween(row2d, 1, { at: voice.on(4, 'direct model') - 0.1, dur: 0.5, ease: ease.enter });
  const tagLB = tl.channel('tagLB', 0);
  const tagSc = tl.channel('tagSc', 0);
  tl.tween(tagLB, 1, { at: voice.on(4, 'load bearing') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tagSc, 1, { at: voice.on(4, 'scenery') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tagLB, 0, { at: voice.on(5, 'transplant'), dur: 0.5, ease: ease.enter });
  tl.tween(tagSc, 0, { at: voice.on(5, 'transplant'), dur: 0.5, ease: ease.enter });

  // line 5 — undo the cut; a donor run whose answer is 7; its dots' states fly over
  const l5 = voice.at(5);
  tl.tween(cut, 0, { at: l5, dur: 0.6, ease: ease.enter });
  tl.tween(renorm, 0, { at: l5, dur: 0.6, ease: ease.enter });
  tl.tween(ablGloss, 0, { at: l5, dur: 0.5, ease: ease.enter });
  tl.tween(relayVal, R(RELAY.ans), { at: l5, dur: 0.6, ease: ease.move });
  tl.tween(relayCol, GREEN_HI, { at: l5, dur: 0.6, ease: ease.enter });
  const ablLock = tl.channel('ablLock', 0);
  tl.tween(ablLock, 1, { at: l5 - 0.05, dur: 0.05, ease: ease.linear });
  const donor = tl.channel('donor', 0);
  tl.tween(donor, 1, { at: voice.on(5, 'donor prompt') - 0.1, dur: 1.0, ease: ease.linear });
  const donorAns = tl.channel('donorAns', 0);
  tl.tween(donorAns, 1, { at: voice.on(5, 'seven') - 0.1, dur: 0.5, ease: ease.pop });
  const donorHS = tl.channel('donorHS', 0);
  tl.tween(donorHS, 1, { at: voice.on(5, 'hidden states') - 0.1, dur: 0.6, ease: ease.enter });
  const txGloss = tl.channel('txGloss', 0);
  tl.tween(txGloss, 1, { at: voice.on(5, 'splice'), dur: 0.6, ease: ease.enter });
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.on(5, 'filler positions only') - 0.1, dur: 1.5, ease: ease.move });

  // line 6 — relay answers 7; the paper's rank 96 → 11
  const row3 = tl.channel('row3', 0);
  tl.tween(row3, 1, { at: voice.on(6, 'now answers') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(relayVal, R(RELAY_TX.ans), { at: voice.on(6, 'seven') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(relayCol, VIOLET_INK, { at: voice.on(6, 'seven') - 0.1, dur: 0.6, ease: ease.enter });
  const trail = tl.channel('trail', 0);
  tl.tween(trail, 1, { at: voice.on(6, 'smuggled'), dur: 1.6, ease: ease.draw });
  const donorOut = tl.channel('donorOut', 0);
  tl.tween(donorOut, 1, { at: voice.on(6, 'now answers') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(txGloss, 0, { at: voice.on(6, 'now answers') - 0.1, dur: 0.5, ease: ease.enter });
  const chipQuiet = tl.channel('chipQuiet', 0);
  tl.tween(chipQuiet, 1, { at: voice.on(6, 'at scale') - 0.3, dur: 0.5, ease: ease.enter });
  const rank = tl.channel('rank', 0);
  const rankVal = tl.channel('rankVal', 96);
  tl.tween(rank, 1, { at: voice.on(6, 'rank ninety six') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(rankVal, 11, { at: voice.on(6, 'rank eleven') - 0.1, dur: 1.0, ease: ease.move });

  // line 7 — three fingerprint stamps
  const stamp = [0, 1, 2].map((k) => tl.channel(`stamp${k}`, 0));
  tl.tween(stamp[0], 1, { at: voice.on(7, 'relay') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(stamp[1], 1, { at: voice.on(7, 'under the lens') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(stamp[2], 1, { at: voice.on(7, 'ablation') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(rank, 0, { at: voice.after(6, 'rank eleven') + 2.0, dur: 0.6, ease: ease.enter });

  return {
    tl,
    life,
    split,
    both,
    nameRel,
    nameDir,
    same,
    rise,
    gridRel,
    hiBarely,
    hop1,
    hop2,
    hopLbl,
    gridDir,
    hopD,
    dark,
    side,
    barTitle,
    bar1,
    fall,
    barsOut,
    table,
    ablGloss,
    cut,
    renorm,
    relayVal,
    relayCol,
    ablLock,
    row2,
    row2d,
    tagLB,
    tagSc,
    donor,
    donorAns,
    donorHS,
    txGloss,
    fly,
    row3,
    trail,
    chipQuiet,
    donorOut,
    rank,
    rankVal,
    stamp,
  };
}
const scene = buildScene();

const lerpPlace = (a: Place, b: Place, u: number): Place => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), k: lerp(a.k, b.k, u) });
const tokX = (i: number) => i * C + C / 2;
const TOK_Y = -30;

/** one model: its token row, header arcs and attention grid, in local coordinates (grid at 0,0, 6×50) */
function Model({
  p,
  map,
  grid,
  arcs,
  textOp,
  t,
  cut,
  renorm,
  darkOp,
  hi,
  chips,
  numOp,
}: {
  p: Place;
  numOp: number;
  map: Mat;
  grid: number;
  arcs: { from: number; to: number; w: number; p: number }[];
  textOp: number;
  t: number;
  cut: number;
  renorm: number;
  darkOp: number;
  hi: { r: number; c0: number; c1: number; op: number; color: string; dash?: boolean }[];
  chips: { i: number; v: string; op: number; txt: number; ring: boolean }[];
}): ReactElement {
  // the drawn weights: the question's row redistributes when its reads of the dots are cut
  const ablMap = map.map((row, r) => (r === 5 ? ablateRow([row])[0] : row));
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.k})`}>
      {/* token row */}
      {TOK.map((v, i) =>
        isDot(i) ? (
          <Dot key={i} id={ID} x={tokX(i)} y={TOK_Y + Math.sin(t * 1.4 + i) * 1.2} r={16} glow={0.25} seed={i} />
        ) : i === 5 ? (
          <g key={i}>
            <rect x={tokX(i) - 19} y={TOK_Y - 19} width={38} height={38} rx={8} fill="#122640" stroke={BLUE_HI} strokeWidth={2} />
            <Label x={tokX(i)} y={TOK_Y + 1} size={26} weight={800} color={BLUE_HI} op={textOp}>
              Q
            </Label>
          </g>
        ) : (
          <Chip key={i} id={ID} x={tokX(i)} y={TOK_Y} text={v} size={26} textOp={textOp} />
        ),
      )}
      {chips.map((c) =>
        c.op <= 0 ? null : c.ring ? (
          <circle key={`c${c.i}`} cx={tokX(c.i)} cy={TOK_Y} r={21} fill="none" stroke={AMBER_HI} strokeWidth={3.5} opacity={c.op} />
        ) : (
          <Chip key={`c${c.i}`} id={ID} x={tokX(c.i)} y={TOK_Y} text={c.v} size={26} op={c.op} textOp={c.txt} />
        ),
      )}
      {arcs.map((a, k) => (
        <AttnArrow
          key={k}
          x1={tokX(a.from) - 4}
          y1={TOK_Y - 20}
          x2={tokX(a.to) + 4}
          y2={TOK_Y - 20}
          w={a.w}
          bend={18 + Math.abs(a.from - a.to) * 7}
          p={a.p}
          op={Math.min(1, a.p * 4)}
        />
      ))}
      {/* grid */}
      {grid > 0 &&
        map.map((row, r) =>
          row.map((w0, c) => {
            const u = stag(grid, r * 6 + c, 36, 8);
            if (u <= 0) return null;
            const w = lerp(w0, ablMap[r][c], renorm);
            const lit = w > 0.02;
            return (
              <g key={`${r}-${c}`} opacity={u}>
                <rect
                  x={c * C + 2}
                  y={r * C + 2}
                  width={C - 4}
                  height={C - 4}
                  rx={7}
                  fill={lit ? mix('#24163c', '#a678ea', w) : '#121826'}
                  stroke={lit ? '#d6c2ff' : '#2a3142'}
                  strokeOpacity={lit ? 0.6 : 1}
                  strokeWidth={1.5}
                />
                {lit && w > 0.3 && (
                  <Label x={c * C + C / 2} y={r * C + C / 2 + 1} size={26} weight={700} color="#fff" op={numOp}>
                    {w > 0.95 ? '1.0' : w.toFixed(2).replace(/^0/, '')}
                  </Label>
                )}
              </g>
            );
          }),
        )}
      {/* row names */}
      {grid > 0 &&
        TOK.map((v, r) =>
          isDot(r) ? (
            <Dot key={`rl${r}`} id={ID} x={-20} y={r * C + C / 2} r={8} op={grid} />
          ) : (
            <rect
              key={`rl${r}`}
              x={-29}
              y={r * C + C / 2 - 9}
              width={18}
              height={18}
              rx={r === 5 ? 3 : 5}
              fill={r === 5 ? '#122640' : AMBER_HI}
              stroke={r === 5 ? BLUE_HI : 'none'}
              strokeWidth={2}
              opacity={grid}
            />
          ),
        )}
      {/* dark rows and columns */}
      {darkOp > 0 && (
        <g opacity={darkOp}>
          <rect x={2 * C} y={-2} width={3 * C} height={6 * C + 4} rx={8} fill="#000" fillOpacity={0.35} stroke={GREY_HI} strokeDasharray="6 6" strokeWidth={2} />
          <rect x={-2} y={2 * C} width={6 * C + 4} height={3 * C} rx={8} fill="#000" fillOpacity={0.35} stroke={GREY_HI} strokeDasharray="6 6" strokeWidth={2} />
        </g>
      )}
      {/* highlight rings */}
      {hi.map((h, k) =>
        h.op > 0 ? (
          <rect
            key={k}
            x={h.c0 * C - 3}
            y={h.r * C - 3}
            width={(h.c1 - h.c0 + 1) * C + 6}
            height={C + 6}
            rx={10}
            fill="none"
            stroke={h.color}
            strokeWidth={3.5}
            strokeDasharray={h.dash ? '7 6' : undefined}
            opacity={h.op}
          />
        ) : null,
      )}
      {/* the ablation: the final layer may not read the dots */}
      {cut > 0 && (
        <g>
          <line
            x1={2 * C + 4}
            x2={2 * C + 4 + (3 * C - 8) * cut}
            y1={5 * C + C / 2}
            y2={5 * C + C / 2}
            stroke={RED}
            strokeWidth={10}
            strokeLinecap="round"
          />
          {[2, 3, 4].map((c) => (
            <g key={c} opacity={clamp01(cut * 3 - (c - 2))}>
              <line x1={c * C + 10} y1={5 * C + 10} x2={c * C + C - 10} y2={5 * C + C - 10} stroke={RED} strokeWidth={4} />
              <line x1={c * C + C - 10} y1={5 * C + 10} x2={c * C + 10} y2={5 * C + C - 10} stroke={RED} strokeWidth={4} />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }): ReactElement {
  const t = s.get(scene.life);
  const split = s.get(scene.split);
  const side = s.get(scene.side);
  const rise = s.get(scene.rise);
  const pRel = side > 0 ? lerpPlace(A_REL, B_REL, side) : rise > 0 ? lerpPlace(A0_REL, A_REL, rise) : lerpPlace(START, A0_REL, split);
  const pDir = side > 0 ? lerpPlace(A_DIR, B_DIR, side) : rise > 0 ? lerpPlace(A0_DIR, A_DIR, rise) : lerpPlace(START, A0_DIR, split);
  const textOp = 1 - side;
  const badgeOp = 1 - side;
  const cut = s.get(scene.cut);
  const renorm = s.get(scene.renorm);
  const fly = s.get(scene.fly);
  const hop1 = s.get(scene.hop1);
  const hop2 = s.get(scene.hop2);
  const hopD = s.get(scene.hopD);
  const relayVal = s.get(scene.relayVal);
  const relayCol = s.get(scene.relayCol);
  const stamps = scene.stamp.map((c) => s.get(c));

  // stage point of a model's local point
  const at = (p: Place, x: number, y: number): [number, number] => [p.x + x * p.k, p.y + y * p.k];

  // title and answer badge for each model, at fixed readable sizes
  const head = (p: Place, name: string, color: string, nameOp: number, val: string, col: string, key: string) => {
    const [lx, ly] = at(p, 0, -118);
    const [rx] = at(p, 6 * C, 0);
    const bw = lerp(80, 62, side);
    const bh = lerp(60, 46, side);
    const by = ly + lerp(0, 4, side);
    return (
      <g key={key}>
        <Label x={lx} y={ly} size={lerp(30, 24, side)} weight={700} anchor="start" color={color} op={nameOp}>
          {name}
        </Label>
        <g opacity={badgeOp}>
          <rect x={rx - bw} y={by - bh / 2} width={bw} height={bh} rx={12} fill="#0f2a20" stroke={col} strokeWidth={2.5} />
          <rect x={rx - bw} y={by - bh / 2} width={bw} height={bh} rx={12} fill={col} opacity={0.22} />
          {badgeOp > 0.01 && (
            <Label x={rx - bw / 2} y={by + 2} size={lerp(42, 32, side)} weight={800} color={col}>
              {val}
            </Label>
          )}
        </g>
      </g>
    );
  };

  // transplanted chips: from the donor's dots to both models' first two dots
  const donor = s.get(scene.donor);
  const donorOut = s.get(scene.donorOut);
  const donorHS = s.get(scene.donorHS);
  const chipTxt = 1 - s.get(scene.chipQuiet);
  const chipsFor = (p: Place, ring: boolean) =>
    [2, 3].map((i) => ({ i, v: i === 2 ? '3' : '4', op: fly >= 1 ? 1 : 0, txt: chipTxt, ring })).filter(() => fly >= 1 && p.k > 0);

  const arcsRel = [
    { from: 5, to: 2, w: 2 + 8 * MAP_RELAY[5][2] * (1 - cut), p: hop1 },
    { from: 5, to: 3, w: 2 + 8 * MAP_RELAY[5][3] * (1 - cut), p: hop1 },
    { from: 2, to: 0, w: 2 + 8 * MAP_RELAY[2][0], p: hop2 },
    { from: 3, to: 1, w: 2 + 8 * MAP_RELAY[3][1], p: hop2 },
  ];
  const arcsDir = [
    { from: 5, to: 0, w: 2 + 8 * MAP_DIRECT[5][0], p: hopD },
    { from: 5, to: 1, w: 2 + 8 * MAP_DIRECT[5][1], p: hopD },
  ];
  const hiBarely = s.get(scene.hiBarely);
  const hiRel = [
    { r: 5, c0: 0, c1: 1, op: hiBarely, color: GREY_HI, dash: true },
    { r: 5, c0: 2, c1: 3, op: hop1 * (1 - side), color: '#e9dcff' },
    { r: 2, c0: 0, c1: 0, op: hop2 * (1 - side), color: '#e9dcff' },
    { r: 3, c0: 1, c1: 1, op: hop2 * (1 - side), color: '#e9dcff' },
  ];
  const hiDir = [{ r: 5, c0: 0, c1: 1, op: hopD * (1 - side), color: '#e9dcff' }];

  const table = s.get(scene.table);
  const row2 = s.get(scene.row2);
  const row2d = s.get(scene.row2d);
  const row3 = s.get(scene.row3);
  const bar1 = s.get(scene.bar1);
  const fall = s.get(scene.fall);
  const barsOut = s.get(scene.barsOut);
  const rank = s.get(scene.rank);
  const rankVal = s.get(scene.rankVal);

  return (
    <g>
      <CastDefs id={ID} />

      <Model
        p={pRel}
        map={MAP_RELAY}
        grid={s.get(scene.gridRel)}
        arcs={arcsRel}
        textOp={textOp}
        t={t}
        cut={cut}
        renorm={renorm}
        darkOp={0}
        hi={hiRel}
        chips={chipsFor(pRel, false)}
        numOp={1 - s.get(scene.gridDir)}
      />
      {split > 0.02 && (
        <Model
          p={pDir}
          map={MAP_DIRECT}
          grid={s.get(scene.gridDir)}
          arcs={arcsDir}
          textOp={textOp}
          t={t}
          cut={cut}
          renorm={renorm}
          darkOp={s.get(scene.dark)}
          hi={hiDir}
          chips={chipsFor(pDir, true)}
          numOp={s.get(scene.gridDir) * (1 - side)}
        />
      )}
      {head(pRel, 'relay model', RELAY_COL, s.get(scene.nameRel), String(Math.round(relayVal)), relayCol, 'hr')}
      {split > 0.02 && head(pDir, 'direct model', DIRECT_COL, s.get(scene.nameDir), String(R(DIRECT.ans)), GREEN_HI, 'hd')}

      {/* line 0: both answer 13; from outside, the same */}
      <Label x={640} y={420} size={32} weight={600} op={s.get(scene.both)}>
        both answer 13
      </Label>
      <Label x={640} y={186} size={96} weight={800} color={GREEN_HI} op={s.get(scene.same)}>
        =
      </Label>
      <Label x={640} y={250} size={26} color={SOFT} op={s.get(scene.same)}>
        from outside
      </Label>

      {/* hop labels */}
      <Label x={at(pRel, 6 * C + 14, 0)[0]} y={at(pRel, 0, 5.5 * C)[1]} size={22} weight={700} anchor="start" color={ARROW} op={s.get(scene.hopLbl)}>
        hop 1: question → dots
      </Label>
      <Label x={at(pRel, 6 * C + 14, 0)[0]} y={at(pRel, 0, 3 * C)[1]} size={22} weight={700} anchor="start" color={ARROW} op={s.get(scene.hopLbl)}>
        hop 2: dots → operands
      </Label>
      <ExampleTag x={640} y={548} text="an example: toy numbers" op={clamp01(split * 3) * (1 - side)} />
      <ExampleTag x={333} y={486} text="an example: toy numbers" op={side} />

      {/* ── the paper's bars (line 2) ── */}
      {s.get(scene.barTitle) > 0 && barsOut < 1 && (
        <g opacity={(1 - barsOut) * s.get(scene.barTitle)}>
          <Label x={920} y={116} size={28} weight={700}>
            answer looks at question
          </Label>
          <Label x={920} y={150} size={22} color={SOFT}>
            the paper, DeepSeek V3, layer 40
          </Label>
          <line x1={700} x2={1140} y1={BARS.base} y2={BARS.base} stroke="#cfd6e2" strokeOpacity={0.6 * bar1} strokeWidth={2} />
          {bar1 > 0 && (
            <g>
              <rect
                x={BARS.x1}
                y={BARS.base - 15.8 * BARS.px * bar1}
                width={BARS.w}
                height={15.8 * BARS.px * bar1}
                rx={6}
                fill={`url(#${ID}-gbar)`}
              />
              <Label x={BARS.x1 + BARS.w / 2} y={BARS.base - 15.8 * BARS.px - 36} size={56} weight={800} color={GREY_HI} op={bar1}>
                15.8%
              </Label>
              <Label x={BARS.x1 + BARS.w / 2} y={BARS.base + 26} size={22} color={GREY_HI} op={bar1}>
                no dots
              </Label>
            </g>
          )}
          {fall > 0 && (
            <g>
              {/* a copy of the first bar slides over and drops to 3–4% */}
              {(() => {
                const h = lerp(15.8, 4, fall) * BARS.px;
                const x = lerp(BARS.x1, BARS.x2, Math.min(1, fall * 1.6));
                return (
                  <g>
                    <rect x={x} y={BARS.base - h} width={BARS.w} height={h} rx={6} fill={`url(#${ID}-vbar)`} />
                    <rect x={x} y={BARS.base - 4 * BARS.px} width={BARS.w} height={BARS.px} fill="#fff" opacity={0.25 * fall} />
                  </g>
                );
              })()}
              <path
                d={`M ${BARS.x1 + BARS.w + 10} ${BARS.base - 15.8 * BARS.px + 10} Q ${(BARS.x1 + BARS.x2 + BARS.w) / 2 + 30} ${
                  BARS.base - 15.8 * BARS.px
                } ${BARS.x2 + BARS.w / 2} ${BARS.base - 4 * BARS.px - 70}`}
                fill="none"
                stroke={RED}
                strokeWidth={5}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={`${fall} 1`}
              />
              <Label x={BARS.x2 + BARS.w / 2} y={BARS.base - 4 * BARS.px - 36} size={56} weight={800} color={VIOLET_INK} op={clamp01(fall * 2 - 1)}>
                3–4%
              </Label>
              <Label x={BARS.x2 + BARS.w / 2} y={BARS.base + 26} size={22} color={VIOLET_INK} op={fall}>
                with dots
              </Label>
            </g>
          )}
        </g>
      )}

      {/* ── the table ── */}
      {table > 0 && (
        <g opacity={table}>
          <Label x={TB.cRel} y={TB.head} size={26} weight={700} color={RELAY_COL}>
            relay
          </Label>
          <Label x={TB.cDir} y={TB.head} size={26} weight={700} color={DIRECT_COL}>
            direct
          </Label>
          <line x1={TB.x} x2={1200} y1={TB.head + 26} y2={TB.head + 26} stroke="#8d96aa" strokeOpacity={0.4} strokeWidth={1.5} />
          {[
            { op: 1, rel: String(R(RELAY.ans)), relCol: GREEN_HI, dirOp: 1 },
            { op: row2, rel: String(Math.round(s.get(scene.ablLock) > 0 ? R(RELAY_ABL.ans) : relayVal)), relCol: RED, dirOp: row2d },
            { op: row3, rel: String(Math.round(relayVal)), relCol: VIOLET_INK, dirOp: row3 },
          ].map((r, k) =>
            r.op > 0 ? (
              <g key={k} opacity={r.op}>
                <Label x={TB.x} y={TB.rows[k]} size={26} anchor="start" weight={600}>
                  {ROW_NAMES[k]}
                </Label>
                <Label x={TB.cRel} y={TB.rows[k] + 2} size={50} weight={800} color={k === 0 ? GREEN_HI : r.relCol}>
                  {r.rel}
                </Label>
                <Label x={TB.cDir} y={TB.rows[k] + 2} size={50} weight={800} color={GREEN_HI} op={r.dirOp}>
                  {String(R(k === 0 ? DIRECT.ans : k === 1 ? DIRECT_ABL.ans : DIRECT_TX.ans))}
                </Label>
              </g>
            ) : null,
          )}
          <Label x={TB.cRel} y={TB.tags} size={24} weight={700} color={RED} op={s.get(scene.tagLB)}>
            load-bearing
          </Label>
          <Label x={TB.cDir} y={TB.tags} size={24} weight={700} color={GREY_HI} op={s.get(scene.tagSc)}>
            scenery
          </Label>
        </g>
      )}
      <Label x={940} y={112} size={25} op={s.get(scene.ablGloss)}>
        ablate = switch part off, see what breaks
      </Label>

      {/* ── the donor (line 5) ── */}
      {donor > 0 && donorOut < 1 && (
        <g opacity={1 - donorOut}>
          <Label x={donorX(0) - 40} y={DONOR_Y} size={26} weight={700} anchor="end" color={AMBER_HI} op={donor}>
            donor
          </Label>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const u = stag(donor, i, 6, 2);
            if (u <= 0) return null;
            const x = donorX(i);
            return isDot(i) ? (
              <Dot key={i} id={ID} x={x} y={DONOR_Y} r={17} op={u} glow={0.3 + donorHS * 0.5} seed={i + 3} />
            ) : i === 5 ? (
              <g key={i} opacity={u}>
                <rect x={x - 20} y={DONOR_Y - 20} width={40} height={40} rx={8} fill="#122640" stroke={BLUE_HI} strokeWidth={2} />
              </g>
            ) : (
              <Chip key={i} id={ID} x={x} y={DONOR_Y} text={i === 0 ? '3' : '4'} size={26} op={u} />
            );
          })}
          <path
            d={`M ${donorX(5) + 30} ${DONOR_Y} L ${donorX(5) + 58} ${DONOR_Y} M ${donorX(5) + 50} ${DONOR_Y - 7} L ${donorX(5) + 58} ${DONOR_Y} L ${donorX(5) + 50} ${DONOR_Y + 7}`}
            fill="none"
            stroke={SOFT}
            strokeWidth={3}
            opacity={s.get(scene.donorAns)}
          />
          <g opacity={s.get(scene.donorAns)}>
            <rect x={donorX(5) + 66} y={DONOR_Y - 26} width={60} height={52} rx={12} fill="#1d1233" stroke={VIOLET_INK} strokeWidth={2.5} />
            <Label x={donorX(5) + 96} y={DONOR_Y + 2} size={36} weight={800} color={VIOLET_INK}>
              {String(R(DONOR.ans))}
            </Label>
          </g>
          {/* the donor's dot states: its slots hold 3 and 4 */}
          {[2, 3].map((i) =>
            fly < 1 && donorHS > 0 ? (
              <Chip key={`hs${i}`} id={ID} x={donorX(i)} y={DONOR_Y - 34} text={i === 2 ? '3' : '4'} size={22} op={donorHS} />
            ) : null,
          )}
        </g>
      )}
      <Label x={940} y={136} size={23} color={SOFT} op={s.get(scene.txGloss)}>
        transplant = copy the dots’ notes over
      </Label>
      {/* flying copies to both targets */}
      {fly > 0 &&
        fly < 1 &&
        [pRel, pDir].map((p, m) =>
          [2, 3].map((i) => {
            const [tx, ty] = at(p, tokX(i), TOK_Y);
            const sx0 = donorX(i);
            const u = clamp01(fly * 1.15 - m * 0.15);
            const x = lerp(sx0, tx, u);
            const y = lerp(DONOR_Y - 34, ty, u) - Math.sin(Math.PI * u) * 80;
            return <Chip key={`f${m}${i}`} id={ID} x={x} y={y} text={i === 2 ? '3' : '4'} size={22} />;
          }),
        )}
      {/* the donor's 7 rides out of the relay's dots into its answer */}
      {s.get(scene.trail) > 0 &&
        s.get(scene.trail) < 1 &&
        (() => {
          const u = s.get(scene.trail);
          const [dx, dy] = at(pRel, tokX(2.5), TOK_Y);
          const x = lerp(dx, TB.cRel, u);
          const y = lerp(dy, TB.rows[2], u) - Math.sin(Math.PI * u) * 120;
          return (
            <g>
              <circle cx={x} cy={y} r={34} fill={`url(#${ID}-glow)`} />
              <Label x={x} y={y + 2} size={44} weight={800} color={VIOLET_INK} op={1 - clamp01((u - 0.85) / 0.15)}>
                {String(R(DONOR.ans))}
              </Label>
            </g>
          );
        })()}
      {/* ── the paper's rank (line 6) ── */}
      {rank > 0 && (
        <g opacity={rank}>
          <line x1={RANK.x0} x2={RANK.x1} y1={RANK.y} y2={RANK.y} stroke="#8d96aa" strokeWidth={3} strokeLinecap="round" />
          {[1, 25, 50, 75, 100].map((r) => (
            <line key={r} x1={rankX(r)} x2={rankX(r)} y1={RANK.y - 7} y2={RANK.y + 7} stroke="#8d96aa" strokeWidth={2} />
          ))}
          <Label x={RANK.x0} y={RANK.y + 30} size={21} color={SOFT} anchor="start">
            rank 1 = the model’s top choice
          </Label>
          <circle cx={rankX(rankVal)} cy={RANK.y} r={13} fill={VIOLET_INK} />
          <circle cx={rankX(96)} cy={RANK.y} r={9} fill="none" stroke={GREY_HI} strokeWidth={2} opacity={rankVal < 90 ? 1 : 0} />
          <Label x={rankX(96)} y={RANK.y - 36} size={30} weight={700} color={GREY_HI}>
            96
          </Label>
          <Label x={rankX(rankVal)} y={RANK.y - 36} size={40} weight={800} color={VIOLET_INK} op={rankVal < 60 ? 1 : 0}>
            {String(Math.round(rankVal))}
          </Label>
        </g>
      )}

      {/* ── fingerprint stamps (line 7) ── */}
      {[
        { x: at(pRel, 1.6 * C, 4 * C)[0], y: at(pRel, 1.6 * C, 4 * C)[1], n: '1', word: 'relay', col: ARROW },
        { x: at(pRel, 4.6 * C, 1.4 * C)[0], y: at(pRel, 4.6 * C, 1.4 * C)[1], n: '2', word: 'lens', col: TEAL_HI },
        { x: TB.cRel - 6, y: TB.tags + 22, n: '3', word: 'causal', col: AMBER_HI },
      ].map((st, k) => {
        const u = stamps[k];
        if (u <= 0) return null;
        const sc = 1.6 - 0.6 * u;
        return (
          <g key={k} opacity={clamp01(u * 1.5)} transform={`translate(${st.x} ${st.y}) rotate(${-10 + k * 6}) scale(${sc})`}>
            <circle r={48} fill="#0b0f18" fillOpacity={0.82} stroke={st.col} strokeWidth={4} />
            {[40, 31, 22].map((rr) => (
              <path
                key={rr}
                d={`M ${-rr} 6 A ${rr} ${rr} 0 1 1 ${rr} 6`}
                fill="none"
                stroke={st.col}
                strokeOpacity={0.35}
                strokeWidth={2}
              />
            ))}
            <Label x={0} y={4} size={24} weight={800} color={st.col}>
              {st.word}
            </Label>
          </g>
        );
      })}
    </g>
  );
}

export const vizScene = () => scene;

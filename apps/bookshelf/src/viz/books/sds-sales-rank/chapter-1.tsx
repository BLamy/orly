// The Sales Rank, chapter 1: one till roll of receipts. It streams by, pours into the object store, is held up as a
// single receipt, is measured, is cut into a thousand categories, outgrows one machine, and ends spread over a fleet.
import type { ReactNode } from 'react';
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BoardRow,
  Bucket,
  BucketDefs,
  CAT1,
  CAT1_LIT,
  CAT2,
  CAT2_LIT,
  CREAM,
  CREAM_SHADE,
  CastDefs,
  ClockRing,
  Crown,
  GOLD,
  GREEN_LIT,
  Glow,
  INK,
  InkMarks,
  Label,
  MUTED,
  Machine,
  PAPER_INK,
  RED,
  RED_LIT,
  SLATE_LIT,
  Slip,
  TEXT,
  TROUBLE,
  clamp01,
  lerp,
  mono,
  smooth,
  stag,
  ui,
  win,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'sds-sales-rank-1';
const SPEED = 70; // px a second the till roll moves

// ── the big receipt: the primer's sample row ──
const FIELDS = [
  { name: 'timestamp', value: 't1', w: 124 },
  { name: 'product_id', value: 'product1', w: 162 },
  { name: 'category_id', value: 'category1', w: 180 },
  { name: 'qty', value: '2', w: 104 },
  { name: 'total_price', value: '20.00', w: 136 },
  { name: 'seller_id', value: '1', w: 112 },
  { name: 'buyer_id', value: '1', w: 106 },
];
const BIG = { x: 80, y: 150, w: 1120, h: 270 };
const PAD = 36;
const GAP = (BIG.w - PAD * 2 - FIELDS.reduce((a, f) => a + f.w, 0)) / (FIELDS.length - 1);
const COL_X: number[] = []; // left edge of each column, in receipt coordinates
{
  let x = PAD;
  for (const f of FIELDS) {
    COL_X.push(x);
    x += f.w + GAP;
  }
}
const colMid = (i: number) => COL_X[i] + FIELDS[i].w / 2;
const PLAIN = ['when', 'what', 'which category', 'how many'];

// ── the roll (envelope math) ──
const ROLL = { x: 640, y: 330, r: 100 };

// ── the grid of a thousand categories ──
const GRID = { x: 110, y: 112, cols: 50, rows: 20, w: 660, h: 256 };
const CELL_W = GRID.w / GRID.cols;
const CELL_H = GRID.h / GRID.rows;
const LIT = { c: 13, r: 6 };
const TILE_SHADE: number[] = [];
{
  const rnd = mulberry32(11);
  for (let i = 0; i < GRID.cols * GRID.rows; i++) TILE_SHADE.push(0.78 + rnd() * 0.22);
}
const DUST: { x: number; y: number; v: number; r: number }[] = [];
{
  const rnd = mulberry32(23);
  for (let i = 0; i < 1400; i++) DUST.push({ x: rnd(), y: rnd(), v: 0.4 + rnd() * 0.8, r: 0.7 + rnd() * 1.3 });
}

// ── the reads river ──
const READ_ROWS = 10;
const WRITE_GAP = 40; // one write dot every 40px ...
const READ_GAP = 4; // ... ten rows of read dots every 4px: a hundred to one

// ── the naive plan ──
const BASE_Y = 492;
const SLAB = 120; // 40 GB
const WEEK_H = SLAB / 4; // 10 GB, to the same scale
const PILE_X = 130;
const PILE_W = 170;
const MACH = { x: 1020, y: 250, s: 180 };

// ── the fleet ──
const FLEET: { x: number; y: number }[] = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) FLEET.push({ x: 385 + c * 170, y: 178 + r * 124 });

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const L = (i: number) => voice.at(i);
  const E = (i: number) => voice.end(i);
  const on = voice.on;

  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the river
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const lanes = tl.channel('lanes', 0);
  tl.tween(lanes, 1, { at: on(0, 'most popular') - 0.1, dur: 1.0, ease: ease.move });
  const board = tl.channel('board', 0);
  tl.tween(board, 1, { at: on(0, 'products'), dur: 0.9, ease: ease.enter });
  const week0 = tl.channel('week0', 0);
  tl.tween(week0, 1, { at: on(0, 'past week'), dur: 0.5, ease: ease.enter });
  // the billion is written whole, on its word: no ramp through numbers the voice never says
  const count = tl.channel('count', 1);
  const countShow = tl.channel('countShow', 0);
  tl.tween(countShow, 1, { at: on(0, 'a billion') - 0.05, dur: 0.4, ease: ease.enter });

  // line 1: till, rack, bucket
  const toTill = tl.channel('toTill', 0);
  tl.tween(lanes, 0, { at: E(0) + 0.15, dur: 0.8, ease: ease.move });
  tl.tween(board, 0, { at: E(0) + 0.15, dur: 0.5, ease: ease.move });
  tl.tween(week0, 0, { at: E(0) + 0.15, dur: 0.5, ease: ease.move });
  tl.tween(toTill, 1, { at: E(0) + 0.25, dur: 1.0, ease: ease.move });
  const countUp = tl.channel('countUp', 0);
  tl.tween(countUp, 1, { at: E(0) + 0.3, dur: 1.3, ease: ease.linear });
  const oneLine = tl.channel('oneLine', 0);
  tl.tween(oneLine, 1, { at: on(1, 'Every sale'), dur: 0.5, ease: ease.enter });
  tl.tween(oneLine, 0, { at: on(1, 'Rather') - 0.3, dur: 0.5, ease: ease.move });
  const rack = tl.channel('rack', 0);
  tl.tween(rack, 1, { at: on(1, 'Rather'), dur: 0.8, ease: ease.enter });
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: on(1, 'distributed'), dur: 0.7, ease: ease.draw });
  const rackOut = tl.channel('rackOut', 0);
  tl.tween(rackOut, 1, { at: on(1, 'the#2') - 0.1, dur: 0.7, ease: ease.move });
  const bucket = tl.channel('bucket', 0);
  tl.tween(bucket, 1, { at: on(1, 'land') - 0.1, dur: 0.7, ease: ease.pop });
  const bucketName = tl.channel('bucketName', 0);
  tl.tween(bucketName, 1, { at: on(1, 'managed'), dur: 0.5, ease: ease.enter });
  const pour = on(1, 'land') + 0.15;

  // line 2: one receipt, held up
  const big = tl.channel('big', 0);
  tl.tween(big, 1, { at: on(2, 'Look') - 0.05, dur: 1.2, ease: ease.move });
  const l1Out = tl.channel('l1Out', 0);
  tl.tween(l1Out, 1, { at: E(1) + 0.15, dur: 0.7, ease: ease.move });
  const cols = tl.channel('cols', 0);
  tl.tween(cols, 1, { at: on(2, 'Seven'), dur: 1.0, ease: ease.draw });
  const tab = tl.channel('tab', 0);
  tl.tween(tab, 1, { at: on(2, 'tab'), dur: 0.5, ease: ease.enter });
  tl.tween(tab, 0, { at: E(2) + 0.2, dur: 0.5, ease: ease.move });
  const named = tl.channel('named', 0);
  ['timestamp', 'product', 'category', 'quantity', 'price', 'seller', 'buyer'].forEach((w, i) =>
    tl.tween(named, i + 1, { at: on(2, w) - 0.05, dur: 0.4, ease: ease.enter }),
  );

  // line 3: four of them matter
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: on(3, 'four'), dur: 0.9, ease: ease.move });
  const plain = tl.channel('plain', 0);
  ['when', 'what', 'which', 'and how many'].forEach((w, i) =>
    tl.tween(plain, i + 1, { at: on(3, w) - 0.05, dur: 0.45, ease: ease.enter }),
  );
  const pack = tl.channel('pack', 0);
  tl.tween(pack, 1, { at: on(3, 'Keep'), dur: 1.1, ease: ease.move });

  // line 4: back into the roll, measured
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: E(3) - 0.5, dur: 1.0, ease: ease.move });
  const roll = tl.channel('roll', 0);
  tl.tween(roll, 1, { at: E(3) + 0.1, dur: 0.9, ease: ease.enter });
  const eqA = tl.channel('eqA', 0);
  tl.tween(eqA, 1, { at: on(4, 'billion'), dur: 0.5, ease: ease.enter });
  const eqB = tl.channel('eqB', 0);
  tl.tween(eqB, 1, { at: on(4, 'forty'), dur: 0.5, ease: ease.enter });
  const eqC = tl.channel('eqC', 0);
  tl.tween(eqC, 1, { at: on(4, 'forty#2'), dur: 0.6, ease: ease.enter });
  const swell = tl.channel('swell', 0);
  tl.tween(swell, 1, { at: on(4, 'forty#2'), dur: 0.9, ease: ease.pop });
  const writes = tl.channel('writes', 0);
  tl.tween(writes, 1, { at: on(4, 'four hundred') - 0.1, dur: 0.6, ease: ease.enter });
  const reads = tl.channel('reads', 0);
  tl.tween(reads, 1, { at: on(4, 'one hundred') - 0.1, dur: 0.9, ease: ease.enter });
  const l4Out = tl.channel('l4Out', 0);
  tl.tween(l4Out, 1, { at: E(4) + 0.2, dur: 0.7, ease: ease.move });

  // line 5: the exact question
  // the roll opens into one sheet of receipts, named, which the question then cuts
  const sheet = tl.channel('sheet', 0);
  tl.tween(sheet, 1, { at: E(4) + 0.3, dur: 1.1, ease: ease.move });
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: on(5, 'thousand') - 0.1, dur: 1.2, ease: ease.linear });
  const catName = tl.channel('catName', 0);
  tl.tween(catName, 1, { at: on(5, 'thousand'), dur: 0.5, ease: ease.enter });
  const lit = tl.channel('lit', 0);
  tl.tween(lit, 1, { at: on(5, 'which') - 0.05, dur: 0.6, ease: ease.enter });
  const slot = tl.channel('slot', 0);
  tl.tween(slot, 1, { at: on(5, 'sold the most'), dur: 0.9, ease: ease.move });
  const dust = tl.channel('dust', 0);
  tl.tween(dust, 1, { at: on(5, 'ten million'), dur: 0.8, ease: ease.enter });
  const days = tl.channel('days', 0);
  tl.tween(days, 1, { at: on(5, 'past week') - 0.05, dur: 0.9, ease: ease.draw });
  const clock = tl.channel('clock', 0);
  tl.tween(clock, 1, { at: on(5, 'refreshed') - 0.05, dur: 0.5, ease: ease.enter });
  const l5Out = tl.channel('l5Out', 0);
  tl.tween(l5Out, 1, { at: E(5) + 0.15, dur: 0.7, ease: ease.move });

  // line 6: the naive plan
  const naive = tl.channel('naive', 0);
  tl.tween(naive, 1, { at: L(6) - 0.1, dur: 0.6, ease: ease.enter });
  const machName = tl.channel('machName', 0);
  tl.tween(machName, 1, { at: on(6, 'one machine'), dur: 0.5, ease: ease.enter });
  const carry = tl.channel('carry', 0);
  tl.tween(carry, 1, { at: on(6, 'loading'), dur: 1.6, ease: ease.move });
  const gauge = tl.channel('gauge', 0);
  tl.tween(gauge, 0.22, { at: on(6, 'sorting'), dur: 0.8, ease: ease.move });
  tl.tween(gauge, 0.88, { at: on(6, 'gets harder'), dur: 4.4, ease: ease.linear });
  const pile = tl.channel('pile', 0);
  const p0 = on(6, 'gets harder');
  tl.tween(pile, 1, { at: p0, dur: 0.9, ease: ease.move });
  tl.tween(pile, 2, { at: p0 + 1.6, dur: 0.9, ease: ease.move });
  tl.tween(pile, 3, { at: on(6, 'and#2'), dur: 0.9, ease: ease.move });
  const weekName = tl.channel('weekName', 0);
  tl.tween(weekName, 1, { at: on(6, 'week') - 0.05, dur: 0.5, ease: ease.enter });
  const ruler = tl.channel('ruler', 0);
  tl.tween(ruler, 1, { at: on(6, 'forty') - 0.05, dur: 0.6, ease: ease.enter });
  const l6Out = tl.channel('l6Out', 0);
  tl.tween(l6Out, 1, { at: E(6) + 0.2, dur: 0.6, ease: ease.move });

  // line 7: move the code, not the data
  const reverse = tl.channel('reverse', 0);
  tl.tween(reverse, 1, { at: on(7, 'stop'), dur: 0.8, ease: ease.move });
  const spread = tl.channel('spread', 0);
  tl.tween(spread, 1, { at: on(7, 'data') - 0.1, dur: 1.5, ease: ease.move });
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: on(7, 'move'), dur: 1.8, ease: ease.linear });
  const motto = tl.channel('motto', 0);
  tl.tween(motto, 1, { at: on(7, 'move'), dur: 0.7, ease: ease.enter });
  const mr = tl.channel('mr', 0);
  tl.tween(mr, 1, { at: on(7, 'map') - 0.05, dur: 0.8, ease: ease.pop });

  return {
    tl,
    pour,
    ch: {
      life, strip, lanes, board, week0, count, countShow, toTill, countUp, oneLine, rack, cross, rackOut, bucket, bucketName,
      big, l1Out, cols, tab, named, dim, plain, pack, shrink, roll, eqA, eqB, eqC, swell, writes, reads, l4Out,
      sheet, cut, catName, lit, slot, dust, days, clock, l5Out, naive, machName, carry, gauge, pile, weekName, ruler,
      l6Out, reverse, spread, cards, motto, mr,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

// ───────────────────────────── drawing ─────────────────────────────

/** one stretch of till roll, scrolling right, with receipts separated by perforations */
function RollStrip({ x0, x1, y, h, offset, lane, laneColor, op, glowIndex = -9999 }: {
  x0: number; x1: number; y: number; h: number; offset: number; lane: number; laneColor?: string; op: number; glowIndex?: number;
}) {
  if (op <= 0.003 || x1 - x0 < 2) return null;
  const seg = Math.max(70, h * 1.05);
  const out: ReactNode[] = [];
  const first = Math.floor((offset - (x1 - x0)) / seg) - 1;
  const last = Math.ceil(offset / seg) + 1;
  for (let j = first; j <= last; j++) {
    const left = x0 + offset - (j + 1) * seg;
    if (left > x1 || left + seg < x0) continue;
    const rows = Math.max(1, Math.min(6, Math.floor((h - 20) / 14)));
    out.push(
      <g key={j}>
        <rect x={left} y={y} width={5} height={h} fill={RED} />
        <line x1={left + seg - 1} y1={y + 4} x2={left + seg - 1} y2={y + h - 4} stroke={CREAM_SHADE} strokeWidth={2} strokeDasharray="4 5" />
        <InkMarks x={left + 16} y={y + 12 + (h - 20 - rows * 14) / 2} w={seg - 30} rows={rows} pitch={14} seed={(((j % 23) + 23) % 23) + lane * 31} height={5} />
        {j === glowIndex && <rect x={left + 2} y={y + 2} width={seg - 4} height={h - 4} rx={4} fill="none" stroke={GOLD} strokeWidth={5} />}
      </g>,
    );
  }
  return (
    <g opacity={op}>
      <rect x={x0 + 4} y={y + 7} width={x1 - x0} height={h} fill="#000" opacity={0.35} />
      <clipPath id={`${UID}-clip-${lane}`}>
        <rect x={x0} y={y} width={x1 - x0} height={h} />
      </clipPath>
      <rect x={x0} y={y} width={x1 - x0} height={h} fill={`url(#${UID}-paper)`} />
      <g clipPath={`url(#${UID}-clip-${lane})`}>{out}</g>
      {laneColor && <rect x={x0} y={y - 6} width={x1 - x0} height={6} fill={laneColor} />}
    </g>
  );
}

function Till({ x, y, op }: { x: number; y: number; op: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op} transform={`translate(${x},${y})`}>
      <rect x={6} y={10} width={170} height={150} rx={18} fill="#000" opacity={0.35} />
      <rect x={0} y={0} width={170} height={150} rx={18} fill={`url(#${UID}-slate)`} stroke={SLATE_LIT} strokeWidth={2} />
      <rect x={22} y={22} width={92} height={46} rx={6} fill="#0f1a14" stroke="#3d4a5f" />
      <text x={68} y={47} fontSize={22} fontFamily={mono} fontWeight={700} fill={GREEN_LIT} textAnchor="middle" dominantBaseline="middle">
        SALE
      </text>
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={22 + c * 32} y={86 + r * 18} width={24} height={12} rx={3} fill="#2a3346" />))}
      <rect x={150} y={36} width={26} height={104} rx={4} fill="#111726" />
    </g>
  );
}

function Rack({ x, y, op, cross }: { x: number; y: number; op: number; cross: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op} transform={`translate(${x},${y})`}>
      <rect x={-104} y={6} width={220} height={170} rx={12} fill="#000" opacity={0.3} />
      <rect x={-110} y={0} width={220} height={170} rx={12} fill="#1a2132" stroke={SLATE_LIT} strokeWidth={2} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={-94} y={14 + i * 39} width={188} height={30} rx={6} fill={`url(#${UID}-slate)`} />
          <circle cx={74} cy={29 + i * 39} r={5} fill={GREEN_LIT} opacity={0.8} />
        </g>
      ))}
      {cross > 0 && (
        <g stroke={TROUBLE} strokeWidth={12} strokeLinecap="round">
          <line x1={-130} y1={-18} x2={lerp(-130, 130, clamp01(cross * 2))} y2={lerp(-18, 188, clamp01(cross * 2))} />
          {cross > 0.5 && <line x1={130} y1={-18} x2={lerp(130, -130, clamp01(cross * 2 - 1))} y2={lerp(-18, 188, clamp01(cross * 2 - 1))} />}
        </g>
      )}
    </g>
  );
}

const fmtCount = (u: number) => Math.round(1e9 * u).toLocaleString('en-US');

/** reads and writes, drawn as dots: one write for every hundred reads */
function drawFlows(ctx: CanvasRenderingContext2D, s: SceneState) {
  const c = scene.ch;
  const out = 1 - s.get(c.l4Out);
  const t = s.get(c.life);
  const w = s.get(c.writes) * out;
  const r = s.get(c.reads) * out;
  const rr = ROLL.r * (1 + 0.12 * s.get(c.swell));
  if (w > 0.003) {
    ctx.fillStyle = `rgba(246,240,228,${w})`;
    const x0 = 70;
    const x1 = ROLL.x - rr - 6;
    const off = (t * 70) % WRITE_GAP;
    for (let x = x0 + off; x < x1; x += WRITE_GAP) {
      ctx.beginPath();
      ctx.arc(x, ROLL.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (r > 0.003) {
    ctx.fillStyle = `rgba(127,176,245,${0.9 * r})`;
    const x0 = ROLL.x + rr + 6;
    const x1 = 1236;
    const reach = x0 + (x1 - x0) * clamp01(r * 1.2);
    for (let row = 0; row < READ_ROWS; row++) {
      const y = ROLL.y - 45 + row * 10;
      const off = (t * 70 + row * 1.7) % READ_GAP;
      for (let x = x0 + off; x < reach; x += READ_GAP) {
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** the sheet cut into a thousand category tiles, and the dust of ten million products */
function drawGrid(ctx: CanvasRenderingContext2D, s: SceneState) {
  const c = scene.ch;
  const out = 1 - s.get(c.l5Out);
  const sheet = s.get(c.sheet);
  const cut = s.get(c.cut);
  const lit = s.get(c.lit);
  void sheet;
  void cut;
  void lit;
  const d = s.get(c.dust) * out;
  if (d > 0.003) {
    const t = s.get(c.life);
    ctx.fillStyle = `rgba(167,190,225,${0.75 * d})`;
    for (const p of DUST) {
      const x = GRID.x + ((p.x + t * 0.012 * p.v) % 1) * GRID.w;
      const y = 392 + p.y * 44 + Math.sin(t * 0.8 + p.x * 20) * 3;
      ctx.fillRect(x, y, p.r * 1.4, p.r * 1.4);
    }
  }
}

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]);
  const t = s.t;
  const life = v.life;

  // ── line 0–1: the strip ──
  const tt = smooth(v.toTill);
  const ln = v.lanes;
  const stripOp = v.strip * (1 - v.l1Out);
  const sx0 = lerp(40, 232, tt);
  const sx1 = lerp(lerp(1240, 700, smooth(ln)), 880, tt);
  const sy = lerp(168, 302, tt);
  const sh = lerp(170, 84, tt);
  const offset = life * SPEED;
  const segL1 = Math.max(70, sh * 1.05);
  const glowJ = Math.ceil((voice.on(1, 'Every sale') * SPEED) / segL1) - 1;
  const strips: ReactNode[] = [];
  if (stripOp > 0.003) {
    if (ln < 0.01) {
      strips.push(<RollStrip key="one" x0={sx0} x1={sx1} y={sy} h={sh} offset={offset} lane={0} op={stripOp} glowIndex={v.oneLine > 0.05 ? glowJ : -9999} />);
    } else {
      const gap = 22 * ln;
      const lh = (sh - 2 * gap) / 3;
      const laneCol = [CAT1, CAT2, SLATE_LIT];
      const speeds = [1, 0.82, 1.14];
      for (let i = 0; i < 3; i++) {
        strips.push(
          <RollStrip
            key={i}
            x0={sx0}
            x1={sx1}
            y={sy + i * (lh + gap)}
            h={lh}
            offset={offset * lerp(1, speeds[i], ln) + i * 37}
            lane={i + 1}
            laneColor={laneCol[i]}
            op={stripOp}
          />,
        );
      }
    }
  }
  // falling slips into the bucket
  const falls: ReactNode[] = [];
  if (t > scene.pour && stripOp > 0.003) {
    const P = 0.9;
    const T = 1.1;
    const n = Math.floor((t - scene.pour) / P);
    for (let m = n; m >= Math.max(0, n - 2); m--) {
      const age = t - scene.pour - m * P;
      if (age < 0 || age > T) continue;
      const a = age / T;
      const fx = lerp(880, 1010, a);
      const fy = 310 + 120 * a * a;
      falls.push(<Slip key={m} uid={UID} x={fx} y={fy} w={64} h={46} rotate={a * 70 + (m % 3) * 15} opacity={stripOp * (1 - win(a, 0.85, 1))} />);
    }
  }
  const bucketOp = v.bucket * (1 - v.l1Out);
  const fillAmt = clamp01((t - scene.pour) / 30) * 0.5;

  // ── counter ──
  // it goes right under the strip first, then up past its end, so it never crosses the paper

  const cuX = smooth(clamp01(v.countUp / 0.45));
  const cuY = smooth(clamp01((v.countUp - 0.45) / 0.55));
  const countOp = v.countShow * (1 - v.l1Out);
  const cx = lerp(420, 1070, cuX);
  const cy = lerp(450, 66, cuY);
  const csz = lerp(lerp(96, 46, cuX), 40, cuY);

  // ── line 0 leaderboard sketch ──
  const bOp = v.board;

  // ── the big receipt ──
  const bigU = smooth(v.big);
  const shr = smooth(v.shrink);
  const bigScale = lerp(lerp(0.08, 1, bigU), 0.06, shr);
  const bigOp = clamp01(v.big * 3) * (1 - clamp01(shr * 1.3 - 0.3));
  const bigX = lerp(lerp(1040 - (BIG.w * 0.08) / 2, BIG.x, bigU), ROLL.x - (BIG.w * 0.06) / 2, shr);
  const bigY = lerp(lerp(360, BIG.y, bigU), ROLL.y - 8, shr) + Math.sin(life * 0.9) * 3 * bigU * (1 - shr);
  const packU = smooth(v.pack);

  // ── roll ──
  const rollOp = v.roll * (1 - smooth(v.sheet));
  const rr = ROLL.r * (1 + 0.12 * v.swell);
  const l4 = 1 - v.l4Out;

  // ── sheet & grid ──
  const sh2 = smooth(v.sheet);
  const l5 = 1 - v.l5Out;

  // ── naive ──
  const nv = v.naive * (1 - v.l6Out);
  const carryU = smooth(v.carry);
  const blockX = lerp(PILE_X, 640, carryU);
  const sp = smooth(v.spread);
  const fleetOn = sp > 0.001;

  return (
    <g>
      <CastDefs uid={UID} />
      <BucketDefs uid={UID} />
      <defs>
        <radialGradient id={`${UID}-roll`} cx="0.38" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.7" stopColor={CREAM} />
          <stop offset="1" stopColor="#c9bea8" />
        </radialGradient>
        <pattern id={`${UID}-tiles`} x={GRID.x} y={GRID.y} width={CELL_W} height={CELL_H} patternUnits="userSpaceOnUse">
          <rect x={1.2} y={1.2} width={CELL_W - 2.4} height={CELL_H - 2.4} rx={1} fill={CREAM} />
        </pattern>
        <pattern id={`${UID}-tiles2`} x={GRID.x} y={GRID.y} width={CELL_W * 7} height={CELL_H * 3} patternUnits="userSpaceOnUse">
          {[[1, 0], [4, 1], [2, 2], [6, 2], [5, 0]].map(([c, r], i) => (
            <rect key={i} x={c * CELL_W + 1.2} y={r * CELL_H + 1.2} width={CELL_W - 2.4} height={CELL_H - 2.4} fill="#7a6a4a" opacity={0.18 + 0.06 * (i % 2)} />
          ))}
        </pattern>
        <clipPath id={`${UID}-uncut`}>
          <rect x={sh2 < 0.99 ? 0 : GRID.x + GRID.w * v.cut} y={0} width={1280} height={720} />
        </clipPath>
        <clipPath id={`${UID}-sheet`}>
          <rect x={GRID.x} y={GRID.y} width={GRID.w} height={GRID.h} />
        </clipPath>
      </defs>

      {/* line 0–1: the river of receipts */}
      {strips}
      {falls}
      {v.lanes > 0.01 && (
        <g opacity={win(v.lanes, 0.75, 1) * stripOp}>
          {['Category 1', 'Category 2', 'more categories'].map((name, i) => {
            const gap = 22 * v.lanes;
            const lh = (sh - 2 * gap) / 3;
            return (
              <Label key={name} x={sx1 + 18} y={sy + i * (lh + gap) + lh / 2} anchor="start" size={i < 2 ? 26 : 24} color={[CAT1_LIT, CAT2_LIT, MUTED][i]}>
                {name}
              </Label>
            );
          })}
        </g>
      )}
      {bOp > 0.003 && (
        <g opacity={bOp}>
          <Label x={1070} y={116} size={30} color={CAT1_LIT} weight={700}>best sellers</Label>
          {[0, 1, 2].map((i) => {
            const bx = 940 + 40 * (1 - stag(bOp, i, 3, 1));
            return (
              <g key={i} opacity={stag(bOp, i, 3, 1)}>
                <rect x={bx + 4} y={150 + i * 64 + 6} width={260} height={50} rx={10} fill="#000" opacity={0.3} />
                <rect x={bx} y={150 + i * 64} width={260} height={50} rx={10} fill="#f2f4f8" />
                <rect x={bx} y={150 + i * 64} width={10} height={50} rx={4} fill={CAT1} />
                <text x={bx + 34} y={176 + i * 64} fontSize={24} fontFamily={ui} fontWeight={800} fill="#6b7486" textAnchor="middle" dominantBaseline="middle">
                  {i + 1}
                </text>
                <rect x={bx + 60} y={168 + i * 64} width={160 - i * 26} height={14} rx={7} fill="#c6ccd8" />
                {i === 0 && <rect x={bx - 2} y={148} width={264} height={54} rx={12} fill="none" stroke={RED} strokeWidth={5} />}
              </g>
            );
          })}
          <Label x={1070} y={364} size={26} color={TEXT} opacity={v.week0}>in the past week</Label>
          <Label x={1070} y={400} size={22} color={MUTED} weight={500}>a sketch, not data</Label>
        </g>
      )}

      {/* the counter */}
      {countOp > 0.003 && (
        <g opacity={countOp}>
          <Label x={cx} y={cy} size={csz} weight={800} color={TEXT} font={ui}>{fmtCount(v.count)}</Label>
          <Label x={cx} y={cy + lerp(lerp(66, 40, cuX), 36, cuY)} size={lerp(lerp(30, 23, cuX), 22, cuY)} weight={600} color={MUTED}>receipts a month</Label>
        </g>
      )}

      {/* line 1: till, rack, bucket */}
      <Till x={lerp(-180, 66, tt)} y={272} op={tt * (1 - v.l1Out)} />
      <Label x={70} y={236} anchor="start" size={28} color={GOLD} opacity={v.oneLine * (1 - v.l1Out)}>one sale = one log line</Label>
      <Rack x={1040} y={370} op={v.rack * (1 - v.rackOut)} cross={v.cross} />
      <Label x={1040} y={330} size={26} color={TROUBLE} opacity={v.rack * (1 - v.rackOut)}>not our own file system</Label>
      <Bucket uid={UID} x={1040} y={390} w={260} h={150} opacity={bucketOp} fill={fillAmt} />
      <Label x={892} y={458} anchor="end" size={32} weight={700} color={TEXT} opacity={v.bucketName * (1 - v.l1Out)}>object store</Label>
      <Label x={892} y={494} anchor="end" size={22} color={MUTED} weight={500} opacity={v.bucketName * (1 - v.l1Out)}>for example Amazon S3</Label>

      {/* line 2–3: one receipt */}
      {bigOp > 0.003 && (
        <g>
          <Slip uid={UID} x={bigX} y={bigY} w={BIG.w} h={BIG.h} scale={bigScale} opacity={bigOp} tooth={22}>
            {FIELDS.map((f, i) => {
              const band = clamp01(v.named - i) - clamp01(v.named - i - 1) * (i < 6 ? 1 : 0);
              const kept = i < 4 ? clamp01(v.plain - i) : 0;
              const dimmed = i >= 4 ? 1 - v.dim : 1;
              const drop = i >= 4 ? 120 * v.dim * v.dim : 0;
              const hl = Math.max(band * (1 - v.dim), kept) * (1 - packU);
              return (
                <g key={i} opacity={dimmed} transform={`translate(0,${drop})`}>
                  {hl > 0.01 && <rect x={COL_X[i] - 8} y={40} width={f.w + 16} height={170} rx={12} fill={GOLD} opacity={0.32 * hl} />}
                  <text
                    x={colMid(i)}
                    y={112}
                    fontSize={34}
                    fontFamily={mono}
                    fontWeight={700}
                    fill={INK}
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {f.value}
                  </text>
                  <text
                    x={colMid(i)}
                    y={176}
                    fontSize={23}
                    fontFamily={ui}
                    fontWeight={600}
                    fill="#555c6b"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    opacity={clamp01(v.named - i)}
                  >
                    {f.name}
                  </text>
                  {i < FIELDS.length - 1 && v.cols > 0.01 && (
                    <g opacity={stag(v.cols, i, 6, 1) * (1 - packU)}>
                      <line x1={COL_X[i] + f.w + GAP / 2} y1={52} x2={COL_X[i] + f.w + GAP / 2} y2={204} stroke={RED} strokeWidth={2} strokeDasharray="5 6" opacity={0.55} />
                      <path
                        d={`M${COL_X[i] + f.w + GAP / 2 - 9},112 l14,0 m-6,-6 l6,6 l-6,6`}
                        stroke={RED}
                        strokeWidth={3}
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  )}
                </g>
              );
            })}
            <InkMarks x={PAD} y={226} w={BIG.w - PAD * 2} rows={1} pitch={12} seed={7} height={6} opacity={0.25} />
          </Slip>
          {/* the four plain names, under the receipt */}
          {PLAIN.map((p, i) => (
            <Label key={p} x={BIG.x + colMid(i) + (i === 2 ? -12 : i === 3 ? 16 : 0)} y={BIG.y + BIG.h + 42} size={28} color={GOLD} opacity={clamp01(v.plain - i) * (1 - packU) * bigOp}>
              {p}
            </Label>
          ))}
          <Label x={BIG.x + COL_X[1] + FIELDS[1].w + GAP / 2} y={BIG.y - 30} size={26} color={RED_LIT} opacity={v.tab * bigU * (1 - shr)}>tab</Label>
          <Label x={BIG.x} y={BIG.y - 30} size={28} anchor="start" color={TEXT} opacity={bigU * (1 - v.dim) * (1 - shr)}>one receipt</Label>
          {/* the four values flying to the memo */}
          {packU > 0.001 &&
            packU < 0.999 &&
            [0, 1, 2, 3].map((i) => (
              <Label
                key={i}
                x={lerp(BIG.x + colMid(i), 80 + i * 70, packU)}
                y={lerp(BIG.y + 112, 52, packU)}
                size={lerp(34, 20, packU)}
                font={mono}
                weight={700}
                color={lerp(0, 1, packU) > 0.5 ? TEXT : INK}
                opacity={1 - packU * 0.6}
              >
                {FIELDS[i].value}
              </Label>
            ))}
        </g>
      )}
      {/* the memo: the four fields to keep in mind */}
      {packU > 0.5 && l4 > 0.003 && (
        <g opacity={clamp01(packU * 2 - 1) * l4}>
          <rect x={48} y={30} width={460} height={44} rx={22} fill="#141a26" stroke={GOLD} strokeWidth={2} />
          <Label x={278} y={53} size={22} color={GOLD} weight={600}>timestamp · product · category · qty</Label>
        </g>
      )}

      {/* line 4: the roll, measured */}
      <CanvasLayer state={s} draw={drawFlows} />
      {rollOp > 0.003 && (
        <g opacity={rollOp}>
          <Glow x={ROLL.x} y={ROLL.y} r={rr * 1.45} color={CREAM} opacity={0.35} />
          <circle cx={ROLL.x + 6} cy={ROLL.y + 9} r={rr} fill="#000" opacity={0.35} />
          <circle cx={ROLL.x} cy={ROLL.y} r={rr} fill={`url(#${UID}-roll)`} />
          {[0.86, 0.72, 0.58, 0.45, 0.33].map((k, i) => (
            <circle key={i} cx={ROLL.x + (1 - k) * 4} cy={ROLL.y + (1 - k) * 3} r={rr * k} fill="none" stroke={CREAM_SHADE} strokeWidth={2} />
          ))}
          <circle cx={ROLL.x + 3} cy={ROLL.y + 2} r={rr * 0.22} fill="#3a4357" />
          <circle cx={ROLL.x + 3} cy={ROLL.y + 2} r={rr * 0.13} fill="#151b28" />
          <g transform={`rotate(${life * 30} ${ROLL.x} ${ROLL.y})`}>
            <line x1={ROLL.x} y1={ROLL.y - rr * 0.24} x2={ROLL.x} y2={ROLL.y - rr} stroke={RED} strokeWidth={5} />
          </g>
          <path d={`M${ROLL.x - rr * 0.75},${ROLL.y - rr * 0.62} A${rr},${rr} 0 0 1 ${ROLL.x + rr * 0.2},${ROLL.y - rr * 0.98}`} stroke="#fff" strokeWidth={4} fill="none" opacity={0.7} />
        </g>
      )}
      {l4 > 0.003 && v.eqA > 0.003 && (
        <g opacity={l4}>
          <text x={640} y={130} fontSize={50} fontFamily={ui} fontWeight={700} textAnchor="middle" dominantBaseline="middle" fill={TEXT}>
            <tspan fillOpacity={v.eqA}>1 billion</tspan>
            <tspan fillOpacity={v.eqB}>{' × 40 bytes'}</tspan>
            <tspan fillOpacity={v.eqC}>{' = '}</tspan>
            <tspan fillOpacity={v.eqC} fill={GOLD} fontSize={62} fontWeight={800}>
              40 GB a month
            </tspan>
          </text>
        </g>
      )}
      {l4 > 0.003 && v.writes > 0.003 && (
        <g opacity={l4}>
          <Label x={300} y={408} size={26} color={MUTED} opacity={v.writes}>writes</Label>
          <Label x={300} y={450} size={40} weight={800} color={CREAM} opacity={v.writes}>400 a second</Label>
        </g>
      )}
      {l4 > 0.003 && v.reads > 0.003 && (
        <g opacity={l4}>
          <Label x={990} y={408} size={26} color={MUTED} opacity={v.reads}>reads</Label>
          <Label x={990} y={450} size={40} weight={800} color={CAT1_LIT} opacity={v.reads}>40,000 a second</Label>
          <Label x={990} y={238} size={40} weight={800} color={GOLD} opacity={v.reads}>100 ×</Label>
        </g>
      )}

      {/* line 5: the sheet, cut into a thousand categories */}
      {sh2 > 0.001 && l5 > 0.003 && (
        <g opacity={l5}>
          {v.cut < 0.999 && (
            <g clipPath={`url(#${UID}-uncut)`}>
              <rect
                x={lerp(ROLL.x - rr, GRID.x, sh2)}
                y={lerp(ROLL.y - rr, GRID.y, sh2)}
                width={lerp(rr * 2, GRID.w, sh2)}
                height={lerp(rr * 2, GRID.h, sh2)}
                rx={6}
                fill={`url(#${UID}-paper)`}
                opacity={clamp01(sh2 * 3)}
              />
              {sh2 > 0.6 && (
                <g opacity={win(sh2, 0.6, 1)} clipPath={`url(#${UID}-sheet)`}>
                  {Array.from({ length: 22 }, (_, r) => {
                    const y = GRID.y + 10 + ((((r * 14 - life * 18) % 308) + 308) % 308);
                    return <InkMarks key={r} x={GRID.x + 16} y={y} w={GRID.w - 32} rows={1} pitch={14} seed={r + 3} height={5} opacity={0.55} />;
                  })}
                  <rect x={GRID.x} y={GRID.y} width={5} height={GRID.h} fill={RED} />
                </g>
              )}
            </g>
          )}
          {v.cut > 0.001 && (
            <g opacity={1 - 0.3 * v.lit}>
              <rect x={GRID.x} y={GRID.y} width={GRID.w * v.cut} height={GRID.h} fill={`url(#${UID}-tiles)`} />
              <rect x={GRID.x} y={GRID.y} width={GRID.w * v.cut} height={GRID.h} fill={`url(#${UID}-tiles2)`} />
            </g>
          )}
          {v.lit > 0.003 && (
            <rect x={GRID.x + LIT.c * CELL_W + 1.2} y={GRID.y + LIT.r * CELL_H + 1.2} width={CELL_W - 2.4} height={CELL_H - 2.4} fill={CAT1} opacity={v.lit} />
          )}
        </g>
      )}
      <CanvasLayer state={s} draw={drawGrid} />
      {l5 > 0.003 && (
        <g opacity={l5}>
          <Label x={GRID.x + GRID.w / 2} y={76} size={34} weight={700} color={TEXT} opacity={win(sh2, 0.3, 0.8) * (1 - v.catName)}>receipts</Label>
          <Label x={GRID.x + GRID.w / 2} y={76} size={34} weight={700} color={TEXT} opacity={v.catName}>1,000 categories</Label>
          <Label x={GRID.x + GRID.w / 2} y={466} size={30} weight={700} color={TEXT} opacity={v.dust}>10 million products</Label>
          {v.lit > 0.01 && (
            <g opacity={v.lit}>
              <rect x={GRID.x + LIT.c * CELL_W - 4} y={GRID.y + LIT.r * CELL_H - 4} width={CELL_W + 8} height={CELL_H + 8} rx={3} fill="none" stroke={CAT1_LIT} strokeWidth={3} />
              <Glow x={GRID.x + (LIT.c + 0.5) * CELL_W} y={GRID.y + (LIT.r + 0.5) * CELL_H} r={40} color={CAT1} />
            </g>
          )}
          {v.slot > 0.01 && (
            <g>
              <path
                d={`M${GRID.x + (LIT.c + 1) * CELL_W + 4},${GRID.y + (LIT.r + 0.5) * CELL_H} C${GRID.x + 300},${GRID.y + 40} 760,150 ${lerp(GRID.x + 300, 874, smooth(v.slot))},${lerp(GRID.y + 60, 183, smooth(v.slot))}`}
                stroke={CAT1_LIT}
                strokeWidth={3}
                fill="none"
                opacity={0.7 * v.slot}
                strokeDasharray="6 7"
              />
              <g opacity={v.slot}>
                <Label x={1040} y={128} size={30} weight={700} color={CAT1_LIT}>Category 1</Label>
                <BoardRow x={880} y={158} w={320} h={50} rank="1" name="?" cat={1} nameSize={26} />
                <rect x={878} y={156} width={324} height={54} rx={12} fill="none" stroke={RED} strokeWidth={5} />
                <BoardRow x={880} y={218} w={320} h={50} rank="2" name="?" cat={1} nameSize={26} opacity={0.85} />
                <BoardRow x={880} y={278} w={320} h={50} rank="3" name="?" cat={1} nameSize={26} opacity={0.7} />
              </g>
            </g>
          )}
          {v.days > 0.01 && (
            <g>
              {Array.from({ length: 7 }, (_, i) => (
                <rect key={i} x={880 + i * 46} y={360} width={40} height={30} rx={6} fill={GOLD} opacity={0.85 * stag(v.days, i, 7, 1)} />
              ))}
              <Label x={1040} y={414} size={28} color={TEXT} opacity={v.days}>past 7 days</Label>
            </g>
          )}
          <ClockRing x={924} y={478} r={34} turn={Math.max(0, t - voice.on(5, 'refreshed')) / 4} opacity={v.clock} />
          <Label x={974} y={478} size={28} anchor="start" color={TEXT} opacity={v.clock}>every hour</Label>
        </g>
      )}

      {/* line 6: the naive plan */}
      {v.naive > 0.003 && (
        <g>
          {/* the conveyor that carries data to the machine, and later code back to the data */}
          {(() => {
            const ar: ReactNode[] = [];
            const rv = smooth(v.reverse);
            const dir = rv < 0.5 ? 1 : -1;
            const phase = (((life * 50) % 40) + 40) % 40;
            for (let x = 330; x < 900; x += 40) {
              const xx = x + (dir > 0 ? phase : 40 - phase);
              if (xx > 900) continue;
              ar.push(
                <path
                  key={x}
                  d={`M${xx - 6 * dir},${BASE_Y + 12} l${12 * dir},12 l${-12 * dir},12`}
                  stroke={dir > 0 ? CREAM : '#5eead4'}
                  strokeWidth={4}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.7 * Math.abs(1 - 2 * rv)}
                />,
              );
            }
            return <g opacity={clamp01(v.carry * 3) * (1 - sp) * v.naive}>{ar}</g>;
          })()}
        </g>
      )}
      {v.naive > 0.003 && (
        <g>
          {/* the pile that keeps growing, 40 GB a slab */}
          {[0, 1, 2].map((k) => {
            const hgt = SLAB * clamp01(v.pile - k);
            if (hgt < 0.5) return null;
            const y = BASE_Y - SLAB * k - hgt;
            return (
              <g key={k} opacity={1 - sp}>
                <rect x={PILE_X + 5} y={y + 6} width={PILE_W} height={hgt} rx={6} fill="#000" opacity={0.3} />
                <rect x={PILE_X} y={y} width={PILE_W} height={hgt} rx={6} fill={`url(#${UID}-paper)`} stroke={CREAM_SHADE} strokeWidth={1.5} />
                <rect x={PILE_X} y={y} width={6} height={hgt} fill={RED} />
                {Array.from({ length: Math.floor(hgt / 12) }, (_, i) => (
                  <line key={i} x1={PILE_X + 12} x2={PILE_X + PILE_W - 6} y1={y + 8 + i * 12} y2={y + 8 + i * 12} stroke={CREAM_SHADE} strokeWidth={1.5} />
                ))}
              </g>
            );
          })}
          {/* the one-week block */}
          {v.naive > 0.003 && (
            <g opacity={(1 - sp) * v.naive}>
              <rect x={blockX + 5} y={BASE_Y - WEEK_H + 6} width={PILE_W} height={WEEK_H} rx={5} fill="#000" opacity={0.3} />
              <rect x={blockX} y={BASE_Y - WEEK_H} width={PILE_W} height={WEEK_H} rx={5} fill={`url(#${UID}-paper)`} />
              <rect x={blockX} y={BASE_Y - WEEK_H} width={6} height={WEEK_H} fill={RED} />
              <line x1={blockX + 12} x2={blockX + PILE_W - 6} y1={BASE_Y - WEEK_H / 2} y2={BASE_Y - WEEK_H / 2} stroke={CREAM_SHADE} strokeWidth={1.5} />
            </g>
          )}
          <g opacity={1 - sp}>
            <Label x={blockX + PILE_W / 2} y={BASE_Y - WEEK_H - 32} size={26} color={TEXT} opacity={v.naive * (1 - v.weekName)}>receipts</Label>
            <Label x={blockX + PILE_W / 2} y={BASE_Y - WEEK_H - 32} size={30} weight={700} color={TEXT} opacity={v.weekName}>one week ≈ 10 GB</Label>
            {v.ruler > 0.01 && (
              <g opacity={v.ruler}>
                <path
                  d={`M${PILE_X + PILE_W + 14},${BASE_Y - SLAB * 3 + 4} l10,0 l0,${SLAB - 8} l-10,0`}
                  stroke={GOLD}
                  strokeWidth={4}
                  fill="none"
                  strokeLinejoin="round"
                />
                <Label x={PILE_X + PILE_W + 36} y={BASE_Y - SLAB * 2.5} size={30} weight={700} anchor="start" color={GOLD}>+40 GB every month</Label>
              </g>
            )}
            <Label x={MACH.x} y={MACH.y - MACH.s / 2 - 32} size={30} weight={700} color={TEXT} opacity={v.machName}>one machine</Label>
            {/* sort gauge */}
            {v.naive > 0.003 && (
              <g opacity={v.naive * (1 - smooth(v.reverse))}>
                <path d={`M${MACH.x - 60},${MACH.y + 160} A60,60 0 0 1 ${MACH.x + 60},${MACH.y + 160}`} stroke="#2a3346" strokeWidth={14} fill="none" strokeLinecap="round" />
                {v.gauge > 0.005 && (
                  <path
                    d={`M${MACH.x - 60},${MACH.y + 160} A60,60 0 0 1 ${MACH.x - 60 * Math.cos(Math.PI * v.gauge)},${MACH.y + 160 - 60 * Math.sin(Math.PI * v.gauge)}`}
                    stroke={GOLD}
                    strokeWidth={14}
                    fill="none"
                    strokeLinecap="round"
                  />
                )}
                <Label x={MACH.x} y={MACH.y + 192} size={24} color={MUTED}>sort time</Label>
              </g>
            )}
          </g>
          {/* the machine, which becomes the fleet */}
          {FLEET.map((f, i) => {
            const k = i === 7 ? 1 : clamp01(sp * 1.6 - (i * 0.6) / 12);
            if (k <= 0.001) return null;
            const x = lerp(MACH.x, f.x, sp);
            const y = lerp(MACH.y, f.y, sp);
            const size = lerp(MACH.s, 110, sp);
            const op = i === 7 ? v.naive : k;
            const card = stag(v.cards, i, 12, 2);
            const pulse = 0.75 + 0.25 * Math.sin(life * 2.2 + i * 1.3);
            return (
              <g key={i}>
                <Machine uid={UID} x={x} y={y} size={size} opacity={op} power={pulse} lit={0} />
                {sp > 0.001 &&
                  (() => {
                    // its block of receipts, broken off the pile
                    const cp = smooth(clamp01(v.spread * 1.35 - i * 0.03));
                    const bx = lerp(PILE_X + 20 + (i % 4) * 30, f.x - 46, cp);
                    const by = lerp(BASE_Y - 60 - Math.floor(i / 4) * 110, f.y - 14, cp);
                    return (
                      <g>
                        <rect x={bx} y={by} width={44} height={36} rx={4} fill={`url(#${UID}-paper)`} />
                        <rect x={bx} y={by} width={4} height={36} fill={RED} />
                        <line x1={bx + 8} x2={bx + 40} y1={by + 12} y2={by + 12} stroke={CREAM_SHADE} strokeWidth={2} />
                        <line x1={bx + 8} x2={bx + 40} y1={by + 23} y2={by + 23} stroke={CREAM_SHADE} strokeWidth={2} />
                      </g>
                    );
                  })()}
                {card > 0.001 && (
                  <g opacity={clamp01(card * 2)} transform={`translate(${x + 6},${y - 22 - 50 * (1 - smooth(card))})`}>
                    <rect x={0} y={0} width={38} height={46} rx={5} fill="#0c1a1f" stroke="#5eead4" strokeWidth={2} />
                    <rect x={7} y={10} width={20} height={4} rx={2} fill="#5eead4" />
                    <rect x={11} y={20} width={18} height={4} rx={2} fill="#5eead4" opacity={0.8} />
                    <rect x={7} y={30} width={14} height={4} rx={2} fill="#5eead4" opacity={0.6} />
                  </g>
                )}
              </g>
            );
          })}
          {fleetOn && (
            <g>
              <Label x={1000} y={FLEET[3].y - 2} size={28} weight={700} anchor="start" color="#5eead4" opacity={clamp01(v.cards * 4)}>map code</Label>
              <Label x={1000} y={FLEET[11].y - 2} size={26} anchor="start" color={CREAM} opacity={clamp01(sp * 2 - 1)}>its receipts</Label>
              <Label x={640} y={512} size={38} weight={700} color={TEXT} opacity={v.motto}>Move the code, not the data</Label>
              <Label x={640} y={78} size={64} weight={800} color={GOLD} opacity={clamp01(v.mr * 1.4)} spacing={1}>map reduce</Label>
            </g>
          )}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
void PAPER_INK;
void CAT2;

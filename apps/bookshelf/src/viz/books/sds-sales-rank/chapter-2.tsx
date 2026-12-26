// The Sales Rank, chapter 2: seven sample receipts on one table go through the whole job in place: turned away at
// the door, folded into key and value tags, piled and summed, flipped, sorted for free, and read out as two leaderboards.
import type { ReactNode } from 'react';
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BoardRow,
  CAT1,
  CAT1_LIT,
  CAT2,
  CAT2_LIT,
  CastDefs,
  ClockRing,
  GOLD,
  GREEN_LIT,
  Glow,
  INK,
  Label,
  MUTED,
  Machine,
  PairTag,
  RED,
  RED_LIT,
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
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'sds-sales-rank-2';

// ── the seven receipts (timestamp, product, category, qty); t0 is the book's own made-up, month-old row ──
type Row = { t: string; p: string; c: 1 | 2; q: number; m: number };
const ROWS: Row[] = [
  { t: 't0', p: 'product2', c: 1, q: 5, m: 0 },
  { t: 't1', p: 'product1', c: 1, q: 2, m: 0 },
  { t: 't2', p: 'product1', c: 2, q: 2, m: 0 },
  { t: 't2', p: 'product1', c: 2, q: 1, m: 1 },
  { t: 't3', p: 'product2', c: 1, q: 3, m: 1 },
  { t: 't4', p: 'product3', c: 2, q: 7, m: 2 },
  { t: 't5', p: 'product4', c: 1, q: 1, m: 2 },
];
const ROW_Y = [112, 168, 224, 292, 348, 416, 472];
const M_Y = [168, 320, 444];
const M_X = 100;
const SLIP_W = 440;
const SLIP_H = 46;
const COL_CX = 410; // slip centre in the first column
const PASS_CX = 980; // slip centre after the door
const DOOR_X = 700;
const STUB = 64; // the timestamp stub left of a tag
const TAG_W = 370;
const TAG_H = 48;

// after the shuffle: one pile per key; rows 2 and 3 share (category2, product1)
const PILE_Y: Record<number, number> = { 1: 120, 4: 190, 6: 260, 2: 340, 3: 402, 5: 472 };
const PILE_CX = 600;
// the sort the framework emits, ascending within each category
const SORT_POS: Record<number, { x: number; y: number }> = {
  6: { x: 340, y: 180 },
  1: { x: 340, y: 260 },
  4: { x: 340, y: 340 },
  2: { x: 860, y: 180 },
  5: { x: 860, y: 260 },
};
// the framework emits each partition smallest first; read from the end, the leader comes first
const BOARD_W = 400;
const BOARD_H = 58;
const BOARD_X = { 1: 150, 2: 730 } as const;
const ASC_RANK: Record<number, number> = { 6: 0, 1: 1, 4: 2, 2: 0, 5: 1 };
const BOARD_RANK: Record<number, number> = { 4: 0, 1: 1, 6: 2, 5: 0, 2: 1 };
const boardY = (rank: number) => 200 + rank * 72;
const SORT_X = { 1: 340, 2: 860 } as const;
const LIVE = [1, 2, 4, 5, 6]; // the five keys left after the reducer

// the fleet, for the scale-up
const FLEET_X = [240, 400, 560, 720, 880, 1040];
const FLEET_Y = 470;
const CROWD: { x: number; y: number; v: number; r: number }[] = [];
{
  const rnd = mulberry32(5);
  for (let i = 0; i < 1500; i++) CROWD.push({ x: rnd(), y: rnd(), v: 0.5 + rnd(), r: rnd() * 6.28 });
}
const FN = ['mapper', 'reducer', 'mapper_sort', 'reducer_identity'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const L = (i: number) => voice.at(i);
  const E = (i: number) => voice.end(i);
  const on = voice.on;
  const ch = <T,>(name: string, v: T) => tl.channel<T>(name, v);

  const life = ch('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const machines = ch('machines', 0);
  tl.tween(machines, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const title = ch('title', 0);
  tl.tween(title, 1, { at: on(0, 'map') - 0.05, dur: 0.6, ease: ease.enter });
  const sortWord = ch('sortWord', 0);
  tl.tween(sortWord, 1, { at: on(0, 'never') - 0.05, dur: 0.5, ease: ease.enter });
  const strike = ch('strike', 0);
  tl.tween(strike, 1, { at: on(0, 'sort'), dur: 0.5, ease: ease.draw });
  const titleOut = ch('titleOut', 0);
  tl.tween(titleOut, 1, { at: on(0, 'You#2') - 0.1, dur: 0.5, ease: ease.move });
  const cards = ch('cards', 0);
  tl.tween(cards, 1, { at: on(0, 'few') - 0.05, dur: 0.9, ease: ease.enter });
  const cardsIn = ch('cardsIn', 0);
  tl.tween(cardsIn, 1, { at: on(0, 'fleet') - 0.05, dur: 1.1, ease: ease.move });
  const power = ch('power', 0);
  tl.tween(power, 1, { at: on(0, 'fleet') + 0.6, dur: 0.6, ease: ease.enter });
  const drop = ch('drop', 0);
  tl.tween(drop, 1, { at: on(0, 'Watch') + 0.3, dur: 1.8, ease: ease.linear });
  const sampleName = ch('sampleName', 0);
  tl.tween(sampleName, 1, { at: on(0, 'seven') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sampleName, 0, { at: on(1, 'first') - 0.2, dur: 0.6, ease: ease.move });

  // line 1: the bouncer
  const door = ch('door', 0);
  tl.tween(door, 1, { at: on(1, 'bouncer') - 0.1, dur: 0.7, ease: ease.enter });
  const pass = ch('pass', 0);
  tl.tween(pass, 1, { at: on(1, 'is this'), dur: 2.6, ease: ease.linear });
  const approach = ch('approach', 0);
  tl.tween(approach, 1, { at: on(1, 'is this'), dur: 0.7, ease: ease.move });
  const stamp = ch('stamp', 0);
  tl.tween(stamp, 1, { at: on(1, 'One of ours') - 0.05, dur: 0.5, ease: ease.pop });
  const fall = ch('fall', 0);
  tl.tween(fall, 1, { at: on(1, 'never'), dur: 1.1, ease: ease.linear });
  const doorOut = ch('doorOut', 0);
  tl.tween(doorOut, 1, { at: E(1) + 0.2, dur: 0.6, ease: ease.move });

  // line 2: boiled down to key and value
  const keyBox = ch('keyBox', 0);
  tl.tween(keyBox, 1, { at: on(2, 'key') - 0.05, dur: 0.5, ease: ease.enter });
  const valBox = ch('valBox', 0);
  tl.tween(valBox, 1, { at: on(2, 'value') - 0.05, dur: 0.5, ease: ease.enter });
  const foldKey = ch('foldKey', 0);
  tl.tween(foldKey, 1, { at: on(2, 'category'), dur: 1.0, ease: ease.move });
  const foldVal = ch('foldVal', 0);
  tl.tween(foldVal, 1, { at: on(2, 'quantity'), dur: 0.8, ease: ease.move });
  const peel = ch('peel', 0);
  tl.tween(peel, 1, { at: on(2, 'Everything'), dur: 1.4, ease: ease.linear });
  const kvOut = ch('kvOut', 0);
  tl.tween(kvOut, 1, { at: E(2) + 0.15, dur: 0.5, ease: ease.move });

  // line 3: shuffle and sum
  const shuf = ch('shuf', 0);
  tl.tween(shuf, 1, { at: on(3, 'shuffle') - 0.1, dur: 1.6, ease: ease.move });
  const shufName = ch('shufName', 0);
  tl.tween(shufName, 1, { at: on(3, 'shuffle'), dur: 0.5, ease: ease.enter });
  tl.tween(shufName, 0, { at: E(3) + 0.15, dur: 0.5, ease: ease.move });
  const threads = ch('threads', 0);
  tl.tween(threads, 1, { at: on(3, 'no matter'), dur: 1.0, ease: ease.draw });
  tl.tween(threads, 0, { at: on(3, 'reducer') - 0.2, dur: 0.6, ease: ease.move });
  const twice = ch('twice', 0);
  tl.tween(twice, 1, { at: on(3, 'twice') - 0.1, dur: 0.6, ease: ease.enter });
  const sum = ch('sum', 0);
  tl.tween(sum, 1, { at: on(3, 'adds'), dur: 0.5, ease: ease.enter });
  const merge = ch('merge', 0);
  tl.tween(merge, 1, { at: on(3, 'into'), dur: 0.9, ease: ease.move });
  const sumOut = ch('sumOut', 0);
  tl.tween(sumOut, 1, { at: on(4, 'flips') - 0.6, dur: 0.5, ease: ease.move });
  const machOut = ch('machOut', 0);
  tl.tween(machOut, 1, { at: E(3) + 0.2, dur: 0.7, ease: ease.move });

  // line 4: flip
  const flip = ch('flip', 0);
  tl.tween(flip, 1, { at: on(4, 'flips') - 0.1, dur: 1.4, ease: ease.linear });
  const flipName = ch('flipName', 0);
  tl.tween(flipName, 1, { at: on(4, 'flips'), dur: 0.5, ease: ease.enter });
  const qtyKey = ch('qtyKey', 0);
  tl.tween(qtyKey, 1, { at: on(4, 'moves'), dur: 0.5, ease: ease.enter });
  tl.tween(qtyKey, 0, { at: on(4, 'Why'), dur: 0.5, ease: ease.move });
  const bar = ch('bar', 0);
  tl.tween(bar, 1, { at: on(4, 'sorts') - 0.05, dur: 0.9, ease: ease.draw });
  const part = ch('part', 0);
  tl.tween(part, 1, { at: on(4, 'though'), dur: 0.5, ease: ease.enter });
  const l4Out = ch('l4Out', 0);
  tl.tween(l4Out, 1, { at: E(4) + 0.2, dur: 0.6, ease: ease.move });

  // line 5: the free sort
  const glow = ch('glow', 0);
  tl.tween(glow, 1, { at: on(5, 'number') - 0.05, dur: 0.6, ease: ease.enter });
  const sorted = ch('sorted', 0);
  tl.tween(sorted, 1, { at: on(5, 'framework'), dur: 1.8, ease: ease.move });
  tl.tween(glow, 0, { at: on(5, 'for free'), dur: 0.6, ease: ease.move });
  const stampFree = ch('stampFree', 0);
  tl.tween(stampFree, 1, { at: on(5, 'for free') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(stampFree, 0, { at: on(5, 'Partition') - 0.3, dur: 0.5, ease: ease.move });
  // partition by category: each column is one partition, named; then "smallest first"
  const heads = ch('heads', 0);
  tl.tween(heads, 1, { at: on(5, 'Partition') - 0.05, dur: 0.5, ease: ease.enter });
  const partName = ch('partName', 0);
  tl.tween(partName, 1, { at: on(5, 'Partition') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(partName, 0, { at: on(6, 'every category') - 0.1, dur: 0.5, ease: ease.move });
  const smallest = ch('smallest', 0);
  tl.tween(smallest, 1, { at: on(5, 'smallest') - 0.05, dur: 0.5, ease: ease.enter });

  // line 6: out it comes
  const board = ch('board', 0);
  tl.tween(board, 1, { at: on(6, 'out') - 0.05, dur: 1.3, ease: ease.move });
  // "so read from the end": the columns turn over, the biggest rises to the top
  const rev = ch('rev', 0);
  tl.tween(rev, 1, { at: on(6, 'read') - 0.05, dur: 1.3, ease: ease.move });
  const order = ch('order', 0);
  tl.tween(order, 1, { at: on(6, 'read') + 0.3, dur: 0.5, ease: ease.enter });
  const crown1 = ch('crown1', 0);
  tl.tween(crown1, 1, { at: on(6, 'product two') - 0.1, dur: 0.5, ease: ease.pop });
  const crown2 = ch('crown2', 0);
  tl.tween(crown2, 1, { at: on(6, 'crowns') - 0.05, dur: 0.5, ease: ease.pop });
  const seven = ch('seven', 0);
  tl.tween(seven, 1, { at: on(6, 'seven') - 0.05, dur: 0.6, ease: ease.pop });
  const boardAway = ch('boardAway', 0);
  tl.tween(boardAway, 1, { at: E(6) + 0.3, dur: 1.0, ease: ease.move });

  // line 7: at a billion receipts
  const fleet = ch('fleet', 0);
  tl.tween(fleet, 1, { at: L(7) + 0.2, dur: 1.0, ease: ease.enter });
  const crowd = ch('crowd', 0);
  tl.tween(crowd, 1, { at: on(7, 'billion') - 0.05, dur: 0.8, ease: ease.enter });
  const oneLine = ch('oneLine', 0);
  tl.tween(oneLine, 1, { at: on(7, 'mapper') - 0.05, dur: 1.0, ease: ease.move });
  const crowdOut = ch('crowdOut', 0);
  tl.tween(crowdOut, 1, { at: on(7, 'Each') - 0.3, dur: 0.7, ease: ease.move });
  const oneKey = ch('oneKey', 0);
  tl.tween(oneKey, 1, { at: on(7, 'reduce call') - 0.05, dur: 0.8, ease: ease.enter });
  const popular = ch('popular', 0);
  tl.tween(popular, 1, { at: on(7, 'very popular') - 0.05, dur: 2.6, ease: ease.linear });
  const idle = ch('idle', 0);
  tl.tween(idle, 1, { at: on(7, 'lands'), dur: 0.6, ease: ease.move });
  const l7Out = ch('l7Out', 0);
  tl.tween(l7Out, 1, { at: E(7) + 0.15, dur: 0.6, ease: ease.move });

  // line 8: two passes, every hour
  const fnShow = ch('fnShow', 0);
  tl.tween(fnShow, 1, { at: L(8) - 0.15, dur: 0.6, ease: ease.enter });
  const litMap = ch('litMap', 0);
  tl.tween(litMap, 1, { at: on(8, 'map') - 0.05, dur: 0.5, ease: ease.enter });
  const litRed = ch('litRed', 0);
  tl.tween(litRed, 1, { at: on(8, 'one reduce') - 0.05, dur: 0.5, ease: ease.enter });
  const litSort = ch('litSort', 0);
  tl.tween(litSort, 1, { at: on(8, 'one free sort') - 0.05, dur: 0.6, ease: ease.pop });
  const litPass = ch('litPass', 0);
  tl.tween(litPass, 1, { at: on(8, 'pass-through') - 0.05, dur: 0.5, ease: ease.enter });
  const fnOut = ch('fnOut', 0);
  tl.tween(fnOut, 1, { at: on(8, 'Every hour') - 0.3, dur: 0.6, ease: ease.move });
  const back = ch('back', 0);
  tl.tween(back, 1, { at: on(8, 'Every hour') - 0.1, dur: 0.9, ease: ease.move });
  const clock = ch('clock', 0);
  tl.tween(clock, 1, { at: on(8, 'Every hour') - 0.05, dur: 0.6, ease: ease.enter });
  const tick = ch('tick', 0);
  tl.tween(tick, 1, { at: on(8, 'reruns'), dur: 1.2, ease: ease.move });
  tl.tween(tick, 2, { at: on(8, 'leaderboards') - 0.1, dur: 1.2, ease: ease.move });
  const week = ch('week', 0);
  tl.tween(week, 1, { at: on(8, 'sliding') - 0.05, dur: 0.6, ease: ease.enter });
  const slide = ch('slide', 0);
  tl.tween(slide, 1, { at: on(8, 'sliding') + 0.3, dur: D - on(8, 'sliding') - 1.3, ease: ease.linear });
  const fresh = ch('fresh', 0);
  tl.tween(fresh, 1, { at: on(8, 'leaderboards') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(fresh, 0, { at: on(8, 'fresh'), dur: 0.8, ease: ease.move });
  const next = ch('next', 0);
  tl.tween(next, 1, { at: on(8, 'Next'), dur: 1.4, ease: ease.move });

  return {
    tl,
    ch: {
      life, machines, title, sortWord, strike, titleOut, cards, cardsIn, power, drop, sampleName, door, pass, approach,
      stamp, fall, doorOut, keyBox, valBox, foldKey, foldVal, peel, kvOut, shuf, shufName, threads, twice, sum, merge,
      sumOut, machOut, flip, flipName, qtyKey, bar, part, l4Out, glow, sorted, stampFree, heads, partName, smallest, board,
      rev, order, crown1, crown2, seven, boardAway, fleet, crowd, oneLine, crowdOut, oneKey, popular, idle, l7Out, fnShow,
      litMap, litRed, litSort, litPass, fnOut, back, clock, tick, week, slide, fresh, next,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

const tagKey = (r: Row, flipped: boolean, q: number) => (flipped ? `category${r.c}, ${q}` : `category${r.c}, ${r.p}`);

/** tiny receipts: a billion of them, as a drift */
function drawCrowd(ctx: CanvasRenderingContext2D, s: SceneState) {
  const c = scene.ch;
  const op = s.get(c.crowd) * (1 - s.get(c.crowdOut));
  if (op <= 0.003) return;
  const t = s.get(c.life);
  for (const p of CROWD) {
    const x = 60 + ((p.x + t * 0.01 * p.v) % 1) * 1160;
    const y = 90 + p.y * 200 + Math.sin(t * 0.7 + p.r) * 4;
    ctx.globalAlpha = op * (0.45 + 0.4 * Math.sin(p.r * 3) ** 2);
    ctx.fillStyle = '#f6f0e4';
    ctx.fillRect(x, y, 9, 6);
    ctx.fillStyle = '#d6202b';
    ctx.fillRect(x, y, 1.6, 6);
  }
  ctx.globalAlpha = 1;
}

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]);
  const life = v.life;

  // ── machines ──
  const mOp = v.machines * (1 - v.machOut);
  const pw = v.power;

  // ── the rows ──
  const rows: ReactNode[] = [];
  const doorGlow = { ok: 0, bad: 0 };
  const fk = smooth(v.foldKey);
  const fv = smooth(v.foldVal);
  const shufU = v.shuf;
  const sortU = smooth(v.sorted);
  const boardU = smooth(v.board);
  const away = smooth(v.boardAway);
  const backU = smooth(v.back);
  const tagsOn = v.boardAway < 0.999;
  const revU = smooth(v.rev);
  const rankAt = (i: number) => lerp(ASC_RANK[i], BOARD_RANK[i], revU);
  // rows that pass each other step sideways, so they never sit on top of one another
  const passX = (i: number) => Math.sin(Math.PI * revU) * 56 * Math.sign(ASC_RANK[i] - BOARD_RANK[i]);

  ROWS.forEach((r, i) => {
    const dropK = stag(v.drop, i, 7, 1.5);
    if (dropK <= 0.001) return;
    // where the row is: column → door → pile → sorted → board
    let cx = COL_CX;
    let cy = ROW_Y[i] - 60 * (1 - smooth(dropK));
    let op = clamp01(dropK * 2);
    let rot = 0;
    if (i === 0) {
      cx = lerp(COL_CX, DOOR_X - SLIP_W / 2 - 12, smooth(v.approach));
      const f = v.fall;
      cy += 380 * f * f;
      rot = 26 * f;
      op *= 1 - win(f, 0.5, 1);
      if (op <= 0.003) return;
      if (v.stamp > 0.01 && f < 1) doorGlow.bad = Math.max(doorGlow.bad, v.stamp * (1 - f));
    } else {
      const pk = smooth(stag(v.pass, i - 1, 6, 2));
      cx = lerp(COL_CX, PASS_CX, pk);
      if (pk > 0.05 && pk < 0.95) doorGlow.ok = Math.max(doorGlow.ok, 1 - Math.abs(pk - 0.5) * 2);
    }
    // tag geometry (centre of the tag body, the stub sits left of it)
    const tagCx = cx + STUB / 2 + (SLIP_W - STUB - TAG_W) / 2;
    let tx = tagCx;
    let ty = cy;
    if (i > 0) {
      const sk = smooth(stag(shufU, i - 1, 6, 2.5));
      tx = lerp(tagCx, PILE_CX, sk);
      ty = lerp(cy, PILE_Y[i], sk);
      if (i === 3) {
        // merges into row 2's tag
        const mg = smooth(v.merge);
        ty = lerp(ty, PILE_Y[2], mg);
        op *= 1 - win(v.merge, 0.55, 0.9);
        if (op <= 0.003) return;
      }
      if (i === 5) ty = lerp(ty, PILE_Y[3], smooth(win(v.merge, 0.5, 1)));
      if (SORT_POS[i]) {
        tx = lerp(tx, SORT_POS[i].x, sortU);
        ty = lerp(ty, SORT_POS[i].y, sortU);
        const bx = BOARD_X[r.c] + BOARD_W / 2;
        const by = boardY(rankAt(i)) + BOARD_H / 2;
        tx = lerp(tx, bx, boardU);
        ty = lerp(ty, by, boardU);
      }
    }
    const asTag = i > 0 ? fk : 0;
    const flipU = v.flip > 0 ? stag(v.flip, LIVE.indexOf(i), 5, 1.5) : 0;
    const flipped = flipU >= 0.5;
    const flipX = Math.cos(Math.PI * flipU);
    const value = i === 2 && v.merge > 0.6 ? 3 : r.q;
    const tagOp = op * (1 - boardU) * (tagsOn ? 1 : 0);
    const tagScale = i > 0 ? lerp(1, 1.2, smooth(stag(shufU, i - 1, 6, 2.5))) : 1;

    // the slip (before folding)
    if (asTag < 0.999) {
      const sx = cx - SLIP_W / 2;
      const sy = cy - SLIP_H / 2;
      const fade = 1 - asTag;
      rows.push(
        <g key={`slip${i}`} transform={`rotate(${rot} ${cx} ${cy})`}>
          <Slip uid={UID} x={sx} y={sy} w={SLIP_W} h={SLIP_H} opacity={op * fade} tooth={14}>
            <text y={SLIP_H / 2} fontSize={24} fontFamily={mono} fontWeight={700} dominantBaseline="middle" textAnchor="middle" opacity={i === 0 ? 1 - clamp01(v.stamp * 1.5) : 1}>
              <tspan x={40} fill="#6a6f7c">{r.t}</tspan>
              <tspan x={135} fill={INK}>{r.p}</tspan>
              <tspan x={275} fill={r.c === 1 ? CAT1 : '#a8740c'}>{`category${r.c}`}</tspan>
              <tspan x={410} fill={INK} fontWeight={800}>{r.q}</tspan>
            </text>
            {i > 0 && v.keyBox > 0.01 && (
              <rect x={70} y={5} width={278} height={SLIP_H - 12} rx={8} fill="none" stroke={RED} strokeWidth={3} opacity={v.keyBox} />
            )}
            {i > 0 && v.valBox > 0.01 && <rect x={384} y={5} width={52} height={SLIP_H - 12} rx={8} fill={INK} opacity={0.18 * v.valBox} stroke={INK} strokeWidth={2} />}
          </Slip>
          {i === 0 && (
            <g opacity={op}>
              <Label x={sx} y={sy - 16} anchor="start" size={22} color={MUTED} weight={600}>
                made up
              </Label>
              {v.stamp > 0.01 && (
                <g opacity={clamp01(v.stamp * 2)} transform={`translate(${cx},${cy}) rotate(-5) scale(${lerp(1.5, 1, smooth(v.stamp))})`}>
                  <rect x={-170} y={-26} width={340} height={52} rx={8} fill="#2a0c12" stroke={TROUBLE} strokeWidth={4} />
                  <text x={0} y={2} fontSize={28} fontFamily={ui} fontWeight={800} fill={TROUBLE} textAnchor="middle" dominantBaseline="middle">
                    a month old: rejected
                  </text>
                </g>
              )}
            </g>
          )}
        </g>,
      );
    }
    // the timestamp stub, which falls away when "everything else is dropped"
    if (i > 0 && asTag > 0.001 && v.peel < 1) {
      const pk = clamp01(v.peel * 1.6 - (i - 1) * 0.12);
      const sx = cx - SLIP_W / 2;
      rows.push(
        <g key={`stub${i}`} transform={`translate(0,${260 * pk * pk}) rotate(${-30 * pk} ${sx + STUB / 2} ${cy})`} opacity={op * (1 - win(pk, 0.4, 1)) * clamp01(asTag * 2)}>
          <Slip uid={UID} x={sx} y={cy - SLIP_H / 2} w={STUB - 6} h={SLIP_H} tooth={10}>
            <rect x={14} y={SLIP_H / 2 - 4} width={28} height={7} rx={3} fill="#8a8f9c" />
          </Slip>
        </g>,
      );
    }
    // the tag
    if (i > 0 && asTag > 0.001 && tagOp > 0.003) {
      const glowOn = (i === 2 || i === 3) && v.twice > 0.01 && v.merge < 0.99 ? v.twice : 0;
      rows.push(
        <g key={`tag${i}`}>
          {glowOn > 0 && <rect x={tx - (TAG_W * tagScale) / 2 - 10} y={ty - (TAG_H * tagScale) / 2 - 8} width={TAG_W * tagScale + 20} height={TAG_H * tagScale + 16} rx={16} fill={GOLD} opacity={0.18 * glowOn} />}
          <PairTag
            x={tx}
            y={ty}
            w={TAG_W}
            h={TAG_H}
            split={flipped ? 0.6 : 0.72}
            keyText={tagKey(r, flipped, value)}
            valueText={flipped ? r.p : fv > 0.3 ? String(value) : ''}
            cat={r.c}
            opacity={tagOp * clamp01(asTag * 1.5)}
            flipX={flipX}
            scale={tagScale}
            keyGlow={Math.max(v.glow, flipped ? v.qtyKey : 0)}
            keySize={21}
            valueSize={flipped ? 21 : 30}
          />
        </g>,
      );
    }
  });

  // ── the leaderboards (line 6, and again in line 8) ──
  const boardOp = boardU * (1 - away) + backU;
  const nx = 28 * smooth(v.next);
  const boardScale = 1;
  const boardShift = (c: 1 | 2) => (backU > 0 ? lerp(0, c === 1 ? -60 : 60, backU) : 0);
  const boards: ReactNode[] = [];
  if (boardOp > 0.003) {
    const crownFor = (i: number) => (i === 4 ? v.crown1 : i === 5 ? v.crown2 : 0);
    LIVE.forEach((i) => {
      const r = ROWS[i];
      const rank = BOARD_RANK[i];
      const value = i === 2 ? 3 : r.q;
      const bx = BOARD_X[r.c] + boardShift(r.c) + nx + passX(i);
      const by = boardY(rankAt(i)) - (backU > 0 ? 20 * backU : 0);
      const awayK = away * (1 - backU);
      const flash = v.fresh;
      boards.push(
        <g key={`b${i}`} transform={`translate(${640 + (bx - 640) * lerp(1, 0.3, awayK)},${360 + (by - 360) * lerp(1, 0.3, awayK)}) scale(${lerp(1, 0.3, awayK) * boardScale})`}>
          <BoardRow x={0} y={0} w={BOARD_W} h={BOARD_H} name={r.p} value={value} cat={r.c} crown={(crownFor(i) * (1 - awayK) + (backU > 0.5 && rank === 0 ? 1 : 0) * backU) * revU} opacity={boardOp * clamp01(boardU * 3 - 1.5 + backU * 3)} />
          {flash > 0.01 && <rect x={-6} y={-6} width={BOARD_W + 12} height={BOARD_H + 12} rx={14} fill="#ffffff" opacity={0.5 * flash} />}
        </g>,
      );
    });
  }
  const headOp = v.heads * (1 - away) + backU;
  const crownGlyph = (x: number, y: number, op: number) =>
    op > 0.01 ? <path d={`M${x - 18},${y + 10} l0,-18 l9,9 l9,-13 l9,13 l9,-9 l0,18 Z`} fill={RED} opacity={op} /> : null;

  // ── line 7 ──
  const fl = v.fleet * (1 - v.l7Out);
  const popU = v.popular;
  const pileN = 3 + Math.floor(clamp01(popU * 1.05) * 7 + 0.0001);

  // ── line 8 ──
  const fnOp = v.fnShow * (1 - v.fnOut);
  const days = 14;
  const dayW = 52;
  const dayX0 = 640 - (days * dayW) / 2;

  return (
    <g>
      <CastDefs uid={UID} />

      {/* the machines that hold the receipts */}
      {mOp > 0.003 &&
        M_Y.map((y, m) => {
          const lit = v.threads > 0.01 && (m === 0 || m === 1) ? v.threads : 0;
          return <Machine key={m} uid={UID} x={M_X} y={y} size={84} opacity={mOp} power={pw > 0.5 ? 0.8 + 0.2 * Math.sin(life * 2 + m) : 0} lit={lit} />;
        })}
      <Label x={M_X} y={92} size={24} color={MUTED} opacity={mOp * pw}>machines</Label>

      {/* line 0: the trick */}
      <g opacity={1 - v.titleOut}>
        <Label x={720} y={190} size={76} weight={800} color={GOLD} opacity={v.title}>map reduce</Label>
        {v.sortWord > 0.01 && (
          <g opacity={v.sortWord}>
            <Label x={720} y={320} size={64} weight={700} font={mono} color={TEXT}>sort()</Label>
            <line x1={600} y1={322} x2={lerp(600, 840, v.strike)} y2={322} stroke={TROUBLE} strokeWidth={9} strokeLinecap="round" />
            <Label x={720} y={392} size={28} color={TROUBLE} opacity={v.strike}>you never write it</Label>
          </g>
        )}
      </g>
      {v.cards > 0.01 && v.cardsIn < 0.999 && (
        <g>
          <Label x={720} y={130} size={30} color={TEXT} opacity={v.cards * (1 - v.cardsIn)}>a few small functions</Label>
          {FN.map((name, k) => {
            const cu = smooth(v.cardsIn);
            const x0 = 560 + (k % 2) * 320;
            const y0 = 210 + Math.floor(k / 2) * 100;
            const x = lerp(x0, M_X, cu);
            const y = lerp(y0, M_Y[k % 3], cu);
            const sc = lerp(1, 0.15, cu);
            return (
              <g key={name} opacity={stag(v.cards, k, 4, 1) * (1 - win(cu, 0.7, 1))} transform={`translate(${x},${y}) scale(${sc})`}>
                <rect x={-145} y={-36} width={290} height={72} rx={12} fill="#0c1a1f" stroke="#5eead4" strokeWidth={2} />
                <text x={0} y={2} fontSize={26} fontFamily={mono} fontWeight={700} fill="#5eead4" textAnchor="middle" dominantBaseline="middle">
                  {name}
                </text>
              </g>
            );
          })}
        </g>
      )}
      {v.sampleName > 0.01 && (
        <g opacity={v.sampleName}>
          <Label x={930} y={250} size={34} weight={700} color={TEXT}>seven sample receipts</Label>
          <Label x={930} y={294} size={24} color={MUTED}>6 from the primer, 1 made up</Label>
        </g>
      )}

      {/* line 1: the door */}
      {v.door * (1 - v.doorOut) > 0.003 && (
        <g opacity={v.door * (1 - v.doorOut)}>
          <Label x={DOOR_X + 34} y={54} size={24} font={mono} weight={700} color={TEXT} anchor="start">within_past_week(timestamp)?</Label>
          {doorGlow.ok > 0.01 && <rect x={DOOR_X - 26} y={80} width={52} height={420} rx={12} fill={GREEN_LIT} opacity={0.16 * doorGlow.ok} />}
          {doorGlow.bad > 0.01 && <rect x={DOOR_X - 26} y={80} width={52} height={420} rx={12} fill={TROUBLE} opacity={0.22 * doorGlow.bad} />}
          <rect x={DOOR_X - 18} y={78} width={36} height={14} rx={4} fill="#3a4560" />
          <rect x={DOOR_X - 18} y={78} width={8} height={426} rx={3} fill="#4b5874" />
          <rect x={DOOR_X + 10} y={78} width={8} height={426} rx={3} fill="#4b5874" />
        </g>
      )}

      {/* line 2: key and value names */}
      {v.keyBox * (1 - v.kvOut) > 0.003 && (
        <g opacity={1 - v.kvOut}>
          <Label x={lerp(PASS_CX - SLIP_W / 2 + 209, PASS_CX + STUB / 2 + (SLIP_W - STUB - TAG_W) / 2 - TAG_W / 2 + TAG_W * 0.36, fk)} y={62} size={30} weight={700} color={RED_LIT} opacity={v.keyBox}>
            key
          </Label>
          <Label x={lerp(PASS_CX - SLIP_W / 2 + 410, PASS_CX + STUB / 2 + (SLIP_W - STUB - TAG_W) / 2 + TAG_W / 2 - TAG_W * 0.14, fv)} y={62} size={30} weight={700} color={TEXT} opacity={v.valBox}>
            value
          </Label>
        </g>
      )}

      {/* line 3: shuffle threads, the sum */}
      {v.threads > 0.01 && mOp > 0.003 && (
        <g opacity={mOp}>
          {[
            [M_Y[0], PILE_Y[2]],
            [M_Y[1], PILE_Y[3]],
          ].map(([y0, y1], k) => {
            const x0 = M_X + 46;
            const x1 = PILE_CX - TAG_W * 0.6 - 8;
            const d = `M${x0},${y0} C${x0 + 140},${y0} ${x1 - 140},${y1} ${x1},${y1}`;
            return (
              <path key={k} d={d} stroke={CAT2_LIT} strokeWidth={4} fill="none" strokeDasharray="420" strokeDashoffset={420 * (1 - v.threads)} opacity={0.85} strokeLinecap="round" />
            );
          })}
        </g>
      )}
      {v.twice * (1 - v.sumOut) > 0.003 && (
        <g opacity={1 - v.sumOut}>
          <path
            d={`M${PILE_CX + TAG_W * 0.6 + 14},${PILE_Y[2] - 26} l12,0 l0,${PILE_Y[3] - PILE_Y[2] + 52} l-12,0`}
            stroke={GOLD}
            strokeWidth={4}
            fill="none"
            opacity={v.twice * (1 - smooth(v.merge))}
          />
          <Label x={PILE_CX + TAG_W * 0.6 + 40} y={(PILE_Y[2] + PILE_Y[3]) / 2} anchor="start" size={28} weight={700} color={GOLD} opacity={v.twice * (1 - v.sum)}>
            sold twice
          </Label>
          <Label x={PILE_CX + TAG_W * 0.6 + 40} y={(PILE_Y[2] + PILE_Y[3]) / 2} anchor="start" size={46} weight={800} color={GOLD} opacity={v.sum}>
            2 + 1 = 3
          </Label>
        </g>
      )}
      <Label x={PILE_CX} y={62} size={30} weight={700} color={TEXT} opacity={v.shufName}>shuffle: same key, same pile</Label>

      {/* line 4 */}
      <g opacity={1 - v.l4Out}>
        <Label x={PILE_CX} y={62} size={30} weight={700} color={TEXT} opacity={v.flipName}>flip: quantity goes into the key</Label>
        {v.bar > 0.01 && (
          <g>
            <defs>
              <linearGradient id={`${UID}-bar`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={GOLD} stopOpacity="0.15" />
                <stop offset="1" stopColor={GOLD} stopOpacity="1" />
              </linearGradient>
            </defs>
            <rect x={856} y={110} width={14} height={360 * v.bar} rx={7} fill={`url(#${UID}-bar)`} />
            {v.bar > 0.9 && <path d="M849,470 l14,22 l14,-22 Z" fill={GOLD} />}
            <Label x={894} y={250} size={30} weight={700} anchor="start" color={GOLD} opacity={v.bar}>keys are sorted</Label>
            <Label x={894} y={290} size={30} weight={700} anchor="start" color={GOLD} opacity={v.bar}>before each reduce</Label>
            <Label x={894} y={340} size={24} anchor="start" color={MUTED} opacity={v.part}>within each partition</Label>
          </g>
        )}
      </g>

      {/* the rows, slips and tags */}
      {rows}

      {/* line 5: the stamp */}
      {v.stampFree > 0.01 && (
        <g opacity={clamp01(v.stampFree * 2)}>
          <g transform={`translate(600,440) rotate(-5) scale(${lerp(1.6, 1, smooth(clamp01(v.stampFree)))})`}>
            <rect x={-190} y={-38} width={380} height={76} rx={12} fill="#2a0c12" fillOpacity={0.6} stroke={RED_LIT} strokeWidth={5} />
            <text x={0} y={2} fontSize={38} fontFamily={ui} fontWeight={800} fill={RED_LIT} textAnchor="middle" dominantBaseline="middle">
              a sort, for free
            </text>
          </g>
          <Label x={600} y={522} size={26} weight={700} color={RED_LIT}>we never wrote it</Label>
        </g>
      )}

      {/* line 6 / 8: the leaderboards */}
      {boards}
      {headOp > 0.003 && (
        <g opacity={headOp}>
          <Label x={lerp(SORT_X[1], BOARD_X[1] + BOARD_W / 2, boardU) + boardShift(1) + nx} y={lerp(120, 150, boardU) - 20 * backU} size={32} weight={800} color={CAT1_LIT}>category1</Label>
          <Label x={lerp(SORT_X[2], BOARD_X[2] + BOARD_W / 2, boardU) + boardShift(2) + nx} y={lerp(120, 150, boardU) - 20 * backU} size={32} weight={800} color={CAT2_LIT}>category2</Label>
        </g>
      )}
      {v.partName > 0.003 && (
        <g opacity={v.partName}>
          <Label x={lerp(SORT_X[1], BOARD_X[1] + BOARD_W / 2, boardU)} y={lerp(82, 112, boardU)} size={22} color={MUTED} weight={600}>partition 1</Label>
          <Label x={lerp(SORT_X[2], BOARD_X[2] + BOARD_W / 2, boardU)} y={lerp(82, 112, boardU)} size={22} color={MUTED} weight={600}>partition 2</Label>
        </g>
      )}
      <Label x={640} y={lerp(430, 470, boardU)} size={30} weight={700} color={GOLD} opacity={v.smallest * (1 - v.order)}>smallest first</Label>
      <Label x={640} y={470} size={30} weight={700} color={GOLD} opacity={v.order * (1 - away)}>read from the end: most sold first</Label>
      {crownGlyph(BOARD_X[1] - 26, boardY(0) + BOARD_H / 2, v.crown1 * (1 - away))}
      {crownGlyph(BOARD_X[2] - 26, boardY(0) + BOARD_H / 2, v.crown2 * (1 - away))}
      <Label x={BOARD_X[2] + BOARD_W / 2} y={410} size={64} weight={800} color={GOLD} opacity={v.seven * (1 - away)}>7 sold</Label>

      {/* line 7: a billion receipts, a fleet */}
      <CanvasLayer state={s} draw={drawCrowd} />
      {fl > 0.003 && (
        <g>
          <Label x={640} y={74} size={30} weight={700} color={TEXT} opacity={v.crowd * (1 - v.crowdOut) * (1 - v.l7Out)}>a billion receipts</Label>
          {FLEET_X.map((x, k) => {
            const isMap = k === 1;
            const isRed = k === 3;
            const lit = isMap ? v.oneLine : isRed ? v.oneKey : 0;
            const idleK = !isRed ? v.idle : 0;
            return <Machine key={k} uid={UID} x={x} y={FLEET_Y} size={92} opacity={fl * clamp01(v.fleet * 6 - k * 0.5)} lit={lit * (isMap ? 1 - v.idle : 1)} power={1 - 0.85 * idleK} />;
          })}
          {/* mapper: one line */}
          {v.oneLine > 0.01 && (
            <g opacity={1 - v.idle * 0.0}>
              <Slip uid={UID} x={lerp(640, FLEET_X[1] - 80, smooth(v.oneLine))} y={lerp(180, 350, smooth(v.oneLine))} w={160} h={44} opacity={fl * clamp01(v.oneLine * 3)} tooth={12}>
                <rect x={20} y={14} width={60} height={6} rx={3} fill="#8a8f9c" />
                <rect x={88} y={14} width={50} height={6} rx={3} fill="#8a8f9c" />
                <rect x={20} y={26} width={90} height={6} rx={3} fill="#8a8f9c" />
              </Slip>
              <Label x={FLEET_X[1]} y={318} size={28} weight={700} color={TEXT} opacity={fl * v.oneLine}>one line at a time</Label>
            </g>
          )}
          {/* reducer: one key, then one popular key */}
          {v.oneKey > 0.01 &&
            Array.from({ length: pileN }, (_, k) => {
              const arrive = k < 3 ? clamp01(v.oneKey * 3 - k) : clamp01(popU * 1.05 * 7 - (k - 3));
              const src = FLEET_X[[0, 2, 4, 5][k % 4]];
              const y1 = FLEET_Y - 70 - k * 30;
              const x = lerp(k < 3 ? FLEET_X[3] : src, FLEET_X[3], smooth(arrive));
              const y = lerp(k < 3 ? y1 - 40 : FLEET_Y - 50, y1, smooth(arrive));
              return (
                <g key={k} opacity={fl * clamp01(arrive * 3)}>
                  <rect x={x - 110} y={y - 13} width={220} height={26} rx={7} fill="#141a26" stroke={CAT2} strokeWidth={2} />
                  <rect x={x - 106} y={y - 9} width={150} height={18} rx={5} fill={CAT2} fillOpacity={0.18} stroke={RED} strokeWidth={2} />
                  <rect x={x + 48} y={y - 9} width={58} height={18} rx={5} fill={INK} />
                </g>
              );
            })}
          {v.oneKey > 0.01 && (
            <g>
              <Label x={FLEET_X[3] + 130} y={FLEET_Y - 100 - 0} size={24} anchor="start" font={mono} weight={700} color={CAT2_LIT} opacity={fl * v.oneKey}>
                category2, product1
              </Label>
              <Label x={FLEET_X[3] + 130} y={FLEET_Y - 145} size={28} anchor="start" weight={700} color={TEXT} opacity={fl * v.oneKey * (1 - v.idle)}>
                one key at a time
              </Label>
              <Label x={FLEET_X[3] + 130} y={FLEET_Y - 230} size={30} anchor="start" weight={700} color={TEXT} opacity={fl * v.idle}>
                one popular key
              </Label>
              <Label x={FLEET_X[3] + 130} y={FLEET_Y - 192} size={30} anchor="start" weight={700} color={GOLD} opacity={fl * v.idle}>
                = one machine
              </Label>
              <Label x={FLEET_X[3] + 130} y={FLEET_Y - 64} size={22} anchor="start" color={MUTED} opacity={fl * clamp01(popU * 4)}>
                an example
              </Label>
            </g>
          )}
        </g>
      )}

      {/* line 8: the program, every hour */}
      {fnOp > 0.003 && (
        <g opacity={fnOp}>
          {FN.map((name, k) => {
            const x = [170, 440, 760, 1100][k];
            const lit = k === 0 || k === 2 ? v.litMap : k === 1 ? v.litRed : v.litPass;
            const color = k === 3 ? MUTED : '#5eead4';
            return (
              <g key={name}>
                {lit > 0.01 && <rect x={x - 125} y={320 - 50} width={250} height={100} rx={18} fill="#5eead4" opacity={0.14 * lit} />}
                <rect x={x - 115} y={320 - 40} width={230} height={80} rx={14} fill="#0c1a1f" stroke={color} strokeWidth={lit > 0.5 ? 3 : 1.5} strokeOpacity={0.4 + 0.6 * lit} />
                <text x={x} y={322} fontSize={k === 3 ? 22 : 26} fontFamily={mono} fontWeight={700} fill={color} fillOpacity={0.45 + 0.55 * lit} textAnchor="middle" dominantBaseline="middle">
                  {name}
                </text>
              </g>
            );
          })}
          <Label x={305} y={232} size={28} color={MUTED}>pass 1</Label>
          <Label x={930} y={232} size={28} color={MUTED}>pass 2</Label>
          {v.litSort > 0.01 && (
            <g opacity={v.litSort}>
              <Glow x={930} y={320} r={70} color={GOLD} />
              <rect x={896} y={300} width={68} height={40} rx={12} fill={GOLD} />
              <text x={930} y={322} fontSize={22} fontFamily={ui} fontWeight={800} fill={INK} textAnchor="middle" dominantBaseline="middle">
                sort
              </text>
              <Label x={900} y={398} size={28} weight={700} color={GOLD}>free sort</Label>
            </g>
          )}
          <Label x={1110} y={398} size={24} color={MUTED} opacity={v.litPass * fnOp}>passes pairs through</Label>
        </g>
      )}
      {v.clock > 0.01 && (
        <g>
          <ClockRing x={640 + nx * 0.2} y={210} r={56} turn={v.tick} sweep={v.tick - Math.floor(v.tick) || (v.tick > 0 ? 1 : 0)} opacity={v.clock} />
          <Label x={640 + nx * 0.2} y={300} size={28} weight={700} color={GOLD} opacity={v.clock}>every hour</Label>
        </g>
      )}
      {v.week > 0.01 && (
        <g opacity={v.week}>
          {Array.from({ length: days }, (_, d) => (
            <rect key={d} x={dayX0 + d * dayW + 3} y={436} width={dayW - 6} height={34} rx={7} fill="#232b3d" />
          ))}
          {(() => {
            const pos = v.slide * (days - 7);
            return <rect x={dayX0 + pos * dayW} y={430} width={dayW * 7} height={46} rx={10} fill={GOLD} fillOpacity={0.18} stroke={GOLD} strokeWidth={4} />;
          })()}
          <Label x={640} y={505} size={26} weight={600} color={TEXT}>a sliding 7-day window</Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

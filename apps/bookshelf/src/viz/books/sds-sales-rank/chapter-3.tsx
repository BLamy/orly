// The Sales Rank, chapter 3: one table, sales_rank, takes in the leaderboards, is indexed and held in memory, answers a
// shopper, buckles under the reads, hides behind a memory cache, and ends in the middle of the receipt's whole journey.
import type { ReactNode } from 'react';
import { CanvasLayer, Timeline, ease, voiceTrack } from '../../core';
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
  CastDefs,
  ClockRing,
  GOLD,
  GREEN_LIT,
  Glow,
  INK,
  Label,
  MUTED,
  Machine,
  RED,
  SLATE_LIT,
  Slip,
  TEXT,
  clamp01,
  lerp,
  mono,
  smooth,
  stag,
  ui,
  win,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'sds-sales-rank-3';
const PURPLE = '#a78bfa';
const READ_RGB = '127,176,245'; // reads are blue dots, as in chapter 1
const WRITE_RGB = '246,240,228'; // writes are cream dots
const SPD = 90; // px a second the request dots travel

// ── the table, in its own units (top-left of the header is 0,0) ──
const TW = 560;
const HEAD = 50;
const ROWH = 56;
const BODY0 = 280;
const BODY_LEAN = 170;
const COLS = [0, 70, 230, 390, 560];
const HEADS = ['id', 'category', 'product', 'total_sold'];
const N_TEX = 48;
const PITCH = BODY0 / N_TEX;

// the example rows: chapter 2's two leaderboards, now rows of the table
type ExRow = { id: number; c: 1 | 2; p: string; q: number; rank: number };
const EX: ExRow[] = [
  { id: 1, c: 1, p: 'product2', q: 3, rank: 0 },
  { id: 2, c: 1, p: 'product1', q: 2, rank: 1 },
  { id: 3, c: 1, p: 'product4', q: 1, rank: 2 },
  { id: 4, c: 2, p: 'product3', q: 7, rank: 0 },
  { id: 5, c: 2, p: 'product1', q: 3, rank: 1 },
];
// where chapter 2 left them
const BOARD_X = { 1: 118, 2: 818 } as const;
const BOARD_W = 400;
const BOARD_H = 58;
const boardY = (rank: number) => 180 + rank * 72;

// the primer's answer for category 1234
const ANSWER = [
  { p: 'product 50', v: '100,000' },
  { p: 'product 200', v: '90,000' },
  { p: 'product 3', v: '80,000' },
];
const RES_X = 540;
const RES_W = 470;
const RES_H = 48;
const RES_Y = [92, 148, 204];

/** the shrinking ranges of a halving lookup over n rows, ending on row t */
function halving(n: number, t: number): [number, number][] {
  const out: [number, number][] = [[0, n]];
  let lo = 0;
  let hi = n;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (t < mid) hi = mid;
    else lo = mid;
    out.push([lo, hi]);
  }
  return out;
}
const SEARCH1 = halving(N_TEX, 29);
const SEARCH3 = halving(N_TEX, 17);
const LIT_ROW = 12; // the row the journey's receipt ends up in

// the index, drawn as what it is: a balanced tree whose leaves keep the values in order
const TREE = { x: 1010, y: 150, levels: 4, w: 380, dy: 78 };
type TNode = { x: number; y: number; level: number; i: number };
const TNODES: TNode[] = [];
for (let l = 0; l < TREE.levels; l++) {
  const n = 2 ** l;
  for (let i = 0; i < n; i++) TNODES.push({ x: TREE.x - TREE.w / 2 + ((i + 0.5) * TREE.w) / n, y: TREE.y + l * TREE.dy, level: l, i });
}
const TREE_PATH = [0, 1, 2, 2]; // index of the node taken at each level: down to leaf 5 of 8
const TREE_PATH_I = [0, 1, 2, 5];
void TREE_PATH;

// texture marks, worked out once
const TEX = Array.from({ length: N_TEX }, (_, j) => ({
  a: 46 + ((j * 37) % 44),
  b: 40 + ((j * 53) % 60),
  c: 22 + ((j * 29) % 34),
}));

// ── phases: where the table stands ──
const P0 = { x: 360, y: 125, s: 1 };
const P1 = { x: 150, y: 140, s: 1 };
const P2 = { x: 60, y: 168, s: 0.8 };
const P4 = { x: 340, y: 168, s: 0.8 };
const P5 = { x: 110, y: 138, s: 0.8 };
const P7S = 0.5;
const P7 = { x: 650 - (TW * P7S) / 2, y: 300 - ((HEAD + BODY_LEAN) * P7S) / 2, s: P7S };

// the read path (lines 2 and 3)
const WIRE_Y = 300;
const API_X = 610;
const PROXY_X = 860;
const PHONE_W = 120;
const PHONE_H = 200;

// the journey (line 7)
const J = { receipt: 86, bucket: 236, job: 410, chip: 900, phone: 1130 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const on = voice.on;
  const E = (i: number) => voice.end(i);
  const ch = (name: string, v: number) => tl.channel(name, v);

  const life = ch('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // the table's place
  const tx = ch('tx', P0.x);
  const ty = ch('ty', P0.y);
  const ts = ch('ts', P0.s);
  const moveTable = (p: { x: number; y: number; s: number }, at: number, dur: number) => {
    tl.tween(tx, p.x, { at, dur, ease: ease.move });
    tl.tween(ty, p.y, { at, dur, ease: ease.move });
    tl.tween(ts, p.s, { at, dur, ease: ease.move });
  };

  // line 0: the leaderboards become rows
  const boards = ch('boards', 0);
  tl.tween(boards, 1, { at: 0, dur: 0.45, ease: ease.enter });
  const drift = ch('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: on(0, 'writes'), ease: ease.linear });
  const toTable = ch('toTable', 0);
  tl.tween(toTable, 1, { at: on(0, 'writes') - 0.05, dur: 1.5, ease: ease.move });
  const frame = ch('frame', 0);
  tl.tween(frame, 1, { at: on(0, 'into'), dur: 1.0, ease: ease.enter });
  const exLabel = ch('exLabel', 0);
  tl.tween(exLabel, 1, { at: on(0, 'table') - 0.05, dur: 0.5, ease: ease.enter });
  const name = ch('name', 0);
  tl.tween(name, 1, { at: on(0, 'sales') - 0.05, dur: 0.6, ease: ease.pop });
  const colOn = ch('colOn', 0);
  tl.tween(colOn, 1, { at: on(0, 'category') - 0.05, dur: 0.4, ease: ease.enter });
  const colHi = ch('colHi', 1);
  tl.tween(colHi, 2, { at: on(0, 'product') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(colHi, 3, { at: on(0, 'how many') - 0.05, dur: 0.5, ease: ease.move });
  const howMany = ch('howMany', 0);
  tl.tween(howMany, 1, { at: on(0, 'how many') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(colOn, 0, { at: E(0) + 0.25, dur: 0.6, ease: ease.move });
  tl.tween(howMany, 0, { at: E(0) + 0.25, dur: 0.6, ease: ease.move });
  const idLabel = ch('idLabel', 0);
  tl.tween(idLabel, 1, { at: on(0, 'table') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(idLabel, 0, { at: E(0) + 0.25, dur: 0.6, ease: ease.move });

  // line 1: indexes, a halving lookup, memory
  moveTable(P1, on(1, 'Indexes') - 0.1, 1.1);
  const tab1 = ch('tab1', 0);
  tl.tween(tab1, 1, { at: on(1, 'category') - 0.05, dur: 0.5, ease: ease.pop });
  const tab2 = ch('tab2', 0);
  tl.tween(tab2, 1, { at: on(1, 'product') - 0.05, dur: 0.5, ease: ease.pop });
  const tex = ch('tex', 0);
  tl.tween(tex, 1, { at: on(1, 'balanced') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(exLabel, 0, { at: on(1, 'balanced') - 0.3, dur: 0.5, ease: ease.move });
  const search1 = ch('search1', 0);
  const s1at = on(1, 'logarithmic');
  tl.tween(search1, SEARCH1.length - 1, { at: s1at, dur: 1.5, ease: ease.linear });
  const s1On = ch('s1On', 0);
  tl.tween(s1On, 1, { at: s1at - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(s1On, 0, { at: on(1, 'reading') - 0.4, dur: 0.5, ease: ease.move });
  const dbl = ch('dbl', 0); // the index tree
  tl.tween(dbl, 1, { at: on(1, 'balanced') - 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(dbl, 0, { at: on(1, 'reading') - 0.4, dur: 0.4, ease: ease.move });
  const sortedLeaves = ch('sortedLeaves', 0);
  tl.tween(sortedLeaves, 1, { at: on(1, 'sorted') - 0.05, dur: 0.6, ease: ease.enter });
  const treeWalk = ch('treeWalk', 0);
  tl.tween(treeWalk, TREE.levels - 1, { at: s1at, dur: 1.5, ease: ease.linear });
  const chip1 = ch('chip1', 0);
  tl.tween(chip1, 1, { at: on(1, 'working') - 0.05, dur: 0.9, ease: ease.move });
  const bars = ch('bars', 0);
  tl.tween(bars, 1, { at: on(1, 'megabyte') - 0.1, dur: 1.2, ease: ease.draw });
  const usec = ch('usec', 0);
  tl.tween(usec, 1, { at: on(1, 'two hundred') - 0.05, dur: 0.5, ease: ease.pop });
  const l1Out = ch('l1Out', 0);
  tl.tween(l1Out, 1, { at: E(1) + 0.15, dur: 0.6, ease: ease.move });

  // line 2: the read path
  moveTable(P2, on(2, 'Now') - 0.1, 1.1);
  const phone = ch('phone', 0);
  tl.tween(phone, 1, { at: on(2, 'shopper') - 0.1, dur: 0.6, ease: ease.pop });
  const page = ch('page', 0);
  tl.tween(page, 1, { at: on(2, 'opens') - 0.05, dur: 0.6, ease: ease.enter });
  const tok = ch('tok', 0); // 0 phone, 1 proxy, 2 API, 3 table
  const tokOn = ch('tokOn', 0);
  tl.tween(tokOn, 1, { at: on(2, 'request') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(tok, 1, { at: on(2, 'request'), dur: 1.1, ease: ease.move });
  const proxy = ch('proxy', 0);
  tl.tween(proxy, 1, { at: on(2, 'web') - 0.15, dur: 0.5, ease: ease.pop });
  const proxyName = ch('proxyName', 0);
  tl.tween(proxyName, 1, { at: on(2, 'reverse') - 0.05, dur: 0.5, ease: ease.enter });
  const api = ch('api', 0);
  tl.tween(api, 1, { at: on(2, 'forwards') - 0.15, dur: 0.5, ease: ease.pop });
  tl.tween(tok, 2, { at: on(2, 'forwards'), dur: 0.9, ease: ease.move });
  const apiName = ch('apiName', 0);
  tl.tween(apiName, 1, { at: on(2, 'read#2') - 0.05, dur: 0.5, ease: ease.enter });
  const doorOut = ch('doorOut', 0);
  tl.tween(doorOut, 1, { at: E(2) + 0.2, dur: 0.6, ease: ease.move });

  // line 3: category 1234
  tl.tween(tok, 3, { at: on(3, 'asks') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(tokOn, 0, { at: on(3, 'asks') + 0.6, dur: 0.3, ease: ease.move });
  const ask = ch('ask', 0);
  tl.tween(ask, 1, { at: on(3, 'category') - 0.05, dur: 0.5, ease: ease.enter });
  const ask2 = ch('ask2', 0);
  tl.tween(ask2, 1, { at: on(3, 'twelve') - 0.05, dur: 0.4, ease: ease.pop });
  const search3 = ch('search3', 0);
  tl.tween(search3, SEARCH3.length - 1, { at: on(3, 'twelve') + 0.1, dur: 1.4, ease: ease.linear });
  const s3On = ch('s3On', 0);
  tl.tween(s3On, 1, { at: on(3, 'twelve'), dur: 0.3, ease: ease.enter });
  tl.tween(s3On, 0, { at: on(3, 'rides') + 0.2, dur: 0.6, ease: ease.move });
  const r1 = ch('r1', 0);
  const r2 = ch('r2', 0);
  const r3 = ch('r3', 0);
  tl.tween(r1, 1, { at: on(3, 'one hundred') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(r2, 1, { at: on(3, 'ninety') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(r3, 1, { at: on(3, 'eighty') - 0.1, dur: 0.6, ease: ease.enter });
  const bundle = ch('bundle', 0);
  tl.tween(bundle, 1, { at: on(3, 'rides') - 0.05, dur: 1.4, ease: ease.move });
  const rest = ch('rest', 0);
  tl.tween(rest, 1, { at: on(3, 'REST') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(rest, 0, { at: E(3) + 0.5, dur: 0.5, ease: ease.move });
  const pathOut = ch('pathOut', 0);
  tl.tween(pathOut, 1, { at: E(3) + 0.3, dur: 0.6, ease: ease.move });

  // line 4: the reads
  moveTable(P4, on(4, 'Here') - 0.1, 1.2);
  const reads = ch('reads', 0);
  tl.tween(reads, 1, { at: on(4, 'reads') - 0.1, dur: 1.0, ease: ease.enter });
  const writes = ch('writes', 0);
  tl.tween(writes, 1, { at: on(4, 'writes') - 0.1, dur: 0.6, ease: ease.enter });
  const forty = ch('forty', 0);
  tl.tween(forty, 1, { at: on(4, 'Forty') - 0.05, dur: 0.5, ease: ease.pop });
  const perSec = ch('perSec', 0);
  tl.tween(perSec, 1, { at: on(4, 'second') - 0.1, dur: 0.4, ease: ease.enter });
  const avg = ch('avg', 0);
  tl.tween(avg, 1, { at: on(4, 'on average') - 0.05, dur: 0.4, ease: ease.enter });
  const peak = ch('peak', 0);
  tl.tween(peak, 1, { at: on(4, 'worse') - 0.05, dur: 0.4, ease: ease.enter });
  const swell = ch('swell', 0);
  tl.tween(swell, 1, { at: on(4, 'worse') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(swell, 0, { at: E(4) + 0.6, dur: 1.0, ease: ease.move });
  const shake = ch('shake', 0);
  tl.tween(shake, 1, { at: on(4, 'No single') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(shake, 0, { at: E(4) - 0.1, dur: 0.6, ease: ease.move });
  const l4Out = ch('l4Out', 0); // writes, the phone's answer, the average note
  tl.tween(l4Out, 1, { at: E(4) + 0.3, dur: 0.6, ease: ease.move });

  // line 5: the memory cache
  const sys5 = ch('sys5', 0); // phone, flood and table step up and apart
  tl.tween(sys5, 1, { at: on(5, 'So') - 0.1, dur: 1.2, ease: ease.move });
  moveTable(P5, on(5, 'So') - 0.1, 1.2);
  const cache = ch('cache', 0);
  tl.tween(cache, 1, { at: on(5, 'popular') - 0.1, dur: 0.8, ease: ease.move });
  const cacheName = ch('cacheName', 0);
  tl.tween(cacheName, 1, { at: on(5, 'memory cache') - 0.05, dur: 0.5, ease: ease.enter });
  const popName = ch('popName', 0);
  tl.tween(popName, 1, { at: on(5, 'popular') - 0.05, dur: 0.6, ease: ease.enter });
  const answered = ch('answered', 0);
  tl.tween(answered, 1, { at: on(5, 'cache') + 0.4, dur: 0.8, ease: ease.enter });
  const hot = ch('hot', 0);
  tl.tween(hot, 1, { at: on(5, 'hot') - 0.05, dur: 1.0, ease: ease.move });
  const spike = ch('spike', 0);
  tl.tween(spike, 1, { at: on(5, 'soaks') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(spike, 0, { at: E(5) + 0.2, dur: 1.0, ease: ease.move });
  const absorbed = ch('absorbed', 0);
  tl.tween(absorbed, 1, { at: on(5, 'spikes') - 0.1, dur: 0.5, ease: ease.enter });
  const l5Out = ch('l5Out', 0); // the reads number, the cache's notes
  tl.tween(l5Out, 1, { at: E(5) + 0.35, dur: 0.6, ease: ease.move });

  // line 6: replicas, warehouse, object store
  const nameOut = ch('nameOut', 0);
  tl.tween(nameOut, 1, { at: on(6, 'Behind') - 0.1, dur: 0.5, ease: ease.move });
  const replicas = ch('replicas', 0);
  tl.tween(replicas, 1, { at: on(6, 'read replicas') - 0.1, dur: 0.9, ease: ease.move });
  const primary = ch('primary', 0);
  tl.tween(primary, 1, { at: on(6, 'read replicas') + 0.3, dur: 0.5, ease: ease.enter });
  const split = ch('split', 0);
  tl.tween(split, 1, { at: on(6, 'share') - 0.1, dur: 0.8, ease: ease.move });
  const wh = ch('wh', 0);
  tl.tween(wh, 1, { at: on(6, 'Analytics') - 0.05, dur: 0.6, ease: ease.pop });
  const whFlow = ch('whFlow', 0);
  tl.tween(whFlow, 1, { at: on(6, 'moves') - 0.05, dur: 0.6, ease: ease.enter });
  const bucket = ch('bucket', 0);
  tl.tween(bucket, 1, { at: on(6, 'retire') - 0.15, dur: 0.6, ease: ease.pop });
  const storeName = ch('storeName', 0);
  tl.tween(storeName, 1, { at: on(6, 'object') - 0.1, dur: 0.5, ease: ease.enter });
  const lean = ch('lean', 0);
  tl.tween(lean, 1, { at: on(6, 'retire') - 0.05, dur: 1.6, ease: ease.move });
  const fall = ch('fall', 0);
  tl.tween(fall, 1, { at: on(6, 'retire') - 0.05, dur: 2.0, ease: ease.linear });
  const keeps = ch('keeps', 0);
  tl.tween(keeps, 1, { at: on(6, 'only keeps') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(keeps, 0, { at: E(6) + 0.1, dur: 0.6, ease: ease.move });
  const l6Out = ch('l6Out', 0);
  tl.tween(l6Out, 1, { at: E(6) + 0.2, dur: 0.6, ease: ease.move });

  // line 7: the journey
  const jMove = ch('jMove', 0);
  const l7at = voice.at(7) - 0.6;
  tl.tween(jMove, 1, { at: l7at, dur: 1.4, ease: ease.move });
  moveTable(P7, l7at, 1.4);
  const wire = ch('wire', 0);
  tl.tween(wire, 1, { at: l7at + 0.5, dur: 1.2, ease: ease.draw });
  const job = ch('job', 0);
  tl.tween(job, 1, { at: l7at + 0.6, dur: 0.6, ease: ease.pop });
  const print = ch('print', 0);
  tl.tween(print, 1, { at: on(7, 'receipt') - 0.1, dur: 0.9, ease: ease.move });
  const logged = ch('logged', 0);
  tl.tween(logged, 1, { at: on(7, 'logged') - 0.05, dur: 0.4, ease: ease.enter });
  const drop = ch('drop', 0);
  tl.tween(drop, 1, { at: on(7, 'lands') - 0.05, dur: 0.9, ease: ease.move });
  const stored = ch('stored', 0);
  tl.tween(stored, 1, { at: on(7, 'object') - 0.05, dur: 0.4, ease: ease.enter });
  const toJob = ch('toJob', 0);
  tl.tween(toJob, 1, { at: on(7, 'is mapped') - 0.05, dur: 0.6, ease: ease.move });
  const m1 = ch('m1', 0);
  tl.tween(m1, 1, { at: on(7, 'mapped') - 0.05, dur: 0.35, ease: ease.pop });
  const m2 = ch('m2', 0);
  tl.tween(m2, 1, { at: on(7, 'summed') - 0.05, dur: 0.35, ease: ease.pop });
  const m3 = ch('m3', 0);
  tl.tween(m3, 1, { at: on(7, 'sorted') - 0.05, dur: 0.35, ease: ease.pop });
  const toRow = ch('toRow', 0);
  tl.tween(toRow, 1, { at: on(7, 'into') - 0.05, dur: 0.7, ease: ease.move });
  const rowLit = ch('rowLit', 0);
  tl.tween(rowLit, 1, { at: on(7, 'leaderboard') - 0.05, dur: 0.4, ease: ease.enter });
  const clock = ch('clock', 0);
  tl.tween(clock, 1, { at: on(7, 'after') - 0.05, dur: 0.5, ease: ease.enter });
  const tick = ch('tick', 0);
  tl.tween(tick, 1, { at: on(7, 'next') - 0.05, dur: 1.3, ease: ease.move });
  const behind = ch('behind', 0);
  tl.tween(behind, 1, { at: on(7, 'hourly') - 0.05, dur: 0.5, ease: ease.enter });
  const ask7 = ch('ask7', 0);
  tl.tween(ask7, 1, { at: on(7, 'shopper') - 0.05, dur: 0.4, ease: ease.enter });
  const look = ch('look', 0);
  tl.tween(look, 1, { at: on(7, 'reads') - 0.05, dur: 1.1, ease: ease.move });
  const found = ch('found', 0);
  tl.tween(found, 1, { at: on(7, 'indexed') - 0.05, dur: 0.4, ease: ease.pop });
  // "or from the cache": the cache answers the shopper itself
  const cacheHit = ch('cacheHit', 0);
  tl.tween(cacheHit, 1, { at: on(7, 'from the cache') - 0.05, dur: 0.9, ease: ease.move });
  const allLit = ch('allLit', 0);
  tl.tween(allLit, 1, { at: on(7, 'That') - 0.05, dur: 0.9, ease: ease.move });

  return {
    tl,
    ch: {
      life, tx, ty, ts, boards, drift, toTable, frame, exLabel, name, colOn, colHi, howMany, idLabel, tab1, tab2, tex,
      search1, s1On, dbl, chip1, bars, usec, l1Out, phone, page, tok, tokOn, proxy, proxyName, api, apiName, ask, ask2,
      search3, s3On, r1, r2, r3, bundle, rest, pathOut, reads, writes, forty, perSec, avg, peak, swell, shake, l4Out,
      sys5, cache, answered, hot, spike, absorbed, l5Out, nameOut, replicas, split, wh, whFlow, bucket, lean, fall, keeps,
      l6Out, jMove, wire, job, print, logged, drop, stored, toJob, m1, m2, m3, toRow, rowLit, clock, tick, behind, ask7,
      look, found, allLit, cacheName, popName, storeName, doorOut, sortedLeaves, treeWalk, primary, cacheHit,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

function values(s: SceneState): V {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]);
  return v;
}

// ── where the moving parts stand, as functions of the sampled values ──
function phoneAt(v: V) {
  const y = lerp(WIRE_Y, P5.y + ((HEAD + BODY0) * P5.s) / 2, v.sys5);
  return { x: J.phone, y: lerp(y, WIRE_Y, v.jMove) };
}
function chipAt(v: V) {
  // the cache chip: 180×220, centred
  return { x: lerp(730, J.chip, v.jMove), y: lerp(P5.y + ((HEAD + BODY0) * P5.s) / 2, WIRE_Y, v.jMove), k: lerp(1, 0.55, v.jMove) };
}
function tableBox(v: V) {
  const bodyH = lerp(BODY0, BODY_LEAN, v.lean);
  const sx = v.shake * 7 * Math.sin(v.life * 47);
  const sy = v.shake * 3 * Math.sin(v.life * 61);
  return { x: v.tx + sx, y: v.ty + sy, s: v.ts, bodyH, w: TW * v.ts, h: (HEAD + bodyH) * v.ts };
}
function rangeAt(ranges: [number, number][], step: number): [number, number] {
  const k = Math.min(ranges.length - 1, Math.floor(step));
  const u = smooth(step - k);
  const a = ranges[k];
  const b = ranges[Math.min(ranges.length - 1, k + 1)];
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
}

// ── the request dots: the flood of reads, the writes, the cache's answers and the trickle of misses ──
function drawDots(ctx: CanvasRenderingContext2D, s: SceneState) {
  const v = values(s);
  const t = v.life;
  const tb = tableBox(v);
  const ph = phoneAt(v);
  const cp = chipAt(v);
  const out6 = 1 - v.l6Out;
  const cy = tb.y + tb.h / 2;

  // writes: one dot every 40px, into the table from the left
  const w = v.writes * (1 - v.l4Out);
  if (w > 0.003) {
    ctx.fillStyle = `rgba(${WRITE_RGB},${w})`;
    const x1 = tb.x - 8;
    const off = (t * SPD) % 40;
    for (let x = 44 + off; x < x1; x += 40) {
      ctx.beginPath();
      ctx.arc(x, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // reads: ten rows, a dot every 4px: a hundred to one
  const r = v.reads * out6;
  if (r > 0.003) {
    const chipRight = cp.x + 90 * cp.k;
    const x0 = lerp(tb.x + tb.w + 8, chipRight + 6, v.cache);
    const x1 = ph.x - PHONE_W / 2 - 8;
    const reach = x1 - (x1 - x0) * clamp01(v.reads * 1.15);
    const rows = Math.round(10 + 6 * v.swell + 8 * v.spike);
    const pitch = 8;
    for (let row = 0; row < rows; row++) {
      const y = ph.y - ((rows - 1) * pitch) / 2 + row * pitch;
      const off = (t * SPD + row * 1.7) % 4;
      ctx.fillStyle = `rgba(${READ_RGB},${0.9 * r})`;
      for (let x = x1 - off; x > reach; x -= 4) ctx.fillRect(x - 1.3, y - 1.3, 2.6, 2.6);
      // answers from the cache go back to the shopper
      if (v.answered > 0.01 && row % 2 === 1) {
        ctx.fillStyle = `rgba(79,209,138,${0.85 * v.answered * r})`;
        const off2 = (t * SPD + row * 2.3) % 8;
        for (let x = x0 + off2; x < x1; x += 8) ctx.fillRect(x - 1.3, y + 2.7, 2.6, 2.6);
      }
    }
    // the misses: a thin trickle on to the table (and, later, its copies)
    if (v.cache > 0.01) {
      const chipLeft = cp.x - 90 * cp.k;
      ctx.fillStyle = `rgba(${READ_RGB},${v.cache * r})`;
      const targets: [number, number][] = [[tb.x + tb.w + 6, cy]];
      if (v.split > 0.01) {
        targets.push([tb.x + tb.w + 26 * tb.s * 1.4 + 6, cy - 60 * v.split]);
        targets.push([tb.x + tb.w + 52 * tb.s * 1.4 + 6, cy - 120 * v.split]);
      }
      targets.forEach(([ex, ey], k) => {
        const sxp = chipLeft - 6;
        const syp = ph.y;
        const len = Math.hypot(sxp - ex, syp - ey);
        const op = k === 0 ? 1 : v.split;
        ctx.globalAlpha = op;
        const off = (t * SPD * 0.8 + k * 11) % 30;
        for (let d = off; d < len; d += 30) {
          const u = d / len;
          ctx.beginPath();
          ctx.arc(lerp(sxp, ex, u), lerp(syp, ey, u), 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
    }
  }
}

// ── the table ──
function TableBody({ v, x, y, s, bodyH, copy = false }: { v: V; x: number; y: number; s: number; bodyH: number; copy?: boolean }) {
  const nVis = Math.floor(bodyH / PITCH + 0.001);
  const texOp = v.tex;
  const marks: ReactNode[] = [];
  if (texOp > 0.003) {
    for (let j = 0; j < nVis; j++) {
      const yy = HEAD + j * PITCH;
      const m = TEX[j];
      marks.push(
        <g key={j}>
          <rect x={0} y={yy} width={TW} height={PITCH - 1.2} fill={j % 2 ? '#1c2436' : '#171d2b'} />
          <rect x={86} y={yy + PITCH / 2 - 1.4} width={m.a} height={2.8} rx={1.4} fill={SLATE_LIT} opacity={0.55} />
          <rect x={246} y={yy + PITCH / 2 - 1.4} width={m.b} height={2.8} rx={1.4} fill={SLATE_LIT} opacity={0.55} />
          <rect x={540 - m.c} y={yy + PITCH / 2 - 1.4} width={m.c} height={2.8} rx={1.4} fill={TEXT} opacity={0.5} />
        </g>,
      );
    }
  }
  const op = v.frame;
  if (op <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={op}>
      <rect x={6} y={10} width={TW} height={HEAD + bodyH} rx={14} fill="#000" opacity={0.4} />
      <rect x={0} y={0} width={TW} height={HEAD + bodyH} rx={14} fill={`url(#${UID}-ink)`} />
      <g opacity={texOp}>{marks}</g>
      <path d={`M0,${HEAD} L0,14 Q0,0 14,0 L${TW - 14},0 Q${TW},0 ${TW},14 L${TW},${HEAD} Z`} fill="#2b3550" />
      {!copy &&
        s >= 0.74 &&
        HEADS.map((h, k) => {
          const hiK = v.colOn > 0.01 ? clamp01(1 - Math.abs(v.colHi - k)) * v.colOn : 0;
          return (
            <text key={h} x={(COLS[k] + COLS[k + 1]) / 2} y={HEAD / 2 + 1} fontSize={26} opacity={clamp01((s - 0.74) / 0.05)} fontFamily={mono} fontWeight={700} fill={hiK > 0.5 ? GOLD : '#c9d3e6'} textAnchor="middle" dominantBaseline="middle">
              {h}
            </text>
          );
        })}
      {COLS.slice(1, -1).map((cx) => (
        <line key={cx} x1={cx} y1={8} x2={cx} y2={HEAD + bodyH - 8} stroke="#3a4560" strokeWidth={1.5} opacity={0.7} />
      ))}
      <rect x={0} y={0} width={TW} height={HEAD + bodyH} rx={14} fill="none" stroke="#7d8fb3" strokeWidth={2} strokeOpacity={0.55} />
      <line x1={10} y1={1.5} x2={TW - 10} y2={1.5} stroke="#fff" strokeWidth={1.5} opacity={0.25} />
    </g>
  );
}

/** one example row, from its leaderboard place (u = 0) to its table place (u = 1) */
function MorphRow({ row, i, v, tb }: { row: ExRow; i: number; v: V; tb: ReturnType<typeof tableBox> }) {
  const u = smooth(stag(v.toTable, row.id - 1, 5, 2.5));
  const fade = v.boards * (1 - v.tex);
  if (fade <= 0.003) return null;
  const driftX = (row.c === 1 ? 14 : -14) * v.drift;
  const bx = BOARD_X[row.c] + driftX;
  const by = boardY(row.rank);
  const tx = tb.x;
  const ty = tb.y + (HEAD + i * ROWH) * tb.s;
  const x = lerp(bx, tx, u);
  const y = lerp(by, ty, u);
  const w = lerp(BOARD_W, TW * tb.s, u);
  const h = lerp(BOARD_H, ROWH * tb.s * (1 - 0.8 * v.tex), u);
  const f = win(u, 0.35, 0.85);
  const k = w / TW;
  const fs = 24 * (h / ROWH);
  const cl = row.c === 1 ? CAT1_LIT : CAT2_LIT;
  return (
    <g opacity={fade}>
      {f < 0.999 && (
        <g opacity={1 - f}>
          <BoardRow x={x} y={y} w={w} h={h} name={u < 0.4 ? row.p : ''} value={u < 0.4 ? row.q : undefined} cat={row.c} crown={row.rank === 0 ? 1 - u : 0} opacity={1 - win(u, 0, 0.4) * 0.3} />
        </g>
      )}
      {f > 0.001 && (
        <g opacity={f}>
          <rect x={x} y={y} width={w} height={h} fill={i % 2 ? '#1a2131' : '#151b29'} />
          <rect x={x} y={y + h - 1} width={w} height={1} fill="#2e3850" />
          <rect x={x + COLS[1] * k} y={y + 6 * k} width={4 * k} height={Math.max(0, h - 12 * k)} rx={2} fill={row.c === 1 ? CAT1 : CAT2} />
          <text y={y + h / 2 + 1} fontSize={fs} fontFamily={mono} fontWeight={700} dominantBaseline="middle" opacity={win(u, 0.6, 1)}>
            <tspan x={x + 35 * k} textAnchor="middle" fill={MUTED}>{row.id}</tspan>
            <tspan x={x + 88 * k} fill={cl}>{`category${row.c}`}</tspan>
            <tspan x={x + 248 * k} fill="#eef1f7">{row.p}</tspan>
          </text>
          <text x={x + 540 * k} y={y + h / 2 + 1} fontSize={fs * 1.1} fontFamily={mono} fontWeight={800} textAnchor="end" dominantBaseline="middle" fill="#ffffff" opacity={win(u, 0.6, 1)}>
            {row.q}
          </text>
        </g>
      )}
    </g>
  );
}

/** the highlights, the lookup band and the index tabs, in the table's own units */
function TableOverlay({ v, tb }: { v: V; tb: ReturnType<typeof tableBox> }) {
  const parts: ReactNode[] = [];
  const bodyBottom = HEAD + tb.bodyH;
  // a column being named
  if (v.colOn > 0.01) {
    const k = clamp01(v.colHi - 1);
    const kk = Math.min(2, Math.floor(v.colHi));
    const x0 = lerp(COLS[kk], COLS[Math.min(4, kk + 1)], v.colHi - kk);
    const w = lerp(COLS[kk + 1] - COLS[kk], COLS[Math.min(4, kk + 2)] - COLS[Math.min(3, kk + 1)], v.colHi - kk);
    parts.push(<rect key="col" x={x0 + 3} y={3} width={w - 6} height={bodyBottom - 6} rx={10} fill={GOLD} opacity={0.13 * v.colOn} stroke={GOLD} strokeWidth={3} strokeOpacity={0.8 * v.colOn} />);
    void k;
  }
  // halving lookups
  const band = (ranges: [number, number][], step: number, op: number, key: string) => {
    if (op <= 0.003) return;
    const [lo, hi] = rangeAt(ranges, step);
    const done = step >= ranges.length - 1.001;
    parts.push(
      <g key={key} opacity={op}>
        <rect x={-4} y={HEAD + lo * PITCH - 2} width={TW + 8} height={(hi - lo) * PITCH + 4} rx={6} fill={GOLD} opacity={done ? 0.85 : 0.16} />
        <rect x={-4} y={HEAD + lo * PITCH - 2} width={TW + 8} height={(hi - lo) * PITCH + 4} rx={6} fill="none" stroke={GOLD} strokeWidth={3} />
        {ranges.slice(0, Math.floor(step) + 1).map(([a, b], j) => (
          <line key={j} x1={-58 + j * 8} y1={HEAD + a * PITCH} x2={-58 + j * 8} y2={HEAD + b * PITCH} stroke={GOLD} strokeWidth={4} strokeLinecap="round" opacity={0.5 + 0.5 * (j === Math.floor(step) ? 1 : 0)} />
        ))}
      </g>,
    );
  };
  band(SEARCH1, v.search1, v.s1On, 's1');
  band(SEARCH3, v.search3, v.s3On, 's3');
  // the journey's row
  if (v.rowLit > 0.003) {
    const glow = v.found * (1 - v.allLit * 0.3);
    parts.push(
      <g key="lit">
        <rect x={-6} y={HEAD + LIT_ROW * PITCH - 3} width={TW + 12} height={PITCH + 6} rx={4} fill={GOLD} opacity={v.rowLit} />
        {glow > 0.01 && <rect x={-16} y={HEAD + LIT_ROW * PITCH - 13} width={TW + 32} height={PITCH + 26} rx={10} fill={GOLD} opacity={0.25 * glow} />}
      </g>,
    );
  }
  // a quiet pulse when the database keeps only what it serves
  if (v.keeps > 0.01) {
    parts.push(<rect key="keep" x={-5} y={-5} width={TW + 10} height={bodyBottom + 10} rx={18} fill="none" stroke={GREEN_LIT} strokeWidth={5} opacity={v.keeps} />);
  }
  // index tabs
  const tabs: [number, number][] = [
    [150, v.tab1],
    [310, v.tab2],
  ];
  const tabText = tb.s * 28 >= 19.5;
  tabs.forEach(([cx, u], k) => {
    if (u <= 0.003) return;
    const hgt = 40 * u;
    const lit = v.found * (k === 0 ? 1 : 0);
    parts.push(
      <g key={`tab${k}`}>
        {lit > 0.01 && <rect x={cx - 66} y={-hgt - 8} width={132} height={hgt + 12} rx={12} fill={GOLD} opacity={0.35 * lit} />}
        <path d={`M${cx - 58},0 L${cx - 58},${-hgt + 10} Q${cx - 58},${-hgt} ${cx - 48},${-hgt} L${cx + 48},${-hgt} Q${cx + 58},${-hgt} ${cx + 58},${-hgt + 10} L${cx + 58},0 Z`} fill={RED} />
        {tabText && u > 0.6 && (
          <text x={cx} y={-hgt / 2 + 1} fontSize={26} fontFamily={ui} fontWeight={800} fill="#fff" textAnchor="middle" dominantBaseline="middle">
            index
          </text>
        )}
      </g>,
    );
  });
  return <g transform={`translate(${tb.x},${tb.y}) scale(${tb.s})`}>{parts}</g>;
}

// ── other objects ──
function MemoryChip({ x, y, w, h, opacity = 1, sides = false, children }: { x: number; y: number; w: number; h: number; opacity?: number; sides?: boolean; children?: ReactNode }) {
  if (opacity <= 0.003) return null;
  const pinsY = Math.max(3, Math.floor((h - 40) / 30));
  const pinsX = Math.max(3, Math.floor((w - 40) / 30));
  const pins: ReactNode[] = [];
  for (let i = 0; i < pinsY; i++) {
    const py = y + 20 + ((h - 40) * (i + 0.5)) / pinsY - 4;
    pins.push(<rect key={`l${i}`} x={x - 13} y={py} width={15} height={8} rx={2} fill="#c9a44a" />);
    pins.push(<rect key={`r${i}`} x={x + w - 2} y={py} width={15} height={8} rx={2} fill="#c9a44a" />);
  }
  for (let i = 0; i < (sides ? 0 : pinsX); i++) {
    const px = x + 20 + ((w - 40) * (i + 0.5)) / pinsX - 4;
    pins.push(<rect key={`t${i}`} x={px} y={y - 13} width={8} height={15} rx={2} fill="#c9a44a" />);
    pins.push(<rect key={`b${i}`} x={px} y={y + h - 2} width={8} height={15} rx={2} fill="#c9a44a" />);
  }
  return (
    <g opacity={opacity}>
      {pins}
      <rect x={x + 6} y={y + 10} width={w} height={h} rx={18} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={18} fill={`url(#${UID}-chip)`} stroke="#3fae78" strokeWidth={2.5} />
      <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} rx={12} fill="none" stroke="#3fae78" strokeWidth={1} strokeOpacity={0.45} />
      <circle cx={x + 22} cy={y + 22} r={5} fill="#3fae78" opacity={0.8} />
      {children}
    </g>
  );
}

function Phone({ x, y, opacity, page, filled, numbers, glow = 0 }: { x: number; y: number; opacity: number; page: number; filled: number; numbers: number; glow?: number }) {
  if (opacity <= 0.003) return null;
  const w = PHONE_W;
  const h = PHONE_H;
  const sx = x - w / 2 + 9;
  const sy = y - h / 2 + 24;
  const sw = w - 18;
  const sh = h - 48;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <Glow x={x} y={y} r={120} color={GOLD} opacity={glow} />}
      <rect x={x - w / 2 + 5} y={y - h / 2 + 8} width={w} height={h} rx={22} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={22} fill={`url(#${UID}-slate)`} stroke={SLATE_LIT} strokeWidth={2} />
      <rect x={sx} y={sy} width={sw} height={sh} rx={6} fill="#0c111d" />
      <rect x={x - 16} y={y - h / 2 + 10} width={32} height={6} rx={3} fill="#111726" />
      {page > 0.01 && (
        // the page is open but still empty: three outlined slots wait for the answer
        <g opacity={page * (1 - Math.max(numbers, filled))}>
          <rect x={sx} y={sy} width={sw} height={8} rx={3} fill={RED} opacity={0.85} />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={sx + 6} y={sy + 18 + k * 42} width={sw - 12} height={30} rx={5} fill="none" stroke="#56627c" strokeWidth={2} strokeDasharray="5 5" />
          ))}
        </g>
      )}
      {filled > 0.01 &&
        // once the answer has come, the page keeps its three cards
        [0, 1, 2].map((k) => (
          <g key={k} opacity={page * filled * (1 - numbers)}>
            <rect x={sx + 8} y={sy + 16 + k * 42} width={sw - 16} height={30} rx={5} fill="#e9edf5" opacity={0.92} />
            <rect x={sx + 8} y={sy + 16 + k * 42} width={5} height={30} rx={2} fill={k === 0 ? RED : SLATE_LIT} />
            <rect x={sx + 20} y={sy + 28 + k * 42} width={(sw - 40) * (0.8 - k * 0.15)} height={6} rx={3} fill="#9aa4b8" />
          </g>
        ))}
      {numbers > 0.01 &&
        ANSWER.map((a, k) => (
          <g key={a.v} opacity={numbers}>
            <rect x={sx + 5} y={sy + 14 + k * 44} width={sw - 10} height={34} rx={5} fill="#f2f4f8" />
            {k === 0 && <rect x={sx + 5} y={sy + 14} width={sw - 10} height={34} rx={5} fill="none" stroke={RED} strokeWidth={3} />}
            <text x={x} y={sy + 32 + k * 44} fontSize={20} fontFamily={mono} fontWeight={800} fill={INK} textAnchor="middle" dominantBaseline="middle">
              {a.v}
            </text>
          </g>
        ))}
    </g>
  );
}

function Drum({ x, y, rx, h, opacity }: { x: number; y: number; rx: number; h: number; opacity: number }) {
  if (opacity <= 0.003) return null;
  const ry = rx * 0.22;
  return (
    <g opacity={opacity}>
      <ellipse cx={x + 4} cy={y + h + 10} rx={rx} ry={ry} fill="#000" opacity={0.35} />
      <path d={`M${x - rx},${y} L${x - rx},${y + h} A${rx},${ry} 0 0 0 ${x + rx},${y + h} L${x + rx},${y} Z`} fill={`url(#${UID}-drum)`} />
      <path d={`M${x - rx},${y + h * 0.5} A${rx},${ry} 0 0 0 ${x + rx},${y + h * 0.5}`} fill="none" stroke="#c4b5fd" strokeWidth={1.5} opacity={0.5} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#3b2a6b" stroke="#c4b5fd" strokeWidth={2.5} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = values(s);
  const tb = tableBox(v);
  const ph = phoneAt(v);
  const cp = chipAt(v);

  // ── line 2–3: the read path ──
  const pathOp = 1 - v.pathOut;
  const phoneLeft = ph.x - PHONE_W / 2;
  const tokX = (() => {
    const pts = [phoneLeft - 14, PROXY_X, API_X, tb.x + tb.w + 10];
    const k = Math.min(2, Math.floor(v.tok));
    return lerp(pts[k], pts[k + 1], v.tok - k);
  })();
  const wireLeft = tb.x + tb.w;
  const proxyOp = v.proxy * pathOp;
  const apiOp = v.api * pathOp;

  // ── result rows and the bundle ──
  const resultRows: ReactNode[] = [];
  const [lo3, hi3] = SEARCH3[SEARCH3.length - 1];
  const landY = tb.y + (HEAD + ((lo3 + hi3) / 2) * PITCH) * tb.s;
  const bu = v.bundle;
  [v.r1, v.r2, v.r3].forEach((u, k) => {
    if (u <= 0.003 || bu >= 0.999) return;
    const scale = lerp(0.3, 1, u);
    let x = lerp(tb.x + tb.w - RES_W * 0.15, RES_X, u);
    let y = lerp(landY - RES_H * 0.15, RES_Y[k], u);
    let sc = scale;
    if (bu > 0) {
      const b = smooth(stag(bu, k, 3, 1.2));
      x = lerp(x, ph.x - 47, b);
      y = lerp(y, ph.y - PHONE_H / 2 + 38 + k * 44, b);
      sc = lerp(sc, 0.2, b);
    }
    resultRows.push(
      <g key={k} transform={`translate(${x},${y}) scale(${sc})`} opacity={clamp01(u * 3) * (1 - win(bu, 0.6, 0.9))}>
        <BoardRow x={0} y={0} w={RES_W} h={RES_H} name={sc >= 0.76 ? ANSWER[k].p : ''} value={sc >= 0.76 ? ANSWER[k].v : ''} cat={0} crown={k === 0 ? 1 : 0} nameSize={26} valueSize={30} />
      </g>,
    );
  });
  const phoneNumbers = win(bu, 0.55, 0.85) * (1 - v.l4Out);
  const restX = lerp(RES_X + RES_W / 2, ph.x - 150, smooth(bu));
  const restY = lerp(60, ph.y - 150, smooth(bu));

  // the question, "category 1234", rides with the answer to the phone and stays until line 4 is done
  const askX = tb.x + tb.w / 2;
  const askY = 70;
  const askSize = 32;
  const askOp = v.ask * (1 - v.l4Out);

  // ── line 4–6 labels ──
  const readsOp = v.reads * (1 - v.l5Out);
  const writeOp = v.writes * (1 - v.l4Out);
  const cy = tb.y + tb.h / 2;

  // ── cache chip ──
  const chipOp = v.cache * 1;
  const chipW = 180 * cp.k;
  const chipH = 220 * cp.k;
  const chipSlideY = lerp(-180, 0, v.cache);

  // ── replicas ──
  const repOp = v.replicas * (1 - v.l6Out);
  const repOff = 26 * 1.4 * tb.s;

  // ── the journey ──
  const out6 = 1 - v.l6Out;
  const bucketX = lerp(300, J.bucket, v.jMove);
  const bucketY = lerp(440, 262, v.jMove);
  const bucketW = lerp(170, 120, v.jMove);
  const bucketH = lerp(64, 78, v.jMove);
  const bucketOp = v.bucket * (v.jMove > 0 ? 1 : 1);
  const tagPos = (() => {
    // the receipt's data after the bucket: bucket → job → table row
    const bx = J.bucket;
    const by = 262;
    const jx = J.job;
    const rowY = tb.y + (HEAD + (LIT_ROW + 0.5) * PITCH) * tb.s;
    const a = smooth(v.toJob);
    const b = smooth(v.toRow);
    return { x: lerp(lerp(bx, jx, a), tb.x + 10, b), y: lerp(lerp(by, WIRE_Y, a), rowY, b) };
  })();
  const tagOp = v.toJob * (1 - win(v.toRow, 0.8, 1));
  const lookX = lerp(ph.x - PHONE_W / 2 - 10, tb.x + tb.w + 6, smooth(v.look));
  const lookY = lerp(WIRE_Y, tb.y + (HEAD + (LIT_ROW + 0.5) * PITCH) * tb.s, smooth(win(v.look, 0.7, 1)));
  const lookOp = v.ask7 * (1 - win(v.look, 0.9, 1));
  const segLit = (from: number, to: number, p: number) => lerp(from, to, clamp01(p));
  const litLeft = Math.max(v.allLit, 0);

  const nameOp = v.name * (1 - v.nameOut) + v.jMove * v.nameOut;
  const nameSize = Math.max(24, 36 * tb.s);
  const nameY = tb.y - lerp(60 * tb.s, 40, v.jMove);

  return (
    <g>
      <CastDefs uid={UID} />
      <BucketDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-chip`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#174a35" />
          <stop offset="1" stopColor="#0b2419" />
        </linearGradient>
        <linearGradient id={`${UID}-drum`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3a2a66" />
          <stop offset="0.4" stopColor="#6d55b8" />
          <stop offset="1" stopColor="#2a1f4d" />
        </linearGradient>
      </defs>

      {/* line 1: the memory chip the whole table sits in */}
      <MemoryChip x={P1.x - 40} y={P1.y - 84} w={TW + 80} h={HEAD + BODY0 + 84 + 34} sides opacity={v.chip1 * (1 - v.l1Out)} />
      <Label x={P1.x - 20} y={P1.y + HEAD + BODY0 + 17} anchor="start" size={24} weight={700} color={GREEN_LIT} opacity={v.chip1 * (1 - v.l1Out)}>
        in memory
      </Label>

      {/* the read path's wire */}
      {v.phone * pathOp > 0.003 && (
        <g opacity={pathOp}>
          <line x1={lerp(phoneLeft, PROXY_X, 0)} y1={WIRE_Y} x2={lerp(phoneLeft, PROXY_X, clamp01(v.tok))} y2={WIRE_Y} stroke="#4a5875" strokeWidth={4} />
          <line x1={PROXY_X} y1={WIRE_Y} x2={lerp(PROXY_X, API_X, clamp01(v.tok - 1))} y2={WIRE_Y} stroke="#4a5875" strokeWidth={4} />
          <line x1={API_X} y1={WIRE_Y} x2={lerp(API_X, wireLeft, clamp01(v.tok - 2))} y2={WIRE_Y} stroke="#4a5875" strokeWidth={4} />
        </g>
      )}

      {/* replicas, behind the table */}
      {repOp > 0.003 &&
        [2, 1].map((k) => (
          <g key={k} opacity={repOp * (k === 2 ? 0.85 : 0.95)}>
            <TableBody v={v} x={tb.x + repOff * k * v.replicas} y={tb.y - repOff * k * v.replicas} s={tb.s} bodyH={tb.bodyH} copy />
          </g>
        ))}

      {/* THE TABLE */}
      <TableBody v={v} x={tb.x} y={tb.y} s={tb.s} bodyH={tb.bodyH} />
      {EX.map((r, i) => (
        <MorphRow key={r.id} row={r} i={i} v={v} tb={tb} />
      ))}
      <TableOverlay v={v} tb={tb} />
      {v.primary * (1 - v.l6Out) > 0.003 && (
        <g opacity={v.primary * (1 - v.l6Out)}>
          <rect x={tb.x + tb.w / 2 - 70} y={tb.y + tb.h / 2 - 4} width={140} height={44} rx={22} fill="#141a26" stroke={TEXT} strokeWidth={2} />
          <Label x={tb.x + tb.w / 2} y={tb.y + tb.h / 2 + 18} size={26} weight={800} color={TEXT}>primary</Label>
        </g>
      )}
      <Label x={tb.x + tb.w / 2} y={nameY} size={nameSize} weight={800} font={mono} color={TEXT} opacity={nameOp}>
        sales_rank
      </Label>

      {/* line 0: names beside the table */}
      {v.boards * (1 - smooth(v.toTable)) > 0.003 && (
        <g opacity={v.boards * (1 - smooth(clamp01(v.toTable * 1.5)))}>
          <Label x={BOARD_X[1] + BOARD_W / 2 + 14 * v.drift} y={130} size={32} weight={800} color={CAT1_LIT}>category1</Label>
          <Label x={BOARD_X[2] + BOARD_W / 2 - 14 * v.drift} y={130} size={32} weight={800} color={CAT2_LIT}>category2</Label>
        </g>
      )}
      <Label x={P0.x + TW + 20} y={P0.y + HEAD + BODY0 - 18} anchor="start" size={22} color={MUTED} opacity={v.exLabel * (1 - v.tex)}>
        example rows
      </Label>
      <Label x={P0.x - 20} y={P0.y + HEAD + ROWH / 2} anchor="end" size={24} color={MUTED} opacity={v.idLabel}>
        id = row number
      </Label>
      <Label x={P0.x + (COLS[3] + COLS[4]) / 2} y={P0.y + HEAD + BODY0 + 30} size={30} weight={800} color={GOLD} opacity={v.howMany}>
        how many
      </Label>

      {/* line 1: the lookup, then the cost of a megabyte */}
      {v.dbl > 0.003 && (
        <g opacity={v.dbl}>
          <Label x={TREE.x} y={TREE.y - 58} size={30} weight={700} color={RED}>index: a balanced tree</Label>
          {TNODES.filter((n) => n.level > 0).map((n) => {
            const parent = TNODES[2 ** (n.level - 1) - 1 + Math.floor(n.i / 2)];
            const grow = clamp01(v.dbl * TREE.levels - n.level + 0.5);
            const onPath = TREE_PATH_I[n.level] === n.i && parent.i === TREE_PATH_I[n.level - 1];
            const walked = onPath ? clamp01(v.treeWalk - (n.level - 1)) : 0;
            return (
              <g key={`e${n.level}-${n.i}`} opacity={grow}>
                <line x1={parent.x} y1={parent.y} x2={n.x} y2={n.y} stroke="#56627c" strokeWidth={3} />
                {walked > 0.01 && (
                  <line x1={parent.x} y1={parent.y} x2={lerp(parent.x, n.x, walked)} y2={lerp(parent.y, n.y, walked)} stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
                )}
              </g>
            );
          })}
          {TNODES.map((n) => {
            const grow = clamp01(v.dbl * TREE.levels - n.level + 0.5);
            const isLeaf = n.level === TREE.levels - 1;
            const hit = TREE_PATH_I[n.level] === n.i && v.treeWalk >= n.level - 0.05 && v.s1On > 0.01;
            if (isLeaf) {
              // leaves hold the values, smallest to largest, left to right
              const hgt = 14 + n.i * 7;
              return (
                <g key={`n${n.level}-${n.i}`} opacity={grow}>
                  <rect x={n.x - 16} y={n.y - 4} width={32} height={8} rx={4} fill={hit ? GOLD : SLATE_LIT} />
                  <rect x={n.x - 7} y={n.y + 12} width={14} height={hgt} rx={3} fill={hit ? GOLD : TEXT} opacity={(0.45 + 0.55 * (hit ? 1 : 0)) * v.sortedLeaves} />
                </g>
              );
            }
            return <circle key={`n${n.level}-${n.i}`} cx={n.x} cy={n.y} r={12} fill={hit ? GOLD : '#2b3550'} stroke={hit ? GOLD : '#7d8fb3'} strokeWidth={2.5} opacity={grow} />;
          })}
          <Label x={TREE.x} y={TREE.y + (TREE.levels - 1) * TREE.dy + 96} size={26} weight={600} color={MUTED} opacity={v.sortedLeaves}>kept sorted</Label>
        </g>
      )}
      {v.bars * (1 - v.l1Out) > 0.003 && (
        <g opacity={1 - v.l1Out}>
          <Label x={800} y={112} anchor="start" size={24} color={MUTED} opacity={v.bars}>reading 1 MB</Label>
          {[
            { name: 'memory', note: '', w: 420 / 80, y: 190, color: GREEN_LIT },
            { name: 'SSD', note: '4× slower', w: (420 * 4) / 80, y: 300, color: SLATE_LIT },
            { name: 'disk', note: '80× slower', w: 420, y: 410, color: SLATE_LIT },
          ].map((b, k) => {
            const u = smooth(stag(v.bars, k, 3, 1));
            return (
              <g key={b.name} opacity={clamp01(u * 3)}>
                <Label x={800} y={b.y - 26} anchor="start" size={30} weight={700} color={k === 0 ? GREEN_LIT : TEXT}>{b.name}</Label>
                {b.note && <Label x={1220} y={b.y - 26} anchor="end" size={28} weight={600} color={MUTED}>{b.note}</Label>}
                <rect x={800} y={b.y} width={1} height={26} fill={TEXT} opacity={0.6} />
                <rect x={800} y={b.y} width={Math.max(6, b.w * u)} height={26} rx={4} fill={b.color} />
                {k === 0 && <Glow x={804} y={b.y + 13} r={26} color={GREEN_LIT} opacity={u} />}
              </g>
            );
          })}
          <Label x={1220} y={176} anchor="end" size={60} weight={800} color={GOLD} opacity={v.usec}>250 µs</Label>
        </g>
      )}

      {/* lines 2–3: proxy, API, shopper */}
      <Machine uid={UID} x={API_X} y={WIRE_Y} size={110} opacity={apiOp} lit={v.tok > 1.6 && v.tok < 2.9 ? 1 : 0} />
      <Label x={API_X} y={WIRE_Y + 88} size={28} weight={700} color={TEXT} opacity={v.apiName * pathOp}>read API</Label>
      <Machine uid={UID} x={PROXY_X} y={WIRE_Y} size={110} opacity={proxyOp} lit={v.tok > 0.6 && v.tok < 1.9 ? 1 : 0} />
      <Label x={PROXY_X} y={WIRE_Y + 88} size={28} weight={700} color={TEXT} opacity={v.proxyName * pathOp}>reverse proxy</Label>
      <Label x={PROXY_X} y={WIRE_Y + 124} size={24} color={MUTED} opacity={v.proxyName * (1 - v.doorOut)}>the front door</Label>
      {v.tokOn > 0.003 && (
        <g opacity={v.tokOn}>
          <Glow x={tokX} y={WIRE_Y} r={34 + 4 * Math.sin(v.life * 5)} color={GOLD} />
          <circle cx={tokX} cy={WIRE_Y} r={12} fill={GOLD} />
        </g>
      )}

      {/* the flood of reads (and writes, answers, misses) */}
      <CanvasLayer state={s} draw={drawDots} />

      {/* line 3: the question and the answer */}
      {askOp * (1 - win(bu, 0, 0.35)) > 0.003 && (
        <text x={askX} y={askY} fontSize={askSize} fontFamily={mono} fontWeight={800} textAnchor="middle" dominantBaseline="middle" opacity={askOp * (1 - win(bu, 0, 0.35))}>
          <tspan fill={TEXT}>category_id </tspan>
          <tspan fill={GOLD} opacity={v.ask2}>1234</tspan>
        </text>
      )}
      {askOp * win(bu, 0.6, 1) > 0.003 && (
        <text x={ph.x} y={ph.y + PHONE_H / 2 + 64} fontSize={24} fontFamily={mono} fontWeight={800} textAnchor="middle" dominantBaseline="middle" opacity={askOp * win(bu, 0.6, 1)}>
          <tspan fill={TEXT}>category_id </tspan>
          <tspan fill={GOLD}>1234</tspan>
        </text>
      )}
      {resultRows}
      <Label x={restX} y={restY} size={28} weight={800} color={GOLD} opacity={v.rest}>REST response</Label>

      {/* line 4: writes and reads */}
      {writeOp > 0.003 && (
        <text x={190} y={cy - 44} fontSize={28} fontFamily={ui} fontWeight={700} textAnchor="middle" dominantBaseline="middle" opacity={writeOp}>
          <tspan fill={MUTED}>writes: </tspan>
          <tspan fill={CREAM} fontWeight={800}>400 a second</tspan>
        </text>
      )}
      {readsOp > 0.003 && (
        <g transform={`translate(${20 * v.sys5},${-24 * v.sys5})`}>
          <Label x={930} y={130} size={80} weight={800} color={CAT1_LIT} opacity={v.forty * (1 - v.l5Out)}>40,000</Label>
          <text x={930} y={192} fontSize={26} fontFamily={ui} fontWeight={700} textAnchor="middle" dominantBaseline="middle" opacity={readsOp}>
            <tspan fill={MUTED}>reads</tspan>
            <tspan fill={CAT1_LIT} opacity={v.perSec}> a second</tspan>
          </text>
        </g>
      )}
      <Label x={930} y={cy + 92} size={26} weight={600} color={MUTED} opacity={v.avg * (1 - v.l4Out)}>on average</Label>
      <Label x={930} y={cy + 126} size={28} weight={700} color={TEXT} opacity={v.peak * (1 - v.l4Out)}>more at peak</Label>

      {/* line 5: the memory cache */}
      {chipOp > 0.003 && (
        <g transform={`translate(0,${chipSlideY})`}>
          <MemoryChip x={cp.x - chipW / 2} y={cp.y - chipH / 2} w={chipW} h={chipH} opacity={chipOp}>
            {v.hot > 0.003 &&
              EX.map((r) => {
                const u = smooth(stag(v.hot, r.id - 1, 5, 2));
                const fromX = tb.x + tb.w / 2;
                const fromY = tb.y + tb.h / 2;
                const toX = cp.x - chipW / 2 + 18 * cp.k + (r.c === 1 ? 0 : 76 * cp.k);
                const toY = cp.y - chipH / 2 + 40 * cp.k + r.rank * 34 * cp.k;
                const x = lerp(fromX, toX, u);
                const y = lerp(fromY, toY, u);
                const w = 68 * cp.k;
                const h = 24 * cp.k;
                return (
                  <g key={r.id} opacity={clamp01(u * 4)}>
                    <rect x={x} y={y} width={w} height={h} rx={4 * cp.k} fill="#f2f4f8" />
                    <rect x={x} y={y} width={5 * cp.k} height={h} rx={2} fill={r.c === 1 ? CAT1 : CAT2} />
                    {r.rank === 0 && <rect x={x - 1.5} y={y - 1.5} width={w + 3} height={h + 3} rx={5 * cp.k} fill="none" stroke={RED} strokeWidth={2.5} />}
                    <rect x={x + 12 * cp.k} y={y + h / 2 - 2} width={w * 0.55} height={4} rx={2} fill="#9aa4b8" />
                  </g>
                );
              })}
          </MemoryChip>
          <Label x={cp.x} y={cp.y + chipH / 2 + 34} size={lerp(30, 24, v.jMove)} weight={700} color={GREEN_LIT} opacity={v.cacheName}>memory cache</Label>
          <Label x={cp.x} y={cp.y + chipH / 2 + 68} size={24} color={MUTED} opacity={v.popName * (1 - v.l5Out)}>popular categories</Label>
        </g>
      )}
      <Label x={945} y={cy + 100} size={28} weight={700} color={GREEN_LIT} opacity={v.absorbed * (1 - v.l5Out)}>spikes absorbed</Label>

      {/* line 6: replicas, warehouse, object store */}
      <Label x={tb.x + tb.w / 2 + repOff * 2} y={tb.y - repOff * 2 - 22} size={30} weight={700} color={TEXT} opacity={repOp}>read replicas</Label>
      {v.wh * out6 > 0.003 && (
        <g opacity={out6}>
          <Drum x={960} y={74} rx={92} h={60} opacity={v.wh} />
          <Label x={960} y={114} size={24} weight={800} color="#f4f0ff" opacity={v.wh}>analytics</Label>
          <Label x={960} y={176} size={28} weight={700} color={PURPLE} opacity={v.wh}>data warehouse</Label>
          {v.whFlow > 0.003 &&
            Array.from({ length: 9 }, (_, k) => {
              const u = (k / 9 + v.life * 0.18) % 1;
              const x0 = tb.x + tb.w + repOff * 2 - 40;
              const y0 = tb.y - repOff * 2 + 10;
              const x2 = 860;
              const y2 = 100;
              const xm = (x0 + x2) / 2;
              const ym = 50;
              const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * xm + u * u * x2;
              const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * ym + u * u * y2;
              return <rect key={k} x={x - 7} y={y - 3} width={14} height={6} rx={2} fill={PURPLE} opacity={v.whFlow * Math.sin(Math.PI * u)} />;
            })}
        </g>
      )}
      {bucketOp > 0.003 && (
        <Bucket uid={UID} x={bucketX} y={bucketY} w={bucketW} h={bucketH} opacity={bucketOp} fill={0.25 + 0.3 * v.fall} />
      )}
      <Label x={bucketX + bucketW / 2 + 18} y={bucketY + 22} anchor="start" size={28} weight={700} color={TEXT} opacity={v.storeName * (1 - v.l6Out)}>object store</Label>
      {v.fall > 0.003 &&
        v.fall < 0.999 &&
        Array.from({ length: 6 }, (_, k) => {
          const u = clamp01(v.fall * 1.6 - k * 0.12);
          if (u <= 0 || u >= 1) return null;
          const x0 = tb.x + 40 + k * 55;
          const y0 = tb.y + tb.h - 10;
          const x = lerp(x0, bucketX - 50 + k * 20, u);
          const y = y0 + (bucketY - y0) * u * u;
          return <rect key={k} x={x - 30} y={y - 4} width={60} height={8} rx={2} fill={CREAM} opacity={1 - win(u, 0.8, 1)} transform={`rotate(${(k - 2.5) * 8 * u} ${x} ${y})`} />;
        })}

      {/* the shopper's phone */}
      <Phone x={ph.x} y={ph.y} opacity={v.phone} page={v.page} filled={win(bu, 0.55, 0.85)} numbers={phoneNumbers} glow={v.ask7 * (1 - v.look) * 0.8} />
      <Label x={ph.x} y={ph.y + PHONE_H / 2 + 30} size={lerp(28, 24, v.jMove)} weight={700} color={TEXT} opacity={v.phone}>shopper</Label>

      {/* line 7: the journey */}
      {v.wire > 0.003 && (
        <g>
          {[
            [J.receipt + 46, J.bucket - bucketW / 2 - 8],
            [J.bucket + bucketW / 2 + 8, J.job - 58],
            [J.job + 58, tb.x - 8],
            [tb.x + tb.w + 8, cp.x - chipW / 2 - 16],
            [cp.x + chipW / 2 + 16, ph.x - PHONE_W / 2 - 8],
          ].map(([a, b], k) => {
            const reveal = clamp01(v.wire * 5 - k);
            const lit = k === 0 ? v.drop : k === 1 ? v.toJob : k === 2 ? v.toRow : k === 3 ? win(v.look, 0.5, 1) : win(v.look, 0, 0.5);
            const xEnd = lerp(a, b, reveal);
            const litEnd = k >= 3 ? b - (b - a) * clamp01(lit) : segLit(a, b, lit);
            return (
              <g key={k}>
                <line x1={a} y1={WIRE_Y} x2={xEnd} y2={WIRE_Y} stroke="#4a5875" strokeWidth={4} strokeLinecap="round" />
                {lit > 0.003 && k < 3 && <line x1={a} y1={WIRE_Y} x2={litEnd} y2={WIRE_Y} stroke={GOLD} strokeWidth={5} strokeLinecap="round" />}
                {lit > 0.003 && k >= 3 && <line x1={litEnd} y1={WIRE_Y} x2={b} y2={WIRE_Y} stroke={GOLD} strokeWidth={5} strokeLinecap="round" />}
                {litLeft > 0.003 && <line x1={a} y1={WIRE_Y} x2={b} y2={WIRE_Y} stroke={GOLD} strokeWidth={9} strokeLinecap="round" opacity={0.35 * litLeft} />}
              </g>
            );
          })}
        </g>
      )}
      <Machine uid={UID} x={J.job} y={WIRE_Y} size={100} opacity={v.job} lit={Math.max(v.m1 * (1 - v.toRow), v.allLit)} />
      {v.job > 0.003 &&
        [v.m1, v.m2, v.m3].map((m, k) => (
          <g key={k} opacity={v.job}>
            {m > 0.01 && <circle cx={J.job - 30 + k * 30} cy={WIRE_Y - 74} r={18} fill={GOLD} opacity={0.25 * m} />}
            <circle cx={J.job - 30 + k * 30} cy={WIRE_Y - 74} r={9} fill={m > 0.5 ? GOLD : '#2b3445'} stroke={GOLD} strokeWidth={2} strokeOpacity={0.6} />
          </g>
        ))}
      {v.m1 > 0.003 && (
        <text x={J.job} y={WIRE_Y + 128} fontSize={22} fontFamily={ui} fontWeight={700} textAnchor="middle" dominantBaseline="middle">
          <tspan fill={TEXT} opacity={v.m1}>mapped</tspan>
          <tspan fill={MUTED} opacity={v.m2}> · </tspan>
          <tspan fill={TEXT} opacity={v.m2}>summed</tspan>
          <tspan fill={MUTED} opacity={v.m3}> · </tspan>
          <tspan fill={TEXT} opacity={v.m3}>sorted</tspan>
        </text>
      )}
      {v.print > 0.08 && v.drop < 0.999 && (
        <g>
          {(() => {
            const d = smooth(v.drop);
            const x = lerp(J.receipt - 45, J.bucket - 20, d);
            const y = lerp(WIRE_Y - 55, 225, d) - 60 * Math.sin(Math.PI * d);
            const sc = lerp(1, 0.45, d);
            return (
              <Slip uid={UID} x={x} y={y} w={90} h={Math.max(14, 110 * smooth(v.print))} scale={sc} opacity={1 - win(v.drop, 0.75, 1)} tooth={11}>
                <rect x={16} y={18} width={52} height={6} rx={3} fill="#8a8f9c" opacity={v.print} />
                <rect x={16} y={34} width={60} height={6} rx={3} fill="#8a8f9c" opacity={v.print} />
                <rect x={16} y={50} width={40} height={6} rx={3} fill="#8a8f9c" opacity={v.print} />
                <rect x={16} y={66} width={56} height={6} rx={3} fill="#8a8f9c" opacity={v.print} />
              </Slip>
            );
          })()}
        </g>
      )}
      {v.logged > 0.003 && <text x={(J.receipt + J.bucket) / 2} y={WIRE_Y + 95} fontSize={22} fontFamily={ui} fontWeight={700} textAnchor="middle" dominantBaseline="middle">
        <tspan fill={TEXT} opacity={v.logged}>logged</tspan>
        <tspan fill={TEXT} opacity={v.stored}> → object store</tspan>
      </text>}
      {tagOp > 0.003 && (
        <g opacity={tagOp}>
          <Glow x={tagPos.x} y={tagPos.y} r={30} color={GOLD} />
          <rect x={tagPos.x - 22} y={tagPos.y - 11} width={44} height={22} rx={6} fill="#141a26" stroke={RED} strokeWidth={3} />
          <rect x={tagPos.x + 4} y={tagPos.y - 8} width={15} height={16} rx={3} fill={GOLD} />
        </g>
      )}
      {lookOp > 0.003 && v.look > 0.003 && (
        <g opacity={lookOp}>
          <Glow x={lookX} y={lookY} r={30} color={GOLD} />
          <circle cx={lookX} cy={lookY} r={10} fill={GOLD} />
        </g>
      )}
      {v.cacheHit > 0.003 && v.cacheHit < 0.999 && (
        <g opacity={1 - win(v.cacheHit, 0.85, 1)}>
          <Glow x={lerp(cp.x + chipW / 2, ph.x - PHONE_W / 2 - 10, smooth(v.cacheHit))} y={WIRE_Y} r={30} color={GREEN_LIT} />
          <circle cx={lerp(cp.x + chipW / 2, ph.x - PHONE_W / 2 - 10, smooth(v.cacheHit))} cy={WIRE_Y} r={10} fill={GREEN_LIT} />
        </g>
      )}
      {v.cacheHit > 0.003 && <Glow x={cp.x} y={cp.y} r={90 * cp.k + 30} color={GREEN_LIT} opacity={0.6 * v.cacheHit * (1 - 0.5 * v.allLit)} />}
      {v.clock > 0.003 && (
        <g>
          <ClockRing x={tb.x + tb.w / 2} y={150} r={38} turn={v.tick} sweep={v.tick} opacity={v.clock} />
          <Label x={tb.x + tb.w / 2 + 56} y={150} anchor="start" size={26} weight={700} color={GOLD} opacity={v.behind}>up to an hour behind</Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

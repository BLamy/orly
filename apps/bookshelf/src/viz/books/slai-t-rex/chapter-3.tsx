// Training T-Rex, chapter 3: a seed problem becomes a six-sided crystal, the crystal buds candidates, and the
// candidates fall through a tower with two gates into three bins; accepted ones climb back to the parent pool.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import { C, Glow, Hex, Stamp, T, clamp01, hexPoints, lerp, seg, smooth, stag } from './cast';

const voice = voiceTrack(recording);
const ID = 'slai-t-rex-3';

// ------------------------------------------------------------------ geometry
const BIG = { x: 640, y: 280, r: 118 }; // the crystal while it is studied
const TOP = { x: 640, y: 158, r: 50 }; // the crystal at the top of the tower
const MID = { x: 640, y: 180, r: 82 }; // while it buds candidates
const ROW_B = 348; // the candidates, large, before the tower
const CAND_XB = [360, 480, 600, 720, 840];
const ROW_Y = 268;
const CAND_X = [480, 560, 640, 720, 800];
const WALL_L = 470;
const WALL_R = 810;
const TOWER_TOP = 222;
const G1 = 340;
const G2 = 410;
const FUNNEL = 432;
const BIN_TOP = 448;
const BIN_BOT = 512;
const BINS = {
  red: { x0: 225, x1: 365 },
  amber: { x0: 405, x1: 525 },
  green: { x0: 565, x1: 715 },
} as const;
type BinName = keyof typeof BINS;
const HR = 12; // hex radius in bins
const SHELF = { x0: 830, x1: 1130, y: 176 };
const PIPE_X = 1170;
const PIPE_Y = 500;
const SIX = [
  { name: 'mode', value: 'DP, 1 of 3', dx: 0, dy: -38, anchor: 'middle' as const },
  { name: 'domain', value: 'logistics', dx: 22, dy: 0, anchor: 'start' as const },
  { name: 'structure', value: 'transportation', dx: 22, dy: 0, anchor: 'start' as const },
  { name: 'difficulty', value: 'small', dx: 0, dy: 40, anchor: 'middle' as const },
  { name: 'data', value: 'inline text', dx: -22, dy: 0, anchor: 'end' as const },
  { name: 'answer', value: 'math model', dx: -22, dy: 0, anchor: 'end' as const },
];
// the sample seed's cheapest plan (data/sft/examples/seeds/small_seed.jsonl): a box costs 4, 6, 8 from the first warehouse and
// 5, 4, 3 from the second, so 4 x 60 + 6 x 50 + 4 x 30 + 3 x 70 = 870. `at` is where the number sits on its route.
const ROUTES = [
  { from: 0, to: 0, boxes: 60, at: 0.3 },
  { from: 0, to: 1, boxes: 50, at: 0.62 },
  { from: 0, to: 2, boxes: 0, at: 0 },
  { from: 1, to: 0, boxes: 0, at: 0 },
  { from: 1, to: 1, boxes: 30, at: 0.62 },
  { from: 1, to: 2, boxes: 70, at: 0.3 },
];
const corner = (x: number, y: number, r: number, i: number) => {
  const a = (Math.PI / 3) * i - Math.PI / 2;
  return { x: x + r * Math.cos(a), y: y + r * Math.sin(a) };
};
// each candidate pushes one corner
const PUSH: number[][] = [
  [0.35, 0, 0, 0, 0, 0],
  [0, 0, 0.35, 0, 0, 0],
  [0, 0, 0, 0, 0.35, 0],
  [0, 0.35, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0.35],
];
const FAR_PUSH = [0.6, 0.15, 0.5, 0.05, 0.55, 0.1];

// ------------------------------------------------------------------ the items that fall
type Way = { t: number; x: number; y: number; d: number };
type Item = { way: Way[]; bin?: BinName; land: number; red?: number; green?: number; amber?: number; push: number[]; spawn: number; sx: number; sy: number };

function binSlot(bin: BinName, k: number) {
  const b = BINS[bin];
  const per = bin === 'green' ? 5 : 4;
  const pitch = 28;
  const w = per * pitch;
  const x0 = (b.x0 + b.x1) / 2 - w / 2 + pitch / 2;
  return { x: x0 + (k % per) * pitch, y: BIN_BOT - 16 - Math.floor(k / per) * 24 };
}

function buildItems() {
  const items: Item[] = [];
  const binCount: Record<BinName, number> = { red: 0, amber: 0, green: 0 };
  const toBin = (bin: BinName) => binSlot(bin, binCount[bin]++);
  const tBud = voice.on(2, 'perturbs');
  const tG1 = voice.on(4, 'gate') + 0.55;
  const tTower = voice.at(4) - 0.1;
  const tBroken = voice.on(4, 'Broken');
  const tExit = voice.on(4, 'red exit');
  const tSurv = voice.at(5);
  const tNear = voice.on(5, 'near-duplicate');
  const tRej = voice.on(5, 'rejected');
  const tAcc = voice.on(6, 'accepted');
  const exit1 = (t: number, x: number): Way[] => [
    { t, x: WALL_L + 10, y: G1 - 16, d: 0.45 },
    { t: t + 0.45, x: 440, y: G1 - 4, d: 0.2 },
  ];
  const exit2 = (t: number): Way[] => [
    { t, x: WALL_L + 10, y: G2 - 16, d: 0.45 },
    { t: t + 0.45, x: 430, y: G2 - 6, d: 0.2 },
  ];
  // round 1
  for (let k = 0; k < 5; k++) {
    const x = CAND_X[k];
    const way: Way[] = [
      { t: tBud + k * 0.16, x: CAND_XB[k], y: ROW_B, d: 0.9 },
      { t: tTower, x, y: ROW_Y, d: 0.9 },
      { t: tG1 + k * 0.05, x, y: G1 - 18, d: 0.5 },
    ];
    const it: Item = { way, land: 0, push: PUSH[k], spawn: tBud + k * 0.16, sx: MID.x, sy: MID.y };
    if (k === 1 || k === 3) {
      it.red = tBroken;
      way.push(...exit1(tExit + (k === 3 ? 0.25 : 0), x));
      const s = toBin('red');
      it.land = tExit + 1.3 + (k === 3 ? 0.25 : 0);
      way.push({ t: it.land - 0.6, x: s.x, y: s.y, d: 0.6 });
      it.bin = 'red';
    } else {
      way.push({ t: tSurv + 0.1 + k * 0.04, x, y: G2 - 18, d: 0.55 });
      if (k === 2) {
        it.red = tNear;
        way.push(...exit2(tRej));
        const s = toBin('red');
        it.land = tRej + 1.3;
        way.push({ t: it.land - 0.6, x: s.x, y: s.y, d: 0.6 });
        it.bin = 'red';
      } else {
        const s = toBin('green');
        it.land = tAcc + (k === 4 ? 0.25 : 0) + 0.6;
        way.push({ t: it.land - 0.6, x: s.x, y: s.y, d: 0.6 });
        it.green = it.land;
        it.bin = 'green';
      }
    }
    items.push(it);
  }
  // the stream of line 6: [spawn, fate]
  const stream: [number, 'acc' | 'rej1' | 'sur'][] = [
    [tAcc - 1.0, 'acc'],
    [voice.on(6, 'rejected') - 1.6, 'rej1'],
    [tAcc + 0.2, 'acc'],
    [tAcc + 1.0, 'acc'],
    [voice.on(6, 'surplus') - 2.0, 'sur'],
  ];
  stream.forEach(([t0, fate], k) => {
    const x = k % 2 === 0 ? 610 : 670;
    const way: Way[] = [
      { t: t0, x: TOP.x, y: TOP.y, d: 0 },
      { t: t0, x, y: G1 - 18, d: 0.6 },
    ];
    const it: Item = { way, land: 0, push: PUSH[(k + 2) % 5], spawn: t0, sx: TOP.x, sy: TOP.y };
    if (fate === 'rej1') {
      it.red = t0 + 0.7;
      way.push(...exit1(t0 + 0.8, x));
      const s = toBin('red');
      it.land = t0 + 2.1;
      way.push({ t: it.land - 0.6, x: s.x, y: s.y, d: 0.6 });
      it.bin = 'red';
    } else {
      way.push({ t: t0 + 0.9, x, y: G2 - 18, d: 0.4 });
      const bin: BinName = fate === 'sur' ? 'amber' : 'green';
      const s = toBin(bin);
      it.land = t0 + 2.0;
      if (bin === 'amber') way.push({ t: t0 + 1.4, x: 600, y: FUNNEL + 4, d: 0.3 });
      way.push({ t: it.land - 0.5, x: s.x, y: s.y, d: 0.5 });
      it.bin = bin;
      if (bin === 'green') it.green = it.land;
      else it.amber = it.land;
    }
    items.push(it);
  });
  // the farther candidate of line 7, rejected in line 8
  const tFar = voice.on(7, 'farther');
  const tNot = voice.on(8, 'not raw');
  {
    const way: Way[] = [
      { t: tFar - 0.3, x: TOP.x, y: TOP.y, d: 0 },
      { t: tFar - 0.3, x: 900 - 330, y: ROW_Y, d: 0.9 },
      { t: tNot - 0.7, x: 570, y: G1 - 18, d: 0.5 },
    ];
    const it: Item = { way, land: 0, push: FAR_PUSH, spawn: tFar - 0.3, sx: TOP.x, sy: TOP.y };
    it.red = tNot;
    way.push(...exit1(tNot + 0.1, 570));
    const s = toBin('red');
    it.land = tNot + 1.4;
    way.push({ t: it.land - 0.6, x: s.x, y: s.y, d: 0.6 });
    it.bin = 'red';
    items.push(it);
  }
  return { items, binCount };
}
const { items: ITEMS, binCount: BIN_COUNT } = buildItems();

function placeItem(it: Item, t: number): { x: number; y: number } {
  let x = it.sx;
  let y = it.sy;
  for (const k of it.way) {
    if (t < k.t) break;
    const u = k.d > 0 ? smooth((t - k.t) / k.d) : 1;
    x = lerp(x, k.x, u);
    y = lerp(y, k.y, u);
  }
  return { x, y };
}

// ------------------------------------------------------------------ timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the seed set, one seed card
  const deck = ch('deck');
  tl.tween(deck, 1, { at: 0, dur: 0.7, ease: ease.enter });
  const note = ch('note');
  tl.tween(note, 1, { at: voice.on(0, 'seed set') - 0.1, dur: 0.5, ease: ease.enter });
  const head = ch('head');
  tl.tween(head, 1, { at: voice.on(0, 'sample seed'), dur: 0.5, ease: ease.enter });
  const houses = ch('houses');
  tl.tween(houses, 1, { at: voice.on(0, 'two warehouses') - 0.1, dur: 0.7, ease: ease.move });
  const stores = ch('stores');
  tl.tween(stores, 1, { at: voice.on(0, 'three stores') - 0.1, dur: 0.8, ease: ease.move });
  const cheap = ch('cheap');
  tl.tween(cheap, 1, { at: voice.on(0, 'lowest cost') - 0.1, dur: 0.9, ease: ease.move });

  // line 1: fold into the six-value summary
  const fold = ch('fold');
  tl.tween(fold, 1, { at: voice.on(1, 'factors'), dur: 1.0, ease: ease.move });
  tl.tween(note, 0, { at: voice.on(1, 'factors'), dur: 0.4, ease: ease.move });
  const irLbl = ch('irLbl');
  tl.tween(irLbl, 1, { at: voice.on(1, 'six'), dur: 0.5, ease: ease.enter });
  const dims = ch('dims'); // 0..6
  const dimWords = ['mode', 'domain', 'structure', 'difficulty', 'data interface', 'answer style'];
  dimWords.forEach((w, i) => tl.tween(dims, i + 1, { at: voice.on(1, w) - 0.1, dur: 0.4, ease: ease.enter }));

  // line 2: the crystal, then candidates bud off
  const glass = ch('glass');
  const tCrystal = voice.on(2, 'crystal');
  tl.tween(glass, 1, { at: tCrystal - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(dims, 0, { at: tCrystal - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(irLbl, 0, { at: tCrystal - 0.1, dur: 0.5, ease: ease.move });
  const crysLbl = ch('crysLbl');
  tl.tween(crysLbl, 1, { at: tCrystal, dur: 0.5, ease: ease.enter });
  const shrink = ch('shrink');
  tl.tween(shrink, 1, { at: voice.on(2, 'Controlled'), dur: 1.0, ease: ease.move });
  tl.tween(crysLbl, 0, { at: voice.on(2, 'candidate') - 0.4, dur: 0.35, ease: ease.move });
  const candLbl = ch('candLbl');
  tl.tween(candLbl, 1, { at: voice.on(2, 'candidate'), dur: 0.5, ease: ease.enter });

  // line 3: two messages each
  const unfold = ch('unfold');
  tl.tween(unfold, 1, { at: voice.on(3, 'renders'), dur: 0.8, ease: ease.move });
  tl.tween(candLbl, 0, { at: voice.on(3, 'renders') - 0.1, dur: 0.4, ease: ease.move });
  const userLbl = ch('userLbl');
  tl.tween(userLbl, 1, { at: voice.on(3, 'user'), dur: 0.5, ease: ease.enter });
  const asstLbl = ch('asstLbl');
  tl.tween(asstLbl, 1, { at: voice.on(3, 'assistant'), dur: 0.5, ease: ease.enter });
  const tE3 = voice.end(3);
  tl.tween(unfold, 0, { at: tE3 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(userLbl, 0, { at: tE3 + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(asstLbl, 0, { at: tE3 + 0.2, dur: 0.4, ease: ease.move });

  // line 4: the tower and gate 1
  const tower = ch('tower');
  tl.tween(tower, 1, { at: voice.at(4) - 0.1, dur: 0.8, ease: ease.enter });
  const toTower = ch('toTower');
  tl.tween(toTower, 1, { at: voice.at(4) - 0.1, dur: 0.9, ease: ease.move });
  const g1 = ch('g1');
  tl.tween(g1, 1, { at: voice.on(4, 'first gate') - 0.1, dur: 0.6, ease: ease.draw });
  const scan = ch('scan');
  tl.tween(scan, 1, { at: voice.on(4, 'intermediate'), dur: 1.0, ease: ease.linear });
  tl.tween(scan, 2, { at: voice.on(4, 'final'), dur: 1.0, ease: ease.linear });
  const redBin = ch('redBin');
  tl.tween(redBin, 1, { at: voice.on(4, 'red exit') - 0.4, dur: 0.5, ease: ease.enter });

  // line 5: gate 2, Jaccard
  const g2 = ch('g2');
  tl.tween(g2, 1, { at: voice.at(5) + 0.1, dur: 0.6, ease: ease.draw });
  const lens = ch('lens');
  tl.tween(lens, 1, { at: voice.on(5, 'token-set') - 0.1, dur: 0.6, ease: ease.enter });
  const venn = ch('venn');
  tl.tween(venn, 1, { at: voice.on(5, 'Jaccard'), dur: 1.0, ease: ease.linear });
  const score = ch('score');
  tl.tween(score, 1, { at: voice.on(5, 'near-duplicate') - 0.1, dur: 0.5, ease: ease.enter });
  const tE5 = voice.end(5);
  tl.tween(lens, 0, { at: voice.on(5, 'rejected'), dur: 0.4, ease: ease.move });
  tl.tween(venn, 0, { at: tE5 + 0.5, dur: 0.45, ease: ease.move });
  tl.tween(score, 0, { at: tE5 + 0.5, dur: 0.45, ease: ease.move });

  // line 6: three ledgers
  const bins = ch('bins');
  tl.tween(bins, 1, { at: voice.on(6, 'three') - 0.1, dur: 0.6, ease: ease.enter });
  const accLbl = ch('accLbl');
  tl.tween(accLbl, 1, { at: voice.on(6, 'accepted'), dur: 0.4, ease: ease.enter });
  const rejLbl = ch('rejLbl');
  tl.tween(rejLbl, 1, { at: voice.on(6, 'rejected'), dur: 0.4, ease: ease.enter });
  const surLbl = ch('surLbl');
  tl.tween(surLbl, 1, { at: voice.on(6, 'valid surplus'), dur: 0.4, ease: ease.enter });
  const target = ch('target');
  tl.tween(target, 1, { at: voice.on(6, 'requested'), dur: 0.5, ease: ease.enter });

  // line 7: back to the parent pool
  const shelf = ch('shelf');
  tl.tween(shelf, 1, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.enter });
  const climb = ch('climb');
  tl.tween(climb, 1, { at: voice.on(7, 'Accepted'), dur: 2.0, ease: ease.linear });
  const halfLbl = ch('halfLbl');
  tl.tween(halfLbl, 1, { at: voice.on(7, 'parent pool'), dur: 0.5, ease: ease.enter });
  const pick = ch('pick');
  tl.tween(pick, 1, { at: voice.on(7, 'next round'), dur: 0.8, ease: ease.move });
  tl.tween(pick, 0, { at: voice.on(7, 'farther') + 0.3, dur: 0.6, ease: ease.move });
  const seedsLbl = ch('seedsLbl');
  tl.tween(seedsLbl, 1, { at: voice.on(7, 'original'), dur: 0.5, ease: ease.enter });
  tl.tween(seedsLbl, 0, { at: voice.at(9), dur: 0.4, ease: ease.move });

  // line 8: progress, manifest
  const prog = ch('prog');
  tl.tween(prog, 1, { at: voice.on(8, 'Progress') - 0.1, dur: 0.5, ease: ease.enter });
  const man = ch('man');
  tl.tween(man, 1, { at: voice.on(8, 'manifest') - 0.1, dur: 0.5, ease: ease.enter });
  const manRows = ch('manRows');
  tl.tween(manRows, 1, { at: voice.on(8, 'accepted#2'), dur: 0.4, ease: ease.enter });
  tl.tween(manRows, 2, { at: voice.on(8, 'rejected'), dur: 0.4, ease: ease.enter });
  tl.tween(manRows, 3, { at: voice.on(8, 'surplus'), dur: 0.4, ease: ease.enter });
  tl.tween(man, 0, { at: voice.at(9) - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(prog, 0, { at: voice.at(9) - 0.1, dur: 0.4, ease: ease.move });

  // line 9: the flywheel and its brakes
  const wheel = ch('wheel');
  tl.tween(wheel, 1, { at: voice.on(9, 'flywheel') - 0.1, dur: 0.8, ease: ease.enter });
  const brake1 = ch('brake1');
  tl.tween(brake1, 1, { at: voice.on(9, 'quality'), dur: 0.5, ease: ease.pop });
  const brake2 = ch('brake2');
  tl.tween(brake2, 1, { at: voice.on(9, 'similarity'), dur: 0.5, ease: ease.pop });

  return {
    tl, life, deck, note, head, houses, stores, cheap, fold, irLbl, dims, glass, crysLbl, shrink, candLbl, unfold, userLbl,
    asstLbl, tower, toTower, g1, scan, redBin, g2, lens, venn, score, bins, accLbl, rejLbl, surLbl, target, shelf, climb,
    halfLbl, pick, seedsLbl, prog, man, manRows, wheel, brake1, brake2,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ pieces
function Grate({ y, u, glow, brake }: { y: number; u: number; glow: number; brake: number }) {
  if (u <= 0.002) return null;
  const x0 = WALL_L;
  const x1 = lerp(WALL_L, WALL_R, u);
  const bars: ReactNode[] = [];
  for (let x = WALL_L + 12; x < x1 - 4; x += 16) bars.push(<line key={x} x1={x} y1={y - 5} x2={x} y2={y + 5} stroke={C.gate} strokeWidth={2} opacity={0.8} />);
  return (
    <g>
      {glow > 0.01 && <rect x={x0} y={y - 10} width={x1 - x0} height={20} rx={6} fill={C.gate} opacity={0.25 * glow} />}
      <line x1={x0} y1={y - 6} x2={x1} y2={y - 6} stroke={C.gate} strokeWidth={3} />
      <line x1={x0} y1={y + 6} x2={x1} y2={y + 6} stroke={C.gate} strokeWidth={3} />
      {bars}
      {brake > 0.01 && (
        <g opacity={clamp01(brake * 2)}>
          <rect x={WALL_L - 22 + 8 * (1 - brake)} y={y - 18} width={16} height={36} rx={4} fill={C.amber} />
          <rect x={WALL_R + 6 - 8 * (1 - brake)} y={y - 18} width={16} height={36} rx={4} fill={C.amber} />
        </g>
      )}
    </g>
  );
}

function Bin({ name, u, color, fillCount }: { name: BinName; u: number; color: string; fillCount: number }) {
  if (u <= 0.002) return null;
  const b = BINS[name];
  void fillCount;
  return (
    <g opacity={u}>
      <path d={`M ${b.x0} ${BIN_TOP} L ${b.x0 + 6} ${BIN_BOT} Q ${b.x0 + 8} ${BIN_BOT + 6} ${b.x0 + 14} ${BIN_BOT + 6} L ${b.x1 - 14} ${BIN_BOT + 6} Q ${b.x1 - 8} ${BIN_BOT + 6} ${b.x1 - 6} ${BIN_BOT} L ${b.x1} ${BIN_TOP}`} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}

// ------------------------------------------------------------------ render
export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof typeof scene>(k: K) => s.get(scene[k] as never) as number;
  const t = g('life');
  const deck = g('deck');
  const fold = g('fold');
  const glass = g('glass');
  const shrink = g('shrink');
  const unfold = g('unfold');
  const tower = g('tower');
  const wheel = g('wheel');

  const out: ReactNode[] = [];

  // ---------------------------------------------------------------- the seed card and deck (line 0)
  if (deck > 0.01 && fold < 1) {
    const o = deck * (1 - seg(fold, 0.2, 0.7));
    const sc = lerp(1, 0.4, smooth(fold));
    const head = g('head');
    const houses = g('houses');
    const stores = g('stores');
    const cheap = g('cheap');
    const W = 560;
    const H = 290;
    const hx = BIG.x - 170;
    const sx = BIG.x + 180;
    const houseY = [BIG.y + 6, BIG.y + 90];
    const storeY = [BIG.y - 14, BIG.y + 48, BIG.y + 110];
    const x1 = hx + 75;
    const x2 = sx - 62;
    out.push(
      <g key="card" opacity={o} transform={`translate(${BIG.x} ${BIG.y}) scale(${sc}) translate(${-BIG.x} ${-BIG.y})`}>
        {[4, 3, 2, 1].map((k) => (
          <rect key={k} x={BIG.x - W / 2 + k * 10} y={BIG.y - H / 2 - k * 10} width={W} height={H} rx={18} fill="#0c1a2e" stroke={C.tape} strokeOpacity={0.35 - k * 0.05} strokeWidth={2} opacity={stag(deck, 4 - k, 4, 2)} />
        ))}
        <rect x={BIG.x - W / 2} y={BIG.y - H / 2} width={W} height={H} rx={18} fill="#0e2038" stroke={C.tape} strokeWidth={2.5} />
        <T x={BIG.x - W / 2 + 32} y={BIG.y - H / 2 + 40} size={28} weight={700} o={head}>sample seed: ship boxes</T>
        <T x={hx} y={BIG.y - 54} size={24} anchor="middle" color={C.muted} weight={600} o={houses}>warehouses</T>
        <T x={sx} y={BIG.y - 54} size={24} anchor="middle" color={C.muted} weight={600} o={stores}>stores</T>
        {ROUTES.map((r, i) => {
          const ya = houseY[r.from];
          const yb = storeY[r.to];
          const used = r.boxes > 0;
          return (
            <g key={`r${i}`} opacity={stores * (used ? 1 : 1 - 0.65 * cheap)}>
              <line x1={x1} y1={ya} x2={x2} y2={yb} stroke={used && cheap > 0.01 ? C.tapeHi : C.muted} strokeWidth={used ? 2 + (r.boxes / 12) * smooth(cheap) : 2} opacity={used ? 0.45 + 0.4 * cheap : 0.45} strokeLinecap="round" />
              {used && cheap > 0.4 && [0, 1].map((k) => {
                const u = (t * 0.32 + k * 0.5 + i * 0.17) % 1;
                return <rect key={k} x={lerp(x1, x2, u) - 6} y={lerp(ya, yb, u) - 6} width={12} height={12} rx={2} fill="#ffffff" stroke="#0e2038" strokeWidth={2} opacity={seg(cheap, 0.4, 0.9) * Math.sin(Math.PI * u)} />;
              })}
            </g>
          );
        })}
        {ROUTES.filter((r) => r.boxes > 0).map((r) => {
          const lx = lerp(x1, x2, r.at);
          const ly = lerp(houseY[r.from], storeY[r.to], r.at);
          return (
            <g key={`n${r.from}${r.to}`} opacity={seg(cheap, 0.4, 1)}>
              <rect x={lx - 20} y={ly - 14} width={40} height={28} rx={7} fill="#0e2038" />
              <T x={lx} y={ly} size={22} anchor="middle" weight={700} color={C.tapeHi}>{r.boxes}</T>
            </g>
          );
        })}
        {[120, 100].map((n, i) => (
          <g key={`h${n}`} opacity={stag(houses, i, 2, 1)}>
            <rect x={hx - 75} y={houseY[i] - 25} width={150} height={50} rx={9} fill={C.tapeDeep} stroke={C.tape} strokeWidth={2} />
            <T x={hx} y={houseY[i]} size={24} anchor="middle" weight={700}>{`up to ${n}`}</T>
          </g>
        ))}
        {[60, 80, 70].map((n, i) => (
          <g key={`s${n}`} opacity={stag(stores, i, 3, 1)}>
            <rect x={sx - 62} y={storeY[i] - 22} width={124} height={44} rx={9} fill={C.tapeDeep} stroke={C.tape} strokeWidth={2} />
            <T x={sx} y={storeY[i]} size={24} anchor="middle" weight={700}>{`needs ${n}`}</T>
          </g>
        ))}
        <T x={BIG.x} y={BIG.y + H / 2 + 36} size={26} anchor="middle" weight={600} o={cheap}>cheapest plan: 4 routes, cost 870</T>
      </g>,
    );
  }
  const note = g('note');
  out.push(
    <T key="note" x={640} y={70} size={28} anchor="middle" weight={600} color={C.muted} o={note}>
      public seed set: 200 chosen from 10,000
    </T>,
  );

  // ---------------------------------------------------------------- the crystal
  const toTower = g('toTower');
  const cx = lerp(lerp(BIG.x, MID.x, smooth(shrink)), TOP.x, toTower);
  const cy = lerp(lerp(BIG.y, MID.y, smooth(shrink)), TOP.y, toTower);
  const cr = lerp(lerp(BIG.r, MID.r, smooth(shrink)), TOP.r, toTower) * lerp(0.3, 1, smooth(fold));
  if (fold > 0.01) {
    const rot = 0.04 * Math.sin(t * 0.5);
    const pts = hexPoints(cx, cy, cr, [], rot);
    const facets: ReactNode[] = [];
    for (let i = 0; i < 6; i++) {
      const a = corner(cx, cy, cr, i);
      facets.push(<line key={i} x1={cx} y1={cy} x2={a.x} y2={a.y} stroke={C.tapeHi} strokeWidth={1.2} opacity={0.15 + 0.35 * glass} />);
    }
    // a slow glint
    const gl = ((t * 0.25) % 1) * 2 - 0.5;
    out.push(
      <g key="crystal" opacity={smooth(fold)}>
        <Glow x={cx} y={cy} r={cr * 1.9} color={C.tape} o={0.5 + 0.5 * glass} />
        <polygon points={pts} fill={`url(#${ID}-glass)`} stroke={C.tapeHi} strokeWidth={3} strokeLinejoin="round" />
        <polygon points={hexPoints(cx, cy - cr * 0.1, cr * 0.55, [], rot)} fill={C.tapeHi} opacity={0.08 + 0.12 * glass} />
        {facets}
        <clipPath id={`${ID}-cry`}>
          <polygon points={pts} />
        </clipPath>
        {glass > 0.01 && (
          <g clipPath={`url(#${ID}-cry)`}>
            <line x1={cx - cr + gl * cr * 2} y1={cy - cr} x2={cx - cr * 1.4 + gl * cr * 2} y2={cy + cr} stroke="#ffffff" strokeWidth={cr * 0.12} opacity={0.18 * glass} strokeLinecap="round" />
          </g>
        )}
      </g>,
    );
  }
  // the six values
  const dims = g('dims');
  if (dims > 0.01) {
    SIX.forEach((d, i) => {
      const o = clamp01(dims - i);
      if (o <= 0) return;
      const a = corner(BIG.x, BIG.y, BIG.r, i);
      out.push(
        <g key={`d${i}`} opacity={o}>
          <circle cx={a.x} cy={a.y} r={7} fill={C.amber} />
          <T x={a.x + d.dx} y={a.y + d.dy} size={28} anchor={d.anchor} weight={700}>
            <tspan fill={C.muted} fontWeight={500}>{`${d.name}: `}</tspan>
            {d.value}
          </T>
        </g>,
      );
    });
  }
  const irLbl = g('irLbl');
  out.push(
    <T key="ir" x={640} y={70} size={30} anchor="middle" weight={700} o={irLbl}>
      IR: six values of the sample seed
    </T>,
  );
  out.push(
    <T key="crys" x={640} y={70} size={32} anchor="middle" weight={700} color={C.tapeHi} o={g('crysLbl')}>
      the crystal: the six-value summary
    </T>,
  );

  // ---------------------------------------------------------------- the tower body
  if (tower > 0.01) {
    out.push(
      <g key="tower" opacity={tower}>
        <path d={`M ${WALL_L} ${TOWER_TOP} L ${WALL_L} ${FUNNEL} L ${BINS.green.x0 + 10} ${BIN_TOP - 4} M ${WALL_R} ${TOWER_TOP} L ${WALL_R} ${FUNNEL} L ${BINS.green.x1 - 10} ${BIN_TOP - 4}`} fill="none" stroke={C.gate} strokeWidth={3} opacity={0.7} />
        <rect x={WALL_L} y={TOWER_TOP} width={WALL_R - WALL_L} height={FUNNEL - TOWER_TOP} fill={`url(#${ID}-tower)`} />
        {/* red exit pipes */}
        <path d={`M ${WALL_L} ${G1 - 4} L 440 ${G1 - 4} L ${(BINS.red.x0 + BINS.red.x1) / 2} ${BIN_TOP - 6}`} fill="none" stroke={C.bad} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" opacity={0.35 * g('redBin')} />
        <path d={`M ${WALL_L} ${G2 - 6} L 352 ${G2 - 4}`} fill="none" stroke={C.bad} strokeWidth={10} strokeLinecap="round" opacity={0.35 * g('g2') * g('redBin')} />
      </g>,
    );
  }
  const g1 = g('g1');
  const g2 = g('g2');
  const brake1 = g('brake1');
  const brake2 = g('brake2');
  const scan = g('scan');
  out.push(<Grate key="g1" y={G1} u={g1} glow={brake1} brake={brake1} />);
  out.push(<Grate key="g2" y={G2} u={g2} glow={brake2} brake={brake2} />);
  if (scan > 0.01 && scan < 2) {
    const f = scan % 1;
    if (f > 0.001) {
      const x = lerp(WALL_L, WALL_R, f);
      out.push(<line key="scan" x1={x} y1={G1 - 40} x2={x} y2={G1 + 10} stroke={C.tapeHi} strokeWidth={3} opacity={0.8 * Math.sin(Math.PI * f)} />);
    }
  }
  out.push(
    <g key="gl">
      <T x={WALL_R + 34} y={G1 - 8} size={28} weight={700} o={g1}>gate 1: well-formed?</T>
      <T x={WALL_R + 34} y={G2 - 8} size={28} weight={700} o={g2}>gate 2: too similar?</T>
    </g>,
  );

  // bins
  const redBin = g('redBin');
  const bins = g('bins');
  out.push(<Bin key="br" name="red" u={redBin} color={C.bad} fillCount={0} />);
  out.push(<Bin key="bg" name="green" u={bins} color={C.good} fillCount={0} />);
  out.push(<Bin key="ba" name="amber" u={bins} color={C.amber} fillCount={0} />);
  out.push(
    <g key="binl">
      <T x={BINS.red.x0 - 14} y={480} size={26} anchor="end" weight={700} color={C.bad} o={Math.max(g('rejLbl'), redBin * (1 - bins))}>rejected</T>
      <T x={BINS.green.x1 + 16} y={462} size={26} weight={700} color={C.good} o={g('accLbl')}>accepted</T>
      <T x={(BINS.amber.x0 + BINS.amber.x1) / 2} y={BIN_TOP + 18} size={24} anchor="middle" weight={700} color={C.amber} o={g('surLbl')}>surplus</T>
    </g>,
  );
  const target = g('target');
  if (target > 0.01) {
    const y = BIN_BOT - 16 - 12 - 2;
    out.push(
      <g key="target" opacity={target}>
        <line x1={BINS.green.x0 + 4} y1={y} x2={BINS.green.x1 - 4} y2={y} stroke={C.text} strokeWidth={2} strokeDasharray="6 4" />
        <T x={BINS.green.x1 + 16} y={492} size={24} weight={600} color={C.muted}>target</T>
      </g>,
    );
  }

  // return pipe and shelf
  const shelf = g('shelf');
  if (shelf > 0.01) {
    const pipe = `M ${BINS.green.x1 - 4} ${PIPE_Y} L ${PIPE_X} ${PIPE_Y} L ${PIPE_X} ${SHELF.y} L ${SHELF.x1 + 6} ${SHELF.y}`;
    out.push(
      <g key="pipe" opacity={shelf}>
        <path d={pipe} fill="none" stroke={C.good} strokeWidth={12} strokeLinejoin="round" opacity={0.18} />
        <path d={pipe} fill="none" stroke={C.good} strokeWidth={2.5} strokeDasharray="10 10" strokeDashoffset={-t * 30} opacity={0.7} />
        <line x1={SHELF.x0} y1={SHELF.y} x2={SHELF.x1} y2={SHELF.y} stroke={C.text} strokeWidth={4} strokeLinecap="round" />
        {Array.from({ length: 6 }, (_, k) => (
          <Hex key={k} x={SHELF.x0 + 16 + k * 28} y={SHELF.y - 15} r={HR} color={C.tape} fillO={0.45} sw={2} />
        ))}
        <T x={SHELF.x0} y={SHELF.y - 56} size={28} weight={700}>parent pool</T>
      </g>,
    );
    const climb = g('climb');
    for (let k = 0; k < 5; k++) {
      const u = stag(climb, k, 5, 2);
      if (u <= 0) continue;
      // along the pipe: bin -> right -> up -> left onto the shelf
      const L1 = PIPE_X - (BINS.green.x1 - 4);
      const L2 = PIPE_Y - SHELF.y;
      const L3 = PIPE_X - (SHELF.x0 + 16 + (6 + k) * 28);
      const d = smooth(u) * (L1 + L2 + L3);
      let x: number;
      let y: number;
      if (d < L1) {
        x = BINS.green.x1 - 4 + d;
        y = PIPE_Y;
      } else if (d < L1 + L2) {
        x = PIPE_X;
        y = PIPE_Y - (d - L1);
      } else {
        x = PIPE_X - (d - L1 - L2);
        y = SHELF.y;
      }
      const onShelf = u >= 1;
      out.push(<Hex key={`cl${k}`} x={x} y={onShelf ? SHELF.y - 15 : y} r={HR} color={C.good} fillO={0.5} sw={2} />);
    }
    const halfLbl = g('halfLbl');
    out.push(
      <T key="half" x={SHELF.x0} y={SHELF.y + 26} size={24} weight={600} color={C.muted} o={halfLbl}>
        default: half the parents synthetic
      </T>,
    );
    const seedsLbl = g('seedsLbl');
    if (seedsLbl > 0.01) {
      out.push(
        <g key="seeds" opacity={seedsLbl}>
          <rect x={SHELF.x0 - 2} y={SHELF.y - 32} width={6 * 28 + 4} height={34} rx={8} fill="none" stroke={C.tapeHi} strokeWidth={2.5} />
          <T x={SHELF.x0} y={SHELF.y + 60} size={24} weight={700} color={C.tapeHi}>original seeds stay</T>
        </g>,
      );
    }
    // the next parent travels to the crystal
    const pick = g('pick');
    if (pick > 0.01) {
      const px = lerp(SHELF.x0 + 16 + 8 * 28, TOP.x + TOP.r + 10, smooth(pick));
      const py = lerp(SHELF.y - 15, TOP.y, smooth(pick));
      out.push(<Hex key="pick" x={px} y={py} r={HR + 2} color={C.good} fillO={0.7} sw={2.5} o={1} />);
    }
  }

  // ---------------------------------------------------------------- candidates and items
  const candLbl = g('candLbl');
  const lens = g('lens');
  for (let n = 0; n < ITEMS.length; n++) {
    const it = ITEMS[n];
    if (t < it.spawn) continue;
    const p = placeItem(it, t);
    const born = clamp01((t - it.spawn) / 0.3);
    let col: string = C.orange;
    if (it.red !== undefined && t >= it.red) col = C.bad;
    if (it.green !== undefined && t >= it.green) col = C.good;
    if (it.amber !== undefined && t >= it.amber) col = C.amber;
    const inBin = t >= it.land && it.land > 0;
    const r = inBin ? HR + 1 : n < 5 ? lerp(32, 20, toTower) : 18;
    // line 3: round 1 shows its two messages
    if (n < 5 && unfold > 0.01) {
      const u = smooth(unfold);
      const cw = lerp(r * 2, 100, u);
      const chh = lerp(r, 38, u);
      out.push(
        <g key={`m${n}`}>
          <rect x={p.x - cw / 2} y={p.y - chh - 2} width={cw} height={chh} rx={5} fill="#e2e8f0" fillOpacity={0.9 * u} />
          <rect x={p.x - cw / 2} y={p.y + 2} width={cw} height={chh} rx={5} fill={C.orange} fillOpacity={0.95 * u} />
          {u > 0.5 &&
            [0, 1].map((q) => (
              <g key={q} opacity={u}>
                <line x1={p.x - cw / 2 + 10} y1={p.y - chh + 9 + q * 13} x2={p.x + cw / 2 - 12 - q * 18} y2={p.y - chh + 9 + q * 13} stroke="#334155" strokeWidth={4} strokeLinecap="round" />
                <line x1={p.x - cw / 2 + 10} y1={p.y + 13 + q * 13} x2={p.x + cw / 2 - 22 + q * 8} y2={p.y + 13 + q * 13} stroke="#2a1708" strokeWidth={4} strokeLinecap="round" />
              </g>
            ))}
        </g>,
      );
      if (u > 0.98) continue;
      out.push(<Hex key={`i${n}`} x={p.x} y={p.y} r={r} color={col} push={it.push} o={born * (1 - u)} />);
      continue;
    }
    out.push(<Hex key={`i${n}`} x={p.x} y={p.y} r={r} color={col} push={it.push} o={born} fillO={0.35} />);
  }
  out.push(
    <T key="cand" x={CAND_XB[4] + 56} y={ROW_B} size={28} weight={700} color={C.orange} o={candLbl}>
      5 candidates (an example)
    </T>,
  );
  out.push(
    <g key="msgl">
      <T x={CAND_XB[4] + 70} y={ROW_B - 21} size={26} weight={700} o={g('userLbl')}>user: the problem</T>
      <T x={CAND_XB[4] + 70} y={ROW_B + 21} size={26} weight={700} color={C.orange} o={g('asstLbl')}>assistant: model + code</T>
    </g>,
  );
  // gate-1 ticks on survivors
  // lens on candidate 2 (line 5)
  if (lens > 0.01) {
    const p = placeItem(ITEMS[2], t);
    out.push(
      <g key="lens" opacity={lens}>
        <circle cx={p.x} cy={p.y} r={34} fill="none" stroke={C.tapeHi} strokeWidth={3} />
        <line x1={p.x + 24} y1={p.y - 24} x2={WALL_R + 120} y2={190} stroke={C.tapeHi} strokeWidth={2} opacity={0.6} />
      </g>,
    );
  }
  // Venn of the two problems' words (made-up pair)
  const venn = g('venn');
  if (venn > 0.01) {
    const vx = 1010;
    const vy = 160;
    const sep = 22;
    const dots: ReactNode[] = [];
    const rand = (k: number) => {
      const v = Math.sin(k * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    for (let k = 0; k < 11; k++) {
      const shared = k < 10;
      const a = rand(k) * Math.PI * 2;
      const rr = Math.sqrt(rand(k + 50)) * 34;
      const x = shared ? vx + Math.cos(a) * rr * 0.7 : vx - sep - 52;
      const y = shared ? vy + Math.sin(a) * rr : vy + 10;
      dots.push(<circle key={k} cx={x} cy={y} r={6} fill={shared ? C.amber : C.text} opacity={stag(venn, k, 11, 3)} />);
    }
    out.push(
      <g key="venn" opacity={clamp01(venn * 3)}>
        <circle cx={vx - sep} cy={vy} r={70} fill={C.orange} fillOpacity={0.12} stroke={C.orange} strokeWidth={2.5} />
        <circle cx={vx + sep} cy={vy} r={70} fill={C.tape} fillOpacity={0.12} stroke={C.tape} strokeWidth={2.5} />
        {dots}
        <T x={vx - sep - 84} y={vy - 60} size={24} anchor="end" weight={700} color={C.orange}>new</T>
        <T x={vx + sep + 84} y={vy - 60} size={24} weight={700} color={C.tape}>earlier</T>
        <T x={vx} y={vy + 92} size={24} anchor="middle" weight={600} color={C.muted}>shared words ÷ all words</T>
      </g>,
    );
  }
  const score = g('score');
  out.push(
    <T key="score" x={1010} y={286} size={30} anchor="middle" weight={800} color={C.bad} o={score}>
      10 / 11 = 0.91 &gt; 0.9
    </T>,
  );
  // perfect schema, still rejected
  if (score > 0.01) {
    const p = placeItem(ITEMS[2], t);
    if (t < ITEMS[2].land) out.push(<Stamp key="perf" x={p.x + 30} y={p.y - 30} r={13} pass u={score} />);
  }

  // ---------------------------------------------------------------- progress and manifest (line 8)
  const prog = g('prog');
  if (prog > 0.01) {
    const b = BINS.green;
    out.push(<rect key="progglow" x={b.x0 - 8} y={BIN_TOP - 8} width={b.x1 - b.x0 + 16} height={BIN_BOT - BIN_TOP + 20} rx={12} fill="none" stroke={C.good} strokeWidth={3} opacity={prog * (0.5 + 0.3 * Math.sin(t * 4))} />);
  }
  out.push(
    <T key="prog" x={60} y={110} size={28} weight={700} o={prog} color={C.good}>
      progress = accepted ÷ target
    </T>,
  );
  const man = g('man');
  if (man > 0.01) {
    const manRows = g('manRows');
    const count = (bin: BinName) => ITEMS.filter((it) => it.bin === bin && t >= it.land).length;
    const rowsDef: [BinName, string, string][] = [
      ['green', 'sft', C.good],
      ['red', 'rejected', C.bad],
      ['amber', 'surplus_sft', C.amber],
    ];
    out.push(
      <g key="man" opacity={man}>
        <rect x={60} y={150} width={370} height={190} rx={16} fill="#0b1220" fillOpacity={0.92} stroke={C.text} strokeWidth={2} />
        <T x={84} y={184} size={28} weight={800} mono>manifest.json</T>
        {rowsDef.map(([bin, name, col], i) => {
          const o = clamp01(manRows - i);
          const y = 232 + i * 40;
          return (
            <g key={bin} opacity={o}>
              <T x={84} y={y} size={22} weight={700} color={col} mono>{`${name}.jsonl`}</T>
              {Array.from({ length: count(bin) }, (_, k) => (
                <Hex key={k} x={300 + k * 26} y={y} r={10} color={col} fillO={0.5} sw={2} />
              ))}
            </g>
          );
        })}
      </g>,
    );
    void BIN_COUNT;
  }

  // ---------------------------------------------------------------- the flywheel (line 9)
  if (wheel > 0.01) {
    const loop = `M ${SHELF.x0} ${SHELF.y - 15} L ${TOP.x + TOP.r + 8} ${TOP.y} M ${TOP.x} ${TOP.y + TOP.r + 6} L ${TOP.x} ${BIN_TOP - 10}`;
    out.push(
      <g key="wheel" opacity={wheel}>
        <path d={loop} fill="none" stroke={C.good} strokeWidth={3} strokeDasharray="12 10" strokeDashoffset={-t * 40} opacity={0.75} />
        <T x={80} y={96} size={40} weight={800} color={C.good}>a flywheel</T>
        <T x={80} y={146} size={40} weight={800} color={C.amber}>with brakes</T>
      </g>,
    );
  }

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-glass`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#dbeafe" stopOpacity={0.55} />
          <stop offset="0.45" stopColor="#60a5fa" stopOpacity={0.35} />
          <stop offset="1" stopColor="#1e3a5f" stopOpacity={0.6} />
        </radialGradient>
        <linearGradient id={`${ID}-tower`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#94a3b8" stopOpacity={0.1} />
          <stop offset="0.5" stopColor="#94a3b8" stopOpacity={0.02} />
          <stop offset="1" stopColor="#94a3b8" stopOpacity={0.1} />
        </linearGradient>
        <radialGradient id={`${ID}-bg`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#60a5fa" stopOpacity={0.1} />
          <stop offset="1" stopColor="#60a5fa" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-bg)`} />
      {out}
    </g>
  );
}

export const vizScene = () => scene;

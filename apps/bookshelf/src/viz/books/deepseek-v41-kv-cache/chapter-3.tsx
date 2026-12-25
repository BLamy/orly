// A Token to Remember, chapter 3: one row of positions (a made-up toy, 120 to 151) is searched by layer 20, re-asked
// by layer 24, reused by layer 25, grouped into blocks of eight, pinned and pooled; later layers pick inside the pool.
import type { ReactNode } from 'react';
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER_LIT,
  Bracket,
  CastDefs,
  Glow,
  INDIGO,
  INDIGO_LIT,
  INK,
  Label,
  PINK,
  PINK_LIT,
  Query,
  RIGHT,
  Ring,
  SOFT,
  StageLight,
  TOKEN_LIT,
  TROUBLE,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  vis,
  wave,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'deepseek-v41-kv-cache-3';

// ── the toy (made-up scores, from the plan) ──
const P0 = 120;
const CELLS = 32; // positions 120 … 151
const VISIBLE = 27; // the query is at 146, so 120 … 146 can be seen
const OUR = 143;
const QPOS = 146;
const L20: Record<number, number> = { 143: 9.7, 127: 9.5, 142: 9.3, 126: 9.1, 139: 8.9 };
const score20 = (p: number) => L20[p] ?? 0.01 * (p - P0);
const PICKS20 = [126, 127, 142, 143];
const PICKS24 = [121, 139, 143, 145];
const PICKS28 = [124, 137, 141, 144];
const PICKS32 = [123, 138, 143, 146];
const BLOCKS = [0, 1, 2, 3].map((b) => {
  let m = -1;
  for (let c = b * 8; c < Math.min(b * 8 + 8, VISIBLE); c++) m = Math.max(m, score20(P0 + c));
  return m;
}); // 9.5, 0.15, 9.7, 0.26
const KEPT = [0, 2, 3]; // toy budget of 3 blocks; block 3 is pinned
const MASKED = 130;
const INDEXERS = [2, 8, 14, 20, 24, 28, 32, 36]; // index_source_layers
const fmt = (v: number) => (v >= 1 ? v.toFixed(1) : v.toFixed(2));

// ── layout ──
const X0 = 180;
const PITCH = 31;
const CW = 27;
const GAP = 16;
const ROWY = 424;
const BASE = 416;
const U = 16; // px per score point
const cx0 = (c: number) => X0 + c * PITCH + (c >> 3) * GAP;
const ccx = (c: number) => cx0(c) + CW / 2;
const blockX0 = (b: number) => cx0(b * 8);
const blockX1 = (b: number) => cx0(b * 8 + 7) + CW;
const QX = ccx(QPOS - P0);
const QY = 172;
const RX = (i: number) => 300 + i * 20; // the 40-layer ruler

// ── the published pool: 2,048 blocks of 8 = 16,384 positions, as a 128 × 128 field ──
const GRID = 128;
const GP = 2.8;
const GX = 130;
const GY = 132;
const gx = (col: number) => GX + col * GP + (col >> 3) * 2.4;
const POOL_PICKS: number[] = (() => {
  const rand = mulberry32(31);
  const set = new Set<number>();
  while (set.size < 512) set.add(Math.floor(rand() * GRID * GRID));
  return [...set];
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the row, the query, a scan of every position
  const row = tl.channel('row', 0);
  tl.tween(row, 1, { at: 0, dur: 1.4, ease: ease.move });
  const toyLbl = vis(tl, 'toyLbl', voice.on(0, 'smaller'), voice.at(1) - 0.2, 0.5, 0.4);
  const q = tl.channel('q', 0);
  tl.tween(q, 1, { at: 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(q, 0.0, { at: voice.at(4) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(q, 1, { at: voice.on(8, 'first') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(q, 0, { at: voice.end(8) + 0.2, dur: 0.5, ease: ease.move });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(0, 'costly'), dur: 2.4, ease: ease.linear });
  const scanOut = tl.channel('scanOut', 1);
  tl.tween(scanOut, 0, { at: voice.at(1) - 0.2, dur: 0.4, ease: ease.move });
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: voice.on(0, 'useful'), dur: 0.4, ease: ease.enter });
  tl.tween(ask, 0, { at: voice.on(1, 'runs'), dur: 0.3, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(2, 'asks'), dur: 0.4, ease: ease.enter });
  tl.tween(ask, 0, { at: voice.on(2, 'fresh'), dur: 0.3, ease: ease.move });

  // ruler cells and the label of the mode being shown
  const r20 = tl.channel('r20', 0);
  tl.tween(r20, 1, { at: voice.on(1, 'full'), dur: 0.5, ease: ease.pop });
  tl.tween(r20, 0.25, { at: voice.on(2, 'reindexing'), dur: 0.4, ease: ease.move });
  tl.tween(r20, 1, { at: voice.on(4, 'first'), dur: 0.5, ease: ease.pop });
  tl.tween(r20, 0.25, { at: voice.at(6) - 0.3, dur: 0.4, ease: ease.move });
  const r24 = tl.channel('r24', 0);
  tl.tween(r24, 1, { at: voice.on(2, 'reindexing'), dur: 0.5, ease: ease.pop });
  tl.tween(r24, 0.25, { at: voice.on(3, 'reuse'), dur: 0.4, ease: ease.move });
  tl.tween(r24, 1, { at: voice.on(7, 'reindexing'), dur: 0.5, ease: ease.pop });
  tl.tween(r24, 0.25, { at: voice.end(7) + 0.3, dur: 0.4, ease: ease.move });
  const r25 = tl.channel('r25', 0);
  tl.tween(r25, 1, { at: voice.on(3, 'reuse'), dur: 0.5, ease: ease.pop });
  tl.tween(r25, 0.25, { at: voice.at(4) - 0.3, dur: 0.4, ease: ease.move });
  const r2832 = tl.channel('r2832', 0);
  tl.tween(r2832, 1, { at: voice.on(7, 'layers'), dur: 0.6, ease: ease.pop });
  tl.tween(r2832, 0.25, { at: voice.end(7) + 0.3, dur: 0.4, ease: ease.move });
  const ruler = vis(tl, 'ruler', voice.on(1, 'full'), voice.at(6) - 0.3, 0.6, 0.4);
  tl.tween(ruler, 1, { at: voice.at(7) - 0.3, dur: 0.5, ease: ease.enter });
  const m20 = vis(tl, 'm20', voice.on(1, 'full'), voice.on(2, 'reindexing') - 0.1, 0.5, 0.3);
  const m24 = vis(tl, 'm24', voice.on(2, 'reindexing'), voice.on(3, 'reuse') - 0.1, 0.5, 0.3);
  const m25 = vis(tl, 'm25', voice.on(3, 'reuse'), voice.at(4) - 0.2, 0.5, 0.3);
  const m20b = vis(tl, 'm20b', voice.on(4, 'first'), voice.at(6) - 0.3, 0.5, 0.4);

  // line 1: layer 20 writes the row, scores it, picks four
  const write = tl.channel('write', 0);
  tl.tween(write, 1, { at: voice.on(1, 'creates'), dur: 1.0, ease: ease.linear });
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, { at: voice.on(1, 'runs'), dur: 1.0, ease: ease.move });
  tl.tween(bars, 0, { at: voice.on(2, 'keeps'), dur: 0.7, ease: ease.move });
  tl.tween(bars, 1, { at: voice.on(4, 'first'), dur: 0.9, ease: ease.move });
  tl.tween(bars, 0, { at: voice.at(6) - 0.3, dur: 0.5, ease: ease.move });
  const p20 = tl.channel('p20', 0);
  tl.tween(p20, 1, { at: voice.on(1, 'choose'), dur: 0.6, ease: ease.pop });
  tl.tween(p20, 0, { at: voice.on(2, 'keeps'), dur: 0.5, ease: ease.move });
  const pickLbl = vis(tl, 'pickLbl', voice.on(1, 'choose'), voice.on(2, 'keeps') - 0.1, 0.5, 0.3);

  // line 2: layer 24 keeps the row, asks again, picks four others
  const keepGlow = tl.channel('keepGlow', 0);
  tl.tween(keepGlow, 1, { at: voice.on(2, 'keeps'), dur: 1.2, ease: ease.linear });
  const p24 = tl.channel('p24', 0);
  tl.tween(p24, 1, { at: voice.on(2, 'fresh'), dur: 0.6, ease: ease.pop });
  tl.tween(p24, 0, { at: voice.at(4) - 0.4, dur: 0.5, ease: ease.move });
  const newLbl = vis(tl, 'newLbl', voice.on(2, 'fresh'), voice.at(4) - 0.4, 0.5, 0.4);
  const ringFlash = tl.channel('ringFlash', 0);
  tl.tween(ringFlash, 1, { at: voice.on(2, 'asks'), dur: 1.0, ease: ease.linear });

  // line 3: layer 25 reuses the selection; its own query and window
  const reusePulse = tl.channel('reusePulse', 0);
  tl.tween(reusePulse, 1, { at: voice.on(3, 'latest'), dur: 1.0, ease: ease.linear });
  const own = vis(tl, 'own', voice.on(3, 'attention'), voice.at(4) - 0.3, 0.6, 0.4);

  // line 4: blocks of eight; each block's best score
  const brackets = tl.channel('brackets', 0);
  tl.tween(brackets, 1, { at: voice.on(4, 'blocks'), dur: 0.9, ease: ease.linear });
  const eightLbl = vis(tl, 'eightLbl', voice.on(4, 'eight'), voice.at(5) - 0.2, 0.5, 0.4);
  const blk = tl.channel('blk', 0);
  tl.tween(blk, 1, { at: voice.on(4, 'highest'), dur: 1.0, ease: ease.move });
  const bestLbl = vis(tl, 'bestLbl', voice.on(4, 'highest'), voice.at(6) - 0.3, 0.5, 0.4);
  const madeLbl = vis(tl, 'madeLbl', voice.on(4, 'highest'), voice.at(6) - 0.3, 0.5, 0.4);

  // line 5: the newest block is pinned; block 128–135 loses out
  const pin = tl.channel('pin', 0);
  tl.tween(pin, 1, { at: voice.on(5, 'keeps'), dur: 1.0, ease: ease.move });
  const newestLbl = vis(tl, 'newestLbl', voice.on(5, 'newest'), voice.at(6) - 0.3, 0.5, 0.4);
  const realLbl = vis(tl, 'realLbl', voice.on(5, 'newest') + 0.3, voice.at(6) - 0.3, 0.5, 0.4);
  const older = tl.channel('older', 0);
  tl.tween(older, 1, { at: voice.on(5, 'older'), dur: 0.6, ease: ease.move });
  const lose = tl.channel('lose', 0);
  tl.tween(lose, 1, { at: voice.on(5, 'score'), dur: 0.8, ease: ease.move });

  // line 6: zoom out to the published pool
  const toyOut = tl.channel('toyOut', 1);
  tl.tween(toyOut, 0, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(toyOut, 1, { at: voice.at(7) - 0.35, dur: 0.6, ease: ease.move });
  const field = tl.channel('field', 0);
  tl.tween(field, 1, { at: voice.on(6, 'published'), dur: 2.2, ease: ease.linear });
  const fieldOut = tl.channel('fieldOut', 1);
  tl.tween(fieldOut, 0, { at: voice.at(7) - 0.95, dur: 0.5, ease: ease.move });
  const n16 = vis(tl, 'n16', voice.on(6, 'sixteen'), voice.at(7) - 0.95, 0.5, 0.4);
  const mult = vis(tl, 'mult', voice.on(6, 'sixteen') + 0.4, voice.at(7) - 0.95, 0.5, 0.4);
  const sel = tl.channel('sel', 0);
  tl.tween(sel, 1, { at: voice.on(6, 'five'), dur: 0.9, ease: ease.linear });
  const n512 = vis(tl, 'n512', voice.on(6, 'five'), voice.at(7) - 0.95, 0.5, 0.4);

  // line 7: the pool is fixed; layers 24, 28, 32 pick their own; 130 is masked
  const pool = vis(tl, 'pool', voice.on(7, 'pool'), voice.end(8) + 0.4, 0.6, 0.5);
  const poolLbl = vis(tl, 'poolLbl', voice.on(7, 'pool'), voice.end(7) + 0.3, 0.5, 0.4);
  const scan2 = tl.channel('scan2', 0);
  tl.tween(scan2, 1, { at: voice.on(8, 'scans'), dur: 1.4, ease: ease.linear });
  const mask = tl.channel('mask', 0);
  tl.tween(mask, 1, { at: voice.on(7, 'this'), dur: 0.8, ease: ease.move });
  const maskLbl = vis(tl, 'maskLbl', voice.on(7, 'this'), voice.end(7) + 0.3, 0.5, 0.4);
  const rows3 = tl.channel('rows3', 0);
  tl.tween(rows3, 1, { at: voice.on(7, 'reindexing'), dur: 2.4, ease: ease.linear });
  const rows3Out = tl.channel('rows3Out', 1);
  tl.tween(rows3Out, 0, { at: voice.end(7) + 0.3, dur: 0.5, ease: ease.move });
  const eachLbl = vis(tl, 'eachLbl', voice.on(7, 'different'), voice.end(7) + 0.3, 0.5, 0.4);

  // line 8: later searches are bounded; the first still scans; the reference scores all, then masks
  const gB = tl.channel('gB', 0);
  tl.tween(gB, 1, { at: voice.on(8, 'bounds'), dur: 1.2, ease: ease.move });
  const gA = tl.channel('gA', 0);
  tl.tween(gA, 1, { at: voice.on(8, 'first'), dur: 1.6, ease: ease.move });
  tl.tween(gA, 1.25, { at: voice.on(8, 'first') + 1.6, dur: voice.end(8) - voice.on(8, 'first') - 1.4, ease: ease.linear });
  const gaugeOut = tl.channel('gaugeOut', 1);
  tl.tween(gaugeOut, 0, { at: voice.end(8) + 0.3, dur: 0.5, ease: ease.move });
  const scoreAll = tl.channel('scoreAll', 0);
  tl.tween(scoreAll, 1, { at: voice.on(8, 'scores'), dur: 0.9, ease: ease.linear });
  const maskAll = tl.channel('maskAll', 0);
  tl.tween(maskAll, 1, { at: voice.on(8, 'masking'), dur: 0.5, ease: ease.move });
  const refLbl = vis(tl, 'refLbl', voice.on(8, 'reference'), voice.end(8) + 0.3, 0.5, 0.4);
  const rAll = tl.channel('rAll', 0);
  tl.tween(rAll, 1, { at: voice.on(8, 'every'), dur: 0.6, ease: ease.pop });
  tl.tween(rAll, 0, { at: voice.end(8) + 0.3, dur: 0.4, ease: ease.move });

  // line 9: our token in the pool, the picks, and a window that empties
  const final = vis(tl, 'final', voice.on(9, 'token'), undefined, 0.6);
  const reusable = tl.channel('reusable', 0);
  tl.tween(reusable, 1, { at: voice.on(9, 'reusable'), dur: 0.6, ease: ease.pop });
  const winRing = vis(tl, 'winRing', voice.on(9, 'What'), undefined, 0.6);
  const drain = tl.channel('drain', 0);
  tl.tween(drain, 1, { at: voice.on(9, 'lost'), dur: 1.1, ease: ease.linear });
  const missLbl = vis(tl, 'missLbl', voice.on(9, 'local'), undefined, 0.4);

  return {
    tl, life, row, toyLbl, q, scan, scanOut, ask, r20, r24, r25, r2832, ruler, m20, m24, m25, m20b, write, bars, p20,
    pickLbl, keepGlow, p24, newLbl, ringFlash, reusePulse, own, brackets, eightLbl, blk, bestLbl, madeLbl, pin, newestLbl,
    realLbl, older, lose, toyOut, field, fieldOut, n16, mult, sel, n512, pool, mask, maskLbl, rows3, rows3Out, eachLbl,
    poolLbl, scan2, gB, gA, gaugeOut, scoreAll, maskAll, refLbl, rAll, final, reusable, winRing, drain, missLbl,
  };
}
const scene = buildScene();

const inKept = (c: number) => KEPT.includes(c >> 3);
/** a flash that runs along the row and is over for every cell when p reaches 1 */
const flash = (p: number, c: number) => bump(clamp01((p * 1.4 - c / CELLS) / 0.4));

function drawField(ctx: CanvasRenderingContext2D, s: SceneState) {
  const f = s.get(scene.field);
  const out = s.get(scene.fieldOut);
  const sel = s.get(scene.sel);
  if (f <= 0.001 || out <= 0.001) return;
  ctx.globalAlpha = out;
  const rowsShown = f * GRID;
  for (let r = 0; r < GRID; r++) {
    const a = clamp01(rowsShown - r);
    if (a <= 0) break;
    ctx.fillStyle = `rgba(91,110,225,${0.55 * a})`;
    for (let c = 0; c < GRID; c++) ctx.fillRect(gx(c), GY + r * GP, GP - 0.5, GP - 0.7);
  }
  if (sel > 0.001) {
    const n = Math.floor(sel * POOL_PICKS.length);
    ctx.fillStyle = '#ff8fcf';
    for (let k = 0; k < n; k++) {
      const idx = POOL_PICKS[k];
      const r = Math.floor(idx / GRID);
      const c = idx % GRID;
      ctx.fillRect(gx(c) - 0.9, GY + r * GP - 0.9, GP + 1.2, GP + 1.2);
    }
  }
  ctx.globalAlpha = 1;
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g(S.life);
  const out: ReactNode[] = [];
  const bob = Math.sin(life * 1.6) * 2.5;

  const row = g(S.row);
  const toyOut = g(S.toyOut);
  const write = g(S.write);
  const keepGlow = g(S.keepGlow);
  const scan = g(S.scan);
  const scanOut = g(S.scanOut);
  const bars = g(S.bars);
  const blk = smooth(g(S.blk));
  const pin = g(S.pin);
  const older = g(S.older);
  const lose = g(S.lose);
  const pool = g(S.pool);
  const mask = g(S.mask);
  const scoreAll = g(S.scoreAll);
  const maskAll = g(S.maskAll);
  const final = g(S.final);
  const reusable = g(S.reusable);

  // which cells are lifted as picks, and how far
  const liftOf = (p: number) => {
    let l = 0;
    if (PICKS20.includes(p)) l = Math.max(l, g(S.p20));
    if (PICKS24.includes(p)) l = Math.max(l, g(S.p24), final * smooth(reusable));
    return l;
  };
  const reusePulse = g(S.reusePulse);

  // the scan beam position (146 → 120)
  const scan2 = g(S.scan2);
  const scanning2 = scan2 > 0.001 && scan2 < 1;
  const scanC = scanning2 ? (VISIBLE - 1) - scan2 * (VISIBLE - 1) : (VISIBLE - 1) - scan * (VISIBLE - 1);
  const scanLive = scanning2 ? 1 : scanOut;

  if (toyOut > 0.01 && row > 0.01) {
    const toy: ReactNode[] = [];
    // ── score bars (layer 20), merging into block bars ──
    if (bars > 0.01) {
      for (let c = 0; c < VISIBLE; c++) {
        const p = P0 + c;
        const b = c >> 3;
        const sc = score20(p);
        const a = smooth(wave(bars, c, VISIBLE, 0.4));
        if (a <= 0.01) continue;
        const lift = liftOf(p) * 16;
        const isPick = PICKS20.includes(p) && g(S.p20) > 0.01;
        // per position → per block
        const bx = lerp(cx0(c) + 3, blockX0(b), blk);
        const bw = lerp(CW - 6, (b === 3 ? cx0(26) + CW : blockX1(b)) - blockX0(b), blk);
        let h = lerp(sc, BLOCKS[b], blk) * U * a;
        let col = isPick ? PINK : INDIGO_LIT;
        let op = blk > 0 ? lerp(1, sc === BLOCKS[b] ? 1 : 0, blk) : 1;
        if (b === 3 && pin > 0) {
          h = lerp(h, 230, smooth(pin));
          col = mix(INDIGO_LIT, PINK_LIT, pin);
          if (blk > 0.99) {
            const full = blockX1(3) - blockX0(3);
            const w0 = cx0(26) + CW - blockX0(3);
            if (sc === BLOCKS[3]) toy.push(<rect key="pinw" x={blockX0(3)} y={BASE - h} width={lerp(w0, full, smooth(pin))} height={h} rx={3} fill={col} />);
            continue;
          }
          col = mix(INDIGO_LIT, PINK_LIT, pin);
        }
        if (b === 1) {
          op *= 1 - 0.85 * lose;
          col = mix(col, TROUBLE, lose * 0.8);
        }
        if ((b === 0 || b === 2) && older > 0) col = mix(col, '#c9d0ff', older * 0.5);
        if (op > 0.01) toy.push(<rect key={`b${c}`} x={bx} y={BASE - h - lift} width={bw} height={Math.max(1.5, h)} rx={3} fill={col} opacity={op} />);
      }
      // block values
      if (blk > 0.01) {
        BLOCKS.forEach((v, b) => {
          const x = (blockX0(b) + (b === 3 ? cx0(26) + CW : blockX1(b))) / 2;
          const pinned = b === 3 ? smooth(pin) : 0;
          const op = blk * (b === 1 ? 1 - 0.7 * lose : 1) * (1 - pinned);
          toy.push(<Label key={`v${b}`} x={x} y={BASE - v * U - 22} text={fmt(v)} size={28} weight={700} opacity={op} />);
        });
        if (pin > 0.01) {
          const x = (blockX0(3) + blockX1(3)) / 2;
          toy.push(
            <Label key="inf" x={x} y={BASE - 230 - 26} text="+∞" size={40} weight={700} color={PINK_LIT} opacity={smooth(pin)} />,
            <Label key="real" x={x} y={BASE - 30} text="without the pin: 0.26" size={22} color="#3a0d2a" weight={700} opacity={g(S.realLbl)} />,
          );
        }
      }
    }
    // ── the cells ──
    for (let c = 0; c < CELLS; c++) {
      const p = P0 + c;
      const appear = smooth(wave(row, c, CELLS, 0.3));
      if (appear <= 0.01) continue;
      const x = cx0(c);
      const future = c >= VISIBLE;
      const lift = liftOf(p);
      const y = ROWY - lift * 16 + (1 - appear) * 20;
      let fill: string = INDIGO;
      let fo = 0.85;
      // flash as layer 20 writes the row, glow as layer 24 keeps it
      const wflash = flash(write, c);
      const kflash = flash(keepGlow, c) * 0.6;
      const scanned = scanOut > 0.01 && !future && c >= scanC - 0.01;
      const scanHot = (scanning2 || scanOut > 0.01) && !future ? Math.max(0, 1 - Math.abs(c - scanC) / 1.2) * scanLive : 0;
      const outOfPool = !inKept(c);
      const poolDim = outOfPool ? Math.max(pool * 0.75, older > 0 ? lose * 0.75 : 0, final * 0.75) : 0;
      fo = fo * (1 - poolDim);
      if (p === OUR) fill = mix(INDIGO, TOKEN_LIT, 0.55);
      const hot = Math.max(wflash, kflash, scanHot);
      if (future) {
        toy.push(
          <rect key={`c${c}`} x={x} y={y} width={CW} height={CW} rx={5} fill="none" stroke={SOFT} strokeOpacity={0.4 * appear} strokeWidth={1.5} strokeDasharray="4 4" />,
        );
        continue;
      }
      toy.push(
        <g key={`c${c}`} opacity={appear}>
          {lift > 0.01 ? <Glow uid={UID} kind="gPink" x={x + CW / 2} y={y + CW / 2} r={34} opacity={lift} /> : null}
          <rect x={x} y={y} width={CW} height={CW} rx={5} fill={`url(#${UID}-entry)`} opacity={fo} />
          {p === OUR ? <rect x={x} y={y} width={CW} height={CW} rx={5} fill={TOKEN_LIT} opacity={0.45 + 0.35 * final} /> : null}
          {hot > 0.01 ? <rect x={x} y={y} width={CW} height={CW} rx={5} fill="#eef0ff" opacity={0.7 * hot} /> : null}
          {scanned ? <circle cx={x + CW / 2} cy={y - 9} r={3} fill={PINK_LIT} opacity={scanOut} /> : null}
          {lift > 0.01 ? <rect x={x - 2.5} y={y - 2.5} width={CW + 5} height={CW + 5} rx={7} fill="none" stroke={PINK_LIT} strokeWidth={3} opacity={lift * (1 - 0.4 * bump(reusePulse))} /> : null}
          {flash(scoreAll, c) > 0.01 ? <rect x={x} y={y} width={CW} height={CW} rx={5} fill={PINK_LIT} opacity={0.6 * flash(scoreAll, c)} /> : null}
        </g>,
      );
      // masked: an X over every cell outside the pool (line 8), or over 130 (line 7)
      const xOp = outOfPool ? Math.max(maskAll * g(S.refLbl), 0) : 0;
      if (xOp > 0.01) {
        toy.push(
          <path key={`x${c}`} d={`M${x + 6},${y + 6} L${x + CW - 6},${y + CW - 6} M${x + CW - 6},${y + 6} L${x + 6},${y + CW - 6}`} stroke={TROUBLE} strokeWidth={3} strokeLinecap="round" opacity={xOp} />,
        );
      }
    }
    // position marks under the row
    const marks: [number, string, string][] = [
      [120, '120', SOFT],
      [128, '128', SOFT],
      [136, '136', SOFT],
      [OUR, '143', TOKEN_LIT],
    ];
    marks.forEach(([p, t, c]) => toy.push(<Label key={`m${p}`} x={ccx(p - P0)} y={ROWY + CW + 24} text={t} size={22} color={c} family={mono} opacity={row} weight={600} />));
    toy.push(<Label key="m146" x={ccx(QPOS - P0) + 6} y={ROWY + CW + 24} text="146" size={22} color={PINK_LIT} family={mono} opacity={row * (1 - g(S.brackets)) * 1} weight={600} />);

    // block brackets (line 4)
    const br = g(S.brackets);
    if (br > 0.01) {
      for (let b = 0; b < 4; b++) {
        const u = clamp01(br * 4 - b);
        toy.push(<Bracket key={`br${b}`} x0={blockX0(b)} x1={blockX0(b) + (blockX1(b) - blockX0(b)) * u} y={ROWY + CW + 10} dir={1} color={SOFT} opacity={u * (1 - pool * 0)} tick={8} />);
      }
    }
    // the pool (line 7 on): an outline around each kept block
    if (pool > 0.01 || final > 0.01) {
      const po = Math.max(pool, final);
      KEPT.forEach((b) => {
        const x0 = blockX0(b) - 6;
        const x1 = blockX1(b) + 6;
        toy.push(<rect key={`pl${b}`} x={x0} y={ROWY - 30} width={x1 - x0} height={CW + 42} rx={10} fill="none" stroke={RIGHT} strokeOpacity={0.85} strokeWidth={2.5} opacity={po} />);
      });
    }
    // line 7: the masked position 130
    if (mask > 0.01) {
      const c = MASKED - P0;
      const x = ccx(c);
      const h = 9.8 * U * smooth(clamp01(mask * 2));
      const cross = smooth(clamp01(mask * 2 - 1));
      const mo = g(S.maskLbl);
      toy.push(
        <g key="mask" opacity={mo}>
          <rect x={x - 10} y={BASE - h} width={20} height={h} rx={3} fill={INDIGO_LIT} opacity={0.8} />
          <path d={`M${x - 22},${BASE - h / 2 - 22} L${x + 22},${BASE - h / 2 + 22} M${x + 22},${BASE - h / 2 - 22} L${x - 22},${BASE - h / 2 + 22}`} stroke={TROUBLE} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - cross} />
        </g>,
        <Label key="maskL" x={x + 34} y={366} text="outside the pool: masked" size={26} anchor="start" color={TROUBLE} opacity={mo * cross} />,
      );
    }
    // line 7: three later layers, each with its own four picks
    const rows3 = g(S.rows3);
    const rows3Out = g(S.rows3Out);
    if (rows3 > 0.01 && rows3Out > 0.01) {
      const sets: [string, number[]][] = [
        ['layer 24', PICKS24],
        ['layer 28', PICKS28],
        ['layer 32', PICKS32],
      ];
      sets.forEach(([name, ps], k) => {
        const u = smooth(clamp01(rows3 * 3.2 - k * 1.05));
        if (u <= 0.01) return;
        const y = 232 + k * 40;
        toy.push(
          <Label key={`rn${k}`} x={X0 - 16} y={y} text={name} size={24} anchor="end" color={RIGHT} opacity={u * rows3Out} />,
          <line key={`rl${k}`} x1={X0} x2={cx0(26) + CW} y1={y} y2={y} stroke={RIGHT} strokeOpacity={0.18 * u * rows3Out} strokeWidth={1.5} />,
        );
        ps.forEach((p) => {
          const c = p - P0;
          toy.push(<circle key={`rp${k}${p}`} cx={ccx(c)} cy={y} r={10 * u} fill={PINK} opacity={rows3Out} />);
        });
      });
    }
    out.push(<g key="toy" opacity={toyOut}>{toy}</g>);

    // scan beam (line 0)
    if ((scanOut > 0.01 && scan > 0.001 && scan < 1) || scanning2) {
      const c = Math.round(scanC);
      const x = cx0(c);
      out.push(<path key="beam" d={`M${QX - 8},${QY + 30} L${x},${ROWY} L${x + CW},${ROWY} L${QX + 8},${QY + 30} Z`} fill={PINK} opacity={0.22 * scanLive} />);
    }
  }

  // labels for the toy
  const scored = Math.min(VISIBLE, Math.floor(scan * VISIBLE + 0.0001));
  out.push(
    <Label key="toyL" x={X0} y={110} text="toy: 27 positions (made up)" size={28} anchor="start" color={INK} opacity={g(S.toyLbl)} />,
    <Label key="cnt" x={QX - 50} y={QY + 4} text={`scored so far: ${scored}`} size={28} anchor="end" color={PINK_LIT} opacity={g(S.toyLbl) * clamp01(scan * 10)} />,
    <Label key="pk" x={X0} y={170} text="4 picks (made up)" size={28} anchor="start" color={PINK_LIT} opacity={g(S.pickLbl)} />,
    <Label key="np" x={X0} y={170} text="new picks" size={28} anchor="start" color={PINK_LIT} opacity={g(S.newLbl)} />,
    <Label key="eight" x={X0} y={150} text="8 positions per block" size={28} anchor="start" opacity={g(S.eightLbl)} />,
    <Label key="made" x={(blockX0(1) + blockX1(1)) / 2} y={300} text="made-up scores" size={24} color={SOFT} weight={500} opacity={g(S.madeLbl)} />,
    <Label key="best" x={X0} y={190} text="block score = best position inside" size={28} anchor="start" opacity={g(S.bestLbl)} />,
    <Label key="newest" x={1225} y={120} text="newest block: always kept" size={28} anchor="end" color={PINK_LIT} opacity={g(S.newestLbl)} />,
    <Label key="poolL" x={1225} y={150} text="pool fixed for this query" size={28} anchor="end" color={RIGHT} opacity={g(S.poolLbl)} />,
    <Label key="each" x={1225} y={190} text="each layer picks its own" size={28} anchor="end" color={RIGHT} opacity={g(S.eachLbl)} />,
  );

  // ── the 40-layer ruler ──
  const ruler = g(S.ruler);
  if (ruler > 0.01) {
    const cells: ReactNode[] = [];
    const lit: Record<number, [number, string]> = {
      20: [g(S.r20), INDIGO_LIT],
      24: [g(S.r24), RIGHT],
      25: [g(S.r25), '#e6ebf5'],
      28: [g(S.r2832), RIGHT],
      32: [g(S.r2832), RIGHT],
    };
    const rAll = g(S.rAll);
    for (let i = 0; i < 40; i++) {
      let L = lit[i];
      if (rAll > 0.01 && INDEXERS.includes(i)) L = [Math.max(L ? L[0] : 0, rAll), mix(L ? L[1] : '#3a4260', PINK_LIT, rAll)];
      const l = L ? L[0] : 0;
      const col = L ? L[1] : '#3a4260';
      cells.push(<rect key={i} x={RX(i)} y={50 - 6 * l} width={15} height={22 + 12 * l} rx={3} fill={l > 0.01 ? mix('#3a4260', col, l) : '#2b3150'} />);
    }
    out.push(
      <g key="ruler" opacity={ruler * (1 - 0.0)}>
        {cells}
      </g>,
      <Label key="rl" x={RX(0) - 14} y={61} text="layers" size={24} anchor="end" color={SOFT} opacity={ruler} />,
      <Label key="m20" x={RX(20) + 8} y={104} text="full layer 20: builds and searches" size={28} color={INDIGO_LIT} opacity={g(S.m20)} />,
      <Label key="m24" x={RX(24) + 8} y={104} text="reindex layer 24: new question" size={28} color={RIGHT} opacity={g(S.m24)} />,
      <Label key="m25" x={RX(25) + 8} y={104} text="reuse layer 25: no search at all" size={28} color={'#e6ebf5'} opacity={g(S.m25)} />,
      <Label key="m20b" x={RX(20) + 8} y={104} text="full layer 20" size={28} color={INDIGO_LIT} opacity={g(S.m20b)} />,
    );
  }

  // ── the query ──
  const q = g(S.q);
  if (q > 0.01) {
    const rf = g(S.ringFlash);
    out.push(<Query key="q" uid={UID} x={QX} y={QY + bob} r={26} opacity={q} ask={g(S.ask)} dir={90} glow={1 + bump(rf)} />);
    if (rf > 0.01 && rf < 1) out.push(<circle key="rf" cx={QX} cy={QY + bob} r={26 + 40 * rf} fill="none" stroke={RIGHT} strokeWidth={3} opacity={(1 - rf) * q} />);
  }
  out.push(<Label key="qL" x={QX + 44} y={QY + 4} text="query" size={28} anchor="start" color={PINK_LIT} opacity={q * g(S.toyLbl)} />);

  // line 3: its own attention query and window
  const own = g(S.own);
  if (own > 0.01) {
    out.push(
      <Ring key="ownR" uid={UID} cx={QX + 110} cy={QY} r={30} w={10} n={32} lit={() => 1} opacity={own} glow={0.6} />,
      <Label key="ownL" x={1230} y={QY + 66} text="still its own query and window" size={28} anchor="end" opacity={own} />,
    );
  }

  // ── line 6: the published pool ──
  out.push(<CanvasLayer key="field" state={s} draw={drawField} />);
  const fo = g(S.fieldOut);
  out.push(
    <Label key="n16" x={880} y={210} text="16,384" size={112} weight={700} opacity={g(S.n16) * fo} />,
    <Label key="mult" x={880} y={292} text="2,048 blocks × 8 = 16,384" size={30} color={SOFT} opacity={g(S.mult) * fo} />,
    <Label key="n512" x={880} y={392} text="512" size={96} weight={700} color={PINK_LIT} opacity={g(S.n512) * fo} />,
    <Label key="p512" x={880} y={464} text="later indexers pick 512" size={30} color={PINK_LIT} opacity={g(S.n512) * fo} />,
  );
  if (g(S.field) > 0.01 && fo > 0.01) {
    out.push(<Label key="fl" x={GX + (GRID * GP + 15 * 2.4) / 2} y={GY - 30} text="candidate pool" size={28} color={INDIGO_LIT} opacity={fo * clamp01(g(S.field) * 4)} />);
  }

  // ── line 8: two gauges ──
  const gB = g(S.gB);
  const gA = g(S.gA);
  const gaugeOut = g(S.gaugeOut);
  if ((gA > 0.01 || gB > 0.01) && gaugeOut > 0.01) {
    const poolLen = (8 + 8 + 3) * PITCH;
    const visLen = VISIBLE * PITCH;
    const wA = visLen * gA;
    const wB = poolLen * smooth(gB);
    out.push(
      <g key="gauges" opacity={gaugeOut}>
        {gA > 0.01 ? <rect x={X0} y={246} width={wA} height={24} rx={12} fill={PINK} opacity={0.85} /> : null}
        {gB > 0.01 ? <rect x={X0} y={330} width={wB} height={24} rx={12} fill={RIGHT} opacity={0.85} /> : null}
        {gB > 0.98 ? <line x1={X0 + poolLen + 8} x2={X0 + poolLen + 8} y1={320} y2={364} stroke={INK} strokeWidth={4} strokeLinecap="round" /> : null}
      </g>,
      <Label key="gAl" x={X0} y={226} text="first search: all visible history" size={28} anchor="start" color={PINK_LIT} opacity={gaugeOut * clamp01(gA * 5)} />,
      <Label key="gBl" x={X0} y={310} text="paper: later searches bounded" size={28} anchor="start" color={RIGHT} opacity={gaugeOut * clamp01(gB * 5)} />,
      <Label key="ref" x={RX(20)} y={112} text="reference: all indexers score, then mask" size={28} color={PINK_LIT} opacity={g(S.refLbl)} />,
    );
  }

  // ── line 9: a window that empties ──
  const winRing = g(S.winRing);
  if (winRing > 0.01) {
    const drain = g(S.drain);
    const WX = 1085;
    const WY = 210;
    out.push(
      <Ring key="win" uid={UID} cx={WX} cy={WY} r={74} w={16} n={32} lit={(i) => (drain * 32 > 31 - i ? 0 : 1)} track={1} opacity={winRing} glow={1 - 0.7 * drain} />,
      <Label key="wq" x={WX} y={WY + 2} text="?" size={64} weight={800} color={AMBER_LIT} opacity={clamp01((drain - 0.8) * 5)} />,
      <Label key="wl" x={WX} y={WY - 112} text="window" size={28} color={AMBER_LIT} opacity={winRing * (1 - g(S.missLbl))} />,
      <Label key="miss" x={1230} y={WY + 112} text="window missing: what now?" size={28} anchor="end" color={AMBER_LIT} opacity={g(S.missLbl)} />,
    );
  }
  if (final > 0.01) {
    out.push(<Label key="ours" x={ccx(OUR - P0)} y={ROWY - 64} text="our token" size={26} color={TOKEN_LIT} opacity={final * (1 - smooth(reusable))} />);
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={640} y={330} rx={660} ry={320} />
      {out}
    </g>
  );
}
export const vizScene = () => scene;

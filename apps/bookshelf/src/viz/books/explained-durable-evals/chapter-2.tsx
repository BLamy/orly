// Durable Evals, chapter 2: three tombstones over one simulated benchmark. Two models slide up its S-curve until the
// gap between them drowns in noise; its 300 questions are copied into next year's training data; it becomes a target.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  A_COL,
  B_COL,
  Bracket,
  Canary,
  CastDefs,
  CrossMark,
  DIM,
  GREEN,
  GREEN_LIT,
  GREY,
  GREY_DIM,
  Glow,
  HALO,
  INK,
  ITEMS,
  Magnifier,
  ModelDot,
  NoiseBand,
  QDot,
  RED,
  RED_LIT,
  Tag,
  Txt,
  YELLOW,
  benchScore,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-durable-evals-2';

// ---------------------------------------------------------------------------
// The chart: ability across, expected score up. Home view and the ceiling close-up.
// ---------------------------------------------------------------------------
const CX0 = 190;
const CX1 = 1090;
const CY0 = 440;
const CY1 = 200;
const HOME = { a0: -3, a1: 4.2, s0: 0, s1: 100 };
const NEAR = { a0: 2.6, a1: 4.4, s0: 95.5, s1: 100.5 };
const CURVE = Array.from({ length: 371 }, (_, k) => {
  const a = -3 + k * 0.02;
  return { a, s: 100 * benchScore(a) };
});
const GAP_MID = 100 * (benchScore(0) - benchScore(-0.5)); // 13.3: printed as 13, as the voice says it
const GAP_TOP = 100 * (benchScore(4) - benchScore(3.5)); // 0.7
const WARM_HI = '#fbbf24';
const NOISE_PTS = 1.3; // one model's run-to-run wobble near the ceiling, in points (drawn, not printed)

// The 300 questions as a strip of dots under the ability axis, each at its difficulty.
const STRIP = (() => {
  const col = 7;
  const counts = new Map<number, number>();
  return ITEMS.map((b) => {
    const cx = CX0 + ((b - HOME.a0) / (HOME.a1 - HOME.a0)) * (CX1 - CX0);
    const c = Math.round(cx / col);
    const n = counts.get(c) ?? 0;
    counts.set(c, n + 1);
    return { b, row: n };
  });
})();

// The public test set: 300 dots in a file; the training corpus: a pool of text lines.
const BOX = { x0: 140, y0: 232, x1: 475, y1: 486 };
const POOL = { x0: 620, y0: 232, x1: 1150, y1: 486 };
const GRID_POS = ITEMS.map((_, i) => ({ x: 170 + (i % 20) * 14.6, y: 262 + Math.floor(i / 20) * 14.2 }));
const rDest = mulberry32(31);
const DEST = ITEMS.map(() => ({ x: POOL.x0 + 30 + rDest() * (POOL.x1 - POOL.x0 - 60), y: POOL.y0 + 26 + rDest() * (POOL.y1 - POOL.y0 - 52) }));
const rText = mulberry32(5);
const CORPUS: { x: number; y: number; w: number }[] = [];
for (let y = POOL.y0 + 22; y < POOL.y1 - 14; y += 15) {
  let x = POOL.x0 + 22 + rText() * 20;
  while (x < POOL.x1 - 50) {
    const w = 24 + rText() * 70;
    if (x + w > POOL.x1 - 20) break;
    CORPUS.push({ x, y, w });
    x += w + 9 + rText() * 8;
  }
}
const FIRST = 179; // the first question to leak (row 8, right edge)
const CANARY_IN_POOL = { x: 930, y: 452 };

// Tombstones: a row at the top, then big in the middle at the end.
const STONE_ROW = [420, 640, 860].map((x) => ({ x, y: 30, w: 176, h: 104 }));
const STONE_BIG = [250, 520, 790].map((x) => ({ x, y: 196, w: 236, h: 270 }));
const STONE_INTRO = [380, 640, 900].map((x) => ({ x, y: 150, w: 220, h: 250 }));
const STONE_WORD = ['saturation', 'leakage', 'Goodhart'];
const STONE_MEANING = ['saturation = no room left at the top', 'leakage = the test leaks into training data', 'Goodhart: pressure breaks a measure'];
const STONE_FATE = ['deaf', 'a memory test', 'a target'];

// Leaderboard (made-up lab names) and the levers labs pull
const BARS = [
  { name: 'lab A', len: 470 },
  { name: 'lab B', len: 395 },
  { name: 'lab C', len: 330 },
];
const LB = { x: 670, y: 236, dy: 74, h: 48 };
const KNOBS = ['design', 'data', 'scaffold'];
const KN = { x: 250, y: 236, dy: 74 };
const TARGET = { x: 880, y: 310 };

// SWE-bench+: the bar of screened passing patches
const PB = { x0: 190, x1: 1090, y: 236, h: 62 };
const SHARE = 32.67;

// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (k: string, v = 0): ChannelRef<number> => tl.channel(k, v);
  const E = ease.enter;
  const M = ease.move;
  const life = ch('life');
  const stones = ch('stones');
  const intro = ch('intro', 1);
  const fill = [ch('fill0'), ch('fill1'), ch('fill2')];
  const meaning = [ch('mean0'), ch('mean1'), ch('mean2')];
  const strip = ch('strip');
  const tag = ch('tag');
  const xAxis = ch('xAxis');
  const yAxis = ch('yAxis');
  const curve = ch('curve');
  const models = ch('models');
  const aA = ch('aA', -1.9);
  const abil = ch('abil');
  const gap = ch('gap');
  const gapNum = ch('gapNum');
  const gapGreen = ch('gapGreen');
  const zoom = ch('zoom');
  const top = ch('top');
  const noise = ch('noise');
  const deaf = ch('deaf');
  const chartOut = ch('chartOut');
  const toBox = ch('toBox');
  const box = ch('box');
  const pool = ch('pool');
  const leak1 = ch('leak1');
  const memory = ch('memory');
  const byDefault = ch('byDefault');
  const globe = ch('globe');
  const crawlArrow = ch('crawlArrow');
  const year = ch('year');
  const drift = ch('drift');
  const cheated = ch('cheated');
  const sweep = ch('sweep');
  const canary = ch('canary');
  const canStr = ch('canStr');
  const funnel = ch('funnel');
  const probe = ch('probe');
  const defOut = ch('defOut');
  const gram = ch('gram');
  const gramBr = ch('gramBr');
  const leakOut = ch('leakOut');
  const board = ch('board');
  const knob = [ch('k0'), ch('k1'), ch('k2')];
  const scaf = ch('scaf');
  const aim = ch('aim');
  const target = ch('target');
  const goodOut = ch('goodOut');
  const sweName = ch('sweName');
  const pbar = ch('pbar');
  const red = ch('red');
  const card = ch('card');
  const stamp = ch('stamp');
  const labelSays = ch('labelSays');
  const sweOut = ch('sweOut');
  const screen = ch('screen');
  const gather = ch('gather');
  const glow = [ch('glow0'), ch('glow1'), ch('glow2')];
  const anyOne = ch('anyOne');
  const next = ch('next');

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // L0 — three deaths; the first is saturation; a simulated 300-question benchmark
  tl.tween(stones, 1, { at: 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(fill[0], 1, { at: voice.on(0, 'saturation') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(meaning[0], 1, { at: voice.on(0, 'saturation'), dur: 0.5, ease: E });
  tl.tween(intro, 0, { at: voice.on(0, 'Here') - 0.1, dur: 1.1, ease: M });
  tl.tween(strip, 1, { at: voice.on(0, 'three#2') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(tag, 1, { at: voice.on(0, 'simulated'), dur: 0.5, ease: E });
  tl.tween(xAxis, 1, { at: voice.on(0, 'model'), dur: 0.9, ease: ease.draw });
  tl.tween(yAxis, 1, { at: voice.on(0, 'expected'), dur: 0.7, ease: ease.draw });
  tl.tween(curve, 1, { at: voice.on(0, 'expected'), dur: 1.9, ease: ease.draw });
  tl.tween(meaning[0], 0, { at: voice.end(0) + 0.4, dur: 0.5, ease: E });

  // L1 — two models half a point apart, slid to mid-curve: 13 points
  tl.tween(models, 1, { at: voice.on(1, 'two') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(abil, 1, { at: voice.on(1, 'half'), dur: 0.7, ease: ease.draw });
  tl.tween(aA, -0.5, { at: voice.on(1, 'slide'), dur: 1.6, ease: M });
  tl.tween(gap, 1, { at: voice.on(1, 'Mid'), dur: 0.8, ease: ease.draw });
  tl.tween(gapNum, 1, { at: voice.on(1, 'thirteen') - 0.1, dur: 0.6, ease: E });
  tl.tween(gapGreen, 1, { at: voice.on(1, 'real'), dur: 0.6, ease: E });

  // L2 — both improve; near the ceiling the gap is 0.7, smaller than noise: deaf
  tl.tween(gapNum, 0, { at: voice.at(2), dur: 0.4, ease: E });
  tl.tween(tag, 0, { at: voice.at(2), dur: 0.4, ease: E });
  tl.tween(gapGreen, 0, { at: voice.at(2), dur: 0.4, ease: E });
  tl.tween(aA, 3.5, { at: voice.on(2, 'improve') - 0.4, dur: 2.2, ease: M });
  tl.tween(zoom, 1, { at: voice.on(2, 'near'), dur: 1.4, ease: M });
  tl.tween(top, 1, { at: voice.on(2, 'zero') - 0.1, dur: 0.5, ease: E });
  tl.tween(noise, 1, { at: voice.on(2, 'smaller'), dur: 0.8, ease: E });
  tl.tween(deaf, 1, { at: voice.on(2, 'became') - 0.1, dur: 0.7, ease: E });

  // L3 — leakage: a test question inside the training set measures memory
  tl.tween(chartOut, 1, { at: voice.at(3), dur: 0.6, ease: E });
  tl.tween(zoom, 0, { at: voice.at(3), dur: 0.8, ease: M });
  tl.tween(toBox, 1, { at: voice.at(3) + 0.3, dur: 1.4, ease: ease.linear });
  tl.tween(box, 1, { at: voice.at(3) + 0.2, dur: 0.6, ease: E });
  tl.tween(fill[1], 1, { at: voice.on(3, 'leakage') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(meaning[1], 1, { at: voice.on(3, 'leakage'), dur: 0.5, ease: E });
  tl.tween(pool, 1, { at: voice.on(3, 'A') - 0.1, dur: 0.6, ease: E });
  tl.tween(leak1, 1, { at: voice.on(3, 'inside'), dur: 1.2, ease: M });
  tl.tween(memory, 1, { at: voice.on(3, 'measures'), dur: 0.5, ease: E });
  tl.tween(byDefault, 1, { at: voice.on(3, 'happens'), dur: 0.6, ease: ease.pop });
  tl.tween(meaning[1], 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: E });

  // L4 — the public file is next year's training data; the questions drift in; nobody cheated
  tl.tween(memory, 0, { at: voice.at(4), dur: 0.4, ease: E });
  tl.tween(byDefault, 0, { at: voice.at(4), dur: 0.4, ease: E });
  tl.tween(globe, 1, { at: voice.on(4, 'file') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(crawlArrow, 1, { at: voice.on(4, 'internet#2') - 0.3, dur: 0.9, ease: ease.draw });
  tl.tween(year, 1, { at: voice.on(4, 'next'), dur: 0.5, ease: E });
  tl.tween(drift, 1, { at: voice.on(4, 'Watch'), dur: 3.4, ease: ease.linear });
  tl.tween(cheated, 1, { at: voice.on(4, 'No'), dur: 0.5, ease: E });
  tl.tween(sweep, 1, { at: voice.on(4, 'crawl'), dur: 2.6, ease: ease.linear });

  // L5 — defences: a canary string; filter it, probe for it; 13-gram overlap audits
  tl.tween(cheated, 0, { at: voice.at(5), dur: 0.4, ease: E });
  tl.tween(canary, 1, { at: voice.on(5, 'planted'), dur: 0.9, ease: M });
  tl.tween(canStr, 1, { at: voice.on(5, 'unique'), dur: 0.8, ease: ease.draw });
  tl.tween(funnel, 1, { at: voice.on(5, 'filter') - 0.2, dur: 0.5, ease: ease.pop });
  tl.tween(probe, 1, { at: voice.on(5, 'probe') - 0.3, dur: 0.6, ease: M });
  tl.tween(defOut, 1, { at: voice.on(5, 'overlap'), dur: 0.5, ease: E });
  tl.tween(gram, 1, { at: voice.on(5, 'overlap') + 0.3, dur: 4.4, ease: ease.linear });
  tl.tween(gramBr, 1, { at: voice.on(5, 'n-gram') - 0.1, dur: 0.6, ease: E });

  // L6 — Goodhart: labs tune toward the leaderboard; it becomes the target
  tl.tween(leakOut, 1, { at: voice.at(6), dur: 0.6, ease: E });
  tl.tween(fill[2], 1, { at: voice.on(6, 'Goodhart') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(meaning[2], 1, { at: voice.on(6, 'Goodhart'), dur: 0.5, ease: E });
  tl.tween(board, 1, { at: voice.at(6) + 0.5, dur: 1.4, ease: ease.linear });
  tl.tween(knob[0], 1, { at: voice.on(6, 'architectures') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(knob[1], 1, { at: voice.on(6, 'data') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(knob[2], 1, { at: voice.on(6, 'scaffolds') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(scaf, 1, { at: voice.on(6, 'scaffolds') + 0.3, dur: 0.5, ease: E });
  tl.tween(aim, 1, { at: voice.on(6, 'moves'), dur: 0.9, ease: M });
  tl.tween(target, 1, { at: voice.on(6, 'becomes') - 0.2, dur: 1.0, ease: M });
  tl.tween(meaning[2], 0, { at: voice.end(6) + 0.4, dur: 0.5, ease: E });

  // L7 — SWE-bench+: 32.67% of passing patches had the answer in the issue
  tl.tween(goodOut, 1, { at: voice.at(7), dur: 0.6, ease: E });
  tl.tween(sweName, 1, { at: voice.on(7, 'SWE-bench'), dur: 0.5, ease: E });
  tl.tween(pbar, 1, { at: voice.on(7, 'SWE-bench') + 0.2, dur: 1.2, ease: ease.draw });
  tl.tween(screen, 1, { at: voice.on(7, 'SWE-bench') + 1.2, dur: voice.on(7, 'thirty') - voice.on(7, 'SWE-bench') - 1.2, ease: ease.linear });
  tl.tween(red, 1, { at: voice.on(7, 'thirty'), dur: 1.4, ease: M });
  tl.tween(card, 1, { at: voice.on(7, 'solution'), dur: 1.0, ease: M });
  tl.tween(stamp, 1, { at: voice.on(7, 'Copying') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(labelSays, 1, { at: voice.on(7, 'fixing') - 0.6, dur: 0.5, ease: E });

  // L8 — the three in a row; any one ends it; next, SWE-bench
  tl.tween(sweOut, 1, { at: voice.at(8), dur: 0.6, ease: E });
  tl.tween(gather, 1, { at: voice.at(8) - 0.1, dur: 1.3, ease: M });
  tl.tween(glow[0], 1, { at: voice.on(8, 'deaf') - 0.4, dur: 0.6, ease: E });
  tl.tween(glow[1], 1, { at: voice.on(8, 'memory') - 0.3, dur: 0.6, ease: E });
  tl.tween(glow[2], 1, { at: voice.on(8, 'target') - 0.3, dur: 0.6, ease: E });
  tl.tween(anyOne, 1, { at: voice.on(8, 'Any'), dur: 0.8, ease: ease.draw });
  tl.tween(next, 1, { at: voice.on(8, 'Next'), dur: 0.9, ease: M });

  return {
    tl, life, stones, intro, fill, meaning, strip, tag, xAxis, yAxis, curve, models, aA, abil, gap, gapNum, gapGreen, zoom, top,
    noise, deaf, chartOut, toBox, box, pool, leak1, memory, byDefault, globe, crawlArrow, year, drift, cheated, sweep,
    canary, canStr, funnel, probe, defOut, gram, gramBr, leakOut, board, knob, scaf, aim, target, goodOut, sweName, pbar,
    red, card, stamp, labelSays, sweOut, screen, gather, glow, anyOne, next,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
function stonePath(x: number, y: number, w: number, h: number): string {
  const r = w / 2;
  const ry = Math.min(h * 0.42, r * 0.7);
  return `M${x - r},${y + h} V${y + ry} A${r},${ry} 0 0 1 ${x + r},${y + ry} V${y + h} Z`;
}

/** The icon each tombstone carries at the end. */
function FateIcon({ k, x, y, s, life }: { k: number; x: number; y: number; s: number; life: number }) {
  if (k === 0) {
    // a curve that has gone flat
    const pts: string[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      pts.push(`${(x - 70 * s + u * 140 * s).toFixed(1)},${(y + 34 * s - (68 * s) / (1 + Math.exp(-12 * (u - 0.3)))).toFixed(1)}`);
    }
    return <path d={`M${pts.join(' L')}`} fill="none" stroke={GREY} strokeWidth={6 * s} strokeLinecap="round" />;
  }
  if (k === 1) {
    const r = mulberry32(9);
    return (
      <g>
        <rect x={x - 72 * s} y={y - 34 * s} width={144 * s} height={68 * s} rx={14 * s} fill={GREY_DIM} fillOpacity={0.25} stroke={GREY} strokeWidth={2.5} />
        {Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx={x - 58 * s + r() * 116 * s} cy={y - 22 * s + r() * 44 * s} r={5.5 * s} fill={RED} opacity={0.75 + 0.25 * Math.sin(life * 200 + i)} />
        ))}
      </g>
    );
  }
  return (
    <g>
      {[46, 32, 18].map((rr, i) => (
        <circle key={rr} cx={x} cy={y} r={rr * s} fill={i % 2 ? HALO : RED} fillOpacity={i % 2 ? 1 : 0.85} stroke={RED} strokeWidth={2} />
      ))}
      <circle cx={x} cy={y} r={6 * s} fill={INK} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const sc = scene;
  const life = g(sc.life);
  const out: JSX.Element[] = [];

  // --- chart mapping (home ⇄ near the ceiling) -------------------------------------------------------------
  const z = smooth(g(sc.zoom));
  const a0 = lerp(HOME.a0, NEAR.a0, z);
  const a1 = lerp(HOME.a1, NEAR.a1, z);
  const s0 = lerp(HOME.s0, NEAR.s0, z);
  const s1 = lerp(HOME.s1, NEAR.s1, z);
  const xA = (a: number): number => CX0 + ((a - a0) / (a1 - a0)) * (CX1 - CX0);
  const yS = (v: number): number => CY0 - ((v - s0) / (s1 - s0)) * (CY0 - CY1);
  const chartIn = 1 - g(sc.chartOut);
  const toBox = g(sc.toBox);

  // --- tombstones ------------------------------------------------------------------------------------------
  const gather = smooth(g(sc.gather));
  {
    const st = g(sc.stones);
    const it = smooth(g(sc.intro));
    STONE_ROW.forEach((r0, k) => {
      const ii = STONE_INTRO[k];
      const r = { x: lerp(r0.x, ii.x, it), y: lerp(r0.y, ii.y, it), w: lerp(r0.w, ii.w, it), h: lerp(r0.h, ii.h, it) };
      const big = STONE_BIG[k];
      const x = lerp(r.x, big.x, gather);
      const y = lerp(r.y, big.y, gather);
      const w = lerp(r.w, big.w, gather);
      const h = lerp(r.h, big.h, gather);
      const appear = smooth(stag(st, k, 3, 1));
      if (appear <= 0) return;
      const f = g(sc.fill[k]);
      const gl = g(sc.glow[k]);
      const col = mixHex('#64748b', k === 0 ? GREY : k === 1 ? RED_LIT : RED_LIT, f * 0.6);
      out.push(
        <g key={`st${k}`} opacity={appear}>
          {gl > 0.01 && <Glow id={ID} x={x} y={y + h * 0.55} r={w * 0.9} tone={k === 0 ? '' : 'r'} opacity={gl * (0.55 + 0.25 * Math.sin(life * 150))} />}
          <path d={stonePath(x, y, w, h)} fill={k === 1 ? '#1f1418' : '#161b24'} fillOpacity={0.35 + 0.5 * f} stroke={col} strokeWidth={2.5 + gl * 1.5} strokeDasharray={f > 0.01 ? undefined : '7 6'} />
          <Txt x={x} y={y + lerp(lerp(r0.h * 0.7, 140, it), 74, gather)} size={lerp(lerp(28, 36, it), 32, gather)} color={f > 0.5 ? INK : DIM} weight={700} opacity={smooth(f)}>
            {STONE_WORD[k]}
          </Txt>
          {gather > 0.01 && (
            <g opacity={gather}>
              <FateIcon k={k} x={x} y={y + 150} s={1} life={life} />
              <Txt x={x} y={y + 238} size={30} color={INK} weight={700} opacity={gl}>
                {STONE_FATE[k]}
              </Txt>
            </g>
          )}
        </g>,
      );
      out.push(
        <Txt key={`mn${k}`} x={640} y={lerp(172, 462, it)} size={lerp(26, 30, it)} color={DIM} weight={500} opacity={g(sc.meaning[k])}>
          {STONE_MEANING[k]}
        </Txt>,
      );
    });
  }

  // --- the chart -------------------------------------------------------------------------------------------
  const curveU = g(sc.curve);
  const deaf = g(sc.deaf);
  if (chartIn > 0.01) {
    const xa = g(sc.xAxis);
    const ya = g(sc.yAxis);
    const curveCol = mixHex(GREEN_LIT, GREY, deaf);
    const pts: string[] = [];
    const aEnd = lerp(HOME.a0, 4.4, curveU);
    for (const p of CURVE) {
      if (p.a > aEnd) break;
      pts.push(`${xA(p.a).toFixed(1)},${yS(p.s).toFixed(1)}`);
    }
    const ticks = z < 0.5 ? [0, 50, 100] : [96, 98, 100];
    const tickO = z < 0.5 ? 1 - z * 2 : z * 2 - 1;
    out.push(
      <g key="chart" opacity={chartIn}>
        <defs>
          <clipPath id={`${ID}-clip`}>
            <rect x={CX0} y={CY1 - 30} width={CX1 - CX0} height={CY0 - CY1 + 30} />
          </clipPath>
        </defs>
        <line x1={CX0} x2={lerp(CX0, CX1, xa)} y1={CY0} y2={CY0} stroke={DIM} strokeWidth={2} />
        <line x1={CX0} x2={CX0} y1={CY0} y2={lerp(CY0, CY1, ya)} stroke={DIM} strokeWidth={2} />
        <line x1={CX0} x2={CX1} y1={yS(100)} y2={yS(100)} stroke={INK} strokeOpacity={0.35 * ya} strokeDasharray="4 8" />
        {ticks.map((t) => (
          <Txt key={t} x={CX0 - 12} y={yS(t) + 8} size={22} color={DIM} anchor="end" weight={500} opacity={ya * tickO}>
            {`${t}%`}
          </Txt>
        ))}
        <Txt x={CX1} y={CY0 - 14} size={26} color={DIM} anchor="end" weight={600} opacity={span(xa, 0.6, 1) * (1 - z)}>
          model ability →
        </Txt>
        <Txt x={CX1} y={CY0 - 14} size={24} color={DIM} anchor="end" weight={600} opacity={span(z, 0.6, 1)}>
          zoomed in: 96% to 100%
        </Txt>
        <Txt x={CX0 + 14} y={CY1 - 2} size={26} color={DIM} anchor="start" weight={600} opacity={span(ya, 0.6, 1) * (1 - z)}>
          expected score
        </Txt>
        <g clipPath={`url(#${ID}-clip)`}>
          {pts.length > 1 && (
            <g>
              <path d={`M${pts.join(' L')}`} fill="none" stroke={curveCol} strokeOpacity={0.18} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M${pts.join(' L')}`} fill="none" stroke={curveCol} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
        </g>
      </g>,
    );
  }
  out.push(
    <Tag key="tag" x={CX1 + 104} y={CY0 + 66} anchor="end" opacity={g(sc.tag) * chartIn * (1 - z)}>
      simulated: 300 made-up questions
    </Tag>,
  );

  // --- the 300 questions: strip → file → copies drift into the corpus ------------------------------------
  const stripU = g(sc.strip);
  const box = g(sc.box) * (1 - g(sc.leakOut));
  const poolU = g(sc.pool) * (1 - g(sc.leakOut));
  const leakOut = g(sc.leakOut);
  const drift = g(sc.drift);
  const leak1 = g(sc.leak1);
  // the file and the pool
  if (box > 0.01) {
    const fold = 34;
    out.push(
      <g key="box" opacity={box}>
        <path
          d={`M${BOX.x0},${BOX.y0} H${BOX.x1 - fold} L${BOX.x1},${BOX.y0 + fold} V${BOX.y1} H${BOX.x0} Z`}
          fill={`url(#${ID}-card)`}
          stroke={INK}
          strokeOpacity={0.7}
          strokeWidth={2.5}
        />
        <path d={`M${BOX.x1 - fold},${BOX.y0} V${BOX.y0 + fold} H${BOX.x1}`} fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={2.5} />
        <Txt x={(BOX.x0 + BOX.x1) / 2} y={BOX.y0 - 12} size={28} color={INK} weight={700} opacity={1 - g(sc.year)}>
          public test set
        </Txt>
        <Txt x={(BOX.x0 + BOX.x1) / 2} y={BOX.y0 - 12} size={28} color={INK} weight={700} opacity={g(sc.year)}>
          public test set, year N
        </Txt>
      </g>,
    );
  }
  if (poolU > 0.01) {
    const scroll = (life * 160) % 15;
    out.push(
      <g key="pool" opacity={poolU}>
        <rect x={POOL.x0} y={POOL.y0} width={POOL.x1 - POOL.x0} height={POOL.y1 - POOL.y0} rx={22} fill={GREY_DIM} fillOpacity={0.14} stroke={GREY} strokeWidth={2.5} />
        <defs>
          <clipPath id={`${ID}-pool`}>
            <rect x={POOL.x0 + 4} y={POOL.y0 + 4} width={POOL.x1 - POOL.x0 - 8} height={POOL.y1 - POOL.y0 - 8} rx={18} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${ID}-pool)`}>
          {CORPUS.map((c, i) => (
            <rect key={i} x={c.x} y={c.y - scroll} width={c.w} height={4} rx={2} fill={GREY} opacity={0.35} />
          ))}
        </g>
        <Txt x={(POOL.x0 + POOL.x1) / 2} y={POOL.y0 - 12} size={28} color={GREY} weight={700} opacity={1 - g(sc.year)}>
          training data
        </Txt>
        <Txt x={(POOL.x0 + POOL.x1) / 2} y={POOL.y0 - 12} size={28} color={GREY} weight={700} opacity={g(sc.year)}>
          next year&apos;s training data
        </Txt>
      </g>,
    );
  }
  if (stripU > 0.01 && leakOut < 0.99) {
    const dots: JSX.Element[] = [];
    const stripTop = CY0 + 14;
    STRIP.forEach((d, i) => {
      const appear = stag(stripU, i, 300, 60);
      if (appear <= 0) return;
      // strip position (follows the chart's x mapping)
      const sx = xA(d.b);
      const sy = stripTop + d.row * 7 - (1 - smooth(appear)) * 30;
      const inChart = sx >= CX0 - 2 && sx <= CX1 + 2 ? 1 : 0;
      const u = smooth(stag(toBox, i, 300, 80));
      const gp = GRID_POS[i];
      const x = lerp(sx, gp.x, u);
      const y = lerp(sy, gp.y, u);
      let leakU = 0;
      // the copy of this question that the crawl takes
      const copyU = i === FIRST ? leak1 : smooth(stag(drift, (i * 37) % 300, 300, 40));
      const op = smooth(appear) * (u > 0.02 ? 1 : inChart) * (1 - leakOut);
      if (copyU > 0.001) {
        const de = DEST[i];
        const cx = lerp(gp.x, de.x, copyU);
        const cy = lerp(gp.y, de.y, copyU) - Math.sin(copyU * Math.PI) * 70;
        const crossed = cx > POOL.x0 ? 1 : 0;
        dots.push(<QDot key={`c${i}`} id={ID} x={cx} y={cy} r={i === FIRST ? 7 : 4.6} leak={crossed} opacity={1 - leakOut} />);
        leakU = crossed;
      }
      dots.push(<QDot key={i} id={ID} x={x} y={y} r={i === FIRST && leak1 > 0 ? 5.5 : 4.6} leak={leakU} opacity={op} />);
    });
    out.push(<g key="dots">{dots}</g>);
    out.push(
      <Txt key="q300" x={CX0 - 14} y={CY0 + 46} size={24} color={INK} anchor="end" weight={600} opacity={span(stripU, 0.3, 0.8) * (1 - smooth(toBox)) * chartIn * (1 - z)}>
        300 questions
      </Txt>,
    );
  }

  // --- the two models ----------------------------------------------------------------------------------------
  const models = g(sc.models) * chartIn;
  if (models > 0.01) {
    const a = g(sc.aA);
    const b = a + 0.5;
    const pA = { x: xA(a), y: yS(100 * benchScore(a)) };
    const pB = { x: xA(b), y: yS(100 * benchScore(b)) };
    const noise = g(sc.noise);
    const nPx = (NOISE_PTS / (s1 - s0)) * (CY0 - CY1);
    if (noise > 0.01) {
      out.push(
        <NoiseBand key="nA" id={ID} x={pA.x} y1={Math.max(CY1 - 10, pA.y - nPx * noise)} y2={pA.y + nPx * noise} w={84} opacity={noise * chartIn} />,
        <NoiseBand key="nB" id={ID} x={pB.x} y1={Math.max(CY1 - 10, pB.y - nPx * noise)} y2={pB.y + nPx * noise} w={84} opacity={noise * chartIn} />,
        <NoiseBand key="nA2" id={ID} x={pA.x} y1={pA.y - nPx * noise * 0.7} y2={pA.y + nPx * noise * 0.7} w={60} opacity={noise * chartIn} />,
        <NoiseBand key="nB2" id={ID} x={pB.x} y1={Math.max(CY1 - 10, pB.y - nPx * noise * 0.7)} y2={pB.y + nPx * noise * 0.7} w={60} opacity={noise * chartIn} />,
      );
    }
    if (noise > 0.01) {
      const step = Math.floor(life * voice.duration * 2.5);
      [pA, pB].forEach((p, m) => {
        for (let k = 0; k < 3; k++) {
          const r = mulberry32(step * 7 + k * 101 + m * 977)();
          const r2 = mulberry32(step * 13 + k * 31 + m * 57)();
          const off = (r + r2 - 1) * nPx * 0.9;
          out.push(<circle key={`gh${m}${k}`} cx={p.x + (k - 1) * 10} cy={Math.max(CY1 - 8, p.y + off)} r={8} fill="none" stroke={m ? B_COL : A_COL} strokeWidth={2.5} opacity={0.65 * noise * chartIn} />);
        }
      });
    }
    const ab = g(sc.abil);
    if (ab > 0.01) {
      const yb = pB.y - 36;
      out.push(
        <g key="abil" opacity={models}>
          <Bracket x1={pA.x} y1={yb} x2={lerp(pA.x, pB.x, ab)} y2={yb} color={INK} width={3} side={1} foot={10} />
          <Txt x={Math.max(pB.x, 500)} y={yb - 12} size={28} color={INK} anchor="end" weight={600} opacity={span(ab, 0.5, 1)}>
            half a point of ability
          </Txt>
        </g>,
      );
    }
    const gp = g(sc.gap);
    if (gp > 0.01) {
      const gx = pB.x + 42;
      const green = g(sc.gapGreen);
      const col = mixHex('#e6edf6', GREEN_LIT, green);
      const midNum = g(sc.gapNum);
      const topNum = g(sc.top);
      out.push(
        <g key="gap" opacity={models}>
          {green > 0.01 && <rect x={gx - 14} y={pB.y - 6} width={28} height={pA.y - pB.y + 12} rx={10} fill={GREEN_LIT} opacity={0.25 * green} />}
          <Bracket x1={gx} y1={pB.y} x2={gx} y2={lerp(pB.y, pA.y, gp)} color={col} width={4} side={1} foot={12} />
          <Txt x={gx + 22} y={(pA.y + pB.y) / 2 + 20} size={58} color={col} anchor="start" weight={800} opacity={midNum}>
            {`${Math.round(GAP_MID)} points`}
          </Txt>
          <Txt x={gx + 22} y={(pA.y + pB.y) / 2 + 20} size={58} color={INK} anchor="start" weight={800} opacity={topNum}>
            {`${GAP_TOP.toFixed(1)} points`}
          </Txt>
          <Txt x={gx + 22} y={(pA.y + pB.y) / 2 + 66} size={34} color={GREY} anchor="start" weight={700} opacity={noise}>
            gap &lt; noise
          </Txt>
        </g>,
      );
    }
    out.push(
      <ModelDot key="mA" id={ID} which="A" x={pA.x} y={pA.y} r={20 * (0.5 + 0.5 * smooth(models))} opacity={models} />,
      <ModelDot key="mB" id={ID} which="B" x={pB.x} y={pB.y} r={20 * (0.5 + 0.5 * smooth(models))} opacity={models} />,
      <Txt key="lA" x={pA.x - 30} y={pA.y + 8} size={28} color={A_COL} anchor="end" weight={700} opacity={models}>
        model A
      </Txt>,
      <Txt key="lB" x={pB.x + 30} y={pB.y - 20} size={28} color={B_COL} anchor="start" weight={700} opacity={models}>
        model B
      </Txt>,
    );
    if (deaf > 0.01) {
      // a speaker with a slash: the benchmark can no longer hear the difference
      const ix = 300;
      const iy = 262;
      out.push(
        <g key="deaf" opacity={deaf * chartIn}>
          <path d={`M${ix - 26},${iy - 12} h16 l20,-18 v60 l-20,-18 h-16 Z`} fill={GREY} />
          <path d={`M${ix + 22},${iy - 14} q12,14 0,28 M${ix + 32},${iy - 24} q22,24 0,48`} fill="none" stroke={GREY} strokeWidth={4} strokeLinecap="round" />
          <line x1={ix - 36} y1={iy + 34} x2={ix + 50} y2={iy - 34} stroke={RED} strokeWidth={6} strokeLinecap="round" />
          <Txt x={ix + 74} y={iy + 18} size={56} color={GREY} anchor="start" weight={800}>
            deaf
          </Txt>
        </g>,
      );
    }
  }

  // --- leakage: memory not skill; by default; a file on the internet; the crawl ---------------------------
  if (leakOut < 0.99) {
    const mem = g(sc.memory);
    if (mem > 0.01) {
      const d = DEST[FIRST];
      out.push(
        <g key="mem" opacity={mem}>
          <Glow id={ID} x={d.x} y={d.y} r={40} tone="r" opacity={0.9} />
          <Txt x={d.x - 14} y={d.y - 28} size={34} color={INK} anchor="end" weight={800}>
            memory
          </Txt>
          <Txt x={d.x + 14} y={d.y - 28} size={34} color={GREY_DIM} anchor="start" weight={700}>
            skill
          </Txt>
          <line x1={d.x + 12} x2={d.x + 92} y1={d.y - 40} y2={d.y - 40} stroke={GREY} strokeWidth={4} />
        </g>,
      );
    }
    const bd = g(sc.byDefault);
    if (bd > 0.01) {
      const cx = 548;
      const cy = 320;
      const hand = life * Math.PI * 2 * 30;
      out.push(
        <g key="bd" opacity={bd}>
          <circle cx={cx} cy={cy} r={30} fill="none" stroke={INK} strokeWidth={4} />
          <line x1={cx} y1={cy} x2={cx + 18 * Math.sin(hand)} y2={cy - 18 * Math.cos(hand)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx} y2={cy - 13} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <Txt x={cx} y={cy + 64} size={28} color={INK} weight={700}>
            by
          </Txt>
          <Txt x={cx} y={cy + 96} size={28} color={INK} weight={700}>
            default
          </Txt>
        </g>,
      );
    }
    const gl = g(sc.globe) * (1 - leakOut);
    if (gl > 0.01) {
      const gx = BOX.x1 - 8;
      const gy = BOX.y0 + 6;
      out.push(
        <g key="globe" opacity={gl} transform={`translate(${gx},${gy}) scale(${0.6 + 0.4 * smooth(gl)})`}>
          <circle cx={0} cy={0} r={26} fill="#0f2a44" stroke={B_COL} strokeWidth={3} />
          <ellipse cx={0} cy={0} rx={11} ry={26} fill="none" stroke={B_COL} strokeWidth={2} />
          <line x1={-26} x2={26} y1={0} y2={0} stroke={B_COL} strokeWidth={2} />
          <path d="M-22,-13 Q0,-6 22,-13 M-22,13 Q0,6 22,13" fill="none" stroke={B_COL} strokeWidth={2} />
        </g>,
      );
    }
    const ca = g(sc.crawlArrow) * (1 - leakOut);
    if (ca > 0.01) {
      const x0 = BOX.x1 + 22;
      const x1 = POOL.x0 - 14;
      const yA = 262;
      const len = 260;
      out.push(
        <g key="ca" opacity={clamp(ca * 3)}>
          <path d={`M${x0},${yA} Q${(x0 + x1) / 2},${yA - 70} ${x1},${yA + 6}`} fill="none" stroke={B_COL} strokeWidth={4} strokeDasharray={`${len * ca} ${len}`} strokeLinecap="round" />
          {ca > 0.95 && <path d={`M${x1 - 16},${yA - 10} L${x1 + 2},${yA + 8} L${x1 - 22},${yA + 12}`} fill="none" stroke={B_COL} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />}
          <Txt x={(x0 + x1) / 2} y={yA - 52} size={26} color={B_COL} weight={700} opacity={span(ca, 0.6, 1)}>
            crawl
          </Txt>
        </g>,
      );
    }
    const ct = g(sc.cheated);
    out.push(
      <Txt key="ch1" x={548} y={370} size={34} color={INK} weight={800} opacity={ct}>
        no one
      </Txt>,
      <Txt key="ch2" x={548} y={410} size={34} color={INK} weight={800} opacity={ct}>
        cheated
      </Txt>,
    );
    const sw = g(sc.sweep);
    if (sw > 0.01 && sw < 0.999) {
      const x = lerp(BOX.x0 - 60, POOL.x1 + 60, sw);
      out.push(
        <g key="sweep" opacity={bump(sw) * 1.2 > 1 ? 1 : bump(sw) * 1.2}>
          <rect x={x - 40} y={BOX.y0 - 6} width={80} height={BOX.y1 - BOX.y0 + 12} rx={20} fill={B_COL} opacity={0.16} />
          <line x1={x} x2={x} y1={BOX.y0 - 6} y2={BOX.y1 + 6} stroke={B_COL} strokeWidth={3} opacity={0.8} />
        </g>,
      );
    }
    // the canary, its string, filter and probe, the 13-gram
    const cn = g(sc.canary) * (1 - leakOut);
    out.push(
      <Tag key="cst" x={(BOX.x0 + BOX.x1) / 2} y={BOX.y1 + 38} anchor="middle" color={YELLOW} opacity={clamp(cn * 2.5)}>
        canary = a unique marker string
      </Tag>,
    );
    if (cn > 0.01) {
      const u = smooth(cn);
      out.push(<Canary key="can" id={ID} x={lerp(-20, 92, u)} y={lerp(150, BOX.y0 + 70, u) - Math.sin(u * Math.PI) * 40} s={1.1} opacity={clamp(cn * 2)} />);
    }
    const cs = g(sc.canStr) * (1 - leakOut);
    if (cs > 0.01) {
      const bars = (x: number, y: number, w: number, key: string) => (
        <g key={key}>
          {Array.from({ length: 22 }, (_, k) => (k / 22 < cs ? <rect key={k} x={x + k * (w / 22)} y={y} width={(w / 22) * (k % 3 === 0 ? 0.7 : 0.4)} height={12} fill={YELLOW} /> : null))}
        </g>
      );
      out.push(bars(BOX.x0 + 30, BOX.y1 - 26, 260, 'cs1'));
      out.push(bars(CANARY_IN_POOL.x - 90, CANARY_IN_POOL.y, 180, 'cs2'));
    }
    const defOut = g(sc.defOut);
    const fu = g(sc.funnel) * (1 - defOut) * (1 - leakOut);
    if (fu > 0.01) {
      const fx = 548;
      const fy = 336;
      out.push(
        <g key="fun" opacity={fu}>
          <path d={`M${fx - 34},${fy - 30} H${fx + 34} L${fx + 8},${fy + 4} V${fy + 30} L${fx - 8},${fy + 38} V${fy + 4} Z`} fill={YELLOW} fillOpacity={0.2} stroke={YELLOW} strokeWidth={3.5} strokeLinejoin="round" />
          <Txt x={fx} y={fy + 82} size={26} color={YELLOW} weight={700}>
            filter
          </Txt>
          <Txt x={fx} y={fy + 112} size={26} color={YELLOW} weight={700}>
            it out
          </Txt>
        </g>,
      );
    }
    const pr = g(sc.probe) * (1 - defOut) * (1 - leakOut);
    if (pr > 0.01) {
      const u = smooth(pr);
      const mx = lerp(1100, CANARY_IN_POOL.x, u);
      const my = lerp(320, CANARY_IN_POOL.y - 4, u);
      out.push(
        <g key="probe" opacity={clamp(pr * 2)}>
          <Magnifier x={mx} y={my} s={1.3} color={YELLOW} />
          <Txt x={mx - 44} y={my - 40} size={28} color={YELLOW} anchor="end" weight={700} opacity={span(pr, 0.6, 1)}>
            probe for it
          </Txt>
        </g>,
      );
    }
    const gr = g(sc.gram) * (1 - leakOut);
    if (gr > 0.01) {
      const n = 13;
      const w = 30;
      const gap = 5;
      const x0 = lerp(POOL.x0 + 20, POOL.x1 - 20 - n * (w + gap), gr);
      const y0 = 342;
      out.push(
        <g key="gram" opacity={clamp(gr * 6) * clamp((1 - gr) * 40 + (g(sc.gramBr) > 0 ? 1 : 0))}>
          <rect x={x0 - 8} y={y0 - 8} width={n * (w + gap) + 11} height={38} rx={10} fill={HALO} fillOpacity={0.75} stroke={YELLOW} strokeWidth={2} />
          {Array.from({ length: n }, (_, k) => (
            <rect key={k} x={x0 + k * (w + gap)} y={y0} width={w} height={22} rx={4} fill={YELLOW} opacity={0.75} />
          ))}
          <Bracket x1={x0} y1={y0 - 20} x2={x0 + n * (w + gap) - gap} y2={y0 - 20} color={INK} width={3} side={1} foot={8} opacity={g(sc.gramBr)} />
          <Txt x={x0 + (n * (w + gap)) / 2} y={y0 - 34} size={28} color={INK} weight={700} opacity={g(sc.gramBr)}>
            13-gram = 13 words in a row
          </Txt>
        </g>,
      );
    }
  }

  // --- Goodhart: the leaderboard, the levers, the target --------------------------------------------------
  const goodOut = g(sc.goodOut);
  const board = g(sc.board) * (1 - goodOut);
  const tgt = smooth(g(sc.target));
  if (board > 0.01) {
    const aim = smooth(g(sc.aim));
    const barsO = 1 - tgt;
    BARS.forEach((b, k) => {
      const u = smooth(stag(g(sc.board), k, 3, 1.2));
      const wob = Math.sin(life * 120 + k * 2) * 6;
      const len = (b.len + wob + (k === 0 ? aim * 40 : 0)) * u;
      const y = LB.y + k * LB.dy;
      out.push(
        <g key={`bar${k}`} opacity={board * barsO}>
          <rect x={LB.x} y={y} width={len} height={LB.h} rx={10} fill={k === 0 ? GREEN_LIT : GREEN} fillOpacity={k === 0 ? 0.85 : 0.55} />
          <Txt x={LB.x - 16} y={y + 34} size={30} color={INK} anchor="end" weight={700}>
            {b.name}
          </Txt>
        </g>,
      );
    });
    out.push(
      <Tag key="mul" x={LB.x + BARS[0].len} y={LB.y + 3 * LB.dy + 30} anchor="end" opacity={board * barsO}>
        made-up lab names
      </Tag>,
    );
    // levers labs pull
    KNOBS.forEach((name, k) => {
      const kn = g(sc.knob[k]) * (1 - goodOut);
      if (kn <= 0.01) return;
      const cx = KN.x;
      const cy = LB.y + k * LB.dy + LB.h / 2;
      const targetX = lerp(LB.x + BARS[0].len + 40, TARGET.x, tgt);
      const targetY = lerp(LB.y + LB.h / 2, TARGET.y, tgt);
      const ang0 = -Math.PI / 2 + Math.sin(life * 90 + k) * 0.6;
      const angT = Math.atan2(targetY - cy, targetX - cx);
      const ang = lerp(ang0, angT, aim);
      out.push(
        <g key={`kn${k}`} opacity={kn}>
          <circle cx={cx} cy={cy} r={26 * (0.6 + 0.4 * smooth(kn))} fill="#1e293b" stroke={INK} strokeWidth={3} />
          <line x1={cx} y1={cy} x2={cx + 22 * Math.cos(ang)} y2={cy + 22 * Math.sin(ang)} stroke={A_COL} strokeWidth={5} strokeLinecap="round" />
          <Txt x={cx + 42} y={cy + 10} size={30} color={INK} anchor="start" weight={700}>
            {name}
          </Txt>
          {tgt > 0.3 && (
            <line x1={cx + 170} y1={cy} x2={lerp(cx + 170, TARGET.x - 140, span(tgt, 0.3, 1))} y2={lerp(cy, TARGET.y, span(tgt, 0.3, 1))} stroke={A_COL} strokeWidth={2.5} strokeDasharray="6 7" opacity={0.8} />
          )}
        </g>,
      );
    });
    out.push(
      <Tag key="scaf" x={KN.x - 28} y={LB.y + 3 * LB.dy + 30} opacity={g(sc.scaf) * (1 - goodOut) * (1 - tgt)}>
        scaffold = code wrapped around the model
      </Tag>,
    );
    if (tgt > 0.01) {
      const r = 130 * tgt;
      out.push(
        <g key="tgt" opacity={(1 - goodOut) * tgt}>
          {[1, 0.72, 0.44, 0.16].map((k, i) => (
            <circle key={k} cx={TARGET.x} cy={TARGET.y} r={r * k} fill={i % 2 ? '#2a0f12' : RED} fillOpacity={i % 2 ? 1 : 0.8} stroke={RED_LIT} strokeWidth={2} />
          ))}
          <Txt x={TARGET.x} y={TARGET.y + 180} size={40} color={INK} weight={800}>
            the target
          </Txt>
        </g>,
      );
    }
  }

  // --- SWE-bench+: the answer was in the issue ---------------------------------------------------------------
  const sweOut = g(sc.sweOut);
  const pbU = g(sc.pbar) * (1 - sweOut);
  out.push(
    <Txt key="swe" x={640} y={206} size={32} color={INK} weight={700} opacity={g(sc.sweName) * (1 - sweOut) * (1 - g(sc.red))}>
      SWE-bench+ audit
    </Txt>,
  );
  if (pbU > 0.01) {
    const w = (PB.x1 - PB.x0) * g(sc.pbar);
    const rd = g(sc.red);
    const shareNow = SHARE * rd;
    const rw = ((PB.x1 - PB.x0) * shareNow) / 100;
    out.push(
      <g key="pb" opacity={1 - sweOut}>
        <rect x={PB.x0} y={PB.y} width={w} height={PB.h} rx={12} fill="#334155" stroke={GREY} strokeWidth={2} />
        {rd > 0.001 && <rect x={PB.x0} y={PB.y} width={rw} height={PB.h} rx={12} fill={RED} />}
        {g(sc.screen) > 0.001 && g(sc.screen) < 0.999 && (
          <rect x={PB.x0 + ((g(sc.screen) * 2.4) % 1) * (PB.x1 - PB.x0 - 60)} y={PB.y - 6} width={60} height={PB.h + 12} rx={14} fill="#ffffff" opacity={0.16} />
        )}
        <Txt x={PB.x1 - 18} y={PB.y + 41} size={28} color={INK} anchor="end" weight={700} opacity={span(g(sc.pbar), 0.6, 1)}>
          passing patches screened
        </Txt>
        <Txt x={PB.x0 + Math.max(rw, 0) / 2 + 4} y={PB.y - 18} size={64} color={RED_LIT} weight={800} opacity={clamp(rd * 4)}>
          {`${shareNow.toFixed(2)}%`}
        </Txt>
      </g>,
    );
    const cd = smooth(g(sc.card));
    if (cd > 0.01) {
      const x0 = lerp(PB.x0, 250, cd);
      const x1 = lerp(PB.x0 + rw, 1030, cd);
      const y0 = lerp(PB.y, 330, cd);
      const y1 = lerp(PB.y + PB.h, 506, cd);
      const lines = [0.82, 0.64, 0.9, 0.5];
      out.push(
        <g key="card" opacity={1 - sweOut}>
          <path d={`M${PB.x0},${PB.y + PB.h} L${x0},${y0} M${PB.x0 + rw},${PB.y + PB.h} L${x1},${y0}`} stroke={RED} strokeOpacity={0.4 * cd} strokeWidth={2} />
          <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={16} fill={`url(#${ID}-card)`} stroke={RED_LIT} strokeWidth={2.5} />
          <g opacity={span(cd, 0.6, 1)}>
            <Txt x={x0 + 26} y={y0 + 40} size={26} color={DIM} anchor="start" weight={700}>
              issue text
            </Txt>
            {lines.map((L, k) => {
              const ly = y0 + 58 + k * 20;
              const hot = k === 2;
              return (
                <g key={k}>
                  {hot && <rect x={x0 + 20} y={ly - 9} width={(x1 - x0 - 300) * L + 12} height={22} rx={5} fill={WARM_HI} opacity={0.3} />}
                  <rect x={x0 + 26} y={ly - 2} width={(x1 - x0 - 300) * L} height={8} rx={4} fill={hot ? '#fde68a' : GREY} opacity={hot ? 1 : 0.55} />
                </g>
              );
            })}
            <Txt x={x0 + 26 + (x1 - x0 - 300) * 0.9 + 22} y={y0 + 58 + 2 * 20 + 9} size={28} color="#fde68a" anchor="start" weight={800}>
              ← the answer
            </Txt>
          </g>
          {g(sc.stamp) > 0.01 && (
            <g opacity={g(sc.stamp)} transform={`rotate(-4 ${x0 + 165} ${y1 - 36})`}>
              <rect x={x0 + 30} y={y1 - 62} width={270} height={50} rx={10} fill="none" stroke={GREEN_LIT} strokeWidth={4} />
              <Txt x={x0 + 165} y={y1 - 27} size={30} color={GREEN_LIT} weight={800}>
                copying can pass
              </Txt>
            </g>
          )}
        </g>,
      );
      out.push(
        <g key="ls" opacity={g(sc.labelSays) * (1 - sweOut)}>
          <Txt x={x0 + 340} y={y1 - 27} size={28} color={INK} anchor="start" weight={600}>
            meant to test: writing fixes
          </Txt>
          <CrossMark x={x0 + 750} y={y1 - 37} s={0.55} width={5} />
        </g>,
      );
    }
  }

  // --- the end: any one; next ---------------------------------------------------------------------------
  const ao = g(sc.anyOne);
  if (ao > 0.01) {
    const x0 = STONE_BIG[0].x - STONE_BIG[0].w / 2;
    const x1 = STONE_BIG[2].x + STONE_BIG[2].w / 2;
    out.push(
      <g key="any">
        <Bracket x1={x0} y1={176} x2={lerp(x0, x1, ao)} y2={176} color={RED_LIT} width={4} side={-1} foot={12} />
        <Txt x={(x0 + x1) / 2} y={156} size={34} color={INK} weight={800} opacity={span(ao, 0.5, 1)}>
          any one ends it
        </Txt>
      </g>,
    );
  }
  const nx = smooth(g(sc.next));
  if (nx > 0.01) {
    const x = lerp(1300, 1068, nx);
    out.push(
      <g key="next" opacity={nx}>
        <rect x={x - 112} y={256} width={224} height={150} rx={20} fill={GREEN} fillOpacity={0.14} stroke={GREEN_LIT} strokeWidth={3} />
        <Txt x={x} y={312} size={28} color={DIM} weight={600}>
          next:
        </Txt>
        <Txt x={x} y={360} size={36} color={INK} weight={800}>
          SWE-bench
        </Txt>
      </g>,
    );
  }

  return (
    <g>
      <CastDefs id={ID} />
      {out}
    </g>
  );
}

export const vizScene = () => scene;

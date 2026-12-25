// Inference, chapter 2: the cache. A real toy layer computes key and value rows (8 wide, seeded) and appends them to
// a keys grid and a values grid one token at a time; a triangle of recomputation collapses to one row per step; one
// row becomes a 32-layer stack (512 KB), then 0.5 GB tiles fill an 80 GB card: 2 GB a user, 64 GB for 32, beside the
// 14 GB of weights, and grouped-query attention shrinks the cache to a quarter.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { AttackIcon, BAD, DIM, INK, KEY, Label, READ, STREAM, VALUE, WEIGHT_HI, Wall, WallDefs, clamp, keyFill, lerp, mix, smooth, span, valFill, wallSize } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-inference-2';

// ── the toy layer, computed for real ──
const D = 8;
const NT = 11; // 8 tokens in the run, then three more as the grid keeps growing
const rand = mulberry32(42);
const mat = (r: number, c: number) => Array.from({ length: r }, () => Array.from({ length: c }, () => rand() * 2 - 1));
const Wk = mat(D, D);
const Wv = mat(D, D);
const X = mat(NT, D);
const matVec = (M: number[][], v: number[]) => M.map((row) => row.reduce((a, m, j) => a + m * v[j], 0));
const K = X.map((x) => matVec(Wk, x));
const V = X.map((x) => matVec(Wv, x));
const norm01 = (rows: number[][]) => {
  const all = rows.flat();
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  return rows.map((r) => r.map((v) => (v - lo) / (hi - lo)));
};
const K01 = norm01(K);
const V01 = norm01(V);
const X01 = norm01(X);
const Wk01 = norm01(Wk);
const Wv01 = norm01(Wv);

// ── the grid ──
const G = { x: 590, y: 106, p: 36, cell: 32, gap: 28 };
const keyX = G.x;
const valX = G.x + D * G.p + G.gap;
const tokX = G.x - 28;
const rowY = (t: number) => G.y + t * G.p;
// the machine on the left
const M = { kx: 70, vx: 296, y: 200, p: 22, cell: 19 };
const xRowY = 128;
const resY = M.y + D * M.p + 24;

// ── recompute triangle ──
const TRI = { x: 80, base: 440, cp: 22, cw: 18, rp: 10, rh: 8, n: 32 };

// ── the 32-layer stack ──
const ST = {
  x: 130,
  y: 440,
  half: 200,
  gap: 20,
  th: 5,
  dx: 70,
  dy: -44,
  step: 8.4,
  n: 32,
};

// ── the card: 20 × 8 tiles of 0.5 GB ──
type Card = { x: number; y: number; p: number };
const CARD_A: Card = { x: 240, y: 124, p: 40 };
const CARD_B: Card = { x: 280, y: 108, p: 36 };
type Tile = [number, number];
const blocks: Tile[][] = [];
for (let b = 0; b < 32; b++) {
  if (b < 24) {
    const bx = 7 + (b % 6) * 2;
    const by = Math.floor(b / 6) * 2;
    blocks.push([
      [bx, by],
      [bx + 1, by],
      [bx, by + 1],
      [bx + 1, by + 1],
    ]);
  } else if (b < 30) {
    const k = b - 24;
    const bx = (k % 3) * 2;
    const by = 4 + Math.floor(k / 3) * 2;
    blocks.push([
      [bx, by],
      [bx + 1, by],
      [bx, by + 1],
      [bx + 1, by + 1],
    ]);
  } else {
    const by = b === 30 ? 0 : 4;
    blocks.push([
      [19, by],
      [19, by + 1],
      [19, by + 2],
      [19, by + 3],
    ]);
  }
}
const GAP_BLOCK: Tile[] = [
  [6, 4],
  [6, 5],
  [6, 6],
  [6, 7],
];
// after grouped-query attention every user keeps one tile; the other three are free
const freed: Tile[] = [...blocks.flatMap((b) => b.slice(1)), ...GAP_BLOCK];
const freedOrder = freed
  .map((t, i) => ({ t, k: (i * 37) % freed.length }))
  .sort((a, b) => a.k - b.k)
  .map((o) => o.t);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // line 0: bill 1 and bill 2
  const wallIn = tl.channel('wallIn', 0);
  tl.tween(wallIn, 1, { at: 0.1, dur: 1.2, ease: ease.enter });
  const sweep = tl.channel('sweep', -1);
  tl.tween(sweep, 1.25, {
    at: voice.on(0, 'fourteen') - 0.1,
    dur: 1.6,
    ease: ease.linear,
  });
  const bill2 = tl.channel('bill2', 0);
  tl.tween(bill2, 1, {
    at: voice.on(0, 'second bill') - 0.05,
    dur: 0.7,
    ease: ease.enter,
  });
  const past = tl.channel('past', 0);
  tl.tween(past, 1, {
    at: voice.on(0, 'attention') - 0.1,
    dur: 1.0,
    ease: ease.draw,
  });
  const wallOut = tl.channel('wallOut', 0);
  tl.tween(wallOut, 1, {
    at: voice.on(1, 'To make') - 0.5,
    dur: 0.6,
    ease: ease.enter,
  }); // stays until the machine takes its place

  // line 1: a key and a value; two learned matrices
  const query = tl.channel('query', 0);
  tl.tween(query, 1, {
    at: voice.on(1, 'matches') - 0.05,
    dur: 1.2,
    ease: ease.draw,
  });
  const heads = tl.channel('heads', 0);
  tl.tween(heads, 1, {
    at: voice.on(1, 'a key') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });
  const keyWhat = tl.channel('keyWhat', 0);
  tl.tween(keyWhat, 1, { at: voice.on(1, 'matches') - 0.05, dur: 0.5, ease: ease.enter });
  const valWhat = tl.channel('valWhat', 0);
  tl.tween(valWhat, 1, { at: voice.on(1, 'mixed') - 0.05, dur: 0.5, ease: ease.enter });
  const machine = tl.channel('machine', 0);
  tl.tween(machine, 1, {
    at: voice.on(1, 'To make') - 0.1,
    dur: 0.8,
    ease: ease.enter,
  });
  const xin = tl.channel('xin', 0);
  tl.tween(xin, 1, {
    at: voice.on(1, 'multiply') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });
  const through = tl.channel('through', 0);
  tl.tween(through, 1, {
    at: voice.on(1, 'activation') - 0.05,
    dur: 1.0,
    ease: ease.move,
  });
  const result = tl.channel('result', 0);
  tl.tween(result, 1, {
    at: voice.on(1, 'two learned') - 0.05,
    dur: 0.8,
    ease: ease.draw,
  });

  // line 2: once; keep it; eight tokens
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, {
    at: voice.on(2, 'do that') - 0.05,
    dur: 0.5,
    ease: ease.pop,
  });
  tl.tween(lock, 0, {
    at: voice.on(2, 'So we') + 0.6,
    dur: 0.4,
    ease: ease.enter,
  });
  const row0 = tl.channel('row0', 0);
  tl.tween(row0, 1, {
    at: voice.on(2, 'keep it') - 0.1,
    dur: 0.8,
    ease: ease.move,
  });
  const rows = tl.channel('rows', 1);
  const r0 = voice.on(2, 'eight tokens') - 0.05;
  const r1 = voice.after(2, 'value row');
  tl.tween(rows, 8, { at: r0, dur: r1 - r0, ease: ease.linear });
  const toy = tl.channel('toy', 0);
  tl.tween(toy, 1, {
    at: voice.on(2, 'real toy') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });
  const machineOut = tl.channel('machineOut', 0);
  tl.tween(machineOut, 1, {
    at: voice.end(2) + 0.25,
    dur: 0.6,
    ease: ease.enter,
  });

  // line 3: the new row; computed once; the memory of the conversation
  tl.tween(rows, 9, {
    at: voice.on(3, 'Nothing') - 0.05,
    dur: 0.9,
    ease: ease.move,
  });
  const locked = tl.channel('locked', 0);
  tl.tween(locked, 1, {
    at: voice.on(3, 'ever touched') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });
  const once = tl.channel('once', 0);
  tl.tween(once, 1, {
    at: voice.on(3, 'computed exactly') - 0.05,
    dur: 0.9,
    ease: ease.linear,
  });
  const memory = tl.channel('memory', 0);
  tl.tween(memory, 1, {
    at: voice.on(3, 'the grid') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });
  tl.tween(rows, 10, {
    at: voice.on(3, 'growing') - 0.05,
    dur: 0.55,
    ease: ease.move,
  });
  tl.tween(rows, 11, {
    at: voice.on(3, 'per token') - 0.1,
    dur: 0.55,
    ease: ease.move,
  });
  const namesOut = tl.channel('namesOut', 0);
  tl.tween(namesOut, 1, {
    at: voice.end(3) + 0.25,
    dur: 0.6,
    ease: ease.enter,
  });
  // the cache itself stays beside the growing triangle until the triangle needs its place
  const gridOut = tl.channel('gridOut', 0);
  tl.tween(gridOut, 1, {
    at: voice.on(4, 'redo') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });

  // line 4: without the cache
  const tri = tl.channel('tri', 0);
  const t0 = voice.on(4, 'Without') - 0.05;
  tl.tween(tri, TRI.n, {
    at: t0,
    dur: voice.on(4, 'Averaged') - t0,
    ease: ease.linear,
  });
  const triName = tl.channel('triName', 0);
  tl.tween(triName, 1, {
    at: voice.on(4, 'Without') - 0.05,
    dur: 0.6,
    ease: ease.enter,
  });
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, {
    at: voice.on(4, 'about a thousand') - 0.05,
    dur: 1.0,
    ease: ease.move,
  });
  const collapse = tl.channel('collapse', 0);
  tl.tween(collapse, 1, {
    at: voice.on(4, 'quadratic') - 0.05,
    dur: 1.2,
    ease: ease.move,
  });
  const triOut = tl.channel('triOut', 0);
  tl.tween(triOut, 1, { at: voice.end(4) + 0.25, dur: 0.6, ease: ease.enter });
  const barsOut = tl.channel('barsOut', 0);
  tl.tween(barsOut, 1, { at: voice.end(4) + 0.25, dur: 0.6, ease: ease.enter });

  // line 5: one row becomes a 32-layer stack
  const slab = tl.channel('slab', 0);
  tl.tween(slab, 1, {
    at: voice.on(5, 'price') - 0.1,
    dur: 0.7,
    ease: ease.enter,
  });
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, {
    at: voice.on(5, 'price') - 0.1,
    dur: voice.on(5, 'thirty two') - voice.on(5, 'price'),
    ease: ease.move,
  });
  const layers = tl.channel('layers', 1);
  tl.tween(layers, ST.n, {
    at: voice.on(5, 'thirty two') - 0.05,
    dur: 1.1,
    ease: ease.move,
  });
  // the one row starts big in the middle; the camera pulls back as the layers stack up behind it
  const pull = tl.channel('pull', 0);
  tl.tween(pull, 1, { at: voice.on(5, 'thirty two') - 0.05, dur: 1.1, ease: ease.move });
  const f1 = tl.channel('f1', 0);
  tl.tween(f1, 1, {
    at: voice.on(5, 'thirty two') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const f2 = tl.channel('f2', 0);
  tl.tween(f2, 1, {
    at: voice.on(5, 'keys plus') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const f3 = tl.channel('f3', 0);
  tl.tween(f3, 1, {
    at: voice.on(5, 'four thousand') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const f4 = tl.channel('f4', 0);
  tl.tween(f4, 1, {
    at: voice.on(5, 'two bytes') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const kb = tl.channel('kb', 0);
  tl.tween(kb, 1, {
    at: voice.on(5, 'Five hundred') - 0.05,
    dur: 0.6,
    ease: ease.pop,
  });
  const stackOut = tl.channel('stackOut', 0);
  tl.tween(stackOut, 1, { at: voice.end(5) + 0.2, dur: 0.8, ease: ease.move });
  const plateOut = tl.channel('plateOut', 0);
  tl.tween(plateOut, 1, {
    at: voice.on(6, 'four thousand') - 0.1,
    dur: 0.6,
    ease: ease.enter,
  });
  const kbOut = tl.channel('kbOut', 0);
  tl.tween(kbOut, 1, {
    at: voice.after(6, 'gigabyte') + 0.3,
    dur: 0.5,
    ease: ease.enter,
  });

  // line 6: 2 GB, 64 GB, beside 14 GB
  const user = tl.channel('user', 0);
  tl.tween(user, 1, {
    at: voice.on(6, 'four thousand') - 0.05,
    dur: voice.after(6, 'cache') - voice.on(6, 'four thousand'),
    ease: ease.linear,
  });
  const oneUser = tl.channel('oneUser', 0);
  tl.tween(oneUser, 1, {
    at: voice.on(6, 'one user') - 0.05,
    dur: 0.5,
    ease: ease.pop,
  });
  tl.tween(oneUser, 0, {
    at: voice.after(6, 'one user') + 0.5,
    dur: 0.6,
    ease: ease.enter,
  });
  const userName = tl.channel('userName', 0);
  tl.tween(userName, 1, {
    at: voice.on(6, 'two gigabyte') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const many = tl.channel('many', 0);
  tl.tween(many, 1, {
    at: voice.on(6, 'Serve') - 0.05,
    dur: 2.2,
    ease: ease.linear,
  });
  const gb64 = tl.channel('gb64', 0);
  tl.tween(gb64, 1, {
    at: voice.on(6, 'sixty four') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const wIn = tl.channel('wIn', 0);
  tl.tween(wIn, 1, {
    at: voice.on(6, 'sixty four') + 0.3,
    dur: 1.0,
    ease: ease.enter,
  });
  const times4 = tl.channel('times4', 0);
  tl.tween(times4, 1, {
    at: voice.on(6, 'over four') - 0.05,
    dur: 0.6,
    ease: ease.pop,
  });

  // line 7: the card
  const card = tl.channel('card', 0);
  tl.tween(card, 1, {
    at: voice.on(7, 'Read') - 0.05,
    dur: 1.0,
    ease: ease.draw,
  });
  const small = tl.channel('small', 0);
  tl.tween(small, 1, {
    at: voice.on(7, 'the model') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  tl.tween(small, 0, {
    at: voice.after(7, 'block') + 0.4,
    dur: 0.5,
    ease: ease.enter,
  });
  const fills = tl.channel('fills', 0);
  tl.tween(fills, 1, {
    at: voice.on(7, 'fills') - 0.05,
    dur: 0.7,
    ease: ease.enter,
  });
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, {
    at: voice.on(7, 'caps') - 0.1,
    dur: 0.9,
    ease: ease.move,
  });
  const full = tl.channel('full', 0);
  tl.tween(full, 1, {
    at: voice.on(7, 'caps') + 0.8,
    dur: 0.4,
    ease: ease.enter,
  });

  // line 8: grouped-query attention
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.at(8) + 0.1, dur: 0.7, ease: ease.move });
  const cardPos = tl.channel<Card>('cardPos', CARD_A);
  tl.tween(cardPos, CARD_B, {
    at: voice.at(8) + 0.1,
    dur: 1.2,
    ease: ease.move,
  });
  const gqa = tl.channel('gqa', 0);
  tl.tween(gqa, 1, {
    at: voice.on(8, 'Grouped') - 0.05,
    dur: 1.4,
    ease: ease.draw,
  });
  const share = tl.channel('share', 0);
  tl.tween(share, 1, {
    at: voice.on(8, 'four query') - 0.05,
    dur: 1.4,
    ease: ease.move,
  });
  const kbBar = tl.channel('kbBar', 0);
  tl.tween(kbBar, 1, {
    at: voice.on(8, 'five hundred') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const kbShrink = tl.channel('kbShrink', 0);
  tl.tween(kbShrink, 1, {
    at: voice.on(8, 'drops') - 0.05,
    dur: 1.0,
    ease: ease.move,
  });
  const gbShrink = tl.channel('gbShrink', 0);
  tl.tween(gbShrink, 1, {
    at: voice.on(8, 'drops to sixteen') - 0.4,
    dur: 1.1,
    ease: ease.move,
  });

  // line 9: the trade; streams fill the card; next: batching
  const gqaOut = tl.channel('gqaOut', 0);
  tl.tween(gqaOut, 1, { at: voice.at(9) - 0.2, dur: 0.5, ease: ease.enter });
  const spend = tl.channel('spend', 0);
  tl.tween(spend, 1, {
    at: voice.on(9, 'spend') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const never = tl.channel('never', 0);
  tl.tween(never, 1, {
    at: voice.on(9, 'never') - 0.05,
    dur: 0.5,
    ease: ease.enter,
  });
  const streams = tl.channel('streams', 0);
  tl.tween(streams, 1, {
    at: voice.on(9, 'how many') - 0.05,
    dur: 1.8,
    ease: ease.linear,
  });
  const next = tl.channel('next', 0);
  tl.tween(next, 1, {
    at: voice.on(9, 'batching') - 0.1,
    dur: 0.9,
    ease: ease.move,
  });

  return {
    tl,
    life,
    wallIn,
    sweep,
    bill2,
    past,
    wallOut,
    query,
    heads,
    keyWhat,
    valWhat,
    machine,
    xin,
    through,
    result,
    lock,
    row0,
    rows,
    toy,
    machineOut,
    locked,
    once,
    memory,
    gridOut,
    namesOut,
    barsOut,
    plateOut,
    kbOut,
    tri,
    triName,
    bars,
    collapse,
    triOut,
    slab,
    drift,
    layers,
    pull,
    f1,
    f2,
    f3,
    f4,
    kb,
    stackOut,
    user,
    oneUser,
    userName,
    many,
    gb64,
    wIn,
    times4,
    card,
    small,
    fills,
    drop,
    full,
    lift,
    cardPos,
    gqa,
    share,
    kbBar,
    kbShrink,
    gbShrink,
    gqaOut,
    spend,
    never,
    streams,
    next,
  };
}
const scene = buildScene();

/** a cache row: key half and value half */
function CacheRow({ t, x0, x1, y, p, cell, opacity = 1, dimmed = 0 }: { t: number; x0: number; x1: number; y: number; p: number; cell: number; opacity?: number; dimmed?: number }) {
  if (opacity < 0.01) return null;
  const out: ReactNode[] = [];
  for (let j = 0; j < D; j++) {
    out.push(<rect key={`k${j}`} x={x0 + j * p} y={y} width={cell} height={cell} rx={3} fill={mix(keyFill(K01[t][j]), '#1a2230', dimmed * 0.35)} />);
    out.push(<rect key={`v${j}`} x={x1 + j * p} y={y} width={cell} height={cell} rx={3} fill={mix(valFill(V01[t][j]), '#241a0c', dimmed * 0.35)} />);
  }
  return <g opacity={opacity}>{out}</g>;
}

/** a heatmap matrix, shaded by its real values */
function Matrix({ x, y, m, color, opacity }: { x: number; y: number; m: number[][]; color: string; opacity: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 6} y={y - 6} width={D * M.p + 8} height={D * M.p + 8} rx={6} fill="none" stroke={color} strokeOpacity={0.5} strokeWidth={1.5} />
      {m.flatMap((row, i) => row.map((v, j) => <rect key={`${i}-${j}`} x={x + j * M.p} y={y + i * M.p} width={M.cell} height={M.cell} rx={2} fill={mix('#151b26', color, 0.15 + 0.85 * v)} />))}
    </g>
  );
}

function Lock({ x, y, s = 1, color = INK }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M -6 -2 v -5 a 6 6 0 0 1 12 0 v 5" fill="none" stroke={color} strokeWidth={2.4} />
      <rect x={-9} y={-2} width={18} height={14} rx={3} fill={color} />
    </g>
  );
}

/** a 0.5 GB cache tile: key half, value half */
function CacheTile({ x, y, s, opacity = 1, glow = 0 }: { x: number; y: number; s: number; opacity?: number; glow?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={s / 2} height={s} rx={3} fill={mix(KEY, '#ffffff', glow * 0.3)} />
      <rect x={x + s / 2} y={y} width={s / 2} height={s} rx={3} fill={mix(VALUE, '#ffffff', glow * 0.3)} />
      <rect x={x + 2} y={y + 2} width={s - 4} height={s * 0.18} rx={2} fill="#fff" opacity={0.18} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const wallOut = s.get(scene.wallOut);
  const machineOut = s.get(scene.machineOut);
  const gridOut = s.get(scene.gridOut);
  const triOut = s.get(scene.triOut);
  const stackOut = s.get(scene.stackOut);
  const rows = s.get(scene.rows);
  const row0 = s.get(scene.row0);
  const gridVis = (1 - gridOut) * clamp(s.get(scene.bill2));
  const nIn = Math.ceil(rows - 0.001);

  // which token the machine is computing right now
  const curT = rows < 1.001 ? 0 : Math.min(7, Math.floor(rows));
  const machineVis = s.get(scene.machine) * (1 - machineOut);
  const lockU = s.get(scene.lock);

  // line 0 geometry
  const W = { x: 60, y: 196, p: 26 };
  const ws = wallSize(W.p);
  const past = s.get(scene.past);
  const query = s.get(scene.query);

  const card = s.get(scene.cardPos);
  const P = card.p;
  const ts = P * 0.86;
  const tileXY = ([c, r]: Tile) => [card.x + c * P, card.y + r * P] as const;

  const user = s.get(scene.user);
  const many = s.get(scene.many);
  const wIn = s.get(scene.wIn);
  const gbShrink = s.get(scene.gbShrink);
  const streams = s.get(scene.streams);
  const lift = s.get(scene.lift);
  const drop = s.get(scene.drop);

  const nodes: ReactNode[] = [];

  // ───────── line 0: bill 1, the weights ─────────
  if (wallOut < 1) {
    nodes.push(
      <g key="bill1" opacity={1 - wallOut}>
        <Wall id={ID} x={W.x} y={W.y} pitch={W.p} appear={s.get(scene.wallIn)} sweep={s.get(scene.sweep) < -0.5 ? null : s.get(scene.sweep)} shimmer={life} />
        <Label x={W.x} y={W.y - 26} size={28} anchor="start" text="Bill 1: read the weights" opacity={s.get(scene.wallIn)} />
        <Label x={W.x} y={W.y + ws.h + 44} size={26} anchor="start" color={WEIGHT_HI} text="14 GB per token" opacity={s.get(scene.wallIn)} />
      </g>,
    );
  }

  // ───────── the cache grid ─────────
  if (gridVis > 0.01) {
    const frameRows = row0 < 1 ? row0 : rows;
    const frameH = Math.max(0, frameRows * G.p - (G.p - G.cell));
    const fo = clamp(frameRows * 3);
    nodes.push(
      <g key="grid" opacity={gridVis}>
        <Label x={keyX + 10} y={rowY(4) + 6} size={40} anchor="start" weight={700} text="Bill 2: the past" opacity={1 - s.get(scene.heads)} />
        <Label x={keyX + 10} y={rowY(4) + 48} size={28} anchor="start" weight={500} color={DIM} text="it grows with every token" opacity={(1 - s.get(scene.heads)) * clamp(s.get(scene.past) * 2)} />
        <Label x={keyX + (D * G.p) / 2 - 2} y={G.y - 18} size={30} color={KEY} opacity={s.get(scene.heads)}>
          keys
          <tspan fill={DIM} fontSize={22} fontWeight={500} opacity={s.get(scene.keyWhat)}>
            {' '}matched on
          </tspan>
        </Label>
        <Label x={valX + (D * G.p) / 2 - 2} y={G.y - 18} size={30} color={VALUE} opacity={s.get(scene.heads)}>
          values
          <tspan fill={DIM} fontSize={22} fontWeight={500} opacity={s.get(scene.valWhat)}>
            {' '}mixed in
          </tspan>
        </Label>
        {fo > 0.01 && (
          <g opacity={fo}>
            <rect x={keyX - 8} y={G.y - 8} width={D * G.p - (G.p - G.cell) + 16} height={frameH + 16} rx={8} fill={KEY} fillOpacity={0.05} stroke={KEY} strokeOpacity={0.5} strokeWidth={1.5} />
            <rect x={valX - 8} y={G.y - 8} width={D * G.p - (G.p - G.cell) + 16} height={frameH + 16} rx={8} fill={VALUE} fillOpacity={0.05} stroke={VALUE} strokeOpacity={0.5} strokeWidth={1.5} />
          </g>
        )}
        {Array.from({ length: 8 }, (_, t) => {
          const landed = t === 0 ? row0 : clamp(rows - t);
          const o = s.get(scene.heads) * (1 - landed) * 0.55;
          if (o < 0.01) return null;
          return (
            <g key={`ph${t}`} opacity={o}>
              <rect x={keyX} y={rowY(t) + 4} width={D * G.p - (G.p - G.cell)} height={G.cell - 8} rx={4} fill="none" stroke={KEY} strokeDasharray="5 5" strokeWidth={1.5} />
              <rect x={valX} y={rowY(t) + 4} width={D * G.p - (G.p - G.cell)} height={G.cell - 8} rx={4} fill="none" stroke={VALUE} strokeDasharray="5 5" strokeWidth={1.5} />
            </g>
          );
        })}
      </g>,
    );
    // tokens down the left, the newest one asking the past
    const tokOp = past;
    const newest = nIn >= 9 ? nIn - 1 : 8;
    for (let t = 0; t <= Math.max(8, nIn - 1); t++) {
      const isNew = t === newest;
      const show = t < 8 ? tokOp : t <= nIn - 1 ? clamp(rows - t + 1) : 0;
      if (show < 0.01) continue;
      nodes.push(<circle key={`tok${t}`} cx={tokX} cy={rowY(t) + G.cell / 2} r={isNew ? 9 : 7} fill={isNew ? '#ffffff' : '#c9d3e0'} opacity={show * gridVis * (isNew ? 1 : 0.8)} />);
    }
    // attention arcs from the newest token back to every earlier one
    const arcs = Math.max(past * (1 - span(rows, 1, 1.3)), query * (1 - span(rows, 1, 1.3)));
    if (arcs > 0.01 && gridVis > 0.01) {
      const ny = rowY(8) + G.cell / 2;
      for (let t = 0; t < 8; t++) {
        const ty = rowY(t) + G.cell / 2;
        const bulge = 26 + (8 - t) * 6;
        const len = clamp(arcs * 1.6 - t * 0.08);
        nodes.push(
          <path
            key={`arc${t}`}
            d={`M ${tokX - 9} ${ny} C ${tokX - bulge} ${ny}, ${tokX - bulge} ${ty}, ${tokX - 9} ${ty}`}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.55}
            strokeWidth={2}
            pathLength={1}
            strokeDasharray={`${len} 1`}
            opacity={gridVis}
          />,
        );
      }
    }
    // rows already in the grid
    const lockedU = s.get(scene.locked);
    const onceU = s.get(scene.once);
    for (let t = 0; t < NT; t++) {
      let u = 0;
      if (t === 0) u = row0;
      else u = clamp(rows - t);
      if (u <= 0) continue;
      const landed = u >= 0.999;
      const newest = t === nIn - 1;
      if (!landed && t <= 7) continue; // in flight: drawn by the machine below
      // rows after the run slide up from below
      const yOff = landed ? 0 : (1 - smooth(u)) * 60;
      nodes.push(<CacheRow key={`row${t}`} t={t} x0={keyX} x1={valX} y={rowY(t) + yOff} p={G.p} cell={G.cell} opacity={gridVis * (landed ? 1 : smooth(u))} dimmed={newest ? 0 : lockedU} />);
      const onceA = clamp(onceU * 2.2 - (t / NT) * 1.2);
      if (lockedU > 0.01 && !newest && landed && onceA < 1)
        nodes.push(
          <g key={`lk${t}`} opacity={lockedU * gridVis * 0.85 * (1 - onceA)}>
            <Lock x={valX + D * G.p + 14} y={rowY(t) + 12} s={0.85} color={DIM} />
          </g>,
        );
      if (onceA > 0.01 && landed) {
        const flash = Math.sin(Math.PI * onceA);
        nodes.push(<rect key={`fl${t}`} x={keyX - 4} y={rowY(t) - 2} width={valX + D * G.p - keyX - G.p + G.cell + 8} height={G.cell + 4} rx={5} fill="#ffffff" opacity={0.22 * flash * gridVis} />);
        nodes.push(
          <text key={`o${t}`} x={valX + D * G.p + 18} y={rowY(t) + G.cell / 2 + 8} textAnchor="middle" fontSize={22} fontWeight={800} fill={INK} opacity={onceA * gridVis}>
            1×
          </text>,
        );
      }
    }
    nodes.push(<Label key="real" x={(keyX + valX + D * G.p) / 2} y={G.y + 8 * G.p + 40} size={26} color={DIM} weight={500} text="the real computed values" opacity={s.get(scene.toy) * (1 - span(rows, 8.2, 8.8))} />);
  }

  // ───────── the machine: x through W_K and W_V ─────────
  if (machineVis > 0.01) {
    const xin = s.get(scene.xin);
    const through = s.get(scene.through);
    const result = s.get(scene.result);
    const flight = curT === 0 ? row0 : clamp(rows - curT);
    const xv = X01[curT];
    const pulseT = rows > 1.001 ? 1 - (rows - Math.floor(rows)) : 0;
    nodes.push(
      <g key="machine" opacity={machineVis}>
        <Label x={M.kx + (D * M.p) / 2} y={M.y - 16} size={28} color={KEY} weight={700}>
          W
          <tspan fontSize={20} dy={6}>
            K
          </tspan>
        </Label>
        <Label x={M.vx + (D * M.p) / 2} y={M.y - 16} size={28} color={VALUE} weight={700}>
          W
          <tspan fontSize={20} dy={6}>
            V
          </tspan>
        </Label>
        <Matrix x={M.kx} y={M.y} m={Wk01} color={KEY} opacity={1} />
        <Matrix x={M.vx} y={M.y} m={Wv01} color={VALUE} opacity={1} />
      </g>,
    );
    // the activation x: one row, dropping into both matrices
    if (xin > 0.01) {
      const xa = xin * (rows > 1.001 ? 0.4 + 0.6 * pulseT : 1);
      for (const [mx, col] of [
        [M.kx, KEY],
        [M.vx, VALUE],
      ] as const) {
        const yy = lerp(xRowY, M.y + (D * M.p) / 2 - M.cell / 2, smooth(through) * (rows > 1.001 ? 0 : 1));
        nodes.push(
          <g key={`x${mx}`} opacity={machineVis * xa * (1 - 0.6 * smooth(through) * (rows > 1.001 ? 0 : 1))}>
            {xv.map((v, j) => (
              <rect key={j} x={mx + j * M.p} y={yy} width={M.cell} height={M.cell} rx={3} fill={mix('#2a2f38', '#f4f6fa', 0.2 + 0.8 * v)} stroke={col} strokeOpacity={0.4} />
            ))}
          </g>,
        );
      }
      nodes.push(<Label key="xl" x={M.kx + D * M.p + 18} y={xRowY + 18} size={28} weight={700} text="x" opacity={machineVis * xin} />);
    }
    // the results: a key row and a value row, then their flight into the grid
    if (result > 0.01) {
      const showT = curT;
      const fu = smooth(flight);
      const kx0 = lerp(M.kx, keyX, fu);
      const vx0 = lerp(M.vx, valX, fu);
      const yy = lerp(resY, rowY(showT), fu);
      const p = lerp(M.p, G.p, fu);
      const c = lerp(M.cell, G.cell, fu);
      const wipe = curT === 0 && row0 < 0.01 ? result : 1;
      const out: ReactNode[] = [];
      for (let j = 0; j < D; j++) {
        if ((j + 1) / D > wipe + 0.001) continue;
        out.push(<rect key={`rk${j}`} x={kx0 + j * p} y={yy} width={c} height={c} rx={3} fill={keyFill(K01[showT][j])} />);
        out.push(<rect key={`rv${j}`} x={vx0 + j * p} y={yy} width={c} height={c} rx={3} fill={valFill(V01[showT][j])} />);
      }
      nodes.push(
        <g key="res" opacity={flight >= 0.999 && showT === 7 ? 0 : 1}>
          {out}
        </g>,
      );
      nodes.push(
        <g key="formulas" opacity={machineVis * result * (1 - s.get(scene.toy))}>
          <Label x={M.kx + (D * M.p) / 2} y={resY + 66} size={26} color={KEY} weight={600}>
            key = W
            <tspan fontSize={18} dy={5}>
              K
            </tspan>
            <tspan dy={-5}> · x</tspan>
          </Label>
          <Label x={M.vx + (D * M.p) / 2} y={resY + 66} size={26} color={VALUE} weight={600}>
            value = W
            <tspan fontSize={18} dy={5}>
              V
            </tspan>
            <tspan dy={-5}> · x</tspan>
          </Label>
        </g>,
      );
      if (lockU > 0.01)
        nodes.push(
          <g key="lock" opacity={lockU}>
            <Lock x={M.vx - 17} y={resY + 6} s={1.2 * (0.6 + 0.4 * lockU)} />
          </g>,
        );
    }
    nodes.push(<Label key="toy" x={M.kx} y={resY + 66} size={26} anchor="start" weight={600} text="a toy layer: 8 tokens, width 8" opacity={machineVis * s.get(scene.toy)} />);
  }
  // line 3's two names, on the left once the machine has gone
  if (s.get(scene.once) > 0.01 || s.get(scene.memory) > 0.01) {
    nodes.push(
      <g key="names3" opacity={1 - s.get(scene.namesOut)}>
        <Label x={290} y={220} size={36} weight={700} text="each cell" opacity={s.get(scene.once)} />
        <Label x={290} y={264} size={36} weight={700} text="computed once" opacity={s.get(scene.once)} />
        <Label x={290} y={370} size={32} weight={600} color={DIM} text="the memory of" opacity={s.get(scene.memory)} />
        <Label x={290} y={410} size={32} weight={600} color={DIM} text="the conversation" opacity={s.get(scene.memory)} />
      </g>,
    );
  }

  // ───────── line 4: the triangle of recomputation ─────────
  const tri = s.get(scene.tri);
  const barsOut = s.get(scene.barsOut);
  if (tri > 0.01 && (triOut < 1 || barsOut < 1)) {
    const col = s.get(scene.collapse);
    const cells: ReactNode[] = [];
    const nCols = Math.min(TRI.n, Math.ceil(tri));
    for (let c = 0; c < nCols; c++) {
      const a = clamp(tri - c);
      const n = c + 1;
      const x = TRI.x + c * TRI.cp;
      // the new row, kept by the cache
      cells.push(<rect key={`n${c}`} x={x} y={TRI.base - TRI.rh} width={TRI.cw} height={TRI.rh} rx={1.5} fill={VALUE} opacity={a} />);
      for (let r = 1; r < n; r++) {
        const fall = smooth(clamp(col * 1.6 - (r / n) * 0.6));
        cells.push(<rect key={`${c}-${r}`} x={x} y={TRI.base - TRI.rh - r * TRI.rp + fall * r * TRI.rp} width={TRI.cw} height={TRI.rh} rx={1.5} fill={BAD} opacity={a * 0.75 * (1 - fall)} />);
      }
    }
    const bars = s.get(scene.bars);
    const BH = 300;
    nodes.push(
      <g key="tri" opacity={1 - triOut}>
        {triOut < 1 && cells}
        <Label x={TRI.x} y={TRI.base - 230} size={32} anchor="start" weight={700} color={BAD} text="without the cache:" opacity={s.get(scene.triName) * (1 - col)} />
        <Label x={TRI.x} y={TRI.base - 192} size={28} anchor="start" weight={500} color={DIM} text="redo every row, every step" opacity={s.get(scene.triName) * (1 - col)} />
        <Label x={TRI.x} y={TRI.base + 38} size={28} anchor="start" weight={600} color={VALUE} text="with the cache: 1 new row per step" opacity={clamp(tri)} />
      </g>,
    );
    nodes.push(
      <g key="bars">
        {bars > 0.01 && barsOut < 1 && (
          <g opacity={clamp(bars * 2) * (1 - barsOut)}>
            <line x1={880} x2={1200} y1={TRI.base} y2={TRI.base} stroke={DIM} strokeOpacity={0.5} strokeWidth={2} />
            <rect x={900} y={TRI.base - BH * smooth(bars)} width={110} height={BH * smooth(bars)} rx={4} fill={BAD} opacity={0.85} />
            <rect x={1060} y={TRI.base - Math.max(3, (BH / 1024.5) * smooth(bars))} width={110} height={Math.max(3, (BH / 1024.5) * smooth(bars))} fill={VALUE} />
            <Label x={955} y={TRI.base - BH - 52} size={40} weight={800} color={BAD} text="about 1,000" opacity={span(bars, 0.5, 1)} />
            <Label x={955} y={TRI.base - BH - 18} size={24} weight={500} color={DIM} text="rows per step, without" opacity={span(bars, 0.5, 1)} />
            <Label x={1115} y={TRI.base - 52} size={40} weight={800} color={VALUE} text="1" opacity={span(bars, 0.5, 1)} />
            <Label x={1115} y={TRI.base - 18} size={24} weight={500} color={DIM} text="row, with" opacity={span(bars, 0.5, 1)} />
          </g>
        )}
      </g>,
    );
  }

  // ───────── line 5: one row → a 32-layer stack of plates ─────────
  const slab = s.get(scene.slab);
  const plateOut = s.get(scene.plateOut);
  const kbOut = s.get(scene.kbOut);
  if (slab > 0.01 && kbOut < 1) {
    const L = s.get(scene.layers);
    const out: ReactNode[] = [];
    const n = Math.ceil(L);
    const so = smooth(stackOut);
    const lift0 = (1 - smooth(s.get(scene.drift))) * 40;
    for (let i = 0; i < n; i++) {
      const a = clamp(L - i);
      const y = ST.y + lift0 - i * ST.step * smooth(a);
      const top = i === n - 1;
      for (const [hx, col, deep] of [
        [0, KEY, '#3b4d68'],
        [ST.half + ST.gap, VALUE, '#7a5414'],
      ] as const) {
        const X0 = ST.x + hx;
        out.push(
          <polygon
            key={`t${i}-${hx}`}
            points={`${X0},${y} ${X0 + ST.dx},${y + ST.dy} ${X0 + ST.half + ST.dx},${y + ST.dy} ${X0 + ST.half},${y}`}
            fill={top ? col : deep}
            opacity={a * (top ? 0.95 : 0.9)}
            stroke={col}
            strokeOpacity={0.6}
            strokeWidth={1}
          />,
        );
        out.push(<rect key={`f${i}-${hx}`} x={X0} y={y} width={ST.half} height={ST.th} fill={col} opacity={a} />);
        out.push(<polygon key={`s${i}-${hx}`} points={`${X0 + ST.half},${y} ${X0 + ST.half + ST.dx},${y + ST.dy} ${X0 + ST.half + ST.dx},${y + ST.dy + ST.th} ${X0 + ST.half},${y + ST.th}`} fill={deep} opacity={a} />);
      }
    }
    const kbU = s.get(scene.kb);
    const fx = 860;
    const topY = ST.y - (ST.n - 1) * ST.step;
    const pull = smooth(s.get(scene.pull));
    const scx = ST.x + (2 * ST.half + ST.gap + ST.dx) / 2;
    const scy = ST.y + ST.dy / 2;
    const sk = lerp(1.7, 1, pull);
    const stx = lerp(640, scx, pull);
    const sty = lerp(330, scy, pull);
    nodes.push(
      <g key="stack">
        <g opacity={slab * (1 - plateOut)} transform={`translate(${stx} ${sty}) scale(${sk}) translate(${-scx} ${-scy})`}>
          {out}
          <Label x={ST.x + ST.half / 2} y={ST.y + lift0 + 48} size={28} color={KEY} text="keys" />
          <Label x={ST.x + ST.half * 1.5 + ST.gap} y={ST.y + lift0 + 48} size={28} color={VALUE} text="values" />
        </g>
        <g opacity={1 - so}>
          <Label x={lerp(640, ST.x + ST.half + ST.gap / 2, pull)} y={lerp(180, ST.y - 90, pull)} size={34} weight={600} text="one token, one layer" opacity={slab * (1 - s.get(scene.f1))} />
          {s.get(scene.f3) > 0.01 && (
            <g opacity={s.get(scene.f3)}>
              <line x1={ST.x} x2={ST.x + ST.half} y1={ST.y + 66} y2={ST.y + 66} stroke={KEY} strokeWidth={2} />
              <line x1={ST.x} x2={ST.x} y1={ST.y + 60} y2={ST.y + 72} stroke={KEY} strokeWidth={2} />
              <line x1={ST.x + ST.half} x2={ST.x + ST.half} y1={ST.y + 60} y2={ST.y + 72} stroke={KEY} strokeWidth={2} />
            </g>
          )}
          {s.get(scene.f1) > 0.01 && (
            <g opacity={s.get(scene.f1)}>
              <path d={`M ${ST.x - 18} ${ST.y + ST.th} h -10 V ${topY} h 10`} fill="none" stroke={INK} strokeWidth={2.5} />
            </g>
          )}
          <Label x={fx} y={170} size={34} anchor="start" weight={700} text="32 layers" opacity={s.get(scene.f1)} />
          <Label x={fx} y={218} size={34} anchor="start" weight={700} opacity={s.get(scene.f2)}>
            × 2{' '}
            <tspan fill={DIM} fontSize={26} fontWeight={500}>
              keys + values
            </tspan>
          </Label>
          <Label x={fx} y={266} size={34} anchor="start" weight={700} opacity={s.get(scene.f3)}>
            × 4,096{' '}
            <tspan fill={DIM} fontSize={26} fontWeight={500}>
              wide
            </tspan>
          </Label>
          <Label x={fx} y={314} size={34} anchor="start" weight={700} opacity={s.get(scene.f4)}>
            × 2 bytes
          </Label>
        </g>
        <Label x={fx} y={420} size={104} anchor="start" weight={800} color={VALUE} text="512 KB" opacity={kbU * (1 - kbOut)} />
        <Label x={fx + 4} y={462} size={30} anchor="start" weight={500} color={DIM} text="per token" opacity={kbU * (1 - kbOut)} />
      </g>,
    );
  }

  // ───────── lines 6–9: tiles of 0.5 GB ─────────
  if (user > 0.01) {
    // the first conversation builds up big, from 512 KB slivers, then shrinks into its place with the others
    const BX = 380;
    const BY = 118;
    const BP = 132;
    const BT = 124;
    const flyU = (b: number) => smooth(clamp(many * 1.8 - (b / 32) * 0.8));
    const userXY = (b: number, k: number): [number, number, number] => {
      const [tx, ty] = tileXY(blocks[b][k]);
      const local = blocks[b][k][0] - blocks[b][0][0];
      const localY = blocks[b][k][1] - blocks[b][0][1];
      const u = flyU(b);
      return [lerp(BX + local * BP, tx, u), lerp(BY + localY * BP, ty, u), lerp(BT, ts, u)];
    };
    const tiles: ReactNode[] = [];
    const nUsers = many > 0 ? 32 : 1;
    const fillH = smooth(user);
    for (let b = 0; b < nUsers; b++) {
      if (b > 0 && clamp(many * 1.8 - (b / 32) * 0.8) <= 0) continue;
      for (let k = 0; k < 4; k++) {
        const [x, y, sz] = userXY(b, k);
        const keep = k === 0 ? 1 : 1 - smooth(gbShrink);
        if (b === 0 && many <= 0) {
          // filled from the bottom as slivers stack up: rows 1 then 0
          const row = blocks[0][k][1] - blocks[0][0][1];
          const f = clamp(fillH * 2 - (1 - row));
          if (f <= 0) continue;
          tiles.push(
            <g key={`u${b}-${k}`}>
              <rect x={x} y={y + sz * (1 - f)} width={sz / 2} height={sz * f} rx={4} fill={KEY} />
              <rect x={x + sz / 2} y={y + sz * (1 - f)} width={sz / 2} height={sz * f} rx={4} fill={VALUE} />
            </g>,
          );
          continue;
        }
        tiles.push(<CacheTile key={`u${b}-${k}`} x={x} y={y} s={sz} opacity={keep} glow={s.get(scene.fills) * (1 - s.get(scene.gbShrink))} />);
      }
    }
    // slivers: each line one token's 512 KB, stacking up into the conversation
    if (many <= 0 && user < 1) {
      const lineY = BY + BP + BT - fillH * (BP + BT);
      tiles.push(
        <g key="sliver">
          <rect x={BX - 6} y={lineY - 4} width={BP + BT + 12} height={8} rx={3} fill="#ffffff" opacity={0.9} />
        </g>,
      );
    }
    if (many <= 0)
      for (let i = 1; i < 16; i++) {
        const yy = BY + BP + BT - (i / 16) * (BP + BT);
        if (i / 16 > fillH) break;
        tiles.push(<line key={`sl${i}`} x1={BX} x2={BX + BP + BT} y1={yy} y2={yy} stroke="#0b0f16" strokeOpacity={0.35} strokeWidth={1.5} />);
      }
    const gx0 = card.x;
    const gy0 = card.y;
    const cw = 20 * P - (P - ts);
    const ch = 8 * P - (P - ts);
    const cardU = s.get(scene.card);
    const full = s.get(scene.full) * (1 - lift);
    // ghosts of freed tiles, then stream tiles filling them
    if (gbShrink > 0.01) {
      freed.forEach((t, i) => {
        if (i >= 96) return;
        const [x, y] = tileXY(t);
        tiles.push(<rect key={`g${i}`} x={x + 1} y={y + 1} width={ts - 2} height={ts - 2} rx={3} fill="none" stroke={VALUE} strokeOpacity={0.45 * smooth(gbShrink)} strokeDasharray="4 4" strokeWidth={1.5} />);
      });
    }
    if (streams > 0.01) {
      freedOrder.forEach((t, i) => {
        const a = clamp(streams * 1.5 - (i / freedOrder.length) * 1.0);
        if (a <= 0) return;
        const [x, y] = tileXY(t);
        tiles.push(<rect key={`st${i}`} x={x + 2} y={y + 2 - (1 - smooth(a)) * 40} width={ts - 4} height={ts - 4} rx={4} fill={STREAM[i % STREAM.length]} opacity={smooth(a) * 0.95} />);
      });
    }
    // the 33rd conversation drops into the last 2 GB
    if (drop > 0.01 && lift < 1) {
      GAP_BLOCK.forEach((t, k) => {
        const [x, y] = tileXY(t);
        const yy = lerp(y - 220, y, smooth(drop));
        tiles.push(<CacheTile key={`d${k}`} x={x} y={yy} s={ts} opacity={clamp(drop * 4) * (1 - lift)} />);
      });
    }
    // the weights: 14 GB, the same wall in its 7 × 4 block of tiles
    const wP = P;
    nodes.push(
      <g key="tiles">
        {cardU > 0.01 && (
          <rect
            x={gx0 - 12}
            y={gy0 - 12}
            width={cw + 24}
            height={ch + 24}
            rx={12}
            fill="#0e1420"
            fillOpacity={0.6 * cardU}
            stroke={mix('#8ea3c0', BAD, full)}
            strokeWidth={2.5 + full * 2}
            pathLength={1}
            strokeDasharray={`${cardU} 1`}
          />
        )}
        {wIn > 0.01 && (
          <g opacity={wIn} transform={`translate(0 ${(1 - smooth(wIn)) * -40})`}>
            <Wall id={ID} x={gx0} y={gy0} pitch={wP} cols={7} rows={4} shimmer={life} lit={s.get(scene.small) * 0.6} />
          </g>
        )}
        {tiles}
      </g>,
    );
    // names
    const topY = gy0 - 30;
    const u64 = s.get(scene.gb64);
    nodes.push(
      <g key="names6">
        <Label x={BX + BP + BT + 32} y={BY + 110} size={44} anchor="start" weight={800} opacity={s.get(scene.userName) * (1 - span(many, 0, 0.3))}>
          1 user: <tspan fill={VALUE}>2 GB</tspan>
        </Label>
        <Label x={BX + BP + BT + 32} y={BY + 150} size={28} anchor="start" weight={500} color={DIM} text="4,096 tokens × 512 KB" opacity={clamp(user * 3) * (1 - span(many, 0, 0.3))} />
        {s.get(scene.oneUser) > 0.01 && <rect x={BX - 14} y={BY - 14} width={BP + BT + 28} height={BP + BT + 28} rx={12} fill="none" stroke={INK} strokeWidth={3} opacity={s.get(scene.oneUser)} />}
        <Label x={tileXY(blocks[0][0])[0]} y={topY} size={26} anchor="start" weight={600} opacity={span(many, 0.5, 1) * (1 - lift)}>
          1 user: <tspan fill={VALUE}>2 GB</tspan>
        </Label>
        <Label x={gx0 + cw} y={topY} size={28} anchor="end" weight={700} opacity={u64}>
          32 users: <tspan fill={VALUE}>{gbShrink > 0.5 ? '64 → 16 GB' : '64 GB'}</tspan>
        </Label>
        <Label x={gx0} y={topY} size={26} anchor="start" weight={600} opacity={wIn}>
          weights: <tspan fill={WEIGHT_HI}>14 GB</tspan>
        </Label>
        <Label x={640} y={gy0 + ch + 56} size={40} weight={800} opacity={s.get(scene.times4) * (1 - clamp(s.get(scene.card) * 3))}>
          over 4×{' '}
          <tspan fill={DIM} fontSize={30} fontWeight={600}>
            the weights: 64 ÷ 14
          </tspan>
        </Label>
        <Label x={gx0} y={gy0 + ch + 52} size={28} anchor="start" weight={700} opacity={span(cardU, 0.4, 1) * (1 - lift)} text="80 GB card" />
        <Label x={gx0 + cw} y={gy0 + ch + 52} size={28} anchor="end" weight={600} opacity={s.get(scene.fills) * (1 - lift) * (1 - clamp(full * 2))}>
          14 + 64: about 78 of 80 GB
        </Label>
        <Label x={gx0 + cw} y={gy0 + ch + 52} size={28} anchor="end" weight={700} color={BAD} opacity={clamp(full * 2 - 1)} text="full: 33 users at most" />
      </g>,
    );
  }

  // ───────── line 8: grouped-query attention ─────────
  const gqa = s.get(scene.gqa) * (1 - s.get(scene.gqaOut));
  if (gqa > 0.01) {
    const share = smooth(s.get(scene.share));
    const qx = 250;
    const qy = 462;
    const kvX = 420;
    const parts: ReactNode[] = [];
    for (let i = 0; i < 4; i++) {
      const y = qy - 36 + i * 24;
      parts.push(<circle key={`q${i}`} cx={qx} cy={y} r={9} fill="#e6ecf5" opacity={gqa} />);
      parts.push(
        <path
          key={`ql${i}`}
          d={`M ${qx + 10} ${y} C ${qx + 80} ${y}, ${kvX - 80} ${qy}, ${kvX - 6} ${qy}`}
          fill="none"
          stroke="#e6ecf5"
          strokeOpacity={0.5}
          strokeWidth={2}
          pathLength={1}
          strokeDasharray={`${share} 1`}
        />,
      );
    }
    parts.push(<rect key="kvk" x={kvX} y={qy - 14} width={36} height={28} rx={4} fill={KEY} opacity={share} />);
    parts.push(<rect key="kvv" x={kvX + 36} y={qy - 14} width={36} height={28} rx={4} fill={VALUE} opacity={share} />);
    nodes.push(
      <g key="gqa">
        {parts}
        <Label x={qx - 22} y={qy + 10} size={26} anchor="end" weight={600} text="4 query heads" opacity={gqa} />
        <Label x={kvX + 88} y={qy + 10} size={26} anchor="start" weight={600} text="→ 1 KV head" opacity={share} />
      </g>,
    );
  }
  const kbBar = s.get(scene.kbBar);
  if (kbBar > 0.01) {
    const k = smooth(s.get(scene.kbShrink));
    const bw = lerp(240, 60, k);
    const bx = 1040 - 240;
    nodes.push(
      <g key="kbbar" opacity={kbBar}>
        <rect x={bx} y={420} width={240} height={14} rx={3} fill="none" stroke={VALUE} strokeOpacity={0.5 * k} strokeDasharray="5 4" />
        <rect x={bx} y={420} width={bw / 2} height={14} rx={3} fill={KEY} />
        <rect x={bx + bw / 2} y={420} width={bw / 2} height={14} rx={3} fill={VALUE} />
        <Label x={1040} y={474} size={30} anchor="end" weight={700}>
          {k > 0.5 ? (
            <>
              <tspan fill={DIM}>512 → </tspan>128 KB
            </>
          ) : (
            '512 KB'
          )}
          <tspan fill={DIM} fontSize={24} fontWeight={500}>
            {' '}
            per token
          </tspan>
        </Label>
      </g>,
    );
  }

  // ───────── line 9 ─────────
  const spend = s.get(scene.spend);
  if (spend > 0.01) {
    nodes.push(
      <g key="trade">
        <Label x={280} y={444} size={30} anchor="start" weight={700} color={VALUE} text="memory spent," opacity={spend} />
        <Label x={280} y={480} size={30} anchor="start" weight={700} color={INK} text="past never redone" opacity={s.get(scene.never)} />
      </g>,
    );
  }
  const next = s.get(scene.next);
  if (next > 0.01) {
    const ax0 = card.x + 20 * P + 14;
    const ax = lerp(ax0, 1110, smooth(next));
    nodes.push(
      <g key="next">
        <line x1={ax0} x2={ax} y1={240} y2={240} stroke={READ} strokeWidth={4} strokeLinecap="round" />
        <polygon points={`${ax},${228} ${ax + 16},${240} ${ax},${252}`} fill={READ} />
        <g opacity={span(next, 0.5, 1)}>
          <AttackIcon kind="batching" x={1150} y={200} s={1.3} />
          <Label x={1150} y={300} size={28} weight={700} text="next:" />
          <Label x={1150} y={336} size={28} weight={700} text="batching" />
        </g>
      </g>,
    );
  }

  return (
    <g>
      <defs>
        <WallDefs id={ID} />
      </defs>
      {nodes}
    </g>
  );
}

export const vizScene = () => scene;

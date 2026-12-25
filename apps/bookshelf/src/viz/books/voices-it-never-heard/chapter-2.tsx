// Voices It Never Heard, chapter 2: each maker leaves its own marks; a swatch on the ring's wall (what it has met)
// lets it catch that maker. Two named rings of the same design, fed different data, are scored on the same clips
// (19% against 7%); three named head-to-head rows give 2.4–4.6×; on one scale, data swings the error far more than
// the final-call part or the training tricks; and two readings remain: more hours, or more kinds.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  CastDefs,
  DIM,
  DotGrid,
  FAKE,
  INK,
  KindsDefs,
  Knob,
  Label,
  MAKERS,
  Passes,
  REAL,
  RING,
  Ribbon,
  Ring,
  SLOTS,
  Swatch,
  VARIED,
  VerdictTag,
  clamp,
  grainPoints,
  kindTint,
  passView,
  lerp,
  markPath,
  ringGeo,
  slotCenter,
  smooth,
  span,
  stag,
  verdictAt,
  verdictY,
} from './cast';
import type { Pass, Tile } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'voices-it-never-heard-2';
const D = voice.duration;
const THETA2 = (44 * Math.PI) / 180;

// ── lines 0–1: two makers and their fingerprints, and the one ring ──
const RY0 = 310;
const A = { x: 260, y: 180, w: 340, h: 58, maker: 2, seed: 51 };
const B = { x: 260, y: 390, w: 340, h: 58, maker: 7, seed: 52 };
const SW_X = 580;
const SW = 104;
const A_PTS = grainPoints(A.x, A.y, A.w, A.h, A.seed);
const A_DST = A_PTS.map((_, j) => {
  const n = Math.ceil(Math.sqrt(A_PTS.length));
  const c = j % n;
  const r = Math.floor(j / n);
  const step = (SW - 16) / (n - 1);
  return [SW_X - SW / 2 + 8 + c * step, A.y - SW / 2 + 8 + r * step] as [number, number];
});
const SLOT_A = 19;
const RING0_X = 930;
const SPEED = 330;
const tCatch = voice.on(1, 'catches');
const tMiss = voice.on(1, 'can miss');
const aGo = tCatch - (RING0_X - A.x) / SPEED;
const bGo = tMiss - (RING0_X - B.x) / SPEED;

// ── lines 2–4: two rings of the same design side by side, scored on the same stream of clips ──
const PY = 225;
const PK = 0.52;
const LX = 390;
const RX2 = 890;
const STACK = { x: 112, n: 8 };
const HEAP_BASE = 100;
const GRID_GAP = 13;
const GRID_Y = 384;
const CLIP_SPEED = 520;
// the same nine clips go through both rings: the released one gets two wrong, the authors' copy one
const streamOf = (t0: number, t1: number, seed: number, lWrong: number[], rWrong: number[], toX: number) => {
  const n = 9;
  const l: Pass[] = [];
  const r: Pass[] = [];
  for (let i = 0; i < n; i++) {
    const isReal = i % 3 === 0;
    const tL = t0 + ((t1 - t0) * i) / (n - 1);
    const base = {
      kind: (isReal ? 'real' : (i * 3 + seed) % MAKERS) as Pass['kind'],
      quiet: true,
      w: 120,
      h: 20,
      speed: CLIP_SPEED,
      from: STACK.x,
      to: toX,
      seed: seed + i,
    };
    const lw = lWrong.includes(i);
    const rw = rWrong.includes(i);
    l.push({ ...base, t: tL, verdict: isReal !== lw ? 'real' : 'fake', wrong: lw });
    r.push({ ...base, t: tL + (RX2 - LX) / CLIP_SPEED, verdict: isReal !== rw ? 'real' : 'fake', wrong: rw });
  }
  return { l, r };
};
// line 3: only the released ring is trained yet, so its clips fade before the second ring
const S3 = streamOf(voice.on(3, 'paper') - 0.2, voice.on(3, '19') - 0.15, 60, [2, 6], [], 660);
// line 4: the same clips go through both; timed so they cross the authors' copy before "7 percent"
const S4 = streamOf(
  voice.on(4, 'Its error') - 1.2 - (RX2 - LX) / CLIP_SPEED,
  voice.on(4, '7') - 0.15 - (RX2 - LX) / CLIP_SPEED,
  60,
  [2, 6],
  [5],
  1180,
);
const L_PASSES = [...S3.l, ...S4.l];
const R_PASSES = S4.r;

// ── lines 5–6: three named head-to-head rows, built from the paper's table ──
const ROW_Y = [178, 292, 406];
const ROW_K = 0.22;
const ROW_LX = 575;
const ROW_RX = 765;
const RATIO_X = 1080;
const ROWS = [
  { name: 'Wav2Vec2-AASIST', from: '18.93%', to: '7.31%', ratio: '2.6×', tag: 'same design', seen: [19] },
  { name: 'XLSR+SLS', from: '16.29%', to: '6.77%', ratio: '2.4×', tag: 'looser', seen: [16, 25] },
  { name: 'AI4TRUST 300M', from: '30.81%', to: '6.77%', ratio: '4.6×', tag: 'looser', seen: [22] },
];

// ── line 7: three needles on one scale, in points of error ──
const BIG = { x: 320, y: 300, k: 0.85 };
const SC_X0 = 640;
const SC_U = 46;
const scX = (v: number) => SC_X0 + v * SC_U;
const BARS = [
  { name: 'final call', y: 180, w: 119 },
  { name: 'training tricks off', y: 282, w: 236 },
  { name: 'data', y: 384, w: 63 },
];
const AXIS_Y = 440;

// ── line 8: two readings ──
const SPLIT_LX = 350;
const SPLIT_RX = 935;
const SPLIT_K = 0.78;
const HOURS: Tile[] = Array.from({ length: SLOTS }, (_, k) => ({ k, maker: 1, a: 1, pat: `h${(k * 2 + Math.floor(k / 3)) % 3}` }));
const KINDS: Tile[] = Array.from({ length: SLOTS }, (_, k) => ({ k, maker: k % MAKERS, a: 1, pat: `k${k}`, tint: kindTint(k) }));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — marks, fingerprints, one per maker
  const aIn = ch('aIn');
  const glow = ch('glow');
  const lift = ch('lift');
  const swA = ch('swA');
  const bIn = ch('bIn');
  const swB = ch('swB');
  tl.tween(aIn, 1, { at: 0, dur: 1.4, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.on(0, 'marks') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(0, 'fingerprints') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(swA, 1, { at: voice.on(0, 'fingerprints') + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(glow, 0, { at: voice.on(0, 'fingerprints') + 1.2, dur: 0.8, ease: ease.enter });
  tl.tween(bIn, 1, { at: voice.on(0, 'one set') - 0.4, dur: 0.9, ease: ease.enter });
  tl.tween(swB, 1, { at: voice.on(0, 'each kind') - 0.05, dur: 0.6, ease: ease.pop });

  // 1 — the swatch is pinned to the wall: what it has met. Met: caught; new: missed
  const pin = ch('pin');
  const swBOut = ch('swBOut');
  const laneA = ch('laneA');
  const laneB = ch('laneB');
  const metLbl = ch('metLbl');
  const caughtLbl = ch('caughtLbl');
  const missLbl = ch('missLbl');
  tl.tween(pin, 1, { at: voice.on(1, 'spot') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(swBOut, 1, { at: voice.on(1, 'spot'), dur: 0.8, ease: ease.move });
  tl.tween(metLbl, 1, { at: voice.on(1, 'has met') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(laneA, 1, { at: aGo - 0.9, dur: 0.9, ease: ease.move });
  tl.tween(laneB, 1, { at: bGo - 0.9, dur: 0.9, ease: ease.move });
  tl.tween(caughtLbl, 1, { at: tCatch + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(missLbl, 1, { at: voice.on(1, 'new to it'), dur: 0.5, ease: ease.enter });

  // 2 — same design (one ring becomes two); different piles; same clips
  const clear1 = ch('clear1');
  const toPair = ch('toPair');
  const split2 = ch('split2');
  const sameLbl = ch('sameLbl');
  const heaps = ch('heaps');
  const stack = ch('stack');
  tl.tween(clear1, 1, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  tl.tween(toPair, 1, { at: voice.on(2, 'theory') - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(split2, 1, { at: voice.on(2, 'same design') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(sameLbl, 1, { at: voice.on(2, 'same design'), dur: 0.6, ease: ease.enter });
  tl.tween(heaps, 1, { at: voice.on(2, 'different piles') - 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(stack, 1, { at: voice.on(2, 'same clips') - 0.1, dur: 0.6, ease: ease.enter });

  // 3 — the released one, named; the classic set pours in as one swatch; 19%
  const nameL = ch('nameL');
  const pourS = ch('pourS');
  const classicLbl = ch('classicLbl');
  const gridL = ch('gridL');
  const redL = ch('redL');
  const n19 = ch('n19');
  tl.tween(sameLbl, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(nameL, 1, { at: voice.on(3, 'Wav2Vec2') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(pourS, 1, { at: voice.on(3, 'classic') - 0.15, dur: 1.2, ease: ease.move });
  tl.tween(classicLbl, 1, { at: voice.on(3, 'classic') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(gridL, 1, { at: S3.l[0].t - 0.1, dur: voice.on(3, '19') - S3.l[0].t, ease: ease.linear });
  tl.tween(redL, 19, { at: voice.on(3, '19') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(n19, 1, { at: voice.on(3, '19') - 0.05, dur: 0.6, ease: ease.pop });

  // 4 — the authors' copy, named; 26,000 hours flood its wall; more training tricks; 7%
  const nameR = ch('nameR');
  const pourB = ch('pourB');
  const flood = ch('flood');
  const hoursLbl = ch('hoursLbl');
  const tricks = ch('tricks');
  const gridR = ch('gridR');
  const redR = ch('redR');
  const n7 = ch('n7');
  tl.tween(nameR, 1, { at: voice.on(4, 'authors') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(pourB, 1, { at: voice.on(4, '26,000') - 0.25, dur: 1.2, ease: ease.move });
  tl.tween(flood, 1, { at: voice.on(4, '26,000') - 0.05, dur: 1.5, ease: ease.move });
  tl.tween(hoursLbl, 1, { at: voice.on(4, '26,000') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(tricks, 1, { at: voice.on(4, 'more training') - 0.05, dur: 0.7, ease: ease.pop });
  tl.tween(gridR, 1, { at: R_PASSES[0].t - 0.1, dur: voice.on(4, '7') - R_PASSES[0].t, ease: ease.linear });
  tl.tween(redR, 7, { at: voice.on(4, '7') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(n7, 1, { at: voice.on(4, '7') - 0.05, dur: 0.6, ease: ease.pop });

  // 5 — the pair becomes the first of three named rows; each row's ratio; 2.4 to 4.6 times
  const rows = ch('rows');
  const rowIn = ch('rowIn');
  const r24 = ch('r24');
  const r46 = ch('r46');
  tl.tween(rows, 1, { at: voice.at(5) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(rowIn, 1, { at: voice.on(5, 'three') - 0.05, dur: 1.2, ease: ease.enter });
  tl.tween(r24, 1, { at: voice.on(5, '2.4') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(r46, 1, { at: voice.on(5, '4.6') - 0.05, dur: 0.5, ease: ease.pop });

  // 6 — one row is the very same design; the other two share only part of it: looser
  const sameOne = ch('sameOne');
  const morph = ch('morph');
  const looser = ch('looser');
  tl.tween(sameOne, 1, { at: voice.on(6, 'very same') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(morph, 1, { at: voice.on(6, 'share') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(looser, 1, { at: voice.on(6, 'looser') - 0.05, dur: 0.5, ease: ease.pop });

  // 7 — three needles on one scale
  const back = ch('back');
  const axis = ch('axis');
  const bar = [ch('bar0'), ch('bar1'), ch('bar2')];
  const val4 = ch('val4');
  const val10 = ch('val10');
  tl.tween(back, 1, { at: voice.on(7, 'swings') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(axis, 1, { at: voice.on(7, 'swings') + 0.2, dur: 1.0, ease: ease.draw });
  tl.tween(bar[0], 1, { at: voice.on(7, 'final call') - 0.05, dur: 0.9, ease: ease.pop });
  tl.tween(bar[1], 1, { at: voice.on(7, 'switching') - 0.05, dur: 0.9, ease: ease.pop });
  tl.tween(val4, 1, { at: voice.on(7, '4') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bar[2], 1, { at: voice.on(7, 'Changing') - 0.05, dur: 1.3, ease: ease.pop });
  tl.tween(val10, 1, { at: voice.on(7, '10') - 0.05, dur: 0.5, ease: ease.enter });

  // 8 — "mostly a data effect"; two readings: more hours, more kinds
  const dataGlow = ch('dataGlow');
  const barsOut = ch('barsOut');
  const floodOut = ch('floodOut');
  const split = ch('split');
  const hours = ch('hours');
  const kinds = ch('kinds');
  const apart = ch('apart');
  tl.tween(dataGlow, 1, { at: voice.on(8, 'data') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(barsOut, 1, { at: voice.on(8, 'Two') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(floodOut, 1, { at: voice.on(8, 'Two'), dur: 0.5, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(8, 'Two readings') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(hours, 1, { at: voice.on(8, 'more hours') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(kinds, 1, { at: voice.on(8, 'more kinds') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(apart, 1, { at: voice.on(8, 'pulls') - 0.05, dur: 0.9, ease: ease.move });

  return {
    tl, clock, aIn, glow, lift, swA, bIn, swB, pin, swBOut, laneA, laneB, metLbl, caughtLbl, missLbl,
    clear1, toPair, split2, sameLbl, heaps, stack, nameL, pourS, classicLbl, gridL, redL, n19,
    nameR, pourB, flood, hoursLbl, tricks, gridR, redR, n7, rows, rowIn, r24, r46, sameOne, morph, looser,
    back, axis, bar, val4, val10, dataGlow, barsOut, floodOut, split, hours, kinds, apart,
  };
}
const scene = buildScene();

/** The stream's clips whose middle is between x0 and x1, so each is drawn inside the ring it is passing through. */
const MID_X = (LX + RX2) / 2;
function ClipsIn({ passes, clock, phase, x0, x1 }: { passes: Pass[]; clock: number; phase: number; x0: number; x1: number }) {
  return (
    <>
      {passes.map((p, i) => {
        const pv = passView(p, clock, LX);
        if (!pv || pv.x < x0 || pv.x >= x1) return null;
        return <Ribbon key={i} x={pv.x} y={0} w={p.w} h={p.h} kind={p.kind} seed={p.seed ?? i} phase={phase + i * 0.37} opacity={pv.opacity} />;
      })}
    </>
  );
}

/** A small arrow from released to authors' copy, in a row. */
function Arrow({ x0, x1, y, opacity }: { x0: number; x1: number; y: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} stroke={DIM} strokeWidth={2.5} strokeLinecap="round" fill="none">
      <line x1={x0} y1={y} x2={x1} y2={y} />
      <path d={`M${x1 - 10},${y - 7}L${x1},${y}L${x1 - 10},${y + 7}`} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const v = (c: ChannelRef<number>) => s.get(c);
  const clock = v(S.clock);
  const phase = clock * 0.9;
  const theta = THETA2 + 0.04 * Math.sin(clock * 0.31);
  const geo0 = ringGeo(theta);

  // ── where the rings are ──
  const toPair = smooth(v(S.toPair));
  const split2 = smooth(v(S.split2));
  const rows = smooth(v(S.rows));
  const back = smooth(v(S.back));
  const split = smooth(v(S.split));
  const apart = smooth(v(S.apart));
  // the main ring: alone (lines 0–1), centred and shrunk (line 2), then it is the released one (left)
  const mainX = lerp(RING0_X, 640, toPair);
  const mainY = lerp(RY0, PY, toPair);
  const mainK = lerp(1, PK, toPair);
  // the released ring and the authors' copy
  const lx = lerp(lerp(mainX, LX, split2), ROW_LX, rows);
  const ly = lerp(mainY, ROW_Y[0], rows);
  const lk = lerp(mainK, ROW_K, rows);
  const rxP = lerp(lerp(mainX, RX2, split2), ROW_RX, rows);
  const ryP = lerp(mainY, ROW_Y[0], rows);
  const rkP = lerp(mainK, ROW_K, rows);
  // line 7: the authors' copy comes back big; line 8: it is the left half of the split, and a second ring appears
  const rx = lerp(lerp(rxP, BIG.x, back), SPLIT_LX - 30 * apart, split);
  const ry = lerp(lerp(ryP, BIG.y, back), BIG.y, split);
  const rk = lerp(lerp(rkP, BIG.k, back), SPLIT_K, split);
  const sx = lerp(BIG.x, SPLIT_RX + 30 * apart, split);

  // ── what each ring has met ──
  const pin = v(S.pin);
  const clear1 = v(S.clear1);
  const pourS = v(S.pourS);
  const flood = v(S.flood);
  const floodOut = v(S.floodOut);
  const hours = v(S.hours);
  const kinds = v(S.kinds);

  const vL = verdictAt(L_PASSES, clock);
  const vR = verdictAt(R_PASSES, clock);
  const v0 = verdictAt([{ t: tCatch, kind: A.maker, verdict: 'fake' }, { t: tMiss, kind: B.maker, verdict: null, wrong: true }], clock);

  // lines 0–1: the pinned swatch on the main ring; it is cleared when the ring becomes two
  const mainTiles: Tile[] = [];
  if (pin > 0.85 && clear1 < 1) {
    const catchGlow = Math.max(0, 1 - Math.abs(clock - tCatch - 0.2) / 0.7);
    mainTiles.push({ k: SLOT_A, maker: A.maker, a: clamp((pin - 0.85) / 0.15) * (1 - clear1), lit: Math.max(0.4, catchGlow) });
  }
  const swatchLand = smooth(span(pourS, 0.75, 1));
  const lTiles: Tile[] = swatchLand > 0 ? [{ k: SLOT_A, maker: 1, a: swatchLand, lit: 0.35 + 0.3 * Math.max(0, Math.sin(clock * 1.6)) }] : [];
  const rTiles: Tile[] =
    split > 0.5
      ? HOURS.map((t, i) => ({ ...t, a: stag(hours, i, SLOTS, 12), lit: 0.12 }))
      : flood > 0
        ? VARIED.map((t, i) => ({ ...t, a: stag(flood, i, VARIED.length, 12) * (1 - floodOut), lit: 0.18 + 0.12 * Math.sin(clock * 1.2 + i) }))
        : [];
  const kTiles: Tile[] = KINDS.map((t, i) => ({ ...t, a: stag(kinds, i, SLOTS, 12), lit: 0.18 + 0.12 * Math.sin(clock * 1.2 + i) }));

  // ── lines 0–1 ribbons ──
  const ribbonPos = (o: typeof A, lane: number, go: number) => {
    const x = clock < go ? o.x : o.x + (clock - go) * SPEED;
    const y = lerp(o.y, RY0, smooth(lane));
    const fade = 1 - span(x, 1050, 1200);
    return { x, y, fade };
  };
  const ra = ribbonPos(A, v(S.laneA), aGo);
  const rb = ribbonPos(B, v(S.laneB), bGo);
  const aIn = smooth(v(S.aIn));
  const bIn = smooth(v(S.bIn));
  const lift = v(S.lift);

  // swatch A: lifted from the ribbon, then pinned into the wall
  const pinU = smooth(pin);
  const [tcx, tcy] = slotCenter(geo0, SLOT_A);
  const swAx = lerp(SW_X, RING0_X + tcx, pinU);
  const swAy = lerp(A.y, RY0 + tcy, pinU);
  const swAsize = lerp(SW, 34, pinU);

  let liftD = '';
  if (lift > 0 && v(S.swA) < 1) {
    A_PTS.forEach(([sx0, sy0], j) => {
      const u = smooth(stag(lift, j, A_PTS.length, 14));
      if (u <= 0) return;
      const [dx, dy] = A_DST[j];
      liftD += markPath(A.maker, lerp(sx0, dx, u), lerp(sy0, dy, u) - 60 * Math.sin(Math.PI * u), 3);
    });
  }

  // ── lines 2–4: heaps, stack, names, grids ──
  const pairOn = 1 - rows;
  const heaps = v(S.heaps) * pairOn;
  const stack = v(S.stack) * pairOn;
  const pourB = v(S.pourB);
  const heapStrips = (hx: number, n: number, pour: number, slots: (i: number) => number, ringX: number, kindOf: (i: number) => number) =>
    Array.from({ length: n }, (_, i) => {
      const u = smooth(stag(pour, i, n, 3));
      const [tx, ty] = slotCenter(ringGeo(theta), slots(i));
      const x = lerp(hx, ringX + tx * PK, u);
      const y = lerp(HEAP_BASE - i * 8, PY + ty * PK, u) - 50 * Math.sin(Math.PI * u);
      return (
        <Ribbon key={i} x={x} y={y} w={lerp(120, 22, u)} h={lerp(3.5, 1.5, u)} kind={kindOf(i)} seed={90 + i} phase={phase * 0.2} grain={0} opacity={1 - span(u, 0.8, 1)} />
      );
    });

  // ── rows ──
  const rowIn = v(S.rowIn);
  const morph = smooth(v(S.morph));
  const rowsOn = rows * (1 - back);
  const n19 = v(S.n19);
  const n7 = v(S.n7);

  // ── line 7 bars ──
  const axis = v(S.axis) * (1 - v(S.barsOut));
  const dataGlow = v(S.dataGlow) * (0.65 + 0.35 * Math.sin(clock * 3));

  const tricks = v(S.tricks) * pairOn;
  const releasedOn = 1 - back;

  return (
    <g>
      <CastDefs id={ID} />
      <KindsDefs id={ID} />

      {/* lines 5–6: rows 2 and 3, each a released ring and the authors' version */}
      {rowsOn > 0.001 &&
        ROWS.slice(1).map((r, j) => {
          const i = j + 1;
          const u = smooth(stag(rowIn, j, 2, 1)) * rowsOn;
          if (u <= 0.001) return null;
          const y = ROW_Y[i];
          return (
            <g key={i} opacity={u}>
              <Ring id={ID} cx={ROW_LX} cy={y} k={ROW_K} theta={theta} tiles={r.seen.map((k) => ({ k, maker: (k * 5) % MAKERS, a: 1, lit: 0.3 }))} />
              <Ring
                id={ID}
                cx={ROW_RX}
                cy={y}
                k={ROW_K * (1 + 0.12 * morph)}
                theta={lerp(theta, (24 * Math.PI) / 180, morph)}
                tiles={VARIED.map((t) => ({ ...t, a: 1, lit: 0.2 }))}
              />
            </g>
          );
        })}

      {/* the released ring (left), then row 1's released ring */}
      <Ring id={ID} cx={lx} cy={ly} k={lk} theta={theta} tiles={lTiles} flash={vL.amt} flashColor={vL.color} opacity={(split2 > 0 ? 1 : 0) * releasedOn}>
        <g transform={`translate(0,${PY})`}>
          <Passes passes={S3.l} clock={clock} ringX={LX} phase={phase} />
          <ClipsIn passes={S4.l} clock={clock} phase={phase} x0={0} x1={MID_X} />
        </g>
      </Ring>

      {/* the main ring, which becomes the authors' copy, then the left half of the split */}
      <Ring
        id={ID}
        cx={split2 > 0 ? rx : mainX}
        cy={split2 > 0 ? ry : mainY}
        k={split2 > 0 ? rk : mainK}
        theta={theta}
        tiles={split2 > 0 ? rTiles : mainTiles}
        flash={split2 > 0 ? vR.amt : v0.amt}
        flashColor={split2 > 0 ? vR.color : v0.color}
        front={(g) =>
          tricks > 0.001 ? (
            <>
              {[140, 90, 40].map((deg, i) => (
                <Knob key={i} g={g} phi={(deg * Math.PI) / 180} turn={clock * (1.6 + i * 0.7) + i} opacity={smooth(stag(tricks, i, 3, 1))} />
              ))}
            </>
          ) : null
        }
      >
        <g transform={`translate(0,${PY})`}>
          <ClipsIn passes={S4.l} clock={clock} phase={phase} x0={MID_X} x1={2000} />
        </g>
        {/* the two makers' clips, passing through */}
        {clear1 < 1 && (
          <>
            <Ribbon x={ra.x} y={ra.y} w={A.w} h={A.h} kind={A.maker} seed={A.seed} phase={phase} opacity={aIn * ra.fade} grainGlow={v(S.glow)} />
            <Ribbon x={lerp(-260, B.x, bIn) + (rb.x - B.x)} y={rb.y} w={B.w} h={B.h} kind={B.maker} seed={B.seed} phase={phase + 1} opacity={bIn * rb.fade} />
          </>
        )}
      </Ring>

      {/* line 8: the second reading */}
      {split > 0.001 && <Ring id={ID} cx={sx} cy={BIG.y} k={rk} theta={theta} tiles={kTiles} />}

      {/* line 0: names, the lifting marks and the swatches */}
      <g opacity={1 - clear1}>
        <Label x={A.x} y={A.y - 78} size={30} opacity={aIn * (1 - smooth(v(S.laneA)) * 2)}>
          one maker
        </Label>
        <Label x={B.x} y={B.y + 92} size={30} opacity={bIn * (1 - smooth(v(S.laneB)) * 2)}>
          another maker
        </Label>
        <Label x={A.x} y={A.y + 92} size={28} color={FAKE} opacity={v(S.glow) * (1 - lift * 2)}>
          marks
        </Label>
        {liftD && <path d={liftD} fill="none" stroke={FAKE} strokeWidth={1.8} strokeLinecap="round" opacity={1 - v(S.swA) * 0.9} />}
        <Swatch id={ID} x={swAx} y={swAy} size={swAsize} maker={A.maker} opacity={v(S.swA) * (pin > 0.85 ? clamp((1 - pin) / 0.15) : 1)} lit={0.3} />
        <Swatch
          id={ID}
          x={lerp(SW_X, B.x, smooth(v(S.swBOut)))}
          y={B.y}
          size={lerp(SW, 30, smooth(v(S.swBOut)))}
          maker={B.maker}
          opacity={v(S.swB) * (1 - smooth(v(S.swBOut)))}
          lit={0.3}
        />
        <Label x={SW_X} y={(A.y + B.y) / 2 - 4} size={28} color={INK} opacity={v(S.swA) * (1 - pin * 2)}>
          like a fingerprint
        </Label>
        <Label x={SW_X} y={(A.y + B.y) / 2 + 28} size={22} color={DIM} weight={500} opacity={v(S.swA) * (1 - pin * 2)}>
          a picture, not data
        </Label>
        {/* the wall, named the first time it holds something */}
        {v(S.metLbl) > 0.001 && (
          <g opacity={v(S.metLbl)}>
            <line x1={706} y1={RY0 - 78} x2={RING0_X + tcx - 20} y2={RY0 + tcy - 6} stroke={FAKE} strokeOpacity={0.6} strokeWidth={1.6} />
            <Label x={698} y={RY0 - 70} size={28} anchor="end" color={INK}>
              what it has met
            </Label>
          </g>
        )}
        <Label x={SW_X} y={A.y + 10} size={30} color={FAKE} opacity={v(S.caughtLbl)}>
          met: caught
        </Label>
        <Label x={SW_X} y={B.y + 10} size={30} color={BAD} opacity={v(S.missLbl)}>
          new: can be missed
        </Label>
      </g>
      <VerdictTag v={v0} x={RING0_X} y={verdictY(RY0)} opacity={1 - clear1} />

      {/* line 2: same design; the heaps; the test stack */}
      <Label x={640} y={PY - 70} size={32} opacity={v(S.sameLbl) * Math.min(1, Math.max(0, (split2 - 0.55) / 0.3))}>
        same design
      </Label>
      {heaps > 0.001 && (
        <g opacity={heaps}>
          {heapStrips(LX, 2, pourS, () => SLOT_A, LX, () => 1)}
          {heapStrips(RX2, 7, pourB, (i) => (i * 6 + 2) % SLOTS, RX2, (i) => (i * 3) % MAKERS)}
        </g>
      )}
      {stack > 0.001 && (
        <g opacity={stack}>
          {Array.from({ length: STACK.n }, (_, i) => {
            // clips leave the stack as they set off
            const left = [...S3.l, ...S4.l].filter((p) => clock < p.t - (LX - STACK.x) / CLIP_SPEED).length;
            if (i >= Math.max(3, Math.min(STACK.n, left))) return null;
            return <Ribbon key={i} x={STACK.x} y={PY + 52 - i * 14} w={120} h={5} kind={i % 3 === 0 ? 'real' : i} seed={70 + i} phase={phase * 0.3 + i} grain={0} />;
          })}
          <Label x={STACK.x} y={PY + 100} size={26} color={DIM}>
            same test clips
          </Label>
        </g>
      )}

      {/* lines 3–4: the names under the rings, what each learned from, and their error rates */}
      <g opacity={pairOn}>
        <Label x={LX} y={PY + 137} size={28} opacity={v(S.nameL)}>
          <tspan fill={DIM} fontWeight={500}>
            {'released: '}
          </tspan>
          Wav2Vec2-AASIST
        </Label>
        <Label x={LX} y={HEAP_BASE - 4} size={28} color={FAKE} opacity={v(S.classicLbl)}>
          classic set
        </Label>
        <DotGrid x={LX - 4.5 * GRID_GAP} y={GRID_Y} gap={GRID_GAP} r={4.8} shown={v(S.gridL)} red={v(S.redL)} />
        <Label x={LX - 82} y={GRID_Y + 86} size={64} anchor="end" weight={700} color={BAD} opacity={n19}>
          19%
        </Label>
        <Label x={RX2} y={PY + 137} size={28} opacity={v(S.nameR)}>
          {"authors' copy"}
        </Label>
        <Label x={RX2} y={HEAP_BASE - 4} size={28} color={FAKE} opacity={v(S.hoursLbl)}>
          26,000 h
        </Label>
        <Label x={RX2 + 128} y={PY + 10} size={26} anchor="start" color={DIM} opacity={tricks}>
          more tricks
        </Label>
        <DotGrid x={RX2 - 4.5 * GRID_GAP} y={GRID_Y} gap={GRID_GAP} r={4.8} shown={v(S.gridR)} red={v(S.redR)} />
        <Label x={RX2 + 82} y={GRID_Y + 86} size={64} anchor="start" weight={700} color={REAL} opacity={n7}>
          7%
        </Label>
      </g>

      {/* lines 5–6: three named rows, each a ratio from the paper's own numbers */}
      {rowsOn > 0.001 && (
        <g opacity={rowsOn}>
          {ROWS.map((r, i) => {
            const u = i === 0 ? 1 : smooth(stag(rowIn, i - 1, 2, 1));
            if (u <= 0.001) return null;
            const y = ROW_Y[i];
            const ru = i === 2 ? v(S.r46) : v(S.r24);
            const tagOn = i === 0 ? v(S.sameOne) : v(S.looser);
            return (
              <g key={i} opacity={u}>
                <Label x={70} y={y + 2} size={30} anchor="start">
                  {r.name}
                </Label>
                <Label x={70} y={y + 36} size={24} anchor="start" weight={600} color={i === 0 ? FAKE : INK} opacity={tagOn}>
                  {r.tag}
                </Label>
                <Label x={ROW_LX - 64} y={y + 10} size={30} anchor="end" weight={700} color={BAD}>
                  {r.from}
                </Label>
                <Arrow x0={ROW_LX + 58} x1={ROW_RX - 58} y={y} opacity={1} />
                <Label x={ROW_RX + 64} y={y + 10} size={30} anchor="start" weight={700} color={REAL}>
                  {r.to}
                </Label>
                <Label x={RATIO_X} y={y + 16} size={46} weight={700} opacity={ru}>
                  {r.ratio}
                </Label>
              </g>
            );
          })}
          {/* row 1's numbers grow out of the 19% and 7% */}
          <Label x={RATIO_X - 34} y={96} size={52} weight={700} anchor="end" opacity={v(S.r24)}>
            2.4
          </Label>
          <Label x={RATIO_X - 34} y={96} size={52} weight={700} anchor="start" opacity={v(S.r46)}>
            –4.6×
          </Label>
          <Label x={RATIO_X} y={128} size={24} color={DIM} weight={500} opacity={v(S.r24)}>
            smaller error
          </Label>
        </g>
      )}

      {/* line 7: three needles on one scale */}
      {axis > 0.001 && (
        <g opacity={Math.min(1, axis * 3)}>
          <line x1={scX(0)} y1={AXIS_Y} x2={lerp(scX(0), scX(12), v(S.axis))} y2={AXIS_Y} stroke={RING} strokeOpacity={0.5} strokeWidth={2} />
          {[0, 4, 10].map((t) => (
            <g key={t} opacity={t === 0 ? clamp(v(S.axis) * 13) : t === 4 ? v(S.val4) : v(S.val10)}>
              <line x1={scX(t)} y1={AXIS_Y} x2={scX(t)} y2={AXIS_Y + 10} stroke={RING} strokeOpacity={0.6} strokeWidth={2} />
              <Label x={scX(t)} y={AXIS_Y + 38} size={24} color={DIM} weight={500}>
                {String(t)}
              </Label>
            </g>
          ))}
          <Label x={scX(12.2)} y={AXIS_Y - 14} size={22} color={DIM} weight={500} anchor="end" opacity={v(S.axis)}>
            points of error
          </Label>
          <line x1={scX(4)} y1={BARS[0].y - 40} x2={scX(4)} y2={AXIS_Y} stroke={RING} strokeOpacity={0.18 * v(S.val4)} strokeWidth={1.5} strokeDasharray="4 6" />
          {BARS.map((b, i) => {
            const u = v(S.bar[i]);
            if (u <= 0.001) return null;
            const isData = i === 2;
            const len = (isData ? 10 : 4) * Math.min(1, u);
            const color = isData ? FAKE : RING;
            const val = isData ? v(S.val10) : v(S.val4);
            return (
              <g key={i}>
                <line x1={scX(0)} y1={b.y} x2={scX(len)} y2={b.y} stroke={color} strokeWidth={14 + (isData ? 6 * dataGlow : 0)} strokeOpacity={0.16} strokeLinecap="round" />
                <line x1={scX(0)} y1={b.y} x2={scX(len)} y2={b.y} stroke={color} strokeWidth={5} strokeLinecap="round" />
                <circle cx={scX(len)} cy={b.y} r={8} fill={color} />
                {isData && (
                  <line x1={scX(10)} y1={b.y} x2={scX(11.2)} y2={b.y} stroke={FAKE} strokeWidth={3} strokeDasharray="5 6" opacity={val} />
                )}
                <Label x={scX(0)} y={b.y - 22} size={28} anchor="start" color={isData ? FAKE : INK} opacity={clamp(u * 3)}>
                  {b.name}
                </Label>
                <Label x={scX(0) + b.w} y={b.y - 22} size={28} anchor="start" weight={700} color={isData ? FAKE : INK} opacity={val}>
                  {isData ? ': 10+ points' : ': 4 points'}
                </Label>
              </g>
            );
          })}
        </g>
      )}

      {/* line 8: two readings */}
      <Label x={rx} y={verdictY(BIG.y, rk) - 4} size={34} opacity={clamp(hours * 3)}>
        more hours
      </Label>
      <Label x={sx} y={verdictY(BIG.y, rk) - 4} size={34} color={FAKE} opacity={clamp(kinds * 3)}>
        more kinds
      </Label>
    </g>
  );
}

export const vizScene = () => scene;

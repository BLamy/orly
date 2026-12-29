// The Expert Shuffle, chapter 1: a wall of experts lights up unevenly, and the hottest earn purple seats on the card.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Backdrop,
  COLS,
  ExpertWall,
  HEAT,
  HOT,
  INK,
  LayerLabels,
  MUTED,
  MadeUp,
  PURPLE,
  PURPLE_SOFT,
  RED,
  AMBER,
  GREEN,
  ROWS,
  TypedFlag,
  Txt,
  WALL,
  WALL_H,
  WALL_W,
  WallDefs,
  COLD,
  cellX,
  cellY,
  clamp01,
  glowOf,
  lerp,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'kt-expert-shuffle-1';
const CX = WALL.x0 + WALL_W / 2; // 566
const RX = 1000; // right panel

// Chapter 1's own made-up heat: the shared wall's hot cells stay where they are, but the layers spread their
// heat differently, so a budget pooled across all layers lands unevenly (8, 6, 4, 3, 2 and 1 seats).
const HEAT1: number[][] = HEAT.map((row) => row.slice());
for (const [r, c, v] of [
  [0, 1, 0.38], [0, 4, 0.34], [0, 8, 0.36], [0, 11, 0.32], [0, 13, 0.4],
  [1, 6, 0.33], [1, 13, 0.36], [1, 14, 0.3],
  [2, 1, 0.31],
  [4, 3, 0.22],
  [5, 12, 0.24], [5, 1, 0.2],
] as const) HEAT1[r][c] = v;
/** Rank of each cell in its row (0 = hottest). */
const RANK1: number[][] = HEAT1.map((row) => {
  const order = row.map((v, c) => ({ v, c })).sort((a, b) => b.v - a.v || a.c - b.c);
  const rank = new Array<number>(COLS).fill(0);
  order.forEach((o, i) => (rank[o.c] = i));
  return rank;
});
/** Rank of each cell over the whole wall (0 = hottest). */
const GRANK: number[][] = (() => {
  const all = HEAT1.flatMap((row, r) => row.map((v, c) => ({ v, r, c }))).sort((a, b) => b.v - a.v || a.r - b.r || a.c - b.c);
  const m = HEAT1.map((row) => row.map(() => -1));
  all.forEach((o, i) => (m[o.r][o.c] = i));
  return m;
})();
const SEATS = 24; // 6 layers x 4, one pool
/** Seats each layer gets from the pool: the hottest 24 cells of the whole wall. */
const POOL: number[] = GRANK.map((row) => row.filter((g) => g < SEATS).length);
const RATIO_N = 10; // 10% of 96, about 10

// --- the rain: every cell gets drops in proportion to its made-up heat -----
const ROUTER = { x: CX, y: 92 };
const FLIGHT = 0.55;
interface Drop {
  r: number;
  c: number;
  land: number;
}
const RAIN_A = voice.on(1, 'sends');
const RAIN_B = voice.on(1, 'rains');
const RAIN_C = voice.on(2, 'skewed') + 0.2;
const drops: Drop[] = (() => {
  const rand = mulberry32(11);
  const out: Drop[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const n = Math.max(1, Math.round(HEAT1[r][c] * 22));
      for (let k = 0; k < n; k++) {
        const u = rand();
        const land = u < 0.12 ? lerp(RAIN_A + FLIGHT, RAIN_B, u / 0.12) : lerp(RAIN_B, RAIN_C, (u - 0.12) / 0.88);
        out.push({ r, c, land });
      }
    }
  return out.sort((a, b) => a.land - b.land);
})();
const landTimes: number[][][] = HEAT1.map((row) => row.map(() => [] as number[]));
drops.forEach((d) => landTimes[d.r][d.c].push(d.land));
const landedShare = (r: number, c: number, t: number): number => {
  const ts = landTimes[r][c];
  let n = 0;
  while (n < ts.length && ts[n] <= t) n++;
  return n / ts.length;
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const intro = tl.channel('intro', 0);
  const flat = tl.channel('flat', 0);
  const rowsIn = tl.channel('rowsIn', 0);
  const cellsIn = tl.channel('cellsIn', 0);
  const dense = tl.channel('dense', 0);
  const denseTags = tl.channel('denseTags', 0);
  const sixteen = tl.channel('sixteen', 0);
  const router = tl.channel('router', 0);
  const madeUp = tl.channel('madeUp', 0);
  const skew = tl.channel('skew', 0);
  const skyline = tl.channel('skyline', 0);
  const pulse = tl.channel('pulse', 0);
  const money = tl.channel('money', 0);
  const sort = tl.channel('sort', 0);
  const cut = tl.channel('cut', 0);
  const cutPos = tl.channel('cutPos', 4);
  const flag1 = tl.channel('flag1', 0);
  const flag1Op = tl.channel('flag1Op', 1);
  const zoneCard = tl.channel('zoneCard', 0);
  const zoneSys = tl.channel('zoneSys', 0);
  const four = tl.channel('four', 0);
  const pool = tl.channel('pool', 0);
  const stair = tl.channel('stair', 0);
  const placement = tl.channel('placement', 0);
  const rings = tl.channel('rings', 0);
  const counts = tl.channel('counts', 0);
  const panel4 = tl.channel('panel4', 1);
  const gauges = tl.channel('gauges', 0);
  const extraA = tl.channel('extraA', 0);
  const extraB = tl.channel('extraB', 0);
  const latency = tl.channel('latency', 0.78);
  const vram = tl.channel('vram', 0.34);
  const lowerTag = tl.channel('lowerTag', 0);
  const oom = tl.channel('oom', 0);
  const flag2 = tl.channel('flag2', 0);
  const flag2Op = tl.channel('flag2Op', 1);
  const ten = tl.channel('ten', 0);
  const ratioRings = tl.channel('ratioRings', 0);
  const overridden = tl.channel('overridden', 0);
  const seats = tl.channel('seats', 0);
  const seatPulse = tl.channel('seatPulse', 0);
  const question = tl.channel('question', 0);
  const swap = tl.channel('swap', 0);
  const fourStrat = tl.channel('fourStrat', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: a stack of layers is laid flat, rows, cells, 256 columns, back to 16
  tl.tween(intro, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(flat, 1, { at: voice.on(0, 'flat') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(rowsIn, 1, { at: voice.on(0, 'one row per layer'), dur: 1.0, ease: ease.linear });
  tl.tween(cellsIn, 1, { at: voice.on(0, 'one cell per expert'), dur: 1.2, ease: ease.linear });
  tl.tween(dense, 1, { at: voice.on(0, 'Two hundred fifty six'), dur: 1.1, ease: ease.move });
  tl.tween(denseTags, 1, { at: voice.on(0, 'Two hundred fifty six') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(denseTags, 0, { at: voice.on(0, 'legible'), dur: 0.4, ease: ease.enter });
  tl.tween(dense, 0, { at: voice.on(0, 'legible'), dur: 0.8, ease: ease.move });
  tl.tween(sixteen, 1, { at: voice.on(0, 'sixteen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sixteen, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });

  // line 1: the router rains tokens on the wall
  tl.tween(router, 1, { at: voice.on(1, 'router') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(madeUp, 1, { at: voice.on(1, 'router') + 0.4, dur: 0.6, ease: ease.enter });

  // line 2: skew settles, one row's skyline, skew is money
  tl.tween(skew, 1, { at: voice.on(2, 'highly'), dur: 1.2, ease: ease.move });
  tl.tween(router, 0, { at: voice.on(2, 'a few') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: CX, y: 300, k: 1.14 }, { at: voice.on(2, 'a few'), dur: 1.1, ease: ease.move });
  tl.tween(skyline, 1, { at: voice.on(2, 'a few') + 0.3, dur: 1.0, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(2, 'carry'), dur: 0.5, ease: ease.enter });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(2, 'And that') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(skyline, 0, { at: voice.on(2, 'And that') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(2, 'And that') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(money, 1, { at: voice.on(2, 'skew is money'), dur: 0.6, ease: ease.pop });
  tl.tween(money, 0, { at: voice.at(3) + 0.1, dur: 0.5, ease: ease.enter });

  // line 3: rows sort hottest-first; a flag sets a cut; card vs system memory
  tl.tween(sort, 1, { at: voice.on(3, 'budget'), dur: 1.5, ease: ease.move });
  tl.tween(flag1, 1, { at: voice.on(3, 'a flag'), dur: 1.0, ease: ease.linear });
  tl.tween(cut, 1, { at: voice.on(3, 'a flag'), dur: 0.6, ease: ease.enter });
  let t = voice.on(3, 'flag') + 0.1;
  for (const to of [6, 3, 5, 2.5, 6.5, 3.5, 5.5]) {
    t = tl.tween(cutPos, to, { at: t, dur: 1.0, ease: ease.move }) + 0.05;
  }
  tl.tween(zoneCard, 1, { at: voice.on(3, 'above the line'), dur: 0.7, ease: ease.enter });
  tl.tween(zoneSys, 1, { at: voice.on(3, 'everything below'), dur: 0.7, ease: ease.enter });

  // line 4: four per layer; frequency rings; cells slide home
  tl.tween(cutPos, 4, { at: voice.on(4, 'four'), dur: 0.6, ease: ease.move });
  tl.tween(four, 1, { at: voice.on(4, 'four'), dur: 0.5, ease: ease.pop });
  tl.tween(flag1Op, 0, { at: voice.on(4, 'With'), dur: 0.5, ease: ease.enter });
  tl.tween(placement, 1, { at: voice.on(4, 'frequency'), dur: 0.6, ease: ease.enter });
  tl.tween(pool, 1, { at: voice.on(4, 'one pool') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(rings, 1, { at: voice.on(4, 'hottest') - 0.1, dur: 1.3, ease: ease.linear });
  tl.tween(stair, 1, { at: voice.on(4, 'across all layers'), dur: 1.0, ease: ease.move });
  tl.tween(sort, 0, { at: voice.on(4, 'the cold') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(cut, 0, { at: voice.on(4, 'the cold') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(zoneCard, 0, { at: voice.on(4, 'the cold') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(zoneSys, 0, { at: voice.on(4, 'the cold') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(counts, 1, { at: voice.on(4, 'system memory') - 0.1, dur: 0.6, ease: ease.enter });

  // line 5: gauges; more seats; lower latency; more memory; out of memory
  tl.tween(panel4, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(gauges, 1, { at: voice.at(5) + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(extraA, 1, { at: voice.on(5, 'more experts'), dur: 1.0, ease: ease.linear });
  tl.tween(latency, 0.42, { at: voice.on(5, 'lower'), dur: 1.0, ease: ease.move });
  tl.tween(lowerTag, 1, { at: voice.on(5, 'lower'), dur: 0.5, ease: ease.enter });
  tl.tween(vram, 0.7, { at: voice.on(5, 'more video'), dur: 1.0, ease: ease.move });
  tl.tween(extraB, 1, { at: voice.on(5, 'push') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(vram, 1, { at: voice.on(5, 'push'), dur: 1.0, ease: ease.move });
  tl.tween(oom, 1, { at: voice.on(5, 'dies'), dur: 0.5, ease: ease.pop });

  // line 6: reset; a ratio flag; ten percent; overrides
  const l6 = voice.at(6);
  tl.tween(gauges, 0, { at: l6 + 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(oom, 0, { at: l6 + 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(extraA, 0, { at: l6 + 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(extraB, 0, { at: l6 + 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(rings, 0, { at: l6 + 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(flag2, 1, { at: voice.on(6, 'ratio flag') - 0.1, dur: 1.1, ease: ease.linear });
  tl.tween(ten, 1, { at: voice.on(6, 'ten percent'), dur: 0.5, ease: ease.pop });
  tl.tween(ratioRings, 1, { at: voice.on(6, 'all experts'), dur: 1.2, ease: ease.linear });
  tl.tween(overridden, 1, { at: voice.on(6, 'overrides'), dur: 0.6, ease: ease.enter });

  // line 7: back to 24 seats; which ones?; four strategies
  const l7 = voice.at(7);
  tl.tween(ten, 0, { at: l7, dur: 0.5, ease: ease.enter });
  tl.tween(overridden, 0, { at: l7, dur: 0.5, ease: ease.enter });
  tl.tween(flag2Op, 0, { at: l7, dur: 0.5, ease: ease.enter });
  tl.tween(ratioRings, 0, { at: l7, dur: 0.6, ease: ease.enter });
  tl.tween(rings, 1, { at: voice.on(7, 'budget'), dur: 1.0, ease: ease.linear });
  tl.tween(seats, 1, { at: voice.on(7, 'how many') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(seatPulse, 1, { at: voice.on(7, 'seats'), dur: 0.35, ease: ease.enter });
  tl.tween(seatPulse, 0, { at: voice.on(7, 'seats') + 0.35, dur: 0.5, ease: ease.enter });
  tl.tween(question, 1, { at: voice.on(7, 'which experts'), dur: 0.6, ease: ease.pop });
  tl.tween(swap, 1, { at: voice.on(7, 'deserve'), dur: 0.9, ease: ease.move });
  tl.tween(swap, 0, { at: voice.on(7, 'deserve') + 1.3, dur: 0.9, ease: ease.move });
  tl.tween(fourStrat, 1, { at: voice.on(7, 'there are four'), dur: 0.9, ease: ease.linear });

  return {
    tl, cam, life, intro, flat, rowsIn, cellsIn, dense, denseTags, sixteen, router, madeUp, skew, skyline, pulse, money,
    sort, cut, cutPos, flag1, flag1Op, zoneCard, zoneSys, four, pool, stair, placement, rings, counts, panel4, gauges, extraA, extraB,
    latency, vram, lowerTag, oom, flag2, flag2Op, ten, ratioRings, overridden, seats, seatPulse, question, swap, fourStrat,
  };
}
const scene = buildScene();

// ring order: frequency rings land row by row; ratio rings land hottest first
const ratioOrder: number[][] = GRANK.map((row) => row.map((g) => (g < RATIO_N ? g : -1)));
// the swap in line 7: a ringed cell gives its seat to a plain neighbour for a moment
const SWAP_R = 2;
const SWAP_FROM = RANK1[SWAP_R].indexOf(POOL[SWAP_R] - 1);
const SWAP_TO = RANK1[SWAP_R].indexOf(POOL[SWAP_R]);

function Gauge({ x, label, sub, level, color, op, tag, tagColor }: {
  x: number;
  label: string;
  sub?: string;
  level: number;
  color: string;
  op: number;
  tag?: string;
  tagColor?: string;
}) {
  if (op <= 0.001) return null;
  const top = 200;
  const h = 250;
  const w = 56;
  const fh = h * level;
  return (
    <g opacity={op} transform={`translate(${(1 - op) * 40},0)`}>
      <Txt x={x + w / 2} y={sub ? top - 52 : top - 22} size={24} anchor="middle" color={INK}>
        {label}
      </Txt>
      {sub && (
        <Txt x={x + w / 2} y={top - 22} size={24} anchor="middle" color={INK}>
          {sub}
        </Txt>
      )}
      <rect x={x} y={top} width={w} height={h} rx={18} fill="#ffffff" fillOpacity={0.05} stroke="#ffffff" strokeOpacity={0.25} strokeWidth={2} />
      <rect x={x + 5} y={top + h - fh + 5} width={w - 10} height={Math.max(0, fh - 10)} rx={13} fill={color} />
      <rect x={x + 9} y={top + h - fh + 9} width={10} height={Math.max(0, fh - 18)} rx={5} fill="#ffffff" opacity={0.25} />
      {tag && (
        <Txt x={x + w / 2} y={top + h + 34} size={24} anchor="middle" color={tagColor ?? INK} weight={700}>
          {tag}
        </Txt>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const time = s.t;
  const intro = s.get(S.intro);
  const flat = s.get(S.flat);
  const rowsIn = s.get(S.rowsIn);
  const cellsIn = s.get(S.cellsIn);
  const dense = s.get(S.dense);
  const skew = s.get(S.skew);
  const sort = s.get(S.sort);
  const cut = s.get(S.cut);
  const cutPos = s.get(S.cutPos);
  const zoneCard = s.get(S.zoneCard);
  const zoneSys = s.get(S.zoneSys);
  const rings = s.get(S.rings);
  const extraA = s.get(S.extraA);
  const extraB = s.get(S.extraB);
  const ratioRings = s.get(S.ratioRings);
  const swap = s.get(S.swap);
  const skyline = s.get(S.skyline);
  const pulse = s.get(S.pulse);
  const vram = s.get(S.vram);

  const cellsOp = 1 - clamp01(dense * 6);
  const stair = s.get(S.stair);
  // the cut: one straight line for a per-layer budget, a staircase once the seats are pooled
  const cutAt = (r: number) => lerp(cutPos, POOL[r], smooth(clamp01(stair * 1.3 - r * 0.06)));
  const look = (r: number, c: number) => {
    // cells sweep in left to right, a little later on lower rows
    const inP = clamp01(cellsIn * (COLS + 5) - c - r * 0.6);
    // heat lands with the rain, then sharpens when the skew settles
    const share = smooth(landedShare(r, c, time));
    let b = glowOf(HEAT1[r][c]) * share;
    b = Math.pow(Math.max(b, 0), 1 + skew * 0.7);
    const breathe = 1 + 0.07 * Math.sin(life * 2 * Math.PI * 22 + r * 1.7 + c * 0.9) * skew;
    b = clamp01(b * breathe);
    const rank = RANK1[r][c];
    const g = GRANK[r][c];
    const sortedCol = lerp(c, rank, smooth(clamp01(sort * 1.25 - r * 0.05)));
    const below = sortedCol >= cutAt(r) - 0.5;
    if (zoneSys > 0 && below) b *= 1 - 0.45 * zoneSys;
    // seats
    let ring = 0;
    if (g < SEATS) ring = Math.max(ring, smooth(rings * (ROWS + 1.5) - r));
    if (g >= SEATS && g < SEATS + 12) ring = Math.max(ring, smooth(extraA * (ROWS + 1.5) - r));
    if (g >= SEATS + 12 && g < SEATS + 30) ring = Math.max(ring, smooth(extraB * (ROWS + 1.5) - r));
    if (ratioOrder[r][c] >= 0) ring = Math.max(ring, smooth(ratioRings * 12 - ratioOrder[r][c]));
    if (r === SWAP_R && c === SWAP_FROM) ring *= 1 - swap;
    const mark = r === 0 && rank < 3 ? pulse : 0;
    return { b, ring, col: sortedCol, op: inP * cellsOp, scale: 0.6 + 0.4 * smooth(inP), mark };
  };

  // the stack of plates that becomes the rows
  const plates = [];
  for (let r = 0; r < ROWS; r++) {
    const f = smooth(clamp01(flat * 1.2 - (ROWS - 1 - r) * 0.04));
    const yc = lerp(330 + (r - 2.5) * 30, cellY(r) + WALL.cell / 2, f) + (1 - f) * Math.sin(life * Math.PI * 2 * 30 + r * 0.8) * 6;
    const h = lerp(20, WALL.cell + 8, f);
    const halfW = lerp(340, WALL_W / 2 + 8, f);
    const sk = lerp(110, 0, f);
    const xl = CX - halfW;
    const xr = CX + halfW;
    const pts = `${xl + sk},${yc - h / 2} ${xr + sk},${yc - h / 2} ${xr - sk},${yc + h / 2} ${xl - sk},${yc + h / 2}`;
    plates.push(
      <polygon
        key={r}
        points={pts}
        fill={f < 1 ? '#6d5bd0' : '#ffffff'}
        fillOpacity={lerp(0.85 - r * 0.07, 0.045, f)}
        stroke={f < 1 ? PURPLE_SOFT : '#ffffff'}
        strokeOpacity={lerp(0.8, 0.1, f)}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />,
    );
  }

  // dense 256-column view: one patterned strip per row
  const N = 16 * Math.pow(16, dense);
  const tile = (WALL.pitch * 16) / N;
  const denseOp = clamp01(dense * 6);

  // drops in flight
  const flying = [];
  const bursts = [];
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    const u = (time - (d.land - FLIGHT)) / FLIGHT;
    const tx = cellX(d.c) + WALL.cell / 2;
    const ty = cellY(d.r) + WALL.cell / 2;
    if (u >= 0 && u < 1) {
      const e = u * u;
      const y0 = ROUTER.y + 34; // leave below the router's label, not across it
      const cx = (1 - e) * (1 - e) * ROUTER.x + 2 * e * (1 - e) * tx + e * e * tx;
      const cy = (1 - e) * (1 - e) * y0 + 2 * e * (1 - e) * (y0 + 10) + e * e * ty;
      flying.push(
        <g key={i}>
          <circle cx={cx} cy={cy} r={11} fill={HOT} opacity={0.22} />
          <circle cx={cx} cy={cy} r={5} fill="#ffe2a0" />
        </g>,
      );
    } else if (u >= 1 && u < 1.6) {
      const k = (u - 1) / 0.6;
      bursts.push(<circle key={`b${i}`} cx={tx} cy={ty} r={14 + 22 * k} fill="none" stroke={HOT} strokeWidth={2} opacity={0.5 * (1 - k)} />);
    }
  }

  const xOf = (pos: number) => WALL.x0 + pos * WALL.pitch - (WALL.pitch - WALL.cell) / 2;
  const cutX = xOf(cutAt(0));
  const gapY = (r: number) => cellY(r) - (WALL.pitch - WALL.cell) / 2; // boundary above row r
  let stairD = `M${cutX},${WALL.y0 - 26}`;
  let zoneD = `M${WALL.x0 - 12},${WALL.y0 - 12} L${cutX},${WALL.y0 - 12}`;
  for (let r = 1; r < ROWS; r++) {
    stairD += ` L${xOf(cutAt(r - 1))},${gapY(r)} L${xOf(cutAt(r))},${gapY(r)}`;
    zoneD += ` L${xOf(cutAt(r - 1))},${gapY(r)} L${xOf(cutAt(r))},${gapY(r)}`;
  }
  stairD += ` L${xOf(cutAt(ROWS - 1))},${WALL.y0 + WALL_H + 22}`;
  zoneD += ` L${xOf(cutAt(ROWS - 1))},${WALL.y0 + WALL_H + 12} L${WALL.x0 - 12},${WALL.y0 + WALL_H + 12} Z`;
  const skyBase = WALL.y0 - 10;

  // right panel values
  const four = s.get(S.four);
  const pool = s.get(S.pool);
  const placement = s.get(S.placement);
  const counts = s.get(S.counts);
  const panel4 = s.get(S.panel4);
  const gauges = s.get(S.gauges);
  const latency = s.get(S.latency);
  const lowerTag = s.get(S.lowerTag);
  const oom = s.get(S.oom);
  const ten = s.get(S.ten);
  const overridden = s.get(S.overridden);
  const seats = s.get(S.seats);
  const seatPulse = s.get(S.seatPulse);
  const question = s.get(S.question);
  const fourStrat = s.get(S.fourStrat);
  const vramColor = vram < 0.5 ? GREEN : vram < 0.85 ? AMBER : RED;

  // flying swap ring
  const swapRing =
    swap > 0.01 && swap < 0.99
      ? (() => {
          const x = lerp(cellX(SWAP_FROM), cellX(SWAP_TO), swap) + WALL.cell / 2;
          const y = cellY(SWAP_R) + WALL.cell / 2 - Math.sin(swap * Math.PI) * 50;
          return <rect x={x - 26} y={y - 26} width={52} height={52} rx={12} fill="none" stroke={PURPLE} strokeWidth={5} />;
        })()
      : null;
  const swapToRing = swap >= 0.99 ? 1 : 0;

  return (
    <>
      <defs>
        <WallDefs id={ID} />
        <pattern id={`${ID}-dense`} x={WALL.x0} y={0} width={tile} height={WALL.pitch} patternUnits="userSpaceOnUse">
          <rect x={0} y={0} width={tile * 0.84} height={WALL.pitch} rx={Math.min(8, tile * 0.2)} fill={COLD} />
          <rect x={0} y={0} width={tile * 0.84} height={WALL.pitch * 0.35} fill="#ffffff" opacity={0.12} />
        </pattern>
      </defs>
      <Backdrop id={ID} cx={CX} cy={300} color={PURPLE} op={0.12} />
      <Camera {...s.get(S.cam)}>
        <g opacity={intro}>{plates}</g>
        {/* card zone behind the sorted cells */}
        {zoneCard > 0.001 && cut > 0.001 && (
          <path
            d={zoneD}
            strokeLinejoin="round"
            fill={PURPLE}
            fillOpacity={0.2 * zoneCard}
            stroke={PURPLE}
            strokeOpacity={0.6 * zoneCard}
            strokeWidth={2}
          />
        )}
        {denseOp > 0.001 &&
          Array.from({ length: ROWS }, (_, r) => (
            <rect key={r} x={WALL.x0} y={cellY(r)} width={WALL_W} height={WALL.cell} fill={`url(#${ID}-dense)`} opacity={denseOp} />
          ))}
        <ExpertWall
          id={ID}
          look={(r, c) => {
            const L = look(r, c);
            if (r === SWAP_R && c === SWAP_TO) return { ...L, ring: Math.max(L.ring, swapToRing) };
            return L;
          }}
        />
        {swapRing}
        {bursts}
        {/* skyline over row 1: the toy row's traffic as bars */}
        {skyline > 0.001 &&
          HEAT1[0].map((v, c) => {
            const h = (v / 0.9) * 110 * smooth(clamp01(skyline * 1.6 - c * 0.04));
            const top = RANK1[0][c] < 3;
            return (
              <rect
                key={c}
                x={cellX(c) + 6}
                y={skyBase - h}
                width={WALL.cell - 12}
                height={h}
                rx={5}
                fill={top ? HOT : COLD}
                stroke={top ? '#ffe2a0' : '#59627a'}
                strokeWidth={1}
                opacity={skyline}
              />
            );
          })}
        {skyline > 0.001 && (
          <Txt x={WALL.x0 - 16} y={skyBase - 40} size={22} anchor="end" color={HOT} op={skyline}>
            traffic
          </Txt>
        )}
        {/* the cut */}
        {cut > 0.001 && (
          <g opacity={cut}>
            <path d={stairD} fill="none" stroke={PURPLE_SOFT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={cutX} cy={WALL.y0 - 26} r={7} fill={PURPLE_SOFT} />
          </g>
        )}
        <LayerLabels reveal={(r) => smooth(rowsIn * (ROWS + 2) - r)} />
        {flying}
      </Camera>

      {/* line 0: 256 columns, then 16 */}
      {s.get(S.denseTags) > 0.001 && (
        <g opacity={s.get(S.denseTags)}>
          <path
            d={`M${WALL.x0},${WALL.y0 - 18} L${WALL.x0},${WALL.y0 - 32} L${WALL.x0 + WALL_W},${WALL.y0 - 32} L${WALL.x0 + WALL_W},${WALL.y0 - 18}`}
            fill="none"
            stroke={INK}
            strokeOpacity={0.7}
            strokeWidth={2.5}
          />
          <Txt x={WALL.x0} y={WALL.y0 - 52} size={28} color={INK} weight={600}>
            DeepSeek-V3: 256 per layer
          </Txt>
          <Txt x={WALL.x0 + WALL_W} y={WALL.y0 - 52} size={28} anchor="end" color={MUTED}>
            Qwen3-Next-80B: 512
          </Txt>
        </g>
      )}
      {s.get(S.sixteen) > 0.001 && (
        <g opacity={s.get(S.sixteen)}>
          <path
            d={`M${WALL.x0},${WALL.y0 - 18} L${WALL.x0},${WALL.y0 - 32} L${WALL.x0 + WALL_W},${WALL.y0 - 32} L${WALL.x0 + WALL_W},${WALL.y0 - 18}`}
            fill="none"
            stroke={INK}
            strokeOpacity={0.7}
            strokeWidth={2.5}
          />
          <Txt x={CX} y={WALL.y0 - 52} size={30} anchor="middle" weight={600}>
            drawn here: 16 experts × 6 layers
          </Txt>
        </g>
      )}

      {/* router */}
      {s.get(S.router) > 0.001 && (
        <g opacity={s.get(S.router)}>
          <circle cx={ROUTER.x} cy={ROUTER.y} r={30} fill={HOT} opacity={0.12} />
          <circle cx={ROUTER.x} cy={ROUTER.y} r={16} fill="#1b1f2b" stroke={HOT} strokeWidth={3} />
          <path d={`M${ROUTER.x - 6},${ROUTER.y - 4} L${ROUTER.x},${ROUTER.y + 4} L${ROUTER.x + 6},${ROUTER.y - 4}`} fill="none" stroke={HOT} strokeWidth={3} strokeLinecap="round" />
          <Txt x={ROUTER.x - 34} y={ROUTER.y + 10} size={30} anchor="end" weight={700}>
            router
          </Txt>
          <Txt x={ROUTER.x + 34} y={ROUTER.y + 9} size={24} color={MUTED}>
            picks the experts each token visits
          </Txt>
        </g>
      )}
      <MadeUp x={1240} y={62} anchor="end" text={time < voice.at(2) ? 'made-up traffic' : 'made-up heat'} op={s.get(S.madeUp)} />

      {/* line 2: skew is money */}
      {s.get(S.money) > 0.001 && (
        <g opacity={s.get(S.money)} transform={`translate(${RX + 115},300) scale(${0.8 + 0.2 * s.get(S.money)})`}>
          <circle cx={0} cy={-80} r={40} fill={HOT} />
          <circle cx={0} cy={-80} r={31} fill="none" stroke="#7a5310" strokeWidth={3} />
          <Txt x={0} y={-66} size={40} anchor="middle" color="#5a3d08" weight={800}>
            $
          </Txt>
          <Txt x={0} y={10} size={48} anchor="middle" color={HOT} weight={800}>
            skew
          </Txt>
          <Txt x={0} y={66} size={48} anchor="middle" color={INK} weight={800}>
            = money
          </Txt>
        </g>
      )}

      {/* line 3: zone names and the flag */}
      {zoneCard > 0.001 && (
        <Txt x={WALL.x0 - 4} y={WALL.y0 - 44} size={30} color={PURPLE_SOFT} weight={700} op={zoneCard}>
          Card: video memory
        </Txt>
      )}
      {zoneSys > 0.001 && (
        <Txt x={WALL.x0 + WALL_W} y={WALL.y0 - 44} size={30} anchor="end" color={MUTED} weight={600} op={zoneSys}>
          System memory
        </Txt>
      )}
      <TypedFlag x={CX} y={WALL.y0 + WALL_H + 60} text="--kt-num-gpu-experts" p={s.get(S.flag1)} anchor="middle" op={s.get(S.flag1Op)} size={28} />

      {/* line 4 panel */}
      <g opacity={panel4}>
        {four > 0.001 && pool < 0.999 && (
          <g opacity={clamp01(four) * (1 - pool)}>
            <Txt x={RX + 115} y={262} size={120} anchor="middle" color={PURPLE_SOFT} weight={800}>
              4
            </Txt>
            <Txt x={RX + 115} y={300} size={28} anchor="middle">
              per layer
            </Txt>
          </g>
        )}
        {pool > 0.001 && (
          <g opacity={pool}>
            <Txt x={RX + 115} y={262} size={120} anchor="middle" color={PURPLE_SOFT} weight={800}>
              {SEATS}
            </Txt>
            <Txt x={RX + 115} y={300} size={28} anchor="middle">
              seats, one pool
            </Txt>
            <Txt x={RX + 115} y={334} size={24} anchor="middle" color={MUTED}>
              = 6 layers × 4
            </Txt>
          </g>
        )}
        <g opacity={placement}>
          <Txt x={RX + 115} y={392} size={24} anchor="middle" color={MUTED} op={placement}>
            placement:
          </Txt>
          <Txt x={RX + 115} y={426} size={30} anchor="middle" color={HOT} weight={700} op={placement}>
            frequency
          </Txt>
        </g>
        <Txt x={RX + 115} y={WALL.y0 + WALL_H + 60} size={22} anchor="middle" color={MUTED} op={counts}>
          {96 - SEATS} stay in system memory
        </Txt>
      </g>

      {/* line 5 gauges */}
      <Gauge x={RX + 10} label="latency" level={latency} color="#cbd5e1" op={gauges} tag={lowerTag > 0.5 ? 'lower' : undefined} />
      <Gauge x={RX + 130} label="video" sub="memory" level={vram} color={vramColor} op={gauges} tag={vram > 0.6 ? 'more' : undefined} tagColor={vramColor} />
      {oom > 0.001 && (
        <g opacity={oom}>
          <rect x={CX - 230} y={WALL.y0 - 80} width={460} height={56} rx={28} fill={RED} fillOpacity={0.16} stroke={RED} strokeWidth={2.5} />
          <Txt x={CX} y={WALL.y0 - 42} size={30} anchor="middle" color="#ff8a8e" weight={700}>
            may cause out-of-memory
          </Txt>
        </g>
      )}
      {gauges > 0.001 && (
        <Txt x={CX} y={WALL.y0 - 44} size={28} anchor="middle" color={PURPLE_SOFT} weight={600} op={Math.min(gauges, clamp01(extraA * 3)) * (1 - oom)}>
          more seats on the card
        </Txt>
      )}

      {/* line 6: the ratio flag */}
      <TypedFlag x={CX} y={WALL.y0 + WALL_H + 60} text="--kt-gpu-experts-ratio 0.1" p={s.get(S.flag2)} anchor="middle" op={s.get(S.flag2Op)} size={28} />
      {ten > 0.001 && (
        <g opacity={clamp01(ten)}>
          <Txt x={RX + 115} y={250} size={104} anchor="middle" color={PURPLE_SOFT} weight={800}>
            10%
          </Txt>
          <Txt x={RX + 115} y={292} size={26} anchor="middle">
            of all experts,
          </Txt>
          <Txt x={RX + 115} y={324} size={26} anchor="middle">
            all layers
          </Txt>
          <Txt x={RX + 115} y={372} size={24} anchor="middle" color={MUTED}>
            here: 96 → 10
          </Txt>
        </g>
      )}
      {overridden > 0.001 && (
        <g opacity={overridden}>
          <Txt x={RX + 115} y={438} size={30} anchor="middle" color={MUTED}>
            4 per layer
          </Txt>
          <line x1={RX + 40} x2={RX + 40 + 150 * smooth(overridden)} y1={428} y2={428} stroke={RED} strokeWidth={4} strokeLinecap="round" />
          <Txt x={RX + 115} y={474} size={24} anchor="middle" color="#ff8a8e" weight={600}>
            overridden
          </Txt>
        </g>
      )}

      {/* line 7: how many, who */}
      {seats > 0.001 && (
        <g opacity={clamp01(seats)}>
          <g transform={`translate(${RX + 115},230) scale(${1 + 0.12 * seatPulse})`}>
            <Txt x={0} y={0} size={96} anchor="middle" color={PURPLE_SOFT} weight={800}>
              24
            </Txt>
          </g>
          <Txt x={RX + 115} y={270} size={28} anchor="middle">
            seats · 4 per layer
          </Txt>
          <Txt x={RX + 115} y={306} size={24} anchor="middle" color={MUTED}>
            how many: the budget
          </Txt>
        </g>
      )}
      {question > 0.001 && (
        <g opacity={clamp01(question)}>
          <Txt x={RX + 115} y={384} size={28} anchor="middle" weight={600}>
            who gets them?
          </Txt>
          {[0, 1, 2, 3].map((i) => {
            const p = smooth(clamp01(fourStrat * 6 - i * 1.2));
            if (p <= 0.001) return null;
            const x = RX + 35 + i * 50;
            return (
              <g key={i} opacity={p} transform={`translate(${x},${430 + (1 - p) * 20})`}>
                <circle r={21} fill="#1b1f2b" stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
                <Txt x={0} y={8} size={22} anchor="middle" weight={700}>
                  {i + 1}
                </Txt>
              </g>
            );
          })}
          <Txt x={RX + 115} y={490} size={24} anchor="middle" color={MUTED} op={smooth(clamp01(fourStrat * 2 - 0.8))}>
            4 strategies
          </Txt>
        </g>
      )}
    </>
  );
}

export const vizScene = () => scene;

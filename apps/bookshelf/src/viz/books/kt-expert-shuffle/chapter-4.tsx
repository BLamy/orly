// The Expert Shuffle, chapter 4: the project's benchmark as one chart, and the live reshuffle that wins where seats are scarce.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BENCH,
  Backdrop,
  COLS,
  ExpertWall,
  FONT,
  GREEN,
  HEAT,
  HOT,
  INK,
  LayerLabels,
  MONO,
  MUTED,
  MadeUp,
  PURPLE,
  PURPLE_SOFT,
  RANK,
  RATIOS,
  ROWS,
  STRAT_COLOR,
  STRAT_NAME,
  SwapArrow,
  Txt,
  WALL,
  WALL_W,
  WallDefs,
  cellX,
  cellY,
  clamp01,
  glowOf,
  lerp,
  smooth,
} from './cast';
import type { StratKey } from './cast';

const voice = voiceTrack(recording);
const ID = 'kt-expert-shuffle-4';

// --- chart geometry -------------------------------------------------------------
const CH = { x0: 170, x1: 950, y0: 120, y1: 470 };
type View = { a: number; b: number; lo: number; hi: number };
const FULL: View = { a: 0, b: 100, lo: 50, hi: 116 };
const ZOOM: View = { a: 0, b: 26, lo: 50, hi: 76 };
const ORDER: StratKey[] = ['random', 'uniform', 'front', 'frequency', 'dynamic'];
// tags on the right, ordered as the lines stand at 90%
const TAG_Y: Record<StratKey, number> = { frequency: 150, front: 200, dynamic: 250, random: 300, uniform: 350 };
const TAG_X = 1000;

// --- this prompt's live routing: two of each row's hot experts go cold, two cold ones get hot
const LIVE: number[][] = HEAT.map((row) => {
  const out = row.slice();
  const hot = [row.indexOf(0.7), row.indexOf(0.5)];
  const used = new Set<number>(hot);
  hot.forEach((h, k) => {
    let c = (h + 6 + k * 3) % COLS;
    while (used.has(c) || row[c] >= 0.12) c = (c + 1) % COLS;
    used.add(c);
    out[c] = row[h];
    out[h] = row[c];
  });
  return out;
});
const LRANK: number[][] = LIVE.map((row) => {
  const order = row.map((v, c) => ({ v, c })).sort((a, b) => b.v - a.v || a.c - b.c);
  const rank = new Array<number>(COLS).fill(0);
  order.forEach((o, i) => (rank[o.c] = i));
  return rank;
});
// moves: from a yesterday seat that went cold to a live hot cell without a seat
const MOVES: { r: number; from: number; to: number }[] = [];
for (let r = 0; r < ROWS; r++) {
  const gone = RANK[r].map((k, c) => (k < 4 && LRANK[r][c] >= 4 ? c : -1)).filter((c) => c >= 0);
  const come = LRANK[r].map((k, c) => (k < 4 && RANK[r][c] >= 4 ? c : -1)).filter((c) => c >= 0);
  gone.forEach((g, i) => come[i] !== undefined && MOVES.push({ r, from: g, to: come[i] }));
}
// the counting rain of this prompt's tokens
interface Drop {
  r: number;
  c: number;
  land: number;
}
const COUNT_A = voice.on(4, 'counts');
const COUNT_B = voice.on(4, 'live') + 0.4;
const drops: Drop[] = (() => {
  const rand = mulberry32(23);
  const out: Drop[] = [];
  LIVE.forEach((row, r) =>
    row.forEach((v, c) => {
      const n = Math.max(1, Math.round(v * 12));
      for (let k = 0; k < n; k++) out.push({ r, c, land: lerp(COUNT_A + 0.4, COUNT_B, rand()) });
    }),
  );
  return out;
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const chart = tl.channel('chart', 0);
  const start = tl.channel('start', 0);
  const tags = tl.channel('tags', 0);
  const rig1 = tl.channel('rig1', 0);
  const rig2 = tl.channel('rig2', 0);
  const rig3 = tl.channel('rig3', 0);
  const stamp = tl.channel('stamp', 0);
  const rigSmall = tl.channel('rigSmall', 0);
  const xLabel = tl.channel('xLabel', 0);
  const yLabel = tl.channel('yLabel', 0);
  const xAxis = tl.channel('xAxis', 0);
  const yAxis = tl.channel('yAxis', 0);
  const pR = tl.channel('pR', 0);
  const pU = tl.channel('pU', 0);
  const pF = tl.channel('pF', 0);
  const pFr = tl.channel('pFr', 0);
  const pD = tl.channel('pD', 0);
  const dip = tl.channel('dip', 0);
  const m80 = tl.channel('m80', 0);
  const v80F = tl.channel('v80F', 0);
  const v80R = tl.channel('v80R', 0);
  const view = tl.channel<View>('view', FULL);
  const band = tl.channel('band', 0);
  const m10 = tl.channel('m10', 0);
  const v10D = tl.channel('v10D', 0);
  const cluster = tl.channel('cluster', 0);
  const wall = tl.channel('wall', 0);
  const receipt = tl.channel('receipt', 0);
  const cross = tl.channel('cross', 0);
  const strip = tl.channel('strip', 0);
  const recount = tl.channel('recount', 0);
  const liveBadge = tl.channel('liveBadge', 0);
  const arrows = tl.channel('arrows', 0);
  const comeIn = tl.channel('comeIn', 0);
  const goHome = tl.channel('goHome', 0);
  const checks = tl.channel('checks', 0);
  const c1 = tl.channel('c1', 0);
  const c2 = tl.channel('c2', 0);
  const lenBar = tl.channel('lenBar', 0);
  const c3 = tl.channel('c3', 0);
  const glowAll = tl.channel('glowAll', 0);
  const hiD = tl.channel('hiD', 0);
  const s1 = tl.channel('s1', 0);
  const s2 = tl.channel('s2', 0);
  const s3 = tl.channel('s3', 0);
  const s4 = tl.channel('s4', 0);
  const leads = tl.channel('leads', 0);
  const next = tl.channel('next', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: the start line of the race, the rig, the table
  tl.tween(chart, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(start, 1, { at: 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(tags, 1, { at: voice.on(0, 'race') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(rig1, 1, { at: voice.on(0, 'four consumer'), dur: 0.5, ease: ease.enter });
  tl.tween(rig2, 1, { at: voice.on(0, 'one server'), dur: 0.5, ease: ease.enter });
  tl.tween(rig3, 1, { at: voice.on(0, 'eighty billion'), dur: 0.5, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(0, 'published'), dur: 0.5, ease: ease.pop });

  // line 1: axes named; random and uniform climb; uniform's dip
  tl.tween(xAxis, 1, { at: voice.on(1, 'Across') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(xLabel, 1, { at: voice.on(1, 'Across'), dur: 0.6, ease: ease.enter });
  tl.tween(yAxis, 1, { at: voice.on(1, 'Up the side') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(yLabel, 1, { at: voice.on(1, 'Up the side'), dur: 0.6, ease: ease.enter });
  tl.tween(rigSmall, 1, { at: voice.on(1, 'Random') - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(pR, 1, { at: voice.on(1, 'Random'), dur: 2.2, ease: ease.linear });
  tl.tween(pU, 1, { at: voice.on(1, 'Random'), dur: 2.2, ease: ease.linear });
  tl.tween(dip, 1, { at: voice.on(1, 'dips'), dur: 0.6, ease: ease.enter });

  // line 2: frequency pulls away; 80%
  const l2 = voice.at(2);
  tl.tween(dip, 0, { at: l2, dur: 0.5, ease: ease.enter });
  for (const ch of [rig1, rig2, rig3, stamp]) tl.tween(ch, 0, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(pF, 1, { at: voice.on(2, 'pulls away'), dur: 2.6, ease: ease.linear });
  tl.tween(pFr, 1, { at: voice.on(2, 'pulls away') + 0.2, dur: 2.6, ease: ease.linear });
  tl.tween(m80, 1, { at: voice.on(2, 'eighty percent'), dur: 0.7, ease: ease.draw });
  tl.tween(v80F, 1, { at: voice.on(2, 'one hundred'), dur: 0.5, ease: ease.pop });
  tl.tween(v80R, 1, { at: voice.on(2, 'lead'), dur: 0.5, ease: ease.pop });

  // line 3: the scarce end; dynamic update at 10%
  const l3 = voice.at(3);
  for (const ch of [m80, v80F, v80R]) tl.tween(ch, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(view, ZOOM, { at: voice.on(3, 'interesting'), dur: 1.4, ease: ease.move });
  tl.tween(band, 1, { at: voice.on(3, 'where seats'), dur: 0.6, ease: ease.enter });
  tl.tween(m10, 1, { at: voice.on(3, 'ten percent'), dur: 0.6, ease: ease.draw });
  tl.tween(pD, 1, { at: voice.on(3, 'dynamic'), dur: 1.6, ease: ease.linear });
  tl.tween(v10D, 1, { at: voice.on(3, 'seventy'), dur: 0.5, ease: ease.pop });
  tl.tween(cluster, 1, { at: voice.on(3, 'near fifty'), dur: 0.6, ease: ease.enter });

  // line 4: the wall, live counting
  const l4 = voice.at(4);
  tl.tween(chart, 0, { at: l4, dur: 0.6, ease: ease.enter });
  for (const ch of [band, m10, v10D, cluster]) tl.tween(ch, 0, { at: l4, dur: 0.5, ease: ease.enter });
  tl.tween(wall, 1, { at: l4 + 0.3, dur: 0.9, ease: ease.enter });
  tl.tween(view, FULL, { at: l4 + 0.6, dur: 0.1, ease: ease.linear });
  tl.tween(receipt, 1, { at: voice.on(4, 'cheat'), dur: 0.6, ease: ease.enter });
  tl.tween(cross, 1, { at: voice.on(4, 'refuses'), dur: 0.7, ease: ease.move });
  tl.tween(strip, 1, { at: voice.on(4, 'long prefill') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(receipt, 0, { at: voice.on(4, 'counts') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(recount, 1, { at: COUNT_A, dur: COUNT_B - COUNT_A, ease: ease.linear });
  tl.tween(liveBadge, 1, { at: voice.on(4, 'live') - 0.1, dur: 0.5, ease: ease.pop });

  // line 5: the reshuffle
  tl.tween(arrows, 1, { at: voice.on(5, 'redistributes'), dur: 3.0, ease: ease.linear });
  tl.tween(comeIn, 1, { at: voice.on(5, 'pulled'), dur: 0.9, ease: ease.move });
  tl.tween(goHome, 1, { at: voice.on(5, 'wallflowers'), dur: 0.9, ease: ease.move });

  // line 6: three conditions
  const l6 = voice.at(6);
  for (const ch of [wall, strip, liveBadge]) tl.tween(ch, 0, { at: l6, dur: 0.6, ease: ease.enter });
  tl.tween(arrows, 0, { at: l6, dur: 0.4, ease: ease.enter });
  tl.tween(checks, 1, { at: voice.on(6, 'three'), dur: 0.8, ease: ease.linear });
  tl.tween(c1, 1, { at: voice.on(6, 'update flag'), dur: 0.5, ease: ease.pop });
  tl.tween(c2, 1, { at: voice.on(6, 'prefill threshold'), dur: 0.5, ease: ease.pop });
  tl.tween(lenBar, 0.6, { at: voice.on(6, 'three'), dur: voice.on(6, 'long enough') - voice.on(6, 'three'), ease: ease.linear });
  tl.tween(lenBar, 1, { at: voice.on(6, 'long enough'), dur: 0.9, ease: ease.move });
  tl.tween(c3, 1, { at: voice.on(6, 'cross'), dur: 0.5, ease: ease.pop });
  tl.tween(glowAll, 1, { at: voice.after(6, 'cross it'), dur: 0.4, ease: ease.enter });

  // line 7: the whole chart, the four parts, next
  const l7 = voice.at(7);
  for (const ch of [checks, c1, c2, c3, lenBar, glowAll]) tl.tween(ch, 0, { at: l7, dur: 0.6, ease: ease.enter });
  tl.tween(chart, 1, { at: l7 + 0.4, dur: 0.9, ease: ease.enter });
  tl.tween(hiD, 1, { at: voice.on(7, 'expert shuffle'), dur: 0.8, ease: ease.enter });
  tl.tween(s1, 1, { at: voice.on(7, 'budget'), dur: 0.5, ease: ease.pop });
  tl.tween(s2, 1, { at: voice.on(7, 'four ways'), dur: 0.5, ease: ease.pop });
  tl.tween(s3, 1, { at: voice.on(7, 'deferral dial'), dur: 0.5, ease: ease.pop });
  tl.tween(s4, 1, { at: voice.on(7, 'live reshuffle'), dur: 0.5, ease: ease.pop });
  tl.tween(leads, 1, { at: voice.after(7, 'reshuffle') + 0.2, dur: 0.8, ease: ease.draw });
  tl.tween(next, 1, { at: voice.on(7, 'precision'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, chart, start, tags, rig1, rig2, rig3, stamp, rigSmall, xLabel, yLabel, pR, pU, pF, pFr, pD, dip, m80, v80F, v80R,
    xAxis, yAxis, view, band, m10, v10D, cluster, wall, receipt, cross, strip, recount, liveBadge, arrows, comeIn, goHome, checks, c1, c2,
    lenBar, c3, glowAll, hiD, s1, s2, s3, s4, leads, next,
  };
}
const scene = buildScene();

function Check({ x, y, p, glow, label, mono }: { x: number; y: number; p: number; glow: number; label: string; mono?: boolean }) {
  return (
    <g>
      {glow > 0.01 && <circle cx={x} cy={y} r={40} fill={GREEN} opacity={0.25 * glow} />}
      <circle cx={x} cy={y} r={28} fill={p > 0.5 ? GREEN : '#1b1f2b'} stroke={p > 0.5 ? GREEN : INK} strokeOpacity={p > 0.5 ? 1 : 0.5} strokeWidth={3} />
      {p > 0.01 && (
        <path
          d={`M${x - 11},${y + 1} L${x - 3},${y + 9} L${x + 12},${y - 8}`}
          fill="none"
          stroke="#0b0d14"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={`${40 * clamp01(p)} 40`}
        />
      )}
      <text x={x + 46} y={y + 9} fill={INK} fontFamily={mono ? MONO : undefined} fontSize={30} fontWeight={mono ? 500 : 700}>
        {label}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const time = s.t;
  const life = s.get(S.life);
  const chart = s.get(S.chart);
  const v = s.get(S.view);
  const X = (pct: number): number => CH.x0 + ((pct - v.a) / (v.b - v.a)) * (CH.x1 - CH.x0);
  const Y = (tps: number): number => CH.y1 - ((tps - v.lo) / (v.hi - v.lo)) * (CH.y1 - CH.y0);
  const prog: Record<StratKey, number> = {
    random: s.get(S.pR),
    uniform: s.get(S.pU),
    front: s.get(S.pFr),
    frequency: s.get(S.pF),
    dynamic: s.get(S.pD),
  };
  const hiD = s.get(S.hiD);
  const pathOf = (k: StratKey): string => {
    const p = prog[k] * 100;
    const vals = BENCH[k];
    const pts: string[] = [];
    for (let i = 0; i < RATIOS.length; i++) {
      if (RATIOS[i] <= p) pts.push(`${X(RATIOS[i])},${Y(vals[i])}`);
      else {
        const u = (p - RATIOS[i - 1]) / 10;
        pts.push(`${X(p)},${Y(lerp(vals[i - 1], vals[i], u))}`);
        break;
      }
    }
    return pts.length > 1 ? `M${pts.join(' L')}` : '';
  };
  const at = (k: StratKey, pct: number): number => BENCH[k][RATIOS.indexOf(pct)];
  const xStep = v.b - v.a > 50 ? 50 : 10;
  const yStep = v.hi - v.lo > 40 ? 20 : 10;
  const xt: number[] = [];
  for (let t = 0; t <= v.b + 0.01; t += xStep) if (t >= v.a) xt.push(t);
  const yt: number[] = [];
  for (let t = Math.ceil(v.lo / yStep) * yStep; t <= v.hi; t += yStep) yt.push(t);
  const zoomed = v.b < 60;
  const xAxis = smooth(s.get(S.xAxis));
  const yAxis = smooth(s.get(S.yAxis));

  // wall look for lines 4-5
  const recount = s.get(S.recount);
  const comeIn = s.get(S.comeIn);
  const goHome = s.get(S.goHome);
  const landedFlash = (r: number, c: number): number => {
    let f = 0;
    for (const d of drops) if (d.r === r && d.c === c && time >= d.land && time < d.land + 0.4) f = Math.max(f, 1 - (time - d.land) / 0.4);
    return f;
  };
  const wallLook = (r: number, c: number) => {
    const bY = Math.pow(glowOf(HEAT[r][c]), 1.7);
    const bL = Math.pow(glowOf(LIVE[r][c]), 1.7);
    const b = lerp(bY, bL, smooth(recount)) * (1 + 0.06 * Math.sin(life * Math.PI * 2 * 26 + r * 1.3 + c));
    const yest = RANK[r][c] < 4;
    const live = LRANK[r][c] < 4;
    let ring = 0;
    let dy = 0;
    let ringColor = PURPLE;
    if (yest && live) ring = 1;
    else if (yest && !live) {
      ring = 1 - goHome;
      dy = 0;
    } else if (!yest && live) {
      ring = comeIn;
      ringColor = comeIn < 0.99 ? GREEN : PURPLE;
    }
    return { b: clamp01(b + 0.35 * landedFlash(r, c)), ring, dy, ringColor };
  };

  const wall = s.get(S.wall);
  const strip = s.get(S.strip);
  const arrows = s.get(S.arrows);

  // prompt tokens streaming over the wall
  const tokens = [];
  if (strip > 0.001) {
    const speed = 160;
    const off = (time * speed) % 40;
    for (let i = 0; i < 24; i++) {
      const x = WALL.x0 - 40 + i * 40 + off;
      if (x < WALL.x0 - 10 || x > WALL.x0 + WALL_W - 20) continue;
      tokens.push(<rect key={i} x={x} y={112} width={30} height={22} rx={6} fill={INK} opacity={0.75 * strip} />);
    }
  }
  const falling = [];
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    const u = (time - (d.land - 0.45)) / 0.45;
    if (u < 0 || u >= 1) continue;
    const x = cellX(d.c) + WALL.cell / 2;
    const y = lerp(134, cellY(d.r) + WALL.cell / 2, u * u);
    falling.push(<circle key={i} cx={x} cy={y} r={4.5} fill="#ffffff" opacity={0.9} />);
  }

  const checks = s.get(S.checks);
  const glowAll = s.get(S.glowAll);
  const lenBar = s.get(S.lenBar);
  const TH = { x0: 260, thr: 760, max: 1000, y: 450 };

  const steps = [
    { ch: S.s1, t: 'budget' },
    { ch: S.s2, t: 'four deals' },
    { ch: S.s3, t: 'deferral dial' },
    { ch: S.s4, t: 'live reshuffle' },
  ];

  return (
    <>
      <defs>
        <WallDefs id={ID} />
        <clipPath id={`${ID}-clip`}>
          <rect x={CH.x0 - 2} y={CH.y0 - 30} width={CH.x1 - CH.x0 + 14} height={CH.y1 - CH.y0 + 32} />
        </clipPath>
        <linearGradient id={`${ID}-paper`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.4} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.18} />
        </linearGradient>
      </defs>
      <Backdrop id={ID} cx={560} cy={300} color={GREEN} op={0.07} />

      {/* ===== the chart ===== */}
      {chart > 0.001 && (
        <g opacity={chart}>
          {/* grid and axes */}
          {yt.map((t) => (
            <g key={`y${t}`} opacity={yAxis}>
              <line x1={CH.x0} x2={CH.x1} y1={Y(t)} y2={Y(t)} stroke="#ffffff" strokeOpacity={0.07} />
              <Txt x={CH.x0 - 12} y={Y(t) + 7} size={20} anchor="end" color={MUTED}>
                {t}
              </Txt>
            </g>
          ))}
          {xt.map((t) => (
            <Txt key={`x${t}`} x={X(t)} y={CH.y1 + 30} size={20} anchor="middle" color={MUTED} op={xAxis}>
              {`${t}%`}
            </Txt>
          ))}
          {/* the track: the x axis is there from the start, its scale comes when it is named */}
          <line x1={CH.x0} x2={CH.x1 + 10} y1={CH.y1} y2={CH.y1} stroke={INK} strokeOpacity={0.5} strokeWidth={2} />
          {yAxis > 0.001 && (
            <g>
              <line x1={CH.x0} x2={CH.x0} y1={CH.y1} y2={CH.y1 - (CH.y1 - CH.y0 + 20) * yAxis} stroke={INK} strokeOpacity={0.5} strokeWidth={2} />
              {/* the axis starts at 50, not at zero: a break */}
              <g opacity={yAxis}>
                <rect x={CH.x0 - 9} y={CH.y1 - 30} width={18} height={12} fill="#0b0d14" />
                <path d={`M${CH.x0 - 9},${CH.y1 - 24} l18,-7 M${CH.x0 - 9},${CH.y1 - 17} l18,-7`} stroke={INK} strokeOpacity={0.7} strokeWidth={2} />
              </g>
            </g>
          )}
          <Txt x={(CH.x0 + CH.x1) / 2} y={CH.y1 + 62} size={24} anchor="middle" op={s.get(S.xLabel)} weight={600}>
            % of experts on the cards
          </Txt>
          <g transform={`translate(${CH.x0 - 62},${(CH.y0 + CH.y1) / 2}) rotate(-90)`}>
            <Txt x={0} y={0} size={24} anchor="middle" op={s.get(S.yLabel)} weight={600}>
              tokens per second
            </Txt>
          </g>

          {/* the scarce band */}
          {s.get(S.band) > 0.001 && (
            <rect x={X(0)} y={CH.y0 - 20} width={X(20) - X(0)} height={CH.y1 - CH.y0 + 20} fill={GREEN} opacity={0.08 * s.get(S.band)} />
          )}
          {s.get(S.band) > 0.001 && (
            <Txt x={X(20) - 10} y={CH.y1 - 14} size={24} anchor="end" color={GREEN} weight={700} op={s.get(S.band)}>
              seats scarce
            </Txt>
          )}

          <g clipPath={`url(#${ID}-clip)`}>
            {/* lines */}
            {ORDER.map((k) => {
              const d = pathOf(k);
              if (!d) return null;
              const isD = k === 'dynamic';
              const isF = k === 'frequency';
              const w = isD ? 5 + 2 * hiD : isF ? 4.5 : 3.5;
              return (
                <g key={k}>
                  {isD && <path d={d} fill="none" stroke={GREEN} strokeWidth={16} strokeOpacity={0.15 + 0.15 * hiD} strokeLinecap="round" strokeLinejoin="round" />}
                  <path d={d} fill="none" stroke={STRAT_COLOR[k]} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              );
            })}
            {/* uniform's dip */}
            {s.get(S.dip) > 0.001 && (
              <g opacity={s.get(S.dip)}>
                <line x1={X(40)} y1={Y(66.82)} x2={X(50)} y2={Y(65.25)} stroke={STRAT_COLOR.uniform} strokeWidth={12} strokeOpacity={0.45} strokeLinecap="round" />
                <circle cx={X(50)} cy={Y(65.25)} r={8} fill={STRAT_COLOR.uniform} />
                <circle cx={X(50)} cy={Y(70.38)} r={8} fill={STRAT_COLOR.random} />
              </g>
            )}
            {/* 80% marker */}
            {s.get(S.m80) > 0.001 && (
              <g opacity={s.get(S.m80)}>
                <line x1={X(80)} x2={X(80)} y1={CH.y1} y2={lerp(CH.y1, CH.y0 - 10, smooth(s.get(S.m80)))} stroke={INK} strokeWidth={2} strokeDasharray="6 6" />
              </g>
            )}
            {s.get(S.v80F) > 0.001 && <circle cx={X(80)} cy={Y(100.67)} r={10 * clamp01(s.get(S.v80F))} fill={HOT} stroke="#0b0d14" strokeWidth={2} />}
            {s.get(S.v80R) > 0.001 && <circle cx={X(80)} cy={Y(79.71)} r={10 * clamp01(s.get(S.v80R))} fill={STRAT_COLOR.random} stroke="#0b0d14" strokeWidth={2} />}
            {/* 10% marker and dots */}
            {s.get(S.m10) > 0.001 && (
              <g opacity={s.get(S.m10)}>
                <line x1={X(10)} x2={X(10)} y1={CH.y1} y2={lerp(CH.y1, CH.y0 - 10, smooth(s.get(S.m10)))} stroke={INK} strokeWidth={2} strokeDasharray="6 6" />
                {(['uniform', 'random', 'front', 'frequency'] as StratKey[]).map((k) => (
                  <circle key={k} cx={X(10)} cy={Y(at(k, 10))} r={7} fill={STRAT_COLOR[k]} stroke="#0b0d14" strokeWidth={1.5} />
                ))}
              </g>
            )}
            {s.get(S.v10D) > 0.001 && <circle cx={X(10)} cy={Y(70.22)} r={12 * clamp01(s.get(S.v10D))} fill={GREEN} stroke="#0b0d14" strokeWidth={2} />}
          </g>

          {/* the race's start line */}
          {s.get(S.start) > 0.001 &&
            ORDER.map((k) =>
              prog[k] > 0.02 ? null : (
                <circle key={k} cx={X(0)} cy={Y(BENCH[k][0])} r={(12 + 1.5 * Math.sin(life * Math.PI * 2 * 30 + ORDER.indexOf(k))) * clamp01(s.get(S.start))} fill={STRAT_COLOR[k]} stroke="#0b0d14" strokeWidth={1.5} />
              ),
            )}
          {/* labels that sit outside the clip */}
          {s.get(S.dip) > 0.001 && (
            <g opacity={s.get(S.dip)}>
              <Txt x={X(50) + 16} y={Y(65.25) + 34} size={24} color={STRAT_COLOR.uniform} weight={700}>
                uniform 66.82 → 65.25
              </Txt>
              <Txt x={X(50) - 14} y={Y(70.38) - 18} size={24} anchor="end" color={STRAT_COLOR.random} weight={700}>
                random 70.38
              </Txt>
            </g>
          )}
          {s.get(S.m80) > 0.001 && (
            <Txt x={X(80)} y={CH.y0 - 20} size={24} anchor="middle" weight={700} op={s.get(S.m80)}>
              at 80%
            </Txt>
          )}
          {s.get(S.v80F) > 0.001 && (
            <g opacity={clamp01(s.get(S.v80F))}>
              <Txt x={X(80) - 18} y={Y(100.67) - 52} size={22} anchor="end" color={HOT}>
                <tspan>frequency </tspan>
                <tspan x={X(80) - 18} dy={46} fontSize={44} fontWeight={800}>
                  100.67
                </tspan>
              </Txt>
            </g>
          )}
          {s.get(S.v80R) > 0.001 && (
            <g opacity={clamp01(s.get(S.v80R))}>
              <path d={`M${X(80) + 16},${Y(100.67)} h10 V${Y(79.71)} h-10`} fill="none" stroke={INK} strokeWidth={2.5} />
              <Txt x={X(80) + 20} y={Y(79.71) + 46} size={36} anchor="start" color={STRAT_COLOR.random} weight={800}>
                79.71
              </Txt>
              <Txt x={X(80) + 20} y={Y(79.71) + 72} size={22} anchor="start" color={STRAT_COLOR.random}>
                random
              </Txt>
            </g>
          )}
          {s.get(S.m10) > 0.001 && (
            <Txt x={X(10)} y={CH.y0 - 20} size={24} anchor="middle" weight={700} op={s.get(S.m10)}>
              at 10%
            </Txt>
          )}
          {s.get(S.v10D) > 0.001 && zoomed && (
            <g opacity={clamp01(s.get(S.v10D))}>
              <Txt x={X(10) - 24} y={Y(70.22) - 72} size={24} anchor="end" color={GREEN} weight={600}>
                <tspan>dynamic update </tspan>
                <tspan x={X(10) - 24} dy={58} fontSize={56} fontWeight={800}>
                  70.22
                </tspan>
              </Txt>
            </g>
          )}
          {s.get(S.cluster) > 0.001 && zoomed && (
            <g opacity={s.get(S.cluster)}>
              <path d={`M${X(10) + 18},${Y(58.6) - 4} h10 V${Y(56.57) + 4} h-10`} fill="none" stroke={INK} strokeWidth={2.5} />
              <Txt x={X(10) + 40} y={Y(56.57) + 44} size={26} weight={700}>
                static strategies: 56.57 to 58.60
              </Txt>
            </g>
          )}

          {/* the leads bracket (line 7) */}
          {s.get(S.leads) > 0.001 && (
            <g opacity={s.get(S.leads)}>
              <path
                d={`M${X(10)},${Y(86) + 10} v-10 H${X(50)} v10`}
                fill="none"
                stroke={GREEN}
                strokeWidth={3}
                strokeDasharray={`${600 * s.get(S.leads)} 600`}
              />
              <Txt x={(X(10) + X(50)) / 2} y={Y(86) - 14} size={24} anchor="middle" color={GREEN} weight={700}>
                dynamic leads, 10% to 50%
              </Txt>
            </g>
          )}

          {/* name tags at the right, joined to each line's end */}
          {ORDER.map((k, i) => {
            const p = smooth(clamp01(s.get(S.tags) * 6 - i));
            if (p <= 0.001) return null;
            const ty = TAG_Y[k];
            return (
              <g key={k} opacity={p}>
                <rect x={TAG_X} y={ty - 11} width={22} height={6} rx={3} fill={STRAT_COLOR[k]} />
                <Txt x={TAG_X + 32} y={ty} size={k === 'dynamic' ? 28 : 26} color={STRAT_COLOR[k]} weight={k === 'dynamic' ? 800 : 600}>
                  {STRAT_NAME[k]}
                </Txt>
              </g>
            );
          })}

          {/* the rig */}
          {(() => {
            const small = smooth(s.get(S.rigSmall));
            const cx = lerp((CH.x0 + CH.x1) / 2, CH.x0 + 20, small);
            const anchor = small > 0.5 ? 'start' : 'middle';
            const y0 = lerp(220, CH.y0 + 30, small);
            const size = lerp(32, 22, small);
            const gap = lerp(48, 30, small);
            return (
              <g>
                <Txt x={cx} y={y0} size={size} anchor={anchor} weight={700} op={s.get(S.rig1)}>
                  {s.get(S.rig2) > 0.5 ? '4x RTX 4090 · Xeon Gold 6454S' : '4x RTX 4090'}
                </Txt>
                <Txt x={cx} y={y0 + gap} size={size} anchor={anchor} weight={700} op={s.get(S.rig3)}>
                  Qwen3-Next-80B-A3B (FP8)
                </Txt>
                <Txt x={cx} y={y0 + gap * 2} size={Math.max(22, size * 0.8)} anchor={anchor} color={MUTED} op={s.get(S.stamp) * (1 - small)}>
                  the project's own benchmark
                </Txt>
              </g>
            );
          })()}

          {/* the four parts (line 7) */}
          {s.get(S.s1) > 0.001 && (
            <text x={CH.x0} y={70} fontFamily={FONT} fontSize={28} fontWeight={700}>
              {steps.map((st, i) => {
                const p = clamp01(s.get(st.ch));
                return (
                  <tspan key={st.t} fill={i === 3 ? GREEN : INK} fillOpacity={p}>
                    {i > 0 ? '  ·  ' : ''}
                    {st.t}
                  </tspan>
                );
              })}
            </text>
          )}
          {s.get(S.next) > 0.001 && (
            <Txt x={TAG_X} y={440} size={26} color={INK} weight={700} op={s.get(S.next)}>
              next: precision
            </Txt>
          )}
        </g>
      )}

      {/* ===== the wall, live (lines 4-5) ===== */}
      {wall > 0.001 && (
        <g opacity={wall}>
          <ExpertWall id={ID} look={wallLook} />
          <LayerLabels firstOnly />
          {falling}
          {MOVES.map((m, i) => (
            <SwapArrow
              key={i}
              x1={cellX(m.from) + WALL.cell / 2}
              y1={cellY(m.r) + 4}
              x2={cellX(m.to) + WALL.cell / 2}
              y2={cellY(m.r) + 4}
              p={clamp01(arrows * (ROWS + 1) - m.r - i * 0.02)}
              op={arrows * (1 - goHome * 0.999)}
              bend={-34}
            />
          ))}
          {arrows > 0.001 && comeIn < 0.999 && (
            <Txt x={WALL.x0 + WALL_W + 30} y={260} size={26} color={GREEN} weight={700} op={clamp01(arrows * 6) * (1 - comeIn)}>
              seats move
            </Txt>
          )}
          {comeIn > 0.001 && (
            <Txt x={WALL.x0 + WALL_W + 30} y={260} size={26} color={PURPLE_SOFT} weight={700} op={comeIn}>
              pulled onto the card
            </Txt>
          )}
          {goHome > 0.001 && (
            <Txt x={WALL.x0 + WALL_W + 30} y={330} size={26} color={MUTED} weight={700} op={goHome}>
              cold ones: sent home
            </Txt>
          )}
        </g>
      )}
      {strip > 0.001 && (
        <g opacity={strip}>
          <line x1={WALL.x0} x2={WALL.x0 + WALL_W} y1={123} y2={123} stroke={INK} strokeOpacity={0.15} strokeWidth={26} strokeLinecap="round" />
          {tokens}
          <Txt x={WALL.x0} y={82} size={26} weight={700}>
            prefill: the model reads your prompt
          </Txt>
        </g>
      )}
      {s.get(S.liveBadge) > 0.001 && (
        <g opacity={clamp01(s.get(S.liveBadge))} transform={`translate(${WALL.x0 + WALL_W - 60},74)`}>
          <circle cx={-26} cy={0} r={9 + 2 * Math.sin(life * Math.PI * 2 * 40)} fill={GREEN} />
          <Txt x={-8} y={10} size={30} color={GREEN} weight={800}>
            live
          </Txt>
        </g>
      )}
      {wall > 0.001 && <MadeUp x={1240} y={500} anchor="end" text="made-up routing" op={wall} />}
      {/* yesterday's receipt, set aside: dynamic update does not need it */}
      {s.get(S.receipt) > 0.001 && (
        <g opacity={s.get(S.receipt)} transform={`translate(${1020 + 14 * smooth(s.get(S.cross))},${170 + 10 * smooth(s.get(S.cross))}) rotate(${9 * smooth(s.get(S.cross))},95,115)`}>
          <path d="M0,0 h190 v220 l-19,10 -19,-10 -19,10 -19,-10 -19,10 -19,-10 -19,10 -19,-10 -19,10 -19,-10 Z" fill="#efe9dc" />
          <path d="M0,0 h190 v220 l-19,10 -19,-10 -19,10 -19,-10 -19,10 -19,-10 -19,10 -19,-10 -19,10 -19,-10 Z" fill={`url(#${ID}-paper)`} />
          <text x={95} y={44} fill="#5a4a2a" fontFamily={MONO} fontSize={18} fontWeight={700} textAnchor="middle">
            activation_stats.pt
          </text>
          {HEAT.map((row, r) => row.map((hv, c) => <rect key={`${r}-${c}`} x={14 + c * 10.4} y={68 + r * 24 + 20 - (4 + (hv / 0.9) * 18)} width={7} height={4 + (hv / 0.9) * 18} fill={hv > 0.3 ? '#a8660a' : '#7a7468'} />))}
        </g>
      )}
      {s.get(S.receipt) > 0.001 && (
        <g opacity={s.get(S.receipt) * s.get(S.cross)}>
          <Txt x={1125} y={128} size={26} anchor="middle" color={MUTED} weight={700}>
            yesterday's:
          </Txt>
          <Txt x={1125} y={156} size={26} anchor="middle" color={MUTED} weight={700}>
            not needed
          </Txt>
        </g>
      )}

      {/* ===== three conditions (line 6) ===== */}
      {checks > 0.001 && (
        <g opacity={clamp01(checks * 2)}>
          {[
            { p: s.get(S.c1), label: '--kt-enable-dynamic-expert-update', mono: true },
            { p: s.get(S.c2), label: '--kt-gpu-prefill-token-threshold', mono: true },
            { p: s.get(S.c3), label: 'prompt length ≥ threshold', mono: false },
          ].map((c, i) => {
            const o = smooth(clamp01(checks * 4 - i));
            return (
              <g key={i} opacity={o} transform={`translate(${(1 - o) * -20},0)`}>
                <Check x={TH.x0 + 10} y={150 + i * 88} p={c.p} glow={glowAll} label={c.label} mono={c.mono} />
              </g>
            );
          })}
          {/* prompt length vs threshold */}
          {checks > 0.001 && (
            <g>
              <rect x={TH.x0} y={TH.y - 18} width={TH.max - TH.x0} height={36} rx={18} fill="#ffffff" fillOpacity={0.06} />
              <rect x={TH.x0} y={TH.y - 18} width={(TH.max - 60 - TH.x0) * lenBar} height={36} rx={18} fill={lenBar > (TH.thr - TH.x0) / (TH.max - 60 - TH.x0) ? GREEN : INK} fillOpacity={0.85} />
              <g opacity={clamp01(s.get(S.c2))}>
              <line x1={TH.thr} x2={TH.thr} y1={TH.y - 40} y2={TH.y + 40} stroke={HOT} strokeWidth={4} strokeLinecap="round" />
              <Txt x={TH.thr} y={TH.y - 52} size={24} anchor="middle" color={HOT} weight={700}>
                threshold
              </Txt>
              <Txt x={TH.thr + 14} y={TH.y + 66} size={22} color={MUTED}>
                docs' example: 512
              </Txt>
              </g>
              <Txt x={TH.x0} y={TH.y - 32} size={24} weight={600}>
                prompt length
              </Txt>
            </g>
          )}
        </g>
      )}
    </>
  );
}

export const vizScene = () => scene;

// Test-Time Compute, chapter 1: one question prints a right and a wrong ticket; 300 problems become a mosaic of odds,
// one of them draws twenty times, the mosaic falls into its histogram (average 49.7%), and ends as a face-down pile.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import type { ReactNode } from 'react';
import recording from './chapter-1.voice.json';
import {
  CREAM,
  CastDefs,
  DIM,
  GOLD,
  GOLD_LIT,
  INK,
  Lens,
  M,
  MINI_TICKET,
  PILE,
  PILE_RANK,
  Padlock,
  RIGHT_LIT,
  SOFT,
  SUITE_P,
  Stamp,
  T,
  Ticket,
  WRONG_LIT,
  bump,
  clamp01,
  heat,
  lerp,
  mix,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-test-time-1';

// ── the suite, sorted by odds ──────────────────────────────────────────────
const P = SUITE_P;
const ORDER = Array.from({ length: M }, (_, i) => i).sort((a, b) => P[a] - P[b]);
const PS = ORDER.map((i) => P[i]); // p of tile k, ascending
const PASS1 = P.reduce((a, b) => a + b, 0) / M; // 0.497
const PICK = P.reduce((b, p, i) => (Math.abs(p - 0.55) < Math.abs(P[b] - 0.55) ? i : b), 0);
const PICK_K = ORDER.indexOf(PICK);
const DRAWS: boolean[] = (() => {
  const r = mulberry32(101);
  return Array.from({ length: 20 }, () => r() < P[PICK]);
})();
const HITS = DRAWS.filter(Boolean).length; // 13

// ── layouts ────────────────────────────────────────────────────────────────
const TILE = 22;
// grid: 20 columns × 15 rows, odds rising left to right, lowest at the bottom of each column
const GC = 27;
const GX0 = 640 - 10 * GC + GC / 2;
const GY0 = 96 + GC / 2;
const gridPos = (k: number) => {
  const col = Math.floor(k / 15);
  const row = 14 - (k % 15);
  return { x: GX0 + col * GC, y: GY0 + row * GC };
};
// histogram: ten bins of width 0.1, three tiles wide, one tile = one problem
const HX0 = 190;
const HW = 900;
const HBASE = 452;
const HP = 24;
const hx = (p: number) => HX0 + p * HW;
const BIN = PS.map((p) => Math.min(9, Math.floor(p * 10)));
const BIN_COUNT = Array.from({ length: 10 }, (_, b) => BIN.filter((x) => x === b).length);
const histPos = (() => {
  const seen = new Array(10).fill(0) as number[];
  return PS.map((_, k) => {
    const b = BIN[k];
    const j = seen[b]++;
    const row = Math.floor(j / 3);
    const c = j % 3;
    return { x: hx((b + 0.5) / 10) + (c - 1) * HP, y: HBASE - HP / 2 - row * HP, b, row };
  });
})();
const binTop = (b: number) => HBASE - Math.ceil(BIN_COUNT[b] / 3) * HP;
// roll: the first tickets out of the question card
const ROLL = 20;
const rollPos = (j: number) => {
  const row = j < 10 ? 0 : 1;
  const i = j % 10;
  return { x: 640 + (i - 4.5) * 112, y: row === 0 ? 352 : 432 };
};
const MINI = MINI_TICKET;

// the twenty draws
const SLOT_W = 70;
const SLOT_H = 46;
const SX0 = 120;
const slotPos = (i: number) => ({ x: SX0 + (i % 10) * 80, y: 306 + Math.floor(i / 10) * 72 });
const HIT_IDX = DRAWS.map((h, i) => (h ? i : -1)).filter((i) => i >= 0);
const stackPos = (n: number) => ({ x: 1080 + (n - 6) * 3.2, y: 470 - n * 5 });

// the four hardest problems stay locked
const LOCKED = 4;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 · one question, two tickets
  const qIn = ch('qIn');
  tl.tween(qIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const pairU = ch('pairU');
  tl.tween(pairU, 1, { at: voice.on(0, 'twice') - 0.1, dur: 0.9, ease: ease.move });
  const sameU = ch('sameU');
  tl.tween(sameU, 1, { at: voice.on(0, 'same'), dur: 0.5, ease: ease.enter });
  const rollU = ch('rollU');
  tl.tween(rollU, 1, { at: voice.on(0, 'lottery'), dur: 2.6, ease: ease.move });

  // line 1 · three hundred problems
  const snapU = ch('snapU');
  tl.tween(snapU, 1, { at: voice.on(1, 'three hundred') - 0.1, dur: 1.5, ease: ease.move });
  const blueU = ch('blueU');
  tl.tween(blueU, 1, { at: voice.on(1, 'Blue'), dur: 0.5, ease: ease.enter });
  const warmU = ch('warmU');
  tl.tween(warmU, 1, { at: voice.on(1, 'warm'), dur: 0.5, ease: ease.enter });
  const midU = ch('midU');
  tl.tween(midU, 1, { at: voice.on(1, 'in between'), dur: 1.6, ease: ease.linear });

  // line 2 · one middling problem, twenty draws
  const zoomU = ch('zoomU');
  tl.tween(zoomU, 1, { at: voice.on(2, 'Zoom'), dur: 1.3, ease: ease.move });
  const rateU = ch('rateU');
  tl.tween(rateU, 1, { at: voice.on(2, 'fifty five'), dur: 0.5, ease: ease.enter });
  const slotsU = ch('slotsU');
  tl.tween(slotsU, 1, { at: voice.on(2, 'twenty samples'), dur: 0.6, ease: ease.enter });
  const fillU = ch('fillU');
  tl.tween(fillU, 20, { at: voice.on(2, 'watch'), dur: voice.on(3, 'Thirteen') - voice.on(2, 'watch') - 0.1, ease: ease.linear });

  // line 3 · thirteen hits, seven misses
  const hitsU = ch('hitsU');
  tl.tween(hitsU, 1, { at: voice.on(3, 'Thirteen'), dur: 0.5, ease: ease.pop });
  const missU = ch('missU');
  tl.tween(missU, 1, { at: voice.on(3, 'seven'), dur: 0.5, ease: ease.pop });
  const runU = ch('runU');
  tl.tween(runU, 1, { at: voice.on(3, 'lucky run'), dur: 0.9, ease: ease.move });
  const trueU = ch('trueU');
  tl.tween(trueU, 1, { at: voice.on(3, 'true rate'), dur: 0.5, ease: ease.enter });
  const wob = ch('wob');
  tl.tween(wob, 1, { at: voice.on(3, 'coin flip') - 0.3, dur: 2.2, ease: ease.linear });
  const stackU = ch('stackU');
  tl.tween(stackU, 1, { at: voice.on(3, 'many times'), dur: 0.9, ease: ease.move });

  // line 4 · the histogram
  const backU = ch('backU');
  tl.tween(backU, 1, { at: voice.on(4, 'whole suite'), dur: 1.0, ease: ease.move });
  const histU = ch('histU');
  tl.tween(histU, 1, { at: voice.on(4, 'histogram') - 0.1, dur: 1.9, ease: ease.move });
  const axisLbl = ch('axisLbl');
  tl.tween(axisLbl, 1, { at: voice.on(4, 'success rates'), dur: 0.5, ease: ease.enter });
  const fiveU = ch('fiveU');
  tl.tween(fiveU, 1, { at: voice.on(4, 'five percent'), dur: 0.5, ease: ease.pop });
  const nfU = ch('nfU');
  tl.tween(nfU, 1, { at: voice.on(4, 'ninety five'), dur: 0.5, ease: ease.pop });

  // line 5 · the average
  const avgX = ch('avgX');
  const avgO = ch('avgO');
  tl.tween(avgO, 1, { at: voice.on(5, 'average'), dur: 0.3, ease: ease.enter });
  tl.tween(avgX, 1, { at: voice.on(5, 'average'), dur: 1.8, ease: ease.move });
  const numU = ch('numU');
  tl.tween(numU, 1, { at: voice.on(5, 'forty nine'), dur: 0.6, ease: ease.pop });
  const accU = ch('accU');
  tl.tween(accU, 1, { at: voice.on(5, 'single-sample'), dur: 0.6, ease: ease.move });
  const waveU = ch('waveU');
  tl.tween(waveU, 1, { at: voice.on(5, 'entire'), dur: 1.5, ease: ease.linear });
  const avgOut = ch('avgOut');
  tl.tween(avgOut, 1, { at: voice.end(5) + 0.4, dur: 0.5, ease: ease.move });

  // line 6 · sixteen tickets
  const sideU = ch('sideU');
  tl.tween(sideU, 1, { at: voice.on(6, 'shape'), dur: 1.1, ease: ease.move });
  const formU = ch('formU');
  tl.tween(formU, 1, { at: voice.on(6, 'matters'), dur: 0.6, ease: ease.enter });
  const rowA = ch('rowA');
  tl.tween(rowA, 1, { at: voice.on(6, 'fifty five'), dur: 0.5, ease: ease.enter });
  const tixA = ch('tixA');
  tl.tween(tixA, 1, { at: voice.on(6, 'sixteen tickets'), dur: 0.8, ease: ease.move });
  const gaugeA = ch('gaugeA');
  tl.tween(gaugeA, 1, { at: voice.on(6, 'guarantee') - 0.1, dur: 0.9, ease: ease.move });
  const rowB = ch('rowB');
  tl.tween(rowB, 1, { at: voice.on(6, 'twenty percent'), dur: 0.5, ease: ease.enter });
  const tixB = ch('tixB');
  tl.tween(tixB, 1, { at: voice.on(6, 'sixteen draws'), dur: 0.8, ease: ease.move });
  const gaugeB = ch('gaugeB');
  tl.tween(gaugeB, 1, { at: voice.on(6, 'succeed'), dur: 1.3, ease: ease.move });
  const nineSeven = ch('nineSeven');
  tl.tween(nineSeven, 1, { at: voice.on(6, 'ninety seven'), dur: 0.5, ease: ease.pop });
  const sideBack = ch('sideBack');
  tl.tween(sideBack, 1, { at: voice.on(7, 'Repetition'), dur: 1.0, ease: ease.move });

  // line 7 · opened, locked, the verifier
  const openU = ch('openU');
  tl.tween(openU, 1, { at: voice.on(7, 'opens'), dur: 2.2, ease: ease.linear });
  const lockU = ch('lockU');
  tl.tween(lockU, 1, { at: voice.on(7, 'stay locked'), dur: 0.6, ease: ease.pop });
  const lensU = ch('lensU');
  tl.tween(lensU, 1, { at: voice.on(7, 'verifier') - 0.1, dur: 0.5, ease: ease.enter });
  const lensRun = ch('lensRun');
  tl.tween(lensRun, 1, { at: voice.on(7, 'verifier'), dur: voice.after(7, 'in.') - voice.on(7, 'verifier'), ease: ease.move });

  // line 8 · the pile
  const pileU = ch('pileU');
  tl.tween(pileU, 1, { at: voice.on(8, 'pile') - 0.1, dur: 1.9, ease: ease.move });
  const askU = ch('askU');
  tl.tween(askU, 1, { at: voice.on(8, 'which one') - 0.1, dur: 0.9, ease: ease.move });

  return {
    tl,
    life,
    qIn,
    pairU,
    sameU,
    rollU,
    snapU,
    blueU,
    warmU,
    midU,
    zoomU,
    rateU,
    slotsU,
    fillU,
    hitsU,
    missU,
    runU,
    trueU,
    wob,
    stackU,
    backU,
    histU,
    axisLbl,
    fiveU,
    nfU,
    avgX,
    avgO,
    numU,
    accU,
    waveU,
    avgOut,
    sideU,
    formU,
    rowA,
    tixA,
    gaugeA,
    rowB,
    tixB,
    gaugeB,
    nineSeven,
    sideBack,
    openU,
    lockU,
    lensU,
    lensRun,
    pileU,
    askU,
  };
}
const scene = buildScene();
type Sc = typeof scene;
type Num = { [K in keyof Sc]: Sc[K] extends ChannelRef<number> ? K : never }[keyof Sc];

// the problem's big ticket
const BIG = { x: 330, y: 160, w: 300, h: 130 };

function sup(base: string, exp: string, size: number) {
  return (
    <>
      {base}
      <tspan dy={-size * 0.42} fontSize={Math.max(20, size * 0.62)}>
        {exp}
      </tspan>
      <tspan dy={size * 0.42}> </tspan>
    </>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (k: Num) => s.get(scene[k] as ChannelRef<number>);
  const life = v('life');
  const qIn = v('qIn');
  const pairU = v('pairU');
  const rollU = v('rollU');
  const snapU = v('snapU');
  const zoomU = v('zoomU');
  const backU = v('backU');
  const histU = v('histU');
  const sideU = v('sideU') * (1 - v('sideBack'));
  const openU = v('openU');
  const pileU = v('pileU');
  const lensU = v('lensU');
  const askU = v('askU');
  const fillN = v('fillU');
  const avgOut = v('avgOut');

  // ── act 1: the question card and its tickets ─────────────────────────────
  const act1O = 1 - smooth(snapU * 3);
  const cardY = 150 - 8 * Math.sin(life * Math.PI * 30);

  // ── tiles ────────────────────────────────────────────────────────────────
  const zoomed = zoomU * (1 - backU);
  const tiles: ReactNode[] = [];
  const pileTiles: { k: number; node: ReactNode }[] = [];
  const sideK = smooth(sideU);
  // side placement for line 6: the histogram shrinks to the left
  const sideScale = lerp(1, 0.5, sideK);
  const sideDx = lerp(0, 60 - HX0 * 0.5, sideK);
  const sideDy = lerp(0, 440 - HBASE * 0.5, sideK);
  const sideMap = (x: number, y: number) => ({ x: x * sideScale + sideDx, y: y * sideScale + sideDy });
  const showTiles = snapU > 0 && pileU < 1;
  if (snapU > 0) {
    for (let k = 0; k < M; k++) {
      const g = gridPos(k);
      const col = Math.floor(k / 15);
      const su = smooth(stag(snapU, col, 20, 6));
      if (su <= 0) continue;
      const r0 = rollPos(k % ROLL);
      let x = lerp(r0.x, g.x, su);
      let y = lerp(r0.y, g.y, su);
      let size = lerp(14, TILE, su);
      let o = clamp01(su * 3);
      // zoom: everyone else leaves, the chosen one becomes the big ticket
      if (k === PICK_K) {
        if (zoomed > 0.001) continue; // drawn as the big ticket
      } else if (zoomed > 0) {
        const d = Math.hypot(g.x - gridPos(PICK_K).x, g.y - gridPos(PICK_K).y) / 600;
        const zu = smooth(clamp01((zoomed - d * 0.5) / 0.5));
        size *= 1 - zu;
        o *= 1 - zu;
        if (o <= 0.01) continue;
      }
      // histogram
      const hp = histPos[k];
      const hu = smooth(stag(histU, hp.b * 0.5 + hp.row * 0.35, 10, 2.5));
      x = lerp(x, hp.x, hu);
      y = lerp(y, hp.y, hu);
      if (sideK > 0) {
        const m = sideMap(x, y);
        x = m.x;
        y = m.y;
        size *= sideScale;
      }
      let fill = heat(PS[k]);
      if (su < 1) fill = mix(k % 2 ? '#c8345a' : CREAM, fill, su);
      // shimmer: a slow travelling wave across the columns
      const shimmer = 0.5 + 0.5 * Math.sin(2 * Math.PI * (life * 22 - x / 260));
      let lift = 0.1 * shimmer;
      // in between: the middle of the suite pulses
      const midPulse = bump(v('midU')) * (PS[k] > 0.3 && PS[k] < 0.7 ? 1 : 0);
      lift += 0.35 * midPulse;
      // the wave of odds under "entire distribution"
      const wv = v('waveU');
      if (wv > 0 && wv < 1) lift += 0.45 * Math.max(0, 1 - Math.abs((x - lerp(150, 1130, wv)) / 90));
      // line 6: the two columns being talked about glow, the rest step back
      let dimK = 1;
      if (sideU > 0) {
        const a = v('rowA');
        const b = v('rowB');
        const lit = (hp.b === 5 ? a : 0) + (hp.b === 2 ? b : 0);
        const any = Math.max(a, b);
        dimK = 1 - 0.45 * any + 0.45 * lit;
        lift += 0.3 * lit;
      }
      // line 7: opened problems get a bright rim; the hardest four stay dark
      const locked = k < LOCKED;
      const sweepAt = 1 - (x - 150) / 1000;
      const ou = openU > 0 && !locked ? smooth(clamp01((openU - sweepAt * 0.85) / 0.15)) : 0;
      const lockDark = locked ? v('lockU') : 0;
      lift += 0.45 * bump(ou) + 0.08 * ou;
      // pile
      const pu = smooth(stag(pileU, (PILE_RANK[k] / M) * 6, 6, 2));
      if (pu > 0) {
        const pp = PILE[k];
        const px = lerp(x, pp.x, pu);
        const py = lerp(y, pp.y, pu) - 60 * bump(pu);
        const flip = clamp01((pu - 0.3) / 0.5);
        const sx = Math.abs(Math.cos(Math.PI * flip));
        const back = flip > 0.5;
        pileTiles.push({
          k,
          node: (
            <g key={k} transform={`translate(${px},${py}) rotate(${pp.rot * pu}) scale(${Math.max(0.05, sx) * lerp(size / 22, 1.1, pu)},${lerp(size / 22, 1.1, pu)})`}>
              {back ? (
                <path d={MINI} fill={`url(#${UID}-back)`} stroke="#e7798f" strokeOpacity={0.5} strokeWidth={1} />
              ) : (
                <rect x={-11} y={-11} width={22} height={22} rx={5} fill={fill} />
              )}
            </g>
          ),
        });
        continue;
      }
      const lt = mix(fill, '#ffffff', clamp01(lift));
      const finalFill = lockDark > 0 ? mix(lt, '#2a2d35', lockDark * 0.8) : lt;
      tiles.push(
        <rect
          key={k}
          x={x - size / 2}
          y={y - size / 2}
          width={size}
          height={size}
          rx={size * 0.24}
          fill={finalFill}
          opacity={o * dimK}
          stroke={ou > 0 ? mix('#ffffff', CREAM, 0.3) : mix(fill, '#ffffff', 0.45)}
          strokeWidth={ou > 0 ? 1 + 1.4 * ou : 1}
          strokeOpacity={ou > 0 ? 0.5 + 0.5 * ou : 0.6}
        />,
      );
    }
  }
  pileTiles.sort((a, b) => PILE_RANK[a.k] - PILE_RANK[b.k]);

  // ── the problem's big ticket and its twenty draws ────────────────────────
  const g0 = gridPos(PICK_K);
  const bigU = smooth(zoomed);
  const bigX = lerp(g0.x, BIG.x, bigU);
  const bigY = lerp(g0.y, BIG.y, bigU);
  const bigW = lerp(TILE, BIG.w, bigU);
  const bigH = lerp(TILE, BIG.h, bigU);
  const showBig = zoomed > 0.001 && snapU > 0;
  const rateU = v('rateU');
  const slotsU = v('slotsU') * (1 - backU);
  const hitsU = v('hitsU') * (1 - backU);
  const missU = v('missU') * (1 - backU);
  const runU = v('runU');
  const trueU = v('trueU');
  const stackU = v('stackU');
  const wob = v('wob');
  const l3O = 1 - smooth(backU * 2.5);

  // average line
  const avgO = v('avgO') * (1 - avgOut);
  const avgXp = hx(lerp(0, PASS1, v('avgX')));
  const numU = v('numU') * (1 - avgOut);
  const accU = v('accU');

  // histogram frame (arrives with the first tiles that land)
  const axisO = clamp01(histU * 3) * (1 - smooth(pileU * 2));
  const ax0 = sideMap(HX0 - 10, HBASE + 2);
  const ax1 = sideMap(HX0 + HW + 10, HBASE + 2);

  // lens over the histogram, then over the pile
  const runL = v('lensRun');
  const lensBinX = lerp(1110, 520, runL);
  const lensTop = (() => {
    const b = Math.max(0, Math.min(9, Math.floor((lensBinX - HX0) / 90)));
    return binTop(b);
  })();
  const lensX = lerp(lensBinX, 640, smooth(askU));
  const lensY = lerp(Math.min(lensTop - 64, 250), 238, smooth(askU)) + 6 * Math.sin(life * Math.PI * 40);

  return (
    <g>
      <CastDefs uid={UID} />
      {/* a soft pool of light under the hero */}
      <ellipse cx={640} cy={330} rx={560} ry={300} fill={`url(#${UID}-glow)`} opacity={0.18} />

      {/* ── line 0: the question card and the roll of tickets ── */}
      {act1O > 0.01 && (
        <g opacity={act1O}>
          <g transform={`translate(640,${cardY}) scale(${lerp(0.85, 1, qIn)})`} opacity={qIn}>
            <rect x={-200} y={-62} width={400} height={124} rx={18} fill="#1d2130" stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} />
            <text x={-120} y={30} fontSize={92} fontWeight={800} fontFamily={ui} fill={GOLD} textAnchor="middle">
              ?
            </text>
            <T x={36} y={-6} s={30} a="middle">
              one hard
            </T>
            <T x={36} y={32} s={30} a="middle">
              question
            </T>
          </g>
          <T x={640} y={262} s={28} c={DIM} o={v('sameU')}>
            same question, same weights
          </T>
          {/* roll: face-down tickets streaming out of the card */}
          {Array.from({ length: ROLL }, (_, j) => {
            if (j === 4 || j === 5) return null;
            const u = smooth(stag(rollU, Math.abs(j % 10 - 4.5) + (j >= 10 ? 1.5 : 0), 8, 2));
            if (u <= 0) return null;
            const p = rollPos(j);
            const x = lerp(640, p.x, u);
            const y = lerp(220, p.y, u);
            return <Ticket key={j} uid={UID} x={x} y={y} w={96} h={56} face="back" o={clamp01(u * 3)} rot={(1 - u) * 20} />;
          })}
          {/* the two answers */}
          {pairU > 0 &&
            [0, 1].map((i) => {
              const u = smooth(stag(pairU, i * 0.4, 1, 0.4));
              const big = 1 - smooth(rollU);
              const tgt = rollPos(4 + i);
              const sx = lerp(i === 0 ? 470 : 810, tgt.x, 1 - big);
              const sy = lerp(390, tgt.y, 1 - big);
              const x = lerp(640, sx, u);
              const y = lerp(200, sy, u);
              const w = lerp(96, 250, big);
              const h = lerp(56, 136, big);
              return (
                <g key={i}>
                  <Ticket uid={UID} x={x} y={y} w={w} h={h} face={i === 0 ? 'right' : 'wrong'} o={clamp01(u * 2)} label={i === 0 ? 'A' : 'B'} />
                  <T x={x} y={y + h / 2 + 38} s={30} c={i === 0 ? RIGHT_LIT : WRONG_LIT} o={clamp01(u * 2) * big}>
                    {i === 0 ? 'answer A: right' : 'answer B: wrong'}
                  </T>
                </g>
              );
            })}
        </g>
      )}

      {/* ── the histogram frame ── */}
      {axisO > 0.01 && (
        <g opacity={axisO}>
          <line x1={ax0.x} y1={ax0.y} x2={ax1.x} y2={ax1.y} stroke={SOFT} strokeWidth={2} strokeOpacity={0.7} />
          {sideK < 0.05 && (
            <>
              <T x={640} y={HBASE + 46} s={28} c={DIM} o={v('axisLbl') * (1 - sideK)}>
                chance one try is right
              </T>
              <g opacity={v('fiveU')}>
                <line x1={hx(0.05)} y1={HBASE + 2} x2={hx(0.05)} y2={HBASE + 14} stroke={heat(0.05)} strokeWidth={3} />
                <T x={hx(0.05)} y={HBASE + 46} s={32} c={heat(0.05)} w={700}>
                  5%
                </T>
              </g>
              <g opacity={v('nfU')}>
                <line x1={hx(0.95)} y1={HBASE + 2} x2={hx(0.95)} y2={HBASE + 14} stroke={heat(0.95)} strokeWidth={3} />
                <T x={hx(0.95)} y={HBASE + 46} s={32} c={heat(0.95)} w={700}>
                  95%
                </T>
              </g>
            </>
          )}
        </g>
      )}

      {/* ── the tiles ── */}
      {showTiles && <g>{tiles}</g>}
      {pileTiles.length > 0 && <g>{pileTiles.map((p) => p.node)}</g>}

      {/* ── line 1 labels ── */}
      {snapU > 0 && (
        <g opacity={clamp01(snapU * 2 - 0.6) * (1 - smooth(zoomU * 2))}>
          <T x={GX0 - 40} y={GY0 + 6 * GC} s={40} a="end" w={800}>
            300
          </T>
          <T x={GX0 - 40} y={GY0 + 6 * GC + 36} s={28} a="end" c={DIM}>
            problems,
          </T>
          <T x={GX0 - 40} y={GY0 + 6 * GC + 70} s={28} a="end" c={DIM}>
            a toy suite
          </T>
          <T x={GX0 - GC / 2} y={72} s={30} c={heat(0.08)} a="start" o={v('blueU')} w={700}>
            ← nearly hopeless
          </T>
          <T x={GX0 + 19 * GC + GC / 2} y={72} s={30} c={heat(0.93)} a="end" o={v('warmU')} w={700}>
            nearly certain →
          </T>
        </g>
      )}

      {/* ── lines 2–3: one problem, twenty draws ── */}
      {showBig && (
        <g opacity={l3O}>
          {bigU < 0.75 ? (
            <rect x={bigX - bigW / 2} y={bigY - bigH / 2} width={bigW} height={bigH} rx={Math.min(16, bigW * 0.24)} fill={mix(heat(PS[PICK_K]), CREAM, bigU)} />
          ) : (
            <Ticket uid={UID} x={bigX} y={bigY} w={bigW} h={bigH} face="blank" label={rateU > 0.5 ? '55%' : ''} labelColor="#3a3226" />
          )}
          <g opacity={smooth((bigU - 0.6) / 0.4)}>
            <T x={BIG.x + BIG.w / 2 + 30} y={BIG.y - 6} s={34} a="start">
              one problem
            </T>
            <T x={BIG.x + BIG.w / 2 + 30} y={BIG.y + 36} s={30} a="start" c={heat(0.55)} o={rateU}>
              right 55% of the time
            </T>
          </g>
        </g>
      )}
      {slotsU > 0.01 && l3O > 0.01 && (
        <g opacity={l3O}>
          <T x={SX0 - SLOT_W / 2} y={252} s={28} c={DIM} a="start" o={slotsU * (1 - hitsU)}>
            20 draws
          </T>
          {DRAWS.map((hit, i) => {
            const p = slotPos(i);
            const fu = clamp01(fillN - i);
            const hitRank = HIT_IDX.indexOf(i);
            let x = p.x;
            let y = p.y + 3 * Math.sin(2 * Math.PI * (life * 40 + i * 0.09));
            let rot = 0;
            if (hit && stackU > 0) {
              const sp = stackPos(hitRank);
              const u = smooth(stag(stackU, hitRank * 0.4, HITS, 5));
              x = lerp(p.x, sp.x, u);
              y = lerp(p.y, sp.y, u) - 40 * bump(u);
              rot = lerp(0, (hitRank % 3) - 1, u) * 4;
            }
            // coin flip: each draw wobbles like a tossed coin
            const w = bump(wob);
            const flipBack = w > 0 ? Math.sin(2 * Math.PI * (wob * 3 + i * 0.13)) * w * 0.45 : 0;
            return (
              <g key={i}>
                {fu < 1 && <Ticket uid={UID} x={p.x} y={p.y} w={SLOT_W} h={SLOT_H} face="back" o={slotsU * (fu > 0 ? 1 - fu : 1) * 0.9} />}
                {fu > 0 && (
                  <Ticket uid={UID} x={x} y={y} w={SLOT_W} h={SLOT_H} face={hit ? 'right' : 'wrong'} from="back" flip={0.5 + fu * 0.5 + flipBack} rot={rot} />
                )}
              </g>
            );
          })}
          {/* the tally */}
          <g opacity={clamp01(hitsU * 2)} transform={`translate(1080,250) scale(${0.7 + 0.3 * hitsU})`}>
            <T x={-10} y={0} s={120} c={RIGHT_LIT} a="end" w={800}>
              13
            </T>
            <T x={0} y={0} s={60} c={INK} a="start" w={700}>
              / 20
            </T>
            <T x={0} y={44} s={28} c={DIM} a="middle">
              hits
            </T>
          </g>
          <g opacity={clamp01(missU * 2) * (1 - smooth(stackU * 2))}>
            <T x={1080} y={380} s={64} c={WRONG_LIT} a="middle" w={800}>
              7
            </T>
            <T x={1080} y={416} s={28} c={DIM} a="middle">
              misses
            </T>
          </g>
          {/* this run against the true rate, on one 0–100% bar */}
          <g opacity={runU}>
            <rect x={SX0 - SLOT_W / 2} y={466} width={790} height={16} rx={8} fill="#262a36" />
            <rect x={SX0 - SLOT_W / 2} y={466} width={790 * 0.65 * smooth(runU)} height={16} rx={8} fill={RIGHT_LIT} opacity={0.85} />
            <T x={SX0 - SLOT_W / 2 + 790 * 0.65} y={452} s={28} c={RIGHT_LIT} a="middle">
              this run: 13 ÷ 20 = 65%
            </T>
            <g opacity={trueU}>
              <line x1={SX0 - SLOT_W / 2 + 790 * 0.55} y1={458} x2={SX0 - SLOT_W / 2 + 790 * 0.55} y2={492} stroke={heat(0.55)} strokeWidth={4} />
              <T x={SX0 - SLOT_W / 2 + 790 * 0.55} y={520} s={28} c={heat(0.55)} a="end">
                true rate: 55%
              </T>
            </g>
          </g>
        </g>
      )}

      {/* ── line 5: the average ── */}
      {avgO > 0.01 && (
        <g opacity={avgO}>
          <line x1={avgXp} y1={186} x2={avgXp} y2={HBASE} stroke={INK} strokeWidth={3} strokeDasharray="10 8" />
          <g opacity={numU} transform={`translate(${hx(PASS1)},0)`}>
            <T x={0} y={170} s={100} w={800}>
              49.7%
            </T>
            <T x={0} y={82} s={32} c={DIM} o={1 - accU}>
              average
            </T>
            <T x={0} y={82} s={32} c={GOLD_LIT} o={accU}>
              “the accuracy”
            </T>
          </g>
        </g>
      )}

      {/* ── line 6: sixteen tickets ── */}
      {sideU > 0.01 && (
        <g opacity={smooth(sideU)}>
          <g opacity={v('formU')}>
            <T x={600} y={92} s={28} c={DIM} a="start">
              chance of a win in 16 tries
            </T>
            <text x={600} y={146} fontSize={42} fontWeight={700} fontFamily={ui} fill={INK} textAnchor="start">
              {'1 − (1 − p)'}
              <tspan dy={-18} fontSize={26}>
                16
              </tspan>
            </text>
          </g>
          {[
            { u: v('rowA'), tix: v('tixA'), g: v('gaugeA'), y: 214, p: 0.55, name: 'p = 0.55', val: 1 - Math.pow(0.45, 16), out: 1 },
            { u: v('rowB'), tix: v('tixB'), g: v('gaugeB'), y: 364, p: 0.2, name: 'p = 0.20', val: 1 - Math.pow(0.8, 16), out: v('nineSeven') },
          ].map((r, ri) => (
            <g key={ri} opacity={r.u}>
              <T x={600} y={r.y + 12} s={32} c={heat(r.p)} a="start" w={700}>
                {r.name}
              </T>
              {Array.from({ length: 16 }, (_, i) => {
                const u = smooth(stag(r.tix, i, 16, 4));
                return <Ticket key={i} uid={UID} x={800 + i * 26} y={r.y} w={36} h={22} rot={90} face="back" o={u} />;
              })}
              <rect x={600} y={r.y + 36} width={600} height={18} rx={9} fill="#262a36" />
              <rect x={600} y={r.y + 36} width={600 * r.val * smooth(r.g)} height={18} rx={9} fill={RIGHT_LIT} opacity={0.9} />
              <text x={600} y={r.y + 92} fontSize={30} fontWeight={700} fontFamily={ui} fill={RIGHT_LIT} opacity={ri === 0 ? r.g : r.out} stroke="rgba(10,12,18,0.82)" strokeWidth={4} paintOrder="stroke">
                {ri === 0 ? (
                  <>
                    {sup('1 − 0.45', '16', 30)}
                    {'> 99.9%'}
                  </>
                ) : (
                  <>
                    {sup('1 − 0.8', '16', 30)}
                    {'= 1 − 0.028 = 97%'}
                  </>
                )}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* ── line 7: locked, and the verifier ── */}
      {v('lockU') > 0.01 && pileU < 1 && (
        <g opacity={v('lockU') * (1 - smooth(pileU * 3))}>
          {Array.from({ length: LOCKED }, (_, k) => {
            const hp = histPos[k];
            return <Padlock key={k} x={hp.x} y={hp.y + 2} s={21} c={SOFT} />;
          })}
          <T x={hx(0.05) - 65} y={binTop(0) - 24} s={28} c={SOFT}>
            stay locked
          </T>
        </g>
      )}
      {lensU > 0.01 && (
        <g>
          <Lens uid={UID} x={lensX} y={lensY} r={lerp(44, 64, smooth(askU))} o={lensU}>
            {askU > 0.3 ? (
              <text y={22} fontSize={64} fontWeight={800} fontFamily={ui} fill={GOLD_LIT} textAnchor="middle" opacity={smooth((askU - 0.3) / 0.5)}>
                ?
              </text>
            ) : (
              <Stamp x={0} y={0} r={22} ok o={1 - askU * 3} />
            )}
          </Lens>
          <T x={lensX + 70} y={lensY - 40} s={32} c={GOLD} a="start" o={lensU * (1 - smooth(pileU * 2))}>
            verifier
          </T>
          <T x={lensX + 100} y={lensY + 14} s={36} c={GOLD_LIT} a="start" o={smooth((askU - 0.4) / 0.6)}>
            which one won?
          </T>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

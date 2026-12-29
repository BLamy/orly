// The Long Game, chapter 4: one scoreboard that becomes the year. Two bars on one rescaling axis, the bars laid flat
// into rows of decision windows, two quarters of Qwen's windows thinning out, one shelf emptied by a false theory,
// one run's silent windows counted, and the spread behind the top average.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Agent,
  BLUE_HI,
  Cues,
  DIM,
  GREEN,
  GREEN_TXT,
  INK,
  Label,
  PURPLE,
  PURPLE_HI,
  Parcel,
  ParcelDefs,
  RED,
  RED_TXT,
  AMBER,
  TEAL,
  UI,
  clamp,
  lerp,
  mix,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'merchantbench-4';

// ───────────────────────── data (Table 1, sections 4.2–4.4) ─────────────────────────
const BEST = 59.46; // Qwen3.7-Max with Hermes, thousand RMB, mean of 3 runs
const HUMAN = 217.61; // human mean, thousand RMB, 3 beginners
// 59.46 ÷ 217.61 = 0.2732 → 27.3%
const SWR = { human: 100, react: [10.6, 99.4], hermes: [17.8, 66.1] };
const Q_CELLS = 182; // a quarter of the year's 730 twelve-hour windows, about 91 days
const Q1_LIT = 113; // 113 / 182 = 62.1% → 62%
const Q4_LIT = 67; // 67 / 182 = 36.8% → 37%
const SHELF_FROM = 47;
const SHELF_TO = 3;
const WINDOWS_LEFT = 523; // after day 104
const SILENT = 355;
const CV_STEADY = 3.3;
const CV_QWEN = 55.1;

// ───────────────────────── bars ─────────────────────────
const BASE = 430;
const HMAX = 300;
const BW = 150;
const PURPLE_X1 = 380; // purple bar centre once the human bar has come
const GREEN_X = 620;

// ───────────────────────── rows of windows ─────────────────────────
const RX0 = 320;
const RX1 = 1180;
const rx = (pct: number) => RX0 + ((RX1 - RX0) * pct) / 100;
const ROWS = { human: 170, react: 300, hermes: 420 };
const BAND_H = 44;

// ───────────────────────── quarter grids ─────────────────────────
const QC = 14;
const QSTEP = 24;
const QCELL = 19;
const Q1X = 200;
const Q4X = 749;
const QY = 158;
const qRank = (() => {
  const rand = mulberry32(4104);
  const idx = Array.from({ length: Q_CELLS }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const rank = new Array<number>(Q_CELLS);
  idx.forEach((cell, r) => (rank[cell] = r));
  return rank;
})();
const qPos = (x0: number, i: number) => ({ x: x0 + (i % QC) * QSTEP, y: QY + Math.floor(i / QC) * QSTEP });
// six windows left dark in Q4 where a delayed outcome lands and waits
const UNSEEN = [10, 37, 66, 95, 128, 160]
  .map((start) => {
    for (let i = start; i < Q_CELLS; i++) if (qRank[i] >= Q4_LIT) return i;
    return start;
  });

// ───────────────────────── the shelf ─────────────────────────
const SHELF = Array.from({ length: 50 }, (_, i) => ({ x: 420 + (i % 10) * 50, y: 215 + Math.floor(i / 10) * 50 }));
const shelfRank = (() => {
  const rand = mulberry32(5422);
  const idx = Array.from({ length: SHELF_FROM }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const rank = new Array<number>(SHELF_FROM);
  idx.forEach((tile, r) => (rank[tile] = r));
  return rank; // the 44 lowest ranks go first; ranks 44..46 stay
})();
const TILE_COL = [PURPLE_HI, AMBER, GREEN, TEAL];

// ───────────────────────── the year band ─────────────────────────
const YX0 = 70;
const DAYW = 1140 / 365;
const YY = 112; // the band's place once the windows have lifted
const YY0 = 226; // and its bigger place before that
const ROWGAP = 33;
const CELLH = 30;
const DECIDE = 207; // index of the window on day 104 after which 523 windows remain (730 − 207 = 523)
const WAF_C = 30;
const WAF_X = 415;
const WAF_Y = 214;
const WAF_S = 15;
const winPos = (w: number, up = 1) => {
  const h = lerp(60, CELLH, up);
  return { x: YX0 + Math.floor(w / 2) * DAYW, y: lerp(YY0, YY, up) + (w % 2) * (h + 3) };
};
const wafPos = (k: number) => ({ x: WAF_X + (k % WAF_C) * WAF_S, y: WAF_Y + Math.floor(k / WAF_C) * WAF_S });

// ───────────────────────── spread ─────────────────────────
const SPREAD_X = 640;
const PX_PER_PCT = 6.6;
const SROWS = { steady: 230, qwen: 390 };

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // Line 0: one purple bar rises; 59.46 thousand RMB, a mean of three runs.
  c.in('rise', 0.1, 1.9, ease.move);
  c.in('qwenName', voice.on(0, 'qwen'), 0.5);
  c.in('notes', voice.on(0, 'hermes'), 0.5);
  c.in('best', voice.on(0, 'fifty-nine'), 0.5, ease.pop);
  c.in('unit', voice.on(0, 'thousand'), 0.5);
  c.in('mean3', voice.on(0, 'three'), 0.5);
  c.out('notes', voice.at(1) + 0.4, 0.5);

  // Line 1: the human bar rises; the axis rescales; 27.3%.
  const human = c.ch('human');
  c.in('slideLeft', voice.at(1) - 0.2, 0.9, ease.move);
  tl.tween(human, HUMAN, { at: voice.on(1, 'human'), dur: voice.after(1, 'thousand') - voice.on(1, 'human') - 0.3, ease: ease.move });
  c.in('humanName', voice.on(1, 'human'), 0.5);
  c.in('humanVal', voice.on(1, 'two'), 0.5, ease.pop);
  c.in('beginners', voice.on(1, 'three'), 0.5);
  c.in('ratio', voice.on(1, 'twenty-seven'), 0.6, ease.pop);
  c.in('ratioLine', voice.on(1, 'best'), 0.8, ease.draw);
  const barsOut = voice.end(1) + 1.9;
  c.out('ratio', barsOut, 0.5);
  c.out('ratioLine', barsOut, 0.4);
  c.out('barLabels', barsOut, 0.4);
  c.set('barLabels', 1, 0);

  // Line 2: the bars lie down into rows of windows.
  c.in('morph', voice.on(2, 'act'), 0.9, ease.move);
  c.in('humanCells', voice.on(2, 'act') + 0.5, 1.2, ease.linear);
  c.in('h100', voice.on(2, 'sustained'), 0.5);
  c.in('header', voice.on(2, 'act') + 0.6, 0.5);
  c.in('react', voice.on(2, 'model'), 0.5);
  c.in('mins', voice.on(2, 'range'), 0.6, ease.move);
  c.in('minLabels', voice.on(2, 'barely'), 0.5);
  c.in('hermesRange', voice.on(2, 'roughly'), 0.6, ease.move);
  c.in('hermesMax', voice.on(2, 'two'), 0.4);
  c.in('reactRange', voice.on(2, 'thirds'), 0.7, ease.move);
  c.in('reactMax', voice.on(2, 'or'), 0.4);
  c.in('frameworks', voice.on(2, 'model'), 0.5);
  const rowsOut = voice.end(2) + 0.25;
  c.out('rows', rowsOut, 0.5);
  c.set('rows', 1, 0);

  // Line 3: Qwen under Hermes; Q1 62% of windows effective, Q4 37%.
  c.in('qTitle', voice.on(3, 'qwen'), 0.5);
  c.in('q1', voice.on(3, 'hermes'), 0.9, ease.linear);
  c.in('q1Lit', voice.on(3, 'effective'), 0.5);
  c.in('q4Copy', voice.on(3, 'fall') - 0.05, 0.8, ease.linear);
  c.in('q1Pct', voice.on(3, 'sixty-two'), 0.4);
  c.in('thin', voice.on(3, 'sixty-two') + 0.5, voice.after(3, 'percent') - voice.on(3, 'sixty-two') - 0.5, ease.move);
  c.in('q4Pct', voice.on(3, 'thirty-seven'), 0.4);
  c.in('defn', voice.on(3, 'effective'), 0.5);
  c.out('defn', voice.end(3) + 0.6, 0.4);

  // Line 4: operational coherence fails; outcomes land with no follow-up.
  c.in('opTitle', voice.on(4, 'operational'), 0.5);
  c.in('fades', voice.on(4, 'intervention'), 0.6);
  c.in('unseen', voice.on(4, 'delayed') - 0.1, 1.5, ease.linear);
  c.in('noFollow', voice.on(4, 'no'), 0.5);
  const gridsOut = voice.end(4) + 0.3;
  c.out('grids', gridsOut, 0.5);
  c.set('grids', 1, 0);

  // Line 5: tools keep firing while a false theory empties the shelf from 47 to 3.
  c.in('shelf', voice.at(5) + 0.1, 0.6);
  c.in('agent5', voice.at(5) + 0.1, 0.5);
  c.in('firing', voice.on(5, 'tools'), 0.4);
  c.in('strat', voice.on(5, 'strategic'), 0.5);
  c.in('bubble', voice.on(5, 'one'), 0.5, ease.pop);
  c.in('falseTag', voice.on(5, 'false'), 0.4, ease.pop);
  c.in('from47', voice.on(5, 'forty-seven'), 0.4);
  c.in('cut', voice.on(5, 'forty-seven'), voice.on(5, 'three') + 0.15 - voice.on(5, 'forty-seven'), ease.linear);
  c.in('to3', voice.on(5, 'three') - 0.05, 0.4);
  const shelfOut = voice.end(5) + 0.4;
  c.out('shelfAll', shelfOut, 0.5);
  c.set('shelfAll', 1, 0);

  // Line 6: day 104, "store cannot recover"; 355 of the 523 windows left go silent.
  c.in('band', voice.at(6) - 0.15, 0.6, ease.linear);
  const play = c.ch('play');
  tl.tween(play, 103.5, { at: voice.at(6), dur: voice.after(6, 'four') - voice.at(6), ease: ease.linear });
  c.in('noAction', voice.on(6, 'no'), 0.4);
  c.in('bubble6', voice.on(6, 'declares'), 0.5, ease.pop);
  c.in('marker', voice.after(6, 'four') - 0.1, 0.4, ease.pop);
  c.in('dayLabel', voice.on(6, 'day'), 0.4);
  c.in('up', voice.on(6, 'then') - 0.2, 0.8, ease.move);
  c.in('lift', voice.on(6, 'then') + 0.3, 1.0, ease.move);
  c.in('dark', voice.on(6, 'takes'), voice.after(6, 'fifty-five') - voice.on(6, 'takes'), ease.linear);
  c.in('n355', voice.on(6, 'takes'), 0.4);
  c.in('n523', voice.on(6, 'five'), 0.4);
  const bandOut = voice.end(6) + 0.35;
  c.out('bandAll', bandOut, 0.5);
  c.set('bandAll', 1, 0);

  // Line 7: the steadiest setup's runs sit close together; top Qwen's spread far; 59.46 is a three-run average.
  c.in('steady', voice.on(7, 'steadiest'), 0.5);
  c.in('steadySpread', voice.on(7, 'varies'), 0.6, ease.move);
  c.in('steadyPct', voice.on(7, 'three#2'), 0.4);
  c.in('qwenRow', voice.on(7, 'top'), 0.5);
  c.in('qwenSpread', voice.on(7, 'varies#2'), 0.9, ease.move);
  c.in('qwenPct', voice.on(7, 'fifty-five'), 0.4);
  c.in('mean59', voice.on(7, 'fifty-nine'), 0.4, ease.pop);
  c.in('avgTag', voice.on(7, 'only#2'), 0.5);
  c.in('dotsNote', voice.on(7, 'varies'), 0.5);
  c.in('spreadHead', voice.on(7, 'varies'), 0.5);
  return { tl, c, clock, human, play };
}
const scene = buildScene();

// ───────────────────────── helpers ─────────────────────────
function cellsPath(list: { x: number; y: number }[], w: number, h: number): string {
  let d = '';
  for (const p of list) d += `M${p.x.toFixed(1)},${p.y.toFixed(1)}h${w}v${h}h${-w}z`;
  return d;
}
function Person({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle cx={0} cy={-14} r={8} fill="#05301f" />
      <path d="M-13,10 q0,-14 13,-14 q13,0 13,14 z" fill="#05301f" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (name: string) => s.get(scene.c.ch(name));
  const t = s.get(scene.clock);
  const humanV = s.get(scene.human);

  // ── bars on one axis that rescales as the human bar passes the purple one
  const scale = HMAX / Math.max(BEST, humanV);
  const purpleH = BEST * scale * smooth(g('rise'));
  const greenH = humanV * scale;
  const purpleX = lerp(640, PURPLE_X1, smooth(g('slideLeft')));
  const morph = smooth(g('morph'));
  const barLabels = g('barLabels');
  const rows = g('rows');

  // bar rectangles morph into the Human and Hermes rows
  const gR = {
    x: lerp(GREEN_X - BW / 2, RX0, morph),
    y: lerp(BASE - greenH, ROWS.human - BAND_H / 2, morph),
    w: lerp(BW, RX1 - RX0, morph),
    h: lerp(greenH, BAND_H, morph),
  };
  const pR = {
    x: lerp(purpleX - BW / 2, RX0, morph),
    y: lerp(BASE - purpleH, ROWS.hermes - BAND_H / 2, morph),
    w: lerp(BW, RX1 - RX0, morph),
    h: lerp(purpleH, BAND_H, morph),
  };
  const barsVisible = rows > 0.01;

  // ── row cells (1% each)
  const rowCells = (y: number, from: number, to: number) => {
    const list: { x: number; y: number }[] = [];
    for (let i = Math.floor(from); i < 100; i++) {
      if (i + 0.5 >= to) break;
      if (i + 0.5 < from) continue;
      list.push({ x: rx(i) + 1, y: y - BAND_H / 2 + 4 });
    }
    return cellsPath(list, (RX1 - RX0) / 100 - 2.4, BAND_H - 8);
  };
  const cellOn = morph > 0.98;
  const humanTo = 100 * g('humanCells');
  const mins = g('mins');
  const reactMin = SWR.react[0] * mins;
  const hermesMin = SWR.hermes[0] * mins;
  const hermesTo = lerp(SWR.hermes[0], SWR.hermes[1], g('hermesRange'));
  const reactTo = lerp(SWR.react[0], SWR.react[1], g('reactRange'));

  // ── quarter grids
  const grids = g('grids');
  const q1 = g('q1');
  const q4Copy = smooth(g('q4Copy'));
  const q4Lit = Math.round(lerp(Q1_LIT, Q4_LIT, g('thin')));
  const q1Shown = Math.floor(q1 * Q_CELLS);
  const q1LitU = g('q1Lit');
  const q1Lit: { x: number; y: number }[] = [];
  const q1Dark: { x: number; y: number }[] = [];
  const q4LitL: { x: number; y: number }[] = [];
  const q4DarkL: { x: number; y: number }[] = [];
  const q4X = Q4X;
  const q4Cols = q4Copy * QC;
  for (let i = 0; i < Q_CELLS; i++) {
    if (i < q1Shown) (qRank[i] < Q1_LIT && q1LitU > 0 ? q1Lit : q1Dark).push(qPos(Q1X, i));
    if (q4Copy > 0.01 && (i % QC) < q4Cols) (qRank[i] < q4Lit ? q4LitL : q4DarkL).push(qPos(q4X, i));
  }

  // ── shelf
  const shelfAll = g('shelfAll');
  const cut = g('cut');
  const cutAt = cut * (SHELF_FROM - SHELF_TO);
  const firing = g('firing');
  const AGX = 110;
  const AGY = 150;
  const boltEvery = 0.22;
  const bolts: { x: number; y: number; u: number }[] = [];
  if (firing > 0.01 && shelfAll > 0.01) {
    const t0 = voice.on(5, 'tools');
    for (let k = 0; k < 4; k++) {
      const n = Math.floor((t - t0) / boltEvery) - k;
      if (n < 0) continue;
      const tn = t0 + n * boltEvery;
      const u = (t - tn) / 0.3;
      if (u < 0 || u > 1) continue;
      // aim at a tile that is still there, or at the next one to go
      const target = (n * 17) % SHELF_FROM;
      bolts.push({ x: SHELF[target].x, y: SHELF[target].y, u });
    }
  }

  // ── year band and waffle
  const bandAll = g('bandAll');
  const band = g('band');
  const lift = smooth(g('lift'));
  const darkN = Math.round(g('dark') * SILENT);
  const markerX = YX0 + 103.5 * DAYW;

  // ── spread
  const steadyU = g('steady');
  const qwenU = g('qwenRow');

  return (
    <g>
      <defs>
        <ParcelDefs id={ID} />
        <linearGradient id={`${ID}-purple`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a5fd6" />
          <stop offset="0.5" stopColor="#a983ec" />
          <stop offset="1" stopColor="#6a3f9e" />
        </linearGradient>
        <linearGradient id={`${ID}-green`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#22b07d" />
          <stop offset="0.5" stopColor="#5eead4" />
          <stop offset="1" stopColor="#139067" />
        </linearGradient>
      </defs>

      {/* ── the bars, and the rows they become ── */}
      {barsVisible && (
        <g opacity={rows}>
          {morph < 0.02 && <line x1={240} x2={760} y1={BASE} y2={BASE} stroke="#5b6478" strokeWidth={2} opacity={g('rise')} />}
          {greenH > 0.5 && (
            <rect x={gR.x} y={gR.y} width={gR.w} height={gR.h} rx={lerp(8, 10, morph)} fill={cellOn ? '#0f2a22' : `url(#${ID}-green)`} opacity={cellOn ? 0.9 : 1} />
          )}
          {purpleH > 0.5 && (
            <rect x={pR.x} y={pR.y} width={pR.w} height={pR.h} rx={lerp(8, 10, morph)} fill={cellOn ? '#1c1430' : `url(#${ID}-purple)`} opacity={cellOn ? 0.9 : 1} />
          )}
          {/* rescale guide: the purple height carried across the green bar */}
          {g('ratioLine') > 0.01 && morph < 0.01 && (
            <g opacity={g('ratioLine') * barLabels}>
              <line x1={purpleX + BW / 2} x2={lerp(purpleX + BW / 2, GREEN_X + BW / 2 + 20, g('ratioLine'))} y1={BASE - purpleH} y2={BASE - purpleH} stroke="#ffffff" strokeWidth={2.5} strokeDasharray="8 6" />
              <rect x={GREEN_X - BW / 2} y={BASE - purpleH} width={BW} height={purpleH} fill="#ffffff" opacity={0.18 * g('ratioLine')} />
            </g>
          )}
          {/* labels on the bars */}
          {morph < 0.5 && (
            <g opacity={barLabels * (1 - morph * 2)}>
              <Label x={purpleX} y={BASE - purpleH - 16} size={64} weight={800} color={PURPLE_HI} opacity={g('best')}>
                59.46
              </Label>
              <Label x={purpleX} y={BASE - purpleH + 28} size={20} weight={700} color="#f3ecff" opacity={g('unit') * (purpleH > 40 ? 1 : 0)}>
                thousand RMB
              </Label>
              <Label x={purpleX} y={BASE + 38} size={30} weight={700} color={PURPLE_HI} opacity={g('qwenName')}>
                Qwen + Hermes
              </Label>
              <Label x={purpleX} y={BASE + 66} size={22} color={DIM} opacity={g('mean3')}>
                mean of 3 runs
              </Label>
              <Label x={GREEN_X} y={BASE - greenH - 16} size={64} weight={800} color={GREEN_TXT} opacity={g('humanVal')}>
                217.61
              </Label>
              <Label x={GREEN_X} y={BASE + 38} size={30} weight={700} color={GREEN_TXT} opacity={g('humanName')}>
                Human
              </Label>
              <Label x={GREEN_X} y={BASE + 66} size={22} color={DIM} opacity={g('beginners')}>
                3 beginners
              </Label>
              {g('beginners') > 0.01 && greenH > 60 && (
                <g opacity={g('beginners')}>
                  <Person x={GREEN_X - 36} y={BASE - 14} />
                  <Person x={GREEN_X} y={BASE - 14} />
                  <Person x={GREEN_X + 36} y={BASE - 14} />
                </g>
              )}
            </g>
          )}
          <Label x={520} y={290} anchor="end" size={26} color={DIM} opacity={g('notes')}>
            Qwen: AI model
          </Label>
          <Label x={520} y={326} anchor="end" size={26} color={DIM} opacity={g('notes')}>
            Hermes: agent framework
          </Label>

          {/* rows of windows */}
          {cellOn && (
            <g>
              <path d={rowCells(ROWS.human, 0, humanTo)} fill={GREEN} opacity={0.95} />
              <path d={rowCells(ROWS.hermes, 0, hermesMin)} fill={PURPLE_HI} />
              {g('hermesRange') > 0.01 && <path d={rowCells(ROWS.hermes, SWR.hermes[0], hermesTo)} fill={PURPLE} opacity={0.55} />}
            </g>
          )}
          {g('react') > 0.01 && (
            <g opacity={g('react')}>
              <rect x={RX0} y={ROWS.react - BAND_H / 2} width={RX1 - RX0} height={BAND_H} rx={10} fill="#1c1430" opacity={0.9} />
              <path d={rowCells(ROWS.react, 0, reactMin)} fill={PURPLE_HI} />
              {g('reactRange') > 0.01 && <path d={rowCells(ROWS.react, SWR.react[0], reactTo)} fill={PURPLE} opacity={0.55} />}
            </g>
          )}
          {/* range brackets and end labels */}
          {[
            { y: ROWS.react, lo: SWR.react[0], hi: SWR.react[1], to: reactTo, range: g('reactRange'), maxU: g('reactMax'), lo$: '10.6%', hi$: '99.4%' },
            { y: ROWS.hermes, lo: SWR.hermes[0], hi: SWR.hermes[1], to: hermesTo, range: g('hermesRange'), maxU: g('hermesMax'), lo$: '17.8%', hi$: '66.1%' },
          ].map((r) => (
            <g key={r.y}>
              {r.range > 0.01 && (
                <path d={`M${rx(r.lo)},${r.y - BAND_H / 2 - 4} v-8 H${rx(r.to)} v8`} fill="none" stroke={PURPLE_HI} strokeWidth={2.5} />
              )}
              <Label x={rx(r.lo)} y={r.y - BAND_H / 2 - 18} size={26} weight={700} color={PURPLE_HI} opacity={g('minLabels')}>
                {r.lo$}
              </Label>
              <Label x={rx(r.hi)} y={r.y - BAND_H / 2 - 18} size={26} weight={700} color={PURPLE_HI} opacity={r.maxU}>
                {r.hi$}
              </Label>
            </g>
          ))}
          <Label x={RX0 - 22} y={ROWS.human + 10} anchor="end" size={30} weight={700} color={GREEN_TXT} opacity={g('header')}>
            Human
          </Label>
          <Label x={RX0 - 22} y={ROWS.react + 10} anchor="end" size={30} weight={700} color={PURPLE_HI} opacity={g('react')}>
            ReAct
          </Label>
          <Label x={RX0 - 22} y={ROWS.hermes + 10} anchor="end" size={30} weight={700} color={PURPLE_HI} opacity={g('header')}>
            Hermes
          </Label>
          <Label x={RX1} y={ROWS.human - BAND_H / 2 - 14} anchor="end" size={30} weight={800} color={GREEN_TXT} opacity={g('h100')}>
            100%
          </Label>
          <Label x={RX0} y={96} anchor="start" size={24} color={DIM} opacity={g('header')}>
            windows with an action, worst 30 days
          </Label>
          <Label x={RX0} y={490} anchor="start" size={22} color={DIM} opacity={g('frameworks')}>
            ReAct, Hermes: agent frameworks
          </Label>
        </g>
      )}

      {/* the ratio */}
      <Label x={1000} y={300} size={110} weight={800} opacity={g('ratio')}>
        27.3%
      </Label>
      <Label x={1000} y={350} size={30} color={DIM} opacity={g('ratio')}>
        59.46 ÷ 217.61
      </Label>

      {/* ── two quarters of Qwen + Hermes ── */}
      {grids > 0.01 && q1 > 0.01 && (
        <g opacity={grids}>
          <path d={cellsPath(q1Dark, QCELL, QCELL)} fill="#1b1f2e" />
          <path d={cellsPath(q1Lit, QCELL, QCELL)} fill={PURPLE_HI} opacity={0.55 + 0.45 * q1LitU} />
          {q4Copy > 0.01 && (
            <>
              <path d={cellsPath(q4DarkL, QCELL, QCELL)} fill="#1b1f2e" />
              <path d={cellsPath(q4LitL, QCELL, QCELL)} fill={PURPLE_HI} />
            </>
          )}
          {/* delayed outcomes landing on silent windows */}
          {UNSEEN.map((cell, k) => {
            const u = stag(g('unseen'), k, UNSEEN.length, 0.45);
            if (u <= 0.01) return null;
            const p = qPos(Q4X, cell);
            return <Parcel key={k} id={ID} x={p.x + QCELL / 2} y={lerp(p.y - 120, p.y + QCELL / 2, smooth(u))} w={40} late={0.85} opacity={u} />;
          })}
        </g>
      )}
      <g opacity={grids}>
        <Label x={Q1X} y={130} anchor="start" size={34} weight={700} color={DIM} opacity={q1}>
          Q1
        </Label>
        <Label x={Q1X + (QC - 1) * QSTEP + QCELL} y={134} anchor="end" size={84} weight={800} color={PURPLE_HI} opacity={g('q1Pct')}>
          62%
        </Label>
        <Label x={Q4X} y={130} anchor="start" size={34} weight={700} color={DIM} opacity={q4Copy}>
          Q4
        </Label>
        <Label x={Q4X + (QC - 1) * QSTEP + QCELL} y={134} anchor="end" size={84} weight={800} color={PURPLE_HI} opacity={g('q4Pct')}>
          37%
        </Label>
        <Label x={640} y={262} size={28} weight={700} color={PURPLE_HI} opacity={g('qTitle')}>
          Qwen
        </Label>
        <Label x={640} y={296} size={28} weight={700} color={PURPLE_HI} opacity={g('qTitle')}>
          + Hermes
        </Label>
        {q4Copy > 0.5 && (
          <g opacity={smooth(span(q4Copy, 0.5, 1))}>
            <line x1={578} x2={694} y1={338} y2={338} stroke={mix('#8a93a6', RED, g('fades'))} strokeWidth={4} strokeLinecap="round" />
            <path d="M694,338 l-14,-9 v18 z" fill={mix('#8a93a6', RED, g('fades'))} />
          </g>
        )}
        <Label x={640} y={378} size={26} weight={700} color={RED_TXT} opacity={g('fades')}>
          fades
        </Label>
        <Label x={640} y={96} size={26} weight={700} color={INK} opacity={g('opTitle')}>
          operational
        </Label>
        <Label x={640} y={126} size={26} weight={700} color={INK} opacity={g('opTitle')}>
          coherence
        </Label>
        <Label x={640} y={548} size={26} weight={600} color={DIM} opacity={g('opTitle')}>
          operational coherence = keep acting, keep following up
        </Label>
        <Label x={Q4X + 160} y={494} size={26} weight={700} color={RED_TXT} opacity={g('noFollow')}>
          outcomes arrive, no follow-up
        </Label>
        <Label x={640} y={494} size={22} color={DIM} opacity={g('defn')}>
          effective: any tool call except end_of_step
        </Label>
      </g>

      {/* ── strategic coherence: a shelf emptied while tools keep firing ── */}
      {shelfAll > 0.01 && g('shelf') > 0.01 && (
        <g opacity={shelfAll}>
          <g opacity={g('shelf')}>
            <rect x={392} y={188} width={506} height={256} rx={14} fill="#120c22" stroke={PURPLE} strokeOpacity={0.6} strokeWidth={2} />
            {SHELF.map((p, i) => {
              const has = i < SHELF_FROM;
              const hit = bolts.some((b) => b.x === p.x && b.y === p.y && b.u > 0.6);
              const o = has ? 1 - clamp(cutAt - shelfRank[i]) : 0;
              return (
                <g key={i}>
                  <rect x={p.x - 20} y={p.y - 20} width={40} height={40} rx={6} fill="#1d1533" />
                  {o > 0.01 && (
                    <rect x={p.x - 16 * (0.6 + 0.4 * o)} y={p.y - 16 * (0.6 + 0.4 * o)} width={32 * (0.6 + 0.4 * o)} height={32 * (0.6 + 0.4 * o)} rx={5} fill={hit ? '#ffffff' : TILE_COL[i % 4]} opacity={o * 0.92} />
                  )}
                </g>
              );
            })}
          </g>
          <Agent x={AGX} y={AGY} s={0.6} lit={firing > 0.01 ? 0.5 + 0.5 * Math.sin(t * 9) ** 2 : 0} opacity={g('agent5')} />
          {bolts.map((b, k) => (
            <g key={k} opacity={1 - b.u * 0.4}>
              <line x1={lerp(AGX + 30, b.x, Math.max(0, b.u - 0.35))} y1={lerp(AGY + 10, b.y, Math.max(0, b.u - 0.35))} x2={lerp(AGX + 30, b.x, b.u)} y2={lerp(AGY + 10, b.y, b.u)} stroke={BLUE_HI} strokeWidth={5} strokeLinecap="round" />
              <circle cx={lerp(AGX + 30, b.x, b.u)} cy={lerp(AGY + 10, b.y, b.u)} r={6} fill="#ffffff" />
            </g>
          ))}
          <Label x={AGX} y={AGY + 92} size={24} color={BLUE_HI} opacity={firing}>
            tool calls
          </Label>
          {g('bubble') > 0.01 && (
            <g opacity={g('bubble')}>
              <path d="M170,96 h566 a14,14 0 0 1 14,14 v34 a14,14 0 0 1 -14,14 h-546 l-24,16 l4,-16 a14,14 0 0 1 -14,-14 v-34 a14,14 0 0 1 14,-14 z" fill="#f1ecff" />
              <text x={192} y={137} fontSize={28} fontWeight={700} fill="#2a1a4a" fontFamily={UI}>
                its theory: fewer listings, more traffic
              </text>
            </g>
          )}
          <Label x={640} y={530} size={26} weight={600} color={DIM} opacity={g('strat')}>
            strategic coherence = serve the long goal, revise what fails
          </Label>
          {g('falseTag') > 0.01 && (
            <g opacity={g('falseTag')} transform={`translate(818,127) scale(${lerp(1.5, 1, g('falseTag'))})`}>
              <rect x={-52} y={-22} width={104} height={44} rx={8} fill="none" stroke={RED} strokeWidth={3} />
              <text x={0} y={10} textAnchor="middle" fontSize={28} fontWeight={800} fill={RED_TXT} fontFamily={UI}>
                false
              </text>
            </g>
          )}
          <Label x={230} y={330} size={96} weight={800} color={PURPLE_HI} opacity={g('from47')}>
            47
          </Label>
          <Label x={230} y={372} size={28} weight={700} opacity={g('from47')}>
            listings
          </Label>
          <Label x={230} y={406} size={26} color={DIM} opacity={g('from47')}>
            day 54
          </Label>
          <Label x={1060} y={330} size={96} weight={800} color={RED_TXT} opacity={g('to3')}>
            3
          </Label>
          <Label x={1060} y={372} size={28} weight={700} opacity={g('to3')}>
            listings
          </Label>
          <Label x={1060} y={406} size={26} color={DIM} opacity={g('to3')}>
            day 322
          </Label>
        </g>
      )}

      {/* ── one run gives up on day 104 ── */}
      {bandAll > 0.01 && band > 0.01 && (
        <g opacity={bandAll}>
          {(() => {
            const up = smooth(g('up'));
            const bandH = lerp(60, CELLH, up);
            const neutral: { x: number; y: number }[] = [];
            const lifted: { x: number; y: number }[] = [];
            const litL: { x: number; y: number }[] = [];
            const darkL: { x: number; y: number }[] = [];
            const shown = Math.floor(band * 730);
            const sz = lerp(DAYW - 0.9, WAF_S - 3, lift);
            const szH = lerp(bandH, WAF_S - 3, lift);
            for (let w = 0; w < Math.min(shown, 730); w++) {
              const p = winPos(w, up);
              if (w < DECIDE) {
                neutral.push(p);
                continue;
              }
              const k = w - DECIDE;
              const q = wafPos(k);
              const e = smooth(clamp(lift * 1.6 - (k / WINDOWS_LEFT) * 0.6));
              const pos = { x: lerp(p.x, q.x, e), y: lerp(p.y, q.y, e) };
              if (k < darkN) darkL.push(pos);
              else if (k >= SILENT && g('dark') > 0.98) litL.push(pos);
              else lifted.push(pos);
            }
            return (
              <>
                <path d={cellsPath(neutral, DAYW - 0.9, bandH)} fill="#4a4168" />
                <path d={cellsPath(lifted, sz, szH)} fill="#4a4168" />
                <path d={cellsPath(litL, sz, szH)} fill={PURPLE_HI} />
                <path d={cellsPath(darkL, sz, szH)} fill="#10131c" stroke="#3a4157" strokeWidth={1} />
              </>
            );
          })()}
          {/* the playhead walks to day 104 */}
          {(() => {
            const px = YX0 + s.get(scene.play) * DAYW;
            const red = g('marker');
            const up = smooth(g('up'));
            const by = lerp(YY0, YY, up);
            const bh = lerp(60, CELLH, up) * 2 + 3;
            return (
              <g>
                <line x1={px} x2={px} y1={by - 14} y2={by + bh + 10} stroke={mix('#ffffff', RED, red)} strokeWidth={4} strokeLinecap="round" />
                <circle cx={px} cy={by - 14} r={7} fill={mix('#ffffff', RED, red)} />
                <Agent x={px} y={by + bh + 70} s={0.62} lit={0.2} opacity={1 - up} />
              </g>
            );
          })()}
          <Label x={markerX + 18} y={lerp(YY0, YY, smooth(g('up'))) - 18} anchor="start" size={28} weight={800} color={RED_TXT} opacity={g('dayLabel')}>
            day 104:
          </Label>
          <Label x={markerX + 148} y={lerp(YY0, YY, smooth(g('up'))) - 18} anchor="start" size={28} weight={600} color={INK} opacity={g('bubble6')}>
            judged beyond recovery
          </Label>
          <Label x={230} y={330} size={96} weight={800} color={DIM} opacity={g('n355')}>
            {String(Math.min(SILENT, darkN))}
          </Label>
          <Label x={230} y={372} size={28} weight={700} opacity={g('noAction')}>
            no action
          </Label>
          <Label x={1060} y={330} size={96} weight={800} color={PURPLE_HI} opacity={g('n523')}>
            523
          </Label>
          <Label x={1060} y={372} size={28} weight={700} opacity={g('n523')}>
            windows left
          </Label>
          <Label x={1060} y={406} size={24} color={DIM} opacity={g('n523')}>
            after day 104
          </Label>
        </g>
      )}

      {/* ── the spread behind the averages ── */}
      {steadyU > 0.01 && (
        <g>
          <line x1={SPREAD_X} x2={SPREAD_X} y1={160} y2={450} stroke="#5b6478" strokeWidth={2} strokeDasharray="4 6" opacity={steadyU} />
          {[
            { key: 'steady', y: SROWS.steady, cv: CV_STEADY, u: steadyU, sp: g('steadySpread'), pct: g('steadyPct'), color: '#d6dde8', name: 'steadiest: GPT-5.6 Sol + ReAct', val: '3.3%' },
            { key: 'qwen', y: SROWS.qwen, cv: CV_QWEN, u: qwenU, sp: g('qwenSpread'), pct: g('qwenPct'), color: PURPLE_HI, name: 'Qwen + Hermes', val: '55.1%' },
          ].map((r) => {
            if (r.u <= 0.01) return null;
            const half = r.cv * PX_PER_PCT * smooth(r.sp);
            const breathe = 1 + 0.12 * Math.sin(t * 2.2 + r.y);
            return (
              <g key={r.key} opacity={r.u}>
                <rect x={SPREAD_X - half - 4} y={r.y - 20} width={half * 2 + 8} height={40} rx={20} fill={r.color} opacity={0.14} />
                <line x1={SPREAD_X - half} x2={SPREAD_X + half} y1={r.y} y2={r.y} stroke={r.color} strokeWidth={3} opacity={0.7} />
                {[-1, 0, 1].map((k) => (
                  <g key={k}>
                    <circle cx={SPREAD_X + k * half} cy={r.y} r={20 * breathe} fill={r.color} opacity={0.15} />
                    <circle cx={SPREAD_X + k * half} cy={r.y} r={11} fill={r.color} stroke="#0b0e16" strokeWidth={2} />
                  </g>
                ))}
                <Label x={70} y={r.y - 36} anchor="start" size={30} weight={700} color={r.color}>
                  {r.name}
                </Label>
                <Label x={1220} y={r.y + 20} anchor="end" size={60} weight={800} color={r.color} opacity={r.pct}>
                  {r.val}
                </Label>
              </g>
            );
          })}
          <Label x={SPREAD_X} y={SROWS.qwen - 36} size={44} weight={800} color={PURPLE_HI} opacity={g('mean59') * qwenU}>
            59.46
          </Label>
          <Label x={SPREAD_X} y={SROWS.qwen + 62} size={26} weight={600} color={INK} opacity={g('avgTag')}>
            only a three-run average
          </Label>
          <Label x={SPREAD_X} y={140} size={26} weight={600} color={DIM} opacity={g('spreadHead')}>
            standard deviation ÷ mean, 3 runs
          </Label>
          <Label x={SPREAD_X} y={494} size={22} color={DIM} opacity={g('dotsNote')}>
            dots: an example, not the real runs
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

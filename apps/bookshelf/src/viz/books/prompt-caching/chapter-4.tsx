// Prompt Caching, chapter 4: the request tape splits into the receipt's three meters, the meters become price bars,
// and the bars become a chart of two futures — full price every time against a write and cheap reads — that cross
// before the second request and are nine times apart at a hundred.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  Bracket,
  CastDefs,
  Cell,
  DIM,
  Flag,
  GREEN,
  HEAD,
  INK,
  KIND_COLOR,
  Label,
  MISS,
  SOFT,
  WRITE,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
} from './cast';
import type { Kind } from './cast';

const voice = voiceTrack(recording);
const UID = 'prompt-caching-4';

// ── the request tape: 26 read from cache, 4 written, 2 fresh (an example) ──
const N = 32;
const READ = 26;
const WROTE = 4;
const kindOf = (j: number): Kind => (j < 8 ? 'tools' : j < 16 ? 'sys' : j < READ ? 'msg' : 'new');
const meterOf = (j: number) => (j < READ ? 2 : j < READ + WROTE ? 1 : 0); // 0 fresh, 1 written, 2 read
const METER_COLOR = [HEAD, WRITE, GREEN];
const METER_NAME = ['input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens'];
const TP = 35;
const TX = 82;
const TY = 300;
const CW = 31;
const CH = 72;
// meter rows
const MX = 470;
const MP = 23;
const MW = 20;
const MH = 50;
const ROW_Y = [118, 198, 278];
const TOTAL_Y = 398;
const idxIn = (j: number) => {
  const m = meterOf(j);
  return m === 2 ? j : m === 1 ? j - READ : j - READ - WROTE;
};

// ── prices, as multiples of the base input price ─────────────────────────
const WRITE_5M = 1.25;
const WRITE_1H = 2;
const READ_X = 0.1;
const BX = 330; // bars start here
const BASE_LEN = 420; // ×1
const BAR = [
  { y: 104, h: 72, name: 'base rate', mult: '×1', v: 1, color: HEAD },
  { y: 194, h: 72, name: '5-minute write', mult: '×1.25', v: WRITE_5M, color: WRITE },
  { y: 284, h: 72, name: '1-hour write', mult: '×2', v: WRITE_1H, color: '#ffd77e' },
  { y: 374, h: 54, name: 'read', mult: '×0.1 (most models)', v: READ_X, color: GREEN },
];
const SUB = [
  { y: 440, v: 0.05, text: '×0.05 Opus 5.6, Sonnet 5.6' },
  { y: 474, v: 0.025, text: '×0.025 Fable 5.2' },
];

// ── the chart: cost in units of one full-price read of the prefix ────────
const PX0 = 200;
const PX1 = 990;
const PY0 = 466;
const PY1 = 120;
const noCache = (n: number) => n;
const cached = (n: number) => (n <= 1 ? WRITE_5M * n : WRITE_5M + READ_X * (n - 1));
const changing = (n: number) => WRITE_5M * n;
const CROSS = (WRITE_5M - READ_X) / (1 - READ_X); // 1.15 / 0.9 = 1.28
const AT_100 = WRITE_5M + 99 * READ_X; // 11.15

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const A = (line: number, w: string) => voice.on(line, w);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  type C = ReturnType<typeof ch>;
  const to = (c: C, v: number, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, v, { at, dur, ease: e });
  const lin = (c: C, v: number, at: number, dur: number) => tl.tween(c, v, { at, dur, ease: ease.linear });

  // line 0: three meters and their sum
  const tapeIn = ch('tapeIn');
  const recolor = ch('recolor');
  const rise = [ch('rise0'), ch('rise1'), ch('rise2')];
  const total = ch('total');
  to(tapeIn, 1, 0.05, 0.6);
  lin(recolor, 1, A(0, 'splits'), 1.0);
  to(rise[0], 1, A(0, 'fresh tokens'), 0.9, ease.move);
  to(rise[1], 1, A(0, 'tokens written'), 0.9, ease.move);
  to(rise[2], 1, A(0, 'read back'), 0.9, ease.move);
  to(total, 1, A(0, 'total'), 1.0, ease.move);

  // line 1: write prices
  const toBars = ch('toBars');
  const base = ch('base');
  const w5 = ch('w5');
  const w1 = ch('w1');
  to(toBars, 1, voice.at(1), 0.8, ease.move);
  to(base, 1, voice.at(1), 0.7, ease.move);
  to(w5, 1, A(1, 'five-minute'), 0.7, ease.move);
  to(w5, WRITE_5M, A(1, 'quarter'), 0.6, ease.move);
  to(w1, 1, A(1, 'one-hour'), 0.7, ease.move);
  to(w1, WRITE_1H, A(1, 'twice'), 0.8, ease.move);

  // line 2: reading is the bargain
  const rd = ch('rd');
  const subs = ch('subs');
  to(rd, 1, A(2, 'reading'), 0.7, ease.move);
  to(rd, READ_X, A(2, 'tenth'), 0.9, ease.move);
  to(subs, 1, A(2, 'even less'), 0.6);

  // line 3: the chart, and the line without caching
  const barsOut = ch('barsOut');
  const writesOut = ch('writesOut');
  const axes = ch('axes');
  const nNo = ch('nNo');
  const noLbl = ch('noLbl');
  const perLbl = ch('perLbl');
  const xMax = ch('xMax', 5.4);
  const yMax = ch('yMax', 5.6);
  to(writesOut, 1, A(3, 'two futures'), 0.6);
  to(barsOut, 1, A(3, 'without caching') - 0.6, 0.6);
  to(axes, 1, A(3, 'without caching') - 0.5, 0.8, ease.draw);
  to(noLbl, 1, A(3, 'without caching'));
  lin(nNo, 5, A(3, 'without caching'), A(3, 'line') + 0.3 - A(3, 'without caching'));
  to(perLbl, 1, A(3, 'full price'));

  // line 4: the line with caching
  const nC = ch('nC');
  const cLbl = ch('cLbl');
  const upLbl = ch('upLbl');
  const tenthLbl = ch('tenthLbl');
  to(cLbl, 1, A(4, 'with caching'));
  tl.tween(nC, 1, { at: A(4, 'one and a quarter'), dur: 1.2, ease: ease.move });
  to(upLbl, 1, A(4, 'one and a quarter'));
  lin(nC, 5, A(4, 'nearly flattens'), 2.2);
  to(tenthLbl, 1, A(4, 'tenth'));

  // line 5: they cross before the second request
  const crossDot = ch('crossDot');
  const r1 = ch('r1');
  const r2 = ch('r2');
  const paid = ch('paid');
  for (const c of [perLbl, upLbl, tenthLbl]) to(c, 0, voice.at(5), 0.4);
  tl.tween(xMax, 2.3, { at: voice.at(5), dur: 1.2, ease: ease.move });
  tl.tween(yMax, 2.4, { at: voice.at(5), dur: 1.2, ease: ease.move });
  to(r1, 1, voice.at(5) + 0.5);
  to(crossDot, 1, A(5, 'cross'), 0.5, ease.pop);
  to(r2, 1, A(5, 'second request'));
  lin(paid, 1, A(5, 'paid'), 1.2);

  // line 6: a hundred requests
  const big = ch('big');
  const gap = ch('gap');
  const n100 = ch('n100');
  const c100 = ch('c100');
  const work = ch('work');
  const nine = ch('nine');
  for (const c of [crossDot, r1, r2]) to(c, 0, voice.at(6), 0.4);
  tl.tween(xMax, 104, { at: A(6, 'zoom out'), dur: 1.8, ease: ease.move });
  tl.tween(yMax, 134, { at: A(6, 'zoom out'), dur: 1.8, ease: ease.move });
  lin(nNo, 100, A(6, 'zoom out') + 0.2, 1.8);
  lin(nC, 100, A(6, 'zoom out') + 0.2, 1.8);
  to(big, 1, A(6, 'zoom out') + 0.6);
  to(gap, 1, A(6, 'nine times'), 0.8);
  to(n100, 1, A(6, 'one hundred units'));
  to(c100, 1, A(6, 'about eleven'));
  to(work, 1, A(6, 'about eleven') + 0.4);
  to(nine, 1, A(6, 'nine times'), 0.6, ease.pop);

  // line 7: a prefix nobody reads
  const nRed = ch('nRed');
  const redLbl = ch('redLbl');
  const redSum = ch('redSum');
  // the headline belongs to the prefix that repeats, not to this case
  to(nine, 0, A(7, 'nothing reads') - 0.3, 0.4);
  to(work, 0, A(7, 'nothing reads') - 0.3, 0.4);
  lin(nRed, 100, A(7, 'nothing reads'), 3.0);
  to(redLbl, 1, A(7, 'nothing reads'));
  to(redSum, 1, A(7, 'each request'));

  // line 8: mark what repeats
  const chartOut = ch('chartOut');
  const tape8 = ch('tape8');
  const mark = ch('mark');
  const flags = [ch('f0'), ch('f1'), ch('f2')];
  const glow = ch('glow');
  to(chartOut, 1, A(8, 'mark what repeats') - 0.4, 0.5, ease.move);
  to(tape8, 1, A(8, 'mark what repeats'), 0.9, ease.move);
  to(mark, 1, A(8, 'mark what repeats'), 0.5, ease.pop);
  to(flags[0], 1, A(8, 'the tools'), 0.5, ease.pop);
  to(flags[1], 1, A(8, 'system prompt'), 0.5, ease.pop);
  to(flags[2], 1, A(8, 'growing history'), 0.5, ease.pop);
  lin(glow, 1, A(8, 'crossover'), 1.6);

  return {
    tl, life, tapeIn, recolor, rise, total, toBars, base, w5, w1, rd, subs, barsOut, axes, nNo, noLbl, perLbl, xMax,
    yMax, nC, cLbl, upLbl, tenthLbl, crossDot, r1, r2, paid, big, n100, c100, work, nine, nRed, redLbl, redSum,
    chartOut, tape8, mark, flags, glow, writesOut, gap,
  };
}
const scene = buildScene();

const nice = (max: number) => (max <= 8 ? 1 : max <= 40 ? 10 : 50);

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (ch) => s.get(ch);
  const life = g(scene.life);
  const nodes: ReactElement[] = [];

  // ── line 0: tape → meters → total ──
  const tapeIn = g(scene.tapeIn);
  const recolor = g(scene.recolor);
  const rise = scene.rise.map((c) => g(c));
  const total = g(scene.total);
  const toBars = g(scene.toBars);
  const meterOp = 1 - toBars;
  if (meterOp > 0.003) {
    for (let j = 0; j < N; j++) {
      const m = meterOf(j);
      const u = clamp01(rise[m] * 1.3 - (idxIn(j) / 30) * 0.3);
      const x = lerp(TX + j * TP, MX + idxIn(j) * MP, u);
      const y = lerp(TY, ROW_Y[2 - m], u) - Math.sin(Math.PI * u) * 30;
      const w = lerp(CW, MW, u);
      const h = lerp(CH, MH, u);
      const c = clamp01(recolor * 1.4 - (j / N) * 0.4);
      const fill = mix(KIND_COLOR[kindOf(j)], METER_COLOR[m], c);
      nodes.push(<Cell key={`m${j}`} uid={UID} x={x - toBars * 60} y={y} w={w * (1 - 0.5 * toBars)} h={h} fill={fill} opacity={tapeIn * meterOp} seed={j} sheen={Math.sin(life * 1.2 - j * 0.3)} />);
      // the sum: a copy of every meter cell, end to end
      if (total > 0) {
        const tu = clamp01(total * 1.4 - (j / N) * 0.4);
        nodes.push(
          <Cell key={`s${j}`} uid={UID} x={lerp(MX + idxIn(j) * MP, MX + j * MP, tu)} y={lerp(ROW_Y[2 - m], TOTAL_Y, tu)} w={MW} h={MH} fill={METER_COLOR[m]} opacity={clamp01(tu * 3) * meterOp} seed={j + 9} simple />,
        );
      }
    }
  }
  const meterLbl = (m: number) => clamp01(rise[m] * 2 - 0.6) * meterOp;

  // ── lines 1–2: price bars ──
  const barsOut = g(scene.barsOut);
  const barVals = [g(scene.base), g(scene.w5), g(scene.w1), g(scene.rd)];
  const subs = g(scene.subs);
  const barOp = toBars * (1 - barsOut);
  const writesOp = 1 - g(scene.writesOut);

  // ── lines 3–7: the chart ──
  const axes = g(scene.axes);
  const chartOut = g(scene.chartOut);
  const xMax = g(scene.xMax);
  const yMax = g(scene.yMax);
  const sx = (n: number) => PX0 + (n / xMax) * (PX1 - PX0);
  const sy = (c: number) => PY0 - (c / yMax) * (PY0 - PY1);
  const chartOp = axes * (1 - chartOut);
  const linePath = (f: (n: number) => number, upTo: number) => {
    if (upTo <= 0) return '';
    let d = `M${sx(0)},${sy(0)}`;
    for (let n = 1; n <= Math.floor(upTo); n++) d += ` L${sx(n)},${sy(f(n))}`;
    if (upTo % 1 > 0) {
      const a = Math.floor(upTo);
      const b = a + 1;
      const v = lerp(f(a), f(b), upTo - a);
      d += ` L${sx(upTo)},${sy(v)}`;
    }
    return d;
  };
  const nNo = g(scene.nNo);
  const nC = g(scene.nC);
  const nRed = g(scene.nRed);
  const valAt = (f: (n: number) => number, n: number) => {
    const a = Math.floor(n);
    return a === n ? f(n) : lerp(f(a), f(a + 1), n - a);
  };
  const dotsOn = clamp01((12 - xMax) / 4);
  const stepX = nice(xMax);
  const stepY = nice(yMax);
  const ticks: ReactElement[] = [];
  if (chartOp > 0) {
    for (let v = stepX; v <= xMax + 1e-6; v += stepX) {
      const x = sx(v);
      if (x > PX1 + 2) break;
      ticks.push(
        <g key={`x${v}`}>
          <line x1={x} y1={PY0} x2={x} y2={PY0 + 8} stroke={DIM} strokeWidth={2} />
          <Label x={x} y={PY0 + 32} size={22} anchor="middle" color={DIM}>
            {v}
          </Label>
        </g>,
      );
    }
    for (let v = stepY; v <= yMax + 1e-6; v += stepY) {
      const y = sy(v);
      ticks.push(
        <g key={`y${v}`}>
          <line x1={PX0 - 8} y1={y} x2={PX1} y2={y} stroke="#8da2be" strokeOpacity={0.12} strokeWidth={1} />
          <Label x={PX0 - 14} y={y + 8} size={22} anchor="end" color={DIM}>
            {v}
          </Label>
        </g>,
      );
    }
  }
  const crossDot = g(scene.crossDot);
  const r1 = g(scene.r1);
  const r2 = g(scene.r2);
  const paid = g(scene.paid);
  const big = g(scene.big);
  const endNo = { x: sx(nNo), y: sy(valAt(noCache, nNo)) };
  const endC = { x: sx(nC), y: sy(valAt(cached, nC)) };
  const endR = { x: sx(nRed), y: sy(valAt(changing, nRed)) };

  // ── line 8: the tape with its three markers ──
  const tape8 = g(scene.tape8);
  const flagsP = scene.flags.map((c) => g(c));
  const glow = g(scene.glow);
  const T8Y = 290;
  const tape: ReactElement[] = [];
  if (tape8 > 0) {
    for (let j = 0; j < N; j++) {
      const band = j < 8 ? 0 : j < 16 ? 1 : 2;
      const greenU = flagsP[band];
      let fill = mix(KIND_COLOR[kindOf(j)], GREEN, 0.7 * greenU);
      if (glow > 0) fill = mix(fill, '#c8ffd0', 0.4 * bump(glow * 1.6 - (j / N) * 0.6));
      const u = clamp01(tape8 * 1.4 - (j / N) * 0.4);
      tape.push(<Cell key={`t${j}`} uid={UID} x={TX + j * TP} y={T8Y + (1 - u) * 40} w={CW} h={CH} fill={fill} opacity={u} seed={j} sheen={Math.sin(life * 1.2 - j * 0.3)} />);
    }
  }
  const flagAt = [7, 15, 31];
  const bandLbl = [
    { a: 0, b: 7, t: 'tools', c: KIND_COLOR.tools },
    { a: 8, b: 15, t: 'system prompt', c: '#9cc4ff' },
    { a: 16, b: 31, t: 'growing history', c: SOFT },
  ];

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-sweep`} gradientUnits="userSpaceOnUse" x1={PX0 - 400 + ((life * 90) % 1400)} y1={0} x2={PX0 - 200 + ((life * 90) % 1400)} y2={0}>
          <stop offset="0" stopColor={GREEN} stopOpacity={0} />
          <stop offset="0.5" stopColor={GREEN} stopOpacity={0.22} />
          <stop offset="1" stopColor={GREEN} stopOpacity={0} />
        </linearGradient>
        <clipPath id={`${UID}-plot`}>
          <rect x={PX0 - 2} y={PY1 - 30} width={PX1 - PX0 + 8} height={PY0 - PY1 + 32} />
        </clipPath>
      </defs>

      {/* line 0 */}
      <Label x={60} y={64} size={22} color={DIM} opacity={tapeIn * meterOp}>
        1 cell = 1 block · an example
      </Label>
      {nodes}
      {[0, 1, 2].map((m) => (
        <Label key={m} x={MX - 18} y={ROW_Y[2 - m] + MH / 2 + 9} size={24} anchor="end" color={METER_COLOR[m]} font={mono} weight={700} opacity={meterLbl(m)}>
          {METER_NAME[m]}
        </Label>
      ))}
      {total > 0 && (
        <g opacity={clamp01(total * 2 - 0.5) * meterOp}>
          <line x1={MX - 4} y1={TOTAL_Y - 22} x2={MX + N * MP} y2={TOTAL_Y - 22} stroke={SOFT} strokeWidth={2.5} />
          <Label x={MX - 26} y={TOTAL_Y - 32} size={34} anchor="end" color={SOFT} weight={800}>
            +
          </Label>
          <Label x={MX - 18} y={TOTAL_Y + MH / 2 + 10} size={28} anchor="end" color={INK} weight={800}>
            total = sum of the three
          </Label>
        </g>
      )}

      {/* lines 1–2: the price of a token, as a multiple of the base rate */}
      {barOp > 0.003 && (
        <g opacity={barOp}>
          <line x1={BX + BASE_LEN} y1={BAR[0].y - 14} x2={BX + BASE_LEN} y2={BAR[2].y + BAR[2].h + 14} stroke={SOFT} strokeWidth={2} strokeDasharray="5 6" opacity={0.7 * clamp01(barVals[1] * 2) * writesOp} />
          {BAR.map((b, i) => {
            const v = barVals[i];
            if (v <= 0.001) return null;
            const len = BASE_LEN * v;
            const shown = i === 3 ? v <= READ_X + 0.02 : Math.abs(v - b.v) < 0.02;
            return (
              <g key={b.name} opacity={i === 1 || i === 2 ? writesOp : 1}>
                <rect x={BX} y={b.y + 4} width={len} height={b.h} rx={8} fill={mix(b.color, '#000000', 0.55)} />
                <rect x={BX} y={b.y} width={len} height={b.h} rx={8} fill={b.color} />
                <rect x={BX + 2} y={b.y + 2} width={Math.max(0, len - 4)} height={b.h * 0.45} rx={6} fill={`url(#${UID}-gloss)`} />
                {i > 0 && i < 3 && v > 1 && <rect x={BX + BASE_LEN} y={b.y} width={len - BASE_LEN} height={b.h} rx={6} fill="none" stroke="#ffffff" strokeWidth={2.5} strokeDasharray="6 4" />}
                <Label x={BX - 18} y={b.y + b.h / 2 + 11} size={30} anchor="end" color={b.color} weight={700}>
                  {b.name}
                </Label>
                <Label x={BX + len + 14} y={b.y + b.h / 2 + (i === 3 ? 12 : 16)} size={i === 3 ? 34 : 46} color={INK} weight={800} opacity={shown ? 1 : 0}>
                  {b.mult}
                </Label>
              </g>
            );
          })}
          {SUB.map((sb) => (
            <g key={sb.text} opacity={subs * writesOp}>
              <rect x={BX} y={sb.y} width={BASE_LEN * sb.v} height={24} rx={4} fill={mix(GREEN, '#ffffff', 0.35)} />
              <Label x={BX + BASE_LEN * sb.v + 14} y={sb.y + 20} size={24} color={SOFT} weight={600}>
                {sb.text}
              </Label>
            </g>
          ))}
        </g>
      )}

      {/* lines 3–7: the chart */}
      {chartOp > 0.003 && (
        <g opacity={chartOp} transform={`translate(${640 * chartOut * 0.3},${360 * chartOut * 0.3}) scale(${1 - 0.3 * chartOut})`}>
          <line x1={PX0} y1={PY0} x2={lerp(PX0, PX1, axes)} y2={PY0} stroke={SOFT} strokeWidth={2.5} />
          <line x1={PX0} y1={PY0} x2={PX0} y2={lerp(PY0, PY1 - 10, axes)} stroke={SOFT} strokeWidth={2.5} />
          {ticks}
          <Label x={PX1 + 14} y={PY0 + 8} size={24} color={SOFT}>
            requests
          </Label>
          <Label x={PX0 - 14} y={PY1 - 34} size={24} color={SOFT}>
            cost
          </Label>
          <Label x={PX0 + 60} y={PY1 - 34} size={22} color={DIM}>
            1 = one full-price read of the prefix
          </Label>
          <g clipPath={`url(#${UID}-plot)`}>
            {g(scene.gap) > 0 && (
              <g opacity={g(scene.gap)}>
                <path d={`${linePath(noCache, 100)} L${sx(100)},${sy(AT_100)} L${sx(1)},${sy(cached(1))} Z`} fill={GREEN} opacity={0.12} />
                <path
                  d={`${linePath(noCache, 100)} L${sx(100)},${sy(AT_100)} L${sx(1)},${sy(cached(1))} Z`}
                  fill={`url(#${UID}-sweep)`}
                />
              </g>
            )}
            {nRed > 0 && <path d={linePath(changing, nRed)} fill="none" stroke={MISS} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />}
            {nNo > 0 && <path d={linePath(noCache, nNo)} fill="none" stroke={HEAD} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />}
            {nC > 0 && <path d={linePath(cached, nC)} fill="none" stroke={GREEN} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />}
            {dotsOn > 0 &&
              [1, 2, 3, 4, 5].map((n) => (
                <g key={n} opacity={dotsOn}>
                  {nNo >= n - 0.02 && <circle cx={sx(n)} cy={sy(noCache(n))} r={7} fill={HEAD} stroke="#0b1020" strokeWidth={2} />}
                  {nC >= n - 0.02 && <circle cx={sx(n)} cy={sy(cached(n))} r={7} fill={GREEN} stroke="#0b1020" strokeWidth={2} />}
                </g>
              ))}
          </g>
          {/* end labels */}
          <Label x={Math.min(endNo.x, PX1) + 14} y={Math.max(endNo.y, PY1) - 4} size={28} color={HEAD} weight={800} opacity={g(scene.noLbl) * (1 - g(scene.n100))}>
            no cache
          </Label>
          <Label x={Math.min(endNo.x, PX1) + 14} y={Math.max(endNo.y, PY1) + 24} size={22} color={SOFT} opacity={g(scene.perLbl)}>
            1 per request
          </Label>
          <Label x={Math.min(endC.x, PX1) + 14} y={endC.y + 8} size={28} color={GREEN} weight={800} opacity={g(scene.cLbl) * (1 - g(scene.c100)) * clamp01(nC - 1.6)}>
            cache
          </Label>
          <Label x={Math.min(endC.x, PX1) + 14} y={endC.y + 36} size={22} color={SOFT} opacity={g(scene.tenthLbl)}>
            +0.1 per request
          </Label>
          <Label x={sx(1) - 12} y={sy(1.25) - 12} size={24} anchor="end" color={GREEN} weight={700} opacity={g(scene.upLbl)}>
            1.25 up front
          </Label>
          {/* the crossing */}
          {r1 > 0 && (
            <g opacity={r1}>
              <line x1={sx(1)} y1={PY0} x2={sx(1)} y2={sy(1.25)} stroke={SOFT} strokeWidth={1.5} strokeDasharray="4 5" />
              <Label x={sx(1)} y={sy(0.45)} size={24} anchor="middle" color={INK} weight={700}>
                request 1: 1 vs 1.25
              </Label>
            </g>
          )}
          {crossDot > 0 && (
            <g>
              <circle cx={sx(CROSS)} cy={sy(CROSS)} r={22 * crossDot + 4 * Math.sin(life * 5)} fill="#ffffff" opacity={0.15} />
              <circle cx={sx(CROSS)} cy={sy(CROSS)} r={9 * crossDot} fill="#ffffff" />
              <Label x={sx(CROSS) - 26} y={sy(CROSS) - 34} size={28} anchor="end" color={INK} weight={800} opacity={crossDot}>
                cross at about 1.3
              </Label>
            </g>
          )}
          {r2 > 0 && (
            <g opacity={r2}>
              <line x1={sx(2)} y1={PY0} x2={sx(2)} y2={sy(2)} stroke={SOFT} strokeWidth={1.5} strokeDasharray="4 5" />
              <line x1={sx(2)} y1={sy(2)} x2={sx(2)} y2={sy(cached(2))} stroke="#ffffff" strokeWidth={4 + 6 * bump(paid)} opacity={0.35 + 0.65 * bump(paid)} />
              <Label x={sx(2) + 18} y={sy(2.12)} size={26} color={INK} weight={800}>
                request 2: 2 vs 1.35
              </Label>
              <Label x={sx(2) + 18} y={sy(2.12) + 32} size={22} color={SOFT} font={mono}>
                1.25 + 0.1 = 1.35
              </Label>
            </g>
          )}
          {/* a hundred */}
          <Label x={PX1 + 14} y={sy(100) + 8} size={26} color={HEAD} weight={800} opacity={g(scene.n100)}>
            no cache: 100
          </Label>
          <Label x={PX1 + 14} y={sy(AT_100) + 8} size={26} color={GREEN} weight={800} opacity={g(scene.c100)}>
            cache: 11.15
          </Label>
          <g opacity={big}>
            <Label x={240} y={190} size={84} weight={900} color={GREEN} opacity={g(scene.nine)}>
              ≈ 9× cheaper
            </Label>
            <Label x={244} y={230} size={26} color={SOFT} font={mono} opacity={g(scene.nine)}>
              100 ÷ 11.15
            </Label>
            <Label x={244} y={266} size={24} color={DIM} font={mono} opacity={g(scene.work)}>
              1.25 + 99 × 0.1 = 11.15
            </Label>
          </g>
          {/* a prefix nobody reads */}
          <Label x={Math.min(endR.x, PX1) + 14} y={Math.max(endR.y, PY1 - 20) + 8} size={26} color={MISS} weight={800} opacity={g(scene.redLbl) * clamp01((nRed - 90) / 8)}>
            125
          </Label>
          <Label x={540} y={392} size={26} color={MISS} weight={800} opacity={g(scene.redLbl)}>
            prefix changes: 1.25 every time
          </Label>
          <Label x={540} y={424} size={22} color={SOFT} font={mono} opacity={g(scene.redSum)}>
            1.25 × 100 = 125 vs 100
          </Label>
        </g>
      )}

      {/* line 8 */}
      <Label x={640} y={190} size={52} weight={800} anchor="middle" color={INK} opacity={g(scene.mark)}>
        mark what repeats
      </Label>
      {tape}
      {flagAt.map((j, i) => (
        <Flag key={j} x={TX + j * TP + CW / 2} y={T8Y - 2} h={58} opacity={flagsP[i]} scale={flagsP[i]} wave={life * 3 + i} />
      ))}
      {bandLbl.map((b, i) => (
        <g key={b.t} opacity={flagsP[i]}>
          <Bracket x0={TX + b.a * TP} x1={TX + b.b * TP + CW} y={T8Y + CH + 14} color={b.c} draw={flagsP[i]} />
          <Label x={(TX + b.a * TP + TX + b.b * TP + CW) / 2} y={T8Y + CH + 52} size={28} anchor="middle" color={b.c} weight={700}>
            {b.t}
          </Label>
        </g>
      ))}
    </g>
  );
}

export const vizScene = () => scene;

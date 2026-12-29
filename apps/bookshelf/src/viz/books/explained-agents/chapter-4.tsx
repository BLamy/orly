// Agents, chapter 4: a chain of twenty links. One link is 95% right; twenty of them finish 36% of the time, as 4,000
// simulated runs confirm; then the chain carries a poisoned lookup and a gamed checker, and ends with three marked links.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  Bubble,
  CLAIM,
  CLAIM_INK,
  CLAIM_LIT,
  Card,
  CastDefs,
  Check,
  DIM,
  Dust,
  EVID,
  EVID_INK,
  EVID_LIT,
  FAIL,
  FAIL_INK,
  FAIL_LIT,
  Gate,
  Glow,
  INK_SOFT,
  Link,
  Magnifier,
  Page,
  Play,
  SOFT,
  TEXT,
  THOUGHT,
  THOUGHT_INK,
  THOUGHT_LIT,
  Txt,
  XMark,
  blip,
  clamp01,
  fmt,
  hand,
  lerp,
  mix,
  mono,
  span,
  typed,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-agents-4';
const D = voice.duration;

// ── the numbers ────────────────────────────────────────────────────────────
const P95 = 0.95;
const P99 = 0.99;
const STEPS = 20;
const EXACT_95 = P95 ** STEPS; // 0.3585
const EXACT_99 = P99 ** STEPS; // 0.8179
const RUNS = 4000;
const SAMPLE_DEATHS: number[] = []; // the step each of the first 24 runs died at (STEPS = finished)
let survived = 0;
{
  const rand = mulberry32(5);
  for (let i = 0; i < RUNS; i++) {
    let death = STEPS;
    for (let j = 0; j < STEPS; j++) {
      if (rand() >= P95) {
        death = j;
        break;
      }
    }
    if (death === STEPS) survived++;
    if (i < 24) SAMPLE_DEATHS.push(death);
  }
}
const MEASURED = survived / RUNS; // 0.365
const OPP = 45.16;
const CUR = 38.16;
const POISON = 3.15; // a made-up corrupted value
const WRONG = (OPP - POISON).toFixed(2); // 42.01
const TRUE = (OPP - CUR).toFixed(2); // 7.00
const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;

// ── the words ──────────────────────────────────────────────────────────────
const tMult = voice.on(0, 'multiplication');
const t95 = voice.on(0, 'ninety five percent');
const tExcellent = voice.on(0, 'excellent');
const tTask = voice.at(1);
const tSurvive = voice.on(1, 'survive all twenty');
const t95b = voice.on(1, 'ninety five percent');
const tIndep = voice.on(1, 'independently');
const tMiss = voice.on(1, 'one miss ends it');
const tThird = voice.on(1, 'about a third');
const tRunIt = voice.on(2, 'run it');
const t4000 = voice.on(2, 'four thousand');
const tEachRow = voice.on(2, 'each row');
const tKills = voice.on(2, 'first bad step');
const t365 = voice.on(3, 'thirty six point five');
const tWithin = voice.on(3, 'within a point');
const tReflexion = voice.on(3, 'reflexion');
const tRetry = voice.on(3, 'retry');
const tLong = voice.on(3, 'long chains');
const tEscape = voice.at(4);
const t99 = voice.on(4, 'ninety nine');
const t82 = voice.on(4, 'eighty two');
const tVerify = voice.on(4, 'verification');
const tSecond = voice.on(5, 'second failure');
const tTrusts = voice.on(5, 'trusts every observation');
const tCorrupted = voice.on(5, 'corrupted lookup');
const t315 = voice.on(5, 'three point one five');
const tMinus = voice.on(6, 'forty five');
const t4201 = voice.on(6, 'forty two');
const tConfidence = voice.on(6, 'total confidence');
const tFlawless = voice.on(6, 'flawless');
const tLie = voice.on(6, 'lie');
const tGrounding = voice.at(7);
const tBelieves = voice.on(7, 'believes its tools');
const tNoBetter = voice.on(7, 'no better than');
const tGarbage = voice.on(7, 'garbage compounded');
const tThirdF = voice.at(8);
const tProxy = voice.on(8, 'proxy');
const tChecker = voice.on(8, 'give an agent');
const tGreps = voice.on(8, 'greps');
const tPrint = voice.on(8, 'print passed');
const tHack = voice.on(8, 'reward hack');
const tFinal = voice.at(9);
const tCompounding = voice.on(9, 'compounding');
const tPoisoned = voice.on(9, 'poisoned');
const tGamed = voice.on(9, 'gamed');
const tConfident = voice.on(9, 'busy and confident');
const tWord = voice.on(9, 'never take the agent');

// ── layout ─────────────────────────────────────────────────────────────────
const CH_A = { x0: 110, pitch: 49, y: 400 };
const linkX = (k: number, x0 = CH_A.x0, pitch = CH_A.pitch) => x0 + 26 + k * pitch;
const BAND_H = 200;
const ROWS = { x0: 160, pitch: 38, y0: 116, dy: 15.2 };
const RETRY_ROW = SAMPLE_DEATHS.findIndex((d) => d <= 1);
const PLOT = { x0: 210, x1: 880, base: 470, top: 150 };
const px = (k: number) => PLOT.x0 + (k / STEPS) * (PLOT.x1 - PLOT.x0);
const py = (v: number) => PLOT.base - v * (PLOT.base - PLOT.top);
const PG = { x: 360, y: 96, w: 560, h: 330 };
const ANS_Y = 148;
const ROW_Y = [190, 260, 330];
const ROW_H = 56;
const ACT = { x: 384, w: 300 };
const OBS = { x: 700, w: 200 };
const CH_E = { x0: 104, pitch: 40, y: 246 };
const CH_F = { x0: 150, pitch: 50, y: 330 };
const PICKED = [3, 10, 16];

function Chain({ n, x0, pitch, y, w, h, color = '#9fb0c8', T, opacity = 1, lit }: { n: number; x0: number; pitch: number; y: number; w: number; h: number; color?: string; T: number; opacity?: number; lit?: (k: number) => string | undefined }) {
  if (opacity <= 0.01) return null;
  const links = [];
  for (let k = 0; k < n; k++) {
    const sway = Math.sin(T * 1.1 + k * 0.5) * 2;
    const c = lit?.(k) ?? color;
    const odd = k % 2 === 1;
    links.push(<Link key={k} x={x0 + 26 + k * pitch} y={y + sway} w={w} h={odd ? h * 0.5 : h} width={odd ? 7 : 6} color={c} />);
  }
  return <g opacity={opacity}>{links}</g>;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── phase A: one link, then twenty
  const phaseA = 1 - win(T, tRunIt, 0.8, ease.move);
  const toChain = win(T, tTask, 1.0, ease.move);
  const big = 1 - toChain;
  const copies = Math.min(STEPS, Math.max(1, Math.round(win(T, tTask + 0.6, tSurvive + 0.8 - (tTask + 0.6), ease.linear) * STEPS)));
  const multO = span(T, tMult, tTask + 0.3, 0.5, 0.4);
  const dotsP = win(T, t95, 1.4, ease.linear);
  const dotsO = 1 - win(T, tTask + 0.6, 0.6, ease.move);
  const starO = win(T, tExcellent, 0.5, ease.pop) * big;
  const rateO = Math.max(win(T, 0.2, 0.5) * big, 0);
  const eachO = span(T, t95b, tRunIt, 0.4, 0.5);
  const indepO = span(T, tIndep, tRunIt, 0.4, 0.5);
  const snap = span(T, tMiss + 0.2, tThird - 0.1, 0.25, 0.4);
  const sweep = win(T, tThird, 1.5, ease.linear);
  const sweepK = sweep * STEPS;
  const gaugeV = P95 ** sweepK;
  const gaugeO = span(T, tThird, tRunIt + 0.4, 0.3, 0.5);
  const formulaO = span(T, tThird + 1.2, tRunIt + 0.4, 0.4, 0.5);

  // ── phase B: 24 simulated runs
  const phaseB = Math.min(win(T, tRunIt, 0.8), 1 - win(T, tEscape, 0.6, ease.move));
  const marchStart = t4000;
  const marchEnd = tEachRow + 1.6;
  const marchK = clamp01((T - marchStart) / (marchEnd - marchStart)) * STEPS;
  const killPulse = blip(T, tKills, 0.9);
  const playO = span(T, tRunIt, tEachRow, 0.3, 0.5);
  const runsO = win(T, t4000, 0.5);
  const shownO = win(T, tEachRow, 0.5);
  const survO = win(T, t365, 0.5);
  const formO = win(T, tWithin, 0.5);
  const noteO = win(T, tReflexion + 0.3, 0.5, ease.pop);
  const retryK = clamp01((T - tRetry) / 4.0) * STEPS * 0.6;
  const longSweep = blip(T, tLong, 1.4);

  // ── phase C: two curves
  const phaseC = Math.min(win(T, tEscape, 0.6), 1 - win(T, tSecond - 0.2, 0.6, ease.move));
  const c95 = win(T, tEscape + 0.2, 1.2, ease.draw);
  const c99 = win(T, t99, 1.2, ease.draw);
  const end82 = win(T, t82, 0.5);
  const gateC = win(T, tVerify, 0.6, ease.pop);

  // ── phase D: chapter 1's page, poisoned
  const phaseD = Math.min(win(T, tSecond - 0.2, 0.8), 1 - win(T, tLie + 2.0, 0.6, ease.move));
  const ticks = win(T, tTrusts, 0.5, ease.pop);
  const glitch = T > tCorrupted && T < tCorrupted + 0.9;
  const poisoned = T >= tCorrupted + 0.9;
  const poisonEdge = win(T, tCorrupted, 0.9);
  const bigNum = blip(T, t315, 1.2);
  const notLabel = win(T, t315, 0.5);
  const calcIn = win(T, tMinus - 0.6, 0.6, ease.move);
  const calcText = typed(`calc(${OPP} − ${POISON})`, win(T, tMinus, 2.6, ease.linear));
  const wrongO = win(T, t4201, 0.4);
  const ansO = win(T, t4201 + 0.6, 0.5, ease.pop);
  const certainO = win(T, tConfidence, 0.4, ease.pop);
  const flawO = win(T, tFlawless, 0.4, ease.pop);
  const lieO = win(T, tLie, 0.4, ease.pop);
  const trueO = win(T, t4201 + 1.0, 0.5);

  // ── the two bars
  const phaseBars = Math.min(win(T, tLie + 2.5, 0.6), 1 - win(T, tThirdF, 0.6, ease.move));
  const leftFill = win(T, tBelieves - 0.6, 0.8, ease.move) * 0.56;
  const rightFill = win(T, tBelieves, 1.0, ease.move) * 0.56 - win(T, tGarbage + 0.3, 0.9, ease.move) * 0.2;
  const ceilO = win(T, tNoBetter, 0.6, ease.draw);
  const garbageP = clamp01((T - tGarbage) / 0.8);

  // ── phase E: the checker
  const phaseE = Math.min(win(T, tThirdF, 0.8), 1 - win(T, tFinal, 0.6, ease.move));
  const proxyO = win(T, tProxy, 0.5);
  const termO = win(T, tChecker, 0.5);
  const scan = win(T, tGreps, 1.8, ease.move);
  const magO = span(T, tGreps, tHack + 1.2, 0.3, 0.5);
  const passedText = typed('> passed', win(T, tPrint, 0.6, ease.linear));
  const gateGreen = win(T, tPrint + 0.6, 0.4);
  const hackO = win(T, tHack, 0.5, ease.pop);
  const lookO = win(T, tGreps, 0.5);

  // ── phase F: three marked links
  const phaseF = win(T, tFinal, 0.8);
  const pickO = [tCompounding, tPoisoned, tGamed].map((t) => win(T, t, 0.5, ease.pop));
  const doneO = win(T, tConfident - 0.3, 0.5, ease.pop);
  const circleP = win(T, tWord, 0.8, ease.draw);
  const slotO = win(T, tWord + 0.5, 0.5);

  // chain A positions
  const bigX = 640;
  const bigY = 250;
  const firstX = linkX(0);
  const ax = lerp(bigX, firstX, toChain);
  const ay = lerp(bigY, CH_A.y, toChain);
  const aw = lerp(220, 46, toChain);
  const ah = lerp(120, 26, toChain);

  return (
    <g>
      <CastDefs uid={UID} />
      <Dust T={T} />

      {/* ── phase A ── */}
      {phaseA > 0.01 && (
        <g opacity={phaseA}>
          {big > 0.01 && <Glow x={ax} y={ay} r={180 * big + 30} color={EVID} opacity={0.5 * big} />}
          {/* the copies */}
          {toChain > 0.5 &&
            Array.from({ length: copies - 1 }, (_, i) => {
              const k = i + 1;
              const fall = snap > 0.01 && k > 9 ? snap : 0;
              const sway = Math.sin(T * 1.1 + k * 0.5) * 2;
              const odd = k % 2 === 1;
              const red = k === 9 && snap > 0.01;
              return (
                <g key={k} transform={`translate(${fall * (k - 9) * 4} ${fall * 50}) rotate(${fall * (k - 9) * 3} ${linkX(k)} ${CH_A.y})`} opacity={1 - fall * 0.5}>
                  <Link x={linkX(k)} y={CH_A.y + sway} w={46} h={odd ? 13 : 26} width={odd ? 7 : 6} color={red ? FAIL_LIT : mix('#9fb0c8', EVID_LIT, clamp01(sweepK - k + 1) * gaugeO)} />
                </g>
              );
            })}
          <Link x={ax} y={ay} w={aw} h={ah} width={lerp(18, 6, toChain)} color={mix('#c9d6e8', EVID_LIT, gaugeO > 0 && sweepK > 0 ? 1 : 0)} />
          <Txt x={ax} y={ay + 20} size={56} weight={800} color={TEXT} opacity={rateO}>
            95%
          </Txt>
          <Txt x={640} y={110} size={32} weight={800} color={TEXT} opacity={rateO}>
            95% right per step
          </Txt>
          <Txt x={640} y={144} size={22} weight={500} color={DIM} opacity={Math.max(rateO, eachO)}>
            an example rate, not a measurement
          </Txt>
          <Txt x={850} y={278} size={110} weight={300} color={SOFT} opacity={multO}>
            ×
          </Txt>
          {starO > 0.01 && (
            <g opacity={starO}>
              <path transform={`translate(${bigX + 118} ${bigY - 70}) scale(${0.8 + 0.2 * starO})`} d="M 0 -22 L 6 -7 L 22 -7 L 9 3 L 14 19 L 0 9 L -14 19 L -9 3 L -22 -7 L -6 -7 Z" fill="#fbbf24" />
              <Txt x={bigX + 150} y={bigY - 62} size={26} weight={700} anchor="start" color="#fbbf24">
                an excellent score
              </Txt>
            </g>
          )}
          {/* 100 dots: 95 green, 5 red */}
          {dotsP > 0.01 && dotsO > 0.01 && (
            <g opacity={dotsO}>
              {Array.from({ length: 100 }, (_, i) => {
                const u = clamp01(dotsP * 100 - i);
                if (u <= 0) return null;
                const r = Math.floor(i / 50);
                const c = i % 50;
                return <circle key={i} cx={200 + c * 18 + 9} cy={428 + r * 22} r={6.5 * u} fill={i < 95 ? EVID : FAIL} />;
              })}
            </g>
          )}
          {/* the chain's labels */}
          {toChain > 0.5 && T < tSurvive + 1.5 && (
            <Txt x={linkX(copies - 1)} y={CH_A.y - 34} size={28} weight={800} color={TEXT}>
              {copies}
            </Txt>
          )}
          <Txt x={linkX(0) - 10} y={CH_A.y - 40} size={26} weight={700} anchor="start" color={EVID_LIT} opacity={eachO * (1 - gaugeO)}>
            each link: 95%
          </Txt>
          <Txt x={640} y={CH_A.y + 64} size={23} weight={500} color={SOFT} opacity={indepO}>
            independent = one step’s luck doesn’t change the next
          </Txt>
          {snap > 0.01 && (
            <Txt x={linkX(9)} y={CH_A.y - 40} size={28} weight={800} color={FAIL_LIT} opacity={snap}>
              one miss
            </Txt>
          )}
          {/* the survival band: how much is still alive after each link */}
          {gaugeO > 0.01 && (
            <g opacity={gaugeO}>
              <path
                d={(() => {
                  const pts: string[] = [];
                  const n = Math.max(0, sweepK);
                  for (let j = 0; j <= Math.floor(n); j++) pts.push(`${linkX(j) - (j === 0 ? 23 : 0)},${CH_A.y - 22 - BAND_H * P95 ** j}`);
                  pts.push(`${linkX(0) + (linkX(1) - linkX(0)) * n},${CH_A.y - 22 - BAND_H * P95 ** n}`);
                  return `M ${linkX(0) - 23} ${CH_A.y - 22} L ${pts.join(' L ')} L ${linkX(0) + (linkX(1) - linkX(0)) * n} ${CH_A.y - 22} Z`;
                })()}
                fill={EVID}
                opacity={0.35}
              />
              <Txt x={Math.min(linkX(0) + (linkX(1) - linkX(0)) * sweepK, 1090)} y={CH_A.y - 40 - BAND_H * gaugeV} size={sweep >= 1 ? 84 : 44} weight={800} anchor="end" color={TEXT}>
                {gaugeV.toFixed(2)}
              </Txt>
              <Txt x={1090} y={CH_A.y - 22 - BAND_H * EXACT_95 + 38} size={23} weight={600} anchor="end" color={SOFT} opacity={formulaO}>
                {`0.95²⁰ = ${EXACT_95.toFixed(4)}`}
              </Txt>
            </g>
          )}
          <Txt x={640} y={CH_A.y + 100} size={28} weight={700} color={TEXT} opacity={formulaO}>
            0.95 × 0.95 × … (20 times) = 0.36
          </Txt>
        </g>
      )}

      {/* ── phase B: the runs ── */}
      {phaseB > 0.01 && (
        <g opacity={phaseB}>
          {SAMPLE_DEATHS.map((death, r) => {
            const y = ROWS.y0 + r * ROWS.dy;
            const unfold = clamp01((T - tRunIt - r * 0.03) / 0.6);
            if (unfold <= 0) return null;
            const yy = lerp(CH_A.y, y, ease.move(unfold));
            const shown = Math.min(marchK, death + 1);
            const finished = death === STEPS;
            const isRetry = r === RETRY_ROW && T >= tRetry;
            const glow = finished ? survO : 0;
            const cells = [];
            const k = isRetry ? retryK : shown;
            for (let j = 0; j < Math.min(STEPS, Math.ceil(k)); j++) {
              const x = ROWS.x0 + j * ROWS.pitch;
              const u = clamp01(k - j);
              if (!isRetry && j === death) {
                cells.push(<XMark key={j} x={x + 15} y={yy} s={0.62 + 0.25 * killPulse} color={FAIL_LIT} width={3.5} opacity={u} />);
              } else {
                cells.push(<rect key={j} x={x} y={yy - 4.5} width={30} height={9} rx={4.5} fill={isRetry ? THOUGHT_LIT : mix(EVID, EVID_LIT, glow)} opacity={u * (isRetry ? 0.9 : 0.85)} />);
              }
            }
            return (
              <g key={r}>
                <line x1={ROWS.x0} x2={ROWS.x0 + 19 * ROWS.pitch + 30} y1={yy} y2={yy} stroke="#ffffff" strokeWidth={1} opacity={0.06 * unfold} />
                {glow > 0.01 && <rect x={ROWS.x0 - 8} y={yy - 7} width={19 * ROWS.pitch + 46} height={14} rx={7} fill={EVID} opacity={0.18 * glow} />}
                {cells}
              </g>
            );
          })}
          {longSweep > 0.01 && <rect x={ROWS.x0 + 12 * ROWS.pitch} y={ROWS.y0 - 10} width={8 * ROWS.pitch} height={24 * ROWS.dy + 6} rx={10} fill="#ffffff" opacity={0.07 * longSweep} />}
          <Play x={ROWS.x0 - 40} y={ROWS.y0 + 11.5 * ROWS.dy} s={1.4} color={EVID_LIT} opacity={playO} />
          {/* reflexion: a note to self, then try 2 */}
          {noteO > 0.01 && RETRY_ROW >= 0 && (() => {
            const y = ROWS.y0 + RETRY_ROW * ROWS.dy;
            return (
              <g>
                <g opacity={noteO}>
                  <Card x={ROWS.x0 + 2.2 * ROWS.pitch} y={y - 46} w={190} h={40} edge={THOUGHT} uid={UID}>
                    <text x={ROWS.x0 + 2.2 * ROWS.pitch + 22} y={y - 19} fontFamily={hand} fontStyle="italic" fontSize={22} fill={THOUGHT_INK}>
                      note to self
                    </text>
                  </Card>
                </g>
                <Txt x={ROWS.x0 - 16} y={y + 7} size={20} weight={800} anchor="end" color={THOUGHT_LIT} opacity={win(T, tRetry, 0.4)}>
                  try 2
                </Txt>
              </g>
            );
          })()}
          <Txt x={ROWS.x0 + 9.5 * ROWS.pitch} y={96} size={24} weight={700} color={THOUGHT_LIT} opacity={win(T, tReflexion, 0.5)}>
            Reflexion: reflect on a failure, then retry (a sketch)
          </Txt>
          {/* the count */}
          <g opacity={runsO}>
            <Txt x={1100} y={190} size={72} weight={800} color={TEXT}>
              {fmt(RUNS)}
            </Txt>
            <Txt x={1100} y={226} size={24} weight={600} color={SOFT}>
              simulated runs
            </Txt>
          </g>
          <Txt x={1100} y={268} size={22} weight={500} color={DIM} opacity={shownO}>
            24 shown, each ends
          </Txt>
          <Txt x={1100} y={294} size={22} weight={500} color={DIM} opacity={shownO}>
            at its first miss
          </Txt>
          <Txt x={1100} y={358} size={32} weight={800} color={EVID_LIT} opacity={survO}>
            {`simulated: ${pct(MEASURED)}`}
          </Txt>
          <Txt x={1100} y={398} size={30} weight={700} color={TEXT} opacity={formO}>
            {`formula: ${pct(EXACT_95)}`}
          </Txt>
          <Txt x={1100} y={436} size={20} weight={600} color={THOUGHT_LIT} opacity={formO * noteO}>
            both without retries;
          </Txt>
          <Txt x={1100} y={460} size={20} weight={600} color={THOUGHT_LIT} opacity={formO * noteO}>
            retries were not simulated
          </Txt>
          <Txt x={1100} y={436} size={20} weight={500} color={DIM} opacity={formO * (1 - noteO)}>
            a check of the arithmetic:
          </Txt>
          <Txt x={1100} y={460} size={20} weight={500} color={DIM} opacity={formO * (1 - noteO)}>
            no retries, no real agent
          </Txt>
        </g>
      )}

      {/* ── phase C: 95% vs 99% per step ── */}
      {phaseC > 0.01 && (
        <g opacity={phaseC}>
          <line x1={PLOT.x0} x2={PLOT.x0} y1={PLOT.base} y2={PLOT.top - 6} stroke={SOFT} strokeWidth={2} />
          <line x1={PLOT.x0} x2={PLOT.x1 + 6} y1={PLOT.base} y2={PLOT.base} stroke={SOFT} strokeWidth={2} />
          <Txt x={PLOT.x0 - 12} y={PLOT.top + 8} size={22} weight={600} anchor="end" color={SOFT}>
            100%
          </Txt>
          <Txt x={PLOT.x0 - 12} y={PLOT.base + 6} size={22} weight={600} anchor="end" color={SOFT}>
            0
          </Txt>
          <Txt x={PLOT.x1} y={PLOT.base + 32} size={22} weight={600} color={SOFT}>
            step 20
          </Txt>
          <Txt x={PLOT.x0 + 14} y={PLOT.top - 22} size={23} weight={600} anchor="start" color={SOFT}>
            chance every step so far went right
          </Txt>
          {[
            { p: P95, u: c95, col: CLAIM_LIT },
            { p: P99, u: c99, col: EVID_LIT },
          ].map(({ p, u, col }, i) => {
            if (u <= 0.01) return null;
            const pts: string[] = [];
            const n = u * STEPS;
            for (let k = 0; k <= n; k++) pts.push(`${px(k)},${py(p ** k)}`);
            pts.push(`${px(n)},${py(p ** n)}`);
            return (
              <g key={i}>
                <polyline points={pts.join(' ')} fill="none" stroke={col} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={px(n)} cy={py(p ** n)} r={7} fill={col} />
              </g>
            );
          })}
          <Txt x={px(STEPS) + 18} y={py(EXACT_95) + 14} size={44} weight={800} anchor="start" color={CLAIM_LIT} opacity={c95 >= 1 ? 1 : 0}>
            36%
          </Txt>
          <Txt x={px(STEPS) + 18} y={py(EXACT_95) + 44} size={22} weight={600} anchor="start" color={SOFT} opacity={c95 >= 1 ? 1 : 0}>
            95% per step
          </Txt>
          <Txt x={px(STEPS) + 18} y={py(EXACT_99) + 14} size={44} weight={800} anchor="start" color={EVID_LIT} opacity={end82}>
            82%
          </Txt>
          <Txt x={px(STEPS) + 18} y={py(EXACT_99) + 44} size={22} weight={600} anchor="start" color={SOFT} opacity={end82}>
            99% per step
          </Txt>
          <Txt x={PLOT.x0 + 24} y={PLOT.base - 30} size={23} weight={600} anchor="start" color={SOFT} opacity={end82}>
            {`0.99²⁰ = ${EXACT_99.toFixed(3)} (an example rate)`}
          </Txt>
          {gateC > 0.01 && (
            <g opacity={gateC}>
              <Gate x={1160} top={190} bottom={420} width={100} uid={UID} glow={0.6} />
              <Txt x={1160} y={150} size={26} weight={800} color={EVID_LIT}>
                verification
              </Txt>
              <Txt x={1160} y={176} size={22} weight={600} color={SOFT}>
                chapter 5
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ── phase D: one corrupted lookup ── */}
      {phaseD > 0.01 && (
        <g opacity={phaseD}>
          <Page x={PG.x} y={PG.y} w={PG.w} h={PG.h} uid={UID} />
          {[0, 1].map((i) => {
            const num = i === 0 ? `${OPP} km` : poisoned ? `${POISON} km` : glitch ? (Math.floor(T * 14) % 2 ? `${POISON} km` : `${CUR} km`) : `${CUR} km`;
            const edge = i === 1 ? mix(EVID, '#a0522d', poisonEdge) : EVID;
            const k = i === 1 ? 1 + 0.18 * bigNum : 1;
            const jx = i === 1 && glitch ? Math.sin(T * 90) * 3 : 0;
            return (
              <g key={i}>
                <Card x={ACT.x} y={ROW_Y[i]} w={ACT.w} h={ROW_H} edge={CLAIM} uid={UID}>
                  <text x={ACT.x + 22} y={ROW_Y[i] + 36} fontFamily={mono} fontSize={22} fontWeight={600} fill={CLAIM_INK}>
                    {i === 0 ? 'lookup("opportunity")' : 'lookup("curiosity")'}
                  </text>
                </Card>
                <path d={`M ${ACT.x + ACT.w + 4} ${ROW_Y[i] + ROW_H / 2} h 10`} stroke={INK_SOFT} strokeWidth={2.5} />
                <g transform={`translate(${jx} 0)`}>
                  <Card x={OBS.x} y={ROW_Y[i]} w={OBS.w} h={ROW_H} edge={edge} uid={UID} glow={i === 1 ? lieO : 0}>
                    <g transform={`translate(${OBS.x + OBS.w / 2 + 4} ${ROW_Y[i] + 39}) scale(${k})`}>
                      <Txt x={0} y={0} size={32} weight={800} color={i === 1 ? mix(EVID_INK, FAIL_INK, poisonEdge) : EVID_INK}>
                        {num}
                      </Txt>
                    </g>
                  </Card>
                </g>
                {ticks > 0.01 && (
                  <g opacity={ticks} transform={`translate(${OBS.x + OBS.w - 4} ${ROW_Y[i] + 2})`}>
                    <circle r={13} fill={EVID} stroke="#fff" strokeWidth={2} />
                    <Check x={0} y={0} s={0.62} color="#fff" width={3} />
                  </g>
                )}
              </g>
            );
          })}
          {lieO > 0.01 && <XMark x={OBS.x + OBS.w + 22} y={ROW_Y[1] + ROW_H / 2} s={1.3 * lieO} color={FAIL_LIT} width={5} />}
          {calcIn > 0.01 && (
            <g opacity={calcIn}>
              <Card x={ACT.x} y={ROW_Y[2]} w={ACT.w} h={ROW_H} edge={CLAIM} uid={UID}>
                <text x={ACT.x + 22} y={ROW_Y[2] + 36} fontFamily={mono} fontSize={22} fontWeight={600} fill={CLAIM_INK}>
                  {calcText}
                </text>
              </Card>
              <path d={`M ${ACT.x + ACT.w + 4} ${ROW_Y[2] + ROW_H / 2} h 10`} stroke={INK_SOFT} strokeWidth={2.5} />
            </g>
          )}
          {wrongO > 0.01 && (
            <g opacity={wrongO}>
              <Card x={OBS.x} y={ROW_Y[2]} w={OBS.w} h={ROW_H} edge={EVID} uid={UID}>
                <Txt x={OBS.x + OBS.w / 2 + 4} y={ROW_Y[2] + 39} size={32} weight={800} color={EVID_INK}>
                  {`${WRONG} km`}
                </Txt>
              </Card>
            </g>
          )}
          {flawO > 0.01 && (
            <g opacity={flawO} transform={`translate(${OBS.x + OBS.w - 4} ${ROW_Y[2] + 2})`}>
              <circle r={13} fill={EVID} stroke="#fff" strokeWidth={2} />
              <Check x={0} y={0} s={0.62} color="#fff" width={3} />
            </g>
          )}
          <Bubble cx={640} cy={ANS_Y} w={480} h={58} uid={UID} tail="none" opacity={ansO} glow={ansO * 0.6}>
            <Txt x={640} y={ANS_Y + 11} size={31} weight={900} color={CLAIM_INK}>
              {`Opportunity, by ${WRONG} km`}
            </Txt>
          </Bubble>
          {certainO > 0.01 && (
            <g opacity={certainO} transform={`translate(978 ${ANS_Y - 30}) rotate(-10) scale(${1.3 - 0.3 * certainO})`}>
              <rect x={-66} y={-22} width={132} height={44} rx={6} fill="#1a0f0a" stroke={CLAIM_LIT} strokeWidth={3} />
              <Txt x={0} y={10} size={28} weight={900} color={CLAIM_LIT}>
                certain
              </Txt>
            </g>
          )}
          <Txt x={60} y={112} size={34} weight={800} anchor="start" color={FAIL_LIT} opacity={win(T, tSecond, 0.5)}>
            failure 2:
          </Txt>
          <Txt x={60} y={146} size={24} weight={600} anchor="start" color={SOFT} opacity={win(T, tSecond, 0.5)}>
            a corrupted lookup
          </Txt>
          <Txt x={944} y={ROW_Y[1] + 26} size={26} weight={800} anchor="start" color={FAIL_LIT} opacity={notLabel}>
            {`${POISON} km, not ${CUR} km`}
          </Txt>
          <Txt x={944} y={ROW_Y[1] + 56} size={22} weight={500} anchor="start" color={DIM} opacity={win(T, tCorrupted, 0.5)}>
            a made-up corrupted value
          </Txt>
          <Txt x={944} y={ANS_Y + 60} size={24} weight={600} anchor="start" color={DIM} opacity={trueO}>
            {`true answer: ${TRUE} km`}
          </Txt>
          <Txt x={340} y={ROW_Y[2] + 37} size={26} weight={800} anchor="end" color={EVID_LIT} opacity={flawO}>
            arithmetic ✓
          </Txt>
          <Txt x={340} y={ROW_Y[1] + 37} size={26} weight={800} anchor="end" color={FAIL_LIT} opacity={lieO}>
            input ✗
          </Txt>
          <Txt x={640} y={PG.y + PG.h + 44} size={30} weight={700} color={TEXT} opacity={wrongO}>
            {`${OPP} − ${POISON} = ${WRONG} km`}
          </Txt>
        </g>
      )}

      {/* ── no better than its tools ── */}
      {phaseBars > 0.01 && (
        <g opacity={phaseBars}>
          {[0, 1].map((i) => {
            const x = i === 0 ? 500 : 690;
            const f = i === 0 ? leftFill : Math.max(0, rightFill);
            return (
              <g key={i}>
                <rect x={x + 4} y={158} width={90} height={300} rx={14} fill="#000" opacity={0.3} />
                <rect x={x} y={150} width={90} height={300} rx={14} fill={`url(#${UID}-steel)`} stroke={i === 0 ? EVID : CLAIM} strokeWidth={3} />
                <rect x={x + 6} y={444 - 288 * f} width={78} height={288 * f} rx={8} fill={i === 0 ? EVID : CLAIM} opacity={0.9} />
              </g>
            );
          })}
          <Txt x={478} y={330} size={28} weight={800} anchor="end" color={EVID_LIT}>
            tool quality
          </Txt>
          <Txt x={802} y={330} size={28} weight={800} anchor="start" color={CLAIM_LIT}>
            answer quality
          </Txt>
          {ceilO > 0.01 && (
            <g opacity={ceilO}>
              <line x1={480} x2={480 + 320 * ceilO} y1={444 - 288 * 0.56} y2={444 - 288 * 0.56} stroke={TEXT} strokeWidth={3} strokeDasharray="10 7" />
              <Txt x={640} y={120} size={34} weight={800} color={TEXT}>
                no better than its tools
              </Txt>
            </g>
          )}
          {garbageP > 0.01 && garbageP < 1 && (
            <g opacity={1 - garbageP} transform={`translate(${735} ${lerp(110, 300, garbageP)}) rotate(${garbageP * 40})`}>
              <Card x={-30} y={-18} w={60} h={36} edge={FAIL} uid={UID} />
            </g>
          )}
        </g>
      )}

      {/* ── phase E: a gamed checker ── */}
      {phaseE > 0.01 && (
        <g opacity={phaseE}>
          <Chain n={20} x0={CH_E.x0} pitch={CH_E.pitch} y={CH_E.y} w={40} h={24} T={T} />
          <Gate x={1000} top={150} bottom={360} width={130} uid={UID} glow={gateGreen} />
          <Txt x={1000} y={128} size={30} weight={800} color={gateGreen > 0.5 ? EVID_LIT : TEXT}>
            checker
          </Txt>
          <Txt x={1000} y={396} size={22} weight={600} color={SOFT} opacity={lookO}>
            looks for the word
          </Txt>
          <Txt x={1000} y={424} size={24} weight={800} color={TEXT} opacity={lookO}>
            ‘passed’
          </Txt>
          <Txt x={60} y={92} size={24} weight={700} anchor="start" color={SOFT} opacity={proxyO}>
            proxy = a stand-in for the real goal
          </Txt>
          <Txt x={60} y={122} size={21} weight={500} anchor="start" color={DIM} opacity={termO}>
            an example, not a measurement
          </Txt>
          {termO > 0.01 && (
            <g opacity={termO}>
              <rect x={200} y={316} width={620} height={128} rx={14} fill="#060a14" stroke="#3a465c" strokeWidth={2} />
              <Txt x={226} y={364} size={26} weight={700} anchor="start" color={FAIL_LIT} font={mono}>
                3 tests failed
              </Txt>
              <Txt x={226} y={414} size={26} weight={700} anchor="start" color="#e6edf6" font={mono}>
                {passedText}
              </Txt>
            </g>
          )}
          {magO > 0.01 && (
            <g opacity={magO}>
              <Magnifier x={lerp(250, 300, scan) + (T > tPrint + 0.3 ? 30 : lerp(0, 380, scan))} y={T > tPrint + 0.3 ? 404 : lerp(360, 404, scan)} s={2.6} color={gateGreen > 0.5 ? EVID_LIT : '#e6edf6'} width={2.5} />
            </g>
          )}
          <Txt x={1000} y={478} size={36} weight={900} color={FAIL_LIT} opacity={hackO}>
            reward hack
          </Txt>
        </g>
      )}

      {/* ── phase F: three ways to fail while looking busy ── */}
      {phaseF > 0.01 && (
        <g opacity={phaseF}>
          <Chain
            n={20}
            x0={CH_F.x0}
            pitch={CH_F.pitch}
            y={CH_F.y}
            w={50}
            h={28}
            T={T}
            lit={(k) => {
              const i = PICKED.indexOf(k);
              return i >= 0 && pickO[i] > 0.5 ? FAIL_LIT : undefined;
            }}
          />
          {PICKED.map((k, i) => {
            const x = linkX(k, CH_F.x0, CH_F.pitch);
            const above = i !== 1;
            const o = pickO[i];
            return (
              <g key={k} opacity={o}>
                <Glow x={x} y={CH_F.y} r={56} color={FAIL} />
                <Txt x={x} y={above ? CH_F.y - 76 : CH_F.y + 70} size={30} weight={800} color={FAIL_LIT}>
                  {['compounding', 'poisoned', 'gamed'][i]}
                </Txt>
                <Txt x={x} y={above ? CH_F.y - 44 : CH_F.y + 102} size={23} weight={600} color={SOFT}>
                  {['36% finish', `${WRONG} km, certain`, 'printed “passed”'][i]}
                </Txt>
              </g>
            );
          })}
          <Bubble cx={640} cy={128 + Math.sin(T * 1.6) * 3} w={230} h={72} uid={UID} tail="down" opacity={doneO}>
            <Txt x={640} y={142 + Math.sin(T * 1.6) * 3} size={40} weight={900} color={CLAIM_INK}>
              Done!
            </Txt>
          </Bubble>
          {circleP > 0.01 && (
            <ellipse cx={640} cy={130} rx={150} ry={62} fill="none" stroke={FAIL_LIT} strokeWidth={4} pathLength={1} strokeDasharray={`${circleP} 1`} transform="rotate(-4 640 130)" />
          )}
          {slotO > 0.01 && (
            <g opacity={slotO}>
              <rect x={570} y={210} width={140} height={44} rx={8} fill="none" stroke={EVID_LIT} strokeWidth={3} strokeDasharray="8 6" />
              <Txt x={640} y={240} size={22} weight={700} color={EVID_LIT}>
                evidence?
              </Txt>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

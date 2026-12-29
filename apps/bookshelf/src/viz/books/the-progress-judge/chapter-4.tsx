// The Progress Judge, chapter 4: one run line of numbered attempts, each with a verdict dot at the height of its
// findings. With no limit an orbit runs off the stage and the bill grows; a small cap cuts a healthy task short; the
// judge stops circling at 3 so the wall can sit at 10; three watchers take their seats and a halt card lands at the end.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BLUE,
  BLUE_T,
  BuilderTag,
  CARD,
  CARD_EDGE,
  CriticTag,
  Cross,
  DIM,
  ExampleTag,
  GREEN,
  GREEN_T,
  Glow,
  INK,
  JudgeEye,
  ORANGE_T,
  RED,
  RED_T,
  SOFT,
  TEAL,
  TEAL_T,
  Tick,
  Txt,
  VerdictDot,
  bump,
  clamp01,
  lensPath,
  lerp,
  mix,
  rgba,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'the-progress-judge-4';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const W = {
  question: voice.on(0, 'question'),
  whenStop: voice.on(0, 'when do you stop'),
  wrong1: voice.on(0, 'Get it wrong'),
  spend: voice.on(0, 'failure becomes spend'),
  wrong2: voice.on(0, 'Get it wrong#2'),
  kill: voice.on(0, 'kill work'),
  l1: voice.at(1),
  unbounded: voice.on(1, 'unbounded loop'),
  orbiting: voice.on(1, 'orbiting task'),
  burns: voice.on(1, 'burns one plausible'),
  forever: voice.on(1, 'forever'),
  bill: voice.on(1, 'open ended bill'),
  end1: voice.end(1),
  l2: voice.at(2),
  bareCap: voice.on(2, 'bare cap'),
  without: voice.on(2, 'Without anyone reading'),
  small: voice.on(2, 'small one'),
  executes: voice.on(2, 'executes'),
  spiral: voice.on(2, 'the spiral'),
  eight: voice.on(2, 'eight attempts'),
  short: voice.on(2, 'rounds short'),
  l3: voice.at(3),
  judge3: voice.on(3, 'The progress judge'),
  circling: voice.on(3, 'Circling is caught'),
  three3: voice.on(3, 'attempt three'),
  generous: voice.on(3, 'so the cap itself'),
  ten3: voice.on(3, 'Ten attempts'),
  earning: voice.on(3, 'work that keeps earning'),
  l4: voice.at(4),
  rounds: voice.on(4, 'rounds of three'),
  ruling: voice.on(4, 'a ruling after'),
  a3: voice.on(4, 'three,#2'),
  a6: voice.on(4, 'six'),
  a9: voice.on(4, 'nine'),
  ceiling: voice.on(4, 'hard ceiling at ten'),
  affordable: voice.on(4, 'Each number is affordable'),
  l5: voice.at(5),
  count: voice.on(5, 'count the critics'),
  builder5: voice.on(5, 'The builder makes'),
  claim5: voice.on(5, 'the claim'),
  log: voice.on(5, 'reads the whole Verification log'),
  refuting: voice.on(5, 'The refuting critic'),
  attacks: voice.on(5, 'attacks that claim'),
  l6: voice.at(6),
  watches: voice.on(6, 'watches three runs'),
  together: voice.on(6, 'reads their reports together'),
  returns: voice.on(6, 'returns one of three'),
  rationale: voice.on(6, 'rationale'),
  evidence: voice.on(6, 'cited evidence'),
  focus: voice.on(6, 'next focus'),
  end6: voice.end(6),
  l7: voice.at(7),
  halt: voice.on(7, 'the halt'),
  state: voice.on(7, 'a state'),
  reason: voice.on(7, 'a reason'),
  commit: voice.on(7, 'a commit'),
  human: voice.on(7, 'a human'),
  timeout: voice.on(7, 'Not a timeout'),
  silent: voice.on(7, 'not a silent retry'),
  end7: voice.end(7),
  l8: voice.at(8),
  prove: voice.on(8, 'prove it is stuck'),
  earns: voice.on(8, 'earns the right'),
  fail: voice.on(8, 'the loop itself can fail'),
  eyes: voice.on(8, 'third pair of eyes'),
  watching: voice.on(8, 'watching the trajectory'),
};

// ── the run line ───────────────────────────────────────────────────────────
const LY = 330; // the line
const PER = 40; // one finding, in height
const markX = (i: number) => 110 + i * 80; // i = 1..15
const gapX = (i: number) => markX(i) + 40; // between i and i+1
const dotY = (f: number) => LY - f * PER;
// example findings per attempt
const ORBIT = [4, 5, 4, 4, 5, 4, 5, 4, 4, 5, 4, 5, 4];
const HEALTHY = [4, 4, 3, 3, 2, 2, 1, 0];
const ORBIT_AT = (i: number) => W.burns - 0.6 + i * 0.5;

// the judge: at the top right, later a seat
const EYE_TOP = { x: 1090, y: 132 };
const SEATS = { builder: { x: 300, y: 150 }, critic: { x: 560, y: 150 }, judge: { x: 820, y: 150 } };
const HALT = { x: 982, y: 150, w: 244, h: 262 };
// the sliding three-run lens: windows starting at 1, 4, 7
const WINDOW_START = W.watches - 0.2;
const WINDOW_HOP = 1.6;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

const WINDOW_REST = WINDOW_START + Math.floor((D - 1.2 - WINDOW_START) / WINDOW_HOP - 0.5) * WINDOW_HOP + 0.8;
function windowCentre(T0: number): number {
  const T = Math.min(T0, WINDOW_REST);
  const k = Math.max(0, T - WINDOW_START) / WINDOW_HOP;
  const step = Math.floor(k);
  const u = ease.move(clamp01((k - step) / 0.45));
  const a = step % 3;
  const b = (step + 1) % 3;
  const from = markX(2 + a * 3);
  const to = markX(2 + b * 3);
  // the hop from window 7-9 back to 1-3 travels back along the line
  return lerp(from, to, u);
}

// ── the frame ──────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // line extent: ten marks, then off the edge, then back to ten
  const lineIn = win(T, 0, 0.9, ease.draw);
  const offEdge = span(T, W.unbounded, W.l2, 1.0, 0.8);
  const lineEnd = lerp(markX(10) + 50, 1300, offEdge);
  const markCount = offEdge > 0.01 ? 15 : 10;

  // line 0: the question and the stop marker
  const qOp = span(T, W.whenStop - 0.1, W.orbiting - 0.2, 0.5, 0.6);
  const markerOp = span(T, W.question - 0.2, W.l1 + 0.3, 0.4, 0.6);
  const toLate = win(T, W.wrong1, 1.0, ease.move);
  const toSoon = win(T, W.wrong2, 1.0, ease.move);
  const wander = (markX(5) + 40 + 120 * Math.sin((T - W.question) * 1.1)) ;
  const markerX = lerp(lerp(wander, markX(13), toLate), markX(2) + 40, toSoon);
  const spendOp = span(T, W.spend - 0.3, W.wrong2, 0.5, 0.5);
  const killOp = span(T, W.kill - 0.4, W.l1 + 0.3, 0.5, 0.6);

  // line 1: the orbit runs on, the bill grows
  const orbitOp = span(T, W.orbiting - 0.2, W.l2, 0.4, 0.6);
  const nOrbit = ORBIT.reduce((n, _f, i) => n + (T >= ORBIT_AT(i) ? 1 : 0), 0);
  const billLen = Math.max(0, (T - ORBIT_AT(0)) * 140);
  const billOp = span(T, W.burns - 0.6, W.l2, 0.4, 0.6);

  // line 2: a small cap
  const capX = lerp(gapX(4), gapX(10), win(T, W.generous + 0.4, 1.4, ease.move));
  const capIn = win(T, W.bareCap, 0.45, ease.pop);
  const capTall = lerp(1, 1.12, win(T, W.ceiling, 0.6, ease.pop));
  const capLabel = span(T, W.bareCap + 0.2, W.generous + 0.3, 0.4, 0.4);
  const eyeIn = win(T, W.without - 0.2, 0.6);
  const eyeLit = win(T, W.judge3, 0.8);
  const nobodyLabel = span(T, W.without, W.judge3, 0.4, 0.4);
  const healthyOp = span(T, W.small, W.circling, 0.4, 0.5);
  const healthyDot = (i: number) => (i < 4 ? win(T, W.small + 0.25 * i, 0.3, ease.pop) : win(T, W.spiral + 0.25 * (i - 4), 0.3));
  const neededLabel = span(T, W.eight, W.circling, 0.4, 0.5);
  const shortU = win(T, W.short, 0.6, ease.draw);

  // line 3: circling caught at 3, a generous wall, healthy work through to verified
  const caughtOp = span(T, W.circling, W.generous, 0.4, 0.5);
  const caughtDot = (i: number) => win(T, W.circling + 0.15 + 0.3 * i, 0.3, ease.pop);
  const stopBar = win(T, W.three3, 0.4, ease.pop);
  const tenLabel = span(T, W.ten3, W.ceiling, 0.4, 0.4);
  const runsOn = span(T, W.earning - 0.2, W.l4 + 0.7, 0.4, 0.6);
  const runsDot = (i: number) => win(T, W.earning - 0.2 + 0.11 * i, 0.25, ease.pop);

  // line 4: rounds, audits, the ceiling
  const bracketOp = span(T, W.rounds, W.l5, 0.4, 0.6);
  const lensAt = (k: number) => win(T, [W.a3, W.a6, W.a9][k], 0.4, ease.pop);
  const auditLabel = span(T, W.ruling, W.l5, 0.4, 0.6);
  const ceilLabel = span(T, W.ceiling, W.l5, 0.4, 0.6);
  const chains = span(T, W.affordable, W.l5 + 0.4, 0.8, 0.6) * win(T, W.affordable, 1.0, ease.draw);

  // line 5 to 8: seats
  const bSeat = win(T, W.builder5, 0.5, ease.pop);
  const claimU = win(T, W.claim5, 0.4, ease.pop);
  const logU = win(T, W.log, 1.2, ease.move);
  const cSeat = win(T, W.refuting, 0.5, ease.pop);
  const attackU = win(T, W.attacks, 0.6, ease.draw);
  const toSeat = win(T, W.l6, 1.0, ease.move);
  const judgeName = win(T, W.watches - 0.2, 0.4);
  const lensOp = win(T, W.watches - 0.2, 0.5);
  const lensX = windowCentre(T);
  const cardOp = span(T, W.returns - 0.2, W.l7 + 0.6, 0.5, 0.5);
  const haltIn = win(T, W.halt, 0.6, ease.pop);
  const row = (at: number) => win(T, at, 0.4, ease.pop);
  const timeoutOp = span(T, W.timeout, W.l8 + 0.4, 0.4, 0.5);
  const silentOp = span(T, W.silent, W.l8 + 0.4, 0.4, 0.5);
  const proveOp = win(T, W.earns, 0.5);
  const failOp = win(T, W.fail, 0.5);
  const haltGlow = win(T, W.prove, 0.8) * (0.75 + 0.25 * Math.sin(T * 2.4));
  const eyesGlow = win(T, W.eyes, 0.8);

  // the eye moves from the corner to its seat
  const eyeX = lerp(EYE_TOP.x, SEATS.judge.x, toSeat);
  const eyeY = lerp(EYE_TOP.y, SEATS.judge.y, toSeat);
  const eyeW = lerp(190, 170, toSeat) * (1 + 0.12 * eyesGlow);
  const lookTo = (tx: number, ty: number) => ({ x: clamp01((tx - eyeX) / 600 + 0.5) * 2 - 1, y: clamp01((ty - eyeY) / 400 + 0.5) * 2 - 1 });
  const look = lensOp > 0.5 ? lookTo(lensX, LY) : lookTo(T > W.circling ? gapX(3) : markX(5), LY);

  return (
    <g>
      <defs>
        <linearGradient id={`${UID}-bill`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#b33a36" />
          <stop offset="100%" stopColor="#f08a5d" />
        </linearGradient>
        <linearGradient id={`${UID}-beam`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#45c9c9" stopOpacity={0.05} />
          <stop offset="100%" stopColor="#45c9c9" stopOpacity={0.26} />
        </linearGradient>
        <linearGradient id={`${UID}-log`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor={BLUE} stopOpacity={0.45} />
          <stop offset="100%" stopColor={BLUE} stopOpacity={0.2} />
        </linearGradient>
      </defs>

      {/* ── line 0 ── */}
      <Txt x={markX(10) + 110} y={LY - 30} size={120} color={SOFT} weight={300} opacity={span(T, W.question - 0.2, W.wrong1, 0.5, 0.5)}>
        ?
      </Txt>
      <Txt x={640} y={132} size={56} color={INK} weight={800} opacity={qOp}>
        When do you stop?
      </Txt>
      {spendOp > 0.01 && (
        <g opacity={spendOp}>
          <rect x={markX(10) + 30} y={LY - 70} width={Math.max(0, markerX - markX(10) - 30)} height={70} rx={8} fill={rgba(RED, 0.2)} />
          <Txt x={markX(11) + 40} y={LY - 110} size={30} color={RED_T} weight={800}>
            too late: spend
          </Txt>
        </g>
      )}
      {killOp > 0.01 && (
        <g opacity={killOp}>
          <VerdictDot x={markX(8)} y={LY} r={15} green={1} opacity={0.9} />
          <Cross x={markX(8)} y={LY} s={22} u={win(T, W.kill, 0.5, ease.draw)} color={RED_T} width={5} />
          <rect x={markX(2) + 50} y={LY - 70} width={markX(8) - markX(2) - 30} height={70} rx={8} fill={rgba('#8da2be', 0.12)} />
          <Txt x={(markX(2) + markX(8)) / 2 + 30} y={LY - 110} size={30} color={INK} weight={800}>
            too soon: work killed
          </Txt>
        </g>
      )}
      {markerOp > 0.01 && (
        <g opacity={markerOp} transform={`translate(${markerX} 0)`}>
          <line x1={0} x2={0} y1={LY - 86} y2={LY + 10} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <path d={`M 2 ${LY - 86} L 52 ${LY - 74} L 2 ${LY - 60} Z`} fill={INK} />
          <Txt x={0} y={LY + 64} size={26} color={INK} weight={700}>
            stop?
          </Txt>
        </g>
      )}

      {/* ── the run line ── */}
      <line x1={markX(1) - 50} x2={lerp(markX(1) - 50, lineEnd, lineIn)} y1={LY} y2={LY} stroke="#8da2be" strokeWidth={4} strokeLinecap="round" />
      {offEdge > 0.2 && <path d={`M 1222 ${LY - 12} L 1240 ${LY} L 1222 ${LY + 12}`} fill="none" stroke="#8da2be" strokeWidth={4} opacity={offEdge} />}
      {Array.from({ length: markCount }, (_, k) => {
        const i = k + 1;
        const u = i <= 10 ? win(T, 0.1 + i * 0.07, 0.3) : offEdge * win(T, W.unbounded + 0.1 * (i - 10), 0.3);
        if (u <= 0.01) return null;
        const beyondCap = capIn > 0.5 && gapX(i - 1) >= capX - 1 && i <= 10 ? 0.45 : 1;
        return (
          <g key={i} opacity={u * beyondCap}>
            <line x1={markX(i)} x2={markX(i)} y1={LY - 9} y2={LY + 9} stroke="#8da2be" strokeWidth={3} />
            {i <= 10 && (
              <Txt x={markX(i)} y={LY + 34} size={24} color={SOFT} weight={700} opacity={i % 3 === 0 || i === 10 ? 1 : 1 - win(T, W.l5, 0.6)}>
                {i}
              </Txt>
            )}
          </g>
        );
      })}

      {/* ── line 1: the orbit, and the bill ── */}
      {orbitOp > 0.01 && (
        <g opacity={orbitOp}>
          <polyline
            points={ORBIT.slice(0, nOrbit)
              .map((f, i) => `${markX(i + 1)},${dotY(f)}`)
              .join(' ')}
            fill="none"
            stroke="rgba(239,123,119,0.45)"
            strokeWidth={3}
          />
          {ORBIT.map((f, i) => (
            <VerdictDot key={i} x={markX(i + 1)} y={dotY(f)} r={13} opacity={win(T, ORBIT_AT(i), 0.3, ease.pop)} />
          ))}
          <Txt x={1150} y={LY - 40} size={28} color={INK} weight={800} opacity={win(T, W.unbounded + 0.3, 0.4)}>
            no limit →
          </Txt>
          <ExampleTag x={markX(1) - 40} y={LY + 80} opacity={win(T, W.orbiting, 0.4)} />
        </g>
      )}
      {billOp > 0.01 && (
        <g opacity={billOp}>
          <rect x={markX(1) - 40} y={88} width={Math.min(billLen, 1300)} height={22} rx={11} fill={`url(#${UID}-bill)`} />
          <Txt x={markX(1) - 40} y={62} size={28} anchor="start" color={INK} weight={700}>
            bill
          </Txt>
          <Txt x={markX(1) + 30} y={62} size={28} anchor="start" color={RED_T} weight={700} opacity={win(T, W.bill, 0.4)}>
            keeps growing
          </Txt>
        </g>
      )}

      {/* ── the cap wall ── */}
      {capIn > 0.01 && (
        <g transform={`translate(${capX} ${LY}) scale(1 ${capTall}) translate(0 ${(1 - capIn) * -80})`} opacity={clamp01(capIn * 2)}>
          <rect x={-8} y={-180} width={16} height={210} rx={4} fill="#d6dde8" />
          <rect x={-5} y={-176} width={4} height={202} rx={2} fill="rgba(255,255,255,0.5)" />
        </g>
      )}
      <g opacity={capLabel}>
        <Txt x={gapX(4)} y={LY - 250} size={28} color={INK} weight={800}>
          small cap: 4
        </Txt>
        <ExampleTag x={gapX(4)} y={LY - 216} anchor="middle" />
      </g>
      <Txt x={gapX(10) - 24} y={LY - 236} size={72} color={INK} weight={800} opacity={tenLabel}>
        10
      </Txt>
      <Txt x={gapX(10) - 20} y={LY + 80} size={26} color={INK} weight={700} opacity={ceilLabel}>
        10 runs per task shape
      </Txt>

      {/* healthy task, cut by the small cap */}
      {healthyOp > 0.01 && (
        <g opacity={healthyOp}>
          {HEALTHY.map((f, i) => {
            const u = healthyDot(i);
            if (u <= 0.01) return null;
            const ghost = i >= 4;
            return ghost ? (
              <circle key={i} cx={markX(i + 1)} cy={dotY(f)} r={13} fill="none" stroke={i === 7 ? GREEN_T : RED_T} strokeWidth={3} strokeDasharray="5 4" opacity={u * 0.85} />
            ) : (
              <VerdictDot key={i} x={markX(i + 1)} y={dotY(f)} r={13} opacity={u} />
            );
          })}
          <Txt x={markX(8) + 40} y={LY - 100} size={26} color={INK} weight={700} opacity={neededLabel}>
            this task needed 8
          </Txt>
          {shortU > 0.01 && (
            <g opacity={shortU}>
              <path d={`M ${markX(5) - 14} ${LY + 58} Q ${markX(5) - 14} ${LY + 72} ${markX(5)} ${LY + 72} L ${markX(8)} ${LY + 72} Q ${markX(8) + 14} ${LY + 72} ${markX(8) + 14} ${LY + 58}`} fill="none" stroke={SOFT} strokeWidth={3} />
              <Txt x={(markX(5) + markX(8)) / 2} y={LY + 100} size={26} color={INK} weight={700}>
                short of verified
              </Txt>
            </g>
          )}
          <ExampleTag x={markX(1) - 40} y={LY + 80} opacity={healthyDot(0)} />
        </g>
      )}

      {/* line 3: circling caught at 3 */}
      {caughtOp > 0.01 && (
        <g opacity={caughtOp}>
          {[4, 5, 4].map((f, i) => (
            <VerdictDot key={i} x={markX(i + 1)} y={dotY(f)} r={13} opacity={caughtDot(i)} />
          ))}
          <polyline points={[4, 5, 4].map((f, i) => `${markX(i + 1)},${dotY(f)}`).join(' ')} fill="none" stroke="rgba(239,123,119,0.45)" strokeWidth={3} opacity={caughtDot(2)} />
          {stopBar > 0.01 && (
            <g transform={`translate(${gapX(3)} 0)`}>
              <rect x={-7} y={LY - 160 + 40 * (1 - stopBar)} width={14} height={180} rx={7} fill={TEAL_T} opacity={clamp01(stopBar * 2)} />
            </g>
          )}
          <Txt x={gapX(3) - 60} y={LY + 80} size={28} anchor="start" color={TEAL_T} weight={800} opacity={win(T, W.three3 + 0.2, 0.4)}>
            circling stopped at 3
          </Txt>
          <ExampleTag x={markX(1) - 40} y={LY + 80} opacity={caughtDot(0)} />
        </g>
      )}
      {runsOn > 0.01 && (
        <g opacity={runsOn}>
          <polyline points={HEALTHY.map((f, i) => `${markX(i + 1)},${dotY(f)}`).join(' ')} fill="none" stroke="rgba(230,237,246,0.35)" strokeWidth={3} opacity={runsDot(7)} />
          {HEALTHY.map((f, i) => (
            <g key={i}>
              {i === 7 && <Glow x={markX(8)} y={dotY(0)} r={60} color={GREEN} opacity={runsDot(7)} />}
              <VerdictDot x={markX(i + 1)} y={dotY(f)} r={i === 7 ? 16 : 13} green={i === 7 ? runsDot(7) : 0} opacity={runsDot(i)} />
            </g>
          ))}
          <Txt x={markX(4)} y={LY - 220} size={28} color={GREEN_T} weight={800}>
            healthy work runs on
          </Txt>
          <ExampleTag x={markX(1) - 40} y={LY + 80} />
        </g>
      )}

      {/* line 4: rounds and audits */}
      {bracketOp > 0.01 &&
        [0, 1, 2].map((g) => (
          <path
            key={g}
            d={`M ${markX(g * 3 + 1) - 20} ${LY - 34} L ${markX(g * 3 + 1) - 20} ${LY - 46} L ${markX(g * 3 + 3) + 20} ${LY - 46} L ${markX(g * 3 + 3) + 20} ${LY - 34}`}
            fill="none"
            stroke={SOFT}
            strokeWidth={3}
            opacity={bracketOp}
          />
        ))}
      <Txt x={markX(2)} y={LY - 80} size={28} color={INK} weight={700} opacity={bracketOp}>
        rounds of 3
      </Txt>
      {[0, 1, 2].map((k) => {
        const u = lensAt(k);
        if (u <= 0.01) return null;
        const x = gapX(3 * (k + 1));
        return (
          <g key={k} opacity={u} transform={`translate(${x} ${LY}) scale(${lerp(1.6, 1, u)})`}>
            <path d={lensPath(46, 28)} fill={rgba(TEAL, 0.5)} stroke={TEAL_T} strokeWidth={3} />
            <circle cx={0} cy={0} r={5} fill="#041616" />
          </g>
        );
      })}
      <Txt x={gapX(5)} y={LY + 80} size={28} color={TEAL_T} weight={800} opacity={auditLabel}>
        audits at 3, 6, 9
      </Txt>
      {chains > 0.01 &&
        [3, 6, 9].map((k) => (
          <line key={k} x1={gapX(k)} y1={LY - 14} x2={eyeX} y2={eyeY + 40} stroke={TEAL_T} strokeWidth={2} strokeDasharray="4 5" opacity={chains * 0.8} />
        ))}

      {/* ── the judge ── */}
      {eyeIn > 0.01 && (
        <g>
          {eyeLit > 0 && <Glow x={eyeX} y={eyeY} r={110 * (1 + eyesGlow * 0.4)} color={TEAL} opacity={eyeLit} />}
          <JudgeEye id={`${UID}-eye`} x={eyeX} y={eyeY} w={eyeW} h={eyeW * 0.46} grey={1 - eyeLit} lookX={look.x * 0.9} lookY={look.y * 0.7} opacity={eyeIn} glow={eyeLit} />
          <Txt x={EYE_TOP.x} y={EYE_TOP.y + 74} size={26} color={DIM} weight={700} opacity={nobodyLabel}>
            nobody reads the curve
          </Txt>
          <Txt x={eyeX} y={eyeY + 70} size={28} color={TEAL_T} weight={800} opacity={span(T, W.judge3, W.l6 - 0.3, 0.4, 0.4)}>
            progress critic
          </Txt>
        </g>
      )}

      {/* the beam from the judge's seat to the window it reads */}
      {lensOp > 0.01 && (
        <g opacity={lensOp}>
          <path d={`M ${eyeX - 30} ${eyeY + 30} L ${lensX - 110} ${LY - 22} L ${lensX + 110} ${LY - 22} L ${eyeX + 30} ${eyeY + 30} Z`} fill={`url(#${UID}-beam)`} opacity={0.7 + 0.3 * win(T, W.watching, 0.8)} />
          <g transform={`translate(${lensX} ${LY})`}>
            <path d={lensPath(268, 92)} fill={rgba(TEAL, 0.1)} stroke={TEAL_T} strokeWidth={4} />
          </g>
        </g>
      )}

      {/* ── seats ── */}
      {bSeat > 0.01 && (
        <g>
          {logU > 0.01 && (
            <g opacity={logU}>
              <path d={`M ${SEATS.builder.x - 30} ${SEATS.builder.y + 116} L ${markX(1) - 30} ${LY - 24} L ${lerp(markX(1), markX(10) + 30, logU)} ${LY - 24} L ${SEATS.builder.x + 30} ${SEATS.builder.y + 116} Z`} fill={`url(#${UID}-log)`} opacity={0.55} />
              <rect x={markX(1) - 30} y={LY - 24} width={lerp(0, markX(10) - markX(1) + 60, logU)} height={14} rx={7} fill={BLUE} opacity={0.85} />
            </g>
          )}
          <BuilderTag x={SEATS.builder.x} y={SEATS.builder.y} size={64} opacity={bSeat} label={false} lit={eyesGlow > 0 ? 0 : bump(T, W.log + 0.5, 0.6)} />
          {claimU > 0.01 && (
            <g opacity={claimU} transform={`translate(${SEATS.builder.x + 64} ${SEATS.builder.y - 4})`}>
              <rect x={-20} y={-26} width={40} height={52} rx={6} fill="#e6edf6" stroke="#ffffff" strokeWidth={2} />
              {[0, 1, 2].map((r) => (
                <rect key={r} x={-12} y={-14 + r * 11} width={24 - r * 6} height={4} rx={2} fill="rgba(23,32,51,0.5)" />
              ))}
            </g>
          )}
          <Txt x={SEATS.builder.x} y={SEATS.builder.y + 58} size={30} color={BLUE_T} weight={800} opacity={bSeat}>
            Builder
          </Txt>
          <Txt x={SEATS.builder.x} y={SEATS.builder.y + 90} size={24} color={INK} weight={600} opacity={span(T, W.log, W.returns, 0.4, 0.5)}>
            claim + whole log
          </Txt>
        </g>
      )}
      {cSeat > 0.01 && (
        <g>
          <CriticTag x={SEATS.critic.x} y={SEATS.critic.y} size={72} opacity={cSeat} label={false} />
          {attackU > 0.01 && (
            <g opacity={attackU}>
              <line x1={SEATS.critic.x - 44} y1={SEATS.critic.y - 4} x2={lerp(SEATS.critic.x - 44, SEATS.builder.x + 92, attackU)} y2={SEATS.critic.y - 4} stroke={ORANGE_T} strokeWidth={4} />
              {attackU > 0.95 && <path d={`M ${SEATS.builder.x + 106} ${SEATS.critic.y - 16} L ${SEATS.builder.x + 90} ${SEATS.critic.y - 4} L ${SEATS.builder.x + 106} ${SEATS.critic.y + 8}`} fill="none" stroke={ORANGE_T} strokeWidth={4} />}
            </g>
          )}
          <Txt x={SEATS.critic.x} y={SEATS.critic.y + 58} size={30} color={ORANGE_T} weight={800} opacity={cSeat}>
            Critic
          </Txt>
          <Txt x={SEATS.critic.x} y={SEATS.critic.y + 90} size={24} color={INK} weight={600} opacity={span(T, W.attacks, W.returns, 0.4, 0.5)}>
            attacks the claim
          </Txt>
        </g>
      )}
      <g opacity={judgeName}>
        <Txt x={SEATS.judge.x} y={SEATS.judge.y + 58} size={30} color={TEAL_T} weight={800}>
          Progress critic
        </Txt>
        <Txt x={SEATS.judge.x} y={SEATS.judge.y + 90} size={24} color={INK} weight={600}>
          3 runs at a time
        </Txt>
      </g>

      {/* the ruling card */}
      {cardOp > 0.01 && (
        <g opacity={cardOp} transform={`translate(0 ${(1 - win(T, W.returns - 0.2, 0.6, ease.move)) * -30})`}>
          <rect x={196} y={404} width={760} height={92} rx={14} fill={CARD} stroke={mix(CARD_EDGE, '#45c9c9', 0.5)} strokeWidth={2.5} />
          {[
            { name: 'progressing', x: 226 },
            { name: 'death-spiral', x: 436 },
            { name: 'insufficient-evidence', x: 640 },
          ].map((o, i) => (
            <g key={o.name} opacity={win(T, W.returns + 0.35 * i, 0.35, ease.pop)}>
              <circle cx={o.x + 12} cy={430} r={11} fill="none" stroke={SOFT} strokeWidth={3} />
              <Txt x={o.x + 32} y={431} size={24} anchor="start" color={INK} weight={700}>
                {o.name}
              </Txt>
            </g>
          ))}
          {[
            { name: 'rationale', at: W.rationale },
            { name: 'evidence', at: W.evidence },
            { name: 'next focus', at: W.focus },
          ].map((f, i) => (
            <g key={f.name} opacity={win(T, f.at, 0.35, ease.pop)}>
              <rect x={300 + i * 196} y={452} width={160} height={32} rx={16} fill={rgba('#45c9c9', 0.12)} stroke={TEAL_T} strokeWidth={2} />
              <Txt x={380 + i * 196} y={469} size={21} color={INK} weight={600}>
                {f.name}
              </Txt>
            </g>
          ))}
        </g>
      )}

      {/* the halt card */}
      {haltIn > 0.01 && (
        <g opacity={clamp01(haltIn * 1.5)} transform={`translate(0 ${(1 - haltIn) * -40})`}>
          {haltGlow > 0 && <rect x={HALT.x - 14} y={HALT.y - 14} width={HALT.w + 28} height={HALT.h + 28} rx={26} fill={rgba('#e6edf6', 0.1 * haltGlow)} />}
          <rect x={HALT.x + 6} y={HALT.y + 8} width={HALT.w} height={HALT.h} rx={18} fill="rgba(0,0,0,0.35)" />
          <rect x={HALT.x} y={HALT.y} width={HALT.w} height={HALT.h} rx={18} fill={CARD} stroke={mix(CARD_EDGE, '#e6edf6', 0.4 + 0.5 * haltGlow)} strokeWidth={3} />
          <rect x={HALT.x} y={HALT.y} width={HALT.w} height={50} rx={18} fill={rgba(RED, 0.3)} />
          <rect x={HALT.x} y={HALT.y + 32} width={HALT.w} height={18} fill={rgba(RED, 0.3)} />
          <Txt x={HALT.x + HALT.w / 2} y={HALT.y + 26} size={28} color={'#ffffff'} weight={800} spacing={2}>
            HALT
          </Txt>
          {[
            { name: 'state', at: W.state },
            { name: 'reason', at: W.reason },
            { name: 'commit', at: W.commit },
            { name: 'human', at: W.human },
          ].map((r, i) => {
            const u = row(r.at);
            return (
              <g key={r.name} opacity={u}>
                <Tick x={HALT.x + 40} y={HALT.y + 84 + i * 48} s={14} u={u} width={4.5} />
                <Txt x={HALT.x + 68} y={HALT.y + 84 + i * 48} size={30} anchor="start" color={INK} weight={700}>
                  {r.name}
                </Txt>
              </g>
            );
          })}
          <line x1={markX(10) + 50} y1={LY} x2={HALT.x} y2={HALT.y + HALT.h - 40} stroke="#8da2be" strokeWidth={3} strokeDasharray="5 5" />
        </g>
      )}
      {timeoutOp > 0.01 && (
        <g opacity={timeoutOp}>
          <Txt x={420} y={446} size={30} color={DIM} weight={700}>
            timeout
          </Txt>
          <line x1={350} x2={lerp(350, 490, win(T, W.timeout + 0.4, 0.4, ease.draw))} y1={446} y2={446} stroke={RED_T} strokeWidth={4} />
        </g>
      )}
      {silentOp > 0.01 && (
        <g opacity={silentOp}>
          <Txt x={720} y={446} size={30} color={DIM} weight={700}>
            silent retry counter
          </Txt>
          <line x1={580} x2={lerp(580, 862, win(T, W.silent + 1.0, 0.5, ease.draw))} y1={446} y2={446} stroke={RED_T} strokeWidth={4} />
        </g>
      )}
      <Txt x={560} y={436} size={30} color={INK} weight={800} opacity={proveOp}>
        Proven stuck, it can run unattended
      </Txt>
      <Txt x={560} y={476} size={28} color={RED_T} weight={700} opacity={failOp}>
        the loop itself can fail
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;

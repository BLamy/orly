// Four Tokens Ahead, chapter 4: one claim card, turned over and examined face by face: the loss race, the benchmark
// gains, the Stage Two warning, the locked ledger, the speculative-decoding lane with its rollback and its lost points,
// the accepted-length gain and the load time, and finally each claim beside the check it still needs.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BASE,
  BASE_LIT,
  CODE,
  CODE_LIT,
  CONCEPT,
  CONCEPT_LIT,
  CastDefs,
  DIM,
  ExampleTag,
  INK,
  SOFT,
  Stamp,
  TEXT,
  TOKEN,
  TROUBLE,
  Token,
  Txt,
  bump,
  clamp01,
  head,
  lerp,
  span,
  win,
} from './cast';

const ID = 'ncp-archpreview-4';
const voice = voiceTrack(recording);

// ── times ───────────────────────────────────────────────────────────────────
const t = {
  same: voice.on(0, 'same'),
  track: voice.on(0, 'one shared'),
  e0: voice.end(0),
  l1: voice.at(1),
  baseFinal: voice.on(1, 'baseline'),
  p513: voice.on(1, 'fifty-one'),
  e1: voice.end(1),
  l2: voice.at(2),
  lower: voice.on(2, 'zero point'),
  speedup: voice.on(2, 'one point'),
  e2: voice.end(2),
  l3: voice.at(3),
  avg: voice.on(3, 'two point'),
  math: voice.on(3, 'five point'),
  e3: voice.end(3),
  l4: voice.at(4),
  stage2: voice.on(4, 'stage two'),
  runs: voice.on(4, 'three runs'),
  lossLower: voice.on(4, 'lower loss than'),
  worse: voice.on(4, 'scored worse'),
  judges: voice.on(4, 'judges'),
  repro: voice.on(4, 'reproducible'),
  e4: voice.end(4),
  l5: voice.at(5),
  immutable: voice.on(5, 'immutable'),
  identity: voice.on(5, 'model identity'),
  source: voice.on(5, 'source revision'),
  data: voice.on(5, 'prepared data'),
  prompts: voice.on(5, 'prompts'),
  seed: voice.on(5, 'fixed seed'),
  e5: voice.end(5),
  l6: voice.at(6),
  spec: voice.on(6, 'speculative'),
  drafter: voice.on(6, 'drafter'),
  propose: voice.on(6, 'propose'),
  target: voice.on(6, 'target model'),
  e6: voice.end(6),
  crosses: voice.on(7, 'crosses'),
  boundary: voice.on(7, 'chunk boundary'),
  snap: voice.on(7, 'snapshots'),
  rows: voice.on(7, 'pending'),
  buffer: voice.on(7, 'buffer'),
  e7: voice.end(7),
  commit: voice.on(8, 'commit'),
  rejected: voice.on(8, 'rejected'),
  roll: voice.on(8, 'roll back'),
  approx: voice.on(8, 'approximate'),
  differ: voice.on(8, 'output'),
  gsm: voice.on(8, '0.91'),
  gsmName: voice.on(8, 'gsm8k'),
  human: voice.on(8, '4.27'),
  e8: voice.end(8),
  l9: voice.at(9),
  artifact: voice.on(9, 'comparison'),
  eight: voice.on(9, 'at least'),
  forced: voice.on(9, '1,024'),
  exact: voice.on(9, 'exact'),
  optin: voice.on(9, 'approximate'),
  explicit: voice.on(9, 'explicit'),
  e9: voice.end(9),
  l10: voice.at(10),
  mal: voice.on(10, 'mean accepted'),
  from: voice.on(10, 'five point'),
  to: voice.on(10, 'six point'),
  e10: voice.end(10),
  l11: voice.at(11),
  gain: voice.on(11, '4.17'),
  perCheck: voice.on(11, 'tokens kept'),
  exactVer: voice.on(11, 'exact verification'),
  notFaster: voice.on(11, 'not'),
  load: voice.on(11, 'loading'),
  secs: voice.on(11, '14.82'),
  erase: voice.on(11, 'erase'),
  e11: voice.end(11),
  l12: voice.at(12),
  oneConcept: voice.on(12, 'one concept'),
  lowerLoss: voice.on(12, 'lower loss'),
  faster: voice.on(12, 'faster'),
  claim: voice.on(12, 'only a claim'),
  checked: voice.on(12, 'checked'),
  dur: voice.duration,
};

// the card turns over at the start of these lines
const FLIPS = [t.l3, t.l4, t.l5, t.l6, t.l10, t.l12];
const FLIP_DUR = 0.6;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, t.dur, { at: 0, dur: t.dur, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── face A: the loss race (curve shapes are a sketch; 51.3% and the gap are the paper's) ──
const G1 = Math.exp(-3.2);
const g = (x: number) => Math.exp(-3.2 * x);
const lossBase = (x: number) => (g(x) - G1) / (1 - G1);
const lossNcp = (x: number) => (x <= 0.513 ? (g(x / 0.513) - G1) / (1 - G1) : (-0.17 * (x - 0.513)) / 0.487);
const CX0 = 190;
const CX1 = 800;
const cxOf = (x: number) => CX0 + x * (CX1 - CX0);
const cyOf = (l: number) => 130 + (1 - l) * 240;
const AXIS_Y = 440;
function racePath(f: (x: number) => number, p: number) {
  const n = Math.max(2, Math.round(p * 80));
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = (p * i) / n;
    pts.push(`${cxOf(x).toFixed(1)},${cyOf(f(x)).toFixed(1)}`);
  }
  return pts.join(' ');
}
function raceP(T: number) {
  if (T < 0.4) return 0;
  if (T < t.track) return lerp(0, 0.1, (T - 0.4) / (t.track - 0.4));
  if (T < t.p513) return lerp(0.1, 0.513, ease.move((T - t.track) / (t.p513 - t.track)));
  if (T < t.l2) return lerp(0.513, 0.55, (T - t.p513) / (t.l2 - t.p513));
  return lerp(0.55, 1, ease.move(clamp01((T - t.l2) / 2.8)));
}

// ── face B: the Stage One gains, in points over OLMo-3-7B, to scale ──
const PT = 44; // px per point
const ZERO_Y = 430;

// ── face E: the decoding lane ──
const LANE_Y = 200;
const TOK_X = (k: number) => 330 + k * 72;
const BOUNDARY_X = (TOK_X(2) + TOK_X(3)) / 2;
const PCT = 5; // px per percentage point
const BAR_X0 = 350;

// ── face F: accepted length and load time, to scale ──
const MAL_X0 = 200;
const MAL_K = 90; // px per accepted token
const LOAD_K = 12; // px per second

function Lock({ x, y, closed, color }: { x: number; y: number; closed: number; color: string }) {
  const lift = (1 - closed) * 10;
  return (
    <g>
      <path d={`M ${x - 9} ${y - 2 - lift} L ${x - 9} ${y - 12 - lift} A 9 9 0 0 1 ${x + 9} ${y - 12 - lift} L ${x + 9} ${y - 2 - (closed > 0.5 ? 0 : lift)}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
      <rect x={x - 15} y={y - 4} width={30} height={24} rx={5} fill={color} />
      <circle cx={x} cy={y + 7} r={3.5} fill="#0c1015" />
    </g>
  );
}

function Face({ T, face }: { T: number; face: number }): ReactNode {
  // ── A: the race ──
  if (face === 0) {
    const p = raceP(T);
    const xb = cxOf(p);
    const yb = cyOf(lossBase(p));
    const yc = cyOf(lossNcp(p));
    const hit = win(T, t.p513 - 0.1, 0.5, ease.pop);
    const lowerU = win(T, t.lower - 0.05, 0.6, ease.move);
    const flow = (T * 60) % 40;
    return (
      <g>
        {/* axes */}
        <line x1={CX0} x2={CX0} y1={118} y2={AXIS_Y} stroke={DIM} strokeWidth={2} />
        <line x1={150} x2={CX1 + 6} y1={AXIS_Y} y2={AXIS_Y} stroke={DIM} strokeWidth={2} />
        <Txt x={CX0 - 10} y={134} size={26} anchor="end" color={SOFT}>loss</Txt>
        {/* one shared token track running along the axis */}
        {Array.from({ length: 17 }, (_, k) => {
          const x = 150 + k * 40 + flow;
          if (x > CX1) return null;
          return <rect key={k} x={x - 7} y={AXIS_Y - 7} width={14} height={14} rx={3} fill={TOKEN} opacity={win(T, 0.3 + k * 0.03, 0.4) * (x > CX1 - 40 ? (CX1 - x) / 40 : 1)} />;
        })}
        <Txt x={CX0} y={474} size={26} anchor="start" color={SOFT} opacity={win(T, t.same - 0.05, 0.5)}>same data: 5.73 trillion tokens</Txt>
        {/* the baseline's final loss */}
        {T > t.baseFinal - 0.1 && (
          <g opacity={win(T, t.baseFinal - 0.1, 0.5)}>
            <line x1={lerp(CX1, CX0, win(T, t.baseFinal - 0.1, 0.9, ease.draw))} x2={CX1} y1={cyOf(0)} y2={cyOf(0)} stroke={BASE_LIT} strokeWidth={2.5} strokeDasharray="9 7" />
            <Txt x={CX1 - 8} y={cyOf(0) - 22} size={26} anchor="end" color={BASE_LIT}>baseline&apos;s final loss</Txt>
          </g>
        )}
        {/* curves */}
        {p > 0.001 && <polyline points={racePath(lossBase, p)} fill="none" stroke={BASE} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
        {p > 0.001 && <polyline points={racePath(lossNcp, p)} fill="none" stroke={CONCEPT_LIT} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}
        {p > 0.001 && (
          <g>
            <circle cx={xb} cy={yb} r={7} fill={BASE_LIT} />
            <circle cx={xb} cy={yc} r={8} fill={CONCEPT_LIT} />
            <circle cx={xb} cy={yc} r={14 + 3 * Math.sin(T * 5)} fill={CONCEPT_LIT} opacity={0.2} />
            <Txt x={xb + 14} y={yb - 22} size={28} anchor="start" color={BASE_LIT}>OLMo-3-7B (baseline)</Txt>
            <Txt x={xb + 14} y={yc + 22} size={28} anchor="start" color={CONCEPT_LIT}>NCP-ArchPreview</Txt>
          </g>
        )}
        {/* 51.3% */}
        {hit > 0.01 && (
          <g opacity={Math.min(1, hit)}>
            <line x1={cxOf(0.513)} x2={cxOf(0.513)} y1={cyOf(0)} y2={AXIS_Y} stroke={CONCEPT_LIT} strokeWidth={3} strokeDasharray="6 5" />
            <circle cx={cxOf(0.513)} cy={cyOf(0)} r={10 * hit} fill="none" stroke="#ffffff" strokeWidth={3} />
            <Txt x={cxOf(0.513) - 14} y={410} size={32} anchor="end" weight={700} color={CONCEPT_LIT}>51.3% of the tokens</Txt>
          </g>
        )}
        {/* 0.091 lower, 1.95× */}
        {lowerU > 0.01 && (
          <g opacity={lowerU}>
            <path d={`M ${CX1 + 8} ${cyOf(0)} L ${CX1 + 16} ${cyOf(0)} L ${CX1 + 16} ${cyOf(-0.17)} L ${CX1 + 8} ${cyOf(-0.17)}`} fill="none" stroke={TEXT} strokeWidth={3} />
            <line x1={CX1 - 50} y1={318} x2={CX1 + 12} y2={(cyOf(0) + cyOf(-0.17)) / 2 - 4} stroke={TEXT} strokeWidth={2} opacity={0.6} />
            <Txt x={CX1 - 40} y={296} size={52} anchor="end" weight={800}>0.091 lower</Txt>
          </g>
        )}
        <Txt x={600} y={178} size={64} weight={800} color={CONCEPT_LIT} opacity={win(T, t.speedup - 0.05, 0.5)}>1.95× faster</Txt>
        <Txt x={600} y={228} size={28} color={SOFT} opacity={win(T, t.speedup + 0.3, 0.5)}>1 ÷ 0.513 ≈ 1.95</Txt>
        <ExampleTag x={1124} y={96} anchor="end" text="curve shapes: a sketch" opacity={win(T, 0.5, 0.5)} />
      </g>
    );
  }

  // ── B: Stage One gains ──
  if (face === 1) {
    const a = win(T, t.avg - 0.1, 0.9, ease.move);
    const m = win(T, t.math - 0.1, 0.9, ease.move);
    const bars = [
      { u: a, v: 2.45, x: 470, name: 'average gain', text: '+2.45' },
      { u: m, v: 5.99, x: 780, name: 'GSM8K (grade-school math)', text: '+5.99' },
    ];
    return (
      <g>
        <Txt x={170} y={106} size={28} anchor="start" color={CONCEPT_LIT} opacity={win(T, t.l3 + 0.4, 0.5)}>NCP-ArchPreview gain, in points</Txt>
        <line x1={300} x2={1000} y1={ZERO_Y} y2={ZERO_Y} stroke={BASE_LIT} strokeWidth={4} />
        <Txt x={288} y={ZERO_Y} size={28} anchor="end" color={BASE_LIT}>OLMo-3-7B</Txt>
        {bars.map((b) => {
          if (b.u <= 0.01) return null;
          const h = b.v * PT * b.u;
          return (
            <g key={b.name}>
              <rect x={b.x - 70} y={ZERO_Y - h} width={140} height={h} rx={8} fill={`url(#${ID}-gain)`} />
              <rect x={b.x - 70} y={ZERO_Y - h} width={140} height={Math.min(h, 6)} rx={3} fill="#c9f5c0" opacity={0.5} />
              <Txt x={b.x} y={ZERO_Y - h - 40} size={64} weight={800} color={CONCEPT_LIT} opacity={clamp01(b.u * 2 - 1)}>
                {b.text}
              </Txt>
              <Txt x={b.x} y={ZERO_Y + 34} size={28} opacity={b.u}>
                {b.name}
              </Txt>
            </g>
          );
        })}
      </g>
    );
  }

  // ── C: Stage Two, three runs ──
  if (face === 2) {
    const cols = [400, 640, 880];
    const lossY = [180, 222, 264];
    const scoreY = [330, 372, 414];
    const lu = win(T, t.lossLower - 0.1, 1.0, ease.draw);
    const su = win(T, t.worse - 0.1, 1.0, ease.draw);
    const judge = win(T, t.judges - 0.05, 0.6, ease.move);
    const lock = win(T, t.repro - 0.05, 0.5, ease.pop);
    const colsU = (k: number) => win(T, t.runs - 0.05 + k * 0.2, 0.5, ease.pop);
    const pathOf = (ys: number[], u: number) => {
      const pts: string[] = [];
      const n = 40;
      for (let i = 0; i <= n * u; i++) {
        const f = i / n;
        const seg = Math.min(1, Math.floor(f * 2));
        const lf = f * 2 - seg;
        pts.push(`${lerp(cols[seg], cols[seg + 1], lf).toFixed(1)},${lerp(ys[seg], ys[seg + 1], lf).toFixed(1)}`);
      }
      return pts.join(' ');
    };
    return (
      <g>
        <Txt x={640} y={104} size={34} weight={700} opacity={win(T, t.l4 + 0.4, 0.5)}>lower loss ≠ a better model</Txt>
        {cols.map((x, k) => (
          <g key={k} opacity={colsU(k)}>
            <line x1={x} x2={x} y1={150} y2={440} stroke={DIM} strokeWidth={2} strokeDasharray="4 6" />
            <Txt x={x} y={466} size={30} weight={700}>{`V${k + 1}`}</Txt>
          </g>
        ))}
        {lu > 0.01 && <polyline points={pathOf(lossY, lu)} fill="none" stroke={TEXT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
        {lossY.map((y, k) => (k <= lu * 2.01 && lu > 0.01 ? <circle key={k} cx={cols[k]} cy={y} r={9} fill={TEXT} /> : null))}
        {su > 0.01 && <polyline points={pathOf(scoreY, su)} fill="none" stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
        {scoreY.map((y, k) => (k <= su * 2.01 && su > 0.01 ? <circle key={k} cx={cols[k]} cy={y} r={9} fill={TROUBLE} /> : null))}
        <Txt x={1000} y={222} size={28} anchor="start" opacity={win(T, t.lossLower - 0.05, 0.5)}>loss ↓</Txt>
        <Txt x={1000} y={372} size={28} anchor="start" color={TROUBLE} opacity={win(T, t.worse - 0.05, 0.5)}>score ↓</Txt>
        <Txt x={250} y={208} size={24} anchor="middle" color={SOFT} opacity={win(T, t.stage2 - 0.05, 0.5)}>Stage Two</Txt>
        <Txt x={250} y={238} size={24} anchor="middle" color={SOFT} opacity={win(T, t.runs - 0.05, 0.5)}>three runs</Txt>
        {judge > 0.01 && (
          <g opacity={judge}>
            <rect x={340} y={306} width={600} height={140} rx={16} fill="none" stroke={CODE_LIT} strokeWidth={3} />
            <Txt x={640} y={284} size={26} color={CODE_LIT}>the toolkit judges by scores</Txt>
          </g>
        )}
        {lock > 0.01 && (
          <g transform={`translate(${975} ${430}) scale(${lock})`}>
            <Lock x={0} y={0} closed={win(T, t.repro + 0.25, 0.3)} color={CODE_LIT} />
          </g>
        )}
        <ExampleTag x={250} y={414} text="arrows only" opacity={win(T, t.lossLower, 0.5)} />
      </g>
    );
  }

  // ── D: the ledger ──
  if (face === 3) {
    const rows = [
      { at: t.identity, text: 'model identity' },
      { at: t.source, text: 'source revision' },
      { at: t.data, text: 'prepared data' },
      { at: t.prompts, text: 'prompts' },
      { at: t.seed, text: 'seed = 42' },
    ];
    return (
      <g>
        <Txt x={640} y={100} size={30} color={SOFT} opacity={win(T, t.immutable - 0.05, 0.5)}>recorded before a run, then locked</Txt>
        {rows.map((r, k) => {
          const u = win(T, r.at - 0.05, 0.5, ease.move);
          if (u <= 0.01) return null;
          const y = 160 + k * 68;
          const closed = win(T, r.at + 0.35, 0.3, ease.pop);
          return (
            <g key={r.text} opacity={u} transform={`translate(${(1 - u) * -40} 0)`}>
              <rect x={300} y={y - 26} width={680} height={52} rx={12} fill="#161c24" stroke={closed > 0.5 ? CODE_LIT : DIM} strokeOpacity={0.7} strokeWidth={2} />
              <Lock x={344} y={y - 6} closed={closed} color={closed > 0.5 ? CODE_LIT : SOFT} />
              <Txt x={390} y={y} size={32} anchor="start" weight={k === 4 ? 800 : 600}>
                {r.text}
              </Txt>
              {k === 4 && (
                <Txt x={960} y={y} size={24} anchor="end" color={SOFT} opacity={win(T, r.at + 0.5, 0.5)}>
                  a fixed random start
                </Txt>
              )}
            </g>
          );
        })}
      </g>
    );
  }

  // ── E: the decoding lane ──
  if (face === 4) {
    const propose = (k: number) => win(T, t.propose - 0.1 + k * 0.18, 0.6, ease.move);
    const verdict = (k: number) => win(T, t.commit - 0.6 + k * 0.25, 0.35, ease.pop);
    const accepted = (k: number) => k < 3;
    const commitU = win(T, t.commit - 0.05, 0.6, ease.move);
    const rollU = win(T, t.roll - 0.05, 0.8, ease.move);
    const boundaryA = win(T, t.crosses - 0.05, 0.5);
    const flash = bump(T, t.snap - 0.05, 0.5);
    const tray = win(T, t.snap - 0.05, 0.6, ease.move) * (1 - win(T, t.roll + 0.9, 0.5, ease.move));
    const restore = bump(T, t.roll + 0.2, 0.6);
    const approxU = win(T, t.approx - 0.05, 0.5, ease.pop);
    const barsA = win(T, t.gsm - 0.1, 0.5) * (1 - win(T, t.l9 + 0.1, 0.5, ease.move));
    const gsmU = win(T, t.gsm - 0.1, 0.9, ease.move);
    const humU = win(T, t.human - 0.1, 0.9, ease.move);
    const checkA = win(T, t.artifact - 0.05, 0.5);
    const doorExact = win(T, t.exact - 0.05, 0.5, ease.move);
    const doorApprox = win(T, t.optin - 0.05, 0.5, ease.move);
    const switchU = win(T, t.explicit - 0.05, 0.4, ease.move);
    const beam = T > t.target - 0.1 && T < t.e6 + 0.8 ? ((T - t.target) / 1.2) % 1 : -1;
    return (
      <g>
        <Txt x={640} y={98} size={32} weight={700} opacity={win(T, t.spec - 0.05, 0.5)}>speculative decoding</Txt>
        {/* the rail */}
        <rect x={180} y={LANE_Y - 14} width={760} height={28} rx={14} fill="#141a21" stroke={DIM} strokeOpacity={0.5} strokeWidth={2} />
        {/* drafter and target */}
        <g opacity={win(T, t.drafter - 0.05, 0.5)}>
          <rect x={140} y={164} width={96} height={72} rx={14} fill="#1a2028" stroke={SOFT} strokeWidth={3} />
          <Txt x={188} y={LANE_Y + 1} size={24} color={SOFT}>drafter</Txt>
          <Txt x={140} y={268} size={26} anchor="start" color={SOFT} opacity={span(T, t.drafter - 0.05, t.crosses - 0.1, 0.5, 0.5)}>a small drafter guesses ahead</Txt>
        </g>
        <g opacity={win(T, t.target - 0.1, 0.5)}>
          <rect x={930} y={128} width={176} height={144} rx={20} fill="#1a2028" stroke={TEXT} strokeWidth={4} />
          {Array.from({ length: 8 }, (_, k) => (
            <line key={k} x1={952} x2={1084} y1={146 + k * 15} y2={146 + k * 15} stroke={TEXT} strokeOpacity={0.25} strokeWidth={3} />
          ))}
          <Txt x={1018} y={LANE_Y} size={30} weight={700}>target</Txt>
          <Txt x={1018} y={300} size={24} color={SOFT} opacity={span(T, t.target - 0.05, t.crosses - 0.1, 0.5, 0.5)}>the big model decides</Txt>
          {beam >= 0 && <rect x={lerp(TOK_X(0) - 30, TOK_X(4) + 30, beam)} y={LANE_Y - 44} width={6} height={88} rx={3} fill="#ffffff" opacity={0.5 * Math.sin(Math.PI * beam)} />}
        </g>
        {/* chunk boundary */}
        {boundaryA > 0.01 && (
          <g opacity={boundaryA}>
            <line x1={BOUNDARY_X} x2={BOUNDARY_X} y1={142} y2={262} stroke={CONCEPT_LIT} strokeWidth={3} strokeDasharray="7 6" />
            <Txt x={BOUNDARY_X} y={128} size={26} color={CONCEPT_LIT} opacity={span(T, t.boundary - 0.05, t.commit - 0.8, 0.4, 0.4)}>chunk boundary</Txt>
          </g>
        )}
        {flash > 0.01 && <circle cx={BOUNDARY_X} cy={LANE_Y} r={30 + 90 * flash} fill="#ffffff" opacity={0.35 * flash} />}
        {/* the snapshot tray */}
        {tray > 0.01 && (
          <g opacity={tray} transform={`translate(0 ${(1 - tray) * -40})`}>
            <rect x={380} y={300} width={360} height={118} rx={14} fill="#161c24" stroke={CODE_LIT} strokeWidth={2.5 + 3 * restore} />
            <Txt x={400} y={326} size={26} anchor="start" weight={700} color={CODE_LIT}>snapshot</Txt>
            {[0, 1, 2, 3].map((r) => (
              <rect key={r} x={404} y={350 + r * 14} width={64} height={9} rx={3} fill={TOKEN} opacity={win(T, t.rows - 0.05 + r * 0.12, 0.3)} />
            ))}
            <Txt x={484} y={368} size={24} anchor="start" opacity={win(T, t.rows - 0.05, 0.4)}>encoder rows (≤ 4)</Txt>
            <rect x={484} y={392} width={34} height={12} rx={3} fill={CODE_LIT} opacity={win(T, t.buffer - 0.05, 0.4)} />
            <rect x={522} y={392} width={20} height={12} rx={3} fill={CODE_LIT} opacity={win(T, t.buffer - 0.05, 0.4) * 0.6} />
            <Txt x={552} y={398} size={24} anchor="start" opacity={win(T, t.buffer - 0.05, 0.4)}>buffer lengths</Txt>
          </g>
        )}
        <Txt x={760} y={326} size={26} anchor="start" color={CODE_LIT} opacity={span(T, t.snap - 0.05, t.commit - 0.3, 0.4, 0.4)}>at a chunk</Txt>
        <Txt x={760} y={356} size={26} anchor="start" color={CODE_LIT} opacity={span(T, t.snap - 0.05, t.commit - 0.3, 0.4, 0.4)}>boundary only</Txt>
        {/* proposed tokens */}
        {[0, 1, 2, 3, 4].map((k) => {
          const pu = propose(k);
          if (pu <= 0.01) return null;
          const v = verdict(k);
          const acc = accepted(k);
          let x = lerp(188, TOK_X(k), pu);
          let op = pu;
          let sc = 1;
          if (!acc && rollU > 0) {
            x = lerp(TOK_X(k), 188, rollU);
            op = 1 - rollU;
            sc = 1 - 0.6 * rollU;
          }
          const solid = acc ? commitU : 0;
          const bob = Math.sin(T * 2.2 + k) * 2 * (1 - solid);
          return (
            <g key={k} opacity={op}>
              <rect x={x - 27 * sc} y={LANE_Y - 27 * sc + bob} width={54 * sc} height={54 * sc} rx={11} fill="none" stroke={TOKEN} strokeWidth={2.5} strokeDasharray="6 5" opacity={1 - solid} />
              {solid > 0.01 && <Token id={ID} x={x} y={LANE_Y} size={54} opacity={solid} />}
              {v > 0.01 && (
                <Stamp x={x} y={LANE_Y - 56} r={18} kind={acc ? 'pass' : 'fail'} scale={v} opacity={acc ? 1 : 1 - rollU} />
              )}
            </g>
          );
        })}
        <Txt x={TOK_X(1)} y={262} size={28} weight={700} color={CONCEPT_LIT} opacity={span(T, t.commit - 0.05, t.l9 - 0.1, 0.4, 0.5)}>commit</Txt>
        <Txt x={(TOK_X(3) + TOK_X(4)) / 2 + 10} y={262} size={28} weight={700} color={TROUBLE} opacity={span(T, t.roll - 0.05, t.approx + 0.8, 0.4, 0.5)}>roll back</Txt>
        <ExampleTag x={146} y={98} anchor="start" text="five tokens: an example" opacity={win(T, t.propose, 0.5) * (1 - win(T, t.l9 - 0.2, 0.5))} />
        {/* approximate */}
        {approxU > 0.01 && (
          <g>
            <Stamp x={800} y={LANE_Y} r={26} kind="approx" scale={approxU} />
            <Txt x={800} y={262} size={28} weight={700} color={CODE_LIT} opacity={approxU * (1 - win(T, t.l9 + 0.2, 0.5))}>approximate</Txt>
          </g>
        )}
        {/* the release's own check: target alone vs with the drafter; in line 9 the names and losses move up as chips */}
        {[
          { u: gsmU, nameU: win(T, t.gsmName - 0.6, 0.5), dU: win(T, t.gsm - 0.05, 0.5, ease.pop), y: 318, name: 'GSM8K', a: 82.79, b: 81.88, d: '−0.91', inside: true, chipY: 330 },
          { u: humU, nameU: humU, dU: win(T, t.human - 0.05, 0.5, ease.pop), y: 410, name: 'HumanEval', a: 46.34, b: 42.07, d: '−4.27', inside: false, chipY: 366 },
        ].map((r) => {
          if (r.dU <= 0.01) return null;
          const cu = win(T, t.l9 + 0.1, 0.9, ease.move);
          return (
            <g key={r.name}>
              {r.u > 0.01 && barsA > 0.01 && (
                <g opacity={barsA}>
                  <rect x={BAR_X0} y={r.y} width={r.a * PCT * r.u} height={28} rx={6} fill={BASE_LIT} />
                  <rect x={BAR_X0} y={r.y + 32} width={r.b * PCT * r.u} height={28} rx={6} fill={CODE} />
                  {r.inside && (
                    <g opacity={clamp01(r.u * 2 - 1)}>
                      <Txt x={BAR_X0 + 12} y={r.y + 15} size={22} anchor="start" color={INK} halo={false}>target alone</Txt>
                      <Txt x={BAR_X0 + 12} y={r.y + 47} size={22} anchor="start" color={INK} halo={false}>with drafter</Txt>
                    </g>
                  )}
                  <Txt x={BAR_X0 + r.a * PCT * r.u + 10} y={r.y + 15} size={24} anchor="start" opacity={clamp01(r.u * 2 - 1)}>{`${r.a.toFixed(2)}%`}</Txt>
                  <Txt x={BAR_X0 + r.b * PCT * r.u + 10} y={r.y + 47} size={24} anchor="start" color={CODE_LIT} opacity={clamp01(r.u * 2 - 1)}>{`${r.b.toFixed(2)}%`}</Txt>
                </g>
              )}
              <Txt x={lerp(BAR_X0 - 14, 1036, cu)} y={lerp(r.y + 30, r.chipY, cu)} size={lerp(28, 26, cu)} anchor="end" weight={700} color={cu > 0.5 ? TROUBLE : TEXT} opacity={r.nameU}>
                {r.name}
              </Txt>
              <Txt x={lerp(1100, 1126, cu)} y={lerp(r.y + 30, r.chipY, cu)} size={lerp(52, 28, cu)} anchor="end" weight={800} color={TROUBLE} opacity={r.dU}>
                {r.d}
              </Txt>
            </g>
          );
        })}
        {checkA > 0.01 && (
          <g opacity={checkA}>
            <Txt x={150} y={330} size={28} anchor="start" weight={700}>formal use needs:</Txt>
            {[
              { at: t.eight, text: '≥ 8 prompts', y: 380 },
              { at: t.forced, text: '≥ 1,024 forced tokens', y: 428 },
            ].map((c) => (
              <g key={c.text} opacity={win(T, c.at - 0.05, 0.4)}>
                <rect x={152} y={c.y - 14} width={28} height={28} rx={6} fill="none" stroke={CONCEPT_LIT} strokeWidth={3} />
                <path d={`M ${158} ${c.y} L ${164} ${c.y + 7} L ${175} ${c.y - 7}`} fill="none" stroke={CONCEPT_LIT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={win(T, c.at + 0.3, 0.3)} />
                <Txt x={192} y={c.y} size={26} anchor="start">{c.text}</Txt>
              </g>
            ))}
          </g>
        )}
        {doorExact > 0.01 && (
          <g opacity={doorExact}>
            <path d="M 486 470 L 486 330 Q 486 300 516 300 L 656 300 Q 686 300 686 330 L 686 470" fill="#161c24" stroke={TEXT} strokeWidth={3} />
            <Txt x={586} y={330} size={28} weight={700}>exact</Txt>
            <Txt x={586} y={362} size={22} color={SOFT}>must match target</Txt>
            <Txt x={586} y={404} size={24} opacity={win(T, t.exact + 0.6, 0.4)}>7 of 8 matched</Txt>
            <Stamp x={586} y={446} r={18} kind="fail" scale={win(T, t.exact + 1.0, 0.4, ease.pop)} />
          </g>
        )}
        {doorApprox > 0.01 && (
          <g opacity={doorApprox}>
            <path d="M 704 470 L 704 330 Q 704 300 734 300 L 856 300 Q 886 300 886 330 L 886 470" fill="#161c24" stroke={CODE_LIT} strokeWidth={3} />
            <Txt x={795} y={330} size={28} weight={700} color={CODE_LIT}>approximate</Txt>
            <Txt x={795} y={362} size={22} color={SOFT}>explicit opt-in</Txt>
            <rect x={755} y={400} width={80} height={36} rx={18} fill={switchU > 0.5 ? CODE : '#2a3038'} stroke={CODE_LIT} strokeWidth={2} />
            <circle cx={lerp(773, 817, switchU)} cy={418} r={14} fill={TEXT} />
          </g>
        )}
      </g>
    );
  }

  // ── F: accepted length, then load time ──
  if (face === 5) {
    const without = win(T, t.from - 0.1, 0.9, ease.move);
    const withC = win(T, t.to - 0.1, 0.9, ease.move);
    const gainU = win(T, t.gain - 0.05, 0.5, ease.pop);
    const notU = win(T, t.notFaster - 0.05, 0.5, ease.move);
    const loadA = win(T, t.load - 0.1, 0.8, ease.move);
    const loadB = win(T, t.secs - 0.1, 0.9, ease.move);
    const hand = T * 2.4;
    return (
      <g>
        <Txt x={640} y={98} size={26} color={SOFT} opacity={1 - win(T, t.e10 + 0.1, 0.5)}>formal use: ≥ 8 prompts · ≥ 1,024 forced tokens</Txt>
        <Txt x={MAL_X0} y={164} size={30} anchor="start" opacity={win(T, t.mal - 0.05, 0.5)}>mean accepted length = tokens kept per check</Txt>
        {without > 0.01 && (
          <g>
            <rect x={MAL_X0} y={196} width={5.933 * MAL_K * without} height={50} rx={8} fill={BASE} />
            <Txt x={MAL_X0 + 14} y={222} size={24} anchor="start" color={INK} halo={false} opacity={clamp01(without * 2 - 1)}>without concepts</Txt>
            <Txt x={MAL_X0 + 5.933 * MAL_K * without + 14} y={222} size={48} anchor="start" weight={800} color={BASE_LIT} opacity={clamp01(without * 2 - 1)}>5.933</Txt>
          </g>
        )}
        {withC > 0.01 && (
          <g>
            <rect x={MAL_X0} y={262} width={6.18 * MAL_K * withC} height={50} rx={8} fill={CONCEPT} />
            <Txt x={MAL_X0 + 14} y={288} size={24} anchor="start" color="#eaf7e6" halo={false} opacity={clamp01(withC * 2 - 1)}>with concepts</Txt>
            <Txt x={MAL_X0 + 6.18 * MAL_K * withC + 14} y={288} size={48} anchor="start" weight={800} color={CONCEPT_LIT} opacity={clamp01(withC * 2 - 1)}>6.180</Txt>
          </g>
        )}
        {gainU > 0.01 && (
          <g opacity={gainU}>
            <Txt x={940} y={276} size={44} anchor="start" weight={800} color={CONCEPT_LIT}>+4.17%</Txt>
            <Txt x={940} y={316} size={24} anchor="start" color={CONCEPT_LIT} opacity={win(T, t.perCheck - 0.05, 0.4)}>per check</Txt>
            <Txt x={940} y={346} size={24} anchor="start" color={SOFT} opacity={win(T, t.exactVer - 0.05, 0.4)}>exact verification</Txt>
          </g>
        )}
        {notU > 0.01 && (
          <g opacity={notU}>
            <circle cx={898} cy={404} r={17} fill="none" stroke={TROUBLE} strokeWidth={3} />
            <line x1={898} y1={404} x2={898 + Math.cos(hand) * 12} y2={404 + Math.sin(hand) * 12} stroke={TROUBLE} strokeWidth={3} strokeLinecap="round" />
            <rect x={893} y={381} width={10} height={6} rx={2} fill={TROUBLE} />
            <Txt x={922} y={404} size={27} anchor="start" weight={700} color={TROUBLE}>not 4.17% faster</Txt>
          </g>
        )}
        {loadA > 0.01 && (
          <g opacity={loadA}>
            <Txt x={MAL_X0} y={394} size={24} anchor="start" color={SOFT}>load time</Txt>
            <rect x={MAL_X0} y={414} width={26.05 * LOAD_K * loadA} height={30} rx={6} fill={BASE_LIT} />
            <Txt x={MAL_X0 + 12} y={430} size={22} anchor="start" color={INK} halo={false}>target alone</Txt>
            <Txt x={MAL_X0 + 26.05 * LOAD_K * loadA + 10} y={430} size={24} anchor="start">26.05 s</Txt>
          </g>
        )}
        {loadB > 0.01 && (
          <g>
            <rect x={MAL_X0} y={452} width={26.05 * LOAD_K} height={30} rx={6} fill={BASE_LIT} opacity={loadB} />
            <rect x={MAL_X0 + 26.05 * LOAD_K} y={452} width={14.82 * LOAD_K * loadB} height={30} rx={6} fill={CODE} />
            <Txt x={MAL_X0 + 12} y={468} size={22} anchor="start" color={INK} halo={false} opacity={loadB}>with the draft</Txt>
            <Txt x={MAL_X0 + 40.87 * LOAD_K * Math.max(0.64, loadB) + 10} y={468} size={24} anchor="start" opacity={loadB}>40.87 s</Txt>
            <Txt x={1100} y={460} size={48} anchor="end" weight={800} color={CODE_LIT} opacity={clamp01(loadB * 2 - 1)}>+14.82 s</Txt>
          </g>
        )}
      </g>
    );
  }

  // ── G: each claim beside the check it still needs ──
  const rows = [
    { at: t.l12, text: '4 tokens → 1 concept', kind: 'pass' as const, stampAt: t.oneConcept },
    { at: t.lowerLoss, text: 'lower loss → check the scores', kind: 'approx' as const, stampAt: t.claim },
    { at: t.faster, text: 'faster decoding → check the answers', kind: 'approx' as const, stampAt: t.claim + 0.3 },
  ];
  return (
    <g>
      {rows.map((r, k) => {
        const u = win(T, r.at - 0.05, 0.6, ease.move);
        if (u <= 0.01) return null;
        const y = 170 + k * 112;
        const st = win(T, r.stampAt - 0.05, 0.45, ease.pop);
        const pulse = k > 0 ? bump(T, t.checked + (k - 1) * 0.3, 0.8) : 0;
        return (
          <g key={r.text} opacity={u} transform={`translate(${(1 - u) * 50} 0)`}>
            <rect x={200} y={y - 44} width={880} height={88} rx={18} fill="#161c24" stroke={k === 0 ? CONCEPT_LIT : CODE_LIT} strokeOpacity={0.6 + 0.4 * pulse} strokeWidth={2.5 + 2 * pulse} />
            <Stamp x={258} y={y} r={30} kind={r.kind} scale={st} />
            <Txt x={312} y={y} size={k === 0 ? 40 : 36} anchor="start" weight={700} color={k === 0 ? CONCEPT_LIT : TEXT}>
              {r.text}
            </Txt>
          </g>
        );
      })}
      <Txt x={640} y={498} size={30} color={CODE_LIT} opacity={win(T, t.claim - 0.05, 0.5)}>
        only a claim until checked
      </Txt>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  // which face, and how far through a turn
  let face = 0;
  let sx = 1;
  FLIPS.forEach((at, i) => {
    if (T >= at + FLIP_DUR / 2) face = i + 1;
    const u = (T - at) / FLIP_DUR;
    if (u > 0 && u < 1) sx = Math.max(0.02, Math.abs(Math.cos(Math.PI * u)));
  });
  const cardIn = win(T, 0, 0.5, ease.move);
  const sheen = ((T * 0.11) % 1) * 1.6 - 0.3;
  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-card`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#151b23" />
          <stop offset="1" stopColor="#0d1116" />
        </linearGradient>
        <linearGradient id={`${ID}-rim`} x1="0" y1="0" x2="1" y2="0">
          <stop offset={Math.max(0, sheen - 0.15)} stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset={clamp01(sheen)} stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset={Math.min(1, sheen + 0.15)} stopColor="#ffffff" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={`${ID}-gain`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={CONCEPT_LIT} />
          <stop offset="1" stopColor={CONCEPT} />
        </linearGradient>
      </defs>
      <g transform={`translate(640 0) scale(${sx * (0.96 + 0.04 * cardIn)} 1) translate(-640 0)`} opacity={cardIn}>
        <rect x={124} y={62} width={1032} height={466} rx={30} fill="#000000" opacity={0.35} transform="translate(6 10)" />
        <rect x={124} y={62} width={1032} height={466} rx={30} fill={`url(#${ID}-card)`} stroke={`url(#${ID}-rim)`} strokeWidth={2.5} />
        <g opacity={sx < 0.3 ? sx / 0.3 : 1}>
          <Face T={T} face={face} />
        </g>
      </g>
    </g>
  );
}

export const vizScene = () => scene;

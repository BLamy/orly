// Scaling the Horizon, chapter 4: the honest ledger. All sixteen paired bars of Table 9 tint eleven rose and five
// green; the MLE-Bench-Lite row lifts out and grows into the named gap; then a weighing scale does our rough sum —
// 3B active against 32B, tipped by a tall stack of 45,000 tokens against 4,200 until it levels; the ledger returns.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BarKey,
  BarPair,
  CastDefs,
  Check,
  Cross,
  EIGHT,
  GOLD,
  Glow,
  LOSS,
  MUTED,
  ORANGE,
  ORANGE_LIT,
  SIXTEEN,
  SLATE_DEEP,
  SLATE_LIT,
  TEXT,
  TreeIcon,
  Txt,
  WIN,
  bump,
  clamp01,
  fmt1,
  lerp,
  popIn,
  smooth,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'arxiv-small-giants-4';
const D = voice.duration;

const T = {
  naming: voice.on(0, 'naming'),
  lead: voice.on(0, 'lead'),
  eleven: voice.on(0, 'eleven'),
  sixteen: voice.on(0, 'sixteen'),
  scientific: voice.on(0, 'scientific'),
  web: voice.on(0, 'web'),
  authors: voice.on(1, 'authors'),
  gap1: voice.on(1, 'gap'),
  stable: voice.on(1, 'stable'),
  remembered: voice.on(1, 'remembered'),
  noRepeated: voice.on(1, 'no repeated'),
  harness: voice.on(2, 'harness'),
  retries: voice.on(2, 'retries'),
  coherence: voice.on(2, 'coherence'),
  hard: voice.on(2, 'hard'),
  horizon: voice.on(2, 'horizon'),
  free: voice.on(2, 'free'),
  economics: voice.on(3, 'economics'),
  caveat: voice.on(3, 'caveat'),
  noCost: voice.on(3, 'no cost'),
  paperWord: voice.on(3, 'the paper'),
  arithmetic: voice.on(3, 'arithmetic'),
  ours: voice.on(3, 'ours'),
  publicSizes: voice.on(3, 'public'),
  compute: voice.on(4, 'compute'),
  threeB: voice.on(4, 'three billion'),
  thirtyTwo: voice.on(4, 'thirty two'),
  kimi: voice.on(4, 'kimi'),
  elevenTimes: voice.on(4, 'eleven'),
  k45: voice.on(4, 'forty five thousand'),
  k42: voice.on(4, 'forty two hundred'),
  perToken: voice.on(5, 'per token'),
  elevenOne: voice.on(5, 'eleven'),
  prices: voice.on(5, 'prices'),
  paper5: voice.on(5, 'the paper'),
  h200: voice.on(5, 'h200'),
  twelve: voice.on(5, 'twelve'),
  ledger: voice.on(6, 'ledger'),
  fourWins: voice.on(6, 'four wins'),
  fourLosses: voice.on(6, 'four losses'),
  named: voice.on(6, 'named'),
  coh6: voice.on(6, 'coherence'),
  noPrice: voice.on(6, 'no price'),
};

// ───────────────────────── the sixteen-row ledger ─────────────────────────
const L16 = { x0: 420, perUnit: 5.6, y0: 112, pitch: 24.5, h: 9 };
const INCH1 = new Set(EIGHT.map((r) => r.name));
const LOSS_ORDER = SIXTEEN.map((r, i) => ({ r, i })).filter(({ r }) => r.a < r.g);
const tintAt16 = (i: number) => {
  const k = LOSS_ORDER.findIndex((x) => x.i === i);
  if (k >= 0) return T.lead - 0.1 + k * 0.17;
  return T.sixteen + 0.1; // the five wins together, once the eleven are counted
};
const MLE = SIXTEEN.findIndex((r) => r.name === 'MLE-Bench-Lite');
const SCI = SIXTEEN.findIndex((r) => r.name === 'SciCode');
const BRW = SIXTEEN.findIndex((r) => r.name === 'BrowseComp');

// the big MLE row
const BIG = { x0: 200, perUnit: 7.6, y: 241, h: 54, gap: 10 };

// the scale
const PIVOT = { x: 640, y: 236 };
const ARM = 290;
const STRING = 120;

// the closing ledger: chapter one's eight, plus the named gap
const L8 = { x0: 410, perUnit: 5.6, y0: 110, pitch: 40, h: 13 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────
function Target({ x, y, lit }: { x: number; y: number; lit: number }) {
  return (
    <g>
      {[30, 20, 10].map((r, i) => (
        <circle key={r} cx={x} cy={y} r={r} fill={i % 2 ? '#1b1410' : lit > 0.3 ? ORANGE : '#8a5a33'} stroke={ORANGE_LIT} strokeWidth={2} />
      ))}
      <circle cx={x} cy={y} r={3} fill="#fff" />
    </g>
  );
}
function Notebook({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 24} y={y - 30} width={48} height={60} rx={6} fill="#1d1812" stroke={ORANGE} strokeWidth={2.5} />
      <rect x={x - 24} y={y - 30} width={8} height={60} rx={3} fill={ORANGE} />
      {[0, 1, 2].map((i) => (
        <line key={i} x1={x - 10} x2={x + 16} y1={y - 14 + i * 13} y2={y - 14 + i * 13} stroke="#c9b69c" strokeWidth={3} strokeLinecap="round" />
      ))}
    </g>
  );
}
function NoRepeats({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <Cross x={x - 14} y={y - 6} s={18} w={4} opacity={0.6} />
      <Cross x={x + 6} y={y + 4} s={18} w={4} opacity={0.6} />
      <Cross x={x + 26} y={y + 14} s={18} w={4} opacity={0.6} />
      <circle cx={x + 6} cy={y + 4} r={32} fill="none" stroke={TEXT} strokeWidth={3} />
      <line x1={x - 17} y1={y + 27} x2={x + 29} y2={y - 19} stroke={TEXT} strokeWidth={3} />
    </g>
  );
}
function PriceTag({ x, y, k = 1, text, o = 1, crossed = 0 }: { x: number; y: number; k?: number; text: string; o?: number; crossed?: number }) {
  if (o <= 0.003) return null;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${k})`}>
      <path d="M-70,-30 L44,-30 L74,0 L44,30 L-70,30 Q-78,30 -78,22 L-78,-22 Q-78,-30 -70,-30 Z" fill="#20283a" stroke="#c7d2e3" strokeWidth={2.5} />
      <circle cx={46} cy={0} r={6} fill="#0b0d12" stroke="#c7d2e3" strokeWidth={2} />
      {text && (
        <Txt x={-16} y={11} size={30} weight={800} halo={false}>
          {text}
        </Txt>
      )}
      {crossed > 0 && <Cross x={0} y={0} s={84 * Math.min(1.1, crossed)} w={8} />}
    </g>
  );
}

// ───────────────────────── the picture ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);

  // ── phases ──
  const lift = win(t, T.authors - 0.2, 1.0); // the MLE row lifts out, the rest fold away
  const bigOut = win(t, T.economics - 0.6, 0.6);
  const scaleOn = win(t, T.arithmetic - 0.05, 0.7) * (1 - win(t, T.ledger - 0.4, 0.6));
  const aside = win(t, T.paper5 - 0.6, 0.9);
  const endLedger = win(t, T.ledger - 0.1, 0.9);

  // ── tally of the sixteen ──
  const lossCount = LOSS_ORDER.filter(({ i }) => t >= tintAt16(i)).length;
  const winsShown = t >= T.sixteen + 0.1;

  // ── the scale's physics: weight on each pan = active parameters × tokens ──
  const leftStack = win(t, T.k45 - 0.05, 1.6) * (1 - 0); // up to 45,000 tokens
  const rightStack = win(t, T.k42 - 0.05, 0.9);
  const weightsIn = win(t, T.threeB - 0.05, 0.6);
  const giantIn = win(t, T.thirtyTwo - 0.05, 0.6);
  const L = 3 * (1 + 44999 * leftStack) * weightsIn;
  const R = 32 * (1 + 4199 * rightStack) * giantIn;
  const imbalance = L + R > 0 ? (R - L) / (R + L) : 0;
  const tilt = 0.16 * Math.tanh(imbalance * 3) + 0.03 * Math.sin(t * 1.4) * (1 - Math.max(weightsIn, giantIn));
  const beamL = { x: PIVOT.x - Math.cos(tilt) * ARM, y: PIVOT.y - Math.sin(tilt) * ARM };
  const beamR = { x: PIVOT.x + Math.cos(tilt) * ARM, y: PIVOT.y + Math.sin(tilt) * ARM };
  const panL = { x: beamL.x, y: beamL.y + STRING };
  const panR = { x: beamR.x, y: beamR.y + STRING };

  const asideT = `translate(${lerp(0, -170, aside)},${lerp(0, 30, aside)}) translate(640,300) scale(${lerp(1, 0.8, aside)}) translate(-640,-300)`;

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ───── the key, for every bar in this chapter ───── */}
      <BarKey x={80} y={58} giant="best of Kimi-K2.6, DSV4-Pro, GPT-5.5" opacity={win(t, 0.1, 0.5) * (1 - win(t, T.economics - 0.6, 0.5)) + endLedger} />

      {/* ───── line 0: the sixteen rows ───── */}
      {lift < 0.999 && (
        <g>
          <line x1={L16.x0} x2={L16.x0} y1={L16.y0 - 16} y2={L16.y0 + 15 * L16.pitch + 16} stroke="#8f9bb0" strokeWidth={2} opacity={(1 - lift) * win(t, 0.1, 0.4)} />
          <line x1={L16.x0 + 100 * L16.perUnit} x2={L16.x0 + 100 * L16.perUnit} y1={L16.y0 - 16} y2={L16.y0 + 15 * L16.pitch + 16} stroke="#5d6679" strokeWidth={1.5} strokeDasharray="4 6" opacity={(1 - lift) * 0.8 * win(t, 0.1, 0.4)} />
          {SIXTEEN.map((row, i) => {
            const old = INCH1.has(row.name);
            const grow = old ? win(t, 0.15 + i * 0.05, 0.6) : win(t, T.naming - 0.05 + i * 0.06, 0.8);
            if (grow <= 0.001) return null;
            const isMLE = i === MLE;
            if (isMLE && lift > 0.001) return null; // drawn as the big row
            const y = L16.y0 + i * L16.pitch;
            const tint = win(t, tintAt16(i) - 0.05, 0.3);
            const isWin = row.a > row.g;
            const col = isWin ? WIN : LOSS;
            const pulse = i === SCI ? bump(t, T.scientific + 0.5, 1.0) : i === BRW ? bump(t, T.web + 0.5, 1.0) : 0;
            const fold = 1 - lift;
            return (
              <g key={row.name} opacity={fold} transform={`translate(0,${y}) scale(1,${Math.max(0.02, fold)}) translate(0,${-y})`}>
                <rect x={i === SCI || i === BRW ? 60 : L16.x0 - 12} y={y - 11.5} width={i === SCI || i === BRW ? 960 : 1020 - L16.x0 + 12} height={23} rx={6} fill={col} opacity={tint * (0.13 + pulse * 0.25)} />
                <BarPair uid={UID} x0={L16.x0} y={y} perUnit={L16.perUnit} row={row} grow={grow} h={L16.h} gap={1.5} />
                {isWin ? <Check x={1000} y={y} s={14} w={3} opacity={tint} /> : <Cross x={1000} y={y} s={11} w={3} opacity={tint} />}
              </g>
            );
          })}
          {/* the two rows the voice names */}
          {[
            { i: SCI, at: T.scientific },
            { i: BRW, at: T.web },
          ].map(({ i, at }) => {
            const row = SIXTEEN[i];
            const o = win(t, at - 0.05, 0.4) * (1 - lift);
            if (o <= 0) return null;
            const y = L16.y0 + i * L16.pitch;
            return (
              <text key={i} x={80} y={y + 8} fontSize={22} fontFamily={ui} fontWeight={700} fill={TEXT} stroke="rgba(6,8,12,0.9)" strokeWidth={3} paintOrder="stroke" opacity={o}>
                {row.name}
                <tspan x={262} fill={ORANGE_LIT} fontWeight={800}>
                  {fmt1(row.a)}
                </tspan>
                <tspan x={326} fill={SLATE_LIT} fontWeight={800}>
                  {fmt1(row.g)}
                </tspan>
              </text>
            );
          })}
          <text x={80} y={330} fontSize={26} fontFamily={ui} fontWeight={700} fill={TEXT} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke" opacity={win(t, T.naming, 0.5) * (1 - lift)}>
            <tspan fontSize={72} fontWeight={800}>
              16
            </tspan>
            <tspan x={80} dy={36}>
              benchmarks
            </tspan>
          </text>
        </g>
      )}
      {/* the tally: big beside the ledger, then small in the corner while the gap is discussed */}
      {lossCount > 0 && t < voice.at(2) + 0.6 && (() => {
        const u = lift;
        const o = 1 - win(t, voice.end(1) + 0.3, 0.5);
        return (
          <g opacity={o}>
            <text x={lerp(1060, 1220, u)} y={lerp(250, 100, u)} textAnchor={u > 0.5 ? 'end' : 'start'} fontSize={lerp(28, 22, u)} fontFamily={ui} fontWeight={800} fill={LOSS} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke">
              {u < 0.5 ? (
                <>
                  <tspan fontSize={96}>{lossCount}</tspan>
                  <tspan dx={6} fill={TEXT} fontWeight={600}>
                    losses
                  </tspan>
                </>
              ) : (
                <>
                  {'all 16: 11 losses'}
                  <tspan fill={TEXT} fontWeight={600}>
                    {' · '}
                  </tspan>
                  <tspan fill={WIN}>5 wins</tspan>
                </>
              )}
            </text>
            {winsShown && u < 0.5 && (
              <text x={1060} y={400} fontSize={28} fontFamily={ui} fontWeight={800} fill={WIN} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke" opacity={win(t, T.sixteen + 0.1, 0.4) * (1 - u * 2)}>
                <tspan fontSize={96}>5</tspan>
                <tspan dx={6} fill={TEXT} fontWeight={600}>
                  wins
                </tspan>
              </text>
            )}
          </g>
        );
      })()}

      {/* ───── lines 1–2: the MLE row, large ───── */}
      {t > T.authors - 0.3 && bigOut < 0.999 && (() => {
        const row = SIXTEEN[MLE];
        const y0 = L16.y0 + MLE * L16.pitch;
        const x0 = lerp(L16.x0, BIG.x0, lift);
        const pu = lerp(L16.perUnit, BIG.perUnit, lift);
        const h = lerp(L16.h, BIG.h, lift);
        const yc = lerp(y0, BIG.y, lift);
        const gapU = win(t, T.coherence - 0.05, 0.8);
        const xa = x0 + row.a * pu;
        const xg = x0 + row.g * pu;
        const ya = yc - h - BIG.gap / 2 * lift;
        const yg = yc + BIG.gap / 2 * lift;
        const icons = [
          { x: 290, at: T.stable, label: 'stable goal', el: <Target x={290} y={430} lit={1} /> },
          { x: 560, at: T.remembered, label: 'remembered decisions', el: <Notebook x={560} y={430} /> },
          { x: 850, at: T.noRepeated, label: 'no repeated trials', el: <NoRepeats x={844} y={426} /> },
        ];
        const coh = win(t, T.coherence - 0.05, 0.6);
        return (
          <g opacity={1 - bigOut} transform={`translate(0,${bigOut * 30})`}>
            <rect x={x0} y={ya} width={row.a * pu} height={h} rx={8} fill={`url(#${UID}-barA)`} />
            <rect x={x0} y={yg} width={row.g * pu} height={h} rx={8} fill={`url(#${UID}-barG)`} />
            {/* the gap */}
            {gapU > 0 && (
              <g opacity={gapU}>
                <rect x={xa} y={ya} width={(xg - xa) * gapU} height={h} rx={8} fill={LOSS} opacity={0.14} stroke={LOSS} strokeWidth={2.5} strokeDasharray="8 6" />
                <Txt x={(xa + xg) / 2} y={ya + h / 2 + 12} size={34} weight={800} color={LOSS}>
                  gap
                </Txt>
              </g>
            )}
            <Txt x={xa - 14} y={ya + h / 2 + 14} size={40} anchor="end" weight={800} color="#2a1503" halo={false} opacity={smooth((lift - 0.6) / 0.4)}>
              {fmt1(row.a)}
            </Txt>
            <Txt x={xg - 14} y={yg + h / 2 + 14} size={40} anchor="end" weight={800} color={SLATE_DEEP} halo={false} opacity={smooth((lift - 0.6) / 0.4)}>
              {fmt1(row.g)}
            </Txt>
            <Txt x={xg + 18} y={yg + h / 2 + 10} size={28} anchor="start" weight={700} color={SLATE_LIT} opacity={smooth((lift - 0.6) / 0.4)}>
              GPT-5.5
            </Txt>
            <Txt x={BIG.x0} y={BIG.y - BIG.h - 30} size={36} anchor="start" weight={800} opacity={smooth((lift - 0.5) / 0.5)}>
              MLE-Bench-Lite
            </Txt>
            <Txt x={BIG.x0} y={346} size={22} anchor="start" italic weight={500} color={MUTED} opacity={win(t, T.gap1 - 0.05, 0.4)}>
              the paper&apos;s reason, not a measurement
            </Txt>
            {/* coherence: what the three demands add up to */}
            {coh > 0 && (
              <g opacity={coh}>
                <rect x={180} y={384} width={810} height={134} rx={18} fill="none" stroke={ORANGE_LIT} strokeWidth={2} strokeDasharray="6 6" />
                <rect x={500} y={370} width={140} height={30} rx={8} fill="#0b0d12" />
                <Txt x={570} y={394} size={26} weight={800} color={ORANGE_LIT}>
                  coherence
                </Txt>
              </g>
            )}
            {icons.map((ic, k) => {
              const u = popIn(t, ic.at - 0.05, 0.5);
              if (u <= 0) return null;
              const fray = win(t, T.hard - 0.05, 0.6) * bump(t, T.hard + 0.6, 1.4);
              return (
                <g key={k}>
                  <g transform={`translate(${ic.x},430) scale(${u}) rotate(${fray * Math.sin(t * 20 + k) * 8}) translate(${-ic.x},-430)`}>{ic.el}</g>
                  <Txt x={ic.x} y={496} size={26} opacity={clamp01(u)}>
                    {ic.label}
                  </Txt>
                </g>
              );
            })}
            {/* retries and receipts */}
            {(() => {
              const u = popIn(t, T.retries - 0.05, 0.6);
              if (u <= 0) return null;
              return (
                <g>
                  <TreeIcon uid={UID} x={1110} y={412} k={1.4 * u} />
                  <Txt x={1110} y={500} size={26} opacity={clamp01(u)}>
                    retries + receipts
                  </Txt>
                </g>
              );
            })()}
            <PriceTag x={1090} y={176} text="free" o={win(t, T.free - 0.05, 0.4)} crossed={popIn(t, T.free + 0.35, 0.4)} />
          </g>
        );
      })()}

      {/* ───── line 3: the paper, searched for a cost analysis ───── */}
      {(() => {
        const o = popIn(t, T.economics - 0.05, 0.6);
        const out = win(t, T.arithmetic - 0.1, 0.6);
        if (o <= 0 || out >= 1) return null;
        const scan = win(t, T.paperWord - 0.05, 1.0);
        const stamp = popIn(t, T.noCost - 0.05, 0.45);
        return (
          <g opacity={1 - out} transform={`translate(640,330) scale(${Math.min(1.05, o) * (1 - out * 0.4)}) translate(-640,-330)`}>
            <rect x={540} y={196} width={200} height={268} rx={10} fill="#e9eef5" />
            <rect x={540} y={196} width={200} height={268} rx={10} fill={`url(#${UID}-sheen)`} opacity={0.5} />
            <rect x={562} y={220} width={156} height={14} rx={4} fill="#3c4658" />
            {Array.from({ length: 9 }, (_, k) => (
              <rect key={k} x={562} y={252 + k * 21} width={k % 3 === 2 ? 98 : 156} height={8} rx={3} fill="#9aa5b6" />
            ))}
            {scan > 0 && scan < 1 && <rect x={548} y={210 + scan * 240} width={184} height={6} rx={3} fill={ORANGE_LIT} opacity={0.9} />}
            {stamp > 0 && (
              <g transform={`translate(640,330) rotate(-12) scale(${Math.min(1.1, stamp)})`}>
                <rect x={-128} y={-28} width={256} height={56} rx={10} fill="rgba(30,10,14,0.85)" stroke={LOSS} strokeWidth={5} />
                <Txt x={0} y={9} size={26} weight={800} color={LOSS} halo={false}>
                  no cost analysis
                </Txt>
              </g>
            )}
            <Txt x={640} y={498} size={24} weight={600} color={MUTED} opacity={win(t, T.paperWord - 0.05, 0.4)}>
              the paper
            </Txt>
          </g>
        );
      })()}

      {/* ───── line 3: the caveat ───── */}
      {(() => {
        const unroll = win(t, T.caveat - 0.05, 0.8);
        const o = 1 - win(t, T.compute - 0.4, 0.5);
        if (unroll <= 0 || o <= 0) return null;
        const w = 720 * unroll;
        return (
          <g opacity={o}>
            <rect x={640 - w / 2} y={86} width={w} height={64} rx={12} fill="#2a1418" stroke={LOSS} strokeWidth={2.5} />
            <Txt x={640} y={129} size={30} weight={800} color="#ffd9df" opacity={smooth((unroll - 0.6) / 0.4)}>
              {t < T.noCost - 0.05 ? 'caveat' : 'caveat: no cost analysis in the paper'}
            </Txt>
          </g>
        );
      })()}

      {/* ───── lines 3–5: the scale ───── */}
      {scaleOn > 0.01 && (
        <g opacity={scaleOn} transform={asideT}>
          {/* stand */}
          <path d={`M${PIVOT.x - 70},${492} L${PIVOT.x + 70},${492} L${PIVOT.x + 16},${470} L${PIVOT.x - 16},${470} Z`} fill="#39425a" />
          <rect x={PIVOT.x - 7} y={PIVOT.y} width={14} height={472 - PIVOT.y} rx={5} fill="#5b6782" />
          {/* beam */}
          <line x1={beamL.x} y1={beamL.y} x2={beamR.x} y2={beamR.y} stroke="#c3cee0" strokeWidth={10} strokeLinecap="round" />
          <circle cx={PIVOT.x} cy={PIVOT.y} r={13} fill="#e7edf6" stroke="#5b6782" strokeWidth={3} />
          {[panL, panR].map((p, i) => (
            <g key={i}>
              <line x1={i ? beamR.x : beamL.x} y1={i ? beamR.y : beamL.y} x2={p.x - 96} y2={p.y} stroke="#8f9bb0" strokeWidth={2} />
              <line x1={i ? beamR.x : beamL.x} y1={i ? beamR.y : beamL.y} x2={p.x + 96} y2={p.y} stroke="#8f9bb0" strokeWidth={2} />
              <path d={`M${p.x - 110},${p.y} Q${p.x},${p.y + 34} ${p.x + 110},${p.y} Z`} fill="#c3cee0" />
            </g>
          ))}
          {/* the weights: active parameters, area to scale */}
          {weightsIn > 0 && (
            <g>
              <Glow uid={UID} x={panL.x - 40} y={panL.y - 22} r={46} color={ORANGE} opacity={weightsIn} />
              <circle cx={panL.x - 40} cy={panL.y - 22} r={22 * weightsIn} fill={`url(#${UID}-agent)`} stroke="#fff7ee" strokeWidth={2.5} />
            </g>
          )}
          {giantIn > 0 && <circle cx={panR.x - 28} cy={panR.y - 72 * giantIn + 2} r={72 * giantIn} fill={`url(#${UID}-giant)`} stroke={SLATE_LIT} strokeWidth={2.5} />}
          {/* token stacks: height to scale, 200px for 45,000 */}
          {leftStack > 0 && (
            <g>
              {Array.from({ length: 20 }, (_, k) => {
                const hh = 8;
                const top = panL.y - 2 - (k + 1) * hh;
                if (k / 20 > leftStack) return null;
                return <rect key={k} x={panL.x + 22} y={top} width={58} height={hh - 1.5} rx={2.5} fill={k % 2 ? ORANGE : ORANGE_LIT} />;
              })}
            </g>
          )}
          {rightStack > 0 && <rect x={panR.x + 52} y={panR.y - 2 - 15 * rightStack} width={42} height={15 * rightStack} rx={2.5} fill={SLATE_LIT} />}
          {/* names and numbers */}
          <Txt x={panL.x} y={panL.y + 62} size={28} weight={800} color={ORANGE_LIT} opacity={weightsIn}>
            3B active
          </Txt>
          <Txt x={panR.x} y={panR.y + 62} size={28} weight={800} color={SLATE_LIT} opacity={giantIn}>
            32B active
          </Txt>
          <Txt x={panR.x} y={panR.y + 94} size={24} weight={600} opacity={win(t, T.kimi - 0.05, 0.4)}>
            Kimi K2 class
          </Txt>
          <Txt x={panL.x + 51} y={panL.y - 2 - 160 * leftStack - 14} size={28} weight={800} color={ORANGE_LIT} opacity={win(t, T.k45 - 0.05, 0.4)}>
            45,000 tokens
          </Txt>
          <Txt x={panR.x + 104} y={panR.y - 10} size={28} anchor="start" weight={800} color={SLATE_LIT} opacity={win(t, T.k42 - 0.05, 0.4)}>
            ≈ 4,200
          </Txt>
          <Txt x={PIVOT.x} y={PIVOT.y - 92} size={40} weight={800} opacity={win(t, T.elevenTimes - 0.05, 0.4) * (1 - win(t, T.elevenOne - 0.05, 0.4))}>
            32 ÷ 3 ≈ 10.7
          </Txt>
          <text x={PIVOT.x} y={PIVOT.y - 92} textAnchor="middle" fontSize={30} fontFamily={ui} fontWeight={800} fill={TEXT} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke" opacity={win(t, T.elevenOne - 0.05, 0.4)}>
            <tspan fontSize={56} fill={GOLD}>
              ≈ 11 : 1
            </tspan>
            <tspan dx={12}>per token</tspan>
          </text>
          <Txt x={PIVOT.x} y={540} size={26} italic weight={500} color={MUTED} opacity={win(t, T.ours - 0.05, 0.5)}>
            our rough sum
          </Txt>
          <Txt x={PIVOT.x} y={572} size={24} weight={500} color={MUTED} opacity={win(t, T.publicSizes - 0.05, 0.5) * (1 - aside)}>
            sizes from public model pages
          </Txt>
        </g>
      )}

      {/* ───── line 5: no price, and the nearest figure ───── */}
      {aside > 0.01 && scaleOn > 0.01 && (
        <g opacity={scaleOn}>
          <PriceTag x={1080} y={150} text="?" o={win(t, T.paper5 - 0.05, 0.5)} />
          <Txt x={1080} y={218} size={24} opacity={win(t, T.paper5 - 0.05, 0.4)}>
            the paper prices no run
          </Txt>
          {(() => {
            const u = popIn(t, T.h200 - 0.05, 0.5);
            if (u <= 0) return null;
            const sweep = win(t, T.twelve - 0.05, 1.3);
            const a = -Math.PI / 2 + sweep * Math.PI * 2;
            return (
              <g>
                <g transform={`translate(1010,330) scale(${u}) translate(-1010,-330)`}>
                  <rect x={950} y={296} width={120} height={70} rx={8} fill="#1c2433" stroke="#9fb0c8" strokeWidth={2.5} />
                  {[0, 1, 2, 3, 4, 5].map((k) => (
                    <line key={k} x1={962 + k * 8} x2={962 + k * 8} y1={306} y2={356} stroke="#56627a" strokeWidth={3} />
                  ))}
                  <Txt x={1036} y={340} size={24} weight={800} halo={false}>
                    H200
                  </Txt>
                </g>
                <g opacity={win(t, T.twelve - 0.05, 0.4)}>
                  <circle cx={1160} cy={330} r={42} fill="#151b27" stroke="#c7d2e3" strokeWidth={3} />
                  {Array.from({ length: 12 }, (_, k) => {
                    const b = (k / 12) * Math.PI * 2;
                    return <line key={k} x1={1160 + Math.cos(b) * 34} y1={330 + Math.sin(b) * 34} x2={1160 + Math.cos(b) * 39} y2={330 + Math.sin(b) * 39} stroke="#9fb0c8" strokeWidth={2} />;
                  })}
                  <path d={`M1160,330 L1160,${330 - 36} A36,36 0 ${sweep > 0.5 ? 1 : 0} 1 ${1160 + Math.cos(a) * 36},${330 + Math.sin(a) * 36} Z`} fill={ORANGE} opacity={0.35} />
                  <line x1={1160} y1={330} x2={1160 + Math.cos(a) * 32} y2={330 + Math.sin(a) * 32} stroke={ORANGE_LIT} strokeWidth={4} strokeLinecap="round" />
                </g>
                <Txt x={1085} y={414} size={26} weight={700}>
                  1 H200 · 12-hour budget
                </Txt>
                <Txt x={1085} y={446} size={22} italic weight={500} color={MUTED} opacity={win(t, T.twelve + 0.6, 0.5)}>
                  a limit, not a price
                </Txt>
              </g>
            );
          })()}
        </g>
      )}

      {/* ───── line 6: the ledger, tallied ───── */}
      {endLedger > 0.01 && (
        <g opacity={endLedger}>
          <line x1={L8.x0} x2={L8.x0} y1={L8.y0 - 22} y2={L8.y0 + 7 * L8.pitch + 22} stroke="#8f9bb0" strokeWidth={2} />
          {EIGHT.map((row, i) => {
            const y = L8.y0 + i * L8.pitch + (i >= 4 ? 18 : 0);
            const isWin = row.a > row.g;
            const tint = win(t, (isWin ? T.fourWins : T.fourLosses) - 0.05 + (i % 4) * 0.08, 0.4);
            const col = isWin ? WIN : LOSS;
            return (
              <g key={row.name}>
                <rect x={60} y={y - 18} width={940} height={36} rx={8} fill={col} opacity={tint * 0.14} />
                <BarPair uid={UID} x0={L8.x0} y={y} perUnit={L8.perUnit} row={row} grow={win(t, T.ledger + i * 0.06, 0.6)} h={L8.h} gap={2} />
                <Txt x={80} y={y + 8} size={22} anchor="start" weight={600}>
                  {row.name}
                </Txt>
                {isWin ? <Check x={980} y={y} s={18} opacity={tint} /> : <Cross x={980} y={y} s={14} opacity={tint} />}
              </g>
            );
          })}
          {/* the named gap comes in from outside the eight */}
          {(() => {
            const u = win(t, T.named - 0.1, 0.9);
            if (u <= 0) return null;
            const row = SIXTEEN[MLE];
            const y = lerp(560, 470, u);
            const ring = win(t, T.coh6 - 0.05, 0.8);
            return (
              <g opacity={clamp01(u * 1.5)}>
                <text x={80} y={y + 8} fontSize={22} fontFamily={ui} fontWeight={700} fill={TEXT} stroke="rgba(6,8,12,0.9)" strokeWidth={3} paintOrder="stroke">
                  {row.name}
                  <tspan x={262} fill={ORANGE_LIT} fontWeight={800}>
                    {fmt1(row.a)}
                  </tspan>
                  <tspan x={326} fill={SLATE_LIT} fontWeight={800}>
                    {fmt1(row.g)}
                  </tspan>
                </text>
                <BarPair uid={UID} x0={L8.x0} y={y} perUnit={L8.perUnit} row={row} h={L8.h} gap={2} />
                <rect x={62} y={y - 26} width={1150 - 62} height={52} rx={26} fill="none" stroke={LOSS} strokeWidth={3} pathLength={1} strokeDasharray={`${ring} 1`} />
                <Txt x={1000} y={y + 9} size={24} weight={700} color={LOSS} anchor="middle" opacity={ring}>
                  named gap
                </Txt>
              </g>
            );
          })()}
          {/* tally */}
          <text x={1040} y={L8.y0 + 1.5 * L8.pitch + 30} fontSize={28} fontFamily={ui} fontWeight={800} fill={WIN} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke" opacity={win(t, T.fourWins - 0.05, 0.4)}>
            <tspan fontSize={80}>4</tspan>
            <tspan dx={6} fill={TEXT} fontWeight={600}>
              wins
            </tspan>
          </text>
          <text x={1040} y={L8.y0 + 5.5 * L8.pitch + 18 + 30} fontSize={28} fontFamily={ui} fontWeight={800} fill={LOSS} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke" opacity={win(t, T.fourLosses - 0.05, 0.4)}>
            <tspan fontSize={80}>4</tspan>
            <tspan dx={6} fill={TEXT} fontWeight={600}>
              losses
            </tspan>
          </text>
          <Txt x={1220} y={66} size={22} anchor="end" weight={600} color={MUTED} opacity={win(t, T.fourLosses + 0.8, 0.5)}>
            all 16: 5 wins · 11 losses
          </Txt>
          {/* no price */}
          <PriceTag x={1160} y={548} k={0.7} text="" o={win(t, T.noPrice - 0.05, 0.5)} />
          <Txt x={1092} y={555} size={22} anchor="end" weight={600} opacity={win(t, T.noPrice - 0.05, 0.5)}>
            no price in the paper · nearest: 1 H200, 12 hours
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

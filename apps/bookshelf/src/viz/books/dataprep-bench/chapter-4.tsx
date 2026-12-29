// Proving Training Data, chapter 4: a score becomes a dot on a plot; paired with accuracy, fitted, ranked, and
// finally folded into six bars of DAS correlation, one per domain.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { CastDefs, Dust, FONT, Label, P, Stamp, clamp01, lerp, makeCloud, tilePath } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'dataprep-bench-4';

// ---------------------------------------------------------------- the plot
const X0 = 220; // the accuracy axis, at score 0
const SX = 760;
const Y0 = 470; // the score axis, at accuracy 0
const SY = 340;
const RX = 1010; // words on the right
const px = (s: number) => X0 + s * SX;
const py = (a: number) => Y0 - a * SY;

// an example pool: made-up names and values
const POOL = [
  { n: 'A', s: 0.12, a: 0.22 },
  { n: 'B', s: 0.22, a: 0.18 },
  { n: 'C', s: 0.33, a: 0.35 },
  { n: 'D', s: 0.41, a: 0.3 },
  { n: 'E', s: 0.52, a: 0.48 },
  { n: 'F', s: 0.6, a: 0.62 },
  { n: 'G', s: 0.71, a: 0.55 },
  { n: 'H', s: 0.8, a: 0.74 },
  { n: 'I', s: 0.9, a: 0.8 },
];
const NP = POOL.length;
const FIRST = 4; // the dot the cloud collapses into (E)
const PAIR = 5; // the dot that is circled (F)
const rankOf = (vals: number[]) => vals.map((v) => vals.filter((w) => w < v).length + 1);
const RANK_S = rankOf(POOL.map((d) => d.s));
const RANK_A = rankOf(POOL.map((d) => d.a));
const rx = (r: number) => 0.18 + ((r - 1) / (NP - 1)) * 0.74;
// least-squares line (np.polyfit(metrics, accuracies, 1))
const FIT = (() => {
  const ms = POOL.reduce((t, d) => t + d.s, 0) / NP;
  const ma = POOL.reduce((t, d) => t + d.a, 0) / NP;
  const cov = POOL.reduce((t, d) => t + (d.s - ms) * (d.a - ma), 0);
  const vs = POOL.reduce((t, d) => t + (d.s - ms) ** 2, 0);
  const slope = cov / vs;
  return { slope, intercept: ma - slope * ms };
})();
const fitA = (s: number) => FIT.intercept + FIT.slope * s;

// DAS average Pearson r over three models (Tables 6 and 7)
// o: the best of the other metrics in that domain
const BARS = [
  { n: 'math', r: 0.86, o: 0.79 },
  { n: 'medicine', r: 0.77, o: 0.65 },
  { n: 'science', r: 0.72, o: 0.72 },
  { n: 'general', r: 0.68, o: 0.59 },
  { n: 'law', r: 0.36, o: 0.52 },
  { n: 'finance', r: 0.18, o: 0.67 },
];
const BX = (i: number) => 290 + i * 132;
const BW = 86;
const LIT = ['math', 'science', 'medicine'];
const WEAK = ['finance', 'law'];

// the last chapter's candidate cloud, collapsing into one dot
const CLOUD = makeCloud(42, 70, 260, 170);
const CLOUD_C = { x: 640, y: 290 };

// four steps of the book, for the closing row
const STEPS_X = [230, 500, 780, 1050];
const STEP_Y = 260;

// ---------------------------------------------------------------- timing
const T = {
  score: voice.on(0, 'data-quality score'),
  hypo: voice.on(0, 'only a hypothesis'),
  travel: voice.on(0, 'high scores reliably travel'),
  named: voice.on(1, 'every named dataset'),
  pool: voice.on(1, 'one candidate pool at a time'),
  matched: voice.on(2, 'matched'),
  sameName: voice.on(2, 'stored under the same dataset name'),
  pair: voice.on(2, 'The pair is the unit of evidence'),
  pearson: voice.at(3),
  line: voice.on(3, 'straight-line relationship'),
  spearman: voice.at(4),
  spacing: voice.on(4, 'ignores spacing'),
  ranking: voice.on(4, 'ranking order agrees'),
  fit: voice.on(5, 'A linear fit'),
  slope: voice.on(5, 'slope'),
  intercept: voice.on(5, 'intercept'),
  six: voice.on(6, 'Across the six domains'),
  das: voice.on(6, 'Distributional Alignment Score'),
  four: voice.on(6, 'leads or ties'),
  above: voice.on(7, 'above point seven'),
  litAt: [voice.on(7, 'math'), voice.on(7, 'science'), voice.on(7, 'medical')],
  sameTime: voice.on(7, 'at the same time'),
  notEvery: voice.at(8),
  finance: voice.on(8, 'finance'),
  law: voice.on(8, 'law'),
  weakly: voice.on(8, 'correlates weakly'),
  oneIn: voice.on(8, 'one in-domain dataset'),
  recap: voice.at(9),
  answer: voice.on(9, 'answer to the same thing'),
  model: voice.on(9, 'what the trained model can actually do'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const collapse = tl.channel('collapse', 0);
  const hypo = tl.channel('hypo', 0);
  const drop = tl.channel('drop', 0); // the other dots fall onto the axis
  const poolU = tl.channel('poolU', 0);
  const rise = tl.channel('rise', 0); // dots rise to their accuracy
  const links = tl.channel('links', 0);
  const pair = tl.channel('pair', 0);
  const pearson = tl.channel('pearson', 0);
  const rank = tl.channel('rank', 0);
  const spear = tl.channel('spear', 0);
  const fit = tl.channel('fit', 0);
  const fold = tl.channel('fold', 0);
  const bars = tl.channel('bars', 0);
  const four = tl.channel('four', 0);
  const thresh = tl.channel('thresh', 0);
  const lit = tl.channel('lit', 0);
  const only = tl.channel('only', 0);
  const weak = tl.channel('weak', 0);
  const pools8 = tl.channel('pools8', 0);
  const recap = tl.channel('recap', 0);
  const grow = tl.channel('grow', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  tl.tween(collapse, 1, { at: T.score, dur: 1.4, ease: ease.move });
  tl.tween(hypo, 1, { at: T.hypo, dur: 1.0, ease: ease.draw });
  tl.tween(hypo, 2, { at: T.travel, dur: 0.6, ease: ease.enter });
  tl.tween(hypo, 3, { at: T.named - 0.3, dur: 0.6, ease: ease.move });

  // line 1
  tl.tween(drop, 1, { at: T.named - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(poolU, 1, { at: T.pool, dur: 0.6, ease: ease.enter });
  tl.tween(poolU, 2, { at: voice.at(2) + 1.4, dur: 0.6, ease: ease.move });

  // line 2
  tl.tween(rise, 1, { at: T.matched, dur: 1.8, ease: ease.move });
  tl.tween(links, 1, { at: T.sameName, dur: 0.8, ease: ease.draw });
  tl.tween(pair, 1, { at: T.pair, dur: 0.6, ease: ease.enter });
  tl.tween(links, 0, { at: voice.at(3) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(pair, 0, { at: voice.at(3) + 0.8, dur: 0.5, ease: ease.move });

  // line 3: Pearson
  tl.tween(pearson, 1, { at: T.line - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(pearson, 2, { at: voice.at(4) + 0.4, dur: 0.6, ease: ease.move });

  // line 4: Spearman — the dots lose their spacing
  tl.tween(rank, 1, { at: T.spacing, dur: 1.3, ease: ease.move });
  tl.tween(spear, 1, { at: T.spearman, dur: 0.5, ease: ease.enter });
  tl.tween(spear, 2, { at: T.ranking, dur: 0.5, ease: ease.enter });
  tl.tween(spear, 3, { at: voice.at(5) + 0.1, dur: 0.5, ease: ease.move });

  // line 5: the fit
  tl.tween(rank, 0, { at: voice.at(5), dur: 1.0, ease: ease.move });
  tl.tween(fit, 1, { at: T.fit, dur: 0.9, ease: ease.draw });
  tl.tween(fit, 2, { at: T.slope, dur: 0.5, ease: ease.enter });
  tl.tween(fit, 3, { at: T.intercept, dur: 0.5, ease: ease.enter });

  // line 6: fold into six bars
  tl.tween(fold, 1, { at: T.six, dur: 1.0, ease: ease.move });
  tl.tween(bars, 1, { at: T.six + 0.6, dur: 1.4, ease: ease.move });
  tl.tween(four, 1, { at: T.four, dur: 0.6, ease: ease.pop });

  // line 7: the 0.70 line
  tl.tween(thresh, 1, { at: T.above, dur: 0.9, ease: ease.draw });
  T.litAt.forEach((at, k) => tl.tween(lit, k + 1, { at, dur: 0.4, ease: ease.enter }));
  tl.tween(only, 1, { at: T.sameTime - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(four, 2, { at: T.above - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(only, 2, { at: T.finance - 0.2, dur: 0.5, ease: ease.move });

  // line 8: finance and law
  tl.tween(weak, 1, { at: T.finance, dur: 0.5, ease: ease.enter });
  tl.tween(weak, 2, { at: T.law, dur: 0.5, ease: ease.enter });
  tl.tween(weak, 3, { at: T.weakly, dur: 0.5, ease: ease.enter });
  tl.tween(pools8, 1, { at: T.oneIn, dur: 1.0, ease: ease.move });

  // line 9: the bars become the last of four steps; the trained model grows
  tl.tween(recap, 1, { at: T.recap + 0.1, dur: 1.4, ease: ease.move });
  tl.tween(recap, 2, { at: T.answer, dur: 0.9, ease: ease.draw });
  tl.tween(grow, 1, { at: T.model, dur: 1.0, ease: ease.move });

  return { tl, cam, life, collapse, hypo, drop, poolU, rise, links, pair, pearson, rank, spear, fit, fold, bars, four, thresh, lit, only, weak, pools8, recap, grow };
}
const scene = buildScene();

// ---------------------------------------------------------------- pieces
function ModelIcon({ x, y, s = 1, glow = 0 }: { x: number; y: number; s?: number; glow?: number }) {
  const layers = [3, 4, 4, 2];
  const nodes = layers.map((n, li) => Array.from({ length: n }, (_, k) => ({ x: (li - 1.5) * 34, y: (k - (n - 1) / 2) * 26 })));
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {glow > 0.01 && <circle r={90} fill={`url(#${ID}-glowG)`} opacity={glow} />}
      {nodes.slice(0, -1).map((layer, li) =>
        layer.flatMap((a, i) => nodes[li + 1].map((b, j) => <line key={`${li}-${i}-${j}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={glow > 0.5 ? P.green : P.purpleLight} strokeWidth={1.2} opacity={0.55} />)),
      )}
      {nodes.flat().map((n, i) => (
        <circle key={i} cx={n.x} cy={n.y} r={7} fill="#1d1233" stroke={glow > 0.5 ? P.green : P.purpleLight} strokeWidth={2.2} />
      ))}
    </g>
  );
}

function ChunksIcon({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <path d={tilePath(-46, -58 + i * 24, 92, 19, 6)} fill={`url(#${ID}-tile)`} stroke={P.purpleLight} strokeWidth={1} />
          <Stamp x={32} y={-48 + i * 24} r={7} verdict={i === 2 ? 'skipped' : 'kept'} />
        </g>
      ))}
    </g>
  );
}

function CloudsIcon({ x, y, s = 1, t }: { x: number; y: number; s?: number; t: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {CLOUD.slice(0, 26).map((d, i) => (
        <circle key={`p${i}`} cx={-28 + d.x * 0.22 + Math.sin(t * 0.6 + d.ph)} cy={d.y * 0.3} r={3.4} fill={i % 3 ? P.purple : P.purpleLight} />
      ))}
      {CLOUD.slice(26, 52).map((d, i) => (
        <circle key={`t${i}`} cx={30 + d.x * 0.22 + Math.cos(t * 0.6 + d.ph)} cy={d.y * 0.3} r={3.4} fill={i % 3 ? '#1f9d8f' : P.teal} />
      ))}
    </g>
  );
}

// ---------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const c = scene;
  const t = s.get(c.life);
  const camS = s.get(c.cam);
  const collapse = s.get(c.collapse);
  const hypo = s.get(c.hypo);
  const drop = s.get(c.drop);
  const poolU = s.get(c.poolU);
  const rise = s.get(c.rise);
  const links = s.get(c.links);
  const pair = s.get(c.pair);
  const pearson = s.get(c.pearson);
  const rank = s.get(c.rank);
  const spear = s.get(c.spear);
  const fit = s.get(c.fit);
  const fold = s.get(c.fold);
  const bars = s.get(c.bars);
  const four = s.get(c.four);
  const otherOp = clamp01(four) * (1 - clamp01((t - voice.at(8) - 0.2) / 0.5));
  const thresh = s.get(c.thresh);
  const lit = s.get(c.lit);
  const only = s.get(c.only);
  const weak = s.get(c.weak);
  const pools8 = s.get(c.pools8);
  const recap = s.get(c.recap);
  const grow = s.get(c.grow);

  const plotOp = 1 - clamp01(fold * 1.4);
  const axesOp = Math.min(1, collapse * 2);
  const recapU = clamp01(recap);

  // where each dot is now
  const dot = (i: number) => {
    const d = POOL[i];
    const appear = i === FIRST ? 1 : clamp01(drop * 1.6 - (i / NP) * 0.6);
    const riseI = clamp01(rise * 1.5 - (i / NP) * 0.5);
    const sx = lerp(d.s, rx(RANK_S[i]), rank);
    const sa = lerp(d.a, rx(RANK_A[i]), rank);
    const x = px(sx);
    const yAxis = Y0;
    const yFall = lerp(Y0 - 180, yAxis, appear);
    const y = lerp(yFall, py(sa), riseI);
    const wob = 1.5 * Math.sin(t * 0.9 + i * 1.7);
    return { x, y: y + wob * riseI, appear, riseI };
  };

  // the collapsing cloud
  const firstPos = { x: px(POOL[FIRST].s), y: Y0 };
  const cloudOn = collapse < 1;

  // the barbell of bars
  const barH = (i: number) => BARS[i].r * SY * bars;
  const barColor = (i: number) => {
    const n = BARS[i].n;
    if (lit <= 0) return `url(#${ID}-bar)`;
    const k = LIT.indexOf(n);
    if (k >= 0) return k < lit ? P.green : `url(#${ID}-bar)`;
    return `url(#${ID}-barGrey)`;
  };

  // recap: the bars shrink into the fourth step
  const barsScale = lerp(1, 0.22, recapU);
  const barsTx = lerp(0, STEPS_X[3] - 0.22 * 620, recapU);
  const barsTy = lerp(0, STEP_Y + 40 - 0.22 * Y0, recapU);

  return (
    <>
      <CastDefs id={ID} />
      <Dust t={t} />
      <Camera {...camS}>
        {/* the last chapter's cloud collapses into one dot on the score axis */}
        {cloudOn &&
          CLOUD.map((d, i) => {
            const u = collapse;
            const x = lerp(CLOUD_C.x + d.x, firstPos.x, u);
            const y = lerp(CLOUD_C.y + d.y, firstPos.y, u * u);
            return <circle key={i} cx={x} cy={y} r={lerp(d.r, 9, u)} fill={i % 3 === 0 ? P.purpleLight : P.purple} opacity={i === 0 ? 1 : 1 - u * 0.9} />;
          })}

        {/* axes: the score axis is the baseline the bars stand on later */}
        {axesOp > 0.002 && recapU < 1 && (
          <g opacity={axesOp * (1 - recapU)}>
            <line x1={X0 - 10} x2={X0 + SX + 20} y1={Y0} y2={Y0} stroke={P.muted} strokeWidth={2.5} />
            <path d={`M${X0 + SX + 12},${Y0 - 7} L${X0 + SX + 24},${Y0} L${X0 + SX + 12},${Y0 + 7}`} fill="none" stroke={P.muted} strokeWidth={2.5} />
            <g opacity={plotOp}>
              <line x1={X0} x2={X0} y1={Y0 + 10} y2={Y0 - SY - 20} stroke={P.muted} strokeWidth={2.5} />
              <path d={`M${X0 - 7},${Y0 - SY - 12} L${X0},${Y0 - SY - 24} L${X0 + 7},${Y0 - SY - 12}`} fill="none" stroke={P.muted} strokeWidth={2.5} />
              <Label x={X0 + SX + 24} y={Y0 + 36} anchor="end" size={26} color={P.muted}>
                score
              </Label>
              <Label x={X0 - 14} y={Y0 - SY - 8} anchor="end" size={26} color={P.muted}>
                accuracy
              </Label>
            </g>
          </g>
        )}

        {/* the hypothesis arrow */}
        {hypo > 0.002 && hypo < 3 && (() => {
          const u = Math.min(1, hypo);
          const op = hypo > 2 ? 1 - (hypo - 2) : 1;
          const a = { x: px(0.15), y: py(0.12) };
          const b = { x: px(0.88), y: py(0.85) };
          const e = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
          return (
            <g opacity={op}>
              <line x1={a.x} y1={a.y} x2={e.x} y2={e.y} stroke={P.purpleLight} strokeWidth={4} strokeDasharray="12 9" strokeLinecap="round" />
              {u > 0.95 && <path d={`M${b.x - 22},${b.y + 2} L${b.x},${b.y} L${b.x - 6},${b.y + 22}`} fill="none" stroke={P.purpleLight} strokeWidth={4} strokeLinecap="round" />}
              <Label x={px(0.55)} y={py(0.52) - 10} anchor="middle" size={80} weight={800} color={P.purpleLight} opacity={clamp01(u * 2 - 1)}>
                ?
              </Label>
              <g opacity={clamp01(hypo - 1)}>
                <Label x={X0 + 30} y={py(0.95)} size={30}>
                  do high scores go
                </Label>
                <Label x={X0 + 30} y={py(0.95) + 38} size={30}>
                  with high accuracy?
                </Label>
              </g>
            </g>
          );
        })()}

        {/* example note */}
        <Label x={X0 + 30} y={py(1.0) - 6} size={22} color={P.muted} opacity={clamp01(drop * 2) * plotOp}>
          an example pool, made-up names
        </Label>

        {/* the pool bracket, above the axis */}
        {poolU > 0.002 && poolU < 2 && (
          <g opacity={Math.min(1, poolU) * (poolU > 1 ? 2 - poolU : 1)}>
            <path d={`M${px(0.1)},${Y0 - 50} L${px(0.1)},${Y0 - 62} L${px(0.92)},${Y0 - 62} L${px(0.92)},${Y0 - 50}`} fill="none" stroke={P.text} strokeWidth={2.5} />
            <Label x={px(0.51)} y={Y0 - 74} anchor="middle" size={28}>
              one pool
            </Label>
          </g>
        )}
        {poolU > 0.002 && (
          <g opacity={Math.min(1, poolU) * (1 - clamp01(poolU - 1))}>
            <text x={RX} y={200} fontSize={64} fontWeight={800} fontFamily={FONT} fill={P.text}>
              8–10
            </text>
            <Label x={RX} y={234} size={22} color={P.muted}>
              datasets per domain
            </Label>
            <text x={RX} y={330} fontSize={64} fontWeight={800} fontFamily={FONT} fill={P.text}>
              14
            </text>
            <Label x={RX} y={364} size={22} color={P.muted}>
              for general text
            </Label>
          </g>
        )}

        {/* the fit line (Pearson, then the linear fit with its slope and intercept) */}
        {plotOp > 0.002 && (pearson > 0.002 || fit > 0.002) && (() => {
          const pu = pearson <= 1 ? pearson : 1 - (pearson - 1);
          const fu = Math.min(1, fit);
          const u = Math.max(pu, fu);
          const s0 = fit > 0 ? 0 : 0.05;
          const s1 = 0.97;
          const sEnd = lerp(s0, s1, u);
          return (
            <g opacity={plotOp * (pearson > 1 && fit <= 0 ? 1 - (pearson - 1) : 1)}>
              <line x1={px(s0)} y1={py(fitA(s0))} x2={px(sEnd)} y2={py(fitA(sEnd))} stroke={P.amber} strokeWidth={3.5} strokeLinecap="round" />
              {/* residuals */}
              {pearson > 0.5 && fit <= 0 &&
                POOL.map((d, i) => {
                  const p = dot(i);
                  const ly = py(fitA(d.s));
                  return <line key={i} x1={p.x} x2={p.x} y1={p.y} y2={lerp(p.y, ly, clamp01(pearson * 2 - 1))} stroke={P.amber} strokeWidth={1.5} strokeDasharray="3 4" opacity={0.8} />;
                })}
              {fit >= 1 && (() => {
                const sA = 0.55;
                const sB = 0.75;
                const tri = clamp01(fit - 1);
                const xa = px(sA);
                const xb = px(sB);
                const ya = py(fitA(sA));
                const yb = py(fitA(sB));
                return (
                  <g>
                    <g opacity={tri}>
                      <path d={`M${xa},${ya} L${xb},${ya} L${xb},${yb}`} fill="none" stroke={P.text} strokeWidth={2.5} />
                      <Label x={xb + 12} y={(ya + yb) / 2 + 8} size={26}>
                        slope
                      </Label>
                    </g>
                    <g opacity={clamp01(fit - 2)}>
                      <circle cx={X0} cy={py(FIT.intercept)} r={9} fill={P.amber} />
                      <Label x={X0 - 16} y={py(FIT.intercept) + 9} anchor="end" size={26}>
                        intercept
                      </Label>
                    </g>
                    <Label x={X0 + 30} y={py(0.95) + 24} size={28} opacity={tri}>
                      accuracy ≈ intercept + slope × score
                    </Label>
                  </g>
                );
              })()}
            </g>
          );
        })()}

        {/* rank numbers along both axes */}
        {spear >= 2 && spear < 3 + 0.999 && (
          <g opacity={clamp01(spear - 1.0) * (spear > 3 ? 1 - (spear - 3) : 1) * rank}>
            {POOL.map((_, k) => (
              <g key={k}>
                <Label x={px(rx(k + 1))} y={Y0 + 30} anchor="middle" size={22} color={P.muted}>
                  {String(k + 1)}
                </Label>

              </g>
            ))}
          </g>
        )}

        {/* the dots, their names and links */}
        {plotOp > 0.002 &&
          POOL.map((d, i) => {
            const p = dot(i);
            if (i !== FIRST && p.appear <= 0.002) return null;
            if (i === FIRST && collapse < 0.98) return null;
            const op = i === FIRST ? 1 : Math.min(1, p.appear * 2);
            const fx = lerp(p.x, BX(Math.min(5, Math.floor(i * 6 / NP))), fold);
            const fy = lerp(p.y, Y0, fold);
            const tagX = lerp(p.x, fx, fold);
            return (
              <g key={i} opacity={op * plotOp}>
                {links > 0.002 && <line x1={p.x} x2={p.x} y1={Y0 - 4} y2={lerp(Y0 - 4, p.y + 12, links)} stroke={P.purpleLight} strokeWidth={1.5} opacity={0.6} />}
                <circle cx={fx} cy={fy} r={18} fill={P.purple} opacity={0.22} />
                <circle cx={fx} cy={fy} r={11} fill={i === PAIR && pair > 0 ? P.purpleLight : P.purple} stroke={P.purpleLight} strokeWidth={2} />
                {drop > 0.002 && (
                  <Label x={tagX} y={Y0 - 22} anchor="middle" size={24} color={P.purpleLight} opacity={clamp01(drop * 2) * (1 - fold) * (1 - rank)}>
                    {d.n}
                  </Label>
                )}
              </g>
            );
          })}

        {/* the pair: score and accuracy */}
        {pair > 0.002 && (() => {
          const p = dot(PAIR);
          return (
            <g opacity={pair}>
              <circle cx={p.x} cy={p.y} r={24} fill="none" stroke={P.text} strokeWidth={3} />
              <line x1={p.x} x2={p.x} y1={p.y + 24} y2={Y0} stroke={P.text} strokeWidth={1.5} strokeDasharray="4 5" />
              <line x1={X0} x2={p.x - 24} y1={p.y} y2={p.y} stroke={P.text} strokeWidth={1.5} strokeDasharray="4 5" />
              <Label x={p.x + 34} y={p.y - 30} size={28}>
                one pair:
              </Label>
              <Label x={p.x + 34} y={p.y + 2} size={28}>
                (score, accuracy)
              </Label>
            </g>
          );
        })()}

        {/* six bars of correlation */}
        {bars > 0.002 && (
          <g transform={`translate(${barsTx},${barsTy}) scale(${barsScale})`}>
            {BARS.map((b, i) => {
              const h = barH(i);
              const x = BX(i) - BW / 2;
              const isWeak = WEAK.indexOf(b.n);
              const ring = isWeak === 0 ? clamp01(weak) : isWeak === 1 ? clamp01(weak - 1) : 0;
              return (
                <g key={b.n}>
                  <rect x={x} y={Y0 - h} width={BW} height={h} rx={6} fill={barColor(i)} />
                  <rect x={x + 4} y={Y0 - h + 4} width={BW - 8} height={Math.min(5, h)} rx={2} fill="#ffffff" opacity={0.22} />
                  <Label x={BX(i)} y={Y0 - h - 12} anchor="middle" size={30} weight={800} opacity={clamp01(bars * 2 - 1) * (1 - recapU)}>
                    {b.r.toFixed(2)}
                  </Label>
                  <Label x={BX(i)} y={Y0 + 34} anchor="middle" size={26} opacity={clamp01(bars * 2 - 1) * (1 - recapU)}>
                    {b.n}
                  </Label>
                  {otherOp > 0.002 && (
                    <g opacity={otherOp}>
                      <line x1={x - 8} x2={x + BW + 8} y1={py(b.o)} y2={py(b.o)} stroke={P.text} strokeWidth={3.5} strokeLinecap="round" />
                    </g>
                  )}
                  {ring > 0.002 && recapU < 1 && (
                    <rect x={x - 16} y={Y0 - h - 54} width={BW + 32} height={h + 108} rx={22} fill="none" stroke={P.amber} strokeWidth={3.5} opacity={ring * (1 - recapU)} />
                  )}
                </g>
              );
            })}
            {recapU > 0 && <line x1={BX(0) - BW} x2={BX(5) + BW} y1={Y0} y2={Y0} stroke={P.muted} strokeWidth={6} opacity={recapU} />}
          </g>
        )}
        {bars > 0.002 && recapU < 1 && (
          <g opacity={(1 - recapU)}>
            <Label x={BX(0) - BW / 2} y={92} size={30} weight={700} opacity={clamp01((t - T.das) / 0.5)}>
              DAS correlation, averaged over three models
            </Label>
          </g>
        )}

        {/* the 0.70 line */}
        {thresh > 0.002 && recapU < 1 && (
          <g opacity={1 - recapU}>
            <line x1={BX(0) - BW / 2 - 20} x2={lerp(BX(0) - BW / 2 - 20, BX(5) + BW / 2 + 20, thresh)} y1={py(0.7)} y2={py(0.7)} stroke={P.green} strokeWidth={3} strokeDasharray="10 7" />
            <Label x={BX(0) - BW / 2 - 28} y={py(0.7) + 9} anchor="end" size={28} weight={800} color={P.green} opacity={thresh}>
              0.70
            </Label>
          </g>
        )}

        {/* 1 in-domain + 7 out-of-domain, over the two weak bars */}
        {pools8 > 0.002 && recapU < 1 && (
          <g opacity={1 - recapU}>
            {WEAK.map((n) => {
              const i = BARS.findIndex((b) => b.n === n);
              const top = Y0 - barH(i) - 76;
              return (
                <g key={n}>
                  {Array.from({ length: 8 }, (_, k) => {
                    const u = clamp01(pools8 * 1.6 - k * 0.08);
                    return <circle key={k} cx={BX(i) - 49 + k * 14} cy={top - (1 - u) * 20} r={5.5} fill={k === 0 ? P.purpleLight : P.grey} opacity={u} />;
                  })}
                </g>
              );
            })}
          </g>
        )}
      </Camera>

      {/* ---------------- right-hand words ---------------- */}
      {four > 0.002 && four < 2 && (
        <g opacity={Math.min(1, four) * (four > 1 ? 2 - four : 1)}>
          <text x={RX} y={230} fontSize={72} fontWeight={800} fontFamily={FONT} fill={P.purpleLight}>
            4 of 6
          </text>
          <Label x={RX} y={266} size={26}>
            leads or ties
          </Label>
        </g>
      )}
      {otherOp > 0.002 && (
        <g opacity={otherOp}>
          <line x1={RX} x2={RX + 28} y1={121} y2={121} stroke={P.text} strokeWidth={3.5} strokeLinecap="round" />
          <Label x={RX + 40} y={128} size={22}>
            best other metric
          </Label>
        </g>
      )}
      {only > 0.002 && only < 2 && (
        <g opacity={Math.min(1, only) * (only > 1 ? 2 - only : 1)}>
          <Label x={RX} y={350} size={24} color={P.green}>
            only DAS is above
          </Label>
          <Label x={RX} y={380} size={24} color={P.green}>
            0.70 in all three
          </Label>
        </g>
      )}
      {weak >= 2.002 && recapU < 1 && (
        <g opacity={clamp01(weak - 2) * (1 - recapU)}>
          <Label x={RX} y={236} size={27} color={P.amber} weight={700}>
            DAS is weak here
          </Label>
        </g>
      )}
      {pools8 > 0.002 && recapU < 1 && (
        <g opacity={clamp01(pools8 * 2) * (1 - recapU)}>
          <circle cx={RX + 24} cy={330} r={7} fill={P.purpleLight} />
          <Label x={RX + 40} y={338} size={24}>
            1 in-domain
          </Label>
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={RX + 20 + k * 6} cy={368} r={5} fill={P.grey} />
          ))}
          <Label x={RX + 40} y={376} size={24}>
            7 out-of-domain
          </Label>
        </g>
      )}
      {/* Pearson and Spearman, named beside the plot */}
      {(() => {
        const pe = pearson <= 1 ? clamp01(pearson * 2) : 1 - clamp01(pearson - 1);
        const sp = spear <= 1 ? spear : spear <= 2 ? 1 : 1 - clamp01(spear - 2);
        return (
          <g>
            {pe > 0.002 && (
              <g opacity={pe}>
                <Label x={RX} y={210} size={44} weight={800} color={P.amber}>
                  Pearson r
                </Label>
                <Label x={RX} y={248} size={24}>
                  do the dots
                </Label>
                <Label x={RX} y={278} size={24}>
                  follow a line?
                </Label>
              </g>
            )}
            {sp > 0.002 && (
              <g opacity={sp}>
                <Label x={RX} y={210} size={44} weight={800} color={P.purpleLight}>
                  Spearman ρ
                </Label>
                <Label x={RX} y={248} size={24}>
                  does the ranking
                </Label>
                <Label x={RX} y={278} size={24}>
                  agree?
                </Label>
                <Label x={RX} y={318} size={22} color={P.muted} opacity={clamp01((t - T.spacing) / 0.4)}>
                  ignores spacing
                </Label>
              </g>
            )}
          </g>
        );
      })()}

      {/* closing row: four steps of the book */}
      {recap > 0.002 && (() => {
        const appear = (k: number) => clamp01(recap * 2.2 - k * 0.3);
        const g = grow;
        const sOther = lerp(1.25, 1.1, g);
        const labels = ['verdicts', 'training', 'two clouds', 'correlation'];
        return (
          <g>
            {recap > 1 &&
              [0, 1, 2].map((k) => {
                const u = clamp01((recap - 1) * 1.6 - k * 0.3);
                const ms = lerp(1.25, 1.9, g);
                const half = [65, 60 * ms, 105, 95];
                const x0 = STEPS_X[k] + half[k];
                const x1 = STEPS_X[k + 1] - half[k + 1];
                if (x1 - x0 < 12 || u <= 0) return null;
                return <line key={k} x1={x0} y1={STEP_Y} x2={lerp(x0, x1, u)} y2={STEP_Y} stroke={P.green} strokeWidth={2.5} strokeDasharray="6 6" opacity={0.7} />;
              })}
            <g opacity={appear(0)}>
              <ChunksIcon x={STEPS_X[0]} y={STEP_Y} s={sOther} />
            </g>
            <g opacity={appear(1)}>
              <ModelIcon x={STEPS_X[1]} y={STEP_Y} s={lerp(1.25, 1.9, g)} glow={g} />
            </g>
            <g opacity={appear(2)}>
              <CloudsIcon x={STEPS_X[2]} y={STEP_Y} s={sOther} t={t} />
            </g>
            {labels.map((l, k) => (
              <Label key={l} x={STEPS_X[k]} y={STEP_Y + (k === 1 ? lerp(118, 160, g) : 112)} anchor="middle" size={k === 1 ? lerp(28, 36, g) : 26} color={k === 1 && g > 0.5 ? P.green : P.text} opacity={appear(k)}>
                {l}
              </Label>
            ))}
            <Label x={640} y={480} anchor="middle" size={36} weight={700} opacity={g}>
              Training data answers to results
            </Label>
          </g>
        );
      })()}
    </>
  );
}

export const vizScene = () => scene;

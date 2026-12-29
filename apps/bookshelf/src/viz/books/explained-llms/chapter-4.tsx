// Language Models, chapter 4: examples drop from the prompt onto a plane, the gold best-fit line pivots to catch them
// and its answer at x = 4 slides toward the truth, while the model's weights beside it never change.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import { BigNum, CastDefs, Chip, DIM, Dust, GOLD_LIT, GREEN, GREY, BLUE, PAPER, RED, Spotlight, Txt, bump, clamp, lerp, mixHex, smooth, stag } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-llms-4';

// ---------------------------------------------------------------------------
// The toy task (made up): a hidden rule y = 2x + 1, five example pairs of which one is noisy (−1 → 0; the rule gives −1),
// and a question at x = 4.
// The fit is ordinary least squares on the examples so far: 1 → flat at 3 (off by 6), 2 → 1.5x + 1.5 (7.5),
// 3 → 1.64x + 1.57 (8.1), 4 → 1.7x + 1.4 (8.2), 5 → 1.8x + 1.4 (8.6, off by 0.4).
// ---------------------------------------------------------------------------
const EX: [number, number][] = [
  [1, 3],
  [-1, 0],
  [2, 5],
  [0, 1],
  [3, 7],
];
const QX = 4;
const TRUTH = 2 * QX + 1; // 9
const FITS: { a: number; b: number }[] = EX.map((_, k) => {
  const pts = EX.slice(0, k + 1);
  if (pts.length === 1) return { a: 0, b: pts[0][1] };
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const [x, y] of pts) {
    sxx += (x - mx) * (x - mx);
    sxy += (x - mx) * (y - my);
  }
  const a = sxy / sxx;
  return { a, b: my - a * mx };
});
/** the fit after k examples, k fractional between two counts */
function fitAt(k: number): { a: number; b: number } {
  if (k <= 1) return FITS[0];
  const i = Math.min(4, Math.floor(k));
  const f = k - i;
  const A = FITS[i - 1];
  const B = FITS[Math.min(4, i)];
  return { a: lerp(A.a, B.a, f), b: lerp(A.b, B.b, f) };
}
const fmt = (v: number): string => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1));

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const PLX = [-2, 5];
const PLY = [-1, 10];
const PL = { x0: 110, x1: 830, y0: 520, y1: 150 };
const px = (x: number): number => PL.x0 + ((x - PLX[0]) / (PLX[1] - PLX[0])) * (PL.x1 - PL.x0);
const py = (y: number): number => PL.y0 - ((y - PLY[0]) / (PLY[1] - PLY[0])) * (PL.y0 - PL.y1);
const STRIP = { x0: 110, y: 96, w: 118, gap: 10, h: 54 };
const slotX = (i: number): number => STRIP.x0 + i * (STRIP.w + STRIP.gap) + STRIP.w / 2;
const SLOT_OF = [0, 1, 2, 3, 4]; // examples fill slots 0..4, the question sits in slot 5
const WG = { x0: 940, y0: 196, cols: 9, rows: 5, pitch: 32 };

// ---------------------------------------------------------------------------
// The timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const c = (name: string, v = 0) => tl.channel<number>(name, v);

  const life = c('life');
  const planeU = c('planeU');
  const weightsU = c('weightsU');
  const qmarkU = c('qmarkU');
  const chipsIn = c('chipsIn'); // how many example chips are in the strip
  const gptU = c('gptU');
  const gpt2U = c('gpt2U');
  const curtainU = c('curtainU');
  const lift = c('lift');
  const xyU = c('xyU');
  const exampleU = c('exampleU');
  const questionU = c('questionU');
  const fed = c('fed'); // dots that have flown to the plane
  const k = c('k'); // the fit, after k examples; 0 = no line yet
  const fanU = c('fanU');
  const flatU = c('flatU');
  const offU = c('offU');
  const truthU = c('truthU');
  const fitTagU = c('fitTagU');
  const histU = c('histU');
  const saysU = c('saysU');
  const sameU = c('sameU');
  const stampU = c('stampU');
  const passU = c('passU');
  const passTagU = c('passTagU');
  const behaveU = c('behaveU');
  const flash = c('flash');
  const lsTagU = c('lsTagU');
  const hypU = c('hypU');
  const squaresU = c('squaresU');
  const swing = c('swing');
  const otherU = c('otherU');
  const answerU = c('answerU');
  const inOutU = c('inOutU');
  const biggerU = c('biggerU');
  const bubbleU = c('bubbleU');

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 · a new task, weights untouched, examples in the prompt
  tl.tween(planeU, 1, { at: 0.05, dur: 1.4, ease: ease.draw });
  tl.tween(weightsU, 1, { at: 0.3, dur: 1.2, ease: ease.enter });
  tl.tween(qmarkU, 1, { at: voice.on(0, 'brand'), dur: 0.6, ease: ease.pop });
  tl.tween(gptU, 1, { at: voice.on(0, 'touching'), dur: 0.5, ease: ease.enter });
  tl.tween(chipsIn, 3, { at: voice.on(0, 'few'), dur: 1.2, ease: ease.move });
  tl.tween(gpt2U, 1, { at: voice.on(0, 'examples'), dur: 0.5, ease: ease.enter });

  // 1 · a hidden rule; a question
  const t1 = voice.at(1);
  tl.tween(qmarkU, 0, { at: voice.on(1, 'hidden') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(curtainU, 1, { at: voice.on(1, 'hidden'), dur: 0.8, ease: ease.enter });
  tl.tween(xyU, 1, { at: voice.on(1, 'turning'), dur: 0.6, ease: ease.enter });
  tl.tween(exampleU, 1, { at: voice.on(1, 'toy'), dur: 0.5, ease: ease.enter });
  tl.tween(questionU, 1, { at: voice.on(1, 'answer'), dur: 0.7, ease: ease.pop });
  tl.tween(gptU, 0, { at: t1 + 1.5, dur: 0.5, ease: ease.move });
  tl.tween(gpt2U, 0, { at: t1 + 1.5, dur: 0.5, ease: ease.move });

  // 2 · one example
  tl.tween(fed, 1, { at: voice.on(2, 'one example'), dur: 0.9, ease: ease.move });
  tl.tween(fanU, 1, { at: voice.on(2, 'slope'), dur: 0.7, ease: ease.enter });
  tl.set(k, 1, voice.on(2, 'flat') - 0.01);
  tl.tween(flatU, 1, { at: voice.on(2, 'flat'), dur: 0.6, ease: ease.enter });
  tl.tween(fanU, 0, { at: voice.on(2, 'assumption'), dur: 0.8, ease: ease.move });
  tl.tween(truthU, 1, { at: voice.on(2, 'way off') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(offU, 1, { at: voice.on(2, 'way off'), dur: 0.5, ease: ease.enter });

  // 3 · more pairs, one at a time
  tl.tween(fed, 2, { at: voice.on(3, 'feed'), dur: 0.9, ease: ease.move });
  tl.tween(fitTagU, 1, { at: voice.on(3, 'fitted'), dur: 0.5, ease: ease.enter });
  tl.tween(k, 2, { at: voice.on(3, 'pivots'), dur: 0.9, ease: ease.move });
  tl.tween(fed, 3, { at: voice.on(3, 'catch'), dur: 0.9, ease: ease.move });
  tl.tween(k, 3, { at: voice.on(3, 'query') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(histU, 1, { at: voice.on(3, 'drops'), dur: 0.5, ease: ease.enter });

  // 4 · keep going; reveal
  const t4 = voice.at(4);
  tl.tween(chipsIn, 5, { at: t4, dur: 0.8, ease: ease.move });
  tl.tween(fed, 4, { at: t4 + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(k, 4, { at: t4 + 1.0, dur: 0.8, ease: ease.move });
  tl.tween(fed, 5, { at: t4 + 1.2, dur: 0.8, ease: ease.move });
  tl.tween(k, 5, { at: t4 + 1.9, dur: 0.9, ease: ease.move });
  tl.tween(histU, 0, { at: t4 + 2.6, dur: 0.4, ease: ease.move });
  tl.tween(lift, 1, { at: voice.on(4, 'locked'), dur: 1.3, ease: ease.move });
  tl.tween(saysU, 1, { at: voice.on(4, 'eight point'), dur: 0.5, ease: ease.enter });
  tl.tween(sameU, 1, { at: voice.on(4, 'noisy'), dur: 0.5, ease: ease.enter });

  // 5 · not one weight changed; one forward pass
  const t5 = voice.at(5);
  tl.tween(sameU, 0, { at: t5 + 1.6, dur: 0.4, ease: ease.move });
  tl.tween(stampU, 1, { at: voice.on(5, 'not one'), dur: 0.5, ease: ease.pop });
  // replay the reading of the prompt: the line forms again, example by example, in one pass
  tl.tween(k, 0, { at: voice.on(5, 'whole') - 0.1, dur: 0.35, ease: ease.move });
  tl.tween(fed, 0, { at: voice.on(5, 'whole') - 0.1, dur: 0.35, ease: ease.move });
  const p0 = voice.on(5, 'single');
  tl.tween(passU, 1, { at: p0, dur: 2.6, ease: ease.linear });
  tl.tween(passTagU, 1, { at: p0, dur: 0.5, ease: ease.enter });
  for (let i = 0; i < 5; i++) {
    tl.tween(fed, i + 1, { at: p0 + 0.15 + i * 0.42, dur: 0.4, ease: ease.move });
    if (i > 0) tl.tween(k, i + 1, { at: p0 + 0.3 + i * 0.42, dur: 0.4, ease: ease.move });
    else tl.set(k, 1, p0 + 0.5);
  }
  tl.tween(flash, 1, { at: voice.on(5, 'reconfigured'), dur: 0.4, ease: ease.enter });
  tl.tween(flash, 0, { at: voice.on(5, 'reconfigured') + 0.5, dur: 0.9, ease: ease.move });
  tl.tween(behaveU, 1, { at: voice.on(5, 'behavior'), dur: 0.5, ease: ease.enter });

  // 6 · it runs a little learning algorithm
  const t6 = voice.at(6);
  for (const ch of [passTagU, behaveU, offU, saysU]) tl.tween(ch, 0, { at: t6, dur: 0.5, ease: ease.move });
  tl.tween(hypU, 1, { at: voice.on(6, 'one explanation'), dur: 0.5, ease: ease.enter });
  tl.tween(lsTagU, 1, { at: voice.on(6, 'learned'), dur: 0.5, ease: ease.enter });
  tl.tween(squaresU, 1, { at: voice.on(6, 'learned'), dur: 0.5, ease: ease.enter });
  tl.tween(swing, 1, { at: voice.on(6, 'learned'), dur: 0.9, ease: ease.move });
  tl.tween(swing, 0, { at: voice.on(6, 'algorithms'), dur: 2.0, ease: ease.move });
  tl.tween(otherU, 1, { at: voice.on(6, 'matched'), dur: 0.5, ease: ease.enter });

  // 7 · why prompting works
  const t7 = voice.at(7);
  for (const ch of [squaresU, otherU, lsTagU, hypU]) tl.tween(ch, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(answerU, 1, { at: voice.on(7, 'adapts'), dur: 1.6, ease: ease.move });
  tl.tween(inOutU, 1, { at: voice.on(7, 'adapts'), dur: 0.5, ease: ease.enter });
  tl.tween(stampU, 2, { at: voice.on(7, 'weights'), dur: 0.4, ease: ease.enter });
  tl.tween(stampU, 1, { at: voice.on(7, 'weights') + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(biggerU, 1, { at: voice.on(7, 'emergent'), dur: 0.5, ease: ease.enter });

  // 8 · next: make it helpful
  const t8 = voice.at(8);
  tl.tween(biggerU, 0, { at: t8 + 0.5, dur: 0.5, ease: ease.move });
  tl.tween(inOutU, 0, { at: t8 + 0.5, dur: 0.5, ease: ease.move });
  tl.tween(bubbleU, 1, { at: voice.on(8, 'unhelpful') - 0.1, dur: 0.8, ease: ease.pop });

  return {
    tl,
    life,
    planeU,
    weightsU,
    qmarkU,
    chipsIn,
    gptU,
    gpt2U,
    curtainU,
    lift,
    xyU,
    exampleU,
    questionU,
    fed,
    k,
    fanU,
    flatU,
    offU,
    truthU,
    fitTagU,
    histU,
    saysU,
    sameU,
    stampU,
    passU,
    passTagU,
    behaveU,
    flash,
    lsTagU,
    hypU,
    squaresU,
    swing,
    otherU,
    answerU,
    inOutU,
    biggerU,
    bubbleU,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
function Lock({ x, y, s = 1, color = PAPER }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-8 -4 V-11 A8 8 0 0 1 8 -11 V-4" fill="none" stroke={color} strokeWidth={3} />
      <rect x={-12} y={-5} width={24} height={19} rx={4} fill={color} />
      <circle cx={0} cy={4} r={2.6} fill="#1a1d24" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (ch: ChannelRef<number>): number => s.get(ch);
  const life = g(scene.life);
  const planeU = g(scene.planeU);
  const k = g(scene.k);
  const fed = g(scene.fed);
  const swing = g(scene.swing);
  const fit0 = fitAt(k);
  const fit = { a: lerp(fit0.a, 0, swing), b: lerp(fit0.b, 3.2, swing) };
  const pred = fit.a * QX + fit.b;
  const err = Math.abs(TRUTH - pred);
  const lift = smooth(g(scene.lift));
  const curtainU = g(scene.curtainU);
  const curtainEdge = lerp(PL.y0, PL.y1, lift); // the curtain's lower edge rises as it lifts
  const chipsIn = g(scene.chipsIn);
  const questionU = g(scene.questionU);
  const answerU = g(scene.answerU);
  const passU = g(scene.passU);
  const flash = g(scene.flash);
  const stampU = g(scene.stampU);

  // the line across the plane
  const lineSeg = (a: number, b: number): [number, number, number, number] => {
    let xa = PLX[0];
    let xb = PLX[1];
    if (Math.abs(a) > 1e-6) {
      const lo = (PLY[0] - b) / a;
      const hi = (PLY[1] - b) / a;
      xa = Math.max(xa, Math.min(lo, hi));
      xb = Math.min(xb, Math.max(lo, hi));
    }
    return [px(xa), py(a * xa + b), px(xb), py(a * xb + b)];
  };
  const [fx0, fy0, fx1, fy1] = lineSeg(fit.a, fit.b);
  const [tx0, ty0, tx1, ty1] = lineSeg(2, 1);
  const lineOn = k >= 0.999 ? 1 : clamp(k);
  const qx = px(QX);
  const qyPred = py(pred);
  const qyTruth = py(TRUTH);
  const gold = mixHex(GOLD_LIT, '#fff3c4', flash);

  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <clipPath id={`${ID}-plane`}>
          <rect x={PL.x0} y={PL.y1} width={PL.x1 - PL.x0} height={PL.y0 - PL.y1} />
        </clipPath>
        <clipPath id={`${ID}-revealed`}>
          <rect x={PL.x0} y={curtainEdge} width={PL.x1 - PL.x0} height={Math.max(0, PL.y0 - curtainEdge)} />
        </clipPath>
        <pattern id={`${ID}-frost`} width={18} height={18} patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width={18} height={18} fill="#c9b27a" fillOpacity={0.07} />
          <line x1={0} y1={0} x2={0} y2={18} stroke="#e8d9b0" strokeOpacity={0.16} strokeWidth={6} />
        </pattern>
      </defs>
      <Spotlight id={ID} cx={470} cy={330} rx={560} ry={330} />
      <Dust t={life} />

      {/* ——— the plane ——— */}
      <g opacity={clamp(planeU * 2)}>
        <rect x={PL.x0} y={PL.y1} width={PL.x1 - PL.x0} height={PL.y0 - PL.y1} rx={10} fill="#ffffff" fillOpacity={0.025} stroke="#ffffff" strokeOpacity={0.08} />
        {Array.from({ length: PLX[1] - PLX[0] + 1 }, (_, i) => PLX[0] + i).map((x) => (
          <line key={`gx${x}`} x1={px(x)} x2={px(x)} y1={PL.y1} y2={PL.y0} stroke="#ffffff" strokeOpacity={0.05} />
        ))}
        {Array.from({ length: PLY[1] - PLY[0] + 1 }, (_, i) => PLY[0] + i).map((y) => (
          <line key={`gy${y}`} x1={PL.x0} x2={PL.x1} y1={py(y)} y2={py(y)} stroke="#ffffff" strokeOpacity={0.05} />
        ))}
        <line x1={PL.x0} x2={lerp(PL.x0, PL.x1, planeU)} y1={py(0)} y2={py(0)} stroke={GREY} strokeWidth={2} />
        <line x1={px(0)} x2={px(0)} y1={PL.y0} y2={lerp(PL.y0, PL.y1, planeU)} stroke={GREY} strokeWidth={2} />
        <text fontSize={20} fontWeight={600} fill={DIM}>
          {[-1, 1, 2, 3, 4].map((x) => (
            <tspan key={`x${x}`} x={px(x)} y={py(0) + 26} textAnchor="middle">
              {x}
            </tspan>
          ))}
        </text>
      </g>
      <Txt x={PL.x1 - 8} y={py(0) - 12} size={24} anchor="end" color={DIM} opacity={g(scene.xyU) * (1 - g(scene.fitTagU))}>
        x: input
      </Txt>
      <Txt x={px(0) + 12} y={PL.y1 + 30} size={24} anchor="start" color={DIM} opacity={g(scene.xyU) * (1 - g(scene.fitTagU))}>
        y: output
      </Txt>

      {/* L0: a question over an empty plane */}
      {g(scene.qmarkU) > 0.01 && (
        <Txt x={470 + Math.sin(life * 1.3) * 6} y={350 + Math.sin(life * 1.7) * 8} size={110} weight={800} color={PAPER} opacity={g(scene.qmarkU) * 0.85}>
          ?
        </Txt>
      )}

      {/* the hidden rule, revealed as the curtain lifts */}
      {lift > 0.001 && (
        <g clipPath={`url(#${ID}-revealed)`}>
          <line x1={tx0} y1={ty0} x2={tx1} y2={ty1} stroke={GREEN} strokeWidth={10} strokeOpacity={0.16} strokeLinecap="round" />
          <line x1={tx0} y1={ty0} x2={tx1} y2={ty1} stroke={GREEN} strokeWidth={4} strokeLinecap="round" strokeDasharray="14 8" />
          <Txt x={px(-1.85)} y={py(7.3)} size={26} anchor="start" color={GREEN} opacity={clamp(lift * 2 - 1)}>
            hidden rule: y = 2x + 1
          </Txt>
        </g>
      )}
      {curtainU > 0.01 && lift < 0.999 && (
        <g opacity={curtainU} clipPath={`url(#${ID}-plane)`}>
          <rect x={PL.x0} y={PL.y1} width={PL.x1 - PL.x0} height={curtainEdge - PL.y1} fill={`url(#${ID}-frost)`} />
          <rect x={PL.x0} y={curtainEdge - 5} width={PL.x1 - PL.x0} height={5} fill="#e8d9b0" opacity={0.45} />
          <Txt x={PL.x0 + 18} y={Math.min(curtainEdge - 26, py(6.6))} size={30} anchor="start" color="#e8d9b0" opacity={clamp((curtainEdge - PL.y1 - 60) / 80)}>
            hidden rule: x → y
          </Txt>
        </g>
      )}

      {/* L2: a fan of lines, all fitting one point */}
      {g(scene.fanU) > 0.01 && (
        <g clipPath={`url(#${ID}-plane)`} opacity={g(scene.fanU)}>
          {[-2, -1, -0.5, 0.5, 1, 2, 3, 4.5].map((sl, i) => {
            const a = sl + Math.sin(life * 0.9 + i) * 0.15;
            const [x0, y0, x1, y1] = lineSeg(a, 3 - a);
            return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={PAPER} strokeOpacity={0.35} strokeWidth={2} />;
          })}
          <Txt x={px(1) + 20} y={py(9.2)} size={26} anchor="start" color={PAPER}>
            1 example: many lines fit
          </Txt>
        </g>
      )}

      {/* L6: least squares — the squares the line keeps small */}
      {g(scene.squaresU) > 0.01 && (
        <g opacity={g(scene.squaresU)} clipPath={`url(#${ID}-plane)`}>
          {EX.map(([x, y], i) => {
            const yl = fit.a * x + fit.b;
            const top = Math.min(py(y), py(yl));
            const side = Math.abs(py(y) - py(yl));
            return (
              <g key={i}>
                <rect x={px(x)} y={top} width={side} height={side} fill={GOLD_LIT} fillOpacity={0.16} stroke={GOLD_LIT} strokeOpacity={0.7} strokeWidth={1.5} />
                <line x1={px(x)} x2={px(x)} y1={py(y)} y2={py(yl)} stroke={GOLD_LIT} strokeWidth={2} />
              </g>
            );
          })}
        </g>
      )}

      {/* the fitted line */}
      {lineOn > 0.01 && (
        <g clipPath={`url(#${ID}-plane)`} opacity={lineOn * Math.max(g(scene.flatU), k > 1.01 ? 1 : 0)}>
          <line x1={fx0} y1={fy0} x2={fx1} y2={fy1} stroke={gold} strokeWidth={12 + flash * 8} strokeOpacity={0.14 + flash * 0.2} strokeLinecap="round" />
          <line x1={fx0} y1={fy0} x2={fx1} y2={fy1} stroke={gold} strokeWidth={4.5} strokeLinecap="round" />
        </g>
      )}
      <Txt x={px(-1.7)} y={py(fit.a * -1.7 + fit.b) - 18} size={24} anchor="start" color={GOLD_LIT} opacity={g(scene.flatU) * (1 - g(scene.fitTagU))}>
        flat guess: 3
      </Txt>
      <Txt x={PL.x1 - 16} y={py(1.6)} size={24} anchor="end" color={GOLD_LIT} opacity={g(scene.fitTagU) * (1 - g(scene.lsTagU)) * (1 - g(scene.sameU))}>
        <tspan x={PL.x1 - 16}>best-fit line through</tspan>
        <tspan x={PL.x1 - 16} dy={30}>the examples so far</tspan>
      </Txt>
      <Txt x={PL.x1 - 16} y={py(1.6)} size={24} anchor="end" color={GOLD_LIT} opacity={g(scene.lsTagU)}>
        <tspan x={PL.x1 - 16}>least squares:</tspan>
        <tspan x={PL.x1 - 16} dy={30}>keep the squares small</tspan>
      </Txt>

      {/* the question at x = 4 */}
      {questionU > 0.01 && (
        <g opacity={clamp(questionU)}>
          <line x1={qx} x2={qx} y1={PL.y1 + 4} y2={PL.y0 - 4} stroke={GOLD_LIT} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="4 7" />
          {g(scene.truthU) > 0.01 && (
            <g opacity={g(scene.truthU)}>
              <circle cx={qx} cy={qyTruth} r={14} fill="none" stroke={GREEN} strokeWidth={3.5} />
              <Txt x={qx + 34} y={qyTruth + 9} size={26} anchor="start" color={GREEN}>
                truth: 9
              </Txt>
            </g>
          )}
          {k >= 0.999 && g(scene.offU) > 0.01 && err > 0.05 && (
            <line x1={qx + 22} x2={qx + 22} y1={qyPred} y2={qyTruth} stroke={RED} strokeWidth={4} strokeLinecap="round" opacity={g(scene.offU)} />
          )}
          {k >= 0.999 ? (
            <g>
              <circle cx={qx} cy={qyPred} r={22} fill={`url(#${ID}-glow)`} />
              <circle cx={qx} cy={qyPred} r={11} fill={GOLD_LIT} stroke="#000" strokeOpacity={0.35} />
              <Txt x={qx - 22} y={qyPred + 9} size={28} anchor="end" color={GOLD_LIT} weight={700} opacity={g(scene.saysU) > 0.01 ? 1 - g(scene.saysU) : 1}>
                {fmt(pred)}
              </Txt>
              <Txt x={qx - 22} y={qyPred + 9} size={28} anchor="end" color={GOLD_LIT} weight={700} opacity={g(scene.saysU)}>
                {`fit says ${fmt(pred)}`}
              </Txt>
            </g>
          ) : (
            <g transform={`translate(${qx} ${py(6) + Math.sin(life * 2) * 10})`}>
              <circle r={16} fill="none" stroke={GOLD_LIT} strokeWidth={3} />
              <Txt x={-26} y={9} size={28} anchor="end" color={GOLD_LIT} weight={700}>
                y = ?
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* the example dots */}
      {EX.map(([x, y], i) => {
        const u = clamp(fed - i);
        if (u <= 0) return null;
        const sx = slotX(SLOT_OF[i]);
        const sy = STRIP.y;
        const e = smooth(u);
        const cx = lerp(sx, px(x), e);
        const cy = lerp(sy, py(y), e) - Math.sin(u * Math.PI) * 50;
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={14} fill={PAPER} opacity={0.15} />
            <circle cx={cx} cy={cy} r={8.5} fill={PAPER} />
          </g>
        );
      })}

      {/* L4: the example that does not fit the rule */}
      {g(scene.sameU) > 0.01 && (
        <g opacity={g(scene.sameU)}>
          <line x1={px(-1)} x2={px(-1)} y1={py(1.55)} y2={py(0) - 16} stroke={RED} strokeWidth={2.5} strokeLinecap="round" />
          <circle cx={px(-1)} cy={py(0)} r={15} fill="none" stroke={RED} strokeWidth={3} />
          <Txt x={PL.x0 + 14} y={py(2.95)} size={22} anchor="start" color={RED}>
            <tspan x={PL.x0 + 14}>a noisy example:</tspan>
            <tspan x={PL.x0 + 14} dy={28}>the rule gives −1</tspan>
          </Txt>
        </g>
      )}

      {/* ——— the prompt strip ——— */}
      {EX.map(([x, y], i) => {
        const u = clamp(chipsIn - i);
        if (u <= 0) return null;
        const sx = slotX(SLOT_OF[i]);
        const lit = bump(clamp(fed - i)) + bump(clamp((passU * 6 - i) * 1.2));
        const dy = (1 - smooth(u)) * -40;
        return (
          <g key={i} opacity={clamp(u * 2)} transform={`translate(0 ${dy})`}>
            <Chip id={ID} x0={sx - STRIP.w / 2} x1={sx + STRIP.w / 2} cy={STRIP.y} h={STRIP.h} rim={lit > 0.02 ? mixHex('#5d6475', GOLD_LIT, clamp(lit)) : undefined} rimW={2.2} />
            <Txt x={sx} y={STRIP.y + 10} size={28} color={PAPER} weight={700}>
              {`${x}→${y}`}
            </Txt>
          </g>
        );
      })}
      {questionU > 0.01 && (
        <g opacity={clamp(questionU)}>
          <Chip id={ID} x0={slotX(5) - STRIP.w / 2} x1={slotX(5) + STRIP.w / 2} cy={STRIP.y} h={STRIP.h} dashed rim={GOLD_LIT} />
          <Txt x={slotX(5)} y={STRIP.y + 10} size={28} color={GOLD_LIT} weight={700} opacity={1 - clamp(answerU * 3 - 2)}>
            4→?
          </Txt>
          <Txt x={slotX(5)} y={STRIP.y + 10} size={28} color={GOLD_LIT} weight={700} opacity={clamp(answerU * 3 - 2)}>
            4→8.6
          </Txt>
        </g>
      )}
      {/* L5: one forward pass, reading the prompt and landing on the answer */}
      {passU > 0.001 && passU < 0.999 && (
        (() => {
          const u = passU;
          const x = u < 0.8 ? lerp(slotX(0), slotX(5), u / 0.8) : slotX(5);
          const y = u < 0.8 ? STRIP.y + STRIP.h / 2 + 12 : lerp(STRIP.y + STRIP.h / 2 + 12, qyPred, (u - 0.8) / 0.2);
          return (
            <g>
              <circle cx={x} cy={y} r={20} fill={`url(#${ID}-glow)`} />
              <circle cx={x} cy={y} r={7} fill="#fff3c4" />
            </g>
          );
        })()
      )}
      {answerU > 0.01 && answerU < 0.999 && (
        <g>
          {(() => {
            const u = answerU;
            const x = lerp(slotX(0), slotX(5), clamp(u / 0.7));
            return (
              <g>
                <line x1={slotX(0)} x2={x} y1={STRIP.y + STRIP.h / 2 + 10} y2={STRIP.y + STRIP.h / 2 + 10} stroke={GOLD_LIT} strokeWidth={3} opacity={1 - clamp(u * 3 - 2)} />
                <circle cx={x} cy={STRIP.y + STRIP.h / 2 + 10} r={6} fill="#fff3c4" opacity={1 - clamp(u * 3 - 2)} />
              </g>
            );
          })()}
        </g>
      )}
      <Txt x={1230} y={STRIP.y + 10} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.exampleU) * (1 - g(scene.inOutU))}>
        an example: made-up numbers
      </Txt>
      <Txt x={1230} y={STRIP.y + 10} size={26} anchor="end" color={GOLD_LIT} opacity={g(scene.inOutU)}>
        examples in → answer out
      </Txt>
      <Txt x={slotX(2)} y={STRIP.y + STRIP.h / 2 + 40} size={24} color={GOLD_LIT} opacity={g(scene.passTagU) * (1 - g(scene.behaveU))}>
        one forward pass
      </Txt>

      {/* ——— the model's weights, frozen ——— */}
      {g(scene.weightsU) > 0.01 && (
        <g opacity={g(scene.weightsU)}>
          <Lock x={WG.x0 + 4} y={WG.y0 - 44} s={1 + 0.25 * bump(clamp(stampU))} color={stampU > 0.5 ? mixHex('#f2efe6', '#bfe0ff', clamp(stampU - 0.5) * 2) : PAPER} />
          <Txt x={WG.x0 + 26} y={WG.y0 - 34} size={28} anchor="start" color={PAPER}>
            weights: frozen
          </Txt>
          <rect x={WG.x0 - 22} y={WG.y0 - 20} width={WG.cols * WG.pitch + 12} height={WG.rows * WG.pitch + 8} rx={14} fill="#bfe0ff" fillOpacity={0.04 + 0.06 * clamp(stampU)} stroke="#bfe0ff" strokeOpacity={0.16 + 0.4 * bump(clamp(stampU))} strokeWidth={2} />
          {Array.from({ length: WG.cols * WG.rows }, (_, i) => {
            const cx = WG.x0 + (i % WG.cols) * WG.pitch;
            const cy = WG.y0 + Math.floor(i / WG.cols) * WG.pitch;
            const shade = ((i * 37) % 11) / 11; // fixed, never changing
            return <circle key={i} cx={cx} cy={cy} r={8} fill={mixHex('#2f5f99', BLUE, shade)} opacity={stag(g(scene.weightsU), i, WG.cols * WG.rows, 8)} />;
          })}
        </g>
      )}
      <Txt x={1230} y={392} size={24} anchor="end" color={DIM} opacity={g(scene.gptU)}>
        no gradient updates
      </Txt>
      <Txt x={1230} y={424} size={24} anchor="end" color={DIM} opacity={g(scene.gpt2U)}>
        GPT-3 was shown 32 examples in the prompt
      </Txt>
      <Txt x={1230} y={392} size={24} anchor="end" color={PAPER} opacity={g(scene.behaveU)}>
        behavior changes, parameters don’t
      </Txt>
      <Txt x={1230} y={392} size={24} anchor="end" color={PAPER} opacity={g(scene.sameU)}>
        least squares, not a model
      </Txt>
      <Txt x={1230} y={392} size={24} anchor="end" color={PAPER} opacity={g(scene.hypU) * (1 - g(scene.otherU))}>
        a hypothesis researchers tested
      </Txt>
      <Txt x={1230} y={392} size={24} anchor="end" color={PAPER} opacity={g(scene.otherU)}>
        <tspan x={1230}>clean test lines:</tspan>
        <tspan x={1230} dy={30}>matched least squares</tspan>
      </Txt>
      <Txt x={1230} y={468} size={24} anchor="end" color={DIM} opacity={g(scene.otherU)}>
        <tspan x={1230}>real text:</tspan>
        <tspan x={1230} dy={30}>maybe other algorithms</tspan>
      </Txt>
      <Txt x={1230} y={392} size={24} anchor="end" color={PAPER} opacity={g(scene.biggerU)}>
        bigger models use the examples better
      </Txt>

      {/* ——— the error, big ——— */}
      {g(scene.offU) > 0.01 && k >= 0.999 && (
        <g opacity={g(scene.offU)}>
          <Txt x={1230} y={446} size={28} anchor="end" color={DIM}>
            off by
          </Txt>
          <BigNum x={1230} y={540} value={fmt(err)} size={104} color={err < 1 ? mixHex('#ffffff', GREEN, clamp(1 - err)) : WHITE_OR(err)} />
          <Txt x={1230 - 170} y={446} size={26} anchor="end" color={DIM} opacity={g(scene.histU)}>
            6 → 1.5 → 0.9
          </Txt>
        </g>
      )}

      {/* ——— L8: a model that will say anything ——— */}
      {g(scene.bubbleU) > 0.01 && (
        <g opacity={clamp(g(scene.bubbleU))} transform={`translate(1080 470) scale(${0.7 + 0.3 * clamp(g(scene.bubbleU))}) translate(-1080 -470)`}>
          <path d="M950 430 h260 a18 18 0 0 1 18 18 v44 a18 18 0 0 1 -18 18 h-200 l-26 22 l4 -22 h-38 a18 18 0 0 1 -18 -18 v-44 a18 18 0 0 1 18 -18 z" fill="#2a2d36" stroke={GREY} strokeWidth={2} />
          <Txt x={1080} y={482} size={34} color={GREY} weight={800}>
            ? ? ?
          </Txt>
          <Txt x={1230} y={574} size={26} anchor="end" color={GOLD_LIT}>
            next: make it helpful
          </Txt>
        </g>
      )}
    </g>
  );
}
const WHITE_OR = (err: number): string => (err > 3 ? mixHex('#ffffff', RED, 0.55) : '#ffffff');

export const vizScene = () => scene;

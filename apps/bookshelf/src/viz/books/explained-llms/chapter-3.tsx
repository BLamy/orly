// Language Models, chapter 3: the published fit of loss against compute, drawn on ordinary axes as a discouraging
// elbow; the axes stretch into powers of ten and the same curve unbends into a straight line you can extend.
import { MathLabel, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import { BigNum, CastDefs, DIM, Dust, GOLD_LIT, GREY, PAPER, RED, Spotlight, Txt, bump, clamp, lerp, mixHex, smooth } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-llms-3';

// ---------------------------------------------------------------------------
// The published fit (Kaplan et al. 2020, compute-efficient training): L = (3.1e8 / C)^0.050, C in PF-days.
// 1 PF-day: 2.66, 10: 2.37, 100: 2.11; every tenfold multiplies the loss by 10^-0.05 = 0.89.
// Once data is the limit, loss can only fall as C^-0.03; that line meets this one near 10^4 PF-days, loss 1.7.
// ---------------------------------------------------------------------------
const CC = 3.1e8;
const ALPHA = 0.05;
const loss = (C: number): number => Math.pow(CC / C, ALPHA);
const CROSS_C = 1e4;
const CROSS_L = loss(CROSS_C); // 1.68
const dataLoss = (C: number): number => CROSS_L * Math.pow(C / CROSS_C, -0.03);

// ---------------------------------------------------------------------------
// The plot: ordinary axes (0..100 PF-days, 0..5 nats) or logarithmic ones (1e-5..1e7, 1..5), and anything between.
// ---------------------------------------------------------------------------
const PL = { x0: 150, x1: 1150, y0: 470, y1: 110 };
const W = PL.x1 - PL.x0;
const H = PL.y0 - PL.y1;
const E0 = -5;
const E1 = 7;
const xLin = (C: number): number => PL.x0 + (C / 100) * W;
const xLog = (C: number): number => PL.x0 + ((Math.log10(C) - E0) / (E1 - E0)) * W;
const yLin = (L: number): number => PL.y0 - (L / 5) * H;
const yLog = (L: number): number => PL.y0 - (Math.log(L) / Math.log(5)) * H;
const SOLID_E = [-5, 2]; // the fit, drawn across the range it is plotted on
const SAMPLES = Array.from({ length: 141 }, (_, i) => Math.pow(10, SOLID_E[0] + (i / 140) * (SOLID_E[1] - SOLID_E[0])));
const STAR_C = Math.pow(10, 6.3);
const STEP_C = [1, 10, 100];
const DECADES = Array.from({ length: E1 - E0 + 1 }, (_, i) => E0 + i);
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const decadeLabel = (e: number): string => (e === 0 ? '1' : e === 1 ? '10' : e === 2 ? '100' : `10${String(e).split('').map((ch) => SUP[ch]).join('')}`);

// ---------------------------------------------------------------------------
// The timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const c = (name: string, v = 0) => tl.channel<number>(name, v);

  const life = c('life');
  const axesU = c('axesU');
  const dotU = c('dotU');
  const moreU = c('moreU');
  const guessU = c('guessU');
  const linTicks = c('linTicks');
  const draw = c('draw');
  const fitTagU = c('fitTagU');
  const hiU = c('hiU');
  const wallU = c('wallU');
  const tenU = c('tenU');
  const m = c('m'); // ordinary → logarithmic
  const goldU = c('goldU');
  const braceU = c('braceU');
  const formulaU = c('formulaU');
  const glossU = c('glossU');
  const kaplanU = c('kaplanU');
  const sixU = c('sixU');
  const notOursU = c('notOursU');
  const vx = c('vx', 640);
  const vy = c('vy', 360);
  const vk = c('vk', 1);
  const slopeU = c('slopeU');
  const stepsU = c('stepsU');
  const elevenU = c('elevenU');
  const bigU = c('bigU');
  const extendU = c('extendU');
  const starU = c('starU');
  const readU = c('readU');
  const glowU = c('glowU');
  const dataU = c('dataU');
  const breakU = c('breakU');
  const crossU = c('crossU');
  const rulerU = c('rulerU');
  const predU = c('predU');
  const untilU = c('untilU');
  const cardU = c('cardU');

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 · how much better as you spend more?
  tl.tween(axesU, 1, { at: 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(dotU, 1, { at: voice.on(0, 'spend'), dur: 0.6, ease: ease.pop });
  tl.tween(moreU, 1, { at: voice.on(0, 'more compute'), dur: 0.5, ease: ease.enter });
  tl.tween(moreU, 2, { at: voice.on(0, 'more data'), dur: 0.5, ease: ease.enter });
  tl.tween(moreU, 3, { at: voice.on(0, 'more parameters'), dur: 0.5, ease: ease.enter });
  tl.tween(guessU, 1, { at: voice.on(0, 'plateau'), dur: 1.2, ease: ease.draw });

  // 1 · the ordinary plot: an elbow
  const t1 = voice.at(1);
  for (const ch of [dotU, guessU]) tl.tween(ch, 0, { at: t1, dur: 0.5, ease: ease.move });
  tl.tween(moreU, 0, { at: t1, dur: 0.5, ease: ease.move });
  tl.tween(linTicks, 1, { at: t1, dur: 0.6, ease: ease.enter });
  tl.tween(draw, 1, { at: t1 + 0.2, dur: 2.2, ease: ease.draw });
  tl.tween(fitTagU, 1, { at: voice.on(1, 'ordinary'), dur: 0.5, ease: ease.enter });
  tl.tween(hiU, 1, { at: voice.on(1, 'flatten'), dur: 0.6, ease: ease.enter });
  tl.tween(wallU, 1, { at: voice.on(1, 'wall') - 0.1, dur: 0.6, ease: ease.enter });

  // 2 · redraw it on logarithmic axes
  const t2 = voice.at(2);
  tl.tween(wallU, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(linTicks, 0, { at: voice.on(2, 'logarithmic'), dur: 0.6, ease: ease.move });
  tl.tween(tenU, 1, { at: voice.on(2, 'logarithmic'), dur: 0.5, ease: ease.enter });
  tl.tween(m, 1, { at: voice.on(2, 'stretching'), dur: 2.4, ease: ease.move });
  tl.tween(goldU, 1, { at: voice.on(2, 'straight'), dur: 0.7, ease: ease.enter });
  tl.tween(braceU, 1, { at: voice.on(2, 'many orders'), dur: 1.0, ease: ease.draw });

  // 3 · a power law, published
  tl.tween(tenU, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(formulaU, 1, { at: voice.on(3, 'power law'), dur: 0.6, ease: ease.enter });
  tl.tween(glossU, 1, { at: voice.on(3, 'loss falls'), dur: 0.5, ease: ease.enter });
  tl.tween(fitTagU, 0, { at: voice.on(3, 'kaplan') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(kaplanU, 1, { at: voice.on(3, 'kaplan'), dur: 0.5, ease: ease.enter });
  tl.tween(notOursU, 1, { at: voice.on(3, 'kaplan'), dur: 0.5, ease: ease.enter });
  tl.tween(sixU, 1, { at: voice.on(3, 'more than six'), dur: 0.5, ease: ease.enter });

  // 4 · the slope; every tenfold, the same fraction
  const t4 = voice.at(4);
  tl.tween(glossU, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(braceU, 0, { at: t4, dur: 0.4, ease: ease.move });
  for (const ch of [formulaU, kaplanU, notOursU]) tl.tween(ch, 0, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(vx, 650, { at: t4, dur: 1.3, ease: ease.move });
  tl.tween(vy, 277, { at: t4, dur: 1.3, ease: ease.move });
  tl.tween(vk, 2.6, { at: t4, dur: 1.3, ease: ease.move });
  tl.tween(slopeU, 1, { at: voice.on(4, 'slope'), dur: 0.8, ease: ease.draw });
  tl.tween(stepsU, 1, { at: voice.on(4, 'every tenfold'), dur: 1.6, ease: ease.move });
  tl.tween(bigU, 1, { at: voice.on(4, 'every tenfold'), dur: 0.5, ease: ease.enter });
  tl.tween(elevenU, 1, { at: voice.on(4, 'eleven'), dur: 0.6, ease: ease.enter });

  // 5 · extend it
  const t5 = voice.at(5);
  for (const ch of [slopeU, stepsU, elevenU, bigU]) tl.tween(ch, 0, { at: voice.at(5) + 0.9, dur: 0.6, ease: ease.move });
  tl.tween(vx, 640, { at: t5 + 0.9, dur: 1.4, ease: ease.move });
  tl.tween(vy, 360, { at: t5 + 0.9, dur: 1.4, ease: ease.move });
  tl.tween(vk, 1, { at: t5 + 0.9, dur: 1.4, ease: ease.move });
  tl.tween(braceU, 1, { at: t5 + 2.0, dur: 0.6, ease: ease.enter });
  for (const ch of [formulaU, kaplanU]) tl.tween(ch, 1, { at: t5 + 2.0, dur: 0.6, ease: ease.enter });
  tl.tween(extendU, 1, { at: voice.on(5, 'extend'), dur: 1.4, ease: ease.draw });
  tl.tween(starU, 1, { at: voice.on(5, 'extend') + 1.2, dur: 0.6, ease: ease.pop });
  tl.tween(readU, 1, { at: voice.on(5, 'forecast'), dur: 1.0, ease: ease.draw });
  tl.tween(braceU, 0, { at: voice.on(5, 'forecast') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(glowU, 1, { at: voice.on(5, 'before spending'), dur: 0.5, ease: ease.enter });

  // 6 · the honest caveat
  const t6 = voice.at(6);
  tl.tween(readU, 0, { at: t6, dur: 0.5, ease: ease.move });
  tl.tween(braceU, 1, { at: t6 + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(glowU, 0, { at: t6, dur: 0.5, ease: ease.move });
  tl.tween(formulaU, 0, { at: t6, dur: 0.5, ease: ease.move });
  tl.tween(glowU, 0, { at: t6, dur: 0.01 });
  tl.tween(dataU, 1, { at: voice.on(6, 'honest'), dur: 1.4, ease: ease.draw });
  tl.tween(breakU, 1, { at: voice.on(6, 'break'), dur: 0.8, ease: ease.move });
  tl.tween(crossU, 1, { at: voice.on(6, 'data and'), dur: 0.5, ease: ease.enter });
  tl.tween(starU, 0, { at: voice.on(6, 'break') + 1.0, dur: 0.8, ease: ease.move });
  tl.tween(kaplanU, 0, { at: voice.at(7), dur: 0.6, ease: ease.move });
  tl.tween(notOursU, 0, { at: voice.on(6, 'break'), dur: 0.5, ease: ease.move });

  // 7 · a line you could plan around
  const t7 = voice.at(7);
  tl.tween(crossU, 0, { at: t7 + 1.2, dur: 0.5, ease: ease.move });
  tl.tween(rulerU, 1, { at: voice.on(7, 'straight line'), dur: 1.2, ease: ease.move });
  tl.tween(predU, 1, { at: voice.on(7, 'predictable'), dur: 0.6, ease: ease.enter });
  tl.tween(untilU, 1, { at: voice.on(7, 'smooth'), dur: 0.6, ease: ease.enter });

  // 8 · and then, a new task from the prompt
  tl.tween(rulerU, 0, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(cardU, 1, { at: voice.on(8, 'learning'), dur: 1.0, ease: ease.move });

  return {
    tl,
    life,
    axesU,
    dotU,
    moreU,
    guessU,
    linTicks,
    draw,
    fitTagU,
    hiU,
    wallU,
    tenU,
    m,
    goldU,
    braceU,
    formulaU,
    glossU,
    kaplanU,
    sixU,
    notOursU,
    vx,
    vy,
    vk,
    slopeU,
    stepsU,
    elevenU,
    bigU,
    extendU,
    starU,
    readU,
    glowU,
    dataU,
    breakU,
    crossU,
    rulerU,
    predU,
    untilU,
    cardU,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (ch: ChannelRef<number>): number => s.get(ch);
  const life = g(scene.life);
  const m = g(scene.m);
  const vx = g(scene.vx);
  const vy = g(scene.vy);
  const vk = g(scene.vk);
  const V = (x: number, y: number): [number, number] => [640 + (x - vx) * vk, 360 + (y - vy) * vk];
  const X = (C: number): number => lerp(xLin(C), xLog(C), m);
  const Y = (L: number): number => lerp(yLin(L), yLog(L), m);
  const P = (C: number, L: number): [number, number] => V(X(C), Y(L));
  const pts = (list: [number, number][]): string => list.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

  const axesU = g(scene.axesU);
  const goldU = g(scene.goldU);
  const lineColor = mixHex('#f2efe6', GOLD_LIT, goldU);
  const breakU = g(scene.breakU);

  // the fit, drawn up to `draw` of its length on screen
  const draw = g(scene.draw);
  const solid = SAMPLES.map((C) => P(C, loss(C)));
  let drawn = solid;
  if (draw < 0.999) {
    const lens = [0];
    for (let i = 1; i < solid.length; i++) lens.push(lens[i - 1] + Math.hypot(solid[i][0] - solid[i - 1][0], solid[i][1] - solid[i - 1][1]));
    const want = lens[lens.length - 1] * draw;
    drawn = [];
    for (let i = 0; i < solid.length; i++) {
      if (lens[i] <= want) drawn.push(solid[i]);
      else {
        const a = solid[i - 1];
        const u = (want - lens[i - 1]) / (lens[i] - lens[i - 1]);
        drawn.push([lerp(a[0], solid[i][0], u), lerp(a[1], solid[i][1], u)]);
        break;
      }
    }
  }
  const hiPts = SAMPLES.filter((C) => C >= 10).map((C) => P(C, loss(C)));

  // axes and ticks
  const [ax0, ay0] = V(PL.x0, PL.y0);
  const [ax1] = V(PL.x1, PL.y0);
  const [, ayTop] = V(PL.x0, PL.y1);
  const linTicks = g(scene.linTicks);
  const yVals = [0, 1, 2, 3, 4, 5];

  // the readout of the slope steps (L4)
  const stepsU = g(scene.stepsU);
  const slopeU = g(scene.slopeU);
  const elevenU = g(scene.elevenU);
  const stepPts = STEP_C.map((C) => P(C, loss(C)));

  // forecast and the caveat
  const extendU = g(scene.extendU);
  const extPts = Array.from({ length: 41 }, (_, i) => Math.pow(10, 2 + (i / 40) * (6.3 - 2))).map((C) => P(C, loss(C)));
  const extShown = extPts.slice(0, Math.max(1, Math.round(extendU * 40) + 1));
  const crossIdx = extPts.findIndex((_, i) => 2 + (i / 40) * 4.3 >= 4);
  const star = P(STAR_C, loss(STAR_C));
  const starU = g(scene.starU);
  const dataU = g(scene.dataU);
  const dataPts = Array.from({ length: 41 }, (_, i) => Math.pow(10, 1 + (i / 40) * 6)).map((C) => P(C, dataLoss(C)));
  const cross = P(CROSS_C, CROSS_L);

  // a spark of light that runs along the line forever
  const sparkT = (life * 0.16) % 1;
  const spark = solid[Math.min(solid.length - 1, Math.floor(sparkT * (solid.length - 1)))];

  // the ruler along the line
  const rulerU = g(scene.rulerU);
  const rA = P(1e-5, loss(1e-5));
  const rB = P(1e3, loss(1e3));
  const rAng = (Math.atan2(rB[1] - rA[1], rB[0] - rA[0]) * 180) / Math.PI;
  const rLen = Math.hypot(rB[0] - rA[0], rB[1] - rA[1]);

  const cardU = g(scene.cardU);
  const braceU = g(scene.braceU);
  const [bx0] = P(1e-5, 1);
  const [bx1] = P(1e2, 1);

  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-under`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GOLD_LIT} stopOpacity="0.16" />
          <stop offset="1" stopColor={GOLD_LIT} stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${ID}-plot`}>
          <rect x={40} y={40} width={1200} height={560} />
        </clipPath>
      </defs>
      <Spotlight id={ID} cx={640} cy={300} rx={700} ry={360} />
      <Dust t={life} />

      <g clipPath={`url(#${ID}-plot)`}>
        {/* faint decade grid, once the axes are logarithmic */}
        {m > 0.05 &&
          DECADES.map((e) => {
            const [x] = P(Math.pow(10, e), 1);
            if (x < ax0 - 1 || x > ax1 + 1) return null;
            return <line key={e} x1={x} x2={x} y1={ayTop} y2={ay0} stroke="#ffffff" strokeOpacity={0.05 * m} />;
          })}

        {/* axes */}
        <g opacity={clamp(axesU * 2)}>
          <path d={`M${ax0} ${lerp(ay0, ayTop, axesU)} V${ay0} H${lerp(ax0, ax1, axesU)}`} fill="none" stroke={GREY} strokeWidth={2} />
          <path d={`M${ax1 - 12} ${ay0 - 7} L${ax1} ${ay0} L${ax1 - 12} ${ay0 + 7}`} fill="none" stroke={GREY} strokeWidth={2} opacity={axesU > 0.98 ? 1 : 0} />
        </g>
        {/* tick marks */}
        {DECADES.map((e) => {
          const [x] = P(Math.pow(10, e), 1);
          if (x < ax0 - 1 || x > ax1 + 1) return null;
          return <line key={e} x1={x} x2={x} y1={ay0} y2={ay0 + 9} stroke={GREY} strokeWidth={2} opacity={clamp(m * 3)} />;
        })}
        {yVals.map((v) => {
          const [, y] = V(PL.x0, v > 0 ? lerp(yLin(v), yLog(v), m) : PL.y0);
          const op = v === 0 ? 1 - m : 1;
          return <line key={v} x1={ax0 - 9} x2={ax0} y1={y} y2={y} stroke={GREY} strokeWidth={2} opacity={op * Math.max(linTicks, m)} />;
        })}

        {/* L0: a model, and two guesses about what more compute buys */}
        {g(scene.dotU) > 0.01 && (
          <g opacity={g(scene.dotU)}>
            {(() => {
              const gu = g(scene.guessU);
              const d0: [number, number] = [260, 190];
              const flat = Array.from({ length: 30 }, (_, i) => {
                const u = (i / 29) * gu;
                return [d0[0] + u * 820, d0[1] + 150 * (1 - Math.exp(-u * 5))] as [number, number];
              });
              const fall = Array.from({ length: 2 }, (_, i) => [d0[0] + i * gu * 820, d0[1] + i * gu * 250] as [number, number]);
              return (
                <g>
                  {gu > 0.01 && <path d={pts(flat)} fill="none" stroke={RED} strokeWidth={3} strokeDasharray="10 8" />}
                  {gu > 0.01 && <path d={pts(fall)} fill="none" stroke={GOLD_LIT} strokeWidth={3} strokeDasharray="10 8" />}
                  <circle cx={d0[0]} cy={d0[1]} r={11} fill={PAPER} />
                  <circle cx={d0[0]} cy={d0[1]} r={20} fill="none" stroke={PAPER} strokeOpacity={0.3} strokeWidth={2} />
                  <Txt x={d0[0]} y={d0[1] - 32} size={26} color={PAPER}>
                    a model
                  </Txt>
                  <Txt x={1085} y={d0[1] + 150 - 18} size={30} anchor="end" color={RED} opacity={clamp(gu * 2 - 1)}>
                    plateau?
                  </Txt>
                  <Txt x={1085} y={d0[1] + 250 + 44} size={30} anchor="end" color={GOLD_LIT} opacity={clamp(gu * 2 - 1)}>
                    keep paying?
                  </Txt>
                </g>
              );
            })()}
          </g>
        )}

        {/* L1: the wall it seems to hit */}
        {g(scene.wallU) > 0.01 && (
          <g opacity={g(scene.wallU)}>
            <rect x={ax1 - 26} y={ayTop + 20} width={26} height={ay0 - ayTop - 20} fill={RED} opacity={0.18} />
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1={ax1 - 26} x2={ax1} y1={ayTop + 40 + i * 27} y2={ayTop + 20 + i * 27} stroke={RED} strokeOpacity={0.6} strokeWidth={2} />
            ))}
            <Txt x={ax1 - 40} y={PL.y1 + 90} size={30} anchor="end" color={RED}>
              ordinary axes: it looks like a wall
            </Txt>
          </g>
        )}

        {/* the fit */}
        {draw > 0.001 && (
          <g>
            {draw > 0.99 && (
              <path d={`${pts(solid)} L${solid[solid.length - 1][0]} ${ay0} L${solid[0][0]} ${ay0} Z`} fill={`url(#${ID}-under)`} opacity={0.9} />
            )}
            <path d={pts(drawn)} fill="none" stroke={lineColor} strokeWidth={10} strokeOpacity={0.12} strokeLinecap="round" strokeLinejoin="round" />
            <path d={pts(drawn)} fill="none" stroke={lineColor} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
            {g(scene.hiU) > 0.01 && goldU < 0.99 && draw > 0.99 && <path d={pts(hiPts)} fill="none" stroke={GOLD_LIT} strokeWidth={5} strokeLinecap="round" opacity={g(scene.hiU) * (1 - goldU)} />}
            {draw > 0.99 && <circle cx={spark[0]} cy={spark[1]} r={7} fill="#ffffff" opacity={0.55 * bump(sparkT)} />}
          </g>
        )}

        {/* L5: the forecast, and where it should not be trusted */}
        {extendU > 0.01 && (
          <g>
            <path d={pts(extShown.slice(0, crossIdx + 1 > extShown.length ? extShown.length : crossIdx + 1))} fill="none" stroke={GOLD_LIT} strokeWidth={4} strokeDasharray="12 9" strokeLinecap="round" />
            {extShown.length > crossIdx + 1 && (
              <path d={pts(extShown.slice(crossIdx))} fill="none" stroke={mixHex('#f3bd2e', '#7b8494', breakU)} strokeWidth={4} strokeDasharray="12 9" strokeLinecap="round" />
            )}
          </g>
        )}
        {dataU > 0.01 && (
          <g>
            <path d={pts(dataPts.slice(0, Math.max(2, Math.round(dataU * 40) + 1)))} fill="none" stroke={RED} strokeWidth={4} strokeLinecap="round" />
            {(() => {
              const a = dataPts[0];
              const b = dataPts[10];
              const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
              return (
                <g transform={`translate(${a[0]} ${a[1]}) rotate(${ang})`}>
                  <Txt x={4} y={32} size={24} anchor="start" color={RED} opacity={clamp(dataU * 2 - 1) * (1 - clamp(rulerU * 3))}>
                    <tspan x={4}>data-limited:</tspan>
                    <tspan x={4} dy={28}>slope −0.03 (same paper)</tspan>
                  </Txt>
                </g>
              );
            })()}
          </g>
        )}
        {starU > 0.01 && (
          <g opacity={clamp(starU)}>
            {g(scene.glowU) > 0.01 && <circle cx={star[0]} cy={star[1]} r={46 + 6 * Math.sin(life * 4)} fill={`url(#${ID}-glow)`} opacity={g(scene.glowU) * (1 - breakU)} />}
            <path
              d={Array.from({ length: 10 }, (_, i) => {
                const r = i % 2 ? 9 : 22;
                const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
                return `${i ? 'L' : 'M'}${(star[0] + Math.cos(a) * r * starU).toFixed(1)} ${(star[1] + Math.sin(a) * r * starU).toFixed(1)}`;
              }).join(' ') + 'Z'}
              fill={mixHex('#f3bd2e', '#7b8494', breakU)}
            />
            <Txt x={star[0] + 44} y={star[1] + 50} size={26} anchor="end" color={mixHex('#f3bd2e', '#a3adbd', breakU)}>
              a model bigger than any built
            </Txt>
          </g>
        )}
        {g(scene.readU) > 0.01 && (
          <g opacity={clamp(g(scene.readU) * 2)}>
            <line x1={star[0] - 24} x2={lerp(star[0] - 24, ax0 + 4, g(scene.readU))} y1={star[1]} y2={star[1]} stroke={GOLD_LIT} strokeWidth={2.5} strokeDasharray="5 6" />
            <Txt x={ax0 + 18} y={star[1] - 14} size={26} anchor="start" color={GOLD_LIT} opacity={clamp(g(scene.readU) * 2 - 1)}>
              predicted before training
            </Txt>
          </g>
        )}
        {breakU > 0.01 && (
          <g opacity={breakU}>
            <circle cx={cross[0]} cy={cross[1]} r={11} fill={GOLD_LIT} />
            <circle cx={cross[0]} cy={cross[1]} r={20 + 3 * Math.sin(life * 3)} fill="none" stroke={GOLD_LIT} strokeOpacity={0.5} strokeWidth={2} />
            <Txt x={cross[0] - 10} y={cross[1] - 72} size={26} anchor="middle" color={PAPER} opacity={1 - g(scene.untilU)}>
              laws expected to break down
            </Txt>
            <Txt x={cross[0] - 10} y={cross[1] - 40} size={26} anchor="middle" color={PAPER} opacity={1 - g(scene.untilU)}>
              at or before here
            </Txt>
            <Txt x={cross[0] - 10} y={cross[1] - 40} size={28} anchor="middle" color={PAPER} opacity={g(scene.untilU)}>
              until the data runs out
            </Txt>
          </g>
        )}

        {/* L2: the span of the line */}
        {braceU > 0.01 && (
          <g opacity={clamp(braceU * 2)}>
            <path d={`M${bx0} ${ay0 - 24} V${ay0 - 14} H${lerp(bx0, bx1, braceU)}${braceU > 0.98 ? ` V${ay0 - 24}` : ''}`} fill="none" stroke={GOLD_LIT} strokeWidth={3} />
            <Txt x={(bx0 + bx1) / 2} y={ay0 - 36} size={26} color={GOLD_LIT} opacity={clamp(braceU * 2 - 1) * (1 - g(scene.sixU))}>
              many orders of magnitude
            </Txt>
            <Txt x={(bx0 + bx1) / 2} y={ay0 - 36} size={26} color={GOLD_LIT} opacity={clamp(braceU * 2 - 1) * g(scene.sixU)}>
              more than six orders of magnitude
            </Txt>
          </g>
        )}

        {/* L4: the slope and the tenfold steps: down by a fraction, along by ×10 */}
        {(slopeU > 0.01 || stepsU > 0.01) && (
          <g>
            {stepPts.slice(0, 2).map((p, i) => {
              const q = stepPts[i + 1];
              const u = i === 0 ? Math.max(slopeU, clamp(stepsU * 2)) : clamp(stepsU * 2 - 1);
              if (u <= 0) return null;
              return (
                <g key={i} opacity={clamp(u * 2)}>
                  <path d={`M${p[0]} ${p[1]} V${lerp(p[1], q[1], clamp(u * 2))} H${lerp(p[0], q[0], clamp(u * 2 - 1))}`} fill="none" stroke={PAPER} strokeWidth={2.5} />
                  <Txt x={p[0] + 70} y={q[1] + 34} size={26} color={DIM} opacity={clamp(stepsU * 3)}>
                    ×10
                  </Txt>
                  <Txt x={p[0] - 12} y={(p[1] + q[1]) / 2 + 11} size={30} anchor="end" color={GOLD_LIT} weight={700} opacity={elevenU}>
                    −11%
                  </Txt>
                </g>
              );
            })}
            <Txt x={stepPts[0][0] + 108} y={stepPts[1][1] + 40} size={30} color={PAPER} opacity={slopeU * (1 - clamp(stepsU * 3))}>
              slope = −0.050
            </Txt>
            {stepPts.map((p, i) => (
              <g key={i} opacity={clamp(stepsU * 3 - i)}>
                <circle cx={p[0]} cy={p[1]} r={9} fill={GOLD_LIT} stroke="#000" strokeOpacity={0.4} />
                <Txt x={p[0] + 18} y={p[1] - 20} size={30} anchor="start" color={PAPER} weight={700}>
                  {loss(STEP_C[i]).toFixed(2)}
                </Txt>
                <Txt x={p[0] + 18} y={p[1] - 54} size={21} anchor="start" color={DIM}>
                  {`${STEP_C[i]} PF-day${i ? 's' : ''}`}
                </Txt>
              </g>
            ))}
            <Txt x={stepPts[0][0] - 110} y={stepPts[0][1] + 120} size={22} anchor="end" color={DIM} opacity={clamp(stepsU * 3 - 1)}>
              worked out from the fit
            </Txt>
          </g>
        )}
      </g>

      {/* ——— axis labels ——— */}
      <g opacity={clamp(axesU * 2 - 1) * (vk < 1.05 ? 1 : clamp(1 - (vk - 1) * 4))}>
        <Txt x={PL.x0 - 6} y={PL.y1 - 26} size={24} anchor="start" color={DIM} weight={600}>
          loss, in nats per token ↓
        </Txt>
        <Txt x={PL.x1} y={PL.y0 + 64} size={24} anchor="end" color={DIM} weight={600}>
          compute, in petaflop-days →
        </Txt>
        {/* ordinary tick labels */}
        <text fontSize={22} fontFamily="inherit" fontWeight={600} textAnchor="middle" fill={DIM} opacity={linTicks * (1 - m)}>
          {[0, 25, 50, 75, 100].map((v) => (
            <tspan key={v} x={xLin(v)} y={PL.y0 + 32}>
              {v}
            </tspan>
          ))}
        </text>
        {/* powers of ten */}
        <text fontSize={21} fontWeight={600} textAnchor="middle" fill={DIM} opacity={clamp(m * 2 - 0.6)}>
          {DECADES.filter((e) => (e % 2 === 0 || e === 1) && P(Math.pow(10, e), 1)[0] <= PL.x1 + 1).map((e) => {
            const [x] = P(Math.pow(10, e), 1);
            return (
              <tspan key={e} x={x} y={PL.y0 + 32}>
                {decadeLabel(e)}
              </tspan>
            );
          })}
        </text>
        <text fontSize={22} fontWeight={600} textAnchor="end" fill={DIM} opacity={Math.max(linTicks, m)}>
          {yVals.map((v) => (
            <tspan key={v} x={PL.x0 - 16} y={(v > 0 ? lerp(yLin(v), yLog(v), m) : PL.y0) + 7} fillOpacity={v === 0 ? 1 - m : 1}>
              {v}
            </tspan>
          ))}
        </text>
      </g>
      <Txt x={PL.x1} y={PL.y0 - 30} size={28} anchor="end" color={GOLD_LIT} opacity={g(scene.tenU)}>
        each tick = ×10
      </Txt>

      {/* ——— labels on the line ——— */}
      <Txt x={lerp(xLin(30), 170, m)} y={lerp(yLin(loss(30)) - 28, 300, m)} size={26} anchor="start" color={mixHex('#f2efe6', GOLD_LIT, goldU)} opacity={g(scene.fitTagU)}>
        the published fit
      </Txt>
      {g(scene.formulaU) > 0.01 && (
        <MathLabel tex={'\\text{loss} = \\left(\\dfrac{3.1\\times 10^{8}}{C}\\right)^{0.050}'} x={930} y={168} fontSize={34} color={GOLD_LIT} opacity={g(scene.formulaU)} />
      )}
      <Txt x={930} y={248} size={24} color={DIM} opacity={g(scene.glossU)}>
        compute raised to a small negative power
      </Txt>
      <Txt x={170} y={300} size={24} anchor="start" color={PAPER} opacity={g(scene.kaplanU)}>
        published fit, Kaplan et al. 2020
      </Txt>
      <Txt x={170} y={332} size={22} anchor="start" color={DIM} opacity={g(scene.notOursU)}>
        not our measurement
      </Txt>

      {/* L4: the big number */}
      {g(scene.bigU) > 0.01 && (
        <g opacity={g(scene.bigU)}>
          <Txt x={1220} y={130} size={30} anchor="end" color={DIM}>
            10^−0.05 = 0.89
          </Txt>
          <BigNum x={1220} y={226} value="× 0.89" unit="each ×10" size={92} />
        </g>
      )}

      {/* L6: where the two limits cross */}
      {g(scene.crossU) > 0.01 && (
        <g opacity={g(scene.crossU)}>
          <Txt x={1220} y={112} size={26} anchor="end" color={DIM}>
            cross at about
          </Txt>
          <BigNum x={1220} y={180} value="10⁴" unit="PF-days" size={66} />
          <Txt x={1220} y={222} size={28} anchor="end" color={PAPER}>
            loss about 1.7 nats
          </Txt>
        </g>
      )}

      {/* L7: the ruler, and what it promises */}
      {rulerU > 0.01 && (
        <g opacity={clamp(rulerU * 2)} transform={`translate(${rA[0]} ${rA[1]}) rotate(${rAng}) translate(0 ${28 + (1 - rulerU) * 30})`}>
          <rect x={0} y={-16} width={rLen * smooth(rulerU)} height={20} rx={3} fill="#e8d9b0" fillOpacity={0.16} stroke="#e8d9b0" strokeOpacity={0.7} strokeWidth={1.5} />
          {Array.from({ length: Math.floor(rLen / 22) }, (_, i) => (i * 22 < rLen * smooth(rulerU) ? <line key={i} x1={i * 22} x2={i * 22} y1={4} y2={i % 5 === 0 ? -10 : -4} stroke="#e8d9b0" strokeOpacity={0.8} strokeWidth={1.4} /> : null))}
        </g>
      )}
      <Txt x={P(1e-3, 1)[0]} y={P(1e-3, loss(1e-3))[1] - 46} size={30} anchor="start" color={GOLD_LIT} weight={700} opacity={g(scene.predU)}>
        smooth and predictable
      </Txt>

      {/* L8: a new task, in the prompt */}
      {cardU > 0.01 && (
        <g opacity={clamp(cardU * 2)} transform={`translate(0 ${(1 - smooth(cardU)) * 40})`}>
          <rect x={870} y={118} width={330} height={96} rx={14} fill={`url(#${ID}-chip)`} stroke={GOLD_LIT} strokeWidth={2.2} />
          <Txt x={1035} y={178} size={34} color={PAPER} weight={700}>
            2 → 5, 3 → 7, …
          </Txt>
          <Txt x={1035} y={250} size={26} color={GOLD_LIT}>
            a new task, in the prompt
          </Txt>
          <path d={`M${P(1e2, loss(1e2))[0] + 10} ${P(1e2, loss(1e2))[1] - 16} Q 820 210 ${lerp(860, 866, cardU)} 172`} fill="none" stroke={GOLD_LIT} strokeWidth={3.5} strokeLinecap="round" strokeDasharray="300" strokeDashoffset={300 * (1 - clamp(cardU * 1.4 - 0.2))} />
          <path d="M852 162 L868 172 L854 184" fill="none" stroke={GOLD_LIT} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={clamp(cardU * 3 - 2)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

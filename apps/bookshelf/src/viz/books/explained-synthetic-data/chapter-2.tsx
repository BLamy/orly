// Synthetic Data, chapter 2: the model curve cranked through thirty real generations of its own samples;
// it narrows into a spike and wanders off center, then the whole run is drawn as spread against generation.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BOOK,
  Bell,
  CastDefs,
  Check,
  Cross,
  Dot,
  FILTER,
  GENS,
  Gate,
  INK,
  KEPT,
  MODEL,
  NumberLine,
  QUIET,
  RAW,
  TRUTH,
  Tag,
  Txt,
  bellSlice,
  clamp,
  dotStack,
  gauss,
  genAt,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const CH = 2;
const id = (s: string) => `${BOOK}-${CH}-${s}`;

const BASE = 450;
const BIN = 0.12;
const PILES = RAW.map((g) => dotStack(g.samples, BIN));

// The spread chart, on the right once the curve moves left.
const CX0 = 730;
const CX1 = 1170;
const CY0 = 450;
const chX = (g: number) => CX0 + (g / GENS) * (CX1 - CX0);
const chY = (sd: number) => CY0 - sd * 280;
const tracePath = (upTo: number) => {
  const n = Math.max(1, Math.min(GENS, Math.floor(upTo)));
  let d = `M${chX(0)} ${chY(RAW[0].sd)}`;
  for (let i = 1; i <= n; i++) d += `L${chX(i).toFixed(1)} ${chY(RAW[i].sd).toFixed(1)}`;
  if (upTo < GENS && upTo > n) {
    const f = upTo - n;
    d += `L${chX(upTo).toFixed(1)} ${chY(lerp(RAW[n].sd, RAW[n + 1].sd, f)).toFixed(1)}`;
  }
  return d;
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const T = tl.channel('T', 0);
  tl.tween(T, D, { at: 0, dur: D, ease: ease.linear });
  const n = (name: string, v = 0) => tl.channel(name, v);

  // line 0
  const truth = n('truth');
  tl.tween(truth, 1, { at: 0, dur: 1.1, ease: ease.draw });
  const model = n('model');
  tl.tween(model, 1, { at: 0.9, dur: 0.8, ease: ease.enter });
  const counter = n('counter');
  tl.tween(counter, 1, { at: voice.on(0, 'thirty') - 0.05, dur: 0.5, ease: ease.pop });
  const gen = n('gen');
  tl.tween(gen, 0.55, { at: voice.on(0, 'fifty'), dur: 1.6, ease: ease.linear });
  const each = n('each');
  tl.tween(each, 1, { at: voice.on(0, 'fifty'), dur: 0.5, ease: ease.enter });
  tl.tween(each, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.move });
  const ghost = n('ghost');
  tl.tween(ghost, 1, { at: voice.on(0, 'never'), dur: 0.8, ease: ease.move });
  const sim = n('sim');
  tl.tween(sim, 1, { at: voice.on(0, 'actually'), dur: 0.5, ease: ease.enter });

  // line 1: generation one
  tl.tween(gen, 1, { at: voice.on(1, 'generation'), dur: 1.0, ease: ease.move });
  const slivers = n('slivers');
  tl.tween(slivers, 1, { at: voice.on(1, 'tails'), dur: 0.6, ease: ease.enter });
  const usual = n('usual');
  tl.tween(usual, 1, { at: voice.on(1, 'about') - 0.05, dur: 0.5, ease: ease.enter });
  const none = n('none');
  tl.tween(none, 1, { at: voice.on(1, 'this'), dur: 0.9, ease: ease.move });
  const notGone = n('notGone');
  tl.tween(notGone, 1, { at: voice.on(1, 'shrink') - 0.1, dur: 0.5, ease: ease.enter });
  const l1Out = n('l1Out');
  tl.tween(l1Out, 1, { at: voice.at(2) + 1.2, dur: 0.6, ease: ease.move });

  // line 2: keep cranking
  const crank = voice.on(2, 'keep');
  const at5 = voice.on(2, 'zero') - 0.05;
  tl.tween(gen, 5, { at: crank, dur: at5 - crank, ease: ease.linear });
  const brace = n('brace');
  tl.tween(brace, 1, { at: crank + 0.4, dur: 0.6, ease: ease.enter });
  const row5 = n('row5');
  tl.tween(row5, 1, { at: at5, dur: 0.5, ease: ease.enter });
  const at10a = voice.on(2, 'zero#2');
  const at10 = voice.on(2, 'four');
  tl.tween(gen, 10, { at: at10a, dur: at10 - at10a, ease: ease.linear });
  const row10 = n('row10');
  tl.tween(row10, 1, { at: at10 - 0.05, dur: 0.5, ease: ease.enter });
  const starve = n('starve');
  tl.tween(starve, 1, { at: voice.on(2, 'visibly'), dur: 0.3, ease: ease.enter });
  tl.tween(starve, 0, { at: voice.on(2, 'visibly') + 0.5, dur: 0.9, ease: ease.move });

  // line 3: it wanders
  const wander = n('wander');
  tl.tween(wander, 1, { at: voice.on(3, 'wanders') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(brace, 0, { at: voice.on(3, 'wanders') - 0.1, dur: 0.5, ease: ease.move });
  const plusAt = voice.on(3, 'plus');
  tl.tween(gen, GENS, { at: voice.on(3, 'wanders'), dur: plusAt - voice.on(3, 'wanders'), ease: ease.linear });
  const anchor = n('anchor');
  tl.tween(anchor, 1, { at: voice.on(3, 'no') - 0.05, dur: 0.5, ease: ease.enter });
  const drift = n('drift');
  tl.tween(drift, 1, { at: plusAt, dur: 0.7, ease: ease.enter });
  const wrong = n('wrong');
  tl.tween(wrong, 1, { at: voice.on(3, 'confidently'), dur: 0.3, ease: ease.enter });
  tl.tween(wrong, 0, { at: voice.on(3, 'confidently') + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(wrong, 1, { at: voice.on(3, 'center') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(wrong, 0, { at: voice.on(3, 'center') + 0.6, dur: 0.6, ease: ease.move });

  // line 4: the whole run as one measurement
  const split = n('split');
  tl.tween(split, 1, { at: voice.at(4), dur: 1.4, ease: ease.move });
  tl.tween(row5, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(row10, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(counter, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(anchor, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  const traceAt = voice.on(4, 'spread');
  const end24 = voice.on(4, 'zero') - 0.05;
  const trace = n('trace');
  tl.tween(trace, GENS, { at: traceAt, dur: end24 - traceAt, ease: ease.linear });
  const axes = n('axes');
  tl.tween(axes, 1, { at: traceAt, dur: 0.5, ease: ease.enter });
  const final = n('final');
  tl.tween(final, 1, { at: end24, dur: 0.6, ease: ease.pop });
  const gone = n('gone');
  tl.tween(gone, 1, { at: voice.on(4, 'quarter'), dur: 0.8, ease: ease.move });
  const calm = n('calm');
  tl.tween(calm, 1, { at: voice.on(4, 'nothing'), dur: 0.8, ease: ease.enter });
  tl.tween(drift, 0, { at: voice.end(4) + 0.3, dur: 0.5, ease: ease.move });

  // line 5: recursion plus finite sampling; a copy of a copy of a copy
  const drop30 = n('drop30');
  tl.tween(drop30, 1, { at: voice.on(5, 'finite'), dur: 1.6, ease: ease.linear });
  const noBug = n('noBug');
  tl.tween(noBug, 1, { at: voice.on(5, 'bug') - 0.2, dur: 0.5, ease: ease.move });
  const copies = n('copies');
  tl.tween(copies, 1, { at: voice.on(5, 'copy'), dur: 0.4, ease: ease.enter });
  tl.tween(copies, 2, { at: voice.on(5, 'copy#2'), dur: 0.4, ease: ease.enter });
  tl.tween(copies, 3, { at: voice.on(5, 'copy#3'), dur: 0.4, ease: ease.enter });
  tl.tween(copies, 4, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(calm, 0, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.move });

  // line 6: doomed? nothing checked reality; one filter
  const doomed = n('doomed');
  tl.tween(doomed, 1, { at: voice.on(6, 'doomed'), dur: 0.5, ease: ease.pop });
  const strike = n('strike');
  tl.tween(strike, 1, { at: voice.on(6, 'no'), dur: 0.4, ease: ease.draw });
  tl.tween(doomed, 0, { at: voice.on(6, 'checked') - 0.5, dur: 0.4, ease: ease.move });
  const reality = n('reality');
  tl.tween(reality, 1, { at: voice.on(6, 'checked'), dur: 0.6, ease: ease.enter });
  const gate = n('gate');
  tl.tween(gate, 1, { at: voice.on(6, 'one') - 0.05, dur: 0.8, ease: ease.move });

  return {
    tl, T, truth, model, counter, gen, each, ghost, sim, slivers, usual, none, notGone, l1Out, brace, row5, row10,
    starve, wander, anchor, drift, wrong, split, trace, axes, final, gone, calm, drop30, noBug, copies, doomed, strike,
    reality, gate,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.T);
  const G = s.get(scene.gen);
  const split = s.get(scene.split);
  const cx = lerp(640, 330, split);
  const unit = lerp(150, 85, split);
  const K0 = lerp(626, 450, split);
  const CAP = lerp(330, 320, split);
  const X = (v: number) => cx + v * unit;

  // where the model is now: within a generation step, the samples fall first, then the curve refits
  const j = Math.min(GENS, Math.floor(G) + 1);
  const f = G - Math.floor(G);
  const settled = f < 1e-6;
  const fallU = settled ? 1 : clamp(f / 0.55);
  const fitU = settled ? 1 : smooth((f - 0.55) / 0.45);
  const prev = settled ? RAW[Math.min(GENS, Math.round(G))] : RAW[j - 1];
  const next = settled ? prev : RAW[j];
  const mu = lerp(prev.mu, next.mu, fitU);
  const sd = lerp(prev.sd, next.sd, fitU);
  const vs = Math.min(1, CAP / (gauss(0, 0, sd) * K0));
  const Y = (d: number) => BASE - d * K0 * vs;
  const peakY = Y(gauss(mu, mu, sd));
  const shownGen = Math.min(GENS, Math.floor(G + 0.4));

  const truthA = s.get(scene.truth);
  const ghost = s.get(scene.ghost);
  const modelA = s.get(scene.model);
  const r = Math.max(3.5, 0.045 * unit);
  const pitch = r * 2 + 1.5;

  // the samples on the line: the generation being drawn, and the last one fading
  const pileGen = settled ? Math.round(G) : j;
  const dots: ReactElement[] = [];
  const drawPile = (g: number, u: number, fade: number, fromMu: number, fromSd: number, key: string) => {
    if (g < 1 || fade <= 0.01) return;
    PILES[g].forEach((d, i) => {
      const local = clamp(u * 1.6 - (i / PILES[g].length) * 0.6);
      if (local <= 0) return;
      const x1 = X(d.bin);
      const y0 = Y(gauss(d.v, fromMu, fromSd));
      const y1 = BASE - r - 2 - d.k * pitch;
      const e = local * local;
      dots.push(<Dot key={`${key}${i}`} x={lerp(X(d.v), x1, smooth(local))} y={lerp(y0, y1, e)} r={r} ch={CH} opacity={fade} />);
    });
  };
  const drop30 = s.get(scene.drop30);
  if (split < 0.5) {
    if (!settled && j >= 2) drawPile(j - 1, 1, 1 - clamp(f / 0.25), RAW[j - 1].mu, RAW[j - 1].sd, 'o');
    if (pileGen >= 1) drawPile(pileGen, fallU, 1 - split * 2, prev.mu, prev.sd, 'n');
  } else if (drop30 > 0) {
    drawPile(GENS, drop30, 1, RAW[GENS].mu, RAW[GENS].sd, 'z');
  }

  const sheen = (t / 5) % 1;
  const slivers = s.get(scene.slivers) * (1 - s.get(scene.l1Out));
  const usual = s.get(scene.usual);
  const none = s.get(scene.none);
  const l1Out = s.get(scene.l1Out);
  const brace = s.get(scene.brace);
  const halfY = Y(gauss(mu, mu, sd) / 2);
  const hw = 1.1774 * sd; // half width at half maximum
  const wander = s.get(scene.wander);
  const drift = s.get(scene.drift);
  const wrong = s.get(scene.wrong);
  const starve = s.get(scene.starve);
  const axes = s.get(scene.axes);
  const trace = s.get(scene.trace);
  const final = s.get(scene.final);
  const gone = s.get(scene.gone);
  const calm = s.get(scene.calm);
  const copies = s.get(scene.copies);
  const gate = s.get(scene.gate);
  const reality = s.get(scene.reality);

  // the centers the model has had since generation 10, as a trail on the line
  const trail: number[] = [];
  if (wander > 0) for (let g = 10; g <= Math.min(GENS, Math.floor(G)); g++) trail.push(RAW[g].mu);

  const COPY_GENS = [3, 10, 30];

  return (
    <g>
      <CastDefs ch={CH} />

      <NumberLine X={X} y={BASE} opacity={truthA} only={split > 0.5 ? [] : [-2, 0, 2]} size={24} />

      {/* the truth: solid at first, then a dashed ghost it never sees again */}
      <Bell mu={0} sd={1} X={X} Y={Y} color={TRUTH} width={5} dashed={ghost > 0.5} opacity={truthA * (ghost > 0.5 ? lerp(0.6, 0.95, starve) : 1)} />
      {ghost > 0.01 && (
        <g>
          <Txt x={lerp(250, 175, split)} y={lerp(300, 250, split)} size={lerp(30, 24, split)} weight={600} color={TRUTH} opacity={ghost}>
            the truth
          </Txt>
          <Txt x={250} y={336} size={26} weight={500} color={TRUTH} opacity={ghost * (1 - s.get(scene.anchor)) * (1 - split)}>
            never seen again
          </Txt>
        </g>
      )}
      <Txt x={250} y={336} size={26} weight={500} color={TRUTH} opacity={s.get(scene.anchor) * (1 - split)}>
        no anchor
      </Txt>

      {/* copies of a copy */}
      {copies > 0.01 &&
        COPY_GENS.map((g, i) => {
          const a = clamp(copies - i) * (1 - clamp(copies - 3));
          if (a <= 0.01) return null;
          return <Bell key={g} mu={RAW[g].mu} sd={RAW[g].sd} X={X} Y={Y} color={MODEL} width={4} opacity={a * (0.45 + 0.2 * i)} />;
        })}

      {/* tail slivers past two spreads, under the truth and under the model */}
      {slivers > 0.01 && (
        <g opacity={slivers}>
          {[
            [-3.4, -2],
            [2, 3.4],
          ].map(([a, b]) => (
            <g key={a}>
              <path d={bellSlice(0, 1, X, Y, a, b)} fill={TRUTH} opacity={0.3} />
              <path d={bellSlice(mu, sd, X, Y, a, b)} fill={MODEL} opacity={0.95} />
            </g>
          ))}
        </g>
      )}

      {/* the model */}
      <Bell mu={mu} sd={sd} X={X} Y={Y} color={MODEL} fill={`url(#${id('model')})`} width={6} sheen={sheen} opacity={modelA} />
      {modelA > 0.01 && (
        <Txt
          x={lerp(X(mu + 1.3 * sd) + 22, 505, split)}
          y={lerp(Y(gauss(1.3, 0, 1) / sd) - 6, 190, split)}
          size={lerp(32, 26, split)}
          color={MODEL}
          anchor={split > 0.5 ? 'middle' : 'start'}
          opacity={modelA * (1 - clamp(copies) * (1 - clamp(copies - 3)))}
        >
          the model
        </Txt>
      )}
      {dots}

      {/* the usual two in the tails, and this run's none */}
      {usual > 0.01 && l1Out < 1 && (
        <g opacity={1 - l1Out}>
          {[-2.45, 2.45].map((v) => (
            <circle key={v} cx={X(v) + none * v * 30} cy={BASE - 9 + none * 40} r={9} fill="none" stroke={none > 0.5 ? QUIET : INK} strokeWidth={3} strokeDasharray="4 3" opacity={usual * (1 - none)} />
          ))}
          <Txt x={X(2.6)} y={378} size={28} weight={600} color={INK} opacity={usual}>
            usually about 2
          </Txt>
          <Txt x={X(2.6)} y={412} size={28} weight={700} color={MODEL} opacity={none}>
            this run: 0
          </Txt>
          <Txt x={X(-2.6)} y={412} size={28} weight={600} color={INK} opacity={s.get(scene.notGone)}>
            thinner, not gone
          </Txt>
        </g>
      )}
      <Tag x={640} y={BASE + 70} opacity={s.get(scene.each) * (1 - split)}>
        50 samples each generation
      </Tag>

      {/* the spread brace at half height */}
      {brace > 0.01 && (
        <g opacity={brace}>
          <line x1={X(mu - hw)} x2={X(mu + hw)} y1={halfY} y2={halfY} stroke={INK} strokeWidth={4} />
          {[-1, 1].map((k) => (
            <line key={k} x1={X(mu + k * hw)} x2={X(mu + k * hw)} y1={halfY - 12} y2={halfY + 12} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          ))}
          <Txt x={X(mu - hw) - 16} y={halfY + 9} size={28} weight={600} anchor="end">
            spread
          </Txt>
        </g>
      )}
      {(s.get(scene.row5) > 0.01 || s.get(scene.row10) > 0.01) && (
        <g>
          <Txt x={70} y={160} size={30} weight={500} color={QUIET} anchor="start" opacity={s.get(scene.row5)}>
            gen 5 · spread
          </Txt>
          <Txt x={355} y={162} size={44} weight={800} color={MODEL} anchor="start" opacity={s.get(scene.row5)}>
            0.73
          </Txt>
          <Txt x={70} y={215} size={30} weight={500} color={QUIET} anchor="start" opacity={s.get(scene.row10)}>
            gen 10 · spread
          </Txt>
          <Txt x={355} y={217} size={44} weight={800} color={MODEL} anchor="start" opacity={s.get(scene.row10)}>
            0.54
          </Txt>
        </g>
      )}

      {/* the wandering center */}
      {wander > 0.01 && (
        <g opacity={wander}>
          <line x1={X(0)} x2={X(0)} y1={BASE} y2={lerp(170, 150, split)} stroke={TRUTH} strokeWidth={3 + 3 * wrong} strokeDasharray="9 8" />
          {trail.map((m, i) => (
            <circle key={i} cx={X(m)} cy={BASE + 16} r={4} fill={MODEL} opacity={0.25 + (0.75 * (i + 1)) / trail.length} />
          ))}
          <line x1={X(mu)} x2={X(mu)} y1={BASE} y2={peakY} stroke={MODEL} strokeWidth={4 + 3 * wrong} />
        </g>
      )}
      {drift > 0.01 && (
        <g opacity={drift}>
          <rect x={X(0)} y={BASE - 7} width={Math.max(0, X(RAW[GENS].mu) - X(0))} height={14} rx={4} fill={MODEL} />
          <Txt x={lerp(1060, 505, split)} y={lerp(330, 290, split)} size={lerp(28, 24, split)} weight={500} color={QUIET}>
            center drifted
          </Txt>
          <Txt x={lerp(1060, 505, split)} y={lerp(408, 350, split)} size={lerp(80, 56, split)} weight={800} color={MODEL}>
            +0.46
          </Txt>
        </g>
      )}

      {/* the generation counter */}
      {s.get(scene.counter) > 0.01 && (
        <g opacity={s.get(scene.counter)}>
          <Txt x={1060} y={80} size={28} weight={500} color={QUIET}>
            generation
          </Txt>
          <Txt x={1040} y={160} size={80} weight={800} color={INK} anchor="end">
            {shownGen}
          </Txt>
          <Txt x={1050} y={160} size={40} weight={500} color={QUIET} anchor="start">
            / 30
          </Txt>
        </g>
      )}
      <Tag x={lerp(160, CX1, split)} y={lerp(80, CY0 + 72, split)} anchor={split > 0.5 ? 'end' : 'middle'} opacity={s.get(scene.sim)}>
        {split > 0.5 ? 'one seed of a toy' : 'a toy simulation'}
      </Tag>

      {/* the spread chart */}
      {axes > 0.01 && (
        <g opacity={axes}>
          <line x1={CX0} x2={CX1 + 10} y1={CY0} y2={CY0} stroke={QUIET} strokeOpacity={0.6} strokeWidth={2} />
          <line x1={CX0} x2={CX0} y1={CY0} y2={chY(1.1)} stroke={QUIET} strokeOpacity={0.6} strokeWidth={2} />
          <line x1={CX0} x2={CX1 + 10} y1={chY(1)} y2={chY(1)} stroke={TRUTH} strokeWidth={3} strokeDasharray="10 8" opacity={0.85} />
          <Txt x={CX0 - 12} y={chY(1) + 8} size={22} weight={500} color={TRUTH} anchor="end">
            1.0
          </Txt>
          <Txt x={CX0} y={chY(1.1) - 14} size={28} weight={600} color={INK} anchor="start">
            spread
          </Txt>
          <Txt x={chX(GENS)} y={CY0 + 32} size={22} weight={500} color={QUIET}>
            30
          </Txt>
          <Txt x={chX(15)} y={CY0 + 34} size={24} weight={500} color={QUIET}>
            generation
          </Txt>
          <path d={tracePath(trace)} fill="none" stroke={MODEL} strokeOpacity={0.25} strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" />
          <path d={tracePath(trace)} fill="none" stroke={MODEL} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
          {[5, 10].map((g) =>
            trace >= g ? (
              <g key={g}>
                <circle cx={chX(g)} cy={chY(RAW[g].sd)} r={7} fill={MODEL} />
                <Txt x={chX(g) + 12} y={chY(RAW[g].sd) - 14} size={24} weight={700} color={MODEL} anchor="start">
                  {RAW[g].sd.toFixed(2)}
                </Txt>
              </g>
            ) : null,
          )}
          {(() => {
            const tg = Math.min(GENS, trace);
            const sdNow = genAt(RAW, tg).sd;
            const pulse = 0.5 + 0.5 * Math.sin(t * 3);
            return (
              <g>
                <circle cx={chX(tg)} cy={chY(sdNow)} r={16 + 4 * pulse} fill={MODEL} opacity={0.18} />
                <circle cx={chX(tg)} cy={chY(sdNow)} r={8} fill={MODEL} />
              </g>
            );
          })()}
        </g>
      )}
      {gone > 0.01 && (
        <g opacity={gone}>
          <rect x={chX(GENS) + 16} y={chY(1)} width={18} height={CY0 - chY(1)} rx={4} fill="none" stroke={QUIET} strokeWidth={2} strokeDasharray="5 5" />
          <rect x={chX(GENS) + 16} y={CY0 - (CY0 - chY(RAW[GENS].sd)) * smooth(gone)} width={18} height={(CY0 - chY(RAW[GENS].sd)) * smooth(gone)} rx={4} fill={MODEL} />
          <Txt x={chX(GENS) + 6} y={CY0 - 16} size={26} weight={700} color={MODEL} anchor="end">
            ¼ left
          </Txt>
        </g>
      )}
      {final > 0.01 && (
        <Txt x={chX(GENS) - 10} y={chY(RAW[GENS].sd) - 34} size={88} weight={800} color={MODEL} anchor="end" opacity={final}>
          0.24
        </Txt>
      )}
      {calm > 0.01 && (
        <g opacity={calm}>
          <Check x={CX0 + 20} y={62} s={34} p={clamp(calm * 1.5)} width={6} color={KEPT} />
          <Txt x={CX0 + 52} y={72} size={28} weight={600} color={INK} anchor="start" opacity={1 - s.get(scene.noBug)}>
            every step: best fit to its samples
          </Txt>
          <Txt x={CX0 + 52} y={72} size={28} weight={600} color={INK} anchor="start" opacity={s.get(scene.noBug)}>
            no bug, no bad objective
          </Txt>
        </g>
      )}
      {copies > 0.5 && copies < 4 && (
        <Txt x={470} y={130} size={28} weight={600} color={MODEL} opacity={clamp(copies - 0.5) * (1 - clamp(copies - 3))}>
          copy of a copy
        </Txt>
      )}

      {/* doomed? */}
      {s.get(scene.doomed) > 0.01 && (
        <g opacity={s.get(scene.doomed)}>
          <Txt x={640} y={96} size={68} weight={800} color={INK}>
            Doomed?
          </Txt>
          <line x1={500} x2={500 + 280 * s.get(scene.strike)} y1={74} y2={74} stroke={MODEL} strokeWidth={8} strokeLinecap="round" />
        </g>
      )}
      {reality > 0.01 && (
        <g opacity={reality}>
          <Txt x={640} y={76} size={36} weight={700} color={MODEL}>
            nothing checked reality
          </Txt>
          <Cross x={X(-1.25)} y={Y(gauss(-1.25, 0, 1)) - 6} s={34} p={reality} width={7} />
        </g>
      )}
      {gate > 0.01 && (
        <g>
          <Gate x0={X(-2.6)} x1={lerp(X(-2.6), X(2.6), smooth(gate))} y={BASE - 70} ch={CH} opacity={gate} h={12} />
          <Txt x={X(2.6) + 14} y={BASE - 62} size={28} weight={700} color={FILTER} anchor="start" opacity={gate}>
            filter
          </Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

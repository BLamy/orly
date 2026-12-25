// Synthetic Data, chapter 3: a violet gate drops into the stream of samples; candidates bounce or pass,
// then the same thirty generations run twice, without and with the gate: spread 0.24 against 0.96.
import { Timeline, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BOOK,
  Bell,
  CastDefs,
  Check,
  Cross,
  Dot,
  FILT,
  FILTER,
  GENS,
  Gate,
  INK,
  KEPT,
  MODEL,
  MiniBell,
  NumberLine,
  QUIET,
  RAW,
  TRUTH,
  Tag,
  Txt,
  clamp,
  dotStack,
  gauss,
  genAt,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const CH = 3;
const id = (s: string) => `${BOOK}-${CH}-${s}`;

// ---- the machine (lines 0 and 1): a model curve on top, the gate, the kept pile below
const XM = (v: number) => 640 + v * 140;
const TOPB = 250; // the model's baseline
const GATE_Y = 322;
const LOWB = 470; // the kept pile's baseline
const DEMO = { mu: 0.2, sd: 0.8 };
const SPIKE = { mu: RAW[GENS].mu, sd: RAW[GENS].sd };
const topY = (sd: number) => {
  const vs = Math.min(1, 165 / (gauss(0, 0, sd) * 330));
  return (d: number) => TOPB - d * 330 * vs;
};
const lowY = (d: number) => LOWB - d * 330;
const KZ = 0.86707; // area under min(model, truth) for the example model
const keptDensity = (x: number) => Math.min(gauss(x, DEMO.mu, DEMO.sd), gauss(x, 0, 1)) / KZ;
const curveD = (f: (x: number) => number, X: (v: number) => number, Y: (d: number) => number, close: boolean) => {
  let d = '';
  for (let i = 0; i <= 120; i++) {
    const v = -3.3 + (6.6 * i) / 120;
    d += `${i ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(f(v)).toFixed(1)}`;
  }
  return close ? `${d}L${X(3.3)} ${Y(0)}L${X(-3.3)} ${Y(0)}Z` : d;
};
const KEPT_AREA = curveD(keptDensity, XM, lowY, true);
const KEPT_LINE = curveD(keptDensity, XM, lowY, false);
const TRUTH_LOW = curveD((x) => gauss(x, 0, 1), XM, lowY, false);
const MODEL_LOW = curveD((x) => gauss(x, DEMO.mu, DEMO.sd), XM, lowY, false);

// The unfiltered drip at the opening: samples of the collapsed model falling straight through.
const DRIP = (() => {
  const xs = RAW[GENS].samples.slice(0, 36);
  return dotStack(xs, 0.12);
})();

// Nine example candidates from the example model (mean 0.2, spread 0.8); two in the crowded middle fail.
const CANDS = [
  { v: -1.5, pass: true },
  { v: -0.7, pass: true },
  { v: -0.25, pass: true },
  { v: 0.05, pass: false },
  { v: 0.2, pass: true },
  { v: 0.4, pass: false },
  { v: 0.65, pass: true },
  { v: 1.0, pass: true },
  { v: 1.6, pass: true },
];

// ---- the comparison (lines 2 to 5): curves on the left, the spread traces on the right
const XC = (v: number) => 355 + v * 90;
const CB = 450;
const CK = 520;
const YC = (d: number) => CB - d * CK;
const CX0 = 740;
const CX1 = 1075;
const chX = (g: number) => CX0 + (g / GENS) * (CX1 - CX0);
const chY = (sd: number) => CB - sd * 270;
const trace = (run: typeof RAW, upTo: number) => {
  if (upTo <= 0) return '';
  const n = Math.min(GENS, Math.floor(upTo));
  let d = `M${chX(0)} ${chY(run[0].sd)}`;
  for (let i = 1; i <= n; i++) d += `L${chX(i).toFixed(1)} ${chY(run[i].sd).toFixed(1)}`;
  if (upTo < GENS && upTo > n) d += `L${chX(upTo).toFixed(1)} ${chY(genAt(run, upTo).sd).toFixed(1)}`;
  return d;
};
const PLOT_TOP = 120;
/** Half width (in values) of a bell of spread sd at stage height y of the comparison plot; 0 if it doesn't reach. */
const halfWidthAt = (sd: number, y: number) => {
  const target = (CB - y) / CK;
  const peak = gauss(0, 0, sd);
  return peak > target ? sd * Math.sqrt(2 * Math.log(peak / target)) : 0;
};
const DIP_GEN = FILT.reduce((b, g, i) => (g.sd < FILT[b].sd ? i : b), 0); // 19, spread 0.68

// ---- the reasoning check (line 6) and the open gate (line 7)
const POUR = (() => {
  const r = mulberry32(5);
  return Array.from({ length: 34 }, () => ({ x: (r() - 0.5) * 360, d: r(), s: 0.8 + r() * 0.5 }));
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const T = tl.channel('T', 0);
  tl.tween(T, D, { at: 0, dur: D, ease: ease.linear });
  const n = (name: string, v = 0) => tl.channel(name, v);

  // line 0: the collapsed model drips straight into training; then the gate arrives
  const machine = n('machine');
  tl.tween(machine, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const drip = n('drip');
  tl.tween(drip, 1, { at: 0.2, dur: voice.on(0, 'filter') - 0.6, ease: ease.linear });
  const noReal = n('noReal');
  tl.tween(noReal, 1, { at: 0.3, dur: 0.5, ease: ease.enter });
  const rootPulse = n('rootPulse');
  tl.tween(rootPulse, 1, { at: voice.on(0, 'root'), dur: 0.25, ease: ease.enter });
  tl.tween(rootPulse, 0, { at: voice.on(0, 'root') + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(noReal, 0, { at: voice.end(0) + 0.3, dur: 0.4, ease: ease.move });
  const gate = n('gate');
  tl.tween(gate, 1, { at: voice.on(0, 'filter'), dur: 1.0, ease: ease.move });
  const one = n('one');
  tl.tween(one, 1, { at: voice.on(0, 'filter'), dur: 0.5, ease: ease.enter });
  tl.tween(one, 0, { at: voice.end(0) + 0.3, dur: 0.4, ease: ease.move });
  const single = n('single');
  tl.tween(single, 1, { at: voice.on(0, 'sample'), dur: 1.0, ease: ease.move });
  tl.tween(single, 2, { at: voice.on(0, 'accepts'), dur: 0.9, ease: ease.move });
  const dripOut = n('dripOut');
  tl.tween(dripOut, 1, { at: voice.at(1), dur: 0.6, ease: ease.move });

  // line 1: nine example candidates at the gate
  const morph = n('morph');
  tl.tween(morph, 1, { at: voice.at(1), dur: 1.2, ease: ease.move });
  const cands = n('cands');
  tl.tween(cands, 1, { at: voice.on(1, 'examples'), dur: 1.6, ease: ease.linear });
  const crowd = n('crowd');
  tl.tween(crowd, 1, { at: voice.on(1, 'over-produces'), dur: 0.5, ease: ease.enter });
  const reject = n('reject');
  tl.tween(reject, 1, { at: voice.on(1, 'rejected'), dur: 1.0, ease: ease.move });
  const pass = n('pass');
  tl.tween(pass, 1, { at: voice.on(1, 'through'), dur: 1.1, ease: ease.move });
  const flanks = n('flanks');
  tl.tween(flanks, 1, { at: voice.on(1, 'through'), dur: 0.5, ease: ease.enter });
  const thumb = n('thumb');
  tl.tween(thumb, 1, { at: voice.on(1, 'thumb'), dur: 1.0, ease: ease.move });
  const toward = n('toward');
  tl.tween(toward, 1, { at: voice.on(1, 'pressing'), dur: 0.9, ease: ease.move });

  // line 2: the experiment
  const phase = n('phase');
  tl.tween(phase, 1, { at: voice.at(2), dur: 1.4, ease: ease.move });
  const counters = n('counters');
  tl.tween(counters, 1, { at: voice.on(2, 'thirty'), dur: 0.5, ease: ease.pop });
  const rawGen = n('rawGen');
  const replay = voice.on(2, 'replay');
  const quarter = voice.on(2, 'quarter');
  tl.tween(rawGen, GENS, { at: replay, dur: quarter - replay, ease: ease.linear });
  const rawEnd = n('rawEnd');
  tl.tween(rawEnd, 1, { at: quarter, dur: 0.5, ease: ease.pop });

  // line 3: the filtered run
  const filtOn = n('filtOn');
  tl.tween(filtOn, 1, { at: voice.on(3, 'filtered'), dur: 0.6, ease: ease.enter });
  const filtGen = n('filtGen');
  const dipAt = voice.on(3, 'zero');
  tl.tween(filtGen, DIP_GEN, { at: voice.on(3, 'filtered') + 0.3, dur: dipAt - voice.on(3, 'filtered') - 0.3, ease: ease.linear });
  const dip = n('dip');
  tl.tween(dip, 1, { at: dipAt, dur: 0.5, ease: ease.enter });
  const dragAt = voice.on(3, 'drags');
  tl.tween(filtGen, GENS - 1, { at: voice.on(3, 'but'), dur: voice.end(3) - voice.on(3, 'but'), ease: ease.linear });
  const pull = n('pull');
  tl.tween(pull, 1, { at: dragAt, dur: 1.0, ease: ease.move });
  tl.tween(pull, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });

  // line 4: generation thirty
  const raw24 = n('raw24');
  tl.tween(raw24, 1, { at: voice.on(4, 'zero') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(raw24, 0, { at: voice.on(4, 'zero') + 0.5, dur: 0.6, ease: ease.move });
  const filtLast = voice.on(4, 'filtered');
  tl.tween(filtGen, GENS, { at: filtLast, dur: voice.on(4, 'zero#2') - filtLast, ease: ease.move });
  const filtEnd = n('filtEnd');
  tl.tween(filtEnd, 1, { at: voice.on(4, 'zero#2'), dur: 0.5, ease: ease.pop });
  const centered = n('centered');
  tl.tween(centered, 1, { at: voice.on(4, 'mean'), dur: 0.5, ease: ease.enter });
  tl.tween(centered, 0, { at: voice.end(4) + 0.3, dur: 0.5, ease: ease.move });
  const seed = n('seed');
  tl.tween(seed, 1, { at: voice.on(4, 'seed'), dur: 0.5, ease: ease.enter });
  const decay = n('decay');
  tl.tween(decay, 1, { at: voice.on(4, 'decay'), dur: 0.35, ease: ease.enter });
  tl.tween(decay, 0, { at: voice.on(4, 'decay') + 0.6, dur: 0.5, ease: ease.move });
  const stable = n('stable');
  tl.tween(stable, 1, { at: voice.on(4, 'stability'), dur: 0.35, ease: ease.enter });
  tl.tween(stable, 0, { at: voice.on(4, 'stability') + 0.6, dur: 0.5, ease: ease.move });

  // line 5: side by side
  const starved = n('starved');
  tl.tween(starved, 1, { at: voice.on(5, 'starved'), dur: 0.4, ease: ease.enter });
  tl.tween(starved, 0, { at: voice.on(5, 'filtered'), dur: 0.6, ease: ease.move });
  const near = n('near');
  tl.tween(near, 1, { at: voice.on(5, 'near'), dur: 0.4, ease: ease.enter });
  tl.tween(near, 0, { at: voice.end(5), dur: 0.6, ease: ease.move });
  const reads = n('reads');
  tl.tween(reads, 1, { at: voice.on(3, 'reads'), dur: 0.6, ease: ease.enter });
  const lack = n('lack');
  tl.tween(lack, 1, { at: voice.on(3, 'real') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lack, 0, { at: voice.on(3, 'drags') - 0.5, dur: 0.4, ease: ease.move });
  const readsPulse = n('readsPulse');
  tl.tween(readsPulse, 1, { at: voice.on(5, 'true'), dur: 0.3, ease: ease.enter });
  tl.tween(readsPulse, 0, { at: voice.on(5, 'true') + 0.5, dur: 0.8, ease: ease.move });

  // line 6: the idea, twice
  const phase2 = n('phase2');
  tl.tween(phase2, 1, { at: voice.at(6) + 0.3, dur: 1.2, ease: ease.move });
  const globe = n('globe');
  tl.tween(globe, 1, { at: voice.on(6, 'consults'), dur: 0.8, ease: ease.move });
  const toy = n('toy');
  tl.tween(toy, 1, { at: voice.on(6, 'reads'), dur: 0.6, ease: ease.enter });
  const answers = n('answers');
  tl.tween(answers, 1, { at: voice.on(6, 'reasoning'), dur: 0.6, ease: ease.enter });
  const judge = n('judge');
  tl.tween(judge, 1, { at: voice.on(6, 'keeps'), dur: 1.4, ease: ease.move });
  const l6Out = n('l6Out');
  tl.tween(l6Out, 1, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });

  // line 7: no gate; then the next chapter's loop
  const open = n('open');
  tl.tween(open, 0.42, { at: voice.on(7, 'nothing') - 0.1, dur: 0.6, ease: ease.move });
  const pour = n('pour');
  tl.tween(pour, 1, { at: voice.on(7, 'nothing'), dur: voice.on(7, 'next') + 0.4 - voice.on(7, 'nothing'), ease: ease.linear });
  tl.tween(open, 0, { at: voice.on(7, 'next') + 0.4, dur: 0.8, ease: ease.move });
  const tile = n('tile');
  tl.tween(tile, 1, { at: voice.on(7, 'loop'), dur: 1.0, ease: ease.move });
  tl.tween(tile, 2, { at: voice.on(7, 'verified'), dur: 1.2, ease: ease.move });

  return {
    tl, T, machine, drip, noReal, rootPulse, gate, one, single, dripOut, morph, cands, crowd, reject, pass, flanks, thumb,
    toward, phase, counters, rawGen, rawEnd, filtOn, filtGen, dip, pull, raw24, filtEnd, centered, seed, decay, stable,
    starved, near, reads, lack, readsPulse, phase2, globe, toy, answers, judge, l6Out, open, pour, tile,
  };
}
const scene = buildScene();

function Machine({ s }: { s: SceneState }) {
  const t = s.get(scene.T);
  const morph = s.get(scene.morph);
  const mu = lerp(SPIKE.mu, DEMO.mu, morph);
  const sd = lerp(SPIKE.sd, DEMO.sd, morph);
  const Y = topY(sd);
  const gateA = s.get(scene.gate);
  const drip = s.get(scene.drip);
  const dripOut = s.get(scene.dripOut);
  const single = s.get(scene.single);
  const cands = s.get(scene.cands);
  const crowd = s.get(scene.crowd);
  const reject = s.get(scene.reject);
  const pass = s.get(scene.pass);
  const thumb = s.get(scene.thumb);
  const toward = s.get(scene.toward);
  const gx1 = lerp(XM(-3.2), XM(3.2), smooth(gateA));
  const glow = Math.max(clamp(1 - Math.abs(single - 1) * 3), crowd * (1 - pass) * 0.6);

  return (
    <g>
      <NumberLine X={XM} y={LOWB} only={[-2, 0, 2]} size={22} />
      <line x1={XM(-3.3)} x2={XM(3.3)} y1={TOPB} y2={TOPB} stroke={QUIET} strokeOpacity={0.35} strokeWidth={2} />
      <Bell mu={0} sd={1} X={XM} Y={Y} color={TRUTH} dashed width={4} opacity={0.75} />
      <Bell mu={mu} sd={sd} X={XM} Y={Y} color={MODEL} fill={`url(#${id('model')})`} width={5} sheen={(t / 5) % 1} />
      <Txt x={XM(2.45)} y={TOPB - 34} size={28} color={TRUTH} weight={600} opacity={morph}>
        truth
      </Txt>
      <Txt x={XM(mu) + 120} y={110} size={30} color={MODEL} anchor="start">
        the model
      </Txt>

      {/* the drip of the collapsed model, straight into training */}
      {drip > 0 &&
        dripOut < 1 &&
        DRIP.map((d, i) => {
          const u = clamp(drip * DRIP.length * 1.0 - i, 0, 1);
          if (u <= 0) return null;
          const y0 = Y(gauss(d.v, SPIKE.mu, SPIKE.sd));
          const y1 = LOWB - 8 - d.k * 14;
          return <Dot key={i} x={XM(d.bin)} y={lerp(y0, y1, u * u)} r={6.5} ch={CH} opacity={1 - dripOut} />;
        })}

      {/* the gate */}
      {gateA > 0.01 && <Gate x0={XM(-3.2)} x1={gx1} y={GATE_Y} ch={CH} opacity={clamp(gateA * 3)} glow={glow} />}
      <Txt x={XM(-3.2) - 22} y={GATE_Y + 10} size={32} weight={700} color={FILTER} anchor="end" opacity={gateA}>
        filter
      </Txt>

      {/* the first single sample that is checked and kept */}
      {single > 0.01 && morph < 1 && (() => {
        const v = 0.42;
        const y0 = Y(gauss(v, SPIKE.mu, SPIKE.sd));
        const yGate = GATE_Y - 18;
        const y = single <= 1 ? lerp(y0, yGate, smooth(single)) : lerp(yGate, LOWB - 120, smooth(single - 1));
        const k = clamp(single - 1.3);
        return (
          <g opacity={1 - morph}>
            <Dot x={XM(v)} y={y} r={11} ch={CH} kept={k} />
            <Check x={XM(v) + 30} y={y - 16} s={22} p={k} />
          </g>
        );
      })()}

      {/* example candidates */}
      {cands > 0 &&
        CANDS.map((c, i) => {
          const u = clamp(cands * 9 * 0.6 - i * 0.6, 0, 1);
          if (u <= 0) return null;
          const central = Math.abs(c.v - DEMO.mu) < 0.6;
          const y0 = Y(gauss(c.v, DEMO.mu, DEMO.sd));
          const rest = GATE_Y - 18;
          let x = XM(c.v);
          let y = lerp(y0, rest, u * u);
          let op = 1;
          let kept = 0;
          if (!c.pass && reject > 0) {
            y = rest - 70 * Math.sin(Math.PI * 0.5 * reject);
            x += (c.v < DEMO.mu ? -1 : 1) * 30 * reject;
            op = 1 - reject;
          }
          if (c.pass && pass > 0) {
            y = lerp(rest, LOWB - 12, smooth(pass));
            kept = clamp(pass * 1.5 - 0.3);
          }
          return (
            <g key={i} opacity={op}>
              {central && crowd > 0.01 && pass < 1 && <circle cx={x} cy={y} r={20} fill={MODEL} opacity={0.35 * crowd * (1 - pass)} />}
              <Dot x={x} y={y} r={12} ch={CH} kept={kept} />
              {!c.pass && reject > 0.2 && <Cross x={x} y={y - 30} s={16} p={reject} width={4} />}
            </g>
          );
        })}
      <Tag x={XM(-2.3)} y={205} opacity={clamp(cands * 3) * (1 - s.get(scene.phase))}>
        example candidates
      </Tag>
      <Txt x={640} y={392} size={28} weight={700} color={MODEL} opacity={crowd * (1 - thumb)}>
        center: ~78% pass
      </Txt>
      <Txt x={XM(1.6) + 30} y={392} size={28} weight={700} color={KEPT} anchor="start" opacity={s.get(scene.flanks) * (1 - thumb)}>
        flanks: 100% pass
      </Txt>

      {/* what the kept samples look like: between the model and the truth */}
      {thumb > 0.01 && (
        <g>
          <path d={MODEL_LOW} fill="none" stroke={MODEL} strokeWidth={3} strokeDasharray="6 6" opacity={0.8 * thumb} />
          <path d={KEPT_AREA} fill={FILTER} opacity={0.28 * thumb} />
          <path d={KEPT_LINE} fill="none" stroke={FILTER} strokeWidth={5} opacity={thumb} />
          <path d={TRUTH_LOW} fill="none" stroke={TRUTH} strokeWidth={4} strokeDasharray="12 9" opacity={toward} />
          <Txt x={XM(-1.75)} y={LOWB - 72} size={28} weight={700} color={FILTER} anchor="end" opacity={thumb}>
            kept
          </Txt>
          <Txt x={XM(1.95)} y={LOWB - 52} size={28} weight={600} color={TRUTH} anchor="start" opacity={toward}>
            truth
          </Txt>
          {[-1, 1].map((k) => (
            <path
              key={k}
              d={`M${XM(k * 1.0)} ${LOWB - 125} L${XM(k * 1.55)} ${LOWB - 105}`}
              stroke={INK}
              strokeWidth={5}
              strokeLinecap="round"
              opacity={toward}
            />
          ))}
          {[-1, 1].map((k) => {
            const x = XM(k * 1.55);
            const y = LOWB - 105;
            const ang = k > 0 ? 20 : 160;
            return <path key={`h${k}`} d="M-14 -10 L0 0 L-14 10" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={toward} transform={`translate(${x} ${y}) rotate(${ang})`} />;
          })}
        </g>
      )}
    </g>
  );
}

function Comparison({ s }: { s: SceneState }) {
  const t = s.get(scene.T);
  const rg = s.get(scene.rawGen);
  const fg = s.get(scene.filtGen);
  const filtOn = s.get(scene.filtOn);
  const raw = genAt(RAW, rg);
  const filt = genAt(FILT, fg);
  const starved = s.get(scene.starved);
  const near = s.get(scene.near);
  const reads = s.get(scene.reads);
  const decay = s.get(scene.decay);
  const stable = s.get(scene.stable);
  const pull = s.get(scene.pull);
  const centered = s.get(scene.centered);
  const running = filtOn > 0.5 ? fg : rg;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3);

  return (
    <g>
      <defs>
        <clipPath id={id('plot')}>
          <rect x={40} y={PLOT_TOP} width={640} height={CB - PLOT_TOP + 4} />
        </clipPath>
      </defs>
      <NumberLine X={XC} y={CB} only={[0]} size={22} />
      <g clipPath={`url(#${id('plot')})`}>
        <Bell mu={0} sd={1} X={XC} Y={YC} color={TRUTH} dashed width={4} opacity={0.85 + 0.15 * near} />
        {near > 0.01 && <Bell mu={0} sd={1} X={XC} Y={YC} color={TRUTH} width={14} opacity={near * 0.3} />}
        {filtOn > 0.01 && <Bell mu={filt.mu} sd={filt.sd} X={XC} Y={YC} color={FILTER} fill={`url(#${id('filt')})`} width={5} opacity={filtOn} sheen={(t / 5) % 1} />}
        {starved > 0.01 && <Bell mu={raw.mu} sd={raw.sd} X={XC} Y={YC} color={MODEL} width={16} opacity={starved * 0.35} />}
        <Bell mu={raw.mu} sd={raw.sd} X={XC} Y={YC} color={MODEL} fill={`url(#${id('model')})`} width={5} sheen={((t + 2.5) / 5) % 1} />
      </g>
      {YC(gauss(raw.mu, raw.mu, raw.sd)) < PLOT_TOP && (() => {
        // the spike is taller than the plot: a break across its cut top, and an arrow saying it goes on up
        const hw = halfWidthAt(raw.sd, PLOT_TOP + 14);
        const x0 = XC(raw.mu - hw) - 12;
        const x1 = XC(raw.mu + hw) + 12;
        return (
          <g>
            <path d={`M${x0} ${PLOT_TOP + 20} L${x1} ${PLOT_TOP + 8}`} stroke={colors.BG} strokeWidth={10} />
            <path d={`M${x0} ${PLOT_TOP + 15} L${x1} ${PLOT_TOP + 3}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
            <path d={`M${x0} ${PLOT_TOP + 25} L${x1} ${PLOT_TOP + 13}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
            <path d={`M${XC(raw.mu) - 11} ${PLOT_TOP - 12} L${XC(raw.mu)} ${PLOT_TOP - 24} L${XC(raw.mu) + 11} ${PLOT_TOP - 12}`} fill="none" stroke={MODEL} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      })()}
      {centered > 0.01 && (
        <g opacity={centered}>
          <line x1={XC(0)} x2={XC(0)} y1={CB} y2={YC(0.42)} stroke={TRUTH} strokeWidth={3} strokeDasharray="8 7" />
          <line x1={XC(filt.mu)} x2={XC(filt.mu)} y1={CB} y2={YC(gauss(0, 0, filt.sd))} stroke={FILTER} strokeWidth={4} />
        </g>
      )}
      {pull > 0.01 && (
        <g opacity={pull}>
          {[-1, 1].map((k) => {
            const x0 = XC(k * 0.9);
            const x1 = XC(k * 1.5);
            const y = YC(0.2);
            return (
              <g key={k}>
                <line x1={x0} x2={lerp(x0, x1, smooth(pull))} y1={y} y2={y} stroke={INK} strokeWidth={5} strokeLinecap="round" />
                <path d="M-13 -10 L0 0 L-13 10" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${lerp(x0, x1, smooth(pull))} ${y}) rotate(${k > 0 ? 0 : 180})`} />
              </g>
            );
          })}
          <Txt x={XC(0)} y={YC(0.2) + 50} size={26} weight={600} color={INK}>
            pulled back toward truth
          </Txt>
        </g>
      )}

      {/* names */}
      <Txt x={XC(raw.mu + halfWidthAt(raw.sd, Math.max(170, YC(gauss(0, 0, raw.sd)) - 10) - 10)) + 22} y={Math.max(170, YC(gauss(0, 0, raw.sd)) - 10)} size={30} weight={700} color={MODEL} anchor="start">
        no filter
      </Txt>
      <g opacity={filtOn}>
        <Txt x={155} y={140} size={30} weight={700} color={FILTER}>
          with the filter
        </Txt>
        <Gate x0={95} x1={215} y={172} ch={CH} h={8} />
      </g>
      <Txt x={XC(2.45)} y={CB - 60} size={26} weight={600} color={TRUTH}>
        truth
      </Txt>
      {reads > 0.01 && (
        <g opacity={reads}>
          {(() => {
            const lack = s.get(scene.lack);
            const h = 108 + 30 * lack;
            return (
              <g>
                {s.get(scene.readsPulse) > 0.01 && <rect x={27} y={190} width={196} height={h + 12} rx={18} fill="none" stroke={TRUTH} strokeWidth={6} opacity={0.6 * s.get(scene.readsPulse)} />}
                <line x1={125} x2={125} y1={182} y2={196} stroke={TRUTH} strokeWidth={3} />
                <rect x={33} y={196} width={184} height={h} rx={14} fill="#0e1424" stroke={TRUTH} strokeOpacity={0.7} strokeWidth={2} />
                <MiniBell x={125} y={238} w={120} h={30} color={TRUTH} ch={CH} fillKey="truth" />
                <Txt x={125} y={266} size={22} weight={600} color={TRUTH}>
                  the filter
                </Txt>
                <Txt x={125} y={292} size={22} weight={600} color={TRUTH}>
                  reads this
                </Txt>
                <Tag x={125} y={322} color={INK} opacity={lack}>
                  pipelines lack it
                </Tag>
              </g>
            );
          })()}
        </g>
      )}

      {/* the spread chart */}
      <g>
        <line x1={CX0} x2={CX1 + 10} y1={CB} y2={CB} stroke={QUIET} strokeOpacity={0.6} strokeWidth={2} />
        <line x1={CX0} x2={CX0} y1={CB} y2={chY(1.12)} stroke={QUIET} strokeOpacity={0.6} strokeWidth={2} />
        <line x1={CX0} x2={CX1 + 10} y1={chY(1)} y2={chY(1)} stroke={TRUTH} strokeWidth={3} strokeDasharray="10 8" opacity={0.8} />
        <Txt x={CX0 - 12} y={chY(1) + 8} size={22} weight={500} color={TRUTH} anchor="end">
          1.0
        </Txt>
        <Txt x={CX0} y={chY(1.12) - 12} size={28} weight={600} anchor="start">
          spread
        </Txt>
        <Txt x={chX(GENS)} y={CB + 32} size={22} weight={500} color={QUIET}>
          30
        </Txt>
        {rg > 0 && (
          <g>
            <path d={trace(RAW, rg)} fill="none" stroke={MODEL} strokeOpacity={0.25 + 0.4 * decay} strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" />
            <path d={trace(RAW, rg)} fill="none" stroke={MODEL} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={chX(rg)} cy={chY(raw.sd)} r={8} fill={MODEL} />
          </g>
        )}
        {fg > 0 && (
          <g>
            <path d={trace(FILT, fg)} fill="none" stroke={FILTER} strokeOpacity={0.25 + 0.4 * stable} strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" />
            <path d={trace(FILT, fg)} fill="none" stroke={FILTER} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={chX(fg)} cy={chY(filt.sd)} r={14 + 4 * pulse} fill={FILTER} opacity={0.2} />
            <circle cx={chX(fg)} cy={chY(filt.sd)} r={8} fill={FILTER} />
          </g>
        )}
        {s.get(scene.dip) > 0.01 && fg >= DIP_GEN && (
          <g opacity={s.get(scene.dip)}>
            <circle cx={chX(DIP_GEN)} cy={chY(FILT[DIP_GEN].sd)} r={10} fill="none" stroke={INK} strokeWidth={3} />
            <Txt x={chX(DIP_GEN)} y={chY(FILT[DIP_GEN].sd) + 44} size={28} weight={700} color={FILTER}>
              dip 0.68
            </Txt>
          </g>
        )}
        <Txt x={chX(GENS) + 18} y={chY(RAW[GENS].sd) + 22} size={64} weight={800} color={MODEL} anchor="start" opacity={s.get(scene.rawEnd)}>
          {`0.24`}
        </Txt>
        {s.get(scene.raw24) > 0.01 && <circle cx={chX(GENS)} cy={chY(RAW[GENS].sd)} r={22} fill="none" stroke={MODEL} strokeWidth={4} opacity={s.get(scene.raw24)} />}
        <Txt x={chX(GENS) + 18} y={chY(FILT[GENS].sd) + 22} size={64} weight={800} color={FILTER} anchor="start" opacity={s.get(scene.filtEnd)}>
          0.96
        </Txt>
      </g>
      {/* the generation counter */}
      <g opacity={s.get(scene.counters)}>
        <Txt x={CX0 + 140} y={86} size={28} weight={500} color={QUIET} anchor="end">
          generation
        </Txt>
        <Txt x={CX0 + 230} y={92} size={56} weight={800} color={filtOn > 0.5 ? FILTER : MODEL} anchor="end">
          {Math.floor(running + 0.001)}
        </Txt>
        <Txt x={CX0 + 240} y={92} size={30} weight={500} color={QUIET} anchor="start">
          / 30
        </Txt>
      </g>
      <Tag x={CX0} y={CB + 66} anchor="start" opacity={1 - s.get(scene.seed)}>
        same seed · 50 kept each generation
      </Tag>
      <Tag x={CX0} y={CB + 66} anchor="start" opacity={s.get(scene.seed)}>
        one seed of a toy
      </Tag>
    </g>
  );
}

function Idea({ s }: { s: SceneState }) {
  const t = s.get(scene.T);
  const globe = s.get(scene.globe);
  const toy = s.get(scene.toy);
  const answers = s.get(scene.answers);
  const judge = s.get(scene.judge);
  const l6Out = s.get(scene.l6Out);
  const open = s.get(scene.open);
  const pour = s.get(scene.pour);
  const tile = s.get(scene.tile);
  const GY = 330;
  const gx0 = 250;
  const gx1 = 1130;
  const ANS = [
    { ok: true, ans: '= 12' },
    { ok: false, ans: '= 15' },
    { ok: true, ans: '= 12' },
  ];
  return (
    <g>
      <Gate x0={gx0} x1={gx1} y={GY} ch={CH} open={open} glow={0.4 + 0.15 * Math.sin(t * 2)} h={16} />
      {/* a steady stream of samples meeting the check */}
      {l6Out < 1 &&
        STREAM.map((d, i) => {
          const age = t - d.at;
          if (age < 0 || age > 2.2) return null;
          const x = 640 + d.x;
          const hit = 0.9;
          let y: number;
          let op = clamp(age / 0.15) * (1 - l6Out) * s.get(scene.phase2);
          let kept = 0;
          if (age < hit) y = lerp(70, GY - 14, (age / hit) ** 2);
          else if (d.ok) {
            const u = (age - hit) / 1.3;
            y = lerp(GY - 14, GY + 210, u);
            kept = clamp(u * 3);
            op *= 1 - clamp((u - 0.7) / 0.3);
          } else {
            const u = (age - hit) / 1.3;
            y = GY - 14 - 90 * Math.sin(Math.PI * 0.5 * clamp(u * 1.5));
            op *= 1 - clamp(u * 1.4);
          }
          return <Dot key={i} x={x} y={y} r={11} ch={CH} kept={kept} opacity={op} />;
        })}
      <Txt x={gx0 - 28} y={GY + 11} size={32} weight={700} color={FILTER} anchor="end">
        filter
      </Txt>

      {/* reality below the gate: a small globe the check reads */}
      {globe > 0.01 && l6Out < 1 && (
        <g opacity={globe * (1 - l6Out)}>
          <line x1={470} x2={470} y1={GY + 16} y2={GY + 16 + 50 * globe} stroke={TRUTH} strokeWidth={3} strokeDasharray="6 6" />
          <circle cx={470} cy={GY + 116} r={50} fill={TRUTH_DEEP_FILL} stroke={TRUTH} strokeWidth={3} />
          {[0, 1, 2].map((k) => {
            const ph = ((t * 0.25 + k / 3) % 1) * Math.PI;
            return <ellipse key={k} cx={470} cy={GY + 116} rx={Math.abs(50 * Math.cos(ph))} ry={50} fill="none" stroke={TRUTH} strokeWidth={2} opacity={0.7} />;
          })}
          <line x1={420} x2={520} y1={GY + 116} y2={GY + 116} stroke={TRUTH} strokeWidth={2} opacity={0.8} />
          <Txt x={470} y={GY + 200} size={28} weight={600} color={TRUTH}>
            reality
          </Txt>
        </g>
      )}
      {/* left: the toy reads the true curve */}
      {toy > 0.01 && l6Out < 1 && (
        <g opacity={toy * (1 - l6Out)}>
          <MiniBell x={330} y={262} w={250} h={120} color={TRUTH} ch={CH} fillKey="truth" />
          <Txt x={330} y={110} size={26} weight={600} color={TRUTH}>
            the toy: reads the true curve
          </Txt>
        </g>
      )}
      {/* right: reasoning keeps only right answers */}
      {answers > 0.01 && l6Out < 1 && (
        <g opacity={answers * (1 - l6Out)}>
          <Txt x={960} y={110} size={26} weight={600} color={KEPT}>
            reasoning: keep only right answers
          </Txt>
          <Txt x={960} y={160} size={30} weight={700} color={INK}>
            3 × 4 = ?
          </Txt>
          <Tag x={1098} y={158} anchor="start">
            an example
          </Tag>
          {ANS.map((a, i) => {
            const x = 860 + i * 100;
            const u = clamp(judge * 1.4 - i * 0.2);
            let y = 180;
            let op = 1;
            if (a.ok) y = lerp(180, GY + 40, smooth(u));
            else {
              y = 180 + 20 * u;
              op = 1 - u;
            }
            return (
              <g key={i} opacity={op}>
                <rect x={x - 40} y={y} width={80} height={110} rx={10} fill="#141b2e" stroke={a.ok ? (u > 0.6 ? KEPT : QUIET) : u > 0.2 ? MODEL : QUIET} strokeWidth={3} />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={x - 28} y={y + 16 + k * 18} width={k === 1 ? 40 : 56} height={7} rx={3.5} fill={QUIET} opacity={0.7} />
                ))}
                <text x={x} y={y + 96} textAnchor="middle" fontSize={22} fontWeight={700} fill={INK} fontFamily="ui-monospace, monospace">
                  {a.ans}
                </text>
                {a.ok && <Check x={x} y={y + 140} s={28} p={clamp((u - 0.6) / 0.4)} width={5} />}
                {!a.ok && <Cross x={x} y={y - 18} s={22} p={u} width={5} />}
              </g>
            );
          })}
        </g>
      )}

      {/* the gate blown open: bad samples pour through */}
      {pour > 0 && pour < 1 && open > 0.01 && (
        <g>
          {POUR.map((p, i) => {
            const raw = pour * 3.4 - p.d;
            if (raw < 0) return null;
            const u = raw % 1;
            return <circle key={i} cx={(gx0 + gx1) / 2 + p.x * 0.42 * clamp(open / 0.42)} cy={lerp(178, 540, u)} r={11 * p.s} fill={MODEL} opacity={Math.min(1, 3 * Math.sin(Math.PI * u))} />;
          })}
        </g>
      )}
      <Txt x={640} y={150} size={34} weight={700} color={MODEL} opacity={clamp(open / 0.42)}>
        no gate: bad samples pour through
      </Txt>

      {/* next: a reasoning tile with a check passes the gate */}
      {tile > 0.01 && (
        <g>
          {(() => {
            const y = tile <= 1 ? lerp(60, 170, smooth(tile)) : lerp(170, GY + 50, smooth(tile - 1));
            const ok = clamp((tile - 1.5) / 0.5);
            return (
              <g opacity={clamp(tile * 2)}>
                <rect x={590} y={y} width={100} height={120} rx={12} fill="#141b2e" stroke={ok > 0 ? KEPT : QUIET} strokeWidth={3} />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={606} y={y + 22 + k * 22} width={k === 2 ? 44 : 68} height={8} rx={4} fill={QUIET} opacity={0.8} />
                ))}
                <Check x={710 + 10} y={y + 30} s={30} p={ok} width={6} />
              </g>
            );
          })()}
          <Txt x={640} y={GY + 222} size={32} weight={700} color={KEPT} opacity={clamp(tile - 1)}>
            next: keep only verified reasoning
          </Txt>
        </g>
      )}
    </g>
  );
}
const TRUTH_DEEP_FILL = 'rgba(25, 138, 138, 0.35)';
// The stream through the gate in line 6: one sample every 0.42 s, about three in four kept.
const STREAM = (() => {
  const r = mulberry32(21);
  const out: { at: number; x: number; ok: boolean }[] = [];
  for (let at = voice.at(6) + 0.2; at < voice.at(7) - 1; at += 0.42) out.push({ at, x: (r() - 0.5) * 140, ok: r() < 0.72 });
  return out;
})();

export function Render({ s }: { s: SceneState }) {
  const phase = s.get(scene.phase);
  const phase2 = s.get(scene.phase2);
  const machine = s.get(scene.machine);
  return (
    <g>
      <CastDefs ch={CH} />
      {phase < 1 && (
        <g opacity={machine * (1 - phase)} transform={`translate(${-phase * 60} 0)`}>
          <Machine s={s} />
        </g>
      )}
      <Txt x={300} y={110} size={32} weight={700} color={MODEL} opacity={s.get(scene.noReal) * (1 - s.get(scene.morph))}>
        nothing consulted reality
      </Txt>
      {s.get(scene.rootPulse) > 0.01 && (
        <Txt x={300} y={110} size={32} weight={700} color={MODEL} opacity={s.get(scene.rootPulse) * 0.6}>
          nothing consulted reality
        </Txt>
      )}
      <Txt x={XM(-3.2) - 22} y={GATE_Y + 44} size={24} weight={500} color={FILTER} anchor="end" opacity={s.get(scene.one)}>
        one new part
      </Txt>
      {phase > 0 && phase2 < 1 && (
        <g opacity={phase * (1 - phase2)}>
          <Comparison s={s} />
        </g>
      )}
      {phase2 > 0 && (
        <g opacity={phase2}>
          <Idea s={s} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

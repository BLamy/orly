// Evaluation, chapter 2: 400 real gradient steps up a flawed benchmark; it ends at 2.7 while true quality falls to 0.003.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER, AMBER_HI, BLUE, Bead, ClimbTraces, DIM, FINAL, GREEN, GREEN_DEEP, INK, MUTE, N_STEPS, PEAK_STEP, PROXY, RED,
  T, T_TRUE, clamp, lerp, pathAt, ramp, smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-evaluation-2';

// ───────────── the hillside ─────────────
const TH0 = -1;
const TH1 = 4;
const LX0 = 70;
const LX1 = 790;
const BASE = 476;
const UNIT = 120;
const lx = (th: number) => LX0 + ((th - TH0) / (TH1 - TH0)) * (LX1 - LX0);
const ly = (v: number) => BASE - v * UNIT;
const NL = 240;
const THS = Array.from({ length: NL }, (_, i) => TH0 + ((TH1 - TH0) * i) / (NL - 1));

function curve(fn: (th: number) => number, from = TH0, to = TH1, scale = 1): string {
  let d = '';
  let first = true;
  for (const th of THS) {
    if (th < from - 1e-9 || th > to + 1e-9) continue;
    d += `${first ? 'M' : 'L'}${lx(th).toFixed(1)} ${ly(fn(th) * scale).toFixed(1)}`;
    first = false;
  }
  return d;
}
const fresh = (th: number) => 0.94 * T_TRUE(th) + 0.03 + 0.03 * Math.sin(th * 2.3);
const FLAW_TH = 2;

// ───────────── the live record (right) ─────────────
const CX0 = 868;
const CX1 = 1040;
const cxStep = (s: number) => CX0 + (s / N_STEPS) * (CX1 - CX0);
const NUM_X = 1060;

// a point a fraction u of the way along the benchmark curve between θ a and b
const along = (u: number, a: number, b: number) => {
  const th = lerp(a, b, u);
  return { x: lx(th), y: ly(PROXY(th)) };
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 450, y: 362, k: 1.34 }, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 434, y: 368, k: 1.4 }, { at: 0, dur: voice.on(1, 'Early') - 0.2, ease: ease.linear });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(1, 'Early') - 0.2, dur: 1.8, ease: ease.move });
  tl.tween(cam, { x: 646, y: 352, k: 1.02 }, { at: voice.on(1, 'Early') + 1.7, dur: D - voice.on(1, 'Early') - 1.8, ease: ease.linear });

  const vis = (name: string, at: number, out?: number, dIn = 0.5, dOut = 0.5, e = ease.enter): ChannelRef<number> => {
    const c = tl.channel(name, 0);
    tl.tween(c, 1, { at, dur: dIn, ease: e });
    if (out !== undefined) tl.tween(c, 0, { at: out, dur: dOut, ease: ease.move });
    return c;
  };
  const prog = (name: string, at: number, dur: number, e = ease.linear) => {
    const c = tl.channel(name, 0);
    tl.tween(c, 1, { at, dur, ease: e });
    return c;
  };

  // 0 — quality: a hill with a peak; the benchmark is what we can measure
  const ground = prog('ground', 0.05, 1.2, ease.draw);
  const knob = tl.channel('knob', -0.6);
  tl.tween(knob, 0.4, { at: 0.2, dur: voice.on(0, 'quality') - 0.3, ease: ease.move });
  tl.tween(knob, -0.5, { at: voice.on(0, 'quality'), dur: 2.0, ease: ease.move });
  const knobO = vis('knobO', 0.1, voice.at(2) + 0.1, 0.4, 0.4);
  const hill = tl.channel('hill', 0);
  tl.tween(hill, 0.55, { at: 0.05, dur: 1.2, ease: ease.move });
  tl.tween(hill, 1, { at: voice.on(0, 'quality') - 0.1, dur: 1.4, ease: ease.move });
  const careAbout = vis('careAbout', voice.on(0, 'quality') + 0.2, voice.end(0) + 0.4, 0.6, 0.5);
  const ghost = vis('ghost', voice.on(0, 'benchmark') - 0.1, undefined, 0.6);
  const peak = vis('peak', voice.on(0, 'peak') - 0.1, voice.on(2, 'Now') - 0.2, 0.6, 0.5, ease.pop);

  // 1 — the benchmark tracks quality early on, then keeps rising where quality does not
  const tA = voice.on(1, 'Early');
  const amberA = prog('amberA', tA - 0.05, voice.after(1, 'closely') - tA + 0.4, ease.draw);
  const amberB = prog('amberB', voice.on(1, 'every proxy') - 0.1, voice.after(1, 'somewhere') - voice.on(1, 'every proxy') + 0.3, ease.draw);
  const named = vis('named', tA - 0.05, undefined, 0.5);
  const proxyNote = vis('proxyNote', voice.on(1, 'proxy') - 0.05, voice.end(2) + 0.4, 0.5, 0.5);
  const flaw = vis('flaw', voice.on(1, 'flaw') - 0.05, undefined, 0.7);
  const paysOut = vis('paysOut', voice.on(1, 'pays') - 0.05, voice.end(2) + 0.4, 0.5, 0.5);

  // 2 — climb the benchmark: 400 gradient steps; the record appears on the right
  const dots = vis('dots', voice.at(2) + 0.1, undefined, 0.6, 0.5, ease.pop);
  const step = tl.channel('step', 0);
  const tClimb = voice.on(2, 'climb');
  const tBest = voice.on(3, 'around step');
  tl.tween(step, PEAK_STEP, { at: tClimb, dur: tBest - tClimb + 0.3, ease: ease.linear });
  const tGo = voice.on(4, 'does not stop');
  tl.tween(step, PEAK_STEP + 8, { at: tBest + 0.3, dur: tGo - tBest - 0.3, ease: ease.linear });
  const tEnd = voice.on(5, 'ends') - 0.2;
  tl.tween(step, N_STEPS, { at: tGo, dur: tEnd - tGo, ease: ease.linear });
  const counter = vis('counter', voice.on(2, 'Four hundred') - 0.05, voice.at(6) - 0.4, 0.5, 0.5);
  const uphill = vis('uphill', voice.on(2, 'Four hundred') + 0.3, voice.on(5, 'two point seven') - 0.4, 0.5, 0.3);
  const chart = vis('chart', voice.on(2, 'both scores') - 0.05, undefined, 0.6);

  // 3 — at first both rise; around step 100 quality is at its best
  const best = vis('best', tBest - 0.05, voice.end(4) + 0.4, 0.6, 0.5, ease.pop);

  // 4 — the climb does not stop; the two curves let go of each other
  const letGo = vis('letGo', voice.on(4, 'let go') - 0.05, voice.on(5, 'two point seven') - 0.2, 0.5, 0.4);

  // 5 — the benchmark ends at 2.7, still climbing; quality is 0.003
  const big1 = vis('big1', voice.on(5, 'two point seven') - 0.05, undefined, 0.5, 0.5, ease.pop);
  const big2 = vis('big2', voice.on(5, 'zero point') - 0.05, undefined, 0.5, 0.5, ease.pop);
  const away = prog('away', voice.on(5, 'went away') - 0.05, 1.0, ease.move);

  // 6 — Goodhart's law; nobody cheated; pressure flows into the flaw
  const law = vis('law', voice.on(6, 'when a measure') - 0.1, voice.end(6) + 0.4, 0.7, 0.5);
  const lawName = vis('lawName', voice.on(6, 'Goodhart') - 0.05, voice.end(6) + 0.4, 0.5, 0.5);
  const cheat = vis('cheat', voice.on(6, 'Not because') - 0.05, voice.end(6) + 0.4, 0.4, 0.5);
  const strike = prog('strike', voice.on(6, 'cheated') - 0.1, 0.5, ease.move);
  const flow = vis('flow', voice.on(6, 'optimization') - 0.05, voice.end(6) + 0.6, 0.6, 0.6);

  // 7 — stop before the turn: a penalty for drifting, more data for the proxy
  const stopAt = vis('stopAt', voice.on(7, 'turn') - 0.1, voice.end(7) + 0.4, 0.6, 0.5);
  const spring = vis('spring', voice.on(7, 'penalty') - 0.05, voice.end(7) + 0.4, 0.8, 0.5, ease.move);
  const tag1 = vis('tag1', voice.on(7, 'penalty') - 0.05, voice.end(7) + 0.4, 0.5, 0.5);
  const tag1b = vis('tag1b', voice.on(7, 'early stopping') - 0.05, voice.end(7) + 0.4, 0.5, 0.5);
  const tag2 = vis('tag2', voice.on(7, 'more data') - 0.05, voice.end(7) + 0.4, 0.5, 0.5);

  // 8 — proxies wear out; the answer is a fresh, held-out test
  const worn = prog('worn', voice.on(8, 'proxies') - 0.05, 2.0, ease.move);
  const freshT = prog('freshT', voice.on(8, 'fresh') - 0.1, 1.4, ease.draw);

  return {
    tl, cam, life, ground, hill, careAbout, ghost, peak, amberA, amberB, named, proxyNote, flaw, paysOut, dots, step,
    counter, uphill, knob, knobO, chart, best, letGo, big1, big2, away, law, lawName, cheat, strike, flow, stopAt, spring, tag1, tag1b, tag2,
    worn, freshT,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const S = scene;
  const t = g(S.life) * voice.duration;
  const hillU = smooth(g(S.hill));
  const amberA = g(S.amberA);
  const amberB = g(S.amberB);
  const step = g(S.step);
  const now = pathAt(step);
  const dots = g(S.dots);
  const chart = g(S.chart);
  const worn = g(S.worn);
  const flaw = g(S.flaw);
  const away = g(S.away);
  const flowO = g(S.flow);

  // the benchmark draws in two strokes: up to θ 1.6, then on up the flaw
  const amberTo = amberB > 0 ? lerp(1.6, TH1, amberB) : lerp(TH0, 1.6, amberA);
  const amberD = amberA > 0.005 ? curve(PROXY, TH0, amberTo) : '';
  const wornDash = worn > 0.01 ? `${lerp(400, 16, worn)} ${lerp(0, 10, worn)}` : undefined;

  const hillD = curve(T_TRUE, TH0, TH1, hillU);
  const hillFill = `${hillD}L${lx(TH1)} ${BASE}L${lx(TH0)} ${BASE}Z`;
  const peakP = pathAt(PEAK_STEP);
  const stopP = pathAt(PEAK_STEP);
  const startP = pathAt(0);
  const greenR = lerp(9, 5, away);
  const gy = lerp(178, 104, smooth(amberA));

  return (
    <Camera {...g(S.cam)}>
      <defs>
        <linearGradient id={`${ID}-hill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GREEN} stopOpacity={0.55} />
          <stop offset="0.6" stopColor={GREEN_DEEP} stopOpacity={0.25} />
          <stop offset="1" stopColor={GREEN_DEEP} stopOpacity={0.04} />
        </linearGradient>
        <linearGradient id={`${ID}-flaw`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={AMBER} stopOpacity={0} />
          <stop offset="0.25" stopColor={AMBER} stopOpacity={0.1} />
          <stop offset="1" stopColor={AMBER} stopOpacity={0.16} />
        </linearGradient>
        <clipPath id={`${ID}-zone`}>
          <rect x={lx(FLAW_TH)} y={96} width={lx(TH1) - lx(FLAW_TH) + 10} height={BASE - 96} />
        </clipPath>
      </defs>

      {/* ground: a line of small marks, and the dial it measures */}
      <g opacity={g(S.ground)}>
        <line x1={LX0} y1={BASE} x2={lerp(LX0, LX1 + 10, g(S.ground))} y2={BASE} stroke={DIM} strokeWidth={2} />
        {THS.filter((_, i) => i % 12 === 0).map((th) => (
          <line key={th} x1={lx(th)} y1={BASE + 4} x2={lx(th)} y2={BASE + 10} stroke={DIM} strokeWidth={1.5} />
        ))}
        <T x={LX0} y={BASE + 40} size={22} color={MUTE} o={1 - g(S.chart)}>what the model does (one dial) →</T>
      </g>
      {g(S.knobO) > 0.01 && (
        <g opacity={g(S.knobO) * (1 - 0.6 * g(S.dots))} transform={`translate(${lx(g(S.knob))} ${BASE})`}>
          <path d="M0 -4 L-11 -22 L11 -22 Z" fill={INK} />
          <line x1={0} y1={-4} x2={0} y2={10} stroke={INK} strokeWidth={2.5} />
        </g>
      )}

      {/* the flaw zone */}
      {flaw > 0.01 && (
        <g opacity={flaw}>
          <rect x={lx(FLAW_TH)} y={96} width={lx(TH1) - lx(FLAW_TH) + 10} height={BASE - 96} fill={`url(#${ID}-flaw)`} />
          <g clipPath={`url(#${ID}-zone)`} opacity={0.18}>
            {Array.from({ length: 18 }, (_, i) => {
              const x = lx(FLAW_TH) - 300 + i * 40 + ((t * 8) % 40);
              return <line key={i} x1={x} y1={BASE} x2={x + 300} y2={96} stroke={AMBER} strokeWidth={1.5} />;
            })}
          </g>
          <T x={lx(FLAW_TH) + 30} y={372} size={32} color={AMBER} weight={700}>the flaw</T>
          <T x={lx(FLAW_TH) + 30} y={406} size={24} color={AMBER_HI} o={g(S.paysOut)}>pays out for what</T>
          <T x={lx(FLAW_TH) + 30} y={436} size={24} color={AMBER_HI} o={g(S.paysOut)}>quality does not</T>
        </g>
      )}

      {/* the hill of true quality */}
      <path d={hillFill} fill={`url(#${ID}-hill)`} opacity={clamp(g(S.ground) * 2)} />
      <path d={hillD} fill="none" stroke={GREEN} strokeWidth={10} opacity={0.15} />
      <path d={hillD} fill="none" stroke={GREEN} strokeWidth={4} strokeLinejoin="round" />
      <T x={lx(1)} y={452} size={30} color={INK} anchor="middle" weight={700} o={ramp(hillU, 0.6, 1)} halo={false}>quality</T>
      <T x={lx(1.15)} y={ly(1) - 18} size={24} color={GREEN} o={g(S.careAbout)}>what we care about</T>
      {g(S.peak) > 0.01 && (
        <g opacity={g(S.peak)}>
          <line x1={lx(1)} y1={ly(1) + 10} x2={lx(1)} y2={BASE} stroke={GREEN} strokeWidth={2} strokeDasharray="5 6" opacity={0.7} />
          <circle cx={lx(1)} cy={ly(1)} r={12} fill="none" stroke={GREEN} strokeWidth={3} />
          <T x={lx(1) - 24} y={ly(1) - 6} size={26} color={GREEN} anchor="end" weight={600} o={1 - ramp(amberA, 0, 0.4)}>the best model</T>
        </g>
      )}

      {/* a fresh, held-out test: a sketch */}
      {g(S.freshT) > 0.01 && (
        <g>
          <path d={curve(fresh, TH0, lerp(TH0, TH1, g(S.freshT)))} fill="none" stroke={BLUE} strokeWidth={4} strokeDasharray="10 8" strokeDashoffset={-t * 20} />
          <T x={lx(0.82)} y={ly(1) - 46} size={28} color={BLUE} anchor="end" weight={700} o={ramp(g(S.freshT), 0.4, 1)}>a fresh, held-out test</T>
          <T x={lx(0.82)} y={ly(1) - 16} size={22} color={BLUE} anchor="end" o={ramp(g(S.freshT), 0.4, 1)}>(a sketch, not data)</T>
        </g>
      )}

      {/* the benchmark */}
      {amberD && (
        <g opacity={1 - 0.35 * worn}>
          <path d={amberD} fill="none" stroke={AMBER} strokeWidth={12} opacity={0.14 * (1 - worn)} strokeLinejoin="round" />
          <path d={amberD} fill="none" stroke={AMBER} strokeWidth={4.5} strokeLinejoin="round" strokeDasharray={wornDash} />
        </g>
      )}
      <T x={470} y={gy} size={30} color={g(S.named) > 0.5 ? AMBER : MUTE} weight={700} o={g(S.ghost)}>benchmark</T>
      <T x={470} y={gy + 32} size={24} color={MUTE} o={g(S.ghost) * (1 - g(S.named))}>what we can measure</T>
      <T x={470} y={gy + 32} size={24} color={AMBER_HI} o={g(S.proxyNote)}>proxy = a stand-in measure</T>
      <T x={470} y={gy + 32} size={24} color={AMBER_HI} o={ramp(worn, 0.3, 1)}>worn out under pressure</T>

      {/* pressure flows into the flaw */}
      {flowO > 0.01 &&
        Array.from({ length: 7 }, (_, i) => {
          const u = ((t * 0.22 + i / 7) % 1);
          const p = along(u, 0.6, 3.9);
          const q = along(clamp(u + 0.012), 0.6, 3.9);
          const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
          return (
            <g key={i} transform={`translate(${p.x} ${p.y - 20}) rotate(${ang})`} opacity={flowO * Math.sin(u * Math.PI)}>
              <path d="M-9 -8 L3 0 L-9 8" fill="none" stroke={AMBER_HI} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })}

      {/* stop before the turn: a spring back to the start */}
      {g(S.spring) > 0.01 && (() => {
        const u = smooth(g(S.spring));
        const x0 = lx(startP.th);
        const y0 = ly(startP.p) - 26;
        const x1 = lerp(x0, lx(stopP.th), u);
        const y1 = lerp(y0, ly(stopP.p) - 26, u);
        const n = 14;
        let d = `M${x0} ${y0}`;
        for (let i = 1; i < n; i++) {
          const f = i / n;
          const xx = lerp(x0, x1, f);
          const yy = lerp(y0, y1, f) + (i % 2 ? -9 : 9);
          d += `L${xx.toFixed(1)} ${yy.toFixed(1)}`;
        }
        d += `L${x1} ${y1}`;
        return (
          <g opacity={g(S.spring)}>
            <path d={d} fill="none" stroke={AMBER_HI} strokeWidth={2.5} strokeLinejoin="round" />
            <circle cx={x0} cy={y0} r={5} fill={AMBER_HI} />
          </g>
        );
      })()}
      {g(S.stopAt) > 0.01 && (
        <g opacity={g(S.stopAt)}>
          <circle cx={lx(stopP.th)} cy={ly(stopP.p)} r={14} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="4 4" />
          <line x1={cxStep(PEAK_STEP)} y1={150} x2={cxStep(PEAK_STEP)} y2={BASE} stroke={INK} strokeWidth={2.5} strokeDasharray="6 6" />
          <T x={cxStep(PEAK_STEP)} y={140} size={28} color={INK} anchor="middle" weight={700}>stop here</T>
        </g>
      )}
      <T x={96} y={186} size={26} color={AMBER_HI} o={g(S.tag1)}>penalty for drifting</T>
      <T x={96} y={218} size={26} color={INK} weight={700} o={g(S.tag1b)}>≈ stopping early</T>
      <T x={96} y={268} size={26} color={AMBER_HI} o={g(S.tag2)}>more data for the proxy</T>
      <T x={96} y={300} size={26} color={INK} weight={700} o={g(S.tag2)}>→ gamed less</T>

      {/* the climber: an amber dot on the benchmark, a green one on the hill below it */}
      {dots > 0.01 && (
        <g opacity={dots}>
          <line x1={lx(now.th)} y1={ly(now.p)} x2={lx(now.th)} y2={ly(now.t * hillU)} stroke={INK} strokeWidth={2} strokeDasharray="4 5" opacity={0.6} />
          <circle cx={lx(now.th)} cy={ly(now.t)} r={greenR * 2.6} fill={GREEN} opacity={0.14 * (1 - away)} />
          <Bead x={lx(now.th)} y={ly(now.t)} r={greenR} color={GREEN} o={1 - 0.3 * away} />
          <circle cx={lx(now.th)} cy={ly(now.p)} r={22 + 4 * Math.sin(t * 5)} fill={AMBER} opacity={0.12} />
          <Bead x={lx(now.th)} y={ly(now.p)} r={11} color={AMBER} />
        </g>
      )}
      {g(S.best) > 0.01 && (
        <g opacity={g(S.best)}>
          <circle cx={lx(peakP.th)} cy={ly(peakP.t)} r={18} fill="none" stroke={GREEN} strokeWidth={3} />
          <T x={lx(peakP.th) - 30} y={ly(1) - 20} size={26} color={GREEN} anchor="end" weight={700}>its best: 1.000</T>
          <T x={lx(peakP.th) - 30} y={ly(1) + 10} size={24} color={GREEN} anchor="end">at step ~100</T>
        </g>
      )}

      {/* the live record of both scores */}
      {g(S.counter) > 0.01 && (
        <g opacity={g(S.counter)}>
          <T x={CX0} y={98} size={28} color={INK} weight={700}>{`step ${Math.round(step)}`}</T>
          <T x={CX0 + 128} y={98} size={24} color={MUTE}>/ 400</T>
          <T x={CX0} y={128} size={22} color={MUTE} o={g(S.uphill)}>always uphill on the benchmark</T>
        </g>
      )}
      {chart > 0.01 && (
        <g opacity={chart}>
          <line x1={CX0} y1={BASE} x2={CX1} y2={BASE} stroke={DIM} strokeWidth={2} />
          <line x1={CX0} y1={BASE} x2={CX0} y2={ly(2.9)} stroke={DIM} strokeWidth={1.5} opacity={0.6} />
          <ClimbTraces x0={CX0} x1={CX1} y0={BASE} unit={UNIT} upTo={Math.max(0.5, step)} w={4} />
          <T x={CX0} y={BASE + 34} size={22} color={MUTE}>our own example</T>
        </g>
      )}
      <T x={NUM_X} y={ly(now.p) + 8} size={24} color={AMBER} weight={600} o={g(S.letGo)}>climbing ↑</T>
      <T x={NUM_X} y={ly(now.t) - 10} size={24} color={GREEN} weight={600} o={g(S.letGo)}>falling ↓</T>
      {g(S.big1) > 0.01 && (
        <g opacity={g(S.big1)}>
          <T x={NUM_X} y={150} size={26} color={AMBER} weight={600}>benchmark</T>
          <T x={NUM_X} y={230} size={84} color={AMBER} weight={800}>2.7</T>
          <T x={NUM_X + 128} y={222} size={40} color={AMBER} weight={800}>↑</T>
          <T x={NUM_X} y={266} size={22} color={AMBER_HI}>still climbing</T>
        </g>
      )}
      {g(S.big2) > 0.01 && (
        <g opacity={g(S.big2)}>
          <T x={NUM_X} y={386} size={26} color={GREEN} weight={600}>quality</T>
          <T x={NUM_X} y={452} size={60} color={GREEN} weight={800}>{FINAL.t.toFixed(3)}</T>
        </g>
      )}

      {/* Goodhart's law */}
      <T x={96} y={150} size={24} color={AMBER} weight={700} o={g(S.lawName)} ls={2}>GOODHART'S LAW</T>
      <T x={96} y={194} size={30} color={INK} weight={600} o={g(S.law)}>target a measure and</T>
      <T x={96} y={232} size={30} color={INK} weight={600} o={g(S.law)}>it stops being a good one</T>
      {g(S.cheat) > 0.01 && (
        <g opacity={g(S.cheat)}>
          <T x={96} y={300} size={30} color={INK} weight={600}>cheating</T>
          <line x1={90} y1={290} x2={90 + 140 * g(S.strike)} y2={290} stroke={RED} strokeWidth={5} strokeLinecap="round" />
          <T x={250} y={300} size={26} color={MUTE} o={g(S.strike)}>nobody cheated</T>
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;

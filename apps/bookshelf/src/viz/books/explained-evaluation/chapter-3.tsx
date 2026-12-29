// Evaluation, chapter 3: a classifier trained on 8 examples says 99% and is right 76%; one temperature fixes the claim.
import { CanvasLayer, Camera, CAMERA_HOME, Timeline, cameraInterp, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER, CYAN, DIM, GREEN, HBracket, INK, LAVENDER, MUTE, NIGHT, RED, Stamp, T, VBracket, clamp, lerp, ramp, smooth,
  stagger,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-evaluation-3';

// ───────────── the real classifier (our own example) ─────────────
const sig = (x: number): number => 1 / (1 + Math.exp(-x));
interface Sample {
  x: number;
  y: number;
}
function makeSamples(n: number, seedA: number, seedB: number): Sample[] {
  const r = mulberry32(seedA);
  const g = gaussian(mulberry32(seedB));
  return Array.from({ length: n }, () => {
    const y = r() < 0.5 ? 0 : 1;
    return { x: (y ? 0.8 : -0.8) + 1.2 * g(), y };
  });
}
const trainRand = mulberry32(9);
const trainG = gaussian(trainRand);
const TRAIN: Sample[] = Array.from({ length: 8 }, () => {
  const y = trainRand() < 0.5 ? 0 : 1;
  return { x: (y ? 0.8 : -0.8) + 1.2 * trainG(), y };
});
const { W, B } = (() => {
  let w = 0;
  let b = 0;
  for (let s = 0; s < 6000; s++) {
    let gw = 0;
    let gb = 0;
    for (const { x, y } of TRAIN) {
      const p = sig(w * x + b);
      gw += (p - y) * x;
      gb += p - y;
    }
    w -= gw / TRAIN.length;
    b -= gb / TRAIN.length;
  }
  return { W: w, B: b }; // 24.8, 8.2
})();
const BOUNDARY = -B / W;
const TEST: Sample[] = makeSamples(4000, 77, 78);
const VAL: Sample[] = makeSamples(200, 55, 56);
interface Bin {
  n: number;
  conf: number;
  acc: number;
}
function reliability(scale: number): { bins: Bin[]; ece: number } {
  const bins: Bin[] = Array.from({ length: 10 }, () => ({ n: 0, conf: 0, acc: 0 }));
  let ece = 0;
  for (const { x, y } of TEST) {
    const p = sig((W * x + B) / scale);
    const conf = Math.max(p, 1 - p);
    const bi = Math.min(9, Math.floor((conf - 0.5) * 20));
    bins[bi].n++;
    bins[bi].conf += conf;
    bins[bi].acc += (p > 0.5 ? 1 : 0) === y ? 1 : 0;
  }
  for (const b of bins) {
    if (b.n) {
      b.conf /= b.n;
      b.acc /= b.n;
      ece += (b.n / TEST.length) * Math.abs(b.conf - b.acc);
    }
  }
  return { bins, ece };
}
const T_STAR: number = (() => {
  let best = 1;
  let bestNll = Infinity;
  for (let T = 0.5; T < 40; T += 0.1) {
    let nll = 0;
    for (const { x, y } of VAL) {
      const p = sig((W * x + B) / T);
      nll -= Math.log(Math.max(1e-12, y ? p : 1 - p));
    }
    if (nll < bestNll) {
      bestNll = nll;
      best = T;
    }
  }
  return best; // 30.7 (not printed)
})();
const RAW = reliability(1); // ECE 0.239, top bin right 76%
const CAL = reliability(T_STAR); // ECE 0.041

// fresh examples: where each one lands and when
const jr = mulberry32(301);
const DROPS = TEST.map((d) => ({ x: clamp(d.x, -2.98, 2.98), y: d.y, delay: jr(), jit: (jr() - 0.5) * 12, h: 60 + jr() * 160 }));

// ───────────── layout ─────────────
// the number-line strip, full width while it is the subject, then small on the left
const stripAt = (side: number) => {
  const a0 = lerp(120, 76, side);
  const a1 = lerp(1160, 486, side);
  const top = lerp(140, 160, side);
  const bot = lerp(430, 330, side);
  return {
    sx: (x: number) => a0 + ((x + 3) / 6) * (a1 - a0),
    sy: (p: number) => bot - p * (bot - top),
    a0, a1, top, bot,
  };
};
const NC = 420;
const CXS = Array.from({ length: NC }, (_, i) => -3 + (6 * i) / (NC - 1));
const tempScale = (u: number) => Math.exp(Math.log(T_STAR) * u);

// the reliability square
const RX0 = 600;
const RS = 360;
const RY0 = 480; // accuracy 0
const rx = (conf: number) => RX0 + (conf - 0.5) * 2 * RS;
const ry = (acc: number) => RY0 - acc * RS;
const COL_W = RS / 10;
const NUM_X = 1000;

// the first scene's answer tiles: an example, 9 of 10 right
const TILE_N = 10;
const TILE = 58;
const TILE_GAP = 12;
const TILE_X0 = 400;
const TILE_Y = 330;
const TILE_WRONG = 6;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 644, y: 356, k: 1.02 }, { at: 0, dur: D, ease: ease.linear });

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

  // 0 — accuracy: how often it is right; calibration: is 90% sure right 90% of the time?
  const tOut0 = voice.at(1) - 0.1;
  const tiles = vis('tiles', 0.05, tOut0, 0.5, 0.6);
  const flip = prog('flip', 0.5, 1.8, ease.move);
  const accLabel = vis('accLabel', 0.3, voice.on(0, 'Calibration') - 0.2, 0.5, 0.4);
  const calLabel = vis('calLabel', voice.on(0, 'Calibration') - 0.05, tOut0, 0.5, 0.6);
  const model = vis('model', 0.2, tOut0, 0.6, 0.6);
  const bubble = vis('bubble', voice.on(0, 'ninety') - 0.05, tOut0, 0.5, 0.6, ease.pop);
  const bracket0 = vis('bracket0', voice.on(0, 'right ninety') - 0.05, tOut0, 0.6, 0.6, ease.draw);
  const redModel = prog('redModel', voice.on(0, 'Meet') - 0.05, 0.6, ease.move);

  // 1 — a real classifier on 8 examples; its curve is a cliff
  const axes = prog('axes', voice.at(1) - 0.2, 1.2, ease.draw);
  const train = prog('train', voice.on(1, 'eight') - 0.05, 1.0);
  const curve = prog('curve', voice.on(1, 'Overfitting') - 0.05, voice.on(1, 'cliff') - voice.on(1, 'Overfitting') + 0.2, ease.draw);
  const cliff = vis('cliff', voice.on(1, 'cliff') - 0.05, voice.end(1) + 0.4, 0.5, 0.5);
  const probe = tl.channel('probe', -0.9);
  const probeO = vis('probeO', voice.on(1, 'one step') - 0.1, voice.end(1) + 0.4, 0.4, 0.5);
  tl.tween(probe, 0.15, { at: voice.on(1, 'across'), dur: voice.on(1, 'certain yes') - voice.on(1, 'across') + 0.3, ease: ease.move });

  // 2 — the classes truly overlap; 4,000 fresh examples rain down; almost all stamped 99%
  const bells = vis('bells', voice.on(2, 'classes') - 0.05, voice.on(3, 'Sort') - 0.3, 0.9, 0.6);
  const overlap = vis('overlap', voice.on(2, 'overlap') - 0.05, voice.end(2) + 0.3, 0.5, 0.5);
  const rain = prog('rain', voice.on(2, 'Four thousand') - 0.05, voice.after(2, 'down') - voice.on(2, 'Four thousand') + 0.6);
  const rainLabel = vis('rainLabel', voice.on(2, 'Four thousand') - 0.05, voice.at(3) - 0.5, 0.5, 0.4);
  const stamp = vis('stamp', voice.on(2, 'ninety nine') - 0.1, voice.end(2) + 0.5, 0.5, 0.5);

  // 3 — the reliability diagram: bins by claimed confidence, how often right, honesty is the diagonal
  const side = prog('side', voice.at(3) - 0.3, 1.5, ease.move);
  const square = prog('square', voice.on(3, 'reliability') - 0.05, 1.3, ease.draw);
  const cols = prog('cols', voice.on(3, 'bins') - 0.1, 1.2);
  const bars = prog('bars', voice.on(3, 'plot') - 0.1, voice.after(3, 'right') - voice.on(3, 'plot') + 0.6, ease.move);
  const diag = prog('diag', voice.on(3, 'Honesty') - 0.1, 1.0, ease.draw);

  // 4 — every bar sags; the top bin claims 99% and is right 76%; average gap 24 points
  const sag = prog('sag', voice.on(4, 'Every bar') - 0.05, 1.4, ease.move);
  const ours = prog('ours', voice.at(4), 1.2, ease.linear);
  const top = vis('top', voice.on(4, 'near-certainty') - 0.1, voice.at(6) + 0.1, 0.5, 0.5);
  const right76 = vis('right76', voice.on(4, 'seventy six') - 0.05, voice.at(6) + 0.1, 0.5, 0.5, ease.pop);
  const ece = vis('ece', voice.on(4, 'twenty four') - 0.05, undefined, 0.5, 0.5, ease.pop);

  // 5 — divide the raw scores by one temperature: the cliff softens, the decisions stay
  const knob = vis('knob', voice.on(5, 'Divide') - 0.05, voice.end(6) + 0.3, 0.5, 0.5, ease.pop);
  const temp = prog('temp', voice.on(5, 'temperature') - 0.1, 2.6, ease.move);
  const tTag = vis('tTag', voice.on(5, 'here about') - 0.1, voice.end(6) + 0.3, 0.5, 0.5);
  const same = vis('same', voice.on(5, 'Decisions') - 0.05, voice.end(6) + 0.3, 0.5, 0.5);

  // 6 — the bars climb to the diagonal; 24 points → 4
  const fix = prog('fix', voice.on(6, 'bars') - 0.05, 1.6, ease.move);
  const count = prog('count', voice.on(6, 'drops') - 0.05, voice.on(6, 'four.') - voice.on(6, 'drops') + 0.15, ease.move);
  const sameModel = vis('sameModel', voice.on(6, 'Same model') - 0.05, voice.end(6) + 0.4, 0.5, 0.5);

  // 7 — what we act on; 99% said, 76% right
  const leftOut = prog('leftOut', voice.at(7) - 0.4, 0.7, ease.move);
  const ic1 = vis('ic1', voice.on(7, 'diagnosis') - 0.1, undefined, 0.5, 0.5, ease.pop);
  const ic2 = vis('ic2', voice.on(7, 'trade') - 0.1, undefined, 0.5, 0.5, ease.pop);
  const ic3 = vis('ic3', voice.on(7, 'answer') - 0.1, undefined, 0.5, 0.5, ease.pop);
  const ghost = vis('ghost', voice.on(7, 'accurate') - 0.05, undefined, 0.6);
  const said = vis('said', voice.on(7, 'ninety nine') - 0.05, undefined, 0.5, 0.5, ease.pop);

  return {
    tl, cam, life, tiles, flip, accLabel, calLabel, model, bubble, bracket0, redModel, axes, train, curve, cliff, probe,
    probeO, bells, overlap, rain, rainLabel, stamp, side, square, cols, bars, diag, sag, ours, top, right76, ece, knob,
    temp, tTag, same, fix, count, sameModel, leftOut, ic1, ic2, ic3, ghost, said,
  };
}
const scene = buildScene();

function drawRain(ctx: CanvasRenderingContext2D, s: SceneState) {
  const rain = s.get(scene.rain);
  if (rain <= 0) return;
  const side = smooth(s.get(scene.side));
  const fade = 1 - s.get(scene.leftOut);
  if (fade <= 0.01) return;
  const st = stripAt(side);
  const scale = tempScale(s.get(scene.temp));
  ctx.globalAlpha = 0.55 * fade;
  const r = lerp(1.9, 1.3, side);
  for (let k = 0; k < 2; k++) {
    ctx.fillStyle = k ? CYAN : LAVENDER;
    for (const d of DROPS) {
      if (d.y !== k) continue;
      const u = clamp(rain * 1.7 - d.delay * 0.7);
      if (u <= 0) continue;
      const p = sig((W * d.x + B) / scale);
      const land = st.sy(p) + d.jit * lerp(1, 0.6, side);
      const y = lerp(land - d.h, land, u * u);
      ctx.fillRect(st.sx(d.x) - r, y - r, r * 2, r * 2);
    }
  }
  ctx.globalAlpha = 1;
}

function Icon({ kind, x, y, u }: { kind: 0 | 1 | 2; x: number; y: number; u: number }) {
  if (u < 0.01) return null;
  const k = lerp(0.5, 1, u);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={clamp(u * 1.5)}>
      <circle r={44} fill="#141c2c" stroke={MUTE} strokeWidth={2.5} />
      {kind === 0 && <path d="M-8 -24 h16 v16 h16 v16 h-16 v16 h-16 v-16 h-16 v-16 h16 z" fill={INK} />}
      {kind === 1 && (
        <g fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-24 16 L-8 0 L4 10 L24 -14" />
          <path d="M12 -14 L24 -14 L24 -2" />
        </g>
      )}
      {kind === 2 && (
        <g>
          <path d="M-26 -18 h52 a6 6 0 0 1 6 6 v24 a6 6 0 0 1 -6 6 h-30 l-12 12 v-12 h-10 a6 6 0 0 1 -6 -6 v-24 a6 6 0 0 1 6 -6 z" fill={INK} />
          <rect x={-16} y={-8} width={32} height={4} rx={2} fill={NIGHT} />
          <rect x={-16} y={2} width={22} height={4} rx={2} fill={NIGHT} />
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const S = scene;
  const t = g(S.life) * voice.duration;
  const side = smooth(g(S.side));
  const st = stripAt(side);
  const scale = tempScale(g(S.temp));
  const leftOut = g(S.leftOut);
  const stripO = 1 - leftOut;
  const fixU = smooth(g(S.fix));
  const red = g(S.redModel);

  // the confidence curve, partly drawn
  const curveU = g(S.curve);
  let curveD = '';
  if (curveU > 0.005) {
    const n = Math.max(2, Math.ceil(curveU * NC));
    for (let i = 0; i < n; i++) curveD += `${i ? 'L' : 'M'}${st.sx(CXS[i]).toFixed(1)} ${st.sy(sig((W * CXS[i] + B) / scale)).toFixed(1)}`;
  }
  const curveCol = g(S.temp) > 0.5 ? GREEN : RED;

  // bars: raw → calibrated
  const bins = RAW.bins.map((b, i) => ({ acc: lerp(b.acc, CAL.bins[i].acc, fixU), conf: lerp(b.conf, CAL.bins[i].conf, fixU) }));
  const eceNow = lerp(RAW.ece, CAL.ece, smooth(g(S.count)));
  const probeX = g(S.probe);
  const probeP = sig(W * probeX + B);

  return (
    <Camera {...g(S.cam)}>
      <defs>
        <linearGradient id={`${ID}-bar-red`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9f1239" />
          <stop offset="0.5" stopColor={RED} />
          <stop offset="1" stopColor="#881337" />
        </linearGradient>
        <linearGradient id={`${ID}-bar-green`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#065f46" />
          <stop offset="0.5" stopColor={GREEN} />
          <stop offset="1" stopColor="#065f46" />
        </linearGradient>
      </defs>

      {/* ───────── 0: the definition, with ten answers ───────── */}
      {g(S.model) > 0.01 && (
        <g opacity={g(S.model)} transform="translate(210 330)">
          <rect x={-62} y={-62} width={124} height={124} rx={30} fill={red > 0.5 ? '#3b0d17' : '#1a2234'} stroke={lerp(0, 1, red) > 0.5 ? RED : MUTE} strokeWidth={4} />
          <circle cx={-22} cy={-10} r={9} fill={red > 0.5 ? RED : INK} />
          <circle cx={22} cy={-10} r={9} fill={red > 0.5 ? RED : INK} />
          <rect x={-24} y={22} width={48} height={7} rx={3.5} fill={red > 0.5 ? RED : INK} />
          <T x={0} y={104} size={28} color={red > 0.5 ? RED : MUTE} anchor="middle" weight={600}>{red > 0.5 ? 'our model' : 'a model'}</T>
        </g>
      )}
      {g(S.bubble) > 0.01 && (
        <g opacity={g(S.bubble)} transform={`translate(210 190) scale(${lerp(0.6, 1, g(S.bubble))})`}>
          <path d="M-96 -40 h192 a16 16 0 0 1 16 16 v40 a16 16 0 0 1 -16 16 h-80 l-16 22 l-16 -22 h-80 a16 16 0 0 1 -16 -16 v-40 a16 16 0 0 1 16 -16 z" fill="#1a2234" stroke={AMBER} strokeWidth={3} />
          <T x={0} y={12} size={36} color={AMBER} anchor="middle" weight={800} halo={false}>90% sure</T>
        </g>
      )}
      {g(S.tiles) > 0.01 && (
        <g opacity={g(S.tiles)}>
          {Array.from({ length: TILE_N }, (_, i) => {
            const x = TILE_X0 + i * (TILE + TILE_GAP);
            const u = stagger(g(S.flip), i, TILE_N, 3);
            const sx = Math.abs(Math.cos(u * Math.PI));
            const shown = u > 0.5;
            const ok = i !== TILE_WRONG;
            const col = shown ? (ok ? GREEN : RED) : DIM;
            return (
              <g key={i} transform={`translate(${x + TILE / 2} ${TILE_Y}) scale(${Math.max(0.04, sx)} 1)`}>
                <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE} rx={12} fill={shown ? (ok ? '#06281d' : '#3b0d17') : '#1a2234'} stroke={col} strokeWidth={3} />
                {shown && ok && <path d="M-14 0 L-4 11 L15 -11" fill="none" stroke={GREEN} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}
                {shown && !ok && <path d="M-12 -12 L12 12 M12 -12 L-12 12" fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" />}
              </g>
            );
          })}
          <T x={TILE_X0 + 5 * (TILE + TILE_GAP) - TILE_GAP / 2} y={TILE_Y + 76} size={22} color={MUTE} anchor="middle" o={g(S.bubble)}>the 90% is an example</T>
        </g>
      )}
      <T x={745} y={196} size={32} color={INK} anchor="middle" weight={600} o={g(S.accLabel)}>accuracy: how often it's right</T>
      <T x={745} y={196} size={34} color={AMBER} anchor="middle" weight={700} o={g(S.calLabel)}>calibration</T>
      {g(S.bracket0) > 0.01 && (
        <g opacity={g(S.tiles)}>
          <HBracket x0={TILE_X0} x1={TILE_X0 + TILE_N * (TILE + TILE_GAP) - TILE_GAP} y={TILE_Y - 52} dir={1} color={AMBER} o={g(S.bracket0)} w={3} />
          <T x={745} y={TILE_Y - 72} size={28} color={AMBER} anchor="middle" o={g(S.bracket0)}>right 90% of the time?</T>
        </g>
      )}

      {/* ───────── 1–2: the strip, the cliff, the rain ───────── */}
      {g(S.axes) > 0.01 && stripO > 0.01 && (
        <g opacity={stripO}>
          <line x1={st.a0} y1={st.sy(1)} x2={lerp(st.a0, st.a1, g(S.axes))} y2={st.sy(1)} stroke={CYAN} strokeWidth={2} opacity={0.45} strokeDasharray="6 8" />
          <line x1={st.a0} y1={st.sy(0)} x2={lerp(st.a0, st.a1, g(S.axes))} y2={st.sy(0)} stroke={LAVENDER} strokeWidth={2} opacity={0.45} strokeDasharray="6 8" />
          <T x={st.a1} y={st.sy(1) - 16} size={28} color={CYAN} anchor="end" weight={600} o={g(S.axes) * (1 - side)}>yes</T>
          <T x={st.a0} y={st.sy(0) + 38} size={28} color={LAVENDER} weight={600} o={g(S.axes) * (1 - side)}>no</T>
        </g>
      )}
      <T x={st.a0} y={st.top - 22} size={24} color={curveCol} weight={600} o={ramp(side, 0.6, 1) * stripO}>its confidence curve</T>
      {/* the two classes' bells */}
      {g(S.bells) > 0.01 && (() => {
        const bell = (mu: number) => {
          let d = `M${st.sx(-3)} ${st.sy(0)}`;
          for (let i = 0; i <= 80; i++) {
            const x = -3 + (6 * i) / 80;
            d += `L${st.sx(x).toFixed(1)} ${(st.sy(0) - 150 * Math.exp(-((x - mu) ** 2) / (2 * 1.44))).toFixed(1)}`;
          }
          return `${d}L${st.sx(3)} ${st.sy(0)}Z`;
        };
        return (
          <g opacity={g(S.bells) * stripO}>
            <path d={bell(-0.8)} fill={LAVENDER} opacity={0.16} stroke={LAVENDER} strokeWidth={2} strokeOpacity={0.6} />
            <path d={bell(0.8)} fill={CYAN} opacity={0.16} stroke={CYAN} strokeWidth={2} strokeOpacity={0.6} />
            <T x={st.sx(-2.1)} y={st.sy(0) - 70} size={26} color={LAVENDER} anchor="middle" weight={600} o={1 - g(S.stamp)}>no</T>
            <T x={st.sx(2.1)} y={st.sy(0) - 70} size={26} color={CYAN} anchor="middle" weight={600} o={1 - g(S.stamp)}>yes</T>
            <T x={st.sx(0)} y={st.sy(0) - 170} size={28} color={INK} anchor="middle" weight={600} o={g(S.overlap)}>the classes really overlap</T>
          </g>
        );
      })()}
      {stripO > 0.01 && <CanvasLayer state={s} draw={drawRain} />}
      {curveD && (
        <g opacity={stripO}>
          <path d={curveD} fill="none" stroke={curveCol} strokeWidth={10} opacity={0.15} strokeLinejoin="round" />
          <path d={curveD} fill="none" stroke={curveCol} strokeWidth={lerp(4.5, 3.5, side)} strokeLinejoin="round" />
        </g>
      )}
      {/* eight training examples */}
      {g(S.train) > 0.01 && stripO > 0.01 &&
        TRAIN.map((d, i) => {
          const u = stagger(g(S.train), i, 8, 3);
          const y = st.sy(d.y);
          return (
            <g key={i} opacity={clamp(u * 2) * stripO}>
              <circle cx={st.sx(d.x)} cy={lerp(y - 60, y, smooth(u))} r={lerp(11, 7, side)} fill={d.y ? CYAN : LAVENDER} stroke={NIGHT} strokeWidth={2.5} />
            </g>
          );
        })}
      <T x={st.sx(-2.9)} y={st.sy(1) - 16} size={26} color={INK} weight={600} o={ramp(g(S.train), 0.3, 1) * (1 - side)}>trained on just 8 examples</T>
      {g(S.cliff) > 0.01 && (
        <g opacity={g(S.cliff)}>
          <T x={st.sx(BOUNDARY) + 22} y={st.sy(0.5)} size={32} color={RED} weight={800}>a cliff</T>
          <T x={st.sx(BOUNDARY) + 22} y={st.sy(0.5) + 34} size={24} color={RED}>certain no → certain yes</T>
        </g>
      )}
      {g(S.probeO) > 0.01 && (
        <g opacity={g(S.probeO)}>
          <circle cx={st.sx(probeX)} cy={st.sy(probeP)} r={13} fill={INK} stroke={NIGHT} strokeWidth={3} />
          <T x={st.sx(probeX) - 20} y={st.sy(probeP) + (probeP > 0.5 ? -22 : -22)} size={30} color={INK} anchor="end" weight={700}>
            {`${Math.round(probeP * 100)}%`}
          </T>
        </g>
      )}
      <T x={st.sx(1.2)} y={st.sy(0) - 30} size={26} color={INK} weight={600} o={g(S.rainLabel)}>4,000 fresh examples</T>
      <Stamp x={st.sx(2.0)} y={st.sy(1) + 62} text="99% yes" u={g(S.stamp)} size={30} rot={-6} />
      <Stamp x={st.sx(-2.0)} y={st.sy(0) - 56} text="99% no" u={g(S.stamp)} size={30} rot={5} />

      {/* ───────── 5: the temperature knob ───────── */}
      {g(S.knob) > 0.01 && (
        <g opacity={g(S.knob)}>
          <g transform={`translate(${st.sx(-2.1)} ${st.sy(0.62)})`}>
            <circle r={34} fill="#1a2234" stroke={AMBER} strokeWidth={3.5} />
            <g transform={`rotate(${-120 + 240 * smooth(g(S.temp))})`}>
              <line x1={0} y1={0} x2={0} y2={-24} stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
            </g>
            <T x={0} y={62} size={28} color={AMBER} anchor="middle" weight={800}>÷ T</T>
          </g>
        </g>
      )}
      <T x={st.a0} y={st.bot + 70} size={22} color={AMBER} o={g(S.tTag) * stripO}>T: one number, fitted on</T>
      <T x={st.a0} y={st.bot + 98} size={22} color={AMBER} o={g(S.tTag) * stripO}>200 held-out examples</T>
      {g(S.same) > 0.01 && (
        <g opacity={g(S.same) * stripO}>
          <line x1={st.sx(BOUNDARY)} y1={st.top - 10} x2={st.sx(BOUNDARY)} y2={st.bot + 8} stroke={INK} strokeWidth={2} strokeDasharray="5 6" />
          <T x={st.sx(BOUNDARY) + 14} y={st.bot - 18} size={22} color={INK} weight={600}>same yes / no, softer %</T>
        </g>
      )}

      {/* ───────── 7: what we act on ───────── */}
      <Icon kind={0} x={150} y={230} u={g(S.ic1)} />
      <Icon kind={1} x={290} y={230} u={g(S.ic2)} />
      <Icon kind={2} x={430} y={230} u={g(S.ic3)} />
      <T x={150} y={310} size={22} color={MUTE} anchor="middle" o={g(S.ic1)}>a diagnosis</T>
      <T x={290} y={310} size={22} color={MUTE} anchor="middle" o={g(S.ic2)}>a trade</T>
      <T x={430} y={310} size={22} color={MUTE} anchor="middle" o={g(S.ic3)}>an answer</T>
      {g(S.said) > 0.01 && (
        <g opacity={g(S.said)}>
          <T x={80} y={420} size={48} color={AMBER} weight={800}>99% said</T>
          <T x={80} y={476} size={48} color={RED} weight={800}>→ 76% right</T>
        </g>
      )}

      {/* ───────── 3–7: the reliability diagram ───────── */}
      {g(S.square) > 0.01 && (() => {
        const sq = g(S.square);
        const yTop = ry(1);
        return (
          <g>
            <T x={RX0} y={yTop - 26} size={30} color={INK} weight={700} o={sq * (1 - g(S.knob))}>reliability diagram</T>
            <path d={`M${RX0} ${yTop} L${RX0} ${RY0} L${RX0 + RS * sq} ${RY0}`} fill="none" stroke={MUTE} strokeWidth={2.5} />
            <rect x={RX0} y={yTop} width={RS} height={RS} fill="#0f1626" opacity={0.6 * sq} />
            <T x={RX0 - 12} y={yTop + 8} size={22} color={MUTE} anchor="end" o={sq}>100%</T>
            <T x={RX0} y={RY0 + 32} size={22} color={MUTE} anchor="middle" o={sq}>50%</T>
            <T x={RX0 + RS} y={RY0 + 32} size={22} color={MUTE} anchor="middle" o={sq}>100%</T>
            <T x={RX0 + RS / 2} y={RY0 + 32} size={22} color={INK} anchor="middle" o={sq}>claimed →</T>
            <g transform={`translate(${RX0 - 62} ${ry(0.25)}) rotate(-90)`}>
              <T x={0} y={0} size={22} color={INK} anchor="middle" o={sq}>right ↑</T>
            </g>
            {/* ten columns */}
            {Array.from({ length: 11 }, (_, i) => {
              const u = stagger(g(S.cols), i, 11, 3);
              return <line key={i} x1={RX0 + i * COL_W} y1={RY0} x2={RX0 + i * COL_W} y2={lerp(RY0, yTop, u)} stroke={DIM} strokeWidth={1} opacity={0.5} />;
            })}
          </g>
        );
      })()}
      {/* the bars, from the near-certain bin down */}
      {g(S.bars) > 0.01 &&
        bins.map((b, i) => {
          const u = smooth(stagger(g(S.bars), 9 - i, 10, 2));
          if (u <= 0) return null;
          const x = RX0 + i * COL_W + 3;
          const w = COL_W - 6;
          const h = b.acc * RS * u;
          const gap = b.conf - b.acc;
          const isGreen = gap < 0.06;
          const sag = smooth(stagger(g(S.sag), 9 - i, 10, 3));
          const d0 = ry(0.5 + i * 0.05);
          const d1 = ry(0.55 + i * 0.05);
          const pulse = i === 9 ? g(S.top) * (0.5 + 0.5 * Math.sin(t * 5)) : 0;
          return (
            <g key={i}>
              {sag > 0.01 && gap > 0 && (
                <path d={`M${x - 3} ${d0} L${x + w + 3} ${d1} L${x + w + 3} ${RY0 - h} L${x - 3} ${RY0 - h} Z`} fill={RED} opacity={0.22 * sag * (1 - fixU)} />
              )}
              <rect x={x} y={RY0 - h} width={w} height={h} rx={3} fill={`url(#${ID}-bar-${isGreen ? 'green' : 'red'})`} />
              {pulse > 0.01 && <rect x={x - 4} y={RY0 - h - 4} width={w + 8} height={h + 8} rx={6} fill="none" stroke={AMBER} strokeWidth={3} opacity={pulse} />}
            </g>
          );
        })}
      {/* before: the top bar as it was */}
      {g(S.ghost) > 0.01 && (
        <rect x={RX0 + 9 * COL_W + 3} y={RY0 - RAW.bins[9].acc * RS} width={COL_W - 6} height={RAW.bins[9].acc * RS} rx={3} fill="none"
          stroke={RED} strokeWidth={3} strokeDasharray="6 4" opacity={g(S.ghost)} />
      )}
      {g(S.diag) > 0.01 && (
        <g>
          <line x1={rx(0.5)} y1={ry(0.5)} x2={lerp(rx(0.5), rx(1), g(S.diag))} y2={lerp(ry(0.5), ry(1), g(S.diag))} stroke={INK} strokeWidth={3} strokeDasharray="10 8" />
          <g transform={`translate(${rx(0.7)} ${ry(0.7) - 16}) rotate(-26.57)`}>
            <T x={0} y={0} size={28} color={INK} anchor="middle" weight={700} o={ramp(g(S.diag), 0.6, 1)}>honest</T>
          </g>
        </g>
      )}
      {/* the numbers */}
      {g(S.top) > 0.01 && (
        <g opacity={g(S.top)}>
          <T x={NUM_X} y={ry(1) + 8} size={30} color={AMBER} weight={700}>claims ~99%</T>
          <line x1={rx(1) + 4} y1={ry(RAW.bins[9].acc)} x2={NUM_X - 8} y2={ry(RAW.bins[9].acc)} stroke={RED} strokeWidth={2} opacity={g(S.right76)} />
          <T x={NUM_X} y={ry(RAW.bins[9].acc) + 10} size={30} color={RED} weight={700} o={g(S.right76)}>right 76%</T>
          <VBracket x={rx(1) + 10} y0={ry(1)} y1={ry(RAW.bins[9].acc)} dir={1} color={RED} o={g(S.right76)} />
        </g>
      )}
      {g(S.ece) > 0.01 && (
        <g opacity={g(S.ece)}>
          <T x={NUM_X} y={300} size={24} color={MUTE}>average gap</T>
          <T x={NUM_X} y={372} size={84} color={eceNow > 0.1 ? RED : GREEN} weight={800}>{`${Math.round(eceNow * 100)}`}</T>
          <T x={NUM_X + (Math.round(eceNow * 100) >= 10 ? 118 : 66)} y={372} size={32} color={eceNow > 0.1 ? RED : GREEN} weight={700}>points</T>
          <T x={NUM_X} y={404} size={22} color={MUTE}>calibration error</T>
          <T x={NUM_X} y={432} size={24} color={eceNow > 0.1 ? RED : GREEN} weight={600}>
            {g(S.count) > 0.01 ? `0.239 → ${eceNow.toFixed(3)}` : `${RAW.ece.toFixed(3)} · our example`}
          </T>
        </g>
      )}
      <T x={RX0 + RS / 2} y={ry(1) - 64} size={28} color={GREEN} anchor="middle" weight={700} o={g(S.sameModel)}>same model, same answers</T>
      {/* keeps every stage element live: one slow sweep across the curve while it is the subject */}
      {g(S.ours) > 0.01 && g(S.ours) < 0.999 && (
        <rect x={RX0 + RS * g(S.ours) - 30} y={ry(1)} width={30} height={RS} fill={INK} opacity={0.05} />
      )}
    </Camera>
  );
}

export const vizScene = () => scene;

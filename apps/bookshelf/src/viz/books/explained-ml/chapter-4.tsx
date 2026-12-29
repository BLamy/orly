// Machine Learning, chapter 4: 2,200 dots in the shape of two moons are drowned in noise, step by step, into a round fog;
// a network learns which way is less noisy; then the same fog walks back, condensing into new moons.
import { CanvasLayer, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { Arrow, DIM, FOG, FONT, INK, Label, MONO, ROSE, clamp, lerp, mix, smooth } from './cast';
import type { Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-ml-4';

// ───────────────────────── the data: two moons (example data standing in for photographs) ─────────────────────────
const N = 2200;
const JIT = 0.06;
function moons(seed: number) {
  const r = mulberry32(seed);
  const g = gaussian(r);
  const x = new Float64Array(N);
  const y = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const th = r() * Math.PI;
    if (i % 2 === 0) {
      x[i] = Math.cos(th) - 0.5 + g() * JIT;
      y[i] = Math.sin(th) - 0.25 + g() * JIT;
    } else {
      x[i] = 0.5 - Math.cos(th) + g() * JIT;
      y[i] = 0.25 - Math.sin(th) + g() * JIT;
    }
  }
  return { x, y };
}
const DATA = moons(7);
const FRESH = moons(1234); // the new moons a sampler ends on: fresh samples of the same shape
const EPS = (() => {
  const g = gaussian(mulberry32(99));
  const x = new Float64Array(N);
  const y = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    x[i] = g();
    y[i] = g();
  }
  return { x, y };
})();

// DDPM's linear noise schedule, β from 0.0001 to 0.02 over T = 1000 steps; ᾱ_t = ∏(1 − β).
const T = 1000;
const ABAR: number[] = (() => {
  const out = [1];
  let a = 1;
  for (let t = 1; t <= T; t++) {
    a *= 1 - (1e-4 + ((0.02 - 1e-4) * (t - 1)) / (T - 1));
    out.push(a);
  }
  return out;
})();
const abarAt = (t: number) => {
  const c = clamp(t, 0, T);
  const i = Math.min(T - 1, Math.floor(c));
  return lerp(ABAR[i], ABAR[i + 1], c - i);
};

// ───────────────────────── stage mapping ─────────────────────────
const CX = 640;
const CY = 318;
const SC = 210; // px per data unit at camera 1
/** the camera pulls back as the fog spreads, and comes in again as it condenses */
const camK = (t: number) => lerp(1, 0.6, smooth(1 - abarAt(t)));

// a few photographs sitting on the curve
const PHOTOS: Pt[] = [
  [Math.cos(0.35) - 0.5, Math.sin(0.35) - 0.25],
  [Math.cos(1.5) - 0.5, Math.sin(1.5) - 0.25],
  [Math.cos(2.6) - 0.5, Math.sin(2.6) - 0.25],
  [0.5 - Math.cos(0.9), 0.25 - Math.sin(0.9)],
  [0.5 - Math.cos(2.1), 0.25 - Math.sin(2.1)],
];
// random pictures, far off the curve
const OFF: Pt[] = (() => {
  const r = mulberry32(5);
  const out: Pt[] = [];
  while (out.length < 26) {
    const p: Pt = [r() * 4.2 - 2.1, r() * 2.1 - 1.05];
    // keep only points well away from both moons
    const d1 = Math.abs(Math.hypot(p[0] + 0.5, p[1] + 0.25) - 1);
    const d2 = Math.abs(Math.hypot(p[0] - 0.5, p[1] - 0.25) - 1);
    if (Math.min(d1, d2) > 0.28) out.push(p);
  }
  return out;
})();

// the score at one noise level: which way is less noisy, from the noised mixture of the data
const T_STAR = 300;
interface Flow {
  x: number;
  y: number;
  ux: number;
  uy: number;
  m: number;
}
const FLOW: Flow[] = (() => {
  const a = ABAR[T_STAR];
  const sa = Math.sqrt(a);
  const v = 1 - a;
  const out: Flow[] = [];
  const sub = 360;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 15; c++) {
      const px = -2.45 + c * 0.35 + (r % 2) * 0.17;
      const py = -1.3 + r * 0.33;
      let wsum = 0;
      let mx = 0;
      let my = 0;
      for (let k = 0; k < sub; k++) {
        const i = Math.floor((k * N) / sub);
        const qx = sa * DATA.x[i];
        const qy = sa * DATA.y[i];
        const w = Math.exp(-((px - qx) ** 2 + (py - qy) ** 2) / (2 * v));
        wsum += w;
        mx += w * qx;
        my += w * qy;
      }
      const sx = (mx / wsum - px) / v;
      const sy = (my / wsum - py) / v;
      const m = Math.hypot(sx, sy);
      if (m < 1e-6) continue;
      out.push({ x: px, y: py, ux: sx / m, uy: sy / m, m });
    }
  }
  return out;
})();

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  const space = tl.channel('space', 0);
  const huge = tl.channel('huge', 0);
  const curveTag = tl.channel('curveTag', 0);
  const kick = tl.channel('kick', 0);
  const dots = tl.channel('dots', 0);
  const photos = tl.channel('photos', 0);
  const off = tl.channel('off', 0);
  const step = tl.channel('step', 0);
  const strip = tl.channel('strip', 0);
  const eye = tl.channel('eye', 0);
  const field = tl.channel('field', 0);
  const fresh = tl.channel('fresh', 0);
  const runTag = tl.channel('runTag', 0);
  const ddim = tl.channel('ddim', 0);
  const ddimStep = tl.channel('ddimStep', T);
  const ddimTag = tl.channel('ddimTag', 0);
  const sampTag = tl.channel('sampTag', 0);
  const pan = tl.channel('pan', 0);
  const frames = tl.channel('frames', 0);

  tl.tween(drift, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · a thin curve in a huge space; moons for photographs; random pictures are off the curve
  tl.tween(space, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(dots, 1, { at: voice.on(0, 'thin curve') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(huge, 1, { at: voice.on(0, 'huge'), dur: 1.4, ease: ease.move });
  tl.tween(curveTag, 1, { at: voice.on(0, 'thin curve'), dur: 0.5, ease: ease.enter });
  tl.tween(curveTag, 0, { at: voice.on(0, 'stand in') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(photos, 1, { at: voice.on(0, 'stand in'), dur: 0.7, ease: ease.pop });
  tl.tween(off, 1, { at: voice.on(0, 'random'), dur: 0.6, ease: ease.enter });
  tl.tween(photos, 0, { at: voice.end(0) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(off, 0, { at: voice.end(0) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(space, 0, { at: voice.on(1, 'drown'), dur: 0.8, ease: ease.move });

  // 1 · a little noise, a little more, a thousand times: the moons melt into a fog
  tl.tween(strip, 1, { at: voice.on(1, 'Add') - 0.1, dur: 0.5, ease: ease.enter });
  [voice.on(1, 'little noise'), voice.on(1, 'then'), voice.on(1, 'more')].forEach((at) => {
    tl.tween(kick, 1, { at, dur: 0.12, ease: ease.enter });
    tl.tween(kick, 0, { at: at + 0.12, dur: 0.45, ease: ease.move });
  });
  const keys1: [number, number][] = [
    [voice.on(1, 'little noise') + 0.25, 1],
    [voice.on(1, 'then'), 1],
    [voice.on(1, 'then') + 0.25, 2],
    [voice.on(1, 'more'), 2],
    [voice.on(1, 'more') + 0.25, 3],
    [voice.on(1, 'thousand'), 3],
    [voice.on(1, 'thousand') + 1.4, 100],
    [voice.on(1, 'melt'), 330],
    [voice.on(1, 'moons'), 600],
    [voice.on(1, 'fog') + 0.2, T],
  ];
  let prev = voice.on(1, 'Add');
  keys1.forEach(([t, v]) => {
    tl.tween(step, v, { at: prev, dur: Math.max(0.05, t - prev), ease: ease.linear });
    prev = t;
  });

  // 2 · a network watches every stage, and learns which way is less noisy
  tl.tween(eye, 1, { at: voice.on(2, 'network'), dur: 0.6, ease: ease.enter });
  tl.tween(step, 0, { at: voice.on(2, 'every stage') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(step, T, { at: voice.on(2, 'every stage') + 1.0, dur: 1.1, ease: ease.move });
  tl.tween(step, T_STAR, { at: voice.on(2, 'this noise') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(field, 1, { at: voice.on(2, 'which direction'), dur: 1.0, ease: ease.enter });
  tl.tween(eye, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.move });

  // 3 · generation: the same walk backwards, from pure fog, one network run per step; DDIM is faster
  tl.tween(field, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(step, T, { at: voice.at(3), dur: 1.0, ease: ease.move });
  tl.set(fresh, 1, voice.at(3) + 1.05);
  const g0 = voice.on(3, 'run backwards');
  const keys3: [number, number][] = [
    [voice.on(4, 'condenses') - 0.2, 300],
    [voice.after(4, 'appear'), 0],
  ];
  prev = g0;
  keys3.forEach(([t, v]) => {
    tl.tween(step, v, { at: prev, dur: t - prev, ease: ease.linear });
    prev = t;
  });
  tl.tween(runTag, 1, { at: voice.on(3, 'one network run'), dur: 0.5, ease: ease.enter });
  tl.tween(ddim, 1, { at: voice.on(3, 'later method'), dur: 0.5, ease: ease.enter });
  tl.tween(ddimStep, 0, { at: voice.after(3, 'DDIM'), dur: 1.2, ease: ease.linear });
  tl.tween(ddimTag, 1, { at: voice.on(3, 'ten to fifty') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(runTag, 0, { at: voice.after(4, 'curve'), dur: 0.5, ease: ease.move });
  tl.tween(ddim, 0, { at: voice.after(4, 'curve'), dur: 0.5, ease: ease.move });
  tl.tween(ddimTag, 0, { at: voice.after(4, 'curve'), dur: 0.5, ease: ease.move });

  // 4 · new moons; sampling is denoising; a real model can also copy a training image
  tl.tween(strip, 0, { at: voice.on(4, 'Sampling') - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(sampTag, 1, { at: voice.on(4, 'Sampling'), dur: 0.5, ease: ease.enter });
  tl.tween(pan, 1, { at: voice.on(4, 'but') - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(frames, 1, { at: voice.on(4, 'real model'), dur: 0.9, ease: ease.move });

  return { tl, drift, space, huge, curveTag, kick, dots, photos, off, step, strip, eye, field, fresh, runTag, ddim, ddimStep, ddimTag, sampTag, pan, frames };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────
function place(s: SceneState) {
  const t = s.get(scene.step);
  const k = camK(t);
  const ox = CX - s.get(scene.pan) * 150;
  return { t, k, ox, P: (x: number, y: number): Pt => [ox + x * SC * k, CY - y * SC * k] };
}

function drawCloud(ctx: CanvasRenderingContext2D, s: SceneState) {
  const { t, k, P } = place(s);
  const a = abarAt(t);
  const sa = Math.sqrt(a);
  const sb = Math.sqrt(1 - a);
  const src = s.get(scene.fresh) > 0.5 ? FRESH : DATA;
  const reveal = s.get(scene.dots);
  const noisy = 1 - a;
  const live = s.get(scene.drift) * Math.PI * 2 * 24;
  const amp = 0.9 + 4 * s.get(scene.kick);
  ctx.fillStyle = mix('#d9ceff', FOG, Math.min(1, noisy * 1.4));
  const r = 2.3 * Math.sqrt(k) + 0.4;
  for (let i = 0; i < N; i++) {
    if (reveal < 1 && i / N > reveal) break;
    const [x, y] = P(sa * src.x[i] + sb * EPS.x[i], sa * src.y[i] + sb * EPS.y[i]);
    const ph = live + i * 0.37;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.arc(x + Math.sin(ph * (1 + s.get(scene.kick) * 3)) * amp, y + Math.cos(ph * 1.3) * amp, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // a soft glow under clean data
  if (a > 0.5) {
    ctx.globalAlpha = 0.05 * (a - 0.5) * 2 * reveal;
    for (let i = 0; i < N; i += 3) {
      const [x, y] = P(sa * src.x[i] + sb * EPS.x[i], sa * src.y[i] + sb * EPS.y[i]);
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** a tiny photograph: a frame with hills and a sun */
function Photo({ x, y, w, h, op, hue = '#7dd3fc', shift = 0 }: { x: number; y: number; w: number; h: number; op: number; hue?: string; shift?: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={clamp(op)}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={4} fill="#101826" stroke={INK} strokeWidth={2} />
      <rect x={x - w / 2 + 3} y={y - h / 2 + 3} width={w - 6} height={h - 6} rx={2} fill={mix(hue, '#0b1220', 0.55)} />
      <circle cx={x + w * 0.22 + shift} cy={y - h * 0.18} r={h * 0.13} fill="#fde68a" />
      <path d={`M${x - w / 2 + 3},${y + h / 2 - 3}L${x - w * 0.15},${y - h * 0.05}L${x + w * 0.05},${y + h * 0.18}L${x + w * 0.25 + shift},${y - h * 0.02}L${x + w / 2 - 3},${y + h / 2 - 3}Z`} fill="#34d399" opacity={0.85} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const get = s.get.bind(s);
  const { t, P } = place(s);
  const drift = get(scene.drift);
  const breathe = 0.5 + 0.5 * Math.sin(drift * Math.PI * 2 * 16);
  const space = get(scene.space);
  const huge = smooth(get(scene.huge));
  const strip = get(scene.strip);
  const field = get(scene.field);
  const shownStep = Math.round(t);

  // the step strip, at the top
  const S0 = 380;
  const S1 = 900;
  const SY = 78;
  const sx = (v: number) => lerp(S0, S1, v / T);
  const ddimOn = get(scene.ddim);

  return (
    <g>
      {/* the huge space the data lives in */}
      {space > 0 && (
        <g opacity={space}>
          {(() => {
            const w = lerp(720, 1080, huge);
            const h = lerp(420, 520, huge);
            return (
              <g>
                <rect x={CX - w / 2} y={CY - h / 2} width={w} height={h} rx={26} fill="#0c1220" stroke="#334155" strokeWidth={1.5} opacity={0.9} />
                {Array.from({ length: 13 }, (_, c) =>
                  Array.from({ length: 7 }, (_, r) => (
                    <circle key={`${c}-${r}`} cx={CX - w / 2 + ((c + 0.5) * w) / 13} cy={CY - h / 2 + ((r + 0.5) * h) / 7} r={1.6} fill="#475569" />
                  )),
                )}
              </g>
            );
          })()}
        </g>
      )}
      <Label x={CX} y={80} text="a thin curve in a huge space" size={30} op={get(scene.curveTag)} />

      {/* the dots */}
      <CanvasLayer state={s} draw={drawCloud} />

      {/* photographs on the curve; random pictures off it */}
      {get(scene.photos) > 0 &&
        PHOTOS.map((p, i) => {
          const [x, y] = P(p[0], p[1]);
          const u = clamp(get(scene.photos) * 2.2 - i * 0.25);
          return <Photo key={i} x={x} y={y - 4} w={50} h={38} op={u} hue={['#7dd3fc', '#f9a8d4', '#fde68a', '#86efac', '#c4b5fd'][i]} />;
        })}
      <Label x={CX} y={80} text="two moons = a stand-in for photographs" size={30} op={get(scene.photos)} />
      {get(scene.off) > 0 && (
        <g opacity={get(scene.off)}>
          {OFF.map((p, i) => {
            const [x, y] = P(p[0], p[1]);
            const tw = 0.6 + 0.4 * Math.sin(drift * 90 + i * 1.7);
            return <circle key={i} cx={x} cy={y} r={5} fill="#94a3b8" opacity={tw} />;
          })}
          <Label x={CX} y={122} text="off the curve: most pictures aren't natural" size={28} color={INK} />
        </g>
      )}

      {/* the step strip */}
      {strip > 0 && (
        <g opacity={strip}>
          <line x1={S0} y1={SY} x2={S1} y2={SY} stroke="#475569" strokeWidth={6} strokeLinecap="round" />
          <line x1={S0} y1={SY} x2={sx(t)} y2={SY} stroke={mix('#d9ceff', FOG, 0.5)} strokeWidth={6} strokeLinecap="round" />
          <circle cx={sx(t)} cy={SY} r={9 + 2 * breathe} fill={INK} />
          <Label x={S0 - 18} y={SY + 8} text="clean" size={22} color={DIM} anchor="end" />
          <Label x={S1 + 18} y={SY + 8} text="noise" size={22} color={DIM} anchor="start" />
          <Label x={clamp(sx(t), S0 + 70, S1 - 70)} y={SY + 44} text={`step ${shownStep} of 1000`} size={24} font={MONO} />
        </g>
      )}
      {/* DDIM: the same trip, much faster */}
      {ddimOn > 0 && (
        <g opacity={ddimOn}>
          <line x1={S0} y1={SY + 82} x2={S1} y2={SY + 82} stroke="#475569" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
          <circle cx={sx(get(scene.ddimStep))} cy={SY + 82} r={8} fill="#5eead4" />
          <Label x={S0 - 18} y={SY + 90} text="DDIM" size={24} color="#5eead4" anchor="end" />
          <Label x={S1 + 18} y={SY + 90} text="10× to 50× faster" size={24} color="#5eead4" anchor="start" op={get(scene.ddimTag)} />
        </g>
      )}
      {get(scene.runTag) > 0 && (
        <text x={1110} y={330} textAnchor="middle" fontSize={28} fontWeight={600} fontFamily={FONT} fill={INK} opacity={get(scene.runTag)}>
          <tspan x={1110}>1 step =</tspan>
          <tspan x={1110} dy={36}>1 network run</tspan>
        </text>
      )}

      {/* the network watching */}
      {get(scene.eye) > 0 && (
        <g opacity={get(scene.eye)}>
          <ellipse cx={1110} cy={232} rx={70} ry={40} fill="none" stroke={INK} strokeWidth={3} />
          <circle cx={1110 + 14 * Math.sin(drift * 40)} cy={232} r={18} fill={INK} opacity={0.9} />
          <circle cx={1110 + 14 * Math.sin(drift * 40)} cy={232} r={8} fill="#0b1220" />
          <Label x={1110} y={306} text="network" size={28} />
        </g>
      )}

      {/* which way is less noisy */}
      {field > 0 &&
        FLOW.map((f, i) => {
          const [x, y] = P(f.x, f.y);
          const len = 12 + 26 * Math.min(1, f.m / 3);
          const u = clamp(field * 1.6 - (i / FLOW.length) * 0.6);
          return <Arrow key={i} x1={x} y1={y} x2={x + f.ux * len} y2={y - f.uy * len} color="#e2e8f0" width={2.2} head={8} grow={u} op={0.85 * Math.min(1, u * 2)} />;
        })}
      {field > 0 && (
        <text x={1110} y={372} textAnchor="middle" fontSize={30} fontWeight={600} fontFamily={FONT} fill={INK} opacity={field}>
          <tspan x={1110}>which way is</tspan>
          <tspan x={1110} dy={38}>less noisy?</tspan>
        </text>
      )}

      {/* sampling is denoising; a real model can copy */}
      <Label x={CX - 150} y={96} text="sampling = denoising" size={32} op={get(scene.sampTag)} />
      {get(scene.frames) > 0 &&
        (() => {
          const f = smooth(get(scene.frames));
          const x0 = lerp(1320, 1046, f);
          return (
            <g opacity={clamp(f * 1.5)}>
              <Photo x={x0} y={250} w={130} h={100} op={1} hue="#7dd3fc" />
              <Photo x={x0 + 150} y={250} w={130} h={100} op={1} hue="#7dd3fc" shift={2} />
              <Label x={x0} y={330} text="training" size={22} color={DIM} />
              <Label x={x0 + 150} y={330} text="generated" size={22} color={DIM} />
              <text x={x0 + 75} y={388} textAnchor="middle" fontSize={24} fontWeight={600} fontFamily={FONT} fill={ROSE}>
                <tspan x={x0 + 75}>over 100 near-identical</tspan>
                <tspan x={x0 + 75} dy={30}>copies extracted</tspan>
              </text>
              <Label x={x0 + 75} y={170} text="a sketch, not the real images" size={20} color={DIM} weight={500} />
            </g>
          );
        })()}
      <Label x={1236} y={566} text="example data" size={22} color={DIM} anchor="end" weight={500} op={clamp(get(scene.dots) * 2) * (1 - get(scene.frames))} />
    </g>
  );
}
export const vizScene = () => scene;

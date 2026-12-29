// Evaluation, chapter 1: a 12-knob curve threads 12 dots, aces six leaked ones, misses fresh ones by 3.74.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER, AMBER_HI, BLUE, Bead, C11, C3, DIM, GREEN, INK, LEAK_IDX, MSE_FRESH_11, MSE_FRESH_3, MSE_TRAIN_3, MUTE,
  RED, T, VBracket, XF, XT, YF, YT, clamp, evalp, lerp, ramp, smooth, stagger, truePattern,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-evaluation-1';

// ───────────── the plot ─────────────
const X0 = -2.15;
const X1 = 2.15;
const PX0 = 80;
const PX1 = 820;
const MID = 318;
const UNIT = 148;
const CLIP_TOP = 96;
const CLIP_BOT = 560;
const px = (x: number) => PX0 + ((x - X0) / (X1 - X0)) * (PX1 - PX0);
const py = (y: number) => MID - y * UNIT;

const N = 420;
const XS = Array.from({ length: N }, (_, i) => X0 + ((X1 - X0) * i) / (N - 1));
const clampY = (v: number) => clamp(v, -3.2, 3.2); // keep huge spikes as long straight exits, clipped by the plot
const MEM = XS.map((x) => py(clampY(evalp(C11, x))));
const HON = XS.map((x) => py(evalp(C3, x)));
const PAT = XS.map((x) => py(truePattern(x)));

function partial(ys: number[], u: number): string {
  const n = Math.max(2, Math.ceil(clamp(u) * N));
  let d = '';
  for (let i = 0; i < n; i++) d += `${i ? 'L' : 'M'}${px(XS[i]).toFixed(1)} ${ys[i].toFixed(1)}`;
  return d;
}
const PAT_D = partial(PAT, 1);
// the red area between the memorizer and the pattern: the memorized noise
const NOISE_D = (() => {
  let d = '';
  for (let i = 0; i < N; i++) d += `${i ? 'L' : 'M'}${px(XS[i]).toFixed(1)} ${MEM[i].toFixed(1)}`;
  for (let i = N - 1; i >= 0; i--) d += `L${px(XS[i]).toFixed(1)} ${PAT[i].toFixed(1)}`;
  return `${d}Z`;
})();

// the dials: one knob per coefficient, turned to a setting that grows with the coefficient's size
const DIAL_Y = 66;
const DIAL_ANG = C11.map((c, i) => Math.sign(c || 1) * Math.min(160, 30 + 26 * Math.log10(1 + Math.abs(c))) * (i % 2 ? 1 : -1));

// ───────────── the scoreboard (screen right) ─────────────
const CM = 868; // memorizer column
const CH = 1062; // honest column
const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const sup = (n: number) => `⁻${String(n).split('').map((c) => SUP[c]).join('')}`;

// ───────────── the closing bars ─────────────
const BASE = 462;
const BAR_UNIT = 282 / MSE_FRESH_11;
const BAR_W = 170;

const TRAY = { x: 862, y: 150, w: 360, h: 92 };
const slotX = (j: number) => TRAY.x + 40 + j * 56;
const SLOT_Y = TRAY.y + TRAY.h / 2;

const backOut = (u: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const v = clamp(u) - 1;
  return 1 + c3 * v * v * v + c1 * v * v;
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 646, y: 356, k: 1.025 }, { at: 0, dur: D, ease: ease.linear });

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

  // 0 — the pattern draws itself; twelve examples drop onto it
  const pat = prog('pat', 0.05, 5.5, ease.draw);
  const patLabel = vis('patLabel', 0.6, voice.end(2) + 0.3, 0.7, 0.6);
  const plotO = tl.channel('plotO', 1);
  const drop = prog('drop', voice.on(0, 'twelve') - 0.05, 1.9);
  const dotsLabel = vis('dotsLabel', voice.on(0, 'twelve'), undefined, 0.5);

  // 1 — twelve knobs, the curve threads every point, train error 10^-18
  const tEnd1 = voice.end(1) + 0.5;
  const dials = vis('dials', voice.on(1, 'twelve knobs') - 0.05, tEnd1, 0.7, 0.6);
  const threads = vis('threads', voice.on(1, 'those twelve points') - 0.05, voice.on(1, 'threads') + 0.2, 0.6, 0.6);
  const turn = prog('turn', voice.on(1, 'fit'), voice.on(1, 'threads') - voice.on(1, 'fit'), ease.move);
  const polyTag = vis('polyTag', voice.on(1, 'polynomial') - 0.05, tEnd1, 0.5, 0.6);
  const mem = prog('mem', voice.on(1, 'threads') - 0.1, voice.after(1, 'exactly') - voice.on(1, 'threads') + 0.2, ease.draw);
  const errO = vis('errO', voice.on(1, 'training error') - 0.05, voice.end(2) + 0.3, 0.4, 0.5);
  const expo = tl.channel('expo', 1);
  tl.tween(expo, 18, { at: voice.on(1, 'ten'), dur: voice.on(1, 'eighteen') - voice.on(1, 'ten') + 0.05, ease: ease.move });

  // 2 — look between the points: the wiggles are the noise, memorized
  const zoom = tl.channel<CameraState>('zoom', { x: 690, y: 330, k: 1 }, cameraInterp);
  tl.tween(zoom, { x: 690, y: 330, k: 1.32 }, { at: voice.on(2, 'Look') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(zoom, { x: 690, y: 330, k: 1 }, { at: voice.end(2) + 0.25, dur: 1.2, ease: ease.move });
  const noise = vis('noise', voice.on(2, 'wiggles') - 0.05, voice.end(2) + 0.3, 0.7, 0.8);
  const notPat = vis('notPat', voice.on(2, 'not the pattern') - 0.05, voice.on(2, 'by heart') - 0.5, 0.5, 0.4);
  const noiseTag = vis('noiseTag', voice.on(2, 'noise') - 0.05, voice.end(2) + 0.3, 0.5, 0.6);
  const heart = vis('heart', voice.on(2, 'by heart') - 0.1, voice.end(2) + 0.3, 0.55, 0.6, ease.pop);

  // 3 — six questions leak into a benchmark
  const tray = vis('tray', voice.on(3, 'benchmark') - 0.1, voice.at(5) + 0.1, 0.6, 0.6);
  const rings = prog('rings', voice.on(3, 'six') - 0.05, 1.0);
  const fly = prog('fly', voice.on(3, 'leaked') - 0.1, 1.3, ease.move);
  const leakTag = vis('leakTag', voice.on(3, 'leaked'), voice.at(5) + 0.1, 0.5, 0.5);
  const online = vis('online', voice.on(3, 'the internet#2') - 0.1, voice.end(3) + 0.6, 0.9, 0.6, ease.draw);

  // 4 — perfect on the leaked benchmark; 'skilled' is struck out
  const memHead = vis('memHead', voice.on(4, 'memorizer') - 0.05, voice.on(7, 'gap') + 0.2, 0.5, 0.5);
  const check = prog('check', voice.on(4, 'leaked') - 0.05, 1.6);
  const leakNum = vis('leakNum', voice.on(4, 'perfect') - 0.05, undefined, 0.45, 0.5, ease.pop);
  const perfect = vis('perfect', voice.on(4, 'perfect'), voice.at(5) + 0.1, 0.5, 0.5);
  const skilled = vis('skilled', voice.on(4, 'number') - 0.05, voice.at(5) + 0.1, 0.5, 0.5);
  const strike = prog('strike', voice.on(4, 'conclusion') - 0.05, 0.6, ease.move);
  const gridUp = prog('gridUp', voice.at(5) + 0.2, 1.0, ease.move);

  // 5 — fresh questions: the mask falls off, error 3.74, 120× the honest model's 0.031
  const fresh = prog('fresh', voice.on(5, 'never') - 0.05, 2.2);
  const freshLabel = vis('freshLabel', voice.on(5, 'never'), undefined, 0.5);
  const miss = prog('miss', voice.on(5, 'mask') - 0.1, 1.1, ease.draw);
  const freshNum = prog('freshNum', voice.on(5, 'Measured') - 0.05, voice.on(5, 'three') - voice.on(5, 'Measured') + 0.2, ease.enter);
  const honHead = vis('honHead', voice.on(5, 'hundred') - 0.1, voice.at(8) + 0.4, 0.5, 0.6);
  const ratio = vis('ratio', voice.on(5, 'hundred') - 0.05, voice.on(6, 'Train') - 0.4, 0.5, 0.4);

  // 6 — four knobs: 0.025 on training, 0.031 fresh, both 0.03
  const hon = prog('hon', voice.on(6, 'four') - 0.1, 1.8, ease.draw);
  const knobs4 = vis('knobs4', voice.on(6, 'four'), voice.on(7, 'gap') - 0.2, 0.5, 0.5);
  const cant = vis('cant', voice.on(6, 'cannot') - 0.05, voice.on(7, 'gap') - 0.2, 0.5, 0.5);
  const trainNum = vis('trainNum', voice.on(6, 'Train') - 0.05, undefined, 0.5, 0.5, ease.pop);
  const freshPulse = prog('freshPulse', voice.on(6, 'Fresh') - 0.05, 1.2);
  const same = vis('same', voice.on(6, 'same number') - 0.05, voice.end(7) + 0.3, 0.5, 0.5);

  // 7 — skill travels, memorization does not; the gap becomes a pair of bars; a warning sign, not proof
  const skill = vis('skill', voice.on(7, 'Skill') - 0.05, voice.on(7, 'Memorization') - 0.1, 0.5, 0.4);
  const memo = vis('memo', voice.on(7, 'Memorization') - 0.05, voice.on(7, 'gap') - 0.1, 0.5, 0.4);
  const tGap = voice.on(7, 'gap');
  tl.tween(plotO, 0, { at: tGap - 0.15, dur: 0.6, ease: ease.move });
  const bars = prog('bars', tGap - 0.05, 1.1, ease.move);
  const bracket = vis('bracket', voice.on(7, 'between') - 0.05, voice.end(7) + 0.5, 0.7, 0.5, ease.draw);
  const warn = vis('warn', voice.on(7, 'warning') - 0.05, voice.end(7) + 0.5, 0.5, 0.5);
  const honO = tl.channel('honO', 1);
  tl.tween(honO, 0, { at: voice.end(7) + 0.3, dur: 0.6, ease: ease.move });

  // 8 — the pair of bars alone: where did the questions come from? memory, not mind
  const center = prog('center', voice.end(7) + 0.6, 1.2, ease.move);
  const ask = vis('ask', voice.on(8, 'where') - 0.1, undefined, 0.6);
  const memory = vis('memory', voice.on(8, 'memory') - 0.05, undefined, 0.5, 0.5, ease.pop);
  const mind = vis('mind', voice.on(8, 'mind') - 0.05, undefined, 0.5, 0.5, ease.pop);

  return {
    tl, cam, life, pat, patLabel, plotO, drop, dotsLabel, dials, threads, turn, polyTag, mem, errO, expo, zoom, noise,
    notPat, noiseTag, heart, tray, rings, fly, leakTag, online, memHead, check, leakNum, perfect, skilled, strike, gridUp,
    fresh, freshLabel, miss, freshNum, honHead, ratio, hon, knobs4, cant, trainNum, freshPulse, same, skill, memo, bars,
    bracket, warn, honO, center, ask, memory, mind,
  };
}
const scene = buildScene();

function Notebook({ x, y, o }: { x: number; y: number; o: number }) {
  if (o < 0.01) return null;
  const k = lerp(0.6, 1, o);
  return (
    <g transform={`translate(${x} ${y}) scale(${k}) rotate(-6)`} opacity={clamp(o * 1.4)}>
      <rect x={-34} y={-42} width={68} height={84} rx={6} fill="#3b0d17" stroke={RED} strokeWidth={3} />
      <rect x={-34} y={-42} width={12} height={84} rx={4} fill={RED} opacity={0.7} />
      {[-18, -4, 10, 24].map((yy) => (
        <line key={yy} x1={-14} y1={yy} x2={24} y2={yy} stroke={RED} strokeWidth={2} opacity={0.55} />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const S = scene;
  const life = g(S.life);
  const t = life * voice.duration;
  const plotO = g(S.plotO);
  const z = g(S.zoom);
  const pat = g(S.pat);
  const drop = g(S.drop);
  const mem = g(S.mem);
  const hon = g(S.hon);
  const rings = g(S.rings);
  const fly = g(S.fly);
  const fresh = g(S.fresh);
  const miss = g(S.miss);
  const check = g(S.check);
  const skill = g(S.skill);
  const memo = g(S.memo);
  const turn = g(S.turn);
  const dials = g(S.dials);
  const threads = g(S.threads);
  const noise = g(S.noise);
  const gridUp = g(S.gridUp);
  const bars = g(S.bars);
  const center = g(S.center);
  const honO = g(S.honO);
  const memHead = g(S.memHead);

  const flow = -t * 26; // the pattern's dashes drift along it the whole time
  const zt = `translate(${z.x} ${z.y}) scale(${z.k}) translate(${-z.x} ${-z.y})`;
  // the scoreboard rides 180 lower until the benchmark tray leaves
  const dy = lerp(205, 0, smooth(gridUp));

  // closing bars
  const leakX = lerp(330, 500, smooth(center));
  const freshX = lerp(640, 780, smooth(center));
  const barH = MSE_FRESH_11 * BAR_UNIT * smooth(bars);
  const flyU = smooth(bars);

  return (
    <Camera {...g(S.cam)}>
      <defs>
        <clipPath id={`${ID}-plot`}>
          <rect x={PX0 - 20} y={40} width={PX1 - PX0 + 44} height={CLIP_BOT - 40} />
        </clipPath>
        <clipPath id={`${ID}-band`}>
          <rect x={PX0 - 20} y={CLIP_TOP} width={PX1 - PX0 + 44} height={CLIP_BOT - CLIP_TOP} />
        </clipPath>
        <linearGradient id={`${ID}-bar`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9f1239" />
          <stop offset="0.45" stopColor={RED} />
          <stop offset="1" stopColor="#881337" />
        </linearGradient>
        <linearGradient id={`${ID}-sheen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#fff" stopOpacity={0.35} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* ───────── the plot ───────── */}
      {plotO > 0.01 && (
        <g opacity={plotO} clipPath={`url(#${ID}-plot)`}>
          <g transform={zt}>
            {/* texture: a soft grid of dots */}
            <g opacity={0.5 * ramp(t, 0, 0.6)}>
              {Array.from({ length: 19 }, (_, i) =>
                Array.from({ length: 10 }, (_, j) => (
                  <circle key={`${i}-${j}`} cx={PX0 + 10 + i * 40} cy={CLIP_TOP + 22 + j * 46} r={1.4} fill={DIM} opacity={0.55} />
                )),
              )}
            </g>
            <line x1={PX0} y1={MID} x2={PX0 + (PX1 - PX0) * ramp(t, 0, 0.9)} y2={MID} stroke={DIM} strokeWidth={1.5} opacity={0.6} />

            {/* the pattern: a wide soft band with drifting dashes */}
            <g clipPath={`url(#${ID}-band)`}>
              <path d={partial(PAT, pat)} fill="none" stroke={MUTE} strokeWidth={22} strokeLinecap="round" opacity={0.09 + 0.1 * g(S.notPat)} />
              <path d={partial(PAT, pat)} fill="none" stroke={MUTE} strokeWidth={2.5} strokeDasharray="10 12" strokeDashoffset={flow} opacity={0.75} />

              {/* the memorized noise */}
              {noise > 0.01 && (
                <path d={NOISE_D} fill={RED} opacity={noise * (0.2 + 0.08 * Math.sin(t * 4))} />
              )}

              {/* the honest model */}
              {hon > 0.005 && (
                <g>
                  <path d={partial(HON, hon)} fill="none" stroke={GREEN} strokeWidth={12} opacity={0.14 + 0.16 * skill} strokeLinecap="round" />
                  <path d={partial(HON, hon)} fill="none" stroke={GREEN} strokeWidth={4.5} strokeLinecap="round" />
                </g>
              )}

              {/* the memorizer */}
              {mem > 0.005 && (
                <g>
                  <path d={partial(MEM, mem)} fill="none" stroke={RED} strokeWidth={10} opacity={0.16 + 0.2 * memo} strokeLinejoin="round" />
                  <path d={partial(MEM, mem)} fill="none" stroke={RED} strokeWidth={3.5} strokeLinejoin="round" />
                </g>
              )}

              {/* misses on the fresh questions */}
              {miss > 0.01 &&
                XF.map((x, i) => {
                  const y0 = py(YF[i]);
                  const y1 = py(clampY(evalp(C11, x)));
                  const u = stagger(miss, i, XF.length, 6);
                  return (
                    <line key={i} x1={px(x)} y1={y0} x2={px(x)} y2={lerp(y0, y1, u)} stroke={RED} strokeWidth={3.2}
                      strokeDasharray="6 4" opacity={0.85 * (1 - 0.4 * skill) + 0.15 * memo} />
                  );
                })}
            </g>

            {/* the pattern's name */}
            <T x={px(0.92)} y={132} size={26} color={MUTE} anchor="middle" o={g(S.patLabel) * (1 - g(S.noise))}>a pattern we invented</T>
            <T x={px(0.92)} y={132} size={28} color={MUTE} anchor="middle" weight={600} o={g(S.notPat) * g(S.noise)}>the pattern</T>

            {/* the dials: twelve knobs, one per example */}
            {dials > 0.01 &&
              XT.map((x, i) => {
                const u = stagger(dials, i, 12, 4);
                const a = DIAL_ANG[i] * smooth(turn) + Math.sin(t * 3 + i) * 6 * turn * (1 - turn) * 4;
                return (
                  <g key={i} opacity={u * dials}>
                    <line x1={px(x)} y1={DIAL_Y + 20} x2={px(x)} y2={py(YT[i]) - 10} stroke={RED} strokeWidth={1.5} strokeDasharray="3 5" opacity={0.6 * threads} />
                    <g transform={`translate(${px(x)} ${DIAL_Y}) rotate(${a})`}>
                      <circle r={17} fill="#2a0c13" stroke={RED} strokeWidth={2.5} />
                      <line x1={0} y1={0} x2={0} y2={-13} stroke={AMBER_HI} strokeWidth={3} strokeLinecap="round" />
                      <circle r={3} fill={RED} />
                    </g>
                  </g>
                );
              })}

            {/* fresh questions */}
            {fresh > 0.01 &&
              XF.map((x, i) => {
                const u = stagger(fresh, i, XF.length, 6);
                if (u <= 0) return null;
                const y = py(YF[i]);
                return <Bead key={i} x={px(x)} y={lerp(y - 150, y, backOut(u))} r={6.5} color={BLUE} o={clamp(u * 2) * (0.85 + 0.15 * skill)} />;
              })}

            {/* training examples, rings on the leaked ones */}
            {XT.map((x, i) => {
              const u = stagger(drop, i, 12, 2.5);
              if (u <= 0) return null;
              const y = py(YT[i]);
              const li = LEAK_IDX.indexOf(i);
              const ring = li >= 0 ? stagger(rings, li, 6, 2) : 0;
              const hit = mem > 0 ? clamp(1 - Math.abs(mem * (N - 1) - XS.findIndex((v) => v >= x)) / 22) : 0;
              const ck = li >= 0 ? stagger(check, li, 6, 2) : 0;
              const ckPulse = ck > 0 && ck < 1 ? Math.sin(ck * Math.PI) : 0;
              return (
                <g key={i}>
                  {hit > 0.01 && <circle cx={px(x)} cy={y} r={10 + 16 * (1 - hit)} fill="none" stroke={RED} strokeWidth={2.5} opacity={hit} />}
                  {ckPulse > 0.01 && <circle cx={px(x)} cy={y} r={14 + 20 * ck} fill="none" stroke={AMBER_HI} strokeWidth={3} opacity={ckPulse} />}
                  <Bead x={px(x)} y={lerp(y - 160, y, backOut(u))} r={8} color={AMBER} o={clamp(u * 2)} ring={ring} ringColor={AMBER_HI} />
                </g>
              );
            })}

            {/* noise, memorized */}
            {g(S.noiseTag) > 0.01 && (
              <g opacity={g(S.noiseTag)}>
                <line x1={672} y1={458} x2={704} y2={416} stroke={RED} strokeWidth={2.5} />
                <T x={680} y={482} size={30} color={RED} anchor="end" weight={700}>noise, memorized</T>
              </g>
            )}
            <Notebook x={px(0.3)} y={py(evalp(C11, 0.3)) - 6} o={g(S.heart)} />
            <T x={px(0.3)} y={py(evalp(C11, 0.3)) - 62} size={32} color={RED} weight={700} anchor="middle" o={g(S.heart)}>by heart</T>

          </g>
          {/* plot labels, top left */}
          <T x={96} y={148} size={28} color={AMBER} weight={600} o={g(S.dotsLabel)}>12 training examples</T>
          {g(S.leakTag) > 0.01 && (
            <g opacity={g(S.leakTag)}>
              <circle cx={108} cy={176} r={9} fill="none" stroke={AMBER_HI} strokeWidth={3} />
              <T x={128} y={184} size={24} color={AMBER_HI}>leaked = copied from training</T>
            </g>
          )}
          <T x={96} y={186} size={26} color={BLUE} weight={600} o={g(S.freshLabel) * (1 - g(S.leakTag))}>24 fresh questions (our example)</T>
          {g(S.knobs4) > 0.01 && (
            <g opacity={g(S.knobs4)}>
              <T x={px(-0.15)} y={478} size={30} color={GREEN} weight={700}>4 knobs</T>
              <T x={px(-0.15) + 136} y={478} size={28} color={GREEN} o={g(S.cant)}>can't memorize</T>
            </g>
          )}
        </g>
      )}

      {/* ───────── the scoreboard ───────── */}
      {/* 12 knobs and their train error */}
      <T x={CM} y={DIAL_Y + 10} size={32} color={RED} weight={700} o={dials}>12 knobs</T>
      {g(S.polyTag) > 0.01 && (
        <g opacity={g(S.polyTag)}>
          <T x={CM} y={DIAL_Y + 50} size={22} color={MUTE}>polynomial = a curve built</T>
          <T x={CM} y={DIAL_Y + 78} size={22} color={MUTE}>from powers of x</T>
        </g>
      )}
      {g(S.errO) > 0.01 && (
        <g opacity={g(S.errO)}>
          <T x={CM} y={262} size={28} color={MUTE}>train error</T>
          <T x={CM} y={350} size={84} color={RED} weight={700}>{`≈ 10${sup(Math.round(g(S.expo)))}`}</T>
        </g>
      )}

      {/* the benchmark tray */}
      {g(S.tray) > 0.01 && (
        <g opacity={g(S.tray)} transform={`translate(0 ${-30 * smooth(gridUp)})`}>
          <T x={TRAY.x} y={TRAY.y - 16} size={30} color={AMBER} weight={700}>the benchmark</T>
          <rect x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.h} rx={16} fill="#1f1704" stroke={AMBER} strokeWidth={2.5} />
          {Array.from({ length: 6 }, (_, j) => (
            <circle key={j} cx={slotX(j)} cy={SLOT_Y} r={15} fill="none" stroke={AMBER} strokeWidth={1.5} strokeDasharray="3 4" opacity={0.6} />
          ))}
          <T x={TRAY.x} y={TRAY.y + TRAY.h + 30} size={22} color={MUTE}>test questions + a score</T>
          <T x={TRAY.x} y={TRAY.y + TRAY.h + 58} size={22} color={AMBER_HI} o={ramp(fly, 0.6, 1)}>6 of 12 leaked (an example)</T>
        </g>
      )}
      {/* copies of the leaked dots flying into the tray */}
      {fly > 0.01 &&
        LEAK_IDX.map((i, j) => {
          const u = smooth(stagger(fly, j, 6, 3));
          if (u <= 0) return null;
          const x0 = px(XT[i]);
          const y0 = py(YT[i]);
          const x1 = slotX(j);
          const y1 = SLOT_Y - 30 * smooth(gridUp);
          const xx = lerp(x0, x1, u);
          const yy = lerp(y0, y1, u) - Math.sin(u * Math.PI) * 120;
          return <Bead key={j} x={xx} y={yy} r={8} color={AMBER} o={g(S.tray)} ring={1} ringColor={AMBER_HI} />;
        })}
      {/* the test was online */}
      {g(S.online) > 0.01 && (
        <g opacity={clamp(g(S.online) * 2)}>
          <path d={`M${TRAY.x + 10} ${TRAY.y - 48} Q 760 ${20} ${px(XT[8]) + 6} ${py(YT[8]) - 22}`} fill="none" stroke={AMBER_HI} strokeWidth={2.5}
            strokeDasharray="7 7" pathLength={1} strokeDashoffset={0} opacity={0.85} />
          <T x={560} y={70} size={24} color={AMBER_HI} anchor="middle">online test → in the training data</T>
        </g>
      )}

      {/* scores: memorizer column */}
      <T x={CM} y={140 + dy} size={30} color={RED} weight={700} o={memHead}>memorizer</T>
      {g(S.leakNum) > 0.01 && 1 - flyU > 0.01 && (
        <g opacity={g(S.leakNum) * (1 - flyU)}>
          <T x={CM} y={186 + dy} size={24} color={MUTE}>leaked</T>
          <T x={CM} y={250 + dy} size={58} color={RED} weight={700}>0.000</T>
        </g>
      )}
      <T x={CH} y={248 + dy} size={30} color={RED} italic o={g(S.perfect)}>“perfect”</T>
      {g(S.skilled) > 0.01 && (
        <g opacity={g(S.skilled)}>
          <T x={CH} y={296 + dy} size={30} color={INK}>skilled</T>
          <line x1={CH - 6} y1={286 + dy} x2={CH - 6 + 120 * g(S.strike)} y2={286 + dy} stroke={RED} strokeWidth={5} strokeLinecap="round" />
        </g>
      )}
      {g(S.freshNum) > 0.01 && 1 - flyU > 0.01 && (
        <g opacity={clamp(g(S.freshNum) * 3) * (1 - flyU)}>
          <T x={CM} y={300} size={24} color={BLUE}>fresh</T>
          <T x={CM} y={366} size={58} color={RED} weight={700}>{(MSE_FRESH_11 * smooth(g(S.freshNum))).toFixed(2)}</T>
        </g>
      )}

      {/* scores: honest column */}
      {honO > 0.01 && (
        <g opacity={honO}>
          <T x={CH} y={140} size={30} color={GREEN} weight={700} o={g(S.honHead)}>honest</T>
          {g(S.trainNum) > 0.01 && (
            <g opacity={g(S.trainNum)}>
              <T x={CH} y={186} size={24} color={MUTE}>train</T>
              <T x={CH} y={250} size={58} color={GREEN} weight={700}>{MSE_TRAIN_3.toFixed(3)}</T>
            </g>
          )}
          {g(S.honHead) > 0.01 && (
            <g opacity={g(S.honHead)}>
              <T x={CH} y={300} size={24} color={BLUE}>fresh</T>
              <circle cx={CH + 80} cy={346} r={56 + 20 * g(S.freshPulse)} fill={GREEN} opacity={0.14 * Math.sin(Math.PI * g(S.freshPulse))} />
              <T x={CH} y={366} size={58} color={GREEN} weight={700}>{MSE_FRESH_3.toFixed(3)}</T>
            </g>
          )}
          <T x={1045} y={420} size={26} color={INK} anchor="middle" o={g(S.ratio)}>3.74 ÷ 0.031 ≈ 120</T>
          <T x={1236} y={462} size={24} color={GREEN} anchor="end" o={g(S.same)}>both ≈ 0.03 (rounded)</T>
        </g>
      )}

      {/* ───────── the pair of bars ───────── */}
      {bars > 0.01 && (
        <g>
          <line x1={leakX - BAR_W / 2 - 40} y1={BASE} x2={freshX + BAR_W / 2 + 40} y2={BASE} stroke={DIM} strokeWidth={2} opacity={flyU} />
          {/* leaked: flat at 0.000 */}
          <rect x={leakX - BAR_W / 2} y={BASE - 4} width={BAR_W} height={8} rx={3} fill={RED} opacity={flyU} />
          <rect x={leakX - BAR_W / 2} y={BASE - 14} width={BAR_W} height={28} rx={8} fill={RED} opacity={0.15 * flyU} />
          {/* fresh: 3.74 tall */}
          <rect x={freshX - BAR_W / 2} y={BASE - barH} width={BAR_W} height={barH} rx={6} fill={`url(#${ID}-bar)`} />
          {barH > 20 && (
            <rect x={freshX - BAR_W / 2} y={BASE - barH + ((t * 40) % Math.max(1, barH))} width={BAR_W} height={30} fill={`url(#${ID}-sheen)`} opacity={0.35} />
          )}
          {/* the numbers fly from the scoreboard onto the bars */}
          <T x={lerp(CM, leakX, flyU)} y={lerp(250, BASE - 26, flyU)} size={lerp(58, 52, flyU)} color={RED} weight={700} anchor={flyU > 0.5 ? 'middle' : 'start'}>0.000</T>
          <T x={lerp(CM, freshX, flyU)} y={lerp(366, BASE - barH - 22, flyU)} size={lerp(58, 64, flyU)} color={RED} weight={700} anchor={flyU > 0.5 ? 'middle' : 'start'}>
            {MSE_FRESH_11.toFixed(2)}
          </T>
          <T x={leakX} y={BASE + 40} size={30} color={AMBER} anchor="middle" weight={600} o={flyU}>leaked</T>
          <T x={freshX} y={BASE + 40} size={30} color={BLUE} anchor="middle" weight={600} o={flyU}>fresh</T>

          {/* the gap, then a warning sign */}
          {g(S.bracket) > 0.01 && (
            <g>
              <line x1={leakX + BAR_W / 2} y1={BASE - barH} x2={freshX + BAR_W / 2 + 22} y2={BASE - barH} stroke={g(S.warn) > 0.5 ? AMBER : INK}
                strokeWidth={1.5} strokeDasharray="4 6" opacity={0.6 * g(S.bracket)} />
              <VBracket x={freshX + BAR_W / 2 + 26} y0={BASE - barH} y1={BASE} color={g(S.warn) > 0.5 ? AMBER : INK} o={g(S.bracket)} w={3} />
              <T x={freshX + BAR_W / 2 + 50} y={BASE - barH / 2 - 8} size={30} color={AMBER} weight={700} o={g(S.warn)}>a warning sign,</T>
              <T x={freshX + BAR_W / 2 + 50} y={BASE - barH / 2 + 30} size={30} color={AMBER} weight={700} o={g(S.warn)}>not proof</T>
              <T x={freshX + BAR_W / 2 + 50} y={BASE - barH / 2 + 10} size={30} color={INK} weight={600} o={g(S.bracket) * (1 - g(S.warn))}>gap</T>
            </g>
          )}

          {/* where did the questions come from? memory, not mind */}
          <T x={640} y={84} size={38} color={INK} anchor="middle" weight={600} o={g(S.ask)}>where did the questions come from?</T>
          <T x={leakX - BAR_W / 2 - 24} y={BASE - 60} size={36} color={RED} anchor="end" italic weight={600} o={g(S.memory)}>memory</T>
          <T x={freshX + BAR_W / 2 + 24} y={BASE - barH / 2} size={36} color={INK} italic weight={600} o={g(S.mind)}>mind</T>
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;

// Sequence Models, chapter 1: one memory disc unrolls into a chain of twenty; a coral blame ribbon thins across it
// to 0.8%, w = 1.6 saturates it to a billionth, the knife edge, and the two escape routes.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BLAME,
  CLUE,
  CastDefs,
  DIM,
  Glow,
  INK,
  Label,
  Lock,
  MEM,
  MEM_LIT,
  MEM_NEG,
  MemoryDisc,
  PLAIN,
  RIGHT,
  SOFT,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  tanhPath,
  vis,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'explained-sequence-models-1';

// ── the real run: h_t = tanh(w·h_(t−1) + 0.5·x_t), twenty made-up inputs ──
const T = 20;
const rand = mulberry32(7);
const INPUTS: number[] = Array.from({ length: T }, () => rand() * 2 - 1);
function runRnn(w: number): number[] {
  let h = 0;
  const hs = [h];
  for (const x of INPUTS) {
    h = Math.tanh(w * h + 0.5 * x);
    hs.push(h);
  }
  return hs;
}
/** |∂h20/∂h_t| for d = 0..20 steps back: the exact product of w·(1 − h_k²). */
function gradsBack(w: number, hs: number[]): number[] {
  const out = [1];
  for (let k = hs.length - 1; k >= 1; k--) out.push(out[out.length - 1] * w * (1 - hs[k] * hs[k]));
  return out.map(Math.abs);
}
const HS = runRnn(0.9); // h_0 … h_20
const GRADS = gradsBack(0.9, HS); // GRADS[20] ≈ 0.0082
const HS_BIG = runRnn(1.6);
const GRADS_BIG = gradsBack(1.6, HS_BIG); // GRADS_BIG[20] ≈ 2.6e-9

// ── layout ──
const cellX = (t: number) => 170 + (t - 1) * 52; // t = 1..20
const bx = (b: number) => 170 + (b - 0.5) * 52; // boundary b = 0..20 (b = 20: right end, b = 0: past step 1)
const CR = 22;
const CY0 = 262;
const CY1 = 190;
const CY2 = 280;
const RIB_W = 62;
// log bars: 100% at y 270, 0.1% at y 490
const Y100 = 270;
const DEC = 73.3;
const FLOOR = 490;
const logY = (g: number) => Y100 + -Math.log10(g) * DEC;
// knife plot
const KX0 = 160;
const KX1 = 900;
const KY1 = 280;
const kx = (k: number) => KX0 + (k / T) * (KX1 - KX0);
const ky = (v: number) => KY1 - Math.log10(v) * 170;
const CEIL = 2.5;
// big tanh panels
const TCX = 760;
const TCY = 420; // line 1 and line 3, chain in the middle
const TCY_S = 385; // line 6, chain at the top
const TW = 240; // 80 px per unit: equal aspect, so slopes look true
const TH = 80;
const NCHIP = 10; // inputs folded into the single disc in line 0
const FOCUS = 12; // the cell whose factor is opened up
const H_FOCUS = HS[FOCUS];

/** The ribbon's width at stage x: wide at the right, multiplied down inside each cell it crosses. */
function ribbonWidth(x: number, g: number[]): number {
  const u = (x - 170) / 52 + 0.5; // boundary units
  const b = Math.floor(u);
  const f = u - b; // 0 at boundary b, 1 at boundary b+1; the factor acts at the cell centre (f = 0.5)
  const left = g[T - Math.max(0, Math.min(T, b))];
  const right = g[T - Math.max(0, Math.min(T, b + 1))];
  return RIB_W * lerp(left, right, smooth((f - 0.25) / 0.5));
}
function ribbonPath(cy: number, from: number, to: number, g: number[]): string {
  const top: string[] = [];
  const bot: string[] = [];
  const n = Math.max(2, Math.ceil((to - from) / 5));
  for (let i = 0; i <= n; i++) {
    const x = lerp(from, to, i / n);
    const w = Math.max(0.6, ribbonWidth(x, g));
    top.push(`${x.toFixed(1)},${(cy - w / 2).toFixed(2)}`);
    bot.push(`${x.toFixed(1)},${(cy + w / 2).toFixed(2)}`);
  }
  return `M${top.join(' L')} L${bot.reverse().join(' L')} Z`;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 330, k: 1.06 }, cameraInterp);
  tl.tween(cam, CAMERA_HOME, { at: voice.on(1, 'unrolled'), dur: 1.4, ease: ease.move });

  // line 0: the single memory disc, inputs folding in one at a time
  const hero = vis(tl, 'hero', 0, undefined, 0.45);
  const memLbl = vis(tl, 'memLbl', 0.3, voice.on(1, 'unrolled'), 0.5, 0.4);
  const chips = tl.channel('chips', 0);
  tl.tween(chips, NCHIP, { at: 0.5, dur: voice.end(0) - 0.3, ease: ease.linear });
  const stepLbl = vis(tl, 'stepLbl', voice.on(0, 'one'), voice.on(1, 'unrolled') - 0.1, 0.5, 0.4);
  const inLbl = vis(tl, 'inLbl', 0.3, voice.on(1, 'unrolled'), 0.4, 0.4);
  const exLbl = vis(tl, 'exLbl', 0.5, voice.on(7, 'knife') - 0.2, 0.5, 0.4);
  tl.tween(exLbl, 1, { at: voice.at(8), dur: 0.5, ease: ease.enter });

  // line 1: unroll into twenty, tanh, the ripple forward
  const unroll = tl.channel('unroll', 0);
  tl.tween(unroll, 1, { at: voice.on(1, 'unrolled'), dur: 1.5, ease: ease.move });
  const stepNames = vis(tl, 'stepNames', voice.on(1, 'twenty'), voice.on(7, 'knife') - 0.2, 0.5, 0.4);
  tl.tween(stepNames, 1, { at: voice.at(8) + 0.4, dur: 0.5, ease: ease.enter });
  const inChips = vis(tl, 'inChips', voice.on(1, 'input'), voice.at(2), 0.5, 0.5);
  const tanhP = tl.channel('tanhP', 0);
  tl.tween(tanhP, 1, { at: voice.on(1, 'squashing'), dur: 1.1, ease: ease.draw });
  tl.tween(tanhP, 0, { at: voice.end(1) + 0.1, dur: 0.5, ease: ease.move });
  const flow = tl.channel('flow', 0);
  tl.tween(flow, T + 1, { at: voice.on(1, 'Watch'), dur: 2.2, ease: ease.linear });

  // line 2: blame travels back; the question; one × per step
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: voice.at(2), dur: 0.8, ease: ease.move });
  tl.tween(dim, 0, { at: voice.on(4, 'bars'), dur: 0.8, ease: ease.move });
  const flash = tl.channel('flash', 0);
  tl.tween(flash, 1, { at: voice.on(2, 'blame'), dur: 0.25, ease: ease.enter });
  tl.tween(flash, 0.55, { at: voice.on(2, 'blame') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(flash, 0, { at: voice.on(3, 'Multiply'), dur: 0.5, ease: ease.move });
  const probe = tl.channel('probe', 0);
  tl.tween(probe, 1, { at: voice.on(2, 'blame'), dur: 2.0, ease: ease.move });
  const probeO = vis(tl, 'probeO', voice.on(2, 'blame'), voice.on(3, 'Multiply') + 0.4, 0.3, 0.6);
  const wrong = vis(tl, 'wrong', voice.on(2, 'wrong'), voice.on(4, 'bars') - 0.1, 0.45, 0.35);
  const ask = vis(tl, 'ask', voice.on(2, 'how'), voice.on(4, 'under') - 0.1, 0.5, 0.35);
  const askUp = tl.channel('askUp', 0);
  tl.tween(askUp, 1, { at: voice.at(3) - 0.3, dur: 0.9, ease: ease.move });
  const xs = tl.channel('xs', 0);
  tl.tween(xs, 1, { at: voice.on(2, 'chain'), dur: 2.4, ease: ease.linear });
  tl.tween(xs, 0, { at: voice.end(3) + 0.2, dur: 0.6, ease: ease.move });
  const perStep = vis(tl, 'perStep', voice.on(2, 'one per step'), voice.on(3, 'Multiply') - 0.2, 0.45, 0.4);

  // line 3: one factor opened: 0.9 × slope; then the ribbon crosses all twenty
  const card = vis(tl, 'card', voice.on(3, 'Every') - 0.1, voice.on(3, 'Multiply') - 0.15, 0.7, 0.55);
  const wBlk = vis(tl, 'wBlk', voice.on(3, 'recurrent'), undefined, 0.5);
  const slope = tl.channel('slope', 0);
  tl.tween(slope, 1, { at: voice.on(3, 'slope'), dur: 1.0, ease: ease.draw });
  const atMost = vis(tl, 'atMost', voice.on(3, 'always'), undefined, 0.5);
  const rib = tl.channel('rib', 0);
  tl.tween(rib, T, { at: voice.on(3, 'Multiply'), dur: 3.2, ease: ease.linear });
  const ribO = vis(tl, 'ribO', voice.on(3, 'Multiply'), voice.on(6, 'one point six'), 0.2, 0.6);
  tl.set(rib, 0, voice.at(8) - 0.3);
  tl.tween(ribO, 1, { at: voice.at(8) - 0.2, dur: 0.3, ease: ease.enter });
  tl.tween(rib, T, { at: voice.at(8), dur: 2.0, ease: ease.move });

  // line 4: log bars sweeping back
  const grid = vis(tl, 'grid', voice.on(4, 'bars'), voice.on(6, 'saturates'), 0.6, 0.5);
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, { at: voice.on(4, 'bars'), dur: 0.7, ease: ease.enter });
  tl.tween(bars, T + 1, { at: voice.on(4, 'sweeping'), dur: voice.on(4, 'Twenty') - voice.on(4, 'sweeping') + 0.4, ease: ease.linear });
  const barsO = vis(tl, 'barsO', voice.on(4, 'bars'), voice.on(6, 'saturates'), 0.3, 0.6);
  const logLbl = vis(tl, 'logLbl', voice.on(4, 'log'), voice.at(5) - 0.1, 0.5, 0.4);
  const s20 = vis(tl, 's20', voice.on(4, 'bars'), voice.at(6) + 0.2, 0.5, 0.4);
  const s19 = vis(tl, 's19', voice.on(4, 'at most'), voice.at(6) + 0.2, 0.5, 0.4);
  const s1 = vis(tl, 's1', voice.on(4, 'under'), voice.at(6) + 0.2, 0.5, 0.4);

  // line 5: vanishing gradient; can see it, can't learn from it
  const vanish = vis(tl, 'vanish', voice.on(5, 'vanishing'), voice.at(6) + 0.2, 0.6, 0.4);
  const thread = vis(tl, 'thread', voice.on(5, 'see'), voice.on(6, 'Crank'), 0.6, 0.5);
  const see = vis(tl, 'see', voice.on(5, 'see'), voice.on(6, 'Crank'), 0.5, 0.4);
  const cant = vis(tl, 'cant', voice.on(5, 'learn'), voice.on(6, 'Crank'), 0.5, 0.4);
  const starve = tl.channel('starve', 0);
  tl.tween(starve, 1, { at: voice.on(5, 'starves'), dur: 1.4, ease: ease.move });
  tl.tween(starve, 0, { at: voice.on(6, 'Crank'), dur: 0.4, ease: ease.move });

  // line 6: crank w to 1.6: saturation, a flat tangent, red bars through the floor
  const dial = vis(tl, 'dial', voice.at(6), voice.on(7, 'knife') - 0.2, 0.5, 0.4);
  const turn = tl.channel('turn', 0);
  tl.tween(turn, 1, { at: voice.on(6, 'Crank'), dur: voice.on(6, 'six') - voice.on(6, 'Crank') + 0.3, ease: ease.move });
  const which = tl.channel('which', 0);
  tl.tween(which, 1, { at: voice.on(6, 'one point six'), dur: 1.4, ease: ease.linear });
  tl.tween(which, 0, { at: voice.at(8) - 0.5, dur: 0.2, ease: ease.linear });
  const sat = tl.channel('sat', 0);
  tl.tween(sat, 1, { at: voice.on(6, 'saturates'), dur: 0.9, ease: ease.draw });
  tl.tween(sat, 0, { at: voice.on(6, 'and#2') - 0.2, dur: 0.45, ease: ease.move });
  const satFlat = vis(tl, 'satFlat', voice.on(6, 'saturates') + 0.3, undefined, 0.5);
  const tan = tl.channel('tan', 0);
  tl.tween(tan, 1, { at: voice.on(6, 'slope'), dur: 1.4, ease: ease.move });
  const red = tl.channel('red', 0);
  tl.tween(red, T + 1, { at: voice.on(6, 'same'), dur: voice.on(6, 'billionth') - voice.on(6, 'same') + 0.1, ease: ease.linear });
  const redO = vis(tl, 'redO', voice.on(6, 'same') - 0.05, voice.on(7, 'knife') - 0.2, 0.3, 0.4);
  const billion = vis(tl, 'billion', voice.on(6, 'billionth'), voice.on(7, 'knife') - 0.2, 0.5, 0.4);

  // line 7: the knife edge
  const knife = tl.channel('knife', 0);
  tl.tween(knife, 1, { at: voice.on(7, 'knife') - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(knife, 0, { at: voice.end(7) + 0.15, dur: 1.0, ease: ease.move });
  const chainY = tl.channel('chainY', CY0);
  tl.tween(chainY, CY1, { at: voice.at(4) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(chainY, CY2, { at: voice.on(7, 'knife') + 1.0, dur: 0.3, ease: ease.linear });
  const blade = vis(tl, 'blade', voice.on(7, 'knife') - 0.1, voice.end(7) + 0.1, 0.8, 0.5);
  const linLbl = vis(tl, 'linLbl', voice.on(7, 'linear'), voice.end(7) + 0.1, 0.5, 0.4);
  const powLbl = vis(tl, 'powLbl', voice.on(7, 'power'), voice.end(7) + 0.1, 0.5, 0.4);
  const lo = tl.channel('lo', 0);
  tl.tween(lo, 1, { at: voice.on(7, 'Below'), dur: 1.2, ease: ease.draw });
  tl.tween(lo, 0, { at: voice.end(7) + 0.1, dur: 0.5, ease: ease.move });
  const loLbl = vis(tl, 'loLbl', voice.on(7, 'vanishes'), voice.end(7) + 0.1, 0.5, 0.4);
  const hi = tl.channel('hi', 0);
  tl.tween(hi, 1, { at: voice.on(7, 'Above'), dur: 1.0, ease: ease.draw });
  tl.tween(hi, 0, { at: voice.end(7) + 0.1, dur: 0.5, ease: ease.move });
  const hiLbl = vis(tl, 'hiLbl', voice.on(7, 'explodes'), voice.end(7) + 0.1, 0.5, 0.4);
  const clip = tl.channel('clip', 0);
  tl.tween(clip, 1, { at: voice.on(7, 'clipping'), dur: 0.8, ease: ease.move });
  tl.tween(clip, 0, { at: voice.end(7) + 0.1, dur: 0.5, ease: ease.move });

  // line 8: the gauntlet, and the two escape routes
  const left = vis(tl, 'left', voice.on(8, 'Every'), undefined, 0.6);
  const gates = tl.channel('gates', 0);
  tl.tween(gates, 1, { at: voice.on(8, 'gates'), dur: 1.0, ease: ease.move });
  const attn = tl.channel('attn', 0);
  tl.tween(attn, 1, { at: voice.on(8, 'attention'), dur: 1.1, ease: ease.draw });

  return {
    tl, life, cam, askUp, hero, memLbl, chips, stepLbl, inLbl, exLbl, unroll, stepNames, inChips, tanhP, flow,
    dim, flash, probe, probeO, wrong, ask, xs, perStep, card, wBlk, slope, atMost, rib, ribO,
    grid, bars, barsO, logLbl, s20, s19, s1, vanish, thread, see, cant, starve,
    dial, turn, which, sat, satFlat, tan, red, redO, billion,
    knife, chainY, blade, linLbl, powLbl, lo, loLbl, hi, hiLbl, clip, left, gates, attn,
  };
}
const scene = buildScene();

const TANH_BIG = tanhPath(TCX, TCY, TW, TH, 3);
const TANH_SAT = tanhPath(TCX, TCY_S, TW, TH, 3);
const pctFmt = (g: number) => `${(g * 100).toFixed(g < 0.1 ? 1 : 0)}%`;

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const hero = s.get(scene.hero);
  const unroll = s.get(scene.unroll);
  const chips = s.get(scene.chips);
  const flow = s.get(scene.flow);
  const dim = s.get(scene.dim);
  const which = s.get(scene.which);
  const knife = s.get(scene.knife);
  const cy = s.get(scene.chainY);
  const xs = s.get(scene.xs);
  const card = s.get(scene.card);
  const rib = s.get(scene.rib);
  const ribO = s.get(scene.ribO) * (1 - knife);
  const bars = s.get(scene.bars);
  const barsO = s.get(scene.barsO);
  const grid = s.get(scene.grid);
  const red = s.get(scene.red);
  const redO = s.get(scene.redO);
  const sat = s.get(scene.sat);
  const tan = s.get(scene.tan);
  const starve = s.get(scene.starve);
  const gates = s.get(scene.gates);
  const attn = s.get(scene.attn);
  const blade = s.get(scene.blade);

  // the big disc's value while inputs fold in (line 0), draining as it unrolls
  const cc = chips + 0.3;
  const landed = Math.min(NCHIP, Math.floor(cc));
  const v0 = landed === 0 ? 0 : lerp(HS[landed - 1], HS[landed], clamp01((cc - landed) / 0.5));
  const heroV = v0 * (1 - smooth(unroll * 1.6));

  // each cell's place: big disc → chain → knife ticks
  const cell = (t: number) => {
    const order = Math.abs(t - 10.5) / 10; // centre cells leave first
    const u = smooth(clamp01((unroll - order * 0.35) / 0.65));
    const x0 = lerp(640, cellX(t), u);
    const y0 = lerp(300, cy, u);
    const r0 = lerp(130, CR, u);
    const ku = smooth(clamp01((knife - (t / T) * 0.3) / 0.7));
    return { x: lerp(x0, kx(t), ku), y: lerp(y0, KY1, ku), r: lerp(r0, 4, ku), ku };
  };
  const cellV = (t: number) => {
    const fu = clamp01(flow - t + 1);
    const a = HS[t] * fu;
    const w2 = clamp01(which * (T + 4) - t);
    return { v: lerp(a, HS_BIG[t], w2), w2 };
  };

  const chainVisible = hero > 0;
  const shimmer = (t: number) => 0.85 + 0.15 * Math.sin(life * 1.7 + t * 0.6);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-blade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.95} />
          <stop offset="0.25" stopColor="#c9d3e3" stopOpacity={0.6} />
          <stop offset="1" stopColor="#5a6478" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${UID}-rib`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb0a6" />
          <stop offset="0.5" stopColor={BLAME} />
          <stop offset="1" stopColor="#b73a2c" />
        </linearGradient>
      </defs>

      {/* ── the memory thread between cells (chain links) ── */}
      {unroll > 0.6 && knife < 0.98 && (
        <g opacity={clamp01((unroll - 0.6) / 0.4) * (1 - knife)}>
          {Array.from({ length: T - 1 }, (_, i) => {
            const a = cell(i + 1);
            const b = cell(i + 2);
            const lit = clamp01(flow - (i + 1));
            return (
              <line key={i} x1={a.x + a.r} y1={a.y} x2={b.x - b.r} y2={b.y} stroke={mix('#3a4458', MEM, lit)} strokeWidth={3} strokeLinecap="round" />
            );
          })}
        </g>
      )}
      {/* line 5: the forward thread of memory, still flowing to step 20 */}
      {s.get(scene.thread) > 0 && (
        <g opacity={s.get(scene.thread)}>
          <line x1={cellX(1)} y1={cy} x2={cellX(T)} y2={cy} stroke={MEM_LIT} strokeWidth={4} strokeOpacity={0.9} />
          {Array.from({ length: 4 }, (_, i) => {
            const x = cellX(1) + (((life * 260 + i * 260) % 1040) + 1040) % 1040;
            return <circle key={i} cx={x} cy={cy} r={6} fill="#fff1dc" />;
          })}
        </g>
      )}

      {/* ── blame: the dashed route (line 2) ── */}
      {s.get(scene.probeO) > 0 && (
        <g opacity={s.get(scene.probeO) * (1 - knife)}>
          <line
            x1={bx(T)}
            y1={cy}
            x2={lerp(bx(T), bx(0), s.get(scene.probe))}
            y2={cy}
            stroke={BLAME}
            strokeWidth={3}
            strokeDasharray="10 8"
            strokeDashoffset={life * 30}
          />
          <path
            d={`M${lerp(bx(T), bx(0), s.get(scene.probe)) - 14},${cy} l16,-11 v22 Z`}
            fill={BLAME}
          />
        </g>
      )}

      {/* ── the cells ── */}
      {chainVisible &&
        Array.from({ length: T }, (_, i) => {
          const t = i + 1;
          const p = cell(t);
          const { v, w2 } = cellV(t);
          const isFocus = t === FOCUS && card > 0;
          const tiny = p.ku > 0.85;
          if (tiny) return <circle key={t} cx={p.x} cy={p.y} r={4} fill={SOFT} opacity={hero} />;
          const rim = w2 > 0.02 ? mix('#ffb35c', PLAIN, w2) : undefined;
          return (
            <g key={t}>
              {t === T && s.get(scene.flash) > 0 && (
                <Glow uid={UID} x={p.x} y={p.y} r={p.r * 3.2} kind="Blame" o={s.get(scene.flash)} />
              )}
              <MemoryDisc
                uid={UID}
                x={p.x}
                y={p.y}
                r={p.r}
                v={unroll < 0.02 ? heroV : unroll < 1 ? lerp(heroV, v, unroll) : v}
                o={hero * (1 - dim * 0.35)}
                rim={isFocus ? '#ffffff' : t === T && s.get(scene.flash) > 0.05 ? mix('#ffb35c', BLAME, s.get(scene.flash) * 1.6) : rim}
                rimW={unroll < 0.5 ? 4 : w2 > 0.02 || isFocus ? 3 : 2.5}
                glow={shimmer(t) * (1 - dim * 0.6)}
              />
            </g>
          );
        })}

      {/* line 0: input chips folding into the disc */}
      {unroll < 0.34 &&
        Array.from({ length: NCHIP }, (_, i) => {
          const f = chips - i;
          if (f > 1.2) return null;
          // waiting in the queue: slide right towards the drop point at x 640
          const qx = 640 - Math.max(0, -f) * 62;
          if (qx < 150) return null;
          const fall = smooth(clamp01(f / 0.7));
          const y = lerp(84, 300 - 40, fall);
          const o = (f < 0.7 ? 1 : clamp01(1 - (f - 0.7) / 0.35)) * clamp01((qx - 150) / 80);
          const x = INPUTS[i];
          return (
            <g key={i} opacity={o * clamp01(1 - unroll * 3) * s.get(scene.hero)}>
              <rect x={qx - 17} y={y - 17} width={34} height={34} rx={8} fill={x >= 0 ? MEM : MEM_NEG} stroke="#ffffff" strokeOpacity={0.75} strokeWidth={2} />
            </g>
          );
        })}
      <Label x={430} y={60} size={26} color={SOFT} o={s.get(scene.inLbl) * clamp01(1 - unroll * 3)}>
        inputs, in order
      </Label>
      <Label x={800} y={250} size={36} color={MEM_LIT} anchor="start" weight={700} o={s.get(scene.memLbl)}>
        memory
      </Label>
      <Label x={640} y={486} size={32} color={INK} o={s.get(scene.stepLbl)}>
        one step at a time
      </Label>

      {/* line 1: input chips under each cell */}
      {s.get(scene.inChips) > 0 &&
        Array.from({ length: T }, (_, i) => {
          const t = i + 1;
          const u = stag(s.get(scene.inChips), i, T, 3);
          const into = clamp01(flow - t + 1.3);
          const y = lerp(cy + 46, cy + 4, smooth(into));
          return (
            <rect
              key={t}
              x={cellX(t) - 7}
              y={y - 7}
              width={14}
              height={14}
              rx={3}
              fill={INPUTS[i] >= 0 ? MEM : MEM_NEG}
              stroke="#ffffff"
              strokeOpacity={0.6}
              opacity={u * (1 - into)}
            />
          );
        })}
      <Label x={cellX(1) - 14} y={cy + 52} size={22} color={SOFT} anchor="end" o={s.get(scene.inChips) * (1 - clamp01(flow))}>
        input
      </Label>
      {/* step names */}
      <Label x={cellX(1)} y={cy - 34} size={24} color={SOFT} o={s.get(scene.stepNames) * (1 - knife)}>
        step 1
      </Label>
      <Label x={cellX(T)} y={cy - 34} size={24} color={SOFT} o={s.get(scene.stepNames) * (1 - knife) * (1 - Math.max(s.get(scene.wrong), s.get(scene.s20), s.get(scene.dial)))}>
        step 20
      </Label>
      {/* the pulse */}
      {flow > 0 && flow < T + 0.5 && (
        <g>
          <circle cx={lerp(cellX(1) - 40, cellX(T), clamp01((flow - 0.3) / T))} cy={cy} r={30} fill={`url(#${UID}-glowMem)`} />
          <circle cx={lerp(cellX(1) - 40, cellX(T), clamp01((flow - 0.3) / T))} cy={cy} r={8} fill="#fff1dc" />
        </g>
      )}
      <Label x={144} y={548} size={22} color={SOFT} anchor="start" o={s.get(scene.exLbl) * (unroll > 0.5 ? 1 : 0)}>
        an example run with made-up inputs
      </Label>
      <Label x={640} y={548} size={22} color={SOFT} o={s.get(scene.exLbl) * (unroll > 0.5 ? 0 : 1)}>
        made-up inputs: an example
      </Label>

      {/* tanh, big (line 1) */}
      {s.get(scene.tanhP) > 0 && (
        <g opacity={Math.min(1, s.get(scene.tanhP) * 2)}>
          <line x1={TCX - TW - 20} y1={TCY} x2={TCX + TW + 20} y2={TCY} stroke={DIM} strokeWidth={1.5} />
          <line x1={TCX} y1={TCY - TH - 22} x2={TCX} y2={TCY + TH + 22} stroke={DIM} strokeWidth={1.5} />
          <line x1={TCX - TW} y1={TCY - TH} x2={TCX + TW} y2={TCY - TH} stroke={SOFT} strokeDasharray="5 6" strokeOpacity={0.6} />
          <line x1={TCX - TW} y1={TCY + TH} x2={TCX + TW} y2={TCY + TH} stroke={SOFT} strokeDasharray="5 6" strokeOpacity={0.6} />
          <path d={TANH_BIG} fill="none" stroke={MEM_LIT} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${s.get(scene.tanhP)} 1`} />
          <Label x={TCX + TW + 28} y={TCY - TH + 8} size={24} color={SOFT} anchor="start">
            1
          </Label>
          <Label x={TCX + TW + 28} y={TCY + TH + 8} size={24} color={SOFT} anchor="start">
            −1
          </Label>
          <Label x={TCX - TW - 10} y={TCY - TH + 8} size={26} color={INK} anchor="end">
            tanh squashes any number
          </Label>
          <Label x={TCX - TW - 10} y={TCY - TH + 42} size={26} color={INK} anchor="end">
            into −1 to 1
          </Label>
        </g>
      )}

      {/* line 2: wrong here; the question; × chips */}
      <Label x={bx(T)} y={cy - 34} size={28} color={BLAME} anchor="end" o={s.get(scene.wrong)}>
        wrong here
      </Label>
      {(() => {
        const u = s.get(scene.askUp);
        return (
          <Label x={lerp(640, 362, u)} y={lerp(420, 108, u)} size={lerp(40, 30, u)} color={INK} o={s.get(scene.ask) * (1 - s.get(scene.s1))}>
            How much was step 1 to blame?
          </Label>
        );
      })()}
      {xs > 0 &&
        Array.from({ length: T }, (_, i) => {
          const t = T - i; // land right to left, like the blame
          const u = stag(xs, i, T, 2);
          if (u <= 0) return null;
          const p = cell(t);
          const y = lerp(p.y + 80, p.y + 40, ease.enter(u));
          const big = t === FOCUS ? 1 + 0.25 * card : 1;
          return (
            <g key={t} opacity={Math.min(1, u * 2) * (1 - knife)}>
              <circle cx={p.x} cy={y} r={11 * big} fill="#2a1512" stroke={BLAME} strokeWidth={2} />
              <path d={`M${p.x - 5 * big},${y - 5 * big} l${10 * big},${10 * big} M${p.x + 5 * big},${y - 5 * big} l${-10 * big},${10 * big}`} stroke={BLAME} strokeWidth={2.5} strokeLinecap="round" />
            </g>
          );
        })}
      <Label x={bx(T)} y={108} size={30} color={BLAME} anchor="end" o={s.get(scene.perStep)}>
        one × per step
      </Label>

      {/* line 3: the factor, opened up */}
      {card > 0 && (
        <g
          opacity={Math.min(1, card * 1.5)}
          transform={`translate(${lerp(cellX(FOCUS), 0, card)},${lerp(cy - 32, 0, card)}) scale(${lerp(0.05, 1, card)})`}
        >
          <line x1={cellX(FOCUS)} y1={cy - 20} x2={cellX(FOCUS)} y2={350} stroke="#ffffff" strokeOpacity={0} strokeDasharray="4 6" />
          <g opacity={s.get(scene.wBlk)}>
            <rect x={290} y={378} width={140} height={84} rx={14} fill="#232b3b" stroke="#ffffff" strokeOpacity={0.8} strokeWidth={2} />
            <Label x={360} y={438} size={52} color={INK} weight={700} font={mono}>
              0.9
            </Label>
            <Label x={360} y={362} size={28} color={SOFT}>
              weight
            </Label>
            <Label x={472} y={438} size={52} color={BLAME} weight={600}>
              ×
            </Label>
          </g>
          {s.get(scene.slope) > 0 && (
            <g>
              <line x1={TCX - TW} y1={TCY} x2={TCX + TW} y2={TCY} stroke={DIM} strokeWidth={1.5} />
              <path d={TANH_BIG} fill="none" stroke={MEM_LIT} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${s.get(scene.slope)} 1`} />
              {(() => {
                const x0 = Math.atanh(H_FOCUS);
                const px = TCX + (x0 / 3) * TW;
                const py = TCY - H_FOCUS * TH;
                const m = 1 - H_FOCUS * H_FOCUS; // equal aspect: screen slope = true slope
                const L = 110 * clamp01((s.get(scene.slope) - 0.5) * 2);
                const dx = L / Math.sqrt(1 + m * m);
                return (
                  <g>
                    <line x1={px - dx} y1={py + m * dx} x2={px + dx} y2={py - m * dx} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
                    <circle cx={px} cy={py} r={8} fill="#ffffff" />
                  </g>
                );
              })()}
              <g opacity={s.get(scene.atMost)}>
                <line x1={TCX - 80} y1={TCY + 80} x2={TCX + 80} y2={TCY - 80} stroke={SOFT} strokeWidth={2} strokeDasharray="6 6" />

              </g>
              <Label x={TCX - 24} y={TCY - 46} size={30} color={INK} anchor="end" o={clamp01((s.get(scene.slope) - 0.6) * 3)}>
                {s.get(scene.atMost) > 0.3 ? 'slope: at most 1' : 'slope'}
              </Label>
            </g>
          )}
        </g>
      )}

      {/* ── the blame ribbon, drawn to scale ── */}
      {ribO > 0 && rib > 0 && (
        <g opacity={ribO}>
          <path d={ribbonPath(cy, bx(T - rib), bx(T), GRADS)} fill={`url(#${UID}-rib)`} opacity={0.88 - starve * 0.25} />
          <line
            x1={bx(T)}
            y1={cy}
            x2={bx(T - rib)}
            y2={cy}
            stroke="#ffe2dc"
            strokeWidth={2}
            strokeOpacity={0.55}
            strokeDasharray="3 14"
            strokeDashoffset={-life * 40}
          />
        </g>
      )}

      {/* ── line 4: log bars of the gradient, sweeping back ── */}
      {grid > 0 && (
        <g opacity={grid}>
          {[1, 0.1, 0.01, 0.001].map((v, i) => (
            <g key={i}>
              <line x1={bx(0) - 18} y1={logY(v)} x2={bx(T) + 18} y2={logY(v)} stroke="#ffffff" strokeOpacity={i === 3 ? 0.4 : 0.14} strokeWidth={i === 3 ? 2 : 1.2} />
              <Label x={bx(0) - 24} y={logY(v) + 8} size={22} color={SOFT} anchor="end">
                {['100%', '10%', '1%', '0.1%'][i]}
              </Label>
            </g>
          ))}
        </g>
      )}
      {barsO > 0 &&
        Array.from({ length: T + 1 }, (_, d) => {
          const u = clamp01(bars - d);
          if (u <= 0) return null;
          const b = T - d;
          const top = lerp(FLOOR, logY(GRADS[d]), ease.enter(u));
          return (
            <rect key={d} x={bx(b) - 10} y={top} width={20} height={FLOOR - top} rx={4} fill={`url(#${UID}-rib)`} opacity={barsO * (d === T ? 1 : 0.9)} />
          );
        })}
      <Label x={bx(0) + 16} y={306} size={24} color={SOFT} anchor="start" o={s.get(scene.logLbl)}>
        each line = 10× smaller
      </Label>
      <Label x={bx(T)} y={108} size={28} color={INK} anchor="end" o={s.get(scene.s20)}>
        step 20: 100%
      </Label>
      <Label x={bx(T)} y={150} size={28} color={INK} anchor="end" o={s.get(scene.s19)}>
        one step back: at most 90%
      </Label>
      <g opacity={s.get(scene.s1)}>
        <Label x={144} y={92} size={30} color={INK} anchor="start">
          step 1:
        </Label>
        <Label x={250} y={100} size={76} color={BLAME} anchor="start" weight={800}>
          {pctFmt(GRADS[T])}
        </Label>
      </g>

      {/* line 5 */}
      <Label x={640} y={108} size={36} color={BLAME} weight={700} o={s.get(scene.vanish)}>
        vanishing gradient
      </Label>
      <Label x={700} y={262} size={30} color={RIGHT} weight={700} anchor="start" o={s.get(scene.see)}>
        can see it
      </Label>
      <Label x={bx(0) + 16} y={306} size={30} color={PLAIN} weight={700} anchor="start" o={s.get(scene.cant)}>
        can't learn from it
      </Label>

      {/* line 6: the dial, saturation, red bars */}
      {s.get(scene.dial) > 0 && (
        <g opacity={s.get(scene.dial)}>
          <circle cx={880} cy={98} r={32} fill="#1e2534" stroke={SOFT} strokeWidth={2} />
          {Array.from({ length: 9 }, (_, i) => {
            const a = (-130 + i * 32.5) * (Math.PI / 180);
            return <line key={i} x1={880 + Math.sin(a) * 36} y1={98 - Math.cos(a) * 36} x2={880 + Math.sin(a) * 42} y2={98 - Math.cos(a) * 42} stroke={SOFT} strokeWidth={2} />;
          })}
          {(() => {
            const a = lerp(-70, 110, s.get(scene.turn)) * (Math.PI / 180);
            return <line x1={880} y1={98} x2={880 + Math.sin(a) * 26} y2={98 - Math.cos(a) * 26} stroke={s.get(scene.turn) > 0.5 ? PLAIN : MEM_LIT} strokeWidth={5} strokeLinecap="round" />;
          })()}
          <Label x={930} y={111} size={38} color={s.get(scene.turn) > 0.5 ? PLAIN : INK} anchor="start" weight={700} font={mono}>
            {s.get(scene.turn) > 0.5 ? 'w = 1.6' : 'w = 0.9'}
          </Label>
        </g>
      )}
      {sat > 0 && (
        <g opacity={Math.min(1, sat * 2)}>
          <line x1={TCX - TW - 20} y1={TCY_S} x2={TCX + TW + 20} y2={TCY_S} stroke={DIM} strokeWidth={1.5} />
          <path d={TANH_SAT} fill="none" stroke={MEM_LIT} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${sat} 1`} />
          <g opacity={s.get(scene.satFlat)}>
            <line x1={TCX - TW} y1={TCY_S + TH - 1} x2={TCX - TW * 0.5} y2={TCY_S + TH - 4} stroke={PLAIN} strokeWidth={10} strokeLinecap="round" strokeOpacity={0.75} />
            <line x1={TCX + TW * 0.5} y1={TCY_S - TH + 4} x2={TCX + TW} y2={TCY_S - TH + 1} stroke={PLAIN} strokeWidth={10} strokeLinecap="round" strokeOpacity={0.75} />
            <Label x={TCX - TW - 20} y={TCY_S - 20} size={30} color={PLAIN} weight={700} anchor="end">
              saturated:
            </Label>
            <Label x={TCX - TW - 20} y={TCY_S + 16} size={30} color={PLAIN} weight={700} anchor="end">
              the curve goes flat
            </Label>
          </g>
          {tan > 0 &&
            (() => {
              const h = lerp(0, -0.93, tan);
              const x0 = Math.atanh(h);
              const px = TCX + (x0 / 3) * TW;
              const py = TCY_S - h * TH;
              const m = 1 - h * h;
              const dx = 100 / Math.sqrt(1 + m * m);
              return (
                <g opacity={clamp01(tan * 4)}>
                  <line x1={px - dx} y1={py + m * dx} x2={px + dx} y2={py - m * dx} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
                  <circle cx={px} cy={py} r={8} fill="#ffffff" />
                </g>
              );
            })()}
        </g>
      )}
      {redO > 0 &&
        Array.from({ length: T + 1 }, (_, d) => {
          const u = clamp01(red - d);
          if (u <= 0) return null;
          const b = T - d;
          const gv = GRADS_BIG[d];
          const below = gv < 0.001;
          const top = below ? lerp(Y100, FLOOR + 30, ease.move(u)) : lerp(Y100, logY(gv), ease.move(u));
          return (
            <g key={d} opacity={redO}>
              {top < FLOOR && <rect x={bx(b) - 10} y={top} width={20} height={FLOOR - top} rx={4} fill={PLAIN} opacity={0.9} />}
              {below && u > 0.8 && <path d={`M${bx(b) - 8},${FLOOR + 6} l8,10 l8,-10`} fill="none" stroke={PLAIN} strokeWidth={3} strokeLinecap="round" />}
            </g>
          );
        })}
      {s.get(scene.grid) > 0 && redO > 0 && (
        <line x1={bx(0) - 18} y1={FLOOR} x2={bx(T) + 18} y2={FLOOR} stroke="#ffffff" strokeOpacity={0.4 * redO} strokeWidth={2} />
      )}
      <g opacity={s.get(scene.billion)}>
        <Label x={bx(0) + 4} y={420} size={60} color={PLAIN} anchor="start" weight={800}>
          2.6 × 10⁻⁹
        </Label>
        <Label x={bx(0) + 4} y={460} size={28} color={INK} anchor="start">
          at step 1
        </Label>
      </g>
      {/* red rims named */}

      {/* ── line 7: the knife edge ── */}
      {blade > 0 && (
        <g opacity={blade}>
          <path d={`M${KX0 - 10},${KY1} L${KX1 + 10},${KY1} L${KX1 - 30},${KY1 + 26} L${KX0 + 10},${KY1 + 26} Z`} fill={`url(#${UID}-blade)`} />
          <line x1={KX0 - 10} y1={KY1} x2={KX1 + 10} y2={KY1} stroke="#ffffff" strokeWidth={2.5} />
          <Label x={KX1 + 30} y={KY1 + 9} size={28} color={INK} anchor="start" font={mono}>
            {s.get(scene.powLbl) > 0.5 ? '1²⁰ = 1' : 'w = 1'}
          </Label>
          {(() => {
            const roll = Math.sin(life * 1.3) * 10;
            return <MemoryDisc uid={UID} x={KX0 + 40 + roll} y={KY1 - 26} r={24} v={0.95} />;
          })()}
        </g>
      )}
      <Label x={KX0} y={100} size={26} color={SOFT} anchor="start" o={s.get(scene.linLbl)}>
        linear case, no tanh squashing
      </Label>
      {s.get(scene.lo) > 0 && (
        <path
          d={Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${kx(i / 2).toFixed(1)},${ky(Math.pow(0.9, i / 2)).toFixed(1)}`).join('')}
          fill="none"
          stroke={MEM_LIT}
          strokeWidth={5}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${s.get(scene.lo)} 1`}
        />
      )}
      <g opacity={s.get(scene.loLbl)}>
        <Label x={KX1 + 30} y={ky(Math.pow(0.9, T)) + 10} size={30} color={MEM_LIT} anchor="start" weight={700}>
          below 1: vanishes,
        </Label>
        <Label x={KX1 + 30} y={ky(Math.pow(0.9, T)) + 44} size={30} color={MEM_LIT} anchor="start" weight={700}>
          learning stops
        </Label>
      </g>
      {s.get(scene.hi) > 0 &&
        (() => {
          const clip = s.get(scene.clip);
          const yCeil = ky(CEIL);
          const pts = Array.from({ length: 41 }, (_, i) => {
            const y = ky(Math.pow(1.1, i / 2));
            return `${i ? 'L' : 'M'}${kx(i / 2).toFixed(1)},${(y < yCeil ? lerp(y, yCeil, clip) : y).toFixed(1)}`;
          }).join('');
          return (
            <g>
              <path d={pts} fill="none" stroke={PLAIN} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${s.get(scene.hi)} 1`} />
              {clip > 0 && (
                <g opacity={clip}>
                  <line x1={KX0} y1={yCeil} x2={KX1} y2={yCeil} stroke={INK} strokeWidth={2.5} strokeDasharray="12 8" />
                  <Label x={KX1 + 30} y={yCeil + 10} size={28} color={INK} anchor="start" weight={700}>
                    clipping: cap the size
                  </Label>
                </g>
              )}
            </g>
          );
        })()}
      <Label x={KX1 + 30} y={ky(Math.pow(1.1, T)) + 10} size={30} color={PLAIN} anchor="start" weight={700} o={s.get(scene.hiLbl)}>
        above 1: explodes
      </Label>
      <g opacity={s.get(scene.powLbl)}>
        <Label x={KX1 - 6} y={ky(Math.pow(0.9, T)) + 42} size={28} color={MEM_LIT} anchor="end" font={mono} o={clamp01(s.get(scene.lo) * 3 - 2)}>
          0.9²⁰ = 0.12
        </Label>
        <Label x={KX1 - 6} y={ky(Math.pow(1.1, T)) - 22} size={28} color={PLAIN} anchor="end" font={mono} o={s.get(scene.hi) * (1 - s.get(scene.clip))}>
          1.1²⁰ = 6.7
        </Label>
      </g>

      {/* ── line 8: twenty steps, 0.8% left; the escape routes ── */}
      <Label x={640} y={360} size={34} color={INK} weight={700} o={s.get(scene.left)}>
        twenty steps, 0.8% left
      </Label>
      {gates > 0 && (
        <g opacity={Math.min(1, gates * 1.5)}>
          <rect x={cellX(1) - 20} y={418} width={(cellX(T) - cellX(1) + 40) * gates} height={20} rx={10} fill={`url(#${UID}-belt)`} />
          {Array.from({ length: 24 }, (_, i) => {
            const x = cellX(1) + ((i * 44 + life * 30) % 1056) - 10;
            return x < cellX(1) - 10 + (cellX(T) - cellX(1) + 20) * gates ? <path key={i} d={`M${x},422 l6,6 l-6,6`} fill="none" stroke="#ffe0b8" strokeOpacity={0.6} strokeWidth={2} /> : null;
          })}
          <Lock x={640} y={396} s={34} color={MEM_LIT} o={clamp01(gates * 2 - 1)} />
          <Label x={cellX(1) - 20} y={404} size={36} color={MEM_LIT} anchor="start" weight={700}>
            gates
          </Label>
        </g>
      )}
      {attn > 0 && (
        <g>
          <path
            d={`M${cellX(T)},${CY2 - CR - 4} C${cellX(T) - 120},${40} ${cellX(1) + 120},${40} ${cellX(1)},${CY2 - CR - 4}`}
            fill="none"
            stroke={CLUE}
            strokeWidth={5}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${attn} 1`}
          />
          <Label x={640} y={76} size={36} color={CLUE} weight={700} o={clamp01(attn * 2)}>
            attention
          </Label>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;

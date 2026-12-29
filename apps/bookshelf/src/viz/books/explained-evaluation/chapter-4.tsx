// Evaluation, chapter 4: 2,000 reruns of a 100-question benchmark pile up; the better model loses 47% of them.
import { CanvasLayer, Camera, CAMERA_HOME, MathLabel, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER, AMBER_HI, ClaimCard, DIM, GREEN, HBracket, INK, MUTE, NIGHT, RED, Stamp, T, VIOLET, clamp, lerp, ramp, smooth,
  stagger,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-evaluation-4';

// ───────────── the simulation (our own example) ─────────────
const P_A = 0.7;
const P_B = 0.71;
const N_RUNS = 2000;
const rand = mulberry32(41);
const binom = (n: number, p: number, r: () => number): number => {
  let k = 0;
  for (let i = 0; i < n; i++) if (r() < p) k++;
  return k;
};
const RUNS_A: number[] = Array.from({ length: N_RUNS }, () => binom(100, P_A, rand));
const RUNS_B: number[] = Array.from({ length: N_RUNS }, () => binom(100, P_B, rand));
const B_LOSES: boolean[] = RUNS_B.map((b, i) => b <= RUNS_A[i]); // 46.8% of runs
const P_WORSE = B_LOSES.filter(Boolean).length / N_RUNS;

const N_BIG = 10000;
const N_RUNS_BIG = 240;
const rand2 = mulberry32(43);
const BIG_A: number[] = Array.from({ length: N_RUNS_BIG }, () => binom(N_BIG, P_A, rand2));
const BIG_B: number[] = Array.from({ length: N_RUNS_BIG }, () => binom(N_BIG, P_B, rand2));
const BIG_LOSES: boolean[] = BIG_B.map((b, i) => b <= BIG_A[i]); // 17 of 240
const P_WORSE_BIG = BIG_LOSES.filter(Boolean).length / N_RUNS_BIG;

// each run's place in its pile: how many earlier runs of the same model landed on the same score
function heights(scores: number[]): number[] {
  const seen = new Map<number, number>();
  return scores.map((s) => {
    const h = seen.get(s) ?? 0;
    seen.set(s, h + 1);
    return h;
  });
}
const H_A = heights(RUNS_A);
const H_B = heights(RUNS_B);
const MAX_SMALL = Math.max(...H_A, ...H_B) + 1;
const BIN_BIG = 0.1; // points
const binOf = (k: number) => Math.floor((k / 100 - 60) / BIN_BIG + 1e-9);
const HB_A = heights(BIG_A.map(binOf));
const HB_B = heights(BIG_B.map(binOf));
const MAX_BIG = Math.max(...HB_A, ...HB_B) + 1;

// ───────────── layout ─────────────
const AX0 = 90;
const AX1 = 1190;
const BASE = 470;
const PILE_H = 285;
const domain = (z: number) => [lerp(55, 67.5, z), lerp(85, 73.5, z)];
const hxAt = (z: number) => {
  const [lo, hi] = domain(z);
  return (s: number) => AX0 + ((s - lo) / (hi - lo)) * (AX1 - AX0);
};

const GRID = { x: 112, y: 150, pitch: 26, cell: 21 };
const runSquares = (r: number): Set<number> => {
  const order = Array.from({ length: 100 }, (_, i) => i);
  const rr = mulberry32(1000 + r);
  for (let i = 99; i > 0; i--) {
    const j = Math.floor(rr() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return new Set(order.slice(0, RUNS_A[r]));
};
const bigRand = mulberry32(77);
const BIG_GRID: boolean[] = Array.from({ length: N_BIG }, () => bigRand() < P_A);
const DEMO_RUNS = 5;

const CARD = { x: 1080, y: 118, s: 0.9 };
const PAIR = { x: 948, y: 322, n: 12, pitch: 24 };
const pairRand = mulberry32(91);
const PAIR_A = Array.from({ length: PAIR.n }, () => pairRand() < 0.7);
const PAIR_B = PAIR_A.map((a) => (pairRand() < 0.85 ? a : !a));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 644, y: 354, k: 1.02 }, { at: 0, dur: D, ease: ease.linear });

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

  // 0 — new 71, old 70: one point better. Better, or lucky?
  const axis = prog('axis', 0.05, 1.2, ease.draw);
  const pinNew = vis('pinNew', voice.on(0, 'seventy one') - 0.05, undefined, 0.6, 0.5, ease.pop);
  const pinOld = vis('pinOld', voice.on(0, 'seventy.') - 0.05, undefined, 0.6, 0.5, ease.pop);
  const card = vis('card', voice.on(0, 'One point') - 0.05, undefined, 0.6, 0.5, ease.pop);
  const lucky = vis('lucky', voice.on(0, 'better#2') - 0.05, voice.on(1, 'Each run') - 0.3, 0.5, 0.5);

  // 1 — 100 questions, each a coin flip; each run lands on a different score
  const tOutGrid = voice.end(2) + 0.3;
  const grid = vis('grid', voice.on(1, 'one hundred') - 0.05, tOutGrid, 0.6, 0.6);
  const coin = vis('coin', voice.on(1, 'coin-flip') - 0.05, tOutGrid, 0.5, 0.6);
  const demo = tl.channel('demo', 0);
  const tLand = voice.on(1, 'lands');
  for (let r = 0; r < DEMO_RUNS; r++) {
    tl.tween(demo, r + 1, { at: tLand + r * 0.72, dur: 0.6, ease: ease.move });
  }
  const oneRun = vis('oneRun', tLand - 0.05, voice.on(2, 'Two thousand') - 0.2, 0.5, 0.4);
  const example = vis('example', voice.on(1, 'one hundred') - 0.05, undefined, 0.5);

  // 2 — 2,000 runs of the old model pile up; true skill exactly 70%
  const pileA = prog('pileA', voice.on(2, 'Two thousand') - 0.05, voice.after(2, 'distribution') - voice.on(2, 'Two thousand'), ease.linear);
  const runsLabel = vis('runsLabel', voice.on(2, 'Two thousand') - 0.05, voice.at(3) - 0.2, 0.4, 0.4);
  const skillA = vis('skillA', voice.on(2, 'true skill') - 0.05, voice.end(3) + 0.3, 0.5, 0.5);
  const width = vis('width', voice.on(2, 'one hundred questions') - 0.1, voice.on(5, 'ten thousand') - 0.2, 0.8, 0.5, ease.draw);

  // 3 — 2,000 runs of the new model land almost on top; nine points wide, the gap is one
  const pileB = prog('pileB', voice.on(3, 'two thousand') - 0.05, voice.after(3, 'lands') - voice.on(3, 'two thousand'), ease.linear);
  const skillB = vis('skillB', voice.on(3, 'truly') - 0.05, voice.end(4) + 0.3, 0.5, 0.5);
  const glow = vis('glow', voice.on(3, 'almost') - 0.05, voice.end(3) + 0.3, 0.6, 0.6);
  const nine = vis('nine', voice.on(3, 'nine points') - 0.05, voice.on(5, 'ten thousand') - 0.2, 0.5, 0.5);
  const gap = vis('gap', voice.on(3, 'gap') - 0.05, voice.on(5, 'ten thousand') - 0.2, 0.5, 0.5);

  // 4 — in 47% of runs the better model scores worse or equal; a coin flip in a lab coat
  const tOut47 = voice.on(5, 'ten thousand') - 0.3;
  const loses = prog('loses', voice.on(4, 'forty seven') - 0.05, 1.0, ease.move);
  const pct = vis('pct', voice.on(4, 'forty seven') - 0.05, tOut47, 0.5, 0.5, ease.pop);
  const own = vis('own', voice.on(4, 'genuinely') - 0.05, tOut47, 0.5, 0.5);
  const worse = vis('worse', voice.on(4, 'scores') - 0.05, tOut47, 0.5, 0.5);
  const labcoat = vis('labcoat', voice.on(4, 'coin flip') - 0.05, tOut47, 0.6, 0.5, ease.pop);
  tl.set(loses, 0, tOut47 + 0.5);

  // 5 — 10,000 questions: the noise shrinks with √n, ten times less; the piles separate
  const big = vis('big', voice.on(5, 'ten thousand') - 0.05, voice.at(6) - 0.4, 0.7, 0.6);
  const squeeze = prog('squeeze', voice.on(5, 'noise') - 0.1, voice.after(5, 'less') - voice.on(5, 'noise') + 0.3, ease.move);
  const formula = vis('formula', voice.on(5, 'square root') - 0.05, voice.end(6) + 0.3, 0.6, 0.5);
  const noise = vis('noise', voice.on(5, 'ten times') - 0.1, voice.end(6) + 0.3, 0.5, 0.5, ease.pop);
  const zoom = prog('zoom', voice.on(5, 'piles') - 0.1, 1.5, ease.move);

  // 6 — now the better model wins more than nine runs in ten
  const losesBig = prog('losesBig', voice.on(6, 'wins') - 0.05, 0.8, ease.move);
  const win = vis('win', voice.on(6, 'wins') - 0.05, undefined, 0.5, 0.5, ease.pop);
  const lose = vis('lose', voice.on(6, 'ten,') - 0.05, undefined, 0.5, 0.5);
  const own2 = vis('own2', voice.on(6, 'each on') - 0.05, voice.at(7) + 0.2, 0.5, 0.5);
  const evidence = vis('evidence', voice.on(6, 'evidence') - 0.1, undefined, 0.5);

  // 7 — how wide is the bell? same questions → test the difference; +1: not yet shown
  const bell = vis('bell', voice.on(7, 'how wide') - 0.05, undefined, 0.7, 0.5, ease.draw);
  const pair = prog('pair', voice.on(7, 'same questions') - 0.1, 1.2, ease.move);
  const diff = vis('diff', voice.on(7, 'test') - 0.05, undefined, 0.5);
  const tighter = vis('tighter', voice.on(7, 'usually') - 0.05, undefined, 0.5);
  const shown = vis('shown', voice.on(7, 'not yet') - 0.1, undefined, 0.5, 0.5, ease.pop);

  return {
    tl, cam, life, axis, pinNew, pinOld, card, lucky, grid, coin, demo, oneRun, example, pileA, runsLabel, skillA, width,
    pileB, skillB, glow, nine, gap, loses, pct, own, worse, labcoat, big, squeeze, formula, noise, zoom, losesBig, win, lose,
    own2, evidence, bell, pair, diff, tighter, shown,
  };
}
const scene = buildScene();

function drawPiles(ctx: CanvasRenderingContext2D, s: SceneState) {
  const z = smooth(s.get(scene.zoom));
  const hx = hxAt(z);
  const sq = smooth(s.get(scene.squeeze));
  const glow = s.get(scene.glow);
  // the 100-question piles: they sink away as the 10,000-question ones rise
  const small = 1 - sq;
  if (small > 0.01) {
    const nA = Math.max(Math.floor(s.get(scene.demo)), Math.floor(s.get(scene.pileA) * N_RUNS));
    const nB = Math.floor(s.get(scene.pileB) * N_RUNS);
    const loses = s.get(scene.loses);
    const pitch = (PILE_H / MAX_SMALL) * small;
    const w = 14;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = AMBER;
    for (let i = 0; i < nA; i++) {
      const x = hx(RUNS_A[i]);
      ctx.fillRect(x - w - 1, BASE - (H_A[i] + 1) * pitch, w, Math.max(0.6, pitch - 0.35));
    }
    for (let i = 0; i < nB; i++) {
      const x = hx(RUNS_B[i]);
      const red = B_LOSES[i] && (i / N_RUNS) < loses * 1.0001;
      ctx.fillStyle = red ? RED : VIOLET;
      ctx.fillRect(x + 1, BASE - (H_B[i] + 1) * pitch, w, Math.max(0.6, pitch - 0.35));
    }
    if (glow > 0.01) {
      const grd = ctx.createRadialGradient(hx(70.5), BASE - 140, 10, hx(70.5), BASE - 140, 240);
      grd.addColorStop(0, `rgba(255,255,255,${0.16 * glow})`);
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = grd;
      ctx.fillRect(hx(70.5) - 240, BASE - 380, 480, 380);
    }
  }
  // the 10,000-question piles
  if (sq > 0.01) {
    const pitch = (PILE_H / MAX_BIG) * sq;
    const bw = Math.abs(hx(60 + BIN_BIG) - hx(60));
    const w = Math.max(1.2, bw / 2 - 1);
    const losesBig = s.get(scene.losesBig);
    ctx.globalAlpha = 0.92;
    for (let i = 0; i < N_RUNS_BIG; i++) {
      const b = binOf(BIG_A[i]);
      const x = hx(60 + b * BIN_BIG);
      ctx.fillStyle = AMBER;
      ctx.fillRect(x, BASE - (HB_A[i] + 1) * pitch, w, Math.max(0.6, pitch - 1.2 * sq));
    }
    for (let i = 0; i < N_RUNS_BIG; i++) {
      const b = binOf(BIG_B[i]);
      const x = hx(60 + b * BIN_BIG) + bw / 2;
      ctx.fillStyle = BIG_LOSES[i] && losesBig > i / N_RUNS_BIG ? RED : VIOLET;
      ctx.fillRect(x, BASE - (HB_B[i] + 1) * pitch, w, Math.max(0.6, pitch - 1.2 * sq));
    }
  }
  // the 10,000-question grid
  const big = s.get(scene.big);
  if (big > 0.01) {
    ctx.globalAlpha = big;
    const p = 2.6;
    for (let i = 0; i < N_BIG; i++) {
      const cx = i % 100;
      const cy = Math.floor(i / 100);
      ctx.fillStyle = BIG_GRID[i] ? AMBER : '#2a3346';
      ctx.fillRect(GRID.x + cx * p, GRID.y + cy * p, p - 0.5, p - 0.5);
    }
  }
  ctx.globalAlpha = 1;
}

function LabCoatCoin({ x, y, u }: { x: number; y: number; u: number }) {
  if (u < 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${lerp(0.4, 1, u)}) rotate(${lerp(-30, 0, u)})`} opacity={clamp(u * 1.5)}>
      <path d="M-46 56 L-30 6 L0 34 L30 6 L46 56 Z" fill="#e2e8f0" stroke={NIGHT} strokeWidth={2} />
      <path d="M-30 6 L-12 52 M30 6 L12 52" stroke="#94a3b8" strokeWidth={2.5} />
      <circle r={36} fill="#b7791f" stroke={AMBER_HI} strokeWidth={4} />
      <circle r={27} fill="none" stroke={AMBER_HI} strokeWidth={1.5} opacity={0.7} />
      <path d="M-4 -14 h8 v10 h10 v8 h-10 v10 h-8 v-10 h-10 v-8 h10 z" fill={AMBER_HI} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const S = scene;
  const t = g(S.life) * voice.duration;
  const z = smooth(g(S.zoom));
  const hx = hxAt(z);
  const axis = g(S.axis);
  const demo = g(S.demo);
  const nA = Math.max(Math.floor(demo), Math.floor(g(S.pileA) * N_RUNS));
  // which run the grid shows: during the demo the one about to land; while piling, the latest
  const gridRun = Math.min(N_RUNS - 1, g(S.pileA) > 0 ? nA : Math.min(DEMO_RUNS - 1, Math.floor(demo)));
  const filled = runSquares(gridRun);
  const frac = demo - Math.floor(demo);
  const dropping = demo > 0 && demo < DEMO_RUNS && frac > 0.02 && g(S.pileA) === 0;
  const dropRun = Math.floor(demo);
  const sq = smooth(g(S.squeeze));
  const sigma = lerp(4.6, 0.46, sq);
  const ticksSmall = [60, 70, 80];
  const ticksBig = [69, 70, 71, 72];
  const pinTop = 150;
  const xOld = hx(70);
  const xNew = hx(71);

  return (
    <Camera {...g(S.cam)}>
      {/* the score axis */}
      <line x1={AX0} y1={BASE} x2={lerp(AX0, AX1, axis)} y2={BASE} stroke={MUTE} strokeWidth={2.5} />
      {ticksSmall.map((v) => (
        <g key={`s${v}`} opacity={axis * (1 - ramp(z, 0, 0.5))}>
          <line x1={hx(v)} y1={BASE} x2={hx(v)} y2={BASE + 8} stroke={MUTE} strokeWidth={2} />
          <T x={hx(v)} y={BASE + 34} size={22} color={MUTE} anchor="middle">{v}</T>
        </g>
      ))}
      {ticksBig.map((v) => (
        <g key={`b${v}`} opacity={ramp(z, 0.5, 1)}>
          <line x1={hx(v)} y1={BASE} x2={hx(v)} y2={BASE + 8} stroke={MUTE} strokeWidth={2} />
          <T x={hx(v)} y={BASE + 34} size={22} color={MUTE} anchor="middle">{v}</T>
        </g>
      ))}
      <T x={AX1} y={BASE - 14} size={22} color={MUTE} anchor="end" o={axis * (1 - g(S.grid)) * (1 - g(S.pair))}>score →</T>

      <CanvasLayer state={s} draw={drawPiles} />

      {/* the two headline scores, which are also the true skills */}
      {g(S.pinOld) > 0.01 && (
        <g opacity={g(S.pinOld)}>
          <line x1={xOld} y1={BASE} x2={xOld} y2={pinTop} stroke={AMBER} strokeWidth={3} strokeDasharray="7 6" />
          <T x={xOld - 12} y={pinTop + 10} size={40} color={AMBER} anchor="end" weight={800}>old 70</T>
          <T x={xOld - 12} y={pinTop + 40} size={22} color={AMBER_HI} anchor="end" o={g(S.skillA)}>true skill 70%</T>
        </g>
      )}
      {g(S.pinNew) > 0.01 && (
        <g opacity={g(S.pinNew)}>
          <line x1={xNew} y1={BASE} x2={xNew} y2={pinTop} stroke={VIOLET} strokeWidth={3} strokeDasharray="7 6" />
          <T x={xNew + 12} y={pinTop + 10} size={40} color={VIOLET} weight={800}>new 71</T>
          <T x={xNew + 12} y={pinTop + 40} size={22} color={VIOLET} o={g(S.skillB)}>true skill 71%</T>
        </g>
      )}
      {g(S.lucky) > 0.01 && (
        <g opacity={g(S.lucky)}>
          <T x={(xOld + xNew) / 2} y={96} size={38} color={INK} anchor="middle" weight={700}>better, or lucky?</T>
          <circle cx={(xOld + xNew) / 2} cy={pinTop - 14} r={16 + 4 * Math.sin(t * 6)} fill="none" stroke={INK} strokeWidth={2.5} />
          <T x={(xOld + xNew) / 2} y={pinTop - 5} size={24} color={INK} anchor="middle" weight={800} halo={false}>?</T>
        </g>
      )}
      {g(S.gap) > 0.01 && (
        <g opacity={g(S.gap)}>
          <HBracket x0={xOld} x1={xNew} y={pinTop - 12} dir={1} color={INK} w={3} />
          <T x={(xOld + xNew) / 2} y={pinTop - 30} size={26} color={INK} anchor="middle" weight={700}>gap: 1 point</T>
        </g>
      )}

      {/* the width of the bell */}
      {g(S.width) > 0.01 && (() => {
        const y = BASE - 0.55 * PILE_H;
        const x0 = hx(70 - 4.6);
        const x1 = lerp(x0, hx(70 + 4.6), smooth(g(S.width)));
        return (
          <g>
            <line x1={x0} y1={y} x2={x1} y2={y} stroke={INK} strokeWidth={3} />
            <line x1={x0} y1={y - 12} x2={x0} y2={y + 12} stroke={INK} strokeWidth={3} />
            <line x1={x1} y1={y - 12} x2={x1} y2={y + 12} stroke={INK} strokeWidth={3} />
            <T x={hx(70 + 4.6) + 14} y={y - 6} size={26} color={INK} weight={700} o={g(S.nine)}>middle two-thirds</T>
            <T x={hx(70 + 4.6) + 14} y={y + 24} size={26} color={INK} o={g(S.nine)}>of runs ≈ 9 points</T>
          </g>
        );
      })()}

      {/* a hundred questions, a coin flip each */}
      {g(S.grid) > 0.01 && (
        <g opacity={g(S.grid) * (1 - g(S.big))}>
          <T x={GRID.x} y={GRID.y - 18} size={28} color={INK} weight={700}>100 questions</T>
          {Array.from({ length: 100 }, (_, i) => {
            const cx = i % 10;
            const cy = Math.floor(i / 10);
            const on = filled.has(i);
            return (
              <rect key={i} x={GRID.x + cx * GRID.pitch} y={GRID.y + cy * GRID.pitch} width={GRID.cell} height={GRID.cell} rx={4}
                fill={on ? AMBER : 'none'} stroke={on ? AMBER : DIM} strokeWidth={1.5} opacity={on ? 0.9 : 0.8} />
            );
          })}
          <T x={GRID.x} y={GRID.y + 10 * GRID.pitch + 26} size={24} color={MUTE} o={g(S.coin)}>a coin flip each</T>
          <T x={GRID.x + 10 * GRID.pitch + 18} y={GRID.y + 70} size={48} color={AMBER} weight={800} o={g(S.oneRun) + g(S.runsLabel)}>
            {RUNS_A[gridRun]}
          </T>
          <T x={GRID.x + 10 * GRID.pitch + 18} y={GRID.y + 104} size={22} color={MUTE} o={g(S.oneRun)}>one run =</T>
          <T x={GRID.x + 10 * GRID.pitch + 18} y={GRID.y + 130} size={22} color={MUTE} o={g(S.oneRun)}>one score</T>
          <T x={GRID.x + 10 * GRID.pitch + 18} y={GRID.y + 104} size={22} color={MUTE} o={g(S.runsLabel)}>runs:</T>
          <T x={GRID.x + 10 * GRID.pitch + 18} y={GRID.y + 136} size={30} color={INK} weight={700} o={g(S.runsLabel)}>
            {nA.toLocaleString('en-US')}
          </T>
        </g>
      )}
      {dropping && (() => {
        const u = smooth(frac);
        const x0 = GRID.x + 5 * GRID.pitch;
        const y0 = GRID.y + 10 * GRID.pitch;
        const x1 = hx(RUNS_A[dropRun]) - 8;
        const y1 = BASE - (H_A[dropRun] + 1) * (PILE_H / MAX_SMALL);
        return <circle cx={lerp(x0, x1, u)} cy={lerp(y0, y1, u) - Math.sin(u * Math.PI) * 60} r={8} fill={AMBER} stroke={NIGHT} strokeWidth={2} />;
      })()}
      {g(S.big) > 0.01 && (
        <g opacity={g(S.big)}>
          <T x={GRID.x} y={GRID.y - 18} size={28} color={INK} weight={700}>10,000 questions</T>
        </g>
      )}

      {/* 47% */}
      {g(S.pct) > 0.01 && (
        <g opacity={g(S.pct)}>
          <T x={100} y={214} size={110} color={RED} weight={800}>{`${Math.round(P_WORSE * 100)}%`}</T>
          <T x={100} y={252} size={26} color={INK}>of runs, the better model</T>
          <T x={100} y={284} size={26} color={RED} weight={700} o={g(S.worse)}>scores worse or equal</T>
          <T x={100} y={318} size={22} color={MUTE} o={g(S.own)}>each on its own fresh questions</T>
        </g>
      )}
      <LabCoatCoin x={380} y={150} u={g(S.labcoat)} />

      {/* √n */}
      {g(S.formula) > 0.01 && (
        <MathLabel tex={'\\sigma = \\sqrt{p(1-p)/n}'} x={1076} y={252} fontSize={30} color={INK} opacity={g(S.formula)} />
      )}
      {g(S.noise) > 0.01 && (
        <g opacity={g(S.noise)}>
          <circle cx={930} cy={338} r={32} fill="#1a2234" stroke={AMBER} strokeWidth={3} />
          <T x={930} y={348} size={26} color={AMBER} anchor="middle" weight={800}>÷10</T>
          <T x={980} y={330} size={24} color={MUTE}>noise, points</T>
          <T x={980} y={370} size={36} color={INK} weight={800}>{`4.6 → ${sigma.toFixed(sq > 0.98 ? 2 : 1)}`}</T>
        </g>
      )}

      {/* wins 93% */}
      {g(S.win) > 0.01 && (
        <g opacity={g(S.win)}>
          <T x={100} y={214} size={110} color={GREEN} weight={800}>{`${Math.round((1 - P_WORSE_BIG) * 100)}%`}</T>
          <T x={100} y={252} size={26} color={INK}>of 240 runs, the better model wins</T>
          <T x={100} y={290} size={30} color={RED} weight={700} o={g(S.lose)}>{`loses ${Math.round(P_WORSE_BIG * 100)}%`}</T>
          <T x={100} y={326} size={22} color={MUTE} o={g(S.own2)}>each model on its own fresh questions</T>
          <T x={100} y={326} size={22} color={MUTE} o={g(S.evidence) * (1 - g(S.own2))}>same models, 100× more questions</T>
        </g>
      )}

      {/* how wide is the bell? */}
      {g(S.bell) > 0.01 && (() => {
        const y = 250;
        const a = hx(71 - 0.46);
        const b = hx(71 + 0.46);
        return (
          <g opacity={g(S.bell)}>
            <line x1={a} y1={y} x2={b} y2={y} stroke={INK} strokeWidth={3} />
            <line x1={a} y1={y - 10} x2={a} y2={y + 10} stroke={INK} strokeWidth={3} />
            <line x1={b} y1={y - 10} x2={b} y2={y + 10} stroke={INK} strokeWidth={3} />
            <T x={b + 12} y={y + 9} size={26} color={INK} weight={700}>how wide?</T>
          </g>
        );
      })()}

      {/* same questions: test the difference */}
      {g(S.pair) > 0.01 && (
        <g opacity={clamp(g(S.pair) * 2)}>
          <T x={PAIR.x} y={PAIR.y - 22} size={26} color={INK} weight={700}>same questions</T>
          {PAIR_A.map((a, i) => {
            const u = smooth(stagger(g(S.pair), i, PAIR.n, 4));
            const x = PAIR.x + i * PAIR.pitch;
            const b = PAIR_B[i];
            return (
              <g key={i}>
                <rect x={x} y={PAIR.y} width={18} height={18} rx={3} fill={a ? AMBER : 'none'} stroke={AMBER} strokeWidth={1.5} />
                <line x1={x + 9} y1={PAIR.y + 20} x2={x + 9} y2={PAIR.y + 20 + 16 * u} stroke={a === b ? DIM : INK} strokeWidth={2} />
                <rect x={x} y={PAIR.y + 38} width={18} height={18} rx={3} fill={b ? VIOLET : 'none'} stroke={VIOLET} strokeWidth={1.5} opacity={u} />
              </g>
            );
          })}
          <T x={PAIR.x} y={PAIR.y + 92} size={24} color={INK} o={g(S.diff)}>→ test the difference</T>
          <T x={PAIR.x} y={PAIR.y + 122} size={24} color={GREEN} weight={700} o={g(S.tighter)}>usually tighter</T>
        </g>
      )}

      {/* the claim */}
      <ClaimCard id={ID} x={CARD.x} y={CARD.y} s={CARD.s * lerp(0.7, 1, g(S.card))} o={g(S.card)} />
      <T x={CARD.x} y={CARD.y + 100} size={22} color={MUTE} anchor="middle" o={g(S.example) * (1 - g(S.shown))}>our own example</T>
      <Stamp x={CARD.x} y={CARD.y + 76} text="not yet shown" u={g(S.shown)} size={26} rot={-7} color={RED} />
    </Camera>
  );
}

export const vizScene = () => scene;

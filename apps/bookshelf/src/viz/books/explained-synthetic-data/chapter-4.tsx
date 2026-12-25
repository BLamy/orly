// Synthetic Data, chapter 4: a grid of 300 problems, cold to warm; round after round only verified
// successes are kept, the warm front eats from the easy corner toward the hard one: 36.6% to 82.7%.
import type { ReactElement } from 'react';
import { interpolateRgb, scaleLinear } from 'd3';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import { BOOK, CastDefs, Check, Cross, FILTER, Gate, INK, KEPT, MODEL, MiniBell, QUIET, Tag, Txt, clamp, lerp, smooth } from './cast';

const voice = voiceTrack(recording);
const CH = 4;
const id = (s: string) => `${BOOK}-${CH}-${s}`;

// ---- the toy, as the old scene ran it: 300 problems, 4 attempts a round, a keeper moves its chance 35% of the way to 1
const NP = 300;
const ROUNDS = 6;
const P0: number[] = (() => {
  const rand = mulberry32(7);
  const p: number[] = [];
  for (let i = 0; i < NP; i++) {
    const u = rand();
    p.push(u < 0.2 ? 0.6 + 0.3 * rand() : u < 0.55 ? 0.25 + 0.35 * rand() : u < 0.85 ? 0.05 + 0.2 * rand() : 0.005 + 0.01 * rand());
  }
  return p;
})();
interface Round {
  p: number[];
  kept: boolean[];
  tries: boolean[][]; // the attempts actually drawn: stop at the first success
  acc: number;
  keptFrac: number;
}
const HIST: Round[] = (() => {
  const r2 = mulberry32(45);
  let p = [...P0];
  const out: Round[] = [{ p: [...p], kept: p.map(() => false), tries: p.map(() => []), acc: p.reduce((a, b) => a + b, 0) / NP, keptFrac: 0 }];
  for (let r = 1; r <= ROUNDS; r++) {
    const kept: boolean[] = [];
    const tries: boolean[][] = [];
    p = p.map((pi) => {
      const t: boolean[] = [];
      let found = false;
      for (let j = 0; j < 4; j++) {
        const ok = r2() < pi;
        t.push(ok);
        if (ok) {
          found = true;
          break;
        }
      }
      kept.push(found);
      tries.push(t);
      return found ? pi + 0.35 * (1 - pi) : pi;
    });
    out.push({ p: [...p], kept, tries, acc: p.reduce((a, b) => a + b, 0) / NP, keptFrac: kept.filter(Boolean).length / NP });
  }
  return out;
})();
const EVER = P0.map((_, i) => HIST.some((h) => h.kept[i]));
const STUCK = P0.map((_, i) => HIST[ROUNDS].p[i] < 0.05); // 29 of them, none ever kept
const LENS = P0.findIndex((x, i) => x > 0.04 && x < 0.12 && !HIST[1].kept[i] && HIST[2].kept[i]);

// ---- the grid: easiest problem in the top-left corner, hardest in the bottom-right
const COLS = 20;
const ROWS = 15;
const PITCH = 27;
const TS = 23;
const GX = 88;
const GY = 84;
const CELLS = (() => {
  const cells: { c: number; r: number }[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push({ c, r });
  return cells.sort((a, b) => a.c + a.r - (b.c + b.r) || a.r - b.r);
})();
const BY_EASE = P0.map((_, i) => i).sort((a, b) => P0[b] - P0[a]);
const CELL_OF: { x: number; y: number; d: number }[] = new Array(NP);
BY_EASE.forEach((pi, k) => {
  const { c, r } = CELLS[k];
  CELL_OF[pi] = { x: GX + c * PITCH, y: GY + r * PITCH, d: (c + r) / (COLS - 1 + ROWS - 1) };
});
const GRID_R = GX + COLS * PITCH - (PITCH - TS);
const GRID_B = GY + ROWS * PITCH - (PITCH - TS);

// cold blue to warm
const heat = scaleLinear<string>()
  .domain([0, 0.08, 0.3, 0.55, 0.8, 1])
  .range(['#101d45', '#1e3f94', '#3f78cc', '#c8925a', '#f2a93b', '#ffd66e'])
  .interpolate(interpolateRgb)
  .clamp(true);
const GREY = '#283044';
const numColor = scaleLinear<string>().domain([0.3, 0.85]).range(['#8fb4ff', '#ffd66e']).interpolate(interpolateRgb).clamp(true);

// the outline of the near-impossible corner: the 45 hardest cells
const CORNER = (() => {
  const hard = new Set(BY_EASE.slice(NP - 45));
  const colTop: number[] = new Array(COLS).fill(ROWS);
  hard.forEach((pi) => {
    const c = Math.round((CELL_OF[pi].x - GX) / PITCH);
    const r = Math.round((CELL_OF[pi].y - GY) / PITCH);
    colTop[c] = Math.min(colTop[c], r);
  });
  const pad = 4;
  let d = '';
  let started = false;
  for (let c = 0; c < COLS; c++) {
    if (colTop[c] >= ROWS) continue;
    const x0 = GX + c * PITCH - pad;
    const x1 = GX + c * PITCH + TS + pad;
    const y = GY + colTop[c] * PITCH - pad;
    d += `${started ? 'L' : 'M'}${x0} ${y}L${x1} ${y}`;
    started = true;
  }
  d += `L${GRID_R + 4} ${GRID_B + 4}`;
  const firstC = colTop.findIndex((v) => v < ROWS);
  d += `L${GX + firstC * PITCH - 4} ${GRID_B + 4}Z`;
  return d;
})();

// the opening loop's chains: from a few easy tiles to the gate
const CHAINS = BY_EASE.slice(0, 40)
  .filter((_, k) => k % 6 === 1)
  .slice(0, 6)
  .map((pi, k) => ({ pi, ok: k !== 2 && k !== 4, tx: 860 + k * 34 }));
const GATE = { x0: 800, x1: 1080, y: 300 };
const MODEL_AT = { x: 940, y: 455 };

// text stripes of the wall
const WALL = (() => {
  const r = mulberry32(31);
  const out: { x: number; y: number; w: number }[] = [];
  for (let y = 70; y < 500; y += 22) {
    let x = 1142;
    while (x < 1224) {
      const w = 10 + r() * 34;
      if (x + w > 1226) break;
      out.push({ x, y, w });
      x += w + 6;
    }
  }
  return out;
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const T = tl.channel('T', 0);
  tl.tween(T, D, { at: 0, dur: D, ease: ease.linear });
  const n = (name: string, v = 0) => tl.channel(name, v);

  // line 0: the loop
  const grid = n('grid');
  tl.tween(grid, 1, { at: 0, dur: 0.9, ease: ease.enter });
  const chains = n('chains');
  tl.tween(chains, 1, { at: voice.on(0, 'sample'), dur: voice.on(0, 'verifier') - voice.on(0, 'sample'), ease: ease.linear });
  const verdict = n('verdict');
  tl.tween(verdict, 1, { at: voice.on(0, 'verifier'), dur: 0.8, ease: ease.move });
  const train = n('train');
  tl.tween(train, 1, { at: voice.on(0, 'train'), dur: 1.0, ease: ease.move });
  const again = n('again');
  tl.tween(again, 1, { at: voice.on(0, 'go'), dur: 0.9, ease: ease.draw });
  const w = [n('w0'), n('w1'), n('w2'), n('w3')];
  tl.tween(w[0], 1, { at: voice.on(0, 'sample'), dur: 0.4, ease: ease.enter });
  tl.tween(w[1], 1, { at: voice.on(0, 'verifier'), dur: 0.4, ease: ease.enter });
  tl.tween(w[2], 1, { at: voice.on(0, 'keep'), dur: 0.4, ease: ease.enter });
  tl.tween(w[3], 1, { at: voice.on(0, 'train'), dur: 0.4, ease: ease.enter });
  const loopOut = n('loopOut');
  tl.tween(loopOut, 1, { at: voice.end(0) + 0.4, dur: 0.6, ease: ease.move });

  // line 1: colors, the legend, the starting accuracy, the dark corner
  const named = n('named');
  tl.tween(named, 1, { at: voice.on(1, 'three'), dur: 0.5, ease: ease.enter });
  const color = n('color');
  tl.tween(color, 1, { at: voice.on(1, 'colored'), dur: 1.4, ease: ease.linear });
  const never = n('never');
  tl.tween(never, 1, { at: voice.on(1, 'almost'), dur: 0.5, ease: ease.enter });
  const usually = n('usually');
  tl.tween(usually, 1, { at: voice.on(1, 'warm'), dur: 0.5, ease: ease.enter });
  const accOn = n('accOn');
  tl.tween(accOn, 1, { at: voice.on(1, 'accuracy'), dur: 0.5, ease: ease.enter });
  const startNum = n('startNum');
  tl.tween(startNum, 1, { at: voice.on(1, 'thirty') - 0.05, dur: 0.5, ease: ease.pop });
  const corner = n('corner');
  tl.tween(corner, 1, { at: voice.on(1, 'near-impossible'), dur: 0.9, ease: ease.draw });
  tl.tween(corner, 0, { at: voice.end(1) + 1.2, dur: 0.6, ease: ease.move });

  // line 2: round one
  const r1 = n('r1');
  tl.tween(r1, 1, { at: voice.on(2, 'round'), dur: 0.5, ease: ease.enter });
  const sweep = n('sweep');
  tl.tween(sweep, 1, { at: voice.on(2, 'four'), dur: voice.on(2, 'sixty') - voice.on(2, 'four') - 0.3, ease: ease.linear });
  const attOut = n('attOut');
  tl.tween(attOut, 1, { at: voice.on(2, 'sixty'), dur: 0.5, ease: ease.move });
  const legendOut = n('legendOut');
  tl.tween(legendOut, 1, { at: voice.on(2, 'round'), dur: 0.5, ease: ease.move });
  const ring1 = n('ring1');
  tl.tween(ring1, 1, { at: voice.on(2, 'sixty'), dur: 0.6, ease: ease.enter });
  const kept68 = n('kept68');
  tl.tween(kept68, 1, { at: voice.on(2, 'sixty'), dur: 0.5, ease: ease.pop });
  const R = n('R');
  tl.tween(R, 1, { at: voice.on(2, 'watch'), dur: 1.3, ease: ease.linear });
  tl.tween(ring1, 0, { at: voice.on(2, 'watch') + 1.4, dur: 0.5, ease: ease.move });

  // line 3: the curriculum effect
  const lens = n('lens');
  tl.tween(lens, 1, { at: voice.on(3, 'barely'), dur: 0.6, ease: ease.move });
  tl.tween(R, 2, { at: voice.on(3, 'sometimes'), dur: 1.4, ease: ease.linear });
  tl.tween(lens, 0, { at: voice.on(3, 'frontier') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(R, 3, { at: voice.on(3, 'frontier'), dur: voice.end(3) - voice.on(3, 'frontier'), ease: ease.linear });
  tl.tween(r1, 0, { at: voice.at(4) - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(kept68, 0, { at: voice.at(4) - 0.1, dur: 0.4, ease: ease.move });

  // line 4: six rounds
  const six = n('six');
  tl.tween(six, 1, { at: voice.on(4, 'six'), dur: 0.5, ease: ease.enter });
  tl.tween(R, ROUNDS, { at: voice.on(4, 'six') + 0.3, dur: voice.on(4, 'eighty') - voice.on(4, 'six') - 0.3, ease: ease.linear });
  const sim = n('sim');
  tl.tween(sim, 1, { at: voice.on(4, 'simulated'), dur: 0.5, ease: ease.enter });
  const lit = n('lit');
  tl.tween(lit, 1, { at: voice.on(4, 'verified'), dur: 0.4, ease: ease.enter });
  tl.tween(lit, 0, { at: voice.end(4) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(six, 0, { at: voice.end(4) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(sim, 0, { at: voice.end(4) + 0.3, dur: 0.5, ease: ease.move });

  // line 5: the fine print
  const stuck = n('stuck');
  tl.tween(stuck, 1, { at: voice.on(5, 'twenty'), dur: 0.6, ease: ease.enter });
  const zero = n('zero');
  tl.tween(zero, 1, { at: voice.on(5, 'never'), dur: 0.5, ease: ease.enter });
  const amplify = n('amplify');
  tl.tween(amplify, 1, { at: voice.on(5, 'amplifies'), dur: 0.5, ease: ease.enter });
  tl.tween(amplify, 0, { at: voice.on(5, 'paper') - 0.2, dur: 0.6, ease: ease.move });
  const dim = n('dim');
  tl.tween(dim, 1, { at: voice.on(5, 'doesn’t') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(dim, 0, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.move });
  const hints = n('hints');
  tl.tween(hints, 1, { at: voice.on(5, 'paper'), dur: 0.5, ease: ease.enter });
  const l5Out = n('l5Out');
  tl.tween(l5Out, 1, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.move });

  // line 6: ways to push the frontier
  const ways = n('ways');
  tl.tween(ways, 1, { at: voice.on(6, 'some'), dur: 0.5, ease: ease.enter });
  const way = [n('way0'), n('way1'), n('way2')];
  tl.tween(way[0], 1, { at: voice.on(6, 'harder'), dur: 0.6, ease: ease.enter });
  tl.tween(way[1], 1, { at: voice.on(6, 'search'), dur: 0.6, ease: ease.enter });
  tl.tween(way[2], 1, { at: voice.on(6, 'fresh'), dur: 1.0, ease: ease.move });
  const glow29 = n('glow29');
  tl.tween(glow29, 1, { at: voice.on(6, 'frontier'), dur: 0.6, ease: ease.enter });
  tl.tween(glow29, 0, { at: voice.end(6) + 0.3, dur: 0.6, ease: ease.move });
  const l6Out = n('l6Out');
  tl.tween(l6Out, 1, { at: voice.end(6) + 0.3, dur: 0.5, ease: ease.move });

  // line 7: the four words, the gate, the wall
  const v = [n('v0'), n('v1'), n('v2'), n('v3')];
  tl.tween(v[0], 1, { at: voice.on(7, 'generate'), dur: 0.4, ease: ease.enter });
  tl.tween(v[1], 1, { at: voice.on(7, 'verify'), dur: 0.4, ease: ease.enter });
  tl.tween(v[2], 1, { at: voice.on(7, 'keep'), dur: 0.4, ease: ease.enter });
  tl.tween(v[3], 1, { at: voice.on(7, 'retrain'), dur: 0.4, ease: ease.enter });
  const gate = n('gate');
  tl.tween(gate, 1, { at: voice.on(7, 'check'), dur: 0.8, ease: ease.move });
  const wall = n('wall');
  tl.tween(wall, 1, { at: voice.on(7, 'wall'), dur: 0.9, ease: ease.move });

  return {
    tl, T, named, grid, chains, verdict, train, again, w, loopOut, color, never, usually, accOn, startNum, corner, r1, sweep,
    ring1, kept68, R, attOut, legendOut, lens, six, sim, lit, stuck, zero, amplify, dim, hints, l5Out, ways, way, glow29, l6Out, v, gate, wall,
  };
}
const scene = buildScene();

/** A tile's chance at round value R, with each round's change sweeping from the easy corner to the hard one. */
const WAVE = 0.9;
function local(Rv: number, d: number) {
  const r = Math.max(1, Math.ceil(Rv - 1e-9));
  const u = clamp((Rv - (r - 1)) * (1 + WAVE) - WAVE * d);
  return { r, u };
}
function pAt(i: number, Rv: number) {
  if (Rv <= 0) return P0[i];
  const { r, u } = local(Rv, CELL_OF[i].d);
  return lerp(HIST[r - 1].p[i], HIST[r].p[i], smooth(u));
}
function accAt(Rv: number) {
  const r = Math.max(1, Math.ceil(Rv - 1e-9));
  const f = clamp(Rv - (r - 1));
  return lerp(HIST[r - 1].acc, HIST[r].acc, Rv <= 0 ? 0 : f);
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.T);
  const grid = s.get(scene.grid);
  const color = s.get(scene.color);
  const Rv = s.get(scene.R);
  const sweep = s.get(scene.sweep);
  const ring1 = s.get(scene.ring1);
  const lit = s.get(scene.lit);
  const stuck = s.get(scene.stuck);
  const amplify = s.get(scene.amplify);
  const dim = s.get(scene.dim);
  const glow29 = s.get(scene.glow29);
  const loopOut = s.get(scene.loopOut);
  const l5Out = s.get(scene.l5Out);
  const acc = accAt(Rv);
  const shownRound = Rv <= 0 ? 0 : Math.max(1, Math.ceil(Rv - 0.02));

  const tiles = P0.map((_, i) => {
    const cell = CELL_OF[i];
    const appear = clamp(grid * 1.8 - cell.d * 0.8);
    if (appear <= 0) return null;
    const ci = clamp(color * 1.7 - cell.d * 0.7);
    const p = pAt(i, Rv);
    const base = ci >= 1 ? heat(p) : interpolateRgb(GREY, heat(p))(ci);
    // rings: round 1's keepers, the current round's keepers as its wave passes, every keeper at "verified"
    let ringG = 0;
    if (HIST[1].kept[i]) ringG = Math.max(ringG, ring1);
    if (Rv > 0) {
      const { r, u } = local(Rv, cell.d);
      if (HIST[r].kept[i] && u > 0 && u < 1) ringG = Math.max(ringG, Math.sin(Math.PI * u));
    }
    if (EVER[i]) ringG = Math.max(ringG, lit);
    const isStuck = STUCK[i];
    const ringR = isStuck ? stuck : 0;
    let op = appear;
    if (isStuck && dim > 0) op *= 1 - 0.45 * dim;
    const bright = !isStuck && amplify > 0 && p > 0.5 ? amplify : 0;
    const fill = bright > 0 ? interpolateRgb(base, '#ffffff')(0.3 * bright) : base;
    const stroke = ringR > 0.02 ? MODEL : ringG > 0.02 ? KEPT : undefined;
    const sw = ringR > 0.02 ? 3 + glow29 * 2 : 3;
    const sop = ringR > 0.02 ? ringR : ringG;
    return (
      <rect
        key={i}
        x={cell.x}
        y={cell.y}
        width={TS}
        height={TS}
        rx={5}
        fill={fill}
        opacity={op}
        stroke={stroke}
        strokeWidth={stroke ? sw : 0}
        strokeOpacity={sop}
      />
    );
  });

  // round one's attempts, flashing as the sweep passes each tile
  const attempts: ReactElement[] = [];
  const attOut = s.get(scene.attOut);
  if (sweep > 0 && attOut < 1) {
    P0.forEach((_, i) => {
      const cell = CELL_OF[i];
      const u = clamp(sweep * 2 - cell.d);
      if (u <= 0) return;
      const tries = HIST[1].tries[i];
      if (u >= 1) {
        if (HIST[1].kept[i]) attempts.push(<circle key={`k${i}`} cx={cell.x + TS / 2} cy={cell.y + TS / 2} r={4} fill={KEPT} opacity={1 - attOut} />);
        return;
      }
      tries.forEach((ok, k) => {
        if (u < (k + 1) / 5) return;
        attempts.push(
          <circle key={`a${i}-${k}`} cx={cell.x + 6.5 + (k % 2) * 10} cy={cell.y + 6.5 + Math.floor(k / 2) * 10} r={3.6} fill={ok ? KEPT : '#e8ecf4'} opacity={(ok ? 1 : 0.55) * (1 - attOut)} />,
        );
      });
    });
  }

  // a slow sheen across the grid
  const sheenX = GX - 300 + ((t * 70) % (GRID_R - GX + 600));

  const lens = s.get(scene.lens);
  const lensCell = LENS >= 0 ? CELL_OF[LENS] : null;

  const RX = 930; // right column center
  const showAcc = s.get(scene.accOn) * (1 - s.get(scene.ways));
  const ways = s.get(scene.ways) * (1 - s.get(scene.l6Out));
  const v0 = s.get(scene.v[0]);
  const finalAcc = clamp((t - voice.on(7, 'collapse')) / 0.6);

  return (
    <g>
      <CastDefs ch={CH} />
      <defs>
        <clipPath id={id('grid')}>
          <rect x={GX - 6} y={GY - 6} width={GRID_R - GX + 12} height={GRID_B - GY + 12} rx={10} />
        </clipPath>
        <linearGradient id={id('sheen')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.07} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={id('legend')} x1="0" y1="1" x2="0" y2="0">
          {[0, 0.08, 0.3, 0.55, 0.8, 1].map((o) => (
            <stop key={o} offset={o} stopColor={heat(o)} />
          ))}
        </linearGradient>
      </defs>

      {/* the grid */}
      <g>{tiles}</g>
      {attempts}
      <g clipPath={`url(#${id('grid')})`} opacity={grid}>
        <rect x={sheenX} y={GY - 10} width={260} height={GRID_B - GY + 20} fill={`url(#${id('sheen')})`} transform={`skewX(-18)`} />
      </g>
      <Txt x={GX + 150} y={GY - 16} size={26} weight={600} color={QUIET} opacity={s.get(scene.named)}>
        300 problems
      </Txt>
      <Tag x={GRID_R} y={GY - 16} anchor="end" opacity={grid}>
        made-up chances
      </Tag>

      {/* the near-impossible corner */}
      {s.get(scene.corner) > 0.01 && (
        <g opacity={clamp(s.get(scene.corner) * 2)}>
          <path d={CORNER} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="10 7" strokeLinejoin="round" />
          <Txt x={GRID_R + 50} y={GRID_B - 60} size={28} weight={600} color={INK} anchor="start">
            near-impossible
          </Txt>
        </g>
      )}

      {/* the legend */}
      {color > 0.01 && (
        <g opacity={color * (1 - s.get(scene.legendOut))}>
          <rect x={GRID_R + 22} y={GY} width={16} height={GRID_B - GY} rx={8} fill={`url(#${id('legend')})`} />
          <Txt x={GRID_R + 50} y={GY + 20} size={26} weight={600} color="#ffd66e" anchor="start" opacity={s.get(scene.usually)}>
            usually solved
          </Txt>
          <Txt x={GRID_R + 50} y={GRID_B} size={26} weight={600} color="#7aa7ff" anchor="start" opacity={s.get(scene.never)}>
            almost never
          </Txt>
        </g>
      )}

      {/* the opening loop */}
      {loopOut < 1 && (
        <g opacity={1 - loopOut}>
          {CHAINS.map((c, k) => {
            const cell = CELL_OF[c.pi];
            const u = clamp(s.get(scene.chains) * 1.5 - k * 0.1);
            if (u <= 0) return null;
            const sx = cell.x + TS / 2;
            const sy = cell.y + TS / 2;
            const mx = (sx + c.tx) / 2;
            const e = smooth(u);
            // arc to above the gate, then wait at it
            const qx = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * mx + e * e * c.tx;
            const qy = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * 60 + e * e * (GATE.y - 40);
            const vd = s.get(scene.verdict);
            const tr = s.get(scene.train);
            let x = qx;
            let y = qy;
            let op = 1;
            if (vd > 0) {
              if (c.ok) y = lerp(GATE.y - 40, GATE.y + 50, smooth(vd));
              else {
                y = GATE.y - 40 - 50 * vd;
                op = 1 - vd;
              }
            }
            if (c.ok && tr > 0) {
              x = lerp(c.tx, MODEL_AT.x, smooth(tr));
              y = lerp(GATE.y + 50, MODEL_AT.y - 30, smooth(tr));
              op = 1 - clamp((tr - 0.7) / 0.3);
            }
            const col = vd > 0.3 ? (c.ok ? KEPT : MODEL) : INK;
            return (
              <g key={k} opacity={op} transform={`translate(${x} ${y})`}>
                {[0, 1, 2].map((j) => (
                  <rect key={j} x={-14} y={-12 + j * 9} width={j === 2 ? 18 : 28} height={5} rx={2.5} fill={col} />
                ))}
              </g>
            );
          })}
          {s.get(scene.chains) > 0 && <Gate x0={GATE.x0} x1={GATE.x1} y={GATE.y} ch={CH} opacity={clamp(s.get(scene.chains) * 3)} glow={s.get(scene.verdict) * (1 - s.get(scene.train))} />}
          {s.get(scene.chains) > 0 && (
            <g opacity={clamp(s.get(scene.chains) * 3)}>
              <MiniBell x={MODEL_AT.x} y={MODEL_AT.y} w={170} h={70} ch={CH} />
              {s.get(scene.train) > 0.6 && <circle cx={MODEL_AT.x} cy={MODEL_AT.y - 35} r={60} fill={`url(#${id('halo')})`} opacity={Math.sin(Math.PI * clamp((s.get(scene.train) - 0.6) / 0.4))} />}
            </g>
          )}
          {s.get(scene.again) > 0.01 && (
            <g>
              <path
                d={`M${MODEL_AT.x - 100} ${MODEL_AT.y - 20} Q ${GRID_R + 60} ${MODEL_AT.y + 10} ${GRID_R + 14} ${GRID_B - 80}`}
                fill="none"
                stroke={INK}
                strokeWidth={5}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1 - s.get(scene.again)}
              />
              {s.get(scene.again) > 0.95 && <path d="M-15 -11 L0 0 L-15 11" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${GRID_R + 14} ${GRID_B - 80}) rotate(-100)`} />}
            </g>
          )}
          <Txt x={GATE.x0 + 20} y={140} size={30} weight={700} color={INK} opacity={s.get(scene.w[0])}>
            sample
          </Txt>
          <Txt x={GATE.x1 + 20} y={GATE.y + 10} size={30} weight={700} color={FILTER} anchor="start" opacity={s.get(scene.w[1])}>
            verify
          </Txt>
          <Txt x={GATE.x1 + 20} y={GATE.y + 70} size={30} weight={700} color={KEPT} anchor="start" opacity={s.get(scene.w[2])}>
            keep
          </Txt>
          <Txt x={MODEL_AT.x + 100} y={MODEL_AT.y - 10} size={30} weight={700} color={MODEL} anchor="start" opacity={s.get(scene.w[3])}>
            retrain
          </Txt>
        </g>
      )}

      {/* the magnifier on one barely-ever-solved problem */}
      {lens > 0.01 && lensCell && (() => {
        const cx = lensCell.x + TS / 2;
        const cy = lensCell.y + TS / 2;
        const lx = cx + 80;
        const ly = cy - 92;
        const { u } = local(Math.max(Rv, 1e-6), lensCell.d);
        const flash = Rv > 1 && Rv <= 2 ? Math.sin(Math.PI * u) : 0;
        return (
          <g opacity={lens}>
            <circle cx={cx} cy={cy} r={20} fill="none" stroke={INK} strokeWidth={3} />
            <line x1={cx + 14} y1={cy - 14} x2={lx - 38} y2={ly + 38} stroke={INK} strokeWidth={4} strokeLinecap="round" />
            <circle cx={lx} cy={ly} r={56} fill="#0b1020" stroke={INK} strokeWidth={4} />
            <rect x={lx - 30} y={ly - 30} width={60} height={60} rx={12} fill={heat(pAt(LENS, Rv))} stroke={KEPT} strokeWidth={5} strokeOpacity={flash} />
          </g>
        );
      })()}

      {/* accuracy */}
      {showAcc > 0.01 && (
        <g opacity={showAcc}>
          <Txt x={RX} y={150} size={30} weight={500} color={QUIET}>
            accuracy
          </Txt>
          <Txt x={RX} y={262} size={112} weight={800} color={numColor(acc)} opacity={s.get(scene.startNum)}>
            {`${(acc * 100).toFixed(1)}%`}
          </Txt>
          <Txt x={RX} y={306} size={26} weight={500} color={QUIET} opacity={s.get(scene.startNum) * (Rv <= 0 ? 1 : 0)}>
            at the start
          </Txt>
          <Txt x={RX} y={306} size={26} weight={500} color={QUIET} opacity={Rv > 0 ? clamp(Rv * 4) * (1 - s.get(scene.stuck)) : 0}>
            {`from 36.6% · round ${shownRound}`}
          </Txt>
        </g>
      )}
      {finalAcc > 0 && (
        <g opacity={finalAcc}>
          <Txt x={RX - 20} y={150} size={30} weight={500} color={QUIET}>
            accuracy
          </Txt>
          <Txt x={RX - 20} y={262} size={112} weight={800} color={numColor(HIST[ROUNDS].acc)}>
            82.7%
          </Txt>
        </g>
      )}

      {/* round one */}
      <Txt x={RX} y={392} size={30} weight={600} color={INK} opacity={s.get(scene.r1)}>
        round 1: 4 attempts each
      </Txt>
      {s.get(scene.kept68) > 0.01 && (
        <g opacity={s.get(scene.kept68)}>
          <rect x={RX - 165} y={424} width={22} height={22} rx={5} fill="none" stroke={KEPT} strokeWidth={3} />
          <Txt x={RX - 130} y={444} size={30} weight={700} color={KEPT} anchor="start">
            68% have a keeper
          </Txt>
        </g>
      )}

      {/* six rounds: a small climb */}
      {s.get(scene.six) > 0.01 && (
        <g opacity={s.get(scene.six)}>
          {(() => {
            const x0 = RX - 170;
            const x1 = RX + 170;
            const y0 = 460;
            const yk = 120;
            const pts = HIST.map((h, r) => ({ x: x0 + ((x1 - x0) * r) / ROUNDS, y: y0 - (h.acc - 0.3) / 0.6 * yk }));
            const upto = Math.min(ROUNDS, Rv);
            let d = `M${pts[0].x} ${pts[0].y}`;
            for (let r = 1; r <= Math.floor(upto); r++) d += `L${pts[r].x} ${pts[r].y}`;
            if (upto < ROUNDS && upto > Math.floor(upto)) {
              const a = pts[Math.floor(upto)];
              const b = pts[Math.floor(upto) + 1];
              const f = upto - Math.floor(upto);
              d += `L${lerp(a.x, b.x, f)} ${lerp(a.y, b.y, f)}`;
            }
            return (
              <g>
                <line x1={x0} x2={x1} y1={y0 + 14} y2={y0 + 14} stroke={QUIET} strokeOpacity={0.5} strokeWidth={2} />
                {pts.map((p, r) => (
                  <line key={r} x1={p.x} x2={p.x} y1={y0 + 8} y2={y0 + 20} stroke={QUIET} strokeOpacity={0.7} strokeWidth={2} />
                ))}
                <path d={d} fill="none" stroke="#ffd66e" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
                {pts.map((p, r) => (r <= upto ? <circle key={`p${r}`} cx={p.x} cy={p.y} r={6} fill="#ffd66e" /> : null))}
                <Txt x={x1 + 16} y={y0 + 22} size={24} weight={600} color={QUIET} anchor="start">
                  6 rounds
                </Txt>
              </g>
            );
          })()}
          <Tag x={RX} y={350} opacity={s.get(scene.sim)}>
            simulated: no real model, no new human data
          </Tag>
        </g>
      )}

      {/* the fine print */}
      {stuck > 0.01 && l5Out < 1 && (
        <g opacity={stuck * (1 - l5Out)}>
          <Txt x={RX - 70} y={430} size={96} weight={800} color={MODEL}>
            29
          </Txt>
          <Txt x={RX + 10} y={402} size={28} weight={600} color={MODEL} anchor="start">
            of 300 stuck
          </Txt>
          <Txt x={RX + 10} y={436} size={28} weight={600} color={INK} anchor="start" opacity={s.get(scene.zero)}>
            0 keepers
          </Txt>
          <Tag x={RX} y={486} opacity={s.get(scene.hints)}>
            no hints in this toy
          </Tag>
        </g>
      )}

      {/* ways to push the frontier */}
      {ways > 0.01 && (
        <g opacity={ways}>
          <Txt x={RX} y={118} size={30} weight={600} color={INK}>
            some ways to push the frontier
          </Txt>
          <Tag x={RX} y={154}>
            examples
          </Tag>
          {(() => {
            const a = s.get(scene.way[0]);
            const b = s.get(scene.way[1]);
            const c = s.get(scene.way[2]);
            return (
              <g>
                <g opacity={a}>
                  <Gate x0={RX - 190} x1={RX - 90} y={226} ch={CH} h={10} glow={0.6} />
                  <Cross x={RX - 140} y={196} s={14} p={a} width={4} />
                  <Txt x={RX - 60} y={236} size={28} weight={600} color={FILTER} anchor="start">
                    harder verifiers
                  </Txt>
                </g>
                <g opacity={b}>
                  <rect x={RX - 152} y={300} width={24} height={24} rx={5} fill={heat(0.02)} stroke={MODEL} strokeWidth={3} />
                  {[-3, -2, -1, 0, 1, 2, 3].map((k) => {
                    const ang = (k * 14 * Math.PI) / 180;
                    const len = 44 * b;
                    return <line key={k} x1={RX - 128} y1={312} x2={RX - 128 + len * Math.cos(ang)} y2={312 + len * Math.sin(ang)} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.85} />;
                  })}
                  <Txt x={RX - 60} y={322} size={28} weight={600} color={INK} anchor="start">
                    search at sampling time
                  </Txt>
                </g>
                <g opacity={clamp(c * 2)}>
                  {[0, 1, 2].map((k) => (
                    <rect key={k} x={RX - 190 + k * 32} y={lerp(330, 392, smooth(clamp(c * 1.4 - k * 0.2)))} width={24} height={24} rx={5} fill={heat(0.4 + k * 0.1)} />
                  ))}
                  <Txt x={RX - 60} y={410} size={28} weight={600} color={INK} anchor="start">
                    fresh problems
                  </Txt>
                </g>
              </g>
            );
          })()}
        </g>
      )}

      {/* the four words */}
      {v0 > 0.01 && (
        <g opacity={1 - finalAcc}>
          {['generate', 'verify', 'keep', 'retrain'].map((word, k) => (
            <Txt key={word} x={RX - 20} y={150 + k * 70} size={44} weight={800} color={[INK, FILTER, KEPT, MODEL][k]} opacity={s.get(scene.v[k])}>
              {word}
            </Txt>
          ))}
        </g>
      )}
      {s.get(scene.gate) > 0.01 && (
        <g>
          <Gate x0={RX - 170} x1={lerp(RX - 170, RX + 130, smooth(s.get(scene.gate)))} y={350} ch={CH} opacity={s.get(scene.gate)} glow={0.5} />
          <Txt x={RX - 20} y={404} size={28} weight={700} color={FILTER} opacity={s.get(scene.gate)}>
            a check at the gate
          </Txt>
          {(() => {
            const u = ((t - voice.on(7, 'check')) / 1.6) % 1;
            const y = u < 0.5 ? lerp(290, 345, u * 2) : lerp(345, 380, (u - 0.5) * 2);
            return <circle cx={RX - 20} cy={y} r={9} fill={u > 0.5 ? KEPT : '#f0b429'} opacity={s.get(scene.gate) * Math.sin(Math.PI * u)} />;
          })()}
        </g>
      )}

      {/* the wall made of text */}
      {s.get(scene.wall) > 0.01 && (
        <g opacity={s.get(scene.wall)}>
          <rect x={1132} y={lerp(500, 56, smooth(s.get(scene.wall)))} width={100} height={lerp(0, 448, smooth(s.get(scene.wall)))} rx={8} fill="#161c2c" stroke={QUIET} strokeOpacity={0.6} strokeWidth={2} />
          {WALL.map((w, k) =>
            w.y > lerp(500, 60, smooth(s.get(scene.wall))) ? <rect key={k} x={w.x} y={w.y} width={w.w} height={8} rx={4} fill={QUIET} opacity={0.55} /> : null,
          )}
          <Txt x={1182} y={300} size={36} weight={800} color={INK}>
            text
          </Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
